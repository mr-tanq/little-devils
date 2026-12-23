// An optional private set of characters. The repository is public, so the drawings and names are only ever stored encrypted;
// the key and the secret word live in the host's environment. Without them the game behaves as if this file did not exist.
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { z } from 'zod';
import type { Portrait } from '../shared/types.js';
export const PARTS = ['body', 'idle', 'smug', 'sulk', 'shock'] as const;
const MAGIC = Buffer.from('LDR1'), unit = z.number().min(0).max(1);
const Head = z.object({ characters: z.array(z.object({ id: z.string().regex(/^secret-[a-z0-9-]{1,24}$/), name: z.string().min(1).max(20), face: z.tuple([unit, unit, unit]), fx: z.tuple([unit, unit]) }).strict()).min(1).max(12), files: z.record(z.string(), z.tuple([z.number().int().min(0), z.number().int().min(1)])) }).strict();
export interface Roster { list: Portrait[]; file(id: string, part: string): Buffer | undefined; opens(word: string): boolean }

const keyOf = (s: string) => { const k = Buffer.from(s.trim(), 'hex'); if (k.length !== 32) throw new Error('the key must be 64 hexadecimal characters'); return k; };
export function seal(list: Portrait[], files: Map<string, Buffer>, key: string): Buffer {
  const at: Record<string, [number, number]> = {}; let n = 0; for (const [k, b] of files) { at[k] = [n, b.length]; n += b.length; }
  const head = Buffer.from(JSON.stringify({ characters: list, files: at })), size = Buffer.alloc(4); size.writeUInt32BE(head.length);
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', keyOf(key), iv); const body = Buffer.concat([c.update(Buffer.concat([size, head, ...files.values()])), c.final()]); return Buffer.concat([MAGIC, iv, c.getAuthTag(), body]);
}
export function unseal(sealed: Buffer, key: string, word: string): Roster {
  if (!sealed.subarray(0, 4).equals(MAGIC)) throw new Error('not a roster file'); const d = createDecipheriv('aes-256-gcm', keyOf(key), sealed.subarray(4, 16)); d.setAuthTag(sealed.subarray(16, 32)); const raw = Buffer.concat([d.update(sealed.subarray(32)), d.final()]);
  const n = raw.readUInt32BE(0), head = Head.parse(JSON.parse(raw.subarray(4, 4 + n).toString())), data = raw.subarray(4 + n), files = new Map(Object.entries(head.files).map(([k, [o, l]]) => [k, data.subarray(o, o + l)]));
  for (const c of head.characters) for (const p of PARTS) if (!files.has(`${c.id}/${p}`)) throw new Error('a picture is missing');
  const hash = (s: string) => createHash('sha256').update(s.trim().toLowerCase()).digest(), want = hash(word);
  return { list: head.characters as Portrait[], file: (id, part) => files.get(`${id}/${part}`), opens: w => timingSafeEqual(hash(w), want) };
}
/** Any problem here turns the extra characters off. It never stops the game, and never says what is inside. */
export function findRoster(file: string, env: NodeJS.ProcessEnv = process.env): Roster | null {
  const key = env.ROSTER_KEY, word = env.ROSTER_WORD?.trim() ?? ''; if (!key || !existsSync(file)) return null;
  if (word.length < 5) { console.error('The private characters are off: ROSTER_WORD needs at least 5 characters.'); return null; }
  try { return unseal(readFileSync(file), key, word); } catch { console.error('The private characters are off: the key does not fit the file.'); return null; }
}
