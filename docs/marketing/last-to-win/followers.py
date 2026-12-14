"""OUR FOLLOWERS: last one in the ring is our #1 follower (Harry 14 Dec 2026: "the follower one starts with HUNDREDS TO
THOUSANDS of followers"). A Facebook-only engagement short, its own look (NOT the last-to-win purple/badges look: Harry thinks two
near-identical ring videos got the second one flagged as a re-upload).
    python3 followers.py --list followers.json [--seed N] [--still 1 20 45] [--cover] [--test 600]
followers.json: [{"name": "JAMIE R.", "img": "/abs/path.png"}, ...] (from the screen recording of the page's Followers list).
--test N makes N placeholder avatars (coloured initials) to build and time the video before the real list exists.
Physics: followers_sim.py. Out: .recordings/last-to-win/followers/<id>/followers.mp4 + cover.jpg"""
import os, sys, json, math, random, subprocess, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from multiprocessing import Pool
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
_argv = sys.argv; sys.argv = [sys.argv[0]]
import engine as E                                     # fonts, pill, fit, ease, backout, grade
sys.argv = _argv
import followers_sim as S
W, H, FPS = 1080, 1920, 30
A = sys.argv
ID = A[A.index("--id") + 1] if "--id" in A else ("test" if "--test" in A else "facebook")
WK = f"{E.REPO}/.recordings/last-to-win/followers/{ID}"; FR = WK + "/frames"; os.makedirs(WK, exist_ok=True)
WHITE, GOLD, CYAN, PINK, NAVY, DARK = (255, 255, 255), (255, 210, 58), (90, 200, 255), (255, 80, 120), (8, 20, 58), (2, 6, 24)
PX = E.PX

# ------------------------------------------------------------------ the people
if "--test" in A:
    n0 = int(A[A.index("--test") + 1]); rng = random.Random(7)
    FIRST = "JAMIE SAM ALEX CHRIS DAN MO TOM LUKE AMIR RHYS OWEN JACK RYAN KAI LEWIS ZAK ELLA MIA JOSH ADAM".split()
    PEOPLE = [dict(name=f"{rng.choice(FIRST)} {chr(65 + rng.randrange(26))}.", img=None, col=tuple(rng.randrange(60, 230) for _ in range(3))) for _ in range(n0)]
else:
    PEOPLE = json.load(open(A[A.index("--list") + 1])); random.Random("knowitball-followers").shuffle(PEOPLE)   # who sits where = who wins: a fair draw
N0 = len(PEOPLE)
SEED = int(A[A.index("--seed") + 1]) if "--seed" in A else None

NAMEIMG = {}
def name_img(i, h=30, maxw=420):
    """the follower's name exactly as Facebook shows it (cut from the recording), as white text with a dark outline"""
    k = (i, h, maxw)
    if k in NAMEIMG: return NAMEIMG[k]
    p = PEOPLE[i]
    if not p.get("name_img"):
        im = Image.new("RGBA", (600, 60)); ImageDraw.Draw(im).text((300, 30), p["name"], font=PX(40), fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=DARK); im = im.crop(im.getbbox())
    else:
        src = Image.open(p["name_img"]).convert("RGB"); a = np.asarray(src).astype(int)
        blue = (a[..., 2] - a[..., 0] > 80).any(0); cut = np.where(blue)[0]; x1 = cut[0] - 6 if len(cut) else a.shape[1]
        L = a[:, :x1].sum(2) / 3.0; L = (L - L.min()) / max(1.0, 255 - L.min()) * 255          # faded (still loading) text -> full black
        ink = np.clip((170 - L) / 110, 0, 1)                                                   # dark text -> 1; page and the light spinner -> 0
        ys, xs = np.where(ink > 0.3)
        if not len(xs): ink = np.zeros((10, 10)); ys, xs = np.array([0]), np.array([0])
        ink = ink[max(0, ys.min() - 2):ys.max() + 3, max(0, xs.min() - 2):xs.max() + 3]
        al = Image.fromarray((ink * 255).astype(np.uint8)); pad = 6
        big = Image.new("L", (al.width + 2 * pad, al.height + 2 * pad)); big.paste(al, (pad, pad))
        edge = big.filter(ImageFilter.MaxFilter(7)); im = Image.new("RGBA", big.size, DARK + (0,)); im.putalpha(edge)
        txt = Image.new("RGBA", big.size, WHITE + (0,)); txt.putalpha(big); im.alpha_composite(txt)
    s_ = h / im.height; im = im.resize((max(1, int(im.width * s_)), h), Image.LANCZOS)
    if im.width > maxw: im = im.resize((maxw, int(im.height * maxw / im.width)), Image.LANCZOS)
    NAMEIMG[k] = im; return im

