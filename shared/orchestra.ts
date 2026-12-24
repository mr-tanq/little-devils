// The Infernal Orchestra: charts, and what a tap is worth. The server, the phones and the television all use this file, so they cannot disagree.
// All times are milliseconds into the recording. The sound the room hears is the clock; see docs/MINIGAMES.md.
import night from './charts/devil-of-the-night.json';
export const INSTRUMENTS = { bass: 'Bass guitar', guitar: 'Electric guitar', axe: 'Electric guitar', drums: 'Drums', keys: 'Keyboards', trumpet: 'Trumpet', percussion: 'Percussion' } as const;
export type Instrument = keyof typeof INSTRUMENTS; export type Lane = 0 | 1 | 2;
/** An instrument belongs to a character, not to a player. In the order of the characters. The secret ones carry theirs in the sealed file. */
export const PLAYS: Instrument[] = [/* devil */ 'guitar', /* vampire */ 'keys', /* creature */ 'drums', /* mummy */ 'bass', /* werewolf */ 'trumpet', /* ghost */ 'percussion', /* witch */ 'keys', /* zombie */ 'bass', /* skeleton */ 'percussion', /* reaper */ 'axe'];
export interface Note { at: number; lane: Lane }
export interface Chart { version: number; /** The track in shared/music.ts. */ track: 'victory'; title: string; audio: string; duration: number; bpm: number; difficulty: string; /** Moves every note, for a recording that was cut again. It is not a player's calibration. */ offset: number; /** Every beat, as the players of the recording really played them. */ beats: number[]; parts: Record<Instrument, [at: number, lane: number][]> }
export const NIGHT = night as unknown as Chart;
export const notes = (c: Chart, part: Instrument, until = Infinity): Note[] => c.parts[part].map(([at, lane]) => ({ at: at + c.offset, lane: lane as Lane })).filter(n => n.at < until);
/** Everything that is wrong with a chart. The chart tool and the tests use it. */
export function flaws(c: Chart): string[] {
  const bad: string[] = []; for (const part of Object.keys(INSTRUMENTS) as Instrument[]) { const l = c.parts[part]; if (!l?.length) { bad.push(`${part}: no notes`); continue; }
    l.forEach(([at, lane], i) => { if (!Number.isInteger(at) || at < 0 || at > c.duration) bad.push(`${part} ${i}: ${at} ms is outside the song`); if (![0, 1, 2].includes(lane)) bad.push(`${part} ${i}: lane ${lane}`); if (i && at <= l[i - 1][0]) bad.push(`${part} ${i}: not in order`); else if (i && at - l[i - 1][0] < GAP) bad.push(`${part} ${i}: only ${at - l[i - 1][0]} ms after the last one`); }); }
  if (c.beats.some((b, i) => i && b <= c.beats[i - 1])) bad.push('beats: not in order'); return bad;
}
/** The shortest time between two notes that people can still follow. */
export const GAP = 300;
/** How far from the note a tap may be, in milliseconds. A proposal; change it here. */
export const WINDOW = { perfect: 80, good: 160, /** A tap further than this from every note costs nothing. */ idle: 450 };
/** What each tap is worth inside a performance. */
export const WORTH = { perfect: 3, good: 2, wrong: -1 };
export type Grade = 'perfect' | 'good' | 'miss' | 'wrong';
export interface Tap { at: number; lane: Lane }
export interface Verdict { grade: Grade; /** When it was decided. */ at: number; lane: Lane; /** Which note. */ note?: number; /** How late the tap was. Negative is early. */ off?: number }
/** Goes through a performance from the start. The same notes and taps always give the same answer, whatever order they arrived in. `now` is how far the song is: a note is only missed once its time has passed. */
export function judge(l: Note[], taps: Tap[], now = Infinity): Verdict[] {
  const hit = new Set<number>(), out: Verdict[] = [];
  for (const t of [...taps].sort((a, b) => a.at - b.at)) {
    let best = -1, near = Infinity; for (let i = 0; i < l.length; i++) { const d = Math.abs(t.at - l[i].at); near = Math.min(near, d); if (!hit.has(i) && l[i].lane === t.lane && d <= WINDOW.good && (best < 0 || d < Math.abs(t.at - l[best].at))) best = i; }
    if (best >= 0) { hit.add(best); const off = t.at - l[best].at; out.push({ grade: Math.abs(off) <= WINDOW.perfect ? 'perfect' : 'good', at: t.at, lane: t.lane, note: best, off }); } else if (near <= WINDOW.idle) out.push({ grade: 'wrong', at: t.at, lane: t.lane });
  }
  l.forEach((n, i) => { if (!hit.has(i) && n.at + WINDOW.good < now) out.push({ grade: 'miss', at: n.at + WINDOW.good, lane: n.lane, note: i }); }); return out.sort((a, b) => a.at - b.at);
}
export interface Tally { perfect: number; good: number; miss: number; wrong: number; /** The longest run without a mistake. */ combo: number; /** The run that is still going. */ run: number; /** 0 to 1. A share of what this chart can give, so a chart with fewer notes is worth the same. */ skill: number; /** The usual distance from the note. Negative is early. Null when there were too few taps to say. */ late: number | null }
export const middle = (a: number[]) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
export function tally(l: Note[], v: Verdict[]): Tally {
  const n = { perfect: 0, good: 0, miss: 0, wrong: 0 }; let run = 0, combo = 0; for (const x of v) { n[x.grade]++; run = x.grade === 'perfect' || x.grade === 'good' ? run + 1 : 0; combo = Math.max(combo, run); } const offs = v.flatMap(x => x.off === undefined ? [] : [x.off]);
  return { ...n, combo, run, skill: l.length ? Math.max(0, n.perfect * WORTH.perfect + n.good * WORTH.good + n.wrong * WORTH.wrong) / (l.length * WORTH.perfect) : 0, late: offs.length < 6 ? null : Math.round(middle(offs)) };
}
export type Mood = 'great' | 'good' | 'poor' | 'chaos';
export const moodOf = (skill: number): Mood => skill >= .8 ? 'great' : skill >= .58 ? 'good' : skill >= .33 ? 'poor' : 'chaos';
/** How the conductor feels right now: the last five seconds of everybody. Until something has been played he is hopeful. */
export function feeling(all: Verdict[][], now: number): Mood { const l = all.flat().filter(v => v.at > now - 5000 && v.at <= now); if (l.length < 4) return 'good'; return moodOf(l.reduce((s, v) => s + (v.grade === 'perfect' ? 1 : v.grade === 'good' ? .75 : 0), 0) / l.length); }
/** The moments when the whole band falls apart: many mistakes within two seconds. Never more often than every nine. */
export function outbreaks(all: Verdict[][]): number[] { const m = all.flat().filter(v => v.grade === 'miss' || v.grade === 'wrong').map(v => v.at).sort((a, b) => a - b), need = Math.max(4, all.length + 1), out: number[] = []; for (let i = need - 1; i < m.length; i++) if (m[i] - m[i - need + 1] <= 2000 && (!out.length || m[i] - out[out.length - 1] >= 9000)) out.push(m[i]); return out; }

