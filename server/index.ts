import { randomBytes, randomInt } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import sharp from 'sharp';
import { Server, type Socket } from 'socket.io';
import { z } from 'zod';
import { BANK } from '../content/index.js';
import type { Ack } from '../shared/types.js'; import { ART } from '../shared/drawing.js';
import { seeded } from './deck.js';
import { addBots, DEMO, demoDeck, demoOffer } from './demo.js';
import { Memories } from './memory.js'; import { MINI, type MiniId } from '../shared/mini.js'; import { MAX, realClock, Room } from './room.js'; import { findRoster, type Roster } from './roster.js';

const root = (() => { let d = dirname(fileURLToPath(import.meta.url)); while (!existsSync(resolve(d, 'package.json'))) d = dirname(d); return d; })();
const FOREVER = 'public, max-age=31536000, immutable', TTL = 12 * 3600e3, MAX_ROOMS = 200; const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const uid = (n: number) => { let s = ''; while (s.length < n) s += randomBytes(n).toString('base64url').replace(/[-_]/g, ''); return s.slice(0, n); };
/** Counts events per key in a sliding window. */
export const limiter = (max: number, ms: number) => { const m = new Map<string, number[]>(); return (k: string) => { const now = Date.now(); const a = (m.get(k) ?? []).filter(t => now - t < ms); if (m.size > 5000) m.clear(); const ok = a.length < max; if (ok) a.push(now); m.set(k, a); return ok; }; };

