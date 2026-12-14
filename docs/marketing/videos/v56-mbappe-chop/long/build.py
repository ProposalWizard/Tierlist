"""v56 LONG: "Why Does Everyone Fall For The Mbappé Chop?" (YouTube, 16:9, 1920x1080, 30 fps). The picture.

The Cunha formula (RUL-KIB-013) in the v32 Tifo print look (v32 long's kit32: flat chapter colour, grain, greyscale
cut-outs, chunky blocks). Every time comes from .recordings/v56-mbappe-chop/timings.json (timings.py), so Harry's voice
re-times everything. Our own 3D men (chop3d.py) are marked ILLUSTRATION. Hard rules (Harry, v54 RUNBOOK): ONE plain
transition (a short dissolve) everywhere, no shot under 1.2 s, no match video, no AI or altered faces.

  python3 build.py --list                   # the scene list with start, length (flags any shot under 1.2 s)
  python3 build.py --still 12.5 40          # full-size stills -> scratchpad/v56/still_*.jpg
  python3 build.py --picture [--procs 4]    # each chapter rendered on its own and cached (sections/), then joined
                                            #   -> .recordings/v56-mbappe-chop/picture.mp4
Frames never touch the disk: each section pipes straight into ffmpeg."""
import hashlib, json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
HERE = os.path.dirname(os.path.abspath(__file__)); V32 = os.path.join(HERE, "../../v32-raphinha-explainer/long")
sys.path.insert(0, HERE); sys.path.insert(0, V32)
import core_long as K
from core_long import W, H, SAFE, WHITE, DARK, GREEN, RED, YEL, INK, PX, BOX, reg, sstep, eout, fade, pad, sized, paste_at, cam16, scene3d
import men3d
import kit32 as KT
from chop3d import Chop, X0, Z0
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
from kit2 import brand_big

FPS = 30
REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
SCR = "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v56"
ARGS = sys.argv[1:]
def arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS and ARGS.index(n) + 1 < len(ARGS) else d
TJ = json.load(open(REC + "/timings.json")); LINES = TJ["lines"]; LB = {r["key"]: r for r in LINES}; TOTAL = TJ["total"]
def S(k): return LB[k]["start"]
def E(k): return LB[k]["start"] + LB[k]["dur"]
def _nw(x): return "".join(c for c in x.lower() if c.isalnum())
def wt(k, word, nth=0, end=False):
    """Absolute time the nth word of line k that starts with `word` is said (its end with end=True)."""
    key = _nw(word); hits = [(a, b) for w, a, b in LB[k]["words"] if _nw(w).startswith(key)]
    if not hits: print(f"!! {k}: no word '{word}'", file=sys.stderr); return S(k)
    a, b = hits[min(nth, len(hits) - 1)]; return S(k) + (b if end else a)

# ================================================================== the look: one flat colour per chapter (Tifo print)
CHAPTERS = []
for i, r in enumerate(LINES):
    if i == 0 or r["chapter"] != LINES[i - 1]["chapter"]: CHAPTERS.append((r["chapter"], 0.0 if i == 0 else E(LINES[i - 1]["key"]) + 0.1))
CH_T = [t for _, t in CHAPTERS]
def chapter_at(T): return max(i for i in range(len(CH_T)) if T >= CH_T[i] or i == 0)
KT.PALC[:] = [(18, 32, 74), (238, 228, 206), (36, 84, 170), (150, 28, 62), (200, 146, 36), (22, 120, 72)]
KT.CHAP[0] = chapter_at
K.SKY_FN[0] = lambda: KT.tifo_ground(lines=False).convert("RGB")
K.SKY_COL[0] = lambda: (KT.shade(KT.chap_col(), 0.86), KT.chap_col(), KT.shade(KT.chap_col(), 0.62))

# ================================================================== people, kits, cut-outs
MB = dict(look="mbappe", shirt=(246, 246, 248), shorts=(246, 246, 248), socks=(246, 246, 248), skin=(120, 80, 58), hair=(24, 18, 14), boots=(255, 120, 40))
CR = dict(look="mbappe", shirt=(246, 246, 248), shorts=(246, 246, 248), socks=(246, 246, 248), skin=(198, 150, 112), hair=(30, 22, 16), boots=(250, 120, 40))
DF = dict(shirt=(200, 24, 40), shorts=(246, 246, 248), socks=(200, 24, 40), skin=(150, 104, 80), hair=(24, 18, 14), boots=(20, 20, 20))
ROMA = dict(shirt=(130, 22, 36), shorts=(130, 22, 36), socks=(20, 20, 24), skin=(214, 172, 140), hair=(70, 50, 30), boots=(20, 20, 20))
CITY = dict(shirt=(120, 180, 230), shorts=(246, 246, 248), socks=(120, 180, 230), skin=(226, 190, 160), hair=(40, 30, 20), boots=(20, 20, 20))
men3d.SHIRT_TXT["mb"] = ((30, 40, 80), "10"); men3d.SHIRT_TXT["cr"] = ((30, 40, 80), "7")
CHOP = Chop(); STAY = Chop(stay=True, defend_v=6.0)
CUTS = {"mb": "/home/user/Tierlist/.recordings/faces/Kylian_Mbappe_cut.png", "cr": REC + "/cuts/ronaldo_rm.png"}
CREDIT = {"mb": "Photo: Wikimedia Commons", "cr": "Photo: Wikimedia Commons (2012)"}
_CC = {}
def cut(name, h, mono=True):
    key = (name, int(h), mono)
    if key not in _CC:
        L = K.trim(Image.open(CUTS[name]).convert("RGBA")); L = sized(L, int(h))
        if mono: L = KT.mono_cut(L)
        _CC[key] = pad(L, 12)
    return _CC[key]
def put_cut(im, name, h, cx, bottom, mono=True, shadow=True, cred=True, T=0.0):
    L = cut(name, h, mono); x = cx - L.width / 2; y = bottom - L.height + 6 * math.sin(T * 1.6)
    if shadow: KT.flat_shadow(im, L, x, y)
    im.alpha_composite(L, (int(x), int(y))); reg("cut:" + name, (x, y, x + L.width, y + L.height))
    if cred: credit(im, CREDIT[name], x + L.width - 10, min(H - 40, bottom - 36), "r")
def credit(im, t, x, y, anchor="l"):
    d = ImageDraw.Draw(im); f = PX(20); w = d.textlength(t, font=f); x = x - w if anchor == "r" else x
    d.text((x, y), t, font=f, fill=(236, 236, 236), stroke_width=3, stroke_fill=DARK); reg("fx:credit", (x, y, x + w, y + 26))
def ground(): return KT.tifo_ground()
def ink(): return KT.NAVY if KT.is_light(KT.chap_col()) else KT.CREAM
def illus(im): K.illus(im, y=150)

