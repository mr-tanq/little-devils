// The Devil's Alibi. One absurd charge, everybody writes an excuse, the excuses go up without names, and the room votes for the funniest.
import type { Ack, Plan, Say } from '../../shared/types.js'; import { EXCUSE, letters, type AlibiEntry, type AlibiResult, type AlibiStep, type AlibiView } from '../../shared/mini.js';
import { clipMs } from '../../shared/clips.js'; import { LINES } from '../../shared/voice.js'; import { ballots } from '../../shared/beats.js'; import { shuffle } from '../deck.js';
import { no, yes, type MiniGame, type Move, type Table } from './game.js'; import type { Charge } from '../../content/mini/charges.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const ALIBI = {
  /** Fewer than this and a vote has no choice in it. */ min: 3,
  seconds: { title: 5, tutorial: 30, charge: 5, write: 35, parade: 5, gallery: 15, vote: 15, reveal: 11, /** How long an act of the show stays on the last picture. */ rest: 7, /** How long the show waits for the last person to tap Ready. Then it goes on without this act. */ wait: 120 },
  /** Points for each vote. */ vote: 2, /** Extra for the most votes. */ best: 2, /** No round is worth more than this. */ most: 10,
};
const LOCALE = 'en';
/** One line of text, without line breaks, invisible steering characters or doubled spaces. Everything a person can see stays as it was typed. */
export const tidyExcuse = (v: unknown) => typeof v === 'string' ? v.normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069\ufeff]/gu, ' ').replace(/\s+/g, ' ').trim() : '';
/** How long an excuse stays on the television by itself. */
export const readMs = (text: string) => Math.min(10500, Math.max(4300, 2700 + letters(text).length * 58));
interface Entry { id: string; by: string; name: string; text: string }

export class Alibi implements MiniGame {
  readonly id = 'alibi' as const; private step: AlibiStep = 'title'; private set = new Set<string>(); private who: string[] = []; private round = 0; private charge: Charge | null = null; private silent = false;
  private texts = new Map<string, string>(); private entries: Entry[] = []; private votes = new Map<string, string>(); private result: AlibiResult | null = null; private said = new Set<string>();
  /** `used` belongs to the room: a charge that was read tonight does not come back until all the others have been. */
  constructor(private t: Table, private charges: readonly Charge[], private used: Set<string>) {}

  begin() { this.go('title', ALIBI.seconds.title); }
  private go(step: AlibiStep, seconds: number | null) { this.step = step; this.t.step(seconds); }
  next() {
    const s = ALIBI.seconds;
    switch (this.step) {
      case 'title': return this.agreed() ? this.accuse() : this.go('tutorial', s.tutorial);
      case 'tutorial': return this.agreed() ? this.accuse() : this.go('ready', this.t.show ? s.wait : null);
      case 'ready': if (this.agreed()) return this.accuse(); if (this.t.show) this.t.close(); return;
      case 'charge': return this.go('write', s.write);
      case 'write': this.collect(); if (!this.entries.length) { this.silent = true; return this.off(); } return this.go('parade', s.parade);
      case 'parade': if (this.entries.length < 2) { this.count(); return this.go('reveal', s.reveal); } return this.go('gallery', s.gallery);
      case 'gallery': return this.go('vote', s.vote);
      case 'vote': this.count(); return this.go('reveal', s.reveal);
      case 'reveal': this.t.pay(Object.fromEntries(this.result!.entries.filter(e => e.by && e.points).map(e => [e.by, e.points]))); this.round++; return this.go('over', this.t.show ? s.rest : null);
      case 'over': case 'void': if (this.t.show) this.t.close(); return;
    }
  }
  private agreed() { const here = this.t.here(); return here.length >= ALIBI.min && here.every(id => this.set.has(id)); }
  /** A charge nobody has heard tonight, from the theme that has been quiet the longest. */
  private accuse() {
    let left = this.charges.filter(c => !this.used.has(c.id)); if (!left.length) { const last = this.charge?.id; this.used.clear(); left = this.charges.filter(c => c.id !== last); }
    const heard = (theme: string) => this.charges.filter(c => c.theme === theme && this.used.has(c.id)).length, least = Math.min(...left.map(c => heard(c.theme))); left = left.filter(c => heard(c.theme) === least);
    this.charge = left[Math.floor(this.t.rng() * left.length)]; this.used.add(this.charge.id); this.who = this.t.here(); this.texts.clear(); this.entries = []; this.votes.clear(); this.result = null; this.silent = false; this.go('charge', ALIBI.seconds.charge);
  }
  /** Writing is over. From here on an excuse is a letter, and the order says nothing about who was first or where they sit. */
  private collect() { this.entries = shuffle([...this.texts], this.t.rng).map(([by, text], i) => ({ id: String.fromCharCode(97 + i), by, name: this.t.name(by), text })); }
  /** Called off, without points. */
  private off() { this.go('void', this.t.show ? ALIBI.seconds.rest : null); }
  private count() {
    const n = new Map(this.entries.map(e => [e.id, 0])); for (const on of this.votes.values()) n.set(on, n.get(on)! + 1); const most = Math.max(...n.values()), lone = this.entries.length < 2;
    const winners = most ? this.entries.filter(e => n.get(e.id) === most).map(e => e.id) : [];
    const entries = this.entries.map((e): AlibiEntry => { const votes = n.get(e.id)!; return { id: e.id, by: this.who.includes(e.by) ? e.by : '', name: e.name, votes, points: Math.min(ALIBI.most, votes * ALIBI.vote + (winners.includes(e.id) ? ALIBI.best : 0)) }; });
    this.result = { entries, winners, ...(lone ? { lone: true } : most ? {} : { mute: true }) };
  }
  private own(pid: string) { return this.entries.find(e => e.by === pid)?.id; }