def put_name(im, i, x, y, h=30, maxw=420):
    n = name_img(i, h, maxw); im.alpha_composite(n, (int(x - n.width / 2), int(y - n.height / 2)))

FACE = {}
def face(i, d):
    """follower i as a round picture d px wide (cached per size)"""
    d = max(6, int(d)); k = (i, d)
    if k in FACE: return FACE[k]
    p = PEOPLE[i]; base = 160
    if p.get("img") and os.path.exists(p["img"]):
        im = Image.open(p["img"]).convert("RGBA"); s = min(im.size); im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2)).resize((base, base), Image.LANCZOS)
    else:
        im = Image.new("RGBA", (base, base), p.get("col", (120, 120, 140)) + (255,)); ImageDraw.Draw(im).text((base / 2, base / 2 + 4), "".join(w[0] for w in p["name"].split()[:2]), font=PX(66), fill=WHITE, anchor="mm")
    m = Image.new("L", (base, base), 0); ImageDraw.Draw(m).ellipse([0, 0, base - 1, base - 1], fill=255); im.putalpha(m)
    ring = Image.new("RGBA", (base, base)); ImageDraw.Draw(ring).ellipse([2, 2, base - 3, base - 3], outline=WHITE + (255,), width=7); im.alpha_composite(ring)
    FACE[k] = im.resize((d, d), Image.LANCZOS); return FACE[k]

# ------------------------------------------------------------------ run + pacing
def pick_seed():
    best = None
    for s in range(1, 41):
        fr, ex, w, te = S.simulate(N0, s, max_t=110, keep_frames=False)
        if te and (best is None or abs(te - 55) < abs(best[1] - 55)): best = (s, te)
    return best[0]
if SEED is None: SEED = pick_seed()
F, EX, WIN, T_END = S.simulate(N0, SEED)
if "--winner" in A:                                   # Harry 14 Dec: choose who wins (by picture file, e.g. 0262.png); the run stays the same
    wj = next(k for k, p in enumerate(PEOPLE) if os.path.basename(p.get("img") or "") == A[A.index("--winner") + 1])
    PEOPLE[WIN], PEOPLE[wj] = PEOPLE[wj], PEOPLE[WIN]
OUT_T = {i: t for t, i in EX}; ORDER = [i for t, i in EX]
left_at = lambda t: N0 - sum(1 for x in EX if x[0] <= t)
# video time -> sim time: the swarm plays faster (x1.5 above 30 left), the end real time
INTRO = 1.6
VT = []; tv, ts = 0.0, 0.0
while ts < F[-1][0]:
    VT.append(ts); n = left_at(ts); rate = 1.5 if n > 30 else (1.0 + 0.5 * (n - 12) / 18 if n > 12 else 1.0); ts += rate / FPS
CARD = 6.0
TOTAL = INTRO + len(VT) / FPS + 0.0
T_ENDV = INTRO + next(k for k, s in enumerate(VT) if s >= T_END) / FPS
TOTAL = T_ENDV + CARD
def sim_at(T):
    if T < INTRO: return 0.0
    k = int((T - INTRO) * FPS); return VT[min(k, len(VT) - 1)] if T < T_ENDV else T_END

