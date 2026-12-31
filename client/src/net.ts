import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { beatAt, beats, elapsed } from '../../shared/beats'; import { hold } from './courier'; import type { Ack, View } from '../../shared/types';

export const socket = io({ autoConnect: true, reconnectionDelay: 400, reconnectionDelayMax: 2500 });
export const store = { get(k: string) { try { return localStorage.getItem('ld:' + k); } catch { return mem.get(k) ?? null; } }, set(k: string, v: string) { mem.set(k, v); try { localStorage.setItem('ld:' + k, v); } catch { /* private mode */ } }, del(k: string) { mem.delete(k); try { localStorage.removeItem('ld:' + k); } catch { /* private mode */ } } };
const mem = new Map<string, string>();
export const send = (event: string, data: unknown = {}): Promise<Ack> => new Promise(done => {
  const t = setTimeout(() => done({ ok: false, error: 'No answer from the game. Check your Wi-Fi and try again.', code: 'offline' }), 5000);
  socket.emit(event, data, (a: Ack) => { clearTimeout(t); done(a); });
});
/** What this screen has been shown as a host. It lives here, under a random name, so new rooms, a refresh and a server that starts again all know it. */
interface History { host: string; since: number; ids: string[] }
export const past = (): History => { try { const h = JSON.parse(store.get('history') ?? '') as History; if (/^[\w-]{16,40}$/.test(h.host) && Array.isArray(h.ids)) return { host: h.host, since: Number(h.since) || 0, ids: h.ids.slice(-4000) }; } catch { /* the first time, or not readable */ } const h = { host: Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''), since: 0, ids: [] }; store.set('history', JSON.stringify(h)); return h; };
/* a remote control hears it too, but it is not its history */ socket.on('history', (h: History) => { if (h.host === past().host) store.set('history', JSON.stringify(h)); });
/** The mini-games this phone has had the lesson of. */
export const taught = { get: (): string[] => (store.get('taught') ?? '').split(',').filter(Boolean), keep: (l: string[] = []) => { const all = [...new Set([...taught.get(), ...l])].join(); if (all !== (store.get('taught') ?? '')) store.set('taught', all); } };
export const go = (p: string) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); };
/** How far the clock of the server is ahead. A message that came quickly knows best: one that was held up on the way says a time that has already passed. So the largest of the last minute and a half counts. */
export const clock = (keep = 90e3) => { let l: { at: number; d: number }[] = []; return (d: number, at: number) => { l = l.filter(x => at - x.at < keep && x.d > d); l.push({ at, d }); return l[0].d; }; };
const hear = clock(); let offset = 0; export const serverNow = () => Date.now() + offset;
/** The steps of the mini-games where every moment counts. */ const BUSY = new Set(['sneak', 'burn', 'cook', 'drill', 'play']);
export type Role = 'tv' | 'player' | 'host';
export function useRoom(code: string, role: Role, token: string | null, on: boolean) {
  const [view, setView] = useState<View | null>(null); const [online, setOnline] = useState(socket.connected); const [error, setError] = useState<{ text: string; code?: string } | null>(null); const phase = useRef('');
  const attach = useCallback(async () => { if (!on) return; const a = await send('attach', { code, role, token: token ?? undefined }); if (!a.ok) setError({ text: a.error, code: a.code }); else setError(null); }, [code, role, token, on]);
  useEffect(() => {
    if (!on) return; const up = () => { setOnline(true); void attach(); }, down = () => setOnline(false);
    const got = (v: View) => { if (v.code !== code) return; offset = hear(v.serverNow - Date.now(), performance.now()); phase.current = v.phaseId; hold(BUSY.has(v.mini?.step ?? '')); prune(v); setView(o => o && o.revision > v.revision ? o : v); }; const gone = (m: string) => { dropPhotos(); setView(null); setError({ text: m, code: 'gone' }); };
    socket.on('connect', up); socket.on('disconnect', down); socket.on('view', got); socket.on('gone', gone); if (socket.connected) up();
    return () => { hold(false); socket.off('connect', up); socket.off('disconnect', down); socket.off('view', got); socket.off('gone', gone); };
  }, [attach, code, on]);
  const act = useCallback((type: string, extra: Record<string, unknown> = {}) => send('act', { code, type, phaseId: phase.current || undefined, actionId: Math.random().toString(36).slice(2) + Date.now().toString(36), ...extra }), [code]);
  return { view, online, error, act, retry: attach };
}
/** The scene a phase is in, by the server's clock. `settled` means this screen arrived late: show the scene as it stands instead of replaying its entrance. */
export function useBeat(v: View | null) {
  const [, tick] = useState(0); const seen = useRef({ id: '', i: 0, late: false }); const b = v ? beats(v) : []; const ms = v ? elapsed(v, serverNow()) : 0; const i = v ? beatAt(b, ms) : 0; const next = b[i + 1]?.at;
  if (v && seen.current.id !== v.phaseId) seen.current = { id: v.phaseId, i, late: ms - b[i].at > 1200 };
  useEffect(() => { if (next === undefined || !v || v.paused) return; const t = setTimeout(() => tick(n => n + 1), Math.max(0, next - elapsed(v, serverNow())) + 15); return () => clearTimeout(t); }, [v?.phaseId, v?.paused, v?.startedAt, next, i]);
  return { i, name: b[i]?.name ?? 'on', is: (n: string) => { const k = b.findIndex(x => x.name === n); return k >= 0 && i >= k; }, settled: seen.current.late && seen.current.i === i };
}
export type Beats = ReturnType<typeof useBeat>;
export type Act = ReturnType<typeof useRoom>['act'];

