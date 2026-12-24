"""Drafts the charts of the Infernal Orchestra from a recording. Nothing is random: every note sits on an attack that was measured in the recording.
Usage: python3 scripts/chart.py song.wav shared/charts/devil-of-the-night.json [--picture out.png]      (needs librosa; make the wav from the .ogg the TV plays)
The result is a draft. Listen and correct it with `npm run chart`. This script writes over corrections, so give it another file name if there are any."""
import json, sys
import librosa, numpy as np
from scipy.signal import butter, sosfiltfilt

SR, HOP = 44100, 64
BEAT, FIRST = .5505, .310                       # the one tempo that fits the whole recording best, and its first beat
GAP, NOTES, START, END = .36, 46, 1.3, 33.75    # seconds between two notes of one player, notes for each player, first and last moment
SWING = {'bass': 4, 'guitar': 12, 'axe': 9, 'drums': 6, 'keys': 11, 'trumpet': 13, 'percussion': 10}   # the song swings: how many notes sit on the last third of a beat. All others are on the beat, where people tap by themselves
PARTS = {'bass': (45, 220, 'pitch'), 'guitar': (300, 1400, 'pitch'), 'axe': (180, 800, 'pitch'), 'drums': (None, None, 'kit'),
         'keys': (500, 2600, 'pitch'), 'trumpet': (400, 2000, 'pitch'), 'percussion': (3000, 12000, 'kit')}

def band(y, lo, hi): return y if lo is None else sosfiltfilt(butter(4, (lo, hi), btype='band', fs=SR, output='sos'), y)
def rise(x):
    """How fast the sound grows, every 1.5 ms."""
    m = librosa.feature.melspectrogram(S=np.abs(librosa.stft(x, n_fft=1024, hop_length=HOP)) ** 2, sr=SR, n_mels=48)
    l = librosa.power_to_db(m, ref=np.max, top_db=70); d = np.maximum(0, l[:, 6:] - l[:, :-6]).mean(0); return np.concatenate([np.zeros(6), d])
def attacks(x):
    e = rise(x); e = e / np.percentile(e, 99); p = librosa.util.peak_pick(e, pre_max=30, post_max=30, pre_avg=140, post_avg=140, delta=.12, wait=60); return p * HOP / SR, e[p]
def bias():
    """The same method on attacks at known times, so its own error can be taken off."""
    y = np.random.default_rng(1).normal(size=SR * 20) * 1e-4; at = np.arange(1, 19, .7)
    for a in at: i, n = int(a * SR), SR // 4; t = np.arange(n) / SR; y[i:i + n] += np.sin(2 * np.pi * 220 * t) * np.exp(-12 * t) * np.minimum(1, t / .004)
    p, _ = attacks(y); return float(np.median([p[np.argmin(abs(p - a))] - a for a in at]))
def beats(on, strength, length):
    """One tempo, then the small pushes and pulls of the players, measured around every second."""
    def fit(d, w): x = (on - FIRST - d) / (BEAT / 3); y = (on - FIRST - d) / BEAT; near = lambda z, u: np.exp(-(((z - np.round(z)) * u) / .018) ** 2 / 2); return np.sum(w * (near(x, BEAT / 3) + .8 * near(y, BEAT)))
    at = np.arange(1.5, length - 1.5, 1); push = [max(np.arange(-.09, .0901, .003), key=lambda d: fit(d, strength * np.exp(-((on - c) / 2.2) ** 2 / 2))) for c in at]
    b = FIRST + BEAT * np.arange(int((length - FIRST) / BEAT)); return b + np.interp(b, at, push)

def choose(T, worth):
    """The best NOTES moments that are at least GAP apart."""
    n = len(T); prev = [int(np.searchsorted(T, t - GAP, side='right')) for t in T]; best = np.full((NOTES + 1, n + 1), -1e9); best[0] = 0; took = np.zeros((NOTES + 1, n + 1), bool)
    for c in range(1, NOTES + 1):
        for i in range(1, n + 1): a, b = best[c, i - 1], best[c - 1, prev[i - 1]] + worth[i - 1]; took[c, i] = b > a; best[c, i] = max(a, b)
    c, i, pick = NOTES, n, []
    while c and i:
        if took[c, i]: pick.append(i - 1); i = prev[i - 1]; c -= 1
        else: i -= 1
    return pick[::-1]