def background():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - 540) / 900) ** 2 + ((yy - 900) / 1200) ** 2); u = np.clip(r, 0, 1)[..., None]
    hi, lo = np.array([22, 70, 160], np.float32), np.array([3, 10, 34], np.float32)
    im = Image.fromarray((hi + (lo - hi) * u ** 0.9).clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o); rng = np.random.default_rng(3)
    for _ in range(90):                                            # soft "crowd" bokeh: people, not stars
        x, y, s_ = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(10, 46)
        od.ellipse([x - s_, y - s_, x + s_, y + s_], fill=(150, 200, 255, int(rng.uniform(10, 30))))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(6)))
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([S.CX - S.R - 90, S.CY - S.R - 90, S.CX + S.R + 90, S.CY + S.R + 90], fill=(60, 140, 255, 70))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(70))); return im
BG = background()

def ring(im, gap):
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay); ln = 14
    a0 = math.degrees(gap + S.GAP / 2); a1 = math.degrees(gap - S.GAP / 2) + 360
    d.arc([S.CX - S.R - ln / 2, S.CY - S.R - ln / 2, S.CX + S.R + ln / 2, S.CY + S.R + ln / 2], a0, a1, fill=WHITE, width=ln)
    g = lay.filter(ImageFilter.GaussianBlur(14)); g.putalpha(g.getchannel("A").point(lambda v: v * 150 // 255)); im.alpha_composite(g); im.alpha_composite(lay)

def ctext(im, y, s, size, fill, maxw=960):
    f = E.fit(s, PX, size, maxw); sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).text((W / 2, y + 5), s, font=f, fill=DARK + (200,), anchor="mm")
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6))); ImageDraw.Draw(im).text((W / 2, y), s, font=f, fill=fill, anchor="mm")

def ordinal(n): return f"{n}{'TH' if 10 <= n % 100 <= 20 else {1: 'ST', 2: 'ND', 3: 'RD'}.get(n % 10, 'TH')}"
HEAD = ["FOLLOWER BATTLE", "LAST ONE STANDING WINS"]   # Harry 14 Dec: no exact number; the winner decides a video idea

