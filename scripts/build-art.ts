// Renders the original vector art to PNG. The server hands these out through one-time links, so file names never reach a player.
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { SCENES, renderScene } from '../content/scenes.js';
import { PICTURES } from '../content/pictures.js';
import { svg } from './art-kit.js';
mkdirSync('assets', { recursive: true });
void copyFileSync;
const png = (w: number, h: number, body: string, width: number) => new Resvg(svg(w, h, body), { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: true } }).render().asPng();
const manifest: Record<string, unknown>[] = [];
const save = async (id: string, buf: Buffer, nearest = false, w = 1280, h = 720) => {
  const out = await sharp(buf).resize(w, h, { kernel: nearest ? 'nearest' : 'lanczos3', fit: 'fill' }).png({ palette: true, quality: 90 }).toBuffer();
  writeFileSync(`assets/${id}.png`, out);
  manifest.push({ id, file: `${id}.png`, width: w, height: h, credit: 'Little Devils original illustration', license: 'original' });
};
for (const s of SCENES) await save(s.id, png(1600, 900, renderScene(s), 1280));
for (const p of PICTURES) {
  const full = png(800, 600, p.art, 1200);
  // Three stages, each rendered separately: a phone or TV never receives more detail than it may show.
  for (let i = 1; i <= 3; i++) {
    if (p.variant === 'pixel') { const w = [9, 18, 36][i - 1]; await save(`${p.id}-s${i}`, await sharp(full).resize(w, Math.round(w * .75), { fit: 'fill' }).png().toBuffer(), true, 1008, 756); }
    else if (p.variant === 'blur') await save(`${p.id}-s${i}`, await sharp(full).resize(960, 720).blur([64, 36, 17][i - 1]).png().toBuffer(), false, 960, 720);
    else { const k = [.16, .3, .52][i - 1]; const w = Math.round(1200 * k), h = Math.round(900 * k); await save(`${p.id}-s${i}`, await sharp(full).extract({ left: Math.round((1200 - w) * .42), top: Math.round((900 - h) * .52), width: w, height: h }).png().toBuffer(), false, 960, 720); }
  }
  await save(`${p.id}-full`, full, false, 960, 720);
}
// the painted pictures were not made here: keep their entries, and never touch their files
const drawn = new Set(manifest.map(m => m.id)); if (existsSync('assets/manifest.json')) manifest.push(...(JSON.parse(readFileSync('assets/manifest.json', 'utf8')) as Record<string, unknown>[]).filter(m => String(m.id).startsWith('vx-') && !drawn.has(m.id)));
writeFileSync('assets/manifest.json', JSON.stringify(manifest, null, 1));
console.log(`${manifest.length} images written`);
