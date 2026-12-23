// Shared helpers: a real server, one browser, separate phone contexts and a TV.
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { startServer } from '../../server/index.js';
import type { Room } from '../../server/room.js';
export type Server = Awaited<ReturnType<typeof startServer>>;
export const PHONE = { width: 390, height: 844 };
export interface Phone { name: string; page: Page; ctx: BrowserContext }
export const errors: string[] = [];
const watch = (p: Page, who: string) => { p.on('pageerror', e => errors.push(`${who}: ${e.message}`)); p.on('console', m => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|WebSocket|404|^INFO: Created TensorFlow Lite XNNPACK delegate/.test(m.text())) errors.push(`${who}: ${m.text()}`); }); };
export async function boot(o: { speed?: number; seed?: number } = {}) { const server = await startServer({ port: 0, quiet: true, createLimit: 500, ...o }); const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] }); return { server, browser, url: `http://localhost:${server.port}` }; }
export async function openTv(browser: Browser, url: string, viewport = { width: 1920, height: 1080 }, dpr = 1) { const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr }); const page = await ctx.newPage(); watch(page, 'TV'); await page.goto(url); await page.getByRole('button', { name: 'Host a game' }).click(); await page.waitForURL(/\/tv\/\w{6}/); await page.locator('.bigcode').waitFor(); return { ctx, page, code: page.url().split('/').pop()! }; }
/** Joins like a person would. A photo goes through the real picker, crop editor and consent button. */
export async function joinPhone(browser: Browser, url: string, code: string, name: string, o: { creature?: string; color?: string; photo?: string; place?: (p: Page) => Promise<void>; viewport?: { width: number; height: number }; dpr?: number; still?: boolean } = {}): Promise<Phone> {
  const ctx = await browser.newContext({ viewport: o.viewport ?? PHONE, deviceScaleFactor: o.dpr ?? 1, hasTouch: true, isMobile: true, reducedMotion: o.still ? 'reduce' : 'no-preference' }); const page = await ctx.newPage(); watch(page, name); await page.goto(`${url}/play/${code}`);
  await page.getByLabel('Nickname').fill(name); await page.waitForTimeout(150); if (o.creature) await page.getByRole('button', { name: o.creature, exact: true }).click(); if (o.color) await page.getByRole('button', { name: o.color, exact: true }).click(); await page.getByRole('button', { name: 'Next' }).click();
  if (o.photo) { await page.locator('label', { hasText: 'Choose a photo' }).locator('input').setInputFiles(o.photo); await page.getByRole('heading', { name: /Fine-tune|good side/ }).waitFor(); if (o.place) { if (!await page.locator('#zoom').count()) await page.getByRole('button', { name: 'Fine-tune' }).click(); await o.place(page); } const done = page.getByRole('button', { name: 'Done' }); if (await done.count()) await done.click(); await page.getByRole('button', { name: 'Use photo' }).click(); } else await page.getByRole('button', { name: 'Use the cartoon face' }).click();
  await page.getByRole('button', { name: 'I am ready' }).click(); return { name, page, ctx };
}
/** Test-only peek at server state. The browsers never receive any of this. */
export const inside = (r: Room) => r as unknown as { q: { mechanic: string; liveCorrect?: string; liveOptions?: { id: string }[]; liveOrder?: { id: string }[]; answer?: number; range?: number[] }; deck: { q: { mechanic: string } }[]; index: number; options: { id: string; truth: boolean; authors: string[] }[] };
export const until = async (f: () => boolean, ms = 30000, what = 'condition') => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error(`timed out waiting for ${what}`); await new Promise(r => setTimeout(r, 15)); } };
