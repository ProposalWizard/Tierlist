# VERSUS template (Harry, 14 Dec 2026: "take that facebook video ... and do some versus versions - world cup, euros, prem, champions
# league, fa cup, all comps ... with engagement bait - this is a new template so perfect one and I will validate").
# Format of the reel Harry sent (Facebook, "Who wins the Champions League 2026/27? First out goes through!", 59 s): a 16-team knockout
# bracket; each tie is two badges in a ring; the FIRST one out goes through; winners climb the bracket; the champion lifts the trophy.
# Ours: our own drawing, our physics (engine.py, two balls, a 44 deg gap), our sound; engagement prompts at the start, before the final
# and on the champion card. Ties are faster early and slower late (R16 x1.3 speed, final real time and the longest duel).
#   python3 versus.py --cfg versus/<id>.json [--still 1 20 50]       -> .recordings/last-to-win/versus/<id>/<id>.mp4 + cover.jpg
import os, sys, json, math, random, subprocess, shutil
os.environ.setdefault("LTW_N", "2"); os.environ.setdefault("GAP", "44"); os.environ.setdefault("BR", "110")   # v2 (Harry 14 Dec: "clubs need to be bigger"): 110 px balls in the sim = 174 px badges in the ring
_cfg = sys.argv[sys.argv.index("--cfg") + 1] if "--cfg" in sys.argv else None
_argv = sys.argv; sys.argv = [sys.argv[0]]
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from multiprocessing import Pool
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import engine as E                                   # physics (N=2), badge discs, fonts, pills
sys.argv = _argv
REPO = E.REPO; W, H, FPS = 1080, 1920, 30
CFG = json.load(open(_cfg)); ID = CFG["id"]
WK = f"{REPO}/.recordings/last-to-win/versus/{ID}"; FR = WK + "/frames"; os.makedirs(WK, exist_ok=True)
TH = E.THEMES[CFG.get("theme", "champions-league")]; T3 = lambda k: tuple(TH[k])
POS, NEG, ACC, MID, DARK, GLOW = T3("pos"), T3("neg"), T3("acc"), T3("mid"), T3("dark"), T3("glow")
WHITE = (255, 255, 255)
PX = E.PX

# ------------------------------------------------------------------ teams + bracket result
TEAMS = [(t["name"], E._pic(t), t.get("kind", "badge")) for t in CFG["teams"]]      # 16, in bracket order (1v2, 3v4 ... left half first)
assert len(TEAMS) == 16, len(TEAMS)
BIG = set(CFG.get("favourites", []))
rr = random.Random(ID)
def strength(i): return 3.0 if TEAMS[i][0] in BIG else 1.0
ROUNDS = [("ROUND OF 16", 1.1), ("QUARTER-FINAL", 1.0), ("SEMI-FINAL", 1.0), ("FINAL", 1.0)]   # v2: "slow it down quite a bit" (was x1.5 / x1.15)
WINDOW = {0: (1.8, 2.9), 1: (2.3, 3.5), 2: (2.9, 4.2), 3: (4.0, 5.8)}       # first-exit time of the sim, per round (before speed-up)
HOLD = [1.15, 1.3, 1.5, 1.9]                          # v2: the result holds on screen, big ("the result to pop up wayyy clearer")
ties = []                                             # (round, a, b, winner)
cur = list(range(16)); champ_fixed = CFG.get("champion")
for r in range(4):
    nxt = []
    for k in range(0, len(cur), 2):
        a, b = cur[k], cur[k + 1]
        if champ_fixed and TEAMS[a][0] == champ_fixed: w = a
        elif champ_fixed and TEAMS[b][0] == champ_fixed: w = b
        else: w = a if rr.random() < strength(a) / (strength(a) + strength(b)) else b
        ties.append((r, a, b, w)); nxt.append(w)
    cur = nxt
CHAMP = cur[0]

