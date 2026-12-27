import { spoils } from '../content/apart.js';
import type { Ack, Attack, Avatar, Award, Cast, Effect, Length, Option, Phase, Plan, Power, Question, Reveal, Settings, Verdict, View, Portrait, Extra } from '../shared/types.js';
import { BREAK, CHOICE, LAST, POWER, WORKS, type Topic } from '../shared/info.js';
import { bankFor, buildDeck, offer, plansFor, type BlockPlan, type Offer, shuffle, type Card, type Rng } from './deck.js';
import * as S from './scoring.js';
import { FEWEST, GAMES } from './mini/index.js'; import type { MiniGame, Table } from './mini/game.js'; import { MINI, type MiniId } from '../shared/mini.js'; import { PLAYS } from '../shared/orchestra.js';
import { Memory } from './memory.js'; import { Director } from './director.js'; import { pointsAt } from '../shared/beats.js'; import { verdict } from '../shared/voice.js';

export interface Clock { now(): number; set(fn: () => void, ms: number): unknown; clear(h: unknown): void }
export const realClock: Clock = { now: () => Date.now(), set: (f, ms) => setTimeout(f, ms), clear: h => clearTimeout(h as NodeJS.Timeout) };
/** The acts a mini-game may follow, the best place first. With more mini-games than places, a show plays the ones the room knows least. */
export const SPOTS: Record<Length, number[]> = { quick: [2], classic: [1, 3, 6], full: [3, 1, 5] };
/** One mini-game with its tutorial, a moment to get ready and the look back. */
const MINI_TIME = 185;
export const T = { INTRO: 8, DEAL: 9, /** From the second draw on. */ REDEAL: 5.5, POWER: 6, READ: 4, /** A kind of round everybody has already played tonight. */ REREAD: 2.2, OBSERVE: 8, CHOICE: 20, LOCKED: 1, FINAL_WAGER: 18, FINAL_QUESTION: 25, BLUFF_WRITE: 28, BLUFF_VOTE: 22,
  ANSWER: { pick: 20, almost: 22, blink: 18, real: 15, mystery: 21, order: 25, read: 18, who: 18, odd: 20, fake: 0 } as Record<Question['mechanic'], number>,
  REVEAL: { pick: 7.5, almost: 8.5, fake: 13, blink: 8.5, real: 7.5, mystery: 7.5, order: 8.5, read: 7.5, who: 10, odd: 7.5 } as Record<Question['mechanic'], number> };
export const MIN = 2, MAX = 12; const GRACE = 5000;
/** What each attack does to a phone. However many players pile on, it never lasts longer than this, so everybody can still answer. */
export const EFFECT = { ice: { ms: () => 5000, need: () => 10 }, wobble: { ms: () => 5000, need: () => 6 }, smoke: { ms: () => 7000, need: () => 10 }, voodoo: { ms: () => 4000, need: () => 0 } };
/** After an attack, answers stay shut this long on the server, in milliseconds. */ export const SETTLE = 600;
/** When everybody has written something, how long they may still change their mind. */ export const HOLD = 3500;
const DEFAULTS: Settings = { length: 'classic', difficulty: 'mixed', powers: true, pictures: true, pace: 'party' };

export interface Player { id: string; name: string; avatar: Avatar; token: string; score: number; ready: boolean; connected: boolean; lostAt: number; inventory: Power[]; streak: number; best: number; fooled: number; truths: number; stolen: number; firsts: number; /** The mini-games whose lesson this person has already had, here or in another room. */ taught: Set<MiniId>; photo: Buffer | null; photoV: number }
interface Sub { value: unknown }
type Live = Question & { liveOptions?: Option[]; liveCorrect?: string; liveOrder?: Option[] };
/** A lie on one line. */ const lie = (v: unknown) => typeof v === 'string' ? v.replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim() : '';
const fail = (error: string, code?: string): Ack => ({ ok: false, error, code }); const OK: Ack = { ok: true };
const PLAYING: Phase[] = ['POWER_SELECT', 'ATTACK', 'READ', 'OBSERVE', 'QUESTION', 'BLUFF_WRITE', 'BLUFF_VOTE', 'LOCKED', 'FINAL_WAGER', 'FINAL_QUESTION'];

/** When a question reaches a screen for the first time. */ const SHOWN: Phase[] = ['OBSERVE', 'QUESTION', 'BLUFF_WRITE', 'FINAL_QUESTION'];
/** What only a rehearsal has: its own questions, something to do before the show, and chosen cards for the pretend players. */
export interface Rehearsal { deck(): Card[]; /** What the subjects of The Devil's Choice ask. */ offer?(rng: Rng): Offer; before?(): void; hand?(id: string, block: number): Power[] }
export class Room {
  phase: Phase = 'LOBBY'; phaseId = 'p0'; revision = 0; startedAt = 0; deadline: number | null = null; paused: { left: number; at: number } | null = null;
  settings: Settings = { ...DEFAULTS }; players = new Map<string, Player>(); lastActivity: number; readonly createdAt: number;
  private seq = 0; private timer: unknown; private extra: unknown[] = []; private deck: Card[] = []; private index = -1; private q: Live | null = null;
  private subs = new Map<string, Sub>(); private fakes = new Map<string, string>(); /** What is on the phones of those who have not sent it, or have taken it back. */ private drafts = new Map<string, string>(); /** The real end of the writing, while the last seconds run because everybody is done. */ private hold: number | null = null; private options: S.BluffOption[] = []; private wagers = new Map<string, number>(); private skipNext = false;
  private intents: S.Intent[] = []; private passed = new Set<string>(); private attacks: Attack[] = []; private casts: Cast[] = []; /** Everybody whose answer was accepted, in that order. */ private queue: string[] = []; private took = new Map<string, number>();
  private effects = new Map<string, Effect[]>(); /** When somebody got rid of an attack. */ private freed = new Map<string, number>(); private burned = new Map<string, string[]>(); private cursed = new Map<string, string[]>();
  private reveal: Reveal | null = null; private skipped = false; private assets = new Map<string, string>(); private url: string | undefined; private closed = false;
  constructor(readonly code: string, readonly hostToken: string, private bank: Question[], private clock: Clock, private rng: Rng, private id: (n: number) => string, public onChange: () => void = () => {}, private speed = 1, readonly rehearsal?: Rehearsal, /** What this host has already been shown, in this room and in all the others. */ readonly memory = new Memory()) { this.createdAt = this.lastActivity = clock.now(); this.director = new Director(rng, () => this.roster, () => this.words); this.director.all = !!rehearsal; }

  private director: Director; private plan: Plan | null = null;
  /** The private characters, once somebody here has found them. */ roster: Portrait[] | null = null;
  private words: Extra[] = [];
  openRoster(list: Portrait[], extra?: Extra[]) { if (this.roster) return; this.roster = list; if (extra) this.words = extra; this.bump(); }
  /** The acts of the game that is running. The secret characters change them from the next game on. */ private acts: BlockPlan[] = []; private found = false; private hand = 0; /** Draws so far tonight. */ private dealt = 0;

  /** The podium: who tapped "Play again", and who went home. Those who quit stay on the podium until the next game. */
  private again = new Set<string>(); private quit = new Set<string>();
  private staying() { return [...this.players.values()].filter(p => p.connected && !this.quit.has(p.id)); }
  hasQuit(id: string) { return this.quit.has(id); }
  private maybeAgain() { if (this.phase !== 'PODIUM') return; const here = this.staying(); if (here.length >= MIN && here.every(p => this.again.has(p.id))) { this.toLobby(); this.start(); } }

