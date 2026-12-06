"""Offline voice (Kokoro) for one variant: python3 vo_kokoro.py <workdir> <voice> [speed].
Names are spelt the way they should sound ("Kunya", "Em-bappay"); captions still use the script's spelling."""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro
WK, VOICE = sys.argv[1], sys.argv[2]; SPEED = float(sys.argv[3]) if len(sys.argv) > 3 else 1.3
KD = os.path.dirname(os.path.abspath(__file__)) + "/../../../../.recordings/kokoro/"
k = Kokoro(KD + "kokoro-v1.0.onnx", KD + "voices-v1.0.bin")
say = lambda s: s.replace("Mbappé", "Em-bappay").replace("Cunha", "Kunya")
os.makedirs(WK + "/vo", exist_ok=True)
for key, text in json.load(open(WK + "/vo_lines.json")):
    a, sr = k.create(say(text), voice=VOICE, speed=SPEED, lang="en-gb"); sf.write(f"{WK}/vo/{key}-0.wav", a, sr); print("done", key, flush=True)
