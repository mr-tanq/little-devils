import { useState } from 'react'; import { EXCUSE, letters, type AlibiView } from '../../../shared/mini'; import type { View } from '../../../shared/types'; import { Locked, Look, Pen, Sent, type Run } from '../phone'; import { Before } from './before'; import { Ended } from './contest';
type P = { v: View; me: NonNullable<View['me']>; run: Run };
export function AlibiPad({ v, me, run }: P) {
  const m = v.mini as AlibiView, mine = m.mine, s = m.step;
  if (['title', 'tutorial', 'ready'].includes(s)) return <Before v={v} me={me} run={run} title="The Devil’s Alibi" wait="The court opens when everybody is ready." />;
  if (s === 'void') return <Look title={m.silent ? 'Not one excuse' : 'Round cancelled'}>No points this time. Look at the TV.</Look>;
  if (s === 'reveal') return <Look title="Look at the TV">The jury has spoken.</Look>;
  if (s === 'over') return <Ended v={v} m={m} me={me} best="The best liar here!" lone="Only one excuse" thing="alibi" />;
  if (!mine) return <Look title="Enjoy the show">You were away when this round began. You are in the next one.</Look>;
  if (s === 'charge') return <><p className="mg-charge">{m.charge}</p><p className="mg-hint">Get your story straight…</p></>;
  if (s === 'write') return mine.text ? <Sent title="Alibi delivered" text={mine.text} thing="alibi" closing={v.closing} run={run} /> : <Pen key={v.phaseId} id="excuse" store={`excuse-${v.code}-${v.phaseId}`} kept={mine.draft} label="Your alibi" hint="It was like this when I got here" thing="alibi" rows={4} className="mg-write" cut={t => letters(t).slice(0, EXCUSE).join('')} count={t => { const n = letters(t).length; return <small className={n >= EXCUSE ? 'mg-full' : ''}>{n} / {EXCUSE}</small>; }} send="excuse" run={run}><p className="mg-charge">{m.charge}</p></Pen>;
  if (s === 'parade') return <Look title="Look at the TV">{mine.text ? 'Keep a straight face when yours comes up.' : 'Here come the excuses. None of them is yours.'}</Look>;
  return mine.vote ? <Locked title="Vote delivered">“{m.cards!.find(c => c.id === mine.vote)?.text}”</Locked> : <Choose m={m} run={run} />;
}
function Choose({ m, run }: { m: AlibiView; run: Run }) { const [on, set] = useState<string | null>(null), [busy, setBusy] = useState(false); const open = m.step === 'vote';
  return <><p className="prompt">{open ? 'Which one made you laugh?' : 'Read them. Voting opens soon.'}</p><div className="mg-excuses">{m.cards!.map(c => { const own = c.id === m.mine!.own; return <button key={c.id} data-card={c.id} disabled={own} aria-pressed={on === c.id} onClick={() => set(c.id)}><b>{c.id.toUpperCase()}</b><span>{c.text}{own && <small>Yours. No voting for yourself.</small>}</span></button>; })}</div><button className="btn main big mg-cast" disabled={!open || !on || busy} onClick={async () => { setBusy(true); await run('vote', { target: on }); setBusy(false); }}>{!open ? 'Voting opens soon' : on ? `Vote for ${on.toUpperCase()}` : 'Pick your favourite'}</button></>; }
