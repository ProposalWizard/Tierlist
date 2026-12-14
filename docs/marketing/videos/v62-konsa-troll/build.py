"""v62: "Konsa is still sliding" - low-poly 3D troll Short (9:16, 1080x1920, 30 fps, ~31 s, silent: captions + on-screen sounds).

Brief (Harry, 14 Dec 2026): "let's make the konsa one more troll like and have it be that konsa slides out of the stadium,
goes shopping, goes home and plays gta 6 while sliding, slides onto a spaceship, slides on the moon and plants an arsenal
flag, slides across space back to earth and then lands and mbappe scores".
Story: Arsenal 2-4 Real Madrid, UCL, 9 Dec 2026, 19': Mbappe chops Konsa, Konsa goes down, Mbappe scores low past Raya (3-1).
The joke: the whole trip happens inside that one chop. The match clock never moves; a "STILL SLIDING" counter keeps going.

Method (skill viral-ai-short, kind A): the reference's format (score bug top left, yellow 2-3 word captions, a cut every
2-3 s, deadpan), our own 3D. The chop, the men, the keeper, the finish and the stadium are v58's build (imported, not
copied: docs/marketing/videos/v58-mbappe-chop-3d/build.py, which ports v56 long chop3d on the v32 men3d rig).
New sets (street, shop, living room, launch pad, moon, space) are our own low-poly polygons on the same camera (Painter).
Clean models, no bloom (Harry, 2 Dec). ILLUSTRATION chip on every 3D frame. Sound: only things on screen (RUL-KIB-010):
the slide scrape follows Konsa and changes with the floor; the chop, the thud, the rocket, the flag, the goal.
Logo only via kit2.brand_big (RUL-KIB-012). The video game on his TV is our own drawing; GTA 6 is named in words only.

    python3 build.py --list                 # the edit: every segment with start / end
    python3 build.py --still 0 3.1 8.2      # full-size stills -> scratchpad/v62/still_*.jpg
    python3 build.py --sheet                # contact sheets: 1 frame a second, and 4 a second
    python3 build.py --picture [--procs 4]  # -> .recordings/v62-konsa-troll/picture.mp4 (silent)
    python3 build.py --sound                # -> .recordings/v62-konsa-troll/sound_raw.wav
    python3 build.py --mux                  # -> .recordings/v62-konsa-troll/v62-konsa-troll.mp4 (AAC, -15 LUFS)
    python3 build.py --cover                # -> .recordings/v62-konsa-troll/cover.jpg
    python3 build.py --all
The Arsenal badge (ESPN, https://a.espncdn.com/i/teamlogos/soccer/500/359.png) is fetched once to .recordings/v62-konsa-troll/arsenal.png."""
import math, os, subprocess, sys, importlib.util
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
_argv = sys.argv; sys.argv = [_argv[0]]
_spec = importlib.util.spec_from_file_location("v58build", os.path.join(HERE, "../v58-mbappe-chop-3d/build.py"))
V = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(V); sys.argv = _argv
import chop3d, men3d
from men3d import skeleton7, mix7, PX
from fig3d_snap import pose, clip_poly
from kit2 import brand_big
KT = V.KT

W, H, FPS = 1080, 1920, 30
SAFE = V.SAFE
REC = "/home/user/Tierlist/.recordings/v62-konsa-troll"
SCR = "/tmp/claude-0/s/650697823598/scratchpad/v62"
SFX = V.SFX
WHITE, DARK, RED, YEL, INK = V.WHITE, V.DARK, V.RED, V.YEL, V.INK
ARGS = sys.argv[1:]
def arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS and ARGS.index(n) + 1 < len(ARGS) else d
sstep, eout, lerp = V.sstep, V.eout, V.lerp
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
SIM, KON, MBG, GK1 = V.SIM, V.KON, V.MBG, V.GK1
T_SHOT, T_TGT, T_FLY = V.T_SHOT, V.T_TGT, V.T_FLY
T_ARRIVE = V.T_ARRIVE

# ================================================================== Konsa's slide poses (sitting on his backside, legs first)
SLIDE = pose(pitch=-55, Lf=80, Lab=8, Lk=15, Rf=75, Rab=8, Rk=25, aLf=-40, aLab=30, aLe=-10, aRf=-40, aRab=30, aRe=-10)
PAD = dict(pose(pitch=-40, Lf=80, Lab=8, Lk=18, Rf=76, Rab=8, Rk=26, aLf=62, aLab=14, aLe=30, aRf=62, aRab=14, aRe=30), aLy=28, aRy=28)
BAG = pose(pitch=-55, Lf=80, Lab=8, Lk=15, Rf=75, Rab=8, Rk=25, aLf=10, aLab=50, aLe=-5, aRf=-40, aRab=30, aRe=-10)
REACH = pose(pitch=-50, Lf=80, Lab=8, Lk=15, Rf=75, Rab=8, Rk=25, aLf=-40, aLab=30, aLe=-10, aRf=-10, aRab=80, aRe=-5)
def konsa(x, z, heading_deg, p, t=0.0, wob=1.0):
    """His joints, sliding: a small rock and bounce so he never looks like a still."""
    q = dict(p); q["roll"] = q.get("roll", 0) + 4 * wob * math.sin(t * 9.0); q["pitch"] = q["pitch"] + 3 * wob * math.sin(t * 6.3 + 1)
    return skeleton7(q, (x, z), yaw=heading_deg)
def heading_of(dx, dz): return math.degrees(math.atan2(dz, dx))

# ================================================================== the polygon painter for the new sets
OUTL = (16, 18, 24)
def shade(c, k): return tuple(int(clamp(v * k, 0, 255)) for v in c)
class Painter:
    """Flat-shaded low-poly sets: quads and boxes, sorted far to near, thin dark outline (clean, no glow)."""
    def __init__(s): s.P = []
    def quad(s, pts, col, k=1.0, out=True, bias=0.0, two=True, layer=0):
        s.P.append(([np.array(p, float) for p in pts], shade(col, k), out, bias, two, layer))
    def box(s, x0, x1, y0, y1, z0, z1, col, out=True, top=None, bias=0.0, faces="tbxXzZ"):
        X = (x0, x1); Y = (y0, y1); Z = (z0, z1)
        if "t" in faces: s.quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], top or col, 1.0, out, bias, False)
        if "b" in faces and y0 > 0.01: s.quad([[x0, y0, z0], [x0, y0, z1], [x1, y0, z1], [x1, y0, z0]], col, 0.45, out, bias, False)
        if "x" in faces: s.quad([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], col, 0.74, out, bias, False)
        if "X" in faces: s.quad([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], col, 0.86, out, bias, False)
        if "z" in faces: s.quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], col, 0.66, out, bias, False)
        if "Z" in faces: s.quad([[x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]], col, 0.92, out, bias, False)
    def prism(s, cx, cz, r, y0, y1, col, n=8, out=True, bands=None):
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            p0, p1 = (cx + r * math.cos(a0), cz + r * math.sin(a0)), (cx + r * math.cos(a1), cz + r * math.sin(a1))
            k = 0.62 + 0.38 * max(0, math.cos((a0 + a1) / 2 - 2.4))
            ys = [y0] + [b for b in (bands or [])] + [y1]
            for j in range(len(ys) - 1):
                c = col if not bands or j % 2 == 0 else RED
                s.quad([[p0[0], ys[j], p0[1]], [p1[0], ys[j], p1[1]], [p1[0], ys[j + 1], p1[1]], [p0[0], ys[j + 1], p0[1]]], c, k, out, 0.0, False)
    def cone(s, cx, cz, r, y0, y1, col, n=8):
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            k = 0.62 + 0.38 * max(0, math.cos((a0 + a1) / 2 - 2.4))
            s.P.append(([np.array([cx + r * math.cos(a0), y0, cz + r * math.sin(a0)]), np.array([cx + r * math.cos(a1), y0, cz + r * math.sin(a1)]),
                         np.array([cx, y1, cz])], shade(col, k), True, 0.0, False))
    def draw(s, im, cam, lw=2):
        d = ImageDraw.Draw(im); items = []
        for it in s.P:
            pts, col, out, bias, two = it[:5]; layer = it[5] if len(it) > 5 else 0
            if not two and len(pts) >= 3:      # cull faces turned away
                n = np.cross(pts[1] - pts[0], pts[2] - pts[0])
                if n @ (cam.e - pts[0]) <= 0: continue
            dep = [float((p - cam.e) @ cam.f) for p in pts]
            if max(dep) < 0.3: continue
            q = clip_poly(cam, pts)
            if len(q) < 3: continue
            items.append((layer, sum(dep) / len(dep) + bias, q, col, out))
        items.sort(key=lambda t: (t[0], -t[1]))
        for _, _, q, col, out in items:
            d.polygon(q, fill=col, outline=OUTL if out else None, width=lw if out else 1)

