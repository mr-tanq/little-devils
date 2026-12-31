// Televisions keep their browser for years. The build translates the language for them, but not what arrays and strings can do, so whatever came later is added here, before anything else runs.
const add = (on: object, name: string, value: unknown) => { if (!(name in on)) Object.defineProperty(on, name, { value, writable: true, configurable: true }); };
function at(this: ArrayLike<unknown>, i = 0) { const n = Math.trunc(i) || 0; return this[n < 0 ? this.length + n : n]; }
add(Array.prototype, 'at', at); add(String.prototype, 'at', at);
add(Array.prototype, 'flat', function (this: unknown[], deep = 1): unknown[] { return this.reduce<unknown[]>((l, x) => l.concat(Array.isArray(x) && deep > 1 ? x.flat(deep - 1) : x), []); });
add(Array.prototype, 'flatMap', function (this: unknown[], f: (x: unknown, i: number, l: unknown[]) => unknown) { return this.reduce<unknown[]>((l, x, i) => l.concat(f(x, i, this)), []); });
add(Array.prototype, 'findLast', function (this: unknown[], f: (x: unknown, i: number, l: unknown[]) => unknown) { for (let i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return this[i]; return undefined; });
add(String.prototype, 'replaceAll', function (this: string, a: string, b: string) { return this.split(a).join(b); });
add(Object, 'fromEntries', (l: Iterable<readonly [string, unknown]>) => { const o: Record<string, unknown> = {}; for (const [k, x] of l) o[k] = x; return o; });
add(Object, 'hasOwn', (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k));
add(window, 'globalThis', window); add(window, 'queueMicrotask', (f: () => void) => { void Promise.resolve().then(f); });
export {};
