// The Devil's Alibi. One absurd charge, everybody writes an excuse, the excuses go up without names, and the room votes for the funniest.
import type { Ack, Plan } from '../../shared/types.js'; import { EXCUSE, letters, type AlibiView } from '../../shared/mini.js'; import { LINES } from '../../shared/voice.js'; import { ballots } from '../../shared/beats.js'; import type { Shelf } from '../memory.js'; import { no, yes, type Move, type Table } from './game.js'; import { Contest, type Rules } from './contest.js'; import type { Charge } from '../../content/mini/charges.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const ALIBI = {
  /** Fewer than this and a vote has no choice in it. */ min: 3,
  seconds: { title: 5, tutorial: 30, charge: 5, write: 35, parade: 5, gallery: 9, vote: 15, reveal: 11, /** How long an act of the show stays on the last picture. */ rest: 5, /** How long the show waits for the last person to tap Ready. Then it goes on without this act. */ wait: 120 },
  /** Points for each vote. */ vote: 2, /** Extra for the most votes. */ best: 2, /** No round is worth more than this. */ most: 10,
} satisfies Rules;
/** One line of text, without line breaks, invisible steering characters or doubled spaces. Everything a person can see stays as it was typed. */
export const tidyExcuse = (v: unknown) => typeof v === 'string' ? v.normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069\ufeff]/gu, ' ').replace(/\s+/g, ' ').trim() : '';
/** Something a jury can read. */ const fair = (t: string) => /[\p{L}\p{N}\p{P}\p{S}]/u.test(t) && letters(t).length <= EXCUSE;
/** How long an excuse stays on the television by itself. */
export const readMs = (text: string) => Math.min(10500, Math.max(4300, 2700 + letters(text).length * 58));

export class Alibi extends Contest {
  readonly id = 'alibi' as const; protected words = { over: 'The court has stopped listening.', closed: 'Your alibi is already in.', pick: 'Pick one of the alibis.', one: 'alibi' };
  constructor(t: Table, charges: readonly Charge[], used: Shelf) { super(t, charges, used, ALIBI); }
  /** What is being typed by those who have not sent it, or have taken it back. */ private drafts = new Map<string, string>();
  protected open() { this.drafts.clear(); }
  /** Time is up: what stands on a phone counts. */ protected shut() { for (const id of this.who) { const t = this.drafts.get(id); if (t && !this.texts.has(id)) this.texts.set(id, t); } this.drafts.clear(); }
  left(pid: string) { this.drafts.delete(pid); super.left(pid); }
  /** As long as the writing goes on, a text can be sent, taken back and sent again. */
  protected make(pid: string, type: string, m: Move): Ack {
    if (!['excuse', 'draft', 'edit'].includes(type)) return no('Unknown action.'); if (this.step !== 'write') return no(this.words.over, 'stale');
    if (type === 'edit') { const t = this.texts.get(pid); if (t !== undefined) { this.texts.delete(pid); this.drafts.set(pid, t); this.t.changed(); } return yes; }
    if (type === 'draft') { const t = tidyExcuse(m.value); if (this.texts.has(pid)) return yes; if (fair(t)) this.drafts.set(pid, t); else this.drafts.delete(pid); return yes; }
    const x = tidyExcuse(m.value); if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(x)) return no('Write something first.', 'empty'); if (letters(x).length > EXCUSE) return no(`Keep it under ${EXCUSE + 1} letters.`, 'long'); this.drafts.delete(pid); return this.hand(pid, x);
  }
  view(pid?: string): AlibiView { const v: AlibiView = { id: 'alibi', ...this.look(pid) }; if (v.step === 'write' && v.mine && this.drafts.has(pid!)) v.mine.draft = this.drafts.get(pid!); return v; }
  plan(): Plan | null {
    const { say, beats, line, put } = this.script('alb');
    switch (this.step) {
      case 'title': return { ms: Math.round(line(1300, 'title') + 700), say };
      case 'tutorial': { let t = 0; for (const [i, c] of ['crime', 'excuse', 'names', 'pick', 'prize'].entries()) { put(`t${i + 1}`, t); t = Math.max(t + 4600, line(t + 400, c) + 350); } return { ms: Math.round(t + 300), beats, say }; }
      case 'ready': line(400, 'ready'); return { ms: 0, say };
      case 'charge': { const end = line(300, 'charge'); put('hush', 0); const at = Math.max(900, end - 900); put('read', at); return { ms: Math.round(at + 2200 + this.charge!.text.en.length * 42), beats, say }; }
      case 'write': line(500, 'write'); line(ALIBI.seconds.write * 1000 * .55, 'wait'); return { ms: 0, say };
      case 'parade': {
        put('hush', 0); let t = line(200, 'parade') + 300; const n = this.entries.length, /* a crowd's excuses take no longer than those of ten people */ pace = Math.min(1, 10 / n);
        /* he has something to say about every second one, or all of them when there are few */ this.entries.forEach((e, i) => { put(`p${i + 1}`, t); const read = readMs(e.text) * pace; t = n < 4 || (n > 10 ? i % 3 === 2 : i % 2) ? Math.max(t + read, line(t + read * .7, 'react') + 350) : t + read; }); return { ms: Math.round(t), beats, say };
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
