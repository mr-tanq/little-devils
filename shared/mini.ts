// What a screen may know about a mini-game. Every mini-game adds one member to MiniView; everything else about the room stays in View.
export type MiniId = 'impostor';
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
export type MiniView = ImpostorView;
export const MINI: Record<MiniId, { name: string; tag: string; how: string }> = {
  impostor: { name: 'The Devil Among Us', tag: 'One of you is lying', how: 'Everybody knows the word. One of you does not.' },
};
/** The longest clue. */
export const CLUE = 24;
