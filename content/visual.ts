import type { Question } from '../shared/types.js';
import { wiki } from './build.js';
import { SCENES } from './scenes.js';
import { PICTURES } from './pictures.js';
const opts = (list: string[]) => list.map((text, i) => ({ id: `o${i}`, text }));
export const BLINK: Question[] = SCENES.map(s => ({ id: s.id, category: 'BRAIN', mechanic: 'blink', difficulty: s.difficulty, prompt: s.q, options: opts(s.options), correctId: 'o0', explanation: s.say, sources: [], tags: ['original-art'], assetId: s.id, proof: s.proof }));
const cite: Record<string, string[]> = { 'my-gp-02': ['European_bison'], 'my-nl-04': ['Tulip_mania'], 'my-wo-01': ['Montgolfier_brothers'], 'my-wt-01': ['Octopus'], 'my-wt-02': ['Snail'] };
export const MYSTERY: Question[] = PICTURES.map(p => ({ id: p.id, category: p.category, mechanic: 'mystery', difficulty: p.difficulty, prompt: 'What is this?', options: opts(p.options), correctId: 'o0', explanation: p.say, sources: (cite[p.id] ?? []).map(wiki), tags: ['original-art'], assetId: p.id, variant: p.variant }));
