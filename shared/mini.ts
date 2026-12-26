// What a screen may know about a mini-game. Every mini-game adds one member to MiniView; everything else about the room stays in View.
import type { Layout } from './haunted.js'; import type { Instrument, Mood, Tally } from './orchestra.js';
export type MiniId = 'impostor' | 'alibi' | 'haunted' | 'drawing' | 'orchestra';
interface Base { /** Who plays this round. Somebody who was away when it began watches until the next one. */ who: string[]; /** Rounds of this game finished since the lobby. */ round: number; /** It is an act of the show, and its points count. Otherwise it is practice. */ show?: true }
export type ImpostorStep = 'title' | 'tutorial' | 'ready' | 'role' | 'clue' | 'talk' | 'vote' | 'reveal' | 'over' | 'void';
/** Sent once the votes have closed, never before. */
export interface ImpostorResult { impostor: string; word: string; votes: Record<string, number>; /** Who voted for whom. */ by: Record<string, string>; /** Everybody with the highest count. */ top: string[]; caught: boolean; winners: string[]; points: Record<string, number> }
export interface ImpostorView extends Base {
  id: 'impostor'; step: ImpostorStep;
  /** In the order they are shown. A null is a clue that never came. Only from the discussion on. */ clues?: { id: string; text: string | null }[];
  /** How many times the discussion may still be made longer. */ more?: number;
  /** How many people have to be ready, at least. */ need: number;
  result?: ImpostorResult; /** Called off because nobody voted. Any other reason stays secret. */ silent?: true;
  /** Only ever on the phone it belongs to. */
  mine?: { role: 'devil' | 'innocent'; /** Never there for the devil. */ word?: string; clue?: string; vote?: string };
}
/* The games with a gallery share one shape: everybody makes something about the same subject, and the room votes. */
export type ContestStep = 'title' | 'tutorial' | 'ready' | 'charge' | 'write' | 'parade' | 'gallery' | 'vote' | 'reveal' | 'over' | 'void';
/** One thing with its author. Sent once the votes have closed, never before. `by` is empty when the author has left. */
export interface ContestEntry { id: string; by: string; name: string; votes: number; points: number }
export interface ContestResult { entries: ContestEntry[]; /** The letters with the most votes, if there were any. */ winners: string[]; /** Nobody voted. */ mute?: true; /** There was only one, so there was nothing to vote for. */ lone?: true }
export interface ContestView extends Base {
  id: 'alibi' | 'drawing'; step: ContestStep; need: number; /** What it is about. */ charge?: string;
  /** What people made, shuffled and lettered: an excuse, or a drawing as text (shared/drawing.ts). Nothing here says whose it is. */ cards?: { id: string; text: string }[];
  result?: ContestResult; /** Nobody handed anything in. */ silent?: true;
  /** Only ever on the phone it belongs to. */ mine?: { text?: string; /** The letter they cannot vote for. */ own?: string; vote?: string; /** What was on the paper when the phone went away. */ sketch?: string; /** What was written, but not sent or taken back. */ draft?: string };
}
export interface AlibiView extends ContestView { id: 'alibi' }
export interface DrawingView extends ContestView { id: 'drawing' }
/** The longest excuse, in letters as people count them. */
export const EXCUSE = 140;
/** Cuts a text into what people call letters, so an emoji is one. */
export const letters = (s: string): string[] => { const S = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter; return S ? Array.from(new S(undefined, { granularity: 'grapheme' }).segment(s), x => x.segment) : [...s]; };
export type HauntedStep = 'title' | 'tutorial' | 'ready' | 'door' | 'look' | 'dark' | 'search' | 'reveal' | 'over' | 'void'; export type HauntedLevel = 'easy' | 'normal' | 'hard';
/** One thing that is different. A move has two places, where it stood and where it stands. */
export interface HauntedChange { id: string; kind: 'variant' | 'remove' | 'add' | 'move' | 'replace'; slots: string[] }
export interface HauntedResult { changes: (HauntedChange & { /** How many people found it. */ by: number })[]; /** The best first. `id` is empty when somebody has left. */ scores: { id: string; name: string; found: number; wrong: number; points: number }[]; winners: string[] }
export interface HauntedView extends Base {
  id: 'haunted'; step: HauntedStep; need: number; level: HauntedLevel; /** How many things change. */ count: number; place?: string;
  /** The room to remember, on the television only and only while it is there. */ before?: Layout; after?: Layout; result?: HauntedResult;
  /** Only ever on the phone it belongs to. */ mine?: { picks: string[]; locked: boolean };
}
/** The most a phone may mark. */
export const PICKS = 20;
export type OrchestraStep = 'title' | 'tutorial' | 'ready' | 'tune' | 'drill' | 'play' | 'reveal' | 'over' | 'void';
export interface OrchestraResult { /** 0 to 1, everybody who played. */ band: number; /** Null when nobody played a note. */ mood: Mood | null; best: string[]; /** The best first. `id` is empty when somebody has left. */ players: (Omit<Tally, 'run'> & { id: string; name: string; part: Instrument; silent: boolean; points: number })[] }
export interface OrchestraView extends Base {
  id: 'orchestra'; step: OrchestraStep; need: number; parts?: Record<string, Instrument>;
  /** The common clock: the song begins this many milliseconds into the step, and is played this far. */ zero?: number; until?: number; /** Only in tests, where time runs faster. */ rate?: number;
  /** What has arrived so far, as time and lane in turn. The television gets everybody's, a phone its own, so a reload loses nothing. */ taps?: Record<string, number[]>; result?: OrchestraResult;
}
export type MiniView = ImpostorView | AlibiView | HauntedView | DrawingView | OrchestraView;
export const MINI: Record<MiniId, { name: string; tag: string; how: string }> = {
  impostor: { name: 'The Devil Among Us', tag: 'One of you is lying', how: 'Everybody knows the word. One of you does not.' },
  alibi: { name: 'The Devil’s Alibi', tag: 'The funniest excuse wins', how: 'One absurd charge. Everybody invents an excuse.' },
  drawing: { name: 'Drawing From Hell', tag: 'May the worst artist win', how: 'Everybody draws the same ridiculous thing. The room votes.' },
  orchestra: { name: 'The Infernal Orchestra', tag: 'One song. No talent required.', how: 'Three buttons, one song. Tap when the symbols reach the line.' },
  haunted: { name: 'The Haunted Room', tag: 'Remember everything you see', how: 'Look well. The lights go out, and something changes.' },
};
/** The longest clue. */
export const CLUE = 24;
