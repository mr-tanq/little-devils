// The Devil's Kitchen. Everybody cooks one soup. Your phone says what it needs, but the thing is on somebody else's shelf, so you have to shout.
import type { Ack } from '../../shared/types.js'; import type { KitchenNews, KitchenOrder, KitchenResult, KitchenView } from '../../shared/mini.js'; import { shuffle } from '../deck.js'; import { PANTRY } from '../../content/mini/pantry.js'; import { Act, type Script } from './act.js'; import { no, yes, type Move, type Table } from './game.js';
/** The numbers of the game. See docs/MINIGAMES.md. */
export const KITCHEN = { /** Before each the shelves change hands. */ courses: 3, seconds: { apron: 4, cook: 27, swap: 4.5, taste: 6, reveal: 9 }, /** How long an order waits, in each course. */ patience: [12000, 10500, 9000], /** What it does to the soup of four people. In a bigger kitchen each thing counts for less. */ start: 40, good: 5, bad: -7, late: -6, /** It burns by itself, this much every second. */ simmer: 2, /** Fingers burnt after a wrong thing. */ burn: 1800, /** The best cook gets this many, the others their share. */ most: 7, /** For everybody, when the soup is this good. */ bonus: [[75, 3], [50, 2], [25, 1]] as const };
/** Things on one shelf. Everything in the kitchen exists once. */ export const shelfFor = (n: number) => n <= 7 ? 5 : n <= 9 ? 4 : 3;

