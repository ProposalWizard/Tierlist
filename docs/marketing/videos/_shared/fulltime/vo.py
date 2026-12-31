#!/usr/bin/env python3
"""Full-time videos: Harry's approved clone (RUL-KIB-023), a read per chapter, cut into lines with word times. python3 vo.py <game> [KEY,KEY]  (keys starting "open." are the openings per result). ONLY new or changed chapters are made again."""
import base64, hashlib, json, os, subprocess, sys, urllib.request
from multiprocessing.pool import ThreadPool
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + "/.."); import align; g = sys.argv[1]; D = json.load(open(f"{H}/games/{g}.json")); KEEP = os.path.abspath(H + f"/../../../../../.recordings/fulltime/{g}"); RUN = f"/dev/shm/ft/{g}/run"; V = "NCPfSStnNUHip7Uya6Vh"; only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None; seed = int(os.environ.get("SEED", "21"))
os.makedirs(RUN + "/lines", exist_ok=True); os.makedirs(KEEP, exist_ok=True); chs = [("open." + k, [("open." + k, t)]) for k, t in D["open"].items()]
T_ = f"{H}/games/{g}.today.json"; D["lines"] = (json.load(open(T_)) if os.path.exists(T_) else []) + D["lines"]          # the match itself, written at full time
for k, c, t in D["lines"]:
    if not chs or chs[-1][0] != c: chs.append((c, []))
    chs[-1][1].append((k, t))
def go(ch):
    c, ls = ch; text = "\n".join(t for _, t in ls); s_ = seed if only and only & {k for k, _ in ls} else 21; n = f"{KEEP}/{c.replace(' ', '_')}-{hashlib.md5((text + str(s_)).encode()).hexdigest()[:8]}"
    if not os.path.exists(n + ".mp3"):
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128", data=json.dumps(dict(text=text, model_id="eleven_v4", voice_settings=dict(stability=.5, similarity_boost=.95), seed=s_)).encode(), headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
        r = json.loads(urllib.request.urlopen(rq, timeout=110).read()); open(n + ".mp3", "wb").write(base64.b64decode(r["audio_base64"])); json.dump(r["alignment"], open(n + ".json", "w"))
    align.cut(n + ".mp3", ls, RUN + "/lines"); return c, round(align.words(n + ".mp3", text)[-1][2], 1)          # true word times, cut in the quiet between lines (31 Dec: the voice tool's own times clipped words)
r = ThreadPool(3).map(go, chs); print(g, r, "total", round(sum(x for c, x in r if not c.startswith("open.")), 1))

print("clipped lines:", align.check(RUN + "/lines", [k for _, ls in chs for k, _ in ls]) or "none")
