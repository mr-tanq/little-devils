// The first page must show its two buttons without scrolling, on phones and on TV browsers of different zoom.
import { mkdirSync } from 'node:fs'; import { chromium } from 'playwright'; import { startServer } from '../../server/index.js';
const OUT = 'test-output/home'; mkdirSync(OUT, { recursive: true }); const server = await startServer({ port: 0, quiet: true }); const url = `http://127.0.0.1:${server.port}`; const browser = await chromium.launch(); let bad = 0;
for (const [w, h] of [[1920, 1080], [1920, 940], [1280, 720], [1280, 620], [960, 540], [960, 460], [1024, 768], [390, 844], [320, 568], [844, 390]]) {
  const p = await browser.newPage({ viewport: { width: w, height: h } }); const errors: string[] = []; p.on('pageerror', e => errors.push(e.message)); await p.goto(url); await p.waitForLoadState('networkidle'); const over: string[] = [];
  for (const l of [p.getByAltText('Little Devils'), p.getByRole('button', { name: 'Join a game' }), p.getByRole('button', { name: 'Host a game' })]) { const b = (await l.boundingBox())!; if (b.x < 0 || b.y < 0 || b.x + b.width > w || b.y + b.height > h) over.push(`${Math.round(b.y)}..${Math.round(b.y + b.height)}`); }
  await p.screenshot({ path: `${OUT}/${w}x${h}.png` }); if (over.length || errors.length) bad++; console.log(`${w}x${h}`, over.length ? 'OFF SCREEN ' + over : 'ok', ...errors);
  if (w === 1280 && h === 620) { await p.getByRole('button', { name: 'Host a game' }).click(); await p.waitForURL(/\/tv\//); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/lobby.png` }); }
  await p.close();
}
await browser.close(); await server.close?.(); process.exit(bad ? 1 : 0);
