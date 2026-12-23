import { existsSync } from 'node:fs'; import { describe, expect, it } from 'vitest'; import { score, TRACKS, type Track } from '../../shared/music.js'; import type { View } from '../../shared/types.js';
const at = (phase: string) => score({ phase, startedAt: 0, deadline: 10000, paused: false, players: [{ rank: 1 }, { rank: 2 }, { rank: 3 }] } as unknown as View);
describe('music', () => {
  it('has every track, with a loop that moves forward', () => { for (const t of Object.values(TRACKS) as Track[]) { expect(existsSync(`client/public/music/${t.file}.mp3`)).toBe(true); if (t.loop) expect(t.loop[1] - t.loop[0]).toBeGreaterThan(8); } });
  it('is silent under a reveal and starts the finale with the winner', () => { for (const p of ['REVEAL', 'FINAL_REVEAL', 'LOCKED', 'INTRO']) expect(at(p)).toBeNull(); expect(at('PODIUM')).toEqual({ song: 'victory', at: 4600 }); expect(at('LOBBY')?.song).toBe('lobby'); });
});
