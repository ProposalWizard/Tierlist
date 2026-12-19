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
os.environ["LTW_N"] = "2"; os.environ["GAP"] = str(CFG.get("gap", 22)); os.environ["BR"] = "110"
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

# ------------------------------------------------------------------ the match sim: an escape is a goal, then a kick-off
def kickoff(rng):
    P = np.array([[E.CX - 150, E.CY - 40], [E.CX + 150, E.CY - 40]], float) + np.array([[rng.uniform(-6, 6) for _ in range(2)] for _ in range(2)])
    V = np.array([[rng.uniform(-380, 380), rng.uniform(-450, 180)] for _ in range(2)])
    return P, V

def simulate(seed):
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
        V[:, 1] += E.GRAV * dt; P += V * dt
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
                if st[i] == 0: events.append((t, "hoop", i, min(1.0, -vn / 1400)))
        dx = P[:, 0] - E.CX; dy = P[:, 1] - E.CY; dist = np.hypot(dx, dy) + 1e-9
        if reset_at is None:
            for i in range(2):
                if st[i] == 0 and dist[i] > R:
                    st[i] = 2; goals.append((t, i)); events.append((t, "goal", i, 1.0)); reset_at = t + 0.55
                    if not half_done and t + 0.55 > HALF: reset_at = None   # the half-time kick-off resets them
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
    if not 3 <= len(goals) <= 5: return False
    if len({i for _, i in goals}) < 2: return False
    ms = [minute(t) for t, _ in goals]
    if ms[0] < 6 or ms[-1] < 75: return False
    if any(b - a < 3 for a, b in zip(ms, ms[1:])): return False
    s = [sum(1 for _, i in goals if i == k) for k in (0, 1)]
    want = CFG.get("want")                                    # e.g. "home", "away", "draw" or omitted
    if want == "home" and s[0] <= s[1]: return False
    if want == "away" and s[1] <= s[0]: return False
    if want == "draw" and s[0] != s[1]: return False
    return True

# ------------------------------------------------------------------ timeline (video time): intro, play with a pause after each goal, HT, FT
INTRO, GOALP, HTP, FTC = 2.4, 1.7, 1.6, 6.0
SEED = CFG.get("seed")
if "--count" in sys.argv:                                      # goals per match over 60 seeds (to choose the gap)
    import collections; print(E.GAP, sorted(collections.Counter(len(simulate(s)[2]) for s in range(1, 61)).items())); sys.exit()
if "--scan" in sys.argv or SEED is None:
    found = []
    for s in range(1, 400):
        f_, ev_, g_ = simulate(s)
        if score_ok(g_): found.append((s, [(minute(t), TEAMS[i][3]) for t, i in g_]))
        if len(found) >= 12: break
    for s, g in found: print(s, g)
    if "--scan" in sys.argv: sys.exit()
    SEED = found[0][0]
F, EV, GOALS = simulate(SEED)
def vt(tp):
    """video time of play time tp (the clock stops for goal celebrations and half time)"""
    x = INTRO + tp
    for tg, _ in GOALS:
        if tg < tp: x += GOALP
    if tp > HALF: x += HTP
    return x
GOAL_V = [(vt(tg), i, minute(tg)) for tg, i in GOALS]
HT_V = vt(HALF) - HTP
T_FT = vt(PLAY); TOTAL = round(T_FT + FTC, 2)
def play_at(T):
    """play time at video time T, or (None, kind, info) during a pause"""
    if T < INTRO: return None, "intro", None
    for v, i, m in GOAL_V:
        if v <= T < v + GOALP: return None, "goal", (v, i, m)
    if HT_V <= T < HT_V + HTP: return None, "ht", None
    if T >= T_FT: return None, "ft", None
    x = T - INTRO
    for v, i, m in GOAL_V:
        if v + GOALP <= T: x -= GOALP
    if T >= HT_V + HTP: x -= HTP
    return min(PLAY, x), "play", None
def score_at(T): return [sum(1 for v, i, m in GOAL_V if v <= T and i == k) for k in (0, 1)]

# ------------------------------------------------------------------ drawing
RCX, RCY, RR = 540, 1000, 370
SC = RR / E.R
def to_screen(x, y): return RCX + (x - E.CX) * SC, RCY + (y - E.CY) * SC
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
def ctext(im, y, s, size, fill, maxw=900, x=W / 2):
    f = E.fit(s, PX, size, maxw); sh = Image.new("RGBA", (W, H)); ImageDraw.Draw(sh).text((x, y + 5), s, font=f, fill=DARK + (200,), anchor="mm")
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6))); ImageDraw.Draw(im).text((x, y), s, font=f, fill=fill, anchor="mm")

