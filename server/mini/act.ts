// What the newer mini-games have in common: the title, the lesson, everybody taps Ready, and the look back. A game adds what happens in between.
import type { Ack, Plan, Say } from '../../shared/types.js'; import type { MiniId, MiniView } from '../../shared/mini.js'; import { clipMs } from '../../shared/clips.js'; import { LINES } from '../../shared/voice.js'; import { no, yes, type MiniGame, type Move, type Table } from './game.js';
export const MINIMUM = 3; const SECONDS = { title: 5, tutorial: 25, rest: 5, wait: 120 };
export type Beats = { name: string; at: number }[];
/** Writes down what is said and shown in a step. */
export interface Script { say: Say[]; beats: Beats; /** A line of this game, and when it is over. */ line(at: number, cat: string): number; put(name: string, at: number): void }

export abstract class Act<V extends MiniView> implements MiniGame {
  abstract readonly id: V['id'] & MiniId; protected step: V['step'] = 'title'; protected who: string[] = []; protected round = 0; private set = new Set<string>(); private said = new Set<string>();
  /** `voice` is how the lines of this game begin, and `lesson` the lines of its tutorial, each with the least time its picture needs. */
  constructor(protected t: Table, private voice: string, private lesson: [string, number][]) {}
  /** The round begins, with everybody in `who`. */ protected abstract enter(): void;
  /** The time of one of the game's own steps is over. */ protected abstract turn(): void;
  /** Somebody who is in the round did something. */ protected abstract play(pid: string, type: string, m: Move): Ack;
  /** Somebody in the round has left for good. They are no longer in `who`. */ protected abstract gone(pid: string): void;
  /** What a screen may see from the first step of the round on. */ protected abstract show(v: V, pid?: string): void;
  /** What is said and shown in one of the game's own steps, and how long that takes. */ protected abstract script(s: Script): number | null;
  /** Points for the show, once the result has been seen. */ protected abstract points(): Record<string, number>;

  begin() { this.go('title', SECONDS.title); }
  protected go(step: V['step'], seconds: number | null) { this.step = step; this.t.step(seconds); }
  protected before() { return ['title', 'tutorial', 'ready'].includes(this.step); } protected after() { return ['reveal', 'over', 'void'].includes(this.step); }
  protected off() { this.go('void', this.t.show ? SECONDS.rest : null); }
  next() {
    switch (this.step) {
      case 'title': return this.agreed() ? this.start() : this.t.known(this.id) ? this.ready() : this.go('tutorial', SECONDS.tutorial);
      case 'tutorial': this.t.learnt(this.id); return this.agreed() ? this.start() : this.ready();
      case 'ready': if (this.agreed()) return this.start(); if (this.t.show) this.t.close(); return;
      case 'reveal': this.t.pay(this.points()); this.round++; return this.go('over', this.t.show ? SECONDS.rest : null);
      case 'over': case 'void': if (this.t.show) this.t.close(); return;
      default: this.turn();
    }
  }
  private ready() { this.go('ready', this.t.show ? SECONDS.wait : null); }
  private start() { this.who = this.t.here(); this.enter(); }
  private agreed() { const here = this.t.here(); return here.length >= MINIMUM && here.every(id => this.set.has(id)); }
  act(pid: string, type: string, m: Move): Ack {
    if (type === 'ready') { if (!this.before()) return no('The round has already begun.', 'stale'); if (m.value === false) this.set.delete(pid); else this.set.add(pid); this.t.changed(); return yes; }
    if (type === 'tutorial') { if (this.step !== 'ready') return no('Not now.', 'stale'); this.set.delete(pid); this.go('tutorial', SECONDS.tutorial); return yes; }
    if (!this.who.includes(pid)) return no('You are watching this round. You are in the next one.', 'watching'); return this.play(pid, type, m);
  }
  host(order: string): Ack {
    if (order === 'tutorial') { if (this.step !== 'ready') return no('The tutorial can be played again before the round begins.'); this.go('tutorial', SECONDS.tutorial); return yes; }
    if (order === 'leave') { if (this.step !== 'ready' || !this.t.show) return no('Not now.'); this.t.close(); return yes; }
    if (order === 'round') { if (this.t.show) return no('The show goes on.'); if (this.step !== 'over' && this.step !== 'void') return no('Finish this round first.'); this.set.clear(); this.ready(); return yes; }
    return no('Unknown action.');
  }
  skip(): Ack { if (this.step === 'ready') return no('Everybody taps Ready on their own phone.'); if (!this.t.show && (this.step === 'over' || this.step === 'void')) return no('There is nothing to skip here.'); this.next(); return yes; }
  done(): ((id: string) => boolean) | null { return this.step === 'tutorial' || this.step === 'ready' ? this.t.here().length >= MINIMUM ? id => this.set.has(id) : null : this.waits(); }
  /** Who is finished with one of the game's own steps, when it waits for people. */ protected waits(): ((id: string) => boolean) | null { return null; }
  left(pid: string) { this.set.delete(pid); if (!this.who.includes(pid)) return; this.who = this.who.filter(x => x !== pid); this.gone(pid); if (this.who.length < 2 && !this.before() && !this.after()) this.off(); }
  view(pid?: string): V { const v = { id: this.id, step: this.step, who: this.before() ? this.t.here() : this.who, round: this.round, need: MINIMUM } as unknown as V; if (this.t.show) v.show = true; if (!this.before() && this.step !== 'void') this.show(v, pid); return v; }
  /** One of the lines for this moment. None comes twice before all have come once. */
  private pick(cat: string) { const all = LINES[cat].map((_, i) => `${cat}-${i + 1}`); let l = all.filter(f => !this.said.has(f)); if (!l.length) { all.forEach(f => this.said.delete(f)); l = all; } const f = l[Math.floor(this.t.rng() * l.length)]; this.said.add(f); return { file: f, text: LINES[cat][all.indexOf(f)] }; }
  plan(): Plan | null {
    const say: Say[] = [], beats: Beats = []; const s: Script = { say, beats, line: (at, cat) => { const l = this.pick(`${this.voice}-${cat}`); say.push({ at: Math.round(at), ...l }); return at + clipMs(l.file); }, put: (name, at) => { beats.push({ name, at: Math.round(at) }); } };
    switch (this.step) {
      case 'title': return { ms: Math.round(s.line(1300, 'title') + 700), say };
      case 'tutorial': { let t = 0; this.lesson.forEach(([c, least], i) => { s.put(`t${i + 1}`, t); t = Math.max(t + least, s.line(t + 350, `t-${c}`) + 400); }); return { ms: Math.round(t + 200), beats, say }; }
      case 'ready': s.line(400, 'ready'); return { ms: 0, say }; case 'over': return null;
      case 'void': say.push({ at: 500, file: 'imp-void-1', text: LINES['imp-void'][0] }); return { ms: 0, say };
      default: { const ms = this.script(s); return ms === null ? null : { ms: Math.round(ms), beats: beats.length ? beats : undefined, say }; }
    }
  }
}
