// Turns the PNGs of the orchestra art pack into what the game serves. Usage: npx tsx scripts/orchestra-art.ts <folder of the public pack>
// The secret musicians never go here: scripts/roster-voice.ts puts them into the sealed file.
import { mkdirSync, readdirSync } from 'node:fs'; import sharp from 'sharp';
const from = process.argv[2]; if (!from) throw new Error('which folder?');
/** Two drawings end in a straight cut, because they show a piece of an instrument. Their edges fade out: left, bottom. */
const FADE: Record<string, [number, number]> = { 'fault-bass': [.16, .16], 'fault-trumpet': [.16, 0] };
for (const kind of ['musicians', 'effects']) { const to = `client/public/orchestra/${kind}`; mkdirSync(to, { recursive: true });
  for (const f of readdirSync(`${from}/${kind}`).filter(x => /^[a-z0-9-]+\.png$/.test(x))) { const name = f.slice(0, -4), { data, info } = await sharp(`${from}/${kind}/${f}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, fade = FADE[name];
    if (fade) { let left = w, low = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 40) { left = Math.min(left, x); low = Math.max(low, y); } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = fade[0] ? Math.min(1, Math.max(0, (x - left) / (w * fade[0]))) : 1, b = fade[1] ? Math.min(1, Math.max(0, (low - y) / (h * fade[1]))) : 1, i = (y * w + x) * 4 + 3; data[i] = Math.round(data[i] * a * b); } }
    const out = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(`${to}/${name}.webp`); console.log(kind, name, out.width, out.height, out.size); } }
