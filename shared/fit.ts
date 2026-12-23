// Pure geometry for placing a face in a character's opening. All output is in fractions of the square photo slot, 0 to 1.
export interface P { x: number; y: number }
/** What the face finder saw, in pixels of the source picture. */
export interface Spot { oval: P[]; eyeL: P; eyeR: P; chin: P; top: P }
export interface Pose { x: number; y: number; zoom: number; turn: number; flip: boolean; /** A slight widening, 1 to 1.08, for openings wider than any face. */ wide?: number }
export interface Opening { rx: number; ry: number }
/** The photo slot is a square a little larger than the opening. devil.tsx uses the same number. */
export const slot = (a: Opening) => 2.03 * Math.max(a.rx, a.ry);
export const half = (a: Opening) => ({ x: a.rx / slot(a), y: a.ry / slot(a) });
export const ZOOM = { min: .6, max: 8 };
/** Closer than "whole picture": without a face finder this is the size most arm's-length selfies need. */
export const START: Pose = { x: 0, y: 0, zoom: 1.45, turn: 0, flip: false };
/** Where the drawn guide puts the eyes and chin, as a share of the opening's half height. */
export const EYES = -.24, CHIN = .97;
export function place(p: P, w: number, h: number, q: Pose): P { const k = q.zoom / Math.min(w, h), t = q.turn * Math.PI / 180, x = (p.x - w / 2) * k * (q.flip ? -1 : 1), y = (p.y - h / 2) * k; return { x: .5 + q.x + (x * Math.cos(t) - y * Math.sin(t)) * (q.wide ?? 1), y: .5 + q.y + x * Math.sin(t) + y * Math.cos(t) }; }
/** Levels the eyes, puts the chin at the bottom of the opening and makes the face fill it. */
export function fit(s: Spot, w: number, h: number, a: Opening, flip: boolean): Pose {
  const m = half(a), d = flip ? -1 : 1; let l = s.eyeL, r = s.eyeR; if (l.x > r.x) [l, r] = [r, l]; const roll = Math.atan2(r.y - l.y, r.x - l.x) * d; const turn = -roll * 180 / Math.PI;
  const flat: Pose = { x: 0, y: 0, zoom: 1, turn, flip }; const o = s.oval.map(p => place(p, w, h, flat)), eyes = place({ x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 }, w, h, flat), chin = place(s.chin, w, h, flat);
  const xs = o.map(p => p.x), left = Math.min(...xs), right = Math.max(...xs), wide = right - left, deep = Math.max(.02, chin.y - eyes.y);
  // The face has to reach both sides of the opening: an empty strip next to the cheeks looks like a sticker in a hole. Eyes to chin sets the
  // smallest size, a wide opening makes it grow (the forehead and the tip of the chin may leave), and the last bit is a slight widening.
  const tall = (CHIN - EYES) * m.y / deep, full = 1.06 * 2 * m.x / wide; const k = full > tall ? Math.min(full, tall * 1.32) : Math.min(tall, full * 1.1); const zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, k)); const stretch = Math.min(1.08, Math.max(1, full / zoom));
  const mid = (left + right) / 2 * .6 + eyes.x * .4; const eyeY = .5 + EYES * m.y - (zoom / tall - 1) * deep * tall * .55;
  return { x: -(mid - .5) * zoom * stretch, y: eyeY - .5 - (eyes.y - .5) * zoom, zoom, turn, flip, wide: stretch };
}
/** Spreads a cheek out to the rim. `d` is the distance from the middle of the face, `rim` where the opening ends, `face` where the face ends.
 *  Gives the distance to read from: the middle (eyes, nose, mouth) hardly moves, and the outer cheek does the stretching. */
export const spread = (d: number, rim: number, face: number) => { if (rim <= 0 || face >= rim) return d; const lack = rim - Math.max(face, rim * .62), u = Math.min(1.2, d / rim); return d - lack * u * u; };
/** Brightness correction from the face alone. Small on purpose: a face must stay the same face and the same skin. */
export interface Tone { gamma: number; low: number; gain: number; r: number; b: number; sat: number }
export const PLAIN: Tone = { gamma: 1, low: 0, gain: 1, r: 1, b: 1, sat: 1 };
export function tone(luma: number[], r: number, g: number, b: number): Tone {
  if (luma.length < 20) return PLAIN; const s = [...luma].sort((x, y) => x - y), at = (q: number) => s[Math.floor(q * (s.length - 1))] / 255; const lo = at(.03), hi = at(.97), md = at(.5);
  const low = Math.min(.14, Math.max(0, lo - .05)) * .8, gain = Math.min(1.25, Math.max(1, .45 / Math.max(.05, hi - lo))); const mid = Math.min(.98, Math.max(.03, (md - low) / (1 - low))); const want = Math.min(.64, Math.max(.4, mid)); const gamma = Math.min(1.3, Math.max(.48, Math.log(want) / Math.log(mid)));
  // Skin is never bluer than it is red, whoever it belongs to. If the picture says so, the light is to blame.
  const cast = Math.min(.13, Math.max(0, (b * 1.2 - r) / Math.max(1, g) * .5)); return { gamma, low, gain, r: 1 + cast, b: 1 - cast, sat: Math.max(.72, 1 - Math.max(0, 1 - gamma) * .4 - (gain - 1) * .5) };
}
export const curve = (t: Tone, tint: number) => { const o = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const v = Math.pow(Math.max(0, i / 255 - t.low) / (1 - t.low), t.gamma); o[i] = 255 * (.5 + (v - .5) * t.gain) * tint; } return o; };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const blend = (a: Pose, b: Pose, k: number): Pose => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), zoom: mix(a.zoom, b.zoom, k), turn: mix(a.turn, b.turn, k), flip: b.flip, wide: mix(a.wide ?? 1, b.wide ?? 1, k) });
export const blendTone = (a: Tone, b: Tone, k: number): Tone => ({ gamma: mix(a.gamma, b.gamma, k), low: mix(a.low, b.low, k), gain: mix(a.gain, b.gain, k), r: mix(a.r, b.r, k), b: mix(a.b, b.b, k), sat: mix(a.sat, b.sat, k) });
/** Keeps the soft edge inside the picture when part of the face was outside the camera. */
export const inside = (p: P, w: number, h: number, zoom: number): P => { const m = .06 * Math.min(w, h) / zoom; return { x: Math.max(m, Math.min(w - m, p.x)), y: Math.max(m, Math.min(h - m, p.y)) }; };
export const cut = (s: Spot, w: number, h: number) => s.oval.some(p => p.x < 0 || p.y < -h * .02 || p.x > w || p.y > h);
