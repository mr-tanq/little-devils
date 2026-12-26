// The Devil Among Us. Everybody but one gets the same word. One clue each, a minute of real talk, one secret vote.
import type { Ack, Plan, Say } from '../../shared/types.js'; import { CLUE, type ImpostorResult, type ImpostorStep, type ImpostorView } from '../../shared/mini.js';
import { clipMs } from '../../shared/clips.js'; import { LINES } from '../../shared/voice.js'; import { ballots } from '../../shared/beats.js'; import { shuffle } from '../deck.js';
import { unmet, type Shelf } from '../memory.js'; import { no, yes, type MiniGame, type Move, type Table } from './game.js'; import type { Word } from '../../content/mini/words.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const RULES = {
  /** Fewer than this and one vote decides everything. */ min: 3,
  seconds: { title: 5, tutorial: 30, role: 5, clue: 20, talk: 60, more: 30, vote: 15, reveal: 13, /** How long an act of the show stays on the last picture. */ rest: 5, /** How long the show waits for the last person to tap Ready. Then it goes on without this act. */ wait: 120 },
  /** How often the host may make the discussion longer. */ extensions: 2,
  /** What each player who voted for the caught devil gets. */ catch: 10,
  /** What a devil who got away gets. */ escape: 10,
};
const LOCALE = 'en';
/** The same word, whatever the accents, capitals, spaces and full stops. */
export const plain = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Whether a clue simply says the word: on its own, inside a sentence, run together or in the plural. */
export function says(clue: string, w: Word): boolean {
  const c = plain(clue), tight = c.replace(/ /g, ''); return [w.text[LOCALE], ...(w.also ?? [])].some(x => { const t = plain(x), k = t.replace(/ /g, ''); return [t, `${t}s`, `${t}es`].some(y => ` ${c} `.includes(` ${y} `)) || [k, `${k}s`, `${k}es`].includes(tight); });
}
const tidy = (v: unknown) => typeof v === 'string' ? v.normalize('NFC').replace(/[\p{C}<>]/gu, ' ').replace(/\s+/g, ' ').trim() : '';

export class Impostor implements MiniGame {
  readonly id = 'impostor' as const; private step: ImpostorStep = 'title'; private who: string[] = []; private set = new Set<string>(); private word: Word | null = null; private devil = '';
  private clues = new Map<string, string>(); private votes = new Map<string, string>(); private more = 0; private round = 0; private silent = false; private result: ImpostorResult | null = null; private order: string[] = [];
  /** `used` belongs to the host: a word that has been played does not come back until all the others have been. */
  constructor(private t: Table, private words: readonly Word[], private used: Shelf) {}

  begin() { this.go('title', RULES.seconds.title); }
  private go(step: ImpostorStep, seconds: number | null) { this.step = step; this.t.step(seconds); }
  next() {
    const s = RULES.seconds;
    switch (this.step) {
      case 'title': if (this.agreed()) return this.deal(); if (this.t.known(this.id)) return this.go('ready', this.t.show ? s.wait : null); return this.go('tutorial', s.tutorial);
      case 'tutorial': this.t.learnt(this.id); if (this.agreed()) return this.deal(); return this.go('ready', this.t.show ? s.wait : null);
      case 'ready': if (this.agreed()) return this.deal(); if (this.t.show) this.t.close(); return;
      case 'role': return this.go('clue', s.clue);
      case 'clue': this.order = shuffle(this.who, this.t.rng); return this.go('talk', s.talk);
      case 'talk': return this.go('vote', s.vote);
      case 'vote': if (!this.count()) { this.silent = true; return this.off(); } return this.go('reveal', s.reveal);
      case 'reveal': this.t.pay(this.result!.points); this.round++; return this.go('over', this.t.show ? s.rest : null);
      case 'over': case 'void': if (this.t.show) this.t.close(); return;
    }
  }
  private agreed() { const here = this.t.here(); return here.length >= RULES.min && here.every(id => this.set.has(id)); }
  /** Only now, with everybody ready, is there a word and a devil. */
  private deal() {
    const left = unmet(this.words, this.used); this.word = left[Math.floor(this.t.rng() * left.length)]; this.used.add(this.word.id); this.who = this.t.here(); this.devil = this.who[Math.floor(this.t.rng() * this.who.length)];
    this.clues.clear(); this.votes.clear(); this.result = null; this.silent = false; this.more = RULES.extensions; this.go('role', RULES.seconds.role);
  }
  /** Called off, without points. */
  private off() { this.word = null; this.devil = ''; this.go('void', this.t.show ? RULES.seconds.rest : null); }
  /** False when nobody voted. A tie lets the devil go. */
  private count() {
    const votes: Record<string, number> = {}, cast: Record<string, string> = {}; for (const [by, on] of this.votes) if (this.who.includes(by) && this.who.includes(on)) { votes[on] = (votes[on] ?? 0) + 1; cast[by] = on; } if (!Object.keys(cast).length) return false;
    const most = Math.max(...Object.values(votes)), top = this.who.filter(id => votes[id] === most), caught = top.length === 1 && top[0] === this.devil;
    const winners = caught ? this.who.filter(id => id !== this.devil && this.votes.get(id) === this.devil) : [this.devil];
    this.result = { impostor: this.devil, word: this.word!.text[LOCALE], votes, by: cast, top, caught, winners, points: Object.fromEntries(winners.map(id => [id, caught ? RULES.catch : RULES.escape])) }; return true;
  }

