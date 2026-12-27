// The host's memory and his cue sheet. It works only from what the server has already decided: who answered when, who was right, what flew where.
// Every phase that has a script gets it once, when the phase begins, so a refresh or a second screen reads the same words at the same moment.
import type { Attack, Cast, Extra, Mechanic, Plan, Portrait, Power, Recap, Reveal, Say, Step, Verdict } from '../shared/types.js';
import { clipMs } from '../shared/clips.js';
import { CALLS, LINES, slug, strike } from '../shared/voice.js';
import { ballots, EXACT, LAPS } from '../shared/beats.js'; import { landing, ranks } from './scoring.js'; import { Diary, headline, prizes, stake, write, type Fact } from './recap.js';
type Who = { id: string; name: string; avatar: { creature: number; secret?: string }; connected: boolean; score: number };
type Rng = () => number;
/** One answered question, as the server settled it. */
export interface Round { mechanic: Mechanic; final: boolean; reveal: Reveal; /** Accepted answers, first to last. */ queue: string[]; right: ReadonlySet<string>; after: Map<string, number>; casts: Cast[]; attacks?: Attack[]; /** Milliseconds from the opening of the answers to each accepted one. */ took?: Map<string, number>; /** The span of a number question. */ range?: [number, number]; unit?: string; /** What a secret vote was about. */ prompt?: string; /** How many questions the game has. */ total?: number }
interface Clip { file: string; ms: number; text: string }
interface Idea { cat: string; who?: string; /** 1 always wins, 4 is small talk. */ tier: 1 | 2 | 3 | 4; /** Said between the name and the remark: how long the streak is, which place, which power. */ parts?: [string, number][]; /** For a sentence with two people in it. */ on?: string }
export interface Standing { score: number; rank: number }
/** Two remarks that would sound like the same one: the same first words, or mostly the same words. */
const words = (t: string) => t.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/ +/).filter(Boolean);
export const alike = (a: string, b: string) => { const x = words(a), y = words(b), set = new Set(x), both = [...new Set(y)].filter(w => set.has(w)).length; return x.slice(0, 2).join(' ') === y.slice(0, 2).join(' ') || both / Math.min(set.size, new Set(y).size) > .7; };
/** Rounds in which a plain right or wrong exists for everybody. */
export const CLEAR: Mechanic[] = ['pick', 'real', 'odd', 'blink', 'mystery'];
const GAP = 160;
/** In a rehearsal the prizes with the fewest chances go first, so the host sees all of them. A comeback can happen in any act, a mini-game's too. */
const REHEARSED: Record<string, number> = { 'suspiciously-innocent': 20, 'comeback-devil': 14, 'public-enemy': 12, 'trigger-happy': 8, 'big-brain': 8 };
export class Director {
  private round = 0; private said = new Map<string, number>(); private teased = new Map<string, number>(); 
  /* what has been said. `used` is this game; the rest is kept for as long as the room lives, so the next game sounds fresh */ private used = new Set<string>(); private when = new Map<string, number>(); private rendered: string[] = []; private tail: string[] = []; private count = 0; private games = 0;
 
  private good = new Map<string, number>(); private bad = new Map<string, number>(); private low = new Map<string, number>(); private leader: string | null = null; private prev = new Map<string, Standing>(); private ran = false; private under = new Set<string>(); private known = new Set<Mechanic>(); private chatter = 0;
  private hurt = new Map<string, number>(); private feud = new Map<string, { n: number; last: number }>();
  /* the recap: what this act has brought, who has already had the spotlight, and which prizes are gone */ private diary = new Diary(); private lit = new Map<string, number>(); private shown = new Map<string, number>(); private prized = new Set<string>(); private rested = true;
  /** A rehearsal holds nothing back: every private line and every prize that fits. */ all = false;
  private extras = 0; private extraAt = -9; private told = new Set<string>();
  /** Whether this kind of round has been explained tonight. */ met(m: Mechanic) { return this.known.has(m); }
  constructor(private rng: Rng, private roster: () => Portrait[] | null, private extra: () => Extra[] = () => []) {}
  reset() { for (const m of [this.said, this.teased, this.good, this.bad, this.low, this.hurt, this.feud, this.used, this.prev, this.under, this.known, this.diary, this.lit, this.shown, this.prized]) m.clear(); this.rested = true; this.round = this.extras = this.chatter = 0; this.extraAt = -9; this.leader = null; this.ran = false; }