  // ---- mini-games ----------------------------------------------------------
  /** When a mini-game wants to be woken, by the clock of the room. A pause holds it back. */ private bell: number | null = null; private chime: unknown;
  private ring() { this.clock.clear(this.chime); if (this.bell === null || this.paused) return; const id = this.phaseId; this.chime = this.clock.set(() => { if (this.phaseId !== id || this.paused || this.closed) return; this.bell = null; this.mini?.tick?.(); }, Math.max(0, this.bell - this.clock.now())); }
  private mini: MiniGame | null = null; /** Which mini-game follows which act tonight. */ private program = new Map<number, MiniId>(); private times = new Map<MiniId, number>(); /** The mini-games of the last game and of this one. */ private lately = new Set<MiniId>(); private tonight = new Set<MiniId>(); /** The acts whose mini-game has been played. */ private done = new Set<number>(); /** The mini-game the room is looking back at. */ private side: MiniId | null = null;
  private table(show: boolean): Table { return {
    show, rng: this.rng, now: () => this.clock.now(), rate: this.speed, at: () => ((this.paused ? this.paused.at : this.clock.now()) - this.startedAt) * this.speed, plays: id => { const a = this.players.get(id)?.avatar; return this.roster?.find(c => c.id === a?.secret)?.plays ?? PLAYS[a?.creature ?? 0]; }, here: () => [...this.players.values()].filter(p => p.connected).map(p => p.id), name: id => this.players.get(id)?.name ?? '',
    known: id => !this.rehearsal && [...this.players.values()].filter(p => p.connected).every(p => p.taught.has(id)), learnt: id => { if (!this.rehearsal) for (const p of this.players.values()) if (p.connected) p.taught.add(id); },
    changed: () => { this.bump(); this.maybeClose(); }, step: s => this.enter('MINI', s), close: () => { if (!show) return this.toLobby(); const v = this.mini!.view(), scored = v.step === 'over'; this.mini = null; if (!scored) return this.curtain(); this.side = v.id; this.enter('INTERMISSION', 0); }, pay: points => { if (show) for (const [id, n] of Object.entries(points)) { const p = this.players.get(id); if (p) /* nobody goes below zero, as in the quiz */ p.score = Math.max(0, p.score + n); } },
    wake: ms => { this.bell = this.clock.now() + ms / this.speed; this.ring(); },
    extend: s => { const ms = s * 1000 / this.speed; if (!this.deadline) return; this.deadline += ms; if (this.paused) this.paused.left += ms; else { this.stop(); this.arm(this.deadline - this.clock.now()); } this.bump(); } }; }
  private openMini(id: unknown): Ack {
    if (this.phase !== 'LOBBY') return fail('Mini-games start from the lobby.'); if (typeof id !== 'string' || !Object.hasOwn(MINI, id)) return fail('There is no such game.');
    this.reset(); this.rehearsal?.before?.(); this.play(id as MiniId, false); return OK;
  }
  /** The place on the programme of the mini-game that comes next after this act. Only a rehearsal has two after one act: 1, and then 1.5. */
  private coming(block: number) { return [...this.program.keys()].filter(k => Math.floor(k) === block && !this.done.has(k)).sort((a, b) => a - b)[0] as number | undefined; }
  /** Whether a mini-game comes after this act. */
  private due(block: number) { return this.coming(block) !== undefined && [...this.players.values()].filter(p => p.connected).length >= FEWEST; }
  /** The number of an act on the programme. Mini-games are acts too, the interval is not. */
  private number(block: number) { return this.acts[block]?.name === BREAK ? 0 : this.acts.filter((b, i) => i <= block && b.name !== BREAK).length + [...this.program.keys()].filter(k => k < block).length; }
  private play(id: MiniId, show: boolean) { this.mini = GAMES[id](this.table(show), this.memory.shelf(id), !!this.rehearsal); this.mini.begin(); }
  /** Where the mini-games go. A rehearsal shows all of them. */
  private places(l: Length) { return this.rehearsal ? [...SPOTS[l], ...[1, 3, 2, 4, 0].filter(x => !SPOTS[l].includes(x) && x < plansFor(l, !!this.roster).findIndex(b => b.name === BREAK)), ...[1, 3, 2, 4, 0].filter(x => x < plansFor(l, !!this.roster).findIndex(b => b.name === BREAK)).map(x => x + .5), .75, 1.75, 2.75].slice(0, Object.keys(MINI).length) : SPOTS[l]; }
  /** Which mini-games tonight's show has: first those the last game did not have, then the ones this room has seen least, and none twice. */
  private book() { this.program.clear(); this.done.clear(); if (this.tonight.size) this.lately = this.tonight; this.tonight = new Set(); if ([...this.players.values()].filter(p => p.connected).length < FEWEST) return; const rank = (g: MiniId) => (this.lately.has(g) ? 100 : 0) + (this.times.get(g) ?? 0), games = shuffle(Object.keys(MINI) as MiniId[], this.rng).sort((a, b) => rank(a) - rank(b)); for (const after of this.places(this.settings.length)) { const g = games.shift(); if (g) this.program.set(after, g); } }

  // ---- players -------------------------------------------------------------
  join(name: unknown, avatar: Avatar, taught: readonly MiniId[] = []): Ack {
    if (this.phase !== 'LOBBY' && this.phase !== 'PODIUM') return fail('This game has already started. You can join the next one.', 'underway');
    const n = typeof name === 'string' ? name.normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim() : '';
    if ([...n].length < 2 || [...n].length > 20) return fail('Nicknames need 2 to 20 characters.', 'name');
    for (const o of [...this.players.values()]) if (this.quit.has(o.id) && o.name.toLowerCase() === n.toLowerCase()) this.remove(o.id);
    if ([...this.players.values()].some(p => p.name.toLowerCase() === n.toLowerCase())) return fail('Somebody already took that nickname.', 'name');
    if (this.players.size >= MAX) return fail('This room is full. Twelve devils is the limit.', 'full');
    const p: Player = { id: this.id(6), name: n, avatar, token: this.id(32), score: 0, ready: false, connected: true, lostAt: 0, inventory: [], streak: 0, best: 0, fooled: 0, truths: 0, stolen: 0, firsts: 0, taught: new Set(taught), photo: null, photoV: 0 };
    this.players.set(p.id, p); this.bump(); return { ok: true, playerId: p.id, token: p.token };
  }
  byToken(t: unknown) { return typeof t === 'string' ? [...this.players.values()].find(p => p.token === t) : undefined; }
  connected(id: string, on: boolean) {
    const p = this.players.get(id); if (!p || p.connected === on) return; p.connected = on; p.lostAt = on ? 0 : this.clock.now(); this.bump();
    if (!on) { this.maybeClose(); this.maybeAgain(); }
  }
  setPhoto(id: string, buf: Buffer | null): Ack {
    const p = this.players.get(id); if (!p) return fail('You are not in this room.');
    if (buf && this.phase !== 'LOBBY') return fail('Photos can only be added in the lobby.');
    p.photo?.fill(0); p.photo = buf; p.photoV = buf ? ++this.seq : 0; this.bump(); return OK;
  }
  remove(id: string) { const p = this.players.get(id); if (!p) return; p.photo?.fill(0); p.photo = null; this.players.delete(id); this.quit.delete(id); this.again.delete(id); this.subs.delete(id); this.fakes.delete(id); this.drafts.delete(id); this.wagers.delete(id); this.queue = this.queue.filter(x => x !== id); if (this.phase === 'CHOICE') this.votes.delete(id); this.mini?.left(id); this.bump(); this.maybeClose(); }
  dispose() { this.closed = true; this.stop(); for (const p of this.players.values()) { p.photo?.fill(0); p.photo = null; } this.players.clear(); this.assets.clear(); }

