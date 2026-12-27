// Pillow Fight in Hell. Everybody chooses at the same time and in secret: hit somebody, hide under the bed, or grab another pillow. Then it all happens at once.
import type { Ack } from '../../shared/types.js'; import type { PillowBlow, PillowFighter, PillowMove, PillowResult, PillowView } from '../../shared/mini.js'; import { Act, type Script } from './act.js'; import { no, yes, type Move, type Table } from './game.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const PILLOW = { laps: 7, /** From this round on the bed is gone. */ wild: 6, seconds: { aim: 9, fight: 12, reveal: 9 }, hearts: 3, /** At the start, and the most two arms can hold. */ pillows: 1, arms: 3, /** For a hit, for a ghost who helped, for standing at the end, and for every heart left then. */ hit: 1, haunt: 1, stand: 2, heart: 1, most: 10 };
interface Fighter extends PillowFighter { hits: number; haunts: number }

export class Pillow extends Act<PillowView> {
  readonly id = 'pillow' as const; private lap = 0; private all: Fighter[] = []; private choice = new Map<string, { move: PillowMove; target?: string }>(); private blows: PillowBlow[] = []; private moves: Record<string, 'hide' | 'grab' | 'hit' | 'none'> = {}; private bared: Record<string, string[]> = {}; private fell: string[] = []; private result: PillowResult | null = null;
  constructor(t: Table) { super(t, 'plw', [['pick', 4500], ['hide', 4600], ['grab', 4300], ['ghost', 4900], ['score', 4300]]); }
  private wild() { return this.lap >= PILLOW.wild; } private up() { return this.all.filter(f => f.hearts > 0); } private of(id: string) { return this.all.find(f => f.id === id); }
  protected enter() { this.lap = 0; this.all = this.who.map(id => ({ id, hearts: PILLOW.hearts, pillows: PILLOW.pillows, hits: 0, haunts: 0 })); this.result = null; this.fell = []; this.aim(); }
  private aim() { this.lap++; this.choice.clear(); this.blows = []; this.moves = {}; this.bared = {}; this.fell = []; /* once the bed is gone, there are pillows for everybody */ if (this.wild()) for (const f of this.up()) f.pillows = Math.max(1, f.pillows); this.go('aim', PILLOW.seconds.aim); }
  protected turn() { if (this.step === 'aim') { this.fight(); return this.go('fight', PILLOW.seconds.fight); } if (this.step === 'fight') { if (this.lap < PILLOW.laps && this.up().length > 1) return this.aim(); this.count(); return this.go('reveal', PILLOW.seconds.reveal); } }
  protected waits() { return this.step === 'aim' ? (id: string) => !this.who.includes(id) || this.choice.has(id) : null; }
  /** All at the same moment: two who go for each other both get hit. */
  private fight() {
    const up = this.up(), hides = new Set<string>(), hurt = new Map<string, number>();
    for (const [id, c] of this.choice) if (c.move === 'haunt' && c.target) (this.bared[c.target] ??= []).push(id);
    for (const f of up) { const c = this.choice.get(f.id); this.moves[f.id] = c?.move === 'hide' || c?.move === 'grab' || c?.move === 'hit' ? c.move : 'none'; if (c?.move === 'hide') { f.hid = true; if (!this.bared[f.id]) hides.add(f.id); } else delete f.hid; if (c?.move === 'grab') f.pillows = Math.min(PILLOW.arms, f.pillows + 1); }
    for (const f of up) { const c = this.choice.get(f.id); if (c?.move !== 'hit' || !c.target || !this.of(c.target)) continue; f.pillows--; const hit = !hides.has(c.target); this.blows.push({ by: f.id, to: c.target, hit }); if (hit) { f.hits++; hurt.set(c.target, (hurt.get(c.target) ?? 0) + 1); } }
    /* a pile of pillows takes one heart, not three: nobody is out before they had some fun */ for (const id of hurt.keys()) { const f = this.of(id)!; f.hearts--; for (const g of this.bared[id] ?? []) { const x = this.of(g); if (x) x.haunts++; } if (!f.hearts) { f.out = this.lap; this.fell.push(id); } }
  }
  private count() {
    const rows = this.all.filter(f => this.who.includes(f.id)).map(f => ({ id: f.id, name: this.t.name(f.id), hits: f.hits, hearts: f.hearts, haunts: f.haunts, points: Math.min(PILLOW.most, f.hits * PILLOW.hit + f.haunts * PILLOW.haunt + (f.hearts > 0 ? PILLOW.stand + f.hearts * PILLOW.heart : 0)) })).sort((a, b) => b.points - a.points || b.hearts - a.hearts || b.hits - a.hits), best = rows[0]?.points; const w = rows.filter(r => r.points === best).map(r => r.id); this.result = { rows, winners: w.length === rows.length ? [] : w };
  }
  protected play(pid: string, type: string, m: Move): Ack {
    if (type !== 'move') return no('Unknown action.'); if (this.step !== 'aim') return no('Too late.', 'stale'); const f = this.of(pid)!, move = m.value as PillowMove, on = m.target ? this.of(m.target) : undefined;
    if (!f.hearts) { if (move !== 'haunt') return no('You are a ghost now. Haunt somebody.', 'ghost'); if (!on || on.id === pid || !on.hearts) return no('Pick somebody who is still standing.', 'target'); this.choice.set(pid, { move, target: on.id }); this.t.changed(); return yes; }
    switch (move) {
      case 'hide': if (this.wild()) return no('The bed is gone!', 'bed'); if (f.hid) return no('Not twice in a row. It is full of crumbs.', 'again'); break;
      case 'grab': if (f.pillows >= PILLOW.arms) return no('You cannot carry any more.', 'full'); break;
      case 'hit': if (!f.pillows) return no('You have no pillow. Grab one.', 'empty'); if (!on || on.id === pid || !on.hearts) return no('Pick somebody who is still standing.', 'target'); break;
      default: return no('Unknown action.');
    }
    this.choice.set(pid, { move, ...(move === 'hit' ? { target: on!.id } : {}) }); this.t.changed(); return yes;
  }
  protected gone(pid: string) { this.all = this.all.filter(f => f.id !== pid); this.choice.delete(pid); for (const [id, c] of this.choice) if (c.target === pid) this.choice.delete(id); this.blows = this.blows.filter(b => b.by !== pid && b.to !== pid); delete this.moves[pid]; this.fell = this.fell.filter(x => x !== pid); if (this.result) this.result = { rows: this.result.rows.map(r => r.id === pid ? { ...r, id: '' } : r), winners: this.result.winners.filter(x => x !== pid) }; }
  protected points() { return Object.fromEntries(this.result!.rows.filter(r => r.id && r.points).map(r => [r.id, r.points])); }
  protected show(v: PillowView, pid?: string) {
    v.lap = this.lap; v.laps = PILLOW.laps; if (this.wild()) v.wild = true; v.fighters = this.all.map(({ hits: _h, haunts: _g, ...f }) => ({ ...f })); if (this.step === 'fight') { v.blows = this.blows; v.moves = this.moves; v.bared = this.bared; v.fell = this.fell; }
    const c = pid ? this.choice.get(pid) : undefined; if (pid && this.step === 'aim') v.mine = c ? { move: c.move, ...(c.target ? { target: c.target } : {}) } : {}; if (this.result && (this.step === 'over' || this.step === 'reveal' && !pid)) v.result = this.result;
  }
  /** Everybody moves, the pillows fly one after another, and then we count the bodies. */
  protected script(s: Script) {
    switch (this.step) {
      case 'aim': if (this.lap === 1) s.line(300, 'first'); else if (this.lap === PILLOW.wild) s.line(300, 'wild'); else if (this.lap === PILLOW.laps) s.line(300, 'last'); return null;
      case 'fight': { s.put('moves', 0); const each = Math.max(330, Math.min(750, 5200 / Math.max(1, this.blows.length))); let t = 1300; this.blows.forEach((_, i) => { s.put(`b${i + 1}`, t); t += each; }); t += 550; s.put('sum', t); const n = this.blows.filter(b => b.hit).length; const end = s.line(t + 250, this.fell.length ? 'out' : !this.blows.length ? 'peace' : !n ? 'miss' : 'hit'); return Math.max(t + 2300, end + 500); }
      case 'reveal': { s.put('hush', 0); s.put('score', 1300); return Math.max(7500, s.line(1500, this.result!.winners.length ? 'win' : 'none') + 1200); } default: return null;
    }
  }
}
