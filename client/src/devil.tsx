import { pictures } from './courier';
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { COLORS } from '../../shared/info';
import type { Avatar, Portrait, Power, PublicPlayer } from '../../shared/types';
import { slot } from '../../shared/fit';
import manifest from './art/manifest.json';
import { usePhoto, usePortrait, type PortraitArt } from './net';

const files = manifest.assets as Record<string, { file: string; final: boolean }>;
export const art = (id: string): string | null => files[id] ? '/art/' + files[id].file : null;
/** Pictures that must never be missing for a moment. They are kept in memory, and `there` says whether one can be shown at once. */
interface Kept { img: HTMLImageElement; ok: boolean; wait: (() => void)[] } const kept = new Map<string, Kept>();
const keep = (src: string) => { let k = kept.get(src); if (!k) { const n: Kept = k = { img: new Image(), ok: false, wait: [] }; const done = () => { n.ok = true; n.wait.splice(0).forEach(f => f()); }; n.img.onload = done; n.img.onerror = () => { done(); kept.delete(src); }; n.img.src = src; kept.set(src, n); } return k; };
/** A picture that changes only when the next one has arrived: until then the old one stays. */
function Steady({ src }: { src: string }) { const [shown, show] = useState(src); useEffect(() => { if (src === shown) return; const k = keep(src); if (k.ok) { show(src); return; } let live = true; k.wait.push(() => { if (live) show(src); }); return () => { live = false; }; }, [src, shown]); return <img src={src === shown || kept.get(src)?.ok ? src : shown} alt="" draggable={false} />; }
/** Backgrounds without finished art borrow the finished stage instead of clashing with it. */
export const backdrop = (id: string) => files[id]?.final ? art(id) : files['bg/stage']?.final ? art('bg/stage') : art(id);
/** Fetch the cards and powers early, so none of them pops in halfway through a scene. */
export const readyArt = () => { const l: string[] = []; for (const [k, a] of Object.entries(files)) if (/^(power|card|mc|award)\/|^fx\/(gloom|streak|bat|exact|dots|stars|sweat|crown)/.test(k)) l.push('/art/' + a.file); pictures(l); };
/** The scenery of the big scenes, for the TV only. */
export const readyStage = () => pictures(['curtain-left', 'curtain-right', 'frame', 'stage', 'recap', 'final', 'podium'].map(f => `/art/backgrounds/${f}.webp`), true);
/** The first of these that is painted. */
export const stageArt = (...ids: string[]) => backdrop(ids.find(i => files[i]?.final) ?? ids[ids.length - 1]);
export const finished = (id: string) => !!files[id]?.final;
/** The class for so many people. More than ten stand in two rows, see crowd.css. */ export const crowd = (n: number) => n > 10 ? `n${n} vast` : `n${n}`;
/** A list of results that has to be lower for many people. */ export const tight = (n: number) => n > 10 ? 'mg-tight mg-packed' : n > 6 ? 'mg-tight' : '';
export const Sign = ({ ok, label }: { ok: boolean; label?: string }) => <svg className={ok ? 'sign-ok' : 'sign-no'} viewBox="0 0 40 40" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}><path d={ok ? 'M5 22l10 10L35 8' : 'M8 8l24 24M32 8L8 32'} /></svg>;
export const CREATURES = manifest.creatures;
/** An optional layer that is still a stand-in would clash with finished artwork, so it is left out once the shell is final. */
const extra = (c: string, part: string) => files[`${c}/shell`]?.final && !files[`${c}/${part}`]?.final ? null : art(`${c}/${part}`);
export type Mood = 'idle' | 'think' | 'right' | 'wrong' | 'shock' | 'win' | 'iced';
const FACE: Record<Mood, string> = { idle: 'idle', think: 'idle', right: 'smug', win: 'smug', wrong: 'sulk', shock: 'shock', iced: 'shock' };
const FX: Partial<Record<Mood, string>> = { think: 'fx/dots', right: 'fx/stars', wrong: 'fx/sweat' };
export const RoomCtx = createContext<{ code: string; token: string | null; roster?: Portrait[] }>({ code: '', token: null });
const pc = (n: number) => `${n * 100}%`;

