// The host's memory and his cue sheet. It works only from what the server has already decided: who answered when, who was right, what flew where.
// Every phase that has a script gets it once, when the phase begins, so a refresh or a second screen reads the same words at the same moment.
import type { Attack, Cast, Mechanic, Plan, Portrait, Power, Reveal, Say, Step } from '../shared/types.js';
import { clipMs } from '../shared/clips.js';
import { CALLS, LINES, slug, strike } from '../shared/voice.js';
import { ranks } from './scoring.js';
type Who = { id: string; name: string; avatar: { creature: number; secret?: string }; connected: boolean; score: number };
type Rng = () => number;
/** One answered question, as the server settled it. */
export interface Round { mechanic: Mechanic; final: boolean; reveal: Reveal; /** Accepted answers, first to last. */ queue: string[]; right: ReadonlySet<string>; after: Map<string, number>; casts: Cast[] }
interface Idea { cat: string; who?: string; /** 1 always wins, 4 is small talk. */ tier: 1 | 2 | 3 | 4 }
/** Rounds in which a plain right or wrong exists for everybody. */
export const CLEAR: Mechanic[] = ['pick', 'real', 'odd', 'blink', 'mystery'];
const GAP = 160;
export class Director {
  private round = 0; private said = new Map<string, number>(); private teased = new Map<string, number>(); private turn = new Map<string, number>();
  private good = new Map<string, number>(); private bad = new Map<string, number>(); private low = new Map<string, number>(); private leader: string | null = null;
  private hurt = new Map<string, number>(); private feud = new Map<string, { n: number; last: number }>();
  constructor(private rng: Rng, private roster: () => Portrait[] | null) {}
  reset() { for (const m of [this.said, this.teased, this.good, this.bad, this.low, this.hurt, this.feud]) m.clear(); this.round = 0; this.leader = null; /* the turn of each line is kept, so a second game sounds fresh */ }

  // ---- clips ----
  private call(p: Who) { const s = p.avatar.secret && this.roster()?.find(c => c.id === p.avatar.secret); if (s && s.say) return { file: `@${s.id}`, ms: s.say }; const file = `call-${s ? CALLS.length : (p.avatar.creature % (CALLS.length - 1)) + 1}`; return { file, ms: clipMs(file) }; }
  private line(cat: string) { const all = LINES[cat]; let i = this.turn.get(cat) ?? Math.floor(this.rng() * all.length); i = (i + 1) % all.length; this.turn.set(cat, i); const file = `${slug(cat)}-${i + 1}`; return { file, ms: clipMs(file), text: all[i] }; }
  private fixed(cat: string, i: number) { const file = `${slug(cat)}-${i + 1}`; return { file, ms: clipMs(file), text: LINES[cat][i] }; }
  /** Clips one after the other. They share one caption, so a muted TV shows the whole sentence. */
  private chain(at: number, text: string, clips: { file: string; ms: number }[], gap = GAP): { say: Say[]; end: number } { const say: Say[] = []; for (const c of clips) { say.push({ at: Math.round(at), file: c.file, text }); at += c.ms + gap; } return { say, end: at - gap }; }
  private remark(at: number, cat: string, p?: Who) { const l = this.line(cat); return p ? this.chain(at, `${p.name}. ${l.text}`, [this.call(p), l], 260) : this.chain(at, l.text, [l]); }

  // ---- the opening, once per game ----
  opening(ps: Who[]): Plan {
    const beats = [{ name: 'dark', at: 0 }, { name: 'curtain', at: 500 }]; const say: Say[] = []; let t = 2300;
    for (const i of [0, 1, 2]) { const l = this.fixed('open', i); const c = this.chain(t, l.text, [l]); say.push(...c.say); t = c.end + 420; }
    const hold = ps.length > 7 ? 1700 : 2300; ps.forEach((p, i) => { beats.push({ name: `p${i}`, at: t }); const k = this.call(p); say.push({ at: t + 550, file: k.file, text: '' }); t += Math.max(hold, 550 + k.ms + 850); });
    beats.push({ name: 'all', at: t }); const a = this.fixed('open', 3), c = this.chain(t + 500, a.text, [a]); say.push(...c.say); beats.push({ name: 'logo', at: c.end + 500 }); const z = this.fixed('open', 4), d = this.chain(c.end + 1100, z.text, [z]); say.push(...d.say); return { ms: d.end + 1500, beats, say };
  }

