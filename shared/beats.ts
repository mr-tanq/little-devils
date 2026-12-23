import type { Power, View } from './types';
/** The show. Every scene of a phase is worked out from the server's clock, so a pause, a refresh or a late screen lands on the right one. */
export type Beat = { name: string; at: number };
export type CueName = 'intro' | 'question' | 'lock' | 'reveal' | 'right' | 'wrong' | 'mild' | 'tick' | 'board' | 'final' | 'podium' | 'double' | 'lie' | 'truth' | 'settle' | 'earned' | Power;
type Seen = Pick<View, 'phase' | 'startedAt' | 'deadline' | 'paused' | 'pausedLeft' | 'question' | 'reveal' | 'players' | 'attacks'>;
export const elapsed = (v: Pick<View, 'startedAt' | 'deadline' | 'paused' | 'pausedLeft'>, now: number) => Math.max(0, v.paused && v.deadline ? v.deadline - v.startedAt - (v.pausedLeft ?? 0) : now - v.startedAt);
/** Shares of the phase: when the verdict falls, and when the points and the explanation come. */
const SHARE = { pick: [.17, .36], odd: [.17, .36], real: [.17, .36], blink: [.2, .42], mystery: [.14, .36], almost: [.22, .42], order: [.12, .4], read: [.17, .38], who: [.2, .42], fake: [.6, .72], final: [.2, .42] } as const;
export function beats(v: Seen): Beat[] {
  const total = v.deadline ? v.deadline - v.startedAt : 0; const at = (name: string, share: number): Beat => ({ name, at: Math.round(total * share) });
  switch (v.phase) {
    case 'REVEAL': case 'FINAL_REVEAL': {
      const m = v.phase === 'FINAL_REVEAL' ? 'final' : v.question?.mechanic ?? 'pick'; const [verdict, points] = SHARE[m]; const lies = v.reveal?.fakes?.filter(f => !f.truth).length ?? 0;
      return [at('build', 0), ...Array.from({ length: lies }, (_, i) => at(`lie${i + 1}`, .03 + i * .54 / lies)), at('verdict', verdict), at('points', points)];
    }
    case 'INTRO': return [at('dark', 0), at('name', .12), at('cast', .28), at('doubt', .42), at('tease', .64), at('leave', .84)];
    case 'INTERMISSION': return [at('before', 0), at('move', .11), at('gifts', .24)];
    case 'PODIUM': { const has = (r: number) => v.players.some(p => p.rank === r); let t = 500; const out: Beat[] = [{ name: 'hush', at: 0 }]; for (const [r, n] of [[3, 'third'], [2, 'second'], [1, 'first']] as const) if (has(r)) { out.push({ name: n, at: t += r === 1 ? 1700 : 1200 }); } out.push({ name: 'rest', at: t + 2200 }); return out; }
    default: return [{ name: 'on', at: 0 }];
  }
}
export const beatAt = (b: Beat[], ms: number) => { let i = 0; while (i + 1 < b.length && b[i + 1].at <= ms) i++; return i; };
/** Which sound belongs to which moment. */
export function cues(v: Seen): { at: number; cue: CueName }[] {
  const b = beats(v), t = (n: string) => b.find(x => x.name === n)?.at ?? 0, r = v.reveal;
  switch (v.phase) {
    case 'INTRO': return [{ at: 0, cue: 'intro' }]; case 'LOCKED': return [{ at: 0, cue: 'lock' }]; case 'FINAL_WAGER': return [{ at: 0, cue: 'final' }];
    case 'QUESTION': case 'BLUFF_WRITE': case 'BLUFF_VOTE': case 'FINAL_QUESTION': return [{ at: 0, cue: 'question' }];
    case 'READ': return (v.attacks ?? []).slice(0, 5).map((a, i) => ({ at: 250 + i * 500, cue: a.reflected ? 'mirror' : a.power }));
    case 'REVEAL': case 'FINAL_REVEAL': { const m = v.question?.mechanic; const good = Object.values(r?.deltas ?? {}).some(d => d > 0);
      return [...(m === 'fake' ? b.filter(x => x.name.startsWith('lie')).map(x => ({ at: x.at, cue: 'lie' as const })) : [{ at: 0, cue: 'reveal' as const }]), { at: t('verdict'), cue: m === 'fake' ? 'truth' : m === 'who' || m === 'read' ? 'mild' : good ? 'right' : 'wrong' }, ...(good ? [{ at: t('points') + 60, cue: 'settle' as const }] : []), ...(r?.doubles?.length ? [{ at: t('points') + 100, cue: 'double' as const }] : []), ...(r?.thefts?.length ? [{ at: t('points') + 600, cue: 'thief' as const }] : [])]; }
    case 'INTERMISSION': return [{ at: t('move'), cue: 'board' }, ...(r?.earned?.length ? [{ at: t('gifts'), cue: 'earned' as const }] : [])];
    case 'PODIUM': return b.filter(x => ['third', 'second', 'first'].includes(x.name)).map(x => ({ at: x.at, cue: x.name === 'first' ? 'podium' : 'lock' }));
    default: return [];
  }
}
