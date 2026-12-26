// The Cursed Candle. One person holds it, solves something silly to get rid of it, and throws it at somebody. Nobody knows when it goes off, and no screen is told.
import type { Ack } from '../../shared/types.js'; import type { CandleResult, CandleTask, CandleView } from '../../shared/mini.js'; import { shuffle, type Rng } from '../deck.js'; import { Act, type Script } from './act.js'; import { no, yes, type Move, type Table } from './game.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const CANDLE = { rounds: 5, seconds: { light: 3, /** Only a ceiling, so that no screen knows the end. */ burn: 45, boom: 4.5, reveal: 9 }, /** How long it burns, in milliseconds. */ fuse: [10000, 20000], /** For everybody it did not go off on, and for the hand that threw it there. */ safe: 1, threw: 2, /** Taps to put out a flame. */ taps: 8, /** A phone that is gone lets go after this long. */ drop: 1500 };
const LOOKS: [string, string][] = [['cat-black', 'cat-ivory'], ['potion-green', 'potion-purple'], ['knight-wooden', 'knight-ivory'], ['rose-red', 'rose-cream'], ['candle-lit', 'candle-unlit'], ['chest-closed', 'chest-open'], ['red-book', 'teal-book']];
const THINGS: [string, string][] = [['raven', 'the raven'], ['skull', 'the skull'], ['pumpkin', 'the pumpkin'], ['violin', 'the violin'], ['telephone', 'the telephone'], ['umbrella', 'the umbrella'], ['cake', 'the cake'], ['top-hat', 'the hat'], ['padlock', 'the padlock'], ['teapot', 'the teapot'], ['globe', 'the globe'], ['hourglass', 'the hourglass'], ['birdcage', 'the birdcage'], ['telescope', 'the telescope'], ['gargoyle', 'the gargoyle'], ['brass-key', 'the key']];
/** Something to do with one thumb in two or three seconds. Never the same kind twice in a row. */
export function task(n: number, rng: Rng, last?: CandleTask['kind']): CandleTask {
  const kinds = (['taps', 'odd', 'find', 'order'] as const).filter(k => k !== last), kind = kinds[Math.floor(rng() * kinds.length)]; if (kind === 'taps') return { n, kind, need: CANDLE.taps };
  if (kind === 'order') return { n, kind, items: shuffle(['1', '2', '3', '4', '5', '6'], rng) }; if (kind === 'find') { const l = shuffle([...THINGS], rng).slice(0, 9), x = l[Math.floor(rng() * l.length)]; return { n, kind, items: l.map(t => t[0]), what: x[1] }; }
  const [a, b] = shuffle([...LOOKS[Math.floor(rng() * LOOKS.length)]], rng), at = Math.floor(rng() * 9); return { n, kind, items: Array.from({ length: 9 }, (_, i) => i === at ? b : a) };
}
/** Whether that solves it. */
export function solves(t: CandleTask, v: unknown): boolean { switch (t.kind) { case 'taps': return v === t.need; case 'order': return Array.isArray(v) && v.length === t.items!.length && v.every((x, i) => t.items![x as number] === String(i + 1)); case 'find': return THINGS.some(([p, w]) => w === t.what && t.items![v as number] === p); case 'odd': return typeof v === 'number' && t.items!.filter(x => x === t.items![v]).length === 1; } }