def main():
    y, _ = librosa.load(sys.argv[1], sr=SR); length = len(y) / SR; off = bias(); on, st = attacks(y); on = on - off; B = beats(on, st, length)
    spots = []                                   # (time, third, how strong the whole band is there)
    for k in range(len(B) - 1):
        for third in (0, 2):
            t = B[k] + (B[k + 1] - B[k]) * third / 3; near = np.where(abs(on - t) < .045)[0]
            if START <= t <= END and len(near): i = near[np.argmax(st[near])]; spots.append((float(on[i]), third, float(st[i])))
    spots.sort(); T = np.array([s[0] for s in spots]); out = {}
    for name, (lo, hi, how) in PARTS.items():
        x = band(y, lo, hi); e = rise(x); e = e / np.percentile(e, 99); own = np.array([e[max(0, int((t + off - .03) * SR / HOP)):int((t + off + .03) * SR / HOP)].max() for t in T])
        clear = .35 + np.minimum(1.2, own) + .3 * np.minimum(1.5, [s[2] for s in spots]); swung = np.array([s[1] > 0 for s in spots]); lo2, hi2, pick = .3, 2.0, []
        for _ in range(18):                      # as many swung notes as asked: the strongest ones
            like = (lo2 + hi2) / 2; pick = choose(T, clear * np.where(swung, like, 1)); n = sum(swung[p] for p in pick)
            if n == SWING[name]: break
            lo2, hi2 = (like, hi2) if n < SWING[name] else (lo2, like)
        if len(pick) != NOTES: raise SystemExit(f'{name}: only {len(pick)} notes fit')
        if how == 'pitch':                       # low notes left, high notes right, compared with their neighbours
            c = np.abs(librosa.cqt(x, sr=SR, hop_length=512, fmin=librosa.midi_to_hz(28), n_bins=72)); height = np.array([float(np.average(np.arange(72), weights=c[:, int((T[p] + .03) * SR / 512):int((T[p] + .2) * SR / 512)].mean(1) ** 3)) for p in pick])
        else:                                    # drums left, snares in the middle, cymbals right
            f = np.abs(librosa.stft(y, n_fft=2048, hop_length=256)); hz = librosa.fft_frequencies(sr=SR, n_fft=2048); height = []
            for p in pick: w = f[:, int(T[p] * SR / 256):int((T[p] + .06) * SR / 256)].mean(1); height.append(float(np.sum(w * np.log(np.maximum(hz, 30))) / np.sum(w)))
            height = np.array(height)
        lanes = []
        for i, h in enumerate(height):
            near = height[max(0, i - 5):i + 6]; r = (np.sum(near < h) + .5 * np.sum(near == h)) / len(near); lane = 0 if r < .36 else 1 if r < .66 else 2
            if len(lanes) > 1 and lanes[-1] == lanes[-2] == lane: lane = 1 if lane != 1 else (2 if r >= .5 else 0)   # never three in a row
            lanes.append(lane)
        out[name] = [[round(T[p] * 1000), l] for p, l in zip(pick, lanes)]
    doc = {'version': 1, 'track': 'victory', 'title': 'Devil of the Night', 'audio': 'music/victory.ogg', 'duration': round(length * 1000), 'bpm': round(60 / BEAT, 2), 'difficulty': 'party', 'offset': 0, 'beats': [round(b * 1000) for b in B], 'parts': out}
    text = json.dumps(doc, separators=(',', ':')).replace('"parts":{', '"parts":{\n').replace(']],"', ']],\n"').replace('"beats"', '\n"beats"').replace('"parts"', '\n"parts"'); open(sys.argv[2], 'w').write(text + '\n'); print({k: [sum(1 for _, l in v if l == q) for q in range(3)] + [sum(1 for n, _ in v if min(abs(n / 1000 - B)) > .06)] for k, v in out.items()}, 'bias %.1f ms' % (off * 1000), len(spots), 'moments')
    if '--picture' in sys.argv:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        e = rise(y); fig, ax = plt.subplots(4, 1, figsize=(26, 16))
        for r in range(4):
            a = ax[r]; lo = r * 9; t = np.arange(len(e)) * HOP / SR - off; m = (t >= lo) & (t < lo + 9); a.plot(t[m], e[m] / e.max() * 3, 'k', lw=.7); [a.axvline(b, color='#bbb', lw=.8) for b in B if lo <= b < lo + 9]
            for q, (k, v) in enumerate(out.items()): a.scatter([n / 1000 for n, _ in v if lo <= n / 1000 < lo + 9], [3.6 + q + .22 * l for n, l in v if lo <= n / 1000 < lo + 9], s=26); a.text(lo - .5, 3.7 + q, k)
            a.set_xlim(lo - .6, lo + 9)
        plt.tight_layout(); plt.savefig(sys.argv[sys.argv.index('--picture') + 1], dpi=60)
main()
