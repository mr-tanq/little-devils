// The secret characters: five taps in the lobby open them. The drawings and names sit in one sealed file, so they do not show up in the repository or in a search.
// The owner chose to need no password and no settings on the host, so the key is right here: this keeps them out of sight, not out of reach.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { z } from 'zod';
import type { Extra, Portrait } from '../shared/types.js'; import { INSTRUMENTS, type Instrument } from '../shared/orchestra.js';
export const PARTS = ['body', 'idle', 'smug', 'sulk', 'shock'] as const;
export const KEY = '68688ab1f4077d16dde793f4b3fc21ae107b8f9fa18638938b8216f09f80361c';
const MAGIC = Buffer.from('LDR1'), unit = z.number().min(0).max(1);
const Head = z.object({ characters: z.array(z.object({ id: z.string().regex(/^secret-[a-z0-9-]{1,24}$/), name: z.string().min(1).max(20), face: z.tuple([unit, unit, unit]), fx: z.tuple([unit, unit]), say: z.number().int().min(100).max(9000).optional(), plays: z.enum(Object.keys(INSTRUMENTS) as [Instrument, ...Instrument[]]).optional(), band: z.boolean().optional() }).strict()).min(1).max(12), extra: z.array(z.object({ id: z.string(), when: z.string().max(20), file: z.string().regex(/^x-[a-z-]{1,30}$/), text: z.string().max(200), ms: z.number().int().min(100).max(20000) }).strict()).max(20).optional(), files: z.record(z.string(), z.tuple([z.number().int().min(0), z.number().int().min(1)])) }).strict();
export interface Roster { list: Portrait[]; /** Lines the host keeps for one character. */ extra?: Extra[]; file(id: string, part: string): Buffer | undefined; /** Everything in the box, for the packing scripts. */ files?: Map<string, Buffer> }

const keyOf = (s: string) => { const k = Buffer.from(s.trim(), 'hex'); if (k.length !== 32) throw new Error('the key must be 64 hexadecimal characters'); return k; };
export function seal(list: Portrait[], files: Map<string, Buffer>, key: string, extra?: Extra[]): Buffer {
  const at: Record<string, [number, number]> = {}; let n = 0; for (const [k, b] of files) { at[k] = [n, b.length]; n += b.length; }
  const head = Buffer.from(JSON.stringify({ characters: list, extra: extra?.length ? extra : undefined, files: at })), size = Buffer.alloc(4); size.writeUInt32BE(head.length);
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', keyOf(key), iv); const body = Buffer.concat([c.update(Buffer.concat([size, head, ...files.values()])), c.final()]); return Buffer.concat([MAGIC, iv, c.getAuthTag(), body]);
}
export function unseal(sealed: Buffer, key: string): Roster {
  if (!sealed.subarray(0, 4).equals(MAGIC)) throw new Error('not a roster file'); const d = createDecipheriv('aes-256-gcm', keyOf(key), sealed.subarray(4, 16)); d.setAuthTag(sealed.subarray(16, 32)); const raw = Buffer.concat([d.update(sealed.subarray(32)), d.final()]);
  const n = raw.readUInt32BE(0), head = Head.parse(JSON.parse(raw.subarray(4, 4 + n).toString())), data = raw.subarray(4 + n), files = new Map(Object.entries(head.files).map(([k, [o, l]]) => [k, data.subarray(o, o + l)]));
  for (const c of head.characters) for (const p of PARTS) if (!files.has(`${c.id}/${p}`)) throw new Error('a picture is missing'); for (const c of head.characters) if (!files.has(`${c.id}/voice`)) delete c.say; for (const c of head.characters) if (c.plays && files.has(`${c.id}/band`)) c.band = true; else delete c.band;
  return { list: head.characters as Portrait[], extra: head.extra?.filter(x => files.has(`${x.id}/${x.file}`)), file: (id, part) => files.get(`${id}/${part}`), files };
}
/** Any problem here turns the extra characters off. It never stops the game. */
export function findRoster(file: string): Roster | null { if (!existsSync(file)) return null; try { return unseal(readFileSync(file), KEY); } catch { console.error('The secret characters are off: their file could not be read.'); return null; } }
