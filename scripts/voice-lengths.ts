// Writes the length of every recording into shared/clips.ts, so the show can be timed by what is really said. Run it after voice-master.py: npx tsx scripts/voice-lengths.ts
import { execFileSync } from 'node:child_process'; import { existsSync, writeFileSync } from 'node:fs'; import { ALL } from '../shared/voice.js';
const ms = (f: string) => Math.round(1000 * Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])));
const out = ALL.map(l => l.file).filter(f => existsSync(`client/public/voice/${f}.mp3`)).map(f => `  '${f}': ${ms(`client/public/voice/${f}.mp3`)},`);
writeFileSync('shared/clips.ts', `/** Length of each recording in milliseconds. Written by scripts/voice-lengths.ts. */\nconst CLIPS: Record<string, number> = {\n${out.join('\n')}\n};\nexport const clipMs = (file: string) => CLIPS[file] ?? 1600;\n`); console.log(out.length, 'clips');