# ================================================================== 3D helpers
def men(sim, tau, akit=MB, dkit=DF, aname="mb"):
    return [(sim.att(tau), akit, aname), (sim.dfd(tau), dkit, "dfd")]
def side_cam(sim, tau, back=8.5, up=3.6, ahead=3.0, foc=1500, look_y=0.6):
    a = sim.att_xz(tau); d = sim.def_xz(tau); m = (a + d) / 2
    return cam16([m[0] + ahead + 3.5, up, m[1] + back * 0.85], [m[0] + 0.4, look_y, m[1]], foc=foc)
FIX = (X0 + 1.5, Z0 - 1.0)
def fixed_cam(eye, look, foc=1500): return cam16([FIX[0] + eye[0], eye[1], FIX[1] + eye[2]], [FIX[0] + look[0], look[1], FIX[1] + look[2]], foc=foc)
def draw3d(cam, sim, tau, akit=MB, dkit=DF, aname="mb", trail=0):
    mm = men(sim, tau, akit, dkit, aname); b = sim.ball(tau)
    im = scene3d(cam, mm, balls=[(b, None)])
    return im
def slow(t, t0, rate):
    """Scene time t -> match time tau: tau = 0 (the plant) at scene time t0, played at `rate` (0.35 = slow motion)."""
    return (t - t0) * rate
def path_pts(cam, fn, a, b, n=40):
    out = []
    for i in range(n + 1):
        xz = fn(a + (b - a) * i / n); q = cam.p([xz[0], 0.02, xz[1]])
        if q[2] > 0.2: out.append((q[0], q[1]))
    return out
def speed_bars(im, sim, tau, x=SAFE[0] + 10, y=820):
    """Two speed bars: Mbappé (white) and the defender (red), from the simulation's real speeds."""
    va, vd = sim.speeds(tau); d = ImageDraw.Draw(im)
    for i, (nm, v, col) in enumerate((("MBAPPÉ", va, (246, 246, 248)), ("DEFENDER", vd, (200, 24, 40)))):
        yy = y + i * 70; d.rectangle([x + 8, yy + 8, x + 548, yy + 56], fill=(14, 17, 22)); d.rectangle([x, yy, x + 540, yy + 48], fill=(30, 34, 44))
        d.rectangle([x + 190, yy + 8, x + 190 + int(330 * min(1, v / 8.5)), yy + 40], fill=col)
        d.text((x + 14, yy + 6), nm, font=PX(28), fill=WHITE)
    reg("label:speedbars", (x, y, x + 548, y + 126))

# ================================================================== the scenes. fn(t, u, span): t = absolute time, u = time into the scene
SC = []
def scene(start, name, nobar=False, three_d=False):
    def deco(fn): SC.append(dict(start=start, fn=fn, name=name, nobar=nobar, three_d=three_d)); return fn
    return deco

# ---------------------------------------------------------------- THE CHOP (cold open: the habit, in 3D from frame 0)
T_TOUCH = wt("L02", "touch")
@scene(0.0, "open3d", three_d=True)
def s_open(t, u, span):
    # real speed up to "touch", then slow motion through the chop and the fall
    tau = slow(t, T_TOUCH, 1.0 if t < T_TOUCH else 0.6) - 0.02
    tau = min(tau, 1.45)
    im = draw3d(side_cam(CHOP, tau, back=8.0 - 1.5 * sstep(T_TOUCH, T_TOUCH + 2, t), ahead=2.5), CHOP, tau)
    k = t - wt("L02", "floor")
    if k > 0: KT.stamp(im, "ON THE FLOOR", k, W * 0.66, 330, size=56, bg=RED)
    illus(im); return im
@scene(S("L03") - 0.1, "victims")
def s_victims(t, u, span):
    im = ground(); put_cut(im, "mb", 820, 1450, H - 40, T=t)
    for i, (word, nm, sub) in enumerate((("Konsa", "EZRI KONSA", "ARSENAL · 9 DEC 2026"), ("Gvardiol", "JOŠKO GVARDIOL", "MAN CITY · 19 FEB 2025"))):
        k = t - wt("L03", word)
        if k > 0:
            KT.tifo(im, nm, 560, 330 + i * 230, size=64, bg=WHITE, edge=RED, s=KT.pop(k))
            if k > 0.25: KT.label(im, sub, 560, 420 + i * 230, size=30, bg=(14, 17, 22), fg=WHITE)
    return im
@scene(wt("L03", "Fans") - 0.1, "title")
def s_title(t, u, span):
    im = ground(); put_cut(im, "mb", 900, 1500, H - 30, T=t)
    KT.label(im, "WHAT FANS CALL IT", 640, 330, size=36, bg=(14, 17, 22), fg=WHITE)
    k = t - wt("L03", "Mbappé")
    if k > 0:
        KT.big_text(im, "THE MBAPPÉ", 640, 500, 120, fg=ink(), name="t1"); KT.big_text(im, "CHOP", 640, 680, 190, fg=YEL, name="t2")
    return im
@scene(S("L04") - 0.1, "question", three_d=True)
def s_question(t, u, span):
    cam = fixed_cam([-1.0, 1.6, 5.5], [5.5, 0.3, -1.4], foc=1500)
    im = draw3d(cam, CHOP, 1.45); im = K.zoom(im, 1.0 + 0.05 * u / span, W * 0.6, H * 0.6)
    k = t - wt("L04", "know")
    if k > 0: KT.tifo(im, "THEY KNOW IT'S COMING", W / 2, 690, size=46, bg=WHITE, edge=RED, s=KT.pop(k))
    k = t - wt("L04", "why")
    if k > 0: KT.tifo(im, "SO WHY DO THEY STILL FALL?", W / 2, 790, size=46, bg=WHITE, edge=RED, s=KT.pop(k))
    k = t - wt("L04", "worse")
    if k > 0: KT.tifo(im, "WORSE THE FASTER YOU ARE?", W / 2, 890, size=46, bg=YEL, fg=INK, edge=RED, s=KT.pop(k))
    illus(im); return im
@scene(S("L05") - 0.1, "promise")
def s_promise(t, u, span):
    im = ground()
    items = [("feet", "1", "HIS FEET"), ("defenders", "2", "WHY THEY FALL"), ("whose", "3", "WHOSE MOVE?")]
    for i, (w, n, txt) in enumerate(items):
        k = t - wt("L05", w); x = 420 + i * 540
        if k > 0:
            KT.stamp(im, n, k, x, 330, size=90, bg=GREEN if i < 2 else RED)
            KT.tifo(im, txt, x, 470, size=46, bg=WHITE, edge=GREEN, s=KT.pop(k - 0.1))
            if i == 2 and k > 0.2:
                sil = K.silhouette(cut("cr", 330, mono=False)); qx, qy, g = K.fit_q(sil, margin=10, top=150)
                S_ = sil.copy(); S_.alpha_composite(g, (int(qx), int(qy))); paste_at(im, S_, 1.0, x, 760, "cut:sil")
    return im

