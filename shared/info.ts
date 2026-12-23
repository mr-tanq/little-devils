import type { Category, Mechanic, Power } from './types.js';
export const CATEGORY: Record<Category, string> = { GP: 'Greece vs Poland', NL: 'How Dutch Are You?', WORLD: 'Around the World', GEN: 'Generation Clash', POP: 'Pop Culture', FOOD: 'Food & Drinks', WTF: 'WTF Facts', BRAIN: 'Brain Games', SOCIAL: 'The Usual Suspects' };
export const MECHANIC: Record<Mechanic, { name: string; how: string }> = {
  pick: { name: 'Pick It', how: 'Four options. Be right, be quick.' },
  almost: { name: 'Almost Right', how: 'Guess the number. The closest guess wins.' },
  fake: { name: 'Fake It', how: 'Write a convincing lie, then find the truth.' },
  blink: { name: 'Blink & Miss It', how: 'Study the picture. It will not stay.' },
  real: { name: 'Real or Ridiculous?', how: 'Is it a fact or pure nonsense?' },
  mystery: { name: 'Mystery Reveal', how: 'Name it early for more points. You get one guess.' },
  order: { name: 'Put It in Order', how: 'Sort all four, then lock it in.' },
  read: { name: 'Read the Room', how: 'Pick what you think most of the group will pick.' },
  who: { name: 'Who’s Most Likely?', how: 'Vote in secret. Yourself included. No points, only consequences.' },
  odd: { name: 'Odd One Out', how: 'Three belong together. Find the one that does not.' },
};
export const POWER: Record<Power, { name: string; how: string; attack: boolean }> = {
  ice: { name: 'Ice', how: 'Freeze someone’s answers for up to 5 seconds.', attack: true },
  wobble: { name: 'Wobble', how: 'Make someone’s answers sway for 5 seconds.', attack: true },
  thief: { name: 'Thief', how: 'Answer correctly to steal up to 200 points.', attack: true },
  mirror: { name: 'Mirror', how: 'Bounce one attack back on this question.', attack: false },
  double: { name: 'Double or Nothing', how: 'Double your points, or lose up to 300.', attack: false },
};
export const SHAPES = ['Imp', 'Brick', 'Bat', 'Toadstool', 'Ghoul', 'Egg', 'Cat', 'Candle', 'Moon', 'Spike'];
export const COLORS = ['#e2432e', '#ffc247', '#7ed3a6', '#9a7be0', '#ff94a4', '#5b8def', '#f4822f', '#f7ebd3', '#b6d94c', '#4fc3d0'];
