// The Cursed Derby. Every horse is a piece of furniture, and everybody secretly owns one. Each leg you push one or trip one, in front of everybody. In the end you say whose was whose.
import type { Ack } from '../../shared/types.js'; import { HORSES, type DerbyLeg, type DerbyResult, type DerbyView, type Horse } from '../../shared/mini.js'; import { FATES } from '../../content/mini/fates.js'; import { shuffle } from '../deck.js'; import { Act, type Script } from './act.js'; import { no, yes, type Move, type Table } from './game.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const DERBY = { laps: 6, seconds: { stable: 7, bet: 9, run: 7, accuse: 13, reveal: 12 }, /** What a horse runs by itself, and what luck may add. */ pace: 3, luck: 2, /** One push or trip among four people. In a bigger crowd each counts for less. */ shove: 3, /** The most the crowd can do to one horse in one leg. */ limit: 6, /** For your horse's place. */ places: [6, 4, 3, 2, 1, 0], /** For finding out whose horse it is, and for not being found out. */ right: 2, hidden: 2 };
/** How many run. There is always one that belongs to nobody, unless the room is full of owners. */ export const field = (n: number) => n <= 4 ? 5 : 6;

export class Derby extends Act<DerbyView> {
  readonly id = 'derby' as const; private lap = 0; private horses: Horse[] = []; private own = new Map<string, Horse>(); private at: Record<string, number> = {}; private bets = new Map<string, { horse: Horse; kind: 'push' | 'trip' }>(); private leg: DerbyLeg | null = null; private suspect = new Map<string, string>(); private guess = new Map<string, Horse>(); private told = new Set<number>(); private result: DerbyResult | null = null;
  constructor(t: Table) { super(t, 'drb', [['horse', 4600], ['push', 4800], ['seen', 5200], ['guess', 4800], ['pay', 4500]]); }
  protected enter() {
    this.lap = 0; this.leg = null; this.result = null; this.bets.clear(); this.guess.clear(); this.told.clear(); this.horses = shuffle(Object.keys(HORSES) as Horse[], this.t.rng).slice(0, field(this.who.length)); this.at = Object.fromEntries(this.horses.map(h => [h, 0]));
    /* evenly, so nobody has more helpers than they must */ const l: Horse[] = []; while (l.length < this.who.length) l.push(...shuffle([...this.horses], this.t.rng)); this.own = new Map(this.who.map((id, i) => [id, l[i]])); this.chain(); this.go('stable', DERBY.seconds.stable);
  }
  /** Everybody watches one person, and everybody is watched by one. */ private chain() { const l = shuffle([...this.who], this.t.rng); this.suspect = new Map(l.map((id, i) => [id, l[(i + 1) % l.length]])); }
  protected turn() {
    switch (this.step) {
      case 'stable': return this.bet(); case 'bet': this.run(); return this.go('run', DERBY.seconds.run);
      case 'run': return this.lap < DERBY.laps ? this.bet() : this.go('accuse', DERBY.seconds.accuse); case 'accuse': this.count(); return this.go('reveal', DERBY.seconds.reveal);
    }
  }
  private bet() { this.lap++; this.bets.clear(); this.go('bet', DERBY.seconds.bet); }
  protected waits() { return this.step === 'bet' ? (id: string) => !this.who.includes(id) || this.bets.has(id) : this.step === 'accuse' ? (id: string) => !this.who.includes(id) || this.guess.has(id) : null; }
  /** Pushes and trips, a little luck, and one act of fate. The last leg counts twice. */
  private run() {
    const r = this.t.rng, from = { ...this.at }, power = DERBY.shove * 4 / Math.max(4, this.who.length), sum: Record<string, number> = {}; for (const b of this.bets.values()) sum[b.horse] = (sum[b.horse] ?? 0) + (b.kind === 'push' ? power : -power);
    let left = FATES.map((_, i) => i).filter(i => !this.told.has(i)); if (!left.length) { this.told.clear(); left = FATES.map((_, i) => i); } const f = left[Math.floor(r() * left.length)], star = this.horses[Math.floor(r() * this.horses.length)], fate = this.lap > 1 && r() < .75 ? { horse: star, text: FATES[f].text, steps: FATES[f].steps } : undefined; if (fate) this.told.add(f);
    const twice = this.lap === DERBY.laps ? 2 : 1; for (const h of this.horses) { const push = Math.max(-DERBY.limit, Math.min(DERBY.limit, sum[h] ?? 0)); this.at[h] = Math.max(0, Math.round(10 * (from[h] + twice * (DERBY.pace + r() * DERBY.luck + push) + (fate?.horse === h ? fate.steps : 0))) / 10); }
    this.leg = { bets: [...this.bets].map(([by, b]) => ({ by, ...b })), from, to: { ...this.at }, ...(fate ? { fate } : {}) };
  }
  private count() {
    const order = [...this.horses].sort((a, b) => this.at[b] - this.at[a]), place = (h: Horse) => order.filter(o => this.at[o] > this.at[h]).length + 1, found = new Set([...this.guess].filter(([id, h]) => this.own.get(this.suspect.get(id)!) === h).map(([id]) => this.suspect.get(id)!));
    const rows = this.who.map(id => { const horse = this.own.get(id)!, p = place(horse), right = !!this.suspect.get(id) && this.guess.has(id) && this.own.get(this.suspect.get(id)!) === this.guess.get(id), hidden = !found.has(id); return { id, name: this.t.name(id), horse, place: p, right, hidden, points: (DERBY.places[p - 1] ?? 0) + (right ? DERBY.right : 0) + (hidden ? DERBY.hidden : 0) }; }).sort((a, b) => b.points - a.points || a.place - b.place), best = rows[0]?.points; const w = rows.filter(x => x.points === best).map(x => x.id);
    this.result = { places: order.map(h => ({ horse: h, place: place(h), backers: this.who.filter(id => this.own.get(id) === h) })), rows, winners: w.length === rows.length ? [] : w };
  }
  protected play(pid: string, type: string, m: Move): Ack {
    if (type === 'bet') { if (this.step !== 'bet') return no('They are already running.', 'stale'); const [kind, horse] = String(m.value).split(':'); if (kind !== 'push' && kind !== 'trip' || !this.horses.includes(horse as Horse)) return no('Pick a horse.', 'horse'); this.bets.set(pid, { kind, horse: horse as Horse }); this.t.changed(); return yes; }
    if (type === 'accuse') { if (this.step !== 'accuse') return no('Not now.', 'stale'); if (!this.horses.includes(m.value as Horse)) return no('Pick a horse.', 'horse'); this.guess.set(pid, m.value as Horse); this.t.changed(); return yes; } return no('Unknown action.');
  }
  protected gone(pid: string) {
    this.own.delete(pid); this.bets.delete(pid); this.guess.delete(pid); /* whoever watched them now watches the one they watched */ const next = this.suspect.get(pid), before = [...this.suspect].find(([, s]) => s === pid)?.[0]; this.suspect.delete(pid); if (before && next && before !== next) { this.suspect.set(before, next); this.guess.delete(before); } else if (before) this.suspect.delete(before);
    if (this.leg) this.leg = { ...this.leg, bets: this.leg.bets.filter(b => b.by !== pid) }; if (this.result) this.result = { places: this.result.places.map(p => ({ ...p, backers: p.backers.filter(x => x !== pid) })), rows: this.result.rows.map(r => r.id === pid ? { ...r, id: '' } : r), winners: this.result.winners.filter(x => x !== pid) };
  }
  protected points() { return Object.fromEntries(this.result!.rows.filter(r => r.id && r.points).map(r => [r.id, r.points])); }
  protected show(v: DerbyView, pid?: string) {
    v.lap = this.lap; v.laps = DERBY.laps; v.horses = this.horses; v.at = this.at; if (this.leg && this.step === 'run') v.leg = this.leg; const mine = pid ? this.own.get(pid) : undefined;
    if (pid && mine && !this.after()) { v.mine = { horse: mine }; const b = this.bets.get(pid), g = this.guess.get(pid); if (this.step === 'bet' && b) v.mine.bet = b; if (this.step === 'accuse') { v.mine.suspect = this.suspect.get(pid); if (g) v.mine.guess = g; } } if (this.result && (this.step === 'over' || this.step === 'reveal' && !pid)) v.result = this.result;
  }
  protected script(s: Script) {
    switch (this.step) {
      case 'stable': return Math.max(6500, s.line(300, 'stable') + 1500); case 'bet': if (this.lap === 1) s.line(300, 'first'); else if (this.lap === DERBY.laps) s.line(300, 'final'); return null;
      case 'run': { /* first who did what, then they run, then fate */ s.put('bets', 0); s.put('go', 1900); if (this.leg?.fate) s.put('fate', 3500); const end = s.line(2100, this.lap === DERBY.laps ? 'finish' : 'race'); return Math.max(this.leg?.fate ? 6600 : 5000, end + 500); }
      case 'accuse': s.line(300, 'accuse'); return null; case 'reveal': { s.put('hush', 0); this.result!.places.forEach((_, i) => s.put(`h${i + 1}`, 900 + i * 600)); const t = 900 + this.result!.places.length * 600 + 1900; s.put('score', t); return Math.max(t + 6000, s.line(t + 200, this.result!.winners.length ? 'win' : 'none') + 1200); } default: return null;
    }
  }
}