# ---------------------------------------------------------------- THE NUMBERS
@scene(S("L06") - 0.1, "doesitwork")
def s_work(t, u, span):
    im = ground(); KT.big_text(im, "DOES IT", W / 2, 420, 150, fg=ink(), name="d1"); KT.big_text(im, "ACTUALLY WORK?", W / 2, 600, 150, fg=RED, name="d2")
    k = t - wt("L06", "clip")
    if k > 0: KT.stamp(im, "OR JUST A GOOD CLIP?", k, W / 2, 820, size=48, bg=(14, 17, 22))
    return im

def diagram(im, t, t_go, rate, title, sub, minute, att_lbl, def_lbl, keeper, finish_word_t, score=None, dkit=DF):
    """A flat top-down diagram of the goal (ILLUSTRATION): Mbappé's dot, the defender's dot, the chop, the shot."""
    d = ImageDraw.Draw(im); x0, y0, x1, y1 = 300, 230, 1620, 880
    d.rectangle([x0 + 14, y0 + 14, x1 + 14, y1 + 14], fill=(14, 17, 22)); d.rectangle([x0, y0, x1, y1], fill=(46, 128, 58))
    for i in range(8): d.rectangle([x0 + i * (x1 - x0) / 8, y0, x0 + (i + 0.5) * (x1 - x0) / 8, y1], fill=(52, 140, 64))
    lc = (236, 244, 236)
    # the goal on the right; pitch metres: x from -40 to 0, z from -20 to 20
    def P(x, z): return (x0 + (x + 40) / 40 * (x1 - x0) * 0.97, y0 + (z + 20) / 40 * (y1 - y0))
    d.line([P(0, -20), P(0, 20)], fill=lc, width=5)
    for dx, hz in ((16.5, 20.16), (5.5, 9.16)):
        d.line([P(0, -hz), P(-dx, -hz), P(-dx, hz), P(0, hz)], fill=lc, width=5)
    d.rectangle([*P(0, -3.66), P(1.2, 3.66)[0], P(1.2, 3.66)[1]], outline=lc, width=5)
    tau = (t - t_go) * rate
    sim = CHOP; ox, oz = -X0 - 21 + 0, 0   # same sim, moved to this goal's side
    def A(tt): xz = sim.att_xz(tt); return (xz[0], xz[1] - Z0 + 8)
    def Dd(tt): xz = sim.def_xz(tt); return (xz[0], xz[1] - Z0 + 8)
    tt = max(-2.2, min(tau, 1.2))
    K.drawn_line(d, [P(*A(-2.2 + i * 0.05)) for i in range(int((tt + 2.2) / 0.05) + 1)], 1.0, col=WHITE, w=8) if tt > -2.15 else None
    a = A(tt); dd = Dd(tt)
    fallen = tau > 0.7
    def dot(p, col, lbl, x_=False):
        q = P(*p); d.ellipse([q[0] - 26, q[1] - 26, q[0] + 26, q[1] + 26], fill=col, outline=(14, 17, 22), width=5)
        if x_: d.line([q[0] - 16, q[1] - 16, q[0] + 16, q[1] + 16], fill=(14, 17, 22), width=6); d.line([q[0] - 16, q[1] + 16, q[0] + 16, q[1] - 16], fill=(14, 17, 22), width=6)
        KT.label(im, lbl, q[0], q[1] - 62, size=26, bg=(14, 17, 22), fg=WHITE, name="dot:" + lbl)
    kp = P(-0.8, 0.0); d.ellipse([kp[0] - 20, kp[1] - 20, kp[0] + 20, kp[1] + 20], fill=(40, 200, 120), outline=(14, 17, 22), width=4)
    KT.label(im, keeper, kp[0] - 10, kp[1] + 52, size=24, bg=(14, 17, 22), fg=WHITE, name="dot:k")
    dot(dd, dkit["shirt"], def_lbl, x_=fallen); dot(a, (246, 246, 248), att_lbl)
    k = t - finish_word_t
    if k > 0:                                           # the shot, low, into the far corner
        q0 = P(*a); q1 = P(0.2, -2.6 if a[1] > 0 else 2.6); K.drawn_line(d, [q0, q1], min(1, k / 0.4), col=YEL, w=10)
        if score and k > 0.4: KT.stamp(im, score, k - 0.4, x1 - 160, y1 - 70, size=70, bg=RED)
    KT.tifo(im, title, W / 2, 175, size=40, bg=WHITE, edge=RED, name="dtitle")
    KT.label(im, sub, 470, y1 + 60, size=26, bg=(14, 17, 22), fg=WHITE, name="dsub"); KT.stamp(im, minute, 1, x0 + 90, y0 + 70, size=54, bg=(14, 17, 22))
    if -0.05 < tau < 0.6: KT.stamp(im, "CHOP", (tau + 0.05) * 3, P(*a)[0], P(*a)[1] + 80, size=44, bg=YEL, fg=INK)
    illus(im)
@scene(S("L07") - 0.1, "konsa_diag")
def s_konsa(t, u, span):
    im = ground()
    diagram(im, t, wt("L08", "chop"), 0.8, "ARSENAL 2-4 REAL MADRID", "CHAMPIONS LEAGUE · 9 DEC 2026", "19'", "MBAPPÉ", "KONSA", "RAYA",
            wt("L08", "finishes"), score="3-1")
    return im
