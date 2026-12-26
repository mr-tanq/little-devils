// Spoiler-sensitive. Questions that give each other away, by their text, their choices or their explanation. No two of a group are dealt in one game.
const x = (s: string) => `xp-dec26-${s}`, v = (s: string) => `v3-${s}`, w = (s: string) => `v4-${s}`;
export const APART: string[][] = [
  [x('pick-022'), x('pick-023')], ['al-nl-02', 'rr-nl-02'], ['pk-gp-01', 'al-gp-07'], ['pk-gp-04', x('pick-003')], ['al-gp-05', x('pick-004')], ['pk-nl-05', 'al-nl-03'],
  ['od-nl-01', 'pk-nl-06'], ['od-nl-01', 'pk-nl-15'], ['al-gp-03', 'or-gp-02'], [x('pick-001'), 'pk-gp-16', x('pick-015'), x('real-003')], ['pk-gp-14', 'rr-gp-06'],
  [x('pick-010'), 'pk-gp-07'], [x('pick-010'), 'pk-gp-08'], [x('pick-010'), x('pick-011')], ['rr-fo-02', 'od-fo-02'], ['od-wt-01', x('real-011')], [x('pick-012'), x('order-001')], [x('pick-012'), 'or-gp-02'],
  ['or-ge-03', 'ch-ga-05'], ['ch-ga-05', 'ch-ga-09'], ['ch-ga-01', 'or-ge-03'], ['pk-ge-02', 'ch-ga-12'], ['ch-sp-04', 'ch-sp-10'],
  // Replay Expansion II
  [v('gp-046'), x('pick-009')], [v('gp-046'), x('order-001')], [v('gp-002'), 'od-fo-01'], [v('gp-034'), 'pk-gp-08'], [v('gp-038'), 'rr-gp-06'], [v('gp-038'), 'pk-gp-14'], [v('gp-006'), v('gp-058')],
  [v('nl-039'), x('odd-001')], [v('nl-051'), 'od-fo-01'], [v('world-035'), 'ch-sp-06'], [v('world-047'), 'ch-sp-15'], [v('gen-045'), 'pk-ge-02'], [v('gen-021'), 'pk-ge-02'], [v('gen-020'), 'rr-ge-02'], [v('gen-020'), 'or-ge-01'], [v('gen-001'), 'or-ge-01'],
  [v('gen-007'), 'od-ge-01'], [v('gen-011'), 'od-ge-01'], [v('gen-007'), v('gen-022')], [v('gen-001'), v('gen-022')], [v('gen-007'), v('gen-021')], [v('gen-030'), 'ch-ga-10'], [v('gen-051'), v('gen-072')], [v('wtf-053'), 'od-wt-01'],
  // Replay Expansion III
  [w('gp-054'), v('gp-042')], [w('gp-031'), w('gp-055')], [w('nl-008'), 'pk-nl-05'], [w('nl-025'), w('gen-021')], [w('world-027'), 'or-wo-02'], [w('world-030'), v('world-013')], [w('world-053'), 'ch-sp-17'], [w('world-054'), 'ch-sp-04'],
  [w('pop-008'), 'ch-mu-01'], [w('pop-058'), 'pk-po-01'], [w('pop-052'), w('wtf-026')], [w('gen-012'), w('gen-046')], [w('gen-019'), x('pick-032')], [w('gen-019'), 'or-ge-01'], [w('gen-022'), v('gen-002')], [w('gen-067'), w('gen-068'), w('gen-071')],
  [w('food-008'), v('gp-006')], [w('food-033'), v('nl-051')], [w('food-034'), v('food-034')], [w('wtf-027'), v('wtf-025')], [w('wtf-029'), v('wtf-028')], [w('wtf-031'), v('gp-057')], [w('wtf-039'), x('fake-019')], [w('brain-010'), v('brain-010')],
];
const near = new Map<string, Set<string>>(); for (const g of APART) for (const a of g) for (const b of g) if (a !== b) near.set(a, (near.get(a) ?? new Set()).add(b));
/** Would this question spoil one of those, or be spoiled by it? */
export const spoils = (id: string, others: ReadonlySet<string>) => [...near.get(id) ?? []].some(o => others.has(o));
