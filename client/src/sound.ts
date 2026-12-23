// The TV's sound: voice, music and effects, each on its own bus. Effects are files made by scripts/effects.py; the simple live ones below stand in when a file is missing.
import { TRACKS, type Track, type Song } from '../../shared/music'; import { CALLS } from '../../shared/voice';
let ctx: AudioContext | null = null, master: GainNode | null = null, out: GainNode | null = null, voiceBus: GainNode | null = null, musicBus: GainNode | null = null, stage: GainNode | null = null, loop = 0; let muted = false, level = .7;
export const unlock = () => { if (!ctx) { const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return; ctx = new C(); master = ctx.createGain(); master.gain.value = muted ? 0 : level; const lid = ctx.createDynamicsCompressor(); lid.threshold.value = -5; lid.knee.value = 4; lid.ratio.value = 14; lid.attack.value = .003; lid.release.value = .2; master.connect(lid); lid.connect(ctx.destination); const bus = () => { const g = ctx!.createGain(); g.connect(master!); return g; }; out = bus(); voiceBus = bus(); musicBus = bus(); stage = ctx.createGain(); stage.connect(musicBus); } void ctx.resume(); };
export const setVolume = (v: number, m: boolean) => { level = v; muted = m; if (master && ctx) master.gain.setTargetAtTime(m ? 0 : v, ctx.currentTime, .03); };
export const ready = () => !!ctx && ctx.state === 'running';
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
function note(n: number, at: number, len: number, vol: number, type: OscillatorType, bite: number) { if (!ctx || !out) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = type; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.setValueAtTime(hz(n) * bite, t); f.frequency.exponentialRampToValueAtTime(hz(n) * 1.2, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); }
const pluck = (n: number, at = 0, vol = .22) => note(n, at, .5, vol, 'sawtooth', 6); const bell = (n: number, at = 0, vol = .14) => { note(n, at, 1.1, vol, 'sine', 8); note(n + 24, at, .4, vol * .3, 'sine', 8); };
const knock = (at = 0, n = 45, vol = .3) => note(n, at, .12, vol, 'triangle', 3); const slide = (a: number, b: number, at: number, len: number, vol = .16) => { if (!ctx || !out) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hz(a), t); o.frequency.exponentialRampToValueAtTime(hz(b), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len); };
export const cue = {
  join: () => { pluck(62); pluck(69, .09); }, tick: () => knock(0, 57, .14), last: () => { knock(0, 64, .24); }, count: () => { knock(); bell(74, 0, .08); },
  intro: () => { [50, 57, 62, 65, 61].forEach((n, i) => pluck(n, i * .13)); knock(.7, 38); }, question: () => { pluck(57); pluck(60, .1); pluck(63, .2); }, lock: () => { knock(0, 43); knock(.11, 40); },
  reveal: () => { [62, 65, 68, 71].forEach((n, i) => pluck(n, i * .06, .13)); }, right: () => { [69, 73, 76, 81].forEach((n, i) => bell(n, i * .08)); }, wrong: () => { slide(60, 53, 0, .3); slide(56, 44, .3, .55); knock(.86, 36); },
  mild: () => { bell(69); pluck(64, .12); pluck(68, .24); }, ice: () => { [88, 93, 86, 95].forEach((n, i) => bell(n, i * .05, .08)); }, wobble: () => { slide(60, 68, 0, .2); slide(68, 58, .2, .2); slide(58, 66, .4, .25); }, thief: () => { knock(0, 50, .14); knock(.12, 52, .14); bell(88, .3, .1); bell(93, .36, .1); }, mirror: () => { bell(81); bell(80, .1); bell(76, .2); }, double: () => { knock(0, 40); knock(.16, 40); pluck(57, .16); },
  board: () => { [57, 60, 64, 69].forEach((n, i) => pluck(n, i * .11, .14)); }, final: () => { slide(45, 38, 0, 1.2, .2); bell(62, .5); bell(61, 1); }, podium: () => { [62, 66, 69, 74, 73, 74, 78, 81].forEach((n, i) => { pluck(n, i * .14); if (i % 2) knock(i * .14, 45, .16); }); [74, 78, 81, 86].forEach(n => bell(n, 1.2)); },
};
/** Newer moments, and the live sound that stands in for each. */
const newer = { ready: 'join', tap: null, lie: 'tick', truth: 'right', settle: null, earned: 'mild', shuffle: 'board', deal: 'join', smoke: 'wrong', luck: 'mild', voodoo: 'final', exact: 'right', crack: 'tick', shatter: 'ice' } as const;
export type Cue = keyof typeof cue | keyof typeof newer; const samples = new Map<Cue, AudioBuffer>();
export async function loadEffects(only?: Cue[]) { await Promise.all((only ?? [...Object.keys(cue), ...Object.keys(newer)] as Cue[]).map(async c => { if (!ctx || samples.has(c)) return; try { const r = await fetch(`/sfx/${c}.mp3?${EDITION}`); if (!r.ok) return; const raw = await r.arrayBuffer(); samples.set(c, await new Promise<AudioBuffer>((ok, no) => { (ctx!.decodeAudioData(raw, ok, no) as Promise<AudioBuffer> | undefined)?.catch(() => { /* told through no */ }); })); } catch { /* the live sound stands in */ } })); }
export const play = (c: Cue) => { if (!ready() || muted || !ctx || !out) return; const b = samples.get(c); if (b) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(out); s.start(); return; } const live = c in newer ? newer[c as keyof typeof newer] : c as keyof typeof cue; if (live) cue[live](); };
/** A sneaky pizzicato waltz for the lobby. */
export const lobby = (on: boolean) => { clearInterval(loop); loop = 0; if (!on) return; const bass = [38, 45, 43, 38, 46, 43, 45, 45], top = [[62, 65], [61, 64], [58, 62], [57, 62], [62, 65], [58, 62], [61, 64], [61, 67]], tune = [74, 0, 73, 0, 69, 70, 73, 0]; let bar = 0; const go = () => { if (!ready() || muted || document.hidden) return; const b = bar++ % 8; pluck(bass[b], 0, .13); for (const k of [.42, .84]) for (const n of top[b]) pluck(n, k, .035); if (tune[b]) bell(tune[b], .42, .035); }; go(); loop = window.setInterval(go, 1260); };

