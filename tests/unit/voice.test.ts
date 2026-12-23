import { existsSync, statSync } from 'node:fs'; import { describe, expect, it } from 'vitest';
import { ALL, LINES, pickLine, speech } from '../../shared/voice.js'; import { PLANS } from '../../server/deck.js'; import { MECHANIC } from '../../shared/info.js'; import { BANK } from '../../content/index.js'; import type { View } from '../../shared/types.js';
describe('the host', () => {
  it('has a recording for every line, and every line has its own file', () => { expect(new Set(ALL.map(l => l.file)).size).toBe(ALL.length); for (const l of ALL) { const f = `client/public/voice/${l.file}.mp3`; expect(existsSync(f), f).toBe(true); expect(statSync(f).size).toBeGreaterThan(5000); } });
  it('can open every act and every kind of round', () => { for (const p of Object.values(PLANS)) for (const b of p) expect(LINES[`act-${b.name}`], b.name).toBeTruthy(); for (const m of Object.keys(MECHANIC)) expect(LINES[`game-${m}`], m).toBeTruthy(); });
  it('never says a question or a sentence of an explanation', () => { const said = ALL.map(l => l.text.toLowerCase()).join(' '); for (const q of BANK) expect(said.includes(q.prompt.toLowerCase())).toBe(false); });
  it('writes and says the same line', () => { const v = { phase: 'READ', phaseId: 'p7', code: 'ABCDEF', startedAt: 0, deadline: 4000, paused: false, players: [], question: { mechanic: 'odd' } } as unknown as View; expect(speech(v)[0].line).toEqual(pickLine('game-odd', 'p7ABCDEF')); });
});