  // ---- host ----------------------------------------------------------------
  host(type: string, a: { phaseId?: string; value?: unknown; settings?: Partial<Settings>; playerId?: string }): Ack {
    this.lastActivity = this.clock.now();
    if (type === 'settings') { if (this.phase !== 'LOBBY') return fail('Settings are locked once the game starts.'); if (this.rehearsal && a.settings?.length) return fail('A rehearsal has one fixed length.'); Object.assign(this.settings, a.settings); this.bump(); return OK; }
    if (type === 'start') return this.start();
    if (type === 'forget') { if (this.rehearsal) return fail('A rehearsal does not keep a history.'); if (this.phase !== 'LOBBY' && this.phase !== 'PODIUM') return fail('Finish this game first.'); this.memory.wipe(this.clock.now()); this.bump(); return OK; }
    if (type === 'mini') { if (!this.mini) return this.openMini(a.value); if (a.phaseId !== this.phaseId) return fail('Too late, the game has already moved on.', 'stale'); return this.mini.host(String(a.value)); }
    if (type === 'pause') { if (!this.deadline || this.paused || this.phase === 'LOBBY') return fail('There is nothing to pause right now.'); this.paused = { left: Math.max(0, this.deadline - this.clock.now()), at: this.clock.now() }; this.stop(); this.bump(); return OK; }
    if (type === 'resume') {
      if (!this.paused) return fail('The game is not paused.'); const gone = this.clock.now() - this.paused.at;
      this.startedAt += gone; this.deadline! += gone; if (this.hold !== null) this.hold += gone; if (this.bell !== null) this.bell += gone; for (const [id, at] of this.freed) this.freed.set(id, at + gone); for (const l of this.effects.values()) for (const e of l) e.until += gone; const left = this.paused.left; this.paused = null; this.arm(left); this.ring(); this.mysteryTimers(); this.effectTimer(); this.bump(); this.maybeClose(); return OK;
    }
    if (type === 'kick') { const p = this.players.get(a.playerId ?? ''); if (!p) return fail('That player is not here.'); if (!['LOBBY', 'INTERMISSION', 'PODIUM', 'MINI'].includes(this.phase)) return fail('Players can only be removed between rounds.'); if (['INTERMISSION', 'MINI'].includes(this.phase) && p.connected) return fail('Only players who left can be removed during a game.'); this.remove(p.id); return OK; }
    if (type === 'end') { this.again.clear(); if (this.phase === 'LOBBY') return fail('No game is running.'); if (this.mini && !this.mini.view().show) { this.toLobby(); return OK; } this.mini = null; this.side = null; this.paused = null; this.pending = null; this.enter('PODIUM', null); return OK; }
    if (type === 'replay') { if (this.phase !== 'PODIUM') return fail('Finish this game first.'); this.toLobby(); return this.start(); }
    if (type === 'lobby') { if (this.phase !== 'PODIUM') return fail('Finish this game first.'); this.toLobby(); return OK; }
    if (type === 'skip') {
      if (a.phaseId !== this.phaseId) return fail('Too late, the game has already moved on.', 'stale');
      if (this.paused) return fail('Resume the game first.'); if (this.mini) return this.mini.skip();
      if (['REVEAL', 'INTERMISSION', 'INTRO', 'DEAL', 'OPENING', 'FINAL_REVEAL', 'CHOICE', 'CHOSEN'].includes(this.phase)) { this.advance(); return OK; }
      if (!PLAYING.includes(this.phase)) return fail('There is nothing to skip.');
      for (const i of this.intents) this.players.get(i.by)?.inventory.push(i.power);
      this.skipNext = true; this.pending = null;
      if (this.isFinal()) { const used = new Set([...this.memory.seen, ...this.deck.map(d => d.q.id)]); const alt = bankFor(this.bank, this.found).filter(q => q.mechanic === 'pick' && q.difficulty !== 'easy' && !this.deck.some(d => d.q.id === q.id) && !spoils(q.id, new Set(this.deck.slice(0, this.index).map(d => d.q.id)))); const fresh = alt.filter(q => !used.has(q.id)); const pool = fresh.length ? fresh : alt; this.deck[this.index] = { ...this.deck[this.index], q: pool[Math.floor(this.rng() * pool.length)] }; this.load(); this.enter('FINAL_WAGER', T.FINAL_WAGER); }
      else if (this.endOfAct()) this.wrap(); else this.next();
      return OK;
    }
    return fail('Unknown action.');
  }
  private toLobby() { this.mini = null; this.side = null; for (const id of this.quit) this.players.delete(id); this.quit.clear(); this.again.clear(); this.stop(); this.reset(); this.phase = 'LOBBY'; this.phaseId = `p${++this.seq}`; this.deadline = null; this.paused = null; for (const p of this.players.values()) p.ready = false; this.bump(); }
  /** Pretend players may peek. Real rooms never answer this. */
  get card() { return this.rehearsal && this.q?.id; }
  rehearsalAnswer(): unknown { if (!this.rehearsal || !this.q) return undefined; return this.q.mechanic === 'almost' ? this.q.answer : this.q.mechanic === 'order' ? this.q.liveOrder!.map(o => o.id) : this.q.mechanic === 'fake' ? this.options.find(o => o.truth)?.id : this.q.liveCorrect; }
  private standing = new Map<string, number>();
  private reset() { this.director.reset(); this.dealt = 0; this.standing.clear(); this.subjects = new Map(); this.votes.clear(); this.verdict = null; this.deck = []; this.index = -1; this.q = null; this.clearRound(); this.reveal = null; this.skipped = false; for (const p of this.players.values()) Object.assign(p, { score: 0, inventory: [], streak: 0, best: 0, fooled: 0, truths: 0, stolen: 0, firsts: 0 }); }
  private start(): Ack {
    if (this.phase !== 'LOBBY') return fail('The game is already running.');
    const here = [...this.players.values()].filter(p => p.connected); if (here.length < MIN) return fail(`You need at least ${MIN} players on their phones.`);
    this.rehearsal?.before?.(); this.reset(); this.found = !!this.roster; this.acts = plansFor(this.settings.length, this.found); this.subjects = !this.acts.some(b => b.name === CHOICE) ? new Map() : this.rehearsal ? this.rehearsal.offer?.(this.rng) ?? new Map() : offer(this.bank, this.settings, this.memory.seen, this.rng, this.found); this.deck = this.rehearsal?.deck() ?? buildDeck(this.bank, this.settings, this.players.size, this.memory.seen, this.rng, this.found, this.subjects);
    this.book(); this.enter('OPENING', 0); return OK;
  }

  // ---- The Devil's Choice ---------------------------------------------------
  private subjects: Offer = new Map(); private votes = new Map<string, Topic>(); private verdict: Verdict | null = null;
  private count() {
    const topics = [...this.subjects.keys()], votes: Verdict['votes'] = {}; for (const t of this.votes.values()) votes[t] = (votes[t] ?? 0) + 1; const mute = !this.votes.size, most = Math.max(0, ...Object.values(votes)), top = mute ? topics : topics.filter(t => votes[t] === most);
    const winner = top[Math.floor(this.rng() * top.length)]; this.verdict = { votes, winner, mute, tied: top.length > 1 ? top : [] }; const block = this.deck[this.index].block; let k = 0; const l = this.subjects.get(winner)!; for (const c of this.deck) if (c.block === block && l[k]) c.q = l[k++]; this.load();
  }

