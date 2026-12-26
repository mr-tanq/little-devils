import { spoils } from '../content/apart.js';
import { HOMELY, TOPICS } from '../content/choice.js'; import { BREAK, CHOICE, LAST, type Topic } from '../shared/info.js';
import type { Category, Length, Mechanic, Question, Settings } from '../shared/types.js';
export type Rng = () => number;
export const seeded = (seed: number): Rng => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const shuffle = <T>(a: readonly T[], rng: Rng): T[] => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

type Slot = [Mechanic[], Category[]];
export interface BlockPlan { name: string; blurb: string; slots: Slot[] }
const ANY: Category[] = ['WORLD', 'POP', 'FOOD', 'WTF', 'GEN', 'BRAIN']; const QUICK: Mechanic[] = ['pick', 'real', 'odd'];
const warm = (n: number): BlockPlan => ({ name: 'Warm-Up Act', blurb: 'Easy ones first. Nobody is safe, but everybody is hopeful.', slots: Array.from({ length: n }, () => [QUICK, ANY] as Slot) });
const G: Category[] = ['GP'], N: Category[] = ['NL'], S: Category[] = ['SOCIAL'];
const FIN: BlockPlan = { name: LAST, blurb: 'One question. Bet what you dare.', slots: [[['pick'], ['WORLD', 'POP', 'FOOD', 'WTF', 'GEN', 'NL', 'GP']]] };
const rest = (n: number): BlockPlan => ({ name: BREAK, blurb: 'No points. No powers. Just questionable opinions about your friends.', slots: Array.from({ length: n }, () => [['who'], S] as Slot) });
/** What this act asks is decided by the room, so its questions are drawn beforehand for every subject on the table: see `offer`. */
export const VOTED = 4, TABLE = 6; const VOTE: BlockPlan = { name: CHOICE, blurb: 'Six subjects. One secret vote. Four questions.', slots: Array.from({ length: VOTED }, () => [['pick', 'real', 'odd', 'almost', 'order'], ANY] as Slot) };
export const PLANS: Record<Length, BlockPlan[]> = {
  quick: [warm(3),
    { name: 'Two Flags, One Feud', blurb: 'Greece, Poland, and the country you all complain about.', slots: [[['pick', 'almost'], G], [['real', 'pick'], N], [['real', 'almost', 'order'], G]] },
    { name: 'The Odd Drawer', blurb: 'A bit of everything. No refunds.', slots: [[['almost', 'order'], ANY], [['read'], S], [['order', 'pick'], ['GEN', 'POP', 'WORLD']]] },
    { name: 'Party Lab', blurb: 'Lie well. Look closely.', slots: [[['fake'], ANY], [['blink', 'mystery'], [...ANY, ...N, ...G]]] }, rest(1), FIN],
  classic: [warm(4),
    { name: 'Greece vs Poland', blurb: 'Two flags, one feud, zero mercy.', slots: [[['pick'], G], [['almost'], G], [['real'], G], [['pick', 'order'], G]] },
    { name: 'Dutch Life & World', blurb: 'You live here. Prove it.', slots: [[['pick'], N], [['real'], N], [['almost', 'order'], N], [['pick', 'odd'], N], [['pick', 'order', 'real'], ['WORLD', 'FOOD']]] },
    { name: 'Party Lab', blurb: 'Lying is encouraged. Voting is secret.', slots: [[['fake'], [...ANY, ...N]], [['read'], S], [['odd', 'almost'], [...ANY, ...N]], [['fake'], ANY], [['read'], S]] },
    { name: 'Smoke & Mirrors', blurb: 'Trust your eyes. Or do not.', slots: [[['blink'], ['BRAIN']], [['mystery'], [...ANY, ...N, ...G]], [['order'], ['GEN', 'POP', 'WTF']], [['pick'], ['GEN', 'POP']], [['blink', 'mystery'], ANY], [['odd', 'real'], ANY]] }, rest(2), VOTE, FIN],
  full: [warm(5),
    { name: 'Greece vs Poland', blurb: 'Two flags, one feud, zero mercy.', slots: [[['pick'], G], [['almost'], G], [['real'], G], [['mystery', 'order'], G], [['pick'], G], [['real', 'almost'], G]] },
    { name: 'Party Lab', blurb: 'Lying is encouraged. Voting is secret.', slots: [[['fake'], ANY], [['read'], S], [['fake'], [...ANY, ...G, ...N]], [['read'], S]] },
    { name: 'How Dutch Are You?', blurb: 'You live here. Prove it.', slots: [[['pick'], N], [['real'], N], [['almost'], N], [['mystery', 'order'], N], [['pick'], N], [['odd', 'real'], N]] },
    { name: 'Smoke & Mirrors', blurb: 'Trust your eyes. Or do not.', slots: [[['blink'], ['BRAIN']], [['mystery'], ANY], [['odd'], ANY], [['blink'], ['BRAIN']], [['order'], ANY], [['pick'], ['BRAIN', 'WTF']]] },
    { name: 'Generation Clash', blurb: 'Dial-up versus dopamine.', slots: [[['pick'], ['GEN']], [['order'], ['GEN', 'POP']], [['real'], ['GEN', 'POP']], [['fake'], [...ANY, ...N]], [['pick'], ['POP']], [['almost', 'real'], ['GEN', 'POP', 'WORLD']]] }, rest(2), FIN],
};
/** Until somebody finds the secret characters, this is a party game like any other: two acts and their questions stay in the drawer. A trip around the world and a look at everyday life take their place. */
const PRIVATE: Category[] = ['GP', 'NL'], LOCAL = /Greece|Flags/; const TOUR: Category[] = ['WORLD', 'FOOD', 'WTF', 'POP', 'GEN', 'BRAIN'];
const tour = (b: BlockPlan): BlockPlan => ({ name: 'The Grand Tour', blurb: 'Around the world, with no map and no refunds.', slots: b.slots.map(([m], i) => [m, i % 2 ? TOUR : ['WORLD', 'FOOD']] as Slot) });
const oddities = (b: BlockPlan): BlockPlan => ({ name: 'Everyday Oddities', blurb: 'Ordinary things. Look closer.', slots: b.slots.map(([m], i) => [m, i % 2 ? ['WTF', 'FOOD'] : ['WTF', 'GEN', 'FOOD', 'POP']] as Slot) });
const open = (b: BlockPlan): BlockPlan => LOCAL.test(b.name) ? tour(b) : /Dutch/.test(b.name) ? oddities(b) : { ...b, slots: b.slots.map(([m, c]) => [m, c.filter(x => !PRIVATE.includes(x))] as Slot) };
const PUBLIC = Object.fromEntries(Object.entries(PLANS).map(([k, l]) => [k, l.map(open)])) as Record<Length, BlockPlan[]>;
export const plansFor = (l: Length, found: boolean) => (found ? PLANS : PUBLIC)[l];
export const bankFor = (bank: Question[], found: boolean) => found ? bank : bank.filter(q => !PRIVATE.includes(q.category) && !HOMELY.has(q.id));
export interface Card { q: Question; block: number }
/** How well a difficulty fits the setting. Less is better. */
const strain = (s: Settings, q: Question) => s.difficulty === 'easy' ? { easy: 0, medium: 3, hard: 12 }[q.difficulty] : s.difficulty === 'hard' ? { easy: 9, medium: 1.5, hard: 0 }[q.difficulty] : 0;
/** The kinds that only ask something. */ const PLAIN: Mechanic[] = ['pick', 'real', 'almost', 'odd', 'order'];
/** The fewest subjects a vote makes sense with. */ const FEW = 3;
export type Offer = Map<Topic, Question[]>;
/** Which of these may be asked. A question that would give another one of tonight away is out while there is a choice. After that, one that this host has never had always goes first, whatever else speaks for an old one; and when there are none left, only the ones from the longest ago. */
function fair(l: Question[], seen: ReadonlySet<string>, tonight: ReadonlySet<string>): Question[] { const safe = l.filter(q => !spoils(q.id, tonight)), from = safe.length ? safe : l, fresh = from.filter(q => !seen.has(q.id)); if (fresh.length || !from.length) return fresh; const old = [...seen], at = new Map(old.map((id, i) => [id, i])); return [...from].sort((a, b) => at.get(a.id)! - at.get(b.id)!).slice(0, Math.max(1, Math.ceil(from.length / 5))); }
/** The subjects on the table tonight, each with its own four questions. They are drawn first and nobody else may use them, so whatever wins, nothing repeats. A subject without four new questions stays off the table while three others still have them. */
export function offer(bank: Question[], s: Settings, seen: ReadonlySet<string>, rng: Rng, found = true): Offer {
  const by = new Map(bankFor(bank, found).map(q => [q.id, q])), all = shuffle(Object.keys(TOPICS) as Topic[], rng).map(topic => ({ topic, l: TOPICS[topic].flatMap(id => by.get(id) ?? []) })).filter(x => x.l.length >= VOTED); const left = (l: Question[]) => Math.min(VOTED, l.filter(q => !seen.has(q.id)).length), full = all.filter(x => left(x.l) === VOTED); const taken = new Set<string>();
  return new Map((full.length >= FEW ? full : all.sort((a, b) => left(b.l) - left(a.l)).slice(0, FEW)).slice(0, TABLE).map(({ topic, l }) => {
    const out: Question[] = []; const cost = (q: Question) => (spoils(q.id, seen) ? 6 : 0) + strain(s, q) + (out.at(-1)?.mechanic === q.mechanic ? 1.5 : 0) + 2 * out.filter(o => o.mechanic === q.mechanic).length + rng() * 4;
    while (out.length < VOTED) { const q = fair(l.filter(x => !out.includes(x)), seen, taken).map(q => ({ q, k: cost(q) })).sort((a, b) => a.k - b.k)[0].q; out.push(q); taken.add(q.id); } return [topic, out] as const; }));
}
export function buildDeck(bank: Question[], s: Settings, players: number, seen: ReadonlySet<string>, rng: Rng, found = true, table?: Offer): Card[] {
  bank = bankFor(bank, found); const plans = plansFor(s.length, found);
  const used = new Set([...table?.values() ?? []].flat().map(q => q.id)); const out: Card[] = []; const cats: Partial<Record<Category, number>> = {};
  const off = new Set<Mechanic>([...(players < 3 ? ['fake', 'read'] as const : []), ...(s.pictures ? [] : ['blink', 'mystery'] as const)]);
  plans.forEach((b, block) => b.slots.forEach(([mechs, wanted], turn) => {
    /* the first subject keeps the place warm until the room has voted */ if (b.name === CHOICE && table?.size) { out.push({ q: [...table.values()][0][turn], block }); return; }
    const final = block === plans.length - 1;
    let m = mechs.filter(x => !off.has(x)); let c = wanted;
    if (!m.length) { m = PLAIN; if (c.every(x => x === 'SOCIAL')) c = [...ANY, 'NL', 'GP']; }
    const two = out.slice(-2); const tired = two.length === 2 && two[0].q.mechanic === two[1].q.mechanic ? two[0].q.mechanic : null;
    const pool = (ms: Mechanic[] | null, cs: Category[] | null) => bank.filter(q => !used.has(q.id) && !off.has(q.mechanic) && (!ms || ms.includes(q.mechanic)) && (!cs || cs.includes(q.category)) && q.mechanic !== tired);
    /* before anything old comes back: another plain kind of question from the same corner, which does not change the act */ const news = (l: Question[]) => l.some(q => !seen.has(q.id) && !spoils(q.id, used)); const near = m.every(x => PLAIN.includes(x)) && !final ? pool(PLAIN, c) : [];
    let p = pool(m, c); if (!news(p) && news(near)) p = near; if (!p.length) p = pool(m, null); if (!p.length) p = pool(PLAIN, null);
    const prev = out.at(-1)?.q;
    const cost = (q: Question) => (spoils(q.id, seen) ? 6 : 0) + strain(s, q)
      + (final && q.difficulty === 'easy' ? 6 : 0) + (prev?.mechanic === q.mechanic && !final ? 1.5 : 0) + (c.length > 1 ? (cats[q.category] ?? 0) * 1.2 : 0) + (out.some(o => o.q.mechanic === q.mechanic) ? out.filter(o => o.q.mechanic === q.mechanic).length * .3 : -14) + rng() * 3;
    const best = fair(p, seen, used).map(q => ({ q, k: cost(q) })).sort((a, b2) => a.k - b2.k)[0].q;
    used.add(best.id); cats[best.category] = (cats[best.category] ?? 0) + 1; out.push({ q: best, block });
  }));
  return out;
}
