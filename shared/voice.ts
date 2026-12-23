import { beats } from './beats';
import type { View } from './types';
/** Everything the host says. Each line is a recording in client/public/voice, made by scripts/voice.py. No question, answer or player name is ever spoken. */
export const LINES: Record<string, string[]> = {
  hello: ["Well, well, well... look who showed up. Phones out, darlings. Let's ruin some friendships.", "Oh, you're all here. Wonderful. I was hoping for witnesses."],
  'act-Warm-Up Act': ["Right then! Let's start gently. A few easy ones, just so you feel clever. Enjoy that feeling... it's leaving soon."],
  'act-Two Flags, One Feud': ["Oh, I've been waiting for this. Greece! Poland! And the country you all moved to, and never stopped complaining about."],
  'act-Greece vs Poland': ["Ooh, now it gets personal. Greece... against Poland! One sofa. Two very proud nations. Please, do start something."],
  'act-The Odd Drawer': ["You know that drawer in the kitchen? Batteries, string, one mysterious key? Yes. I've made a whole round out of it."],
  'act-Party Lab': ["Now, look at the person next to you. Lovely face, isn't it? Don't believe a single word it says."],
  'act-Dutch Life & World': ["So! You live in the Netherlands. You've got the bike, you've got the raincoat... but do you actually know anything?"],
  'act-How Dutch Are You?': ["You pay the taxes. You eat the cheese. You've said lekker, and you meant it. Come on, then. Prove it."],
  'act-Smoke & Mirrors': ["Careful now. In this one, your own eyes are going to lie to you. Honestly? I'm a little bit proud of them."],
  'act-Generation Clash': ["Oh, this one hurts. Somebody in this room is about to feel very, very old. And I can't wait to see who."],
  'act-The Last Bargain': ["And here we are. One last question. Bet a little... bet it all... I don't mind. Either way, I'm having a lovely evening."],
  power: ["So... anyone feeling evil?", "Go on. Be horrible. I won't tell.", "Ooh, now would be a lovely time to ruin a friendship.", "Do it. You know they'd do it to you."],
  deal: ["Time for the Devil's Draw! Three cards each. Do something terrible with them.", "Fresh cards, fresh grudges. No peeking at your neighbour!", "Ah, the cursed deck. Take three... and trust nobody."],
  'strike-one': ["Peace was never an option.", "Ooh! That was personal.", "Oh, that's nasty. I love it."],
  'strike-two': ["Double trouble!", "Two against one? Lovely manners."],
  'strike-many': ["Public enemy!", "Well... somebody's popular."],
  'strike-all': ["Everybody hates you!", "All of them? Darling, what did you do?"],
  'strike-back': ["Return to sender!", "Oh, that's coming straight back."],
  'strike-quiet': ["Somebody's up to something.", "Ooh, feeling lucky, are we?"],
  'strike-none': ["How disappointingly civilized.", "Nothing? You're all so... polite."],
  'game-pick': ["Four answers. One's right. Off you go!", "Come on, come on, pick one!", "Oh, this one's easy. Well... for me."],
  'game-real': ["Real... or complete rubbish?", "Is it true? Or did I make it up in the bath?", "Now, would I lie to you?"],
  'game-odd': ["Three of these belong together. One really doesn't.", "Find the odd one out. No, no... on the screen."],
  'game-almost': ["Just guess a number! Closest one wins.", "You don't have to be right. Just less wrong than them."],
  'game-order': ["Put these in order. Unlike, you know... your life.", "Four things, one right order. How hard can it be?"],
  'game-fake': ["Time to lie! Make me proud.", "Ooh, my favourite. Write me a beautiful lie."],
  'game-blink': ["Eyes on the screen... and don't you dare blink.", "Look closely. No, closer. It won't stay long."],
  'game-mystery': ["What on earth is that? Quick, somebody be brave!", "Something's hiding in there. Go on, name it."],
  'game-read': ["Don't think. Just... think like them.", "Oh dear. What would this lot say?"],
  'game-who': ["Vote in secret... regret it in public.", "Ooh, somebody's about to be judged."],
  all: ["Everyone? Everyone got it? Hmm. Suspicious.", "Oh, look at you! A whole room of clever little devils.", "All of you? Ugh. Who invited the experts?"],
  none: ["Nobody? Not... not one of you?", "Oh, that went beautifully wrong.", "Oh, my darlings. I've seen furniture do better."],
  some: ["Hmm! That was a suspiciously good guess.", "So much confidence. So little reason.", "Oh, some of you actually studied!", "Interesting. Wrong... but interesting.", "Ooh, that silence was loud.", "Half genius, half furniture. I'll take it."],
  fake: ["See? Trust nobody.", "Oh, you're such good liars! I'm touched.", "Wait, wait... you believed that?"],
  who: ["Ha! No further questions.", "Well... the room has spoken.", "Oh, that's awkward. Lovely."],
  read: ["Aww, a hive mind. A tiny one.", "You know each other far too well. It's creepy."],
  final: ["And that, my darlings, is why we don't gamble.", "Ooh, greed looks good on some of you!"],
  lobby: ["Bring snacks. And an alibi.", "Sit, sit! It only gets worse.", "I'm not judging you. I'm just... taking notes."],
  board: ["Nobody look at the bottom. Oh... you looked.", "Have some water. Plot something.", "The night is young! You're not, but the night is.", "Ooh, look at that. Somebody's getting cocky."],
  hush: ["And the winner is..."], podium: ["Take a bow, you terrible, wonderful creature!", "All hail the biggest devil in the room!"],
};
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const slug = (k: string) => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
export interface Line { file: string; text: string }
export const pickLine = (k: string, seed: string): Line | null => { const a = LINES[k]; if (!a) return null; const i = hash(seed) % a.length; return { file: `${slug(k)}-${i + 1}`, text: a[i] }; };
export const ALL: Line[] = Object.entries(LINES).flatMap(([k, a]) => a.map((text, i) => ({ file: `${slug(k)}-${i + 1}`, text })));
/** How a round went, for the host's remark. */
export function verdict(v: View): string {
  const r = v.reveal, q = v.question; if (!r || !q) return 'some'; if (v.phase === 'FINAL_REVEAL') return 'final'; if (q.mechanic === 'fake' || q.mechanic === 'who' || q.mechanic === 'read') return q.mechanic;
  const rights = Object.entries(r.answers ?? {}).filter(([id, a]) => a.correct || q.mechanic === 'almost' && r.points[id] >= 8 || q.mechanic === 'order' && r.points[id] > 0).length; return rights === v.players.length ? 'all' : rights ? 'some' : 'none';
}
/** What kind of trouble the attack scene is. The words on the TV and the host's line come from the same place. */
export function strike(v: Pick<View, 'attacks' | 'casts' | 'players'>): string {
  const a = v.attacks ?? []; if (!a.length) return v.casts?.length ? 'strike-quiet' : 'strike-none'; const on: Record<string, number> = {}; for (const x of a) on[x.target] = (on[x.target] ?? 0) + 1; const top = Math.max(...Object.values(on));
  if (a.some(x => x.reflected)) return 'strike-back'; return top >= 3 && top >= Math.min(5, v.players.length - 1) ? 'strike-all' : top >= 3 ? 'strike-many' : top === 2 ? 'strike-two' : 'strike-one';
}
/** What the host says in this phase, and when. */
export function speech(v: View): { at: number; line: Line }[] {
  const seed = v.phaseId + v.code, b = beats(v), t = (n: string) => b.find(x => x.name === n)?.at ?? 0; const one = (k: string, at: number) => { const line = pickLine(k, seed); return line ? [{ at, line }] : []; };
  switch (v.phase) {
    case 'COUNTDOWN': return one('hello', 100); case 'INTRO': return one(`act-${v.block?.name}`, 900); case 'POWER_SELECT': return one(v.question?.mechanic === 'fake' ? 'power' : `game-${v.question?.mechanic}`, 200);
    case 'DEAL': return one('deal', 150); case 'ATTACK': return one(strike(v), Math.max(150, t(v.attacks?.some(a => a.reflected) ? 'back' : 'hit') + 250));
    case 'READ': return one(`game-${v.question?.mechanic}`, 250);
    case 'REVEAL': case 'FINAL_REVEAL': return one(verdict(v), t('points') + 500); case 'INTERMISSION': return one('board', t('shift') + 500);
    case 'PODIUM': return [...one('hush', 150), ...one('podium', t('first') + 2300)]; default: return [];
  }
}
