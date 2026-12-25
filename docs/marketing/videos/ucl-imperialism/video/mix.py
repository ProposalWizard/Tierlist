# The sound bed for the practice cut: our own music (public/star/music, original, CC0 samples) and our own sound
# effects (public/sfx, the game's), placed from final/cues.json (written by `node animatic.mjs final`).
# Nothing paid, nothing from outside. Harry's voice goes on top in the edit, so the music sits low and ducks
# further under every YOUR CALL / REACT and under the 3D clips (the clips get a crowd bed instead).
#   python3 mix.py        -> <final>/practice-full.mp4 (silent.mp4 + this mix). <final> = final-o5 (the short opening), or final with IMP_OPENING=old
#   IMP_FILM=/path/x.mp4  another output file (a sample of the opening)
import json, subprocess, os, numpy as np

OUT = os.environ.get("IMP_OUT") or "/home/user/Tierlist/.recordings/ucl-imperialism/video"   # IMP_OUT: another war's video folder
FO = f"{OUT}/" + (os.environ.get("IMP_FINAL") or ("final" if os.environ.get("IMP_OPENING") == "old" else "final-o5"))   # IMP_FINAL: a proof cut in its own folder
FILM = os.environ.get("IMP_FILM") or f"{FO}/practice-full.mp4"
PUB = "/home/user/Tierlist/public"
SR = 44100
cues = json.load(open(f"{FO}/cues.json"))
jobs = {j["id"]: j for j in json.load(open(f"{OUT}/3d/jobs.json"))} if os.path.exists(f"{OUT}/3d/jobs.json") else {}   # only for a cut made before 25 Dec 2026: since then the cue itself says which kick is saved
T = cues[-1]["t"] + cues[-1]["dur"]
mix = np.zeros(int(T * SR) + SR, np.float32)

_cache = {}
def load(path):
    if path not in _cache:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        _cache[path] = np.frombuffer(raw, np.float32).copy()
    return _cache[path]
def sfx(name, t, gain):
    a = load(f"{PUB}/sfx/{name}.mp3") * gain
    i = int(t * SR); j = min(len(mix), i + len(a))
    if i < len(mix): mix[i:j] += a[: j - i]

# ---- music: one track per phase, looped, 1.5 s crossfades; level follows what is on screen
# the plan picks the part (pre, teach, quick, middle, build, last, final, end) and snaps every cut to that track's beat
TRACK = {"pre": "01-turning-point", "teach": "08-lobby", "quick": "04-dribble", "middle": "10-good-spell", "build": "02-working-it-out",
         "last": "09-last-attack", "final": "11-final-boss", "end": "03-winning"}
def phase(c): return c.get("music") or "pre"
spans = []
for c in cues:
    p = phase(c)
    if spans and spans[-1][0] == p: spans[-1][2] = c["t"] + c["dur"]
    else: spans.append([p, c["t"], c["t"] + c["dur"]])
music = np.zeros_like(mix)
XF = 1.5
for p, a, b in spans:
    tr = load(f"{PUB}/star/music/{TRACK[p]}.mp3")
    n = int((b - a + XF) * SR); body = np.resize(tr, n).copy()
    f = int(XF * SR); g = f if a > 0 or cues[0]["kind"] != "open" else int(0.05 * SR)   # the short opening starts with the music already in
    body[:g] *= np.linspace(0, 1, g); body[-f:] *= np.linspace(1, 0, f)
    i = int(a * SR); j = min(len(music), i + n); music[i:j] += body[: j - i]
level = np.full(len(mix), 0.16, np.float32)
LV = {"call": 0.07, "react": 0.07, "slot3d": 0.05, "cold": 0.45, "title": 0.4, "outro": 0.4, "rule": 0.4, "open": 0.4, "end": 0.3}   # 17 Dec: the opening and the outro were too quiet (-42 / -47 dB); now about the middle's -32 dB
for c in cues:
    if c["kind"] in LV: level[int(c["t"] * SR): int((c["t"] + c["dur"]) * SR)] = LV[c["kind"]]
