// Shows one creature in the running game, on the TV and on phones, with its cartoon faces and with a photo.
// Usage: npm run art:preview -- "The Devil" path/to/photo.jpg [zoom] [x] [y]
import { mkdirSync } from 'node:fs';
import { boot, inside, joinPhone, openTv, until } from './kit.js';
const [who = 'The Devil', photo, zoom = '1', dx = '0', dy = '0'] = process.argv.slice(2); const out = `test-output/${who.toLowerCase().replace(/ /g, '-')}`; mkdirSync(out, { recursive: true });
const { server, browser, url } = await boot({ seed: 5 }); const tv = await openTv(browser, url, undefined, 2); const room = server.rooms.get(tv.code)!;
const snap = async (p: typeof tv.page, n: string) => { await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${n}.jpg`, quality: 88, type: 'jpeg' }); };
const place = async (p: typeof tv.page) => { await p.locator('#zoom').fill(zoom); const b = (await p.locator('.stage canvas').boundingBox())!; const x = b.x + b.width / 2, y = b.y + b.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + b.width * +dx, y + b.height * +dy, { steps: 4 }); await p.mouse.up(); await snap(p, 'mobile-1-crop'); };
const a = await joinPhone(browser, url, tv.code, 'Cartoon', { creature: who, color: 'Lime', dpr: 2 }); const b = await joinPhone(browser, url, tv.code, 'Selfie', { creature: who, color: 'Lilac', photo, place: photo ? place : undefined, dpr: 2 });
for (const [n, c] of [['Waffle', 'The Vampire'], ['Pickle', 'The Creature'], ['Biscuit', 'The Werewolf'], ['Noodle', 'The Reaper']]) if (c !== who) await joinPhone(browser, url, tv.code, n, { creature: c });
await tv.page.waitForTimeout(600); await snap(b.page, 'mobile-2-lobby-selfie'); await a.page.getByRole('button', { name: 'Ready!' }).click(); await a.page.locator('h2, button', { hasText: 'I am ready' }).first().waitFor(); await Promise.all([snap(a.page, 'mobile-3-lobby-idle'), snap(tv.page, 'tv-1-lobby-idle')]);
const step = () => room.host('skip', { phaseId: room.phaseId }); const to = async (ph: string) => { for (let i = 0; i < 40 && room.phase !== ph; i++) { if (['COUNTDOWN', 'INTRO', 'REVEAL', 'INTERMISSION'].includes(room.phase)) step(); else await until(() => room.phase === ph || room.phase === 'REVEAL', 60000, ph); } };
await tv.page.getByRole('button', { name: 'Start the game' }).click(); await to('POWER_SELECT');
const ids = [...room.players.keys()], ps = [...room.players.values()]; for (const p of ps) p.inventory = ['ice', 'mirror']; // so that both get frozen
room.act(ids[2], 'power', { phaseId: room.phaseId, power: 'ice', target: ids[0] }); room.act(ids[3], 'power', { phaseId: room.phaseId, power: 'ice', target: ids[1] }); for (const i of [0, 1, 4, 5]) if (ids[i]) room.act(ids[i], 'pass', { phaseId: room.phaseId });
await until(() => room.phase === 'ATTACK'); await new Promise(f => setTimeout(f, 2700)); await snap(tv.page, 'tv-2-shock-frozen'); await to('QUESTION'); await Promise.all([snap(a.page, 'mobile-8-shock-frozen'), snap(b.page, 'mobile-9-selfie-frozen')]);
const answer = (right: boolean[]) => { const q = inside(room).q; ids.forEach((id, i) => { const p = room as unknown as { effects: Map<string, unknown> }; p.effects.delete(id); const o = q.liveOptions!; room.act(id, 'answer', { phaseId: room.phaseId, value: right[i] ? q.liveCorrect : o.find(x => x.id !== q.liveCorrect)!.id }); }); };
answer([true, false, true, false, true, true]); await until(() => room.phase === 'REVEAL'); await snap(tv.page, 'tv-3-smug-cartoon'); await snap(a.page, 'mobile-4-smug'); await snap(b.page, 'mobile-5-selfie-wrong');
step(); await until(() => room.phase === 'POWER_SELECT'); ids.forEach(i => room.act(i, 'pass', { phaseId: room.phaseId })); await to('QUESTION'); answer([false, true, false, true, false, true]); await until(() => room.phase === 'REVEAL'); await snap(tv.page, 'tv-4-sulk-cartoon'); await snap(a.page, 'mobile-6-sulk'); await snap(b.page, 'mobile-7-selfie-right');
room.host('end', {}); ps[1].score = 42; ps[0].score = 39; room.host('end', {}); await snap(tv.page, 'tv-5-podium');
await browser.close(); await server.close(); console.log(out); process.exit(0);
