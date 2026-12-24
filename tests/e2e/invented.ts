// A bank for whole test games, made only from the invented rehearsal questions. Pictures and reports of a test never show a real one.
import { DEMO } from '../../server/demo.js'; import { CATEGORY } from '../../shared/info.js'; import type { Category, Question } from '../../shared/types.js';
const cats = Object.keys(CATEGORY) as Category[];
export const INVENTED: Question[] = DEMO.flatMap(q => (q.mechanic === 'who' || q.mechanic === 'read' ? [q.category, q.category, q.category] : cats).map((category, i) => ({ ...q, id: `${q.id}-${i}`, category, prompt: `${q.prompt} (${i + 1})` }) as Question));