  // ---- clips ----
  private call(p: Who) { const s = p.avatar.secret && this.roster()?.find(c => c.id === p.avatar.secret); if (s && s.say) return { file: `@${s.id}`, ms: s.say }; const file = `call-${s ? CALLS.length : (p.avatar.creature % (CALLS.length - 1)) + 1}`; return { file, ms: clipMs(file) }; }
  private clip(cat: string, i: number): Clip { const file = `${slug(cat)}-${i + 1}`; return { file, ms: clipMs(file), text: LINES[cat][i] }; }
  private free(cat: string) { return LINES[cat].some((_, i) => !this.used.has(`${slug(cat)}-${i + 1}`)); }
  /** A line nobody has heard this game, the one that has rested longest in this room, and nothing that sounds like the last two. `must` is for the moments that cannot be silent: there an old line may come back. `about` is who it is for, so the same sentence about the same person rests longest of all. */
  private line(cat: string, must = false, about = '', only?: number[]): Clip | null {
    const all = LINES[cat].map((_, i) => this.clip(cat, i)).filter((_, i) => !only || only.includes(i)); let l = all.filter(c => !this.used.has(c.file)); if (!l.length) { if (!must) return null; l = all; }
    const fresh = l.filter(c => !this.tail.some(t => alike(t, c.text))); if (fresh.length) l = fresh; else if (!must) return null;
    const k = (c: Clip) => (this.when.get(c.file) ?? -1e6) + (this.rendered.includes(about + c.file) ? 5e5 : 0); const c = l.map(c => ({ c, k: k(c), r: this.rng() })).sort((a, b) => a.k - b.k || a.r - b.r)[0].c; this.heard(c, about); return c;
  }
  private heard(c: Clip, about = '') { this.used.add(c.file); this.when.set(c.file, ++this.count); this.rendered.push(about + c.file); if (this.rendered.length > 300) this.rendered.shift(); this.tail.push(c.text); if (this.tail.length > 2) this.tail.shift(); }
  private fixed(cat: string, i: number) { const c = this.clip(cat, i); this.used.add(c.file); return c; }
  /** Clips one after the other. They share one caption, so a muted TV shows the whole sentence. */
  private chain(at: number, text: string, clips: { file: string; ms: number }[], gap = GAP): { say: Say[]; end: number } { const say: Say[] = []; for (const c of clips) { say.push({ at: Math.round(at), file: c.file, text }); at += c.ms + gap; } return { say, end: at - gap }; }
  private remark(at: number, cat: string, p?: Who, parts: Clip[] = []) { const l = this.line(cat, true, p?.id)!; const all = [...(p ? [this.call(p)] : []), ...parts, l]; return this.chain(at, [p ? `${p.name}.` : '', ...parts.map(x => x.text), l.text].filter(Boolean).join(' '), all, p ? 260 : GAP); }
  /** One line on its own, or nothing. */
  private solo(at: number, l: Clip | null): Plan { return { ms: 0, say: l ? this.chain(at, l.text, [l]).say : [] }; }

  // ---- the opening, once per game ----
  /** `back` is a host who has done this before, in another room. Then he keeps it short. */
  opening(ps: Who[], back = false): Plan {
    const again = this.games++ > 0 || back;
    const beats = [{ name: 'dark', at: 0 }, { name: 'curtain', at: 500 }]; const say: Say[] = []; let t = 2300;
    for (const l of again ? [this.line('again', true)!, this.fixed('open', 2)] : [0, 1, 2].map(i => this.fixed('open', i))) { const c = this.chain(t, l.text, [l]); say.push(...c.say); t = c.end + 420; }
    const big = ps.length > 10, hold = again ? 1300 : ps.length > 7 ? 1500 : 1900; ps.forEach((p, i) => { beats.push({ name: `p${i}`, at: t }); const k = this.call(p); say.push({ at: t + 550, file: k.file, text: '' }); t += Math.max(hold, 550 + k.ms + (again ? 250 : /* a crowd walks on faster */ big ? 400 : 650)); });
    beats.push({ name: 'all', at: t }); const a = back ? null : !again ? this.fixed('open', 3) : this.line('line-up', true)!, c = a ? this.chain(t + 500, a.text, [a]) : { say: [], end: t + 700 }; say.push(...c.say); beats.push({ name: 'logo', at: c.end + 500 }); const z = this.fixed('open', 4), d = this.chain(c.end + 1100, z.text, [z]); say.push(...d.say); return { ms: d.end + 1500, beats, say };
  }

