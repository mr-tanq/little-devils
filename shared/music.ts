import { beats } from './beats';
import type { View } from './types';
/** The soundtrack: the owner's own Suno recordings, in client/public/music. A missing file is simply silence, or the old synthesised tune in the lobby. The first type the TV can play is used. */
export interface Track { file: string; types: readonly string[]; gain: number; loop?: readonly [number, number]; /** What plays when this one is over. */ then?: 'lobby' }
const both = ['ogg', 'mp3'] as const;
export const TRACKS = {
  /* The Cursed Swan */ lobby: { file: 'lobby', types: ['mp3'], gain: .62, loop: [3.83, 92.8275] },
  /* The Devil Thinks */ thinking: { file: 'thinking', types: both, gain: .62, loop: [0, 60.7] },
  /* Beautiful Little Lies */ bluff: { file: 'bluff', types: both, gain: .66, loop: [0, 59.975] },
  /* The Last Bargain */ final: { file: 'final', types: both, gain: .72, loop: [0, 46.5] },
  /* Intermission in Hell */ intermission: { file: 'intermission', types: both, gain: .8, loop: [0, 58.47] },
  /* Devil of the Night */ victory: { file: 'victory', types: both, gain: 1, then: 'lobby' },
} satisfies Record<string, Track>;
export type Song = keyof typeof TRACKS;
const SLY = ['fake', 'who', 'read'];
/** What plays now, and from which moment of the phase. A low bed while people think, nothing at all from "locked in" to the end of a reveal, and the finale once the winner has had the fanfare. */
export function score(v: View): { song: Song; at: number } | null {
  switch (v.phase) {
    case 'LOBBY': return { song: 'lobby', at: 0 }; case 'INTERMISSION': return { song: 'intermission', at: 0 }; case 'FINAL_WAGER': case 'FINAL_QUESTION': return { song: 'final', at: 0 };
    case 'DEAL': case 'POWER_SELECT': case 'ATTACK': case 'READ': case 'OBSERVE': case 'QUESTION': case 'BLUFF_WRITE': case 'BLUFF_VOTE': return { song: SLY.includes(v.question?.mechanic ?? '') ? 'bluff' : 'thinking', at: 0 };
    case 'PODIUM': return { song: 'victory', at: (beats(v).find(b => b.name === 'first')?.at ?? 0) + 2900 }; default: return null;
  }
}
/** What to have ready before its scene starts. */
export const upNext = (v: View): Song | null => v.phase === 'FINAL_REVEAL' ? 'victory' : v.phase === 'COUNTDOWN' || v.phase === 'INTRO' ? (v.block?.name === 'The Last Bargain' ? 'final' : 'thinking') : null;
