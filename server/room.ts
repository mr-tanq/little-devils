import type { Ack, Attack, Avatar, Award, Length, Option, Phase, Power, Question, Reveal, Settings, View } from '../shared/types.js';
import { buildDeck, PLANS, POWERED, shuffle, type Card, type Rng } from './deck.js';
import * as S from './scoring.js';

export interface Clock { now(): number; set(fn: () => void, ms: number): unknown; clear(h: unknown): void }
export const realClock: Clock = { now: () => Date.now(), set: (f, ms) => setTimeout(f, ms), clear: h => clearTimeout(h as NodeJS.Timeout) };
export const T = { COUNTDOWN: 7, INTRO: 10.5, READ: 4.6, OBSERVE: 8, LOCKED: 1.5, FINAL_WAGER: 18, FINAL_QUESTION: 25, BLUFF_WRITE: 28, BLUFF_VOTE: 22,
  ANSWER: { pick: 20, almost: 22, blink: 18, real: 15, mystery: 21, order: 25, read: 18, who: 18, odd: 20, fake: 0 } as Record<Question['mechanic'], number>,
  REVEAL: { pick: 8, almost: 9, fake: 14, blink: 9, real: 8, mystery: 8, order: 9, read: 8, who: 9, odd: 8 } as Record<Question['mechanic'], number> };
export const MIN = 2, MAX = 10, CAP = 3; const GRACE = 5000, EFFECT = 5000;
const DEFAULTS: Settings = { length: 'classic', difficulty: 'mixed', powers: true, pictures: true, pace: 'party' };

export interface Player { id: string; name: string; avatar: Avatar; token: string; score: number; ready: boolean; connected: boolean; lostAt: number; inventory: Power[]; streak: number; best: number; fooled: number; truths: number; stolen: number; fastest: number; photo: Buffer | null; photoV: number }
interface Sub { value: unknown; left: number; stage: number }
type Live = Question & { liveOptions?: Option[]; liveCorrect?: string; liveOrder?: Option[] };
const fail = (error: string, code?: string): Ack => ({ ok: false, error, code }); const OK: Ack = { ok: true };
const PLAYING: Phase[] = ['POWER_SELECT', 'READ', 'OBSERVE', 'QUESTION', 'BLUFF_WRITE', 'BLUFF_VOTE', 'LOCKED', 'FINAL_WAGER', 'FINAL_QUESTION'];

export class Room {
  phase: Phase = 'LOBBY'; phaseId = 'p0'; revision = 0; startedAt = 0; deadline: number | null = null; paused: { left: number; at: number } | null = null;
  settings: Settings = { ...DEFAULTS }; players = new Map<string, Player>(); lastActivity: number; readonly createdAt: number;
  private seq = 0; private timer: unknown; private extra: unknown[] = []; private deck: Card[] = []; private index = -1; private q: Live | null = null;
  private subs = new Map<string, Sub>(); private fakes = new Map<string, string>(); private options: S.BluffOption[] = []; private wagers = new Map<string, number>(); private skipNext = false;
  private intents: S.Intent[] = []; private passed = new Set<string>(); private attacks: Attack[] = []; private lastHit = new Set<string>(); private hitBefore = new Set<string>();
  private effects = new Map<string, { power: 'ice' | 'wobble'; until: number; cracks: number; by: string }>();
  private reveal: Reveal | null = null; private seen = new Set<string>(); private skipped = false; private assets = new Map<string, string>(); private url: string | undefined; private closed = false;
  constructor(readonly code: string, readonly hostToken: string, private bank: Question[], private clock: Clock, private rng: Rng, private id: (n: number) => string, public onChange: () => void = () => {}, private speed = 1, private rehearsal?: () => Card[]) { this.createdAt = this.lastActivity = clock.now(); }

