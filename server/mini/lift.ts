// One More Floor. The lift goes down, the loot gets better, and the second warning of the same kind cuts the rope. Everybody decides in secret: out with what they have, or one more floor.
import type { Ack } from '../../shared/types.js'; import { HAZARDS, type Hazard, type LiftFloor, type LiftResult, type LiftView } from '../../shared/mini.js'; import { shuffle } from '../deck.js'; import { Act, type Script } from './act.js'; import { no, yes, type Move, type Table } from './game.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const LIFT = { trips: 3, seconds: { drop: 2.6, choose: 6, alone: 4.5, leave: 2.2, crash: 4.2, trip: 3.2, reveal: 9 }, /** How often each warning is in the shaft, and how many floors have loot. */ copies: 3, loot: 6, /** The deepest floor. Whoever gets there walks out. */ bottom: 7, /** The last trip pays this much more. */ last: 2, /** For the richest. The others get their share of it. */ most: 10 };
export class Lift extends Act<LiftView> {
  readonly id = 'lift' as const; private trip = 0; private floor = 0; private shaft: ('loot' | Hazard)[] = []; private seen: Hazard[] = []; private card: LiftFloor | null = null; private rug = 0; private inside: string[] = []; private carry = new Map<string, number>(); private bank = new Map<string, number>(); private choice = new Map<string, 'stay' | 'out'>(); private out: { id: string; coins: number }[] = []; private fell = false; private result: LiftResult | null = null;
  constructor(t: Table) { super(t, 'lft', [['lift', 4500], ['share', 4800], ['danger', 5000], ['choose', 4800], ['fall', 4300]]); }
  protected enter() { this.bank = new Map(this.who.map(id => [id, 0])); this.trip = 0; this.result = null; this.board(); }
  /** Everybody gets in again. */
  private board() { this.trip++; this.floor = 0; this.seen = []; this.rug = 0; this.fell = false; this.inside = [...this.who]; this.carry = new Map(this.who.map(id => [id, 0])); const rest = shuffle([...HAZARDS.flatMap(h => Array.from({ length: LIFT.copies }, () => h)), ...Array.from({ length: LIFT.loot - 1 }, () => 'loot' as const)], this.t.rng); /* the first floor is always a friendly one */ this.shaft = ['loot', ...rest]; this.down(); }
  private down() {
    this.choice.clear(); this.out = []; const x = this.shaft[this.floor++], n = this.inside.length; if (x === 'loot') { const deep = 2 + Math.floor(this.floor * .8) + Math.floor(this.t.rng() * 4), all = (deep * n + Math.floor(this.t.rng() * n)) * (this.trip === LIFT.trips ? LIFT.last : 1), each = Math.floor(all / n); this.rug += all - each * n; for (const id of this.inside) this.carry.set(id, this.carry.get(id)! + each); this.card = { kind: 'loot', coins: all, each }; }
    else { this.fell = this.seen.includes(x); if (!this.fell) this.seen.push(x); this.card = { kind: x }; } this.go('drop', LIFT.seconds.drop);
  }
  protected turn() {
    switch (this.step) {
      case 'drop': if (this.fell) { this.out = this.inside.map(id => ({ id, coins: this.carry.get(id)! })); this.inside = []; this.carry.clear(); return this.go('crash', LIFT.seconds.crash); } if (this.floor >= LIFT.bottom) { for (const id of this.inside) this.choice.set(id, 'out'); return this.leave(); } return this.go('choose', /* one alone does not keep the others waiting */ this.inside.length > 1 ? LIFT.seconds.choose : LIFT.seconds.alone);
      case 'choose': return this.leave();
      case 'leave': return this.inside.length ? this.down() : this.go('trip', LIFT.seconds.trip); case 'crash': return this.go('trip', LIFT.seconds.trip);
      case 'trip': if (this.trip < LIFT.trips) return this.board(); this.count(); return this.go('reveal', LIFT.seconds.reveal);
    }
  }
  /** Who gets out shares what lies under the rug. Whoever said nothing stays in. */
  private leave() { const l = this.inside.filter(id => this.choice.get(id) === 'out'); if (!l.length) return this.down(); const tip = Math.floor(this.rug / l.length); this.rug -= tip * l.length; this.out = l.map(id => ({ id, coins: this.carry.get(id)! + tip })); for (const x of this.out) this.bank.set(x.id, this.bank.get(x.id)! + x.coins); this.inside = this.inside.filter(id => !l.includes(id)); this.go('leave', LIFT.seconds.leave); }
  private count() { const top = Math.max(0, ...this.who.map(id => this.bank.get(id)!)), rows = this.who.map(id => { const coins = this.bank.get(id)!; return { id, name: this.t.name(id), coins, points: top ? Math.round(LIFT.most * coins / top) : 0 }; }).sort((a, b) => b.coins - a.coins); this.result = { rows, winners: top ? rows.filter(r => r.coins === top).map(r => r.id) : [] }; }
  protected play(pid: string, type: string, m: Move): Ack { if (type !== 'choose') return no('Unknown action.'); if (this.step !== 'choose') return no('Too late. The doors are closed.', 'stale'); if (!this.inside.includes(pid)) return no('You are already out.', 'out'); if (m.value !== 'stay' && m.value !== 'out') return no('That is not valid.'); this.choice.set(pid, m.value); this.t.changed(); return yes; }
  protected waits() { return this.step === 'choose' ? (id: string) => !this.inside.includes(id) || this.choice.has(id) : null; }
  protected gone(pid: string) { this.inside = this.inside.filter(x => x !== pid); this.out = this.out.filter(x => x.id !== pid); if (this.result) this.result = { rows: this.result.rows.map(r => r.id === pid ? { ...r, id: '' } : r), winners: this.result.winners.filter(x => x !== pid) }; if (!this.inside.length && (this.step === 'choose' || this.step === 'drop')) this.go('trip', LIFT.seconds.trip); }
  protected points() { return Object.fromEntries(this.result!.rows.filter(r => r.id && r.points).map(r => [r.id, r.points])); }
  protected show(v: LiftView, pid?: string) {
    v.trip = this.trip; v.trips = LIFT.trips; v.floor = this.floor; v.seen = this.seen; v.inside = this.inside; v.bank = Object.fromEntries(this.bank); if (this.card) /* the doors open on the television first */ if (!pid || this.step !== 'drop') v.card = this.card; const load = this.inside[0] && this.carry.get(this.inside[0]); if (load) v.load = pid && this.step === 'drop' && this.card?.each ? load - this.card.each : load;
    if (this.step === 'leave' || this.step === 'crash') v.out = this.out; if (pid && this.who.includes(pid)) v.mine = { choice: this.choice.get(pid) }; if (this.result && (this.step === 'over' || this.step === 'reveal' && !pid)) v.result = this.result;
  }
  protected script(s: Script) {
    switch (this.step) {
      case 'drop': { let t = 0; if (this.floor === 1) t = s.line(200, this.trip === LIFT.trips ? 'last' : 'board') - 700; t = Math.max(t, 0); s.put('fall', 0); s.put('open', t + 1100); const c = this.card!; if (this.fell) return t + 2400; const end = c.kind === 'loot' ? 0 : s.line(t + 1300, 'warn'); return Math.max(t + 2300, end ? end + 100 : 0); }
      case 'crash': s.line(700, 'crash'); return 4200; case 'leave': if (this.out.length && this.t.rng() < .35) return Math.max(2200, s.line(350, this.inside.length ? 'chicken' : 'empty') + 200); return 2400;
      case 'reveal': { s.put('hush', 0); s.put('score', 1300); const w = this.result!.winners.length; return Math.max(7500, s.line(1500, w > 1 ? 'tie' : w ? 'win' : 'none') + 1200); } default: return null;
    }
  }
}
