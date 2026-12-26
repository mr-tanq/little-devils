// Replay Expansions II and III: what came in, and that it keeps its secrets. Failures name a question by its id only.
import { describe, expect, it } from 'vitest'; import { APART } from '../../content/apart.js'; import { TOPICS, topicOf } from '../../content/choice.js'; import { BANK } from '../../content/index.js'; import { REPLAY_II } from '../../content/replay-expansion-ii.js'; import { REPLAY_III } from '../../content/replay-expansion-iii.js'; import { buildDeck, offer, seeded } from '../../server/deck.js'; import { Room, type Clock } from '../../server/room.js'; import type { Phase, Question, Settings } from '../../shared/types.js';
type X = { deck: { q: Question; block: number }[]; index: number; q: unknown; load(): void; enter(p: Phase, s: number | null): void };
const clock: Clock = { now: () => 1e6, set: () => 0, clear: () => {} }, base: Settings = { length: 'classic', difficulty: 'mixed', powers: true, pictures: true, pace: 'party' };
const count = (l: Question[], k: (q: Question) => string) => l.reduce<Record<string, number>>((a, q) => ({ ...a, [k(q)]: (a[k(q)] ?? 0) + 1 }), {}), drawn = new Set(BANK.filter(q => q.mechanic === 'blink' || q.mechanic === 'mystery').map(q => q.id));
describe.each([['II', 'v3-', REPLAY_II, { pick: 266, real: 58, almost: 41, fake: 35, order: 21, odd: 23, who: 30, read: 30 }], ['III', 'v4-', REPLAY_III, { pick: 269, real: 55, almost: 41, fake: 35, order: 21, odd: 23, who: 30, read: 30 }]] as const)('Replay Expansion %s', (_, pack, NEW, mechanics) => {
  it('adds 504 questions, in the numbers the pack promised', () => {
    expect(NEW).toHaveLength(504); expect(BANK).toHaveLength(1470); expect(new Set(BANK.map(q => q.id)).size).toBe(1470); const by = new Map(BANK.map(q => [q.id, q])); for (const q of NEW) { expect(q.id.startsWith(pack), q.id).toBe(true); expect(by.get(q.id) === q, q.id).toBe(true); }
    expect(count(NEW, q => q.category)).toEqual({ GP: 58, NL: 53, WORLD: 58, GEN: 74, POP: 59, FOOD: 35, WTF: 69, BRAIN: 38, SOCIAL: 60 }); expect(count(NEW, q => q.mechanic)).toEqual(mechanics);
  });
  it('gives every subject of the vote its new ones, once', () => { expect(Object.fromEntries(Object.entries(TOPICS).map(([t, l]) => [t, l.filter(id => id.startsWith(pack)).length]))).toEqual({ music: 25, screen: 28, sport: 22, retro: 22, gaming: 23, dark: 28, travel: 30, science: 57 }); for (const [t, l] of Object.entries(TOPICS)) for (const id of l) expect(topicOf(id), id).toBe(t); });
  it('shows no answer, explanation or source before the reveal', () => {
    for (const q of NEW) {
      let k = 0; const r = new Room('ABCDEF', 'h', BANK, clock, seeded(1), n => `i${(++k).toString(36)}`.padEnd(n, 'z'), () => {}), ids = ['Ann', 'Ben', 'Cid'].map((n, i) => (r.join(n, { creature: i, color: i }) as unknown as { playerId: string }).playerId); r.host('start', {}); const x = r as unknown as X; x.index = 1; x.deck[1] = { q, block: 0 }; x.load();
      for (const p of ['READ', q.mechanic === 'fake' ? 'BLUFF_WRITE' : 'QUESTION'] as Phase[]) { x.enter(p, 20); if (p !== 'READ') expect(r.view('tv').question?.prompt, q.id).toBe(q.prompt); for (const v of [r.view('tv'), r.view('host'), ...ids.map(i => r.view('player', i))]) { const s = JSON.stringify(v); expect(!/"(correctId|correctOrder|liveCorrect|liveOrder|truth|stock|sources)":/.test(s) && !(q.explanation && s.includes(JSON.stringify(q.explanation).slice(1, -1))) && !('answer' in (v.question ?? {})) && !(q.mechanic === 'fake' && JSON.stringify(v.question).includes(`"${q.truth}"`)), `${q.id} ${p}`).toBe(true); } }
    }
  }, 30000);
});
describe('the bank as a whole', () => {
  it('one host can play eighteen classic games before a question comes back, pictures apart', () => {
    for (const found of [true, false]) for (let s = 0; s < 4; s++) { const seen = new Set<string>(); let fresh = 0; for (let g = 0; g < 18; g++) { const rng = seeded(s * 100 + g), d = buildDeck(BANK, base, 6, seen, rng, found, offer(BANK, base, seen, rng, found)).map(c => c.q.id); expect(d.filter(id => seen.has(id) && !drawn.has(id)), `game ${g + 1}`).toEqual([]); for (const p of APART) expect(p.filter(id => d.includes(id)).length, p.join()).toBeLessThan(2); fresh += d.filter(id => /^v[34]-/.test(id)).length; d.forEach(id => { seen.delete(id); seen.add(id); }); } expect(fresh).toBeGreaterThan(200); }
  }, 30000);
});