def texquad(im, cam, P4, tex, alpha=255):
    """Paste an image onto a 3D quad (P4 = top-left, top-right, bottom-right, bottom-left) with a perspective warp."""
    q = [cam.p(p) for p in P4]
    if min(p[2] for p in q) < 0.3: return
    dst = [(p[0], p[1]) for p in q]; tw, th = tex.size; src = [(0, 0), (tw, 0), (tw, th), (0, th)]
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.append(u); A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B.append(v)
    try: co = np.linalg.solve(np.array(A, float), np.array(B, float))
    except np.linalg.LinAlgError: return
    xs = [p[0] for p in dst]; ys = [p[1] for p in dst]
    x0, y0, x1, y1 = int(max(0, min(xs))), int(max(0, min(ys))), int(min(W, max(xs) + 1)), int(min(H, max(ys) + 1))
    if x1 <= x0 or y1 <= y0: return
    # shift the transform to the crop box
    a, b, c, dd, e, f, g, h = co; c2 = a * x0 + b * y0 + c; f2 = dd * x0 + e * y0 + f; den = g * x0 + h * y0 + 1
    co2 = (a / den, b / den, c2 / den, dd / den, e / den, f2 / den, g / den, h / den)
    t = tex.convert("RGBA").transform((x1 - x0, y1 - y0), Image.PERSPECTIVE, co2, Image.BICUBIC)
    if alpha < 255: t.putalpha(t.getchannel("A").point(lambda v_: v_ * alpha // 255))
    base = im if im.mode == "RGBA" else None
    if base is not None: base.alpha_composite(t, (x0, y0))
    else: im.paste(t, (x0, y0), t)

# ================================================================== textures: the Arsenal flag, the TV game, the cabinet label
_TEX = {}
def tex_flag():
    if "flag" not in _TEX:
        F = Image.new("RGBA", (600, 400), (226, 30, 48, 255)); d = ImageDraw.Draw(F)
        d.rectangle([0, 0, 600, 70], fill=(250, 250, 250)); d.rectangle([0, 330, 600, 400], fill=(250, 250, 250))
        try:
            b = Image.open(REC + "/arsenal.png").convert("RGBA").resize((250, 250), Image.LANCZOS)
            d.ellipse([170, 70, 430, 330], fill=(250, 250, 250)); F.alpha_composite(b, (175, 75))
        except FileNotFoundError: pass
        _TEX["flag"] = F
    return _TEX["flag"]
def tex_game(t):
    """Our own drawing of a generic open-world car game: night city, neon, a car on a road, a mini-map. No real game's art."""
    k = int(t * 12) % 6
    if ("game", k) in _TEX: return _TEX[("game", k)]
    G = Image.new("RGB", (640, 360)); d = ImageDraw.Draw(G)
    for y in range(200): d.line([(0, y), (640, y)], fill=(int(240 - y * 0.6), int(90 + y * 0.25), int(150 + y * 0.3)))
    rng = np.random.default_rng(4)
    for i in range(14):
        x = i * 48 - 10 - k * 6; hh = int(rng.uniform(60, 170))
        d.rectangle([x, 200 - hh, x + 44, 200], fill=(40 + i % 3 * 12, 30, 70 + i % 2 * 20))
        for wy in range(200 - hh + 10, 196, 16):
            for wx in (x + 8, x + 26):
                if rng.random() < 0.6: d.rectangle([wx, wy, wx + 8, wy + 7], fill=(255, 220, 120))
    d.polygon([(0, 360), (640, 360), (380, 200), (260, 200)], fill=(46, 46, 56)); d.rectangle([0, 200, 640, 204], fill=(30, 200, 170))
    for i in range(6):
        y0 = 210 + ((i * 30 + k * 10) % 150); w0 = 2 + (y0 - 200) * 0.05
        d.polygon([(320 - w0, y0), (320 + w0, y0), (320 + w0 * 1.3, y0 + 14), (320 - w0 * 1.3, y0 + 14)], fill=(240, 220, 80))
    d.rounded_rectangle([250, 270, 390, 330], 12, fill=(230, 60, 80)); d.rectangle([272, 250, 368, 284], fill=(60, 180, 220))
    d.ellipse([256, 318, 290, 348], fill=(20, 20, 24)); d.ellipse([350, 318, 384, 348], fill=(20, 20, 24))
    d.rectangle([520, 18, 624, 98], fill=(20, 24, 30)); d.line([(530, 80), (560, 50), (600, 60), (612, 30)], fill=(90, 220, 120), width=4)
    d.ellipse([566, 52, 578, 64], fill=(255, 80, 80))
    d.rectangle([16, 18, 200, 36], fill=(20, 20, 24)); d.rectangle([18, 20, 150, 34], fill=(90, 220, 120))
    _TEX[("game", k)] = G; return G
def tex_label(t, w=520, h=110, bg=(30, 26, 22), fg=(240, 210, 120), size=54):
    key = ("lab", t)
    if key not in _TEX:
        L = Image.new("RGBA", (w, h), bg + (255,)); d = ImageDraw.Draw(L); f = PX(size)
        while d.textlength(t, font=f) > w - 30 and size > 12: size -= 2; f = PX(size)
        d.text((w / 2, h / 2), t, font=f, fill=fg, anchor="mm"); _TEX[key] = L
    return _TEX[key]

# ================================================================== props in his hands
def props(pt, J, what, cam_e=None):
    if "bag" in what:
        h = J["handL"]; pt.box(h[0] - 0.17, h[0] + 0.17, h[1] - 0.42, h[1] - 0.06, h[2] - 0.08, h[2] + 0.08, (214, 176, 120), bias=-0.3)
        pt.quad([h + [-0.1, -0.06, 0], h + [0, 0.02, 0], h + [0.1, -0.06, 0], h + [0, -0.01, 0]], (150, 110, 70), bias=-0.35)
    if "pad" in what:
        c = (J["handL"] + J["handR"]) / 2 + np.array([0, 0.03, 0])
        pt.box(c[0] - 0.09, c[0] + 0.09, c[1] - 0.03, c[1] + 0.03, c[2] - 0.13, c[2] + 0.13, (34, 36, 44), bias=-0.4)
        pt.box(c[0] - 0.05, c[0] + 0.05, c[1] + 0.03, c[1] + 0.05, c[2] - 0.06, c[2] - 0.02, (220, 60, 70), bias=-0.45, faces="t")
        pt.box(c[0] - 0.05, c[0] + 0.05, c[1] + 0.03, c[1] + 0.05, c[2] + 0.02, c[2] + 0.06, (60, 160, 230), bias=-0.45, faces="t")

def flag_at(pt, im_later, base, t_up, h=2.2, wave=0.0):
    """A pole at base (x, z); the cloth is a texture drawn after the painter (returned as a job)."""
    x, z = base; ht = h * t_up
    pt.box(x - 0.03, x + 0.03, 0, ht, z - 0.03, z + 0.03, (220, 220, 226))
    if t_up < 0.95: return None
    top = ht - 0.05; fw, fh = 1.2, 0.8
    def P(u, v): return [x + u * fw, top - v * fh + 0.05 * math.sin(u * 4 + wave) * u, z + 0.12 * math.sin(u * 3 + wave) * u]
    return (P(0, 0), P(1, 0), P(1, 1), P(0, 1))

# ================================================================== men on top of a painted set
def draw_men(im, cam, men, balls=()):
    V._BALLS[:] = list(balls)
    try: V.draw_clean(im, cam, men)
    finally: V._BALLS[:] = []

# ================================================================== look: brighter than v58's night film (the reference is bright and clean)
def grade(a, k=0.45): return V.film_grade(a, k)
def post(a, shake=0.0, flash=0.0, punch=1.0, seed=0.0, grade_k=0.45):
    return V.post(grade(np.asarray(a, np.float32), grade_k) if grade_k > 0 else np.asarray(a, np.float32), shake=shake, flash=flash, punch=punch, seed=seed, grade=0.0)

# ================================================================== overlays: the reference's score bug, yellow captions, the slide counter
CAP_Y = 1300
def caption(im, t, y=CAP_Y, size=74, col=YEL, k=1.0):
    """The reference's caption: 2-3 words, yellow, heavy black edge, centred, small pop-in."""
    if k <= 0: return
    s = size * (0.85 + 0.15 * eout(min(1, k * 3)))
    f = PX(V.fit(t, int(s), maxw=SAFE[2] - SAFE[0] - 20)); d = ImageDraw.Draw(im)
    d.text((W / 2 + 4, y + 6), t, font=f, fill=(0, 0, 0), anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0))
    d.text((W / 2, y), t, font=f, fill=col, anchor="mm", stroke_width=9, stroke_fill=(10, 10, 12))
def caps(im, u, seq, y=CAP_Y, size=74):
    """seq = [(u_from, text), ...]: one caption at a time, each until the next."""
    cur = None
    for a, t in seq:
        if u >= a: cur = (a, t)
    if cur and cur[1]: caption(im, cur[1], y, size, k=u - cur[0])
def bug(im, score="1-2", clock="18:53"):
    """Score bug, top left (the reference's place, inside FACT-KIB-019's safe area)."""
    d = ImageDraw.Draw(im, "RGBA"); x, y = SAFE[0] + 6, SAFE[1] + 8; f = PX(30); f2 = PX(28)
    parts = [("ARS", (204, 22, 40), WHITE), (score, (16, 18, 24), WHITE), ("RMA", (20, 58, 44), WHITE), (clock, (240, 240, 240), INK)]
    for t, bg, fg in parts:
        w = d.textlength(t, font=f) + 26; d.rectangle([x, y, x + w, y + 50], fill=bg); d.text((x + 13, y + 7), t, font=f, fill=fg); x += w
def slide_chip(im, metres, k=1.0):
    if k <= 0: return
    if metres < 1000: t = f"STILL SLIDING · {int(metres)} m"
    else: t = f"STILL SLIDING · {int(round(metres / 1000)):,} km"
    V.chip(im, t, SAFE[0] + 6, SAFE[1] + 72, size=28, bg=YEL, fg=INK)
def illus(im): V.chip(im, "ILLUSTRATION", SAFE[2], SAFE[1] + 14, size=22, anchor="r")
def hud(im, metres=None, score="1-2", clock="18:53"):
    bug(im, score, clock); illus(im)
    if metres is not None: slide_chip(im, metres)

# ================================================================== skies, stars, the Earth
def sky(im, top, bot, y0=0, y1=None):
    d = ImageDraw.Draw(im); y1 = H if y1 is None else y1; a = np.array(top, float); b = np.array(bot, float)
    for y in range(y0, y1, 4):
        t = (y - y0) / max(1, (y1 - y0)); d.rectangle([0, y, W, y + 4], fill=tuple(int(v) for v in a + (b - a) * t))
_STARS = np.random.default_rng(62).normal(size=(900, 3)); _STARS /= np.linalg.norm(_STARS, axis=1, keepdims=True)
_SB = np.random.default_rng(63).uniform(0.3, 1.0, 900)
def stars(im, cam):
    d = ImageDraw.Draw(im)
    for s, b in zip(_STARS, _SB):
        z = s @ cam.f
        if z < 0.05: continue
        x = W / 2 + cam.foc * (s @ cam.r) / z; y = cam.cy - cam.foc * (s @ cam.u) / z
        if -4 < x < W + 4 and -4 < y < H + 4:
            r = 1.2 + 2.2 * b * b; c = int(150 + 105 * b); d.ellipse([x - r, y - r, x + r, y + r], fill=(c, c, min(255, c + 20)))
_CONT = [[(-0.5, -0.3), (-0.1, -0.5), (0.2, -0.3), (0.1, 0.1), (-0.3, 0.2), (-0.6, 0.0)],
         [(0.3, 0.1), (0.6, 0.0), (0.7, 0.35), (0.45, 0.6), (0.3, 0.4)], [(-0.35, 0.45), (-0.1, 0.4), (0.0, 0.7), (-0.3, 0.75)]]
def earth(im, cx, cy, r, spin=0.0):
    if r < 2: return
    L = Image.new("RGBA", (int(2 * r + 8), int(2 * r + 8)), (0, 0, 0, 0)); d = ImageDraw.Draw(L); c = r + 4
    d.ellipse([c - r - 3, c - r - 3, c + r + 3, c + r + 3], fill=(140, 190, 255, 120))
    d.ellipse([c - r, c - r, c + r, c + r], fill=(40, 96, 200))
    for poly in _CONT:
        pts = [(c + r * (((px + spin * 0.3 + 1) % 2) - 1), c + r * py) for px, py in poly]
        d.polygon(pts, fill=(70, 170, 90))
    for a in (0.2, 1.6, 3.3, 4.6): d.ellipse([c + r * 0.5 * math.cos(a + spin) - r * 0.25, c + r * 0.5 * math.sin(a * 1.3) - r * 0.05, c + r * 0.5 * math.cos(a + spin) + r * 0.25, c + r * 0.5 * math.sin(a * 1.3) + r * 0.05], fill=(245, 248, 255))
    m = Image.new("L", L.size, 0); ImageDraw.Draw(m).ellipse([c - r, c - r, c + r, c + r], fill=255)
    sh = Image.new("L", L.size, 0); ImageDraw.Draw(sh).ellipse([c - r * 0.6, c - r * 1.15, c + r * 1.7, c + r * 1.15], fill=150)
    dark = Image.new("RGBA", L.size, (4, 8, 24, 255)); body = L.copy(); body.paste(dark, (0, 0), Image.fromarray(np.minimum(np.array(sh), np.array(m))))
    halo = L.copy(); halo.putalpha(Image.fromarray(np.where(np.array(m) > 0, 0, np.array(L.getchannel("A"))).astype(np.uint8)))
    out = Image.new("RGBA", L.size, (0, 0, 0, 0)); out.alpha_composite(halo); body.putalpha(m); out.alpha_composite(body)
    if im.mode != "RGBA": im.paste(out, (int(cx - c), int(cy - c)), out)
    else: im.alpha_composite(out, (int(cx - c), int(cy - c)))

# ================================================================== the stadium: Konsa's slide out of it
P_LAND = SIM.def_xz(chop3d.T_LAND)
_d = SIM.def_xz(chop3d.T_LAND) - SIM.def_xz(chop3d.T_LAND - 0.1); DIR = _d / np.linalg.norm(_d)
HEAD = heading_of(DIR[0], DIR[1])
def slide_s(T):
    """Metres slid T real seconds after he lands: he speeds UP (the joke), 3 m/s to about 16 m/s."""
    return 3.0 * T + 2.2 * T * T if T > 0 else 0.0
def slide_pos(T): return P_LAND + DIR * slide_s(T)
TUN_Z = float(P_LAND[1] + DIR[1] / DIR[0] * (9.45 - P_LAND[0]))           # the tunnel sits where his line meets the end stand
def tunnel(im, cam):
    """A gap in the boards and a dark tunnel mouth under the end stand, on Konsa's line."""
    pt = Painter(); z = TUN_Z
    pt.quad([[7.49, 0, z - 1.6], [7.49, 0, z + 1.6], [7.49, 0.95, z + 1.6], [7.49, 0.95, z - 1.6]], (26, 30, 38), out=False)
    pt.quad([[9.44, 0, z - 1.9], [9.44, 0, z + 1.9], [9.44, 2.9, z + 1.9], [9.44, 2.9, z - 1.9]], (8, 8, 12))
    pt.box(9.3, 9.6, 2.9, 3.4, z - 2.2, z + 2.2, (204, 22, 40))
    pt.quad([[7.5, 0.01, z - 1.6], [9.44, 0.01, z - 1.9], [9.44, 0.01, z + 1.9], [7.5, 0.01, z + 1.6]], (60, 64, 70), out=False)
    pt.draw(im, cam)
def stadium(cam, tau, men_extra=(), att=True, gk=False, konsa_J=None, dof=1.6, ball=None, net=None, props_=()):
    """v58's film background (pitch, stands, crowd, goal), the tunnel, then the men."""
    bg = Image.new("RGB", (W, H)); V.pitch(bg, cam, gx=0.0, sky=V.SKY, stand=(20, 24, 36)); V.lines_extra(bg, cam); V.stands(bg, cam)
    tunnel(bg, cam); V.goal(bg, cam, gx=0.0)
    if dof > 0.3: bg = bg.filter(ImageFilter.GaussianBlur(dof))
    men = []
    if att: men.append((SIM.att(tau), MBG, "mbg"))
    if gk: men.append((V.keeper(tau), GK1, "gk"))
    if konsa_J is not None: men.append((konsa_J, KON, "konsa"))
    men += list(men_extra)
    b = V.ball_at(tau)[0] if ball is None else ball
    draw_men(bg, cam, men, balls=[(b, None)])
    if props_:
        pt = Painter()
        for J, what in props_: props(pt, J, what)
        pt.draw(bg, cam)
    if net is not None:
        bg = bg.convert("RGBA"); V.net_mesh(bg, cam, net); bg = bg.convert("RGB")
    return bg

# ================================================================== the edit
SEG = []
def seg(name, dur):
    def deco(cls):
        st = SEG[-1].end if SEG else 0.0
        cls.name, cls.start, cls.end = name, st, round((st + dur) * FPS) / FPS; SEG.append(cls()); return cls
    return deco
class Base:
    grade_k = 0.45
    def fx(s, u): return {}
    def nsub(s, u): return 1
    def slide(s, u): return None, 0.0          # (surface, speed m/s) for the scrape sound
    def metres(s, u): return None

Ramp = V.Ramp
# ------------------------------------------------------------------ A: the chop (hook)
@seg("A hook: Mbappe chops Konsa (real speed, a short slow-mo on the touch)", 2.5)
class Chop(Base):
    def __init__(s): s.R = Ramp(-1.25, [(0, 1.0), (1.05, 1.0), (1.25, 0.3), (1.6, 0.3), (1.8, 0.8), (2.5, 0.8)], 2.5)
    def tau(s, u): return s.R(u)
    def rate(s, u): return s.R.rate(u)
    def cam(s, u):
        tau = s.R(u); a, dd = SIM.att_l(tau), SIM.def_l(tau); m = (a + dd) / 2 + np.array([0.6, 0])
        k = sstep(0.9, 1.3, u)
        eye = SIM.W3([m[0] - lerp(1.5, 0.6, k), lerp(1.3, 0.9, k), m[1] - lerp(9.0, 4.6, k)]); look = SIM.W3([m[0], lerp(0.95, 0.6, k), m[1]])
        return V.cam9(eye, look, foc=lerp(2200, 1500, k), cy=1060)
    def frame(s, u):
        tau = s.R(u); c = s.cam(u); return stadium(c, tau, konsa_J=SIM.dfd(tau), dof=2.0)
    def over(s, im, u):
        hud(im)
        KT.tifo(im, "HOW FAR DID", W / 2, 470, size=V.fit("HOW FAR DID", 92), bg=WHITE, fg=INK, edge=RED)
        KT.tifo(im, "KONSA SLIDE?", W / 2, 610, size=V.fit("KONSA SLIDE?", 92), bg=YEL, fg=INK, edge=RED)
        caps(im, u, [(0.0, "MBAPPÉ"), (0.7, "CHOPS KONSA")])

# ------------------------------------------------------------------ B: he goes down, and does not stop
@seg("B Konsa lands and keeps sliding; the match nearly freezes", 2.4)
class Down(Base):
    def __init__(s):
        s.R = Ramp(0.42, [(0, 0.5), (0.7, 0.5), (0.9, 0.06), (2.4, 0.03)], 2.4); s.ul = s.R.inv(chop3d.T_LAND)
    def tau(s, u): return s.R(u)
    def rate(s, u): return s.R.rate(u)
    def T(s, u): return u - s.ul          # real seconds since he landed
    def kj(s, u):
        tau = s.R(u); T = s.T(u)
        if T <= 0: return SIM.dfd(tau)
        p = slide_pos(T); J0 = SIM.dfd(chop3d.T_LAND + 0.08); P = mix7(chop3d.D_LAND, SLIDE, sstep(0.0, 0.45, T))
        return konsa(p[0], p[1], HEAD, P, T, wob=sstep(0.2, 0.6, T))
    def cam(s, u):
        T = max(0.0, s.T(u)); p = slide_pos(T) if s.T(u) > 0 else SIM.def_xz(s.R(u))
        eye = [p[0] - 2.6, 0.75, p[1] + 4.6]; look = [p[0] + 1.0, 0.35, p[1]]
        return V.cam9(eye, look, foc=1500, cy=1080)
    def frame(s, u):
        tau = s.R(u); return stadium(s.cam(u), tau, konsa_J=s.kj(u), dof=2.4)
    def fx(s, u):
        k = s.T(u)
        if k < 0: return {}
        return dict(flash=0.5 * math.exp(-k / 0.07), shake=22 * math.exp(-k / 0.2), punch=1.0 + 0.05 * math.exp(-k / 0.25), seed=u)
    def slide(s, u): T = s.T(u); return ("grass", 3.0 + 4.4 * T) if T > 0 else (None, 0.0)
    def metres(s, u): return max(0.0, slide_s(s.T(u)))
    def over(s, im, u):
        hud(im, s.metres(u) if s.T(u) > 0.3 else None)
        caps(im, u, [(0.0, "KONSA GOES DOWN"), (1.2, "AND DOESN'T STOP")])

T_B_END = SEG[-1].end
T_B_SLID = SEG[-1].T(SEG[-1].end - SEG[-1].start)
# ------------------------------------------------------------------ C1: out through the end stand
def _t_tunnel():
    T = T_B_SLID
    while slide_pos(T)[0] < 11.0: T += 0.01
    return T - T_B_SLID
@seg("C1 wide: he slides past the frozen players, over the byline, through the boards into the tunnel", min(2.0, _t_tunnel() + 0.35))
class OutWide(Base):
    def T(s, u): return T_B_SLID + u
    def cam(s, u):
        p = slide_pos(s.T(u)); x = min(p[0], 5.5)
        return V.cam9([x - 4.0, 1.5, p[1] + 5.5], [x + 3.5, 0.6, p[1] - 0.8], foc=1100, cy=1050)
    def frame(s, u):
        p = slide_pos(s.T(u)); J = konsa(p[0], p[1], HEAD, SLIDE, s.T(u)) if p[0] < 10.2 else None
        return stadium(s.cam(u), 0.93, konsa_J=J, dof=0.6)
    def slide(s, u): return ("grass", 3.0 + 4.4 * s.T(u)) if slide_pos(s.T(u))[0] < 9.6 else ("tunnel", 3.0 + 4.4 * s.T(u))
    def metres(s, u): return slide_s(s.T(u))
    def over(s, im, u):
        hud(im, s.metres(u)); caps(im, u, [(0.0, "OUT OF THE"), (0.75, "STADIUM")])

# ------------------------------------------------------------------ C2: the street outside
def street(pt, x_lo=-30, x_hi=30):
    pt.quad([[x_lo, 0, -40], [x_hi, 0, -40], [x_hi, 0, 40], [x_lo, 0, 40]], (58, 62, 70), out=False, bias=50)
    pt.box(x_lo, x_hi, 0, 0.15, -6, -1.0, (128, 130, 136), out=False)                      # pavement by the stadium
    pt.box(x_lo, x_hi, 0, 0.15, 8.0, 12.0, (128, 130, 136), out=False)                     # far pavement
    for x in range(int(x_lo), int(x_hi), 4): pt.quad([[x, 0.01, 3.4], [x + 2, 0.01, 3.4], [x + 2, 0.01, 3.6], [x, 0.01, 3.6]], (236, 236, 230), out=False, bias=20)
    # the stadium's outside wall: red cladding, a white band, a gate (dark) he comes out of
    pt.box(x_lo, -1.8, 0, 14, -16, -6, (176, 24, 38)); pt.box(1.8, x_hi, 0, 14, -16, -6, (176, 24, 38))
    pt.box(-1.8, 1.8, 3.2, 14, -16, -6, (176, 24, 38))
    pt.quad([[-1.8, 0, -6.6], [1.8, 0, -6.6], [1.8, 3.2, -6.6], [-1.8, 3.2, -6.6]], (10, 10, 14), out=False, bias=-0.2)
    pt.box(x_lo, x_hi, 9.5, 10.3, -6.05, -5.95, (240, 240, 244), out=False)
    for x in (-12, -6, 6, 12): pt.box(x - 0.08, x + 0.08, 0, 5.0, 7.0, 7.16, (60, 64, 72)); pt.box(x - 0.5, x + 0.2, 4.9, 5.1, 6.9, 7.3, (60, 64, 72), top=(255, 230, 150))
    for x0, col in ((-9.0, (40, 90, 170)), (5.0, (230, 230, 236))):                       # two parked cars on the far side
        pt.box(x0, x0 + 4.2, 0.3, 1.1, 5.0, 6.8, col); pt.box(x0 + 1.0, x0 + 3.2, 1.1, 1.7, 5.15, 6.65, shade(col, 0.9), top=shade(col, 1.05))
        pt.quad([[x0 + 1.05, 1.15, 5.12], [x0 + 3.15, 1.15, 5.12], [x0 + 3.15, 1.65, 5.12], [x0 + 1.05, 1.65, 5.12]], (120, 170, 200), bias=-0.05)
        for wx in (x0 + 0.9, x0 + 3.3): pt.box(wx - 0.35, wx + 0.35, 0, 0.62, 4.95, 5.15, (20, 20, 24))
STREET_A = np.array([0.0, -7.2]); STREET_B = np.array([1.5, 10.5])
@seg("C2 the street: out of a gate in the stadium wall, across the road", 1.6)
class Street(Base):
    def T(s, u): return T_B_SLID + (SEG[2].end - SEG[2].start) + u
    def pos(s, u): k = u / 1.6; return STREET_A + (STREET_B - STREET_A) * (k * 0.85 + 0.15 * k * k)
    def cam(s, u): return V.cam9([3.4, 1.5, 7.6], [-0.4, 0.9, -3.0], foc=1150, cy=1000)
    def frame(s, u):
        im = Image.new("RGB", (W, H)); sky(im, (24, 32, 70), (90, 90, 140), 0, 1100); c = s.cam(u)
        pt = Painter(); street(pt); pt.draw(im, c)
        p = s.pos(u); d = STREET_B - STREET_A; J = konsa(p[0], p[1], heading_of(d[0], d[1]), SLIDE, u)
        draw_men(im, c, [(J, KON, "konsa")]); return im
    def slide(s, u): return ("road", 15.0)
    def metres(s, u): return slide_s(T_B_SLID + (SEG[2].end - SEG[2].start)) + 15 * u
    def over(s, im, u): hud(im, s.metres(u)); caps(im, u, [(0.0, "STILL SLIDING")])

# ------------------------------------------------------------------ D: the shop
_PROD = np.random.default_rng(7).integers(0, 8, 400)
PCOL = [(230, 60, 60), (250, 200, 40), (60, 140, 230), (80, 190, 110), (240, 140, 40), (200, 80, 180), (240, 240, 240), (120, 80, 50)]
def shop(pt):
    pt.quad([[-4, 0, -20], [4, 0, -20], [4, 0, 6], [-4, 0, 6]], (214, 216, 220), out=False, bias=50)
    for z in range(-20, 6, 2): pt.quad([[-4, 0.005, z], [4, 0.005, z], [4, 0.005, z + 0.04], [-4, 0.005, z + 0.04]], (190, 192, 198), out=False, bias=40)
    pt.quad([[-4, 4, -20], [-4, 0, -20], [4, 0, -20], [4, 4, -20]], (236, 232, 220), out=False, bias=40)          # back wall
    pt.quad([[-4, 4, -20], [4, 4, -20], [4, 4, 6], [-4, 4, 6]], (244, 244, 240), out=False, bias=40)              # ceiling
    for z in range(-18, 6, 4): pt.quad([[-0.6, 3.98, z], [0.6, 3.98, z], [0.6, 3.98, z + 1.6], [-0.6, 3.98, z + 1.6]], (255, 255, 250), out=False, bias=30)
    n = 0
    for side in (-1, 1):
        x0 = 1.05 * side; x1 = 2.0 * side; xa, xb = min(x0, x1), max(x0, x1)
        pt.box(xa, xb, 0, 2.0, -18, 2.0, (70, 80, 96))
        face = xa if side > 0 else xb
        for lvl in (0.15, 0.75, 1.35):
            for z in np.arange(-17.8, 1.8, 0.5):
                c = PCOL[_PROD[n % len(_PROD)]]; n += 1; hh = 0.3 + 0.15 * ((n * 7) % 3) / 2
                pt.quad([[face - side * 0.01, lvl, z], [face - side * 0.01, lvl, z + 0.42], [face - side * 0.01, lvl + hh, z + 0.42], [face - side * 0.01, lvl + hh, z]], c, 0.95, bias=-0.05, layer=1)
    pt.box(-0.95, -0.55, 0, 1.0, 0.2, 0.6, (200, 40, 50))                                  # the bag stand at the end of the aisle
SHOP_A = np.array([0.0, -14.0]); SHOP_B = np.array([0.15, 4.0]); T_GRAB = 1.45
@seg("D the shop: down the aisle towards us, grabs a bag at the end", 2.6)
class Shop(Base):
    def pos(s, u): k = u / 2.6; return SHOP_A + (SHOP_B - SHOP_A) * k
    def cam(s, u):
        p = s.pos(u); return V.cam9([0.7, 1.15, min(p[1] + 3.4, 5.6)], [p[0] * 0.5 - 0.1, 0.55, p[1] - 1.5], foc=1100, cy=1050)
    def frame(s, u):
        im = Image.new("RGB", (W, H), (236, 232, 220)); c = s.cam(u); pt = Painter(); shop(pt)
        p = s.pos(u); P = mix7(SLIDE, BAG, sstep(T_GRAB - 0.35, T_GRAB, u)); J = konsa(p[0], p[1], 90, P, u)
        if u < T_GRAB: pt.box(-0.85, -0.65, 1.0, 1.35, 0.3, 0.5, (214, 176, 120))
        pt.draw(im, c); draw_men(im, c, [(J, KON, "konsa")])
        if u >= T_GRAB: q = Painter(); props(q, J, "bag"); q.draw(im, c)
        texquad(im, c, ([-2.2, 3.6, -19.95], [2.2, 3.6, -19.95], [2.2, 2.7, -19.95], [-2.2, 2.7, -19.95]), tex_label("GROCERIES", 700, 140, (204, 22, 40), (255, 255, 255), 90))
        return im
    def slide(s, u): return ("tiles", 7.0)
    def metres(s, u): return 2400 + 7 * u * 60
    def over(s, im, u): hud(im, s.metres(u)); caps(im, u, [(0.0, "DOES THE"), (0.6, "WEEKLY SHOP"), (T_GRAB, "GRABS A BAG")])

# ------------------------------------------------------------------ E: home, sliding past the sofa, playing a game
def room(pt):
    pt.quad([[-3.2, 0, -3.2], [3.2, 0, -3.2], [3.2, 0, 6], [-3.2, 0, 6]], (150, 104, 66), out=False, bias=50)
    for x in np.arange(-3.2, 3.2, 0.4): pt.quad([[x, 0.004, -3.2], [x + 0.02, 0.004, -3.2], [x + 0.02, 0.004, 6], [x, 0.004, 6]], (120, 82, 50), out=False, bias=40)
    pt.quad([[-3.2, 2.8, -3.2], [-3.2, 0, -3.2], [3.2, 0, -3.2], [3.2, 2.8, -3.2]], (206, 196, 172), out=False, bias=40)          # back wall
    pt.quad([[-3.2, 2.8, 6], [-3.2, 0, 6], [-3.2, 0, -3.2], [-3.2, 2.8, -3.2]], (186, 176, 154), out=False, bias=40)              # left wall (the TV)
    pt.quad([[-1.6, 2.2, -3.19], [-1.6, 1.0, -3.19], [-0.2, 1.0, -3.19], [-0.2, 2.2, -3.19]], (30, 40, 80), bias=-0.1)            # window, night
    pt.quad([[-0.95, 2.2, -3.18], [-0.85, 2.2, -3.18], [-0.85, 1.0, -3.18], [-0.95, 1.0, -3.18]], (230, 230, 230), out=False, bias=-0.2)
    pt.quad([[-1.4, 0.006, -1.6], [1.2, 0.006, -1.6], [1.2, 0.006, 2.2], [-1.4, 0.006, 2.2]], (60, 110, 120), out=False, bias=30)   # rug
    # the sofa, facing the TV (its back to the right wall side)
    sc = (90, 100, 130)
    pt.box(1.5, 2.4, 0, 0.45, -1.3, 1.3, sc); pt.box(2.2, 2.6, 0, 1.0, -1.3, 1.3, sc); pt.box(1.5, 2.6, 0, 0.7, -1.6, -1.3, sc); pt.box(1.5, 2.6, 0, 0.7, 1.3, 1.6, sc)
    pt.box(1.6, 2.2, 0.45, 0.6, -1.2, -0.05, shade(sc, 1.15)); pt.box(1.6, 2.2, 0.45, 0.6, 0.05, 1.2, shade(sc, 1.15))
    # the TV on a low unit on the left wall
    pt.box(-3.2, -2.75, 0, 0.5, -1.2, 1.2, (60, 46, 36)); pt.box(-3.12, -3.0, 0.75, 1.85, -1.05, 1.05, (18, 18, 22))
    # the trophy cabinet on the back wall (comment bait: the UCL shelf is empty)
    pt.box(0.2, 1.4, 0, 2.0, -3.2, -2.75, (110, 80, 50))
    for y in (0.5, 1.0, 1.5): pt.box(0.28, 1.32, y, y + 0.04, -3.15, -2.8, (180, 150, 110))
    pt.quad([[0.28, 1.95, -2.74], [1.32, 1.95, -2.74], [1.32, 0.05, -2.74], [0.28, 0.05, -2.74]], (190, 220, 240), out=False, bias=-0.3)
    pt.box(2.6, 2.75, 0, 1.6, -2.9, -2.75, (60, 60, 66)); pt.cone(2.67, -2.82, 0.28, 1.45, 1.85, (250, 230, 170))   # lamp
ROOM_A = np.array([0.15, -2.4]); ROOM_B = np.array([0.35, 3.0])
@seg("E home: sliding past the sofa playing a video game on the TV", 3.3)
class Home(Base):
    def pos(s, u): return ROOM_A + (ROOM_B - ROOM_A) * (u / 3.3)
    def cam(s, u):
        k = u / 3.3; return V.cam9([lerp(1.1, 1.5, k), 1.5, lerp(5.2, 5.9, k)], [lerp(-1.3, -0.9, k), 0.85, lerp(-0.9, 0.4, k)], foc=1080, cy=1000)
    def frame(s, u):
        im = Image.new("RGB", (W, H), (206, 196, 172)); c = s.cam(u); pt = Painter(); room(pt); pt.draw(im, c)
        texquad(im, c, ([-2.99, 1.80, -1.0], [-2.99, 1.80, 1.0], [-2.99, 0.80, 1.0], [-2.99, 0.80, -1.0]), tex_game(u))
        texquad(im, c, ([0.45, 1.92, -2.73], [1.15, 1.92, -2.73], [1.15, 1.78, -2.73], [0.45, 1.78, -2.73]), tex_label("UCL TROPHIES", 520, 100, (40, 30, 22), (240, 210, 120), 48))
        p = s.pos(u); J = konsa(p[0], p[1], 90, PAD, u, wob=0.6)
        draw_men(im, c, [(J, KON, "konsa")]); q = Painter(); props(q, J, "pad"); q.draw(im, c)
        # the shopping bag rides next to him
        b = Painter(); bx, bz = p[0] - 0.55, p[1] + 0.2; b.box(bx - 0.17, bx + 0.17, 0, 0.36, bz - 0.08, bz + 0.08, (214, 176, 120)); b.draw(im, c)
        return im
    def slide(s, u): return ("wood", 1.5)
    def metres(s, u): return 3100 + 60 * u
    def over(s, im, u):
        hud(im, s.metres(u)); caps(im, u, [(0.0, "GOES HOME"), (0.9, "SLIDING..."), (1.7, "AND PLAYING GTA 6")])

# ------------------------------------------------------------------ F: the spaceship
RX, RZ, RR = 0.0, 0.0, 1.3
def pad(pt, lift=0.0, door_open=1.0):
    pt.quad([[-60, 0, -60], [60, 0, -60], [60, 0, 60], [-60, 0, 60]], (196, 168, 122), out=False, bias=80)
    pt.box(-4, 4, 0, 0.5, -4, 4, (130, 130, 136))
    for i in range(4):                                                                     # the launch tower
        pt.box(3.0, 3.2, 0, 18, -1.6 + i * 1.0, -1.4 + i * 1.0, (200, 60, 50)) if i in (0, 3) else None
    for y in range(2, 18, 3): pt.box(3.0, 3.2, y, y + 0.2, -1.6, 1.6, (200, 60, 50))
    y0 = 0.5 + lift
    pt.prism(RX, RZ, RR, y0, y0 + 13, (240, 240, 244), n=10, bands=[y0 + 8, y0 + 9])
    pt.cone(RX, RZ, RR, y0 + 13, y0 + 16.5, (226, 30, 48), n=10)
    for a in (0.6, 2.7, 4.8):
        cx, cz = RX + RR * math.cos(a), RZ + RR * math.sin(a); ex, ez = RX + 2.4 * math.cos(a), RZ + 2.4 * math.sin(a)
        pt.quad([[cx, y0, cz], [ex, y0 - 0.2, ez], [ex, y0 + 2.4, ez], [cx, y0 + 3.6, cz]], (200, 30, 44))
    # the door, on the ramp side (-x), and the ramp up to it
    da = math.pi; dx, dz = RX + RR * math.cos(da) - 0.02, RZ
    pt.quad([[dx, y0 + 3.0, dz - 0.5], [dx, y0 + 3.0, dz + 0.5], [dx, y0 + 4.8, dz + 0.5], [dx, y0 + 4.8, dz - 0.5]], (20, 22, 28) if door_open else (200, 200, 206), bias=-0.3)
    if lift < 0.05:
        pt.quad([[-9.5, 0.02, -0.7], [-1.35, 3.52, -0.7], [-1.35, 3.52, 0.7], [-9.5, 0.02, 0.7]], (150, 154, 160), bias=-0.1)
        pt.box(-9.5, -1.35, 0, 0.0001, -0.75, -0.7, (100, 104, 110))
def ramp_y(x): return float(np.clip((x + 9.5) / 8.15, 0, 1) * 3.5)
@seg("F1 onto a spaceship: up the ramp and in through the door", 1.9)
class Rocket1(Base):
    def pos(s, u):
        k = u / 1.6; x = lerp(-12.5, -1.3, min(1, k)); return x
    def cam(s, u): return V.cam9([-8.5, 1.5, 8.0], [-4.5, 3.2, 0.0], foc=820, cy=1150)
    def frame(s, u):
        im = Image.new("RGB", (W, H)); sky(im, (40, 40, 110), (250, 150, 90), 0, H); c = s.cam(u); stars(im, c)
        pt = Painter(); pad(pt); pt.draw(im, c)
        x = s.pos(u)
        if x < -1.5:
            y = ramp_y(x); P = dict(SLIDE); P["pitch"] = SLIDE["pitch"] + (-23 if -9.5 < x else 0)
            J = konsa(x, 0.0, 0.0, P, u); J = {k_: v_ + np.array([0, y, 0]) for k_, v_ in J.items()}
            draw_men(im, c, [(J, KON, "konsa")]); b = Painter(); h = J["handL"]; b.box(h[0] - 0.4, h[0] - 0.06, y, y + 0.36, 0.5, 0.66, (214, 176, 120)); b.draw(im, c)
        return im
    def slide(s, u): x = s.pos(u); return ("metal" if x > -9.5 else "sand", 9.0) if x < -1.5 else (None, 0.0)
    def metres(s, u): return 5200 + 9 * u
    def over(s, im, u): hud(im, s.metres(u)); caps(im, u, [(0.0, "ONTO A"), (0.55, "SPACESHIP")])
@seg("F2 lift-off", 1.7)
class Rocket2(Base):
    def lift(s, u): return 0.0 if u < 0.35 else 6.0 * (u - 0.35) ** 2
    def cam(s, u): return V.cam9([-14.0, 1.4, 20.0], [0.0, 6.0 + 0.8 * s.lift(u), 0.0], foc=900, cy=1000)
    def frame(s, u):
        im = Image.new("RGB", (W, H)); sky(im, (40, 40, 110), (250, 150, 90), 0, H); c = s.cam(u); stars(im, c)
        pt = Painter(); L = s.lift(u); pad(pt, lift=L, door_open=0.0)
        rng = np.random.default_rng(int(u * 30))
        if u > 0.15:                                                                     # flame and smoke, flat colours
            fl = 2.5 + 2.0 * min(1, (u - 0.15) * 3) + rng.uniform(0, 0.8)
            pt.cone(RX, RZ, 1.0, 0.5 + L, 0.5 + L - fl, (255, 160, 40), n=8); pt.cone(RX, RZ, 0.6, 0.5 + L, 0.5 + L - fl * 0.6, (255, 236, 140), n=8)
        pt.draw(im, c)
        if u > 0.2:
            d = ImageDraw.Draw(im)
            for i in range(26):
                a = rng.uniform(0, 2 * math.pi); r = rng.uniform(1.5, 3 + 8 * (u - 0.2)); P = [RX + r * math.cos(a), rng.uniform(0, 2.0), RZ + r * math.sin(a)]
                q = c.p(P); rr = c.foc * rng.uniform(0.8, 1.8) / q[2]
                if q[2] > 0.5: g = int(rng.uniform(200, 240)); d.ellipse([q[0] - rr, q[1] - rr * 0.7, q[0] + rr, q[1] + rr * 0.7], fill=(g, g, g - 6), outline=OUTL, width=2)
        return im
    def fx(s, u): return dict(shake=6 * sstep(0.15, 0.4, u), seed=u)
    def metres(s, u): return 5220 + 800 * max(0, u - 0.35) ** 2 * 50
    def over(s, im, u): hud(im, s.metres(u)); caps(im, u, [(0.0, "SPACESHIP"), (0.45, "STILL SLIDING")])

# ------------------------------------------------------------------ G: the moon, and the flag
_CR = np.random.default_rng(31)
CRATERS = [(_CR.uniform(-30, 60), _CR.uniform(-25, 8), _CR.uniform(0.8, 3.5)) for _ in range(40)]
def moon_ground(pt):
    pt.quad([[-80, 0, -120], [140, 0, -120], [140, 0, 30], [-80, 0, 30]], (150, 150, 156), out=False, bias=200)
    for cx, cz, r in CRATERS:
        n = 10; ring = [[cx + r * math.cos(2 * math.pi * i / n), 0.01, cz + r * 0.9 * math.sin(2 * math.pi * i / n)] for i in range(n)]
        pt.P.append(([np.array(p) for p in ring], (118, 118, 126), True, 60.0, True))
        inner = [[cx + 0.7 * r * math.cos(2 * math.pi * i / n), 0.02, cz - 0.1 * r + 0.7 * r * 0.9 * math.sin(2 * math.pi * i / n)] for i in range(n)]
        pt.P.append(([np.array(p) for p in inner], (134, 134, 142), False, 59.0, True))
MOON_X0, MOON_V = -6.0, 4.0; T_PLANT = 1.05
def moon_x(u): return MOON_X0 + MOON_V * u
FLAG_X = None
@seg("G1 the moon: he slides along the dust and plants the Arsenal flag as he goes", 2.4)
class Moon1(Base):
    def cam(s, u):
        x = moon_x(u); return V.cam9([x - 0.6, 1.0, 5.2], [x + 0.8, 0.75, 0.0], foc=1100, cy=1050)
    def frame(s, u):
        im = Image.new("RGB", (W, H), (4, 6, 14)); c = s.cam(u); stars(im, c)
        e = c.p([c.e[0] + 30, 26, -60]); earth(im, e[0], e[1], 120, spin=0.2)
        pt = Painter(); moon_ground(pt); x = moon_x(u)
        pt.quad([[MOON_X0 - 4, 0.012, -0.25], [x - 0.3, 0.012, -0.25], [x - 0.3, 0.012, 0.25], [MOON_X0 - 4, 0.012, 0.25]], (124, 124, 132), out=False, bias=50)   # his track in the dust
        fx_ = moon_x(T_PLANT) - 0.2; up = sstep(T_PLANT, T_PLANT + 0.18, u)
        cloth = flag_at(pt, im, (fx_, -0.7), up, wave=u * 5) if u >= T_PLANT else None
        pt.draw(im, c)
        if cloth: texquad(im, c, cloth, tex_flag())
        P = mix7(SLIDE, REACH, sstep(T_PLANT - 0.3, T_PLANT - 0.05, u) * (1 - sstep(T_PLANT + 0.1, T_PLANT + 0.45, u)))
        J = konsa(x, 0.0, 0.0, P, u)
        d = ImageDraw.Draw(im)
        for i in range(8):                                                               # dust kicked up behind him (flat grey puffs)
            a = (u * 7 + i * 0.37) % 1.0; q = c.p([x - 0.3 - a * 1.6, 0.1 + a * 0.5 * (i % 3) / 2, (i % 4 - 1.5) * 0.15])
            r = c.foc * (0.05 + 0.08 * a) / q[2]; g = int(170 - 30 * a); d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=(g, g, g + 4))
        draw_men(im, c, [(J, KON, "konsa")])
        if T_PLANT - 0.3 < u < T_PLANT:                                                  # the flag in his hand on the way down
            h = J["handR"]; q = Painter(); q.box(h[0] - 0.03, h[0] + 0.03, h[1] - 0.6, h[1] + 0.6, h[2] - 0.03, h[2] + 0.03, (220, 220, 226)); q.draw(im, c)
        return im
    def slide(s, u): return ("moon", MOON_V)
    def metres(s, u): return 384_400_000 + MOON_V * u
    def over(s, im, u): hud(im, s.metres(u)); caps(im, u, [(0.0, "SLIDES ON"), (0.45, "THE MOON"), (T_PLANT, "PLANTS THE FLAG")])