  // ---- players -------------------------------------------------------------
  join(name: unknown, avatar: Avatar): Ack {
    if (this.phase !== 'LOBBY' && this.phase !== 'PODIUM') return fail('This game has already started. You can join the next one.', 'underway');
    const n = typeof name === 'string' ? name.normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim() : '';
    if ([...n].length < 2 || [...n].length > 20) return fail('Nicknames need 2 to 20 characters.', 'name');
    if ([...this.players.values()].some(p => p.name.toLowerCase() === n.toLowerCase())) return fail('Somebody already took that nickname.', 'name');
    if (this.players.size >= MAX) return fail('This room is full. Ten devils is the limit.', 'full');
    const p: Player = { id: this.id(6), name: n, avatar, token: this.id(32), score: 0, ready: false, connected: true, lostAt: 0, inventory: [], streak: 0, best: 0, fooled: 0, truths: 0, stolen: 0, fastest: 0, photo: null, photoV: 0 };
    this.players.set(p.id, p); this.bump(); return { ok: true, playerId: p.id, token: p.token };
  }
  byToken(t: unknown) { return typeof t === 'string' ? [...this.players.values()].find(p => p.token === t) : undefined; }
  connected(id: string, on: boolean) {
    const p = this.players.get(id); if (!p || p.connected === on) return; p.connected = on; p.lostAt = on ? 0 : this.clock.now(); this.bump();
    if (!on) this.maybeClose();
  }
  setPhoto(id: string, buf: Buffer | null): Ack {
    const p = this.players.get(id); if (!p) return fail('You are not in this room.');
    if (buf && this.phase !== 'LOBBY') return fail('Photos can only be added in the lobby.');
    p.photo?.fill(0); p.photo = buf; p.photoV = buf ? ++this.seq : 0; this.bump(); return OK;
  }
  remove(id: string) { const p = this.players.get(id); if (!p) return; p.photo?.fill(0); p.photo = null; this.players.delete(id); this.subs.delete(id); this.fakes.delete(id); this.wagers.delete(id); this.bump(); this.maybeClose(); }
  dispose() { this.closed = true; this.stop(); for (const p of this.players.values()) { p.photo?.fill(0); p.photo = null; } this.players.clear(); this.assets.clear(); }

  // ---- host ----------------------------------------------------------------
  host(type: string, a: { phaseId?: string; settings?: Partial<Settings>; playerId?: string }): Ack {
    this.lastActivity = this.clock.now();
    if (type === 'settings') { if (this.phase !== 'LOBBY') return fail('Settings are locked once the game starts.'); if (this.rehearsal && a.settings?.length) return fail('A rehearsal has one fixed length.'); Object.assign(this.settings, a.settings); this.bump(); return OK; }
    if (type === 'start') return this.start();
    if (type === 'pause') { if (!this.deadline || this.paused || this.phase === 'LOBBY') return fail('There is nothing to pause right now.'); this.paused = { left: Math.max(0, this.deadline - this.clock.now()), at: this.clock.now() }; this.stop(); this.bump(); return OK; }
    if (type === 'resume') {
      if (!this.paused) return fail('The game is not paused.'); const gone = this.clock.now() - this.paused.at;
      this.startedAt += gone; this.deadline! += gone; for (const e of this.effects.values()) e.until += gone; const left = this.paused.left; this.paused = null; this.arm(left); this.mysteryTimers(); this.effectTimer(); this.bump(); this.maybeClose(); return OK;
    }
    if (type === 'kick') { const p = this.players.get(a.playerId ?? ''); if (!p) return fail('That player is not here.'); if (!['LOBBY', 'INTERMISSION', 'PODIUM'].includes(this.phase)) return fail('Players can only be removed between rounds.'); if (this.phase === 'INTERMISSION' && p.connected) return fail('Only players who left can be removed during a game.'); this.remove(p.id); return OK; }
    if (type === 'end') { if (this.phase === 'LOBBY') return fail('No game is running.'); this.paused = null; this.pending = null; this.enter('PODIUM', null); return OK; }
    if (type === 'replay') { if (this.phase !== 'PODIUM') return fail('Finish this game first.'); this.toLobby(); return this.start(); }
    if (type === 'lobby') { if (this.phase !== 'PODIUM') return fail('Finish this game first.'); this.toLobby(); return OK; }
    if (type === 'skip') {
      if (a.phaseId !== this.phaseId) return fail('Too late, the game has already moved on.', 'stale');
      if (this.paused) return fail('Resume the game first.');
      if (['REVEAL', 'INTERMISSION', 'INTRO', 'COUNTDOWN', 'FINAL_REVEAL'].includes(this.phase)) { this.advance(); return OK; }
      if (!PLAYING.includes(this.phase)) return fail('There is nothing to skip.');
      for (const i of this.intents) this.players.get(i.by)?.inventory.push(i.power);
      this.lastHit = new Set(this.hitBefore); this.skipNext = true; this.pending = null;
      if (this.isFinal()) { const used = new Set([...this.seen, ...this.deck.map(d => d.q.id)]); const alt = this.bank.filter(q => q.mechanic === 'pick' && q.difficulty !== 'easy' && !this.deck.some(d => d.q.id === q.id)); const fresh = alt.filter(q => !used.has(q.id)); const pool = fresh.length ? fresh : alt; this.deck[this.index] = { ...this.deck[this.index], q: pool[Math.floor(this.rng() * pool.length)] }; this.load(); this.enter('FINAL_WAGER', T.FINAL_WAGER); }
      else this.next();
      return OK;
    }
    return fail('Unknown action.');
  }
  private toLobby() { this.stop(); this.reset(); this.phase = 'LOBBY'; this.phaseId = `p${++this.seq}`; this.deadline = null; this.paused = null; for (const p of this.players.values()) p.ready = false; this.bump(); }
  /** Pretend players may peek. Real rooms never answer this. */
  rehearsalAnswer(): unknown { if (!this.rehearsal || !this.q) return undefined; return this.q.mechanic === 'order' ? this.q.liveOrder!.map(o => o.id) : this.q.mechanic === 'fake' ? this.options.find(o => o.truth)?.id : this.q.liveCorrect; }
  private standing = new Map<string, number>();
  private reset() { this.standing.clear(); this.deck = []; this.index = -1; this.q = null; this.clearRound(); this.reveal = null; this.lastHit.clear(); this.hitBefore.clear(); this.skipped = false; for (const p of this.players.values()) Object.assign(p, { score: 0, inventory: [], streak: 0, best: 0, fooled: 0, truths: 0, stolen: 0, fastest: 0 }); }
  private start(): Ack {
    if (this.phase !== 'LOBBY') return fail('The game is already running.');
    const here = [...this.players.values()].filter(p => p.connected); if (here.length < MIN) return fail(`You need at least ${MIN} players on their phones.`);
    this.reset(); this.deck = this.rehearsal?.() ?? buildDeck(this.bank, this.settings, this.players.size, this.seen, this.rng); for (const c of this.deck) this.seen.add(c.q.id);
    if (this.settings.powers) for (const p of this.players.values()) p.inventory = [this.pickOf(S.ATTACKS), this.pickOf(['mirror', 'double'] as const)];
    this.enter('COUNTDOWN', T.COUNTDOWN); return OK;
  }
  private pickOf<X>(a: readonly X[]): X { return a[Math.floor(this.rng() * a.length)]; }

