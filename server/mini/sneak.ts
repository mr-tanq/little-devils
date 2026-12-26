// Don't Wake the Devil. Hold to sneak towards his treasure, let go before he opens his eyes. The noisier the room, the sooner he wakes.
import type { Ack } from '../../shared/types.js'; import type { Eye, SneakResult, SneakView } from '../../shared/mini.js'; import { COURSE, haste, where, type Sneaker } from '../../shared/stealth.js'; import { Act, type Script } from './act.js'; import { no, yes, type Move, type Table } from './game.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const SNEAK = {
  seconds: { line: 5, night: 75, reveal: 9 }, /** How often the server looks, in milliseconds. */ tick: 100,
  /** Eyes open: nobody can stop in no time. */ grace: 800, /** And a release may still be on its way. */ late: 300, /** Everybody is home or caught: long enough to see who fell last. */ fall: 1800,
  /** How deep he sleeps, and how fast that goes: a little by itself, more for everybody who moves, most for those who run. For four people; more share it. */ sleep: [3600, 7600], idle: .45, creep: .3, run: .75,
  /** He turns over. Then he wakes, or he does not. */ stir: [450, 1300], false: .34, /** Later in the night he sometimes wakes without any warning. */ sudden: .3, awake: [1700, 3000],
  /** In the order they reach the treasure. Everybody after that gets the last number. */ prize: [10, 8, 6, 5, 4, 3], /** Who was never caught and ran out of night gets one point for each of these. Who was caught gets nothing. */ part: 40,
};
export class Sneak extends Act<SneakView> {
  readonly id = 'sneak' as const; private run: Sneaker[] = []; private eye: Eye = 'asleep'; private until = 0; private depth = 0; private full = 1; private swept = false; private wakes = 0; private last = 0; private home = 0; private dawn = 0; private result: SneakResult | null = null; private pressed = new Map<string, number>();
  constructor(t: Table) { super(t, 'snk', [['hold', 4500], ['noise', 4800], ['stop', 4800], ['caught', 4300], ['prize', 4200]]); }
  private between([a, b]: number[]) { return a + this.t.rng() * (b - a); }
  protected enter() { this.run = this.who.map(id => ({ id, from: 0 })); this.result = null; this.home = this.dawn = 0; this.wakes = 0; this.last = 0; this.pressed.clear(); this.doze(); this.go('line', SNEAK.seconds.line); }
  private doze() { this.eye = 'asleep'; this.full = this.depth = this.between(SNEAK.sleep); }
  protected turn() { if (this.step === 'line') { this.go('sneak', SNEAK.seconds.night); return this.t.wake(SNEAK.tick); } if (this.step === 'sneak') this.finish(); }
  private finish() { const at = this.t.at(); for (const r of this.run) this.stop(r, at); const rows = this.run.map(r => ({ id: r.id, name: this.t.name(r.id), far: Math.floor(r.from), place: r.place, caught: r.caught, points: r.caught ? 0 : r.place ? SNEAK.prize[Math.min(r.place, SNEAK.prize.length) - 1] : Math.floor(r.from / SNEAK.part) })).sort((a, b) => (a.place ?? 99) - (b.place ?? 99) || Number(!!a.caught) - Number(!!b.caught) || b.far - a.far); this.result = { rows, winners: rows.filter(r => r.place === 1).map(r => r.id) }; this.go('reveal', SNEAK.seconds.reveal); }
  private stop(r: Sneaker, at: number) { r.from = where(r, at); r.since = undefined; if (r.from >= COURSE && !r.place) r.place = ++this.home; }
  /** That was that. */ private seen(r: Sneaker, at: number) { r.from = Math.min(COURSE - 1, where(r, at)); r.since = undefined; r.caught = true; }

