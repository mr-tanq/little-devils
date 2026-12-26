import type { Instrument } from './orchestra';
import type { MiniId, MiniView } from './mini.js'; import type { Topic } from './info.js';
export type Category = 'GP' | 'NL' | 'WORLD' | 'GEN' | 'POP' | 'FOOD' | 'WTF' | 'BRAIN' | 'SOCIAL';
export type Mechanic = 'pick' | 'almost' | 'fake' | 'blink' | 'real' | 'mystery' | 'order' | 'read' | 'who' | 'odd';
export type Difficulty = 'easy' | 'medium' | 'hard';
export interface Option { id: string; text: string }
export interface Box { x: number; y: number; w: number; h: number }
interface Common { id: string; category: Category; difficulty: Difficulty; prompt: string; explanation: string; sources: string[]; tags: string[] }
export type Question = Common & (
  | { mechanic: 'pick' | 'real' | 'odd'; options: Option[]; correctId: string }
  | { mechanic: 'almost'; answer: number; unit: string; range: [number, number] }
  | { mechanic: 'fake'; truth: string; stock: string[] }
  | { mechanic: 'blink'; options: Option[]; correctId: string; assetId: string; proof: Box[] }
  | { mechanic: 'mystery'; options: Option[]; correctId: string; assetId: string; variant: 'pixel' | 'blur' | 'zoom' }
  | { mechanic: 'order'; items: Option[]; correctOrder: string[]; ends: [string, string] }
  | { mechanic: 'read'; options: Option[] }
  | { mechanic: 'who' });
