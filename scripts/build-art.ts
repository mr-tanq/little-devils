// Renders the original vector art to PNG. The server hands these out through one-time links, so file names never reach a player.
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { SCENES, renderScene } from '../content/scenes.js';
import { PICTURES } from '../content/pictures.js';
import { put, shelf, svg, wall } from './art-kit.js'; import { DEMO, HATS } from '../server/demo.js';
mkdirSync('assets', { recursive: true });
void copyFileSync;
const png = (w: number, h: number, body: string, width: number) => new Resvg(svg(w, h, body), { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: true } }).render().asPng();
const manifest: Record<string, unknown>[] = [];
const save = async (id: string, buf: Buffer, nearest = false, w = 1280, h = 720) => {
  const out = await sharp(buf).resize(w, h, { kernel: nearest ? 'nearest' : 'lanczos3', fit: 'fill' }).png({ palette: true, quality: 90 }).toBuffer();
  writeFileSync(`assets/${id}.png`, out);
  manifest.push({ id, file: `${id}.png`, width: w, height: h, credit: 'Little Devils original illustration', license: 'original' });
};
/* the rehearsal has pictures of its own, so a host never sees a real one */
const cups = [[660, 295], [1300, 295], [340, 685], [980, 685]].map(([x, y], i) => put(['cup', 'candle', 'potion', 'skull'][i], x, y, 190)).join('');
const invented: Record<string, string> = { 'demo-fog': `<rect width="800" height="600" fill="#33205a"/>${put('pumpkin', 400, 390, 360)}${put('hat', 400, 170, 300)}`, 'demo-dots': `<rect width="800" height="600" fill="#2f5d62"/>${put('fish', 400, 430, 330)}${put('umbrella', 400, 200, 380)}`, 'demo-near': `<rect width="800" height="600" fill="#5a2333"/>${put('cup', 400, 390, 360)}${put('crown', 370, 160, 260)}` };
await save('demo-look', png(1600, 900, wall() + shelf(395) + shelf(785) + HATS.map(([x, y]) => put('hat', x, y, 200)).join('') + cups, 1280));
for (const s of SCENES) await save(s.id, png(1600, 900, renderScene(s), 1280));
for (const p of [...PICTURES, ...DEMO.flatMap(q => q.mechanic === 'mystery' ? [{ id: q.id, variant: q.variant, art: invented[q.id] }] : [])]) {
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