  tick() {
    if (this.step !== 'sneak') return; const at = this.t.at(), dt = at - this.last; this.last = at; let news = false; const here = this.t.here(), level = this.level();
    for (const r of this.run) if (r.since !== undefined) { if (where(r, at) >= COURSE || !here.includes(r.id)) { this.stop(r, at); news = true; } }
    if (this.eye === 'asleep') { const loud = this.run.reduce((s, r) => s + (r.since === undefined ? 0 : SNEAK.creep + (SNEAK.run - SNEAK.creep) * haste(at - r.since)), 0) * 4 / Math.max(4, this.run.length); this.depth -= dt * (SNEAK.idle + loud); if (this.depth <= 0) { if (this.wakes > 1 && this.t.rng() < SNEAK.sudden) this.open(at); else { this.eye = 'stirs'; this.until = at + this.between(SNEAK.stir); } news = true; } else if (this.level() !== level) news = true; }
    else if (this.eye === 'stirs' && at >= this.until) { if (this.t.rng() < SNEAK.false && this.wakes) this.doze(); else this.open(at); news = true; }
    else if (this.eye === 'awake') { if (!this.swept && at >= this.woke + SNEAK.grace + SNEAK.late) { this.swept = true; for (const r of this.run) if (r.since !== undefined) { this.seen(r, at); news = true; } } if (at >= this.until && this.swept) { this.doze(); news = true; } }
    /* the last one still has all night */ if (!this.run.every(r => r.place || r.caught)) this.dawn = 0; else if (!this.dawn) this.dawn = at + SNEAK.fall; else if (at >= this.dawn) return this.finish();
    this.t.wake(SNEAK.tick); if (news) this.t.changed();
  }
  private woke = 0; private open(at: number) { this.eye = 'awake'; this.wakes++; this.swept = false; this.until = at + this.between(SNEAK.awake); this.woke = at; }
  /** How deep he still sleeps, from 3 to 1. Never more exact than that. */ private level(): 1 | 2 | 3 { const x = this.depth / this.full; return x > .62 ? 3 : x > .28 ? 2 : 1; }

  protected play(pid: string, type: string, m: Move): Ack {
    if (type !== 'hold') return no('Unknown action.'); if (this.step !== 'sneak') return no('Not now.', 'stale'); const r = this.run.find(x => x.id === pid)!, now = this.t.at(); if (r.place) return no('You are already there.', 'done');
    const said = (m.value as { on?: unknown; at?: unknown } | undefined) ?? {}; if (typeof said.on !== 'boolean') return no('That is not valid.');
    if (r.caught) return said.on ? no('He saw you. You are out.', 'out') : yes; if (said.on) { if (r.since !== undefined) return yes; /* nobody can hammer the button to stay on tiptoe */ if (now - (this.pressed.get(pid) ?? -999) < 150) return no('Slowly.', 'fast'); this.pressed.set(pid, now); if (this.eye === 'awake' && this.swept) this.seen(r, now); else r.since = now; this.t.changed(); return yes; }
    if (r.since === undefined) return yes; /* the finger was up a little before the news came */ const at = typeof said.at === 'number' && Number.isFinite(said.at) ? Math.max(r.since, Math.min(now, Math.max(now - SNEAK.late, said.at))) : now;
    if (this.eye === 'awake' && at > this.woke + SNEAK.grace) this.seen(r, now); else this.stop(r, at); this.t.changed(); return yes;
  }
  protected gone(pid: string) { this.run = this.run.filter(r => r.id !== pid); if (this.result) this.result = { rows: this.result.rows.map(r => r.id === pid ? { ...r, id: '' } : r), winners: this.result.winners.filter(x => x !== pid) }; }
  protected points() { return Object.fromEntries(this.result!.rows.filter(r => r.id && r.points).map(r => [r.id, r.points])); }
  protected show(v: SneakView, pid?: string) {
    if (this.t.rate !== 1) v.rate = this.t.rate; const mine = pid ? this.run.filter(r => r.id === pid) : this.run; if (this.step !== 'reveal' && this.step !== 'over' || !pid) v.run = mine.map(r => ({ ...r }));
    /* a phone does not know what he is doing: the room has to watch him */ if (!pid && this.step === 'sneak') { v.eye = this.eye; v.depth = this.level(); v.wakes = this.wakes; } if (this.result && (this.step === 'over' || this.step === 'reveal' && !pid)) v.result = this.result;
  }
  protected script(s: Script) { switch (this.step) { case 'line': return Math.max(3500, s.line(300, 'line') + 500); case 'sneak': return null; case 'reveal': { s.put('hush', 0); s.put('score', 1300); return Math.max(7500, s.line(1500, this.result!.winners.length ? 'win' : 'none') + 1200); } default: return null; } }
}