  // ---- the attack scene: resolved at once, shown one at a time ----
  attack(ps: Who[], attacks: Attack[], casts: Cast[]): Plan {
    const who = (id: string) => ps.find(p => p.id === id); const real = attacks.filter(a => who(a.by) && who(a.target));
    if (!real.length && !casts.length) { const l = this.line('strike-none'), c = l ? this.chain(900, l.text, [l]) : { say: [], end: 0 }; return { ms: Math.max(3000, c.end + 700), beats: [{ name: 'charge', at: 0 }, { name: 'after', at: 700 }], say: c.say }; }
    // what the audience should notice, judged before this round is remembered
    const revenge = real.find(a => !a.reflected && this.round - (this.hurt.get(`${a.target}>${a.by}`) ?? -9) <= 3); const feud = real.find(a => { const f = this.feud.get(`${a.by}>${a.target}`); return f && f.n >= 2 && this.round - f.last <= 4; });
    this.diary.strike(real); for (const a of real) { this.hurt.set(`${a.by}>${a.target}`, this.round); const k = `${a.by}>${a.target}`, f = this.feud.get(k) ?? { n: 0, last: 0 }; this.feud.set(k, { n: f.n + 1, last: this.round }); }
    const heat = new Map<string, number>(); for (const a of real) heat.set(a.target, (heat.get(a.target) ?? 0) + 1); const order = [...heat.keys()].sort((a, b) => heat.get(a)! - heat.get(b)!);
    /* quiet powers first, then the attacks, victim by victim, the most wanted one last. A mirror shows itself when something hits it. */
    const steps: Step[] = [...casts.filter(c => c.power !== 'mirror' || !heat.has(c.by)).map(c => ({ by: c.by, power: c.power as Power })), ...order.flatMap(id => real.filter(a => a.target === id).map(a => ({ by: a.by, target: a.target, power: a.power as Power, reflected: a.reflected || undefined })))];
    /* the host says the first one in full, and the first one a mirror throws back; the rest speak for themselves. He never uses the same words for a power twice in a game. */
    const verb = (s: Step) => s.power === 'mirror' ? 'does-shield' : `does-${s.power}`; const can = steps.filter(s => this.free(verb(s)) && (!s.reflected || this.free('does-mirror'))); const first = can.find(s => s.reflected) ?? can.find(s => s.target) ?? can[0]; const told = new Set<Step>(first && (first.reflected || this.rng() < .4) ? [first] : []); if (told.size && first && steps.length > 3) { const other = can.find(s => s !== first && s.target && !s.reflected && s.power !== first.power); if (other && this.rng() < .5) told.add(other); }
    const beats: Plan['beats'] = [], say: Say[] = []; let t = 0; if (steps.length > 6) told.delete([...told][1]);
    steps.forEach((s, i) => {
      const a = who(s.by)!, b = s.target ? who(s.target)! : null, put = (k: string, at: number) => beats!.push({ name: `${k}${i}`, at: Math.round(at) }); put('s', t); let hit = t + (b ? 740 : 640);
      if (told.has(s)) { const does = this.line(verb(s), true)!; const text = b ? `${a.name} ${does.text[0].toLowerCase()}${does.text.slice(1).replace('...', '')} ${b.name}${s.reflected ? '.' : '.'}` : `${a.name} ${does.text[0].toLowerCase()}${does.text.slice(1)}`; const c = this.chain(t + 350, text, [this.call(a), does, ...(b ? [this.call(b)] : [])]); say.push(...c.say); hit = b ? c.say[2].at + 150 : c.say[1].at + 250; if (s.reflected) { const m = this.line('does-mirror', true)!, d = this.chain(c.end + 260, `${b!.name} ${m.text[0].toLowerCase()}${m.text.slice(1)}`, [m]); say.push(...d.say); put('f', hit - 620); put('h', hit); const back = d.say[0].at + 350; put('b', back); put('r', back + 620); t = Math.max(back + 620 + 1000, d.end + 350); return; } put('f', hit - 620); put('h', hit); t = Math.max(hit + 1100, c.end + 400); return; }
      put('f', hit - 620); put('h', hit); if (s.reflected) { put('b', hit + 550); put('r', hit + 1170); t = hit + 1850; } else t = hit + (b ? 790 : 600);
    });
    // the last word: one remark for the whole scene
    const mirrored = real.some(a => a.reflected), top = Math.max(0, ...heat.values()), k = strike({ attacks: real, casts, players: ps as never }); const ideas: Idea[] = [];
    if (mirrored) ideas.push({ cat: 'karma', tier: 1 }); if (top >= 3) ideas.push({ cat: k === 'strike-back' ? 'strike-many' : k, tier: 1 }); if (revenge) ideas.push({ cat: 'revenge', tier: 2 }); if (feud) ideas.push({ cat: 'rivalry', tier: 2 }); if (top === 2 && !mirrored) ideas.push({ cat: 'strike-two', tier: 3 }); if (real.length >= 3 && heat.size >= 2 && !mirrored) ideas.push({ cat: 'strike-mess', tier: 2 });
    if (!mirrored) { const kinds = new Set(steps.map(s => s.power)); if (kinds.size === 1) ideas.push({ cat: real.length ? `hit-${steps[0].power}` : `cast-${steps[0].power}`, tier: 3 }); else ideas.push({ cat: real.length ? 'strike-one' : 'strike-quiet', tier: 4 }); }
    /* one card gets one sentence: the scene stays short */ const idea = this.choose(steps.length === 1 && told.size ? ideas.filter(i => i.tier < 3) : ideas, 2); if (steps.length > 1 || idea) { for (const name of ['fly', 'hit', 'back', 'return', 'after']) beats!.push({ name, at: Math.round(t) }); if (idea) { const c = this.remark(t + 350, idea.cat); say.push(...c.say); t = Math.max(t + 1300, c.end + 350); } else t += 850; }
    return { ms: Math.round(t), beats, say, steps };
  }

