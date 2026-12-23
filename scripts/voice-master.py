# Turns the takes into the game's files: trims, evens the loudness, puts the host in the same little theatre as the effects. The voice itself is left alone.
# Usage: python voice-master.py takes_folder client/public/voice
import sys, os, glob, subprocess
takes, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(takes + '/*.wav')):
    af = "silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.12,areverse,highpass=f=70,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140,aecho=1:0.92:23|41|67:0.07|0.05|0.03,loudnorm=I=-16.5:TP=-1.5:LRA=11,apad=pad_dur=0.12"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-af', af, '-ar', '44100', '-ac', '1', '-b:a', '80k', os.path.join(out, os.path.basename(f)[:-4] + '.mp3')], check=True)
