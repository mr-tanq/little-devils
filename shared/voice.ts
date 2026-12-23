import { beats } from './beats';
import type { View } from './types';
/** Everything the host says. Each line is a recording in client/public/voice, made by scripts/voice.py. No question, answer or player name is ever spoken. */
export const LINES: Record<string, string[]> = {
  hello: ['Good evening, little devils. Phones up. Morals down.', 'Welcome back, you beautiful troublemakers. Shall we?'],
  'act-Warm-Up Act': ['Act one. The warm-up. Easy questions, for easy targets. Enjoy the confidence. It will not last.'],
  'act-Two Flags, One Feud': ['Greece. Poland. And the country you all complain about. Tonight, history will be made. Probably incorrectly.'],
  'act-Greece vs Poland': ['Greece, versus Poland. Two proud nations. One very small sofa. Try not to start anything... that I would not enjoy.'],
  'act-The Odd Drawer': ['Every house has a drawer full of nonsense. Tonight, I have opened mine. Mind your fingers.'],
  'act-Party Lab': ['Welcome to the party lab. Here, lying is not only allowed. It is encouraged. Look at the person next to you. Do not trust them.'],
  'act-Dutch Life & World': ['You live in the Netherlands. You own a bicycle. But do you know anything? Let us find out. Together. And in public.'],
  'act-How Dutch Are You?': ['You live here. You pay taxes here. You have eaten cheese at breakfast. Now, prove it.'],
  'act-Smoke & Mirrors': ['Smoke, and mirrors. Trust your eyes. Or do not. I would not. They have let you down before.'],
  'act-Generation Clash': ['Old souls against young thumbs. Somebody here is about to feel ancient. It might be you.'],
  'act-The Last Bargain': ['And so, we come to the last bargain. One question. Bet what you dare. I will be here... to collect.'],
  power: ['Anyone feeling evil?', 'Powers, anyone? No pressure. Some pressure.', 'Now would be a lovely time to ruin a friendship.', 'Go on. They would do it to you.'],
  attack: ['Ooh. That was personal.', 'And you call each other friends.', 'Delightful. Absolutely delightful.', 'I saw that. Everybody saw that.'],
  'game-pick': ['Four answers. One of them is right.', 'Pick one. Quickly, if you please.', 'This one is easy. For me.'],
  'game-real': ['Real? Or ridiculous?', 'Fact, or pure nonsense?', 'Would I lie to you?'],
  'game-odd': ['Three belong together. One does not.', 'Find the odd one out. No, not in this room.'],
  'game-almost': ['Guess the number. Closest wins.', 'You do not have to be right. Just less wrong.'],
  'game-order': ['Put these in order. Unlike your life.', 'Four things. One right order.'],
  'game-fake': ['Time to lie. Make me proud.', 'Write me a beautiful lie.'],
  'game-blink': ['Eyes on the screen. Do not blink.', 'Look closely. It will not stay.'],
  'game-mystery': ['What is it? Be early. Be brave.', 'Something is hiding. Name it.'],
  'game-read': ['Do not think. Think like them.', 'What would this lot say?'],
  'game-who': ['Vote in secret. Regret in public.', 'Somebody is about to be judged.'],
  all: ['Everyone was right. Suspicious.', 'A whole room of clever devils.', 'Who invited the experts?'],
  none: ['Nobody. Not one of you.', 'Well, that went beautifully wrong.', 'I have seen furniture do better.'],
  some: ['A suspiciously good guess.', 'Confidence. Dangerous.', 'Some of you studied.', 'Interesting. Wrong, but interesting.', 'That silence was loud.', 'Half genius. Half furniture.'],
  fake: ['Trust nobody here.', 'Such natural liars.', 'You believed that?'],
  who: ['No further questions.', 'The room has spoken.', 'Awkward. Lovely.'],
  read: ['A hive mind. A small one.', 'You all know each other too well.'],
  final: ['And that is why we do not gamble.', 'Greed looked good on some of you.'],
  lobby: ['Bring snacks. And alibis.', 'Sit down. It only gets worse.', 'I judge silently. Mostly.'],
  board: ['Nobody look at the bottom.', 'Drink some water. Plot something.', 'The night is young. You are not.', 'Look at that. Somebody is winning.'],
  hush: ['And the winner is...'], podium: ['Take a bow, you terrible, wonderful creature.', 'Long live the devil in chief.'],
};
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const slug = (k: string) => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
export interface Line { file: string; text: string }
export const pickLine = (k: string, seed: string): Line | null => { const a = LINES[k]; if (!a) return null; const i = hash(seed) % a.length; return { file: `${slug(k)}-${i + 1}`, text: a[i] }; };
export const ALL: Line[] = Object.entries(LINES).flatMap(([k, a]) => a.map((text, i) => ({ file: `${slug(k)}-${i + 1}`, text })));
/** How a round went, for the host's remark. */
export function verdict(v: View): string {
  const r = v.reveal, q = v.question; if (!r || !q) return 'some'; if (v.phase === 'FINAL_REVEAL') return 'final'; if (q.mechanic === 'fake' || q.mechanic === 'who' || q.mechanic === 'read') return q.mechanic;
  const rights = Object.entries(r.answers ?? {}).filter(([id, a]) => a.correct || q.mechanic === 'almost' && r.deltas[id] >= 500 || q.mechanic === 'order' && r.deltas[id] > 0).length; return rights === v.players.length ? 'all' : rights ? 'some' : 'none';
}
/** What the host says in this phase, and when. */
export function speech(v: View): { at: number; line: Line }[] {
  const seed = v.phaseId + v.code, b = beats(v), t = (n: string) => b.find(x => x.name === n)?.at ?? 0; const one = (k: string, at: number) => { const line = pickLine(k, seed); return line ? [{ at, line }] : []; };
  switch (v.phase) {
    case 'COUNTDOWN': return one('hello', 100); case 'INTRO': return one(`act-${v.block?.name}`, 900); case 'POWER_SELECT': return one('power', 200);
    case 'READ': return v.attacks?.length ? one('attack', 500 + Math.min(4, v.attacks.length) * 500) : one(`game-${v.question?.mechanic}`, 250);
    case 'REVEAL': case 'FINAL_REVEAL': return one(verdict(v), t('points') + 500); case 'INTERMISSION': return one('board', t('gifts') + 500);
    case 'PODIUM': return [...one('hush', 150), ...one('podium', t('first') + 2300)]; default: return [];
  }
}
