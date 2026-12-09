"""v43 short (copied from v32 tools/prep32.py). Trim each line to its speech, write per-variant vo/<key>.wav, vo/durs.json, words.json, vo_lines.json for build7.
python3 prep7.py <voice_root> [tempo]"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
R = sys.argv[1]; TEMPO = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
LINES = json.load(open(R + "/vo_lines.json")); TXT = dict(LINES)
def words_of(s): return [(m.group(), m.start(), m.end()) for m in re.finditer(r"\S+", s)]
info = {}
for k, text in LINES:
    d = json.load(open(f"{R}/lines/{k}.json")); al = d["alignment"]; ch = al["characters"]; st = al["character_start_times_seconds"]; en = al["character_end_times_seconds"]
    full = "".join(ch); idx = [i for i, c in enumerate(ch) if c.strip()]
    t0, t1 = max(0, st[idx[0]] - 0.03), en[idx[-1]] + float(os.environ.get("TAIL", "0.07"))
    wav = f"{R}/lines/{k}.wav"; raw = f"{R}/lines/{k}.raw.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{R}/lines/{k}.mp3", "-ar", "44100", "-ac", "1", raw], check=True)
    x, sr = sf.read(raw)
    W_ = words_of(full); ws = [st[a] for _, a, _ in W_]; we = [en[b - 1] for _, _, b in W_]
    # squeeze every pause between words down to GAPMAX (a short crossfade hides the join), keep the word times in step
    GAPMAX = float(os.environ.get("GAP", "0.09")); STOPG = float(os.environ.get("STOPGAP", "0.2")); keep = [(t0, we[0])]; new_ws = [0.0]; cur = we[0] - t0
    for i in range(1, len(W_)):
        gap = ws[i] - we[i - 1]; gmax = STOPG if W_[i - 1][0][-1] in ".?!" else GAPMAX
        if k in os.environ.get("NOSQUEEZE", "").split(","): gmax = 9.0   # keep this line's pauses as made (a name got clipped)   # keep a breath at full stops
        s_ = ws[i] - min(gap, gmax) if gap > gmax else we[i - 1]
        keep.append((s_, we[i])); cur += we[i] - s_; new_ws.append(cur - (we[i] - ws[i]))
    keep[-1] = (keep[-1][0], t1)
    xf = int(0.008 * sr); out = np.zeros(0)
    for a_, b_ in keep:
        seg = x[int(a_ * sr):int(b_ * sr)].copy()
        if len(out) and len(seg) > 2 * xf:
            r = np.linspace(0, 1, xf); out[-xf:] = out[-xf:] * (1 - r) + seg[:xf] * r; seg = seg[xf:]
        out = np.concatenate([out, seg])
    sf.write(raw, out, sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"atempo={1.0 if k in os.environ.get('NOTEMPO','').split(',') else TEMPO}", "-ar", "44100", "-ac", "1", wav], check=True)
    x, sr = sf.read(wav); dur = len(x) / sr
    sw = [t / (1.0 if k in os.environ.get('NOTEMPO','').split(',') else TEMPO) for t in new_ws]
    disp = text.split()
    times = sw if len(sw) == len(disp) else [sw[min(len(sw) - 1, int(i * len(sw) / len(disp)))] for i in range(len(disp))]
    info[k] = (dur, [[w.strip(",.?!…"), round(t, 3)] for w, t in zip(disp, times)])
    print(f"{k}: {dur:5.2f} s  {len(disp)/dur:4.2f} words/s")
for V, hook in [x for x in (("A", "hA"), ("B", "hB")) if x[0] in os.environ.get("ONLYV", "AB")]:
    keys = [hook] + [k for k, _ in LINES if not k.startswith("h")]
    out = os.path.join(os.path.dirname(R), V)
    os.makedirs(out + "/vo", exist_ok=True)
    for k in keys:
        subprocess.run(["cp", f"{R}/lines/{k}.wav", f"{out}/vo/{k}.wav"], check=True)
    json.dump([[k, TXT[k]] for k in keys], open(out + "/vo_lines.json", "w"), indent=0)
    json.dump({k: round(info[k][0], 3) for k in keys}, open(out + "/vo/durs.json", "w"))
    json.dump({k: info[k][1] for k in keys}, open(out + "/words.json", "w"), indent=0)
    tot = sum(info[k][0] for k in keys); nw = sum(len(TXT[k].split()) for k in keys)
    print(V, "voice total", round(tot, 2), "s,", round(nw / tot, 2), "words/s")