@seg("G2 the flag stands; he slides off over the horizon, the Earth up in the sky", 1.7)
class Moon2(Base):
    def cam(s, u):
        fx_ = moon_x(T_PLANT) - 0.2; return V.cam9([fx_ - 2.4, 1.0, 3.4], [fx_ + 1.4, 1.5, -1.0], foc=1000, cy=1100)
    def frame(s, u):
        im = Image.new("RGB", (W, H), (4, 6, 14)); c = s.cam(u); stars(im, c)
        e = c.p([c.e[0] + 40, 30, -50]); earth(im, e[0], e[1], 150, spin=0.25 + u * 0.05)
        pt = Painter(); moon_ground(pt); fx_ = moon_x(T_PLANT) - 0.2; x = fx_ + 2.6 + 1.2 * u; z = -0.4 - 5.0 * u - 3.0 * u * u
        pt.quad([[fx_ - 6, 0.012, -0.25], [fx_ + 2.6, 0.012, -0.25], [x, 0.012, z], [fx_ + 2.6, 0.012, 0.25]], (124, 124, 132), out=False, bias=50)
        cloth = flag_at(pt, im, (fx_, -0.7), 1.0, wave=(2.4 + u) * 5); pt.draw(im, c); texquad(im, c, cloth, tex_flag())
        draw_men(im, c, [(konsa(x, z, heading_of(1.2, -5.0 - 6.0 * u), SLIDE, u), KON, "konsa")]); return im
    def slide(s, u): return ("moon", MOON_V * 0.6)
    def metres(s, u): return 384_400_000 + MOON_V * (2.4 + u)
    def over(s, im, u): hud(im, s.metres(u)); caps(im, u, [(0.0, "FOR ARSENAL")])

