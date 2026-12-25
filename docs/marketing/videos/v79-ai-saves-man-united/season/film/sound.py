# The sound of the film, from cues.json, then picture and sound into one file.
#   python3 sound.py <folder with cues.json and pieces/> <out.mp4> [--wav-only]
# Music: the game's own tracks (public/star/music). Effects: the game's own sounds (public/sfx). Every effect belongs to
# something that happens on the screen (RUL-KIB-010). The mix is made fresh from the cues each time, so a new report needs nothing here.
import json, os, re, subprocess, sys
import numpy as np

DIR, OUT = sys.argv[1], sys.argv[2]
PUB, SR = "/home/user/Tierlist/public", 44100
D = json.load(open(f"{DIR}/cues.json"))
SC, CUES = D["scenes"], D["cues"]
T = max(s["t"] + s["d"] for s in SC)
N = int(T * SR) + SR

_cache = {}
def load(path, stereo=True):
    if path not in _cache:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
        _cache[path] = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
    return _cache[path]

def sfx(name):
    p = f"{PUB}/sfx/{name}.mp3"
    if not os.path.exists(p):
        print("no such sound:", name)
        return np.zeros((1, 2), np.float32)
    return load(p)

out = np.zeros((N, 2), np.float32)
def put(a, t, v=1.0):
    i = int(t * SR)
    if i < 0:
        a, i = a[-i:], 0
    n = min(len(a), N - i)
    if n > 0:
        out[i:i + n] += a[:n] * v

