// Rehearsal: invented questions and pretend players, so a host can watch the whole show without seeing a real question.
import type { Mechanic, Option, Power, Question } from '../shared/types.js';
import { POWER, WORKS } from '../shared/info.js';
import { type Card } from './deck.js';
import type { Room } from './room.js';
const o = (...t: string[]): Option[] => t.map((text, i) => ({ id: 'abcd'[i], text }));
const base = (id: string, prompt: string, explanation: string) => ({ id: `demo-${id}`, category: 'WTF' as const, difficulty: 'medium' as const, prompt, explanation, sources: [], tags: ['demo'] });
const pick = (id: string, prompt: string, options: string[], explanation: string): Question => ({ ...base(id, prompt, explanation), mechanic: 'pick', options: o(...options), correctId: 'a' });
/** Nothing here is true, and nothing here is in the real game. */
export const DEMO: Question[] = [
  pick('toast', 'What do little devils spread on their toast?', ['Marmalade of regret', 'Plain butter', 'Warm gravel', 'Somebody else’s jam'], 'Invented for the rehearsal. Regret keeps for years in a cool cupboard.'),
  { ...base('sock', 'Every lost sock is kept in a museum under the stairs.', 'Invented for the rehearsal. The gift shop sells single gloves.'), mechanic: 'real', options: o('Real', 'Ridiculous'), correctId: 'a' },
  { ...base('odd', 'Which one was never invited to the goblin wedding?', 'Invented for the rehearsal. The teapot talks too much.'), mechanic: 'odd', options: o('The teapot', 'The broom', 'The candle', 'The left boot'), correctId: 'a' },
  { ...base('stairs', 'How many steps lead down to the imaginary wine cellar?', 'Invented for the rehearsal. The last nine are only there for drama.'), mechanic: 'almost', answer: 66, unit: 'steps', range: [1, 200] },
  { ...base('order', 'Put a ghost’s morning in order.', 'Invented for the rehearsal. Coffee always comes last, and falls through.'), mechanic: 'order', items: o('Wake up at midnight', 'Rattle one chain', 'Walk through a wall', 'Spill the coffee'), correctOrder: ['a', 'b', 'c', 'd'], ends: ['First', 'Last'] },
  { ...base('read', 'A dragon rings the doorbell. What does this group do?', ''), mechanic: 'read', options: o('Offer it soup', 'Hide the marshmallows', 'Ask for a lift', 'Pretend to be out') },
  { ...base('who', 'Who would lose an argument with a garden gnome?', ''), mechanic: 'who' },
  { ...base('fake', 'The first haunted umbrella was famous for ____.', 'Invented for the rehearsal. It only rained inside.'), mechanic: 'fake', truth: 'opening doors', stock: ['singing at lunch', 'hating Tuesdays', 'biting postmen', 'growing a moustache', 'predicting soup', 'chasing pigeons'] },
  pick('final', 'What is the devil’s least favourite chore?', ['Folding capes', 'Polishing horns', 'Watering the fire', 'Feeding the hats'], 'Invented for the rehearsal. The corners never line up.'),
  pick('spare1', 'What is a vampire’s favourite weather?', ['Suspicious fog', 'Loud sunshine', 'Polite rain', 'Indoor wind'], 'Invented for the rehearsal.'), pick('spare2', 'Where do witches park?', ['On the chimney', 'In the soup', 'Two streets away', 'Behind the moon'], 'Invented for the rehearsal.'),
];
const BLOCK: [string, number][] = [['toast', 0], ['sock', 0], ['odd', 0], ['stairs', 1], ['order', 1], ['read', 2], ['fake', 3], ['who', 4], ['final', 5]];
export const demoDeck = (): Card[] => BLOCK.map(([id, block]) => ({ q: DEMO.find(q => q.id === `demo-${id}`)!, block }));
const LIES = ['smelling of cheese', 'whispering gossip', 'eating small hats', 'fainting in the wind', 'dancing on roofs', 'stealing spoons'];
/** Six pretend players who take a believable moment to answer. Real phones may join them in the lobby. */
export function addBots(room: Room, speed = 1) {
  const bots = ['Turnip', 'Pickle', 'Noodle', 'Waffle', 'Biscuit', 'Sprout'].map((n, i) => { const id = (room.join(n, { creature: i, color: [1, 4, 3, 2, 6, 0][i] }) as unknown as { playerId: string }).playerId; room.act(id, 'ready', {}); return id; });
  let last = '', prey = ''; const any = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  return () => {
    if (room.phase === 'PODIUM') { const ids = room.view('tv').again!.ids; if (ids.some(i => !bots.includes(i))) for (const b of bots) if (!ids.includes(b) && room.players.has(b)) queueMicrotask(() => { if (room.phase === 'PODIUM') room.act(b, 'again', {}); }); }
    if (room.phaseId === last) return; const id = last = room.phaseId;
    if (room.phase === 'LOBBY') { for (const b of bots) if (room.players.has(b)) queueMicrotask(() => room.act(b, 'ready', {})); return; }
    if (room.phase === 'POWER_SELECT') prey = any([...room.players.keys()]); if (!['POWER_SELECT', 'QUESTION', 'BLUFF_WRITE', 'BLUFF_VOTE', 'FINAL_WAGER', 'FINAL_QUESTION'].includes(room.phase)) return;
    bots.forEach((b, i) => { const go = () => {
      if (room.phaseId !== id || !room.players.has(b)) return; if (room.paused) { setTimeout(go, 700).unref(); return; }
      const v = room.view('player', b), me = v.me!, q = v.question; const act = (t: string, x: { value?: unknown; power?: Power; target?: string } = {}) => room.act(b, t, { phaseId: id, ...x });
      if (room.phase === 'POWER_SELECT') { /* often enough they gang up on the same poor soul */ const p = any(me.inventory.filter(x => WORKS[q!.mechanic].includes(x))); const ts = (me.targets ?? []).filter(x => x.ok), t = Math.random() < .5 ? ts.find(x => x.id === prey) ?? any(ts) : any(ts); if (!p || Math.random() < .35 || !act('power', { power: p, target: POWER[p].attack ? t?.id : undefined }).ok) act('pass'); return; }
      if (room.phase === 'BLUFF_WRITE') { act('fake', { value: LIES[i] }); return; } if (room.phase === 'FINAL_WAGER') { act('wager', { value: Math.floor((me.maxWager ?? 0) * Math.random()) }); return; }
      const m = q!.mechanic as Mechanic; const right = room.rehearsalAnswer(); const opts = (q!.options ?? []).filter(x => x.id !== me.ownOptionId && !me.gone?.includes(x.id)); if (me.effects?.some(e => e.power === 'ice' || e.power === 'smoke')) { setTimeout(() => { for (let n = 0; n < 10; n++) act('iceBreak'); act('wipe'); }, 900 / speed).unref(); setTimeout(go, 3600 / speed).unref(); return; }
      act('answer', { value: m === 'almost' ? 40 + Math.floor(Math.random() * 60) : m === 'order' ? (Math.random() < .4 ? right : [...opts].sort(() => Math.random() - .5).map(x => x.id)) : m === 'who' ? any(v.players).id : right && Math.random() < .5 ? right : any(opts).id });
    }; const wait = room.phase === 'POWER_SELECT' ? 900 + i * 450 + Math.random() * 1200 : 1500 + i * 700 + Math.random() * 2500; setTimeout(go, wait / speed).unref(); });
  };
}