# ------------------------------------------------------------------ H: across space, back to Earth
@seg("H space: he slides across space, the Earth grows", 2.4)
class Space(Base):
    def cam(s, u): return V.cam9([-3.2, 0.9, 2.6], [0.4, 0.5, 0.0], foc=1100, cy=1000)
    def frame(s, u):
        im = Image.new("RGB", (W, H), (3, 4, 10)); c = s.cam(u)
        d = ImageDraw.Draw(im)
        for st, b in zip(_STARS, _SB):                                                   # stars stream past: he is moving
            z = st @ c.f
            if z < 0.05: continue
            x = W / 2 + c.foc * (st @ c.r) / z; y = c.cy - c.foc * (st @ c.u) / z; x = (x - u * 900 * b) % (W + 200) - 100
            r = 1.2 + 2 * b * b; d.line([(x, y), (x + 30 * b, y)], fill=(int(150 + 100 * b),) * 3, width=max(1, int(r)))
        k = eout(u / 2.4); r = lerp(60, 900, k ** 2.2); earth(im, lerp(820, 600, k), lerp(560, 1250, k ** 2), r, spin=0.3 + u * 0.2)
        mo = 1 - sstep(0, 1.2, u);
        if mo > 0: ImageDraw.Draw(im).ellipse([60 - 80 * u, 1500 - 60 * mo, 60 + 120 * mo - 80 * u, 1500 + 60 * mo], fill=(170, 170, 176))
        P = dict(SLIDE); J = konsa(0.0, 0.0, -20 + 25 * u, P, u * 0.6, wob=1.5)
        draw_men(im, c, [(J, KON, "konsa")]); return im
    def slide(s, u): return ("moon", 4.0 * (1 - sstep(0.0, 0.9, u))) if u < 0.9 else (None, 0.0)     # the moon scrape fades: space is quiet, not cut
    def metres(s, u): return 384_400_000 + 384_400_000 * sstep(0, 2.4, u)
    def over(s, im, u): hud(im, s.metres(u)); caps(im, u, [(0.0, "BACK ACROSS"), (0.55, "SPACE"), (1.3, "TO EARTH")])

