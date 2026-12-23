import { spoils } from '../content/apart.js';
import { BREAK, LAST } from '../shared/info.js';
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
export const PLANS: Record<Length, BlockPlan[]> = {
  quick: [warm(3),
    { name: 'Two Flags, One Feud', blurb: 'Greece, Poland, and the country you all complain about.', slots: [[['pick', 'almost'], G], [['real', 'pick'], N], [['real', 'almost', 'order'], G]] },
    { name: 'The Odd Drawer', blurb: 'A bit of everything. No refunds.', slots: [[['almost', 'order'], ANY], [['read'], S], [['order', 'pick'], ['GEN', 'POP', 'WORLD']]] },
    { name: 'Party Lab', blurb: 'Lie well. Look closely.', slots: [[['fake'], ANY], [['blink', 'mystery'], [...ANY, ...N, ...G]]] }, rest(1), FIN],
  classic: [warm(4),
    { name: 'Greece vs Poland', blurb: 'Two flags, one feud, zero mercy.', slots: [[['pick'], G], [['almost'], G], [['real'], G], [['pick', 'order'], G]] },
    { name: 'Dutch Life & World', blurb: 'You live here. Prove it.', slots: [[['pick'], N], [['real'], N], [['almost', 'order'], N], [['pick', 'order', 'real'], ['WORLD', 'FOOD']]] },
    { name: 'Party Lab', blurb: 'Lying is encouraged. Voting is secret.', slots: [[['fake'], [...ANY, ...N]], [['read'], S], [['odd', 'almost'], [...ANY, ...N]]] },
    { name: 'Smoke & Mirrors', blurb: 'Trust your eyes. Or do not.', slots: [[['blink'], ['BRAIN']], [['mystery'], [...ANY, ...N, ...G]], [['order'], ['GEN', 'POP', 'WTF']], [['pick'], ['GEN', 'POP']], [['odd', 'real'], ANY]] }, rest(2), FIN],
  full: [warm(5),
    { name: 'Greece vs Poland', blurb: 'Two flags, one feud, zero mercy.', slots: [[['pick'], G], [['almost'], G], [['real'], G], [['mystery', 'order'], G], [['pick'], G], [['real', 'almost'], G]] },
    { name: 'Party Lab', blurb: 'Lying is encouraged. Voting is secret.', slots: [[['fake'], ANY], [['read'], S], [['fake'], [...ANY, ...G, ...N]], [['read'], S]] },
    { name: 'How Dutch Are You?', blurb: 'You live here. Prove it.', slots: [[['pick'], N], [['real'], N], [['almost'], N], [['mystery', 'order'], N], [['pick'], N], [['odd', 'real'], N]] },
    { name: 'Smoke & Mirrors', blurb: 'Trust your eyes. Or do not.', slots: [[['blink'], ['BRAIN']], [['mystery'], ANY], [['odd'], ANY], [['blink'], ['BRAIN']], [['order'], ANY], [['pick'], ['BRAIN', 'WTF']]] },
    { name: 'Generation Clash', blurb: 'Dial-up versus dopamine.', slots: [[['pick'], ['GEN']], [['order'], ['GEN', 'POP']], [['real'], ['GEN', 'POP']], [['fake'], [...ANY, ...N]], [['pick'], ['POP']], [['almost', 'real'], ['GEN', 'POP', 'WORLD']]] }, rest(2), FIN],
};
/** Until somebody finds the secret characters, this is a party game like any other: one act and its questions stay in the drawer, and a trip around the world takes their place. */
const PRIVATE: Category = 'GP', LOCAL = /Greece|Flags/; const TOUR: Category[] = ['WORLD', 'FOOD', 'WTF', 'POP', 'GEN', 'BRAIN'];
const tour = (b: BlockPlan): BlockPlan => ({ name: 'The Grand Tour', blurb: 'Around the world, with no map and no refunds.', slots: b.slots.map(([m], i) => [m, i % 2 ? TOUR : ['WORLD', 'FOOD']] as Slot) });
const open = (b: BlockPlan): BlockPlan => LOCAL.test(b.name) ? tour(b) : { ...b, blurb: /Dutch/.test(b.name) ? 'Bicycles, canals and a great deal of cheese.' : b.blurb, slots: b.slots.map(([m, c]) => [m, c.filter(x => x !== PRIVATE)] as Slot) };
const PUBLIC = Object.fromEntries(Object.entries(PLANS).map(([k, l]) => [k, l.map(open)])) as Record<Length, BlockPlan[]>;
export const plansFor = (l: Length, found: boolean) => (found ? PLANS : PUBLIC)[l];
export const bankFor = (bank: Question[], found: boolean) => found ? bank : bank.filter(q => q.category !== PRIVATE);
export interface Card { q: Question; block: number }
export function buildDeck(bank: Question[], s: Settings, players: number, seen: ReadonlySet<string>, rng: Rng, found = true): Card[] {
  bank = bankFor(bank, found); const plans = plansFor(s.length, found);
  const used = new Set<string>(); const out: Card[] = []; const cats: Partial<Record<Category, number>> = {};
  const off = new Set<Mechanic>([...(players < 3 ? ['fake', 'read'] as const : []), ...(s.pictures ? [] : ['blink', 'mystery'] as const)]);
  plans.forEach((b, block) => b.slots.forEach(([mechs, wanted]) => {
    const final = block === plans.length - 1;
    let m = mechs.filter(x => !off.has(x)); let c = wanted;
    if (!m.length) { m = ['real', 'odd', 'almost', 'pick', 'order']; if (c.every(x => x === 'SOCIAL')) c = [...ANY, 'NL', 'GP']; }
    const two = out.slice(-2); const tired = two.length === 2 && two[0].q.mechanic === two[1].q.mechanic ? two[0].q.mechanic : null;
    const pool = (ms: Mechanic[] | null, cs: Category[] | null) => bank.filter(q => !used.has(q.id) && !off.has(q.mechanic) && (!ms || ms.includes(q.mechanic)) && (!cs || cs.includes(q.category)) && q.mechanic !== tired);
    let p = pool(m, c); if (!p.length) p = pool(m, null); if (!p.length) p = pool(['pick', 'real', 'almost', 'odd', 'order'], null);
    const prev = out.at(-1)?.q;
    const cost = (q: Question) => (seen.has(q.id) ? 100 : 0) + (spoils(q.id, used) ? 1000 : spoils(q.id, seen) ? 6 : 0) + (s.difficulty === 'easy' ? { easy: 0, medium: 3, hard: 12 }[q.difficulty] : s.difficulty === 'hard' ? { easy: 9, medium: 1.5, hard: 0 }[q.difficulty] : 0)
      + (final && q.difficulty === 'easy' ? 6 : 0) + (prev?.mechanic === q.mechanic && !final ? 1.5 : 0) + (c.length > 1 ? (cats[q.category] ?? 0) * 1.2 : 0) + (out.some(o => o.q.mechanic === q.mechanic) ? out.filter(o => o.q.mechanic === q.mechanic).length * .3 : -14) + rng() * 3;
    const best = p.map(q => ({ q, k: cost(q) })).sort((a, b2) => a.k - b2.k)[0].q;
    used.add(best.id); cats[best.category] = (cats[best.category] ?? 0) + 1; out.push({ q: best, block });
  }));
  return out;
}