export type Power = 'ice' | 'wobble' | 'smoke' | 'thief' | 'mirror' | 'double' | 'luck' | 'voodoo';
export type Phase = 'LOBBY' | 'OPENING' | 'INTRO' | 'DEAL' | 'POWER_SELECT' | 'ATTACK' | 'READ' | 'OBSERVE' | 'QUESTION' | 'BLUFF_WRITE' | 'BLUFF_VOTE' | 'LOCKED' | 'REVEAL' | 'INTERMISSION' | 'FINAL_WAGER' | 'FINAL_QUESTION' | 'FINAL_REVEAL' | 'PODIUM' | /** The room votes for a subject, and then the television tells which one it is. */ 'CHOICE' | 'CHOSEN' | /** A mini-game has the room. Which step of it is in `mini`. */ 'MINI';
export type Length = 'quick' | 'classic' | 'full';
export interface Settings { length: Length; difficulty: 'mixed' | 'easy' | 'hard'; powers: boolean; pictures: boolean; pace: 'brisk' | 'party' }
/** `secret` names a character of the private roster; the creature underneath is what a screen shows if it may not see the drawing. */
export interface Avatar { creature: number; color: number; secret?: string }
/** A finished portrait: one body, and a square (left, top, side) where the face of the moment goes. Fractions of the drawing. */
export interface Portrait { id: string; name: string; face: [number, number, number]; fx: [number, number]; /** Length of the recorded name in milliseconds, when there is one. */ say?: number; /** The instrument of this character. */ plays?: Instrument; /** There is a drawing of this character with that instrument. */ band?: boolean }
/** A few private words the host has for one character. They live in the sealed file. */
export interface Extra { id: string; when: string; file: string; text: string; ms: number }
export interface PublicPlayer { id: string; name: string; avatar: Avatar; photo: number; score: number; rank: number; ready: boolean; connected: boolean; answered: boolean; streak: number }
export interface Attack { by: string; target: string; power: 'ice' | 'wobble' | 'smoke' | 'thief' | 'voodoo'; reflected: boolean }
/** A power somebody plays on themselves. */
export interface Cast { by: string; power: 'mirror' | 'double' | 'luck' }
/** What is on one player's phone right now. The same attack twice is one effect with a higher level. */
export interface Effect { power: 'ice' | 'wobble' | 'smoke' | 'voodoo'; level: number; until: number; by: string[]; /** Taps so far and taps needed. Nobody is told the number. */ hits: number; need: number }
/** One recording: when it starts (from the beginning of the phase), which clip, and the sentence it belongs to. A file that starts with @ is the name of a secret character and comes with the token. */
export interface Say { at: number; file: string; text: string }
/** One power in the attack scene, in the order the audience sees them. */
export interface Step { by: string; target?: string; power: Power; reflected?: boolean }
/** What the TV plays in a phase, decided once by the server. */
export interface Plan { ms: number; beats?: { name: string; at: number }[]; say: Say[]; steps?: Step[]; /** The player the host is talking about. */ star?: string; recap?: Recap }
/** One thing that really happened in an act, ready for the TV. */
export interface Moment { kind: string; who: string[]; on?: string; power?: Power; title: string; text: string; /** The lie, or what the room voted about. */ quote?: string }
/** The Devil's Recap, played after every act. The beats in the plan say when each part comes. */
export interface Recap { /** The act that has just ended. */ act: string; /** After the break: votes instead of points. */ votes?: boolean; items: Moment[]; /** What the board says once everybody has moved. */ call?: { title: string; who?: string[]; tone?: 'lead' | 'tie' | 'climb' }; /** For fun only: no points. */ award?: { /** Its medal. */ id: string; who: string; title: string; detail: string }; /** Before the last act: how close it is, and who can still win. */ stake?: { title: string; sub: string; who: string[] } }
/** How the vote for a subject ended. `tied` is everything fate had to choose from, or empty. */
export interface Verdict { votes: Partial<Record<Topic, number>>; tied: Topic[]; winner: Topic; /** Nobody voted. */ mute: boolean }
export interface Award { playerId: string; title: string; detail: string }
/** Only sent once answers have closed. */
export interface Reveal {
  correctId?: string; answer?: number; truth?: string; correctOrder?: Option[]; explanation?: string;
  /** What each player answered. Left out where anonymity is promised. */
  answers?: Record<string, { text?: string; optionId?: string; value?: number; correct?: boolean }>;
  /** Net change, powers included. */
  deltas: Record<string, number>;
  /** What the question itself paid. */
  points: Record<string, number>;
  /** Order in which answers were accepted, and rank among the right (or closest) ones. */
  /** Who was first, second and so on among the right answers. */ rightRank?: Record<string, number>;
  counts?: Record<string, number>; winners?: string[];
  fakes?: { id: string; text: string; authors: string[]; voters: string[]; truth: boolean }[];
  /** Who guessed a number to the digit. */ exact?: string[];
  thefts?: { by: string; from: string; amount: number }[];
  doubles?: { id: string; won: boolean; amount: number }[];
  imageUrl?: string; proof?: Box[]; wagers?: Record<string, number>;
}
export interface View {
  code: string; revision: number; phaseId: string; phase: Phase; serverNow: number; startedAt: number; deadline: number | null; paused: boolean; pausedLeft?: number;
  /** On the podium: who wants another round, and how many are still here. */ again?: { ids: string[]; of: number };
  /** Only in a room where somebody found the secret characters. */ roster?: Portrait[];
  settings: Settings; players: PublicPlayer[]; minPlayers: number; maxPlayers: number; minutes: Record<Length, number>;
  block?: { name: string; blurb: string; /** The number of the act, mini-games included. The interval has none, and says 0. */ index: number; count: number; art: number; /** The subject the room voted for, once its questions have begun. */ topic?: Topic };
  /** The Devil's Choice: what is on the table. How it ended is only for the TV and the host, until the questions begin. */ choice?: { topics: Topic[]; result?: Verdict };
  number: number; total: number;
  question?: { mechanic: Mechanic; category: Category; prompt: string; options?: Option[]; unit?: string; range?: [number, number]; ends?: [string, string]; imageUrl?: string; stage?: number; variant?: string; powers: boolean };
  /** How many cards everybody gets in this draw. */ deal?: number;
  finalCategory?: Category; attacks?: Attack[]; casts?: Cast[]; reveal?: Reveal; awards?: Award[]; skipped?: boolean;
  me?: { id: string; name: string; avatar: Avatar; photo: number; score: number; ready: boolean; inventory: Power[]; streak: number; locked: boolean; submission?: unknown; /** A lie that was typed but not sent, or taken back. */ draft?: string; /** The mini-games whose lesson this person has had. */ taught?: MiniId[]; ownOptionId?: string; power?: { power: Power; target?: string } | 'skip'; targets?: { id: string; ok: boolean; why?: string }[]; effects?: Effect[]; /** Answers the Devil's Luck burned away. */ gone?: string[]; /** Answer ids in the order a curse left them. */ order?: string[]; maxWager?: number };
  /** Only for the TV and the host. */ plan?: Plan;
  /** Only for the TV and the host: who is still frozen, and how many hits the ice can take. */ ice?: Record<string, { left: number; until: number }>;
  mini?: MiniView;
  /** Everybody has written something. The last seconds are running, and a text can still be taken back. */ closing?: true;
  /** Only for the TV and the host: how many questions and subjects this host has had. */ history?: number;
  isHost?: boolean;
  /** Scores at the end of the act before, so the board can show who climbed. */
  before?: Record<string, { score: number; rank: number }>;
  /** A rehearsal with invented questions and pretend players. */
  demo?: boolean;
}
export type Ack = { ok: true; [k: string]: unknown } | { ok: false; error: string; code?: string };
