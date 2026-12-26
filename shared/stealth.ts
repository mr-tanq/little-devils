// Don't Wake the Devil: how fast somebody sneaks. The server, the phone and the television all use this file, so they agree on where everybody is.
/** From the door to the treasure. */
export const COURSE = 100;
/** Tiptoes at first, and the longer the finger stays down, the faster it gets. After this many milliseconds it does not get any faster. */
export const RUN = 2500; const SLOW = 2.6, MORE = 2.3;
/** How far somebody gets who keeps going for this long. */
export const stride = (ms: number) => { const s = Math.max(0, ms) / 1000, r = Math.min(s, RUN / 1000); return SLOW * s + MORE * r * r / 2 + MORE * (RUN / 1000) * (s - r); };
/** 0 on tiptoe, 1 at a run. Running is what wakes him. */
export const haste = (ms: number) => Math.max(0, Math.min(1, ms / RUN));
export interface Sneaker { id: string; /** Where the last stretch began. */ from: number; /** Since when they have been moving, in milliseconds of the step. */ since?: number; /** Seen, and on the floor until this moment. */ down?: number; /** How often they were seen. */ seen: number; /** 1 for the first to reach the treasure. */ place?: number }
export const where = (s: Pick<Sneaker, 'from' | 'since'>, at: number) => Math.min(COURSE, s.from + (s.since === undefined ? 0 : stride(at - s.since)));