def background():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - 540) / 820) ** 2 + ((yy - 900) / 1150) ** 2); u = np.clip(r, 0, 1)[..., None] ** 1.1
    hi, mid, lo = np.array(T3("hi"), np.float32), np.array(MID, np.float32), np.array(T3("lo"), np.float32)
    col = np.where(u < 0.5, hi + (mid - hi) * (u / 0.5), mid + (lo - mid) * ((u - 0.5) / 0.5))
    im = Image.fromarray(col.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
    o = Image.new("RGBA", (W, H)); od = ImageDraw.Draw(o); rng = np.random.default_rng(7)
    for _ in range(140):
        x, y, s_ = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1, 3); od.ellipse([x - s_, y - s_, x + s_, y + s_], fill=WHITE + (int(rng.uniform(25, 90)),))
    im.alpha_composite(o)
    pl = Image.new("RGBA", (W, H)); pd = ImageDraw.Draw(pl)               # a faint pitch: halfway line and centre circle behind the ring
    pd.ellipse([RCX - 150, RCY - 150, RCX + 150, RCY + 150], outline=WHITE + (40,), width=5); pd.line([(RCX - RR - 40, RCY), (RCX + RR + 40, RCY)], fill=WHITE + (30,), width=5)
    im.alpha_composite(pl)
    g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([RCX - RR - 120, RCY - RR - 120, RCX + RR + 120, RCY + RR + 120], fill=GLOW + (70,))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
    return im
BG = background()

