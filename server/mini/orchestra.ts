// The Infernal Orchestra. The television plays the song, every phone plays one instrument, and the server says what was played.
import type { Ack, Plan, Say } from '../../shared/types.js'; import type { OrchestraResult, OrchestraStep, OrchestraView } from '../../shared/mini.js'; import { CLICKS, judge, moodOf, NIGHT, notes, readTap, REACH, tally, type Chart, type Instrument, type Tap } from '../../shared/orchestra.js';
import { clipMs } from '../../shared/clips.js'; import { LINES } from '../../shared/voice.js'; import { no, yes, type MiniGame, type Move, type Table } from './game.js';
/** The numbers of the game. The timing windows are in shared/orchestra.ts. */
export const ORCHESTRA = {
  min: 3, seconds: { title: 5, tutorial: 30, reveal: 10, rest: 6, wait: 120 }, /** How much of the song the rehearsal plays. */ drill: 10000, /** Quiet after the last sound, for taps that are still on their way. */ tail: 1100, /** The baton, before the song. */ count: 2400,
  /** A perfect performance, in points for the show. */ most: 8, /** For the best musician. */ best: 2, /** Taps one phone may send in one performance. */ taps: 400,
};
/** Taps of the past are welcome, because a phone may lose the Wi-Fi for a moment. The future is not. */
const AHEAD = 150, PUSH = 250;

export class Orchestra implements MiniGame {
  readonly id = 'orchestra' as const; private step: OrchestraStep = 'title'; private set = new Set<string>(); private tunedIn = new Set<string>(); private who: string[] = []; private round = 0; private parts = new Map<string, Instrument>(); private taps = new Map<string, Map<number, Tap>>(); private result: OrchestraResult | null = null; private said = new Set<string>();
  /** When in this step the song begins, and how much of it is played. */ private zero = 0; private until = 0; private opening: Say[] = []; private shown = 0; /** Everybody has done this before, so there is no rehearsal either. */ private old = false;
  constructor(private t: Table, private chart: Chart = NIGHT) {}

  begin() { this.go('title', ORCHESTRA.seconds.title); }
  private go(step: OrchestraStep, seconds: number | null) { this.step = step; this.t.step(seconds); }
  /** A step with sound that has to be on time. First the host speaks, then the baton counts, then it begins. */
  private sound(step: 'tune' | 'drill' | 'play', cat: string, until: number) { const l = this.pick(`orc-${cat}`); this.opening = [{ at: 500, ...l }]; this.zero = Math.round(500 + clipMs(l.file) + 300 + (step === 'tune' ? 0 : ORCHESTRA.count)); this.until = until; this.taps.clear(); this.shown = 0; this.go(step, (this.zero + until + ORCHESTRA.tail) / 1000); }
  next() {
    const s = ORCHESTRA.seconds;
    switch (this.step) {
      case 'title': return this.agreed() ? this.enter() : (this.old = this.t.known(this.id)) ? this.go('ready', this.t.show ? s.wait : null) : this.go('tutorial', s.tutorial);
      case 'tutorial': this.old = false; this.t.learnt(this.id); return this.agreed() ? this.enter() : this.go('ready', this.t.show ? s.wait : null);
      case 'ready': if (this.agreed()) return this.enter(); if (this.t.show) this.t.close(); return;
      case 'tune': return this.old ? this.sound('play', 'play', this.chart.duration) : this.sound('drill', 'drill', ORCHESTRA.drill); case 'drill': return this.sound('play', 'play', this.chart.duration);
      case 'play': this.count(); return this.go('reveal', s.reveal);
      case 'reveal': this.t.pay(Object.fromEntries(this.result!.players.filter(p => p.id && p.points).map(p => [p.id, p.points]))); this.round++; return this.go('over', this.t.show ? s.rest : null);
      case 'over': case 'void': if (this.t.show) this.t.close(); return;
    }
  }
  private agreed() { const here = this.t.here(); return here.length >= ORCHESTRA.min && here.every(id => this.set.has(id)); }
  private enter() { this.who = this.t.here(); this.parts = new Map(this.who.map(id => [id, this.t.plays(id)])); this.tunedIn.clear(); this.result = null; this.sound('tune', 'tune', CLICKS.every * CLICKS.count); }
  /** Where the song is, by the clock of the server. */
  private song() { return this.t.at() - this.zero; }
  private played(id: string) { return [...this.taps.get(id)?.values() ?? []]; }
  /** Everybody against their own chart, so a part with fewer or easier notes is worth the same. The points of the show are a proposal; see docs/MINIGAMES.md. */
  private count() {
    const all = this.who.map(id => { const part = this.parts.get(id)!, l = notes(this.chart, part), taps = this.played(id); return { id, name: this.t.name(id), part, ...tally(l, judge(l, taps)), silent: !taps.length }; }), heard = all.filter(p => !p.silent), top = Math.max(0, ...all.map(p => p.skill));
    /* the band is everybody who played. A phone that died does not drag the others down */ const band = heard.length ? heard.reduce((s, p) => s + p.skill, 0) / heard.length : 0, best = top > 0 ? all.filter(p => p.skill === top).map(p => p.id) : [];
    this.result = { band, mood: heard.length ? moodOf(band) : null, best, players: all.map(({ run: _, ...p }) => ({ ...p, points: Math.round(p.skill * ORCHESTRA.most) + (best.includes(p.id) ? ORCHESTRA.best : 0) })).sort((a, b) => b.skill - a.skill) };
  }