/** Seconds left, following the server clock. */
export function useLeft(v: View, step = 200) {
  const [, tick] = useState(0); useEffect(() => { if (!v.deadline || v.paused) return; const t = setInterval(() => tick(n => n + 1), step); return () => clearInterval(t); }, [v.phaseId, v.deadline, v.paused, step]);
  const ms = v.paused ? v.pausedLeft ?? 0 : v.deadline ? Math.max(0, v.deadline - serverNow()) : 0; const total = v.deadline ? v.deadline - v.startedAt : 1; return { ms, s: Math.ceil(ms / 1000), part: Math.max(0, Math.min(1, ms / total)) };
}
export function useCalm() {
  const mq = '(prefers-reduced-motion: reduce)'; const [sys, setSys] = useState(() => matchMedia(mq).matches); const [own, setOwn] = useState(() => store.get('calm') === '1');
  useEffect(() => { const m = matchMedia(mq); const f = () => setSys(m.matches); if (m.addEventListener) m.addEventListener('change', f); else m.addListener(f); return () => { if (m.removeEventListener) m.removeEventListener('change', f); else m.removeListener(f); }; }, []);
  const calm = sys || own; useEffect(() => { document.documentElement.classList.toggle('calm', calm); }, [calm]); return { calm, own, setOwn: (b: boolean) => { store.set('calm', b ? '1' : '0'); setOwn(b); } };
}

