import type { Question } from '../shared/types.js';
import { PICK } from './pick.js'; import { ALMOST, ORDER } from './numbers.js'; import { FAKE, READ, WHO } from './party.js'; import { REAL, ODD } from './truefalse.js'; import { BLINK_UPGRADE, MYSTERY_UPGRADE } from './visual-upgrade.js';
import { CHOICE } from './choice.js'; import { EXPANSION } from './expansion-dec26.js'; import { REPLAY_I } from './replay-expansion-i.js'; import { REPLAY_II } from './replay-expansion-ii.js'; import { REPLAY_III } from './replay-expansion-iii.js'; import { applyQuestionQuality } from './question-quality.js';
// The first picture rounds (visual.ts) are not dealt any more. Their files stay for the art tools.
export const BANK: Question[] = applyQuestionQuality([...PICK, ...ALMOST, ...FAKE, ...BLINK_UPGRADE, ...REAL, ...MYSTERY_UPGRADE, ...ORDER, ...READ, ...WHO, ...ODD, ...EXPANSION, ...CHOICE, ...REPLAY_II, ...REPLAY_III, ...REPLAY_I]);
