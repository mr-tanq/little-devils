// The two big scenes of the powers: the Devil's Draw and the attack that follows a choice. Everything moves with transform and opacity only, so an ordinary television keeps up.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { beats } from '../../shared/beats'; import { POWER } from '../../shared/info'; import type { Attack, Power, PublicPlayer, Step, View } from '../../shared/types'; import { strike } from '../../shared/voice';
import { art, Devil, PowerIcon, type Mood } from './devil'; import type { Beats } from './net';
const rem = (n: number) => `${n.toFixed(2)}rem`; const css = (o: Record<string, string | number>) => o as CSSProperties;
const gap = (v: View, a: string, b: string) => { const l = beats(v), t = (n: string) => l.find(x => x.name === n)?.at ?? 0; return Math.max(200, t(b) - t(a)); };
const times = (n: number) => Array.from({ length: n }, (_, i) => i);
export const Back = ({ className = '', style }: { className?: string; style?: CSSProperties }) => <img className={`cback ${className}`} src={art('card/back')!} alt="" style={style} />;

/** Three cards each, from a deck that would rather not be touched. The table sees backs only: what somebody holds is on their own phone. */
export function Draw({ v, beat, calm, host }: { v: View; beat: Beats; calm: boolean; host: ReactNode }) {
  const n = v.players.length, /* more than ten sit in two rows */ front = n > 10 ? Math.ceil(n / 2) : n, step = Math.min(27, 172 / front), size = Math.min(n > 10 ? 15.5 : 20, step * .86), w = Math.min(n > 10 ? 6.4 : 8.4, step * .42); const seat = (i: number) => { const back = i < n - front, k = back ? i : i - (n - front), all = back ? n - front : front; return { x: 96 + (k - (all - 1) / 2) * step, up: back ? 32.5 : 0 }; }; const out = beat.is('deal'), span = gap(v, 'deal', 'one') - 420; const hand = v.deal ?? 3, seen = ['one', 'two', 'three'].slice(0, hand).filter(beat.is).length, all = seen === hand; const N = ['No cards', 'One card', 'Two cards', 'Three cards'][hand];
  return <div className={`draw1 ${beat.settled ? 'settled' : ''}`}><div className="gloom" /><div className="lamp" style={{ left: '96rem' }} /><h1 className="title huge">The Devil’s Draw</h1><p className="lead">{all ? `${N} each. Whatever is left burns when the act ends.` : `${N} each. Look at your phone, and keep a straight face.`}</p>
    <div className={`pack ${out ? 'dealing' : 'riffle'} ${out && seen ? 'spent' : ''}`}>{times(8).map(i => <Back key={i} style={css({ '--i': i, '--s': i % 2 ? 1 : -1, animationDelay: `${i * .05}s` })} />)}</div>
    {v.players.map((p, i) => { const { x, up } = seat(i); return <div key={p.id} className={`taker ${n > 10 ? 'vast' : ''} ${p.connected ? '' : 'away'}`} style={{ left: rem(x - size / 2), width: rem(size), ...(n > 10 ? { bottom: rem(3 + up) } : {}) }}><Devil p={p} mood={all ? 'right' : seen ? 'shock' : 'idle'} /><b>{p.name}</b></div>; })}
    {out && v.players.flatMap((p, i) => times(hand).map(k => { const c = k - (hand - 1) / 2, at = seat(i), x = at.x + c * w * .72; return <div key={p.id + k} className={`dealt ${seen > k ? 'peek' : ''}`} style={css({ left: rem(x - w / 2), width: rem(w), '--dx': rem(96 - x), '--turn': `${c * 11}deg`, ...(n > 10 ? { bottom: rem(23.5 + at.up) } : {}), animationDelay: calm ? '0s' : `${((k * n + i) / (hand * n) * span / 1000).toFixed(2)}s` })}><Back /></div>; }))}
    {host}</div>;
}

