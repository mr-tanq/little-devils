// What the pretend players of the rehearsal draw: a quick creature, never the same twice. Not a real drawing of anybody.
import { encode, ERASER, SHEET, type Stroke } from '../../shared/drawing.js';
const round = (x: number, y: number, rx: number, ry: number, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2 - 1.4; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; }).flat();
export function doodle(r: () => number): string {
  const l: Stroke[] = [], at = (a: number, b: number) => a + (b - a) * r(), line = (ink: number, brush: number, pts: number[]) => l.push({ ink, brush, pts: pts.map((v, i) => Math.round(Math.min(i % 2 ? SHEET.h : SHEET.w, Math.max(0, v + at(-6, 6))))) });
  const skin = 1 + Math.floor(r() * (ERASER - 1)), x = at(420, 580), y = at(270, 330), w = at(110, 170), h = at(100, 150), low = y + h, end = at(560, 620);
  if (r() < .6) line(4, 2, [60, 730, 300, 700, 600, 740, 940, 710]); line(skin, 1, round(x, y, w, h)); line(skin, 2, [x, low + 20, x + at(-30, 30), end]); for (const s of [-1, 1]) { line(skin, 1, [x, end, x + s * at(60, 130), end + at(90, 140)]); line(skin, 1, [x, low + 60, x + s * at(90, 150), low + at(0, 80), x + s * at(170, 260), low + at(-90, 120)]); line(0, 1, round(x + s * w * .4, y - 20, at(10, 26), at(10, 30), 10)); line(0, 1, [x + s * w * .6, y - h * .8, x + s * w * at(.7, 1), y - h * at(1.2, 1.7), x + s * w * .35, y - h * .95]); }
  const smile = at(-40, 50); line(0, 0, [x - w * .45, y + h * .4, x - w * .2, y + h * .4 + smile, x + w * .2, y + h * .4 + smile, x + w * .45, y + h * .4]); if (r() < .7) line(3, 1, [130, 90, 170, 130, 150, 180, 90, 170, 80, 110, 130, 90]); if (r() < .5) line(6, 1, [780, 200, 820, 160, 860, 200, 820, 260, 780, 200]);
  return encode(l);
}
