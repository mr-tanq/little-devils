// The Haunted Room. Everybody remembers the same room, the lights go out, something changes, and each phone marks what is different.
import type { Ack, Plan, Say } from '../../shared/types.js'; import { PICKS, type HauntedLevel, type HauntedResult, type HauntedStep, type HauntedView } from '../../shared/mini.js'; import { PLACES, spotAt, type HauntedPlace } from '../../shared/haunted.js';
import { clipMs } from '../../shared/clips.js'; import { LINES } from '../../shared/voice.js'; import { haunt, judge, LEVELS, type Haunting } from './haunting.js'; import { no, yes, type MiniGame, type Move, type Table } from './game.js';
/** The numbers of the game. See docs/MINIGAMES.md. How many things change is in LEVELS. */
export const HAUNTED = {
  min: 3, seconds: { title: 5, tutorial: 35, /** The name of the room, while the pictures arrive. */ door: 4, look: 7, dark: 3, search: 25, reveal: 15, rest: 8, wait: 120 },
  /** For finding everything. A part of the changes brings that part of it. */ most: 10, /** Taken away for each other pick. */ wrong: 1, level: 'normal' as HauntedLevel,
};
const ORDER: HauntedLevel[] = ['easy', 'normal', 'hard'];

export class Haunted implements MiniGame {
  readonly id = 'haunted' as const; private step: HauntedStep = 'title'; private set = new Set<string>(); private who: string[] = []; private round = 0; private level: HauntedLevel = HAUNTED.level; private h: Haunting | null = null;
  private picks = new Map<string, string[]>(); private locked = new Set<string>(); private result: HauntedResult | null = null; private said = new Set<string>();
  /** `used` belongs to the room: a place that was haunted tonight does not come back until all the others have been. */
  constructor(private t: Table, private used: Set<string>, private places: readonly HauntedPlace[] = PLACES) {}

  begin() { this.go('title', HAUNTED.seconds.title); }
  private go(step: HauntedStep, seconds: number | null) { this.step = step; this.t.step(seconds); }
  next() {
    const s = HAUNTED.seconds;
    switch (this.step) {
      case 'title': return this.agreed() ? this.enter() : this.go('tutorial', s.tutorial);
      case 'tutorial': return this.agreed() ? this.enter() : this.go('ready', this.t.show ? s.wait : null);
      case 'ready': if (this.agreed()) return this.enter(); if (this.t.show) this.t.close(); return;
      case 'door': return this.go('look', s.look); case 'look': return this.go('dark', s.dark); case 'dark': return this.go('search', s.search);
      case 'search': this.count(); return this.go('reveal', s.reveal);
      case 'reveal': this.t.pay(Object.fromEntries(this.result!.scores.filter(x => x.id).map(x => [x.id, x.points]))); this.round++; return this.go('over', this.t.show ? s.rest : null);
      case 'over': case 'void': if (this.t.show) this.t.close(); return;
    }
  }
  private agreed() { const here = this.t.here(); return here.length >= HAUNTED.min && here.every(id => this.set.has(id)); }
  private enter() {
    let left = this.places.filter(p => !this.used.has(p.id)); if (!left.length) { const last = this.h?.place.id; this.used.clear(); left = this.places.filter(p => p.id !== last || this.places.length < 2); }
    const place = left[Math.floor(this.t.rng() * left.length)]; this.used.add(place.id); this.h = haunt(place, this.level, this.t.rng); this.who = this.t.here(); this.picks.clear(); this.locked.clear(); this.result = null; this.go('door', HAUNTED.seconds.door);
  }
  private count() {
    const c = this.h!.changes, all = this.who.map(id => { const x = judge(c, this.picks.get(id) ?? [], HAUNTED); return { id, name: this.t.name(id), ...x, picked: (this.picks.get(id) ?? []).length }; }).sort((a, b) => b.points - a.points || a.wrong - b.wrong); const best = Math.max(...all.map(x => x.points));
    this.result = { changes: c.map(x => ({ ...x, by: all.filter(a => a.found.includes(x.id)).length })), scores: all.map(x => ({ id: x.id, name: x.name, found: x.found.length, wrong: x.wrong, points: x.points })), winners: best > 0 ? all.filter(x => x.points === best).map(x => x.id) : [] };
  }

