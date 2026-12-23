// Finds a face on this phone. The files come from our own server and no picture ever leaves this module.
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { curve, half, inside, place, spread, PLAIN, tone, type Opening, type P, type Pose, type Spot, type Tone } from '../../shared/fit';
let loading: Promise<FaceLandmarker | null> | null = null; let mode: 'IMAGE' | 'VIDEO' = 'VIDEO'; let last = 0;
/** Null when this phone cannot run it. Everything still works by hand then. */
export function finder(): Promise<FaceLandmarker | null> {
  return loading ??= (async () => {
    try {
      if (typeof WebAssembly !== 'object') return null; const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision'); const kind = await FilesetResolver.isSimdSupported() ? '' : '_nosimd';
      return await FaceLandmarker.createFromOptions({ wasmLoaderPath: `/face/vision_wasm${kind}_internal.js`, wasmBinaryPath: `/face/vision_wasm${kind}_internal.wasm` }, { baseOptions: { modelAssetPath: '/face/face_landmarker.task', delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 1 });
    } catch (e) { console.info('Face finder is not available, using manual mode.', (e as Error)?.message); loading = null; return null; }
  })();
}
const RING = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
type Pic = HTMLCanvasElement;
const read = (l: P[] | undefined, w: number, h: number, dx = 0, dy = 0): Spot | null => { if (!l || l.length < 455) return null; const at = (i: number) => ({ x: l[i].x * w + dx, y: l[i].y * h + dy }); const mid = (a: number, b: number) => { const p = at(a), q = at(b); return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }; return { oval: RING.map(at), eyeL: mid(33, 133), eyeR: mid(362, 263), chin: at(152), top: at(10) }; };
let little: HTMLCanvasElement | null = null;
/** Follows a face in live video. A small copy is enough to find it and much kinder to older phones. */
export function track(f: FaceLandmarker, c: Pic): Spot | null { try { if (mode !== 'VIDEO') { void f.setOptions({ runningMode: 'VIDEO' }); mode = 'VIDEO'; } last = Math.max(last + 1, performance.now()); little ??= document.createElement('canvas'); const k = Math.min(1, 480 / Math.max(c.width, c.height)); const w = Math.round(c.width * k), h = Math.round(c.height * k); if (little.width !== w || little.height !== h) { little.width = w; little.height = h; } little.getContext('2d', { willReadFrequently: true })!.drawImage(c, 0, 0, w, h); return read(f.detectForVideo(little, last).faceLandmarks[0], c.width, c.height); } catch { return null; } }
/** One still picture. A small face in a large picture is looked for again in overlapping parts. */
export async function search(f: FaceLandmarker, c: Pic): Promise<Spot | null> {
  try {
    if (mode !== 'IMAGE') { await f.setOptions({ runningMode: 'IMAGE' }); mode = 'IMAGE'; } const all = read(f.detect(c).faceLandmarks[0], c.width, c.height); if (all) return all;
    const n = Math.round(Math.min(c.width, c.height) * .6), t = document.createElement('canvas'); t.width = t.height = n; const g = t.getContext('2d')!;
    for (const [u, v] of [[.5, .3], [.5, .6], [.15, .3], [.85, .3], [.5, 0], [.5, 1], [0, 0], [1, 0], [0, 1], [1, 1]]) { const x = (c.width - n) * u, y = (c.height - n) * v; g.drawImage(c, x, y, n, n, 0, 0, n, n); const s = read(f.detect(t).faceLandmarks[0], n, n, x, y); if (s) return s; }
  } catch { /* manual mode */ } return null;
}

export interface Shot { pose: Pose; spot: Spot | null; tone: Tone }
let mask: HTMLCanvasElement | null = null, glow: HTMLCanvasElement | null = null;
/** The one way a photo is drawn: live preview, frozen picture and upload all come through here. */
export function paint(to: Pic, src: Pic, s: Shot, a: Opening) {
  const g = to.getContext('2d', { willReadFrequently: true })!, n = to.width, w = src.width, h = src.height, p = s.pose, k = n / Math.min(w, h) * p.zoom;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1d1216'; g.fillRect(0, 0, n, n); g.translate(n / 2 + p.x * n, n / 2 + p.y * n); g.scale(p.wide ?? 1, 1); g.rotate(p.turn * Math.PI / 180); g.scale(k * (p.flip ? -1 : 1), k); g.imageSmoothingQuality = 'high'; g.drawImage(src, -w / 2, -h / 2); g.setTransform(1, 0, 0, 1, 0, 0);
  const t = s.tone, d = g.getImageData(0, 0, n, n), px = d.data, R = curve(t, t.r), G = curve(t, 1), B = curve(t, t.b); for (let i = 0; i < px.length; i += 4) { const r = R[px[i]], e = G[px[i + 1]], b = B[px[i + 2]], l = (r * .3 + e * .59 + b * .11) * (1 - t.sat); px[i] = r * t.sat + l; px[i + 1] = e * t.sat + l; px[i + 2] = b * t.sat + l; }
  if (!s.spot) { g.putImageData(d, 0, 0); return; }
  // The costume: keep the face itself, let its edge melt into its own skin colour, and fall into shadow under the hood.
  const ring = s.spot.oval.map(q => place(inside(q, w, h, p.zoom), w, h, p)); const c = { x: 0, y: 0 }; for (const q of ring) { c.x += q.x / ring.length; c.y += q.y / ring.length; }
  const seen: number[][] = []; for (const i of [5, 7, 8, 9, 10, 11, 25, 26, 27, 28, 29, 31]) { const q = ring[i], x = Math.round((c.x + (q.x - c.x) * .62) * n), y = Math.round((c.y + (q.y - c.y) * .62) * n); if (x < 1 || y < 1 || x >= n - 1 || y >= n - 1) continue; const j = (y * n + x) * 4; seen.push([px[j], px[j + 1], px[j + 2]]); }
  seen.sort((u, v) => u[0] + u[1] + u[2] - v[0] - v[1] - v[2]); const skin = seen[seen.length >> 1] ?? [150, 110, 95]; // the middle one, so a bright window or a dark beard does not decide
  g.putImageData(d, 0, 0); const col = (f: number) => `rgb(${skin.map(v => Math.round(v * f)).join(',')})`;
  mask ??= document.createElement('canvas'); if (mask.width !== n) mask.width = mask.height = n; const e = mask.getContext('2d')!; e.setTransform(1, 0, 0, 1, 0, 0); e.clearRect(0, 0, n, n); const soft = n * .035, far = n * 4;
  e.shadowColor = '#000'; e.shadowBlur = soft * 2; e.shadowOffsetX = far; e.fillStyle = '#000'; e.beginPath(); ring.forEach((q, i) => { const x = (c.x + (q.x - c.x) * .94) * n - far, y = (c.y + (q.y - c.y) * .985) * n; if (i) e.lineTo(x, y); else e.moveTo(x, y); }); e.closePath(); e.fill();
  g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0);
  // Row by row, a cheek that stops short of the rim is spread out to it.
  const v = half(a), im = g.getImageData(0, 0, n, n), out = im.data, from = new Uint8ClampedArray(out), glare = (skin[0] + skin[1] + skin[2]) * 1.3, mx = c.x * n;
  for (let y = 0; y < n; y++) {
    const dy = ((y + .5) / n - .5) / v.y; if (Math.abs(dy) >= 1) continue; const rim = Math.sqrt(1 - dy * dy) * v.x * 1.02 * n; let L = mx, R = mx; const yy = (y + .5) / n;
    for (let i = 0; i < ring.length; i++) { const q = ring[i], z = ring[(i + 1) % ring.length]; if ((q.y > yy) === (z.y > yy)) continue; const x = (q.x + (z.x - q.x) * (yy - q.y) / (z.y - q.y)) * n; L = Math.min(L, x); R = Math.max(R, x); }
    for (const [dir, edge, face] of [[-1, mx - (n / 2 - rim), (mx - L) * .9], [1, n / 2 + rim - mx, (R - mx) * .9]]) { if (face >= edge) continue;
      for (let d = 0; ; d++) { const x = Math.round(mx + dir * d); if (x < 0 || x >= n) break; const s = Math.max(0, Math.min(n - 1.001, mx + dir * spread(d, edge, face))), x0 = Math.floor(s), k = s - x0, o = (y * n + x) * 4, p = (y * n + x0) * 4; const far = Math.max(0, Math.min(1, (d / edge - .55) / .35)); let sum = 0;
        for (let j = 0; j < 4; j++) out[o + j] = from[p + j] * (1 - k) + from[p + 4 + j] * k; for (let j = 0; j < 3; j++) sum += out[o + j]; if (far && sum > glare) { const t = far * .75 * (1 - glare / sum) / .3; const m = Math.min(.8, t); for (let j = 0; j < 3; j++) out[o + j] += (skin[j] * 1.12 - out[o + j]) * m; } } }
  }
  g.putImageData(im, 0, 0);
  // Whatever the face does not reach carries on in the colours next to it: soft, larger copies of the face itself, evened out with its skin tone.
  const m = 40; glow ??= document.createElement('canvas'); glow.width = glow.height = m; const b = glow.getContext('2d')!; b.imageSmoothingQuality = 'high'; b.drawImage(to, 0, 0, m, m); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = .55; b.fillStyle = col(.94); b.fillRect(0, 0, m, m); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
  g.globalCompositeOperation = 'destination-over'; for (const z of [1.08, 1.2, 1.4]) g.drawImage(glow, (c.x - c.x * z) * n, (c.y - c.y * z) * n, n * z, n * z); g.fillStyle = col(.86); g.fillRect(0, 0, n, n);
  // The rim of the costume throws a thin shadow, in the shape of the opening.
  g.globalCompositeOperation = 'source-over'; g.save(); g.translate(n / 2, n / 2); g.scale(v.x, v.y); const f = g.createRadialGradient(0, 0, n * .74, 0, 0, n * 1.04); f.addColorStop(0, 'rgba(38,14,16,0)'); f.addColorStop(.6, 'rgba(38,14,16,.16)'); f.addColorStop(1, 'rgba(30,10,14,.62)'); g.fillStyle = f; g.fillRect(-n * 2, -n * 2, n * 4, n * 4); g.restore();
}
const small = typeof document === 'undefined' ? null : document.createElement('canvas');
/** Reads light and colour from the middle of the face, or from the middle of the picture. */
export function measure(src: Pic, s: Spot | null, pose: Pose): Tone {
  if (!small) return PLAIN; const n = 64; small.width = small.height = n; const g = small.getContext('2d', { willReadFrequently: true })!; let x: number, y: number, r: number;
  if (s) { const xs = s.oval.map(p => p.x), l = Math.min(...xs), e = Math.max(...xs); r = (e - l) * .36; x = (l + e) / 2; y = (s.eyeL.y + s.eyeR.y) / 2 * .5 + s.chin.y * .5; } else { r = Math.min(src.width, src.height) / pose.zoom * .25; x = src.width / 2; y = src.height / 2; }
  g.drawImage(src, x - r, y - r, 2 * r, 2 * r, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, l: number[] = []; let R = 0, G = 0, B = 0; for (let i = 0; i < d.length; i += 4) { l.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); R += d[i]; G += d[i + 1]; B += d[i + 2]; } const c = l.length; return tone(l, R / c, G / c, B / c);
}
