import type { Category, Difficulty, Question } from '../shared/types.js';

export const wiki = (title: string) => title.startsWith('http') ? title : `https://en.wikipedia.org/wiki/${title.includes('%') ? title : encodeURI(title)}`;
type C = Category; type D = Difficulty;
const opts = (list: string[]) => list.map((text, i) => ({ id: `o${i}`, text }));
const base = (id: string, category: C, difficulty: D, prompt: string, explanation: string, sources: string[], tags: string[] = []) =>
  ({ id, category, difficulty, prompt, explanation, sources: sources.map(wiki), tags });

export const pick = (id: string, c: C, d: D, p: string, o: string[], e: string, s: string[], t?: string[]): Question =>
  ({ ...base(id, c, d, p, e, s, t), mechanic: 'pick', options: opts(o), correctId: 'o0' });
export const odd = (id: string, c: C, d: D, p: string, o: string[], e: string, s: string[], t?: string[]): Question =>
  ({ ...base(id, c, d, p, e, s, t), mechanic: 'odd', options: opts(o), correctId: 'o0' });
export const real = (id: string, c: C, d: D, p: string, truth: boolean, e: string, s: string[], t?: string[]): Question =>
  ({ ...base(id, c, d, p, e, s, t), mechanic: 'real', options: opts(['Real', 'Ridiculous']), correctId: truth ? 'o0' : 'o1' });
export const almost = (id: string, c: C, d: D, p: string, answer: number, unit: string, range: [number, number], e: string, s: string[], t?: string[]): Question =>
  ({ ...base(id, c, d, p, e, s, t), mechanic: 'almost', answer, unit, range });
export const order = (id: string, c: C, d: D, p: string, items: string[], ends: [string, string], e: string, s: string[], t?: string[]): Question =>
  ({ ...base(id, c, d, p, e, s, t), mechanic: 'order', items: opts(items), correctOrder: items.map((_, i) => `o${i}`), ends });
export const fake = (id: string, c: C, d: D, p: string, truth: string, stock: string[], e: string, s: string[], t?: string[]): Question =>
  ({ ...base(id, c, d, p, e, s, t), mechanic: 'fake', truth, stock });
export const read = (id: string, p: string, o: string[]): Question =>
  ({ ...base(id, 'SOCIAL', 'easy', p, '', []), mechanic: 'read', options: opts(o) });
export const who = (id: string, p: string): Question =>
  ({ ...base(id, 'SOCIAL', 'easy', p, '', []), mechanic: 'who' });
