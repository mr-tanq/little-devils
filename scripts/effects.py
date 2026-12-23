# Builds every sound effect from scratch: struck bars, plucked strings, wood, glass, coins, cloth and a small bassoon, all in one little theatre.
# Usage: python effects.py client/public/sfx   (needs numpy and ffmpeg). Nothing is sampled from anywhere. Key: see ROOT.
import sys, os, subprocess, numpy as np
R = 44100; rng = np.random.default_rng(6); out = sys.argv[1]; os.makedirs(out, exist_ok=True); hz = lambda n: 440 * 2 ** ((n - 69) / 12); T = lambda d: np.arange(int(d * R)) / R
def noise(d): return rng.standard_normal(int(d * R))
def band(x, lo, hi): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(F / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
def modes(d, parts): t = T(d); return sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / k) for f, a, k in parts)
def celesta(n, d=1.1, v=1): f = hz(n); y = modes(d, [(f, 1, .42), (f * 1.002, .35, .38), (f * 4.01, .22, .09), (f * 9.2, .06, .03)]); y[:300] += band(noise(300 / R), 1800, 7000) * .12; return v * y
def pizz(n, d=.6, v=1, dark=.5):  # a plucked string with a body around it
    N = int(R / hz(n)); b = band(rng.uniform(-1, 1, N * 4), 60, 5200)[:N]; b -= b.mean(); y = np.empty(int(d * R)); y[:N] = b[:len(y[:N])]
    for i in range(N, len(y), N): k = min(N, len(y) - i); p = y[i - N:i]; y[i:i + k] = (.994 * ((1 - dark * .5) * p + dark * .5 * np.roll(p, 1)))[:k]
    t = T(d); y = y * np.exp(-t / .2) / (np.abs(y).max() + 1e-9); return v * (y + .5 * band(y, 180, 420) + modes(d, [(hz(n), .3, .16)]))
