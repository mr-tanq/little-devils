import { beats } from './beats'; import { BREAK, LAST } from './info';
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
/** The Last Bargain has its own track, from its curtain to the winner. */
const last = (v: View) => v.phase.startsWith('FINAL') || v.block?.name === LAST;
/** The break keeps the lounge tune of the interval, so it feels like one. */
const resting = (v: View) => v.block?.name === BREAK;
export interface Step { at: number; song: Song; /** How far the music steps forward: 1 is the full bed. */ level: number }
/** The score of a phase: which track plays and how strongly, from which moment. There is always music. It leans back under words and results, and holds its breath for well under a second just before a verdict. */
export function score(v: View): Step[] {
  const bed: Song = last(v) ? 'final' : resting(v) ? 'intermission' : SLY.includes(v.question?.mechanic ?? '') ? 'bluff' : 'thinking'; const b = beats(v), t = (n: string) => b.find(x => x.name === n)?.at ?? 0; const on = (level: number, song: Song = bed, at = 0): Step => ({ at, song, level });
  if (v.phase === 'MINI') { /* people have to hear each other, so the music steps right back while they argue */ const s = v.mini?.step; if (s === 'tune' || s === 'drill' || s === 'play') /* only what the band plays is heard; see perform in client/src/sound.ts */ return [on(0, 'bluff')]; if (v.mini?.id === 'orchestra' && s === 'reveal') return [on(.35, 'final'), on(.75, 'final', t('pay'))]; if (s === 'reveal' && ['sneak', 'lift', 'candle', 'kitchen', 'pillow', 'derby'].includes(v.mini?.id ?? '')) return [on(.35, 'final'), on(.85, 'final', t('score'))]; if (s === 'crash' || s === 'boom') return [on(.1, 'bluff'), on(.5, 'bluff', 1800)]; if (s === 'talk') return [on(.6, 'bluff'), on(.3, 'bluff', 4500)]; if (s === 'gallery') return [on(.45, 'bluff')]; if (s === 'reveal') { const d = t(v.mini!.id === 'alibi' || v.mini!.id === 'drawing' ? 'winner' : v.mini!.id === 'haunted' ? 'score' : 'devil'); return [on(.5, 'final'), on(.15, 'final', Math.max(0, d - 700)), on(.8, 'final', d + 150)]; } return [on(({ title: .8, tutorial: .5, ready: .6, role: .5, clue: .9, vote: .9, charge: .4, write: .8, parade: .45, door: .5, look: .5, dark: .08, search: .85, line: .4, sneak: .85, drop: .6, choose: .9, leave: .8, trip: .8, light: .5, burn: .95, /* they have to hear each other shout */ cook: .45, apron: .6, swap: .8, taste: .25, aim: .8, fight: .6, stable: .5, bet: .8, run: .95, accuse: .5 } as Record<string, number>)[s ?? ''] ?? .7, 'bluff')]; }
  switch (v.phase) {
    case 'LOBBY': return [on(1, 'lobby')]; case 'OPENING': return [on(1, 'lobby')];
    case 'INTRO': if (v.plan?.beats) return [on(.55), on(1, bed, t('name'))]; return [on(.6), on(.85, bed, t('name'))]; /* the recap: a step back while a story is told, up again for the table, and before the last act the final track creeps in */ case 'INTERMISSION': { const x = v.plan?.recap; if (!x) return [on(1, 'intermission')]; const s = t('stake'); return [on(.8, 'intermission'), on(1, 'intermission', t('before')), ...(x.award ? [on(.8, 'intermission', t('award'))] : []), ...(x.stake ? [on(.45, 'final', s), on(.7, 'final', s + 1600), on(.9, 'final', s + 3200)] : [])]; }
    /* the vote is read out: the music holds its breath before the winner */ case 'CHOSEN': return [on(.6, 'bluff'), on(.15, 'bluff', Math.max(0, t('winner') - 650)), on(.9, 'thinking', t('winner') + 100)];
    case 'ATTACK': return [on(.6), on(.9, bed, v.plan?.steps ? t('h0') : t(v.attacks?.length ? 'hit' : 'after'))];
    case 'LOCKED': return [on(.75)];
    case 'REVEAL': case 'FINAL_REVEAL': { const verdict = t('verdict'), hush = Math.max(0, verdict - 650); return [on(.7), on(.2, bed, hush), on(.75, bed, verdict + 60), on(.95, bed, t('points') + 900)]; }
    /* the bet: it creeps closer while everybody hesitates */
    case 'FINAL_WAGER': { const len = v.deadline ? v.deadline - v.startedAt : 0; return [on(.7), on(.85, bed, Math.round(len * .35)), on(1, bed, Math.round(len * .7))]; }
    case 'PODIUM': { const first = t('first'); return [on(.6, 'final'), on(.2, 'final', Math.max(0, first - 600)), on(.55, 'final', first + 150), on(1, 'victory', first + 2700)]; }
    default: return [on(1)];
  }
}
/** The step that counts at this moment of the phase. */
export const stepAt = (s: Step[], ms: number) => { let i = 0; while (i + 1 < s.length && s[i + 1].at <= ms) i++; return i; };
/** What to have ready before its scene starts. */
export const upNext = (v: View): Song | null => v.phase === 'FINAL_REVEAL' || v.phase === 'PODIUM' ? 'victory' : v.phase === 'OPENING' ? 'thinking' : resting(v) && ['QUESTION', 'LOCKED', 'REVEAL'].includes(v.phase) ? 'final' : null;