# ------------------------------------------------------------------ one sim run per tie (seeded, the first exit inside the round's window)
SEEDS_F = D + f"/seeds/duel_G{E.GAP:g}_BR{E.BR}.json"
def duel_seeds():
    if os.path.exists(SEEDS_F): return json.load(open(SEEDS_F))
    out = []
    for s in range(1, 2501):
        F_, ev, order, win, te, outs = E.simulate(s, max_t=6.0)
        if te: out.append([s, round(te, 2)])
    json.dump(out, open(SEEDS_F, "w")); return out
DS = duel_seeds(); used = set()
RUNS = []
for j, (r, a, b, w) in enumerate(ties):
    lo, hi = WINDOW[r]
    cands = [s for s, te in DS if lo <= te <= hi and s not in used]
    s = random.Random(f"{ID}-{j}").choice(cands); used.add(s)
    E.HITS.clear()
    F_, ev, order, win_ball, te, outs = E.simulate(s, max_t=te_max if (te_max := hi + 1.0) else 8)
    first_out = order[0]                               # the ball that escaped first = the tie's winner
    ball_of = {first_out: w, 1 - first_out: (b if w == a else a)}
    RUNS.append(dict(seed=s, F=[f for f in F_ if f[0] <= te + 0.75], te=te, ball_of=ball_of, hits=list(E.HITS),
                     ev=[x for x in ev if x[0] <= te + 0.1]))

# ------------------------------------------------------------------ timeline
INTRO, INTRO_T = 2.0, None
LOCK = 2.4                                             # "LOCK IN YOUR PREDICTION" before the final
ENTER, SETTLE = 0.55, 0.6                             # badges fly bracket -> ring; winner flies ring -> next slot
TL = []; t = INTRO
for j, (r, a, b, w) in enumerate(ties):
    if r == 3: t += LOCK
    sp = ROUNDS[r][1]; run = RUNS[j]; te_v = t + ENTER + run["te"] / sp
    TL.append(dict(j=j, r=r, a=a, b=b, w=w, t0=t, play0=t + ENTER, play1=te_v + HOLD[r], sp=sp, te_v=te_v))
    t = te_v + HOLD[r] + 0.1
T_CHAMP = t + 0.3; TOTAL = round(T_CHAMP + 6.8, 2)

# ------------------------------------------------------------------ layout
TITLE = CFG["title"]                                   # ["WHO WINS THE", "CHAMPIONS LEAGUE?"]
RCX, RCY, RR = 540, 1450, 330                          # the ring on screen (sim ring is centre 540,908 radius 416)
SC = RR / E.R
def to_screen(x, y): return RCX + (x - E.CX) * SC, RCY + (y - E.CY) * SC
BTOP, BSTEP = 350, 88                                  # bracket rows
COLX = [114, 198, 280, 358]                             # R16, QF, SF, final slot x (left half); right half mirrored
SIZE = [80, 86, 94, 104]   # v3 (Harry 14 Dec: "wouldn't some of the teams be off the side ... with zoom"): every badge 64 px+ inside the edge
def slot(r, k):
    """bracket slot of the k-th team still in at the start of round r (r = 0..3; r = 4 = champion, centre)"""
    if r == 4: return 540, BTOP + 3.5 * BSTEP, 140
    n = 16 >> r; half = n // 2; left = k < half; kk = k if left else k - half
    rows = 8 >> r; span = 8 / rows
    y = BTOP + (kk * span + (span - 1) / 2) * BSTEP
    x = COLX[r] if left else W - COLX[r]
    return x, y, SIZE[r]
# where each team sits after each round
pos_in = {0: {i: i for i in range(16)}}
for r in range(4):
    pos_in[r + 1] = {}
    for (rr_, a, b, w) in ties:
        if rr_ == r: pos_in[r + 1][w] = pos_in[r][a] // 2
