#!/usr/bin/env python3
# VERSUS MATCH: the ring plays the game (Harry, 19 Dec 2026: "an arsenal vs united versus variant of the last one to win with a
# results version" -> picked "Ring plays the match": both badges in the ring with a 0-90' clock; every time one escapes it is a
# goal, both come back for a kick-off, the final score is our predicted result).
# Same ring physics as engine.py / versus.py (two balls, gravity, the spinning gap); a narrower gap so goals are rare enough.
#   python3 versus_match.py --cfg versus/<id>.json [--scan] [--still 1 10 30] [--cover]
#   -> .recordings/last-to-win/versus/<id>/<id>.mp4 + cover.jpg
import os, sys, json, math, random, subprocess, shutil
_cfg = sys.argv[sys.argv.index("--cfg") + 1]
CFG = json.load(open(_cfg))
os.environ["LTW_N"] = "2"; os.environ["GAP"] = str(CFG.get("gap", 22)); os.environ["BR"] = str(CFG.get("br", 110))
_argv = sys.argv; sys.argv = [sys.argv[0]]
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from multiprocessing import Pool
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import engine as E
sys.argv = _argv
REPO = E.REPO; W, H, FPS, SIM = 1080, 1920, 30, E.SIM
ID = CFG["id"]; WK = f"{REPO}/.recordings/last-to-win/versus/{ID}"; FR = WK + "/frames"; os.makedirs(WK, exist_ok=True)
TH = E.THEMES[CFG.get("theme", "premier-league")]; T3 = lambda k: tuple(TH[k])
POS, NEG, ACC, MID, DARK, GLOW = T3("pos"), T3("neg"), T3("acc"), T3("mid"), T3("dark"), T3("glow")
WHITE = (255, 255, 255); PX = E.PX
TEAMS = [(t["name"], E._pic(t), t.get("kind", "badge"), t.get("short", t["name"])) for t in CFG["teams"]]
PLAY = CFG.get("play", 30.0)            # seconds of ring play for 90 minutes
HALF = PLAY / 2
NETD = 0.45                              # how deep the ball goes into the net (badge radii past the ring)
GOALD = 1.05                             # how deep the goal frame is drawn (badge radii)

# ------------------------------------------------------------------ the match sim: an escape is a goal, then a kick-off
def kickoff(rng):
    P = np.array([[E.CX - 150, E.CY - 40], [E.CX + 150, E.CY - 40]], float) + np.array([[rng.uniform(-6, 6) for _ in range(2)] for _ in range(2)])
    V = np.array([[rng.uniform(-380, 380), rng.uniform(-450, 180)] for _ in range(2)])
    return P, V

