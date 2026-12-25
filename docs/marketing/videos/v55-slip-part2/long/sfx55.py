"""v55 v6.1: the sound effects' cue sheet, read off the picture code itself (25 Dec 2026).

Nothing here is a typed-in second. cues() plays every scene of scenes6.py with the renderer switched off (F.shot returns a blank frame) and
watches what the men and the ball do: a boot meets the ball, a body reaches the grass, the ball reaches the net or the post, a keeper gets
there, the crowd is told to rise (cheer), a score card appears, the counter turns, a whip pan starts. So when the timings change (Harry's
own voice through drop_in.py), every sound moves with its picture. RUL-KIB-010: a sound with nothing on screen does not exist here.

  python3 sfx55.py            -> <run>/sfx_events.json + the cue list (scene, second, sound, what it belongs to)
Sounds: SOUNDS below, all already ours (made with ElevenLabs for earlier videos) and all in .recordings/ or public/sfx: nothing new bought."""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + "/../../../../.."); REC = ROOT + "/.recordings"; V25 = HERE + "/../../v25-last-to-stay/sfx"
SR = 48000
# name: (file, from, to seconds or None, level: dB of its loudest 50 ms against the voice's talking level)
SOUNDS = {
    "kick": (f"{REC}/v46-keeper-town/sfx/kick.mp3", 0, None, 0), "pass": (f"{REC}/v31v7sfx/kick-soft.mp3", 0, None, -3), "touch": (f"{REC}/v56-mbappe-chop/audio/touch.mp3", 0, None, -5),
    "land": (f"{REC}/v56-mbappe-chop/audio/slide.mp3", 0.74, None, -3), "slide": (f"{REC}/v56-mbappe-chop/audio/slide.mp3", 0.30, None, -3),
    "net": (f"{REC}/v54-live/short/sfx/net.mp3", 0, None, -3), "post": (f"{V25}/post.mp3", 0, None, -1), "save": (f"{ROOT}/public/sfx/keeper-save.mp3", 0, None, -2),
    "roar": (f"{REC}/v54-live/short/sfx/roar.mp3", 0, None, -9), "ooh": (f"{REC}/v31v7sfx/crowd_ooh.mp3", 0, None, -9), "gasp": (f"{REC}/v56-mbappe-chop/audio/gasp.mp3", 0, None, -9),
    "whistle": (f"{REC}/v42/sfx/whistle.mp3", 0, 0.75, -11), "steps": (f"{REC}/v31v7sfx/steps.mp3", 0, None, -9),
    "whip0": (f"{REC}/v31v7sfx/whoosh_light.mp3", 0, None, -13), "whip1": (f"{REC}/v56-mbappe-chop/audio/whoosh.mp3", 0, None, -15), "whip2": (f"{REC}/v42/sfx/whoosh.mp3", 0, None, -16),
    "tick": (f"{REC}/v31v7sfx/watch_click.mp3", 0, 0.12, -17), "stamp": (f"{REC}/v21b-work/sfx/stamp-hard.mp3", 0, 0.45, -5), "paper": (f"{REC}/v21b-work/sfx/paper-slide.mp3", 0, 0.7, -13)}
BED = f"{REC}/v54-live/short/sfx/crowd2.mp3"          # 22 s of a full ground, no peaks: under every shot in a stadium
ON_PEAK = {"whip0", "whip1", "whip2"}                 # their loudest moment sits on the cut; every other sound starts on the event
# when the boot meets the ball, in each clip's own time (anim6.py)
def contacts(A): return dict(shotfall=(A.TC, "kick"), shotup=(A.TC, "kick"), overhead=(A.TO, "kick"), penslip=(A.TP + 0.11, "kick"), stretch=(0.50, "pass"), poke=(0.42, "pass"), tackle=(0.52, "touch"), intercept=(0.50, "touch"))
SLIDES = {"tackle", "skid", "stretch", "penslip"}
STAMPS = {"9.6 A MATCH", "34% MORE OFTEN", "A DIVE", "GIVEN AS A DIVE", "OUR ANSWER: NO", "OUR ANSWER: ?", "CHEATING?", "SECOND YELLOW: DIVING"}      # besides every score card: the few verdict words
GAIN = dict(study2=-5, filling=-9, ten=-6, waste=-3)
SKIP = {("v_four", "net"), ("runup", "kick"), ("flat", "net"), ("threeways", "pass"), ("threeways", "slide"), ("fourways", "net"), ("butthe", "net")}      # the thing is out of frame, frozen, or shown again a moment later
TAIL = {"roar", "ooh", "gasp", "whistle"}               # these fade out just after their own shot ends
def _db(d): return -20 * math.log10(max(1.0, d / 7.0)) * 0.8                      # a man further away is quieter

