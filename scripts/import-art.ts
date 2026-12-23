// Checks supplied art against the contract, optimises it and swaps out the stand-ins. Usage: npm run art:import
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';
import { ASSETS, CREATURES } from './art-contract.js';
const MAN = 'client/src/art/manifest.json', OUT = 'client/public/art';
const man = JSON.parse(readFileSync(MAN, 'utf8')) as { assets: Record<string, { file: string; final: boolean }> };
if (process.argv.includes('--status')) {
  const left = ASSETS.filter(a => a.required && !man.assets[a.id]?.final);
  console.log(left.length ? `${left.length} needed files are still stand-ins:\n${left.map(a => '  ' + a.file).join('\n')}` : 'All needed art is final.');
  process.exit(process.argv.includes('--strict') && left.length ? 1 : 0);
}
let done = 0, bad = 0;
for (const a of ASSETS) {
  const src = [a.file, a.file.replace('.png', '.webp'), a.file.replace('.png', '.svg')].map(f => `art-source/${f}`).find(existsSync);
  if (!src) continue;
  const errs: string[] = [];
  try {
    if (statSync(src).size > a.maxKB * 1024) errs.push(`larger than ${a.maxKB} KB`);
    if (src.endsWith('.svg') && !a.format.includes('SVG')) errs.push('SVG is not accepted for this file');
    const { data, info } = await sharp(src, { density: 144 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = info;
    if (Math.abs(w / h - a.w / a.h) > (a.id === 'logo/wordmark' ? .3 : .01)) errs.push(`shape is ${w} x ${h}, expected ${a.w} x ${a.h}`);
    else if (w < a.shipW * .85 && !src.endsWith('.svg')) errs.push(`too small: ${w} x ${h}, expected ${a.w} x ${a.h}`);
    else if (w < a.w && !src.endsWith('.svg')) console.log(`note     ${src}: ${w} x ${h} works, but ${a.w} x ${a.h} was asked and would be sharper on a large TV`);
    for (let i = 0; i < data.length; i += 4) if (data[i] > 215 && data[i + 1] < 70 && data[i + 2] > 215) data[i + 3] = 0; // flat magenta becomes a hole
    if (/^power\/(smoke|luck|voodoo)\//.test(a.id)) for (let i = 3; i < data.length; i += 4) data[i] = Math.max(0, Math.min(255, Math.round((data[i] - 96) * 255 / 134))); // a faint grey glow around this set would show as a box on a bright disc
    if (a.alpha === 'required') { // the key colour also bleeds a few pixels into the ink around a hole: take the pink out of that rim
      const near = new Uint8Array(w * h); const R = Math.round(w * .006);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] < 128 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => x + p >= 0 && x + p < w && y + q >= 0 && y + q < h && data[((y + q) * w + x + p) * 4 + 3] >= 128)) for (let q = -R; q <= R; q++) for (let p = -R; p <= R; p++) if (x + p >= 0 && x + p < w && y + q >= 0 && y + q < h) near[(y + q) * w + x + p] = 1;
      for (let i = 0; i < near.length; i++) if (near[i]) { const k = i * 4, r = data[k], g = data[k + 1], b = data[k + 2]; if (r > g * 1.7 && b > g * 1.7 && b > r * .72 && Math.min(r, b) - g > 28) { data[k] = Math.min(r, g + 14); data[k + 2] = Math.min(b, g + 14); } }
    }
    const alpha = (x: number, y: number) => data[(Math.min(h - 1, Math.max(0, Math.round(y * h))) * w + Math.min(w - 1, Math.max(0, Math.round(x * w)))) * 4 + 3];
    let clear = 0; for (let i = 3; i < data.length; i += 4) if (data[i] < 20) clear++;
    if (a.alpha === 'required' && clear < w * h * .02) errs.push('no transparent background');
    if (a.alpha === 'none' && clear > w * h * .002) errs.push('must be opaque to every edge');
    const c = CREATURES.find(k => a.id === `${k.id}/shell`);
    if (c) {
      const p = c.aperture; let open = 0, n = 0, core = 0, cn = 0;
      for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { const u = i / 20 - 1, v = j / 20 - 1, r = Math.hypot(u, v); if (r > .96) continue; const t = p.rot * Math.PI / 180, X = u * p.rx, Y = v * p.ry; const see = alpha(p.cx + X * Math.cos(t) - Y * Math.sin(t), p.cy + X * Math.sin(t) + Y * Math.cos(t)) < 40; n++; if (see) open++; if (r < .6) { cn++; if (see) core++; } }
      if (open / n < .8) errs.push(`face opening is only ${Math.round(open / n * 100)}% clear, needs 80%`);
      if (core / cn < .98) errs.push('something covers the middle of the face opening');
      // Exact edge check. The game cuts the face 3% larger than the contract ellipse, so that edge must land on ink, never on empty space.
      const flood = (from: number[], lim: number) => { const m = new Uint8Array(w * h), q = [...from]; for (const i of q) m[i] = 1; while (q.length) { const i = q.pop()!, x = i % w; for (const n of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (n >= 0 && n < w * h && !m[n] && data[n * 4 + 3] < lim) { m[n] = 1; q.push(n); } } return m; };
      const t = p.rot * Math.PI / 180, dist = (i: number) => { const X = (i % w) / w - p.cx, Y = Math.floor(i / w) / h - p.cy; return Math.hypot((X * Math.cos(t) + Y * Math.sin(t)) / p.rx, (Y * Math.cos(t) - X * Math.sin(t)) / p.ry); };
      const hole = flood([Math.round(p.cy * h) * w + Math.round(p.cx * w)], 128), air = flood([0, w - 1, w * (h - 1), w * h - 1], 128); let wide = 0, bare = 0, torn = 0;
      for (let i = 0; i < w * h; i++) { if (hole[i] && air[i]) torn++; if (hole[i] && dist(i) > 1.05) wide++; if (air[i] && dist(i) < 1.025) bare++; }
      if (torn) errs.push('the outline around the face opening is broken');
      else if (wide) errs.push('the opening is larger than the contract, so the photo edge would show');
      else if (bare) errs.push('the outline around the opening is too thin, so the photo would stick out');
    }
    if (errs.length) { bad++; console.log(`REJECTED ${src}: ${errs.join('; ')}`); continue; }
    const file = a.file.replace('.png', '.webp'); mkdirSync(dirname(`${OUT}/${file}`), { recursive: true });
    let art = sharp(data, { raw: { width: w, height: h, channels: 4 } });
    if (a.id === 'logo/wordmark') { let l = w, r = 0, t = h, b = 0; for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] > 100) { const x = i % w, y = (i - x) / w; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } l = Math.max(0, l - 3); t = Math.max(0, t - 3); art = art.extract({ left: l, top: t, width: Math.min(w, r + 4) - l, height: Math.min(h, b + 4) - t }); } // empty margins would shrink it on screen
    await art.resize({ width: a.shipW, withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 95 }).toFile(`${OUT}/${file}`);
    if (a.id === 'logo/mark') await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim().resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(`${OUT}/logo/favicon.png`); // not every browser takes WebP here
    const prev = man.assets[a.id]?.file; if (prev && prev !== file) rmSync(`${OUT}/${prev}`, { force: true });
    man.assets[a.id] = { file, final: true }; done++; console.log(`ok       ${src}`);
  } catch (e) { bad++; console.log(`REJECTED ${src}: cannot be read (${(e as Error).message})`); }
}
writeFileSync(MAN, JSON.stringify(man, null, 1));
console.log(`${done} imported, ${bad} rejected`); process.exit(bad ? 1 : 0);
