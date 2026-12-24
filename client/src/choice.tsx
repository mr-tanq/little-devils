// The Devil's Choice: the vote for a subject. Everybody votes on their own phone, and the television reads the votes out without saying whose they are.
import { useState, type ReactNode } from 'react';
import { TOPIC, type Topic } from '../../shared/info'; import { ballots, lap } from '../../shared/beats'; import type { View } from '../../shared/types';
import type { Beats } from './net'; import { Locked, Look, type Me, type Run } from './phone';
/** One emblem for each subject, drawn with one gold line. */
const SIGN: Record<Topic, string> = {
  music: 'M18 46V14l28-6v32M18 46a7 6 0 1 1-14 0a7 6 0 1 1 14 0M46 40a7 6 0 1 1-14 0a7 6 0 1 1 14 0M18 24l28-6', screen: 'M6 24h48v28H6zM6 24l-1-9 46-10 1 9zM16 13l7 8M29 10l7 8M42 7l7 8',
  sport: 'M30 5a25 25 0 1 0 .1 0M30 20l10 7-4 12H24l-4-12zM30 20V6M40 27l13-5M36 39l8 11M24 39l-8 11M20 27L7 22', retro: 'M5 14h50v32H5zM22 30a5 5 0 1 1-10 0a5 5 0 1 1 10 0M48 30a5 5 0 1 1-10 0a5 5 0 1 1 10 0M22 25h16M16 46l4-7h20l4 7',
  gaming: 'M18 18h24c10 0 14 10 14 20 0 8-9 9-13 2l-3-5H20l-3 5c-4 7-13 6-13-2 0-10 4-20 14-20zM19 23v9M14.5 27.5h9M38 25.5h.1M44 30h.1', dark: 'M30 5C16 5 7 14 7 27c0 8 4 12 9 15v10h28V42c5-3 9-7 9-15C53 14 44 5 30 5zM25 28a5 5 0 1 1-10 0a5 5 0 1 1 10 0M45 28a5 5 0 1 1-10 0a5 5 0 1 1 10 0M30 34l-3 6h6zM25 52v-6M35 52v-6',
  travel: 'M30 5a25 25 0 1 0 .1 0M5 30h50M30 5c-16 15-16 35 0 50M30 5c16 15 16 35 0 50M10 17h40M10 43h40', science: 'M22 6h16M25 6v18L9 48c-2 4 0 7 4 7h34c4 0 6-3 4-7L35 24V6M16 38h28M26 46h.1M34 43h.1',
};
export const Emblem = ({ t }: { t: Topic }) => <svg className="sign1" viewBox="0 0 60 60" aria-hidden="true"><path d={SIGN[t]} /></svg>;

export function Vote({ v, me, run }: { v: View; me: Me; run: Run }) {
  const [sent, send] = useState<Topic | null>(null); const mine = me.submission as Topic | undefined ?? null;
  if (v.phase === 'CHOSEN') return <Look title="Look at the TV">{mine ? `You voted for ${TOPIC[mine]}. Tell nobody.` : 'The votes are being counted.'}</Look>;
  if (mine) return <Locked title={TOPIC[mine]}>Your vote is in, and it is secret.</Locked>;
  return <><h2 className="prompt">Vote for a subject. Everybody gets four questions about the winner.</h2><div className="topics">{v.choice!.topics.map(t => <button key={t} data-topic={t} className={sent === t ? 'held' : ''} disabled={!!sent} onClick={async () => { send(t); if (!(await run('choose', { value: t })).ok) send(null); }}><Emblem t={t} /><b>{TOPIC[t]}</b></button>)}</div></>;
}

export function VoteTv({ v, beat, host, top, strip }: { v: View; beat: Beats; host: ReactNode; top: ReactNode; strip: ReactNode }) {
  const { topics, result: r } = v.choice!, n = v.players.filter(p => p.answered).length, here = v.players.filter(p => p.connected).length; const read = r ? ballots(r.votes) : [], shown = read.filter((_, i) => beat.is(`b${i + 1}`)); const won = !!r && beat.is('winner'), jump = r?.tied.length && !won ? Array.from({ length: 40 }, (_, i) => i).filter(i => beat.is(`s${i + 1}`)).pop() : undefined, lit = r && jump !== undefined ? lap(r.tied, r.winner, jump) : null;
  const title = !r ? 'What shall it be?' : won ? TOPIC[r.winner] : r.mute ? 'Nobody voted' : jump !== undefined ? 'Fate decides' : beat.is('tie') ? 'A tie!' : 'The votes are in';
  return <>{top}<div className={`ballot ${r ? 'closed' : ''} ${won ? 'won' : ''} ${beat.is('tie') || r?.mute ? 'level' : ''}`} key={v.phaseId}><h1 key={title} className={`title ${won || beat.is('tie') ? 'slam' : ''}`}>{title}</h1><p className="lead">{!r ? `${n} of ${here} have voted, in secret` : won ? 'Four questions, for everybody' : '\u00a0'}</p>
    <ul>{topics.map((t, i) => { const k = shown.filter(x => x === t).length, last = shown[shown.length - 1] === t && !beat.is('tie') && !won; return <li key={t} data-topic={t} className={`${won ? t === r!.winner ? 'crowned1' : 'lost1' : lit === t ? 'lit' : (beat.is('tie') || r?.mute) && r!.tied.includes(t) ? 'even' : beat.is('tie') ? 'lost1' : ''}`} style={{ animationDelay: `${i * .12}s` }}><Emblem t={t} /><b>{TOPIC[t]}</b><span className="ticks">{Array.from({ length: k }, (_, j) => <i key={j} className={last && j === k - 1 ? 'new' : ''} />)}</span>{r && k > 0 && <strong>{k}</strong>}</li>; })}</ul>{host}</div>{strip}</>;
}