def frame(T):
    im = BG.copy(); ts = sim_at(T); k = min(int(ts * FPS), len(F) - 1); t, P, alive, r, gap = F[k]
    fin = T >= T_ENDV; wt = T - T_ENDV
    ring(im, gap)
    n = int(alive.sum()) if not fin else 1
    # faces still in, then the ones falling out (out faces are drawn fading as they drop away)
    for i in np.where(~alive)[0]:
        if fin: break                                               # the winner card: only #1 on screen
        a = ts - OUT_T.get(int(i), 0)
        if 0 <= a < 1.2 and 0 < P[i, 1] < H + 100:
            f_ = face(int(i), 2 * r).copy(); f_.putalpha(f_.getchannel("A").point(lambda v: int(v * (1 - a / 1.2)))); im.alpha_composite(f_, (int(P[i, 0] - f_.width / 2), int(P[i, 1] - f_.height / 2)))
    for i in np.where(alive)[0]:
        if fin: continue
        f_ = face(int(i), 2 * r); im.alpha_composite(f_, (int(P[i, 0] - f_.width / 2), int(P[i, 1] - f_.height / 2)))
        if n <= 12 and r >= 30:                                     # names once they are big enough to read
            put_name(im, int(i), P[i, 0], P[i, 1] + r + 24, 38, 400)
    # header + count
    ctext(im, 150, HEAD[0], 84, WHITE); ctext(im, 232, HEAD[1], 46, GOLD)
    if not fin:
        if n <= 10: ctext(im, 330, f"{n} LEFT", 64, CYAN)
        # Harry 14 Dec: "say names as they leave and say thank you": a feed under the ring, newest on top
        gone = [x for x in EX if x[0] <= ts]
        if gone and n > 10:
            ctext(im, S.CY + S.R + 82, "THANK YOU FOR FOLLOWING", 40, GOLD)
            for k, (tt, i) in enumerate(reversed(gone[-4:])):
                a_ = ts - tt; al = 1 - k / 4.5; nm = name_img(i, 60, 860).copy()
                nm.putalpha(nm.getchannel("A").point(lambda v, al=al: int(v * al)))
                yk = S.CY + S.R + 158 + k * 74 ; im.alpha_composite(nm, (int(W / 2 - nm.width / 2), int(yk - nm.height / 2)))
        last = [x for x in EX if x[0] <= ts]
        if last and len(last) >= N0 - 10 and ts - last[-1][0] < 2.0:     # the last ten outs get a pill
            tt, i = last[-1]; place = N0 - len(last) + 1; a_ = ts - tt; nm = name_img(i, 44, 640)
            s_ = f"{ordinal(place)} · THANK YOU  "; f_ = PX(40); tw = ImageDraw.Draw(im).textlength(s_, font=f_) + nm.width
            sc = 0.7 + 0.3 * E.backout(min(1, a_ / 0.22)); al = int(255 * min(1, a_ / 0.08)); ww, hh = (tw + 56) * sc, 76 * sc
            o = Image.new("RGBA", (W, H)); ImageDraw.Draw(o).rounded_rectangle([W / 2 - ww / 2, 420 - hh / 2, W / 2 + ww / 2, 420 + hh / 2], hh / 2, fill=PINK + (al,)); im.alpha_composite(o)
            if sc > 0.97:
                x0 = W / 2 - tw / 2; ImageDraw.Draw(im).text((x0, 421), s_, font=f_, fill=WHITE, anchor="lm"); im.alpha_composite(nm, (int(x0 + tw - nm.width), int(420 - nm.height / 2)))
    if T < INTRO:                                              # opening ask (Facebook: a real question, not "type X")
        a_ = T; E.pill(im, S.CY + S.R + 110, "ARE YOU IN HERE? FIND YOURSELF 👀".replace(" 👀", ""), PX(40), GOLD, txt=NAVY, scale=0.8 + 0.2 * E.backout(min(1, a_ / 0.3)))
    if fin:
        u = E.ease(wt / 0.6)
        g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([S.CX - 380, S.CY - 380, S.CX + 380, S.CY + 380], fill=(255, 200, 60, int(120 * u))); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
        x0, y0 = P[WIN]; x = x0 + (S.CX - x0) * u; y = y0 + (S.CY - 40 - y0) * u; d = 2 * r + (330 - 2 * r) * E.backout(min(1, wt / 0.5))
        f_ = face(WIN, d); im.alpha_composite(f_, (int(x - f_.width / 2), int(y - f_.height / 2)))
        ctext(im, 330, "WINNER", 72, GOLD); put_name(im, WIN, S.CX, S.CY + 236, 72, 960)
        if wt >= 1.4:
            v = E.ease((wt - 1.4) / 0.4); E.pill(im, S.CY + S.R + 110, "COMMENT TO BE IN THE NEXT BATTLE", PX(42), GOLD, txt=NAVY, alpha=int(255 * v))
        if wt >= 2.4:                                               # Harry 14 Dec: "add @your mutuals to get them involved"
            v = E.ease((wt - 2.4) / 0.4); E.pill(im, S.CY + S.R + 195, "@ YOUR MUTUALS TO GET THEM IN", PX(38), WHITE, txt=NAVY, alpha=int(255 * v))
        rng = np.random.default_rng(9); cn = 150; s_ = wt                 # confetti
        cx0 = rng.uniform(0, W, cn); cy0 = rng.uniform(-H, 0, cn); vy = rng.uniform(260, 520, cn); col = rng.integers(0, 4, cn); cc = [WHITE, GOLD, CYAN, PINK]
        c = Image.new("RGBA", (W, H)); cd = ImageDraw.Draw(c)
        for q in range(cn):
            yq = cy0[q] + vy[q] * s_
            if 0 < yq < H: xq = cx0[q] + 24 * math.sin(q + s_ * 3); cd.rectangle([xq - 5, yq - 4, xq + 5, yq + 4], fill=cc[col[q]] + (230,))
        im.alpha_composite(c)
    E.mark(im, W // 2, 1860, 52)
    return im.convert("RGB")

def save(k): frame(k / FPS).save(f"{FR}/f{k:05d}.jpg", quality=90)

# ------------------------------------------------------------------ sound: a soft pop per face out (the swarm is a patter), bells for the last ten, a chord for #1
SR = 44100
def mix():
    out = np.zeros(int((TOTAL + 1) * SR), np.float32); tt_ = lambda d: np.arange(int(d * SR)) / SR
    def pop(f=700, d=0.09): x = tt_(d); return np.sin(2 * np.pi * np.cumsum(f * 0.6 + f * (x / d) ** 0.6) / SR) * np.exp(-x * 30)
    def bell(f, d=1.2): x = tt_(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 3.5) + 0.4 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 6)) * np.minimum(1, x / 0.003)
    def add(a, t0, g):
        s0 = int(t0 * SR)
        if 0 <= s0 < len(out): out[s0:s0 + len(a)] += (a * g).astype(np.float32)[: len(out) - s0]
    inv = lambda ts: INTRO + next((k for k, s in enumerate(VT) if s >= ts), len(VT)) / FPS
    rng = np.random.default_rng(4)
    for j, (ts, i) in enumerate(EX):
        tv = inv(ts); late = j >= N0 - 10
        add(pop(rng.uniform(500, 1100)), tv, 0.5 if late else 0.10)
        if late: add(bell(392 * 2 ** ((j - (N0 - 10)) / 12 * 1.6)), tv + 0.01, 0.22)
    for j, f in enumerate((523, 659, 784, 1047, 1319)): add(bell(f, 2.0), T_ENDV + 0.2 + 0.09 * j, 0.25)
    out = out[: int(TOTAL * SR)]; out /= np.abs(out).max() + 1e-9; out *= 0.9
    p = WK + "/mix.f32"; out.tofile(p); return p

