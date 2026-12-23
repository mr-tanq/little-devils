import { describe, expect, it } from 'vitest'; import manifest from '../../client/src/art/manifest.json' with { type: 'json' };
import { CHIN, curve, cut, EYES, fit, half, inside, place, PLAIN, spread, tone, type Spot } from '../../shared/fit.js';
/** A plain egg-shaped face: middle, half width, tilt in degrees. */
const face = (cx: number, cy: number, r: number, tilt = 0): Spot => { const t = tilt * Math.PI / 180, at = (x: number, y: number) => ({ x: cx + (x * Math.cos(t) - y * Math.sin(t)) * r, y: cy + (x * Math.sin(t) + y * Math.cos(t)) * r }); return { oval: Array.from({ length: 36 }, (_, i) => at(Math.sin(i * Math.PI / 18), -1.33 * Math.cos(i * Math.PI / 18))), eyeL: at(-.42, -.2), eyeR: at(.42, -.2), chin: at(0, 1.33), top: at(0, -1.33) }; };
describe('fitting a face into a character', () => {
  for (const c of manifest.creatures) it(`${c.name}: level eyes, chin inside, face centred, for any size, place, tilt and mirror`, () => {
    const m = half(c.aperture); for (const [w, h] of [[960, 1280], [1280, 720], [720, 1280], [960, 960]]) for (const r of [60, 130, 230]) for (const tilt of [-35, 0, 20]) for (const flip of [true, false]) for (const [u, v] of [[.5, .5], [.25, .35], [.8, .6]]) {
      const s = face(w * u, h * v, r, tilt), p = fit(s, w, h, c.aperture, flip); const a = place(s.eyeL, w, h, p), b = place(s.eyeR, w, h, p), chin = place(s.chin, w, h, p); expect(Math.abs(a.y - b.y)).toBeLessThan(.002); expect(Math.abs((a.x + b.x) / 2 - .5)).toBeLessThan(.02);
      expect(chin.y).toBeGreaterThan(.5 + m.y * (CHIN - .15)); expect(chin.y).toBeLessThan(.5 + m.y * 1.16); const eye = ((a.y + b.y) / 2 - .5) / m.y; expect(eye).toBeLessThan(EYES + .02); expect(eye).toBeGreaterThan(EYES - .28); expect(flip ? a.x > b.x : a.x < b.x).toBe(true); const xs = s.oval.map(q => place(q, w, h, p).x); expect((Math.max(...xs) - Math.min(...xs)) / (2 * m.x)).toBeGreaterThan(.95); expect(p.wide).toBeGreaterThanOrEqual(1); expect(p.wide).toBeLessThanOrEqual(1.08); } });
  it('spreads only the cheeks, never folds and ends at the rim', () => { for (const face of [40, 65, 80, 99]) { let last = -1; for (let d = 0; d <= 100; d++) { const s = spread(d, 100, face); expect(s).toBeGreaterThan(last); last = s; } expect(last).toBeCloseTo(Math.max(62, face)); expect(spread(35, 100, face)).toBeGreaterThan(30); } expect(spread(50, 100, 120)).toBe(50); });
  it('knows when a face leaves the picture and keeps its edge inside', () => { expect(cut(face(500, 500, 100), 1000, 1000)).toBe(false); expect(cut(face(500, 950, 100), 1000, 1000)).toBe(true); expect(inside({ x: -50, y: 2000 }, 1000, 1000, 2)).toEqual({ x: 30, y: 970 }); });
});
describe('light', () => {
  const spread = (lo: number, hi: number) => Array.from({ length: 100 }, (_, i) => lo + (hi - lo) * i / 99);
  it('leaves a well lit face alone', () => { const t = tone(spread(40, 215), 150, 120, 100); expect(t.gamma).toBeCloseTo(1, 1); expect(t.gain).toBe(1); expect(t.r).toBe(1); expect(t.sat).toBeCloseTo(1, 1); });
  it('lifts a dark face without turning it pale', () => { const t = tone(spread(15, 90), 60, 45, 38), c = curve(t, 1); expect(c[52]).toBeGreaterThan(70); expect(c[52]).toBeLessThan(125); });
  it('keeps black to white in order and handles nothing at all', () => { const c = curve(tone(spread(90, 130), 100, 110, 125), 1); for (let i = 1; i < 256; i++) expect(c[i]).toBeGreaterThanOrEqual(c[i - 1]); expect(tone([], 0, 0, 0)).toEqual(PLAIN); });
});