  // ---- phases --------------------------------------------------------------
  private stop() { this.clock.clear(this.timer); this.clock.clear(this.chime); for (const t of this.extra) this.clock.clear(t); this.extra = []; }
  private arm(ms: number) { const id = this.phaseId; this.timer = this.clock.set(() => { if (this.phaseId === id && !this.paused && !this.closed) this.advance(); }, ms); }
  private enter(phase: Phase, seconds: number | null) {
    this.stop(); this.phase = phase; this.phaseId = `p${++this.seq}`; this.startedAt = this.clock.now(); this.subs.clear(); this.assets.clear(); this.url = undefined; this.effects.clear(); this.freed.clear(); this.hold = null; this.bell = null; this.skipped = this.skipNext; this.skipNext = false;
    this.plan = this.stage(phase, seconds); if (this.plan?.ms && seconds !== null) seconds = Math.max(seconds, this.plan.ms / 1000); if (this.plan && this.speed !== 1) this.plan = { ...this.plan, beats: this.plan.beats?.map(b => ({ ...b, at: b.at / this.speed })), say: this.plan.say.map(s => ({ ...s, at: s.at / this.speed })) };
    const ms = seconds === null ? null : seconds * 1000 / this.speed; this.deadline = ms === null ? null : this.startedAt + ms;
    if (phase === 'OBSERVE' && this.q?.mechanic === 'blink') this.url = this.asset(this.q.assetId);
    if (phase === 'QUESTION' && this.q?.mechanic === 'mystery') this.url = this.asset(`${this.q.assetId}-s1`);
    if (phase === 'QUESTION' || phase === 'BLUFF_VOTE') this.unleash(); /* from here on people have seen it. What was drawn but never shown stays new */ if (this.q && SHOWN.includes(phase)) this.memory.add(this.q.id);
    if (phase === 'REVEAL' && this.q) { if (this.q.mechanic === 'blink') this.reveal!.imageUrl = this.asset(this.q.assetId); if (this.q.mechanic === 'mystery') this.reveal!.imageUrl = this.asset(`${this.q.assetId}-full`); }
    if (ms !== null) this.arm(ms); this.mysteryTimers(); this.bump();
  }
  /** The cue sheet of the big scenes. */
  private stage(phase: Phase, seconds: number | null): Plan | null {
    const ps = [...this.players.values()];
    switch (phase) {
      case 'INTRO': return this.isFinal() && this.index > 0 ? this.director.lastCall(this.actOf(this.index - 1) === BREAK) : this.director.act(this.actOf(this.index));
      case 'CHOICE': return this.director.vote(); case 'CHOSEN': return this.director.chosen(this.verdict!);
      case 'DEAL': return this.director.deal(this.hand, this.dealt > 1); case 'POWER_SELECT': return this.director.game(this.q!.mechanic, true); case 'READ': return this.director.game(this.q!.mechanic, false); case 'LOCKED': return this.isFinal() ? this.director.lastLock() : null;
      case 'INTERMISSION': return this.side ? this.director.recap(ps, this.before(), { act: MINI[this.side].name, brief: true, votes: false, last: this.actOf(this.index + 1) === LAST }) : this.director.recap(ps, this.before(), { act: this.actOf(this.index), votes: this.actOf(this.index) === BREAK, last: this.actOf(this.index + 1) === LAST && !this.due(this.deck[this.index].block) });
      case 'OPENING': return this.director.opening(ps, this.memory.seen.size > 0); case 'ATTACK': return this.director.attack(ps, this.attacks, this.casts); case 'FINAL_WAGER': return this.director.wager(); case 'PODIUM': return ps.length ? this.director.podium(ps) : null;
      case 'REVEAL': case 'FINAL_REVEAL': { const q = this.q, r = this.reveal; if (!q || !r) return null; const right = new Set(Object.entries(r.answers ?? {}).filter(([, a]) => a.correct).map(([id]) => id)), after = new Map(ps.map(p => [p.id, p.score])); const final = phase === 'FINAL_REVEAL'; return this.director.reveal(ps, { mechanic: q.mechanic, final, reveal: r, queue: this.queue, right, after, casts: this.casts, attacks: this.attacks.filter(a => this.players.has(a.by) && this.players.has(a.target)), took: this.took, range: q.mechanic === 'almost' ? q.range : undefined, unit: q.mechanic === 'almost' ? q.unit : undefined, prompt: q.mechanic === 'who' ? q.prompt : undefined, total: this.deck.length }, (seconds ?? 10) * 1000, pointsAt(final ? 'final' : q.mechanic), verdict({ phase, reveal: r, question: { mechanic: q.mechanic }, players: ps } as unknown as View)); }
      case 'MINI': return this.mini?.plan() ?? null;
      default: return null;
    }
  }
  private asset(file: string) { const t = this.id(20); this.assets.set(t, `${file}.png`); return `/img/${this.code}/${t}`; }
  assetFile(token: string) { return this.assets.get(token); }
  /** The answers are open: put everything that was played on the phones it landed on. */
  private unleash() {
    const ids = (this.q!.mechanic === 'fake' ? this.options : this.q!.liveOptions ?? []).map(o => o.id);
    for (const a of this.attacks) { if (a.power === 'thief') continue; const { victim, thief } = S.landing(a); if (!this.players.has(victim)) continue; const mine = this.effects.get(victim) ?? []; this.effects.set(victim, mine); let e = mine.find(x => x.power === a.power); if (!e) mine.push(e = { power: a.power, level: 0, until: 0, by: [], hits: 0, need: 0 }); e.level++; e.by.push(thief); const k = EFFECT[a.power]; e.until = this.startedAt + k.ms() / this.speed; e.need = k.need();
      if (a.power === 'voodoo' && !this.cursed.has(victim)) { let s = shuffle(ids, this.rng); while (s.every((x, i) => x === ids[i])) s = shuffle(ids, this.rng); this.cursed.set(victim, s); } }
    for (const c of this.casts) if (c.power === 'luck' && ids.length === 4 && this.q!.liveCorrect) this.burned.set(c.by, shuffle(ids.filter(x => x !== this.q!.liveCorrect), this.rng).slice(0, 2));
    this.effectTimer();
  }
  private effectTimer() { for (const l of this.effects.values()) for (const e of l) this.extra.push(this.clock.set(() => this.bump(), Math.max(0, e.until - this.clock.now()) + 5)); }
  private mysteryTimers() {
    if (this.phase !== 'QUESTION' || this.q?.mechanic !== 'mystery' || !this.deadline) return; const d = this.deadline - this.startedAt, id = this.q.assetId;
    for (const s of [2, 3]) { const at = this.startedAt + d * (s - 1) / 3 - this.clock.now(); if (at > 0) this.extra.push(this.clock.set(() => { this.assets.clear(); this.url = this.asset(`${id}-s${s}`); this.bump(); }, at)); }
  }
  private isFinal() { return this.index === this.deck.length - 1; }
  private clearRound() { this.subs.clear(); this.fakes.clear(); this.drafts.clear(); this.options = []; this.wagers.clear(); this.intents = []; this.passed.clear(); this.attacks = []; this.casts = []; this.queue = []; this.took.clear(); this.effects.clear(); this.burned.clear(); this.cursed.clear(); }
  private load() {
    this.clearRound(); const q = this.deck[this.index].q; const relabel = (o: Option[]) => new Map(o.map(x => [x.id, this.id(8)])); const live: Live = { ...q };
    if ('options' in q) { const m = relabel(q.options); live.liveOptions = q.mechanic === 'real' ? q.options.map(o => ({ id: m.get(o.id)!, text: o.text })) : shuffle(q.options, this.rng).map(o => ({ id: m.get(o.id)!, text: o.text })); if ('correctId' in q) live.liveCorrect = m.get(q.correctId); }
    if (q.mechanic === 'order') { live.liveOrder = q.items.map(o => ({ id: this.id(8), text: o.text })); const right = live.liveOrder; let s = shuffle(right, this.rng); while (s.every((o, i) => o.id === right[i].id)) s = shuffle(s, this.rng); live.liveOptions = s; }
    this.q = live;
  }
  private next() {
    this.reveal = null; this.index++; if (this.index >= this.deck.length) return this.enter('PODIUM', null);
    this.load(); const c = this.deck[this.index];
    if (this.index === 0 || this.deck[this.index - 1].block !== c.block) { for (const p of this.players.values()) p.inventory = []; /* cards never outlive their act */ return this.enter('INTRO', T.INTRO); }
    this.begin();
  }
  private begin() {
    if (this.isFinal()) return this.enter('FINAL_WAGER', T.FINAL_WAGER);
    // A lie is written in peace. The cards come out before the vote.
    if (this.q!.mechanic !== 'fake' && this.tempted()) return this.enter('POWER_SELECT', this.powerTime());
    this.enter('READ', this.director.met(this.q!.mechanic) ? T.REREAD : T.READ);
  }
  private powerTime() { return this.settings.pace === 'party' ? T.POWER + 1 : T.POWER; }
  private powered() { return this.settings.powers && !this.isFinal() && !!this.q && WORKS[this.q.mechanic].length > 0; }
  private usable(p: Player) { return this.powered() ? p.inventory.filter(x => WORKS[this.q!.mechanic].includes(x)) : []; }
  private tempted() { return [...this.players.values()].some(p => p.connected && this.usable(p).length > 0); }
  /** The Devil's Draw: up to three fresh cards each, never more than this act has questions for. */
  private deal() {
    const rounds = this.deck.slice(this.index).filter((d, i) => d.block === this.deck[this.index].block && this.index + i < this.deck.length - 1).map(d => WORKS[d.q.mechanic]).filter(w => w.length);
    if (!this.settings.powers || this.isFinal() || !rounds.length) return false; this.hand = 0; for (const [id, hand] of S.draw([...this.players.keys()], rounds, a => shuffle(a, this.rng))) { const set = this.rehearsal?.hand?.(id, this.deck[this.index].block); if (set?.length) hand.splice(0, hand.length, ...set); this.players.get(id)!.inventory = hand; this.hand = Math.max(this.hand, hand.length); } this.director.armed([...this.players.values()].filter(p => p.inventory.some(x => POWER[x].attack)).map(p => p.id)); return true;
  }
  private open(slow: number) { return this.q!.mechanic === 'blink' ? this.enter('OBSERVE', T.OBSERVE) : this.enter('QUESTION', T.ANSWER[this.q!.mechanic] + (slow > 1 ? 4 : 0)); /* nobody sees the question early, so a party gets time to read it */ }
  private advance() {
    const slow = this.settings.pace === 'party' ? 1.5 : 1;
    switch (this.phase) {
      case 'MINI': return this.mini?.next(); case 'OPENING': return this.next();
      case 'INTRO': if (this.subjects.size && !this.verdict && this.actOf(this.index) === CHOICE) { this.votes.clear(); return this.enter('CHOICE', T.CHOICE); } return this.deal() ? this.enter('DEAL', this.dealt++ ? T.REDEAL : T.DEAL) : this.begin();
      case 'CHOICE': this.count(); return this.enter('CHOSEN', 0);
      case 'CHOSEN': return this.deal() ? this.enter('DEAL', this.dealt++ ? T.REDEAL : T.DEAL) : this.begin();
      case 'DEAL': return this.begin();
      case 'POWER_SELECT': this.attacks = S.resolveAttacks(this.intents); this.casts = S.resolveCasts(this.intents); return this.enter('ATTACK', 0);
      case 'ATTACK': return this.q!.mechanic === 'fake' ? this.enter('BLUFF_VOTE', T.BLUFF_VOTE) : this.open(slow);
      case 'READ': return this.q!.mechanic === 'fake' ? this.enter('BLUFF_WRITE', T.BLUFF_WRITE) : this.open(slow);
      case 'OBSERVE': return this.enter('QUESTION', T.ANSWER.blink + (slow > 1 ? 4 : 0));
      case 'BLUFF_WRITE': /* time is up: what stands on a phone counts */ for (const [id, t] of this.drafts) if (!this.fakes.has(id) && this.players.has(id)) this.fakes.set(id, t); this.drafts.clear(); this.buildBluffs(); return this.tempted() ? this.enter('POWER_SELECT', this.powerTime()) : this.enter('BLUFF_VOTE', T.BLUFF_VOTE);
      case 'QUESTION': case 'BLUFF_VOTE': case 'FINAL_QUESTION': { this.score(); return this.enter('LOCKED', T.LOCKED); }
      case 'LOCKED': this.apply(); return this.enter(this.isFinal() ? 'FINAL_REVEAL' : 'REVEAL', (this.isFinal() ? 10 : T.REVEAL[this.q!.mechanic] + /* one more lie, a little more time */ Math.max(0, (this.reveal?.fakes?.length ?? 0) - 5) * 1.2) * /* the last one keeps its drama */ (this.isFinal() ? slow : 1));
      case 'REVEAL': { const end = this.endOfAct(); return end ? this.wrap() : this.next(); }
      case 'INTERMISSION': return this.curtain();
      case 'FINAL_WAGER': return this.enter('FINAL_QUESTION', T.FINAL_QUESTION);
      case 'FINAL_REVEAL': return this.enter('PODIUM', null);
    }
  }
  private endOfAct() { return this.deck[this.index + 1]?.block !== this.deck[this.index].block; }
  /** The act is over: the cards burn and the devil looks back. A break without votes has nothing to look back at. */
  private wrap() { this.reveal = null; for (const p of this.players.values()) p.inventory = []; if (this.actOf(this.index) === BREAK && !this.director.recalls()) return this.curtain(); return this.enter('INTERMISSION', 0); }
  private curtain(): void {
    this.standing = new Map([...this.players.values()].map(p => [p.id, p.score])); this.side = null;
    const act = this.deck[this.index].block, place = this.coming(act); if (place === undefined) return this.next(); if (!this.due(act)) { /* too few people are left for it, so the show has one act less */ this.program.delete(place); return this.curtain(); } const id = this.program.get(place)!;
    this.done.add(place); this.tonight.add(id); this.times.set(id, (this.times.get(id) ?? 0) + 1); this.q = null; this.clearRound(); this.play(id, true);
  }
  /** The name of the act a question belongs to. */
  private actOf(i: number) { return this.acts[this.deck[i]?.block]?.name ?? ''; }
  /** The table as it stood when this act began. */ private before() { const old = new Map([...this.players.values()].map(p => [p.id, this.standing.get(p.id) ?? 0])), rk = S.ranks(old); return new Map([...old].map(([id, score]) => [id, { score, rank: rk.get(id)! }])); }
  private active() { const now = this.clock.now(); return [...this.players.values()].filter(p => p.connected || now - p.lostAt < GRACE); }
  private maybeClose() {
    if (this.paused || !this.deadline && !this.mini) return; const waiting = this.active(); if (!waiting.some(p => p.connected)) return;
    const mini = this.mini?.done(); const did: ((p: Player) => boolean) | null = this.mini ? mini ? p => mini(p.id) : null : this.phase === 'POWER_SELECT' ? p => this.passed.has(p.id) || !this.usable(p).length : this.phase === 'CHOICE' ? p => this.votes.has(p.id) : this.phase === 'BLUFF_WRITE' ? p => this.fakes.has(p.id) : this.phase === 'FINAL_WAGER' ? p => this.wagers.has(p.id)
      : ['QUESTION', 'BLUFF_VOTE', 'FINAL_QUESTION'].includes(this.phase) ? p => this.subs.has(p.id) : null;
    if (!did) return; const open = waiting.filter(p => !did(p)), text = this.phase === 'BLUFF_WRITE' || this.mini?.id === 'alibi' && this.mini.view().step === 'write';
    if (text) { /* the last one to send a text may have hit the button by accident too, so there is a moment to take it back */ if (!open.length && this.hold === null && this.deadline! - this.clock.now() > HOLD / this.speed) { this.hold = this.deadline; this.until(this.clock.now() + HOLD / this.speed); return; } if (!open.length) return; if (this.hold !== null) { const end = this.hold; this.hold = null; this.until(end); } }
    if (!open.length) return this.advance();
    // Only people who just dropped out are missing: look again when their grace period ends.
    if (open.every(p => !p.connected)) { const id = this.phaseId; this.extra.push(this.clock.set(() => { if (this.phaseId === id) this.maybeClose(); }, Math.max(...open.map(p => p.lostAt)) + GRACE - this.clock.now() + 20)); }
  }
  /** Moves the end of this phase. */
  private until(at: number) { this.deadline = at; this.stop(); this.arm(Math.max(0, at - this.clock.now())); this.bump(); }
  private buildBluffs() {
    const q = this.q as Extract<Question, { mechanic: 'fake' }>; const by = new Map<string, S.BluffOption>();
    for (const [pid, text] of this.fakes) { const k = S.normalise(text); const o = by.get(k); if (o) o.authors.push(pid); else by.set(k, { id: this.id(8), text, authors: [pid], truth: false }); }
    const want = Math.max(4, this.active().length + 1); const t = S.normalise(q.truth);
    for (const s of shuffle(q.stock, this.rng)) { const k = S.normalise(s); if (by.size + 1 < want && !by.has(k) && k !== t) by.set(k, { id: this.id(8), text: s, authors: [], truth: false }); }
    this.options = shuffle([...by.values(), { id: this.id(8), text: q.truth, authors: [], truth: true }], this.rng);
  }

