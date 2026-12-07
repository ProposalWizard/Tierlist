"""Short B in Harry's own voice: cut each line from his recording (clip_1156), squeeze long pauses, clean it,
write .recordings/v31v7B/vo/<k>.wav + durs.json + words.json for build7."""
import json, subprocess, numpy as np, soundfile as sf
RAW = "/home/user/Tierlist/.recordings/v31long/raw/clip_1156.mp4"; WK = "/home/user/Tierlist/.recordings/v31v7B"
SR = 44100
import os
SRC = os.environ.get("SRC", RAW); CHAIN = os.environ.get("CHAIN", "highpass=f=80,afftdn=nf=-30,acompressor=threshold=-22dB:ratio=3:attack=8:release=120")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-ac", "1", "-ar", str(SR), "-af", CHAIN, "full.wav"], check=True)
x, _ = sf.read("full.wav")
W = [w for s in json.load(open(RAW.replace(".mp4", ".tx.json"))) for w in s["w"]]
R = {"hB": (68.5, 72), "l2": (75, 80.9), "l3": (91.3, 100), "l4": (54.5, 58.1), "l5": (108, 120), "l6": (124.2, 129),
     "l7": (131.5, 136), "l8": (137.4, 143.8), "l9": (145.5, 150)}
TXT = dict(json.load(open(WK + "/vo_axell/vo_lines.json")))
GAP, STOPG, xf = 0.16, 0.38, int(0.01 * SR)
durs, words = {}, {}
for k, (a, b) in R.items():
    ws = [w for w in W if w[1] >= a and w[2] <= b]
    keep = [(ws[0][1] - 0.06, ws[0][2])]; st = [0.0]; cur = ws[0][2] - keep[0][0]
    for i in range(1, len(ws)):
        gap = ws[i][1] - ws[i - 1][2]; g = STOPG if ws[i - 1][0].strip()[-1] in ".?!," and ws[i - 1][0].strip()[-1] != "," else GAP
        s_ = ws[i][1] - g if gap > g else ws[i - 1][2]
        st.append(cur + (ws[i][1] - s_)); keep.append((s_, ws[i][2])); cur += ws[i][2] - s_
    keep[-1] = (keep[-1][0], ws[-1][2] + 0.12)
    out = np.zeros(0)
    for a_, b_ in keep:
        seg = x[int(a_ * SR):int(b_ * SR)].copy()
        if len(out) and len(seg) > 2 * xf:
            r = np.linspace(0, 1, xf); out[-xf:] = out[-xf:] * (1 - r) + seg[:xf] * r; seg = seg[xf:]
        out = np.concatenate([out, seg])
    f = int(0.02 * SR); out[:f] *= np.linspace(0, 1, f); out[-f:] *= np.linspace(1, 0, f)
    sf.write(f"tmp_{k}.wav", out, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"tmp_{k}.wav", "-af", "loudnorm=I=-18:TP=-2:LRA=7", "-ar", str(SR), "-ac", "1", f"{WK}/vo/{k}.wav"], check=True)
    disp = TXT[k].split()
    if k == "l3": st = [0.0] + st; disp = disp   # he leaves out "Speed." (the card says it): the caption word sits at 0
    t = st if len(st) == len(disp) else [st[min(len(st) - 1, int(i * len(st) / len(disp)))] for i in range(len(disp))]
    words[k] = [[w.strip(",.?!…"), round(v, 3)] for w, v in zip(disp, t)]
    durs[k] = round(len(out) / SR, 3)
    print(f"{k}: {durs[k]:5.2f} s  heard: {''.join(w[0] for w in ws).strip()}")
json.dump(durs, open(WK + "/vo/durs.json", "w")); json.dump(words, open(WK + "/words.json", "w"), indent=0)
print("voice total", round(sum(durs.values()), 2), "AI was", round(sum(json.load(open(WK + "/vo_axell/durs.json")).values()), 2))