/** A fixed portrait: the body never changes; the four faces wait on the same spot and only one is visible. */
const Likeness = ({ fit, pics, mood, one }: { fit: Portrait; pics: PortraitArt; mood: string; one?: boolean }) => { const [x, y, w] = fit.face; return <><img className="lay" src={pics.body} alt="" draggable={false} />{(['idle', 'smug', 'sulk', 'shock'] as const).filter(m => !one || m === mood).map(m => <img key={m} className={`likeness ${m === mood ? 'on' : ''}`} src={pics[m]} alt="" draggable={false} style={{ left: pc(x), top: pc(y), width: pc(w), height: pc(w) }} />)}</>; };
/** Layers: disc, back, face or photo, shell, power overlay, reaction. All placement comes from the manifest. */
export function Figure({ avatar, mood = 'idle', photo, face, power, still, crown, label }: { avatar: Avatar; mood?: Mood; photo?: string | null; face?: ReactNode; power?: Power | null; still?: boolean; crown?: boolean; label?: string }) {
  const c = CREATURES[avatar.creature] ?? CREATURES[0], a = c.aperture, side = slot(a); const [blink, setBlink] = useState(false); const canBlink = !still && !photo && !face && !!extra(c.id, 'face-blink') && FACE[mood] === 'idle';
  useEffect(() => { if (!canBlink) return; let t = 0, u = 0; const go = () => { t = window.setTimeout(() => { setBlink(true); u = window.setTimeout(() => { setBlink(false); go(); }, 140); }, 2200 + Math.random() * 4200); }; go(); return () => { clearTimeout(t); clearTimeout(u); }; }, [canBlink]);
  const room = useContext(RoomCtx), fit = avatar.secret ? room.roster?.find(x => x.id === avatar.secret) : undefined, pics = usePortrait(room.code, room.token, fit?.id);
  const grow = 1.03; const hole: CSSProperties = { left: pc(a.cx - a.rx * grow), top: pc(a.cy - a.ry * grow), width: pc(a.rx * 2 * grow), height: pc(a.ry * 2 * grow), transform: `rotate(${a.rot}deg)` };
  const inner: CSSProperties = { width: pc(side / (a.rx * 2 * grow)), height: pc(side / (a.ry * 2 * grow)), left: pc(.5 - side / (a.rx * 4 * grow)), top: pc(.5 - side / (a.ry * 4 * grow)), transform: `rotate(${-a.rot}deg)` };
  useEffect(() => { for (const f of ['shell', 'face-idle', 'face-smug', 'face-sulk', 'face-shock']) { const x = art(`${c.id}/${f}`); if (x) keep(x); } }, [c.id]);
  const back = extra(c.id, 'back'), fx = FX[mood], spot = fit && pics !== null ? fit.fx : c.fx;
  return <div className={`devil m-${mood}${still ? ' still' : ''}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <div className="disc" style={{ background: COLORS[avatar.color]?.hex }} />
    <div className="rig">
      {fit && pics !== null ? pics && <Likeness fit={fit} pics={pics} mood={FACE[mood]} one={still} /> : <>{back && <img className="lay back" src={back} alt="" style={{ transformOrigin: `${pc(c.tail[0])} ${pc(c.tail[1])}` }} />}
      <div className="hole" style={hole}><div className="in" style={inner}>{face ?? <Steady src={photo ?? art(`${c.id}/face-${blink ? 'blink' : FACE[mood]}`)!} />}</div></div>
      <img className="lay" src={art(`${c.id}/shell`)!} alt="" draggable={false} /></>}
      {power && <img className={`lay pow p-${power}`} src={art(`power/${power}/overlay`)!} alt="" />}
      {fx && <img className="fx" src={art(fx)!} alt="" style={{ left: pc(spot[0]), top: pc(spot[1]) }} />}
      {crown && <img className="crown" src={art('fx/crown')!} alt="" />}
    </div>
  </div>;
}
export function Devil({ p, ...rest }: { p: PublicPlayer } & Omit<Parameters<typeof Figure>[0], 'avatar' | 'photo'>) { const r = useContext(RoomCtx); const photo = usePhoto(r.code, p.id, p.photo, r.token); return <Figure avatar={p.avatar} photo={photo} {...rest} />; }
export function Wordmark() { const f = art('logo/wordmark'); if (f) return <img className="wordmark" src={f} alt="Little Devils" />;
  const w = (s: string, k: number) => <span className="wl">{[...s].map((c, i) => <i key={i} style={{ transform: `rotate(${[-4, 3, -2, 5, -3, 2][(i + k) % 6]}deg) translateY(${[0, 5, -3, 3, -4, 2][(i * 2 + k) % 6] / 100}em)` }}>{c}</i>)}</span>;
  return <h1 className="wordmark text" aria-label="Little Devils"><span aria-hidden="true">{w('Little', 0)}{w('Devils', 3)}</span></h1>; }
export const PowerIcon = ({ p }: { p: Power }) => <img className="picon" src={art(`power/${p}/icon`)!} alt="" />;
export const Mark = ({ i }: { i: number }) => <span className="mark" aria-hidden="true"><svg viewBox="0 0 40 40">{[<path key="a" d="M20 5l16 29H4z" />, <circle key="b" cx="20" cy="20" r="15" />, <path key="c" d="M6 6h28v28H6z" />, <path key="d" d="M20 2l18 18-18 18L2 20z" />][i % 4]}<text x="20" y={i % 4 === 0 ? 30 : 26} textAnchor="middle">{'ABCDEFGHIJKL'[i]}</text></svg></span>;