  act(pid: string, type: string, m: Move): Ack {
    if (type === 'ready') { if (this.step !== 'tutorial' && this.step !== 'ready' && this.step !== 'title') return no('The concert has already begun.', 'stale'); if (m.value === false) this.set.delete(pid); else this.set.add(pid); this.t.changed(); return yes; }
    if (type === 'tutorial') { if (this.step !== 'ready') return no('Not now.', 'stale'); this.set.delete(pid); this.go('tutorial', ORCHESTRA.seconds.tutorial); return yes; }
    if (!this.who.includes(pid)) return no('You are in the audience this time. You are in the next one.', 'watching');
    if (type === 'tuned') { if (this.step !== 'tune') return no('The tuning is over.', 'stale'); this.tunedIn.add(pid); this.t.changed(); return yes; }
    if (type === 'taps') {
      if (this.step !== 'drill' && this.step !== 'play') return no('The music is over.', 'stale'); if (!Array.isArray(m.value)) return no('Those notes are not valid.'); const l = m.value.map(readTap); if (l.some(x => !x)) return no('Those notes are not valid.');
      const mine = this.taps.get(pid) ?? new Map<number, Tap>(); this.taps.set(pid, mine); const now = this.song(); let fresh = false;
      /* a number counts once; nothing from the future, nothing outside the song, and no faster than a hand can go */
      for (const { n, t } of l as { n: number; t: Tap }[]) { if (mine.has(n) || mine.size >= ORCHESTRA.taps || t.at > now + REACH + AHEAD || t.at < -REACH - 1000 || t.at > this.until + ORCHESTRA.tail) continue; if ([...mine.values()].some(o => Math.abs(o.at - t.at) < 30)) continue; mine.set(n, t); fresh = true; }
      /* the television wants to see it soon, but not a hundred times a second */ if (fresh && this.t.now() - this.shown >= PUSH) { this.shown = this.t.now(); this.t.changed(); } return yes;
    }
    return no('Unknown action.');
  }
  host(order: string): Ack {
    if (order === 'tutorial') { if (this.step !== 'ready') return no('The tutorial can be played again before the concert begins.'); this.go('tutorial', ORCHESTRA.seconds.tutorial); return yes; }
    if (order === 'leave') { if (this.step !== 'ready' || !this.t.show) return no('Not now.'); this.t.close(); return yes; }
    if (order === 'round') { if (this.t.show) return no('The show goes on.'); if (this.step !== 'over' && this.step !== 'void') return no('Finish this concert first.'); this.set.clear(); this.go('ready', null); return yes; }
    return no('Unknown action.');
  }
  /** Skipping the song itself ends it early, and what was not played yet is not counted against anybody. */
  skip(): Ack { if (this.step === 'ready') return no('Everybody taps Ready on their own phone.'); if (!this.t.show && (this.step === 'over' || this.step === 'void')) return no('There is nothing to skip here.'); if (this.step === 'play') { this.go('void', this.t.show ? ORCHESTRA.seconds.rest : null); return yes; } this.next(); return yes; }
  done() { switch (this.step) { case 'tutorial': case 'ready': return this.t.here().length >= ORCHESTRA.min ? (id: string) => this.set.has(id) : null; case 'tune': return (id: string) => !this.who.includes(id) || this.tunedIn.has(id); default: return null; } }
  left(pid: string) {
    this.set.delete(pid); if (!this.who.includes(pid)) return; this.who = this.who.filter(x => x !== pid); this.taps.delete(pid); if (this.result) this.result = { ...this.result, best: this.result.best.filter(x => x !== pid), players: this.result.players.map(p => p.id === pid ? { ...p, id: '' } : p) };
    if (!this.who.length && ['tune', 'drill', 'play'].includes(this.step)) this.go('void', this.t.show ? ORCHESTRA.seconds.rest : null);
  }

