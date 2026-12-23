// Puts the spoken names into the sealed roster, and renames characters. Nothing private is written anywhere else.
// Usage: npx tsx scripts/roster-voice.ts private/roster.bin mapping.json — the mapping is { "id": { "name"?: "New name", "file"?: "path/to/clip.mp3" } }
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs'; import { findRoster, KEY, seal } from '../server/roster.js';
const [bin, map] = process.argv.slice(2), r = findRoster(bin); if (!r) throw new Error('cannot open ' + bin); const files = new Map(r.files!);
for (const [id, x] of Object.entries(JSON.parse(readFileSync(map, 'utf8')) as Record<string, { name?: string; file?: string }>)) { const c = r.list.find(p => p.id === id); if (!c) throw new Error('no character ' + id); if (x.name) c.name = x.name; if (x.file) { files.set(`${id}/voice`, readFileSync(x.file)); c.say = Math.round(1000 * Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', x.file]))); } }
writeFileSync(bin, seal(r.list, files, KEY, r.extra)); console.log(`${r.list.length} characters, ${r.list.filter(c => c.say).length} with a spoken name`);