HITPTS = []                                   # (sim time, x, y, strength) of every wall hit in the last simulate()
def simulate(seed):
    HITPTS.clear()
    rng = random.Random(seed); BR = E.BR; R = E.R; LINE = E.LINE; gw = math.radians(E.GAP); dt = 1.0 / SIM
    P, V = kickoff(rng); ang0 = rng.uniform(0, 2 * math.pi)
    t = 0.0; step = 0; frames, events, goals = [], [], []
    st = np.zeros(2, int)                 # 0 in play, 2 escaping
    reset_at = None; half_done = False
    while t < PLAY:
        gap_ang = ang0 + E.OMEGA * t
        if reset_at is not None and t >= reset_at:
            P, V = kickoff(rng); st[:] = 0; reset_at = None
        if not half_done and t >= HALF and reset_at is None:
            P, V = kickoff(rng); st[:] = 0; half_done = True; events.append((t, "ht", -1, 1.0))
        if reset_at is None: V[:, 1] += E.GRAV * dt
        else: V[st == 0] = 0                                  # play stops while the goal goes in
        for i in np.where(st == 2)[0]: V[i] *= math.exp(-11 * dt)   # the net catches the ball
        P += V * dt
        dx = P[:, 0] - E.CX; dy = P[:, 1] - E.CY; dist = np.hypot(dx, dy) + 1e-9
        for i in np.where(st == 2)[0]:                        # the back of the net
            if dist[i] > R + NETD * BR: P[i] = (E.CX + dx[i] / dist[i] * (R + NETD * BR), E.CY + dy[i] / dist[i] * (R + NETD * BR)); V[i] *= 0.2
        dx = P[:, 0] - E.CX; dy = P[:, 1] - E.CY; dist = np.hypot(dx, dy) + 1e-9
        for i in range(2):
            if abs(dist[i] - R) >= BR + LINE / 2 + 2: continue
            a = math.atan2(dy[i], dx[i]); da = (a - gap_ang + math.pi) % (2 * math.pi) - math.pi
            qa = a if abs(da) >= gw / 2 else gap_ang + math.copysign(gw / 2, da)
            qx, qy = E.CX + R * math.cos(qa), E.CY + R * math.sin(qa)
            ex, ey = P[i, 0] - qx, P[i, 1] - qy; ed = math.hypot(ex, ey); lim0 = BR + LINE / 2
            if ed >= lim0: continue
            if ed < 1e-6: sg = 1 if dist[i] > R else -1; ex, ey, ed = sg * dx[i] / dist[i], sg * dy[i] / dist[i], 1.0
            ex, ey = ex / ed, ey / ed; wx, wy = -E.OMEGA * (qy - E.CY), E.OMEGA * (qx - E.CX)
            P[i] = (qx + ex * lim0, qy + ey * lim0); vn = (V[i, 0] - wx) * ex + (V[i, 1] - wy) * ey
            if vn < 0:
                e = E.WALL_E if st[i] == 0 else 0.4
                V[i, 0] -= (1 + e) * vn * ex; V[i, 1] -= (1 + e) * vn * ey
                if st[i] == 0: events.append((t, "post" if abs(da) < gw / 2 and -vn > 150 else "hoop", i, min(1.0, -vn / 1400))); HITPTS.append((t, qx, qy, min(1.0, -vn / 1400)))
        dx = P[:, 0] - E.CX; dy = P[:, 1] - E.CY; dist = np.hypot(dx, dy) + 1e-9
        if reset_at is None:
            for i in range(2):
                if st[i] == 0 and dist[i] > R:
                    st[i] = 2; goals.append((t, i)); events.append((t, "goal", i, 1.0)); reset_at = t + 0.75
                    if not half_done and t + 0.75 > HALF: reset_at = None   # the half-time kick-off resets them
                    break
        sp = np.hypot(V[:, 0], V[:, 1]) + 1e-9
        for i in range(2):
            if st[i] == 0:
                if sp[i] > E.VMAX: V[i] *= E.VMAX / sp[i]
                elif sp[i] < E.VMIN: V[i] *= E.VMIN / sp[i]
        if (st == 0).all():                                   # badge on badge
            ddx, ddy = P[1] - P[0]; dd = math.hypot(ddx, ddy)
            if 0 < dd < 2 * BR:
                nx, ny = ddx / dd, ddy / dd; ov = 2 * BR - dd; P[0] -= (nx * ov / 2, ny * ov / 2); P[1] += (nx * ov / 2, ny * ov / 2)
                rv = (V[1, 0] - V[0, 0]) * nx + (V[1, 1] - V[0, 1]) * ny
                if rv < 0: V[0] -= (-rv * nx, -rv * ny); V[1] += (-rv * nx, -rv * ny); events.append((t, "clack", 0, min(1.0, -rv / 1600)))
        if step % (SIM // FPS) == 0: frames.append((t, P.copy(), st.copy(), gap_ang, gw))
        t += dt; step += 1
    return frames, events, goals

def minute(tp): return max(1, min(90, math.ceil(tp / PLAY * 90)))

def score_ok(goals):
    """a good game: 3-5 goals, both teams score, nothing before 6', a goal after 75', no two goals within 2 minutes"""
    if not CFG.get("min_goals", 3) <= len(goals) <= 5: return False
    if len({i for _, i in goals}) < 2: return False
    ms = [minute(t) for t, _ in goals]
    if ms[0] < 6 or ms[0] > CFG.get("first_by", 90) or ms[-1] < CFG.get("last_after", 75): return False
    if any(b - a < 3 for a, b in zip(ms, ms[1:])): return False
    s = [sum(1 for _, i in goals if i == k) for k in (0, 1)]
    want = CFG.get("want")                                    # e.g. "home", "away", "draw" or omitted
    if want == "home" and s[0] <= s[1]: return False
    if want == "away" and s[1] <= s[0]: return False
    if want == "draw" and s[0] != s[1]: return False
    return True

# ------------------------------------------------------------------ timeline v2 (Harry 20 Dec: "make it more football looking, have a net for the goal,
# faster paced, have a better scoreboard"): play runs at SPD x real time; a goal = the ball flies into the net (real time),
# the net bulges, GOAL!; then kick-off. Half time and full time are cards.
SPD, INTRO, GOALP, NETT, HTP, FTC = 1.45, 0.4, 1.25, 0.75, 1.0, 4.2   # v4 (retention): no countdown, faster play, shorter stops
SEED = CFG.get("seed")
if "--count" in sys.argv:
    import collections; print(E.GAP, sorted(collections.Counter(len(simulate(s)[2]) for s in range(1, 61)).items())); sys.exit()
if "--scan" in sys.argv or SEED is None:
    found = []
    for s in range(1, CFG.get("scan_max", 400)):
        f_, ev_, g_ = simulate(s)
        if score_ok(g_): found.append((s, [(minute(t), TEAMS[i][3]) for t, i in g_]))
        if len(found) >= 12: break
    for s, g in found: print(s, g)
    if "--scan" in sys.argv: sys.exit()
    SEED = found[0][0]
F, EV, GOALS = simulate(SEED)
# a post hit only counts as a near miss when no goal follows within 0.6 s, and not two within 1.5 s
_keep, _last = [], -9.0
for e in EV:
    if e[1] == "post":
        if any(0 <= tg - e[0] < 0.6 for tg, _ in GOALS) or e[0] - _last < 1.5: e = (e[0], "hoop", e[2], e[3])
        else: _last = e[0]
    _keep.append(e)
EV = _keep
SEGS = []; T = INTRO; cur = 0.0
marks = sorted([(tg, "goal", i) for tg, i in GOALS] + [(HALF, "ht", -1)])
for tb, kind, i in marks:
    if tb > cur:
        d = (tb - cur) / SPD; SEGS.append(dict(k="play", T0=T, T1=T + d, s0=cur, s1=tb)); T += d
    if kind == "goal":
        SEGS.append(dict(k="goal", T0=T, T1=T + GOALP, tg=tb, i=i, m=minute(tb))); T += GOALP
        cur = tb + NETT if (tb > HALF or tb + NETT <= HALF) else HALF
    else:
        SEGS.append(dict(k="ht", T0=T, T1=T + HTP)); T += HTP; cur = max(cur, HALF)
if cur < PLAY: d = (PLAY - cur) / SPD; SEGS.append(dict(k="play", T0=T, T1=T + d, s0=cur, s1=PLAY)); T += d
T_FT = T; TOTAL = round(T_FT + FTC, 2)
GOAL_V = [(g["T0"], g["i"], g["m"]) for g in SEGS if g["k"] == "goal"]
HT_V = next(g["T0"] for g in SEGS if g["k"] == "ht")
def seg_at(T):
    for g in SEGS:
        if g["T0"] <= T < g["T1"]: return g
    return None
def fidx(st_): return max(0, min(len(F) - 1, int(round(st_ * FPS))))
def score_at(T): return [sum(1 for v, i, m in GOAL_V if v <= T and i == k) for k in (0, 1)]
def vt(st_):                                                     # video time of a sim time inside play (for the sound)
    for g in SEGS:
        if g["k"] == "play" and g["s0"] <= st_ < g["s1"]: return g["T0"] + (st_ - g["s0"]) / SPD
        if g["k"] == "goal" and g["tg"] <= st_ < g["tg"] + NETT: return g["T0"] + (st_ - g["tg"])
    return None

# ------------------------------------------------------------------ drawing
RCX, RCY, RR = 540, 1100, 400
SC = RR / E.R; BS = 2 * E.BR * SC
def to_screen(x, y): return RCX + (x - E.CX) * SC, RCY + (y - E.CY) * SC
COL = [tuple(t.get("color", c)) for t, c in zip(CFG["teams"], ([219, 0, 7], [20, 20, 24]))]
ACC2 = (255, 214, 64)
CODE = [t.get("code", t["name"][:3]) for t in CFG["teams"]]
BD = {}
def badge(i, size, grey=False):
    k = (i, int(size), grey)
    if k not in BD:
        b = E._badge(TEAMS[i][1], int(size), TEAMS[i][2])
        if grey: g = b.convert("LA").convert("RGBA"); g.putalpha(b.getchannel("A").point(lambda v: v * 110 // 255)); b = g
        BD[k] = b
    return BD[k]
def ease(u): u = max(0.0, min(1.0, u)); return 1 - (1 - u) ** 3
def put(im, b, x, y, glow=None):
    if glow:
        g = Image.new("RGBA", (W, H)); r_ = b.width * 0.62; ImageDraw.Draw(g).ellipse([x - r_, y - r_, x + r_, y + r_], fill=glow)
        im.alpha_composite(g.filter(ImageFilter.GaussianBlur(18)))
    im.alpha_composite(b, (int(x - b.width / 2), int(y - b.height / 2)))
def text(im, xy, s, size, fill, anchor="mm", maxw=900, stroke=0):
    f = E.fit(s, PX, size, maxw); sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).text((xy[0], xy[1] + 5), s, font=f, fill=(0, 0, 0, 170), anchor=anchor, stroke_width=stroke, stroke_fill=(0, 0, 0, 170))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5))); ImageDraw.Draw(im).text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=(10, 10, 14))

