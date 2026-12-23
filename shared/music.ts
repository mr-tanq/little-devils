import { beats } from './beats';
import type { View } from './types';
/** The music. Files live in client/public/music and are cut by scripts/music.py. A missing file is simply silence, or the old synthesised tune in the lobby. */
export interface Track { file: string; gain: number; loop?: [number, number] }
export const TRACKS = {
  lobby: { file: 'lobby', gain: .62, loop: [3.83, 92.8275] }, interval: { file: 'interval', gain: .42, loop: [0.49, 11.2765] }, final: { file: 'final', gain: .34, loop: [0.36, 17.5299] }, victory: { file: 'victory', gain: .7 },
} satisfies Record<string, Track>;
export type Song = keyof typeof TRACKS;
/** What plays now, and from which moment of the phase. Questions stay quiet so people can talk, and a reveal is never covered. */
export function score(v: View): { song: Song; at: number } | null {
  switch (v.phase) { case 'LOBBY': return { song: 'lobby', at: 0 }; case 'INTERMISSION': return { song: 'interval', at: 0 }; case 'FINAL_WAGER': case 'FINAL_QUESTION': return { song: 'final', at: 0 }; case 'PODIUM': return { song: 'victory', at: beats(v).find(b => b.name === 'first')?.at ?? 0 }; default: return null; }
}