def cues(B, step=1 / 30):
    """B: the build module (build55 or the short's). -> (events [[t, sound, gain dB, why, fade-out time or None]], bed [[a, b, dB]])."""
    SC, F, A = B.SC, B.SC.F, B.SC.A; ev, bed = [], []; now = {}; CT = contacts(A); keep = {}
    def patch(o, n, f): keep[(o, n)] = getattr(o, n); setattr(o, n, f)
    def clip(n):
        f = getattr(A, n)
        def g(*a, **k):
            J = f(*a, **k); now["calls"].append((n, float(a[1] if n == "hurt" else a[0]), J)); return J
        return g
    names = [n for n in ("shotfall", "shotup", "stretch", "tackle", "intercept", "skid", "poke", "overhead", "penslip", "dive", "hurt", "keeper") if hasattr(A, n)]
    for n in names: patch(A, n, clip(n))
    bk = SC.ball_kick; oh = SC._oh_ball; pn = SC._pen
    def ball_kick(t, tk, p0, p1, T=0.8, lift=0.4, bend=0.0, lead=5.0, end="net"): now["fly"].append((t, tk + T, "net" if end == "net" else "over")); return bk(t, tk, p0, p1, T, lift, bend, lead, end)
    def oh_ball(t, x, z, to=(0.7, 1.7, 1.6), T=0.6): now["fly"].append((t, A.TO + T, "net")); return oh(t, x, z, to, T)
    def pen(t): now["fly"].append((t, A.TP + 0.11 + 0.55, "post")); return pn(t)
    patch(SC, "ball_kick", ball_kick); patch(SC, "_oh_ball", oh_ball); patch(SC, "_pen", pen)
    blank = Image.new("RGBA", (F.W, F.H), (60, 90, 60, 255))
    def shot(P, C, men=(), balls=(), t=0.0, cheer=0.0, far=(), **k):
        now.update(P=P if isinstance(P, str) else P.get("name"), C=C, men=list(men) + list(far), balls=[np.array(b[0], float) for b in balls], cheer=float(cheer)); return blank.copy()
    patch(F, "shot", shot)
    count = getattr(SC, "_count", None)
    if count: patch(SC, "_count", lambda im, u, n, *a, **k: (now["num"].append(n), count(im, u, n, *a, **k))[1])
    sc_, at_ = SC.score, SC.at
    patch(SC, "score", lambda im, u, a, sa, b, sb, *r, **k: (now["cards"].append(f"{a} {sa}-{sb} {b}") if u > 0 else None, sc_(im, u, a, sa, b, sb, *r, **k))[1])
    patch(SC, "at", lambda im, u, t, txt, *r, **k: (now["cards"].append(txt) if u > t and txt in STAMPS else None, at_(im, u, t, txt, *r, **k))[1])
    last_card = None; nw = 0
    try:
        for i, s in enumerate(B.SCENES):
            a, b = s["start"], B.scene_end(i); nm = s["name"]; pc, pf, pn_, seen, ch, landed = {}, {}, None, set(), 0.0, {}; dg = GAIN.get(nm, 0); lastland = -9; tk = -9
            def add(T, snd, g=0.0, why=""):
                if (nm, snd) in SKIP or (snd == "roar" and any(e[1] == "roar" and abs(e[0] - T) < 1.0 for e in ev)): return
                ev.append([round(T, 3), snd, round(g + dg, 1), f"{nm}: {why}", round(b + 0.25, 3) if snd in TAIL else None])
            cross = lambda T, p, x, v: T - step * min(1.0, max(0.0, (v - x) / (v - p))) if v != p else T              # where between two frames it happened
            if s.get("whip"): add(a, f"whip{nw % 3}", 0, "whip pan"); nw += 1
            n = max(1, int((b - a) / step)); place = None
            for q in range(n + 1):
                T = min(a + q * step, b - 1e-3); u = T - a; now.update(calls=[], fly=[], num=[], cards=[], P=None, balls=[], men=[], cheer=0.0, C=None)
                B.BOX.clear(); B.scene_pic(i, T); C = now["C"]
                if q == 0: place = now["P"]
                live = {id(m[0]) for m in now["men"]}
                for k, (n_, t, J) in enumerate(now["calls"]):
                    key = (n_, k); p = pc.get(key); py = float(J["pelvis"][1]); pc[key] = (t, py)
                    if p is None or C is None: continue
                    d = float(np.linalg.norm(J["pelvis"] - C.e)); drawn = id(J) in live
                    if n_ in CT and p[0] < CT[n_][0] <= t and drawn:
                        toe = [J[x] for x in ("toeL", "toeR", "ankL", "ankR")]
                        if any(np.linalg.norm(x - bl) < 0.9 for x in toe for bl in now["balls"]): add(cross(T, p[0], CT[n_][0], t), CT[n_][1], _db(d), f"{n_}, his foot meets the ball")
                    lim = 0.30
                    if drawn and p[1] > lim >= py and not landed.get(key) and T - lastland > (0.16 if n_ == "hurt" else 0.05):
                        landed[key] = 1; lastland = T; add(cross(T, p[1], lim, py), "slide" if n_ in SLIDES else "land", _db(d) - (4 if n_ == "keeper" else 0), f"{n_}, his body reaches the grass")
                    if n_ == "keeper" and nm == "vds" and p[0] < 0.78 <= t: add(T, "save", 0, "the ball meets his gloves"); add(T + 0.05, "roar", 0, "the save wins it")
                for k, (t, te, kind) in enumerate(now["fly"]):
                    p = pf.get(k); pf[k] = t
                    if p is not None and p < te <= t:
                        T_ = cross(T, p, te, t)
                        if kind == "net": add(T_, "net", 0 if now["cheer"] > 0 or nm in ("net", "oh2", "staysup") else -5, "the ball hits the net")
                        elif kind == "post": add(T_, "post", 0, "the ball hits the post"); add(T_ + 0.08, "ooh", 0, "the ground sees it miss")
                        else: add(T_, "ooh", -2, "over the bar")
                if now["cheer"] > 0.05 and ch <= 0.05 and q > 0: add(T, "roar", 0, "the crowd gets up")
                elif q == 0 and now["cheer"] > 0.5 and nm in ("hardly",): add(T, "roar", -2, "the crowd is up, he celebrates")
                ch = now["cheer"]
                if now["num"]:
                    if pn_ is not None and now["num"][0] != pn_ and T - tk > 0.085: add(T, "tick", 0, "the counter turns"); tk = T
                    pn_ = now["num"][0]
                for c in now["cards"]:
                    if c not in seen:
                        seen.add(c)
                        if c != last_card: add(T, "stamp", 0 if "-" not in c else -1, c); last_card = c
            if nm == "views" and count is not None: _roll(B, s, ev)
            if nm == "100v134": t1 = a + SC_word(B, s, "thirty") - 0.1; ev += [[round(t1 + 0.9 * (k + 0.5) / 9, 3), "tick", 0, "100v134: 34 more men", None] for k in range(9)]
            if nm == "red": add(a + 0.10, "whistle", 0, "the referee sends him off (the real still)")
            if nm == "dive2": add(a + 1.0, "whistle", 0, "the referee points")
            if nm == "runup": add(a + 0.06, "whistle", 0, "the referee starts the penalty"); add(a + 0.45, "steps", 0, "his run-up")
            if nm == "slip": add(a + 0.40, "gasp", 0, "the ground sees his foot go")
            for dt, snd, g, why in getattr(B, "EXTRA", {}).get(nm, []): add(a + dt, snd, g, why)
            if place and place not in ("training", "morning"): bed.append([a, b, -3 if nm in ("spot", "still", "nobody", "hookq") else 0])
    finally:
        for (o, n_), f in keep.items(): setattr(o, n_, f)
    for n_, (c0, c1, _, nm) in B.CARD.items(): ev.append([round(c0 + 0.02, 3), "paper", 0, f"chapter card {nm}: it slides in", None])
    ev.sort(key=lambda e: e[0]); return ev, bed
