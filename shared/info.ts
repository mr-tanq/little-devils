import type { Category, Mechanic, Power } from './types.js';
export const CATEGORY: Record<Category, string> = { GP: 'Greece vs Poland', NL: 'How Dutch Are You?', WORLD: 'Around the World', GEN: 'Generation Clash', POP: 'Pop Culture', FOOD: 'Food & Drinks', WTF: 'WTF Facts', BRAIN: 'Brain Games', SOCIAL: 'The Usual Suspects' };
/** The breather before the last act: secret votes only, no points and no powers. */
export const BREAK = 'Intermission in Hell', LAST = 'The Last Bargain', CHOICE = 'The Devil’s Choice';
/** What the room can vote for in The Devil's Choice. Six of them are on the table each time. */
export const TOPIC = { music: 'Music', screen: 'Movies & TV', sport: 'Football & Sports', retro: '90s & 00s', gaming: 'Gaming', dark: 'Dark & Strange', travel: 'Travel & Culture', science: 'Science & Nature' };
export type Topic = keyof typeof TOPIC;
export const MECHANIC: Record<Mechanic, { name: string; how: string }> = {
  pick: { name: 'Pick It', how: 'Four options. The first right answer gets 10, the next 8, then 6…' },
  almost: { name: 'Almost Right', how: 'Guess the number. The closest gets 10 points, an exact hit 15.' },
  fake: { name: 'Fake It', how: 'Write a convincing lie. Two points for each victim, five for finding the truth.' },
  blink: { name: 'Blink & Miss It', how: 'Study the picture. It will not stay.' },
  real: { name: 'Real or Ridiculous?', how: 'Is it a fact or pure nonsense?' },
  mystery: { name: 'Mystery Reveal', how: 'Be the first to name it. You get one guess.' },
  order: { name: 'Put It in Order', how: 'Two points for each one in its place, two more for all four.' },
  read: { name: 'Read the Room', how: 'Pick what most of the group will pick. Five points if you are right.' },
  who: { name: 'Who’s Most Likely?', how: 'Vote in secret. Yourself included. No points, only consequences.' },
  odd: { name: 'Odd One Out', how: 'Three belong together. Find the one that does not.' },
};
export type Kind = 'attack' | 'defence' | 'self';
export const POWER: Record<Power, { name: string; /** A few words, for the card itself. */ short: string; how: string; attack: boolean; kind: Kind }> = {
  ice: { name: 'Freeze', short: 'They must smash the ice', how: 'Ice over a rival. They must smash it, or wait until it melts.', attack: true, kind: 'attack' },
  wobble: { name: 'Wobble', short: 'Their head spins', how: 'Make a rival dizzy. They must catch the bell before they can answer.', attack: true, kind: 'attack' },
  smoke: { name: 'Smoke Screen', short: 'Hides their answers', how: 'Hide a rival’s answers in thick smoke until they beat it away.', attack: true, kind: 'attack' },
  thief: { name: 'Thief', short: 'Be right, steal 2 points', how: 'Answer right and steal up to 2 points from a rival.', attack: true, kind: 'attack' },
  mirror: { name: 'Mirror', short: 'Sends every attack back', how: 'Send back every attack on you this question.', attack: false, kind: 'defence' },
  double: { name: 'Double or Nothing', short: 'Right: double. Wrong: lose 3', how: 'Right: double points. Wrong: lose up to 3.', attack: false, kind: 'self' },
  luck: { name: 'Devil’s Luck', short: 'Burns 2 wrong answers', how: 'Burn two wrong answers.', attack: false, kind: 'self' },
  voodoo: { name: 'Voodoo Curse', short: 'Their answers trade places', how: 'A rival’s answers keep trading places for 4 seconds. They can still catch one.', attack: true, kind: 'attack' },
};
const ALL: readonly Power[] = ['ice', 'wobble', 'smoke', 'thief', 'mirror', 'double', 'luck', 'voodoo'];
/** Which powers make sense in which round. Two answers cannot be halved or usefully shuffled; numbers and orders have no plain right or wrong for a thief or a dare; the secret votes are left alone. In Fake It the powers come after the writing, for the vote. */
export const WORKS: Record<Mechanic, readonly Power[]> = {
  pick: ALL, odd: ALL, blink: ALL, mystery: ALL, real: ['ice', 'wobble', 'smoke', 'thief', 'mirror', 'double'],
  almost: ['ice', 'wobble', 'smoke', 'mirror'], order: ['ice', 'wobble', 'smoke', 'mirror'], fake: ['ice', 'wobble', 'smoke', 'mirror', 'voodoo'], read: [], who: [],
};
/** The coloured disc behind each creature. */
export const COLORS = [
  { name: 'Lime', hex: '#C9EF78' }, { name: 'Coral', hex: '#F47B6B' }, { name: 'Lilac', hex: '#AD96E5' }, { name: 'Amber', hex: '#E4BA6D' }, { name: 'Teal', hex: '#6FBFB4' },
  { name: 'Rose', hex: '#E08BAF' }, { name: 'Sky', hex: '#83B4E0' }, { name: 'Bone', hex: '#F3E7D2' }, { name: 'Rust', hex: '#C4693F' }, { name: 'Moss', hex: '#7F9A56' },
];
