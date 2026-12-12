"""Measure the finished v53 mp4: does every result land on its beat? (Harry 12 Dec: "link the results directly to a track")
Audio: the beats are detected again in the FINISHED video's soundtrack (librosa beat tracker + attack snap, as in build.py).
Picture: for each card, the frame where it stops moving (the drop's vertical centre of mass settles) is found in the
decoded video. Prints and saves data/beat_offsets.csv: per result, picture landing minus beat, in ms."""
import csv, json, os, subprocess, sys
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v53-every-city-chelsea"; MP4 = WK + "/knowitball-v53-every-city-chelsea.mp4"
sys.argv = [sys.argv[0]]
import importlib.util
spec = importlib.util.spec_from_file_location("b", D + "/build.py"); b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)
tm = json.load(open(WK + "/timing.json")); land = tm["land"]; FPS = tm["fps"]
# --- audio of the finished file
wav = WK + "/measure.wav"
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", MP4, "-ac", "1", "-ar", "44100", wav], check=True)
beats, _ = b.detect_beats(wav); os.remove(wav)
# --- picture: decode at quarter size, grey
S = 0.25; w, h = int(b.W * S), int(b.H * S)
p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", MP4, "-vf", f"scale={w}:{h},format=gray", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
def fx(x): return (b.SX + x * b.SAFE) * S
def fy(y): return (b.SY + y * b.SAFE) * S
boxes = []
for i in range(len(land)):
    x0, y0 = b.slot_xy(i)
    boxes.append((int(fx(x0 + 20)), int(fx(x0 + b.CW - 20)), int(fy(y0 - b.RISE - 40)), int(fy(y0 + b.CH - 2))))
cent = np.full((len(land), int(tm["total"] * FPS) + 5), np.nan); empty = None; k = 0
while True:
    buf = p.stdout.read(w * h)
    if len(buf) < w * h: break
    f = np.frombuffer(buf, np.uint8).reshape(h, w).astype(np.float32)
    if empty is None: empty = f.copy()
    for i, (xa, xb, ya, yb) in enumerate(boxes):
        if not -0.5 < k / FPS - land[i] < 1.0: continue
        rowd = np.abs(f[ya:yb, xa:xb] - empty[ya:yb, xa:xb]).mean(1)
        on = np.nonzero(rowd > 45)[0]
        if len(on): cent[i, k] = on.max()            # the card's bottom edge (squash keeps it planted on landing)
    k += 1
rows = []
for i, tl in enumerate(land):
    settled = cent[i, int(round((tl + 0.9) * FPS))]
    ks = [kk for kk in range(int((tl - 0.4) * FPS), int((tl + 0.3) * FPS)) if not np.isnan(cent[i, kk]) and cent[i, kk] >= settled - 0.5]
    vis = ks[0] / FPS if ks else float("nan")
    bt = float(beats[np.argmin(np.abs(beats - tl))])
    rows.append([i + 1, b.games[i]["date"], f"{b.games[i]['c']}-{b.games[i]['k']}", round(tl, 4), round(bt, 4), round((tl - bt) * 1000, 1), round(vis, 4), round((vis - bt) * 1000, 1)])
with open(D + "/data/beat_offsets.csv", "w", newline="") as f:
    wr = csv.writer(f); wr.writerow(["game", "date", "city-chelsea", "planned_land_s", "beat_in_final_audio_s", "planned_minus_beat_ms", "picture_lands_s", "picture_minus_beat_ms"]); wr.writerows(rows)
pl = np.array([r[5] for r in rows]); pv = np.array([r[7] for r in rows])
print("planned vs beat ms: mean %.1f, max abs %.1f" % (pl.mean(), np.abs(pl).max()))
print("picture vs beat ms: mean %.1f, max abs %.1f, within one frame (16.7 ms): %d/%d" % (np.nanmean(pv), np.nanmax(np.abs(pv)), int((np.abs(pv) <= 1000 / FPS + 0.1).sum()), len(pv)))