BD = {}
def badge(i, size, grey=False):
    k = (i, int(size), grey)
    if k not in BD:
        b = E._badge(TEAMS[i][1], int(size), TEAMS[i][2])
        if grey:
            g = b.convert("LA").convert("RGBA"); g.putalpha(b.getchannel("A").point(lambda v: v * 110 // 255)); b = g
        BD[k] = b
    return BD[k]
TROPHY = None
if CFG.get("trophy"):
    TROPHY = Image.open(E._pic({"img": CFG["trophy"]})).convert("RGBA"); TROPHY = TROPHY.crop(TROPHY.getchannel("A").getbbox())
def ease(u): u = max(0.0, min(1.0, u)); return 1 - (1 - u) ** 3

def star(d, x, y, r, fill, rot=0.0):
    pts = []
    for k in range(10):
        a = rot - math.pi / 2 + k * math.pi / 5; rr_ = r if k % 2 == 0 else r * 0.42
        pts.append((x + rr_ * math.cos(a), y + rr_ * math.sin(a)))
    d.polygon(pts, fill=fill)

def night(im):
    """v2 (Harry 14 Dec: "not ucl themed enough in background"): a Champions League night - floodlight beams from the roof,
    a sky of white five-point stars, a silver arc of stars over the bracket, a pitch glow under the ring. Our own drawing:
    no UEFA logo, no starball."""
    b = Image.new("RGBA", (W, H)); bd = ImageDraw.Draw(b)                  # floodlight beams
    for x0, ang, wd in ((-80, 62, 150), (240, 78, 110), (840, 102, 110), (1160, 118, 150)):
        a = math.radians(ang); L = 2300; x1, y1 = x0 + L * math.cos(a), -40 + L * math.sin(a)
        nx, ny = -math.sin(a) * wd, math.cos(a) * wd
        bd.polygon([(x0, -40), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny)], fill=(190, 215, 255, 34))
    im.alpha_composite(b.filter(ImageFilter.GaussianBlur(26)))
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o); rng = np.random.default_rng(11)
    for _ in range(120):                                                    # a sky of stars
        x, y, r_ = rng.uniform(0, W), rng.uniform(0, H), rng.choice([4, 5, 6, 8, 11, 15], p=[.3, .25, .2, .13, .08, .04])
        star(od, x, y, r_, (255, 255, 255, int(rng.uniform(40, 140))), rng.uniform(0, 1))
    for k in range(13):                                                     # a silver arc of stars over the bracket (behind the trophy)
        a = math.radians(200 + k * 140 / 12); x, y = 540 + 330 * math.cos(a), BTOP + 3.5 * BSTEP + 60 + 330 * math.sin(a)
        star(od, x, y, 17 if k % 2 == 0 else 12, (225, 232, 245, 170), 0)
    im.alpha_composite(o)
    gl = Image.new("RGBA", (W, H)); ImageDraw.Draw(gl).ellipse([60, RCY + RR - 120, W - 60, RCY + RR + 260], fill=(90, 150, 255, 60))
    im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(70)))

TW = [(float(x), float(y), float(r_), float(ph)) for x, y, r_, ph in np.random.default_rng(5).uniform([0, 0, 5, 0], [W, H, 13, 6.28], (26, 4))]
def twinkle(im, T):
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o)
    for x, y, r_, ph in TW:
        v = max(0.0, math.sin(T * 2.2 + ph)) ** 3
        if v > 0.05: star(od, x, y, r_ * (0.6 + 0.6 * v), (255, 255, 255, int(220 * v)), ph)
    im.alpha_composite(o)

def background():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - 540) / 820) ** 2 + ((yy - 760) / 1150) ** 2); u = np.clip(r, 0, 1)[..., None] ** 1.1
    hi, mid, lo = np.array(T3("hi"), np.float32), np.array(MID, np.float32), np.array(T3("lo"), np.float32)
    col = np.where(u < 0.5, hi + (mid - hi) * (u / 0.5), mid + (lo - mid) * ((u - 0.5) / 0.5))
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
    if CFG.get("night", CFG.get("theme", "champions-league") == "champions-league"): night(im)
    else:
        o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o); rng = np.random.default_rng(7)
        for _ in range(140):
            x, y, s_ = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1, 3)
            od.ellipse([x - s_, y - s_, x + s_, y + s_], fill=WHITE + (int(rng.uniform(25, 90)),))
        im.alpha_composite(o)
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([RCX - RR - 120, RCY - RR - 120, RCX + RR + 120, RCY + RR + 120], fill=GLOW + (70,))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
    d = ImageDraw.Draw(im)                                                  # bracket lines
    for r in range(4):
        n = 16 >> r
        for k in range(0, n, 2):
            (x1, y1, s1), (x2, y2, s2) = slot(r, k), slot(r, k + 1); xn, yn, _ = slot(r + 1, k // 2)
            mx = (x1 + xn) / 2
            for (x, y) in ((x1, y1), (x2, y2)):
                d.line([(x, y), (mx, y), (mx, yn), (xn, yn)], fill=(210, 222, 245, 95), width=4)
    for r in range(4):
        for k in range(16 >> r):
            x, y, s_ = slot(r, k); d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(10, 20, 60, 150), outline=(210, 222, 245, 110), width=3)
    return im