  // ---- player actions ------------------------------------------------------
  act(pid: string, type: string, a: { phaseId?: string; value?: unknown; power?: Power; target?: string; avatar?: Avatar }): Ack {
    const p = this.players.get(pid); if (!p) return fail('You are no longer in this room.', 'gone'); this.lastActivity = this.clock.now();
    if (type === 'ready' && !this.mini) { if (this.phase !== 'LOBBY') return fail('The game has already started.'); p.ready = a.value !== false; this.bump(); return OK; }
    if (type === 'avatar') { if (this.phase !== 'LOBBY') return fail('Characters can only be changed in the lobby.'); const s = a.avatar?.secret; if (s && !this.roster?.some(c => c.id === s)) return fail('That character is not here.'); if (s && [...this.players.values()].some(o => o !== p && o.avatar.secret === s)) return fail('Somebody is already wearing that one.', 'taken'); if (a.avatar) p.avatar = a.avatar; this.bump(); return OK; }
    if (type === 'leave') { if (this.phase === 'PODIUM') { this.quit.add(pid); this.again.delete(pid); p.token = this.id(32); p.connected = false; p.lostAt = this.clock.now(); this.bump(); this.maybeAgain(); } else this.remove(pid); return OK; }
    if (type === 'again') { if (this.phase !== 'PODIUM') return fail('The next game has already started.', 'stale'); if (a.value === false) this.again.delete(pid); else this.again.add(pid); this.bump(); this.maybeAgain(); return OK; }
    if (a.phaseId !== this.phaseId) return fail('Too late, that round has closed.', 'stale');
    if (this.paused) return fail('The game is paused.');
    const now = this.clock.now(); if (this.deadline && now > this.deadline) return fail('Time is up.', 'stale');
    if (this.mini) return this.mini.act(pid, type, a);
    if (type === 'power') return this.usePower(p, a.power, a.target);
    if (type === 'pass') { if (this.phase !== 'POWER_SELECT') return fail('Powers are closed.'); this.passed.add(pid); this.bump(); this.maybeClose(); return OK; }
    if (type === 'iceBreak' || type === 'wipe' || type === 'steady') { const l = this.effects.get(pid), e = l?.find(x => x.power === ({ iceBreak: 'ice', wipe: 'smoke', steady: 'wobble' } as const)[type]); if (!l || !e) return OK; if (++e.hits >= e.need) { this.effects.set(pid, l.filter(x => x !== e)); this.freed.set(pid, now); } this.bump(); return OK; }
    if (type === 'choose') { if (this.phase !== 'CHOICE') return fail('Voting is over.', 'stale'); if (this.votes.has(pid)) return fail('Your vote is already in.', 'dup'); if (!this.subjects.has(a.value as Topic)) return fail('Pick one of the subjects.'); this.votes.set(pid, a.value as Topic); this.bump(); this.maybeClose(); return OK; }
    if (type === 'fake') {
      if (this.phase !== 'BLUFF_WRITE') return fail('Writing time is over.', 'stale'); const t = lie(a.value), n = S.normalise(t);
      if (!n) return fail('Write something first.'); if ([...t].length > 100) return fail('Keep it under 100 characters.');
      if (n === S.normalise((this.q as { truth: string }).truth)) return fail('Too close to the truth. Write a different lie.', 'truth');
      this.fakes.set(pid, t); this.drafts.delete(pid); this.bump(); this.maybeClose(); return OK;
    }
    /* what is being typed, in case the time runs out. It never says whether a lie is too close to the truth: only sending it does */
    if (type === 'draft') { if (this.phase !== 'BLUFF_WRITE') return fail('Writing time is over.', 'stale'); if (this.fakes.has(pid)) return OK; const t = lie(a.value), n = S.normalise(t); if (n && [...t].length <= 100 && n !== S.normalise((this.q as { truth: string }).truth)) this.drafts.set(pid, t); else this.drafts.delete(pid); return OK; }
    if (type === 'edit') { if (this.phase !== 'BLUFF_WRITE') return fail('Writing time is over.', 'stale'); const t = this.fakes.get(pid); if (t !== undefined) { this.fakes.delete(pid); this.drafts.set(pid, t); this.bump(); this.maybeClose(); } return OK; }
    if (type === 'wager') { if (this.phase !== 'FINAL_WAGER') return fail('Betting is closed.', 'stale'); if (this.wagers.has(pid)) return fail('Your bet is already in.', 'dup'); if (!S.validWager(a.value, p.score)) return fail(`Bet a whole number from 0 to ${S.maxWager(p.score)}.`); this.wagers.set(pid, a.value); this.bump(); this.maybeClose(); return OK; }
    if (type === 'answer') return this.answer(p, a.value, now);
    return fail('Unknown action.');
  }
  private answer(p: Player, v: unknown, now: number): Ack {
    if (!['QUESTION', 'BLUFF_VOTE', 'FINAL_QUESTION'].includes(this.phase) || !this.q) return fail('Answers are not open.', 'stale');
    if (this.subs.has(p.id)) return fail('Your answer is already locked in.', 'dup');
    /* whatever lies over the answers has to go first. And a finger that is still hammering when it goes has not chosen anything: phones wait a little longer than this themselves */
    const over = (this.effects.get(p.id) ?? []).filter(e => e.power !== 'voodoo'), on = over.find(e => now < e.until); if (on) return fail(on.power === 'ice' ? 'You are frozen. Break the ice first.' : on.power === 'smoke' ? 'Clear the smoke first.' : 'Catch the bell first.', on.power === 'ice' ? 'frozen' : 'covered');
    if (now < Math.max(this.freed.get(p.id) ?? 0, ...over.map(e => e.until)) + SETTLE / this.speed) return fail('One moment. Now choose.', 'settling');
    if (this.burned.get(p.id)?.includes(v as string)) return fail('That one is burned. Pick another.');
    const q = this.q;
    if (this.phase === 'BLUFF_VOTE') { const o = this.options.find(k => k.id === v); if (!o) return fail('Pick one of the answers.'); if (o.authors.includes(p.id)) return fail('You cannot vote for your own lie.'); }
    else if (q.mechanic === 'almost') { if (typeof v !== 'number' || !Number.isFinite(v)) return fail('Type a number.'); if (v < q.range[0] || v > q.range[1]) return fail(`Choose a number from ${q.range[0]} to ${q.range[1]}.`); }
    else if (q.mechanic === 'order') { if (!S.isPermutation(v, q.liveOptions!.map(o => o.id))) return fail('Put all four in order.'); }
    else if (q.mechanic === 'who') { if (typeof v !== 'string' || !this.players.has(v)) return fail('Pick a player.'); }
    else if (!q.liveOptions?.some(o => o.id === v)) return fail('Pick one of the answers.');
    this.subs.set(p.id, { value: v }); this.queue.push(p.id); this.took.set(p.id, (now - this.startedAt) * this.speed);
    this.bump(); this.maybeClose(); return OK;
  }
  private blocked(p: Player, id: string): string | null {
    const t = this.players.get(id); if (!t || id === p.id) return 'Pick another player.'; if (!t.connected) return 'Away right now';
    return null;
  }
  private usePower(p: Player, power?: Power, target?: string): Ack {
    if (this.phase !== 'POWER_SELECT') return fail('Powers are closed for this question.', 'stale'); if (this.passed.has(p.id)) return fail('You already chose for this question.', 'dup');
    const i = power ? p.inventory.indexOf(power) : -1; if (i < 0) return fail('You do not have that power.'); if (!this.usable(p).includes(power!)) return fail('That power is no use in this round. Keep it.', 'useless');
    if (S.isAttack(power!)) { const why = this.blocked(p, target ?? ''); if (why) return fail(`${why}. Your power is safe, choose someone else.`, 'target'); }
    p.inventory.splice(i, 1); this.intents.push({ by: p.id, power: power!, target: S.isAttack(power!) ? target : undefined }); this.passed.add(p.id); this.bump(); this.maybeClose(); return OK;
  }

