// Furnishes a room and changes it while the lights are out. Pure: the same dice give the same room.
import { PLACES, PROPS, sized, twin, type HauntedPlace, type Layout, type Slot } from '../../shared/haunted.js'; import { AT_HOME } from '../../content/mini/haunted.js'; import type { HauntedChange, HauntedLevel } from '../../shared/mini.js'; import { shuffle, type Rng } from '../deck.js';
/** How many things change, and about how many there are to remember. */
export const LEVELS: Record<HauntedLevel, { changes: number; props: number }> = { easy: { changes: 3, props: 14 }, normal: { changes: 5, props: 19 }, hard: { changes: 7, props: 25 } };
export interface Haunting { place: HauntedPlace; before: Layout; after: Layout; changes: HauntedChange[] }
/** Both halves of a pair count as the same thing. */ const kin = (prop: string) => [prop, twin(prop) ?? prop].sort()[0];
/** How much of its place a prop fills. A cushion on a narrow shelf is hard to see from a sofa. */
const fill = (s: Slot, prop: string) => { const z = sized(s, prop); return z.w * z.h / (s.w * s.h); }; const fits = (s: Slot, prop: string) => fill(s, prop) >= .5;
const KINDS = ['variant', 'remove', 'add', 'move', 'replace'] as const;

export function haunt(place: HauntedPlace, level: HauntedLevel, rng: Rng): Haunting { for (let i = 0; i < 200; i++) { const h = attempt(place, level, rng); if (h) return h; } throw new Error(`cannot haunt ${place.id}`); }
function attempt(place: HauntedPlace, level: HauntedLevel, rng: Rng): Haunting | null {
  const n = LEVELS[level].changes, kinds: HauntedChange['kind'][] = shuffle([...shuffle([...KINDS], rng), ...shuffle([...KINDS], rng)].slice(0, n), rng); const spare = kinds.filter(k => k === 'move' || k === 'add').length;
  /* always some empty places besides the ones that will fill up, so an empty shelf gives nothing away */ const count = Math.min(LEVELS[level].props, place.slots.length - spare - 2);
  const before: Layout = {}, present = new Set<string>(), home = new Set(AT_HOME[place.id]); const names = Object.keys(PROPS);
  const choose = (s: Slot, only: (p: string) => boolean = () => true) => { const l = names.filter(p => !present.has(kin(p)) && fits(s, p) && only(p)); if (!l.length) return; const w = l.map(p => home.has(p) ? 4 : 1), all = w.reduce((a, b) => a + b, 0); let r = rng() * all; return l.find((_, i) => (r -= w[i]) < 0) ?? l[0]; };
  const chosen = shuffle(place.slots, rng).slice(0, count), pairs = kinds.filter(k => k === 'variant').length + 1; for (const [i, s] of chosen.entries()) { const p = choose(s, i < pairs ? q => !!twin(q) : undefined) ?? choose(s); if (!p) return null; before[s.id] = p; present.add(kin(p)); }
  const after = { ...before }, busy = new Set<string>(), changes: HauntedChange[] = []; const free = (f: (s: Slot) => boolean) => shuffle(place.slots.filter(s => !busy.has(s.id) && f(s)), rng)[0];
  for (const kind of [...kinds].sort((a, b) => Number(b === 'variant') - Number(a === 'variant'))) { const id = `c${changes.length + 1}`; let slots: string[];
    if (kind === 'add') { const s = free(x => !before[x.id] && !!choose(x)); const p = s && choose(s); if (!p) return null; after[s.id] = p; /* never something that was here before, or it would look like a move */ present.add(kin(p)); slots = [s.id]; }
    else { const s = free(x => !!before[x.id] && (kind !== 'variant' || !!twin(before[x.id]) && fits(x, twin(before[x.id])!))); if (!s) return null; slots = [s.id];
      if (kind === 'remove') delete after[s.id]; if (kind === 'variant') after[s.id] = twin(before[s.id])!; if (kind === 'replace') { const p = choose(s); if (!p) return null; after[s.id] = p; present.add(kin(p)); }
      if (kind === 'move') { busy.add(s.id); const to = free(x => !before[x.id] && fits(x, before[s.id])); if (!to) return null; delete after[s.id]; after[to.id] = before[s.id]; slots.push(to.id); } }
    slots.forEach(x => busy.add(x)); changes.push({ id, kind, slots }); }
  return { place, before, after, changes: shuffle(changes, rng).map((c, i) => ({ ...c, id: `c${i + 1}` })) };
}
/** Everything found is worth the same at every difficulty, so an easy room and a hard one pay alike. One less for every other pick. Both ends of a move are the same change. */
export function judge(changes: HauntedChange[], picks: string[], points: { most: number; wrong: number }) { const found = new Set<string>(); let wrong = 0; for (const p of new Set(picks)) { const c = changes.find(x => x.slots.includes(p)); if (c) found.add(c.id); else wrong++; } return { found: [...found].sort(), wrong, points: Math.round(points.most * found.size / changes.length) - wrong * points.wrong }; }
export const placeOf = (id: string) => PLACES.find(p => p.id === id)!;