def background():
    """a floodlit pitch: a dark stadium band at the top, mown grass stripes, chalk lines; the ring is the centre circle"""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    band = ((yy - 470) // 115).astype(int) % 2
    g1, g2 = np.array([46, 140, 62], np.float32), np.array([38, 122, 53], np.float32)
    col = np.where(band[..., None] == 0, g1, g2)
    shade = 1 - 0.35 * np.clip(np.sqrt(((xx - 540) / 900) ** 2 + ((yy - 1100) / 1100) ** 2), 0, 1)
    col = col * shade[..., None]
    top = yy < 470
    st = np.array([14, 18, 30], np.float32) * (0.7 + 0.3 * (yy / 470))[..., None]
    col = np.where(top[..., None], st, col)
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o); rng = np.random.default_rng(4)
    for _ in range(900):                                                     # the crowd
        x, y = rng.uniform(0, W), rng.uniform(40, 455); c = rng.choice([0, 1, 2], p=[0.45, 0.35, 0.2])
        cc = [(200, 30, 40), (230, 230, 235), (40, 40, 60)][c]; r_ = rng.uniform(3, 6)
        od.ellipse([x - r_, y - r_, x + r_, y + r_], fill=cc + (int(rng.uniform(60, 130)),))
    for x in (120, 960):                                                      # floodlights
        od.ellipse([x - 70, 20, x + 70, 90], fill=(255, 250, 220, 120))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(1.2)))
    fl = Image.new("RGBA", (W, H)); fd = ImageDraw.Draw(fl)
    for x in (120, 960): fd.ellipse([x - 260, -120, x + 260, 260], fill=(255, 250, 220, 70))
    im.alpha_composite(fl.filter(ImageFilter.GaussianBlur(60)))
    ln = Image.new("RGBA", (W, H)); ld = ImageDraw.Draw(ln); L = (255, 255, 255, 175); lw = 7      # chalk lines
    ld.rectangle([30, 470, W - 30, H + 40], outline=L, width=lw)
    ld.line([(30, RCY), (W - 30, RCY)], fill=L, width=lw)
    ld.ellipse([RCX - 9, RCY - 9, RCX + 9, RCY + 9], fill=L)
    ld.rectangle([210, 1720, W - 210, H + 40], outline=L, width=lw)           # the penalty area at the bottom
    ld.rectangle([360, 470, W - 360, 560], outline=L, width=lw)               # the six-yard box at the top
    im.alpha_composite(ln)
    sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).rectangle([0, 455, W, 500], fill=(0, 0, 0, 90)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    return im
BG = background()

def ring(im, gap_ang, gw):
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay); ln = 12
    a0 = math.degrees(gap_ang + gw / 2); a1 = math.degrees(gap_ang - gw / 2) + 360
    d.arc([RCX - RR, RCY - RR, RCX + RR, RCY + RR], a0, a1, fill=(255, 255, 255, 240), width=ln)
    sh = Image.new("RGBA", (W, H)); sh.putalpha(lay.getchannel("A").filter(ImageFilter.GaussianBlur(6)).point(lambda v: v * 90 // 255))
    im.alpha_composite(sh, (0, 6)); im.alpha_composite(lay)

def net(im, gap_ang, gw, ball=None, bulge=0.0, front=True):
    """Harry 20 Dec: "the goal more 3d / less deep". A goal frame standing on the line: two posts going UP the screen, a crossbar,
    a short net bag behind (roof, back, two sides) with a back bar on the grass; the back of the net is pushed out by the ball."""
    a1, a2 = gap_ang - gw / 2, gap_ang + gw / 2
    P1 = np.array([RCX + RR * math.cos(a1), RCY + RR * math.sin(a1)]); P2 = np.array([RCX + RR * math.cos(a2), RCY + RR * math.sin(a2)])
    o = np.array([math.cos(gap_ang), math.sin(gap_ang)]); D = GOALD * E.BR * SC
    up = np.array([0.0, -1.0]) * np.linalg.norm(P2 - P1) * 0.3
    T1, T2 = P1 + up, P2 + up; B1, B2 = P1 + o * D, P2 + o * D; BT1, BT2 = B1 + up * 0.55, B2 + up * 0.55
    def push(p, w):
        if ball is None or bulge <= 0: return p
        k = math.exp(-(np.linalg.norm(p - ball) / (BS * 0.75)) ** 2) * w
        return p + o * bulge * 26 * k
    def quad(A, B, C, Dd, nu, nv, wback):
        pts = lambda u, v: push((A + (B - A) * u) * (1 - v) + (Dd + (C - Dd) * u) * v, wback(v))
        poly = [tuple(pts(u, 0)) for u in np.linspace(0, 1, 7)] + [tuple(pts(1, v)) for v in np.linspace(0, 1, 5)] + [tuple(pts(u, 1)) for u in np.linspace(1, 0, 7)] + [tuple(pts(0, v)) for v in np.linspace(1, 0, 5)]
        lines = [[tuple(pts(u, v)) for v in np.linspace(0, 1, 7)] for u in np.linspace(0, 1, nu)] + [[tuple(pts(u, v)) for u in np.linspace(0, 1, 9)] for v in np.linspace(0, 1, nv)]
        return poly, lines
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay)
    panels = [quad(T1, T2, BT2, BT1, 12, 4, lambda v: v),          # roof: crossbar -> back top
              quad(BT1, BT2, B2, B1, 12, 4, lambda v: 1.0),         # back
              quad(P1, T1, BT1, B1, 4, 4, lambda v: v),             # side 1
              quad(P2, T2, BT2, B2, 4, 4, lambda v: v)]             # side 2
    for poly, lines in panels:
        d.polygon(poly, fill=(235, 240, 250, 34))
        for ln_ in lines: d.line(ln_, fill=(255, 255, 255, 150), width=2)
    sh = Image.new("RGBA", (W, H)); sh.putalpha(lay.getchannel("A").filter(ImageFilter.GaussianBlur(5)).point(lambda v: v * 70 // 255))
    im.alpha_composite(sh, (0, 8)); im.alpha_composite(lay)
    fr = Image.new("RGBA", (W, H)); fd = ImageDraw.Draw(fr)                  # the frame: round white tubes with a shaded edge
    fd.line([tuple(B1), tuple(B2)], fill=(210, 214, 222, 255), width=6)
    for A_, B_ in ((P1, T1), (P2, T2), (T1, T2)):
        fd.line([tuple(A_ + (3, 3)), tuple(B_ + (3, 3))], fill=(120, 124, 135, 255), width=13)
        fd.line([tuple(A_), tuple(B_)], fill=(255, 255, 255, 255), width=12)
        fd.line([tuple(A_ - (2, 2)), tuple(B_ - (2, 2))], fill=(255, 255, 255, 255), width=4)
    for Q in (P1, P2, T1, T2): fd.ellipse([Q[0] - 7, Q[1] - 7, Q[0] + 7, Q[1] + 7], fill=(255, 255, 255, 255))
    sh2 = Image.new("RGBA", (W, H)); sh2.putalpha(fr.getchannel("A").filter(ImageFilter.GaussianBlur(5)).point(lambda v: v * 110 // 255))
    im.alpha_composite(sh2, (4, 10)); im.alpha_composite(fr)

def ballicon(d, x, y, r):
    d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255), outline=(20, 20, 20), width=2)
    d.regular_polygon((x, y, r * 0.42), 5, fill=(20, 20, 20))

def _grad(lay, box, c1, c2, radius=0, corners=None):
    x0, y0, x1, y1 = [int(round(v)) for v in box]; h_ = y1 - y0; w_ = x1 - x0
    g = np.linspace(0, 1, h_)[:, None, None]; arr = (np.array(c1, np.float32) * (1 - g) + np.array(c2, np.float32) * g) * np.ones((1, w_, 1))
    im_ = Image.fromarray(np.dstack([arr, np.full((h_, w_, 1), 255.0)]).astype(np.uint8), "RGBA")
    m = Image.new("L", (w_, h_), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w_ - 1, h_ - 1], radius, fill=255, corners=corners)
    lay.paste(im_, (x0, y0), m)

def _clock(c):
    if isinstance(c, str): return c
    mm = int(c); ss = int((c - mm) * 60); return f"{mm:02d}:{ss:02d}"

def scoreboard(im, T, clock, y0=305, scale=1.0, show_goals=True):
    """Harry 20 Dec: "make the scoreboard look like a real scoreboard" / "I don't like the background of the scoreboard, close though" /
    "the timer should be more visible". A broadcast bug on a deep navy plate: a big clock box (white mm:ss, red after 85', then HT / FT),
    solid team blocks with crest and code, a white score box; a match-progress line under it (0-90', a tick at half time)."""
    show_clock = clock is not None                                           # v5: the running clock lives on the pitch; the bug keeps HT / FT only
    if clock is None: clock = LAST_CLOCK[0]
    s = score_at(T); sc = scale; h_ = 88 * sc
    wc, wt, ws = (210 * sc if show_clock else 0), 290 * sc, 170 * sc; wtot = wc + 2 * wt + ws; x0 = 540 - wtot / 2; y1, y2 = y0 - h_ / 2, y0 + h_ / 2
    sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).rounded_rectangle([x0, y1 + 8, x0 + wtot, y2 + 8], 14 * sc, fill=(0, 0, 0, 140)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay)
    xc, xh, xs, xa = x0, x0 + wc, x0 + wc + wt, x0 + wc + wt + ws
    d.rounded_rectangle([x0 - 4, y1 - 4, x0 + wtot + 4, y2 + 4], 16 * sc, fill=(255, 255, 255, 235))          # a thin white frame
    d.rounded_rectangle([x0, y1, x0 + wtot, y2], 13 * sc, fill=(12, 18, 44, 255))                             # deep navy plate
    late = (not isinstance(clock, str)) and clock >= 85
    if show_clock: d.rounded_rectangle([xc, y1, xh, y2], 13 * sc, fill=(200, 16, 30, 255) if late else (12, 18, 44, 255), corners=(True, False, False, True))
    d.rounded_rectangle([xh, y1, xs, y2], 13 * sc, fill=COL[0] + (255,), corners=(not show_clock, False, False, not show_clock))
    if not show_clock: d.rectangle([xs - 20, y1, xs, y2], fill=COL[0] + (255,))
    d.rectangle([xs, y1, xa, y2], fill=(255, 255, 255, 255))
    d.rounded_rectangle([xa, y1, xa + wt, y2], 13 * sc, fill=COL[1] + (255,), corners=(False, True, True, False))
    d.rectangle([xa, y2 - 7 * sc, xa + wt - 12 * sc, y2], fill=(218, 41, 28, 255))
    d.line([(xh, y1), (xh, y2)], fill=(255, 255, 255, 90), width=2)
    im.alpha_composite(lay)
    live = not isinstance(clock, str)
    if show_clock:
        if live and not late: ImageDraw.Draw(im).ellipse([xc + 14 * sc, y0 - 7 * sc, xc + 28 * sc, y0 + 7 * sc], fill=(235, 40, 50))
        ImageDraw.Draw(im).text((xc + wc / 2 + (9 * sc if live and not late else 0), y0 + 1), _clock(clock), font=PX(int(50 * sc)), fill=WHITE, anchor="mm")
    cb = int(60 * sc)
    for k, xb in ((0, xh), (1, xa)):
        put(im, badge(k, cb), xb + 12 * sc + cb / 2, y0)
        ImageDraw.Draw(im).text((xb + 12 * sc + cb + (wt - cb - 12 * sc) / 2, y0 + 2), CODE[k], font=PX(int(50 * sc)), fill=WHITE, anchor="mm")
    f = PX(int(64 * sc)); dd = ImageDraw.Draw(im)
    dd.text((xs + ws * 0.27, y0 + 3), str(s[0]), font=f, fill=(12, 18, 44), anchor="mm"); dd.text((xs + ws * 0.73, y0 + 3), str(s[1]), font=f, fill=(12, 18, 44), anchor="mm")
    dd.line([(xs + ws / 2, y1 + 20 * sc), (xs + ws / 2, y2 - 20 * sc)], fill=(170, 172, 180), width=3)
    frac = 1.0 if clock == "FT" else 0.5 if clock == "HT" else (0.0 if isinstance(clock, str) else min(1.0, clock / 90))
    py_ = y2 + 14 * sc; pb = Image.new("RGBA", (W, H)); pd = ImageDraw.Draw(pb)                               # match progress
    pd.rounded_rectangle([x0, py_ - 4 * sc, x0 + wtot, py_ + 4 * sc], 4 * sc, fill=(255, 255, 255, 70))
    if frac > 0: pd.rounded_rectangle([x0, py_ - 4 * sc, x0 + wtot * frac, py_ + 4 * sc], 4 * sc, fill=(255, 214, 64, 255))
    pd.line([(x0 + wtot / 2, py_ - 9 * sc), (x0 + wtot / 2, py_ + 9 * sc)], fill=(255, 255, 255, 200), width=3)
    im.alpha_composite(pb)
    if show_goals:
        for k, cx in ((0, xh + wt / 2), (1, xa + wt / 2)):
            ms = [m for v, i, m in GOAL_V if v <= T and i == k]
            if not ms: continue
            line = "  ".join(f"{m}'" for m in ms); f2 = PX(int(28 * sc))
            tw = dd.textlength(line, font=f2) + 36 * sc; yy = py_ + 30 * sc
            bx = Image.new("RGBA", (W, H)); ImageDraw.Draw(bx).rounded_rectangle([cx - tw / 2, yy - 20 * sc, cx + tw / 2, yy + 20 * sc], 10 * sc, fill=(12, 18, 44, 230)); im.alpha_composite(bx)
            ballicon(ImageDraw.Draw(im), cx - tw / 2 + 17 * sc, yy, 10 * sc); ImageDraw.Draw(im).text((cx + 12 * sc, yy + 1), line, font=f2, fill=WHITE, anchor="mm")

LAST_CLOCK = [0.0]
def pitch_clock(im, clock):
    """Harry 20 Dec: "the timer should be on the actual pitch": big clock digits painted on the grass in the centre circle (red from 85')"""
    LAST_CLOCK[0] = clock
    late = (not isinstance(clock, str)) and clock >= 85
    s_ = _clock(clock); lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay)
    f_ = PX(150 if len(s_) > 2 else 170)
    sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).text((RCX, RCY + 10), s_, font=f_, fill=(0, 0, 0, 110), anchor="mm"); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d.text((RCX, RCY + 4), s_, font=f_, fill=(255, 80, 90, 200) if late else (255, 255, 255, 170), anchor="mm")
    im.alpha_composite(lay)