  // ---- scoring -------------------------------------------------------------
  private pending: { total: Map<string, number>; correct: Set<string> } | null = null;
  private score() {
    const q = this.q!; const before = new Map([...this.players.values()].map(p => [p.id, p.score])); const base = new Map<string, number>(); const right = new Set<string>();
    const r: Reveal = { deltas: {}, points: {}, explanation: q.explanation || undefined, answers: {} }; const subs = this.queue.filter(id => this.players.has(id) && this.subs.has(id)).map(id => [id, this.subs.get(id)!] as const); const label = (id: string) => q.liveOptions?.find(o => o.id === id)?.text;
    if (this.isFinal()) { r.correctId = q.liveCorrect; r.wagers = {}; for (const id of before.keys()) { const w = this.wagers.get(id) ?? 0, v = this.subs.get(id)?.value as string | undefined; const ok = v === q.liveCorrect; if (ok) right.add(id); r.wagers[id] = w; base.set(id, ok ? w : -w); if (v) r.answers![id] = { optionId: v, text: label(v), correct: ok }; } }
    else if (q.mechanic === 'pick' || q.mechanic === 'real' || q.mechanic === 'odd' || q.mechanic === 'blink' || q.mechanic === 'mystery') {
      r.correctId = q.liveCorrect; if (q.mechanic === 'blink') r.proof = q.proof;
      for (const [id, s] of subs) { const ok = s.value === q.liveCorrect; if (ok) right.add(id); r.answers![id] = { optionId: s.value as string, text: label(s.value as string), correct: ok }; }
      const rank = S.firstRight(subs.map(([id]) => id), right); r.rightRank = Object.fromEntries(rank); for (const [id, n] of rank) { base.set(id, S.rung(n)); if (n === 1) this.players.get(id)!.firsts++; }
    } else if (q.mechanic === 'almost') { r.answer = q.answer; const g = new Map(subs.map(([id, s]) => [id, s.value as number])); const rank = S.closest(q.answer, g); r.rightRank = Object.fromEntries(rank); const hit = S.exactly(q.answer, g); if (hit.length) r.exact = hit; for (const [id, n] of rank) base.set(id, S.rung(n) + (hit.includes(id) ? S.EXACT : 0)); for (const [id, n] of g) r.answers![id] = { value: n, correct: n === q.answer }; }
    else if (q.mechanic === 'order') { r.correctOrder = q.liveOrder; const ids = q.liveOrder!.map(o => o.id); for (const [id, s] of subs) { const at = ids.filter((x, i) => (s.value as string[])[i] === x).length; base.set(id, S.orderScore(ids, s.value as string[])); r.answers![id] = { text: `${at} of 4 in place`, correct: at === ids.length }; } }
    else if (q.mechanic === 'read') { const pl = S.plurality(subs.map(([, s]) => s.value as string)); r.counts = pl.counts; r.winners = pl.winners; delete r.answers; for (const [id, s] of subs) if (pl.winners.includes(s.value as string)) base.set(id, S.READ); }
    else if (q.mechanic === 'who') { const pl = S.plurality(subs.map(([, s]) => s.value as string)); r.counts = pl.counts; r.winners = pl.winners; delete r.answers; }
    else if (q.mechanic === 'fake') { const votes = new Map(subs.map(([id, s]) => [id, s.value as string])); const b = S.bluffScores(this.options, votes); for (const [id, n] of b.scores) base.set(id, n); r.truth = q.truth; delete r.answers; r.fakes = this.options.map(o => ({ id: o.id, text: o.text, truth: o.truth, authors: o.authors.filter(x => this.players.has(x)), voters: [...votes].filter(([, v]) => v === o.id).map(([k]) => k) })); for (const [id, n] of b.fooled) { const pl = this.players.get(id); if (pl) pl.fooled += n; } for (const [v, o] of votes) if (this.options.find(x => x.id === o)?.truth) this.players.get(v)!.truths++; }
    const doublers = new Set(this.casts.filter(c => c.power === 'double').map(c => c.by)); const out = S.settle(before, base, right, doublers, this.attacks.filter(a => this.players.has(a.by) && this.players.has(a.target)));
    r.doubles = out.doubles; r.thefts = out.thefts; for (const [id, n] of out.total) { r.deltas[id] = n - before.get(id)!; r.points[id] = base.get(id) ?? 0; }
    this.pending = { total: out.total, correct: right }; this.reveal = r;
  }
  private apply() {
    const x = this.pending; if (!x) return; this.pending = null; const r = this.reveal!;
    for (const p of this.players.values()) { const t = x.total.get(p.id); if (t !== undefined) p.score = t; }
    for (const t of r.thefts ?? []) { const p = this.players.get(t.by); if (p) p.stolen += t.amount; }
    if (this.q && !this.isFinal() && ['pick', 'real', 'odd', 'blink', 'mystery'].includes(this.q.mechanic)) for (const p of this.players.values()) { if (!x.correct.has(p.id)) { p.streak = 0; continue; } p.streak++; p.best = Math.max(p.best, p.streak); }
  }
  private awards(): Award[] {
    const out: Award[] = []; const top = (k: 'best' | 'fooled' | 'truths' | 'stolen' | 'firsts', min: number, title: string, d: (n: number) => string) => { const m = Math.max(0, ...[...this.players.values()].map(p => p[k])); if (m < min) return; /* everybody who is level gets it */ for (const p of [...this.players.values()].filter(q => q[k] === m)) out.push({ playerId: p.id, title, detail: d(m) }); };
    top('best', 2, 'Hot Streak', n => `${n} right in a row`); top('fooled', 1, 'Bluff Master', n => `Fooled ${n} ${n === 1 ? 'player' : 'players'}`); top('truths', 1, 'Lie Detector', n => `Found the truth ${n === 1 ? 'once' : `${n} times`}`); top('stolen', 1, 'Light Fingers', n => `Stole ${n} ${n === 1 ? 'point' : 'points'}`); top('firsts', 2, 'Quickest Claw', n => `First with the right answer ${n} times`); return out;
  }

