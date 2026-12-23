// Fails the build when the question bank breaks its contract.
import { existsSync } from 'node:fs';
import { BANK } from '../content/index.js';
import type { Category, Mechanic } from '../shared/types.js';
const e: string[] = []; const n = (k: (q: typeof BANK[number]) => string) => BANK.reduce<Record<string, number>>((a, q) => { a[k(q)] = (a[k(q)] ?? 0) + 1; return a; }, {});
const MECH: Record<Mechanic, number> = { pick: 80, almost: 25, fake: 20, blink: 15, real: 30, mystery: 15, order: 15, read: 15, who: 15, odd: 10 }; const CAT: Record<Category, number> = { GP: 30, NL: 30, WORLD: 15, GEN: 15, POP: 15, FOOD: 15, WTF: 15, BRAIN: 15, SOCIAL: 15 };
const m = n(q => q.mechanic), c = n(q => q.category), d = n(q => q.difficulty); for (const [k, v] of Object.entries(MECH)) if ((m[k] ?? 0) < v) e.push(`${k}: ${m[k] ?? 0} of ${v}`); for (const [k, v] of Object.entries(CAT)) if ((c[k] ?? 0) < v) e.push(`${k}: ${c[k] ?? 0} of ${v}`);
const comp = BANK.filter(q => q.category === 'GP' && q.tags.includes('comparative')).length; if (comp < 12) e.push(`only ${comp} comparative Greece and Poland questions`);
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); const ids = new Set<string>(), prompts = new Set<string>();
for (const q of BANK) {
  const bad = (t: string) => e.push(`${q.id}: ${t}`); if (ids.has(q.id)) bad('duplicate id'); ids.add(q.id); const p = norm(q.prompt) + ('assetId' in q ? q.assetId : '') + (q.mechanic === 'odd' ? q.options.map(o => o.text).join() : ''); if (prompts.has(p)) bad('duplicate prompt'); prompts.add(p); if (!q.prompt.trim()) bad('empty prompt'); if (q.prompt.length > 150) bad(`prompt is ${q.prompt.length} characters`);
  const social = q.category === 'SOCIAL'; if (!social && !q.explanation) bad('no explanation'); if (!q.sources.length && !social && q.category !== 'BRAIN' && q.mechanic !== 'mystery') bad('no source'); // puzzles and our own drawings prove themselves
  for (const s of q.sources) if (!/^(https:\/\/\S+|original|self-evident|logic)/.test(s)) bad(`odd source ${s}`);
  const set = (o: { id: string; text: string }[], k: string) => { if (new Set(o.map(x => x.id)).size !== o.length || new Set(o.map(x => norm(x.text) || x.text)).size !== o.length) bad(`${k} repeat`); for (const x of o) if (x.text.length > 64) bad(`long option: ${x.text}`); };
  if ('options' in q) { set(q.options, 'options'); if ('correctId' in q && !q.options.some(o => o.id === q.correctId)) bad('correct answer missing'); const want = q.mechanic === 'real' ? [2, 2] : q.mechanic === 'read' ? [2, 4] : [4, 4]; if (q.options.length < want[0] || q.options.length > want[1]) bad(`${q.options.length} options`); }
  if (q.mechanic === 'almost' && !(q.range[0] <= q.answer && q.answer <= q.range[1] && q.range[0] < q.range[1] && Number.isInteger(q.answer) && q.unit)) bad('range'); if (q.mechanic === 'fake') { if (q.stock.length < 3 || new Set([...q.stock, q.truth].map(norm)).size !== q.stock.length + 1) bad('stock lies'); }
  if (q.mechanic === 'order') { set(q.items, 'items'); if (q.items.length !== 4 || new Set(q.correctOrder).size !== 4 || !q.correctOrder.every(i => q.items.some(o => o.id === i)) || q.correctOrder.join() !== q.items.map(i => i.id).join()) bad('order'); }
  if (q.mechanic === 'blink' && (!existsSync(`assets/${q.assetId}.png`) || !q.proof.length)) bad('picture or proof missing'); if (q.mechanic === 'mystery') for (const s of ['s1', 's2', 's3', 'full']) if (!existsSync(`assets/${q.assetId}-${s}.png`)) bad(`picture ${s} missing`);
}
const real = BANK.filter(q => q.mechanic === 'real'); console.log(`${BANK.length} questions`, m, c, d, `comparative ${comp}`, `real/ridiculous ${real.filter(q => 'options' in q && 'correctId' in q && q.options.find(o => o.id === q.correctId)!.text === 'Real').length}/${real.length}`); if (e.length) { console.error(e.join('\n')); process.exit(1); } console.log('content ok');
