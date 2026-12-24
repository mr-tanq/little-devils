import { useEffect, useRef, useState } from 'react'; import { EXCUSE, letters, type AlibiView } from '../../../shared/mini'; import type { View } from '../../../shared/types'; import { useLeft } from '../net'; import { Locked, Look, type Run } from '../phone'; import { Before } from './before'; import { Ended } from './contest';
type P = { v: View; me: NonNullable<View['me']>; run: Run };
export function AlibiPad({ v, me, run }: P) {
  const m = v.mini as AlibiView, mine = m.mine, s = m.step;
  if (['title', 'tutorial', 'ready'].includes(s)) return <Before v={v} me={me} run={run} title="The Devil’s Alibi" wait="The court opens when everybody is ready." />;
  if (s === 'void') return <Look title={m.silent ? 'Not one excuse' : 'Round cancelled'}>No points this time. Look at the TV.</Look>;
  if (s === 'reveal') return <Look title="Look at the TV">The jury has spoken.</Look>;
  if (s === 'over') return <Ended v={v} m={m} me={me} best="The best liar here!" lone="Only one excuse" thing="alibi" />;
  if (!mine) return <Look title="Enjoy the show">You were away when this round began. You are in the next one.</Look>;
  if (s === 'charge') return <><p className="mg-charge">{m.charge}</p><p className="mg-hint">Get your story straight…</p></>;
  if (s === 'write') return mine.text ? <Locked title="Alibi delivered">“{mine.text}”</Locked> : <Write key={v.phaseId} v={v} run={run} charge={m.charge!} />;
  if (s === 'parade') return <Look title="Look at the TV">{mine.text ? 'Keep a straight face when yours comes up.' : 'Here come the excuses. None of them is yours.'}</Look>;
  return mine.vote ? <Locked title="Vote delivered">“{m.cards!.find(c => c.id === mine.vote)?.text}”</Locked> : <Choose m={m} run={run} />;
}
/** What was typed survives a reload, and goes in by itself when the time runs out. */
function Write({ v, run, charge }: { v: View; run: Run; charge: string }) { const key = `excuse-${v.code}-${v.phaseId}`, [t, set] = useState(() => { try { return sessionStorage.getItem(key) ?? ''; } catch { return ''; } }), [busy, setBusy] = useState(false), { s } = useLeft(v), last = useRef(false); const n = letters(t).length;
  const send = async () => { if (busy || !t.trim()) return; setBusy(true); await run('excuse', { value: t }); setBusy(false); };
  useEffect(() => { if (v.paused) return; if (s > 1) last.current = false; else if (!last.current && v.deadline) { last.current = true; void send(); } }, [s, v.paused]);
  return <form className="lie mg-write" onSubmit={e => { e.preventDefault(); void send(); }}><p className="mg-charge">{charge}</p><label htmlFor="excuse">Your alibi</label><textarea id="excuse" autoFocus rows={4} autoComplete="off" autoCapitalize="sentences" enterKeyHint="send" value={t} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} onChange={e => { const x = letters(e.target.value.replace(/\n/g, ' ')).slice(0, EXCUSE).join(''); set(x); try { sessionStorage.setItem(key, x); } catch { /* private mode */ } }} placeholder="It was like this when I got here" /><small className={n >= EXCUSE ? 'mg-full' : ''}>{n} / {EXCUSE}</small><button className="btn main big" disabled={busy || !t.trim()}>Send my alibi</button></form>; }
function Choose({ m, run }: { m: AlibiView; run: Run }) { const [on, set] = useState<string | null>(null), [busy, setBusy] = useState(false); const open = m.step === 'vote';
  return <><p className="prompt">{open ? 'Which one made you laugh?' : 'Read them. Voting opens soon.'}</p><div className="mg-excuses">{m.cards!.map(c => { const own = c.id === m.mine!.own; return <button key={c.id} data-card={c.id} disabled={own} aria-pressed={on === c.id} onClick={() => set(c.id)}><b>{c.id.toUpperCase()}</b><span>{c.text}{own && <small>Yours. No voting for yourself.</small>}</span></button>; })}</div><button className="btn main big mg-cast" disabled={!open || !on || busy} onClick={async () => { setBusy(true); await run('vote', { target: on }); setBusy(false); }}>{!open ? 'Voting opens soon' : on ? `Vote for ${on.toUpperCase()}` : 'Pick your favourite'}</button></>; }
