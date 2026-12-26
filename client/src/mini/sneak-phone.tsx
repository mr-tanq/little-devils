import { useEffect, useRef, useState } from 'react'; import type { SneakView } from '../../../shared/mini'; import { COURSE, where } from '../../../shared/stealth'; import type { View } from '../../../shared/types'; import { Devil } from '../devil'; import { Look, type Run } from '../phone'; import { Before } from './before'; import { clockOf } from './stage'; import { ord } from '../phone';
type P = { v: View; me: NonNullable<View['me']>; run: Run };
export const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* not on this phone */ } };
/** The end of a round on a phone: how it went, and what it paid. */
export const Fate = ({ v, me, good, title, text, points }: { v: View; me: P['me']; good: boolean; title: string; text: string; points: number }) => <><div className="stage"><Devil p={v.players.find(p => p.id === me.id)!} mood={good ? 'win' : points ? 'idle' : 'wrong'} /></div><Look title={title}>{text}</Look>{points > 0 && <p className="delta mg-minidelta">+{points}{!v.mini!.show && <small> practice</small>}</p>}</>;
export const Absent = () => <Look title="Enjoy the show">You were away when this round began. You are in the next one.</Look>;
export function SneakPad({ v, me, run }: P) {
  const m = v.mini as SneakView; if (['title', 'tutorial', 'ready'].includes(m.step)) return <Before v={v} me={me} run={run} title="Don’t Wake the Devil" wait="Hold to sneak. Let go when he looks." />; if (m.step === 'void') return <Look title="Round cancelled">No points this time.</Look>;
  if (!m.who.includes(me.id)) return <Absent />; if (m.step === 'reveal') return <Look title="Look at the TV">He is counting his gold.</Look>;
  if (m.step === 'over') { const r = m.result!.rows.find(x => x.id === me.id)!; return <Fate v={v} me={me} good={!!r.place} title={r.place === 1 ? 'The first thief!' : r.place ? `You came ${ord(r.place)}` : r.caught ? 'Caught' : 'Too slow'} text={r.place ? 'And he never saw you.' : r.caught ? 'He saw you move. No points.' : 'The night was over before you got there.'} points={r.points} />; }
  return <Button key={v.phaseId} v={v} m={m} run={run} />;
}
/** One big button. What counts is when the finger went up, not when the news arrived. */
function Button({ v, m, run }: { v: View; m: SneakView; run: Run }) {
  const r = m.run?.[0], [held, set] = useState(false), on = useRef(false), [, tick] = useState(0), live = m.step === 'sneak'; const vr = useRef(v); vr.current = v;
  const press = (to: boolean) => { if (on.current === to) return; on.current = to; set(to); if (live) void run('hold', { value: { on: to, at: clockOf(vr.current, m.rate) } }); };
  useEffect(() => { const off = () => press(false); addEventListener('blur', off); document.addEventListener('visibilitychange', off); return () => { removeEventListener('blur', off); document.removeEventListener('visibilitychange', off); }; }); useEffect(() => { const t = setInterval(() => tick(n => n + 1), 120); return () => clearInterval(t); }, []);
  useEffect(() => { if (r?.caught) buzz([120, 60, 220]); }, [r?.caught]); useEffect(() => { if (r?.place) buzz(300); }, [r?.place]);
  if (!r) return null; const at = clockOf(v, m.rate), far = where(r, at), stuck = held && r.since === undefined;
  if (r.place) return <div className="mg-role mg-stolen" role="status"><p>You got there</p><h2>{ord(r.place)}</h2><small>Now be quiet for the others. Or do not.</small></div>;
  if (r.caught) return <div className="mg-role mg-busted" role="status"><p>He saw you!</p><h2>Out</h2><small>No points. Watch the others. Quietly, please.</small></div>;
  return <><p className="mg-watch">{live ? 'Eyes on the TV' : 'Get ready…'}</p><button type="button" className={`mg-hold ${held ? 'on' : ''}`} disabled={!live} aria-label="Hold to sneak" onPointerDown={e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* an old phone */ } press(true); }} onPointerUp={() => press(false)} onPointerCancel={() => press(false)} onLostPointerCapture={() => press(false)} onContextMenu={e => e.preventDefault()} onKeyDown={e => { if (e.key === ' ' && !e.repeat) press(true); }} onKeyUp={() => press(false)}><b>{stuck ? 'Let go first' : held ? 'Sneaking…' : 'Hold to sneak'}</b><small>{held ? 'Let go to stop' : 'The longer, the faster. And the louder.'}</small></button><div className="mg-way" role="progressbar" aria-valuenow={Math.round(far)}><i style={{ width: `${100 * far / COURSE}%` }} /></div></>;
}
