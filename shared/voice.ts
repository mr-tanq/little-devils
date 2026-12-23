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
  'act-The Devil’s Break': ["Before the final battle, let's take a little break. No points. No powers. Just questionable opinions about your friends."],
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
  /* ---- the master of mischief: the opening, who is who, and remarks about what really happened ---- */
  open: ["Ladies and gentlemen... welcome to my little theatre.", "Tonight, a few unfortunate souls have volunteered for your entertainment.", "Allow me to introduce our delightful little devils.", "I do hope you were friends when you arrived.", "Good friends. Bad intentions. Let the games begin."],
  'does-ice': ["Has put a little frost on..."], 'does-wobble': ["Has rearranged the senses of..."], 'does-smoke': ["Has clouded the judgement of..."], 'does-thief': ["Has sticky fingers for..."], 'does-voodoo': ["Is pulling the strings of..."], 'does-mirror': ["Is sending that right back."], 'does-double': ["Is feeling dangerously confident."], 'does-luck': ["Has made a little arrangement with fate."],
  'fast-wrong': ["Fast fingers. Questionable judgement.", "All that confidence. Absolutely wasted.", "Speed is clearly not your only problem."],
  'first-right': ["Disturbingly intelligent.", "Oh, you're going to be trouble.", "Someone came prepared. How inconvenient."],
  'late-right': ["Fashionably late, but correct.", "We almost started without you.", "A dramatic entrance, followed by an actual answer."],
  'only-right': ["Apparently, somebody was listening.", "One little genius among all this chaos.", "Well, at least somebody knows something."],
  'only-wrong': ["A bold commitment to being different.", "Everyone else managed it. Fascinating.", "Swimming against the tide of common sense."],
  'no-answer': ["We're playing today, you know.", "A moment of silence for the missing answer.", "Taking the mysterious approach, I see."],
  'hot-streak': ["Somebody's becoming a problem.", "You're making the others nervous.", "Success looks suspiciously good on you."],
  'cold-streak': ["Consistency. I respect that.", "At least you're committed to the theme.", "A remarkable dedication to the wrong answer."],
  'new-leader': ["Well, well... a new favourite.", "The throne has changed hands.", "Careful. There are enemies at the top."],
  comeback: ["Back from the dead!", "From the depths of humiliation. How inspiring.", "Rumours of your defeat were greatly exaggerated."],
  revenge: ["Ah, revenge. I was wondering when that would happen.", "The plot thickens.", "Nothing quite like returning a favour."],
  rivalry: ["I'm beginning to suspect a personal history.", "A beautiful little rivalry.", "Should I leave you two alone?"],
  karma: ["Instant karma. Delicious.", "A little lesson in consequences.", "Well, that backfired beautifully."],
  theft: ["Friendship is temporary. Points are forever.", "A little redistribution of wealth.", "What wonderfully sticky fingers."],
  'double-lost': ["Greed. My favourite personality flaw.", "A magnificent financial disaster.", "Ambition without accuracy. Tragic."],
  'luck-wasted': ["Even divine intervention couldn't help.", "I practically gave you the answer.", "Apparently, fifty-fifty was still too ambitious."],
  'great-lie': ["A natural-born liar. Wonderful.", "Remind me never to trust you.", "That was a beautiful piece of nonsense."],
  'bad-lie': ["Nobody believed you. Not even me.", "The acting needs work.", "A charming little failure of deception."],
  wager: ["One last decision. How much do you trust yourself?", "Everything you've earned. Everything you could lose.", "The devil always enjoys a bargain."],
  'bet-won': ["Fortune favours the foolishly confident.", "A risk worth taking, apparently.", "Well played. Annoyingly well played."],
  'bet-lost': ["Easy come. Easy go.", "The devil collects his debts.", "A spectacular final act of optimism."],
  /* ---- the Devil's Break: only about the count everybody can see, never about who voted for whom ---- */
  'vote-all': ["Unanimous! Darling, you have a reputation.", "Every single vote. You must be so proud."],
  'vote-most': ["The people have spoken. And they were very rude about it.", "Not even close. Your friends really do know you."],
  'vote-close': ["By a single vote! Somebody here owes you an apology.", "One vote in it. I'd start asking questions."],
  'vote-tie': ["A tie! Plenty of shame to go around.", "A draw. Honestly, you deserve each other."],
  'break-over': ["Right. Break's over, darlings. Now... let's finish this.", "Enough gossip. The devil has a bargain to settle."],
  hush: ["And the winner is..."], podium: ["Take a bow, you terrible, wonderful creature!", "All hail the biggest devil in the room!", "Our greatest little devil has been crowned.", "A magnificent victory. A terrible influence.", "Enjoy your crown. They won't forgive you."],
};
/** What the host calls each figure: the name of the chosen character, never the typed nickname. Secret characters bring their own recording (see server/roster.ts). The last one stands in for any that is missing. */
export const CALLS = ['The Devil.', 'The Vampire.', 'The Creature.', 'The Mummy.', 'The Werewolf.', 'The Ghost.', 'The Witch.', 'The Zombie.', 'The Skeleton.', 'The Reaper.', 'This little devil.'];
export const NOBODY = CALLS.length - 1;
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const slug = (k: string) => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
export interface Line { file: string; text: string }
export const pickLine = (k: string, seed: string): Line | null => { const a = LINES[k]; if (!a) return null; const i = hash(seed) % a.length; return { file: `${slug(k)}-${i + 1}`, text: a[i] }; };
export const ALL: Line[] = Object.entries(LINES).flatMap(([k, a]) => a.map((text, i) => ({ file: `${slug(k)}-${i + 1}`, text }))).concat(CALLS.map((text, i) => ({ file: `call-${i + 1}`, text })));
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
/** What the host says in this phase, and when. The big scenes come with their own cue sheet from the server. */
export function speech(v: View): { at: number; line: Line }[] {
  if (v.plan?.say) return v.plan.say.map(s => ({ at: s.at, line: { file: s.file, text: s.text } })); const seed = v.phaseId + v.code, b = beats(v), t = (n: string) => b.find(x => x.name === n)?.at ?? 0; const one = (k: string, at: number) => { const line = pickLine(k, seed); return line ? [{ at, line }] : []; };
  switch (v.phase) {
    case 'INTRO': return one(`act-${v.block?.name}`, 900); case 'POWER_SELECT': return one(v.question?.mechanic === 'fake' ? 'power' : `game-${v.question?.mechanic}`, 200);
    case 'DEAL': return one('deal', 150); case 'ATTACK': return one(strike(v), Math.max(150, t(v.attacks?.some(a => a.reflected) ? 'back' : 'hit') + 250));
    case 'READ': return one(`game-${v.question?.mechanic}`, 250);
    case 'REVEAL': case 'FINAL_REVEAL': return one(verdict(v), t('points') + 500); case 'INTERMISSION': return one('board', t('shift') + 500);
    case 'PODIUM': return [...one('hush', 150), ...one('podium', t('first') + 2300)]; default: return [];
  }
}