  act(pid: string, type: string, m: Move): Ack {
    if (type === 'ready') { if (this.step !== 'tutorial' && this.step !== 'ready' && this.step !== 'title') return no('The round has already begun.', 'stale'); if (m.value === false) this.set.delete(pid); else this.set.add(pid); this.t.changed(); return yes; }
    if (type === 'tutorial') { if (this.step !== 'ready') return no('Not now.', 'stale'); this.set.delete(pid); this.go('tutorial', ALIBI.seconds.tutorial); return yes; }
    if (!this.who.includes(pid)) return no('You are watching this round. You are in the next one.', 'watching');
    if (type === 'excuse') {
      if (this.step !== 'write') return no('The court has stopped listening.', 'stale'); if (this.texts.has(pid)) return no('Your alibi is already in.', 'dup');
      const x = tidyExcuse(m.value); if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(x)) return no('Write something first.', 'empty'); if (letters(x).length > EXCUSE) return no(`Keep it under ${EXCUSE + 1} letters.`, 'long');
      this.texts.set(pid, x); this.t.changed(); return yes;
    }
    if (type === 'vote') {
      if (this.step !== 'vote') return no('Voting is closed.', 'stale'); if (this.votes.has(pid)) return no('Your vote is already in.', 'dup');
      if (!m.target || !this.entries.some(e => e.id === m.target)) return no('Pick one of the alibis.'); if (m.target === this.own(pid)) return no('You cannot vote for your own.', 'own');
      this.votes.set(pid, m.target); this.t.changed(); return yes;
    }
    return no('Unknown action.');
  }
  host(order: string): Ack {
    if (order === 'tutorial') { if (this.step !== 'ready') return no('The tutorial can be played again before the round begins.'); this.go('tutorial', ALIBI.seconds.tutorial); return yes; }
    if (order === 'leave') { if (this.step !== 'ready' || !this.t.show) return no('Not now.'); this.t.close(); return yes; }
    if (order === 'round') { if (this.t.show) return no('The show goes on.'); if (this.step !== 'over' && this.step !== 'void') return no('Finish this round first.'); this.set.clear(); this.go('ready', null); return yes; }
    return no('Unknown action.');
  }
  skip(): Ack {
    if (this.step === 'ready') return no('Everybody taps Ready on their own phone.'); if (!this.t.show && (this.step === 'over' || this.step === 'void')) return no('There is nothing to skip here.');
    this.next(); return yes;
  }
  done() { switch (this.step) { case 'tutorial': case 'ready': return this.t.here().length >= ALIBI.min ? (id: string) => this.set.has(id) : null; case 'write': return (id: string) => !this.who.includes(id) || this.texts.has(id); case 'vote': return (id: string) => !this.who.includes(id) || this.votes.has(id); default: return null; } }
  /** Somebody left for good. What they wrote before the excuses went up goes with them. After that it stays, or the gap would say whose it was. */
  left(pid: string) {
    this.set.delete(pid); if (!this.who.includes(pid)) return; this.who = this.who.filter(x => x !== pid); this.texts.delete(pid); if (this.step === 'reveal' && this.result) this.result = { ...this.result, entries: this.result.entries.map(e => e.by === pid ? { ...e, by: '' } : e) };
    if (['charge', 'write', 'parade', 'gallery', 'vote'].includes(this.step) && this.who.length < 2) this.off();
  }

  view(pid?: string): AlibiView {
    const s = this.step, v: AlibiView = { id: 'alibi', step: s, who: ['title', 'tutorial', 'ready'].includes(s) ? this.t.here() : this.who, round: this.round, need: ALIBI.min };
    if (this.t.show) v.show = true; if (s === 'void' && this.silent) v.silent = true;
    if (['charge', 'write', 'parade', 'gallery', 'vote', 'reveal', 'over'].includes(s)) v.charge = this.charge!.text[LOCALE];
    /* the television shows them first */ if (['gallery', 'vote', 'over'].includes(s) || ['parade', 'reveal'].includes(s) && !pid) v.cards = this.entries.map(({ id, text }) => ({ id, text }));
    if (this.result && (s === 'over' || s === 'reveal' && !pid)) v.result = this.result;
    if (pid && this.who.includes(pid) && ['charge', 'write', 'parade', 'gallery', 'vote'].includes(s)) v.mine = { text: this.texts.get(pid), own: this.own(pid), vote: this.votes.get(pid) };
    return v;
  }
  /** One of the lines of a kind, and not one he has used in this game while there are others. */
  private pick(cat: string) { const all = LINES[cat].map((_, i) => `${cat}-${i + 1}`); let l = all.filter(f => !this.said.has(f)); if (!l.length) { all.forEach(f => this.said.delete(f)); l = all; } const f = l[Math.floor(this.t.rng() * l.length)]; this.said.add(f); return { file: f, text: LINES[cat][all.indexOf(f)] }; }
  plan(): Plan | null {
    const say: Say[] = [], beats: { name: string; at: number }[] = []; const line = (at: number, cat: string) => { const l = this.pick(`alb-${cat}`); say.push({ at: Math.round(at), ...l }); return at + clipMs(l.file); }, put = (name: string, at: number) => beats.push({ name, at: Math.round(at) });
    switch (this.step) {
      case 'title': return { ms: Math.round(line(1300, 'title') + 700), say };
      case 'tutorial': { let t = 0; for (const [i, c] of ['crime', 'excuse', 'names', 'pick', 'prize'].entries()) { put(`t${i + 1}`, t); t = Math.max(t + 5300, line(t + 500, c) + 650); } return { ms: Math.round(t + 300), beats, say }; }
      case 'ready': line(400, 'ready'); return { ms: 0, say };
      case 'charge': { const end = line(300, 'charge'); put('hush', 0); const at = Math.max(900, end - 900); put('read', at); return { ms: Math.round(at + 2200 + this.charge!.text[LOCALE].length * 42), beats, say }; }
      case 'write': line(500, 'write'); line(ALIBI.seconds.write * 1000 * .55, 'wait'); return { ms: 0, say };
      case 'parade': {
        put('hush', 0); let t = line(200, 'parade') + 300; const n = this.entries.length;
        /* he has something to say about every second one, or all of them when there are few */ this.entries.forEach((e, i) => { put(`p${i + 1}`, t); const read = readMs(e.text); t = n < 4 || i % 2 ? Math.max(t + read, line(t + read * .7, 'react') + 350) : t + read; }); return { ms: Math.round(t), beats, say };
      }
      case 'gallery': line(300, 'jury'); return { ms: 0, say }; case 'vote': line(200, 'vote'); return { ms: 0, say };
      case 'void': if (this.silent) line(500, 'empty'); else say.push({ at: 500, file: 'imp-void-1', text: LINES['imp-void'][0] }); return { ms: 0, say };
      case 'reveal': {
        const r = this.result!, n = ballots(Object.fromEntries(r.entries.map(e => [e.id, e.votes]))).length; put('hush', 0); let t = 700;
        if (n) { t = Math.max(1300, line(150, 'count') - 300); for (let i = 0; i < n; i++) { put(`b${i + 1}`, t); t += Math.min(480, 2600 / n); } t += 700; }
        put('names', t); t += 2600; put('winner', t); const end = line(t + 350, r.lone ? 'lone' : r.mute ? 'mute' : r.winners.length > 1 ? 'tie' : 'win'); t += 2300; put('points', t); return { ms: Math.round(Math.max(t + 2600, end + 700)), beats, say };
      }
      default: return null;
    }
  }
}
