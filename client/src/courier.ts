// Everybody plays through one home connection. Whatever is fetched early for later goes through here, one thing at a time and with a rest after each, so a tap or a change on the screen never waits behind a pile of recordings.
type Job = () => Promise<boolean | void>; const line: Job[] = []; let busy = false, held = false, wake = 0;
/** The rest is longer than the work, so more than half of the connection is always free. */ export const rest = (took: number) => Math.min(1500, Math.max(15, took * 1.5));
const turn = () => { if (busy || held || wake) return; const job = line.shift(); if (!job) return; busy = true; const t = performance.now(); void job().catch(() => { /* asked again when it is needed */ }).then(did => { busy = false; if (did === false) { turn(); return; } wake = window.setTimeout(() => { wake = 0; turn(); }, rest(performance.now() - t)); }); };
/** Puts work in the line. `soon` goes to the front. Work that answers false cost nothing, and needs no rest. */
export const later = (jobs: Job[], soon = false) => { if (soon) line.unshift(...jobs); else line.push(...jobs); turn(); };
/** While every moment counts, nothing is fetched ahead at all. */
export const hold = (on: boolean) => { held = on; turn(); };
const seen = new Set<string>();
/** Pictures for later. */
export const pictures = (l: string[], soon = false) => later(l.map(src => () => { if (seen.has(src)) return Promise.resolve(false); seen.add(src); return new Promise<void>(ok => { const i = new Image(), done = () => ok(); i.onload = done; i.onerror = () => { seen.delete(src); ok(); }; i.src = src; window.setTimeout(done, 8000); }); }), soon);
const SLICE = 65536;
/** A long file in small pieces, with room between them for everybody else. A server that knows no pieces sends it whole. */
export async function slices(url: string, calm: boolean): Promise<{ raw: ArrayBuffer; type: string } | null> {
  const got: Uint8Array[] = []; let n = 0, all = Infinity, type = '';
  while (n < all) { const t = performance.now(), r = await fetch(url, { headers: { Range: `bytes=${n}-${n + SLICE - 1}` } }); if (!r.ok) return null; type = r.headers.get('content-type') ?? ''; const b = new Uint8Array(await r.arrayBuffer()); if (r.status !== 206) return { raw: b.buffer, type }; const size = Number(/\/(\d+)$/.exec(r.headers.get('content-range') ?? '')?.[1]); if (!size || !b.length) return null; all = size; got.push(b); n += b.length; if (calm && n < all) await new Promise(f => setTimeout(f, rest(performance.now() - t))); }
  const whole = new Uint8Array(n); let at = 0; for (const b of got) { whole.set(b, at); at += b.length; } return { raw: whole.buffer, type };
}