def hit_flash(im, st_):
    """Harry 20 Dec: "the balls hitting the ring isn't satisfying enough": every wall hit = a white flash on the line, a ripple, chalk sparks;
    returns a small camera shake for hard hits"""
    sh = (0, 0); lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay)
    for t0, hx, hy, g in HITPTS:
        a_ = st_ - t0
        if not (0 <= a_ < 0.32): continue
        x, y = to_screen(hx, hy); u = a_ / 0.32; k = (1 - u)
        r1 = 14 + 70 * (0.4 + g) * u
        d.ellipse([x - r1, y - r1, x + r1, y + r1], outline=(255, 255, 255, int(230 * k)), width=max(2, int(7 * k)))
        r0 = 22 * (0.6 + g) * (1 - u * 0.6); d.ellipse([x - r0, y - r0, x + r0, y + r0], fill=(255, 255, 240, int(200 * k * k)))
        ang = math.atan2(y - RCY, x - RCX)
        for j in range(7):                                                    # chalk sparks thrown outwards
            aa = ang + (j - 3) * 0.32; L0 = 18 + 90 * u * (0.5 + g); L1 = L0 + 22 * k
            d.line([(x + L0 * math.cos(aa), y + L0 * math.sin(aa)), (x + L1 * math.cos(aa), y + L1 * math.sin(aa))], fill=(255, 255, 255, int(220 * k)), width=4)
        if a_ < 0.08 and g > 0.45: sh = (int(10 * g * math.sin(a_ * 200)), int(8 * g * math.cos(a_ * 170)))
    gl = lay.filter(ImageFilter.GaussianBlur(5)); im.alpha_composite(gl); im.alpha_composite(lay)
    return sh