# ------------------------------------------------------------------ I: he lands back in the box, Mbappe scores
LAND_SPOT = SIM.def_xz(1.6)
@seg("I1 he drops back out of the sky onto the pitch and slides to his spot, as Mbappe shoots", 1.9)
class Land(Base):
    def __init__(s): s.R = Ramp(0.90, [(0, 0.02), (1.1, 0.02), (1.25, 0.5), (1.9, 0.5)], 1.9)
    def tau(s, u): return s.R(u)
    def rate(s, u): return s.R.rate(u)
    def kpos(s, u):
        k = clamp(u / 0.75); y = 30 * (1 - k) ** 2
        p = LAND_SPOT - DIR * 4.0 * (1 - sstep(0.75, 1.5, u)); return p, y
    def kj(s, u):
        p, y = s.kpos(u); J = konsa(p[0], p[1], HEAD, SLIDE if u > 0.75 else mix7(SLIDE, chop3d.D_GO, 0.5), u, wob=1.0 if u < 1.4 else 0.2)
        return {k_: v_ + np.array([0, y, 0]) for k_, v_ in J.items()}
    def cam(s, u):
        k = sstep(1.0, 1.9, u)            # from behind Mbappe, looking at goal: Konsa drops in ahead, on the right
        return V.cam9([-19.5, lerp(3.0, 2.4, k), 19.0], [-6.5, lerp(1.6, 0.7, k), 9.5], foc=lerp(1050, 1150, k), cy=820)
    def frame(s, u):
        tau = s.R(u); return stadium(s.cam(u), tau, konsa_J=s.kj(u), gk=True, dof=1.0)
    def fx(s, u):
        k = u - 0.75
        if k < 0: return {}
        return dict(flash=0.6 * math.exp(-k / 0.07), shake=30 * math.exp(-k / 0.22), punch=1.0 + 0.06 * math.exp(-k / 0.25), seed=u)
    def slide(s, u): return ("grass", 6.0 * (1 - sstep(0.75, 1.5, u))) if u > 0.75 else (None, 0.0)
    def metres(s, u): return 768_800_000 + (4 * sstep(0.75, 1.5, u))
    def over(s, im, u):
        hud(im, s.metres(u)); caps(im, u, [(0.0, "LANDS BACK"), (0.75, "JUST IN TIME"), (1.25, "FOR THIS")])
