# Records the host. Usage: npx tsx scripts/voice-lines.ts > lines.json && python voice.py lines.json model.onnx voices.bin out_folder [voice]
# Voice model: Kokoro 82M (Apache 2.0), run on this computer. Needs kokoro-onnx, soundfile and ffmpeg.
import json, subprocess, sys, os, tempfile, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
lines, model, voices, out = sys.argv[1:5]; voice = sys.argv[5] if len(sys.argv) > 5 else 'bm_george'
k = Kokoro(model, voices); os.makedirs(out, exist_ok=True)
for l in json.load(open(lines)):
    a, sr = k.create(l['text'], voice=voice, speed=.96, lang='en-gb' if voice[0] == 'b' else 'en-us')
    a = np.trim_zeros(np.where(abs(a) < .004, 0, a)); w = tempfile.mktemp('.wav'); sf.write(w, a, sr)
    # a touch deeper, with a small theatre around him, at an even loudness
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'asetrate={int(sr * .95)},aresample=44100,atempo=1.03,aecho=0.9:0.5:38|67:0.16|0.09,loudnorm=I=-17:TP=-1.5:LRA=9,apad=pad_dur=0.15', '-ar', '32000', '-ac', '1', '-b:a', '56k', os.path.join(out, l['file'] + '.mp3')], check=True); os.remove(w)