/** Goes up whenever recordings are replaced, so a TV never keeps old ones. */
const EDITION = 'v6';
/** The music leans back or steps forward with the scene. Never a cut: a breath down, a slower swell up. */
let strength = 1; export const swell = (to: number) => { const up = to > strength; strength = to; if (ctx && stage) stage.gain.setTargetAtTime(to, ctx.currentTime, up ? .35 : .16); };
/** Two low thuds, for the final bet. */
export const heart = (near: boolean) => { if (!ready() || muted) return; knock(0, 43, near ? .3 : .2); knock(.2, 40, near ? .24 : .15); };
/** While the host talks, the music steps back and the effects a little. */
const duck = (on: boolean) => { if (!ctx) return; musicBus?.gain.setTargetAtTime(on ? .4 : 1, ctx.currentTime, on ? .1 : .45); out?.gain.setTargetAtTime(on ? .62 : 1, ctx.currentTime, on ? .05 : .2); };

// ---- the host's voice: short recordings from this server, fetched once the TV may make sound ----
// They wait in memory as files. Only the next few are unpacked, because a TV has little room.
const raws = new Map<string, ArrayBuffer>(), tapes = new Map<string, AudioBuffer>(); const asked = new Set<string>(); let talk: { file: string; src: AudioBufferSourceNode; g: GainNode; end: number } | null = null, wanted = ''; const ears = new Set<() => void>(); const tell = () => ears.forEach(f => f());
/** A name whose recording never arrived is called something neutral. */
const real = (file: string) => file[0] === '@' && !file.includes('/') && !raws.has(file) ? `call-${CALLS.length}` : file;
export const onVoice = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; }; export const talking = () => talk?.file ?? '';
/** True when this line will be heard, so it does not have to be written. */
export const voiced = (file: string) => ready() && !muted && level > 0 && raws.has(real(file));
const decode = (raw: ArrayBuffer) => new Promise<AudioBuffer>((ok, no) => { (ctx!.decodeAudioData(raw.slice(0), ok, no) as Promise<AudioBuffer> | undefined)?.catch(() => { /* told through no */ }); });
export async function loadVoice(files: string[], at?: { code: string; token: string }) { for (const f of files) { if (!ctx || asked.has(f)) continue; asked.add(f); try { const r = f[0] === '@' ? await fetch(`/api/roster/${at!.code}/${f.slice(1)}${f.includes('/') ? '' : '/voice'}`, { headers: { 'x-token': at!.token }, cache: 'no-store' }) : await fetch(`/voice/${f}.mp3?${EDITION}`); if (!r.ok) throw new Error('voice'); raws.set(f, await r.arrayBuffer()); tell(); } catch { asked.delete(f); } } }
/** Unpack what the coming scene will say. */
export async function cueUp(files: string[]) { for (const f of files.map(real)) { const raw = raws.get(f); if (!ctx || !raw || tapes.has(f)) continue; try { const b = await decode(raw); for (const k of tapes.keys()) { if (tapes.size < 24) break; if (!files.includes(k) && talk?.file !== k) tapes.delete(k); } tapes.set(f, b); } catch { raws.delete(f); } } }
export const hush = () => { wanted = ''; if (!talk || !ctx) return; const t = talk; talk = null; duck(false); t.g.gain.setTargetAtTime(0, ctx.currentTime, .07); try { t.src.stop(ctx.currentTime + .35); } catch { /* already over */ } tell(); };
/** The scene is over: a last word may finish, a speech may not. */
export const wrapUp = () => { if (talk && ctx && talk.end - ctx.currentTime > 1.6) hush(); };
export async function speak(name: string) { if (!voiced(name) || !ctx || !out) return; const file = real(name); hush(); wanted = file; if (!tapes.has(file)) { await cueUp([file]); if (wanted !== file || !tapes.has(file)) return; } const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = tapes.get(file)!; g.gain.value = 1.25; src.connect(g); g.connect(voiceBus!); duck(true); const me = { file, src, g, end: ctx.currentTime + src.buffer.duration }; talk = me; src.onended = () => { if (talk === me) { talk = null; duck(false); tell(); } }; src.start(); tell(); }