@seg("I2 the finish from behind the net: near post past Raya, 3-1", 2.6)
class Finish(Base):
    def __init__(s): s.R = Ramp(T_SHOT - 0.06, [(0, 0.6), (0.4, 0.45), (2.6, 0.45)], 2.6)
    def tau(s, u): return s.R(u)
    def rate(s, u): return s.R.rate(u)
    def t_net(s): return s.R.inv(T_ARRIVE + 0.16)
    def cam(s, u):
        m = eout(min(1.0, u / 2.2)); return V.cam9([3.4 + 0.25 * m, 0.95, 2.2 + 0.2 * m], [-6.0, 0.5, 5.0], foc=1250 + 200 * m, cy=1000)
    def frame(s, u):
        tau = s.R(u); c = s.cam(u); b, bulge = V.ball_at(tau)
        J = konsa(LAND_SPOT[0], LAND_SPOT[1], HEAD, SLIDE, 0.0, wob=0.0)
        return stadium(c, tau, konsa_J=J, gk=True, dof=1.6, ball=b, net=bulge)
    def fx(s, u):
        k = u - s.t_net()
        if k < 0: return {}
        return dict(shake=12 * math.exp(-k / 0.2), punch=1.0 + 0.05 * math.exp(-k / 0.3), seed=u)
    def over(s, im, u):
        k = u - s.t_net(); scored = k > 0
        hud(im, 768_800_004, score="1-3" if scored else "1-2", clock="18:54" if scored else "18:53")
        if scored:
            V.stamp(im, "3-1", k * 2.5, 600, size=210, bg=RED, rot=-3)
        else: caps(im, u, [(0.0, "MBAPPÉ")])

