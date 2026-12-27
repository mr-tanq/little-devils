// What the games with a gallery share: everybody makes one thing about the same subject, the things go up without names, and the room votes for the funniest.
import type { Ack, Plan, Say } from '../../shared/types.js'; import type { ContestEntry, ContestResult, ContestStep, ContestView, MiniView } from '../../shared/mini.js'; import { clipMs } from '../../shared/clips.js'; import { LINES } from '../../shared/voice.js'; import { shuffle } from '../deck.js'; import { unmet, type Shelf } from '../memory.js'; import { no, yes, type MiniGame, type Move, type Table } from './game.js';
/** Something to write or draw about, in as many languages as there are. */
export interface Subject { id: string; theme: string; text: { en: string } }
export interface Rules { min: number; seconds: { title: number; tutorial: number; charge: number; write: number; parade: number; gallery: number; vote: number; reveal: number; rest: number; wait: number }; vote: number; best: number; most: number }
interface Entry { id: string; by: string; name: string; text: string }
export abstract class Contest implements MiniGame {
  abstract readonly id: 'alibi' | 'drawing'; protected step: ContestStep = 'title'; private set = new Set<string>(); protected who: string[] = []; private round = 0; protected charge: Subject | null = null; protected silent = false;
  /** What people have handed in. */ protected texts = new Map<string, string>(); protected entries: Entry[] = []; private votes = new Map<string, string>(); protected result: ContestResult | null = null; private said = new Set<string>();
  /** `used` belongs to the host: a subject that has come up does not come back until all the others have. */
  constructor(protected t: Table, private charges: readonly Subject[], private used: Shelf, protected rules: Rules) {}
  /** The words that are not the same in every game. */ protected abstract words: { over: string; closed: string; pick: string; one: string };
  /** Whether the things are shown one by one before they stand together. */ protected parades = true;
  /** Something for this game only. */ protected abstract make(pid: string, type: string, m: Move): Ack;
  abstract plan(): Plan | null; abstract view(pid?: string): MiniView;
  /** Called when the time to make things begins, and when it is over. */ protected open() { /* nothing by default */ } protected shut() { /* nothing by default */ }

  begin() { this.go('title', this.rules.seconds.title); }
  protected go(step: ContestStep, seconds: number | null) { this.step = step; this.t.step(seconds); }
  next() {
    const s = this.rules.seconds, /* more to read and to choose from */ crowd = Math.max(0, this.entries.length - 10) * 2;
    switch (this.step) {
      case 'title': return this.agreed() ? this.accuse() : this.t.known(this.id) ? this.go('ready', this.t.show ? s.wait : null) : this.go('tutorial', s.tutorial);
      case 'tutorial': this.t.learnt(this.id); return this.agreed() ? this.accuse() : this.go('ready', this.t.show ? s.wait : null);
      case 'ready': if (this.agreed()) return this.accuse(); if (this.t.show) this.t.close(); return;
      case 'charge': return this.go('write', s.write);
      case 'write': this.shut(); this.collect(); if (!this.entries.length) { this.silent = true; return this.off(); } if (this.parades) return this.go('parade', s.parade); if (this.entries.length < 2) { this.count(); return this.go('reveal', s.reveal); } return this.go('gallery', s.gallery + crowd);
      case 'parade': if (this.entries.length < 2) { this.count(); return this.go('reveal', s.reveal); } return this.go('gallery', s.gallery + crowd);
      case 'gallery': return this.go('vote', s.vote + crowd);
      case 'vote': this.count(); return this.go('reveal', s.reveal);
      case 'reveal': this.t.pay(Object.fromEntries(this.result!.entries.filter(e => e.by && e.points).map(e => [e.by, e.points]))); this.round++; return this.go('over', this.t.show ? s.rest : null);
      case 'over': case 'void': if (this.t.show) this.t.close(); return;
    }
  }
  private agreed() { const here = this.t.here(); return here.length >= this.rules.min && here.every(id => this.set.has(id)); }
  /** A subject nobody has met, from the theme that has been quiet the longest. */
  private accuse() {
    let left = unmet(this.charges, this.used);
    const heard = (theme: string) => this.charges.filter(c => c.theme === theme && this.used.has(c.id)).length, least = Math.min(...left.map(c => heard(c.theme))); left = left.filter(c => heard(c.theme) === least);
    this.charge = left[Math.floor(this.t.rng() * left.length)]; this.used.add(this.charge.id); this.who = this.t.here(); this.texts.clear(); this.open(); this.entries = []; this.votes.clear(); this.result = null; this.silent = false; this.go('charge', this.rules.seconds.charge);
  }
  /** From here on a thing is a letter, and the order says nothing about who was first or where they sit. */
  private collect() { this.entries = shuffle([...this.texts], this.t.rng).map(([by, text], i) => ({ id: String.fromCharCode(97 + i), by, name: this.t.name(by), text })); }
  /** Called off, without points. */
  private off() { this.go('void', this.t.show ? this.rules.seconds.rest : null); }
  private count() {
    const n = new Map(this.entries.map(e => [e.id, 0])); for (const on of this.votes.values()) n.set(on, n.get(on)! + 1); const most = Math.max(...n.values()), lone = this.entries.length < 2;
    const winners = most ? this.entries.filter(e => n.get(e.id) === most).map(e => e.id) : [];
    const entries = this.entries.map((e): ContestEntry => { const votes = n.get(e.id)!; return { id: e.id, by: this.who.includes(e.by) ? e.by : '', name: e.name, votes, points: Math.min(this.rules.most, votes * this.rules.vote + (winners.includes(e.id) ? this.rules.best : 0)) }; });
    this.result = { entries, winners, ...(lone ? { lone: true } : most ? {} : { mute: true }) };
  }
  private own(pid: string) { return this.entries.find(e => e.by === pid)?.id; }