@scene(S("L09") - 0.1, "record")
def s_record(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    k = t - wt("L09", "seventy")
    n = int(round(78 * eout(min(1, max(0, k) / 1.4)))) if k > 0 else 0
    KT.big_text(im, str(n), 560, 470, 300, fg=RED, name="78"); KT.label(im, "CHAMPIONS LEAGUE GOALS", 560, 680, size=34, bg=(14, 17, 22), fg=WHITE)
    k2 = t - wt("L09", "Nobody")
    if k2 > 0: KT.tifo(im, "THE MOST BEFORE TURNING 28", 560, 800, size=40, bg=WHITE, edge=GREEN, s=KT.pop(k2))
    k3 = t - wt("L09", "Messi")
    bx = 1150
    for i, (nm, v, col, kk) in enumerate((("MBAPPÉ", 78, (246, 246, 248), k), ("MESSI", 77, (150, 160, 180), k3))):
        if kk > 0:
            y = 400 + i * 170; L = int(520 * v / 80 * eout(min(1, kk / 0.8)))
            d.rectangle([bx + 10, y + 10, bx + 10 + L, y + 110], fill=(14, 17, 22)); d.rectangle([bx, y, bx + L, y + 100], fill=col)
            d.text((bx + 20, y + 22), f"{nm} {v}", font=KT.AN(56), fill=INK); reg("label:bar" + nm, (bx, y, bx + 540, y + 110))
    K.source(im, "Source: Opta via The Analyst; Al Jazeera", x=SAFE[0], y=980)
    return im
@scene(S("L10") - 0.1, "subbed")
def s_subbed(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    bx0, by0, bx1, by1 = 560, 300, 1360, 760          # the fourth official's board
    d.rectangle([bx0 + 16, by0 + 16, bx1 + 16, by1 + 16], fill=(14, 17, 22)); d.rectangle([bx0, by0, bx1, by1], fill=(18, 20, 26), outline=(60, 64, 72), width=10)
    k = t - wt("L10", "Subbed")
    on = k > 0 and (int(k * 6) % 2 == 0 or k > 0.6)
    if on:
        d.polygon([(bx0 + 80, by0 + 110), (bx0 + 200, by0 + 110), (bx0 + 140, by0 + 200)], fill=(232, 40, 56)); d.text((bx0 + 240, by0 + 70), "KONSA", font=KT.AN(150), fill=(232, 40, 56))
        d.text((bx0 + 70, by0 + 260), "45'", font=KT.AN(120), fill=(255, 214, 40)); d.text((bx0 + 300, by0 + 280), "HALF-TIME", font=KT.AN(90), fill=(255, 214, 40))
    reg("label:board", (bx0, by0, bx1 + 16, by1 + 16)); return im
@scene(S("L11") - 0.1, "gvardiol_diag")
def s_gvardiol(t, u, span):
    im = ground()
    diagram(im, t, wt("L11", "chops"), 0.8, "REAL MADRID 3-1 MAN CITY", "CHAMPIONS LEAGUE · 19 FEB 2025", "33'", "MBAPPÉ", "GVARDIOL", "EDERSON",
            wt("L11", "buries"), score="GOAL", dkit=CITY)
    return im
@scene(S("L12") - 0.1, "tally")
def s_tally(t, u, span):
    im = ground()
    k0 = t - wt("L12", "hat")
    if k0 > 0: KT.stamp(im, "HAT-TRICK", k0, W / 2, 300, size=70, bg=RED)
    for i, (w, nth, big, small) in enumerate((("Two", 0, "2", "CL NIGHTS"), ("two", 1, "2", "PL DEFENDERS"), ("one", 0, "1", "MOVE"))):
        k = t - wt("L12", w, nth); x = 470 + i * 490
        if k > 0: KT.big_text(im, big, x, 560, 200, fg=ink() if i < 2 else YEL, name="n" + str(i)); KT.tifo(im, small, x, 740, size=40, bg=WHITE, edge=GREEN, s=KT.pop(k))
    k = t - wt("L12", "how")
    if k > 0: KT.stamp(im, "SO HOW?", k, W / 2, 900, size=56, bg=(14, 17, 22))
    return im

# ---------------------------------------------------------------- THE MOVE (3D, slowed right down)
T_PLANT = wt("L15", "standing")
@scene(S("L13") - 0.1, "slowmo_side", three_d=True)
def s_slow1(t, u, span):
    tau = min(-0.25, slow(t, E("L14") + 0.6, 0.5))
    im = draw3d(side_cam(CHOP, tau, back=6.5, ahead=2.0, foc=1600), CHOP, tau)
    KT.label(im, "SLOW MOTION", W - 260, 240, size=30, bg=(14, 17, 22), fg=WHITE)
    k = t - wt("L14", "shoulder")
    if k > 0: KT.tifo(im, "SHOULDER TO SHOULDER", 560, 320, size=46, bg=WHITE, edge=GREEN, s=KT.pop(k))
    k = t - wt("L14", "pushes")
    if k > 0: KT.tifo(im, "BALL PUSHED AHEAD", 560, 430, size=46, bg=YEL, fg=INK, edge=GREEN, s=KT.pop(k))
    illus(im); return im
@scene(S("L15") - 0.1, "feet", three_d=True)
def s_feet(t, u, span):
    # low, close to the feet, from in front and to his right; the plant on "standing", the slice on "slices"
    t_sl = wt("L15", "slices")
    tau = slow(t, T_PLANT + 0.1, 0.16) if t < t_sl else 0.02 + (t - t_sl) * 0.12
    tau = min(tau, 0.36); a = CHOP.att_xz(0.0)
    cam = cam16([a[0] + 4.6, 1.15, a[1] + 3.8], [a[0] + 0.3, 0.45, a[1] - 0.2], foc=1550, cy=560)
    im = draw3d(cam, CHOP, tau); d = ImageDraw.Draw(im); J = CHOP.att(tau)
    k = t - T_PLANT
    if k > 0:
        p = cam.p(J["ankL"]); KT.tifo(im, "STANDING FOOT PAST THE BALL", 600, 300, size=42, bg=WHITE, edge=GREEN, s=KT.pop(k))
        K.arrow(d, (600, 350), (p[0], p[1] - 30), col=WHITE, w=8)
    k = t - wt("L15", "inside")
    if k > 0:
        p = cam.p(J["toeR"]); KT.tifo(im, "INSIDE OF THE OTHER FOOT", 1320, 300, size=42, bg=YEL, fg=INK, edge=GREEN, s=KT.pop(k))
        d = ImageDraw.Draw(im); K.arrow(d, (1320, 350), (p[0], p[1] - 30), col=YEL, w=8)
    k = t - wt("L15", "behind")
    if k > 0: KT.stamp(im, "BEHIND THE LEG", k, 1500, 560, size=52, bg=RED)
    illus(im); return im
@scene(S("L16") - 0.1, "top", three_d=True)
def s_top(t, u, span):
    tau = min(1.1, slow(t, S("L16") + 0.4, 0.45))
    cam = fixed_cam([-3.5, 10.5, 1.0], [3.0, 0.0, -1.8], foc=1500)
    im = draw3d(cam, CHOP, tau); d = ImageDraw.Draw(im)
    pb = path_pts(cam, lambda x: CHOP.ball(x)[[0, 2]], -0.6, max(-0.6, tau))
    pa = path_pts(cam, CHOP.att_xz, -0.6, max(-0.6, tau)); pd = path_pts(cam, CHOP.def_xz, -0.6, max(-0.6, tau))
    if len(pa) > 1: K.dotted(d, pa[0], pa[-1], col=WHITE) if False else d.line(pa, fill=WHITE, width=6)
    if len(pd) > 1: d.line(pd, fill=(232, 40, 56), width=6)
    if len(pb) > 1: d.line(pb, fill=YEL, width=6)
    k = t - wt("L16", "ball")
    if k > 0: KT.label(im, "THE BALL: ONE TOUCH, NEW DIRECTION", 640, 260, size=34, bg=YEL, fg=INK)
    k = t - wt("L17", "defender")
    if k > 0: KT.tifo(im, "DEFENDER: STILL GOING THE OLD WAY", 1180, 880, size=40, bg=RED, fg=WHITE, edge=(14, 17, 22), s=KT.pop(k))
    illus(im); return im

# ---------------------------------------------------------------- THE SPEED TRAP
@scene(S("L18") - 0.1, "knows", three_d=True)
def s_knows(t, u, span):
    tau = -0.35 + 0.25 * sstep(0, span, u)
    cam = side_cam(CHOP, tau, back=6.0, ahead=1.5, foc=1500); im = draw3d(cam, CHOP, tau)
    A = CHOP.att(tau); Dd = CHOP.dfd(tau); pa = cam.p(A["head"]); pd = cam.p(Dd["head"])
    k = t - wt("L18", "knows")
    if k > 0: KT.tifo(im, "KNOWS WHEN", pa[0] - 120, pa[1] - 140, size=42, bg=GREEN, fg=WHITE, edge=(14, 17, 22), s=KT.pop(k))
    k = t - wt("L18", "find")
    if k > 0: KT.tifo(im, "HAS TO FIND OUT", pd[0] + 160, pd[1] - 240, size=42, bg=RED, fg=WHITE, edge=(14, 17, 22), s=KT.pop(k))
    illus(im); return im
@scene(S("L19") - 0.1, "brake", three_d=True)
def s_brake(t, u, span):
    t0 = wt("L20", "one"); tau = min(1.0, slow(t, t0, 0.35))
    im = draw3d(side_cam(CHOP, tau, back=8.0, ahead=2.5), CHOP, tau); speed_bars(im, CHOP, tau)
    k = t - wt("L19", "keeps")
    if k > 0 and t < S("L20"): KT.tifo(im, "BRAKING ≠ STOPPING", 1300, 300, size=46, bg=WHITE, edge=RED, s=KT.pop(k))
    k = t - wt("L20", "step")
    if k > 0: KT.stamp(im, "ONE STEP", k, 1300, 300, size=60, bg=YEL, fg=INK)
    k = t - wt("L20", "gone")
    if k > 0: KT.stamp(im, "GONE", k, 1300, 420, size=60, bg=GREEN)
    illus(im); return im
@scene(S("L21") - 0.1, "slip", three_d=True)
def s_slip(t, u, span):
    t0 = wt("L21", "turn"); tau = min(1.45, 0.25 + max(0, t - t0) * 0.32)
    d_ = CHOP.def_xz(tau)
    cam = cam16([d_[0] + 1.5, 1.6, d_[1] + 6.5], [d_[0] + 0.4, 0.6, d_[1]], foc=1500)
    im = draw3d(cam, CHOP, tau)
    k = t - wt("L21", "feet")
    if k > 0: KT.stamp(im, "FEET GO", k, 1400, 320, size=64, bg=RED)
    k = t - wt("L21", "floor")
    if k > 0: KT.stamp(im, "ON THE FLOOR", k, 1400, 450, size=50, bg=(14, 17, 22))
    KT.label(im, "OUR READING", W - 220, 1000, size=24, bg=(14, 17, 22), fg=WHITE)
    illus(im); return im
@scene(S("L22") - 0.1, "more_speed")
def s_more(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    rows = (("faster", "JOGGING NEXT TO HIM", 0.35, GREEN), ("more", "SPRINTING NEXT TO HIM", 1.0, RED))
    for i, (w, lbl, f, col) in enumerate(rows):
        k = t - wt("L22", w); y = 380 + i * 230
        KT.label(im, lbl, 560, y, size=40, bg=(14, 17, 22), fg=WHITE, name="r" + str(i))
        if k > 0:
            L = int(820 * f * eout(min(1, k / 0.7))); d = ImageDraw.Draw(im)
            d.rectangle([960 + 10, y - 50 + 10, 960 + L + 10, y + 50 + 10], fill=(14, 17, 22)); d.rectangle([960, y - 50, 960 + L, y + 50], fill=col)
            reg("label:sbar" + str(i), (960, y - 50, 1790, y + 60))
    KT.tifo(im, "SPEED YOU HAVE TO GET RID OF", W / 2, 240, size=44, bg=WHITE, edge=RED)
    k = t - wt("L22", "rid")
    if k > 0: KT.stamp(im, "THE FASTER, THE HARDER YOU FALL", k, W / 2, 790, size=46, bg=RED)
    return im

# ---------------------------------------------------------------- RONALDO (the star comparison)
@scene(S("L23") - 0.1, "not_his")
def s_nothis(t, u, span):
    im = ground(); put_cut(im, "mb", 820, 1480, H - 40, T=t)
    KT.big_text(im, "THE MBAPPÉ", 640, 460, 120, fg=ink(), name="m1"); KT.big_text(im, "CHOP", 640, 640, 190, fg=YEL, name="m2")
    k = t - wt("L23", "isn't")
    if k > 0:
        d = ImageDraw.Draw(im); KT.strike(d, (300, 380, 980, 540), min(1, k / 0.3), col=RED, w=18)
    return im
@scene(S("L24") - 0.1, "reveal")
def s_reveal(t, u, span):
    im = ground(); k = t - wt("L24", "Ronaldo")
    if k < 0:
        sil = K.silhouette(cut("cr", 860, mono=False)); qx, qy, g = K.fit_q(sil, margin=14, top=260)
        S_ = sil.copy(); S_.alpha_composite(g, (int(qx), int(qy))); im.alpha_composite(S_, (int(1450 - S_.width / 2), int(H - 30 - S_.height)))
        reg("cut:sil", (1450 - S_.width / 2, H - 30 - S_.height, 1450 + S_.width / 2, H - 30))
    else: put_cut(im, "cr", 860, 1450, H - 30, T=t)
    KT.label(im, "COACHES CALL IT", 640, 330, size=36, bg=(14, 17, 22), fg=WHITE)
    if k > 0: KT.big_text(im, "THE RONALDO", 640, 500, 120, fg=ink(), name="r1"); KT.big_text(im, "CHOP", 640, 680, 190, fg=YEL, name="r2")
    return im
T_ROME = wt("L25", "chops")
@scene(S("L25") - 0.1, "rome3d", three_d=True)
def s_rome(t, u, span):
    tau = min(1.3, slow(t, T_ROME + 0.1, 1.0 if t < T_ROME + 0.1 else 0.45))
    im = draw3d(side_cam(CHOP, tau, back=8.0, ahead=2.5), CHOP, tau, akit=CR, dkit=ROMA, aname="cr")
    KT.tifo(im, "ROMA 0-2 REAL MADRID", 560, 260, size=42, bg=WHITE, edge=(200, 146, 36))
    KT.label(im, "CHAMPIONS LEAGUE · 17 FEB 2016 · 57'", 560, 350, size=28, bg=(14, 17, 22), fg=WHITE)
    k = t - wt("L25", "smashes")
    if k > 0: KT.stamp(im, "TOP CORNER", k, 1400, 300, size=56, bg=RED)
    illus(im); return im
@scene(S("L26") - 0.1, "split", three_d=True)
def s_split(t, u, span):
    tau = -0.45 + 1.3 * sstep(0.1, span - 0.3, u)
    out = Image.new("RGBA", (W, H))
    for i, (kit, name, lbl) in enumerate(((CR, "cr", "RONALDO · 2016"), (MB, "mb", "MBAPPÉ · 2026"))):
        im = draw3d(side_cam(CHOP, tau, back=7.0, ahead=2.0, foc=1500), CHOP, tau, akit=kit, dkit=ROMA if i == 0 else DF, aname=name)
        half = im.crop((W // 4, 0, W // 4 + W // 2, H)); out.alpha_composite(half, (i * W // 2, 0))
        KT.label(out, lbl, i * W // 2 + W // 4, 250, size=34, bg=(14, 17, 22), fg=WHITE)
    d = ImageDraw.Draw(out); d.rectangle([W // 2 - 6, 0, W // 2 + 6, H], fill=(14, 17, 22))
    for j, (w, txt) in enumerate((("run", "SAME RUN"), ("chop", "SAME CHOP"), ("badge", "SAME BADGE"))):
        k = t - wt("L26", w)
        if k > 0: KT.stamp(out, txt, k, W / 2, 520 + j * 95, size=44, bg=YEL if j < 2 else RED, fg=INK if j < 2 else WHITE)
    illus(out); return out
@scene(S("L27") - 0.1, "idol")
def s_idol(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    # a plain drawn wall with the photo pinned up (our drawing; the photo itself is unchanged)
    d.rectangle([260, 240, 1000, 960], fill=(230, 222, 204)); d.rectangle([260, 240, 1000, 960], outline=(14, 17, 22), width=8)
    L = cut("cr", 560, mono=True); px, py = 630 - L.width / 2, 300
    d.rectangle([px - 10 + 14, py - 10 + 14, px + L.width + 10 + 14, py + 560 + 50], fill=(14, 17, 22)); d.rectangle([px - 10, py - 10, px + L.width + 10, py + 600], fill=(250, 248, 240))
    crop = L.crop((0, 0, L.width, min(L.height, 600))); im.alpha_composite(crop, (int(px), int(py)))
    d.ellipse([620, 268, 640, 288], fill=RED)
    credit(im, CREDIT["cr"], 990, 920, "r")
    k = t - wt("L27", "idol")
    if k > 0:
        KT.tifo(im, "“MY OTHER BIG IDOL”", 1400, 420, size=50, bg=WHITE, edge=(200, 146, 36), s=KT.pop(k))
        KT.label(im, "KYLIAN MBAPPÉ, VIA FOURFOURTWO", 1400, 520, size=26, bg=(14, 17, 22), fg=WHITE)
    k = t - wt("L27", "posters")
    if k > 0: KT.label(im, "ON HIS BEDROOM WALL AS A KID", 1400, 300, size=32, bg=(14, 17, 22), fg=WHITE)
    reg("label:wall", (260, 240, 1014, 974)); return im
@scene(S("L28") - 0.1, "streak")
def s_streak(t, u, span):
    im = ground(); d = ImageDraw.Draw(im)
    k0 = t - wt("L28", "eighth")
    for i in range(8):
        x = 360 + i * 170; on = k0 > i * 0.12
        d.ellipse([x - 60 + 8, 400 - 60 + 8, x + 60 + 8, 400 + 60 + 8], fill=(14, 17, 22))
        d.ellipse([x - 60, 400 - 60, x + 60, 400 + 60], fill=YEL if on else (90, 70, 30))
        if on: d.text((x, 400), str(i + 1), font=KT.AN(70), fill=INK, anchor="mm")
    reg("label:balls", (300, 340, 1630, 468))
    KT.tifo(im, "UCL GAMES IN A ROW WITH A GOAL, FOR MADRID", W / 2, 560, size=40, bg=WHITE, edge=(200, 146, 36))
    k = t - wt("L28", "Ronaldo")
    if k > 0:
        put_cut(im, "cr", 420, 1300, H - 40, T=t, cred=True)
        KT.stamp(im, "ONLY OTHER: RONALDO", k, 700, 820, size=52, bg=RED)
    K.source(im, "Source: Opta via The Analyst", x=SAFE[0], y=980)
    return im

# ---------------------------------------------------------------- THE TWIST
@scene(S("L29") - 0.1, "stop_it", three_d=True)
def s_stopit(t, u, span):
    tau = -1.3 + 0.9 * u / span
    im = draw3d(side_cam(CHOP, tau, back=7.0, ahead=2.0), CHOP, tau)
    k = t - S("L29")
    KT.tifo(im, "HOW DO YOU STOP IT?", W / 2, 280, size=52, bg=WHITE, edge=GREEN, s=KT.pop(k))
    for j, (w, txt) in enumerate((("stay", "STAY WITH HIM"), ("Match", "MATCH HIS SPEED"))):
        k = t - wt("L30", w)
        if k > 0: KT.stamp(im, txt, k, 560 + j * 800, 420, size=46, bg=GREEN)
    illus(im); return im
@scene(S("L31") - 0.1, "trap", three_d=True)
def s_trap(t, u, span):
    t0 = wt("L31", "chops"); tau = min(1.45, slow(t, t0, 1.0 if t < t0 else 0.5))
    im = draw3d(side_cam(CHOP, tau, back=8.0, ahead=2.5), CHOP, tau)
    k = t - wt("L31", "trap")
    if k > 0: KT.stamp(im, "THE TRAP", k, 1400, 300, size=70, bg=RED)
    illus(im); return im
@scene(S("L32") - 0.1, "yard", three_d=True)
def s_yard(t, u, span):
    t0 = wt("L32", "yard") + 0.4; tau = min(1.3, slow(t, t0, 0.6))
    im = draw3d(side_cam(STAY, tau, back=8.5, ahead=2.0), STAY, tau)
    k = t - wt("L32", "yard")
    if k > 0: KT.tifo(im, "A YARD OFF", 520, 300, size=48, bg=WHITE, edge=GREEN, s=KT.pop(k))
    k = t - wt("L32", "turn")
    if k > 0: KT.tifo(im, "READY TO TURN", 520, 410, size=48, bg=YEL, fg=INK, edge=GREEN, s=KT.pop(k))
    KT.label(im, "OUR READING", W - 220, 1000, size=24, bg=(14, 17, 22), fg=WHITE)
    illus(im); return im
@scene(S("L33") - 0.1, "scared")
def s_scared(t, u, span):
    im = ground()
    KT.big_text(im, "LOOKS SCARED.", W / 2, 420, 150, fg=ink(), name="s1")
    k = t - wt("L33", "actually")
    if k > 0: KT.big_text(im, "STAYS STANDING.", W / 2, 640, 150, fg=YEL, name="s2")
    return im
@scene(S("L34") - 0.1, "kept_up", three_d=True)
def s_kept(t, u, span):
    cam = fixed_cam([-1.0, 1.6, 5.5], [5.5, 0.3, -1.4], foc=1500)
    im = draw3d(cam, CHOP, 1.45); im = K.zoom(im, 1.06 - 0.04 * u / span, W * 0.6, H * 0.6)
    k = t - wt("L34", "kept")
    if k > 0: KT.stamp(im, "HE KEPT UP", k, W / 2, 300, size=64, bg=(14, 17, 22))
    k = t - wt("L34", "problem")
    if k > 0: KT.stamp(im, "THAT WAS THE PROBLEM", k, W / 2, 430, size=56, bg=RED)
    illus(im); return im
@scene(S("L35") - 0.1, "end", nobar=False)
def s_end(t, u, span):
    im = ground(); put_cut(im, "mb", 760, 520, H - 40, T=t)
    k = t - wt("L35", "subscribe")
    if k > 0: KT.stamp(im, "SUBSCRIBE", k, 520, 280, size=64, bg=RED)
    d = ImageDraw.Draw(im); d.rectangle([1150, 300, 1820, 800], outline=(14, 17, 22), width=6)
    KT.label(im, "NEXT VIDEO", 1485, 550, size=36, bg=(14, 17, 22), fg=WHITE)
    return im

SC.sort(key=lambda s: s["start"]); SB = [s["start"] for s in SC]
def scene_idx(T): return max(i for i in range(len(SC)) if T >= SC[i]["start"] or i == 0)
def scene_end(i): return SC[i + 1]["start"] if i + 1 < len(SC) else TOTAL

# ================================================================== the bar, the captions, the chapter cards
_LOGO = {}
def top_bar(im, T):
    ch = chapter_at(T)
    if "logo" not in _LOGO:
        Lg = Image.new("RGBA", (520, 150), (0, 0, 0, 0)); brand_big(Lg, x1=470, y=24, icon=70, size=40)
        Sh = Image.new("RGBA", Lg.size, (14, 17, 22, 0)); Sh.putalpha(Lg.getchannel("A").point(lambda a: 255 if a > 60 else 0))
        B = Image.new("RGBA", Lg.size, (0, 0, 0, 0)); B.alpha_composite(Sh, (4, 4)); B.alpha_composite(Lg); _LOGO["logo"] = B
        _LOGO["icon"] = K.outline(pad(sized(KT.mono_cut(K.trim(Image.open(CUTS["mb"]).convert("RGBA"))), 54)), 4)
    im.alpha_composite(_LOGO["logo"], (0, 0)); d = ImageDraw.Draw(im)
    x0, x1, y = 520, W - 90, 66
    d.rounded_rectangle([x0 - 4, y - 14, x1 + 4, y + 14], 14, fill=(20, 24, 34), outline=(255, 190, 30), width=2)
    def X(t): return x0 + (x1 - x0) * min(1, max(0, t / TOTAL))
    xc = X(T)
    if xc - x0 > 4: d.rounded_rectangle([x0, y - 10, xc, y + 10], 10, fill=GREEN)
    for i, (n, c0) in enumerate(CHAPTERS):
        x = X(c0) if i else x0 + 6; nx = X(CH_T[i + 1]) if i + 1 < len(CH_T) else x1; mid = (x + nx) / 2
        if i < ch: d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=(255, 205, 60), outline=(60, 22, 0), width=2)
        elif i == ch: d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=WHITE, outline=(255, 190, 30), width=5)
        else: d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(70, 78, 96))
        on = i == ch; f = PX(22 if on else 17); w = d.textlength(n, font=f)
        while w > (nx - x) - 4 and f.size > 11: f = PX(f.size - 1); w = d.textlength(n, font=f)
        if on:
            d.rounded_rectangle([mid - w / 2 - 14, y + 20, mid + w / 2 + 14, y + 58], 10, fill=(255, 196, 40)); d.text((mid - w / 2, y + 22), n, font=f, fill=(20, 12, 0))
        else: d.text((mid - w / 2, y + 24), n, font=f, fill=(255, 220, 140) if i < ch else (190, 196, 210), stroke_width=3, stroke_fill=(14, 17, 22))
    paste_at(im, _LOGO["icon"], 1.0, min(max(xc, x0 + 28), x1 - 40), y - 4)
    reg("bar", (40, 20, x1 + 6, y + 62))

SUBS = [(("seventy-eighth",), "78th"), (("twenty-eight.",), "28."), (("seventy-seven.",), "77."), (("nineteen",), "19"), (("three-one.",), "3-1."),
        (("thirty-three",), "33"), (("twenty", "twenty-five."), "2025."), (("twenty", "twenty-five,"), "2025,"), (("twenty-sixteen.",), "2016."),
        (("eighth",), "8th"), (("ninth",), "9th"), (("Nineteen",), "19")]
CAP_SIZE, CAP_W, CAP_Y = 46, 1440, (904, 966)
def _cap_words(k):
    ws = LB[k]["words"]; out = []; j = 0
    while j < len(ws):
        hit = None
        for pat, rep in SUBS:
            n = len(pat); seg = tuple(x[0] for x in ws[j:j + n])
            if tuple(s.lower() for s in seg) == tuple(p.lower() for p in pat): hit = (n, rep); break
        if hit: out.append((hit[1], S(k) + ws[j][1])); j += hit[0]
        else: out.append((ws[j][0], S(k) + ws[j][1])); j += 1
    return out
_CAPB = {}
def cap_blocks(k):
    if k in _CAPB: return _CAPB[k]
    m = ImageDraw.Draw(Image.new("L", (1, 1))); f = PX(CAP_SIZE); lines, cur = [], []
    for wd, t in _cap_words(k):
        trial = " ".join(x for x, _ in cur + [(wd, t)])
        if cur and m.textlength(trial, font=f) > CAP_W: lines.append(cur); cur = []
        cur.append((wd, t))
        if wd[-1] in ".?!": lines.append(cur); cur = []
    if cur: lines.append(cur)
    blocks, b = [], []
    for ln in lines:
        b.append(ln)
        if len(b) == 2 or ln[-1][0][-1] in ".?!": blocks.append(b); b = []
    if b: blocks.append(b)
    _CAPB[k] = blocks; return blocks
def line_at(T):
    k = None
    for r in LINES:
        if T >= r["start"] - 0.05: k = r["key"]
    return k
def caption(im, T):
    k = line_at(T)
    if k is None or T > E(k) + 0.4: return
    blocks = cap_blocks(k); flat = [(bi, li, wi) for bi, b in enumerate(blocks) for li, ln in enumerate(b) for wi in range(len(ln))]
    cur = max([x for x in flat if blocks[x[0]][x[1]][x[2]][1] <= T + 0.03] or [flat[0]])
    blk = blocks[cur[0]]; d = ImageDraw.Draw(im); f = PX(CAP_SIZE); spoken = T <= E(k) + 0.05
    ys = CAP_Y if len(blk) == 2 else CAP_Y[1:]
    for li, ln in enumerate(blk):
        txt = " ".join(x for x, _ in ln); w_ = d.textlength(txt, font=f); x = W / 2 - w_ / 2; y = ys[li]
        d.rectangle([x - 22 + 8, y - 6 + 8, x + w_ + 22 + 8, y + 60 + 8], fill=(14, 17, 22)); d.rectangle([x - 22, y - 6, x + w_ + 22, y + 60], fill=KT.CREAM)
        reg(f"caption:{li}", (x - 22, y - 6, x + w_ + 22, y + 60))
        for wi, (wd, t) in enumerate(ln):
            on = spoken and cur[1] == li and cur[2] == wi
            d.text((x, y - 2), wd, font=f, fill=(20, 150, 70) if on else INK); x += d.textlength(wd + " ", font=f)

CARD = {}
for n, (nm, c0) in enumerate(CHAPTERS):
    if n: CARD[n] = (c0 - 0.05, c0 + 1.35, nm)
def chapter_card(im, T):
    """The chapter card: the chapter's flat colour, its name huge, PART n above. In and out on the same dissolve."""
    for n, (a, b, nm) in CARD.items():
        if a <= T < b:
            q = min(1, (T - a) / TR, (b - T) / TR)
            G = KT.tifo_ground(KT.PALC[n]); ink_ = KT.NAVY if KT.is_light(KT.PALC[n]) else KT.CREAM
            KT.big_text(G, nm, W / 2, 560, 200, fg=ink_, name="card"); L = KT.block("THE ANSWER" if n == len(CHAPTERS) - 1 else f"PART {n}", PX(46), (14, 17, 22), WHITE, edge=(255, 190, 30))
            G.alpha_composite(L, (int(W / 2 - L.width / 2), 320))
            return (Image.blend(im, G, q) if q < 1 else G), (T > b - 0.2)
    return im, True

# ================================================================== a frame
TR = 0.3                                            # the ONE transition: a 0.3 s dissolve
def scene_pic(i, T):
    KT.NOW[0] = T; s = SC[i]; im = s["fn"](T, T - s["start"], scene_end(i) - s["start"]).convert("RGBA")
    return im
def frame(T):
    BOX.clear(); i = scene_idx(T)
    if i + 1 < len(SC) and T > SC[i + 1]["start"] - TR:
        q = (T - (SC[i + 1]["start"] - TR)) / TR; A = scene_pic(i, T); B = scene_pic(i + 1, T); im = Image.blend(A, B, sstep(0, 1, q))
    else: im = scene_pic(i, T)
    im, card = chapter_card(im, T)          # card = False while a chapter card covers the frame
    top_bar(im, T)
    if card: caption(im, T)                         # captions on every line, held back only while a chapter card fills the screen
    return im.convert("RGB")

# ================================================================== render: each chapter is its own cached section
def _sect_hash(a, b):
    src = b"".join(open(os.path.join(HERE, f), "rb").read() for f in ("build.py", "chop3d.py"))
    tj = json.dumps([r for r in LINES if r["start"] < b + 1 and r["start"] + r["dur"] > a - 1]).encode()
    return hashlib.md5(src + tj + f"{a:.3f}-{b:.3f}-{TOTAL}".encode()).hexdigest()[:10]
def _render_range(job):
    n0, n1, out = job
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for fi in range(n0, n1): p.stdin.write(frame(fi / FPS).tobytes())
    p.stdin.close(); p.wait(); return out
def picture(procs=4):
    os.makedirs(REC + "/sections", exist_ok=True); NF = int(round(TOTAL * FPS))
    bounds = [int(round(c * FPS)) for c in CH_T] + [NF]; jobs = []
    for n in range(len(CHAPTERS)):
        a, b = bounds[n], bounds[n + 1]
        # split long chapters in two so 4 workers stay busy; each piece is cached on its own
        cuts_ = [a, (a + b) // 2, b] if b - a > 900 else [a, b]
        for x, y in zip(cuts_, cuts_[1:]):
            out = f"{REC}/sections/s{n}_{x:05d}-{_sect_hash(x / FPS, y / FPS)}.mp4"
            if not os.path.exists(out): jobs.append((x, y, out))
            else: print("cached", os.path.basename(out))
        globals().setdefault("_ALL", []).extend(f"{REC}/sections/s{n}_{x:05d}-{_sect_hash(x / FPS, y / FPS)}.mp4" for x, y in zip(cuts_, cuts_[1:]))
    if jobs:
        print(f"rendering {len(jobs)} sections, {sum(j[1] - j[0] for j in jobs)} frames")
        with Pool(procs) as pool:
            for o in pool.imap_unordered(_render_range, jobs): print("  done", os.path.basename(o), flush=True)
    lst = REC + "/sections/list.txt"; open(lst, "w").write("".join(f"file '{p}'\n" for p in _ALL))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", REC + "/picture.mp4"], check=True)
    keep = set(_ALL)
    for f in os.listdir(REC + "/sections"):
        if f.endswith(".mp4") and REC + "/sections/" + f not in keep: os.remove(REC + "/sections/" + f)
    print(REC + "/picture.mp4")

def listing():
    bad = 0
    for i, s in enumerate(SC):
        L = scene_end(i) - s["start"]; flag = "  <-- UNDER 1.2 s" if L < 1.2 else ""; bad += L < 1.2
        print(f"{s['start']:7.2f}  {L:5.2f} s  {s['name']}{flag}")
    for n, (a, b, nm) in CARD.items(): print(f"card {nm}: {a:.2f}-{b:.2f}")
    print(f"{len(SC)} scenes, total {TOTAL:.1f} s, {bad} under 1.2 s")

if __name__ == "__main__":
    os.makedirs(SCR, exist_ok=True)
    if "--list" in ARGS: listing()
    if "--still" in ARGS:
        for a in ARGS[ARGS.index("--still") + 1:]:
            try: t = float(a)
            except ValueError: break
            frame(t).save(f"{SCR}/still_{t:06.2f}.jpg", quality=88); print(f"{SCR}/still_{t:06.2f}.jpg")
    if "--picture" in ARGS: picture(int(arg("--procs", "4")))