# ------------------------------------------------------------------ J: payoff
@seg("J payoff: Konsa sat on the grass with his bag; the time it all took", 3.0)
class Payoff(Base):
    def cam(s, u):
        p = LAND_SPOT; k = sstep(0, 3.0, u)
        return V.cam9([p[0] + lerp(2.6, 2.0, k), lerp(0.9, 0.7, k), p[1] + lerp(2.6, 2.0, k)], [p[0], 0.45, p[1]], foc=lerp(1300, 1500, k), cy=1100)
    def frame(s, u):
        J = konsa(LAND_SPOT[0], LAND_SPOT[1], HEAD, SLIDE, 0.0, wob=0.0)
        im = stadium(s.cam(u), 2.4, konsa_J=J, att=False, dof=2.6, ball=np.array([0.8, 0.11, 2.9]))
        c = s.cam(u); b = Painter(); bx, bz = LAND_SPOT[0] - 0.2, LAND_SPOT[1] + 0.6
        b.box(bx - 0.17, bx + 0.17, 0, 0.36, bz - 0.08, bz + 0.08, (214, 176, 120))
        cx_, cz_ = LAND_SPOT[0] + 0.55, LAND_SPOT[1] + 0.45; b.box(cx_ - 0.09, cx_ + 0.09, 0, 0.06, cz_ - 0.13, cz_ + 0.13, (34, 36, 44))   # the controller, on the grass
        b.draw(im, c); return im
    def over(s, im, u):
        hud(im, 768_800_004, score="1-3", clock="18:54")
        KT.tifo(im, "TIME IT TOOK:", W / 2, 470, size=72, bg=WHITE, fg=INK, edge=RED) if u > 0.1 else None
        if u > 0.6: V.stamp(im, "1.5 SECONDS", (u - 0.6) * 3, 640, size=120, bg=YEL, fg=INK, rot=-2)
        caps(im, u, [(1.4, "SUBBED OFF"), (2.0, "AT HALF-TIME")])

# ------------------------------------------------------------------ K: end card (the v22 Discord pop-up, logo by brand_big)
@seg("K end card", 2.2)
class EndCard(Base):
    grade_k = 0.0
    _bg = None; logo = None
    def frame(s, u):
        if EndCard._bg is None:
            a = Image.fromarray(grade(np.asarray(SEG[-2].frame(3.0), np.float32)).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18))
            EndCard._bg = Image.blend(a, Image.new("RGB", (W, H), (10, 12, 22)), 0.6)
        return EndCard._bg
    def fx(s, u): return dict(punch=1.0 + 0.02 * u / 2.2)
    def over(s, im, u):
        KT.big_text(im, "STILL", W / 2, 430, 120, fg=WHITE, name="e1"); KT.big_text(im, "SLIDING", W / 2, 600, 150, fg=YEL, name="e2")
        V.tifo(im, "DISCUSS IT WITH US", 820, size=62, k=min(1, u * 3 + 0.34))
        V.tifo(im, "+ JOIN THE CLOSED BETA", 930, size=58, bg=RED, fg=WHITE, edge=INK, k=(u - 0.15) * 3)
        if u > 0.4: V.chip(im, "LINK IN BIO", W / 2, 1030, size=40, bg=YEL, fg=INK, anchor="c")
        if EndCard.logo is None:
            Lg = Image.new("RGBA", (W, 200), (0, 0, 0, 0)); brand_big(Lg, cx=W // 2, y=40, icon=104, size=58); EndCard.logo = Lg
        im.alpha_composite(EndCard.logo, (0, 1180))

# ================================================================== frames
def seg_at(t):
    for s in SEG:
        if s.start <= t < s.end: return s
    return SEG[-1]
TOTAL = SEG[-1].end
def frame_at(t):
    s = seg_at(t); u = t - s.start
    arr = np.asarray(s.frame(u), np.float32)
    im = post(arr, grade_k=s.grade_k, **s.fx(u)); s.over(im, u)
    return im.convert("RGB")
def render_range(args):
    i0, i1, out = args
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for i in range(i0, i1): p.stdin.write(frame_at(i / FPS).tobytes())
    p.stdin.close(); p.wait(); return out
def picture():
    n = int(round(TOTAL * FPS)); procs = int(arg("--procs", "4")); os.makedirs(REC + "/parts", exist_ok=True)
    cuts = np.linspace(0, n, procs * 4 + 1).astype(int)
    jobs = [(cuts[i], cuts[i + 1], f"{REC}/parts/p{i:02d}.mp4") for i in range(len(cuts) - 1)]
    with Pool(procs) as pool: outs = pool.map(render_range, jobs)
    lst = REC + "/parts/list.txt"; open(lst, "w").write("".join(f"file '{o}'\n" for o in outs))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", REC + "/picture.mp4"], check=True)
    print(REC + "/picture.mp4", n, "frames")
def stills(ts):
    for t in ts: p = f"{SCR}/still_{float(t):05.2f}.jpg"; frame_at(float(t)).save(p, quality=90); print(p)
def _sheet_job(t): return frame_at(float(t)).resize((270, 480), Image.LANCZOS)
def sheet(step=1.0, name="sheet.jpg", cols=8, w=270, t0=0.0, t1=None):
    ts = np.arange(t0, t1 or TOTAL, step); h = int(w * H / W); rows = int(math.ceil(len(ts) / cols))
    with Pool(4) as pool: ims = pool.map(_sheet_job, list(ts))
    S = Image.new("RGB", (cols * w, rows * (h + 24)), (30, 30, 30)); d = ImageDraw.Draw(S)
    for i, (t, im) in enumerate(zip(ts, ims)):
        x, y = (i % cols) * w, (i // cols) * (h + 24); S.paste(im.resize((w, h), Image.LANCZOS), (x, y + 24)); d.text((x + 6, y + 2), f"{t:.2f}s", font=PX(16), fill=WHITE)
    S.save(f"{SCR}/{name}", quality=88); print(f"{SCR}/{name}")

# ================================================================== sound: only what is on screen
SR = 48000
load, resample, lowpass = V.load, V.resample, V.lowpass
def bandpass(x, lo, hi):
    from scipy.signal import butter, sosfilt
    return sosfilt(butter(2, [lo, hi], btype="band", fs=SR, output="sos"), x).astype(np.float32)
def scrape(surface, n, rng):
    """The slide under him, made here from noise, per floor: grass swish, road grit, squeaky shop tiles, wood, a metal ramp, moon dust."""
    x = rng.normal(0, 1, n).astype(np.float32); t = np.arange(n) / SR
    if surface == "grass": y = bandpass(x, 300, 2600) * 0.9
    elif surface == "tunnel": y = bandpass(x, 200, 1800) * 0.8
    elif surface == "road":
        y = bandpass(x, 500, 5000) * 0.9; cr = (rng.random(n) < 0.002).astype(np.float32) * rng.normal(0, 4, n).astype(np.float32); y += bandpass(cr, 1500, 7000)
    elif surface == "tiles":
        y = bandpass(x, 800, 4000) * 0.5 + 0.35 * np.sin(2 * np.pi * (1100 + 140 * np.sin(2 * np.pi * 7 * t)) * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 3.1 * t)) ** 2
    elif surface == "wood": y = bandpass(x, 150, 1600) * 0.8
    elif surface == "metal":
        y = bandpass(x, 400, 3000) * 0.5 + 0.3 * np.sin(2 * np.pi * 210 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 14 * t))) + 0.15 * np.sin(2 * np.pi * 333 * t)
    elif surface == "sand": y = bandpass(x, 600, 6000) * 0.7
    elif surface == "moon": y = lowpass(x, 350) * 1.4
    else: y = np.zeros(n, np.float32)
    return y.astype(np.float32)
