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
export type Phase = 'LOBBY' | 'COUNTDOWN' | 'INTRO' | 'DEAL' | 'POWER_SELECT' | 'ATTACK' | 'READ' | 'OBSERVE' | 'QUESTION' | 'BLUFF_WRITE' | 'BLUFF_VOTE' | 'LOCKED' | 'REVEAL' | 'INTERMISSION' | 'FINAL_WAGER' | 'FINAL_QUESTION' | 'FINAL_REVEAL' | 'PODIUM';
export type Length = 'quick' | 'classic' | 'full';
export interface Settings { length: Length; difficulty: 'mixed' | 'easy' | 'hard'; powers: boolean; pictures: boolean; pace: 'brisk' | 'party' }
/** `secret` names a character of the private roster; the creature underneath is what a screen shows if it may not see the drawing. */
export interface Avatar { creature: number; color: number; secret?: string }
/** A finished portrait: one body, and a square (left, top, side) where the face of the moment goes. Fractions of the drawing. */
export interface Portrait { id: string; name: string; face: [number, number, number]; fx: [number, number] }
export interface PublicPlayer { id: string; name: string; avatar: Avatar; photo: number; score: number; rank: number; ready: boolean; connected: boolean; answered: boolean; streak: number }
export interface Attack { by: string; target: string; power: 'ice' | 'wobble' | 'smoke' | 'thief' | 'voodoo'; reflected: boolean }
/** A power somebody plays on themselves. */
export interface Cast { by: string; power: 'mirror' | 'double' | 'luck' }
/** What is on one player's phone right now. The same attack twice is one effect with a higher level. */
export interface Effect { power: 'ice' | 'wobble' | 'smoke' | 'voodoo'; level: number; until: number; by: string[]; /** Taps so far and taps needed, for ice. */ hits: number; need: number }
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
  thefts?: { by: string; from: string; amount: number }[];
  doubles?: { id: string; won: boolean; amount: number }[];
  imageUrl?: string; proof?: Box[]; wagers?: Record<string, number>;
}
export interface View {
  code: string; revision: number; phaseId: string; phase: Phase; serverNow: number; startedAt: number; deadline: number | null; paused: boolean; pausedLeft?: number;
  /** On the podium: who wants another round, and how many are still here. */ again?: { ids: string[]; of: number };
  /** Only in a room where somebody found the secret characters. */ roster?: Portrait[];
  settings: Settings; players: PublicPlayer[]; minPlayers: number; maxPlayers: number; minutes: Record<Length, number>;
  block?: { name: string; blurb: string; index: number; count: number; art: number };
  number: number; total: number;
  question?: { mechanic: Mechanic; category: Category; prompt: string; options?: Option[]; unit?: string; range?: [number, number]; ends?: [string, string]; imageUrl?: string; stage?: number; variant?: string; powers: boolean };
  finalCategory?: Category; attacks?: Attack[]; casts?: Cast[]; reveal?: Reveal; awards?: Award[]; skipped?: boolean;
  me?: { id: string; name: string; avatar: Avatar; photo: number; score: number; ready: boolean; inventory: Power[]; streak: number; locked: boolean; submission?: unknown; draftHint?: string; ownOptionId?: string; power?: { power: Power; target?: string } | 'skip'; targets?: { id: string; ok: boolean; why?: string }[]; effects?: Effect[]; /** Answers the Devil's Luck burned away. */ gone?: string[]; /** Answer ids in the order a curse left them. */ order?: string[]; maxWager?: number };
  isHost?: boolean;
  /** Scores at the end of the act before, so the board can show who climbed. */
  before?: Record<string, { score: number; rank: number }>;
  /** A rehearsal with invented questions and pretend players. */
  demo?: boolean;
}
export type Ack = { ok: true; [k: string]: unknown } | { ok: false; error: string; code?: string };