def ramp(a, up, down):
    a = a.copy()
    u, d = min(int(up * SR), len(a) // 2), min(int(down * SR), len(a) // 2)
    if u: a[:u] *= np.linspace(0, 1, u, dtype=np.float32)[:, None] ** 1.5
    if d: a[-d:] *= np.linspace(1, 0, d, dtype=np.float32)[:, None] ** 1.5
    return a

# ---- music. Each track is a loop with half a second of itself at each end, and its loudness was measured, so all sit level
LOUD = {"01": -18.4, "02": -21.4, "03": -20.4, "04": -20.4, "05": -20.4, "06": -22.4, "07": -20.4, "08": -22.4, "09": -20.4, "10": -21.4, "11": -20.4}
FILES = {f[:2]: f"{PUB}/star/music/{f}" for f in os.listdir(f"{PUB}/star/music") if f.endswith(".mp3")}
def track(s):
    if s["music"] != "season":
        return {"open": "01", "work": "02", "plan": "10", "january": "04", "last": "09", "after": "08", "verdict": "01", "end": "03"}[s["music"]]
    m = re.match(r"game (\d+)", s["name"])
    if not m: return "05" if s["name"].startswith("1 feb") else "06"
    n = int(m.group(1))
    return "05" if n <= 3 else "07" if n <= 7 else "04" if n <= 12 else "03" if n <= 16 else "07" if n <= 21 else "06"
spans = []
for s in SC:
    parts = [(track(s), s["t"], s["t"] + s["d"])]
    if s.get("finish"):  # the last fifteen minutes of the last day get their own track
        parts = [(track(s), s["t"], s["t"] + s["finish"]), ("11", s["t"] + s["finish"], s["t"] + s["d"])]
    for k, a, b in parts:
        if spans and spans[-1][0] == k: spans[-1][2] = b
        else: spans.append([k, a, b])
music = np.zeros((N, 2), np.float32)
X = 0.7
for i, (k, a, b) in enumerate(spans):
    src = load(FILES[k]); half = int(.5 * SR); loop = src[half:-half] if len(src) > 4 * SR else src
    a0, b0 = max(0, a - (X / 2 if i else 0)), b + (X / 2 if i < len(spans) - 1 else 0)
    n = int((b0 - a0) * SR); seg = np.resize(loop, (n, 2)) if n > len(loop) else loop[:n]
    seg = ramp(seg, X if i else .15, X if i < len(spans) - 1 else 2.4) * 10 ** ((-20 - LOUD[k]) / 20)
    j = int(a0 * SR); n = min(len(seg), N - j); music[j:j + n] += seg[:n]
level = np.ones(N, np.float32)
for s in SC:
    level[int(s["t"] * SR):int((s["t"] + s["d"]) * SR)] = s.get("level", 1)
for c in CUES:
    if c["s"] == "duck": i, j = int(c["t"] * SR), int((c["t"] + c["d"]) * SR); level[i:j] = np.minimum(level[i:j], c["v"])
w = int(.3 * SR); cs = np.cumsum(np.concatenate([np.full(w, level[0], np.float32), level, np.full(w, level[-1], np.float32)]).astype(np.float64)); level = ((cs[w:] - cs[:-w]) / w)[w // 2:w // 2 + N].astype(np.float32)
out += music * level[:, None] * .62

# ---- the crowd: a low bed under the games, louder while a goal is on
bed = load(f"{PUB}/sfx/match-crowd.mp3") * 1.1  # brought to -20 LUFS
rng = np.random.default_rng(79)
def crowd(t, d, v):
    """The recording is three seconds long. Played as a loop you hear it come round, so it is laid down in overlapping pieces from random places."""
    n, g = int(d * SR), int(1.8 * SR); a = np.zeros((n + g, 2), np.float32); win = np.sin(np.linspace(0, np.pi, g, dtype=np.float32))[:, None]
    for k in range(-g // 2, n, g // 2):
        s = rng.integers(0, len(bed) - g); q = bed[s:s + g] * win; lo = max(0, -k); a[k + lo:k + g] += q[lo:lo + max(0, len(a) - k - lo)][:len(a[k + lo:k + g])]
    put(ramp(a[:n], .35, .5), t, v)
i = 0
while i < len(SC):
    if not SC[i].get("crowd"): i += 1; continue
    j = i
    while j + 1 < len(SC) and SC[j + 1].get("crowd") == SC[i]["crowd"]: j += 1
    crowd(SC[i]["t"], SC[j]["t"] + SC[j]["d"] - SC[i]["t"], SC[i]["crowd"]); i = j + 1

# ---- everything that happens on the screen
last = {}
for c in CUES:
    if c["s"] == "duck": continue
    if c["s"] == "bed": crowd(c["t"], c["d"], c["v"]); continue
    gap = c["t"] - last.get(c["s"], -9)
    if gap < .03: continue
    last[c["s"]] = c["t"]; put(sfx(c["s"]), c["t"], c["v"])

# ---- one loudness for the whole film (-15 LUFS), with a soft ceiling so nothing cracks
def lufs(a):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-filter_complex", "ebur128=framelog=quiet", "-f", "null", "-"], input=a.astype(np.float32).tobytes(), capture_output=True)
    m = re.findall(r"I:\s*(-?[\d.]+) LUFS", r.stderr.decode()); return float(m[-1])
def ceiling(a, knee=.6, top=.86):
    m = np.abs(a); k = m > knee; b = a.copy(); b[k] = np.sign(a[k]) * (knee + (top - knee) * np.tanh((m[k] - knee) / (top - knee))); return b
out = out[:int(T * SR)]
tail = int(.8 * SR); out[-tail:] *= np.linspace(1, 0, tail, dtype=np.float32)[:, None]
for _ in range(3):
    a = ceiling(out); g = 10 ** ((-15 - lufs(a)) / 20); out = out * g
    if abs(20 * np.log10(g)) < .15: break
out = ceiling(out)
wav = f"{DIR}/sound.wav"
p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "pcm_s16le", wav], stdin=subprocess.PIPE); p.communicate(out.astype(np.float32).tobytes())
print(f"sound: {T:.1f} s, {lufs(out):.1f} LUFS, peak {np.abs(out).max():.2f}, tracks {' '.join(k for k, *_ in spans)}")
if "--wav-only" not in sys.argv:
    tmp = OUT.replace(".mp4", ".part.mp4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", f"{DIR}/pieces/all.txt", "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, OUT); os.remove(wav); print(OUT, f"{os.path.getsize(OUT) / 1e6:.0f} MB")