  act(pid: string, type: string, m: Move): Ack {
    if (type === 'ready') { if (this.step !== 'tutorial' && this.step !== 'ready' && this.step !== 'title') return no('The round has already begun.', 'stale'); if (m.value === false) this.set.delete(pid); else this.set.add(pid); this.t.changed(); return yes; }
    if (type === 'tutorial') { if (this.step !== 'ready') return no('Not now.', 'stale'); this.set.delete(pid); this.go('tutorial', this.rules.seconds.tutorial); return yes; }
    if (!this.who.includes(pid)) return no('You are watching this round. You are in the next one.', 'watching');
    if (type === 'vote') {
      if (this.step !== 'vote') return no('Voting is closed.', 'stale'); if (this.votes.has(pid)) return no('Your vote is already in.', 'dup');
      if (!m.target || !this.entries.some(e => e.id === m.target)) return no(this.words.pick); if (m.target === this.own(pid)) return no('You cannot vote for your own.', 'own');
      this.votes.set(pid, m.target); this.t.changed(); return yes;
    }
    return this.make(pid, type, m);
  }
  /** Takes in what somebody made. Once. */
  protected hand(pid: string, x: string) { this.texts.set(pid, x); this.t.changed(); return yes; }
  /** Why nothing can be handed in right now, if so. */
  protected late(pid: string) { return this.step !== 'write' ? no(this.words.over, 'stale') : this.texts.has(pid) ? no(this.words.closed, 'dup') : null; }
  host(order: string): Ack {
    if (order === 'tutorial') { if (this.step !== 'ready') return no('The tutorial can be played again before the round begins.'); this.go('tutorial', this.rules.seconds.tutorial); return yes; }
    if (order === 'leave') { if (this.step !== 'ready' || !this.t.show) return no('Not now.'); this.t.close(); return yes; }
    if (order === 'round') { if (this.t.show) return no('The show goes on.'); if (this.step !== 'over' && this.step !== 'void') return no('Finish this round first.'); this.set.clear(); this.go('ready', null); return yes; }
    return no('Unknown action.');
  }
  skip(): Ack {
    if (this.step === 'ready') return no('Everybody taps Ready on their own phone.'); if (!this.t.show && (this.step === 'over' || this.step === 'void')) return no('There is nothing to skip here.');
    this.next(); return yes;
  }
  done() { switch (this.step) { case 'tutorial': case 'ready': return this.t.here().length >= this.rules.min ? (id: string) => this.set.has(id) : null; case 'write': return (id: string) => !this.who.includes(id) || this.texts.has(id); case 'vote': return (id: string) => !this.who.includes(id) || this.votes.has(id); default: return null; } }
  /** Somebody left for good. What they made goes with them until it has been shown. After that it stays, or the gap would say whose it was. */
  left(pid: string) {
    this.set.delete(pid); if (!this.who.includes(pid)) return; this.who = this.who.filter(x => x !== pid); this.texts.delete(pid); if (this.step === 'reveal' && this.result) this.result = { ...this.result, entries: this.result.entries.map(e => e.by === pid ? { ...e, by: '' } : e) };
    if (['charge', 'write', 'parade', 'gallery', 'vote'].includes(this.step) && this.who.length < 2) this.off();
  }

  /** What a screen may know. `pid` is the phone it goes to, and without it the television. */
  protected look(pid?: string): Omit<ContestView, 'id'> {
    const s = this.step, v: Omit<ContestView, 'id'> = { step: s, who: ['title', 'tutorial', 'ready'].includes(s) ? this.t.here() : this.who, round: this.round, need: this.rules.min };
    if (this.t.show) v.show = true; if (s === 'void' && this.silent) v.silent = true;
    if (['charge', 'write', 'parade', 'gallery', 'vote', 'reveal', 'over'].includes(s)) v.charge = this.charge!.text.en;
    /* the television shows them first */ if ([...(this.parades ? ['gallery'] : []), 'vote', 'over'].includes(s) || ['parade', 'gallery', 'reveal'].includes(s) && !pid) v.cards = this.entries.map(({ id, text }) => ({ id, text }));
    if (this.result && (s === 'over' || s === 'reveal' && !pid)) v.result = this.result;
    if (pid && this.who.includes(pid) && ['charge', 'write', 'parade', 'gallery', 'vote'].includes(s)) v.mine = { text: this.texts.get(pid), own: this.own(pid), vote: this.votes.get(pid) };
    return v;
  }
  /** One of the lines of a kind, and not one he has used in this game while there are others. */
  private pick(cat: string) { const all = LINES[cat].map((_, i) => `${cat}-${i + 1}`); let l = all.filter(f => !this.said.has(f)); if (!l.length) { all.forEach(f => this.said.delete(f)); l = all; } const f = l[Math.floor(this.t.rng() * l.length)]; this.said.add(f); return { file: f, text: LINES[cat][all.indexOf(f)] }; }
  /** A script for the television. `line` says something and returns when it ends, `put` names a moment. */
  protected script(prefix: string) { const say: Say[] = [], beats: { name: string; at: number }[] = []; return { say, beats, line: (at: number, cat: string) => { const l = this.pick(`${prefix}-${cat}`); say.push({ at: Math.round(at), ...l }); return at + clipMs(l.file); }, put: (name: string, at: number) => beats.push({ name, at: Math.round(at) }) }; }
}
