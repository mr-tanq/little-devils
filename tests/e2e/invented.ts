// A bank for whole test games, made only from the invented rehearsal questions. Pictures and reports of a test never show a real one.
import { DEMO } from '../../server/demo.js'; import { CATEGORY } from '../../shared/info.js'; import type { Category, Question } from '../../shared/types.js';
const cats = Object.keys(CATEGORY) as Category[];
/* the rehearsal has no picture rounds; these borrow only the name of a picture, and a test shows its own drawing instead (see kit.ts) */
const toast = DEMO.find(q => q.id === 'demo-toast')! as object; const PICTURES = [{ ...toast, id: 'demo-look', mechanic: 'blink', prompt: 'How many hats did the invented goat wear?', assetId: 'bl-01', proof: [] }, { ...toast, id: 'demo-fog', mechanic: 'mystery', prompt: 'What is hiding in the invented fog?', assetId: 'my-fo-01', variant: 'blur' }] as unknown as Question[];
export const INVENTED: Question[] = [...DEMO, ...PICTURES].flatMap(q => (q.mechanic === 'who' || q.mechanic === 'read' ? [q.category, q.category, q.category] : cats).map((category, i) => ({ ...q, id: `${q.id}-${i}`, category, prompt: `${q.prompt} (${i + 1})` }) as Question));