  // ---- after the answers ----
  /** Everything worth saying about a round, best first. Nothing here is a guess. */
  ideas(ps: Who[], r: Round): Idea[] {
    const out: Idea[] = [], here = (id?: string) => !id || ps.some(p => p.id === id), add = (tier: Idea['tier'], cat: string, who?: string, more: Partial<Idea> = {}) => { if (here(who) && here(more.on)) out.push({ cat, who, tier, ...more }); }; const rv = r.reveal, n = ps.length, q = r.queue.filter(id => ps.some(p => p.id === id)), hits = r.attacks ?? [];
    if (r.final) { const bets = Object.entries(rv.wagers ?? {}).filter(([id, w]) => w >= 5 && ps.some(p => p.id === id) && r.queue.includes(id)).sort((a, b) => b[1] - a[1]); if (bets.length) { const [id] = bets[0]; add(1, r.right.has(id) ? 'bet-won' : 'bet-lost', id); } return out; }
    /* a secret vote: only the count, which is on the TV for everybody */
    if (r.mechanic === 'who') { const c = Object.values(rv.counts ?? {}).filter(x => x > 0).sort((a, b) => b - a), all = c.reduce((s, x) => s + x, 0), w = rv.winners ?? [], gap = (c[0] ?? 0) - (c[1] ?? 0); if (all < 3 || !w.length) return out; if (w.length > 1) add(2, 'vote-tie'); else if (c.length === 1) add(1, 'vote-all', w[0]); else if (gap === 1) add(2, 'vote-close', w[0]); else add(2, 'vote-most', w[0]); return out; }
    // ---- the table: who leads, who climbs, who runs away with it ----
    const now = ranks(r.after), by = [...r.after.values()].sort((a, b) => b - a), tops = [...now].filter(([, x]) => x === 1).map(([id]) => id), sole = tops.length === 1 ? tops[0] : null, was = this.prev; this.prev = new Map([...r.after].map(([id, score]) => [id, { score, rank: now.get(id)! }])); const gain = (id: string) => rv.deltas[id] ?? r.after.get(id)! - (was.get(id)?.score ?? 0); const alone = (id: string) => [...now.values()].filter(x => x === now.get(id)).length === 1;
    if (sole && this.leader && sole !== this.leader) add(1, 'new-leader', sole); if (sole) this.leader = sole;
    const back = new Set<string>(); for (const [id, at] of this.low) if (this.round - at <= 5 && now.get(id)! <= Math.floor(n / 2) && n >= 4) { add(1, 'comeback', id, alone(id) && now.get(id)! <= LINES.place.length ? { parts: [['place', now.get(id)! - 1]] } : {}); back.add(id); this.low.delete(id); }
    for (const [id, w] of was) if (n >= 4 && w.rank === n && now.get(id)! < n && !back.has(id) && gain(id) > 0) add(2, 'last-rising', id);
    if (n >= 4 && by[0] > 0) for (const [id, x] of now) if (x === n) { this.low.set(id, this.round); this.under.add(id); }
    if (tops.length > 1 && tops.length < n && by[0] > 0 && [...was.values()].filter(w => w.rank === 1).length === 1) add(2, 'tie-top'); if (sole && !this.ran && by[0] - by[1] >= 20) { this.ran = true; add(2, 'runaway', sole); }
    for (const [id, p] of Object.entries(rv.deltas)) { const i = [15, 16, 20].indexOf(p); if (i >= 0 && !rv.exact?.length) add(2, 'big-score', id, { parts: [['points', i]] }); }
    // ---- cards and what became of them ----
    for (const t of rv.thefts ?? []) add(2, 'theft', t.by, { on: t.from }); for (const d of rv.doubles ?? []) if (d.amount > 0) add(2, d.won ? 'double-won' : 'double-lost', d.id);
    // ---- lies ----
    if (r.mechanic === 'fake') {
      const need = Math.max(2, Math.ceil(n / 3)), l = rv.fakes ?? [], votes = l.reduce((s, f) => s + f.voters.length, 0), only = l.filter(f => f.voters.length), fooled = (f: typeof l[number]) => f.voters.filter(x => !f.authors.includes(x)).length;
      if (votes >= 3 && only.length === 1) add(1, only[0].truth ? 'truth-all' : 'same-fake'); else if (votes >= 3 && !only.some(f => f.truth)) add(2, 'truth-none');
      for (const f of l) { if (f.truth || f.authors.length !== 1) continue; const v = fooled(f); if (v >= need && v === Math.max(...l.filter(x => !x.truth).map(fooled))) add(1, 'great-lie', f.authors[0]); else if (v) add(3, 'good-bluff', f.authors[0]); else if (votes) add(3, 'bad-lie', f.authors[0]); } return out;
    }
    if (r.mechanic === 'read') { const c = Object.values(rv.counts ?? {}).filter(x => x > 0), all = c.reduce((s, x) => s + x, 0), top = Math.max(0, ...c); if (all < 3) return out; if (top === all) add(1, 'read-all'); else if ((rv.winners?.length ?? 0) > 1 || top / all <= .4) add(2, 'read-split'); return out; }
    // ---- numbers and orders ----
    if (r.mechanic === 'almost') {
      const g = Object.entries(rv.answers ?? {}).filter(([id, a]) => typeof a.value === 'number' && ps.some(p => p.id === id)).map(([id, a]) => ({ id, off: Math.abs(a.value! - (rv.answer ?? 0)) })).sort((a, b) => a.off - b.off); if (!g.length) return out;
      if (rv.exact?.length) { add(1, rv.exact.length > 1 ? 'exact-many' : 'exact', rv.exact.length > 1 ? undefined : rv.exact[0]); return out; }
      const span = r.range ? r.range[1] - r.range[0] : 0, best = g[0], size = Math.abs(rv.answer ?? 0); if (!span) return out; if (best.off <= Math.max(1, Math.min(span * .02, size * .05)) && g[1]?.off !== best.off) add(2, 'near-miss', best.id); else if (g.length >= 3 && best.off > span * .15 && (r.unit === 'year' || best.off > size * .25)) add(2, 'almost-far'); return out;
    }
    if (r.mechanic === 'order') { const all4 = q.filter(id => r.right.has(id)); if (all4.length === 1) add(2, 'order-perfect', all4[0]); else if (!all4.length && q.length >= 3) add(3, 'order-none'); return out; }
    if (!CLEAR.includes(r.mechanic)) return out;
    // ---- plain right and wrong ----
    for (const p of ps) { const did = q.includes(p.id), ok = did && r.right.has(p.id), run = this.good.get(p.id) ?? 0; this.good.set(p.id, ok ? run + 1 : 0); this.bad.set(p.id, did && !ok ? (this.bad.get(p.id) ?? 0) + 1 : 0); /* no answer is neither */
      if (ok && [3, 5, 7, 8].includes(run + 1)) add(run + 1 > 3 ? 1 : 2, 'hot-streak', p.id, { parts: [['streak', run - 2]] }); if (did && !ok && run >= 3) add(2, 'streak-broken', p.id); if (this.bad.get(p.id) === 3) add(2, 'cold-streak', p.id); if (did && r.casts.some(c => c.by === p.id && c.power === 'luck')) add(ok ? 3 : 2, ok ? 'luck-used' : 'luck-wasted', p.id);
      const on = hits.filter(a => a.power !== 'thief' && landing(a).victim === p.id); if (did && on.length) { const kinds = new Set(on.map(a => a.power)); if (!ok) add(3, 'sabotaged', p.id); else if (new Set(on.map(a => landing(a).thief)).size > 1) add(1, 'pile-survived', p.id); else if (kinds.size === 1) add(2, 'beaten', p.id, { parts: [[`against-${on[0].power}`, 0]] }); }
      if (did && !ok && hits.some(a => a.power === 'thief' && !a.reflected && a.by === p.id)) add(2, 'thief-fail', p.id); }
    const rights = q.filter(id => r.right.has(id)), wrongs = q.filter(id => !r.right.has(id)); if (q.length >= 3) { if (rights.length === 1) add(2, 'only-right', rights[0]); if (wrongs.length === 1 && q.length === n) add(3, 'only-wrong', wrongs[0]); if (!r.right.has(q[0]) && (r.took?.get(q[0]) ?? 9e9) <= 6000) add(2, 'fast-wrong', q[0]); if (q.length >= 4 && r.right.has(q[q.length - 1]) && rights.length > 1) add(4, 'late-right', q[q.length - 1]); if (rights.length > 1) add(3, 'first-right', rights[0]); }
    const absent = ps.filter(p => p.connected && !q.includes(p.id)); if (absent.length === 1 && q.length) add(3, 'no-answer', absent[0].id); return out;
  }
  /** The best idea that has rested long enough. Kinds and players both get a break, and the small ones sometimes let the music play. */
  private choose(l: Idea[], rest: number): Idea | null {
    const ok = l.filter(i => this.free(i.cat) && this.round - (this.said.get(i.cat) ?? -9) > (i.tier === 1 ? 1 : rest) && (!i.who || this.round - (this.teased.get(i.who) ?? -9) > (i.tier === 1 ? 1 : 2))).map(i => ({ i, k: i.tier + this.rng() * .9 })).sort((a, b) => a.k - b.k); const best = ok[0]?.i; if (!best || best.tier > 1 && this.rng() < [0, 0, .4, .65, .8][best.tier] + Math.min(.36, this.chatter * .12)) { this.chatter = 0; return null; }
    this.chatter++; this.said.set(best.cat, this.round); if (best.who) this.teased.set(best.who, this.round); return best;
  }
  /** A few characters bring words of their own. Rare, never twice, and only for something that really happened. */
  private own(ps: Who[], l: Idea[], r: Round): { p: Who; clip: Clip } | null {
    if (!this.all && (this.round < 3 || this.extras >= 2 || this.round - this.extraAt < 7)) return null; const mine = this.extra(); if (!mine.length) return null;
    /* the first one must be heard: a rare moment brings it at once, from the middle of the game any right answer will do, and near the end any answer at all */ const gone = this.round / (r.total ?? 99), solid = CLEAR.includes(r.mechanic) || r.mechanic === 'order'; if (solid && (this.all ? gone >= .3 : !this.extras && gone >= .5)) l = [...l, ...r.queue.map((who): Idea => ({ cat: r.right.has(who) ? 'right' : 'wrong', who, tier: 4 })).filter(i => i.cat === 'right' || this.all || gone >= .7)];
    const hits = l.flatMap(i => { const p = ps.find(x => x.id === i.who), when = i.cat === 'good-bluff' ? 'great-lie' : i.cat; const e = p?.avatar.secret ? mine.find(x => x.id === p.avatar.secret && x.when === when && !this.used.has(`@${x.id}/${x.file}`)) : undefined; return p && e ? [{ p, e, old: this.told.has(e.file) }] : []; }).sort((a, b) => Number(a.old) - Number(b.old)); if (!hits.length || !this.all && this.extras && this.rng() < .5) return null; /* a real occasion beats a plain answer */ hits.sort((a, b) => Number(/^x-(right|wrong)$/.test(a.e.file)) - Number(/^x-(right|wrong)$/.test(b.e.file)));
    const { p, e } = hits[0], clip = { file: `@${e.id}/${e.file}`, ms: e.ms, text: e.text }; this.extras++; this.extraAt = this.round; this.told.add(e.file); this.heard(clip); this.teased.set(p.id, this.round); return { p, clip };
  }
  /** What to say about the whole room when nobody stood out. Null when there is nothing true to say. */
  private general(r: Round, kind: string): string | null {
    const right = r.reveal.answers ? Object.values(r.reveal.answers).filter(a => a.correct).length : 0, of = r.queue.length;
    if (r.final) return !of ? null : right * 2 >= of && Object.entries(r.reveal.wagers ?? {}).some(([id, w]) => w > 0 && r.right.has(id)) ? 'final-won' : Object.entries(r.reveal.wagers ?? {}).some(([id, w]) => w > 0 && !r.right.has(id)) ? 'final-lost' : null;
    if (r.mechanic === 'fake') return r.reveal.fakes?.some(f => !f.truth && f.authors.length && f.voters.some(x => !f.authors.includes(x))) ? 'fake' : null; if (r.mechanic === 'who') return r.reveal.winners?.length ? 'who' : null; if (r.mechanic === 'read') { const c = Object.values(r.reveal.counts ?? {}), all = c.reduce((s, x) => s + x, 0); return all >= 3 && Math.max(...c) * 2 > all ? 'read' : null; }
    if (r.mechanic === 'almost') return of > 1 && !r.reveal.exact?.length ? 'almost' : null; if (r.mechanic === 'order') return null; if (!of) return null;
    if (kind === 'all') return 'all'; if (!right) return kind === 'none' ? 'none' : null; if (right < 2) return null; return right * 2 === of ? 'half-right' : right * 2 > of ? 'many-right' : 'few-right';
  }
  /** `share` is when the points come, as a part of the phase. The phase grows until the host has finished and people have laughed. */
  reveal(ps: Who[], r: Round, base: number, share: number, general: string): Plan {
    this.round++; const all = this.ideas(ps, r); this.diary.note(ps.map(p => p.id), r, this.good, this.bad, r.prompt); const mine = this.own(ps, all, r), idea = mine ? null : this.choose(all, 3), p = mine?.p ?? (idea?.who ? ps.find(x => x.id === idea.who) : undefined); const on = idea?.on ? ps.find(x => x.id === idea.on) : undefined;
    /* the whole room, now and then. Everybody right, nobody right and the last question always get a word. */ const g = mine || idea ? null : this.general(r, general), word = g && this.free(g) && (r.final || g === 'all' || g === 'none' || g === 'who' || this.rng() < .25) ? g : null;
    const make = (at: number) => { if (mine) return this.chain(at, `${mine.p.name}. ${mine.clip.text}`, [this.call(mine.p), mine.clip], 260); if (idea?.cat === 'theft' && on && this.free('robbed')) { const l = this.fixed('robbed', 0); return this.chain(at, `${p!.name} has just robbed ${on.name}.`, [this.call(p!), l, this.call(on)]); } return idea ? this.remark(at, idea.cat, p, (idea.parts ?? []).map(([c, i]) => this.clip(c, i))) : word ? this.remark(at, word) : { say: [], end: at }; };
    const c = make(0), late = 500 + (r.reveal.exact?.length ? EXACT.total : 0), ms = Math.max(base, (late + c.end + 900) / (1 - share)); const at = Math.round(ms * share) + late; return { ms: Math.round(ms), say: c.say.map(s => ({ ...s, at: s.at + at })), star: p?.id };
  }
  // ---- between the questions ----
  /** The words before an act. */
  act(name: string): Plan { const l = this.line(`act-${name}`, true)!; return { ms: 700 + l.ms + 600, say: this.chain(700, l.text, [l]).say }; }
  /** He talks over the first draw. After that everybody knows what cards are. */
  deal(size: number, again = false): Plan { const p = this.solo(150, again ? null : this.line(size === 3 ? 'deal' : 'deal-few')), l = p.say[0]; return { ...p, ms: l ? 150 + clipMs(l.file) + 350 : 0 }; }
  /** A kind of round is explained the first time. Later he only sometimes has something to add. */
  game(m: Mechanic, power: boolean): Plan { const p = this.round1(m, power), l = p.say[0]; return power ? p : { ...p, ms: l ? 250 + clipMs(l.file) + 300 : 0 }; }
  private round1(m: Mechanic, power: boolean): Plan { if (power && m === 'fake') return this.solo(200, this.rng() < .6 ? this.line('power') : null); const first = !this.known.has(m); this.known.add(m); return this.solo(250, first ? this.line(`game-${m}`) : power && this.rng() < .1 ? this.line('power') : null); }
  /** The Devil's Recap: the act by name, one or two things that really happened, the table as it was and as it is, sometimes a prize, and before the last act how close it all is. */
  recap(ps: Who[], before: Map<string, Standing>, o: { act: string; votes: boolean; last: boolean; /** After a mini-game: its own ending has just told the story, so only the table is left. */ brief?: boolean }): Plan {
    const beats: { name: string; at: number }[] = [], say: Say[] = [], after = new Map(ps.map(p => [p.id, p.score])), d = this.diary, who = (id: string) => ps.find(p => p.id === id), name = (id: string) => who(id)?.name ?? ''; let t = 0; const put = (name: string, at = t) => beats.push({ name, at: Math.round(at) });
    const talk = (at: number, cat: string, p?: Who, only?: number[]) => { const l = this.line(cat, false, p?.id, only); if (!l) return at; const c = this.chain(at, p ? `${p.name}. ${l.text}` : l.text, p ? [this.call(p), l] : [l], 260); say.push(...c.say); return c.end; };
    const recap: Recap = { act: o.act, votes: o.votes || undefined, items: [] };
    const call = headline(ps, before, after), main = call.call.tone && call.call.tone !== 'tie' ? call.call.who?.[0] : undefined;
    // everybody gets a turn: somebody who has been in the light, and a kind of moment that has been shown, both wait
    const facts = d.best().filter(f => [...f.who, ...(f.on ? [f.on] : [])].every(who)), rate = new Map(facts.map(f => [f, f.w + this.rng() * 2.5 - 4 * f.who.reduce((s, x) => s + (this.lit.get(x) ?? 0), 0) / f.who.length - (f.on ? this.lit.get(f.on) ?? 0 : 0) - (this.all ? 9 : 2.5) * (this.shown.get(f.kind) ?? 0) - /* the table will be about this one already */ (f.who.includes(main ?? '') ? 1.5 : 0) - (this.free(f.cat) ? 0 : 3)])); const order = [...facts].sort((a, b) => rate.get(b)! - rate.get(a)!);
    const one = order[0]; const two = order.find(f => f !== one && (o.votes || f.kind !== one.kind && ![...f.who, f.on].some(x => x && [...one.who, one.on].includes(x))));
    const gifts = !this.all && (o.brief || o.votes || this.rested === false) ? [] : prizes(ps, d, before, after).filter(p => !this.prized.has(p.id) && (!this.all || o.votes || p.id !== 'dead-last') && (this.all || this.free(p.cat) && !one?.who.includes(p.who) && p.who !== main)).map(p => ({ p, k: p.w + /* a rehearsal shows the rare ones while it can */ (this.all ? REHEARSED[p.id] ?? 9 : 0) + this.rng() * 2 - 1.5 * (this.lit.get(p.who) ?? 0) })).sort((a, b) => b.k - a.k); const gift = gifts.length && (!two || this.all || this.rng() < .5) ? gifts[0].p : undefined; this.rested = !gift;
    const picks = o.brief && !this.all ? [] : [/* one good story is enough, except when the act was only votes */ one, gift && !this.all || !this.all && !o.votes ? undefined : two].filter((f): f is Fact => !!f); const light = (id: string, n = 1) => { if (who(id)) this.lit.set(id, (this.lit.get(id) ?? 0) + n); };
    put('title'); /* a full recap opens without words, so it stays within twenty seconds or so */ const hello = !o.brief && !picks.length && !gift || this.all && picks.length + (gift ? 1 : 0) < 2 ? talk(500, o.votes ? 'recap-votes' : 'recap') : 0; t = Math.max(1500, hello + 250);
    picks.forEach((f, i) => { recap.items.push(write(f, name, this.rng)); f.who.forEach(x => light(x, 1 / f.who.length)); if (f.on) light(f.on, .5); this.shown.set(f.kind, (this.shown.get(f.kind) ?? 0) + 1); put(`m${i}`); const end = talk(t + 400, f.cat, f.who.length === 1 && !['rivalry', 'exact-many'].includes(f.cat) ? who(f.who[0]) : undefined); t = Math.max(t + 3300 + (f.quote ? 700 : 0), end + 450); });
    /* a vote leaves no points to show */ if (!o.votes || o.last) put('before'); if (!o.votes) { put('move', t + 600); put('shift', t + 1500); put('call', t + 2400); recap.call = call.call; const from = t + 2550; let end = from;
      if (!o.last) { /* he speaks only if the sentence fits: the whole recap stays within twenty seconds or so, and with a prize still to come he only stops for a person */ const room = 20800 - from - 700 - (gift ? 5800 : 0), fits = (c: string, p?: Who) => LINES[c].map((_, k) => k).filter(k => this.clip(c, k).ms + (p ? this.call(p).ms + 260 : 0) <= room);
        const l = call.cats.find(([c, id]) => this.free(c) && (id || !gift) && fits(c, id ? who(id) : undefined).length); if (main) light(main, .5); end = l ? talk(from, l[0], l[1] ? who(l[1]) : undefined, fits(l[0], l[1] ? who(l[1]) : undefined)) : gift || !fits('board').length || !this.all && this.rng() < .7 ? from : talk(from, 'board', undefined, fits('board')); } t = Math.max(t + 4200, end + 350); }
    if (gift) { this.prized.add(gift.id); light(gift.who); recap.award = { id: gift.id, who: gift.who, title: gift.title, detail: gift.detail }; put('award'); t = Math.max(t + 3400, talk(t + 450, gift.cat, who(gift.who), gift.only) + 500); }
    if (o.last) { const { near, ...s } = stake(ps); recap.stake = s; if (o.votes) t += 700; put('stake'); t = Math.max(t + 4600, (ps.some(p => p.score > 0) ? talk(t + 900, near ? 'last-close' : 'last-far', undefined, LINES[near ? 'last-close' : 'last-far'].map((_, k) => k).filter(k => this.clip(near ? 'last-close' : 'last-far', k).ms <= 21300 - t - 1900)) : 0) + 1000); }
    d.clear(); return { ms: Math.round(t), beats, say, recap };
  }
  /** Who was dealt a card to attack with. */
  armed(ids: string[]) { this.diary.armed = new Set(ids); }
  /** Whether the break has left anything to look back at. */
  recalls() { return this.diary.facts.length > 0; }
  /** One breath between the last answer and the truth. */
  lastLock(): Plan { const l = this.line('final-lock', true)!; return { ms: 700 + l.ms + 900, say: this.chain(700, l.text, [l]).say }; }
  /** The lights go down, after the break with one dry remark in the dark, and then the last act by name. */
  lastCall(rested: boolean): Plan {
    const a = rested ? this.line('break-over', true) : null, b = this.line('act-The Last Bargain', true)!, c = a ? this.chain(900, a.text, [a]) : { say: [], end: 1500 }, name = Math.round(c.end + 800), d = this.chain(name + 1300, b.text, [b]), end = d.end + 1300, at = (k: string, x: number) => ({ name: k, at: Math.round(name + (end - name) * x) });
    return { ms: Math.round(end), beats: [{ name: 'dark', at: 0 }, { name: 'name', at: name }, at('cast', .2), at('doubt', .36), at('tease', .6), at('leave', .84)], say: [...c.say, ...d.say] };
  }
  vote(): Plan { return this.solo(300, this.line('choice-vote', true)); }
  /** The vote for a subject: one vote after the other, then the winner. A tie is settled by a light that runs from subject to subject and slows down on the one that was drawn. */
  chosen(r: Verdict): Plan {
    const beats: { name: string; at: number }[] = [{ name: 'hush', at: 0 }], say: Say[] = [], put = (name: string, at: number) => beats.push({ name, at: Math.round(at) }), tell = (at: number, cat: string) => { const l = this.line(cat, true)!, c = this.chain(at, l.text, [l]); say.push(...c.say); return c.end; };
    let t = 700; if (r.mute) t = tell(500, 'choice-none') + 300; else { const n = ballots(r.votes).length, end = tell(400, 'choice-count'); t = 1500; for (let i = 0; i < n; i++) { put(`b${i + 1}`, t); t += Math.min(480, 3200 / n); } t = Math.max(t, end) + 500; if (r.tied.length) { put('tie', t); t = tell(t + 250, 'choice-tie') + 200; } }
    if (r.tied.length) for (let i = 0; i < LAPS; i++) { put(`s${i + 1}`, t); t += 95 + 400 * (i / LAPS) ** 3; } t += 350; put('winner', t); const end = tell(t + 500, `choice-${r.winner}`); return { ms: Math.round(Math.max(t + 3000, end + 700)), beats, say };
  }
  wager(): Plan { return { ms: 0, ...this.remark(700, 'wager') }; }
  /** The winner waits for the host to finish his sentence. */
  podium(ps: Who[]): Plan {
    const rk = ranks(new Map(ps.map(p => [p.id, p.score]))), has = (r: number) => [...rk.values()].includes(r); const beats = [{ name: 'hush', at: 0 }]; let t = 1200; const say: Say[] = [];
    for (const [r, name] of [[3, 'third'], [2, 'second']] as const) if (has(r)) { beats.push({ name, at: t }); t += 2300; } const h = this.line('hush', true)!; say.push(...this.chain(t, h.text, [h]).say); t += h.ms + 1100; beats.push({ name: 'first', at: Math.round(t) });
    const win = ps.filter(p => rk.get(p.id) === 1), l = ps.map(p => p.score).sort((a, b) => b - a), gap = l[0] - (l[1] ?? l[0]); const cat = win.length !== 1 ? 'podium-tie' : ps.length >= 4 && this.under.has(win[0].id) && gap > 0 ? 'podium-rise' : gap <= 3 ? 'podium-close' : gap >= 25 ? 'podium-gap' : 'podium'; const c = this.remark(t + 2300, cat, win.length === 1 ? win[0] : undefined); say.push(...c.say); beats.push({ name: 'rest', at: Math.round(Math.max(t + 3000, c.end - 600)) }); return { ms: 0, beats, say };
  }
}