export class Candle extends Act<CandleView> {
  readonly id = 'candle' as const; private lap = 0; private holder = ''; private giver = ''; private task: CandleTask | null = null; private free = false; private n = 0; private passes = 0; private got = 0; private end = 0; private lost = 0; private burnt = new Map<string, number>(); private kills = new Map<string, number>(); private score = new Map<string, number>(); private killer = ''; private result: CandleResult | null = null; private victim = '';
  constructor(t: Table) { super(t, 'cdl', [['hold', 4300], ['task', 4800], ['throw', 4600], ['boom', 4600], ['safe', 4000]]); }
  protected enter() { this.lap = 0; this.victim = ''; this.burnt = new Map(this.who.map(id => [id, 0])); this.kills.clear(); this.score.clear(); this.result = null; this.light(); }
  /** Whoever it went off on has it first, and may take revenge. */
  private light() { this.lap++; this.passes = 0; this.giver = ''; const here = this.who.filter(id => this.t.here().includes(id)), l = here.length ? here : this.who; this.holder = l.includes(this.victim) ? this.victim : l[Math.floor(this.t.rng() * l.length)]; this.victim = ''; this.task = null; this.go('light', CANDLE.seconds.light); }
  private give(to: string, from: string) { this.holder = to; this.giver = from; this.free = false; this.got = this.t.at(); this.lost = 0; this.task = task(++this.n, this.t.rng, this.task?.kind); }
  protected turn() {
    switch (this.step) {
      case 'light': this.go('burn', CANDLE.seconds.burn); this.end = CANDLE.fuse[0] + this.t.rng() * (CANDLE.fuse[1] - CANDLE.fuse[0]); this.give(this.holder, ''); this.t.wake(250); return this.t.changed();
      case 'burn': return this.boom(); case 'boom': if (this.lap < CANDLE.rounds) return this.light(); this.count(); return this.go('reveal', CANDLE.seconds.reveal);
    }
  }
  tick() {
    if (this.step !== 'burn') return; const at = this.t.at(); if (at >= this.end) return this.boom();
    if (this.t.here().includes(this.holder)) this.lost = 0; else if (!this.lost) this.lost = at; else if (at - this.lost >= CANDLE.drop) { const l = this.targets().filter(id => this.t.here().includes(id)); if (l.length) { this.give(l[Math.floor(this.t.rng() * l.length)], ''); this.t.changed(); } }
    this.t.wake(Math.min(250, Math.max(10, this.end - at)));
  }
  private boom() { this.victim = this.holder; this.killer = this.giver; if (this.killer) this.kills.set(this.killer, (this.kills.get(this.killer) ?? 0) + 1); for (const id of this.who) if (id !== this.victim) this.score.set(id, (this.score.get(id) ?? 0) + (id === this.killer ? CANDLE.threw : CANDLE.safe)); this.burnt.set(this.victim, (this.burnt.get(this.victim) ?? 0) + 1); this.go('boom', CANDLE.seconds.boom); }
  /** Not straight back to whoever threw it, as long as there is anybody else. */
  private targets() { const l = this.who.filter(id => id !== this.holder), far = l.filter(id => id !== this.giver); return far.length ? far : l; }
  private count() { const rows = this.who.map(id => { const burnt = this.burnt.get(id) ?? 0; return { id, name: this.t.name(id), burnt, kills: this.kills.get(id) ?? 0, points: this.score.get(id) ?? 0 }; }).sort((a, b) => b.points - a.points || a.burnt - b.burnt), best = rows[0]?.points; this.result = { rows, winners: rows.filter(r => r.points === best).map(r => r.id) }; if (this.result.winners.length === rows.length) this.result.winners = []; }
  protected play(pid: string, type: string, m: Move): Ack {
    if (type !== 'solve' && type !== 'throw') return no('Unknown action.'); if (this.step !== 'burn') return no('Too late.', 'stale'); if (pid !== this.holder) return no('You do not have it any more.', 'gone');
    if (type === 'solve') { if (this.free) return yes; const x = m.value as { n?: unknown; v?: unknown } | undefined; if (x?.n !== this.task!.n) return no('That was the last one.', 'old'); /* nobody is that fast */ if (this.t.at() - this.got < 350) return no('Too fast.', 'fast'); if (solves(this.task!, x!.v)) { this.free = true; this.t.changed(); return yes; } this.got = this.t.at(); this.task = task(++this.n, this.t.rng, this.task!.kind); this.t.changed(); return no('Wrong!', 'wrong'); }
    if (!this.free) return no('First get it off your hands.', 'busy'); if (!m.target || !this.targets().includes(m.target)) return no('Pick somebody else.', 'target'); this.passes++; this.give(m.target, pid); this.t.changed(); return yes;
  }
  protected gone(pid: string) { this.burnt.delete(pid); if (this.killer === pid) this.killer = ''; if (this.result) this.result = { rows: this.result.rows.map(r => r.id === pid ? { ...r, id: '' } : r), winners: this.result.winners.filter(x => x !== pid) }; if (this.holder === pid && this.who.length) { if (this.giver === pid) this.giver = ''; const to = this.who[Math.floor(this.t.rng() * this.who.length)]; if (this.step === 'burn') this.give(to, ''); else if (this.step === 'light') this.holder = to; } }
  protected points() { return Object.fromEntries(this.result!.rows.filter(r => r.id && r.points).map(r => [r.id, r.points])); }
  protected show(v: CandleView, pid?: string) {
    v.lap = this.lap; v.laps = CANDLE.rounds; v.burnt = Object.fromEntries(this.burnt); if (this.step === 'light' || this.step === 'burn') v.holder = this.holder; if (this.step === 'burn') { v.passes = this.passes; if (this.giver) v.giver = this.giver; if (this.free) v.free = true; if (pid === this.holder) v.mine = this.free ? { targets: this.targets() } : { task: this.task! }; }
    if (this.step === 'boom') { v.victim = this.victim; if (this.killer) v.killer = this.killer; } if (this.result && (this.step === 'over' || this.step === 'reveal' && !pid)) v.result = this.result;
  }
  protected script(s: Script) { switch (this.step) { case 'light': return Math.max(2600, s.line(200, this.lap === 1 ? 'light' : this.lap === CANDLE.rounds ? 'last' : 'again') + 200); case 'boom': s.line(900, 'boom-now'); return 4200; case 'reveal': { s.put('hush', 0); s.put('score', 1300); return Math.max(7500, s.line(1500, this.result!.winners.length ? 'win' : 'none') + 1200); } default: return null; } }
}