def title(im):
    text(im, (540, 150), CFG["title"][0], 50, WHITE); text(im, (540, 210), CFG["title"][1], 40, ACC2)

def frame(T):
    im = BG.copy(); g = seg_at(T); shake = (0, 0)
    if T < INTRO:                                                               # kick-off: the badges on their spots, 3-2-1
        f0 = F[0]; pitch_clock(im, 0.0); ring(im, f0[3], f0[4]); net(im, f0[3], f0[4])
        for i in range(2): x, y = to_screen(*f0[1][i]); put(im, badge(i, BS), x, y)
        E.pill(im, RCY + RR + 95, "PREDICT THE SCORE", PX(44), ACC2, txt=(16, 16, 22))
        scoreboard(im, T, None); title(im)
    elif g and g["k"] == "play":
        st_ = g["s0"] + (T - g["T0"]) * SPD; ft, P, stt, ga, gw = F[fidx(st_)]
        pitch_clock(im, st_ / PLAY * 90); ring(im, ga, gw)
        shake = hit_flash(im, st_)
        for i in range(2): x, y = to_screen(*P[i]); put(im, badge(i, BS), x, y)
        net(im, ga, gw)
        if T < INTRO + 2.6:                                                     # the ask stays up while the game gets going
            E.pill(im, RCY + RR + 95, "PREDICT THE SCORE", PX(44), ACC2, txt=(16, 16, 22), alpha=int(255 * min(1, (INTRO + 2.6 - T) / 0.3)))
        for t0, kind, i, gg in EV:                                              # a near miss: OFF THE POST!
            if kind == "post" and 0 <= st_ - t0 < 0.75:
                u_ = (st_ - t0) / 0.75; px_, py_ = to_screen(*F[fidx(t0)][1][i])
                yy_ = max(560, min(1580, py_ - 200 - 40 * u_)); xx_ = max(260, min(820, px_))
                E.pill(im, yy_, "OFF THE POST!", PX(54), (255, 255, 255), txt=(16, 16, 22), scale=0.75 + 0.25 * E.backout(min(1, u_ / 0.25)), alpha=int(255 * min(1, (1 - u_) / 0.25)), cx=xx_)
        scoreboard(im, T, None); title(im)
    elif g and g["k"] == "goal":
        a_ = T - g["T0"]; st_ = g["tg"] + min(NETT - 0.02, a_ * 0.85)
        if g["tg"] < HALF: st_ = min(st_, HALF - 1.5 / FPS)                      # a goal just before the break: stop before the half-time reset
        ft, P, stt, ga, gw = F[fidx(st_)]
        i = g["i"]; bx, by = to_screen(*P[i]); oth = 1 - i
        pitch_clock(im, g["tg"] / PLAY * 90); ring(im, ga, gw)
        ox, oy = to_screen(*P[oth]); put(im, badge(oth, BS), ox, oy)
        put(im, badge(i, BS), bx, by)
        hit = min(1.0, max(0.0, (math.hypot(bx - RCX, by - RCY) - RR) / (NETD * E.BR * SC)))
        net(im, ga, gw, ball=np.array([bx, by]), bulge=hit * (1 + 0.4 * math.sin(a_ * 22) * math.exp(-a_ * 4)))
        if a_ > 0.25:                                                           # GOAL!
            u = a_ - 0.25
            if u < 0.1: im.alpha_composite(Image.new("RGBA", (W, H), WHITE + (int(150 * (1 - u / 0.1)),)))
            rays = Image.new("RGBA", (W, H)); rd = ImageDraw.Draw(rays)
            for k in range(18):
                ang = k * math.pi / 9 + u * 0.5; L_ = 900
                rd.polygon([(RCX, RCY), (RCX + L_ * math.cos(ang - 0.07), RCY + L_ * math.sin(ang - 0.07)), (RCX + L_ * math.cos(ang + 0.07), RCY + L_ * math.sin(ang + 0.07))], fill=COL[i] + (int(60 * min(1, u / 0.2)),))
            im.alpha_composite(rays.filter(ImageFilter.GaussianBlur(5)))
            sc_ = 0.55 + 0.45 * E.backout(min(1, u / 0.25)); by0 = RCY - 235 if by > RCY else RCY + 235            # the banner sits on the other side of the ring from the goal
            bn = Image.new("RGBA", (W, H)); bd_ = ImageDraw.Draw(bn); hb = 230 * min(1, u / 0.15)
            bd_.rectangle([0, by0 - hb / 2, W, by0 + hb / 2], fill=(10, 10, 16, 225)); bd_.rectangle([0, by0 - hb / 2, W, by0 - hb / 2 + 10], fill=COL[i] + (255,)); bd_.rectangle([0, by0 + hb / 2 - 10, W, by0 + hb / 2], fill=COL[i] + (255,))
            im.alpha_composite(bn)
            text(im, (RCX + 70, by0 - 25), "GOAL!", int(150 * sc_), ACC2, stroke=5)
            put(im, badge(i, 170 * sc_), 175, by0, COL[i] + (200,))
            text(im, (RCX + 70, by0 + 70), f"{TEAMS[i][3]}  {g['m']}'", int(48 * sc_), WHITE, stroke=3)
            if u < 0.35: shake = (int(18 * math.sin(u * 90) * (1 - u / 0.35)), int(12 * math.cos(u * 70) * (1 - u / 0.35)))
        scoreboard(im, T if a_ > 0.25 else g["T0"] - 0.01, None); title(im)
    elif g and g["k"] == "ht":
        ft, P, stt, ga, gw = F[fidx(HALF - 0.02)]; LAST_CLOCK[0] = "HT"; ring(im, ga, gw); net(im, ga, gw)
        dm = Image.new("RGBA", (W, H)); ImageDraw.Draw(dm).rectangle([0, RCY - 170, W, RCY + 170], fill=(10, 10, 16, 210)); im.alpha_composite(dm)
        text(im, (RCX, RCY - 70), "HALF-TIME", 104, WHITE, stroke=3)
        E.pill(im, RCY + 70, "WHO WINS IT? COMMENT NOW", E.fit("WHO WINS IT? COMMENT NOW", PX, 40, 800), ACC2, txt=(16, 16, 22))
        scoreboard(im, T, None); title(im)
    else:                                                                       # full time
        a_ = T - T_FT; u = ease(a_ / 0.4)
        ft, P, stt, ga, gw = F[-1]; ring(im, ga, gw); net(im, ga, gw)
        dm = Image.new("RGBA", (W, H)); ImageDraw.Draw(dm).rectangle([0, 0, W, H], fill=(8, 8, 14, int(170 * u))); im.alpha_composite(dm)
        text(im, (540, 760), "FULL-TIME", int(120 * (0.8 + 0.2 * u)), WHITE, stroke=4)
        scoreboard(im, 1e9, "FT", y0=1000, scale=1.0)
        s = score_at(1e9); res = ("LAST-MINUTE EQUALISER!" if GOAL_V and GOAL_V[-1][2] >= 88 else "IT ENDS ALL SQUARE") if s[0] == s[1] else f"{TEAMS[0 if s[0] > s[1] else 1][3]} WIN IT"
        if a_ > 0.5: E.pill(im, 1250, res, E.fit(res, PX, 56, 800), ACC2, txt=(16, 16, 22), scale=0.8 + 0.2 * E.backout(min(1, (a_ - 0.5) / 0.3)))
        if a_ > 1.3: E.pill(im, 1370, "WHAT'S YOUR SCORE? COMMENT IT", E.fit("WHAT'S YOUR SCORE? COMMENT IT", PX, 40, 860), WHITE, txt=(16, 16, 22), scale=0.8 + 0.2 * E.backout(min(1, (a_ - 1.3) / 0.3)))
        rng = np.random.default_rng(3); cn = 120
        c = Image.new("RGBA", (W, H)); cd = ImageDraw.Draw(c)
        cx0 = rng.uniform(0, W, cn); cy0 = rng.uniform(-H, 0, cn); vy = rng.uniform(300, 560, cn); col = rng.integers(0, 4, cn); cc = [WHITE, ACC2, COL[0], (218, 41, 28)]
        for q in range(cn):
            y = cy0[q] + vy[q] * a_
            if 0 < y < H: x = cx0[q] + 24 * math.sin(q + a_ * 3); cd.rectangle([x - 6, y - 4, x + 6, y + 4], fill=cc[col[q]] + (235,))
        im.alpha_composite(c); title(im)
    E.mark(im, W // 2, 1872, 48)
    if shake != (0, 0):
        sh_ = Image.new("RGBA", (W, H), (0, 0, 0, 255)); sh_.alpha_composite(im, shake); im = sh_
    return im.convert("RGB")

# ------------------------------------------------------------------ sound v3 (Harry 20 Dec: "The sounds are soooo AI, generate completely new noises")
# Recorded-style sounds made with Higgsfield's sound-effect model (mirelo_text_to_audio, 20 Dec): a stadium crowd bed, the goal roar,
# a ball thud for every wall hit, the net. The referee's whistle is built from how a pea whistle works (about 3.1 kHz, the pea's fast
# warble, breath noise), because the model's "whistles" measured 230-750 Hz (not a whistle). Nothing else: no bells, no notes.
SR = 44100
SFX = REPO + "/.recordings/last-to-win/sfx-match"
def mix(path):
    from scipy.io import wavfile
    from scipy.signal import butter, sosfilt, resample
    def load(n):
        sr_, x = wavfile.read(f"{SFX}/{n}.wav"); x = x.astype(np.float32); return x / (np.abs(x).max() + 1e-9)
    crowd, roar, kick, netw = load("crowd"), load("roar"), load("kick"), load("net")
    ooh = load("ooh") if os.path.exists(f"{SFX}/ooh.wav") else None
    out = np.zeros(int((TOTAL + 3) * SR), np.float32); tt_ = lambda d: np.arange(int(d * SR)) / SR
    def add(a, t0, g):
        if t0 is None: return
        s0 = int(t0 * SR)
        if 0 <= s0 < len(out): out[s0:s0 + len(a)] += (a * g).astype(np.float32)[: len(out) - s0]
    rng = np.random.default_rng(5)
    def whistle(d):
        x = tt_(d); n = len(x)
        trill = 0.6 * np.sin(2 * np.pi * 41 * x) + 0.4 * np.sin(2 * np.pi * 47 * x + 1.3)
        f = 3120 + 230 * trill + rng.normal(0, 25, n).cumsum() * 0.0
        ph = 2 * np.pi * np.cumsum(f) / SR
        tone = np.sin(ph) * (0.75 + 0.25 * trill) + 0.12 * np.sin(2 * ph)
        breath = sosfilt(butter(2, [2200, 6500], "bandpass", fs=SR, output="sos"), rng.standard_normal(n)) * 0.25
        env = np.minimum(1, x / 0.012) * np.minimum(1, (d - x) / 0.06)
        return (tone + breath) * env
    # the crowd bed all the way through (looped with a cross-fade), a little louder in the second half
    bed = np.zeros(len(out), np.float32); L = len(crowd); fade = int(0.5 * SR); pos = 0
    while pos < len(bed):
        seg = crowd.copy(); seg[:fade] *= np.linspace(0, 1, fade); seg[-fade:] *= np.linspace(1, 0, fade)
        bed[pos:pos + L] += seg[: len(bed) - pos]; pos += L - fade
    tt = np.arange(len(bed)) / SR
    bed *= np.where(tt < INTRO, 0.6, np.where(tt > HT_V + HTP, 0.95, 0.8))
    out += bed * 0.22
    # a ball thud on every wall hit (not more than one every 0.1 s), a touch higher or lower each time
    last = -1.0
    for t0, kind, i, g in EV:
        if kind not in ("hoop", "post"): continue
        v = vt(t0)
        if kind == "post" and v is not None and ooh is not None: add(ooh, v + 0.05, 0.55)
        if v is None or v - last < 0.1: continue
        last = v; r_ = 1 + rng.uniform(-0.12, 0.12)
        k_ = resample(kick, int(len(kick) / r_)).astype(np.float32)
        add(k_, v, 0.45 + 0.55 * g)
    for g in SEGS:                                                   # a goal: the net, then the stadium goes up
        if g["k"] != "goal": continue
        add(netw, g["T0"] + 0.1, 0.9); add(roar, g["T0"] + 0.2, 0.75)
    add(whistle(0.42), INTRO - 0.1, 0.35)                              # kick-off
    add(whistle(0.28), HT_V, 0.35); add(whistle(0.6), HT_V + 0.38, 0.35)   # half time
    for j, d_ in enumerate((0.3, 0.3, 1.0)): add(whistle(d_), T_FT + 0.02 + j * 0.45, 0.38)   # full time
    add(roar[: int(3.5 * SR)] * np.linspace(1, 0, int(3.5 * SR)), T_FT + 1.4, 0.45)
    out = out[: int(TOTAL * SR)]; out[-int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR))
    out /= np.abs(out).max() + 1e-9; out *= 0.9
    out.astype(np.float32).tofile(path); return path