  act(pid: string, type: string, m: Move): Ack {
    if (type === 'ready') { if (this.step !== 'tutorial' && this.step !== 'ready' && this.step !== 'title') return no('The round has already begun.', 'stale'); if (m.value === false) this.set.delete(pid); else this.set.add(pid); this.t.changed(); return yes; }
    if (type === 'tutorial') { if (this.step !== 'ready') return no('Not now.', 'stale'); this.set.delete(pid); this.go('tutorial', RULES.seconds.tutorial); return yes; }
    if (!this.who.includes(pid)) return no('You are watching this round. You are in the next one.', 'watching');
    if (type === 'clue') {
      if (this.step !== 'clue') return no('Clues are closed.', 'stale'); if (this.clues.has(pid)) return no('Your clue is already in.', 'dup');
      const c = tidy(m.value); if (!plain(c)) return no('Write a word first.'); if ([...c].length > CLUE) return no(`Keep it under ${CLUE + 1} letters.`);
      /* the devil is never told that this was the word */ if (pid !== this.devil && says(c, this.word!)) return no('That is the secret word. Give a clue instead.', 'word');
      this.clues.set(pid, c); this.t.changed(); return yes;
    }
    if (type === 'vote') {
      if (this.step !== 'vote') return no('Voting is closed.', 'stale'); if (this.votes.has(pid)) return no('Your vote is already in.', 'dup');
      if (!m.target || !this.who.includes(m.target)) return no('Pick somebody who is playing.'); if (m.target === pid) return no('You cannot vote for yourself.');
      this.votes.set(pid, m.target); this.t.changed(); return yes;
    }
    return no('Unknown action.');
  }
  host(order: string): Ack {
    if (order === 'tutorial') { if (this.step !== 'ready') return no('The tutorial can be played again before the round begins.'); this.go('tutorial', RULES.seconds.tutorial); return yes; }
    if (order === 'more') { if (this.step !== 'talk') return no('There is no discussion right now.'); if (!this.more) return no('That is long enough. Time to vote.'); this.more--; this.t.extend(RULES.seconds.more); return yes; }
    if (order === 'leave') { if (this.step !== 'ready' || !this.t.show) return no('Not now.'); this.t.close(); return yes; }
    if (order === 'round') { if (this.t.show) return no('The show goes on.'); if (this.step !== 'over' && this.step !== 'void') return no('Finish this round first.'); this.set.clear(); this.go('ready', null); return yes; }
    return no('Unknown action.');
  }
  skip(): Ack {
    if (['title', 'tutorial', 'talk', 'reveal'].includes(this.step)) { this.next(); return yes; }
    if (this.t.show && (this.step === 'over' || this.step === 'void')) { this.next(); return yes; }
    return no(this.step === 'ready' ? 'Everybody taps Ready on their own phone.' : 'There is nothing to skip here.');
  }
  done() { switch (this.step) { case 'title': return null; case 'tutorial': case 'ready': return this.t.here().length >= RULES.min ? (id: string) => this.set.has(id) : null; case 'clue': return (id: string) => !this.who.includes(id) || this.clues.has(id); case 'vote': return (id: string) => !this.who.includes(id) || this.votes.has(id); default: return null; } }
  left(pid: string) {
    this.set.delete(pid); if (!this.who.includes(pid)) return; this.who = this.who.filter(x => x !== pid); this.order = this.order.filter(x => x !== pid); this.clues.delete(pid); this.votes.delete(pid); for (const [by, on] of this.votes) if (on === pid) this.votes.delete(by);
    /* after the vote the result stands. Before it, a round without its devil, or with too few people, is called off, and nobody hears why. */ if (['role', 'clue', 'talk', 'vote'].includes(this.step) && (pid === this.devil || this.who.length < RULES.min)) this.off();
  }