const HEAD: Record<string, string> = { 'strike-two': 'Double Trouble!', 'strike-many': 'Public Enemy!', 'strike-all': 'Everybody Hates You!', 'strike-back': 'Return to Sender!', 'strike-none': 'How disappointingly civilized.' };
const ONE: Record<Power, string> = { ice: 'Frozen!', wobble: 'Dizzy yet?', smoke: 'Smoked out!', thief: 'Marked!', voodoo: 'Cursed!', double: 'Double or Nothing!', luck: 'Feeling lucky?', mirror: 'Try me.' };
const headline = (v: View) => { const k = strike(v), a = v.attacks ?? [], c = v.casts ?? []; return HEAD[k] ?? (a.length === 1 ? ONE[a[0].power] : a.length ? 'Peace was never an option.' : c.every(x => x.power === c[0].power) ? ONE[c[0].power] : 'Up to something…'); };
type Spot = { x: number; y: number; s: number };
/** Who stands where: the most wanted in the middle, everybody with a hand in it close by, the audience further out. */
function places(v: View): { main: string | null; at: Map<string, Spot>; busy: Set<string> } {
  const a = v.attacks ?? [], c = v.casts ?? []; const heat = new Map<string, number>(); for (const x of a) heat.set(x.target, (heat.get(x.target) ?? 0) + 1); const busy = new Set([...a.flatMap(x => [x.by, x.target]), ...c.map(x => x.by)]);
  const main = [...heat].sort((x, y) => y[1] - x[1])[0]?.[0] ?? c[0]?.by ?? null; const near = (id: string) => a.some(x => x.by === id && x.target === main) ? 0 : busy.has(id) ? 1 : 2; const rest = v.players.filter(p => p.id !== main).sort((x, y) => near(x.id) - near(y.id));
  /* two rows to a side when it gets crowded; an odd one out shifts everybody a little, so the group stays centred */
  const deep = Math.ceil(rest.length / 2), few = deep < 2, first = few ? 52 : 41, gaps = Math.max(1, rest.length - 2), size = few ? 36 : deep < 4 ? 26 : 20, step = few ? 0 : Math.min(28, (184 - 2 * first - size) / gaps); const mid = 96 + (rest.length % 2 ? (few ? first / 2 : step / 2) : 0); const at = new Map<string, Spot>(); if (main) at.set(main, { x: mid, y: 89, s: few ? 44 : 48 });
  rest.forEach((p, i) => { const d = Math.floor(i / 2), up = deep > 3 && d % 2 ? 23 : 0; at.set(p.id, { x: mid + (i % 2 ? 1 : -1) * (first + d * step), y: 92 - up, s: busy.has(p.id) || !busy.size ? size : size * .8 }); }); return { main, at, busy };
}
const Wave = () => <svg viewBox="0 0 120 60" aria-hidden="true"><path d="M4 34q14-34 28 0t28 0 28 0 28-4" /><path d="M12 46q14-26 26 0t26 0 26 0 22-4" /></svg>;
const Flame = ({ i }: { i: number }) => <svg className="flame" style={css({ left: `${-6 + i * 14}%`, '--h': `${[72, 96, 82, 110, 86, 100, 74][i % 7]}%`, animationDelay: `${-(i * .17)}s` })} viewBox="0 0 60 120" preserveAspectRatio="none" aria-hidden="true"><path d="M34 2q-4 22 10 38 14 18 14 44 0 34-28 34T2 86q0-20 12-32 4 10 10 12-6-34 10-64z" /><path className="mid2" d="M33 38q0 16 8 26 8 12 8 26 0 26-19 26T11 92q0-12 8-20 2 8 7 9-2-24 7-43z" /><path className="in" d="M31 74q10 14 10 26 0 14-11 14t-11-14q0-10 12-26z" /></svg>;
/** What a power looks like once it has landed on somebody. */
export function Impact({ p, n }: { p: Power; n: number }) {
  const over = <img className="lay2" src={art(`power/${p}/overlay`)!} alt="" />;
  switch (p) {
    case 'ice': return <div className="im i-ice"><i className="frost" /><svg className="cracks" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 46L22 14M50 46L16 58M50 46l34-26M50 46l30 22M50 46l-6 40M33 27l-14 6M70 31l4-16M66 58l2 18" /></svg>{over}{times(8 + 2 * Math.min(n, 3)).map(i => <i key={i} className="shard" style={css({ '--a': `${i * 137}deg`, '--r': `${3.8 + (i % 3) * 1.3}em`, animationDelay: `${(i % 4) * .03}s` })} />)}</div>;
    case 'wobble': return <div className="im i-wobble"><i className="ring" /><i className="ring two" />{over}</div>;
    case 'smoke': return <div className="im i-smoke">{times(7 + 2 * Math.min(n, 3)).map(i => <i key={i} className="puff" style={css({ left: `${[-6, 72, 14, 58, 36, -10, 78, 0, 70, 24, 48, -4, 76][i]}%`, top: `${[56, 52, 74, 72, 80, 32, 30, 12, 10, 84, 84, 70, 68][i]}%`, animationDelay: `${i * .05}s` })} />)}{over}</div>;
    case 'thief': return <div className="im i-thief"><svg className="target" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" /><circle cx="50" cy="50" r="28" /><path d="M50 2v20M50 78v20M2 50h20M78 50h20" /></svg>{over}</div>;
    case 'voodoo': return <div className="im i-voodoo"><svg className="runes" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="37" />{times(9).map(i => <path key={i} transform={`rotate(${i * 40} 50 50)`} d={['M50 5v7M47 7l6 3', 'M47 5l6 3-6 3', 'M48 5h4l-4 7h4'][i % 3]} />)}</svg>{over}<img className="doll" src={art('power/voodoo/icon')!} alt="" /></div>;
    case 'mirror': return <div className="im i-mirror"><img className="glass" src={art('power/mirror/icon')!} alt="" />{over}</div>;
    case 'luck': return <div className="im i-luck">{times(12).map(i => <i key={i} className="mote" style={css({ '--a': `${i * 30}deg`, '--r': `${4.6 + (i % 3) * .9}em`, animationDelay: `${-i * .21}s` })} />)}{over}<img className="clover" src={art('power/luck/icon')!} alt="" /></div>;
    case 'double': return <div className="im i-double">{over}</div>;
  }
}
/** The attack. One held breath, everything flies at the same moment, it lands, and a mirror sends its share back. Five on one takes as long as one on one. */
export function Chaos({ v, beat, calm, host }: { v: View; beat: Beats; calm: boolean; host: ReactNode }) {
  const hits = v.attacks ?? [], casts = v.casts ?? []; const { main, at, busy } = places(v); const still = calm || beat.settled; const flying = beat.is('fly'), hit = beat.is('hit'), back = beat.is('back'), home = beat.is('return'); const said = hits.length ? hit : beat.is('after'); const line = headline(v);
  const landed = (id: string) => { const m = new Map<Power, number>(); for (const a of hits) if (a.reflected ? home && a.by === id : hit && a.target === id) m.set(a.power, (m.get(a.power) ?? 0) + 1); return m; };
  const bolt = (a: Attack, i: number, from: Spot, to: Spot, ms: number, k: string) => <Bolt key={k + i} p={a.power} from={from} to={to} ms={ms - 60 - (i % 4) * 45} late={(i % 4) * 45} />;
  return <div className={`chaos n${v.players.length} ${v.players.length > 10 ? 'vast' : ''} ${hits.length || casts.length ? '' : 'polite'} ${beat.settled ? 'settled' : ''} ${hits.length ? hit ? 'boom' : 'tense' : ''} ${home ? 'boom2' : ''}`}><div className="gloom" /><div className="lamp" style={{ left: rem(main ? at.get(main)!.x : 96) }} />
    <h1 key={String(said)} className={`title ${line.length > 22 ? 'long' : ''} ${said ? 'slam' : 'later'}`}>{line}</h1>
    <div className="floor">{v.players.map(p => { const s = at.get(p.id)!; const on = landed(p.id), mine = casts.find(c => c.by === p.id)?.power, attack = hits.find(a => a.by === p.id), hunted = hits.some(a => a.target === p.id); const mirror = mine === 'mirror' && (hunted ? hit : beat.is('after')); const aim = attack ? Math.sign(at.get(attack.target)!.x - s.x) || 1 : 1;
      const mood: Mood = on.has('ice') ? 'iced' : on.size ? 'shock' : mirror ? 'right' : attack ? flying ? 'right' : 'idle' : hunted && flying ? 'shock' : mine ? 'right' : hit && !busy.has(p.id) ? 'shock' : 'idle';
      const act = on.size ? `smack ${on.has('wobble') ? 'stagger' : ''} ${on.has('voodoo') ? 'twist' : ''}` : attack ? hit && !attack.reflected ? 'gloat' : flying ? 'throw' : 'wind' : hunted && !hit ? 'brace' : '';
      const tags: [Power, number][] = [...on, ...(mirror ? [['mirror', 1] as [Power, number]] : []), ...(mine && mine !== 'mirror' ? [[mine, 1] as [Power, number]] : [])];
      return <div key={p.id} className={`actor ${p.id === main ? 'star' : ''} ${busy.has(p.id) || !busy.size ? '' : 'crowd'} ${p.connected ? '' : 'away'}`} style={css({ left: rem(s.x - s.s / 2), top: rem(s.y - s.s), width: rem(s.s), fontSize: rem(s.s / 10), '--aim': aim })}>
        {mine === 'double' && <div className="blaze">{times(7).map(i => <Flame key={i} i={i} />)}</div>}{on.size > 0 && !still && <i className="burst" />}
        <div className={`body1 ${act}`}><Devil p={p} mood={mood} still={!busy.has(p.id)} /></div>
        {mine && mine !== 'mirror' && <Impact p={mine} n={1} />}{mirror && <Impact p="mirror" n={1} />}{[...on].map(([q, n]) => <Impact key={q} p={q} n={n} />)}
        <b className="nm">{p.name}</b>{tags.length > 0 && <span className="tags">{tags.map(([q, n]) => <span key={q} title={POWER[q].name}><PowerIcon p={q} />{n > 1 && <em>×{n}</em>}</span>)}</span>}</div>; })}
      {!still && flying && !hit && hits.map((a, i) => bolt(a, i, at.get(a.by)!, at.get(a.target)!, gap(v, 'fly', 'hit'), 'go'))}
      {!still && back && !home && hits.map((a, i) => a.reflected && bolt(a, i, at.get(a.target)!, at.get(a.by)!, gap(v, 'back', 'return'), 'back'))}</div>
    {!still && hit && <div className="flash" />}{!still && home && <div className="flash again" />}{host}</div>;
}
/** One power at a time: the light finds whoever played it, the card is shown, it flies, it lands, and everybody gets a moment to enjoy it. A mirror adds the way back. */
export function Duel({ v, step, k, beat, calm, host }: { v: View; step: Step; k: number; beat: Beats; calm: boolean; host: ReactNode }) {
  const a = v.players.find(p => p.id === step.by), b = v.players.find(p => p.id === step.target); const is = (n: string) => beat.is(n + k), hit = is('h'), home = is('r'), still = calm || beat.settled; if (!a) return null; const A: Spot = { x: b ? 47 : 66, y: 88, s: 48 }, B: Spot = { x: 145, y: 88, s: 48 }; const time = (x: string, y: string) => gap(v, x + k, y + k);
  const actor = (p: PublicPlayer, s: Spot, mood: Mood, act: string, on: Power[], aim: number) => <div className="actor star" style={css({ left: rem(s.x - s.s / 2), top: rem(s.y - s.s), width: rem(s.s), fontSize: rem(s.s / 10), '--aim': aim })}>{on.includes('double') && <div className="blaze">{times(7).map(i => <Flame key={i} i={i} />)}</div>}{on.length > 0 && !still && <i className="burst" />}<div className={`body1 ${act}`}><Devil p={p} mood={mood} /></div>{on.map(q => <Impact key={q} p={q} n={1} />)}<b className="nm">{p.name}</b></div>;
  const got = step.reflected && home, frozen: Mood = step.power === 'ice' ? 'iced' : 'shock';
  return <div className={`chaos duel ${beat.settled ? 'settled' : ''}`}><div className="gloom" /><div className="lamp" style={{ left: rem(!b || !is('f') || is('b') ? A.x : B.x) }} /><h1 className="title slam">{POWER[step.power].name}</h1>
    <div className={`floor ${got ? 'shake2' : hit && !still ? 'shake' : ''}`}>{actor(a, A, got ? frozen : b ? is('b') ? 'shock' : is('f') ? 'right' : 'idle' : 'right', got ? 'smack' : b ? hit ? step.reflected ? 'brace' : 'gloat' : is('f') ? 'throw' : 'wind' : hit ? 'gloat' : '', got ? [step.power] : !b && hit ? [step.power] : [], 1)}
      {b && actor(b, B, hit ? step.reflected ? 'right' : frozen : is('f') ? 'shock' : 'idle', hit ? step.reflected ? 'gloat' : 'smack' : 'brace', hit ? [step.reflected ? 'mirror' : step.power] : [], -1)}
      <div className={`played ${is('f') && b ? 'gone' : ''}`} style={css({ left: b ? '96rem' : '132rem' })}><img src={art('card/front')!} alt="" /><PowerIcon p={step.power} /></div>
      {!still && b && is('f') && !hit && <Bolt p={step.power as Attack['power']} from={A} to={B} ms={time('f', 'h') - 40} late={0} />}{!still && is('b') && !home && <Bolt p={step.power as Attack['power']} from={B} to={A} ms={time('b', 'r') - 40} late={0} />}</div>
    {!still && hit && !!b && <div className="flash" />}{!still && home && <div className="flash again" />}{host}</div>;
}
function Bolt({ p, from, to, ms, late }: { p: Attack['power']; from: Spot; to: Spot; ms: number; late: number }) {
  const y0 = from.y - from.s * .5, dx = to.x - from.x, dy = to.y - to.s * .56 - y0; const move = (extra: number) => css({ left: rem(from.x), top: rem(y0), '--dx': rem(dx), '--dy': rem(dy), animationDuration: `${ms}ms`, animationDelay: `${late + extra}ms` }); const hop = { animationDuration: `${ms / 2}ms`, animationDelay: `${late}ms` };
  return <>{[3, 2, 1].map(k => <i key={k} className={`trail t-${p}`} style={move(k * 42)}><i style={{ ...hop, animationDelay: `${late + k * 42}ms`, opacity: .62 - k * .14 }} /></i>)}<div className={`bolt f-${p}`} style={move(0)}><div style={hop}><span style={{ transform: dx > 0 && p === 'thief' ? 'scaleX(-1)' : undefined }}>{p === 'wobble' ? <Wave /> : <PowerIcon p={p} />}</span></div></div></>;
}

/** Stolen points walk along the row of players, from the victim to the thief. */
export function Coins({ thefts }: { thefts: { by: string; from: string; amount: number }[] }) {
  const me = useRef<HTMLSpanElement>(null); const [go, set] = useState<{ x: number; y: number; dx: number; k: string; d: number }[]>([]);
  useLayoutEffect(() => { const strip = me.current?.parentElement; if (!strip) return; const o = strip.getBoundingClientRect(); const mid = (id: string) => { const r = strip.querySelector(`[data-seat="${id}"] .devil`)?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2 - o.left, y: r.top + r.height * .62 - o.top } : null; }; set(thefts.flatMap((t, i) => { const a = mid(t.from), b = mid(t.by); return a && b ? times(t.amount).map(k => ({ x: a.x, y: a.y, dx: b.x - a.x, k: `${i}-${k}`, d: 500 + i * 160 + k * 170 })) : []; })); }, []);
  return <span ref={me} className="coins" aria-hidden="true">{go.map(c => <i key={c.k} className="coin" style={css({ left: c.x + 'px', top: c.y + 'px', '--dx': c.dx + 'px', animationDelay: c.d + 'ms' })}><i style={{ animationDelay: c.d + 'ms' }} /></i>)}</span>;
}