export class Kitchen extends Act<KitchenView> {
  readonly id = 'kitchen' as const; private course = 0; private soup = 0; private shelves = new Map<string, string[]>(); private orders = new Map<string, KitchenOrder>(); private burnt = new Map<string, number>(); private news: KitchenNews[] = []; private n = 0; private k = 0; private served = 0; private asked = new Map<string, number>(); private cooked = new Map<string, number>(); private called = new Map<string, number>(); private spoiled = new Map<string, number>(); private result: KitchenResult | null = null; private last = 0; private shown = 0;
  constructor(t: Table) { super(t, 'ktc', [['soup', 4300], ['order', 4800], ['shout', 5000], ['wrong', 4600], ['swap', 4600]]); }
  protected enter() { this.course = 0; this.soup = KITCHEN.start; this.served = 0; this.news = []; this.result = null; for (const m of [this.asked, this.cooked, this.called, this.spoiled]) m.clear(); this.deal(); this.go('apron', KITCHEN.seconds.apron); }
  /** Everybody gets new things, and as few as possible of their own old ones. */
  private deal() { const each = shelfFor(this.who.length), all = shuffle(Object.keys(PANTRY), this.t.rng).slice(0, each * this.who.length), old = new Map(this.shelves); this.shelves.clear(); this.orders.clear(); this.burnt.clear(); for (const id of this.who) { const mine = all.filter(x => !old.get(id)?.includes(x)).slice(0, each); while (mine.length < each) mine.push(all.find(x => !mine.includes(x))!); for (const x of mine) all.splice(all.indexOf(x), 1); this.shelves.set(id, mine); } }
  /** Something from the shelf of whoever has been asked least, that nobody else is waiting for. */
  private order(id: string) {
    const wanted = new Set([...this.orders].filter(([o]) => o !== id).map(([, o]) => o.item)), before = this.orders.get(id)?.item, here = this.t.here(), l = shuffle(this.who.filter(o => o !== id && here.includes(o)), this.t.rng).sort((a, b) => (this.asked.get(a) ?? 0) - (this.asked.get(b) ?? 0));
    for (const o of l) { const free = this.shelves.get(o)!.filter(x => !wanted.has(x) && x !== before); if (!free.length) continue; this.asked.set(o, (this.asked.get(o) ?? 0) + 1); const of = KITCHEN.patience[this.course - 1]; this.orders.set(id, { n: ++this.n, item: free[Math.floor(this.t.rng() * free.length)], due: Math.round(this.t.at() + of), of }); return; } this.orders.delete(id);
  }
  protected turn() {
    switch (this.step) {
      case 'apron': case 'swap': this.course++; this.last = 0; this.go('cook', KITCHEN.seconds.cook); for (const id of this.who) this.order(id); this.t.wake(200); return this.t.changed();
      case 'cook': this.orders.clear(); if (this.course < KITCHEN.courses) { this.deal(); return this.go('swap', KITCHEN.seconds.swap); } return this.go('taste', KITCHEN.seconds.taste);
      case 'taste': this.count(); return this.go('reveal', KITCHEN.seconds.reveal);
    }
  }
  private tell(kind: KitchenNews['kind'], item: string, by: string, to?: string) { this.soup = Math.max(0, Math.min(100, this.soup + KITCHEN[kind] * 4 / Math.max(3, this.who.length))); this.news = [...this.news, { n: ++this.k, kind, item, by, ...(to ? { for: to } : {}) }].slice(-4); }
  tick() {
    if (this.step !== 'cook') return; const at = this.t.at(), here = this.t.here(); let news = false; this.soup = Math.max(0, this.soup - KITCHEN.simmer * (at - this.last) / 1000); this.last = at; if (Math.abs(this.shown - this.soup) >= 2) news = true;
    for (const id of this.who) { const o = this.orders.get(id); if (!here.includes(id)) { /* nobody shouts for them */ if (o) { this.orders.delete(id); news = true; } continue; } if (!o) { this.order(id); news ||= this.orders.has(id); continue; } if (at >= o.due) { this.tell('late', o.item, id); this.order(id); news = true; } else if (![...this.shelves].some(([p, l]) => l.includes(o.item) && here.includes(p))) { this.order(id); news = true; } }
    if (news) { this.shown = this.soup; this.t.changed(); } this.t.wake(200);
  }
  protected play(pid: string, type: string, m: Move): Ack {
    if (type !== 'cook') return no('Unknown action.'); if (this.step !== 'cook') return no('The kitchen is closed.', 'stale'); const item = m.value; if (typeof item !== 'string' || !this.shelves.get(pid)?.includes(item)) return no('That is not on your shelf.', 'shelf'); const at = this.t.at(); if (at < (this.burnt.get(pid) ?? 0)) return no('Ouch. Wait.', 'burnt');
    const who = [...this.orders].find(([, o]) => o.item === item)?.[0]; if (!who) { this.burnt.set(pid, Math.round(at + KITCHEN.burn)); this.spoiled.set(pid, (this.spoiled.get(pid) ?? 0) + 1); this.tell('bad', item, pid); this.t.changed(); return no('Nobody asked for that!', 'wrong'); }
    this.served++; this.cooked.set(pid, (this.cooked.get(pid) ?? 0) + 1); this.called.set(who, (this.called.get(who) ?? 0) + 1); this.tell('good', item, pid, who); this.order(who); this.t.changed(); return yes;
  }
  protected gone(pid: string) { this.orders.delete(pid); this.shelves.delete(pid); this.news = this.news.filter(x => x.by !== pid && x.for !== pid); if (this.step === 'cook') for (const [id, o] of this.orders) if (![...this.shelves.values()].some(l => l.includes(o.item))) this.order(id); if (this.result) this.result = { ...this.result, rows: this.result.rows.map(r => r.id === pid ? { ...r, id: '' } : r), winners: this.result.winners.filter(x => x !== pid) }; }
  private count() {
    const bonus = KITCHEN.bonus.find(([least]) => this.soup >= least)?.[1] ?? 0, raw = this.who.map(id => ({ id, name: this.t.name(id), cooked: this.cooked.get(id) ?? 0, called: this.called.get(id) ?? 0, spoiled: this.spoiled.get(id) ?? 0 })), of = (r: { cooked: number; called: number; spoiled: number }) => Math.max(0, r.cooked + r.called - r.spoiled), top = Math.max(0, ...raw.map(of));
    const rows = raw.map(r => ({ ...r, points: top && r.cooked + r.called ? Math.round(KITCHEN.most * of(r) / top) + bonus : 0 })).sort((a, b) => b.points - a.points || of(b) - of(a) || a.spoiled - b.spoiled), best = top ? rows.filter(r => r.points === rows[0].points) : []; this.result = { rows, winners: best.length === rows.length ? [] : best.map(r => r.id), soup: Math.round(this.soup), bonus };
  }
  protected points() { return Object.fromEntries(this.result!.rows.filter(r => r.id && r.points).map(r => [r.id, r.points])); }
  protected show(v: KitchenView, pid?: string) {
    v.course = this.course; v.courses = KITCHEN.courses; v.soup = Math.round(this.soup); v.served = this.served; /* the television never says what anybody is waiting for: that is what mouths are for */ if (!pid && this.step === 'cook') v.news = this.news;
    if (pid && ['apron', 'swap', 'cook'].includes(this.step) && this.shelves.has(pid)) { v.mine = { shelf: this.shelves.get(pid)! }; const o = this.orders.get(pid), b = this.burnt.get(pid); if (this.step === 'cook') { if (o) v.mine.order = o; if (b && b > this.t.at()) v.mine.burnt = b; } } if (this.result && (this.step === 'over' || this.step === 'reveal' && !pid)) v.result = this.result;
  }
  protected script(s: Script) { switch (this.step) {
    case 'apron': return Math.max(3500, s.line(200, 'apron') + 300); case 'swap': return Math.max(4200, s.line(200, 'change') + 700);
    case 'taste': { s.put('sip', 0); s.put('verdict', 2600); return Math.max(5600, s.line(2700, this.soup >= 75 ? 'divine' : this.soup >= 25 ? 'edible' : 'poison') + 700); }
    case 'reveal': { s.put('hush', 0); s.put('score', 700); return Math.max(7500, s.line(1000, 'win') + 1200); } default: return null; } }
}