/** Taps travel as short texts, `number,lane,time`. The number lets a phone send one again without it counting twice. */
export const packTap = (n: number, t: Tap) => `${n},${t.lane},${Math.round(t.at)}`;
export const readTap = (s: unknown): { n: number; t: Tap } | null => { const m = typeof s === 'string' ? /^(\d{1,4}),([012]),(-?\d{1,6})$/.exec(s) : null; return m && { n: +m[1], t: { lane: +m[2] as Lane, at: +m[3] } }; };

/** What a player's own phone corrects for. Both are kept on the phone and never touch the chart.
 *  audio: how late the sound reaches this player, so how much later their taps may be. Plus means the television sounds late.
 *  visual: how late this phone's picture is, so how much sooner the symbols are drawn. Plus means the screen is slow. */
export interface Tuning { audio: number; visual: number }
export const REACH = 250; export const within = (n: number) => Math.max(-REACH, Math.min(REACH, Math.round(Number.isFinite(n) ? n : 0)));
/** The tuning step: a steady click from the television, and people tap along with what they hear. */
export const CLICKS = { every: 600, count: 18 };
/** What the taps along with the click say about this phone in this room. Null when they are too few or too uneven to believe. */
export function tuned(taps: number[], every = CLICKS.every): { audio: number; spread: number } | null { const offs = taps.map(t => t - Math.round(t / every) * every); if (offs.length < 6) return null; /* the first taps are people finding the beat */ const l = offs.slice(2), audio = middle(l), spread = middle(l.map(x => Math.abs(x - audio))); return spread > 45 || Math.abs(audio) > REACH ? null : { audio: Math.round(audio), spread: Math.round(spread) }; }