def SC_word(B, s, w): return B.wt(s["key"], w) - s["start"]
def _roll(B, s, ev):
    t0 = SC_word(B, s, "thirty") - 0.7; ev += [[round(s["start"] + t0 + 0.05 + 1.0 * (k / 10) ** 1.5, 3), "tick", 0, "views: the view count turns", None] for k in range(11)]
def dips(B):
    """The music (and the crowd) drop out for the two lines that matter: the hook question, and the answer. [[a, b]]."""
    if hasattr(B, "DIPS"): return B.DIPS()
    out = []; L = B.L
    if "Q1" in L: out.append([B.S("Q1") - 0.75, B.wt("Q1", "or") - 0.12])
    if "N10" in L: out.append([B.S("N10") - 0.70, B.wt("N10", "no", end=True) + 0.30])
    return out

def left_out(argv):
    """--drop whip | whip,tick -> the sounds to leave out. A name that does not exist stops here: a typo must never pass for "done"."""
    if "--drop" not in argv: return ()
    i = argv.index("--drop") + 1; no = tuple(x.strip().lower() for x in (argv[i] if i < len(argv) else "").split(",") if x.strip()); ok = sorted({n.rstrip("012") for n in SOUNDS} | {"bed"})
    bad = [n for n in no if n != "bed" and n not in ok and n not in SOUNDS]
    if bad or not no: raise SystemExit(f"--drop {','.join(bad) or '(nothing)'}: no such sound. Pick from: {', '.join(ok)}")
    return no