def cover():
    """Harry 20 Dec: "that cover sucks". The cover is the cliffhanger: the last goal's team about to score, the clock red,
    the score still the other way, a ring round the ball, IN OR OUT? Nothing after that moment is shown."""
    g = [x for x in SEGS if x["k"] == "goal"][-1]
    im = frame(g["T0"] - 0.04).convert("RGBA")
    P = F[fidx(g["tg"] - 0.03)][1]; bx, by = to_screen(*P[g["i"]])
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay); r_ = BS * 0.85
    d.ellipse([bx - r_, by - r_, bx + r_, by + r_], outline=ACC2 + (255,), width=12)
    gl = lay.filter(ImageFilter.GaussianBlur(10)); im.alpha_composite(gl); im.alpha_composite(lay)
    band = Image.new("RGBA", (W, H)); ImageDraw.Draw(band).rectangle([0, 1540, W, 1790], fill=(10, 10, 16, 215)); im.alpha_composite(band)
    text(im, (540, 1612), f"{g['m']}TH MINUTE...", 64, WHITE, stroke=3)
    text(im, (540, 1712), "IN OR OUT?", 128, ACC2, stroke=5)
    E.mark(im, W // 2, 1872, 48); im.convert("RGB").save(WK + "/cover.jpg", quality=93); print(WK + "/cover.jpg")

def save(k): frame(k / FPS).save(f"{FR}/f{k:05d}.jpg", quality=92)
if __name__ == "__main__":
    a = sys.argv
    res = dict(id=ID, seed=SEED, total=TOTAL, score=score_at(1e9), goals=[(m, TEAMS[i][3], round(v, 2)) for v, i, m in GOAL_V], ht=round(HT_V, 2), ft=round(T_FT, 2), posts=[round(vt(t0), 2) for t0, k, i, g in EV if k == "post" and vt(t0) is not None])
    json.dump(res, open(WK + "/run.json", "w"), indent=1); print(res)
    if "--cover" in a: cover(); sys.exit()
    if "--still" in a:
        for s in a[a.index("--still") + 1:]: frame(float(s)).save(f"{WK}/still_{float(s):05.2f}.jpg", quality=92)
        sys.exit()
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    with Pool(3) as p: p.map(save, range(int(TOTAL * FPS)), chunksize=8)
    wav = mix(WK + "/mix.f32"); OUT = f"{WK}/{ID}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", wav,
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-15:TP=-1.5", "-shortest", OUT], check=True)
    shutil.rmtree(FR, ignore_errors=True); cover(); print(OUT, TOTAL)
