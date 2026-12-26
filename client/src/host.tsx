import { useEffect, useState } from 'react';
import { MECHANIC } from '../../shared/info'; import { MINI } from '../../shared/mini'; import type { Settings, View } from '../../shared/types'; import { MiniControls, MiniStart } from './mini/host'; import { go, store, useCalm, useLeft, useRoom, type Act } from './net';
const LEN = { quick: 'Quick', classic: 'Classic', full: 'Full' } as const, COUNT = { quick: 13, classic: 31, full: 36 };
export function Choice<V extends string | boolean>({ label, value, options, on }: { label: string; value: V; options: [V, string, string?][]; on: (v: V) => void }) { return <fieldset className="choice"><legend>{label}</legend><div>{options.map(([v, t, sub]) => <button type="button" key={String(v)} aria-pressed={v === value} onClick={() => on(v)}>{t}{sub && <small>{sub}</small>}</button>)}</div></fieldset>; }
export function SettingsForm({ v, act }: { v: View; act: Act }) {
  const s = v.settings, set = (x: Partial<Settings>) => void act('settings', { settings: x });
  return <div className="settings">
    <Choice label="Length" value={s.length} options={(['quick', 'classic', 'full'] as const).map(l => [l, LEN[l], `${COUNT[l]} rounds, up to ${v.minutes[l]} min`])} on={length => set({ length })} />
    <Choice label="Difficulty" value={s.difficulty} options={[['easy', 'Easy'], ['mixed', 'Mixed'], ['hard', 'Hard']]} on={difficulty => set({ difficulty })} />
    <Choice label="Powers" value={s.powers} options={[[true, 'On'], [false, 'Off']]} on={powers => set({ powers })} />
    <Choice label="Picture rounds" value={s.pictures} options={[[true, 'On'], [false, 'Off']]} on={pictures => set({ pictures })} />
    <Choice label="Pace" value={s.pace} options={[['party', 'Party'], ['brisk', 'Brisk']]} on={pace => set({ pace })} />
  </div>;
}
export function Controls({ v, act, onDone }: { v: View; act: Act; onDone?: () => void }) {
  const [err, setErr] = useState(''); const [sure, setSure] = useState(false), [wipe, setWipe] = useState(false); const run = async (t: string, x = {}) => { const a = await act(t, x); setErr(a.ok ? '' : a.error); if (a.ok) { setSure(false); setWipe(false); onDone?.(); } }; const running = !['LOBBY', 'PODIUM'].includes(v.phase); const resting = ['REVEAL', 'INTERMISSION', 'INTRO', 'CHOSEN', 'DEAL', 'OPENING', 'FINAL_REVEAL'].includes(v.phase); const away = v.players.filter(p => !p.connected || v.phase === 'LOBBY');
  return <div className="controls">
    {v.phase === 'LOBBY' && <button className="btn main big" disabled={v.players.filter(p => p.connected).length < v.minPlayers} onClick={() => run('start')}>Start the game</button>}{v.phase === 'LOBBY' && <MiniStart v={v} run={run} />}
    {v.mini && <MiniControls v={v} run={run} />}
    {running && <>{(!v.mini || v.deadline || v.paused) && <button className="btn main big" onClick={() => run(v.paused ? 'resume' : 'pause')}>{v.paused ? 'Resume' : 'Pause'}</button>}{!v.mini && <button className="btn big" disabled={v.paused} onClick={() => run('skip', { phaseId: v.phaseId })}>{v.phase === 'INTERMISSION' ? 'Skip the recap' : v.phase === 'CHOICE' ? 'Close the vote' : resting ? 'Move on now' : 'Skip this question'}</button>}
      {!sure ? <button className="btn" onClick={() => setSure(true)}>End the game…</button> : <div className="sure"><p>{v.mini && !v.mini.show ? 'Stop this game and go back to the lobby?' : 'End now and go to the podium?'}</p><button className="btn bad" onClick={() => run('end')}>End the game</button><button className="btn" onClick={() => setSure(false)}>Keep playing</button></div>}</>}
    {v.phase === 'PODIUM' && <><button className="btn main big" onClick={() => run('replay')}>Play again</button><button className="btn big" onClick={() => run('lobby')}>Back to the lobby</button></>}
    {['LOBBY', 'INTERMISSION', 'PODIUM', 'MINI'].includes(v.phase) && away.length > 0 && <div className="kick"><h3>Remove a player</h3>{away.map(p => <button className="btn small" key={p.id} onClick={() => run('kick', { playerId: p.id })}>{p.name}{p.connected ? '' : ' (away)'}</button>)}</div>}
    {['LOBBY', 'PODIUM'].includes(v.phase) && !!v.history && (!wipe ? <button className="btn" onClick={() => setWipe(true)}>Reset question history…</button> : <div className="sure"><p>Forget every question and subject you have had so far ({v.history})? They can then come up again.</p><button className="btn bad" onClick={() => run('forget')}>Reset</button><button className="btn" onClick={() => setWipe(false)}>Keep it</button></div>)}
    {err && <p className="err" role="alert">{err}</p>}
  </div>;
}
export function HostRemote({ code }: { code: string }) {
  useCalm(); const [token] = useState(() => { const h = location.hash.slice(1); if (h) { store.set('host:' + code, h); history.replaceState(null, '', location.pathname); } return h || store.get('host:' + code); }); const { view: v, error, online, act, retry } = useRoom(code, 'host', token, true); useEffect(() => { document.title = 'Little Devils remote'; }, []);
  if (!v) return <main className="phone centre"><h2>{error ? 'This remote does not work' : 'Finding your room…'}</h2>{error && <><p>{error.text}</p><button className="btn main" onClick={() => void retry()}>Try again</button><button className="btn" onClick={() => go('/')}>Go home</button></>}</main>;
  return <main className="phone remote">{!online && <p className="bar bad" role="alert">Connection lost. Trying again…</p>}<header><h2>Host remote</h2><b className="code">{code}</b></header><Now v={v} /><Controls v={v} act={act} />{v.phase === 'LOBBY' && <SettingsForm v={v} act={act} />}<p className="hint">Keep this page private. Anyone who has it can control the game.</p></main>;
}
function Now({ v }: { v: View }) { const { s } = useLeft(v); return <p className="now">{v.paused ? 'Paused' : v.phase === 'LOBBY' ? `${v.players.length} of ${v.maxPlayers} players here` : v.phase === 'PODIUM' ? 'The game is over' : v.mini ? `${MINI[v.mini.id].name}${v.deadline ? `, ${s}s` : ''}` : `Round ${v.number} of ${v.total}${v.question ? `: ${MECHANIC[v.question.mechanic].name}` : ''}${v.deadline ? `, ${s}s` : ''}`}</p>; }
