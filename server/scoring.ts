/** Pure scoring rules. Everything is a small whole number and nothing here knows about clients or time. */
import type { Attack, Cast, Power } from '../shared/types.js';
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
/** 1st, 2nd, 3rd, 4th, 5th, and one point for everybody after that. */
export const LADDER = [10, 8, 6, 4, 2]; export const rung = (place: number) => LADDER[place - 1] ?? 1;
export const ORDER = { each: 2, bonus: 2 }, FAKE = { truth: 5, fooled: 2 }, READ = 5, STEAL = 2, DARE = 3, MAX_BET = 20, EXACT = 5;
/** Right answers, in the order the server accepted them. Wrong answers do not take a place. */
export const firstRight = (accepted: string[], right: ReadonlySet<string>) => new Map(accepted.filter(id => right.has(id)).map((id, i) => [id, i + 1]));
/** Closest first. Equally close is equally good, and the next one drops: 1, 1, 3. */
export function closest(answer: number, guesses: Map<string, number>): Map<string, number> {
  const e = [...guesses].map(([id, g]) => ({ id, e: Math.abs(g - answer) })); return new Map(e.map(x => [x.id, 1 + e.filter(o => o.e < x.e).length]));
}
/** A guess to the digit earns five on top of first place, for everybody who has it. */
export const exactly = (answer: number, guesses: Map<string, number>) => [...guesses].filter(([, g]) => g === answer).map(([id]) => id);
export function orderScore(correct: string[], given: string[]): number { const n = correct.filter((id, i) => given[i] === id).length; return n * ORDER.each + (n === correct.length ? ORDER.bonus : 0); }
export const isPermutation = (given: unknown, ids: string[]): given is string[] => Array.isArray(given) && given.length === ids.length && new Set(given).size === ids.length && given.every(g => ids.includes(g));
export const mysteryStage = (elapsedMs: number, durationMs: number) => clamp(Math.floor(elapsedMs / (durationMs / 3)) + 1, 1, 3);
export function plurality(votes: Iterable<string>): { counts: Record<string, number>; winners: string[] } {
  const counts: Record<string, number> = {}; for (const v of votes) counts[v] = (counts[v] ?? 0) + 1;
  const top = Math.max(0, ...Object.values(counts));
  return { counts, winners: top ? Object.keys(counts).filter(k => counts[k] === top) : [] };
}
export const normalise = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(a|an|the) /, '');
export interface BluffOption { id: string; text: string; authors: string[]; truth: boolean }
/** Whole points, shared as evenly as they go. Whoever wrote the lie first gets the odd one. */
export const share = (points: number, people: string[]) => new Map(people.map((id, i) => [id, Math.floor(points / people.length) + (i < points % people.length ? 1 : 0)]));
export function bluffScores(options: BluffOption[], votes: Map<string, string>): { scores: Map<string, number>; fooled: Map<string, number> } {
  const scores = new Map<string, number>(), fooled = new Map<string, number>(); const add = (id: string, n: number) => scores.set(id, (scores.get(id) ?? 0) + n);
  for (const [voter, id] of votes) if (options.find(k => k.id === id)?.truth) add(voter, FAKE.truth);
  for (const o of options) {
    if (o.truth || !o.authors.length) continue;
    const n = [...votes].filter(([v, id]) => id === o.id && !o.authors.includes(v)).length;
    for (const [a, pts] of share(n * FAKE.fooled, o.authors)) { add(a, pts); fooled.set(a, (fooled.get(a) ?? 0) + n); }
  }
  return { scores, fooled };
}
/** Standard competition ranking: 1, 1, 3. */
export const ranks = (scores: Map<string, number>) => new Map([...scores].map(([id, s]) => [id, 1 + [...scores.values()].filter(o => o > s).length]));
export const maxWager = (score: number) => Math.min(Math.max(0, score), MAX_BET);
export const validWager = (n: unknown, score: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= maxWager(score);

export interface Intent { by: string; power: Power; target?: string }
export const ATTACKS = ['ice', 'wobble', 'smoke', 'thief', 'voodoo'] as const;
export const isAttack = (p: Power): p is Attack['power'] => (ATTACKS as readonly string[]).includes(p);
/** Everything lands at the same moment and anybody may be hit by everybody. A mirror sends back every attack on its owner. Nobody can hold a mirror and attack in the same question, so nothing bounces twice. */
export function resolveAttacks(intents: Intent[]): Attack[] {
  const mirrors = new Set(intents.filter(i => i.power === 'mirror').map(i => i.by));
  return intents.flatMap(i => isAttack(i.power) && i.target && i.target !== i.by ? [{ by: i.by, target: i.target, power: i.power, reflected: mirrors.has(i.target) }] : []);
}
export const resolveCasts = (intents: Intent[]): Cast[] => intents.flatMap(i => isAttack(i.power) ? [] : [{ by: i.by, power: i.power as Cast['power'] }]);
/** After reflection: who the effect actually lands on, and who benefits. */
export const landing = (a: Attack) => a.reflected ? { victim: a.by, thief: a.target } : { victim: a.target, thief: a.by };
/** The question's own points, then double or nothing, then thefts in the order they were played. Nobody ever drops below zero. */
export function settle(before: Map<string, number>, base: Map<string, number>, correct: ReadonlySet<string>, doublers: ReadonlySet<string>, attacks: Attack[]) {
  const total = new Map<string, number>(); const doubles: { id: string; won: boolean; amount: number }[] = [], thefts: { by: string; from: string; amount: number }[] = [];
  for (const [id, s] of before) {
    const b = base.get(id) ?? 0; let t = s + b;
    if (doublers.has(id)) { if (correct.has(id)) { t += b; doubles.push({ id, won: true, amount: b }); } else { const loss = Math.min(DARE, s); t -= loss; doubles.push({ id, won: false, amount: loss }); } }
    total.set(id, Math.max(0, t));
  }
  for (const a of attacks) if (a.power === 'thief') {
    const { victim, thief } = landing(a); if (!correct.has(thief)) continue;
    const amount = Math.min(STEAL, total.get(victim) ?? 0); if (!amount) continue;
    total.set(victim, total.get(victim)! - amount); total.set(thief, (total.get(thief) ?? 0) + amount); thefts.push({ by: thief, from: victim, amount });
  }
  return { total, doubles, thefts };
}

// ---- the Devil's Draw ----
/** The most cards of this hand that could each be played on a question of their own. `rounds` lists what every question of the act allows. */
export function playable(hand: readonly Power[], rounds: readonly (readonly Power[])[]): number {
  const taken = new Map<number, number>(); const seat = (c: number, seen: Set<number>): boolean => rounds.some((r, i) => { if (!r.includes(hand[c]) || seen.has(i)) return false; seen.add(i); const other = taken.get(i); if (other !== undefined && !seat(other, seen)) return false; taken.set(i, c); return true; });
  return hand.filter((_, c) => seat(c, new Set())).length;
}
/** Up to three different cards each: one to hurt somebody, one to help yourself, one of anything. Every card has a question of its own in the coming act, so an act with two questions for cards deals two. Every kind comes from its own shuffled pile, so the table as a whole gets an even spread. */
export function draw(players: string[], rounds: readonly (readonly Power[])[], shuffle: <X>(a: readonly X[]) => X[]): Map<string, Power[]> {
  const can = [...new Set(rounds.flat())], size = Math.min(3, playable(can, rounds)); const pile = (kind: readonly Power[]) => { let left: Power[] = []; return (ok: (p: Power) => boolean) => { if (!kind.some(ok)) return undefined; for (;;) { const i = left.findIndex(ok); if (i >= 0) return left.splice(i, 1)[0]; left = [...left, ...shuffle(kind)]; } }; };
  const harm = pile(can.filter(isAttack)), help = pile(can.filter(p => !isAttack(p))), any = pile(can);
  return new Map(shuffle(players).map((id, n) => { const hand: Power[] = [], fits = (p: Power) => !hand.includes(p) && playable([...hand, p], rounds) > hand.length; /* a short hand does not always open with an attack */ for (const from of (size < 2 && n % 2 ? [help, any] : [harm, help, any]).slice(0, size)) { const c = from(fits) ?? any(fits); if (c) hand.push(c); } return [id, shuffle(hand)]; }));
}
