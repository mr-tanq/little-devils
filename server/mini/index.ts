// Every mini-game there is. A new one needs a line here, its texts in shared/mini.ts and its screens in client/src/mini.
import type { MiniId } from '../../shared/mini.js'; import type { MiniGame, Table } from './game.js'; import type { Shelf } from '../memory.js';
import { Impostor } from './impostor.js'; import { REHEARSAL, WORDS } from '../../content/mini/words.js';
import { Alibi } from './alibi.js'; import { CHARGES, DRILLS } from '../../content/mini/charges.js';
import { Sneak } from './sneak.js'; import { Lift } from './lift.js'; import { Candle } from './candle.js'; import { Kitchen } from './kitchen.js'; import { Pillow } from './pillow.js'; import { Derby } from './derby.js';
import { Haunted } from './haunted.js'; import { Orchestra } from './orchestra.js';
import { Drawing } from './drawing.js'; import { PRACTICE, PROMPTS } from '../../content/mini/prompts.js';
/** `used` is what this host has already been shown of a game's content, tonight or before. */
export const GAMES: Record<MiniId, (t: Table, used: Shelf, rehearsal: boolean) => MiniGame> = {
  impostor: (t, used, r) => new Impostor(t, r ? REHEARSAL : WORDS, used),
  drawing: (t, used, r) => new Drawing(t, r ? PRACTICE : PROMPTS, used),
  orchestra: t => new Orchestra(t),
  sneak: t => new Sneak(t),
  lift: t => new Lift(t),
  candle: t => new Candle(t),
  kitchen: t => new Kitchen(t),
  pillow: t => new Pillow(t),
  derby: t => new Derby(t),
  haunted: (t, used) => new Haunted(t, used),
  alibi: (t, used, r) => new Alibi(t, r ? DRILLS : CHARGES, used),
};
/** With fewer people than this a show leaves the mini-games out. */
export const FEWEST = 3;
