# Records the host. Usage: npx tsx scripts/voice-lines.ts > lines.json && python voice.py lines.json base_model_folder host.wav takes_folder [only,these,files] [seed]
# Voice model: Qwen3-TTS 1.7B Base (Apache 2.0), run on this computer. host.wav is an invented actor made with the VoiceDesign model from a written description, nobody real.
# Takes that exist are skipped, so it can be stopped and continued. scripts/voice-master.py turns takes into the game's mp3 files.
import json, sys, os, time, torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
lines, model, host, out = sys.argv[1:5]; only = set(sys.argv[5].split(',')) if len(sys.argv) > 5 and sys.argv[5] else None; seed = int(sys.argv[6]) if len(sys.argv) > 6 else 11
SAID = "Well, well, well... look who showed up. Phones out, darlings. Let's ruin some friendships."
os.makedirs(out, exist_ok=True); todo = [l for l in json.load(open(lines)) if (only is None or l['file'] in only) and (only or not os.path.exists(f"{out}/{l['file']}.wav"))]; todo.sort(key=lambda l: len(l['text']))
torch.manual_seed(seed); m = Qwen3TTSModel.from_pretrained(model, device_map='cpu', dtype=torch.float32); p = m.create_voice_clone_prompt(ref_audio=host, ref_text=SAID); t = time.time()
for i in range(0, len(todo), 4):
    b = todo[i:i + 4]; w, sr = m.generate_voice_clone(text=[l['text'] for l in b], language=[l.get('lang', 'English') for l in b], voice_clone_prompt=p * len(b))
    for l, x in zip(b, w): sf.write(f"{out}/{l['file']}.wav", x, sr)
    print(f'{i + len(b)}/{len(todo)} {time.time() - t:.0f}s', flush=True)