def wood(f, d=.16, v=1): y = modes(d, [(f, 1, .022), (f * 2.57, .5, .013), (f * 4.9, .25, .007)]); k = int(.004 * R); y[:k] += band(noise(.004), 900, 8000) * .5; return v * y
def thump(f=70, d=.5, v=1): t = T(d); return v * (np.sin(2 * np.pi * (f * t + 26 * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / .13) + .25 * band(noise(d), 60, 600) * np.exp(-t / .02))
def cloth(d, lo, hi, v=1, peak=.5): t = T(d) / d; return v * band(noise(d), lo, hi) * np.exp(-((t - peak) / .2) ** 2)
def coin(v=1, f=3150, d=.5): return v * modes(d, [(f, .8, .11), (f * 1.47, .6, .13), (f * 2.09, .4, .07), (f * 2.56, .3, .05), (f * 3.2, .15, .03)])
def reed(notes, d, v=1):  # bassoon: a buzzing pipe with a nose. notes = [(when, pitch)]
    t = T(d); p = np.interp(t, [a for a, _ in notes], [b for _, b in notes]) + .12 * np.sin(2 * np.pi * 5.4 * t) * np.minimum(1, t / .25); ph = 2 * np.pi * np.cumsum(hz(p)) / R; f = hz(p); y = 0
    for h in range(1, 22): c = f * h; y = y + np.sin(h * ph) * (np.exp(-((c - 470) / 190) ** 2) + .45 * np.exp(-((c - 1150) / 330) ** 2) + .1 / h)
    return v * y * np.minimum(1, t / .025) * np.minimum(1, (d - t) / .07)
def strings(ns, d, v=1, trem=0, swell=None):
    t = T(d); y = 0
    for n in ns:
        for c in (-.07, 0, .06): f = hz(n + c); ph = f * t + .004 * np.sin(2 * np.pi * 5 * t + n) + rng.random(); y = y + sum(np.sin(2 * np.pi * h * ph) / h for h in range(1, 15) if f * h < 4200)
    y = y / len(ns) / 3 * (1 - .45 * (.5 + .5 * np.sin(2 * np.pi * 13 * t)) if trem else 1); e = np.interp(t / d, *swell) if swell else np.minimum(1, t / .06) * np.minimum(1, (d - t) / .2); return v * band(y * e, 90, 2600)
def brass(ns, d, v=1): t = T(d); e = np.minimum(1, t / .045) * np.minimum(1, (d - t) / .12); return v * sum(sum(np.sin(2 * np.pi * h * hz(n) * t + h) * np.exp(-h / (2.2 + 4 * e)) for h in range(1, 14)) for n in ns) * e / len(ns)
def mix(d, *parts):
    y = np.zeros(int(d * R))
    for at, x in parts: i = int(at * R); k = min(len(x), len(y) - i); y[i:i + k] += x[:k]
    return y
def room(y, wet, size=.55):
    n = int(size * 2.2 * R); t = np.arange(n) / R; o = []
    for _ in range(2): ir = band(rng.standard_normal(n), 220, 5200) * np.exp(-t / (size / 3.2)); ir[:int(.011 * R)] = 0; ir /= np.sqrt((ir ** 2).sum()); m = len(y) + n; o.append(np.fft.irfft(np.fft.rfft(y, m) * np.fft.rfft(ir, m), m)[:len(y)])
    return np.stack([y + wet * o[0], y + wet * o[1]], 1)
def save(name, y, peak, wet=.3, size=.55):
    z = room(y, wet, size); k = int(min(.12, len(y) / R * .3) * R); z[-k:] *= np.linspace(1, 0, k)[:, None] ** 2; z *= 10 ** (peak / 20) / np.abs(z).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-b:a', '96k', f'{out}/{name}.mp3'], input=z.astype(np.float32).tobytes(), check=True)
ROOT = int(sys.argv[2]) if len(sys.argv) > 2 else 59; r = ROOT  # the minor key of the theme
save('join', mix(.75, (0, wood(620, v=.7)), (.05, celesta(r + 24)), (.15, celesta(r + 31, v=.9))), -9)
save('ready', mix(.5, (0, wood(420, v=.9)), (0, thump(110, .2, .5)), (.03, celesta(r + 27, .4, .35))), -12)
save('tick', mix(.16, (0, wood(980, .1))), -17, .12, .2); save('last', mix(.24, (0, wood(700, .14)), (0, thump(120, .15, .5))), -12, .15, .25); save('tap', mix(.18, (0, wood(1350, .08, .8))), -19, .15, .25)
save('count', mix(.6, (0, thump(82, .45)), (0, wood(520, v=.5)), (.01, pizz(r - 12, .5, .5))), -8)
save('intro', mix(1.9, (0, cloth(.7, 300, 2600, .5)), *[(.12 + i * .11, pizz(r + n, .6, .8)) for i, n in enumerate([0, 3, 7, 12, 11])], (.72, pizz(r - 12, .9, 1)), (.72, celesta(r + 24, 1.1, .5)), (.72, thump(66, .6, .7))), -8, .4)
save('question', mix(.65, (0, cloth(.16, 1200, 7000, .5, .7)), (.1, wood(480, v=.9)), (.1, thump(95, .25, .6)), (.12, pizz(r + 12, .5, .5)), (.2, pizz(r + 15, .45, .45))), -9)
save('lock', mix(.8, (0, thump(64, .5, 1.1)), (0, wood(300, .2, .9)), (.14, wood(240, .22, 1)), (.14, thump(56, .55, 1)), (.02, cloth(.3, 200, 1500, .25))), -7, .32)
save('reveal', mix(1.7, (0, strings([r - 12, r - 5, r + 1], 1.5, .9, 1, ([0, .8, 1], [.05, 1, 0]))), *[(.1 + i * .16, celesta(r + 24 + n, .6, .1 + .05 * i)) for i, n in enumerate([0, 1, 3, 6, 7, 9, 11])]), -11, .35)
save('right', mix(1.25, *[(i * .075, celesta(r + 24 + n, 1, .75)) for i, n in enumerate([3, 7, 10, 15])], (.3, pizz(r + 3, .6, .6)), (.3, strings([r + 3, r + 7, r + 10], .7, .35))), -8, .38)
save('wrong', mix(1.15, (0, reed([(0, r + 5), (.22, r + 4.6)], .25, .8)), (.27, reed([(0, r + 3), (.2, r + 2.6)], .24, .8)), (.54, reed([(0, r + 1), (.12, r + .8), (.46, r - 3.5)], .48, .9)), (.98, pizz(r - 12, .17, .6))), -9, .25)
save('mild', mix(.85, (0, pizz(r + 12, .5, .8)), (.13, pizz(r + 10, .5, .7)), (.27, celesta(r + 30, .55, .6))), -10)
shard = lambda n, span, v: [(rng.random() ** 1.7 * span, modes(.3, [(rng.uniform(2300, 6200), v * rng.uniform(.3, 1), rng.uniform(.015, .07))])) for _ in range(n)]
save('ice', mix(1.1, (0, cloth(.45, 2600, 9000, .5, .75)), *[(.3 + a, b) for a, b in shard(26, .4, .5)], (.3, wood(900, v=.9)), (.3, thump(120, .3, .7)), (.32, celesta(r + 36, .7, .3)), (.36, celesta(r + 37, .7, .25))), -9, .4)
t = T(.8); wob = lambda n: np.sin(2 * np.pi * np.cumsum(hz(n + 1.6 * np.sin(2 * np.pi * 5.2 * t) * (1 - t / 1.1))) / R)
save('wobble', mix(.95, (0, (wob(r + 15) + .3 * wob(r + 27) + .5 * wob(r + 15.4)) * np.exp(-t / .33)), (0, reed([(0, r + 3), (.2, r + 5), (.4, r + 1), (.6, r + 4), (.7, r)], .72, .45))), -10, .3)
save('thief', mix(.9, (0, cloth(.3, 700, 5200, 1, .6)), (.24, coin(.55)), (.37, coin(.5, 3500)), (.1, pizz(r + 1, .3, .5)), (.2, pizz(r, .35, .5))), -10, .28)
g = celesta(r + 36, .55)[::-1] * np.linspace(0, 1, int(.55 * R)) ** 2
save('mirror', mix(1.05, (0, g * .8), (0, cloth(.5, 3000, 9000, .25, .85)), (.52, modes(.5, [(hz(r + 31), .7, .2), (hz(r + 31) * 2.76, .5, .13), (hz(r + 31) * 5.4, .25, .06)]))), -10, .4)
save('double', mix(1, *[(i * .045, coin(.12 + .03 * i, 2700 + 90 * i, .12)) for i in range(6)], (.34, thump(70, .4, 1)), (.34, pizz(r - 12, .4, .8)), (.54, thump(70, .45, 1.1)), (.54, pizz(r - 5, .45, .9)), (.54, coin(.35, 3000))), -8, .3)
save('board', mix(1.1, *[(i * .1, pizz(r + n, .5, .8)) for i, n in enumerate([-12, -9, -5, 0, 3])], *[(i * .1, wood(420 + 90 * i, v=.35)) for i in range(5)], (.5, celesta(r + 27, .6, .5))), -9)
save('final', mix(2.3, (0, thump(48, 1, 1.3)), (0, cloth(.5, 80, 700, .6, .25)), (.05, strings([r - 24, r - 17, r - 12], 2, 1, 0, ([0, .1, .5, 1], [0, 1, .7, 0]))), (.55, celesta(r + 24, 1.4, .3)), (.95, celesta(r + 23, 1.3, .28))), -7, .45, .8)
save('podium', mix(3.4, *[(a, brass([r + 3 + x for x in c], d, .55)) for a, d, c in [(0, .17, (0, 4, 7)), (.2, .17, (0, 4, 7)), (.4, .3, (5, 9, 12)), (.74, .16, (4, 7, 12)), (.94, 1.6, (7, 12, 16))]], *[(a, thump(72, .5, v)) for a, v in [(0, .7), (.4, .8), (.94, 1.3)]], *[(1 + i * .07, celesta(r + 27 + n, 1.2, .4)) for i, n in enumerate([0, 4, 7, 12, 16, 19])], (1.9, coin(.25, 2600)), (1.92, wood(500))), -6, .42, .8)
save('lie', mix(.5, (0, cloth(.12, 1500, 8000, .7, .6)), (.07, wood(760, v=.6)), (.08, pizz(r + 6, .38, .7))), -12); save('truth', mix(.9, (0, thump(78, .4, 1.1)), (0, wood(340, .2, 1)), (.03, celesta(r + 27, .8, .6)), (.03, celesta(r + 31, .8, .5)), (.03, pizz(r + 3, .6, .5))), -7)
save('settle', mix(.6, *[(i * .04, coin(.16, 2900 + 60 * i, .15)) for i in range(4)], (.18, wood(560, v=.7)), (.18, pizz(r + 3, .4, .6))), -13); save('earned', mix(1.1, *[(i * .06, celesta(r + 27 + n, .8, .5)) for i, n in enumerate([0, 2, 4, 7, 9, 12])], (0, cloth(.5, 3500, 9000, .12))), -11, .45)
# ---- the cursed deck and the second set of powers ----
flick = lambda f=1: cloth(.05, 1400 * f, 7500, 1, .3)
save('shuffle', mix(1.9, (0, strings([r - 12, r - 9, r - 6], 1.8, .35, 1, ([0, .7, 1], [.1, 1, 0]))), *[(.1 + .9 * (i / 26) ** .8, flick(.8 + .4 * (i % 3) / 2) * (.45 + .4 * (i % 2))) for i in range(26)], *[(1.12 + i * .035, flick() * .5) for i in range(9)], (1.5, wood(360, .2, .9)), (1.5, thump(90, .25, .6))), -10, .32)
save('deal', mix(.42, (0, cloth(.15, 1300, 8000, .9, .7)), (.11, wood(560, .12, .6)), (.12, celesta(r + 27, .28, .28))), -12, .25)
save('smoke', mix(1.5, (0, wood(300, .15, .7)), (0, thump(58, .4, .9)), (.04, cloth(1.3, 180, 2600, 1.1, .22)), (.1, cloth(1.1, 2500, 7000, .25, .3)), (.12, reed([(0, r - 5), (.6, r - 8)], .7, .3))), -10, .35)
save('luck', mix(1.3, *[(i * .06 + rng.uniform(0, .02), celesta(r + 36 + n, .8, .35 + .03 * i)) for i, n in enumerate([0, 4, 6, 7, 11, 12, 16, 18])], (.5, coin(.35, 3300)), (0, cloth(.6, 3000, 9000, .15))), -12, .45)
save('voodoo', mix(1.5, *[(i * .17, thump(76, .28, .8)) for i in (0, 1, 3)], *[(i * .17, wood(240 + 40 * i, .15, .5)) for i in range(4)], (.55, reed([(0, r + 1), (.3, r + 2.5), (.5, r - 1), (.8, r + .5)], .85, .6)), (.55, strings([r - 12, r - 6, r + 1], .9, .5, 1))), -9, .4)
# ---- the ice on a phone: one crack per tap, and the moment it gives ----
glassy = lambda n, span, v, lo=2400, hi=7800: [(rng.random() ** 1.5 * span, modes(.42, [(rng.uniform(lo, hi), v * rng.uniform(.3, 1), rng.uniform(.02, .11))])) for _ in range(n)]
save('crack', mix(.3, (0, wood(1500, .07, .8)), (0, cloth(.035, 2600, 9500, 1.2, .2)), (.004, modes(.2, [(3350, .5, .03), (5120, .35, .02)])), *[(.01 + a, b) for a, b in glassy(4, .06, .3)]), -10, .2, .25)
save('shatter', mix(1.7, (0, thump(88, .4, 1.2)), (0, cloth(.16, 1500, 10000, 2.2, .12)), (0, wood(760, .1, 1)), *[(.004 + a, b) for a, b in glassy(34, .22, .7)], *[(.2 + a, b) for a, b in glassy(26, .8, .3, 3200, 8800)], (.1, celesta(r + 36, .9, .3)), (.18, celesta(r + 43, 1, .28)), (.27, celesta(r + 48, 1.1, .24))), -6, .4)
# ---- a number guessed to the digit: a held breath, a coin on edge, and the whole theatre lights up ----
save('exact', mix(2.6, (0, cloth(.3, 2500, 9000, .12, .3)), (.24, thump(66, .6, 1.3)), (.24, wood(520, .2, .9)), *[(.26 + i * .055, celesta(r + 24 + n, 1.3, .42)) for i, n in enumerate([0, 4, 7, 12, 16, 19, 24, 28])], (.26, strings([r - 12, r - 5, r, r + 4], 1.9, .12, .6)), *[(.7 + rng.uniform(0, 1.1), coin(.25, 2700 + rng.uniform(0, 900))) for _ in range(9)], (.72, brass([r + 3, r + 7, r + 12], 1.1, .32))), -7, .42, .6)
