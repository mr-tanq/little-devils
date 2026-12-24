import { MINI, type MiniId } from '../../../shared/mini'; import type { View } from '../../../shared/types';
type Run = (t: string, x?: Record<string, unknown>) => Promise<void>; const IDS = Object.keys(MINI) as MiniId[];
export const fewest = 3;
export const MiniStart = ({ v, run }: { v: View; run: Run }) => { const ok = v.players.filter(p => p.connected).length >= fewest; return <>{IDS.map(id => <button className="btn big" key={id} disabled={!ok} onClick={() => run('mini', { value: id })}>{MINI[id].name}{!ok && ` (${fewest} players)`}</button>)}</>; };
/** Everything the host can do besides pausing and ending. */
export const orders = (v: View): { text: string; type: 'mini' | 'skip'; value?: string; main?: boolean }[] => { const m = v.mini; if (!m) return []; switch (m.step) {
  case 'title': case 'tutorial': return [{ text: 'Skip the tutorial', type: 'skip' }]; case 'ready': return [{ text: 'Watch the tutorial again', type: 'mini', value: 'tutorial' }, ...(m.show ? [{ text: 'Skip this act', type: 'mini' as const, value: 'leave' }] : [])];
  case 'write': return [{ text: 'Enough writing', type: 'skip' }]; case 'parade': return [{ text: 'Show them all', type: 'skip' }]; case 'gallery': return [{ text: 'Vote now', type: 'skip' }];
  case 'talk': return [...('more' in m && m.more ? [{ text: '30 more seconds', type: 'mini' as const, value: 'more' }] : []), { text: 'Vote now', type: 'skip' }];
  case 'over': case 'void': return m.show ? [{ text: 'Move on now', type: 'skip', main: true }] : [{ text: 'Another round', type: 'mini', value: 'round', main: true }]; case 'reveal': return [{ text: 'Move on now', type: 'skip' }]; default: return []; } };
export const MiniControls = ({ v, run }: { v: View; run: Run }) => <>{orders(v).map(o => <button className={`btn big ${o.main ? 'main' : ''}`} key={o.text} disabled={v.paused} onClick={() => run(o.type, { phaseId: v.phaseId, value: o.value })}>{o.text}</button>)}{!v.mini!.show && ['over', 'void'].includes(v.mini!.step) && <button className="btn big" onClick={() => run('end')}>Back to the lobby</button>}</>;
