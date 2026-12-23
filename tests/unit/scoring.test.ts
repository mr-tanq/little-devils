import { describe, expect, it } from 'vitest';
import * as S from '../../server/scoring.js';
const M = <V>(o: Record<string, V>) => new Map(Object.entries(o));
describe('scoring', () => {
  it('speed bonus is floored and clamped', () => { expect(S.speedBonus(400, 20000, 20000)).toBe(400); expect(S.speedBonus(400, 9999, 20000)).toBe(199); expect(S.speedBonus(400, -5, 20000)).toBe(0); expect(S.speedBonus(400, 99999, 20000)).toBe(400); });
  it('Almost Right uses 1,1,3 ranking and a capped exact bonus', () => {
    expect(Object.fromEntries(S.almostScores(100, M({ a: 90, b: 110, c: 80, d: 0 })))).toEqual({ a: 1000, b: 1000, c: 500, d: 300 });
    expect(S.almostScores(100, M({ a: 100, b: 100 })).get('b')).toBe(1100); expect(S.almostScores(0, M({ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7 })).get('g')).toBe(50); expect(S.almostScores(1, new Map()).size).toBe(0); });
  it('ordering scores pairs', () => { const c = ['1', '2', '3', '4']; expect(S.orderScore(c, c)).toBe(1000); expect(S.orderScore(c, ['4', '3', '2', '1'])).toBe(0); expect(S.orderScore(c, ['2', '1', '3', '4'])).toBe(750); });
  it('rejects bad permutations', () => { const c = ['1', '2', '3', '4']; for (const x of [['1', '2', '3'], ['1', '1', '2', '3'], ['1', '2', '3', 'x'], null, 'abcd', [1, 2, 3, 4]]) expect(S.isPermutation(x, c)).toBe(false); expect(S.isPermutation(['4', '1', '3', '2'], c)).toBe(true); });
  it('mystery stages change at thirds', () => { expect([0, 6999, 7000, 13999, 14000, 21000, 99999].map(t => S.mysteryStage(t, 21000))).toEqual([1, 1, 2, 2, 3, 3, 3]); });
  it('plurality allows ties and nobody', () => { expect(S.plurality(['a', 'b', 'a', 'b', 'c']).winners).toEqual(['a', 'b']); expect(S.plurality([]).winners).toEqual([]); });
  it('bluffs: truth, fooling, shared lies, cap, no self votes', () => {
    const o = [{ id: 't', text: 'T', authors: [], truth: true }, { id: 'x', text: 'X', authors: ['a', 'b'], truth: false }, { id: 'y', text: 'Y', authors: ['c'], truth: false }];
    const r = S.bluffScores(o, M({ a: 't', c: 'x', d: 'x', e: 'x', b: 'y' })); expect(Object.fromEntries(r.scores)).toEqual({ a: 700 + 375, b: 375, c: 250 }); expect(S.bluffScores(o, M({ c: 'y' })).scores.get('c') ?? 0).toBe(0);
    expect(S.bluffScores([o[2]], M({ a: 'y', b: 'y', d: 'y', e: 'y', f: 'y' })).scores.get('c')).toBe(1000); });
  it('normalises text for duplicates', () => { expect(S.normalise('  The  CAFÉ!! ')).toBe('cafe'); expect(S.normalise('Ελλάδα.')).toBe(S.normalise('ελλαδα')); expect(S.normalise('?!')).toBe(''); });
  it('wagers', () => { expect(S.maxWager(5000)).toBe(2000); for (const [n, s, ok] of [[0, 0, true], [100, 0, false], [100, 150, true], [150, 150, true], [120, 150, false], [2000, 9000, true], [2100, 9000, false], [-100, 500, false], [NaN, 500, false], ['100', 500, false], [Infinity, 500, false]] as const) expect(S.validWager(n, s)).toBe(ok); });
});
describe('powers', () => {
  const I = (by: string, power: string, target?: string) => ({ by, power, target }) as S.Intent; const P = I;
  it('lands one attack per target, in order', () => { const a = S.resolveAttacks([P('a', 'ice', 'b'), P('c', 'wobble', 'b')]); expect(a).toHaveLength(1); expect(a[0].by).toBe('a'); });
  it('reflects once, even mirror against mirror', () => { const a = S.resolveAttacks([P('a', 'ice', 'b'), P('b', 'mirror'), P('a', 'mirror')]); expect(a).toEqual([{ by: 'a', target: 'b', power: 'ice', reflected: true, negated: false }]); expect(S.landing(a[0])).toEqual({ victim: 'a', thief: 'b' }); });
  it('a reflection onto somebody already hit fizzles', () => { const a = S.resolveAttacks([P('b', 'mirror'), P('a', 'ice', 'b'), P('c', 'wobble', 'a')]); expect(a.find(x => x.reflected)!.negated).toBe(true); });
  it('ignores self attacks', () => expect(S.resolveAttacks([P('a', 'ice', 'a')])).toEqual([]));
  const settle = (b: Record<string, number>, base: Record<string, number>, ok: string[], dbl: string[], att: S.Intent[] = []) => S.settle(M(b), M(base), new Set(ok), new Set(dbl), S.resolveAttacks(att));
  it('double pays or costs up to 300', () => { expect(settle({ a: 100 }, { a: 900 }, ['a'], ['a']).total.get('a')).toBe(1900); expect(settle({ a: 100 }, {}, [], ['a']).total.get('a')).toBe(0); expect(settle({ a: 1000 }, {}, [], ['a']).total.get('a')).toBe(700); });
  it('thief only on a right answer, at most 200, never below zero', () => { const t = [P('a', 'thief', 'b')]; expect(Object.fromEntries(settle({ a: 0, b: 1000 }, { a: 700 }, ['a'], [], t).total)).toEqual({ a: 900, b: 800 }); expect(settle({ a: 0, b: 1000 }, {}, [], [], t).thefts).toEqual([]); expect(Object.fromEntries(settle({ a: 0, b: 50 }, { a: 700 }, ['a'], [], t).total)).toEqual({ a: 750, b: 0 }); });
  it('stolen points are never doubled', () => expect(settle({ a: 0, b: 1000 }, { a: 700 }, ['a'], ['a'], [P('a', 'thief', 'b')]).total.get('a')).toBe(1600));
  it('a reflected thief works for the mirror holder, if right', () => { const t = [P('b', 'mirror'), P('a', 'thief', 'b')]; expect(Object.fromEntries(settle({ a: 500, b: 0 }, { b: 700 }, ['b'], [], t).total)).toEqual({ a: 300, b: 900 }); expect(settle({ a: 500, b: 0 }, { a: 700 }, ['a'], [], t).thefts).toEqual([]); });
  it('ranks share places', () => expect(Object.fromEntries(S.ranks(M({ a: 5, b: 5, c: 1 })))).toEqual({ a: 1, b: 1, c: 3 }));
});
