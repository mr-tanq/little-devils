import type { Mechanic, Power, View } from './types';
/** The show. Every scene of a phase is worked out from the server's clock, so a pause, a refresh or a late screen lands on the right one. */
export type Beat = { name: string; at: number };
export type CueName = 'intro' | 'question' | 'lock' | 'reveal' | 'right' | 'wrong' | 'mild' | 'tick' | 'board' | 'final' | 'podium' | 'double' | 'lie' | 'truth' | 'settle' | 'earned' | 'deal' | 'shuffle' | 'count' | 'exact' | Power;
type Seen = Pick<View, 'phase' | 'startedAt' | 'deadline' | 'paused' | 'pausedLeft' | 'question' | 'reveal' | 'players' | 'attacks' | 'casts' | 'plan' | 'mini'> & { deal?: number };
export const elapsed = (v: Pick<View, 'startedAt' | 'deadline' | 'paused' | 'pausedLeft'>, now: number) => Math.max(0, v.paused && v.deadline ? v.deadline - v.startedAt - (v.pausedLeft ?? 0) : now - v.startedAt);
/** Shares of the phase: when the verdict falls, and when the points and the explanation come. */
const SHARE = { pick: [.17, .36], odd: [.17, .36], real: [.17, .36], blink: [.2, .42], mystery: [.14, .36], almost: [.22, .42], order: [.12, .4], read: [.17, .38], who: [.4, .58], fake: [.6, .72], final: [.27, .48] } as const;
/** An exact number is paid in three steps: the ten, the bonus, the sum. Milliseconds after the points. */
export const EXACT = { bonus: 1500, total: 3000 };
/** When the points come in a reveal, as a part of the phase. */
export const pointsAt = (m: Mechanic | 'final') => SHARE[m][1];
/** The votes in the order they are read out. Made from the count alone, so it says nothing about who voted. The favourite gets the last one. */
export const ballots = (counts: Record<string, number> = {}) => { const l = Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)); return Array.from({ length: Math.max(0, ...l.map(x => x[1])) }, (_, r) => l.filter(x => x[1] > r).map(x => x[0])).flat(); };
/** How often the light jumps when fate settles a tie, and where it is on jump number i: always on the winner at the end. */
export const LAPS = 17; export const lap = <T>(tied: T[], winner: T, i: number) => tied[(((tied.indexOf(winner) - (LAPS - 1 - i)) % tied.length) + tied.length) % tied.length];
export function beats(v: Seen): Beat[] {
  if (v.plan?.beats) return v.plan.beats; const total = v.deadline ? v.deadline - v.startedAt : 0; const at = (name: string, share: number): Beat => ({ name, at: Math.round(total * share) });
  switch (v.phase) {
    case 'REVEAL': case 'FINAL_REVEAL': {
      const m = v.phase === 'FINAL_REVEAL' ? 'final' : v.question?.mechanic ?? 'pick'; const [verdict, points] = SHARE[m]; const lies = v.reveal?.fakes?.filter(f => !f.truth).length ?? 0;
      return [at('build', 0), ...Array.from({ length: lies }, (_, i) => at(`lie${i + 1}`, .03 + i * .54 / lies)), ...(m === 'who' ? ballots(v.reveal?.counts).map((_, i, a) => at(`b${i + 1}`, .07 + i * .28 / a.length)) : []), at('verdict', verdict), at('points', points), ...(v.reveal?.exact?.length ? [{ name: 'bonus', at: at('', points).at + EXACT.bonus }, { name: 'total', at: at('', points).at + EXACT.total }] : [])];
    }
    case 'INTRO': return [at('dark', 0), at('name', .12), at('cast', .28), at('doubt', .42), at('tease', .64), at('leave', .84)];
    case 'DEAL': return [at('shuffle', 0), at('deal', .24), ...['one', 'two', 'three'].slice(0, v.deal ?? 3).map((n, i) => at(n, .46 + i * .1))];
    /* the attack scene: a held breath, everything flies at once, it lands, and a mirror sends its share back */
    case 'ATTACK': return v.attacks?.some(a => a.reflected) ? [at('charge', 0), at('fly', .14), at('hit', .29), at('back', .44), at('return', .59), at('after', .66)] : v.attacks?.length ? [at('charge', 0), at('fly', .17), at('hit', .35), at('after', .45)] : [at('charge', 0), at('after', .22)];
    case 'INTERMISSION': return [at('before', 0), at('move', .11), at('shift', .24)];
    case 'PODIUM': { const has = (r: number) => v.players.some(p => p.rank === r); let t = 500; const out: Beat[] = [{ name: 'hush', at: 0 }]; for (const [r, n] of [[3, 'third'], [2, 'second'], [1, 'first']] as const) if (has(r)) { out.push({ name: n, at: t += r === 1 ? 1700 : 1200 }); } out.push({ name: 'rest', at: t + 2200 }); return out; }
    default: return [{ name: 'on', at: 0 }];
  }
}
export const beatAt = (b: Beat[], ms: number) => { let i = 0; while (i + 1 < b.length && b[i + 1].at <= ms) i++; return i; };
/** The sound of a moment in the recap. A moment about a power uses the sound of that power. */
const RECALL: Record<string, CueName> = { 'fast-right': 'right', 'fast-wrong': 'wrong', streak: 'earned', cold: 'wrong', only: 'right', order: 'right', exact: 'exact', bluff: 'lie', mirror: 'mirror', feud: 'voodoo' };
/** Which sound belongs to which moment. */
export function cues(v: Seen): { at: number; cue: CueName }[] {
  if ((v.mini?.id === 'alibi' || v.mini?.id === 'drawing') && v.phase === 'MINI') { const l = beats(v), r = v.mini.result, one = (cue: CueName) => [{ at: 0, cue }]; switch (v.mini.step) {
    case 'title': return one('intro'); case 'tutorial': return l.map(x => ({ at: x.at, cue: 'deal' as const })); case 'charge': return [{ at: 0, cue: 'lock' }, ...l.filter(x => x.name === 'read').map(x => ({ at: x.at, cue: 'reveal' as const }))]; case 'write': case 'vote': return one('question'); case 'gallery': return l.length ? l.filter(x => x.name !== 'hush').map(x => ({ at: x.at, cue: x.name === 'all' ? 'reveal' as const : 'deal' as const })) : one('reveal'); case 'void': return one('mild');
    case 'parade': return l.filter(x => x.name !== 'hush').map(x => ({ at: x.at, cue: 'deal' as const }));
    case 'reveal': return l.flatMap((x): { at: number; cue: CueName }[] => x.name === 'hush' ? [] : [{ at: x.at, cue: /^b\d/.test(x.name) ? 'count' : x.name === 'names' ? 'deal' : x.name === 'winner' ? r?.winners.length ? 'truth' : 'mild' : 'earned' }]).filter(x => x.cue !== 'earned' || !!r?.winners.length); default: return []; } }
  if (v.mini?.id === 'orchestra' && v.phase === 'MINI') { const l = beats(v), r = v.mini.result, one = (cue: CueName) => [{ at: 0, cue }]; switch (v.mini.step) { case 'title': return one('intro'); case 'tutorial': return l.map(x => ({ at: x.at, cue: 'deal' as const })); case 'void': return one('mild'); case 'reveal': return l.flatMap((x): { at: number; cue: CueName }[] => x.name === 'band' ? [{ at: x.at, cue: 'reveal' }] : x.name === 'best' ? [{ at: x.at, cue: 'truth' }] : x.name === 'pay' && r?.mood ? [{ at: x.at, cue: 'earned' }] : []); /* nothing may sound over the song */ default: return []; } }
  if (v.mini?.id === 'haunted' && v.phase === 'MINI') { const l = beats(v), r = v.mini.result, one = (cue: CueName) => [{ at: 0, cue }]; switch (v.mini.step) { case 'title': return one('intro'); case 'tutorial': return l.map(x => ({ at: x.at, cue: x.name === 't2' ? 'smoke' as const : 'deal' as const })); case 'door': return one('lock'); case 'look': return one('reveal'); case 'dark': return one('smoke'); case 'search': return one('question'); case 'void': return one('mild'); case 'reveal': return l.flatMap((x): { at: number; cue: CueName }[] => x.name === 'all' ? [{ at: x.at, cue: 'truth' }] : x.name === 'score' ? [{ at: x.at, cue: r?.winners.length ? 'earned' : 'mild' }] : /^(old|new)/.test(x.name) ? [{ at: x.at, cue: 'count' }] : []); default: return []; } }
  if (v.phase === 'MINI') { const s = v.mini?.step, l = beats(v), out = v.mini?.id === 'impostor' ? v.mini.result : undefined; return s === 'title' ? [{ at: 0, cue: 'intro' }] : s === 'tutorial' ? l.map(x => ({ at: x.at, cue: 'deal' as const })) : s === 'role' ? [{ at: 0, cue: 'shuffle' }] : s === 'clue' || s === 'vote' ? [{ at: 0, cue: 'question' }] : s === 'talk' ? [{ at: 0, cue: 'reveal' }] : s === 'void' ? [{ at: 0, cue: 'mild' }] : s === 'reveal' ? l.flatMap((x): { at: number; cue: CueName }[] => /^b\d/.test(x.name) ? [{ at: x.at, cue: 'count' }] : x.name === 'top' ? [{ at: x.at, cue: 'lock' }] : x.name === 'who' ? [{ at: x.at, cue: 'deal' }] : x.name === 'devil' ? [{ at: x.at, cue: out?.caught ? 'truth' : 'lie' }] : x.name === 'word' ? [{ at: x.at, cue: 'deal' }] : x.name === 'winners' ? [{ at: x.at, cue: 'earned' }] : []) : []; }
  const b = beats(v), t = (n: string) => b.find(x => x.name === n)?.at ?? 0, r = v.reveal;
  if (v.phase === 'OPENING') return b.flatMap((x): { at: number; cue: CueName }[] => x.name === 'curtain' ? [{ at: x.at, cue: 'intro' }] : /^p\d/.test(x.name) ? [{ at: x.at, cue: 'deal' }] : x.name === 'logo' ? [{ at: x.at, cue: 'final' }] : []);
  if (v.phase === 'ATTACK' && v.plan?.steps) return v.plan.steps.flatMap((s, i) => [{ at: t(`s${i}`), cue: 'deal' as const }, { at: t(`h${i}`), cue: s.reflected ? 'mirror' as const : s.power }, ...(s.reflected ? [{ at: t(`r${i}`), cue: s.power }] : [])]);
  switch (v.phase) {
    case 'CHOICE': return [{ at: 0, cue: 'question' }]; case 'CHOSEN': return b.flatMap((x): { at: number; cue: CueName }[] => x.name === 'hush' ? [{ at: 0, cue: 'lock' }] : /^b\d/.test(x.name) ? [{ at: x.at, cue: 'count' }] : x.name === 'tie' ? [{ at: x.at, cue: 'mild' }] : x.name === 'winner' ? [{ at: x.at, cue: 'truth' }] : [{ at: x.at, cue: 'tick' }]);
    case 'INTRO': return v.plan?.beats ? [{ at: 0, cue: 'lock' }, { at: t('name'), cue: 'final' }] : [{ at: 0, cue: 'intro' }]; case 'LOCKED': return [{ at: 0, cue: 'lock' }]; case 'FINAL_WAGER': return [{ at: 0, cue: 'final' }];
    case 'QUESTION': case 'BLUFF_WRITE': case 'BLUFF_VOTE': case 'FINAL_QUESTION': return [{ at: 0, cue: 'question' }];
    case 'DEAL': return [{ at: 0, cue: 'shuffle' }, { at: t('deal'), cue: 'deal' }, ...b.slice(2).map(x => ({ at: x.at, cue: 'deal' as const })), { at: b[b.length - 1].at + 250, cue: 'earned' }];
    /* one sound for each kind of power, however many play it */
    case 'ATTACK': { const kinds = (l: { power: Power }[]) => [...new Set(l.map(x => x.power))]; const hits = v.attacks ?? []; return [...kinds((v.casts ?? []).filter(c => c.power !== 'mirror')).map((cue, i) => ({ at: t('charge') + 250 + i * 160, cue })), ...kinds(hits.filter(a => !a.reflected)).map((cue, i) => ({ at: t('hit') + i * 130, cue })), ...(hits.some(a => a.reflected) ? [{ at: t('hit'), cue: 'mirror' as const }, ...kinds(hits.filter(a => a.reflected)).map((cue, i) => ({ at: t('return') + i * 130, cue }))] : [])]; }
    case 'REVEAL': case 'FINAL_REVEAL': { const m = v.question?.mechanic; const good = Object.values(r?.points ?? {}).some(d => d > 0);
      return [...(m === 'fake' ? b.filter(x => x.name.startsWith('lie')).map(x => ({ at: x.at, cue: 'lie' as const })) : m === 'who' ? b.filter(x => /^b\d/.test(x.name)).map(x => ({ at: x.at, cue: 'count' as const })) : [{ at: 0, cue: 'reveal' as const }]), { at: t('verdict'), cue: m === 'fake' || m === 'who' ? 'truth' : m === 'read' ? 'mild' : r?.exact?.length ? 'exact' : good ? 'right' : 'wrong' }, ...(good ? [{ at: t('points') + 60, cue: 'settle' as const }] : []), ...(r?.exact?.length ? [{ at: t('bonus'), cue: 'earned' as const }, { at: t('total'), cue: 'settle' as const }] : []), ...(r?.doubles?.length ? [{ at: t('points') + 100, cue: 'double' as const }] : []), ...(r?.thefts?.length ? [{ at: t('points') + 600, cue: 'thief' as const }] : [])]; }
    case 'INTERMISSION': { const x = v.plan?.recap; if (!x) return [{ at: t('move'), cue: 'board' }]; return b.flatMap((y): { at: number; cue: CueName }[] => { const m = /^m\d/.test(y.name) ? x.items[+y.name[1]] : undefined; if (m) return [{ at: y.at, cue: 'deal' }, { at: y.at + 450, cue: RECALL[m.kind] ?? m.power ?? 'truth' }]; switch (y.name) { case 'title': return [{ at: 0, cue: 'reveal' }]; case 'move': return [{ at: y.at, cue: 'board' }]; case 'shift': return [{ at: y.at + 700, cue: 'settle' }]; case 'call': return x.call?.tone ? [{ at: y.at, cue: 'earned' }] : []; case 'award': return [{ at: y.at, cue: 'shuffle' }, { at: y.at + 500, cue: 'truth' }]; case 'stake': return [{ at: y.at, cue: 'lock' }]; default: return []; } }); }
    case 'PODIUM': return b.filter(x => ['third', 'second', 'first'].includes(x.name)).map(x => ({ at: x.at, cue: x.name === 'first' ? 'podium' : 'lock' }));
    default: return [];
  }
}