def rocket(n):
    rng = np.random.default_rng(5); x = rng.normal(0, 1, n).astype(np.float32); t = np.arange(n) / SR
    y = lowpass(x, 500) * 2.2 + lowpass(x, 120) * 3.0 + 0.2 * bandpass(x, 1000, 4000)
    return (y * np.clip(t / 0.25, 0, 1)).astype(np.float32)
def tv_engine(n):
    t = np.arange(n) / SR; f = 95 + 25 * np.sin(2 * np.pi * 0.7 * t)
    return (0.12 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))).astype(np.float32)
def sound():
    N = int(TOTAL * SR); mix = np.zeros(N + SR * 4, np.float32); rng = np.random.default_rng(62)
    def put(x, t, gain):
        i = int(t * SR)
        if 0 <= i < N: m = min(len(x), N + SR * 4 - i); mix[i:i + m] += x[:m] * gain
    # the slide: one continuous scrape, its floor and loudness read from each segment, block by block (20 ms, crossfaded)
    blk = int(0.02 * SR); prev = None; env = np.zeros(N, np.float32); out = np.zeros(N, np.float32)
    for s in SEG:
        i0, i1 = int(s.start * SR), int(s.end * SR); sur_cache = {}
        for i in range(i0, i1, blk):
            sur, v = s.slide((i - i0) / SR)
            if sur is None or v <= 0: continue
            if sur not in sur_cache: sur_cache[sur] = scrape(sur, i1 - i0 + blk, rng)
            g = min(1.0, 0.35 + v / 12.0) * min(1.0, v / 2.0); seg_ = sur_cache[sur][i - i0:i - i0 + blk]; out[i:i + len(seg_)] += seg_[:max(0, min(blk, N - i))] * g
    sm = np.convolve(np.abs(out), np.ones(960) / 960, mode="same"); out = out * (np.convolve((sm > 1e-4).astype(np.float32), np.ones(960) / 960, mode="same"))
    mix[:N] += out * 0.55
    # the stadium crowd under the pitch shots only, slowed with the picture
    bed = V.crowd_bed(int(TOTAL * SR) + SR); tt = np.arange(N) / SR
    lvl = np.zeros(N, np.float32); rate = np.ones(N, np.float32)
    for s in SEG:
        m = (tt >= s.start) & (tt < s.end)
        if isinstance(s, (Chop, Down, OutWide, Land, Finish, Payoff)): lvl[m] = 1.0 if not isinstance(s, Payoff) else 0.7
        if isinstance(s, EndCard): lvl[m] = np.clip(0.5 - (tt[m] - s.start) / 2.0, 0, 1)
        if isinstance(s, Space): lvl[m] = 0.6 * np.clip((tt[m] - (s.end - 0.7)) / 0.7, 0, 1)      # the stadium comes up as the Earth fills the frame
        if hasattr(s, "rate"):
            uu = tt[m][::480] - s.start; rr = np.array([s.rate(u) for u in uu]); rate[m] = np.interp(tt[m] - s.start, uu, rr)
        if isinstance(s, OutWide): rate[m] = 0.03
    lvl = np.convolve(lvl, np.ones(2400) / 2400, mode="same").astype(np.float32)
    ar = np.maximum(0.45, rate) ** 0.8; pos = np.concatenate([[0], np.cumsum(ar[:-1])]); b = np.interp(pos, np.arange(len(bed)), bed).astype(np.float32)
    k = np.clip((1 - ar) / 0.55, 0, 1); b = b * (1 - k) + lowpass(b, 800) * k * 1.5; mix[:N] += b * lvl * 0.45
    kick_s, kick_h, net, cheer = (load(SFX + f) for f in ("kick-soft.mp3", "kick-hard.mp3", "goal-net.mp3", "crowd-cheer-stadium.mp3"))
    def ev(s, tau, x, gain, minrate=0.35):
        u = s.tg_inv(tau)
        if u is None: return
        r = max(minrate, min(1.0, s.rate(u))); put(resample(x, r), s.start + u, gain)
    for s in SEG:
        if not hasattr(s, "tau"): continue
        for tau in np.arange(-1.3, -0.22, 1 / (2 * 1.7)): ev(s, tau, V.step_sound(int(abs(tau) * 100) % 97), 0.28)
        for tau in np.arange(-1.3 + 0.08, 0.30, 1 / (2 * 1.7)): ev(s, tau, V.step_sound(int(abs(tau) * 100 + 7) % 97, 0.8), 0.22)
        ev(s, chop3d.T_PUSH, kick_s, 0.35); ev(s, chop3d.T_PLANT, V.step_sound(5, 1.6), 0.55); ev(s, chop3d.T_CONTACT, kick_s, 1.0)
        if isinstance(s, Down): ev(s, chop3d.T_SKID - 0.05, V.skid_sound(0.3), 0.6); put(V.thud_sound(), s.start + s.ul, 1.0)
        ev(s, T_SHOT, kick_h, 0.9); ev(s, T_ARRIVE + 0.16, net, 0.9, minrate=0.6)
        if isinstance(s, Finish): ev(s, T_ARRIVE + 0.2, cheer, 0.6, minrate=0.85)
    for s in SEG:
        if isinstance(s, Land): put(V.thud_sound(), s.start + 0.75, 1.1)
        if isinstance(s, Home): put(tv_engine(int((s.end - s.start) * SR)), s.start, 0.5)
        if isinstance(s, Rocket2): put(rocket(int((s.end - s.start - 0.15) * SR) + SR // 2), s.start + 0.15, 0.55)
        if isinstance(s, Moon1): put(lowpass(V.thud_sound(), 400), s.start + T_PLANT + 0.1, 0.8)
        if isinstance(s, Shop): put(lowpass(np.random.default_rng(2).normal(0, 1, int(0.18 * SR)).astype(np.float32), 3000) * np.exp(-np.arange(int(0.18 * SR)) / SR / 0.05).astype(np.float32), s.start + T_GRAB, 0.35)   # the paper bag
    mix = mix[:N]; fo = int(0.4 * SR); mix[-fo:] *= np.linspace(1, 0, fo)
    import soundfile as sf
    sf.write(REC + "/sound_raw.wav", mix / max(1.0, float(np.abs(mix).max()) / 0.95), SR, subtype="FLOAT"); print(REC + "/sound_raw.wav")
def _tg_inv(self, tau):
    us = np.arange(0, self.end - self.start, 1 / 600.0); ts = np.array([self.tau(u) for u in us])
    if ts[0] > tau or ts.max() < tau: return None
    return float(us[np.nonzero(ts >= tau)[0][0]])
for _s in SEG:
    if hasattr(_s, "tau"): _s.tg_inv = _tg_inv.__get__(_s)
def mux():
    V.loudnorm(REC + "/sound_raw.wav", REC + "/sound.wav")
    out = REC + "/v62-konsa-troll.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", REC + "/picture.mp4", "-i", REC + "/sound.wav", "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    print(out); print("\n".join(l.strip() for l in r.splitlines() if l.strip().startswith(("I:", "Peak:"))))

# ================================================================== cover: short-cover style, a huge hook, a made 3D still
def cover():
    s = SEG[[type(x).__name__ for x in SEG].index("Moon2")]
    im = Image.fromarray(grade(np.asarray(s.frame(0.6), np.float32), 0.35).astype(np.uint8)).convert("RGBA")
    d = ImageDraw.Draw(im)
    for t, cy, size, col in (("STILL", 420, 230, WHITE), ("SLIDING", 640, 250, YEL)):
        f = PX(V.fit(t, size, maxw=W - 110)); d.text((W / 2 + 8, cy + 12), t, font=f, fill=(0, 0, 0), anchor="mm")
        d.text((W / 2, cy), t, font=f, fill=col, anchor="mm", stroke_width=9, stroke_fill=DARK)
    KT.tifo(im, "KONSA, AFTER THE MBAPPÉ CHOP", W / 2, 820, size=V.fit("KONSA, AFTER THE MBAPPÉ CHOP", 48), bg=WHITE, edge=RED)
    V.chip(im, "ILLUSTRATION", W - 80, 900, size=22, anchor="r")
    brand_big(im, cx=W // 2, y=1660, icon=96, size=54)
    out = REC + "/cover.jpg"; im.convert("RGB").save(out, quality=94); print(out)
    im.convert("RGB").resize((200, 356), Image.LANCZOS).save(SCR + "/cover_grid.jpg")

if __name__ == "__main__":
    os.makedirs(SCR, exist_ok=True); os.makedirs(REC, exist_ok=True)
    if "--list" in ARGS:
        for s in SEG: print(f"{s.start:6.2f} - {s.end:6.2f}  {s.name}")
        print("total", TOTAL)
    if "--still" in ARGS: stills([a for a in ARGS[ARGS.index("--still") + 1:] if not a.startswith("--")])
    if "--picture" in ARGS or "--all" in ARGS: picture()
    if "--sound" in ARGS or "--all" in ARGS: sound()
    if "--mux" in ARGS or "--all" in ARGS: mux()
    if "--cover" in ARGS or "--all" in ARGS: cover()
    if "--sheet" in ARGS or "--all" in ARGS: sheet(); sheet(0.25, "sheet_4fps.jpg", cols=10, w=180)