// ---- the music: one track at a time, melting into the next ----
// Files wait in memory as they are (small). Only the few in use are unpacked, because a TV has little room and an unpacked minute is over 20 MB.
const files = new Map<Song, ArrayBuffer[]>(); const reels = new Map<Song, AudioBuffer>(); const missing = new Set<Song>(); const spot = new Map<Song, number>(); const ROOM = 2;
let now: { song: Song; src: AudioBufferSourceNode; g: GainNode; began: number } | null = null, want: Song | null = null;
const grab = async (s: Song, type: string) => { const r = await fetch(`/music/${TRACKS[s].file}.${type}?${EDITION}`); if (!r.ok || !/audio|ogg/.test(r.headers.get('content-type') ?? '')) throw new Error('music'); return r.arrayBuffer(); };
const unpack = (raw: ArrayBuffer) => new Promise<AudioBuffer>((ok, no) => { (ctx!.decodeAudioData(raw.slice(0), ok, no) as Promise<AudioBuffer> | undefined)?.catch(() => { /* told through no */ }); });
const busy = new Map<Song, Promise<void>>();
/** Get a track ready to play. Falls back to the next file type when the TV cannot read the first. */
export function reel(s: Song): Promise<void> { if (!ctx || missing.has(s)) return Promise.resolve(); if (reels.has(s)) { const b = reels.get(s)!; reels.delete(s); reels.set(s, b); return Promise.resolve(); }
  const going = busy.get(s); if (going) return going; const job = (async () => { for (const [i, type] of TRACKS[s].types.entries()) { try { const raw = files.get(s)?.[i] ?? await grab(s, type); files.set(s, Object.assign([], files.get(s), { [i]: raw })); const b = await unpack(raw); for (const k of [...reels.keys()]) if (reels.size >= ROOM && k !== now?.song && k !== want) reels.delete(k); reels.set(s, b); return; } catch { /* try the next type */ } } missing.add(s); })().finally(() => busy.delete(s)); busy.set(s, job); return job; }
/** Fetch the files early, without unpacking them. */
export async function loadMusic() { for (const s of Object.keys(TRACKS) as Song[]) if (!files.has(s) && !reels.has(s)) try { files.set(s, [await grab(s, TRACKS[s].types[0])]); } catch { /* asked again when needed */ } }
/** Where a track is right now, so it can go on from there later. */
export const playing = () => now?.song ?? null;
const place = (n: NonNullable<typeof now>) => { const l = (TRACKS[n.song] as { loop?: readonly number[] }).loop, at = ctx!.currentTime - n.began; return !l ? null : at < l[1] ? at : l[0] + (at - l[1]) % (l[1] - l[0]); };
const fadeOut = (fade: number) => { if (!now || !ctx) return; const old = now, at = place(old); now = null; if (at !== null) spot.set(old.song, at); old.g.gain.cancelScheduledValues(ctx.currentTime); old.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 2); try { old.src.stop(ctx.currentTime + fade * 3); } catch { /* already over */ } };
/** Start, swap or stop (null) the music. The old track plays on until the next one is unpacked, then the two cross over. A bed goes on from where it stopped, so it never starts over at every question. The synthesised waltz plays in the lobby only when the recording is not there. */
export async function music(s: Song | null, fade = .5) {
  want = s; if (!s) { fadeOut(fade); lobby(false); return; } if (s !== 'lobby') lobby(false); if (!ctx || now?.song === s) return;
  await reel(s); if (want !== s || !ctx || !stage || (now as { song: Song } | null)?.song === s) return; const b = reels.get(s); if (!b) { if (s === 'victory') void music('lobby', 1.6); else { if (s === 'lobby') { fadeOut(fade); lobby(true); } /* a bed that is missing leaves the last one playing */ } return; }
  /* a new game starts its beds afresh */ const from = now && s === 'lobby' ? 0 : spot.get(s) ?? 0; fadeOut(fade); if (s === 'lobby') spot.clear(); lobby(false);
  const t = TRACKS[s] as Track, src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b; if (t.loop) { src.loop = true; src.loopStart = t.loop[0]; src.loopEnd = Math.min(t.loop[1], b.duration); } g.gain.setValueAtTime(.0001, ctx.currentTime); g.gain.setTargetAtTime(t.gain, ctx.currentTime, t.loop ? fade / 2.5 : .05); src.connect(g); g.connect(stage); src.start(0, from); const me = { song: s, src, g, began: ctx.currentTime - from }; now = me; if (!t.then) return;
  /* never leave the room in silence after the finale: the theme rises out of its last seconds */
  const next = t.then, over = () => { if (want === s && now === me) void music(next, 1.6); }; void reel(next); const timer = window.setTimeout(over, Math.max(0, b.duration * 1000 - 2500)); src.onended = () => { clearTimeout(timer); over(); };
}