# ================================================================== the effects track
def load(p):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def _env(x, h=240): n = max(1, len(x) // h); return np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-9
def sound(name, cache={}):
    """(samples with their loudest 50 ms at 0 dB, where in them the event sits)."""
    if name not in cache:
        f, a, b, _ = SOUNDS[name]; x = load(f); x = x[int(a * SR): None if b is None else int(b * SR)].copy(); fo = min(len(x) // 3, int(0.12 * SR)); x[-fo:] *= np.linspace(1, 0, fo); fi = min(96, len(x)); x[:fi] *= np.linspace(0, 1, fi)
        x -= x.mean(); X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR); x = np.fft.irfft(X * np.clip(fr / 55.0, 0, 1) ** 2, len(x)).astype(np.float32)      # nothing under 55 Hz
        e = _env(x); w = 10; l = np.sqrt(np.convolve(e ** 2, np.ones(w) / w, "same")); x = x / l.max()
        e = _env(x); on = int(e.argmax()) if name in ON_PEAK else int(np.where(e > e.max() * 0.25)[0][0]); cache[name] = (x, on * 240)
        if name == "slide": cache[name] = (x, int(0.52 * SR))         # its thud (0.82 s in the file) is the moment he lands; the skid comes before
    return cache[name]
def track(ev, bed, N, level):
    """level: the voice's talking level (dBFS RMS). -> (effects, crowd bed), mono."""
    fx = np.zeros(N, np.float32); out = np.zeros(N, np.float32)
    for t, name, g, _, till in ev:
        x, on = sound(name); s0 = int(t * SR) - on; k = 10 ** ((level + SOUNDS[name][3] + g) / 20); a = max(0, -s0); e = min(N, s0 + len(x))
        if till and s0 + len(x) > till * SR:
            m = int(till * SR) - s0; f = int(0.35 * SR); x = x.copy(); x[m:] = 0; x[max(0, m - f):m] *= np.linspace(1, 0, m - max(0, m - f))
        if e > s0 + a: fx[s0 + a:e] += x[a:e - s0] * k
    if bed:
        c = load(BED); c = c / (np.sqrt(np.mean(c ** 2)) + 1e-9); xf = int(1.5 * SR); o = c.copy()
        while len(o) < N: o = np.concatenate([o[:-xf], o[-xf:] * np.linspace(1, 0, xf) + c[:xf] * np.linspace(0, 1, xf), c[xf:]])
        from scipy.ndimage import uniform_filter1d
        m = np.zeros(N, np.float32)
        for a, b, d in bed: m[int(a * SR):int(b * SR)] = 10 ** (d / 20)
        out = o[:N] * uniform_filter1d(m, int(0.35 * SR)) * 10 ** ((level - 24) / 20)
    return fx, out

if __name__ == "__main__":
    import build55 as B
    ev, bed = cues(B); json.dump(dict(events=ev, bed=bed, dips=dips(B)), open(B.RUN + "/sfx_events.json", "w"), indent=0)
    for t, n, g, w, _ in ev:
        if n != "tick": print(f"{int(t // 60)}:{t % 60:05.2f}  {n:8s} {g:+5.1f}  {w}")
    c = {}
    for e in ev: c[e[1]] = c.get(e[1], 0) + 1
    print(len(ev), "cues", c, "| dips", [[round(x, 2) for x in d] for d in dips(B)])