  // ---- phases --------------------------------------------------------------
  private stop() { this.clock.clear(this.timer); for (const t of this.extra) this.clock.clear(t); this.extra = []; }
  private arm(ms: number) { const id = this.phaseId; this.timer = this.clock.set(() => { if (this.phaseId === id && !this.paused && !this.closed) this.advance(); }, ms); }
  private enter(phase: Phase, seconds: number | null) {
    this.stop(); this.phase = phase; this.phaseId = `p${++this.seq}`; this.startedAt = this.clock.now(); this.subs.clear(); this.assets.clear(); this.url = undefined; this.effects.clear(); this.skipped = this.skipNext; this.skipNext = false;
    const ms = seconds === null ? null : seconds * 1000 / this.speed; this.deadline = ms === null ? null : this.startedAt + ms;
    if (phase === 'OBSERVE' && this.q?.mechanic === 'blink') this.url = this.asset(this.q.assetId);
    if (phase === 'QUESTION' && this.q?.mechanic === 'mystery') this.url = this.asset(`${this.q.assetId}-s1`);
    if (phase === 'QUESTION') { for (const a of this.attacks) if (!a.negated && a.power !== 'thief') { const l = S.landing(a); this.effects.set(l.victim, { power: a.power, until: this.startedAt + EFFECT / this.speed, cracks: 0, by: l.thief }); } this.effectTimer(); }
    if (phase === 'REVEAL' && this.q) { if (this.q.mechanic === 'blink') this.reveal!.imageUrl = this.asset(this.q.assetId); if (this.q.mechanic === 'mystery') this.reveal!.imageUrl = this.asset(`${this.q.assetId}-full`); }
    if (ms !== null) this.arm(ms); this.mysteryTimers(); this.bump();
  }
  private asset(file: string) { const t = this.id(20); this.assets.set(t, `${file}.png`); return `/img/${this.code}/${t}`; }
  assetFile(token: string) { return this.assets.get(token); }
  private effectTimer() { for (const e of this.effects.values()) this.extra.push(this.clock.set(() => this.bump(), Math.max(0, e.until - this.clock.now()) + 5)); }
  private mysteryTimers() {
    if (this.phase !== 'QUESTION' || this.q?.mechanic !== 'mystery' || !this.deadline) return; const d = this.deadline - this.startedAt, id = this.q.assetId;
    for (const s of [2, 3]) { const at = this.startedAt + d * (s - 1) / 3 - this.clock.now(); if (at > 0) this.extra.push(this.clock.set(() => { this.assets.clear(); this.url = this.asset(`${id}-s${s}`); this.bump(); }, at)); }
  }
  private isFinal() { return this.index === this.deck.length - 1; }
  private clearRound() { this.subs.clear(); this.fakes.clear(); this.options = []; this.wagers.clear(); this.intents = []; this.passed.clear(); this.attacks = []; this.effects.clear(); }
  private load() {
    this.clearRound(); const q = this.deck[this.index].q; const relabel = (o: Option[]) => new Map(o.map(x => [x.id, this.id(8)])); const live: Live = { ...q };
    if ('options' in q) { const m = relabel(q.options); live.liveOptions = q.mechanic === 'real' ? q.options.map(o => ({ id: m.get(o.id)!, text: o.text })) : shuffle(q.options, this.rng).map(o => ({ id: m.get(o.id)!, text: o.text })); if ('correctId' in q) live.liveCorrect = m.get(q.correctId); }
    if (q.mechanic === 'order') { live.liveOrder = q.items.map(o => ({ id: this.id(8), text: o.text })); const right = live.liveOrder; let s = shuffle(right, this.rng); while (s.every((o, i) => o.id === right[i].id)) s = shuffle(s, this.rng); live.liveOptions = s; }
    this.q = live;
  }
  private next() {
    this.reveal = null; this.index++; if (this.index >= this.deck.length) return this.enter('PODIUM', null);
    this.load(); const c = this.deck[this.index];
    if (this.index === 0 || this.deck[this.index - 1].block !== c.block) return this.enter('INTRO', T.INTRO);
    this.begin();
  }
  private begin() {
    if (this.isFinal()) return this.enter('FINAL_WAGER', T.FINAL_WAGER);
    const live = [...this.players.values()].filter(p => p.connected);
    if (this.powered()) { this.hitBefore = new Set(this.lastHit); if (live.some(p => p.inventory.length)) return this.enter('POWER_SELECT', this.settings.pace === 'party' ? 8 : 6); this.lastHit.clear(); }
    this.enter('READ', this.settings.pace === 'party' ? 5 : T.READ);
  }
  private powered() { return this.settings.powers && !this.isFinal() && !!this.q && POWERED.includes(this.q.mechanic); }
  private advance() {
    const slow = this.settings.pace === 'party' ? 1.5 : 1;
    switch (this.phase) {
      case 'COUNTDOWN': return this.next();
      case 'INTRO': return this.begin();
      case 'POWER_SELECT': this.attacks = S.resolveAttacks(this.intents); this.lastHit = new Set(this.attacks.filter(a => !a.negated).map(a => S.landing(a).victim)); return this.enter('READ', this.attacks.length ? 5.3 : this.settings.pace === 'party' ? 5 : T.READ);
      case 'READ': return this.q!.mechanic === 'fake' ? this.enter('BLUFF_WRITE', T.BLUFF_WRITE) : this.q!.mechanic === 'blink' ? this.enter('OBSERVE', T.OBSERVE) : this.enter('QUESTION', T.ANSWER[this.q!.mechanic] + (slow > 1 ? 4 : 0)); /* nobody sees the question early, so a party gets time to read it */
      case 'OBSERVE': return this.enter('QUESTION', T.ANSWER.blink + (slow > 1 ? 4 : 0));
      case 'BLUFF_WRITE': this.buildBluffs(); return this.enter('BLUFF_VOTE', T.BLUFF_VOTE);
      case 'QUESTION': case 'BLUFF_VOTE': case 'FINAL_QUESTION': { this.score(); return this.enter('LOCKED', T.LOCKED); }
      case 'LOCKED': this.apply(); return this.enter(this.isFinal() ? 'FINAL_REVEAL' : 'REVEAL', (this.isFinal() ? 10 : T.REVEAL[this.q!.mechanic] + /* one more lie, a little more time */ Math.max(0, (this.reveal?.fakes?.length ?? 0) - 5) * 1.2) * slow);
      case 'REVEAL': { const end = this.deck[this.index + 1]?.block !== this.deck[this.index].block; if (!end) return this.next(); this.comeback(); return this.enter('INTERMISSION', 11 * slow); }
      case 'INTERMISSION': this.standing = new Map([...this.players.values()].map(p => [p.id, p.score])); return this.next();
      case 'FINAL_WAGER': return this.enter('FINAL_QUESTION', T.FINAL_QUESTION);
      case 'FINAL_REVEAL': return this.enter('PODIUM', null);
    }
  }
  private active() { const now = this.clock.now(); return [...this.players.values()].filter(p => p.connected || now - p.lostAt < GRACE); }
  private maybeClose() {
    if (this.paused || !this.deadline) return; const waiting = this.active(); if (!waiting.some(p => p.connected)) return;
    const did: ((p: Player) => boolean) | null = this.phase === 'POWER_SELECT' ? p => this.passed.has(p.id) || !p.inventory.length : this.phase === 'BLUFF_WRITE' ? p => this.fakes.has(p.id) : this.phase === 'FINAL_WAGER' ? p => this.wagers.has(p.id)
      : ['QUESTION', 'BLUFF_VOTE', 'FINAL_QUESTION'].includes(this.phase) ? p => this.subs.has(p.id) : null;
    if (!did) return; const open = waiting.filter(p => !did(p)); if (!open.length) return this.advance();
    // Only people who just dropped out are missing: look again when their grace period ends.
    if (open.every(p => !p.connected)) { const id = this.phaseId; this.extra.push(this.clock.set(() => { if (this.phaseId === id) this.maybeClose(); }, Math.max(...open.map(p => p.lostAt)) + GRACE - this.clock.now() + 20)); }
  }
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
    if (type === 'ready') { if (this.phase !== 'LOBBY') return fail('The game has already started.'); p.ready = a.value !== false; this.bump(); return OK; }
    if (type === 'avatar') { if (this.phase !== 'LOBBY') return fail('Characters can only be changed in the lobby.'); if (a.avatar) p.avatar = a.avatar; this.bump(); return OK; }
    if (type === 'leave') { this.remove(pid); return OK; }
    if (a.phaseId !== this.phaseId) return fail('Too late, that round has closed.', 'stale');
    if (this.paused) return fail('The game is paused.');
    const now = this.clock.now(); if (this.deadline && now > this.deadline) return fail('Time is up.', 'stale');
    if (type === 'power') return this.usePower(p, a.power, a.target);
    if (type === 'pass') { if (this.phase !== 'POWER_SELECT') return fail('Powers are closed.'); this.passed.add(pid); this.bump(); this.maybeClose(); return OK; }
    if (type === 'iceBreak') { const e = this.effects.get(pid); if (!e || e.power !== 'ice') return OK; e.cracks++; if (e.cracks >= 3) this.effects.delete(pid); this.bump(); return OK; }
    if (type === 'fake') {
      if (this.phase !== 'BLUFF_WRITE') return fail('Writing time is over.', 'stale'); if (this.fakes.has(pid)) return fail('Your lie is already in.', 'dup');
      const t = typeof a.value === 'string' ? a.value.replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim() : ''; const n = S.normalise(t);
      if (!n) return fail('Write something first.'); if ([...t].length > 100) return fail('Keep it under 100 characters.');
      if (n === S.normalise((this.q as { truth: string }).truth)) return fail('Too close to the truth. Write a different lie.', 'truth');
      this.fakes.set(pid, t); this.bump(); this.maybeClose(); return OK;
    }
    if (type === 'wager') { if (this.phase !== 'FINAL_WAGER') return fail('Betting is closed.', 'stale'); if (this.wagers.has(pid)) return fail('Your bet is already in.', 'dup'); if (!S.validWager(a.value, p.score)) return fail(`Bet between 0 and ${S.maxWager(p.score)}, in steps of 100.`); this.wagers.set(pid, a.value); this.bump(); this.maybeClose(); return OK; }
    if (type === 'answer') return this.answer(p, a.value, now);
    return fail('Unknown action.');
  }
  private answer(p: Player, v: unknown, now: number): Ack {
    if (!['QUESTION', 'BLUFF_VOTE', 'FINAL_QUESTION'].includes(this.phase) || !this.q) return fail('Answers are not open.', 'stale');
    if (this.subs.has(p.id)) return fail('Your answer is already locked in.', 'dup');
    const e = this.effects.get(p.id); if (e?.power === 'ice' && now < e.until) return fail('You are frozen. Break the ice first.', 'frozen');
    const q = this.q;
    if (this.phase === 'BLUFF_VOTE') { const o = this.options.find(k => k.id === v); if (!o) return fail('Pick one of the answers.'); if (o.authors.includes(p.id)) return fail('You cannot vote for your own lie.'); }
    else if (q.mechanic === 'almost') { if (typeof v !== 'number' || !Number.isFinite(v)) return fail('Type a number.'); if (v < q.range[0] || v > q.range[1]) return fail(`Choose a number from ${q.range[0]} to ${q.range[1]}.`); }
    else if (q.mechanic === 'order') { if (!S.isPermutation(v, q.liveOptions!.map(o => o.id))) return fail('Put all four in order.'); }
    else if (q.mechanic === 'who') { if (typeof v !== 'string' || !this.players.has(v)) return fail('Pick a player.'); }
    else if (!q.liveOptions?.some(o => o.id === v)) return fail('Pick one of the answers.');
    this.subs.set(p.id, { value: v, left: this.deadline! - now, stage: S.mysteryStage(now - this.startedAt, this.deadline! - this.startedAt) });
    this.bump(); this.maybeClose(); return OK;
  }
  private blocked(p: Player, id: string): string | null {
    const t = this.players.get(id); if (!t || id === p.id) return 'Pick another player.'; if (!t.connected) return 'Away right now';
    if (this.intents.some(i => i.target === id)) return 'Already a target';
    if (this.lastHit.has(id) && [...this.players.values()].some(o => o.id !== p.id && o.id !== id && o.connected && !this.lastHit.has(o.id) && !this.intents.some(i => i.target === o.id))) return 'Hit last time, safe now';
    return null;
  }
  private usePower(p: Player, power?: Power, target?: string): Ack {
    if (this.phase !== 'POWER_SELECT') return fail('Powers are closed for this question.', 'stale'); if (this.passed.has(p.id)) return fail('You already chose for this question.', 'dup');
    const i = power ? p.inventory.indexOf(power) : -1; if (i < 0) return fail('You do not have that power.');
    if (S.isAttack(power!)) { const why = this.blocked(p, target ?? ''); if (why) return fail(`${why}. Your power is safe, choose someone else.`, 'target'); }
    p.inventory.splice(i, 1); this.intents.push({ by: p.id, power: power!, target: S.isAttack(power!) ? target : undefined }); this.passed.add(p.id); this.bump(); this.maybeClose(); return OK;
  }

  // ---- scoring -------------------------------------------------------------
  private pending: { total: Map<string, number>; correct: Set<string> } | null = null;
  private score() {
    const q = this.q!, dur = this.deadline! - this.startedAt; const before = new Map([...this.players.values()].map(p => [p.id, p.score])); const base = new Map<string, number>(); const right = new Set<string>();
    const r: Reveal = { deltas: {}, explanation: q.explanation || undefined, answers: {} }; const subs = [...this.subs].filter(([id]) => this.players.has(id)); const label = (id: string) => q.liveOptions?.find(o => o.id === id)?.text;
    if (this.isFinal()) { r.correctId = q.liveCorrect; r.wagers = {}; for (const id of before.keys()) { const w = this.wagers.get(id) ?? 0, v = this.subs.get(id)?.value as string | undefined; const ok = v === q.liveCorrect; if (ok) right.add(id); r.wagers[id] = w; base.set(id, ok ? w : -w); if (v) r.answers![id] = { optionId: v, text: label(v), correct: ok }; } }
    else if (q.mechanic === 'pick' || q.mechanic === 'real' || q.mechanic === 'odd' || q.mechanic === 'blink' || q.mechanic === 'mystery') {
      r.correctId = q.liveCorrect; if (q.mechanic === 'blink') r.proof = q.proof;
      for (const [id, s] of subs) { const ok = s.value === q.liveCorrect; if (ok) { right.add(id); base.set(id, q.mechanic === 'blink' ? 1000 : q.mechanic === 'mystery' ? S.MYSTERY[s.stage - 1] : 600 + S.speedBonus(q.mechanic === 'pick' ? 400 : 300, s.left, dur)); const pl = this.players.get(id)!; if (q.mechanic === 'pick') pl.fastest = Math.max(pl.fastest, S.speedBonus(400, s.left, dur)); } r.answers![id] = { optionId: s.value as string, text: label(s.value as string), correct: ok }; }
    } else if (q.mechanic === 'almost') { r.answer = q.answer; const g = new Map(subs.map(([id, s]) => [id, s.value as number])); for (const [id, n] of S.almostScores(q.answer, g)) base.set(id, n); for (const [id, n] of g) r.answers![id] = { value: n, correct: n === q.answer }; }
    else if (q.mechanic === 'order') { r.correctOrder = q.liveOrder; const ids = q.liveOrder!.map(o => o.id); for (const [id, s] of subs) { const n = S.orderScore(ids, s.value as string[]); base.set(id, n); r.answers![id] = { text: `${ids.filter((x, i) => (s.value as string[])[i] === x).length} of 4 in place`, correct: n === 1000 }; } }
    else if (q.mechanic === 'read') { const pl = S.plurality(subs.map(([, s]) => s.value as string)); r.counts = pl.counts; r.winners = pl.winners; delete r.answers; for (const [id, s] of subs) if (pl.winners.includes(s.value as string)) base.set(id, 700); }
    else if (q.mechanic === 'who') { const pl = S.plurality(subs.map(([, s]) => s.value as string)); r.counts = pl.counts; r.winners = pl.winners; delete r.answers; }
    else if (q.mechanic === 'fake') { const votes = new Map(subs.map(([id, s]) => [id, s.value as string])); const b = S.bluffScores(this.options, votes); for (const [id, n] of b.scores) base.set(id, n); r.truth = q.truth; delete r.answers; r.fakes = this.options.map(o => ({ id: o.id, text: o.text, truth: o.truth, authors: o.authors.filter(x => this.players.has(x)), voters: [...votes].filter(([, v]) => v === o.id).map(([k]) => k) })); for (const [id, n] of b.fooled) { const pl = this.players.get(id); if (pl) pl.fooled += n; } for (const [v, o] of votes) if (this.options.find(x => x.id === o)?.truth) this.players.get(v)!.truths++; }
    const doublers = new Set(this.intents.filter(i => i.power === 'double').map(i => i.by)); const out = S.settle(before, base, right, doublers, this.attacks.filter(a => this.players.has(a.by) && this.players.has(a.target)));
    r.doubles = out.doubles; r.thefts = out.thefts; for (const [id, n] of out.total) r.deltas[id] = n - before.get(id)!;
    this.pending = { total: out.total, correct: right }; this.reveal = r;
  }
  private apply() {
    const x = this.pending; if (!x) return; this.pending = null; const r = this.reveal!; r.earned = [];
    for (const p of this.players.values()) { const t = x.total.get(p.id); if (t !== undefined) p.score = t; }
    for (const t of r.thefts ?? []) { const p = this.players.get(t.by); if (p) p.stolen += t.amount; }
    if (this.q && !this.isFinal() && ['pick', 'real', 'odd', 'blink', 'mystery'].includes(this.q.mechanic)) for (const p of this.players.values()) {
      if (!x.correct.has(p.id)) { p.streak = 0; continue; } p.streak++; p.best = Math.max(p.best, p.streak);
      if (this.settings.powers && p.streak % 3 === 0) this.give(p, this.pickOf([...S.ATTACKS, 'mirror', 'double'] as const), 'streak');
    }
  }
  private give(p: Player, power: Power, why: 'streak' | 'comeback') { if (p.inventory.length >= CAP) return; p.inventory.push(power); (this.reveal!.earned ??= []).push({ id: p.id, power, why }); }
  private comeback() {
    this.reveal = { deltas: {}, earned: [] }; if (!this.settings.powers || !this.players.size || this.index + 1 === this.deck.length - 1) return; const s = [...this.players.values()].map(p => p.score); const lo = Math.min(...s);
    if (Math.max(...s) - lo < 1000) return; for (const p of this.players.values()) if (p.score === lo) this.give(p, this.pickOf(['ice', 'thief', 'ice', 'thief', 'wobble', 'mirror', 'double'] as const), 'comeback');
  }
  private awards(): Award[] {
    const out: Award[] = []; const top = (k: 'best' | 'fooled' | 'truths' | 'stolen' | 'fastest', min: number, title: string, d: (n: number) => string) => { const m = Math.max(0, ...[...this.players.values()].map(p => p[k])); if (m < min) return; for (const p of [...this.players.values()].filter(q => q[k] === m).slice(0, 2)) out.push({ playerId: p.id, title, detail: d(m) }); };
    top('best', 2, 'Hot Streak', n => `${n} right in a row`); top('fooled', 1, 'Bluff Master', n => `Fooled ${n} ${n === 1 ? 'player' : 'players'}`); top('truths', 1, 'Lie Detector', n => `Found the truth ${n === 1 ? 'once' : `${n} times`}`); top('stolen', 1, 'Light Fingers', n => `Stole ${n} points`); top('fastest', 250, 'Quickest Claw', () => 'Fastest right answer'); return out;
  }

  // ---- projection ----------------------------------------------------------
  private bump() { this.revision++; this.onChange(); }
  minutes(): Record<Length, number> {
    const slow = this.settings.pace === 'party' ? 1.5 : 1, read = slow > 1 ? 9 : T.READ, pw = this.settings.powers ? (slow > 1 ? 9.3 : 8) : 0; const est = (l: Length) => { let t = T.COUNTDOWN + T.FINAL_WAGER + T.FINAL_QUESTION + 10 * slow; PLANS[l].forEach((b, i) => { t += T.INTRO; if (i === PLANS[l].length - 1) return; t += 11 * slow; for (const [m] of b.slots) t += m.reduce((s, x) => s + read + (x === 'fake' ? 50 : T.ANSWER[x]) + (x === 'blink' ? 8 : 0) + (POWERED.includes(x) ? pw : 0) + T.REVEAL[x] * slow + T.LOCKED, 0) / m.length; }); return Math.ceil(t / 60); };
    return { quick: est('quick'), classic: est('classic'), full: est('full') };
  }
  view(role: 'tv' | 'player' | 'host', pid?: string): View {
    const now = this.clock.now(), q = this.q, ph = this.phase, rk = S.ranks(new Map([...this.players.values()].map(p => [p.id, p.score]))); const answered = (id: string) => ph === 'POWER_SELECT' ? this.passed.has(id) || this.intents.some(i => i.by === id) : ph === 'BLUFF_WRITE' ? this.fakes.has(id) : ph === 'FINAL_WAGER' ? this.wagers.has(id) : this.subs.has(id);
    const v: View = { code: this.code, revision: this.revision, phaseId: this.phaseId, phase: ph, serverNow: now, startedAt: this.startedAt, deadline: this.deadline, paused: !!this.paused, pausedLeft: this.paused?.left, settings: this.settings, minPlayers: MIN, maxPlayers: MAX, minutes: this.minutes(), number: Math.max(0, this.index + 1), total: this.deck.length, skipped: this.skipped || undefined,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, avatar: p.avatar, photo: p.photoV, score: p.score, rank: rk.get(p.id)!, ready: p.ready, connected: p.connected, answered: answered(p.id), streak: p.streak })) };
    const card = this.deck[this.index]; if (card && ph !== 'PODIUM') { const b = PLANS[this.settings.length][card.block]; v.block = { name: b.name, blurb: b.blurb, index: card.block + 1, count: PLANS[this.settings.length].length, art: card.block }; }
    const open = ['QUESTION', 'FINAL_QUESTION', 'BLUFF_VOTE', 'LOCKED', 'REVEAL', 'FINAL_REVEAL'].includes(ph);
    if (q && ['POWER_SELECT', 'READ', 'OBSERVE', 'BLUFF_WRITE'].concat(open ? [ph] : []).includes(ph)) {
      v.question = { mechanic: q.mechanic, category: q.category, /* the question reaches every screen at the same moment as its answers */ prompt: ph === 'POWER_SELECT' || ph === 'OBSERVE' || ph === 'READ' ? '' : q.prompt, powers: this.powered(), imageUrl: this.url };
      if (q.mechanic === 'almost') { v.question.unit = q.unit; v.question.range = q.range; } if (q.mechanic === 'order') v.question.ends = q.ends; if (q.mechanic === 'mystery') { v.question.variant = q.variant; if (ph === 'QUESTION') v.question.stage = S.mysteryStage((this.paused?.at ?? now) + 2 - this.startedAt, this.deadline! - this.startedAt); }
      if (open) v.question.options = q.mechanic === 'fake' ? this.options.map(o => ({ id: o.id, text: o.text })) : q.liveOptions;
    }
    if (ph === 'FINAL_WAGER' || ph === 'FINAL_QUESTION') v.finalCategory = q!.category;
    if (!['POWER_SELECT', 'LOBBY', 'PODIUM', 'INTERMISSION'].includes(ph) && this.attacks.length) v.attacks = this.attacks;
    if (['REVEAL', 'FINAL_REVEAL', 'INTERMISSION'].includes(ph) && this.reveal) v.reveal = this.reveal;
    if (this.rehearsal) v.demo = true;
    if (ph === 'INTERMISSION') { const was = new Map([...this.players.keys()].map(id => [id, this.standing.get(id) ?? 0])), r = S.ranks(was); v.before = Object.fromEntries([...was].map(([id, score]) => [id, { score, rank: r.get(id)! }])); }
    if (ph === 'PODIUM') v.awards = this.awards();
    if (role === 'host') v.isHost = true;
    const p = role === 'player' && pid ? this.players.get(pid) : undefined;
    if (p) {
      const it = this.intents.find(i => i.by === p.id), e = this.effects.get(p.id);
      v.me = { id: p.id, name: p.name, avatar: p.avatar, photo: p.photoV, score: p.score, ready: p.ready, inventory: p.inventory, streak: p.streak, locked: answered(p.id), submission: ph === 'BLUFF_WRITE' ? this.fakes.get(p.id) : ph === 'FINAL_WAGER' ? this.wagers.get(p.id) : this.subs.get(p.id)?.value, power: it ? { power: it.power, target: it.target } : this.passed.has(p.id) ? 'skip' : undefined };
      if (ph === 'POWER_SELECT') v.me.targets = [...this.players.values()].filter(o => o.id !== p.id).map(o => { const why = this.blocked(p, o.id); return { id: o.id, ok: !why, why: why ?? undefined }; });
      if (e && now < e.until) v.me.effect = e; if (ph === 'FINAL_WAGER') v.me.maxWager = S.maxWager(p.score);
      if (ph === 'FINAL_QUESTION') v.me.maxWager = this.wagers.get(p.id) ?? 0;
      if (ph === 'BLUFF_VOTE' && v.question) { v.me.ownOptionId = this.options.find(o => o.authors.includes(p.id))?.id; const o = v.question.options!; const k = [...p.id].reduce((s, c) => s + c.charCodeAt(0), 0) % o.length; v.question = { ...v.question, options: [...o.slice(k), ...o.slice(0, k)] }; }
    }
    return v;
  }
}
