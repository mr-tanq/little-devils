// Drawing From Hell. Everybody draws the same ridiculous thing, the drawings go up without names, and the room votes for the funniest.
import type { Ack, Plan } from '../../shared/types.js'; import type { DrawingView } from '../../shared/mini.js'; import { ballots } from '../../shared/beats.js'; import { blank, decode } from '../../shared/drawing.js'; import type { Shelf } from '../memory.js'; import { no, yes, type Move, type Table } from './game.js'; import { Contest, type Rules, type Subject } from './contest.js';
/** The numbers of the game. The points are a proposal: see docs/MINIGAMES.md. */
export const DRAWING = {
  min: 3, seconds: { title: 5, tutorial: 30, charge: 5, write: 45, parade: 5, gallery: 10, vote: 15, reveal: 10, rest: 5, wait: 120 },
  /** Points for each vote. */ vote: 2, /** Extra for the most votes. */ best: 2, /** No round is worth more than this. */ most: 10,
} satisfies Rules;
export class Drawing extends Contest {
  readonly id = 'drawing' as const; protected words = { over: 'The paint is dry. No more drawing.', closed: 'Your masterpiece is already in.', pick: 'Pick one of the drawings.', one: 'drawing' };
  /** What is on each phone's paper right now, so nothing is lost with a phone or with the clock. */ private sheets = new Map<string, string>();
  constructor(t: Table, prompts: readonly Subject[], used: Shelf) { super(t, prompts, used, DRAWING); this.parades = false; }
  protected open() { this.sheets.clear(); }
  /** Time is up: whatever is on the paper counts. */
  protected shut() { for (const id of this.who) { const s = this.sheets.get(id); if (s && !this.texts.has(id) && !blank(decode(s)!)) this.texts.set(id, s); } this.sheets.clear(); }
  protected make(pid: string, type: string, m: Move): Ack {
    if (type !== 'sketch' && type !== 'draw') return no('Unknown action.'); const late = this.late(pid); if (late) return late;
    const l = decode(m.value); if (!l) return no('That drawing did not survive the trip. Try again.', 'bad'); if (type === 'sketch') { this.sheets.set(pid, m.value as string); return yes; }
    if (blank(l)) return no('Draw something first.', 'empty'); return this.hand(pid, m.value as string);
  }
  left(pid: string) { this.sheets.delete(pid); super.left(pid); }
  view(pid?: string): DrawingView { const v: DrawingView = { id: 'drawing', ...this.look(pid) }; if (v.step === 'write' && v.mine && !v.mine.text) { const s = this.sheets.get(pid!); if (s) v.mine.sketch = s; } return v; }
  plan(): Plan | null {
    const { say, beats, line, put } = this.script('drw'), n = this.entries.length;
    switch (this.step) {
      case 'title': return { ms: Math.round(line(1300, 'title') + 700), say };
      case 'tutorial': { let t = 0; for (const [i, c] of ['prompt', 'tools', 'names', 'pick', 'prize'].entries()) { put(`t${i + 1}`, t); t = Math.max(t + (i === 1 ? 5600 : 4600), line(t + 350, c) + 350); } return { ms: Math.round(t + 200), beats, say }; }
      case 'ready': line(400, 'ready'); return { ms: 0, say };
      case 'charge': { const end = line(200, 'charge'); put('hush', 0); const at = Math.max(700, end - 700); put('read', at); return { ms: Math.max(5000, Math.round(at + 3000)), beats, say }; }
      case 'write': line(500, 'draw'); line(DRAWING.seconds.write * 1000 * .5, 'wait'); line(DRAWING.seconds.write * 1000 - 9500, 'hurry'); return { ms: 0, say };
      /* each one large for a moment, then all of them */ case 'gallery': { put('hush', 0); let t = line(200, 'gallery') + 200; const each = Math.min(3400, (22000 - t) / n); for (let i = 0; i < n; i++) { put(`p${i + 1}`, t); if (i % 3 === 1 || n < 4 && i) line(t + 700, 'react'); t += each; } put('all', t); return { ms: Math.round(Math.max(t + 5000, line(t + 700, 'talk') + 700)), beats, say }; }
      case 'vote': line(200, 'vote'); return { ms: 0, say };
      case 'void': if (this.silent) line(500, 'empty'); else { const l = this.script('imp'); l.line(500, 'void'); return { ms: 0, say: l.say }; } return { ms: 0, say };
      case 'reveal': {
        const r = this.result!, b = ballots(Object.fromEntries(r.entries.map(e => [e.id, e.votes]))).length; put('hush', 0); let t = 500;
        if (b) { t = 1100; for (let i = 0; i < b; i++) { put(`b${i + 1}`, t); t += Math.min(420, 2100 / b); } t += 500; }
        put('names', t); t += 2100; put('winner', t); const end = line(t + 300, r.lone ? 'lone' : r.mute ? 'mute' : r.winners.length > 1 ? 'tie' : 'win'); t += 1700; put('points', t); return { ms: Math.round(Math.max(t + 2200, end + 500)), beats, say };
      }
      default: return null;
    }
  }
}