  // ---- projection ----------------------------------------------------------
  private bump() { this.revision++; this.onChange(); }
  minutes(): Record<Length, number> {
    const slow = this.settings.pace === 'party' ? 1.5 : 1, read = slow > 1 ? 9 : T.READ, deal = this.settings.powers ? T.DEAL : 0, pw = this.settings.powers ? this.powerTime() + 13 : 0; const est = (l: Length) => { let t = 38 + T.FINAL_WAGER + T.FINAL_QUESTION + 10 * slow; const acts = plansFor(l, !!this.roster); acts.forEach((b, i) => { t += T.INTRO; if (i === acts.length - 1) return; if (b.name === CHOICE) t += T.CHOICE + 16; t += 18 + (b.name === BREAK ? 0 : deal); for (const [m] of b.slots) t += m.reduce((s, x) => s + read + (x === 'fake' ? 50 : T.ANSWER[x]) + (x === 'blink' ? 8 : 0) + (WORKS[x].length ? pw : 0) + T.REVEAL[x] * 1.15 + T.LOCKED, 0) / m.length; }); for (let i = 0; i < Math.min(this.places(l).length, Object.keys(MINI).length); i++) t += MINI_TIME; return Math.ceil(t / 60); };
    return { quick: est('quick'), classic: est('classic'), full: est('full') };
  }
  view(role: 'tv' | 'player' | 'host', pid?: string): View {
    const now = this.clock.now(), q = this.q, ph = this.phase, rk = S.ranks(new Map([...this.players.values()].map(p => [p.id, p.score]))); const sent = this.mini?.done(); const answered = (id: string) => this.mini ? !!sent?.(id) && this.mini.view().who.includes(id) : ph === 'POWER_SELECT' ? this.passed.has(id) || this.intents.some(i => i.by === id) : ph === 'CHOICE' ? this.votes.has(id) : ph === 'BLUFF_WRITE' ? this.fakes.has(id) : ph === 'FINAL_WAGER' ? this.wagers.has(id) : this.subs.has(id);
    const v: View = { code: this.code, revision: this.revision, phaseId: this.phaseId, phase: ph, serverNow: now, startedAt: this.startedAt, deadline: this.deadline, paused: !!this.paused, pausedLeft: this.paused?.left, settings: this.settings, minPlayers: MIN, maxPlayers: MAX, minutes: this.minutes(), number: Math.max(0, this.index + 1), total: this.deck.length, skipped: this.skipped || undefined,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, avatar: p.avatar, photo: p.avatar.secret ? 0 : p.photoV, score: p.score, rank: rk.get(p.id)!, ready: p.ready, connected: p.connected, answered: answered(p.id), streak: p.streak })) };
    if (this.roster) v.roster = this.roster; if (this.mini) v.mini = this.mini.view(role === 'player' ? pid ?? '-' : undefined);
    const card = this.deck[this.index]; if (this.side || v.mini?.show) { const g = MINI[this.side ?? v.mini!.id]; v.block = { name: g.name, blurb: g.tag, index: this.number(card.block) + [...this.done].filter(k => Math.floor(k) === card.block).length, count: this.acts.filter(b => b.name !== BREAK).length + this.program.size, art: card.block }; } else if (card && ph !== 'PODIUM') { const b = this.acts[card.block]; v.block = { name: b.name, blurb: b.blurb, index: this.number(card.block), count: this.acts.filter(b => b.name !== BREAK).length + this.program.size, art: card.block }; if (b.name === CHOICE && this.subjects.size) v.block.blurb = b.blurb.replace('Six', ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][this.subjects.size]); if (b.name === CHOICE && this.verdict && ph !== 'CHOSEN') v.block.topic = this.verdict.winner; }
    if (ph === 'CHOICE' || ph === 'CHOSEN') { v.choice = { topics: [...this.subjects.keys()] }; if (ph === 'CHOSEN' && role !== 'player') v.choice.result = this.verdict!; }
    if (ph === 'DEAL') v.deal = this.hand;
    const open = ['QUESTION', 'FINAL_QUESTION', 'BLUFF_VOTE', 'LOCKED', 'REVEAL', 'FINAL_REVEAL'].includes(ph);
    if (q && ['POWER_SELECT', 'ATTACK', 'READ', 'OBSERVE', 'BLUFF_WRITE'].concat(open ? [ph] : []).includes(ph)) {
      v.question = { mechanic: q.mechanic, category: q.category, /* the question reaches every screen at the same moment as its answers */ prompt: ['POWER_SELECT', 'ATTACK', 'OBSERVE', 'READ'].includes(ph) ? '' : q.prompt, powers: this.powered(), imageUrl: this.url };
      if (q.mechanic === 'almost') { v.question.unit = q.unit; v.question.range = q.range; } if (q.mechanic === 'order') v.question.ends = q.ends; if (q.mechanic === 'mystery') { v.question.variant = q.variant; if (ph === 'QUESTION') v.question.stage = S.mysteryStage((this.paused?.at ?? now) + 2 - this.startedAt, this.deadline! - this.startedAt); }
      if (open) v.question.options = q.mechanic === 'fake' ? this.options.map(o => ({ id: o.id, text: o.text })) : q.liveOptions;
    }
    if (ph === 'FINAL_WAGER' || ph === 'FINAL_QUESTION') v.finalCategory = q!.category;
    if (ph === 'ATTACK' || open) { if (this.attacks.length) v.attacks = this.attacks; if (this.casts.length) v.casts = this.casts; }
    if (['REVEAL', 'FINAL_REVEAL'].includes(ph) && this.reveal) v.reveal = this.reveal;
    if (this.rehearsal) v.demo = true; if (this.hold !== null) v.closing = true;
    if (ph === 'INTERMISSION') { const was = new Map([...this.players.keys()].map(id => [id, this.standing.get(id) ?? 0])), r = S.ranks(was); v.before = Object.fromEntries([...was].map(([id, score]) => [id, { score, rank: r.get(id)! }])); }
    if (ph === 'PODIUM') { v.awards = this.awards(); v.again = { ids: [...this.again], of: this.staying().length }; }
    if (role !== 'player') { const ice = [...this.effects].flatMap(([id, l]) => l.filter(e => e.power === 'ice' && now < e.until).map(e => [id, { left: e.need - e.hits, until: e.until }] as const)); if (ice.length) v.ice = Object.fromEntries(ice); }
    if (role !== 'player' && !this.rehearsal) v.history = this.memory.seen.size; if (role === 'host') v.isHost = true; if (role !== 'player' && this.plan && ph !== 'LOBBY') v.plan = this.plan;
    const p = role === 'player' && pid ? this.players.get(pid) : undefined;
    if (p) {
      const it = this.intents.find(i => i.by === p.id), fx = (this.effects.get(p.id) ?? []).filter(e => now < e.until);
      v.me = { id: p.id, name: p.name, avatar: p.avatar, photo: p.photoV, score: p.score, ready: p.ready, inventory: p.inventory, streak: p.streak, locked: answered(p.id), submission: ph === 'CHOICE' || ph === 'CHOSEN' ? this.votes.get(p.id) : ph === 'BLUFF_WRITE' ? this.fakes.get(p.id) : ph === 'FINAL_WAGER' ? this.wagers.get(p.id) : this.subs.get(p.id)?.value, power: it ? { power: it.power, target: it.target } : this.passed.has(p.id) ? 'skip' : undefined };
      if (ph === 'BLUFF_WRITE' && this.drafts.has(p.id)) v.me.draft = this.drafts.get(p.id);
      if (ph === 'POWER_SELECT') v.me.targets = [...this.players.values()].filter(o => o.id !== p.id).map(o => { const why = this.blocked(p, o.id); return { id: o.id, ok: !why, why: why ?? undefined }; });
      if (p.taught.size) v.me.taught = [...p.taught]; if (fx.length) v.me.effects = fx; if (this.burned.has(p.id)) v.me.gone = this.burned.get(p.id); if (this.cursed.has(p.id)) v.me.order = this.cursed.get(p.id); if (ph === 'FINAL_WAGER') v.me.maxWager = S.maxWager(p.score);
      if (ph === 'FINAL_QUESTION') v.me.maxWager = this.wagers.get(p.id) ?? 0;
      if (ph === 'BLUFF_VOTE' && v.question) { v.me.ownOptionId = this.options.find(o => o.authors.includes(p.id))?.id; const o = v.question.options!; const k = [...p.id].reduce((s, c) => s + c.charCodeAt(0), 0) % o.length; v.question = { ...v.question, options: [...o.slice(k), ...o.slice(0, k)] }; }
    }
    return v;
  }
}
