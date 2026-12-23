# Cuts the game's music out of one finished track. Usage: python music.py track.mp3 client/public/music   (needs numpy and ffmpeg)
# Loops carry their own seam: the end melts into the bar before the loop starts, so the player only has to jump back.
import sys, subprocess, os, json, numpy as np
R = 44100; src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
def env(a): m = np.abs(np.diff(a.mean(1), prepend=0)); k = 220; return np.convolve(m, np.ones(k) / k, 'same')[::22]
def align(a, b):  # nudge the end of the loop so its beats fall exactly on the beats at the start
    w = int(R * 3); A = env(x[int(a * R):int(a * R) + w]); best = max(range(-120, 121), key=lambda d: np.corrcoef(A, env(x[int(b * R) + d * 22:int(b * R) + d * 22 + w])[:len(A)])[0, 1]); return b + best * 22 / R
def save(name, y, lufs, af=''): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', f'{af}loudnorm=I={lufs}:TP=-2:LRA=11:linear=true', '-ar', str(R), '-b:a', '128k', os.path.join(out, name + '.mp3')], input=y.astype(np.float32).tobytes(), check=True)
def loop(name, start, a, b, lufs, af=''):
    b = align(a, b); s, i, j = int(start * R), int(a * R), int(b * R); f = int(R * min(.35, a - start)); y = x[s:j + R // 2].copy(); t = np.linspace(0, np.pi / 2, f)[:, None]
    y[j - s - f:j - s] = y[j - s - f:j - s] * np.cos(t) + x[i - f:i] * np.sin(t); y[j - s:] = x[i:i + len(y) - (j - s)]; save(name, y, lufs, af); return [round((i - s) / R, 4), round((j - s) / R, 4)]
def cut(name, a, b, lufs): y = x[int(a * R):int(b * R)].copy(); n = int(R * .03); y[:n] *= np.linspace(0, 1, n)[:, None]; m = int(R * .5); y[-m:] *= np.linspace(1, 0, m)[:, None]; save(name, y, lufs)
points = {'lobby': loop('lobby', 0, 3.83, 92.83, -18)}
points['interval'] = loop('interval', *map(float, sys.argv[3].split(',')), -19); points['final'] = loop('final', *map(float, sys.argv[4].split(',')), -20, 'lowpass=f=1500,')
cut('victory', float(sys.argv[5]), len(x) / R, -17); print(json.dumps(points))