def cover():
    im = BG.copy(); t, P, alive, r, gap = F[0]; ring(im, gap)
    for i in range(N0): f_ = face(i, 2 * r); im.alpha_composite(f_, (int(P[i, 0] - f_.width / 2), int(P[i, 1] - f_.height / 2)))
    ctext(im, 170, "FOLLOWER BATTLE", 100, WHITE); ctext(im, 270, "WHO'S THE LAST ONE STANDING?", 62, GOLD)
    ctext(im, S.CY, "?", 300, WHITE)
    E.pill(im, S.CY + S.R + 110, "ARE YOU IN HERE?", PX(52), GOLD, txt=NAVY)
    E.mark(im, W // 2, 1860, 52); im.convert("RGB").save(WK + "/cover.jpg", quality=93); print(WK + "/cover.jpg")

if __name__ == "__main__":
    json.dump(dict(seed=SEED, n0=N0, total=round(TOTAL, 2), end=round(T_ENDV, 2), winner=PEOPLE[WIN].get("name_img") or PEOPLE[WIN]["name"]), open(WK + "/run.json", "w"), indent=1)
    print("seed", SEED, "n0", N0, "video", round(TOTAL, 1), "s, winner", PEOPLE[WIN].get("name_img") or PEOPLE[WIN]["name"], "last 12:", [PEOPLE[i].get("name_img") for t, i in EX[-11:]], flush=True)
    if "--cover" in A: cover(); sys.exit()
    if "--still" in A:
        for s in A[A.index("--still") + 1:]:
            try: frame(float(s)).save(f"{WK}/still_{float(s):05.2f}.jpg", quality=90)
            except ValueError: pass
        sys.exit()
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    with Pool(3) as p: p.map(save, range(int(TOTAL * FPS)), chunksize=8)
    wav = mix(); OUT = WK + "/followers.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", wav,
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19", "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-15:TP=-1.5", "-shortest", OUT], check=True)
    shutil.rmtree(FR, ignore_errors=True); cover(); print(OUT)