export interface Options { port?: number; host?: string; dev?: boolean; speed?: number; seed?: number; ttl?: number; quiet?: boolean; createLimit?: number; roster?: Roster | null; /** Tests: how many pretend players a rehearsal has. */ bots?: number; /** Tests bring their own questions, so nobody reads the real ones. */ bank?: typeof BANK }
export async function startServer(o: Options = {}) {
  const rooms = new Map<string, Room>(); const app = express(); const http = createServer(app); app.disable('x-powered-by');
  const proxied = process.env.TRUST_PROXY === '1' || !!process.env.RENDER; if (proxied) app.set('trust proxy', 1);
  const ipOf = (h: Record<string, unknown>, addr?: string) => proxied && typeof h['x-forwarded-for'] === 'string' ? h['x-forwarded-for'].split(',').at(-1)!.trim() : addr ?? '?';
  const mayCreate = limiter(o.createLimit ?? 20, 600e3), mayMiss = limiter(30, 60e3), mayUpload = limiter(40, 60e3);
  const roster = o.roster !== undefined ? o.roster : findRoster(resolve(root, 'private/roster.bin'));
  const sameOrigin = (h: Record<string, unknown>) => { const g = h.origin; if (!g) return true; try { return new URL(String(g)).host === String(proxied && h['x-forwarded-host'] || h.host); } catch { return false; } };
  app.use((_q, r, n) => { r.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' }); if (!o.dev) r.set('Content-Security-Policy', "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"); n(); });
  app.get('/healthz', (_q, r) => { r.json({ ok: true, rooms: rooms.size }); });
  // The face finder runs on the phone. Its files are large, so they are sent compressed and kept by the browser.
  const faceDir = resolve(root, 'dist/client/face'), raw = resolve(root, 'node_modules/@mediapipe/tasks-vision/wasm');
  app.get(/^\/face\/(vision_wasm(?:_nosimd)?_internal\.(?:js|wasm)|face_landmarker\.task)$/, (q, r) => {
    const f = q.params[0] as string; r.set({ 'Cache-Control': 'public, max-age=604800', Vary: 'Accept-Encoding' }).type(f.endsWith('.js') ? 'text/javascript' : f.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream');
    if (!o.dev) for (const [e, x] of [['br', 'br'], ['gzip', 'gz']]) if (new RegExp(`\\b${e}\\b`).test(String(q.headers['accept-encoding'] ?? ''))) { r.set('Content-Encoding', e).sendFile(resolve(faceDir, `${f}.${x}`)); return; }
    r.sendFile(!o.dev ? resolve(faceDir, f) : f.endsWith('.task') ? resolve(root, 'client/public/face', f) : resolve(raw, f));
  });
  app.get('/api/info', (_q, r) => { r.json({ lan: Object.values(networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i!.address) }); });
  app.get('/img/:code/:token', (q, r) => { const f = rooms.get(q.params.code)?.assetFile(q.params.token); if (!f) { r.sendStatus(404); return; } r.set('Cache-Control', 'no-store').sendFile(resolve(root, 'assets', f)); });

  // Photos: only for people in the room (or its TV), only from memory, never cached.
  const auth = (q: Request) => { const room = rooms.get(String(q.params.code)); const t = q.get('x-token'); if (!room || !t) return null; const player = room.byToken(t); return player || t === room.hostToken ? { room, player } : null; };
  app.get('/api/photo/:code/:id', (q, r) => { const a = auth(q); const p = a?.room.players.get(q.params.id); if (!a || !p?.photo) { r.sendStatus(a ? 404 : 403); return; } r.set({ 'Cache-Control': 'no-store', 'Content-Type': 'image/webp' }).send(p.photo); });
  // The private characters: same rule as photos, and only in a room where somebody found them.
  app.get('/api/roster/:code/:id/:part', (q, r) => { const a = auth(q); const b = a?.room.roster ? roster?.file(q.params.id, q.params.part) : undefined; if (!b) { r.sendStatus(a ? 404 : 403); return; } r.set({ 'Cache-Control': 'no-store', 'Content-Type': /^(voice$|x-)/.test(q.params.part) ? 'audio/mpeg' : 'image/webp' }).send(b); });
  const photoError = (r: Response, code: number, error: string) => { r.status(code).json({ ok: false, error }); };
  app.post('/api/photo/:code', (q, r, n) => { if (!sameOrigin(q.headers)) return photoError(r, 403, 'Wrong origin.'); if (!mayUpload(ipOf(q.headers, q.socket.remoteAddress))) return photoError(r, 429, 'Slow down a little.'); n(); }, express.raw({ type: () => true, limit: 200 * 1024 }), async (q, r) => {
    const a = auth(q); if (!a?.player) return photoError(r, 403, 'Join the room first.'); if (q.get('x-consent') !== 'yes') return photoError(r, 400, 'Confirm that you want to share this photo.');
    if (a.room.phase !== 'LOBBY') return photoError(r, 409, 'Photos can only be added in the lobby.');
    try {
      const b = q.body as Buffer; const m = await sharp(b, { limitInputPixels: 1024 * 1024 }).metadata(); if (!['jpeg', 'webp', 'png'].includes(m.format ?? '') || !m.width || !m.height || m.width > 512 || m.height > 512 || m.width < 64 || m.height < 64 || (m.pages ?? 1) > 1) throw new Error('format');
      const clean = await sharp(b, { limitInputPixels: 1024 * 1024 }).resize(512, 512, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer(); const res = a.room.players.has(a.player.id) ? a.room.setPhoto(a.player.id, clean) : { ok: false as const, error: 'You left the room.' }; r.status(res.ok ? 200 : 409).json(res);
    } catch { photoError(r, 415, 'That file is not a photo we can use.'); }
  });
  app.delete('/api/photo/:code', (q, r) => { const a = auth(q); if (!a?.player) return photoError(r, 403, 'Join the room first.'); r.json(a.room.setPhoto(a.player.id, null)); });
  app.use('/api', (e: { status?: number }, _q: Request, r: Response, _n: unknown) => { photoError(r, e.status === 413 ? 413 : 400, e.status === 413 ? 'That photo is too large.' : 'Bad request.'); });

  if (o.dev) { const { createServer: vite } = await import('vite'); app.use((await vite({ root, server: { middlewareMode: true, hmr: { server: http } }, appType: 'spa' })).middlewares); }
  else { const dist = resolve(root, 'dist/client'); 
    /* the page itself, packed when it was built: a phone waits for a quarter of it */ app.get(/^\/assets\/([\w-]+\.(?:js|css))$/, (q, r, n) => { const f = q.params[0] as string, e = [['br', 'br'], ['gzip', 'gz']].find(([e, x]) => new RegExp(`\\b${e}\\b`).test(String(q.headers['accept-encoding'] ?? '')) && existsSync(resolve(dist, 'assets', `${f}.${x}`))); if (!e) { n(); return; } r.set({ 'Cache-Control': FOREVER, Vary: 'Accept-Encoding', 'Content-Encoding': e[0] }).type(f.endsWith('.js') ? 'text/javascript' : 'text/css').sendFile(resolve(dist, 'assets', `${f}.${e[1]}`)); });
    /* names with an edition never change. Pictures may, so they are looked up again, but nobody waits for that */ app.use(express.static(dist, { index: false, setHeaders: (r, f) => { r.setHeader('Cache-Control', f.startsWith(resolve(dist, 'assets')) || /\?v\d+$/.test((r as Response).req.originalUrl) ? FOREVER : 'public, max-age=3600, stale-while-revalidate=604800'); } })); app.get(/^\/(?!api|img|socket\.io).*/, (_q, r) => { r.set('Cache-Control', 'no-cache').sendFile(resolve(dist, 'index.html')); }); }

  const io = new Server(http, { /* the history a host brings along is the longest thing that is ever sent */ maxHttpBufferSize: 196608, allowRequest: (q, cb) => cb(null, sameOrigin(q.headers)), pingInterval: 5000, /* a slow moment on the Wi-Fi is not a goodbye */ pingTimeout: 10000, /* a picture of the room is mostly the same words again */ perMessageDeflate: { threshold: 1024, serverNoContextTakeover: true, clientNoContextTakeover: true, zlibDeflateOptions: { level: 4, memLevel: 7 } } });
  interface Seat { room: Room; role: 'tv' | 'player' | 'host'; pid?: string; host: boolean }
  const seats = new Map<Socket, Seat>(); const queued = new Set<Room>();
  const last = new WeakMap<Room, number>(), GAP = 50 / (o.speed ?? 1);
  /** The first change goes out at once. While ten people hammer on their phones, the next ones share a picture: twenty a second are enough for any eye. */
  const push = (room: Room) => { if (queued.has(room)) return; queued.add(room); const wait = (last.get(room) ?? -Infinity) + GAP - performance.now(), soon = wait > 1 ? (f: () => void) => { setTimeout(f, wait); } : setImmediate; soon(() => { queued.delete(room); last.set(room, performance.now()); for (const [s, seat] of seats) if (seat.room === room) { if (seat.pid && (!room.players.has(seat.pid) || room.hasQuit(seat.pid))) { seats.delete(s); s.emit('gone', 'You have left this room.'); } else s.emit('view', { ...room.view(seat.role, seat.pid), isHost: seat.host || undefined }); } }); };
  /** Everything a host has been shown goes back to the host, who keeps it. */ const memories = new Memories(), tell = new Map<Room, () => void>();
  const history = (room: Room, to?: Socket) => { const m = room.memory; if (!m.host) return; const x = { host: m.host, since: m.since, ids: [...m.seen] }; for (const [s, seat] of seats) if (seat.room === room && seat.host && (!to || s === to)) s.emit('history', x); };
  const close = (room: Room, why: string) => { room.memory.watch.delete(tell.get(room)!); tell.delete(room); room.dispose(); rooms.delete(room.code); for (const [s, seat] of seats) if (seat.room === room) { seats.delete(s); s.emit('gone', why); } };
  const sweep = () => { for (const r of rooms.values()) if (Date.now() - r.lastActivity > (o.ttl ?? TTL)) close(r, 'This room has expired.'); }; const sweeper = setInterval(sweep, Math.min(60e3, o.ttl ?? TTL)); sweeper.unref();

  const Avatar = z.object({ creature: z.number().int().min(0).max(9), color: z.number().int().min(0).max(9) }).strict(), Worn = Avatar.extend({ secret: z.string().max(40).optional() }).strict();
  const Msg = z.object({ code: z.string().max(12), type: z.string().max(16), phaseId: z.string().max(12).optional(), actionId: z.string().min(4).max(40), value: z.union([z.string().max(ART), z.number(), z.boolean(), z.array(z.string().max(20)).max(20), /* a finger on the button, and a small puzzle */ z.object({ on: z.boolean(), at: z.number().optional() }).strict(), z.object({ n: z.number(), v: z.union([z.number(), z.array(z.number()).max(6)]) }).strict()]).optional(), power: z.enum(['ice', 'wobble', 'smoke', 'thief', 'mirror', 'double', 'luck', 'voodoo']).optional(), target: z.string().max(12).optional(), avatar: Worn.optional(), playerId: z.string().max(12).optional(),
    settings: z.object({ length: z.enum(['quick', 'classic', 'full']), difficulty: z.enum(['mixed', 'easy', 'hard']), powers: z.boolean(), pictures: z.boolean(), pace: z.enum(['brisk', 'party']) }).partial().strict().optional() }).strict();
  const Attach = z.object({ code: z.string().max(12), role: z.enum(['tv', 'player', 'host']), token: z.string().max(64).optional() }).strict();
  const Join = z.object({ code: z.string().max(12), name: z.string().max(80), avatar: Avatar, taught: z.array(z.enum(Object.keys(MINI) as [MiniId, ...MiniId[]])).max(9).optional() }).strict();
  const Create = z.object({ demo: z.boolean().optional(), history: z.object({ host: z.string().regex(/^[\w-]{16,40}$/), since: z.number().int().min(0), ids: z.array(z.string().max(48)).max(4000) }).strict().optional() }).strict();
  const HOST = new Set(['settings', 'start', 'pause', 'resume', 'skip', 'end', 'replay', 'lobby', 'kick', 'close', 'mini', 'forget']);

  io.on('connection', s => {
    const ip = ipOf(s.handshake.headers, s.handshake.address); const mayTalk = limiter(60, 5000); const done = new Map<string, Ack>();
    const on = (name: string, fn: (d: unknown) => Ack) => s.on(name, (d: unknown, cb: unknown) => { let r: Ack; try { r = mayTalk('x') ? fn(d) : { ok: false, error: 'Slow down a little.', code: 'rate' }; } catch (e) { r = { ok: false, error: e instanceof z.ZodError ? 'That message was not valid.' : 'Something went wrong.', code: 'invalid' }; if (!(e instanceof z.ZodError)) console.error('action failed:', (e as Error).stack); } if (typeof cb === 'function') cb(r); });
    const find = (code: string): Room | Ack => { const r = rooms.get(code.trim().toUpperCase()); if (r) return r; return mayMiss(ip) ? { ok: false, error: 'No room has that code. Check the TV.', code: 'noroom' } : { ok: false, error: 'Too many wrong codes. Wait a minute.', code: 'rate' }; };
    const leave = () => { const old = seats.get(s); seats.delete(s); if (old?.pid && ![...seats.values()].some(x => x.room === old.room && x.pid === old.pid)) old.room.connected(old.pid, false); };
    const sit = (seat: Seat) => { const old = seats.get(s); if (old && (old.room !== seat.room || old.pid !== seat.pid)) leave(); seats.set(s, seat); if (seat.pid) seat.room.connected(seat.pid, true); push(seat.room); };
    on('create', d => {
      const { demo, history: old } = Create.parse(d ?? {});
      if (!mayCreate(ip)) return { ok: false, error: 'Too many new rooms from here. Wait a few minutes.', code: 'rate' }; if (rooms.size >= MAX_ROOMS) sweep(); if (rooms.size >= MAX_ROOMS) return { ok: false, error: 'The house is full. Try again later.' };
      let code: string; do code = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join(''); while (rooms.has(code));
      const room = new Room(code, uid(32), demo ? DEMO : o.bank ?? BANK, realClock, o.seed === undefined ? seeded(randomInt(2 ** 31)) : seeded(o.seed), uid, () => push(room), o.speed ?? 1, demo ? { deck: demoDeck, offer: demoOffer } : undefined, !demo && old ? memories.open(old.host, Math.min(old.since, Date.now()), old.ids) : undefined); rooms.set(code, room); const f = () => history(room); tell.set(room, f); room.memory.watch.add(f); if (demo) { room.settings.length = 'classic'; const play = addBots(room, o.speed ?? 1, roster, undefined, o.bots); room.onChange = () => { push(room); play(); }; } return { ok: true, code, token: room.hostToken };
    });
    /* what time it is here, for devices that have to agree on it */ on('clock', () => ({ ok: true, now: realClock.now() }));
    on('attach', d => {
      const a = Attach.parse(d); const r = find(a.code); if (!(r instanceof Room)) return r;
      if (a.role === 'player') { const p = r.byToken(a.token); if (!p) return { ok: false, error: 'Join with a nickname first.', code: 'token', phase: r.phase } as Ack; sit({ room: r, role: 'player', pid: p.id, host: false }); return { ok: true, playerId: p.id }; }
      const host = !!a.token && a.token === r.hostToken; if (a.role === 'host' && !host) return { ok: false, error: 'This host link is not valid.', code: 'token' }; sit({ room: r, role: a.role, host }); if (host) history(r, s); return { ok: true, host };
    });
    on('peek', d => { const { code } = z.object({ code: z.string().max(12) }).parse(d); const r = find(code); return r instanceof Room ? { ok: true, code: r.code, phase: r.phase, taken: [...r.players.values()].map(p => ({ creature: p.avatar.creature, color: p.avatar.color })), /* somebody who went home may still change their mind */ full: r.players.size >= MAX && ![...r.players.keys()].some(id => r.hasQuit(id)) } : r; });
    on('join', d => { const j = Join.parse(d); const r = find(j.code); if (!(r instanceof Room)) return r; const seat = seats.get(s); if (seat?.room === r && seat.pid) return { ok: false, error: 'You are already in this room.', code: 'dup' }; const a = r.join(j.name, j.avatar, j.taught); if (a.ok) sit({ room: r, role: 'player', pid: a.playerId as string, host: false }); return a; });
    // Five taps in the lobby: the whole room may now pick from the secret characters.
    on('roster', () => { const seat = seats.get(s); if (!seat?.pid) return { ok: false, error: 'Join the room first.', code: 'gone' }; if (seat.room.phase !== 'LOBBY') return { ok: false, error: 'Characters can only be changed in the lobby.' }; if (!roster) return { ok: false, error: 'The secret characters are not on this server.', code: 'none' }; seat.room.openRoster(roster.list, roster.extra); return { ok: true }; });
    on('act', d => {
      const m = Msg.parse(d); const seat = seats.get(s); if (!seat || seat.room.code !== m.code) return { ok: false, error: 'You are not in this room.', code: 'gone' };
      const prev = done.get(m.actionId); if (prev) return prev; let r: Ack;
      if (HOST.has(m.type)) { if (!seat.host) r = { ok: false, error: 'Only the host can do that.', code: 'role' }; else if (m.type === 'close') { close(seat.room, 'The host closed this room.'); r = { ok: true }; } else r = seat.room.host(m.type, m); }
      else r = seat.pid ? seat.room.act(seat.pid, m.type, m) : { ok: false, error: 'Only players can do that.', code: 'role' };
      done.set(m.actionId, r); if (done.size > 60) done.delete(done.keys().next().value!); return r;
    });
    s.on('disconnect', leave);
  });
  const port = o.port ?? Number(process.env.PORT ?? 3000); await new Promise<void>(ok => http.listen(port, o.host ?? '0.0.0.0', ok)); const actual = (http.address() as { port: number }).port;
  if (!o.quiet) { console.log(`\nLittle Devils is awake.\n  On this computer:  http://localhost:${actual}`); for (const i of Object.values(networkInterfaces()).flat()) if (i && i.family === 'IPv4' && !i.internal) console.log(`  On your Wi-Fi:     http://${i.address}:${actual}`); console.log(''); }
  return { port: actual, rooms, sweep, /** Tests only: breaks a player's connection the way bad Wi-Fi does. */ cut: (pid: string) => { for (const [s, x] of seats) if (x.pid === pid) s.conn.close(); }, close: () => new Promise<void>(ok => { clearInterval(sweeper); for (const r of rooms.values()) r.dispose(); io.close(() => ok()); }) };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // The faster clock exists for automated tests only.
  const speed = process.env.NODE_ENV === 'test' ? Number(process.env.TEST_SPEED ?? 1) : 1;
  void startServer({ dev: process.argv.includes('--dev'), speed, createLimit: process.env.NODE_ENV === 'test' ? 500 : undefined });
}
