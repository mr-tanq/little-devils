// The common clock of the Infernal Orchestra. A clock that never jumps on this device, and the distance from it to the clock of the server.
import { send, serverNow } from './net';
export interface Echo { /** The answer took this long. */ trip: number; /** Server time minus this device's time, if the answer spent half of it on the way back. */ gap: number }
/** The quickest answers had the least to wait for, so they know best. The middle one of the best few. */
export function settle(l: Echo[]): { gap: number; doubt: number } | null { if (!l.length) return null; const best = [...l].sort((a, b) => a.trip - b.trip).slice(0, Math.max(1, Math.min(4, Math.ceil(l.length / 3)))), g = best.map(x => x.gap).sort((a, b) => a - b); return { gap: g[g.length >> 1], doubt: best[0].trip / 2 }; }
const KEEP = 24; let echoes: Echo[] = [], known: { gap: number; doubt: number } | null = null, users = 0, timer = 0;
async function ask() { const a = performance.now(), r = await send('clock') as { ok: boolean; now?: number }, b = performance.now(); if (!r.ok || typeof r.now !== 'number') return; echoes = [...echoes, { trip: b - a, gap: r.now - (a + b) / 2 }].slice(-KEEP); known = settle(echoes); }
/** Server time at a moment of this device (performance.now). */
export const exact = (at = performance.now()) => known ? at + known.gap : serverNow() + at - performance.now();
/** How sure it is, for the timing screen: at most this many milliseconds off. */
export const doubt = () => known?.doubt ?? null;
/** Keeps the clock right while somebody needs it: a few quick questions, then one every three seconds. */
export function keepTime() { users++; if (users === 1) { let n = 0; const go = () => { void ask(); timer = window.setTimeout(go, ++n < 8 ? 160 : 3000); }; go(); } return () => { if (!--users) { clearTimeout(timer); } }; }
/** After sleep or a new network the old answers mean nothing. */
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && users) { echoes = []; for (let i = 0; i < 4; i++) setTimeout(() => void ask(), i * 120); } });