BG = background()

def ring(im, gap_ang, gw):
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay); ln = 11
    a0 = math.degrees(gap_ang + gw / 2); a1 = math.degrees(gap_ang - gw / 2) + 360
    d.arc([RCX - RR, RCY - RR, RCX + RR, RCY + RR], a0, a1, fill=WHITE, width=ln)
    for a in (gap_ang + gw / 2, gap_ang - gw / 2):
        x, y = RCX + (RR - ln / 2) * math.cos(a), RCY + (RR - ln / 2) * math.sin(a); d.ellipse([x - ln / 2, y - ln / 2, x + ln / 2, y + ln / 2], fill=WHITE)
    g = lay.filter(ImageFilter.GaussianBlur(14)); g.putalpha(g.getchannel("A").point(lambda v: v * 140 // 255)); im.alpha_composite(g); im.alpha_composite(lay)

def ctext(im, y, s, size, fill, maxw=900):
    f = E.fit(s, PX, size, maxw); sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).text((W / 2, y + 5), s, font=f, fill=DARK + (200,), anchor="mm")
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6))); ImageDraw.Draw(im).text((W / 2, y), s, font=f, fill=fill, anchor="mm")

def put(im, b, x, y, glow=None):
    if glow:
        g = Image.new("RGBA", (W, H)); r_ = b.width * 0.62; ImageDraw.Draw(g).ellipse([x - r_, y - r_, x + r_, y + r_], fill=glow)
        im.alpha_composite(g.filter(ImageFilter.GaussianBlur(18)))
    im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))

