// The Devil's Recap: what really happened in an act. The host writes it down as the server settles each question, and picks the best of it when the act is over.
// Nothing in here is a guess. A moment that did not happen has no entry, and an act without moments simply gets a shorter recap.
import type { Attack, Moment, Power, Recap } from '../shared/types.js';
import { POWER } from '../shared/info.js'; import { maxWager, ranks } from './scoring.js';
import { CLEAR, type Round, type Standing } from './director.js';
type Who = { id: string; name: string; score: number };
type Rng = () => number;
/** A moment before it is written out. `cat` is the recorded line that fits it, and `w` how much the room would enjoy it. */
export interface Fact { kind: string; cat: string; w: number; who: string[]; on?: string; power?: Power; n?: number; quote?: string }
const times = (n: number) => n === 2 ? 'twice' : `${n} times`; const NUM = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']; const points = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`; const secs = (ms: number) => `${(Math.max(100, ms) / 1000).toFixed(1)} seconds`;
export class Diary {
  facts: Fact[] = []; attacks: Attack[] = []; right = new Map<string, number>(); fooled = new Map<string, number>(); /** The quickest wrong answer. */ hasty: { id: string; ms: number } | null = null; armed = new Set<string>();
  clear() { this.facts = []; this.attacks = []; this.right.clear(); this.fooled.clear(); this.hasty = null; this.armed.clear(); }
  /** What flew, whether or not the question behind it was ever finished. */
  strike(a: Attack[]) { this.attacks.push(...a); for (const x of a) if (x.reflected) this.facts.push({ kind: 'mirror', cat: 'karma', w: 8, who: [x.target], on: x.by, power: x.power }); }
  /** One finished question. `run` and `dry` are how long somebody has been right or wrong in a row. */
  note(ids: string[], r: Round, run: ReadonlyMap<string, number>, dry: ReadonlyMap<string, number>, prompt = '') {
    if (r.final) return; const rv = r.reveal, add = (f: Fact) => { if ([...f.who, ...(f.on ? [f.on] : [])].every(x => ids.includes(x))) this.facts.push(f); }; const q = r.queue.filter(id => ids.includes(id)), hits = r.attacks ?? [];
    if (r.mechanic === 'who') { /* a secret vote: the count everybody saw, and never who voted */ const c = Object.values(rv.counts ?? {}).filter(x => x > 0).sort((a, b) => b - a), all = c.reduce((s, x) => s + x, 0), w = rv.winners ?? [], gap = (c[0] ?? 0) - (c[1] ?? 0); if (all < 2 || !w.length) return;
      const kind = w.length > 1 ? 'vote-tie' : c.length === 1 ? 'vote-all' : gap === 1 ? 'vote-close' : 'vote-most'; add({ kind, cat: kind, w: { 'vote-all': 9, 'vote-close': 7, 'vote-tie': 6, 'vote-most': 5 + gap * .5 }[kind]!, who: w, n: c[0], quote: prompt }); return; }
    for (const [id, a] of Object.entries(rv.answers ?? {})) if (a.correct && ids.includes(id)) this.right.set(id, (this.right.get(id) ?? 0) + 1);
    for (const t of rv.thefts ?? []) if (t.amount > 0) add({ kind: 'theft', cat: 'theft', w: 6, who: [t.by], on: t.from, power: 'thief', n: t.amount });
    for (const d of rv.doubles ?? []) if (d.amount > 0) add({ kind: d.won ? 'double-won' : 'double-lost', cat: d.won ? 'double-won' : 'double-lost', w: 6, who: [d.id], power: 'double', n: d.amount });
    for (const f of rv.fakes ?? []) { if (f.truth || !f.authors.length) continue; const n = f.voters.filter(x => !f.authors.includes(x)).length; if (!n) continue; for (const a of f.authors) this.fooled.set(a, (this.fooled.get(a) ?? 0) + n); if (f.authors.length === 1) add({ kind: 'bluff', cat: n >= Math.max(2, Math.ceil(ids.length / 3)) ? 'great-lie' : 'good-bluff', w: 3 + 2 * Math.min(3, n), who: f.authors, n, quote: f.text }); }
    if (rv.exact?.length) add({ kind: 'exact', cat: rv.exact.length > 1 ? 'exact-many' : 'exact', w: 8, who: rv.exact.filter(x => ids.includes(x)) });
    if (r.mechanic === 'order') { const all4 = q.filter(id => r.right.has(id)); if (all4.length === 1) add({ kind: 'order', cat: 'order-perfect', w: 5, who: all4 }); }
    if (!CLEAR.includes(r.mechanic)) return;
    const rights = q.filter(id => r.right.has(id)), first = q[0], t = first && r.took?.get(first);
    if (q.length >= 3 && t) { if (r.right.has(first)) add({ kind: 'fast-right', cat: 'first-right', w: 4, who: [first], n: t }); else if (t <= 6000) add({ kind: 'fast-wrong', cat: 'fast-wrong', w: 7, who: [first], n: t }); }
    if (q.length >= 3 && rights.length === 1) add({ kind: 'only', cat: 'only-right', w: 6, who: rights });
    for (const id of q) {
      const ms = r.took?.get(id); if (ms && !r.right.has(id) && ms < (this.hasty?.ms ?? 6000)) this.hasty = { id, ms };
      const ok = r.right.has(id), a = run.get(id) ?? 0, b = dry.get(id) ?? 0; if (ok && a >= 3) add({ kind: 'streak', cat: 'hot-streak', w: 4 + Math.min(a, 6) * .6, who: [id], n: a }); if (!ok && b >= 3) add({ kind: 'cold', cat: 'cold-streak', w: 4 + Math.min(b, 6) * .4, who: [id], n: b });
      /* what a mirror sent back has its own moment */ const on = hits.filter(x => x.power !== 'thief' && !x.reflected && x.target === id), by = [...new Set(on.map(x => x.by))]; if (!on.length) continue;
      if (by.length > 1) add({ kind: ok ? 'survived' : 'buried', cat: ok ? 'pile-survived' : 'sabotaged', w: ok ? 9 : 6 + by.length * .5, who: [id], power: on[0].power, n: by.length }); else add({ kind: ok ? 'beaten' : 'hit', cat: ok ? 'beaten' : 'sabotaged', w: ok ? 5 : 4, who: [id], on: by[0], power: on[0].power });
    }
  }
  /** Two people who could not leave each other alone. */
  feuds(): Fact[] { const m = new Map<string, Set<string>>(), n = new Map<string, number>(); for (const a of this.attacks) { const k = [a.by, a.target].sort().join('>'); n.set(k, (n.get(k) ?? 0) + 1); m.set(k, (m.get(k) ?? new Set()).add(a.by)); } return [...n].filter(([k, x]) => x >= 2 && m.get(k)!.size > 1).map(([k, x]) => ({ kind: 'feud', cat: 'rivalry', w: 5 + x, who: [k.split('>')[0]], on: k.split('>')[1], n: x })); }
  /** Everything worth showing. Of the same thing done twice by the same person, only the best one. */
  best(): Fact[] { const m = new Map<string, Fact>(); const better = (a: Fact, b: Fact) => a.kind.startsWith('fast') ? a.n! < b.n! : a.w > b.w || a.w === b.w && (a.n ?? 0) > (b.n ?? 0); for (const f of [...this.facts, ...this.feuds()]) { /* only one player can hold the record */ const k = f.kind.startsWith('fast') ? f.kind : f.kind.startsWith('vote') ? f.quote! : f.kind + f.who.join(); const o = m.get(k); if (!o || better(f, o)) m.set(k, f); } return [...m.values()]; }
}
/** The words on the television. Everything in them comes from the fact itself. */
export function write(f: Fact, name: (id: string) => string, rng: Rng): Moment {
  const a = f.who.map(name), on = f.on ? name(f.on) : '', p = f.power ? POWER[f.power].name : '', n = f.n ?? 0, any = (...l: string[]) => l[Math.floor(rng() * l.length)]; const T: Record<string, () => [string, string]> = {
    'fast-right': () => [any('Quickest claw', 'Indecently fast'), `Right after ${secs(n)}`], 'fast-wrong': () => [any('Speed over sense', 'First to regret it'), `Wrong after only ${secs(n)}`],
    streak: () => [any('Suspiciously good', 'On fire'), `${NUM[n] ?? n} right in a row`], cold: () => [any('Committed to the bit', 'A losing streak'), `${NUM[n] ?? n} wrong in a row`], only: () => [any('The only one who knew', 'A lonely genius'), 'One right answer in the whole room'], order: () => ['Perfect order', 'The only one with all four in place'],
    exact: () => [any('To the exact number', 'Devilishly accurate'), a.length > 1 ? `${NUM[a.length] ?? a.length} perfect guesses at once` : 'Not close. Exact.'],
    bluff: () => [n > 1 ? any('A beautiful lie', 'They believed it') : 'Somebody took the bait', `Fooled ${n} of you with`], theft: () => [any('Sticky fingers', 'Daylight robbery'), `Stole ${points(n)} from ${on}`],
    'double-won': () => ['Double or nothing', `The gamble paid ${points(n)} extra`], 'double-lost': () => ['Double or… nothing', `The gamble cost ${points(n)}`], mirror: () => [any('Return to sender', 'Instant karma'), `${on} sent ${p}. ${a[0]} sent it back.`],
    survived: () => ['Outnumbered. Still right.', `${NUM[n] ?? n} attackers at once, and the answer was right`], buried: () => ['Public enemy', `${NUM[n] ?? n} attackers at once, and it worked`], beaten: () => ['Not even a scratch', `${on} sent ${p}. ${a[0]} was still right.`], hit: () => ['Beautifully sabotaged', `${on} sent ${p}. ${a[0]} got it wrong.`], feud: () => ['It’s getting personal', `They attacked each other ${times(n)}`.replace('each other twice', 'each other')],
    'vote-all': () => ['Unanimous', `All ${n} votes`], 'vote-most': () => ['The people have spoken', `${n} votes`], 'vote-close': () => ['By a single vote', `${n} ${n === 1 ? 'vote' : 'votes'}`], 'vote-tie': () => ['Equally guilty', `${n} ${n === 1 ? 'vote' : 'votes'} each`],
  }; const [title, text] = T[f.kind]!(); return { kind: f.kind, who: f.who, on: f.on, power: f.power, title, text, quote: f.quote };
}
export interface Prize { id: string; who: string; title: string; detail: string; cat: string; only?: number[]; w: number }
/** The prizes that somebody has really earned in this act. They are worth nothing. */
export function prizes(ps: Who[], d: Diary, before: Map<string, Standing>, after: Map<string, number>): Prize[] {
  const out: Prize[] = [], n = ps.length, now = ranks(after), here = new Set(ps.map(p => p.id)); const count = (l: string[]) => { const m = new Map<string, number>(); for (const x of l) if (here.has(x)) m.set(x, (m.get(x) ?? 0) + 1); return m; }; const top = (m: Map<string, number>, min: number) => { const l = [...m].filter(([id]) => here.has(id)).sort((a, b) => b[1] - a[1]); return l.length && l[0][1] >= min && l[0][1] !== l[1]?.[1] ? l[0] : null; };
  const add = (id: string, title: string, x: [string, number] | null, detail: (n: number) => string, cat: string, w: number, only?: number[]) => { if (x) out.push({ id, who: x[0], title, detail: detail(x[1]), cat, w, only }); };
  const sent = count(d.attacks.map(a => a.by)), got = count(d.attacks.map(a => a.target)); add('trigger-happy', 'Trigger Happy', d.hasty && here.has(d.hasty.id) ? [d.hasty.id, d.hasty.ms] : null, k => `The fastest wrong answer: ${secs(k)}`, 'award-trigger', 3); add('public-enemy', 'Public Enemy', top(got, 3), k => `Attacked ${times(k)}`, 'strike-many', 3.4);
  const saints = ps.filter(p => !sent.has(p.id)); if (n >= 3 && d.attacks.length >= 3 && saints.length === 1 && d.armed.has(saints[0].id)) add('suspiciously-innocent', 'Suspiciously Innocent', [saints[0].id, 0], () => 'The only one who attacked nobody', 'award-innocent', 4);
  add('master-manipulator', 'Master Manipulator', top(d.fooled, 2), k => `Fooled ${k} of you`, 'great-lie', 3.6); add('big-brain', 'Big Brain', top(d.right, 2), k => `${k} right answers, more than anybody`, 'first-right', 2.4, [0, 1, 2]);
  const last = [...now].filter(([, r]) => r === n).map(([id]) => id), low = Math.min(...after.values()); if (n >= 4 && last.length === 1 && Math.max(...after.values()) > 0) add('dead-last', 'Dead Last', [last[0], low], k => `${points(k)}, and all the room to grow`, 'board-last', 2);
  if (n >= 4 && [...before.values()].some(b => b.score > 0)) { const up = new Map(ps.map(p => [p.id, before.get(p.id)!.rank - now.get(p.id)!])), x = top(up, 2); add('comeback-devil', 'The Comeback Devil', x, k => `Up ${k} places in one act`, 'comeback', 3 + (x?.[1] ?? 0) * .6); }
  return out;
}
/** What changed on the board, in one headline. */
export function headline(ps: Who[], before: Map<string, Standing>, after: Map<string, number>): { call: NonNullable<Recap['call']>; cats: [string, string?][] } {
  const now = ranks(after), l = [...after.values()].sort((a, b) => b - a), n = ps.length, name = (id: string) => ps.find(p => p.id === id)!.name, tops = ps.filter(p => now.get(p.id) === 1).map(p => p.id), old = ps.filter(p => before.get(p.id)!.rank === 1).map(p => p.id), first = ![...before.values()].some(b => b.score > 0); const cats: [string, string?][] = [];
  if (!l[0]) return { call: { title: 'Nobody has a single point' }, cats }; let call: Recap['call']; const say = (title: string, who?: string[], tone?: 'lead' | 'tie' | 'climb') => { call ??= { title, who, tone }; }; const gap = l[0] - (l[1] ?? 0);
  if (tops.length === 1 && !first && !(old.length === 1 && old[0] === tops[0])) { say(`${name(tops[0])} takes the lead`, tops, 'lead'); cats.push(['new-leader', tops[0]]); }
  if (tops.length > 1) { say(tops.length === n ? 'Everybody is level' : tops.length === 2 ? `${name(tops[0])} and ${name(tops[1])} share the lead` : `${tops.length} devils share the lead`, tops, 'tie'); if (tops.length < n) cats.push(['board-tie']); }
  if (!first && n >= 4) { const up = ps.map(p => ({ id: p.id, k: before.get(p.id)!.rank - now.get(p.id)! })).sort((a, b) => b.k - a.k)[0]; if (up.k >= 2) { say(`${name(up.id)} climbs ${up.k} places`, [up.id], 'climb'); cats.push(up.k >= 3 ? ['comeback', up.id] : ['board-climb']); } }
  if (tops.length === 1 && gap <= 3 && n > 1) { say(`Only ${points(gap)} in it`, ps.filter(p => now.get(p.id)! <= 2).map(p => p.id), 'tie'); cats.push(['board-close']); } if (tops.length === 1 && gap >= 20) { say(`${name(tops[0])} is running away with it`, tops, 'lead'); cats.push(['board-gap']); }
  if (tops.length === 1) say(first ? `${name(tops[0])} draws first blood` : `${name(tops[0])} stays on top`, tops, 'lead'); if (n >= 4 && l[n - 1] < l[n - 2] - 5) cats.push(['board-last']); return { call: call!, cats };
}
/** How close it is before the last question, and who can still win: with the best bet of their own and the worst of everybody else. */
export function stake(ps: Who[]): NonNullable<Recap['stake']> & { near: boolean } {
  const l = [...ps].sort((a, b) => b.score - a.score), top = l[0]?.score ?? 0, gap = top - (l[1]?.score ?? 0), able = l.filter(p => l.every(o => o === p || p.score + maxWager(p.score) >= o.score - maxWager(o.score)));
  const title = !top ? 'Nobody has a point to bet' : !gap ? 'Level at the top' : `${points(gap)} between first and second`; const sub = !top ? 'The last question decides everything.' : able.length < 2 ? 'One question left, and only pride to play for.' : able.length === ps.length ? 'One question left. Any one of you can still win.' : `One question left. ${NUM[able.length] ?? able.length} of you can still win.`; return { title, sub, who: able.map(p => p.id), near: top > 0 && able.length > 1 && gap <= 10 };
}
