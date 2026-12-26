// Rehearsal: invented questions and pretend players, so the host can watch the whole show, with everything a real evening can bring, without seeing a real question.
import type { Extra, Mechanic, Option, Portrait, Power, Question } from '../shared/types.js';
import { shuffle, TABLE, type Card, type Offer, type Rng } from './deck.js'; import { TOPIC, type Topic } from '../shared/info.js'; import { BLUFFS, REHEARSAL } from '../content/mini/words.js'; import type { Haunting } from './mini/haunting.js'; import { doodle } from '../content/mini/doodles.js'; import { NIGHT, notes, packTap, type Lane } from '../shared/orchestra.js'; import { DRILLS } from '../content/mini/charges.js'; import type { ContestView, OrchestraView } from '../shared/mini.js';
import type { Room } from './room.js';
const o = (...t: string[]): Option[] => t.map((text, i) => ({ id: 'abcd'[i], text }));
const base = (id: string, prompt: string, explanation: string) => ({ id: `demo-${id}`, category: 'WTF' as const, difficulty: 'medium' as const, prompt, explanation, sources: [], tags: ['demo'] });
const pick = (id: string, prompt: string, options: string[], explanation: string): Question => ({ ...base(id, prompt, explanation), mechanic: 'pick', options: o(...options), correctId: 'a' });
/** Where the hats are, for the picture and for the proof. */
export const HATS = [[340, 295], [980, 295], [660, 685], [1300, 685]];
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
  { ...base('look', 'How many hats were on the shelves?', 'Invented for the rehearsal. Four hats, and no heads to go with them.'), mechanic: 'blink', options: o('4', '3', '5', '6'), correctId: 'a', assetId: 'demo-look', proof: HATS.map(([x, y]) => ({ x: (x - 100) / 16, y: (y - 100) / 9, w: 12.5, h: 22.2 })) },
  { ...base('fog', 'What is this?', 'Invented for the rehearsal. It borrowed the hat and never gave it back.'), mechanic: 'mystery', options: o('A pumpkin in a hat', 'A lamp in love', 'A shy volcano', 'A cake with opinions'), correctId: 'a', assetId: 'demo-fog', variant: 'blur' },
  { ...base('dots', 'What is this?', 'Invented for the rehearsal. Fish hate getting wet from above.'), mechanic: 'mystery', options: o('A fish with an umbrella', 'A boat with a cold', 'A bird on holiday', 'A very small circus'), correctId: 'a', assetId: 'demo-dots', variant: 'pixel' },
  { ...base('near', 'What is this?', 'Invented for the rehearsal. Queen of the kitchen since breakfast.'), mechanic: 'mystery', options: o('A teacup with a crown', 'A castle for ants', 'A bell with a secret', 'A royal bathtub'), correctId: 'a', assetId: 'demo-near', variant: 'zoom' },
  pick('fog2', 'What is a vampire’s favourite weather?', ['Suspicious fog', 'Loud sunshine', 'Polite rain', 'Indoor wind'], 'Invented for the rehearsal. Fog never asks questions.'), pick('park', 'Where do witches park?', ['On the chimney', 'In the soup', 'Two streets away', 'Behind the moon'], 'Invented for the rehearsal. The chimney is free after six.'),
  { ...base('soup', 'Ghosts must knock before walking through a wall.', 'Invented for the rehearsal. Only on Sundays, and only politely.'), mechanic: 'real', options: o('Real', 'Ridiculous'), correctId: 'a' },
  { ...base('candles', 'How many candles does the imaginary castle burn in one night?', 'Invented for the rehearsal. Somebody counts them, and nobody thanks him.'), mechanic: 'almost', answer: 120, unit: 'candles', range: [1, 400] },
  pick('bats', 'What do bats read in bed?', ['The ceiling', 'Weather reports', 'Vampire novels', 'Other people’s post'], 'Invented for the rehearsal. They have read it many times.'),
  { ...base('moon', 'The moon is switched off on Mondays to save electricity.', 'Invented for the rehearsal. Nobody ever notices on a cloudy Monday.'), mechanic: 'real', options: o('Real', 'Ridiculous'), correctId: 'a' },
  { ...base('who2', 'Who would adopt a dragon and call it a cat?', ''), mechanic: 'who' },
];
/** The show: every kind of round, in all the acts of a Classic game, and what the six pretend players do in each. They are numbered 0 to 5, and number 2 wears the character the host has private words for. `go` is who answers, quickest first: + right, - wrong, >n believes the lie of n or votes for n. */
interface Scene { id: string; block: number; go: string; play?: [number, Power, number?][] }
const SHOW: Scene[] = [
  { id: 'toast', block: 0, go: '2+ 0- 3+ 1- 4+ 5+', play: [[0, 'ice', 5], [1, 'smoke', 5], [3, 'voodoo', 5], [4, 'wobble', 0]] },
  { id: 'sock', block: 0, go: '3- 1+ 2+ 5+ 4- 0-', play: [[0, 'thief', 1], [1, 'mirror'], [4, 'double']] },
  { id: 'odd', block: 0, go: '2+ 3+ 1+ 4+ 0- 5-', play: [[3, 'thief', 1], [4, 'luck'], [5, 'wobble', 0]] },
  { id: 'stairs', block: 1, go: '3+ 1+ 2- 0- 4- 5-', play: [[2, 'smoke', 0], [0, 'smoke', 2], [4, 'ice', 1]] },
  { id: 'fog2', block: 1, go: '0+ 2+ 1- 3- 5- 4-', play: [[0, 'double'], [1, 'ice', 2], [5, 'voodoo', 3]] },
  { id: 'order', block: 2, go: '1- 4+ 0- 2- 3- 5-', play: [[1, 'mirror'], [3, 'ice', 1], [5, 'wobble', 4]] },
  { id: 'soup', block: 2, go: '5- 0- 3- 1- 4- 2-', play: [[2, 'thief', 4], [0, 'wobble', 5]] },
  { id: 'fake', block: 3, go: '0>2 4+ 1>2 3>2 2+ 5>0', play: [[1, 'voodoo', 4], [5, 'ice', 3], [3, 'wobble', 0]] },
  { id: 'read', block: 3, go: '0- 1- 2- 3- 4- 5-' },
  { id: 'look', block: 4, go: '4+ 0+ 2+ 1- 5- 3-', play: [[5, 'double'], [0, 'voodoo', 3], [1, 'smoke', 3]] },
  { id: 'fog', block: 4, go: '0- 2+ 1- 4- 5- 3-', play: [[2, 'mirror'], [3, 'voodoo', 2], [4, 'thief', 0]] },
  { id: 'dots', block: 4, go: '1+ 0+ 3+ 2- 4- 5-', play: [[3, 'luck'], [5, 'ice', 0], [1, 'thief', 4]] },
  { id: 'near', block: 4, go: '2+ 5+ 3+ 0- 1- 4-', play: [[1, 'luck'], [4, 'smoke', 5], [0, 'wobble', 1]] },
  { id: 'who', block: 5, go: '0>1 2>1 3>1 1>1 4>1 5>1' }, { id: 'who2', block: 5, go: '0>3 3>0 1>3 2>0 4>3 5>0' },
  { id: 'bats', block: 6, go: '3+ 0- 5+ 2- 4+ 1-', play: [[3, 'ice', 2], [1, 'double']] },
  { id: 'moon', block: 6, go: '1+ 4+ 0- 3- 2+ 5-', play: [[1, 'thief', 3], [4, 'mirror']] },
  { id: 'candles', block: 6, go: '5+ 0- 2- 3- 4- 1-', play: [[0, 'mirror'], [4, 'wobble', 0]] },
  { id: 'park', block: 6, go: '5+ 2+ 3+ 0+ 4+ 1+', play: [[5, 'double'], [2, 'ice', 0], [4, 'thief', 0], [1, 'wobble', 0]] },
  { id: 'final', block: 7, go: '5+ 2+ 0- 1- 3+ 4-' },
];
export const demoDeck = (): Card[] => SHOW.map(({ id, block }) => ({ q: DEMO.find(q => q.id === `demo-${id}`)!, block }));
/** Whatever the room votes for, the rehearsal asks the same four. */
export const demoOffer = (rng: Rng): Offer => new Map(shuffle(Object.keys(TOPIC) as Topic[], rng).slice(0, TABLE).map(t => [t, SHOW.filter(s => s.block === 6).map(s => DEMO.find(q => q.id === `demo-${s.id}`)!)]));
/** What this act needs number n to hold. Number 2 is armed in the first act and never uses it. */
const cards = (n: number, block: number): Power[] => [...new Set([...SHOW.filter(s => s.block === block).flatMap(s => (s.play ?? []).filter(p => p[0] === n).map(p => p[1])), ...(!block && n === 2 ? ['ice', 'double'] as Power[] : [])])];
const LIES = ['smelling of cheese', 'whispering gossip', 'eating small hats', 'fainting in the wind', 'dancing on roofs', 'stealing spoons'];
type Later = (f: () => void, ms: number) => unknown;
/** Six pretend players who take a believable moment to answer. Real phones may join them in the lobby. When the show starts they put on the secret characters nobody else wears, so the host sees and hears everything a real evening can bring. */
export function addBots(room: Room, speed = 1, secret?: { list: Portrait[]; extra?: Extra[] } | null, later: Later = (f, ms) => setTimeout(f, ms).unref()) {
  const bots = ['Turnip', 'Pickle', 'Noodle', 'Waffle', 'Biscuit', 'Sprout'].map((n, i) => { const id = (room.join(n, { creature: i, color: [1, 4, 3, 2, 6, 0][i] }) as unknown as { playerId: string }).playerId; room.act(id, 'ready', {}); return id; });
  if (room.rehearsal) { room.rehearsal.hand = (id, block) => bots.includes(id) ? cards(bots.indexOf(id), block) : []; room.rehearsal.before = () => {
    if (!secret) return; room.openRoster(secret.list, secret.extra); const all = [...room.players.values()], worn = (c: Portrait) => all.some(p => p.avatar.secret === c.id || p.name.toLowerCase() === c.name.toLowerCase()); const star = secret.extra?.[0]?.id, free = secret.list.filter(c => !worn(c)); const wear = (b: string, c?: Portrait) => { const p = room.players.get(b); if (!p || !c || p.avatar.secret) return; free.splice(free.indexOf(c), 1); p.avatar = { ...p.avatar, secret: c.id }; p.name = c.name; };
    wear(bots[2], free.find(c => c.id === star)); for (const b of bots) if (b !== bots[2]) wear(b, free.find(c => c.id !== star)); }; }
  /** A pretend musician. Plays what has gone by since the last look, a little early or late, and sometimes something else. */
  const band = (b: string, i: number, id: string) => { let from = -Infinity, n = 0; const [aim, spread] = [[.97, 45], [.86, 70], [.72, 90], [.6, 110], [.93, 60], [.42, 120]][i]; const go = () => { if (room.phaseId !== id || !room.players.has(b)) return; const m = room.view('player', b).mini as OrchestraView; if (!room.paused) { const at = (room as unknown as { mini: { song(): number } }).mini.song(), out: string[] = []; for (const x of notes(NIGHT, m.parts![b], m.until)) if (x.at > from && x.at <= at) { const wild = m.step === 'play' && x.at > 15800 && x.at < 19500, sure = wild ? aim * .35 : aim, dice = Math.random(); if (dice < sure) out.push(packTap(n++, { at: x.at + (Math.random() + Math.random() - 1) * spread, lane: x.lane })); else if (dice < sure + (1 - sure) * .45) out.push(packTap(n++, { at: x.at, lane: ((x.lane + 1) % 3) as Lane })); } from = at; if (out.length) room.act(b, 'taps', { phaseId: id, value: out.slice(0, 20) }); } later(go, 330 / speed); }; go(); };
  let last = ''; const any = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  return () => {
    if (room.phase === 'PODIUM') { const ids = room.view('tv').again!.ids; if (ids.some(i => !bots.includes(i))) for (const b of bots) if (!ids.includes(b) && room.players.has(b)) queueMicrotask(() => { if (room.phase === 'PODIUM') room.act(b, 'again', {}); }); }
    if (room.phaseId === last) return; const id = last = room.phaseId;
    if (room.phase === 'LOBBY') { for (const b of bots) if (room.players.has(b)) queueMicrotask(() => room.act(b, 'ready', {})); return; }
    if (room.phase === 'MINI') { /* they know only what their own phone shows them */ const step = room.view('tv').mini!.step; bots.forEach((b, i) => { const go = () => {
      if (room.phaseId !== id || !room.players.has(b)) return; if (room.paused) { later(go, 700); return; } const m = room.view('player', b).mini!, act = (t: string, x: { value?: unknown; target?: string } = {}) => room.act(b, t, { phaseId: id, ...x });
      /* whoever would climb the most has the best of luck, so the host also sees a comeback */ const climber = (who: string[]) => { const all = [...room.players.values()].filter(p => who.includes(p.id)), climb = (p: { score: number }) => all.filter(o => o.score > p.score && o.score < p.score + 10).length; return [...all].sort((x, y) => climb(y) - climb(x))[0]?.id; };
      if (m.id === 'orchestra') { if (step === 'tune') act('tuned'); if ((step === 'drill' || step === 'play') && m.parts?.[b]) /* one good, one late, one who hits anything, and halfway through they all fall apart together */ band(b, i, id); } if (step === 'ready') act('ready'); if (m.id === 'alibi' || m.id === 'drawing') { if (step === 'write' && m.mine) if (m.id === 'drawing') act('draw', { value: doodle(Math.random) }); else act('excuse', { value: DRILLS.find(d => d.text.en === m.charge)?.excuses[i] ?? 'I plead the fifth cocktail.' }); if (step === 'vote' && m.mine) { const l = m.cards!.filter(c => c.id !== m.mine!.own); const poor = climber(m.who), pity = poor && poor !== b ? (room.view('player', poor).mini as ContestView).mine?.own : undefined; if (l.length) act('vote', { target: pity ? pity : any(l).id }); } return; } if (m.id === 'haunted') { /* they notice some of it */ if (step === 'search' && m.mine) { const { changes, place } = (room as unknown as { mini: { h: Haunting } }).mini.h, luck = climber(m.who) === b, picks = changes.filter(() => luck || Math.random() < [.4, .3, .5, .2, .35, .4][i]).map(c => any(c.slots)); if (i % 2 && !luck) picks.push(any(place.slots).id); act('lock', { value: [...new Set(picks)] }); } return; } if (m.id !== 'impostor') return; if (step === 'clue' && m.mine) act('clue', { value: m.mine.word ? REHEARSAL.find(w => w.text.en === m.mine!.word)!.hints[i] : BLUFFS[i] });
      if (step === 'vote' && m.mine) { const others = m.who.filter(x => x !== b), odd = m.clues!.find(c => c.id !== b && c.text && BLUFFS.includes(c.text)); act('vote', { target: odd && Math.random() < .55 ? odd.id : any(others) }); } };
      later(go, ({ ready: 2600, clue: 4000, write: 5000, search: 7000, vote: 2500 }[step as string] ?? 1000) / speed + i * 900 / speed + Math.random() * 1200 / speed); }); return; }
    if (room.phase === 'CHOICE') { /* two subjects are level, so the host sees fate decide, unless a real vote settles it */ const t = room.view('tv').choice!.topics; bots.forEach((b, i) => { const go = () => { if (room.phaseId !== id || !room.players.has(b)) return; if (room.paused) { later(go, 700); return; } room.act(b, 'choose', { phaseId: id, value: t[[0, 1, 0, 1, 2, 3][i]] }); }; later(go, (2200 + i * 900 + Math.random() * 900) / speed); }); return; }
    if (!['POWER_SELECT', 'QUESTION', 'BLUFF_WRITE', 'BLUFF_VOTE', 'FINAL_WAGER', 'FINAL_QUESTION'].includes(room.phase)) return; const scene = SHOW.find(s => room.card === `demo-${s.id}`), order = scene?.go.split(' ') ?? [];
    /* a dizzy one catches the bell first */ if (room.phase === 'QUESTION' || room.phase === 'BLUFF_VOTE') later(() => { if (room.phaseId === id) for (const b of bots) if (room.view('player', b).me?.effects?.some(e => e.power === 'wobble')) for (let n = 0; n < 6; n++) room.act(b, 'steady', { phaseId: id }); }, 900 / speed);
    bots.forEach((b, i) => { const turn = order.findIndex(x => +x[0] === i), mine = order[turn]; const go = () => {
      if (room.phaseId !== id || !room.players.has(b)) return; if (room.paused) { later(go, 700); return; }
      const v = room.view('player', b), me = v.me!, q = v.question; const act = (t: string, x: { value?: unknown; power?: Power; target?: string } = {}) => room.act(b, t, { phaseId: id, ...x });
      if (room.phase === 'POWER_SELECT') { const p = scene?.play?.find(x => x[0] === i); if (!p || !act('power', { power: p[1], target: p[2] === undefined ? undefined : bots[p[2]] }).ok) act('pass'); return; }
      if (room.phase === 'BLUFF_WRITE') { act('fake', { value: LIES[i] }); return; } if (room.phase === 'FINAL_WAGER') { act('wager', { value: Math.floor((me.maxWager ?? 0) * [1, .5, .8, .3, 0, 1][i]) }); return; }
      if (me.effects?.some(e => e.power === 'ice' || e.power === 'smoke')) { later(() => { for (let n = 0; n < 10; n++) { act('iceBreak'); act('wipe'); } }, 900 / speed); later(go, 3600 / speed); return; }
      const m = q!.mechanic as Mechanic, right = room.rehearsalAnswer(), ok = mine?.[1] === '+', to = mine?.[1] === '>' ? +mine[2] : -1; const opts = (q!.options ?? []).filter(x => x.id !== me.ownOptionId && !me.gone?.includes(x.id)), wrong = opts.filter(x => x.id !== right);
      act('answer', { value: m === 'almost' ? ok ? right : (right as number) + (i % 2 ? 9 : -11) - 3 * i : m === 'order' ? ok ? right : [...right as string[]].reverse() : m === 'who' ? room.players.has(bots[to]) ? bots[to] : any(v.players).id : m === 'read' ? opts[i < 4 ? 0 : i - 3].id : to >= 0 ? (opts.find(x => x.text === LIES[to]) ?? any(opts)).id : ok ? right : any(wrong.length ? wrong : opts).id });
    }; const wait = room.phase === 'POWER_SELECT' ? 900 + i * 450 + Math.random() * 900 : 1700 + Math.max(0, turn) * 750 + Math.random() * 400; later(go, wait / speed); });
  };
}