k = int(0.25 * SR); _c = np.concatenate([[0.0], np.cumsum(np.pad(level.astype(np.float64), (k // 2, k)))])   # glide, no steps: a running mean by running total (np.convolve took over 10 minutes for the same numbers)
level = ((_c[k:k + len(level)] - _c[:len(level)]) / k).astype(np.float32)
mix += music * level

# ---- effects
crowd = load(f"{PUB}/sfx/match-crowd.mp3")
for c in cues:
    t, d, kd = c["t"], c["dur"], c["kind"]
    if kd == "wheel" and c.get("stops"):   # two or three attackers in one go: the ticks slow down into every stop
        was = 0.0
        for at in c["stops"]:
            for u in np.linspace(0, 1, 9)[1:-1]: sfx("star-tick", t + was + (at - was) * (1 - (1 - u) ** 2) * 0.92, 0.26)
            sfx("ui-confirm", t + at, 0.33); was = at
    elif kd == "wheel":
        step, acc, last = 360 / max(2, c.get("alive", 20)), t, None
        for off, dd in c.get("spin", []):
            sl = int(off // step)
            if last is not None and sl != last: sfx("star-tick", acc, 0.32)
            last, acc = sl, acc + dd
        sfx("ui-confirm", acc, 0.35)
    elif kd == "open":   # line 3: the wheel ticks along under the rules, one tap per rule; line 4: the title lands
        if c.get("line") == 2:
            for q in np.arange(0.1, d, 0.24): sfx("star-tick", t + q, 0.14)
            for q in (0.05, d * 0.28, d * 0.76): sfx("ui-tap", t + q, 0.35)
        elif c.get("line") == 3: sfx("crowd-cheer-small", t + 0.05, 0.3); sfx("ui-confirm", t + 0.28, 0.35)
    elif kd == "arrows":   # live.js LIVE.arrows: one jump after the other
        for i in range(c.get("n", 2)): sfx("ui-tap", t + 0.2 + i * min(0.75, (d - 0.7) / c.get("n", 2)), 0.35)
    elif kd == "gcard":
        for i in range(c.get("n", 2)): sfx("ui-tap", t + 0.12 + i * min(0.3, d * 0.12), 0.3)
    elif kd == "verdict":   # result and steal on one card: a cheer for the score, a thump when OUT lands, the pop when a man is taken
        sfx("crowd-cheer-small", t, 0.32)
        for o in c.get("outs", []):
            if o["out"]: sfx("match-header", t + o["at"], 0.5)
            if o["stolen"]: sfx("achievement-pop", t + o["at"] + 0.25, 0.32)
    elif kd == "arrow": sfx("ui-tap", t + min(0.6, d * 0.3), 0.35)
    elif kd == "kickoff": sfx("whistle-start", t, 0.35)
    elif kd == "fulltime": sfx("whistle-full", t, 0.3)
    elif kd == "result": sfx("crowd-cheer-small", t, 0.35)
    elif kd == "steal": sfx("achievement-pop", t, 0.4)
    elif kd in ("wild", "windowIntro", "rebel"): sfx("breaking-news", t, 0.35)
    elif kd == "winner": sfx("crowd-cheer-stadium", t, 0.6); sfx("level-up", t + 0.4, 0.4)
    elif kd in ("call", "react"):
        for s in range(1, 4):
            if d - s > 0.5: sfx("star-tick", t + d - s, 0.25)
    elif kd == "slot3d" and c.get("slot"):
        i = int(t * SR); n = int(d * SR); bed = np.resize(crowd, n).copy()
        f = int(0.2 * SR); bed[:f] *= np.linspace(0, 1, f); bed[-f:] *= np.linspace(1, 0, f)
        mix[i:i + n] += bed[: len(mix) - i] * 0.22
        big = c.get("phase") in ("last", "final", "build")
        acc = t; typ = c["slot"]["type"]
        for part in c["slot"]["parts"]:
            st = acc + part["strike"]
            if typ == "spell": break   # a piece of open play: the crowd bed only, there is no shot in it
            if typ == "red": sfx("whistle-half", st + 0.4, 0.4); sfx("crowd-groan", st + 0.6, 0.35)
            else:
                sfx("kick-hard", st, 0.55)
                saved = part["saved"] if part.get("saved") is not None else jobs.get(part["id"], {}).get("spec", {}).get("saved")
                if typ in ("goal", "ownGoal") or (typ == "shootout" and not saved):
                    at = t + c["slot"]["goal"] if c["slot"].get("goal") is not None and typ != "shootout" else acc + part["end"] if part.get("end") else st + 0.35   # the net when the ball gets there
                    sfx("goal-net", at, 0.5); sfx("crowd-cheer-stadium" if big else "crowd-cheer-small", at + 0.1, 0.5)
                elif typ == "save" or (typ == "shootout" and saved): e = acc + part["end"] if part.get("end") else st + 0.3; sfx("keeper-save", e, 0.55); sfx("crowd-groan", e + 0.2, 0.45)
                else: sfx("crowd-groan", st + 0.5, 0.45)
            acc += part["frames"] / 30

peak = float(np.max(np.abs(mix))); mix /= max(1.0, peak / 0.89)   # no clipping
print(f"{T:.1f} s, peak before limit {peak:.2f}, effects files {len(_cache)}")
db = lambda a, b: 10 * np.log10(np.mean(mix[int(a * SR): int(b * SR)] ** 2) + 1e-12)
print("loudness (dB): opening %.1f | middle %.1f | outro %.1f" % (db(0, next((c["t"] for c in cues if c["kind"] == "wheel"), T)), db(T * 0.4, T * 0.55), db(max(0, T - 50), T)))
if os.environ.get("MIX_ONLY"): raise SystemExit   # measure the levels without writing the film
# the picture: silent.mp4, or straight from the segment list (the live cut skips silent.mp4 to save ~0.4 GB of disk)
VIDEO_IN = ["-i", f"{FO}/silent.mp4"] if os.path.exists(f"{FO}/silent.mp4") else ["-f", "concat", "-safe", "0", "-i", (os.environ.get("IMP_SEGS") or f"{FO}/segs") + "/all.txt"]
if os.path.exists(FILM) and os.environ.get("IMP_KEEP"): raise SystemExit("this film exists already: give IMP_FILM a new name")   # a locked film is never written over
p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", *VIDEO_IN,
                      "-map", "1:v", "-map", "0:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-shortest", "-movflags", "+faststart", FILM], stdin=subprocess.PIPE)
try: p.stdin.write(mix.tobytes()); p.stdin.close()
except BrokenPipeError: pass   # -shortest: ffmpeg stops reading once the picture ends (the mix is a few ms longer)
p.wait()
if p.returncode: raise SystemExit(f"ffmpeg failed ({p.returncode}): the film is not finished")
print("wrote", FILM, os.path.getsize(FILM) // 2**20, "MB")
