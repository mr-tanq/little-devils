/** Pure scoring rules. Everything is an integer and nothing here knows about clients or time. */
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const speedBonus = (max: number, leftMs: number, durationMs: number) => Math.floor(max * clamp(leftMs / durationMs, 0, 1));
const TABLE = [1000, 750, 500, 300, 150];
export function almostScores(answer: number, guesses: Map<string, number>): Map<string, number> {
  const errors = [...guesses].map(([id, g]) => ({ id, e: Math.abs(g - answer) }));
  return new Map(errors.map(({ id, e }) => { const rank = errors.filter(o => o.e < e).length; return [id, Math.min(1100, (TABLE[rank] ?? 50) + (e === 0 ? 100 : 0))]; }));
}
export function orderScore(correct: string[], given: string[]): number {
  let pairs = 0;
  for (let i = 0; i < correct.length; i++) for (let j = i + 1; j < correct.length; j++) if (given.indexOf(correct[i]) < given.indexOf(correct[j])) pairs++;
  return pairs * 150 + (pairs === 6 ? 100 : 0);
}
export const isPermutation = (given: unknown, ids: string[]): given is string[] => Array.isArray(given) && given.length === ids.length && new Set(given).size === ids.length && given.every(g => ids.includes(g));
export const mysteryStage = (elapsedMs: number, durationMs: number) => clamp(Math.floor(elapsedMs / (durationMs / 3)) + 1, 1, 3);
export const MYSTERY = [1000, 750, 500];
export function plurality(votes: Iterable<string>): { counts: Record<string, number>; winners: string[] } {
  const counts: Record<string, number> = {}; for (const v of votes) counts[v] = (counts[v] ?? 0) + 1;
  const top = Math.max(0, ...Object.values(counts));
  return { counts, winners: top ? Object.keys(counts).filter(k => counts[k] === top) : [] };
}
export const normalise = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(a|an|the) /, '');
export interface BluffOption { id: string; text: string; authors: string[]; truth: boolean }
export function bluffScores(options: BluffOption[], votes: Map<string, string>): { scores: Map<string, number>; fooled: Map<string, number> } {
  const scores = new Map<string, number>(), earned = new Map<string, number>(), fooled = new Map<string, number>();
  for (const [voter, id] of votes) {
    const o = options.find(k => k.id === id); if (!o) continue;
    if (o.truth) scores.set(voter, (scores.get(voter) ?? 0) + 700);
  }
  for (const o of options) {
    if (o.truth || !o.authors.length) continue;
    const n = [...votes].filter(([v, id]) => id === o.id && !o.authors.includes(v)).length;
    for (const a of o.authors) { earned.set(a, (earned.get(a) ?? 0) + Math.floor(n * 250 / o.authors.length)); fooled.set(a, (fooled.get(a) ?? 0) + n); }
  }
  for (const [a, pts] of earned) scores.set(a, (scores.get(a) ?? 0) + Math.min(1000, pts));
  return { scores, fooled };
}
/** Standard competition ranking: 1, 1, 3. */
export const ranks = (scores: Map<string, number>) => new Map([...scores].map(([id, s]) => [id, 1 + [...scores.values()].filter(o => o > s).length]));
export const maxWager = (score: number) => Math.min(score, 2000);
export const validWager = (n: unknown, score: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= maxWager(score) && (n % 100 === 0 || n === maxWager(score));

import type { Attack, Power } from '../shared/types.js';
export interface Intent { by: string; power: Power; target?: string }
export const ATTACKS = ['ice', 'wobble', 'thief'] as const;
export const isAttack = (p: Power): p is Attack['power'] => (ATTACKS as readonly string[]).includes(p);
/** Direct attacks land first, in the order the server accepted them. A mirror then bounces its one attack, unless the attacker is already hit. */
export function resolveAttacks(intents: Intent[]): Attack[] {
  const mirrors = new Set(intents.filter(i => i.power === 'mirror').map(i => i.by));
  const hit = new Set<string>(), aimed = new Set<string>(); const out: Attack[] = [];
  for (const i of intents) if (isAttack(i.power) && i.target && i.target !== i.by && !aimed.has(i.target)) {
    aimed.add(i.target); const reflected = mirrors.has(i.target);
    if (!reflected) hit.add(i.target);
    out.push({ by: i.by, target: i.target, power: i.power, reflected, negated: false });
  }
  for (const a of out) if (a.reflected) { if (hit.has(a.by)) a.negated = true; else hit.add(a.by); }
  return out;
}
/** After reflection: who the effect actually lands on, and who benefits. */
export const landing = (a: Attack) => a.reflected ? { victim: a.by, thief: a.target } : { victim: a.target, thief: a.by };
/** base, then double or nothing, then thefts, then clamp. Returns the new totals. */
export function settle(before: Map<string, number>, base: Map<string, number>, correct: Set<string>, doublers: Set<string>, attacks: Attack[]) {
  const total = new Map(before); const doubles: { id: string; won: boolean; amount: number }[] = [], thefts: { by: string; from: string; amount: number }[] = [];
  for (const [id, s] of before) {
    const b = base.get(id) ?? 0; let t = s + b;
    if (doublers.has(id)) { if (correct.has(id) && b > 0) { t += b; doubles.push({ id, won: true, amount: b }); } else { const loss = Math.min(300, s); t -= loss; doubles.push({ id, won: false, amount: loss }); } }
    total.set(id, Math.max(0, t));
  }
  for (const a of attacks) if (a.power === 'thief' && !a.negated) {
    const { victim, thief } = landing(a); if (!correct.has(thief)) continue;
    const amount = Math.min(200, total.get(victim) ?? 0); if (!amount) continue;
    total.set(victim, total.get(victim)! - amount); total.set(thief, (total.get(thief) ?? 0) + amount); thefts.push({ by: thief, from: victim, amount });
  }
  return { total, doubles, thefts };
}
