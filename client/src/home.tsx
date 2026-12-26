import { useState } from 'react';
import { art, Figure, finished, Wordmark } from './devil'; import { go, past, send, store } from './net'; import { unlock } from './sound';
export function Home() {
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [tv, setTv] = useState(false); const [code, setCode] = useState(''); const last = store.get('last-host');
  const host = async (demo = false) => { unlock(); setBusy(true); const a = await send('create', demo ? { demo } : { history: past() }); setBusy(false); if (!a.ok) return setErr(a.error); store.set('host:' + a.code, a.token as string); if (!demo) store.set('last-host', a.code as string); go('/tv/' + a.code); };
  return <main className="phone home" style={{ backgroundImage: finished('bg/phone') ? `url(${art('bg/phone')})` : 'radial-gradient(ellipse at 50% 0, #4A1822, transparent 62%)' }}>
    <Wordmark /><p className="tag">Good friends. Bad intentions.</p>
    <div className="trio">{[[7, 3], [0, 7], [4, 4]].map(([c, k], i) => <Figure key={c} avatar={{ creature: c, color: k }} mood={i === 1 ? 'right' : 'idle'} />)}</div>
    <button className="btn main big" onClick={() => go('/play')}>Join a game</button><button className="btn big" disabled={busy} onClick={() => void host()}>{busy ? 'Opening a room…' : 'Host a game'}</button>
    <p className="hint">Host on the TV or laptop. Everybody else joins on a phone.</p>{err && <p className="err" role="alert">{err}</p>}
    {!tv ? <button className="link" onClick={() => setTv(true)}>Show a running game on this screen</button> : <form className="row" onSubmit={e => { e.preventDefault(); if (code.trim()) go('/tv/' + code.trim().toUpperCase()); }}><input id="tv-code" aria-label="Room code" autoFocus value={code} maxLength={6} autoCapitalize="characters" onChange={e => setCode(e.target.value.toUpperCase())} placeholder="Room code" /><button className="btn">Show</button></form>}
    <button className="link" disabled={busy} onClick={() => void host(true)}>Watch a rehearsal without real questions</button>
    {last && store.get('host:' + last) && <button className="link" onClick={() => go('/tv/' + last)}>Back to my room {last}</button>}
  </main>;
}
