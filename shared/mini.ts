// What a screen may know about a mini-game. Every mini-game adds one member to MiniView; everything else about the room stays in View.
import type { Layout } from './haunted.js'; import type { Instrument, Mood, Tally } from './orchestra.js'; import type { Sneaker } from './stealth.js';
export type MiniId = 'impostor' | 'alibi' | 'haunted' | 'drawing' | 'orchestra' | 'sneak' | 'lift' | 'candle' | 'kitchen' | 'pillow' | 'derby';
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
export const letters = (s: string): string[] => { const S = (Intl as { Segmenter?: new (l: undefined, o: { granularity: 'grapheme' }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter; return S ? Array.from(new S(undefined, { granularity: 'grapheme' }).segment(s), x => x.segment) : [...s]; };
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
type Frame = 'title' | 'tutorial' | 'ready' | 'reveal' | 'over' | 'void';
/** The best first. `id` is empty when somebody has left. */ interface Row { id: string; name: string; points: number }
/** What the devil is doing: asleep, turning over, or looking straight at you. */ export type Eye = 'asleep' | 'stirs' | 'awake';
export interface SneakResult { rows: (Row & { /** How far they came, of 100. */ far: number; place?: number; caught?: true })[]; winners: string[] }
export interface SneakView extends Base {
  id: 'sneak'; step: Frame | 'line' | 'sneak'; need: number; /** Everybody on the television, only yourself on a phone. */ run?: Sneaker[]; /** Television only, like the next two. */ eye?: Eye; /** How deep he sleeps, from 3 to 1. */ depth?: 1 | 2 | 3; /** How often he has woken up. */ wakes?: number; /** Only in tests, where time runs faster. */ rate?: number; result?: SneakResult;
}
/** What the lift warns of. The second of a kind cuts the rope. */ export const HAZARDS = ['raven', 'skull', 'gargoyle', 'pumpkin'] as const; export type Hazard = typeof HAZARDS[number];
export interface LiftFloor { kind: 'loot' | Hazard; coins?: number; /** For everybody inside. */ each?: number }
export interface LiftResult { rows: (Row & { coins: number })[]; winners: string[] }
export interface LiftView extends Base {
  id: 'lift'; step: Frame | 'drop' | 'choose' | 'leave' | 'crash' | 'trip'; need: number; trip?: number; trips?: number; floor?: number; /** Warnings of this trip. */ seen?: Hazard[]; /** Still in the lift. */ inside?: string[]; /** What everybody inside carries, each the same. */ load?: number; /** Safe, for good. */ bank?: Record<string, number>; card?: LiftFloor;
  /** Who just got out, and with how much. In a crash: who lost it. */ out?: { id: string; coins: number }[]; /** Only on the phone it belongs to. */ mine?: { choice?: 'stay' | 'out' }; result?: LiftResult;
}
/** `items` are pictures or numbers, in the order they lie. */
export interface CandleTask { n: number; kind: 'taps' | 'odd' | 'find' | 'order'; items?: string[]; what?: string; need?: number }
export interface CandleResult { rows: (Row & { burnt: number; /** How often it went off right where they had thrown it. */ kills: number })[]; winners: string[] }
export interface CandleView extends Base {
  id: 'candle'; step: Frame | 'light' | 'burn' | 'boom'; need: number; lap?: number; laps?: number; holder?: string; giver?: string; passes?: number; /** The holder may throw. */ free?: true; burnt?: Record<string, number>; victim?: string; /** Who threw it at the victim. Nobody, when it never moved. */ killer?: string; /** Only on the phone that holds it. */ mine?: { task?: CandleTask; targets?: string[] }; result?: CandleResult;
}
/** The thing on somebody's shelf: a picture of the haunted room, and what you have to shout. */ export interface KitchenOrder { n: number; item: string; /** When it is too late, in milliseconds of the step. */ due: number; /** How long it had. */ of: number }
/** What just happened to the soup. */ export interface KitchenNews { n: number; kind: 'good' | 'bad' | 'late'; item: string; /** Who threw it in, or who waited in vain. */ by: string; /** Whose order it was. */ for?: string }
export interface KitchenResult { rows: (Row & { cooked: number; called: number; spoiled: number })[]; winners: string[]; soup: number; bonus: number }
export interface KitchenView extends Base {
  id: 'kitchen'; step: Frame | 'apron' | 'cook' | 'swap' | 'taste'; need: number; course?: number; courses?: number; /** 0 is poison, 100 is divine. */ soup?: number; served?: number; /** Television only. */ news?: KitchenNews[]; result?: KitchenResult;
  /** Only ever on the phone it belongs to. */ mine?: { shelf: string[]; order?: KitchenOrder; /** Fingers burnt until then. */ burnt?: number };
}
export type PillowMove = 'hide' | 'grab' | 'hit' | 'haunt'; export interface PillowBlow { by: string; to: string; /** It landed, hit the bed, or met another pillow of somebody already on the floor. */ hit: boolean }
export interface PillowFighter { id: string; hearts: number; pillows: number; /** Hid last time, so not now. */ hid?: true; /** On the floor since this round. */ out?: number }
export interface PillowResult { rows: (Row & { hits: number; hearts: number; haunts: number })[]; winners: string[] }
export interface PillowView extends Base {
  id: 'pillow'; step: Frame | 'aim' | 'fight'; need: number; lap?: number; laps?: number; /** No more hiding. */ wild?: true; fighters?: PillowFighter[];
  /** Only while they fight, never before. */ blows?: PillowBlow[]; moves?: Record<string, 'hide' | 'grab' | 'hit' | 'none'>; /** Whose blanket was pulled away, and by whom. */ bared?: Record<string, string[]>; /** Who fell this round. */ fell?: string[];
  /** Only ever on the phone it belongs to. */ mine?: { move?: PillowMove; target?: string }; result?: PillowResult;
}
/** The horses of the derby. None of them is a horse. */ export const HORSES = { teapot: 'Sir Pours-a-Lot', skull: 'Numb Skull', pumpkin: 'Fat Gourdon', 'cat-black': 'Bad Luck', gramophone: 'Loud Gary', gargoyle: 'Ugly Betsy' } as const; export type Horse = keyof typeof HORSES;
export interface DerbyLeg { /** Who did what to whom. */ bets: { by: string; horse: Horse; kind: 'push' | 'trip' }[]; /** Where they stood before, and where they stand now. */ from: Record<string, number>; to: Record<string, number>; /** Something that happened by itself. */ fate?: { horse: Horse; text: string; steps: number } }
export interface DerbyResult { places: { horse: Horse; place: number; /** Whose it was. */ backers: string[] }[]; rows: (Row & { horse: Horse; place: number; /** Whom they suspected, and whether they were right. */ right: boolean; hidden: boolean })[]; winners: string[] }
export interface DerbyView extends Base {
  id: 'derby'; step: Frame | 'stable' | 'bet' | 'run' | 'accuse'; need: number; lap?: number; laps?: number; horses?: Horse[]; at?: Record<string, number>; course?: number; leg?: DerbyLeg; result?: DerbyResult;
  /** Only ever on the phone it belongs to. */ mine?: { horse: Horse; bet?: { horse: Horse; kind: 'push' | 'trip' }; suspect?: string; guess?: Horse };
}
export type MiniView = ImpostorView | AlibiView | HauntedView | DrawingView | OrchestraView | SneakView | LiftView | CandleView | KitchenView | PillowView | DerbyView;
export const MINI: Record<MiniId, { name: string; tag: string; how: string }> = {
  impostor: { name: 'The Devil Among Us', tag: 'One of you is lying', how: 'Everybody knows the word. One of you does not.' },
  alibi: { name: 'The Devil’s Alibi', tag: 'The funniest excuse wins', how: 'One absurd charge. Everybody invents an excuse.' },
  drawing: { name: 'Drawing From Hell', tag: 'May the worst artist win', how: 'Everybody draws the same ridiculous thing. The room votes.' },
  orchestra: { name: 'The Infernal Orchestra', tag: 'One song. No talent required.', how: 'Three buttons, one song. Tap when the symbols reach the line.' },
  haunted: { name: 'The Haunted Room', tag: 'Remember everything you see', how: 'Look well. The lights go out, and something changes.' },
  sneak: { name: 'Don’t Wake the Devil', tag: 'Steal it. Quietly.', how: 'Hold to sneak. Let go before he opens his eyes.' },
  lift: { name: 'One More Floor', tag: 'Greed goes all the way down', how: 'Get out with your loot, or risk it all for one more floor.' },
  candle: { name: 'The Cursed Candle', tag: 'Anybody but me', how: 'Solve it, throw it at a friend, and be quick.' },
  kitchen: { name: 'The Devil’s Kitchen', tag: 'Too many cooks. All of them loud.', how: 'You know what the soup needs. Somebody else has it. Shout.' },
  pillow: { name: 'Pillow Fight in Hell', tag: 'Hit your friends. Softly.', how: 'Hit, hide or grab a pillow. Everybody chooses at the same time.' },
  derby: { name: 'The Cursed Derby', tag: 'Your horse is a teapot', how: 'Push your secret horse, trip the others, and lie about it.' },
};
/** The longest clue. */
export const CLUE = 24;