  // ---- the attack scene: resolved at once, shown one at a time ----
  attack(ps: Who[], attacks: Attack[], casts: Cast[]): Plan {
    const who = (id: string) => ps.find(p => p.id === id); const real = attacks.filter(a => who(a.by) && who(a.target));
    if (!real.length && !casts.length) { const c = this.chain(900, '', [this.line('strike-none')]); c.say.forEach(s => { s.text = LINES['strike-none'][Number(s.file.slice(-1)) - 1]; }); return { ms: Math.max(3000, c.end + 700), beats: [{ name: 'charge', at: 0 }, { name: 'after', at: 700 }], say: c.say }; }
    // what the audience should notice, judged before this round is remembered
    const revenge = real.find(a => !a.reflected && this.round - (this.hurt.get(`${a.target}>${a.by}`) ?? -9) <= 3); const feud = real.find(a => { const f = this.feud.get(`${a.by}>${a.target}`); return f && f.n >= 2 && this.round - f.last <= 4; });
    for (const a of real) { this.hurt.set(`${a.by}>${a.target}`, this.round); const k = `${a.by}>${a.target}`, f = this.feud.get(k) ?? { n: 0, last: 0 }; this.feud.set(k, { n: f.n + 1, last: this.round }); }
    const heat = new Map<string, number>(); for (const a of real) heat.set(a.target, (heat.get(a.target) ?? 0) + 1); const order = [...heat.keys()].sort((a, b) => heat.get(a)! - heat.get(b)!);
    /* quiet powers first, then the attacks, victim by victim, the most wanted one last. A mirror shows itself when something hits it. */
    const steps: Step[] = [...casts.filter(c => c.power !== 'mirror' || !heat.has(c.by)).map(c => ({ by: c.by, power: c.power as Power })), ...order.flatMap(id => real.filter(a => a.target === id).map(a => ({ by: a.by, target: a.target, power: a.power as Power, reflected: a.reflected || undefined })))];
    /* the host says the first one in full, and the first one a mirror throws back; the rest speak for themselves */
    const told = new Set<Step>([steps.find(s => s.reflected) ?? steps.find(s => s.target) ?? steps[0]]); if (steps.length > 3) { const other = steps.find(s => !told.has(s) && s.target && s.power !== [...told][0].power); if (other && this.rng() < .5) told.add(other); }
    const beats: Plan['beats'] = [], say: Say[] = []; let t = 0; if (steps.length > 6) told.delete([...told][1]);
    steps.forEach((s, i) => {
      const a = who(s.by)!, b = s.target ? who(s.target)! : null, put = (k: string, at: number) => beats!.push({ name: `${k}${i}`, at: Math.round(at) }); put('s', t); let hit = t + 1250;
      if (told.has(s)) { const does = this.fixed(`does-${s.power}`, 0); const text = b ? `${a.name} ${does.text[0].toLowerCase()}${does.text.slice(1).replace('...', '')} ${b.name}${s.reflected ? `. ${b.name} is sending that right back.` : '.'}` : `${a.name} ${does.text[0].toLowerCase()}${does.text.slice(1)}`; const c = this.chain(t + 350, text, [this.call(a), does, ...(b ? [this.call(b)] : [])]); say.push(...c.say); hit = b ? c.say[2].at + 150 : c.say[1].at + 250; if (s.reflected) { const m = this.fixed('does-mirror', 0), d = this.chain(c.end + 260, text, [m]); say.push(...d.say); put('f', hit - 620); put('h', hit); const back = d.say[0].at + 350; put('b', back); put('r', back + 620); t = Math.max(back + 620 + 1250, d.end + 500); return; } put('f', hit - 620); put('h', hit); t = Math.max(hit + 1350, c.end + 650); return; }
      put('f', hit - 620); put('h', hit); if (s.reflected) { put('b', hit + 550); put('r', hit + 1170); t = hit + 2300; } else t = hit + (b ? 1350 : 1150);
    });
    // the last word: one remark for the whole scene
    const mirrored = real.some(a => a.reflected), top = Math.max(0, ...heat.values()), k = strike({ attacks: real, casts, players: ps as never }); const ideas: Idea[] = [];
    if (mirrored) ideas.push({ cat: 'karma', tier: 1 }); if (top >= 3) ideas.push({ cat: k === 'strike-back' ? 'strike-many' : k, tier: 1 }); if (revenge) ideas.push({ cat: 'revenge', tier: 2 }); if (feud) ideas.push({ cat: 'rivalry', tier: 2 }); if (top === 2 && !mirrored) ideas.push({ cat: 'strike-two', tier: 3 });
    const idea = this.choose(ideas, 2); if (steps.length > 1 || idea) { for (const name of ['fly', 'hit', 'back', 'return', 'after']) beats!.push({ name, at: Math.round(t) }); if (idea) { const c = this.remark(t + 500, idea.cat); say.push(...c.say); t = Math.max(t + 2000, c.end + 800); } else t += 1900; }
    return { ms: Math.round(t), beats, say, steps };
  }