POP = 280                                              # the winner's badge at the result pop
def frame(T):
    im = BG.copy()
    if CFG.get("night", CFG.get("theme", "champions-league") == "champions-league"): twinkle(im, T)
    # the trophy in the middle of the bracket
    if TROPHY is not None:
        th = 290; tr = TROPHY.resize((int(TROPHY.width * th / TROPHY.height), th), Image.LANCZOS); im.alpha_composite(tr, (540 - tr.width // 2, int(BTOP + 3.5 * BSTEP - th // 2)))
    # who is where in the bracket at time T
    out_of = {}                                                           # team -> time it lost
    for tl in TL:
        if T >= tl["te_v"]: out_of[tl["a"] if tl["w"] == tl["b"] else tl["b"]] = tl["te_v"]
    for r in range(5):
        for i, k in (pos_in[r].items() if r < 5 and r in pos_in else []):
            if r > 0:                                                     # it reached round r when it won its round r-1 tie
                tl = next(x for x in TL if x["r"] == r - 1 and x["w"] == i)
                arr = tl["play1"] + 0.05
                if T < arr: continue
                u = ease((T - arr) / SETTLE)
                if u < 1 and r == 4: continue                             # the champion appears on the champion card instead
                if u < 1:                                                 # flying from the ring up to its new slot
                    x0, y0 = RCX, RCY - 40; x1, y1, s1 = slot(r, k) if r < 4 else slot(4, 0); s1 = s1 if r < 4 else 120
                    x = x0 + (x1 - x0) * u; y = y0 + (y1 - y0) * u - 60 * math.sin(math.pi * u); put(im, badge(i, POP + (s1 - POP) * u), x, y, POS + (90,)); continue
            x, y, s_ = slot(r, k) if r < 4 else slot(4, 0)
            if r == 4 and TROPHY is not None and T < T_CHAMP: continue
            lost_here = i in out_of and out_of[i] <= T and pos_in.get(r + 1, {}).get(i) is None and r < 4 and any(x["r"] == r and i in (x["a"], x["b"]) for x in TL)
            playing = any(x["r"] == r and i in (x["a"], x["b"]) and x["t0"] <= T < x["play1"] + 0.05 for x in TL)
            if playing: continue                                          # it is in the ring right now
            put(im, badge(i, s_, grey=lost_here), x, y)
    # the current tie
    cur = next((x for x in TL if x["t0"] <= T < x["play1"] + 0.05), None)
    if cur:
        run = RUNS[cur["j"]]; r = cur["r"]; ka, kb_ = pos_in[r][cur["a"]], pos_in[r][cur["b"]]
        ctext(im, 1032, f"{ROUNDS[r][0]}", 38, ACC)
        ctext(im, 1080, f"{TEAMS[cur['a']][0]}  vs  {TEAMS[cur['b']][0]}", 50, WHITE)
        if T < cur["play0"]:                                              # flying in from the bracket
            u = ease((T - cur["t0"]) / ENTER); f0 = run["F"][0]
            for ball, team in run["ball_of"].items():
                k = pos_in[r][team]; sx, sy, s_ = slot(r, k); tx, ty = to_screen(*f0[1][ball])
                put(im, badge(team, s_ + (2 * E.BR * SC - s_) * u), sx + (tx - sx) * u, sy + (ty - sy) * u)
            ring(im, f0[4], f0[5])
        else:
            tt = min((T - cur["play0"]) * cur["sp"], run["F"][-1][0]); fi = min(len(run["F"]) - 1, int(tt * FPS))
            ft, P, st, rad, gap_ang, gw = run["F"][fi]
            ring(im, gap_ang, gw)
            for th_, hx, hy in run["hits"]:
                a_ = tt - th_
                if 0 <= a_ < 0.18:
                    x_, y_ = to_screen(hx, hy); rr_ = (6 + 14 * a_ / 0.18); al = int(150 * (1 - a_ / 0.18))
                    ImageDraw.Draw(im).ellipse([x_ - rr_, y_ - rr_, x_ + rr_, y_ + rr_], outline=(255, 255, 255, al), width=2)
            BS = 2 * E.BR * SC
            if T < cur["te_v"]:
                for ball, team in run["ball_of"].items():
                    x, y = to_screen(*P[ball]); put(im, badge(team, BS), x, y)
            else:                                                         # v2: the result POPS (Harry: "wayyy clearer")
                a_ = T - cur["te_v"]; u = E.backout(min(1.0, a_ / 0.32)); w_ = cur["w"]; l_ = cur["a"] if w_ == cur["b"] else cur["b"]
                fl = Image.new("RGBA", (W, H)); ImageDraw.Draw(fl).ellipse([RCX - RR, RCY - RR, RCX + RR, RCY + RR], fill=(5, 10, 35, int(150 * min(1, a_ / 0.2))))
                im.alpha_composite(fl)                                    # the ring dims so the result stands out
                if a_ < 0.12: wf = Image.new("RGBA", (W, H), WHITE + (int(120 * (1 - a_ / 0.12)),)); im.alpha_composite(wf)
                bl = [b_ for b_, tm in run["ball_of"].items() if tm == l_][0]; lx, ly = to_screen(*P[bl])
                m_ = ease(min(1, a_ / 0.3)); ls = BS + (120 - BS) * m_; lx += (RCX + 225 - lx) * m_; ly += (RCY - 195 - ly) * m_   # the team that stayed in: small, grey, top right
                put(im, badge(l_, ls, grey=True), lx, ly); put(im, badge(l_, ls, grey=True), lx, ly)
                if a_ > 0.2: ImageDraw.Draw(im).text((lx, ly + 82), "OUT", font=PX(34), fill=NEG, anchor="mm")
                dl = ImageDraw.Draw(im); q = ls * 0.36                     # a red cross on the team that stayed in
                if a_ > 0.1:
                    for s1_, s2_ in ((-1, -1), (-1, 1)): dl.line([(lx + s1_ * q, ly + s2_ * q), (lx - s1_ * q, ly - s2_ * q)], fill=NEG + (235,), width=12)
                bw = [b_ for b_, tm in run["ball_of"].items() if tm == w_][0]; wx, wy = to_screen(*P[bw])
                wx = wx + (RCX - wx) * u; wy = wy + (RCY - 40 - wy) * u
                rays = Image.new("RGBA", (W, H)); rd = ImageDraw.Draw(rays)   # a burst of light behind the winner
                for k in range(16):
                    ang = k * math.pi / 8 + a_ * 0.6; L_ = 200 + 120 * u
                    rd.polygon([(wx, wy), (wx + L_ * math.cos(ang - 0.09), wy + L_ * math.sin(ang - 0.09)), (wx + L_ * math.cos(ang + 0.09), wy + L_ * math.sin(ang + 0.09))], fill=POS + (int(70 * min(1, a_ / 0.2)),))
                im.alpha_composite(rays.filter(ImageFilter.GaussianBlur(4)))
                put(im, badge(w_, BS + (POP - BS) * u), wx, wy, POS + (170,))
                tw = Image.new("RGBA", (W, H)); sc_ = 0.6 + 0.4 * E.backout(min(1, a_ / 0.28))
                f1 = E.fit("THROUGH!", PX, int(96 * sc_), 700); f2 = E.fit(TEAMS[w_][0], PX, int(54 * sc_), 640)
                for (yy, txt, f, col) in ((RCY + 165, "THROUGH!", f1, POS), (RCY + 240, TEAMS[w_][0], f2, WHITE)):
                    ImageDraw.Draw(tw).text((RCX, yy + 5), txt, font=f, fill=DARK + (230,), anchor="mm")
                im.alpha_composite(tw.filter(ImageFilter.GaussianBlur(5)))
                for (yy, txt, f, col) in ((RCY + 165, "THROUGH!", f1, POS), (RCY + 240, TEAMS[w_][0], f2, WHITE)):
                    ImageDraw.Draw(im).text((RCX, yy), txt, font=f, fill=col, anchor="mm")
    # header
    ctext(im, 128, TITLE[0], 50, WHITE); ctext(im, 200, TITLE[1], 80, POS)
    sub = CFG.get("rule", "FIRST OUT GOES THROUGH"); E.pill(im, 286, sub, E.fit(sub, PX, 30, 700), ACC, txt=DARK)
    # engagement: pick your winner (start), lock in (before the final), did you call it (end)
    if T < INTRO:
        n = 2 - int(T / (INTRO / 2)); ctext(im, RCY, str(n), 260, WHITE)
        E.pill(im, RCY + 210, "PICK YOUR WINNER NOW", PX(40), POS, txt=MID if sum(POS) > 500 else WHITE)
    lock = next(x for x in TL if x["r"] == 3)
    if lock["t0"] - LOCK <= T < lock["t0"]:
        a_ = T - (lock["t0"] - LOCK); u_ = ease(a_ / 0.35)
        ring(im, math.radians(-60), math.radians(44)); ctext(im, 1032, "THE FINAL", 38, ACC); ctext(im, 1080, f"{TEAMS[lock['a']][0]}  vs  {TEAMS[lock['b']][0]}", 50, WHITE)
        put(im, badge(lock["a"], 210 * (0.5 + 0.5 * u_)), RCX - 125, RCY - 105, POS + (80,)); put(im, badge(lock["b"], 210 * (0.5 + 0.5 * u_)), RCX + 125, RCY - 105, POS + (80,))
        E.pill(im, RCY + 70, "LOCK IN YOUR PREDICTION", E.fit("LOCK IN YOUR PREDICTION", PX, 40, 760), NEG, scale=0.7 + 0.3 * E.backout(a_ / 0.25))
        E.pill(im, RCY + 160, "COMMENT IT NOW", PX(34), WHITE, txt=DARK)
    if T >= T_CHAMP:
        u = ease((T - T_CHAMP) / 0.6)
        g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([RCX - 300, RCY - 300, RCX + 300, RCY + 300], fill=GLOW + (int(170 * u),)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(80)))
        ring(im, -math.pi / 2, 0.0001); dm = Image.new("RGBA", (W, H)); ImageDraw.Draw(dm).ellipse([RCX - RR, RCY - RR, RCX + RR, RCY + RR], fill=(5, 10, 35, int(120 * u))); im.alpha_composite(dm)
        if TROPHY is not None:
            th = int(360 * (0.85 + 0.15 * E.backout(u))); tr = TROPHY.resize((int(TROPHY.width * th / TROPHY.height), th), Image.LANCZOS)
            tr.putalpha(tr.getchannel("A").point(lambda v: int(v * u))); im.alpha_composite(tr, (RCX - tr.width // 2, RCY - 90 - th // 2))
        put(im, badge(CHAMP, 190 * (0.6 + 0.4 * u)), RCX, RCY + (70 if TROPHY is not None else 0), POS + (120,))
        ctext(im, 1032, "CHAMPION", 40, ACC); ctext(im, 1085, TEAMS[CHAMP][0], 66, WHITE)
        if T >= T_CHAMP + 1.0:
            v = ease((T - T_CHAMP - 1.0) / 0.4); E.pill(im, RCY + 215, "DID YOU CALL IT?", PX(40), POS, txt=MID if sum(POS) > 500 else WHITE, alpha=int(255 * v), scale=0.8 + 0.2 * E.backout(min(1, (T - T_CHAMP - 1.0) / 0.3)))
        if T >= T_CHAMP + 2.4:                                    # Harry 14 Dec: "comment what u wanna see"
            v = ease((T - T_CHAMP - 2.4) / 0.4); nx_ = CFG.get("next_ask", "WHICH VERSUS NEXT? COMMENT IT")
            E.pill(im, RCY + 300, nx_, E.fit(nx_, PX, 36, 820), WHITE, txt=DARK, alpha=int(255 * v), scale=0.8 + 0.2 * E.backout(min(1, (T - T_CHAMP - 2.4) / 0.3)))
        rng = np.random.default_rng(3); cn = 130; s_ = T - T_CHAMP                  # confetti
        cx0 = rng.uniform(0, W, cn); cy0 = rng.uniform(-H, 0, cn); vy = rng.uniform(260, 520, cn); col = rng.integers(0, 4, cn); cc = [WHITE, POS, ACC, NEG]
        c = Image.new("RGBA", (W, H)); cd = ImageDraw.Draw(c)
        for q in range(cn):
            y = cy0[q] + vy[q] * s_
            if 0 < y < H: x = cx0[q] + 24 * math.sin(q + s_ * 3); cd.rectangle([x - 5, y - 4, x + 5, y + 4], fill=cc[col[q]] + (230,))
        im.alpha_composite(c)
    E.mark(im, W // 2, 1872, 48)
    E.grade(im, T); return im.convert("RGB")

# ------------------------------------------------------------------ sound: a note on every wall hit, a pop + bell on every exit, rising bells for the champion
SR = 44100
def mix(path):
    out = np.zeros(int((TOTAL + 2) * SR), np.float32); tt_ = lambda d: np.arange(int(d * SR)) / SR
    PENT = [0, 2, 4, 7, 9]; note = lambda k: 261.63 * 2 ** ((12 * (k // 5) + PENT[k % 5]) / 12)
    def marimba(f, d=0.4): x = tt_(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 9) + 0.25 * np.sin(2 * np.pi * 4 * f * x) * np.exp(-x * 30)) * np.minimum(1, x / 0.002)
    def bell(f, d=1.3): x = tt_(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 3.2) + 0.5 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 5)) * np.minimum(1, x / 0.003)
    def pop(d=0.12): x = tt_(d); ph = 2 * np.pi * np.cumsum(280 + 820 * (x / d) ** 0.6) / SR; return np.sin(ph) * np.exp(-x * 26)
    def thump(d=0.5): x = tt_(d); ph = 2 * np.pi * np.cumsum(48 + 90 * np.exp(-x * 30)) / SR; return np.sin(ph) * np.exp(-x * 6)
    def add(a, t0, g):
        s0 = int(t0 * SR)
        if 0 <= s0 < len(out): out[s0:s0 + len(a)] += (a * g).astype(np.float32)[: len(out) - s0]
    for tl in TL:
        run = RUNS[tl["j"]]
        for t0, kind, i, g in run["ev"]:
            if kind == "hoop": add(marimba(note(3 + (tl["j"] * 3 + i * 2) % 7)), tl["play0"] + t0 / tl["sp"], 0.08 + 0.12 * g)
        add(pop(), tl["te_v"], 0.55); add(bell(note(5 + tl["r"] * 2 + (tl["j"] % 2))), tl["te_v"] + 0.02, 0.22 + 0.06 * tl["r"])
        if tl["r"] >= 2: add(thump(), tl["te_v"], 0.5 + 0.2 * (tl["r"] - 2))
    for j, k in enumerate((10, 12, 13, 15, 17, 20)): add(bell(note(k), 2.0), T_CHAMP + 0.2 + 0.09 * j, 0.26)
    add(thump(0.9), T_CHAMP + 0.1, 0.8)
    out = out[: int(TOTAL * SR)]; out /= np.abs(out).max() + 1e-9; out *= 0.9
    p = WK + "/mix.f32"; out.astype(np.float32).tofile(p); return p

def cover():
    """the cover: the full bracket (nobody out yet), the trophy, the hook big in the ring, no winner shown"""
    im = BG.copy()
    if TROPHY is not None:
        th = 290; tr = TROPHY.resize((int(TROPHY.width * th / TROPHY.height), th), Image.LANCZOS); im.alpha_composite(tr, (540 - tr.width // 2, int(BTOP + 3.5 * BSTEP - th // 2)))
    for i, k in pos_in[0].items():
        x, y, s_ = slot(0, k); put(im, badge(i, s_), x, y)
    ctext(im, 128, TITLE[0], 50, WHITE); ctext(im, 200, TITLE[1], 80, POS)
    sub = CFG.get("rule", "FIRST OUT GOES THROUGH"); E.pill(im, 286, sub, E.fit(sub, PX, 30, 700), ACC, txt=DARK)
    ring(im, math.radians(-60), math.radians(44))
    big = [i for i in range(16) if TEAMS[i][0] in BIG][:2] or [0, 1]
    put(im, badge(big[0], 220), RCX - 120, RCY - 30, POS + (90,)); put(im, badge(big[1], 220), RCX + 120, RCY + 10, POS + (90,))
    ctext(im, RCY + 170, "VS", 80, WHITE)
    E.pill(im, RCY + RR + 70, "PICK YOUR WINNER", PX(44), POS, txt=MID if sum(POS) > 500 else WHITE)
    E.mark(im, W // 2, 1872, 48); E.grade(im, 0); im.convert("RGB").save(WK + "/cover.jpg", quality=93); print(WK + "/cover.jpg")

def save(k): frame(k / FPS).save(f"{FR}/f{k:05d}.jpg", quality=92)
if __name__ == "__main__":
    a = sys.argv
    json.dump(dict(id=ID, champion=TEAMS[CHAMP][0], total=TOTAL, ties=[(ROUNDS[x['r']][0], TEAMS[x['a']][0], TEAMS[x['b']][0], TEAMS[x['w']][0], round(x['te_v'], 2)) for x in TL]),
              open(WK + "/run.json", "w"), indent=1)
    if "--cover" in a: cover(); sys.exit()
    if "--still" in a:
        for s in a[a.index("--still") + 1:]: frame(float(s)).save(f"{WK}/still_{float(s):05.2f}.jpg", quality=92)
        print("total", TOTAL, "champion", TEAMS[CHAMP][0]); sys.exit()
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    with Pool(3) as p: p.map(save, range(int(TOTAL * FPS)), chunksize=8)
    wav = mix(WK + "/mix.f32"); OUT = f"{WK}/{ID}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", wav,
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-15:TP=-1.5", "-shortest", OUT], check=True)
    shutil.rmtree(FR, ignore_errors=True); cover(); print(OUT, TOTAL, "s, champion", TEAMS[CHAMP][0])