  view(pid?: string): ImpostorView {
    const s = this.step, v: ImpostorView = { id: 'impostor', step: s, who: ['title', 'tutorial', 'ready'].includes(s) ? this.t.here() : this.who, round: this.round, need: RULES.min };
    if (this.t.show) v.show = true; if (s === 'void' && this.silent) v.silent = true;
    if (['talk', 'vote', 'reveal', 'over'].includes(s)) v.clues = this.order.map(id => ({ id, text: this.clues.get(id) ?? null })); if (s === 'talk') v.more = this.more;
    /* the television plays the reveal; a phone gets it when the show is over, so nobody reads the end first */ if (this.result && (s === 'over' || s === 'reveal' && !pid)) v.result = this.result;
    if (pid && this.who.includes(pid) && ['role', 'clue', 'talk', 'vote'].includes(s)) v.mine = pid === this.devil ? { role: 'devil', clue: this.clues.get(pid), vote: this.votes.get(pid) } : { role: 'innocent', word: this.word!.text[LOCALE], clue: this.clues.get(pid), vote: this.votes.get(pid) };
    return v;
  }
  plan(): Plan | null {
    const say: Say[] = [], beats: { name: string; at: number }[] = []; const line = (at: number, cat: string) => { const f = `${cat}-1`; say.push({ at: Math.round(at), file: f, text: LINES[cat][0] }); return at + clipMs(f); };
    switch (this.step) {
      case 'title': { const end = line(1300, 'imp-title'); return { ms: end + 700, say }; }
      case 'tutorial': { let t = 0; for (const [i, c] of ['imp-word', 'imp-clue', 'imp-talk', 'imp-vote', 'imp-end'].entries()) { beats.push({ name: `t${i + 1}`, at: Math.round(t) }); t = Math.max(t + 4600, line(t + 400, c) + 350); } return { ms: Math.round(t + 300), beats, say }; }
      case 'ready': line(400, 'imp-ready'); return { ms: 0, say }; case 'role': line(200, 'imp-role'); return { ms: 0, say }; case 'talk': line(500, 'imp-open'); return { ms: 0, say }; case 'vote': line(200, 'imp-point'); return { ms: 0, say }; case 'void': line(500, 'imp-void'); return { ms: 0, say };
      case 'reveal': {
        const r = this.result!, n = ballots(r.votes).length, put = (name: string, at: number) => beats.push({ name, at: Math.round(at) }); put('hush', 0); let t = Math.max(1300, line(150, 'imp-count') + 150);
        for (let i = 0; i < n; i++) { put(`b${i + 1}`, t); t += Math.min(420, 2400 / n); } t += 350; put('top', t); t += 1500; put('who', t); t += 3000; put('devil', t); const end = line(t + 350, r.caught ? 'imp-caught' : r.top.length > 1 ? 'imp-tie' : 'imp-free'); t = Math.max(t + 2000, end - 700); put('word', t); t += 1500; put('winners', t); return { ms: Math.round(Math.max(t + 1700, end + 400)), beats, say };
      }
      default: return null;
    }
  }
}