  // ---- after the answers ----
  /** Everything worth saying about a round, best first. Nothing here is a guess. */
  ideas(ps: Who[], r: Round): Idea[] {
    const out: Idea[] = [], add = (tier: Idea['tier'], cat: string, who?: string) => { if (!who || ps.some(p => p.id === who)) out.push({ cat, who, tier }); }; const rv = r.reveal, n = ps.length, q = r.queue.filter(id => ps.some(p => p.id === id));
    if (r.final) { const bets = Object.entries(rv.wagers ?? {}).filter(([id, w]) => w >= 5 && ps.some(p => p.id === id) && r.queue.includes(id)).sort((a, b) => b[1] - a[1]); if (bets.length) { const [id] = bets[0]; add(1, r.right.has(id) ? 'bet-won' : 'bet-lost', id); } return out; }
    const now = ranks(r.after), tops = [...now].filter(([, x]) => x === 1).map(([id]) => id), sole = tops.length === 1 ? tops[0] : null;
    if (sole && this.leader && sole !== this.leader) add(1, 'new-leader', sole); if (sole) this.leader = sole;
    for (const [id, at] of this.low) if (this.round - at <= 5 && now.get(id)! <= Math.floor(n / 2) && n >= 4) { add(1, 'comeback', id); this.low.delete(id); }
    if (n >= 4 && [...r.after.values()].some(s => s > 0)) for (const [id, x] of now) if (x === n) this.low.set(id, this.round);
    for (const t of rv.thefts ?? []) add(2, 'theft', t.by); for (const d of rv.doubles ?? []) if (!d.won && d.amount > 0) add(2, 'double-lost', d.id);
    if (r.mechanic === 'fake') { const need = Math.max(2, Math.ceil(n / 3)); for (const f of rv.fakes ?? []) { if (f.truth || f.authors.length !== 1) continue; const v = f.voters.filter(x => x !== f.authors[0]).length; if (v >= need) add(1, 'great-lie', f.authors[0]); else if (!v && (rv.fakes ?? []).some(x => x.voters.length)) add(3, 'bad-lie', f.authors[0]); } return out; }
    /* a secret vote: only the count, which is on the TV for everybody */
    if (r.mechanic === 'who') { const c = Object.values(rv.counts ?? {}).filter(x => x > 0).sort((a, b) => b - a), all = c.reduce((s, x) => s + x, 0), w = rv.winners ?? [], gap = (c[0] ?? 0) - (c[1] ?? 0); if (all < 3 || !w.length) return out; if (w.length > 1) add(2, 'vote-tie'); else if (c.length === 1) add(1, 'vote-all', w[0]); else if (gap === 1) add(2, 'vote-close', w[0]); else add(2, 'vote-most', w[0]); return out; }
    if (!CLEAR.includes(r.mechanic)) return out;
    for (const p of ps) { const did = q.includes(p.id), ok = r.right.has(p.id); this.good.set(p.id, did && ok ? (this.good.get(p.id) ?? 0) + 1 : 0); this.bad.set(p.id, did && !ok ? (this.bad.get(p.id) ?? 0) + 1 : 0); /* no answer is neither */
      if (this.good.get(p.id) === 3) add(2, 'hot-streak', p.id); if (this.bad.get(p.id) === 3) add(2, 'cold-streak', p.id); if (did && !ok && r.casts.some(c => c.by === p.id && c.power === 'luck')) add(2, 'luck-wasted', p.id); }
    const rights = q.filter(id => r.right.has(id)), wrongs = q.filter(id => !r.right.has(id)); if (q.length >= 3) { if (rights.length === 1) add(3, 'only-right', rights[0]); if (wrongs.length === 1 && q.length === n) add(3, 'only-wrong', wrongs[0]); if (!r.right.has(q[0])) add(3, 'fast-wrong', q[0]); if (q.length >= 4 && r.right.has(q[q.length - 1]) && rights.length > 1) add(4, 'late-right', q[q.length - 1]); if (rights.length > 1) add(4, 'first-right', rights[0]); }
    const absent = ps.filter(p => p.connected && !q.includes(p.id)); if (absent.length === 1 && q.length) add(3, 'no-answer', absent[0].id); return out;
  }
  /** The best idea that has rested long enough. Kinds and players both get a break, and the small ones sometimes let the music play. */
  private choose(l: Idea[], rest: number): Idea | null {
    const ok = l.filter(i => this.round - (this.said.get(i.cat) ?? -9) > (i.tier === 1 ? 1 : rest) && (!i.who || this.round - (this.teased.get(i.who) ?? -9) > (i.tier === 1 ? 1 : 2))).map(i => ({ i, k: i.tier + this.rng() * .9 })).sort((a, b) => a.k - b.k); const best = ok[0]?.i; if (!best || best.tier === 4 && this.rng() < .3) return null;
    this.said.set(best.cat, this.round); if (best.who) this.teased.set(best.who, this.round); return best;
  }
  /** `share` is when the points come, as a part of the phase. The phase grows until the host has finished and people have laughed. */
  reveal(ps: Who[], r: Round, base: number, share: number, general: string): Plan {
    this.round++; const idea = this.choose(this.ideas(ps, r), 3), p = idea?.who ? ps.find(x => x.id === idea.who) : undefined; const quiet = !idea && ['some'].includes(general) && this.rng() < .4; const make = (at: number) => idea ? this.remark(at, idea.cat, p) : quiet ? { say: [], end: at } : this.remark(at, general);
    const c = make(0), late = 700, ms = Math.max(base, (late + c.end + 1900) / (1 - share)); const at = Math.round(ms * share) + late; return { ms: Math.round(ms), say: c.say.map(s => ({ ...s, at: s.at + at })), star: p?.id };
  }
  /** The break is over: the lights go down, one dry remark in the dark, and then the last act by name. */
  lastCall(): Plan {
    const a = this.line('break-over'), b = this.fixed('act-The Last Bargain', 0), c = this.chain(900, a.text, [a]), name = Math.round(c.end + 800), d = this.chain(name + 1300, b.text, [b]), end = d.end + 1300, at = (k: string, x: number) => ({ name: k, at: Math.round(name + (end - name) * x) });
    return { ms: Math.round(end), beats: [{ name: 'dark', at: 0 }, { name: 'name', at: name }, at('cast', .2), at('doubt', .36), at('tease', .6), at('leave', .84)], say: [...c.say, ...d.say] };
  }
  wager(): Plan { return { ms: 0, ...this.remark(700, 'wager') }; }
  /** The winner waits for the host to finish his sentence. */
  podium(ps: Who[]): Plan {
    const rk = ranks(new Map(ps.map(p => [p.id, p.score]))), has = (r: number) => [...rk.values()].includes(r); const beats = [{ name: 'hush', at: 0 }]; let t = 1200; const say: Say[] = [];
    for (const [r, name] of [[3, 'third'], [2, 'second']] as const) if (has(r)) { beats.push({ name, at: t }); t += 2300; } const h = this.fixed('hush', 0); say.push(...this.chain(t, h.text, [h]).say); t += h.ms + 1100; beats.push({ name: 'first', at: Math.round(t) });
    const win = ps.filter(p => rk.get(p.id) === 1); const c = this.remark(t + 2300, 'podium', win.length === 1 ? win[0] : undefined); say.push(...c.say); beats.push({ name: 'rest', at: Math.round(Math.max(t + 3000, c.end - 600)) }); return { ms: 0, beats, say };
  }
}
