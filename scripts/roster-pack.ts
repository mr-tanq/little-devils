// Seals a prepared private roster (see roster-faces.py) into one encrypted file. Usage: ROSTER_KEY=... tsx scripts/roster-pack.ts folder private/roster.bin
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import sharp from 'sharp';
import { PARTS, seal } from '../server/roster.js'; import type { Portrait } from '../shared/types.js';
const [dir, out] = process.argv.slice(2); const key = process.env.ROSTER_KEY; if (!dir || !out || !key) { console.error('Usage: ROSTER_KEY=<64 hex characters> tsx scripts/roster-pack.ts folder private/roster.bin'); process.exit(1); }
const list = (JSON.parse(readFileSync(join(dir, 'roster.json'), 'utf8')).characters as Portrait[]).map(({ id, name, face, fx }) => ({ id, name, face, fx })); const files = new Map<string, Buffer>();
for (const c of list) for (const p of PARTS) files.set(`${c.id}/${p}`, await sharp(join(dir, c.id, p + '.png')).webp({ quality: 88, alphaQuality: 95, effort: 6 }).toBuffer());
const b = seal(list, files, key); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, b); console.log(`${list.length} characters sealed, ${Math.round(b.length / 1024)} KB`);
