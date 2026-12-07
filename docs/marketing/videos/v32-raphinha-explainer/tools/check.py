"""faster_whisper check of every voice line: transcript + duration. python3 check.py <dir with .mp3 or .wav> [ext]"""
import sys, glob, os, json, subprocess, numpy as np
from faster_whisper import WhisperModel
D = sys.argv[1]; ext = sys.argv[2] if len(sys.argv) > 2 else "mp3"
m = WhisperModel("medium.en", device="cpu", compute_type="int8")
for f in sorted(glob.glob(f"{D}/*.{ext}")):
    if ".raw." in f: continue
    a = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout, np.float32)
    segs, info = m.transcribe(a, language="en", beam_size=5)
    print(f"{os.path.basename(f):14s} {info.duration:5.2f}s | " + " ".join(s.text.strip() for s in segs), flush=True)