  act(pid: string, type: string, m: Move): Ack {
    if (type === 'ready') { if (this.step !== 'tutorial' && this.step !== 'ready' && this.step !== 'title') return no('The round has already begun.', 'stale'); if (m.value === false) this.set.delete(pid); else this.set.add(pid); this.t.changed(); return yes; }
    if (type === 'tutorial') { if (this.step !== 'ready') return no('Not now.', 'stale'); this.set.delete(pid); this.go('tutorial', HAUNTED.seconds.tutorial); return yes; }
    if (!this.who.includes(pid)) return no('You are watching this round. You are in the next one.', 'watching');
    if (type === 'marks' || type === 'lock') {
      if (this.step !== 'search') return no('Too late. The lights are back on.', 'stale'); if (this.locked.has(pid)) return no('Your choices are already locked.', 'dup');
      const v = m.value; if (!Array.isArray(v)) return no('Those choices are not valid.'); if (v.length > PICKS) return no(`${PICKS} choices at most.`, 'many'); const slots = new Set(this.h!.place.slots.map(s => s.id)); if (!v.every(x => typeof x === 'string' && (slots.has(x) || spotAt(x)))) return no('Those choices are not valid.');
      this.picks.set(pid, [...new Set(v as string[])]); if (type === 'lock') { this.locked.add(pid); this.t.changed(); } return yes;
    }
    return no('Unknown action.');
  }
  host(order: string): Ack {
    if (order === 'tutorial') { if (this.step !== 'ready') return no('The tutorial can be played again before the round begins.'); this.go('tutorial', HAUNTED.seconds.tutorial); return yes; }
    if (order === 'level') { if (this.step !== 'ready') return no('The difficulty is chosen before the round begins.'); this.level = ORDER[(ORDER.indexOf(this.level) + 1) % 3]; this.t.changed(); return yes; }
    if (order === 'leave') { if (this.step !== 'ready' || !this.t.show) return no('Not now.'); this.t.close(); return yes; }
    if (order === 'round') { if (this.t.show) return no('The show goes on.'); if (this.step !== 'over' && this.step !== 'void') return no('Finish this round first.'); this.set.clear(); this.go('ready', null); return yes; }
    return no('Unknown action.');
  }
  skip(): Ack { if (this.step === 'ready') return no('Everybody taps Ready on their own phone.'); if (!this.t.show && (this.step === 'over' || this.step === 'void')) return no('There is nothing to skip here.'); this.next(); return yes; }
  done() { switch (this.step) { case 'tutorial': case 'ready': return this.t.here().length >= HAUNTED.min ? (id: string) => this.set.has(id) : null; case 'search': return (id: string) => !this.who.includes(id) || this.locked.has(id); default: return null; } }
  left(pid: string) {
    this.set.delete(pid); if (!this.who.includes(pid)) return; this.who = this.who.filter(x => x !== pid); this.picks.delete(pid); if (this.result) { const s = this.result.scores.map(x => x.id === pid ? { ...x, id: '' } : x); this.result = { ...this.result, scores: s, winners: this.result.winners.filter(x => x !== pid) }; }
    if (!this.who.length && ['door', 'look', 'dark', 'search'].includes(this.step)) this.go('void', this.t.show ? HAUNTED.seconds.rest : null);
  }

  /** The old room is only ever on the television while it is there to be remembered. Afterwards nobody can look it up, until the reveal. */
  view(pid?: string): HauntedView {
    const s = this.step, v: HauntedView = { id: 'haunted', step: s, who: ['title', 'tutorial', 'ready'].includes(s) ? this.t.here() : this.who, round: this.round, need: HAUNTED.min, level: this.level, count: LEVELS[this.level].changes }; if (this.t.show) v.show = true; const h = this.h; if (!h || ['title', 'tutorial', 'ready', 'void'].includes(s)) return v;
    v.place = h.place.id; if (s === 'look' && !pid) v.before = h.before; if (s === 'search') v.after = h.after; if (s === 'over' || s === 'reveal' && !pid) { v.before = h.before; v.after = h.after; v.result = this.result!; }
    if (pid && this.who.includes(pid)) v.mine = s === 'search' || s === 'over' ? { picks: this.picks.get(pid) ?? [], locked: this.locked.has(pid) } : { picks: [], locked: false }; return v;
  }
  private pick(cat: string) { const all = LINES[cat].map((_, i) => `${cat}-${i + 1}`); let l = all.filter(f => !this.said.has(f)); if (!l.length) { all.forEach(f => this.said.delete(f)); l = all; } const f = l[Math.floor(this.t.rng() * l.length)]; this.said.add(f); return { file: f, text: LINES[cat][all.indexOf(f)] }; }
  plan(): Plan | null {
    const say: Say[] = [], beats: { name: string; at: number }[] = []; const line = (at: number, cat: string) => { const l = this.pick(`hau-${cat}`); say.push({ at: Math.round(at), ...l }); return at + clipMs(l.file); }, put = (name: string, at: number) => beats.push({ name, at: Math.round(at) });
    switch (this.step) {
      case 'title': return { ms: Math.round(line(1300, 'title') + 700), say };
      case 'tutorial': { let t = 0; for (const [i, c] of ['look', 'dark', 'tap', 'undo', 'prize'].entries()) { put(`t${i + 1}`, t); t = Math.max(t + [6000, 5600, 6400, 6000, 6000][i], line(t + 500, `t-${c}`) + 700); } return { ms: Math.round(t + 300), beats, say }; }
      case 'ready': line(400, 'ready'); return { ms: 0, say }; case 'door': { const end = line(500, 'door'); return { ms: Math.round(Math.max(HAUNTED.seconds.door * 1000, end + 300)), say }; }
      case 'look': line(3400, 'hurry'); return { ms: 0, say }; case 'dark': line(250, 'dark'); return { ms: 0, say }; case 'search': line(300, 'search'); line(15500, 'wait'); return { ms: 0, say };
      case 'void': say.push({ at: 500, file: 'imp-void-1', text: LINES['imp-void'][0] }); return { ms: 0, say };
      case 'reveal': { const r = this.result!; put('hush', 0); line(200, 'truth'); let t = 1500; put('all', t); /* now and then, over and over, so everybody sees what moved */ for (const b of ['old1', 'new1', 'old2', 'new2', 'old3', 'new3']) put(b, t += 1500); t += 1700; put('score', t); const end = line(t + 400, !r.winners.length ? 'none' : r.scores.some(x => x.found === r.changes.length && !x.wrong) ? 'perfect' : r.winners.length > 1 ? 'tie' : 'win'); return { ms: Math.round(Math.max(t + 4500, end + 700)), beats, say }; }
      default: return null;
    }
  }
}
