// The frame every mini-game fits in. The room owns the clock, the players, pausing and reconnecting. A mini-game owns its rules and nothing else, and knows no sockets.
import type { Ack, Plan } from '../../shared/types.js'; import type { MiniId, MiniView } from '../../shared/mini.js'; import type { Instrument } from '../../shared/orchestra.js'; import type { Rng } from '../deck.js';
/** What a mini-game may see of the room. */
export interface Table {
  rng: Rng; now(): number;
  /** Everybody whose phone is here right now. */ here(): string[];
  name(id: string): string;
  /** Shows what changed, and moves on if nobody is left to wait for. */ changed(): void;
  /** Opens a step of the game. Without seconds it waits for people instead of the clock. */ step(seconds: number | null): void;
  /** How many milliseconds this step has been running, without the time it was paused. */ at(): number;
  /** How fast time runs. 1, except in tests. */ rate: number;
  /** The instrument of somebody's character. */ plays(id: string): Instrument;
  /** Calls the game's tick after this many milliseconds of this step. A pause holds it back, and the next step forgets it. */ wake(ms: number): void;
  /** Adds time to the step that is running. */ extend(seconds: number): void;
  /** Whether everybody here has had the lesson of this game before. A rehearsal always shows it. */ known(id: MiniId): boolean; /** They have now. */ learnt(id: MiniId): void;
  pay(points: Record<string, number>): void;
  /** Whether this is an act of the show. Then it goes on by itself, and there is one round. */ show: boolean;
  /** The mini-game is finished. The show goes on, or everybody returns to the lobby. */ close(): void;
}
export interface Move { value?: unknown; target?: string }
export interface MiniGame {
  readonly id: MiniId;
  begin(): void;
  /** The time of this step is over, or everybody it waited for is done. */ next(): void;
  /** What it asked to be woken for. */ tick?(): void;
  /** Something a player did. */ act(pid: string, type: string, m: Move): Ack;
  /** Something the host asked for. */ host(order: string): Ack;
  /** The host's skip. */ skip(): Ack;
  /** Whether a player is finished with this step. Null when the step does not wait for anybody. */ done(): ((id: string) => boolean) | null;
  /** Somebody left for good, or was removed. */ left(pid: string): void;
  /** What one screen may see. Without a player it is the television, or the host. */ view(pid?: string): MiniView;
  /** What the television plays and says in this step. */ plan(): Plan | null;
}
export const no = (error: string, code?: string): Ack => ({ ok: false, error, code }); export const yes: Ack = { ok: true };
