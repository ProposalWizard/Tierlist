#!/usr/bin/env python3
"""Full-time videos: Harry's approved clone (RUL-KIB-023), a read per chapter, cut into lines with word times. python3 vo.py <game> [KEY,KEY]  (keys starting "open." are the openings per result). ONLY new or changed chapters are made again."""
import base64, hashlib, json, os, subprocess, sys, urllib.request
from multiprocessing.pool import ThreadPool
H = os.path.dirname(os.path.abspath(__file__)); g = sys.argv[1]; D = json.load(open(f"{H}/games/{g}.json")); KEEP = os.path.abspath(H + f"/../../../../../.recordings/fulltime/{g}"); RUN = f"/dev/shm/ft/{g}/run"; V = "NCPfSStnNUHip7Uya6Vh"; only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None; seed = int(os.environ.get("SEED", "21"))
os.makedirs(RUN + "/lines", exist_ok=True); os.makedirs(KEEP, exist_ok=True); chs = [("open." + k, [("open." + k, t)]) for k, t in D["open"].items()]
for k, c, t in D["lines"]:
    if not chs or chs[-1][0] != c: chs.append((c, []))
    chs[-1][1].append((k, t))
def go(ch):
    c, ls = ch; text = "\n".join(t for _, t in ls); s_ = seed if only and only & {k for k, _ in ls} else 21; n = f"{KEEP}/{c.replace(' ', '_')}-{hashlib.md5((text + str(s_)).encode()).hexdigest()[:8]}"
    if not os.path.exists(n + ".mp3"):
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128", data=json.dumps(dict(text=text, model_id="eleven_v4", voice_settings=dict(stability=.5, similarity_boost=.95), seed=s_)).encode(), headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
        r = json.loads(urllib.request.urlopen(rq, timeout=110).read()); open(n + ".mp3", "wb").write(base64.b64decode(r["audio_base64"])); json.dump(r["alignment"], open(n + ".json", "w"))
    al = json.load(open(n + ".json")); ch_, a, b = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]; full = "".join(ch_); pos = 0; cuts = []
    for k, t in ls: i = full.index(t, pos); pos = i + len(t); cuts.append((k, i, pos))
    for m, (k, i, j) in enumerate(cuts):
        s = max(0 if m == 0 else (b[cuts[m-1][2]-1] + a[i]) / 2, a[i] - .08); e = min((b[j-1] + a[cuts[m+1][1]]) / 2 if m + 1 < len(cuts) else b[-1] + .2, b[j-1] + .15)
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", n + ".mp3", "-ss", f"{s:.3f}", "-to", f"{e:.3f}", "-ac", "1", "-ar", "48000", "-af", "afade=t=in:d=0.012", f"{RUN}/lines/{k}.wav"], check=True)
        json.dump(dict(alignment=dict(characters=ch_[i:j], character_start_times_seconds=[x - s for x in a[i:j]], character_end_times_seconds=[x - s for x in b[i:j]])), open(f"{RUN}/lines/{k}.json", "w"))
    return c, round(b[-1], 1)
r = ThreadPool(3).map(go, chs); print(g, r, "total", round(sum(x for c, x in r if not c.startswith("open.")), 1))
