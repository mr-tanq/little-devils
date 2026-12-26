// What a host has already been shown. It belongs to the browser that hosts, not to a room: that browser keeps the lasting copy, under a random name that says nothing about anybody, and brings it along whenever it opens a room. So it survives new rooms, a refresh, and a server that starts again with nothing.
/** Everything shown, the longest ago first. A mini-game's subject is `game:subject`. */
export class Memory {
  /** Rooms that listen, so that their host can write it down. */ readonly watch = new Set<() => void>();
  /** `since` is when it was last wiped. A copy from before that is worth nothing. */
  constructor(readonly host = '', public since = 0, readonly seen = new Set<string>()) {}
  has(id: string) { return this.seen.has(id); }
  /** Only for what has really been on a screen. Shown again means shown last. */
  add(id: string) { this.seen.delete(id); this.seen.add(id); for (const f of this.watch) f(); }
  wipe(now: number) { this.seen.clear(); this.since = Math.max(now, this.since + 1); for (const f of this.watch) f(); }
  /** Takes in another copy of the same memory. */
  merge(since: number, ids: readonly string[]) { if (since < this.since) return; if (since > this.since) { this.seen.clear(); this.since = since; } /* what only the copy knows is older than what happened here */ const here = [...this.seen]; this.seen.clear(); for (const id of ids) if (!here.includes(id)) this.seen.add(id); for (const id of here) this.seen.add(id); }
  /** One mini-game's part of it. */
  shelf(game: string): Shelf { const k = `${game}:`; return { has: id => this.has(k + id), add: id => this.add(k + id), all: () => [...this.seen].filter(x => x.startsWith(k)).map(x => x.slice(k.length)) }; }
}
export interface Shelf { has(id: string): boolean; add(id: string): void; /** The longest ago first. */ all(): string[] }
/** What nobody has met. Only when there is nothing left, the few that were met the longest ago. */
export function unmet<T extends { id: string }>(l: readonly T[], shelf: Shelf): T[] { const left = l.filter(x => !shelf.has(x.id)); if (left.length) return left; const old = shelf.all(), at = (x: T) => old.indexOf(x.id); return [...l].sort((a, b) => at(a) - at(b)).slice(0, Math.max(1, Math.ceil(l.length / 4))); }
/** The memories of the hosts who were here lately. Only a shortcut: the lasting copy is with the host. */
export class Memories {
  private all = new Map<string, Memory>(); constructor(private max = 500) {}
  open(host: string, since: number, ids: readonly string[]): Memory { const m = this.all.get(host) ?? new Memory(host); this.all.delete(host); this.all.set(host, m); m.merge(since, ids); if (this.all.size > this.max) for (const [k, x] of this.all) if (x !== m && !x.watch.size) { this.all.delete(k); break; } return m; }
}
