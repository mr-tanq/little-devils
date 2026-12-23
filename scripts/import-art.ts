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
    if (Math.abs(w / h - a.w / a.h) > .01) errs.push(`shape is ${w} x ${h}, expected ${a.w} x ${a.h}`);
    else if (w < a.w && !src.endsWith('.svg')) errs.push(`too small: ${w} x ${h}, expected ${a.w} x ${a.h}`);
    for (let i = 0; i < data.length; i += 4) if (data[i] > 215 && data[i + 1] < 70 && data[i + 2] > 215) data[i + 3] = 0; // flat magenta becomes a hole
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
      let rim = 0; for (let i = 0; i < 72; i++) { const q = i / 72 * Math.PI * 2, t = p.rot * Math.PI / 180, X = Math.cos(q) * (p.rx + .035), Y = Math.sin(q) * (p.ry + .035); if (alpha(p.cx + X * Math.cos(t) - Y * Math.sin(t), p.cy + X * Math.sin(t) + Y * Math.cos(t)) > 200) rim++; }
      if (rim < 68) errs.push('the opening is larger than the contract, so the photo edge would show');
    }
    if (errs.length) { bad++; console.log(`REJECTED ${src}: ${errs.join('; ')}`); continue; }
    const file = a.file.replace('.png', '.webp'); mkdirSync(dirname(`${OUT}/${file}`), { recursive: true });
    await sharp(data, { raw: { width: w, height: h, channels: 4 } }).resize(a.shipW).webp({ quality: 86, alphaQuality: 95 }).toFile(`${OUT}/${file}`);
    const prev = man.assets[a.id]?.file; if (prev && prev !== file) rmSync(`${OUT}/${prev}`, { force: true });
    man.assets[a.id] = { file, final: true }; done++; console.log(`ok       ${src}`);
  } catch (e) { bad++; console.log(`REJECTED ${src}: cannot be read (${(e as Error).message})`); }
}
writeFileSync(MAN, JSON.stringify(man, null, 1));
console.log(`${done} imported, ${bad} rejected`); process.exit(bad ? 1 : 0);
