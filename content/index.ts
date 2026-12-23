import type { Question } from '../shared/types.js';
import { PICK } from './pick.js'; import { ALMOST, ORDER } from './numbers.js'; import { FAKE, READ, WHO } from './party.js'; import { REAL, ODD } from './truefalse.js'; import { BLINK, MYSTERY } from './visual.js';
import { EXPANSION } from './expansion-dec26.js';
export const BANK: Question[] = [...PICK, ...ALMOST, ...FAKE, ...BLINK, ...REAL, ...MYSTERY, ...ORDER, ...READ, ...WHO, ...ODD, ...EXPANSION];
