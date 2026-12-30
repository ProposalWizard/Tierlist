#!/usr/bin/env python3
"""v86 voice: Harry's approved clone (RUL-KIB-023), one read per chapter, cut into lines with word times. python3 vo86.py [KEY,KEY] (only chapters holding those keys)"""
import base64, json, os, subprocess, sys, urllib.request
from multiprocessing.pool import ThreadPool
HERE = os.path.dirname(os.path.abspath(__file__)); RUN = os.path.abspath(HERE + "/../../../../../.recordings/v86-poch-turnaround/run"); V = "NCPfSStnNUHip7Uya6Vh"
L = json.load(open(HERE + "/lines.json")); only = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else None; seed = int(os.environ.get("SEED", "21"))
chs = []
for k, c, t in L:
    if not chs or chs[-1][0] != c: chs.append((c, []))
    chs[-1][1].append((k, t))
def go(ch):
    c, ls = ch
    if only and not only & {k for k, _ in ls}: return
    text = "\n".join(t for _, t in ls)
    rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_192", data=json.dumps(dict(text=text, model_id="eleven_v4", voice_settings=dict(stability=.5, similarity_boost=.95), seed=seed)).encode(), headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    r = json.loads(urllib.request.urlopen(rq, timeout=110).read()); f = f"{RUN}/{c.replace(' ', '_')}.mp3"; open(f, "wb").write(base64.b64decode(r["audio_base64"])); al = r["alignment"]
    ch_, a, b = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]; full = "".join(ch_); pos = 0; cuts = []
    for k, t in ls: i = full.index(t, pos); pos = i + len(t); cuts.append((k, i, pos))
    for n, (k, i, j) in enumerate(cuts):
        s = max(0 if n == 0 else (b[cuts[n-1][2]-1] + a[i]) / 2, a[i] - .08); e = min((b[j-1] + a[cuts[n+1][1]]) / 2 if n + 1 < len(cuts) else b[-1] + .2, b[j-1] + .15)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-ss", f"{s:.3f}", "-to", f"{e:.3f}", "-ac", "1", "-ar", "48000", "-af", "afade=t=in:d=0.012", f"{RUN}/lines/{k}.wav"], check=True)
        json.dump(dict(alignment=dict(characters=ch_[i:j], character_start_times_seconds=[x - s for x in a[i:j]], character_end_times_seconds=[x - s for x in b[i:j]])), open(f"{RUN}/lines/{k}.json", "w"))
    print(c, f"{b[-1]:.1f}s", flush=True)
ThreadPool(3).map(go, chs); json.dump(L, open(RUN + "/lines.json", "w"), indent=0, ensure_ascii=False)