/** Photos travel separately from game updates, with the holder's token, and live only as object URLs. */
const photos = new Map<string, { v: number; url: Promise<string | null> }>(); const urls = new Map<string, string>();
const drop = (k: string) => { photos.delete(k); const u = urls.get(k); if (u) { URL.revokeObjectURL(u); urls.delete(k); } };
/** Forget the picture of anyone who left or removed it. */
const prune = (v: View) => { for (const k of [...photos.keys()]) { const [c, id] = k.split('/'); if (c === v.code && !v.players.some(p => p.id === id && p.photo)) drop(k); } };
export const dropPhotos = () => { for (const k of [...photos.keys()]) drop(k); for (const [k, p] of portraits) { portraits.delete(k); hung.delete(k); void p.then(x => x && Object.values(x).forEach(u => URL.revokeObjectURL(u))); } };
/** The private characters come the same way: with the token, never from a public address. All five pictures arrive before any is shown, so a mood never blinks. */
const PARTS = ['body', 'idle', 'smug', 'sulk', 'shock'] as const; export type PortraitArt = Record<typeof PARTS[number], string>; const portraits = new Map<string, Promise<PortraitArt | null>>(); /** What has already arrived, so that a character in a new scene is there from the first frame. */ const hung = new Map<string, PortraitArt>();
/* a menu of portraits is thirty drawings: four at a time, so that the game itself gets through. Only the way here is shared: what a slow television does with a drawing holds up nobody else */ let ways = 4; const queue: (() => void)[] = []; const enter = async () => { if (ways > 0) { ways--; return; } await new Promise<void>(f => queue.push(f)); }, leave = () => { const f = queue.shift(); if (f) f(); else ways++; };
const fetchPart = async (at: string, token: string) => { for (let n = 0; ; n++) { let b: Blob | null = null, status = 0; await enter(); try { const r = await fetch(at, { headers: { 'x-token': token }, cache: 'no-store' }); status = r.status; if (r.ok) b = await r.blob(); } catch { /* the Wi-Fi blinked */ } finally { leave(); } if (b) { const u = URL.createObjectURL(b), i = new Image(); i.src = u; try { await i.decode(); } catch { /* older browsers draw it anyway */ } return u; } if (status && status < 500 && status !== 200) return null; if (n === 5) return null; await new Promise(f => setTimeout(f, 700 * (n + 1))); } };
/** Asks for a character once. A television does that as soon as somebody wears it, long before it has to be on stage. */
export const loadPortrait = (code: string, token: string, id: string) => { const k = `${code}/${id}`; let p = portraits.get(k); if (!p) { p = Promise.all(PARTS.map(x => fetchPart(`/api/roster/${k}/${x}`, token))).then(us => { if (us.every(Boolean)) { const art = Object.fromEntries(PARTS.map((x, i) => [x, us[i]])) as PortraitArt; if (portraits.has(k)) hung.set(k, art); return art; } portraits.delete(k); return null; }); portraits.set(k, p); } return p; };
/** undefined while it is on its way, null when this screen may not have it. */
export function usePortrait(code: string, token: string | null, id: string | undefined) {
  const [got, set] = useState<{ k: string; art: PortraitArt | null } | null>(null); const k = id && token ? `${code}/${id}` : '';
  useEffect(() => { if (!k || !token) return; let live = true; const p = loadPortrait(code, token, id!); void p.then(art => { if (live) set({ k, art }); }); return () => { live = false; }; }, [k, token]);
  return !k ? null : got?.k === k ? got.art : hung.get(k);
}
/** The same character with an instrument. null means there is none, and the old picture stays. */
const bands = new Map<string, Promise<string | null>>();
/** Asks for it once, so that it is there before the band walks on. */
export const loadBand = (code: string, token: string, id: string) => { const k = `${code}/${id}`; let p = bands.get(k); if (!p) { p = fetchPart(`/api/roster/${k}/band`, token).then(u => { if (!u) bands.delete(k); return u; }); bands.set(k, p); } return p; };
export function useBand(code: string, token: string | null, id: string | undefined) {
  const [got, set] = useState<{ k: string; url: string | null } | null>(null); const k = id && token ? `${code}/${id}` : '';
  useEffect(() => { if (!k || !token) return; let live = true; void loadBand(code, token, id!).then(url => { if (live) set({ k, url }); }); return () => { live = false; }; }, [k, token]);
  return !k ? null : got?.k === k ? got.url : undefined;
}
export function usePhoto(code: string, id: string, v: number, token: string | null) {
  const k = `${code}/${id}`; const [url, setUrl] = useState<string | null>(() => v && photos.get(k)?.v === v ? urls.get(k) ?? null : null);
  useEffect(() => {
    let live = true; if (!v || !token) { drop(k); setUrl(null); return; } let e = photos.get(k);
    if (!e || e.v !== v) { drop(k); e = { v, url: fetch(`/api/photo/${code}/${id}`, { headers: { 'x-token': token }, cache: 'no-store' }).then(async r => { if (!r.ok) return null; const u = URL.createObjectURL(await r.blob()); if (photos.get(k)?.v !== v) { URL.revokeObjectURL(u); return null; } urls.set(k, u); return u; }).catch(() => { photos.delete(k); return null; }) }; photos.set(k, e); }
    void e.url.then(u => { if (live) setUrl(u); }); return () => { live = false; };
  }, [k, v, token, code, id]); return url;
}
export async function uploadPhoto(code: string, token: string, b: Blob): Promise<Ack> { try { const r = await fetch(`/api/photo/${code}`, { method: 'POST', headers: { 'x-token': token, 'x-consent': 'yes', 'Content-Type': b.type }, body: b }); return await r.json(); } catch { return { ok: false, error: 'The photo did not arrive. Try again.' }; } }
export async function deletePhoto(code: string, token: string): Promise<Ack> { try { return await (await fetch(`/api/photo/${code}`, { method: 'DELETE', headers: { 'x-token': token } })).json(); } catch { return { ok: false, error: 'Could not reach the game.' }; } }