def ring(im, gap_ang, gw):
    lay = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(lay); ln = 11
    a0 = math.degrees(gap_ang + gw / 2); a1 = math.degrees(gap_ang - gw / 2) + 360
    d.arc([RCX - RR, RCY - RR, RCX + RR, RCY + RR], a0, a1, fill=WHITE, width=ln)
    for a in (gap_ang + gw / 2, gap_ang - gw / 2):
        x, y = RCX + (RR - ln / 2) * math.cos(a), RCY + (RR - ln / 2) * math.sin(a); d.ellipse([x - ln / 2, y - ln / 2, x + ln / 2, y + ln / 2], fill=WHITE)
    g = lay.filter(ImageFilter.GaussianBlur(14)); g.putalpha(g.getchannel("A").point(lambda v: v * 140 // 255)); im.alpha_composite(g); im.alpha_composite(lay)

def scoreboard(im, T, clock, big=False):
    """badges + names + score + clock, at the top (inside the safe area)"""
    y0 = 360 if not big else RCY - 60
    s = score_at(T); bs = 150 if not big else 210
    for k, x in ((0, 190), (1, 890)):
        put(im, badge(k, bs), x, y0)
        ctext(im, y0 + bs / 2 + 38, TEAMS[k][3], 38 if not big else 46, WHITE, 300, x)
        ms = [f"{m}'" for v, i, m in GOAL_V if v <= T and i == k]
        if ms: ctext(im, y0 + bs / 2 + 84 + (8 if big else 0), "  ".join(ms), 30 if not big else 36, ACC, 320, x)
    box = Image.new("RGBA", (W, H)); bd_ = ImageDraw.Draw(box); bw, bh = (330, 150) if not big else (380, 190)
    bd_.rounded_rectangle([540 - bw / 2, y0 - bh / 2, 540 + bw / 2, y0 + bh / 2], 34, fill=(8, 4, 20, 215), outline=WHITE + (90,), width=3)
    im.alpha_composite(box)
    ImageDraw.Draw(im).text((540, y0 + 4), f"{s[0]} - {s[1]}", font=PX(100 if not big else 130), fill=WHITE, anchor="mm")
    if clock: E.pill(im, y0 + bh / 2 + 34, clock, PX(34), ACC, txt=DARK)

def frame(T):
    im = BG.copy()
    tp, kind, info = play_at(T)
    ctext(im, 150, CFG["title"][0], 46, WHITE); ctext(im, 212, CFG["title"][1], 60, POS)
    if kind == "intro":
        scoreboard(im, T, "KICK-OFF")
        ring(im, F[0][3], F[0][4])
        for i in range(2): x, y = to_screen(*F[0][1][i]); put(im, badge(i, 2 * E.BR * SC), x, y)
        n = 3 - int(T / (INTRO / 3)); ctext(im, RCY + 40, str(max(1, n)), 220, WHITE)
        E.pill(im, RCY + RR + 70, "PREDICT THE SCORE NOW", PX(40), POS, txt=MID)
    elif kind in ("play", "goal", "ht"):
        if kind == "play": fi = min(len(F) - 1, int(tp * FPS))
        elif kind == "goal": fi = min(len(F) - 1, int((GOALS[[v for v, _, _ in GOAL_V].index(info[0])][0]) * FPS))
        else: fi = min(len(F) - 1, int(HALF * FPS) - 1)
        ft, P, st, gap_ang, gw = F[fi]
        clock = "HALF TIME" if kind == "ht" else f"{minute(ft if kind != 'goal' else GOALS[[v for v, _, _ in GOAL_V].index(info[0])][0])}'"
        scoreboard(im, T, clock)
        ring(im, gap_ang, gw)
        BS = 2 * E.BR * SC
        if kind == "play":
            for i in range(2):
                x, y = to_screen(*P[i])
                if st[i] == 0 or math.hypot(x - RCX, y - RCY) < RR + BS: put(im, badge(i, BS), x, y)
        elif kind == "goal":
            v, i, m = info; a_ = T - v; u = E.backout(min(1.0, a_ / 0.32))
            fl = Image.new("RGBA", (W, H)); ImageDraw.Draw(fl).ellipse([RCX - RR, RCY - RR, RCX + RR, RCY + RR], fill=(5, 10, 35, int(150 * min(1, a_ / 0.2)))); im.alpha_composite(fl)
            if a_ < 0.12: im.alpha_composite(Image.new("RGBA", (W, H), WHITE + (int(120 * (1 - a_ / 0.12)),)))
            x0, y0 = to_screen(*P[i]); wx = x0 + (RCX - x0) * u; wy = y0 + (RCY - 60 - y0) * u
            rays = Image.new("RGBA", (W, H)); rd = ImageDraw.Draw(rays)
            for k in range(16):
                ang = k * math.pi / 8 + a_ * 0.6; L_ = 200 + 120 * u
                rd.polygon([(wx, wy), (wx + L_ * math.cos(ang - 0.09), wy + L_ * math.sin(ang - 0.09)), (wx + L_ * math.cos(ang + 0.09), wy + L_ * math.sin(ang + 0.09))], fill=POS + (int(70 * min(1, a_ / 0.2)),))
            im.alpha_composite(rays.filter(ImageFilter.GaussianBlur(4)))
            put(im, badge(i, BS + (260 - BS) * u), wx, wy, POS + (170,))
            sc_ = 0.6 + 0.4 * E.backout(min(1, a_ / 0.28))
            ctext(im, RCY + 150, "GOAL!", int(110 * sc_), POS); ctext(im, RCY + 235, f"{TEAMS[i][3]}  {m}'", int(50 * sc_), WHITE)
        else:
            dm = Image.new("RGBA", (W, H)); ImageDraw.Draw(dm).ellipse([RCX - RR, RCY - RR, RCX + RR, RCY + RR], fill=(5, 10, 35, 150)); im.alpha_composite(dm)
            ctext(im, RCY - 30, "HALF TIME", 96, WHITE); s = score_at(T); ctext(im, RCY + 70, f"{TEAMS[0][3]} {s[0]} - {s[1]} {TEAMS[1][3]}", 50, ACC)
            E.pill(im, RCY + 170, "WHO WINS IT? COMMENT NOW", PX(36), POS, txt=MID)
    else:                                                                  # full time: the result
        a_ = T - T_FT; u = ease(a_ / 0.5)
        g = Image.new("RGBA", (W, H)); ImageDraw.Draw(g).ellipse([RCX - 320, RCY - 320, RCX + 320, RCY + 320], fill=GLOW + (int(170 * u),)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(80)))
        ctext(im, 400, "FULL TIME", 96, WHITE)
        scoreboard(im, 1e9, None, big=True)
        s = score_at(1e9); res = "IT ENDS LEVEL" if s[0] == s[1] else f"{TEAMS[0 if s[0] > s[1] else 1][3]} WIN"
        if a_ > 0.6: E.pill(im, RCY + 250, res, E.fit(res, PX, 52, 760), POS, txt=MID, scale=0.8 + 0.2 * E.backout(min(1, (a_ - 0.6) / 0.3)))
        if a_ > 1.6: E.pill(im, RCY + 360, "WHAT'S YOUR SCORE? COMMENT IT", E.fit("WHAT'S YOUR SCORE? COMMENT IT", PX, 38, 840), WHITE, txt=DARK, scale=0.8 + 0.2 * E.backout(min(1, (a_ - 1.6) / 0.3)))
        rng = np.random.default_rng(3); cn = 110; s_ = a_
        c = Image.new("RGBA", (W, H)); cd = ImageDraw.Draw(c)
        cx0 = rng.uniform(0, W, cn); cy0 = rng.uniform(-H, 0, cn); vy = rng.uniform(260, 520, cn); col = rng.integers(0, 4, cn); cc = [WHITE, POS, ACC, NEG]
        for q in range(cn):
            y = cy0[q] + vy[q] * s_
            if 0 < y < H: x = cx0[q] + 24 * math.sin(q + s_ * 3); cd.rectangle([x - 5, y - 4, x + 5, y + 4], fill=cc[col[q]] + (230,))
        im.alpha_composite(c)
    E.mark(im, W // 2, 1872, 48); E.grade(im, T); return im.convert("RGB")

# ------------------------------------------------------------------ sound: a note on every wall hit, a pop + rising bells on a goal, a whistle at KO / HT / FT
SR = 44100
def mix(path):
    out = np.zeros(int((TOTAL + 2) * SR), np.float32); tt_ = lambda d: np.arange(int(d * SR)) / SR
    PENT = [0, 2, 4, 7, 9]; note = lambda k: 261.63 * 2 ** ((12 * (k // 5) + PENT[k % 5]) / 12)
    def marimba(f, d=0.4): x = tt_(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 9) + 0.25 * np.sin(2 * np.pi * 4 * f * x) * np.exp(-x * 30)) * np.minimum(1, x / 0.002)
    def bell(f, d=1.3): x = tt_(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 3.2) + 0.5 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 5)) * np.minimum(1, x / 0.003)
    def pop(d=0.12): x = tt_(d); ph = 2 * np.pi * np.cumsum(280 + 820 * (x / d) ** 0.6) / SR; return np.sin(ph) * np.exp(-x * 26)
    def thump(d=0.5): x = tt_(d); ph = 2 * np.pi * np.cumsum(48 + 90 * np.exp(-x * 30)) / SR; return np.sin(ph) * np.exp(-x * 6)
    def whistle(d=0.5):
        x = tt_(d); f = 2800 + 120 * np.sign(np.sin(2 * np.pi * 34 * x)); ph = 2 * np.pi * np.cumsum(f) / SR
        return np.sin(ph) * np.minimum(1, x / 0.01) * np.minimum(1, (d - x) / 0.05)
    def add(a, t0, g):
        s0 = int(t0 * SR)
        if 0 <= s0 < len(out): out[s0:s0 + len(a)] += (a * g).astype(np.float32)[: len(out) - s0]
    for t0, kind, i, g in EV:
        if kind == "hoop": add(marimba(note(3 + (i * 2 + int(t0 * 3)) % 7)), vt(t0), 0.08 + 0.12 * g)
    for k, (v, i, m) in enumerate(GOAL_V):
        add(pop(), v, 0.6); add(thump(), v, 0.6)
        for j, n_ in enumerate((8, 10, 12) if i == 0 else (7, 9, 11)): add(bell(note(n_)), v + 0.05 + 0.1 * j, 0.24)
    add(whistle(0.45), INTRO - 0.05, 0.18); add(whistle(0.35), HT_V, 0.18); add(whistle(0.35), HT_V + 0.45, 0.18)
    for j in range(3): add(whistle(0.5 if j < 2 else 0.9), T_FT + 0.05 + j * 0.6, 0.2)
    for j, k in enumerate((10, 12, 13, 15, 17)): add(bell(note(k), 2.0), T_FT + 2.0 + 0.09 * j, 0.22)
    out = out[: int(TOTAL * SR)]; out /= np.abs(out).max() + 1e-9; out *= 0.9
    out.astype(np.float32).tofile(path); return path

def cover():
    im = BG.copy()
    ctext(im, 300, CFG["title"][0], 70, WHITE); ctext(im, 390, CFG["title"][1], 84, POS)
    ring(im, math.radians(-60), math.radians(E.GAP))
    put(im, badge(0, 250), RCX - 135, RCY - 40, POS + (90,)); put(im, badge(1, 250), RCX + 135, RCY - 40, POS + (90,))
    ctext(im, RCY + 170, "VS", 90, WHITE)
    E.pill(im, RCY + RR + 80, "PREDICT THE SCORE", PX(46), POS, txt=MID)
    E.mark(im, W // 2, 1872, 48); E.grade(im, 0); im.convert("RGB").save(WK + "/cover.jpg", quality=93); print(WK + "/cover.jpg")

def save(k): frame(k / FPS).save(f"{FR}/f{k:05d}.jpg", quality=92)
if __name__ == "__main__":
    a = sys.argv
    res = dict(id=ID, seed=SEED, total=TOTAL, score=score_at(1e9), goals=[(m, TEAMS[i][3]) for v, i, m in GOAL_V])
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
