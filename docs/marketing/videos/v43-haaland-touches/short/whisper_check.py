"""Check every voice line with faster_whisper (numpy float32 at 16 kHz, not a path). python3 whisper_check.py [dir]"""
import json, subprocess, sys, numpy as np
from faster_whisper import WhisperModel
R = sys.argv[1] if len(sys.argv) > 1 else "/home/user/Tierlist/.recordings/v43/short/voice"
m = WhisperModel("small.en", device="cpu", compute_type="int8")
for k, text in json.load(open(R + "/vo_lines.json")):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{R}/lines/{k}.wav", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    segs, _ = m.transcribe(a, language="en", beam_size=5)
    print(f"{k}: {' '.join(s.text.strip() for s in segs)}\n    script: {text}")
