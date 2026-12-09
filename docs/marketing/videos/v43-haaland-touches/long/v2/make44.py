"""v4.4 (Harry: "cut out everything from 7 seconds to 43 seconds in the intro"): L02-L06 go, L01 runs straight into L09.
Fast path, no re-transcription: the v4.3 voice is spliced (24 ms crossfades, his room tone in the breath gap) and the v4.3
word times are shifted by the same amount, so every copied v4.3 frame still matches the sound to the frame.
  python3 make44.py      # v4/voice_v43.wav + timings_v43.json -> v4/voice.wav + timings.json (+ beat_shift for build4/mix4)"""
import json, numpy as np, soundfile as sf
REC = "/home/user/Tierlist/.recordings/v43/long/v4"; SR = 48000
CUT = ["L02", "L03", "L04", "L05", "L06"]
A1, C0, LR, XF = 6.12, 42.10, 0.25, 0.024        # keep 0-6.12 (L01 + its tail), room 0.25 s, then from 42.10 (just before L09's breath)
ROOM = (203.0, 203.0 + LR + 2 * XF)                 # his room tone: the bed under the end screen, no voice
v, sr = sf.read(REC + "/voice_v43.wav", dtype="float32"); assert sr == SR
if v.ndim > 1: v = v.mean(1)
T = json.load(open(REC + "/timings_v43.json"))
def seg(a, b): return v[int(a * SR):int(b * SR)].copy()
A = seg(0, A1); B = seg(*ROOM); C = seg(C0, len(v) / SR); F = int(XF * SR); up = np.linspace(0, 1, F, dtype=np.float32)
def join(x, y):
    x = x.copy(); y = y.copy(); y[:F] *= up; x[-F:] *= up[::-1]
    return np.concatenate([x[:-F], x[-F:] + y[:F], y[F:]])
out = join(join(A, B), C)
delta = A1 - XF + (len(B) / SR - XF) - C0
sf.write(REC + "/voice.wav", out, SR, subtype="PCM_16")
def sh(t): return round(t + delta, 3)
rows = []
for r in T["lines"]:
    if r["key"] in CUT: continue
    if r["key"] != "L01":
        r = dict(r); r["start"] = sh(r["start"]); r["end"] = sh(r["end"])
        r["clips"] = [dict(c, at=sh(c["at"])) for c in r["clips"]]; r["words"] = [[w, sh(a), sh(b)] for w, a, b in r["words"]]
    rows.append(r)
J = dict(T, lines=rows, voice_end=sh(T["voice_end"]), end_screen=sh(T["end_screen"]), total=sh(T["total"]), beat_shift=round(delta, 4),
         v44=dict(delta=round(delta, 4), cut=CUT, join=[A1, C0, LR]))
json.dump(J, open(REC + "/timings.json", "w"), indent=1)
print(f"delta {delta:.4f} s; L01 ends {rows[0]['end']}, L09 starts {rows[1]['start']} (gap {rows[1]['start'] - rows[0]['end']:.2f} s); "
      f"voice {len(out) / SR:.2f} s; total {J['total']}")