  view(pid?: string): OrchestraView {
    const s = this.step, v: OrchestraView = { id: 'orchestra', step: s, who: ['title', 'tutorial', 'ready'].includes(s) ? this.t.here() : this.who, round: this.round, need: ORCHESTRA.min }; if (this.t.show) v.show = true;
    if (s === 'title' || s === 'tutorial') return v; v.parts = Object.fromEntries((s === 'ready' ? this.t.here() : this.who).map(id => [id, s === 'ready' ? this.t.plays(id) : this.parts.get(id)!]));
    if (s === 'tune' || s === 'drill' || s === 'play') { v.zero = this.zero; v.until = this.until; if (this.t.rate !== 1) v.rate = this.t.rate; }
    if (s === 'drill' || s === 'play') { /* the television judges them itself, with the same rules, so a mistake shows at once */ const pack = (id: string) => this.played(id).flatMap(t => [t.at, t.lane]); if (!pid) v.taps = Object.fromEntries(this.who.map(id => [id, pack(id)])); else if (this.who.includes(pid)) v.taps = { [pid]: pack(pid) }; }
    if (this.result && (s === 'over' || s === 'reveal' && !pid)) v.result = this.result; return v;
  }
  private pick(cat: string) { const all = LINES[cat].map((_, i) => `${cat}-${i + 1}`); let l = all.filter(f => !this.said.has(f)); if (!l.length) { all.forEach(f => this.said.delete(f)); l = all; } const f = l[Math.floor(this.t.rng() * l.length)]; this.said.add(f); return { file: f, text: LINES[cat][all.indexOf(f)] }; }
  plan(): Plan | null {
    const say: Say[] = [], beats: { name: string; at: number }[] = []; const line = (at: number, cat: string) => { const l = this.pick(`orc-${cat}`); say.push({ at: Math.round(at), ...l }); return at + clipMs(l.file); }, put = (name: string, at: number) => beats.push({ name, at: Math.round(at) });
    switch (this.step) {
      case 'title': return { ms: Math.round(line(1300, 'title') + 700), say };
      case 'tutorial': { let t = 0; for (const [i, c] of ['band', 'notes', 'tap', 'late', 'best', 'go'].entries()) { put(`t${i + 1}`, t); t = Math.max(t + [4500, 4500, 6300, 4500, 4500, 2700][i], line(t + 350, `t-${c}`) + 350); } return { ms: Math.round(t), beats, say }; }
      case 'ready': line(400, 'ready'); return { ms: 0, say }; case 'tune': case 'drill': case 'play': return { ms: 0, say: this.opening };
      case 'void': say.push({ at: 500, file: 'imp-void-1', text: LINES['imp-void'][0] }); return { ms: 0, say };
      case 'reveal': { const r = this.result!; put('bow', 0); put('band', 1500); let t = Math.max(4200, line(2300, r.mood ?? 'silent') + 500); if (r.best.length) { put('best', t); t = Math.max(t + 2600, line(t + 400, r.best.length > 1 ? 'tie' : 'best') + 300); } put('pay', t); return { ms: Math.round(t + 3000), beats, say }; }
      default: return null;
    }
  }
}
