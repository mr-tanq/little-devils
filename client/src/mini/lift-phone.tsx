import { useEffect, useRef, useState } from 'react'; import type { LiftView } from '../../../shared/mini'; import type { View } from '../../../shared/types'; import { Look, type Run } from '../phone'; import { Before } from './before'; import { Absent, buzz, Fate } from './sneak-phone'; import { prop } from './stage';
type P = { v: View; me: NonNullable<View['me']>; run: Run };
export function LiftPad({ v, me, run }: P) {
  const m = v.mini as LiftView; if (['title', 'tutorial', 'ready'].includes(m.step)) return <Before v={v} me={me} run={run} title="One More Floor" wait="How greedy are you?" />; if (m.step === 'void') return <Look title="Round cancelled">No points this time.</Look>;
  if (!m.who.includes(me.id)) return <Absent />; const safe = m.bank?.[me.id] ?? 0; if (m.step === 'reveal') return <Look title="Look at the TV">The gold is being counted.</Look>;
  if (m.step === 'over') { const r = m.result!.rows.find(x => x.id === me.id)!, won = m.result!.winners.includes(me.id); return <Fate v={v} me={me} good={won} title={won ? 'The richest of all!' : r.coins ? `${r.coins} gold` : 'Not a single coin'} text={won ? `${r.coins} gold, and still alive.` : r.coins ? 'Not bad. Somebody was braver, or luckier.' : 'Greed is a wonderful teacher.'} points={r.points} />; }
  const purse = <p className="mg-purse"><span>Safe</span><b>{safe}</b></p>, out = m.out?.find(o => o.id === me.id), left = v.players.find(p => m.inside?.includes(p.id));
  if (m.step === 'crash') return <>{purse}<Boom on={!!out} /><Look title={out ? 'You fell!' : 'Lucky you'}>{out ? `${out.coins} gold, gone.` : 'You were already out.'}</Look></>;
  if (m.step === 'leave' && out) return <>{purse}<Look title={`+${out.coins} gold`}>It is yours now. Nobody can take it.</Look></>;
  if (m.step === 'trip') return <>{purse}<Look title={m.trip === m.trips ? 'That was the last trip' : 'Back inside'}>{m.trip === m.trips! - 1 ? 'The next one pays double.' : 'Look at the TV.'}</Look></>;
  if (!m.inside!.includes(me.id)) return <>{purse}<Look title="You are out">{left ? 'Now hope the others fall.' : 'Look at the TV.'}</Look></>;
  if (m.step !== 'choose') return <>{purse}<Look title={`Floor ${m.floor}`}>You carry {m.load ?? 0} gold. Look at the TV.</Look></>;
  return <Choice key={v.phaseId} v={v} m={m} run={run} safe={safe} />;
}
const Boom = ({ on }: { on: boolean }) => { useEffect(() => { if (on) buzz([80, 50, 80, 50, 400]); }, [on]); return null; };
/** Two buttons. They wake up a moment later, and the choice can change until everybody has decided. */
function Choice({ v, m, run, safe }: { v: View; m: LiftView; run: Run; safe: number }) {
  const [awake, wake] = useState(false), pick = m.mine?.choice; useEffect(() => { const t = setTimeout(() => wake(true), 350); return () => clearTimeout(t); }, []); const go = (value: string) => () => void run('choose', { value }); const danger = m.seen?.length ?? 0; void v;
  return <><p className="mg-purse"><span>Safe</span><b>{safe}</b><span>In your hands</span><b className="mg-hot">{m.load ?? 0}</b></p>{danger > 0 && <p className="mg-signs">{m.seen!.map(h => <img key={h} src={prop(h)} alt={h} />)}<span>{danger === 1 ? 'One warning so far' : `${danger} warnings so far`}</span></p>}<button type="button" className="mg-choice mg-out" disabled={!awake} aria-pressed={pick === 'out'} onClick={go('out')}><b>Get out</b><small>Keep {m.load ?? 0} gold</small></button><button type="button" className="mg-choice mg-stay" disabled={!awake} aria-pressed={pick === 'stay'} onClick={go('stay')}><b>One more floor</b><small>Risk it all</small></button><p className="hint" role="status">{pick ? 'Your secret. You can still change it.' : 'If you say nothing, you stay in.'}</p></>;
}
