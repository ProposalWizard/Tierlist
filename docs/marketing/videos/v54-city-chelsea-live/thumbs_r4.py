"""thumbs_r4: thumbnail lab round R4 for ONE title, "Alonso Just Exposed Maresca's Weak Spot" (Man City 3-3 Chelsea, 12 Dec 2026).

Harry (12 Dec): "a tonne of different options just for our chosen title ... both managers' faces on screen, circled top down.
No 3D models in the thumb, but can use Higgsfield. Perfectly copy some of the thumbs pixel by pixel."

Every variant = both managers' real photo cut-outs (thumbs/faces, never AI, never altered) + a TOP-DOWN board drawn here
(PIL, positions in metres from moments/m1, m5, m6 copied below) with the free Chelsea man ringed red and the City men who
lost him marked yellow (yellow halo + dashed line to the ball = watching the ball) + 1-3 big words that do not repeat the title.
Some boards sit on Higgsfield backgrounds (texture only: grass, chalk, navy board, an empty pitch photo; no people, no text).
Clones (c1-c6) copy a reference thumbnail's layout, measured on a 1280x720 grid of the reference.

  python3 thumbs_r4.py            render every variant + a comparison sheet (full + 320 px)
  python3 thumbs_r4.py r4_01 ...  render some

Images go to .recordings/v54-live/thumbs-r4/ (never committed). Higgsfield backgrounds: thumbs-r4/_bg/{grass,chalk,navy,photo}.jpg.
"""
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO = "/home/user/Tierlist"; REC = REPO + "/.recordings"
OUT = REC + "/v54-live/thumbs-r4"; FACES = REC + "/v54-live/thumbs/faces"; BGD = OUT + "/_bg"; FD = REC + "/fonts"
W, H = 1280, 720
RED, YEL, WHITE, DARK, BLACK = (233, 40, 60), (255, 214, 60), (255, 255, 255), (12, 12, 18), (0, 0, 0)
CITY, CITY_RIM = (108, 171, 221), (255, 255, 255)
CHE, CHE_RIM = (24, 24, 28), (245, 245, 245)   # Chelsea wore black; white rim so yellow means only "watching the ball"
CHE_GOLD = (236, 196, 48)
GK, GK_RIM = (255, 150, 30), (30, 20, 10)
NAVY = (12, 26, 66); ROYAL = (28, 62, 214)
FONTS = {"pop": "Poppins-ExtraBold", "popb": "Poppins-Bold", "ita": "Poppins-SemiBoldItalic", "anton": "Anton-Regular",
         "mont": "Montserrat-ExtraBold"}
def font(px, f="pop"): return ImageFont.truetype(f"{FD}/{FONTS[f]}.ttf", int(px))

# ---------------------------------------------------------------- the plays (metres; Chelsea attack the goal at x = 52.5, z across)
PLAYS = {
 "colwill": {   # m1 t = 4.25 s (Neto's cut-back), City men moved onto the goal line and Colwill to the six-yard edge to match the
                #   broadcast still R3 used ("the shooter free at the six-yard edge, 4 City men on the goal line"); m1 says +-3 m
  "men": [("Palmer", "A", 50.6, 1.0), ("Donnarumma", "G", 51.5, 3.2), ("Chavarria", "A", 40.3, 11.0), ("Neto", "A", 46.6, 8.8),
          ("Colwill", "A", 47.4, 2.0), ("Emegha", "A", 48.6, -3.4), ("Acheampong", "A", 45.2, 4.0), ("Guehi", "H", 50.8, -1.2),
          ("Dias", "H", 50.2, -4.2), ("Haaland", "H", 48.6, 6.4), ("Enzo", "H", 42.6, 9.6)],
  "key": "Colwill", "lost": ["Guehi", "Dias", "Haaland"], "ball": (46.6, 8.8), "focus": (47.0, 2.5),
  "passes": [((40.3, 11.0), (46.0, 9.1)), ((46.4, 8.2), (47.6, 3.4))], "shot": ((48.2, 1.8), (53.0, 0.4)),
  "runs": [], "pile": None, "minute": "20'"},
 "rogers": {    # m5 t = 1.45 s: Neto's corner arrives; Rogers got in front of Khusanov at the near post
  "men": [("Rogers", "A", 49.6, 3.3), ("Khusanov", "H", 48.9, 2.6), ("Donnarumma", "G", 51.6, 1.6), ("Haaland", "H", 48.3, 4.8),
          ("Dias", "H", 47.8, 0.5), ("Guehi", "H", 47.5, -3.0), ("Gvardiol", "H", 47.0, -6.0), ("Anderson", "H", 50.0, 6.0),
          ("Bouaddi", "H", 45.5, 3.5), ("Enzo", "H", 44.0, -5.5), ("Colwill", "A", 48.0, -1.5), ("Acheampong", "A", 47.8, -4.5),
          ("Caicedo", "A", 48.0, 3.5), ("Henderson", "A", 45.0, 4.5), ("Palestra", "A", 46.5, -7.0)],
  "key": "Rogers", "lost": ["Khusanov"], "ball": (49.8, 3.3), "focus": (48.5, 1.0),
  "passes": [((51.4, 31.0), (49.9, 3.9))], "shot": ((49.8, 3.0), (52.9, -2.9)),
  "runs": [((44.6, -1.5), (49.2, 2.6))], "pile": None, "minute": "74'"},
 "palmer": {    # m6 t = 2.3 s: the ball breaks out of the pile to Palmer, who stayed out of it
  "men": [("Palmer", "A", 37.9, 0.4), ("Estevao", "A", 32.3, -1.5), ("Guehi", "H", 32.4, -2.4), ("Dias", "H", 33.2, -2.7),
          ("Anderson", "H", 36.2, -1.3), ("Bouaddi", "H", 36.1, 4.0), ("Khusanov", "H", 38.6, 6.6), ("Gvardiol", "H", 34.5, -9.3),
          ("Enzo", "H", 29.8, -3.5), ("Donnarumma", "G", 49.4, -1.1), ("Neto", "A", 31.9, -3.9), ("Henderson", "A", 29.2, -7.9),
          ("Rogers", "A", 33.3, 9.3)],
  "key": "Palmer", "lost": ["Guehi", "Dias", "Enzo"], "ball": (37.8, 0.5), "focus": (41.0, 0.0),
  "passes": [((32.6, -1.6), (37.5, 0.4))], "shot": ((38.4, 0.3), (52.9, -2.9)),
  "runs": [], "pile": (32.5, -2.4, 3.6), "minute": "78'"},
}

# ---------------------------------------------------------------- top-down board
class View:
    """World (x, z) metres -> pixels. orient: right (goal on the right), left, up (goal at the top), down."""
    def __init__(self, w, h, focus, span, orient="right", fx=0.5, fy=0.5, photo=False):
        self.w, self.h, self.f, self.o, self.photo = w, h, focus, orient, photo
        self.s = w / span; self.cx, self.cy = fx * w, fy * h
    def __call__(self, x, z):
        if self.photo:   # piecewise fit to the Higgsfield pitch photo's own lines (measured on the 1280x720 image)
            px = float(np.interp(x, [-60, 36, 41.5, 47, 52.5, 60], [644 - 96 * 32.5, 644, 860, 1046, 1180, 1180 + 7.5 * 30]))
            py = float(np.interp(z, [-60, -20.16, -9.16, 9.16, 20.16, 60], [40 - 39.84 * 15, 40, 200, 516, 674, 674 + 39.84 * 15]))
            if self.o == "left": px = W - px
            return px * self.w / W, py * self.h / H
        dx, dz = x - self.f[0], z - self.f[1]; s = self.s
        if self.o == "right": return self.cx + dx * s, self.cy + dz * s
        if self.o == "left": return self.cx - dx * s, self.cy - dz * s
        if self.o == "up": return self.cx + dz * s, self.cy - dx * s
        return self.cx - dz * s, self.cy + dx * s
    @property
    def px(self): return 30.0 * self.w / W if self.photo else self.s

def _bg_img(name, w, h, rot=False):
    im = Image.open(f"{BGD}/{name}.jpg").convert("RGB")
    if rot: im = im.rotate(90, expand=True)
    k = max(w / im.width, h / im.height); im = im.resize((int(im.width * k) + 1, int(im.height * k) + 1), Image.LANCZOS)
    return im.crop(((im.width - w) // 2, (im.height - h) // 2, (im.width - w) // 2 + w, (im.height - h) // 2 + h)).convert("RGBA")

STYLE = {   # surface, line colour, line glow
 "grass": {"bg": "grass", "line": (250, 250, 250), "glow": False},
 "photo": {"bg": "photo", "line": None, "glow": False},
 "flat":  {"bg": ((52, 150, 70), (44, 132, 60)), "line": (240, 248, 240), "glow": False},
 "chalk": {"bg": "chalk", "line": (236, 240, 230), "glow": False, "rough": True},
 "navy":  {"bg": "navy", "line": (110, 205, 255), "glow": True},
 "dark":  {"bg": ((22, 24, 30), (22, 24, 30)), "line": (150, 156, 170), "glow": False},
 "paper": {"bg": ((238, 240, 243), (238, 240, 243)), "line": (60, 66, 80), "glow": False},
 "royal": {"bg": ((32, 72, 190), (28, 64, 172)), "line": (230, 238, 255), "glow": False},
}

def pitch_lines(V, x_from=-60):
    """Polylines (lists of world points) for everything from x_from to the goal at +52.5."""
    L = []; c = lambda z0, z1, x: [(x, z0), (x, z1)]
    L.append([(52.5, -34), (52.5, 34)]); L.append([(x_from, -34), (52.5, -34)]); L.append([(x_from, 34), (52.5, 34)])
    L.append([(36, -20.16), (36, 20.16)]); L.append([(36, -20.16), (52.5, -20.16)]); L.append([(36, 20.16), (52.5, 20.16)])
    L.append([(47, -9.16), (47, 9.16)]); L.append([(47, -9.16), (52.5, -9.16)]); L.append([(47, 9.16), (52.5, 9.16)])
    a0 = math.acos(5.5 / 9.15)   # the D: the part of the 9.15 m circle round the spot that lies outside the box
    L.append([(41.5 - 9.15 * math.cos(t), 9.15 * math.sin(t)) for t in np.linspace(-a0, a0, 30)])
    L.append([(52.5, -3.66), (54.3, -3.66), (54.3, 3.66), (52.5, 3.66)])
    if x_from < 0:
        L.append([(0, -34), (0, 34)]); L.append([(9.15 * math.cos(t), 9.15 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 60)])
    return L

def dashed(d, p0, p1, col, w, dash=16, gap=11):
    L = math.dist(p0, p1); n = max(1, int(L / (dash + gap)))
    ux, uy = (p1[0] - p0[0]) / max(L, 1e-6), (p1[1] - p0[1]) / max(L, 1e-6)
    for i in range(n + 1):
        a = i * (dash + gap); b = min(L, a + dash)
        if a >= L: break
        d.line([(p0[0] + ux * a, p0[1] + uy * a), (p0[0] + ux * b, p0[1] + uy * b)], fill=col, width=w)

def arrow(d, p0, p1, col, w, dash=True, head=None, outline=None):
    head = head or w * 3.2; L = math.dist(p0, p1); ux, uy = (p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L
    q = (p1[0] - ux * head * 0.9, p1[1] - uy * head * 0.9)
    tri = [p1, (q[0] - uy * head * 0.6, q[1] + ux * head * 0.6), (q[0] + uy * head * 0.6, q[1] - ux * head * 0.6)]
    if outline:
        if dash: dashed(d, p0, q, outline, w + 6)
        else: d.line([p0, q], fill=outline, width=w + 6)
        d.polygon(tri, fill=outline, outline=outline, width=4)
    if dash: dashed(d, p0, q, col, w)
    else: d.line([p0, q], fill=col, width=w)
    d.polygon(tri, fill=col)

def board(w, h, style="flat", play="colwill", orient="right", span=34.0, fx=0.5, fy=0.5, density="full", men="disc",
          label=True, label_text=None, ring_m=2.6, disc_m=0.8, focus=None, lost=True, arrows=True, shade=0, scale_ui=1.0):
    """The top-down board as an RGBA image of w x h. density: one (key man + the men who lost him) / mid / full."""
    S = 2; WW, HH = w * S, h * S; P = PLAYS[play]; st = STYLE[style]
    V = View(WW, HH, focus or P["focus"], span, orient, fx, fy, photo=(style == "photo"))
    if isinstance(st["bg"], str): c = _bg_img(st["bg"], WW, HH, rot=(orient in ("up", "down") and st["bg"] == "grass"))
    else:
        c = Image.new("RGBA", (WW, HH), st["bg"][0] + (255,)); d = ImageDraw.Draw(c)
        if st["bg"][0] != st["bg"][1]:   # mowing stripes, 5.5 m wide, across the length
            for k in range(-40, 40, 2):
                a, b = V(k * 5.5, -80), V(k * 5.5 + 5.5, 80); a2, b2 = V(k * 5.5, 80), V(k * 5.5 + 5.5, -80)
                d.polygon([a, a2, b, b2], fill=st["bg"][1] + (255,))
    if style == "paper":   # faint squared grid
        d = ImageDraw.Draw(c)
        for gx in range(0, WW, 48 * S): d.line([(gx, 0), (gx, HH)], fill=(220, 224, 230), width=2)
        for gy in range(0, HH, 48 * S): d.line([(0, gy), (WW, gy)], fill=(220, 224, 230), width=2)
    px = V.px; lw = max(3 * S, int(px * 0.16 * scale_ui))
    if st["line"]:
        Ly = Image.new("RGBA", (WW, HH), (0, 0, 0, 0)); dl = ImageDraw.Draw(Ly)
        for pl in pitch_lines(V): dl.line([V(*p) for p in pl], fill=st["line"] + (255,), width=lw, joint="curve")
        dl.ellipse([*(np.array(V(41.5, 0)) - lw * 1.3), *(np.array(V(41.5, 0)) + lw * 1.3)], fill=st["line"] + (255,))
        if st.get("glow"): c.alpha_composite(Ly.filter(ImageFilter.GaussianBlur(lw * 1.5)))
        if st.get("rough"):
            rnd = np.random.default_rng(4); n = (rnd.random((HH // 4, WW // 4)) * 255).astype(np.uint8)
            n = Image.fromarray(n).resize((WW, HH)).point(lambda v: 255 if v > 70 else int(v * 2.5))
            a = Ly.getchannel("A"); Ly.putalpha(Image.fromarray((np.array(a, np.float32) * np.array(n, np.float32) / 255 * 0.9).astype(np.uint8)))
        c.alpha_composite(Ly)
    if shade:
        g = Image.new("RGBA", (WW, HH), (0, 0, 0, int(255 * shade))); c.alpha_composite(g)
    d = ImageDraw.Draw(c); r = max(9 * S, px * disc_m * scale_ui)
    pos = {n: V(x, z) for n, t, x, z in P["men"]}; team = {n: t for n, t, x, z in P["men"]}
    show = set(pos) if density == "full" else ({P["key"], *P["lost"]} | ({n for n, t, *_ in P["men"] if t == "G"} if density == "mid" else set()))
    bx, bz = P["ball"]; ball = V(bx, bz)
    ui = Image.new("RGBA", (WW, HH), (0, 0, 0, 0)); du = ImageDraw.Draw(ui)
    if P["pile"] and density != "one":
        q = V(P["pile"][0], P["pile"][1]); rr = P["pile"][2] * px
        du.ellipse([q[0] - rr, q[1] - rr, q[0] + rr, q[1] + rr], fill=(255, 214, 60, 55), outline=(255, 214, 60, 230), width=max(3, int(lw * 0.8)))
    if arrows and density != "one":
        for a, b in P["passes"]: arrow(du, V(*a), V(*b), (255, 255, 255, 240), max(4, int(lw * 1.1)), outline=(0, 0, 0, 120))
        for a, b in P["runs"]: arrow(du, V(*a), V(*b), (233, 40, 60, 255), max(4, int(lw * 1.2)), outline=(0, 0, 0, 120))
        if density == "full":
            a, b = P["shot"]; arrow(du, V(*a), V(*b), (255, 214, 60, 255), max(5, int(lw * 1.3)), dash=False, outline=(0, 0, 0, 140))
    if lost:
        for n in P["lost"]:   # watching the ball: dashed yellow line from the man to the ball, yellow halo
            p = pos[n]; dashed(du, p, ball, (255, 214, 60, 235), max(3, int(lw * 0.75)), dash=int(r * 0.9), gap=int(r * 0.6))
    c.alpha_composite(ui); d = ImageDraw.Draw(c)
    if lost:
        for n in P["lost"]:
            p = pos[n]; R = r * 1.45
            d.ellipse([p[0] - R, p[1] - R, p[0] + R, p[1] + R], fill=(255, 214, 60, 70), outline=(255, 214, 60, 255), width=max(3, int(r * 0.22)))
    for n in pos:
        if n not in show: continue
        p = pos[n]; t = team[n]; fill, rim = {"A": ((84, 84, 96) if style in ("dark", "navy") else CHE, CHE_RIM), "H": (CITY, CITY_RIM), "G": (GK, GK_RIM)}[t]
        if men == "figure":   # top-down man: shoulders across the line to the ball, head on top
            ang = math.atan2(ball[1] - p[1], ball[0] - p[0]); ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
            sw, sd = r * 1.25, r * 0.62
            body = [(p[0] + vx * sw * math.cos(t2) + ux * sd * math.sin(t2), p[1] + vy * sw * math.cos(t2) + uy * sd * math.sin(t2)) for t2 in np.linspace(0, 2 * math.pi, 28)]
            d.polygon(body, fill=rim + (255,)); body2 = [(p[0] + (x - p[0]) * 0.8, p[1] + (y - p[1]) * 0.8) for x, y in body]
            d.polygon(body2, fill=fill + (255,)); hr = r * 0.5
            d.ellipse([p[0] - hr, p[1] - hr, p[0] + hr, p[1] + hr], fill=(40, 30, 26, 255), outline=rim + (255,), width=max(2, int(hr * 0.25)))
        else:
            d.ellipse([p[0] - r - 3, p[1] - r - 3, p[0] + r + 3, p[1] + r + 3], fill=(0, 0, 0, 120))
            d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=fill + (255,), outline=rim + (255,), width=max(3, int(r * 0.26)))
    br = max(5 * S, r * 0.42); d.ellipse([ball[0] - br, ball[1] - br, ball[0] + br, ball[1] + br], fill=(255, 255, 255, 255), outline=(0, 0, 0, 255), width=max(2, int(br * 0.3)))
    # the red ring on the free man
    k = pos[P["key"]]; R = max(28 * S, ring_m * px * scale_ui); rw = max(7 * S, int(R * 0.16))
    gl = Image.new("RGBA", (WW, HH), (0, 0, 0, 0)); dg = ImageDraw.Draw(gl)
    dg.ellipse([k[0] - R, k[1] - R, k[0] + R, k[1] + R], outline=(255, 30, 50, 255), width=rw * 2)
    c.alpha_composite(gl.filter(ImageFilter.GaussianBlur(rw)))
    d = ImageDraw.Draw(c)
    d.ellipse([k[0] - R - rw * 0.5, k[1] - R - rw * 0.5, k[0] + R + rw * 0.5, k[1] + R + rw * 0.5], outline=(0, 0, 0, 200), width=rw + 6)
    d.ellipse([k[0] - R, k[1] - R, k[0] + R, k[1] + R], outline=RED + (255,), width=rw)
    if label:
        t = label_text or P["key"].upper(); f = font(max(26 * S, R * 0.42)); tw = d.textlength(t, font=f)
        lx, ly = k[0] - tw / 2, k[1] - R - rw - f.size * 1.25
        if ly < 8: ly = k[1] + R + rw + 8
        lx = max(8, min(WW - tw - 8, lx))
        d.rounded_rectangle([lx - 12, ly - 4, lx + tw + 12, ly + f.size * 1.12], radius=10, fill=RED + (255,), outline=(0, 0, 0, 255), width=3)
        d.text((lx, ly - f.size * 0.08), t, font=f, fill=WHITE)
    return c.resize((w, h), Image.LANCZOS)

# ---------------------------------------------------------------- faces (photos never altered: scaled and placed only)
FACE_FILES = {"maresca": "maresca_serious", "alonso": "alonso_smug", "alonso_talk": "alonso_talk"}
HEAD = {"maresca_serious": (0.53, 0.33, 0.24), "alonso_smug": (0.42, 0.42, 0.40), "alonso_talk": (0.52, 0.27, 0.30)}  # head centre x, y and radius, share of width/height/width

def face(who, h, outline=WHITE, px=None):
    f = Image.open(f"{FACES}/{FACE_FILES[who]}.png").convert("RGBA"); k = h / f.height
    f = f.resize((int(f.width * k), h), Image.LANCZOS)
    if outline is None: return f
    px = px or max(4, h // 80); pad = px * 3
    L = Image.new("RGBA", (f.width + 2 * pad, f.height + pad), (0, 0, 0, 0))
    a = Image.new("L", L.size, 0); a.paste(f.getchannel("A"), (pad, pad))
    sh = Image.new("RGBA", L.size, (0, 0, 0, 0)); sh.putalpha(a.filter(ImageFilter.MaxFilter(px * 2 + 1)).filter(ImageFilter.GaussianBlur(px * 3)).point(lambda v: int(v * 0.85)))
    ring = Image.new("RGBA", L.size, outline + (0,)); ring.putalpha(a.filter(ImageFilter.MaxFilter(px * 2 + 1)))
    L.alpha_composite(sh); L.alpha_composite(ring); L.alpha_composite(f, (pad, pad)); return L

def put(c, im, x, y, anchor="lt"):
    """Paste with an anchor: l/c/r + t/m/b. Returns the box."""
    ax = {"l": 0, "c": 0.5, "r": 1}[anchor[0]]; ay = {"t": 0, "m": 0.5, "b": 1}[anchor[1]]
    X, Y = int(x - ax * im.width), int(y - ay * im.height); c.alpha_composite(im, (X, Y)) if X >= 0 and Y >= 0 and X + im.width <= c.width and Y + im.height <= c.height else _paste(c, im, X, Y)
    return (X, Y, X + im.width, Y + im.height)

def _paste(c, im, X, Y):
    L = Image.new("RGBA", c.size, (0, 0, 0, 0)); L.paste(im, (X, Y), im); c.alpha_composite(L)

def face_circle(who, d, rim=WHITE, rimw=None, bg=(30, 34, 44), zoom=1.0):
    """The head in a round badge: photo pixels only, on a plain disc."""
    fid = FACE_FILES[who]; f = Image.open(f"{FACES}/{fid}.png").convert("RGBA"); hx, hy, hr = HEAD[fid]
    R = hr * f.width / zoom; cx, cy = hx * f.width, hy * f.height
    box = (int(cx - R * 1.25), int(cy - R * 1.15), int(cx + R * 1.25), int(cy + R * 1.35))
    sq = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]), bg + (255,)); sq.alpha_composite(f, (-box[0], -box[1]))
    s = min(sq.size); sq = sq.crop(((sq.width - s) // 2, sq.height - s, (sq.width - s) // 2 + s, sq.height)).resize((d, d), Image.LANCZOS)
    m = Image.new("L", (d * 4, d * 4), 0); ImageDraw.Draw(m).ellipse([0, 0, d * 4 - 1, d * 4 - 1], fill=255); m = m.resize((d, d), Image.LANCZOS)
    rimw = rimw or max(5, d // 22); out = Image.new("RGBA", (d + 2 * rimw + 8, d + 2 * rimw + 8), (0, 0, 0, 0)); do = ImageDraw.Draw(out)
    do.ellipse([4, 6, d + 2 * rimw + 4, d + 2 * rimw + 6], fill=(0, 0, 0, 150)); out = out.filter(ImageFilter.GaussianBlur(4)); do = ImageDraw.Draw(out)
    do.ellipse([2, 2, d + 2 * rimw + 2, d + 2 * rimw + 2], fill=rim + (255,))
    sq.putalpha(m); out.alpha_composite(sq, (rimw + 2, rimw + 2)); return out

# ---------------------------------------------------------------- words
def fit(text, f, size, maxw, d=ImageDraw.Draw(Image.new("L", (1, 1)))):
    while size > 24 and d.textlength(text, font=font(size, f)) > maxw: size -= 3
    return size

def text_layer(text, size, f="pop", fill=WHITE, stroke=DARK, sw=None, box=None, pad=(26, 10), radius=10, shadow=True, colors=None, track=0):
    """One line of text as an RGBA layer (optionally on a box). colors: [(word, colour)] to colour words separately."""
    F = font(size, f); dd = ImageDraw.Draw(Image.new("L", (1, 1)))
    sw = (max(5, size // 11) if stroke else 0) if sw is None else sw
    asc, desc = F.getmetrics(); bb = dd.textbbox((0, 0), text, font=F, stroke_width=sw)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]; px_, py_ = pad if box else (sw + 8, sw + 8)
    L = Image.new("RGBA", (tw + 2 * px_ + 20, th + 2 * py_ + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    if box:
        if shadow: d.rounded_rectangle([12, 14, L.width - 4, L.height - 2], radius=radius, fill=(0, 0, 0, 120))
        d.rounded_rectangle([4, 4, L.width - 12, L.height - 14], radius=radius, fill=box + (255,))
    ox, oy = 4 + px_ - bb[0], 4 + py_ - bb[1]
    if shadow and not box and stroke: d.text((ox + 5, oy + 7), text, font=F, fill=(0, 0, 0, 160), stroke_width=sw, stroke_fill=(0, 0, 0, 160))
    if colors:
        x = ox
        for word, col in colors:
            d.text((x, oy), word, font=F, fill=col, stroke_width=sw, stroke_fill=stroke); x += dd.textlength(word, font=F)
    else:
        d.text((ox, oy), text, font=F, fill=fill, stroke_width=sw, stroke_fill=stroke)
    return L.crop(L.getbbox())

def rot(L, deg): return L.rotate(deg, expand=True, resample=Image.BICUBIC) if deg else L

def brush(w, h, col=WHITE, seed=3):
    """A rough painted strip (dry-brush edges), like the EXPLOIT THIS! reference."""
    rnd = random.Random(seed); L = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.polygon([(w * 0.02, h * 0.12), (w * 0.62, h * 0.02), (w * 0.98, h * 0.08), (w * 0.99, h * 0.9), (w * 0.4, h * 0.97), (w * 0.01, h * 0.88)], fill=col + (255,))
    for _ in range(900):   # bristle marks along the edges
        y = rnd.choice([rnd.uniform(0, h * 0.16), rnd.uniform(h * 0.84, h)]); x = rnd.uniform(0, w); l = rnd.uniform(10, 60)
        d.line([(x, y), (x + l, y + rnd.uniform(-2, 2))], fill=col + (rnd.randint(120, 255),), width=rnd.randint(1, 4))
    for _ in range(260):
        x = rnd.choice([rnd.uniform(0, w * 0.05), rnd.uniform(w * 0.95, w)]); y = rnd.uniform(0, h)
        d.ellipse([x, y, x + rnd.uniform(2, 6), y + rnd.uniform(2, 6)], fill=col + (255,))
    return L

# ---------------------------------------------------------------- shared bits
def canvas(col=DARK): return Image.new("RGBA", (W, H), col + (255,))

def grad(c, side, w0, a=170, col=DARK):
    g = np.zeros((1, W), np.float32); xs = np.arange(W)
    u = (w0 - xs) / w0 if side == "l" else (xs - (W - w0)) / w0 if side == "r" else None
    if side in ("t", "b"):
        ys = np.arange(H); u = (w0 - ys) / w0 if side == "t" else (ys - (H - w0)) / w0
        m = (np.clip(u, 0, 1) * a).astype(np.uint8)[:, None].repeat(W, 1)
    else: m = (np.clip(u, 0, 1) * a).astype(np.uint8)[None, :].repeat(H, 0)
    L = Image.new("RGBA", (W, H), col + (0,)); L.putalpha(Image.fromarray(m)); c.alpha_composite(L)

def rounded(im, r, border=None, bw=0):
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=r, fill=255)
    out = im.copy(); out.putalpha(m)
    if border:
        o = Image.new("RGBA", (im.width + 2 * bw, im.height + 2 * bw), (0, 0, 0, 0))
        ImageDraw.Draw(o).rounded_rectangle([0, 0, o.width - 1, o.height - 1], radius=r + bw, fill=border + (255,)); o.alpha_composite(out, (bw, bw)); return o
    return out

def split_bg(c1, c2, angle=12, x=640):
    c = canvas(c1); d = ImageDraw.Draw(c); dx = math.tan(math.radians(angle)) * H / 2
    d.polygon([(x + dx, 0), (W, 0), (W, H), (x - dx, H)], fill=c2 + (255,)); return c

def credit(c, talk=False):
    d = ImageDraw.Draw(c); f = font(14, "popb"); t = "Photos: Timmy96 (CC0), " + ("DONOSTIA KULTURA (CC BY-SA 2.0)" if talk else "MARCA (CC BY 3.0)")
    w = d.textlength(t, font=f); x, y = 12, H - 26
    d.rounded_rectangle([x - 5, y - 3, x + w + 5, y + 19], radius=5, fill=(0, 0, 0, 150)); d.text((x, y), t, font=f, fill=(255, 255, 255, 220))

# ---------------------------------------------------------------- the variants
V = []
def variant(vid, label, tests, verdict="test", note=""):
    def deco(fn): V.append({"id": vid, "label": label, "tests": tests, "fn": fn, "verdict": verdict, "note": note}); return fn
    return deco

def two_big(c, hl=560, hr=560, l="maresca", r="alonso", inset=30, yoff=6):
    fl = face(l, hl); put(c, fl, -inset - 10, H + yoff, "lb")
    fr = face(r, hr); put(c, fr, W + inset + 10, H + yoff, "rb")

@variant("r4_01", "split · flat board · 3 SHOTS. 3 GOALS.", "Both faces huge at the sides, the full Colwill play drawn top-down (goal up) in the middle, the number line on top")
def _():
    c = canvas((18, 40, 26)); b = board(560, 720, "flat", "colwill", "up", span=21, fy=0.47, ring_m=2.2); put(c, b, 640, 0, "ct")
    grad(c, "t", 230, 200); two_big(c, 520, 520, inset=60)
    put(c, text_layer("3 SHOTS. 3 GOALS.", fit("3 SHOTS. 3 GOALS.", "pop", 108, 900), colors=[("3 SHOTS. ", WHITE), ("3 GOALS.", YEL)]), 640, 12, "ct")
    return c

@variant("r4_02", "split · navy board · LOST HIM (box)", "Dark navy tactics board, ONE ring only (sparse), LOST HIM in a red box; Higgsfield navy texture")
def _():
    c = board(W, H, "navy", "colwill", "right", span=40, fx=0.5, fy=0.48, density="one", ring_m=2.4, label=True)
    grad(c, "l", 420, 200, BLACK); grad(c, "r", 420, 200, BLACK); two_big(c, 560, 560, inset=50)
    put(c, rot(text_layer("LOST HIM", 128, box=RED, stroke=None, pad=(34, 6)), 0), 640, 30, "ct"); return c

@variant("r4_03", "one huge (Alonso) + Maresca badge · grass · FREE MAN tilted", "Alonso huge right, Maresca as a small round badge top left, Higgsfield grass, FREE MAN in a tilted yellow box")
def _():
    c = board(W, H, "grass", "colwill", "left", span=36, fx=0.40, fy=0.52, ring_m=2.6)
    grad(c, "r", 520, 190); put(c, face("alonso", 700), W + 30, H + 8, "rb")
    put(c, face_circle("maresca", 210, rim=CITY), 24, 22, "lt")
    put(c, rot(text_layer("FREE MAN", 120, box=YEL, fill=DARK, stroke=None, pad=(30, 4)), 5), 300, 470, "lt"); return c

@variant("r4_04", "one huge (Maresca) + Alonso badge · chalk · 0 SAVES", "Maresca huge left (the victim), Alonso small badge, Higgsfield chalkboard with rough chalk lines, 0 SAVES")
def _():
    c = board(W, H, "chalk", "colwill", "right", span=34, fx=0.66, fy=0.55, ring_m=2.6)
    grad(c, "l", 540, 200, BLACK); put(c, face("maresca", 640), -20, H + 6, "lb")
    put(c, face_circle("alonso", 190, rim=CHE_GOLD), W - 24, 22, "rt")
    put(c, text_layer("0 SAVES", 150, colors=[("0 ", RED), ("SAVES", WHITE)]), 820, H - 30, "cb"); return c

@variant("r4_05", "Higgsfield pitch photo · faces stacked left · NOBODY WATCHING", "A generated empty pitch seen from above (its own lines; players placed on its box), both faces stacked on the empty left, NOBODY WATCHING (Colwill only)")
def _():
    c = board(W, H, "photo", "colwill", "right", ring_m=2.4, scale_ui=1.0)
    grad(c, "l", 560, 210, BLACK)
    put(c, face("alonso", 430), -10, H + 6, "lb"); put(c, face("maresca", 330), 250, H + 6, "lb")
    put(c, text_layer("NOBODY", 120, fill=WHITE), 24, 18, "lt"); put(c, text_layer("WATCHING", 120, fill=YEL), 24, 140, "lt"); return c

@variant("r4_06", "split colour City | Chelsea · WHO'S GOT HIM?", "Sky-blue left / black right diagonal, each manager on his own side, a small round-cornered board in the middle, a question (research: questions weakest; tested on request)")
def _():
    c = split_bg((96, 160, 214), (16, 16, 20), 10)
    b = rounded(board(520, 420, "flat", "colwill", "up", span=26, fy=0.55, ring_m=2.2, density="mid"), 18, WHITE, 6)
    put(c, b, 640, 250, "ct"); put(c, face("maresca", 560), -40, H + 6, "lb"); put(c, face("alonso", 560), W + 40, H + 6, "rb")
    put(c, text_layer("WHO'S GOT HIM?", fit("WHO'S GOT HIM?", "pop", 110, 1180), colors=[("WHO'S GOT ", WHITE), ("HIM?", YEL)]), 640, 14, "ct"); return c

@variant("r4_07", "faces face to face · board across the top · 3 SHOTS / 3 GOALS", "Board as a wide strip on top, the two managers facing each other below it, words between them")
def _():
    c = canvas((14, 16, 22)); b = board(W, 330, "grass", "colwill", "right", span=44, fx=0.55, fy=0.55, ring_m=2.6, label=False)
    put(c, b, 0, 0, "lt"); grad(c, "b", 420, 255, (14, 16, 22))
    put(c, face("maresca", 470), -20, H + 6, "lb"); put(c, face("alonso", 470), W + 20, H + 6, "rb")
    put(c, text_layer("3 SHOTS.", 112, fill=WHITE), 640, 370, "ct"); put(c, text_layer("3 GOALS.", 112, fill=YEL), 640, 490, "ct"); return c

@variant("r4_08", "zoomed six-yard box · huge ring · FREE MAN bottom", "Board zoomed right in (only the six-yard box), so the ring is huge; faces as round badges in the top corners")
def _():
    c = board(W, H, "flat", "colwill", "right", span=17, fx=0.47, fy=0.42, density="full", ring_m=2.3, disc_m=0.85)
    grad(c, "b", 260, 210, BLACK)
    put(c, face_circle("maresca", 190, rim=CITY), 18, 18, "lt"); put(c, face_circle("alonso", 190, rim=CHE_GOLD), W - 18, 18, "rt")
    put(c, text_layer("FREE MAN", 150, fill=WHITE), 640, H - 18, "cb"); return c

@variant("r4_09", "ALT Rogers 74' · near post · LOST HIM", "The alternate goal: Rogers' run across Khusanov to the near post, the corner drawn; both faces big; LOST HIM (safe for Rogers)")
def _():
    c = board(W, H, "grass", "rogers", "up", span=34, fx=0.5, fy=0.36, ring_m=2.2, disc_m=0.9)
    grad(c, "b", 360, 200, BLACK); grad(c, "l", 360, 150); grad(c, "r", 360, 150); two_big(c, 470, 470, inset=40)
    put(c, text_layer("LOST HIM", 150, fill=YEL), 640, H - 20, "cb"); return c

@variant("r4_10", "ALT Palmer 78' · out of the pile · 3 SHOTS. 3 GOALS.", "The other alternate: the pile drawn as a yellow zone, Palmer ringed outside it; both faces; the number line")
def _():
    c = board(W, H, "flat", "palmer", "right", span=40, fx=0.47, fy=0.55, ring_m=2.6)
    grad(c, "t", 230, 200); grad(c, "l", 360, 160); grad(c, "r", 360, 160); two_big(c, 480, 480, inset=60)
    put(c, text_layer("3 SHOTS. 3 GOALS.", fit("3 SHOTS. 3 GOALS.", "pop", 104, 880), colors=[("3 SHOTS. ", WHITE), ("3 GOALS.", YEL)]), 640, 14, "ct"); return c

@variant("r4_11", "all 3 goals · 3 top-down boards · 3 SHOTS. 3 GOALS.", "The whole argument: three small boards (20', 74', 78') in a row, faces at the bottom corners, the number line huge")
def _():
    c = canvas((16, 18, 24)); pw, ph = 404, 300
    for i, (p, o) in enumerate([("colwill", "up"), ("rogers", "up"), ("palmer", "up")]):
        b = rounded(board(pw, ph, "flat", p, o, span={"colwill": 24, "rogers": 24, "palmer": 30}[p], fy=0.5, density="mid", label=False, ring_m=3.0, disc_m=1.3), 14, WHITE, 4)
        put(c, b, 22 + i * 418, 16, "lt"); d = ImageDraw.Draw(c); t = PLAYS[p]["minute"]
        put(c, text_layer(t, 40, box=DARK, fill=YEL, stroke=None, pad=(12, 2), shadow=False), 34 + i * 418, 26, "lt")
    put(c, face("maresca", 380), -10, H + 6, "lb"); put(c, face("alonso", 380), W + 10, H + 6, "rb")
    put(c, text_layer("3 SHOTS.", 100, fill=WHITE), 640, 350, "ct"); put(c, text_layer("3 GOALS.", 100, fill=YEL), 640, 470, "ct"); return c

@variant("r4_12", "words own the left · board right · faces stacked", "Three stacked lines on black (3 SHOTS / 3 GOALS / 0 SAVES), the board on the right half, both faces small-stacked bottom right")
def _():
    c = canvas((10, 11, 15)); b = board(660, 720, "grass", "colwill", "up", span=26, fy=0.5, ring_m=2.2, label=False)
    m = Image.new("L", b.size, 255); dm = ImageDraw.Draw(m)
    for x in range(120): dm.line([(x, 0), (x, 720)], fill=int(255 * x / 120))
    b.putalpha(m); put(c, b, W, 0, "rt")
    for i, (t, col) in enumerate([("3 SHOTS.", WHITE), ("3 GOALS.", YEL), ("0 SAVES.", RED)]): put(c, text_layer(t, 118, fill=col), 30, 20 + i * 150, "lt")
    put(c, face("maresca", 300), W - 250, H + 6, "rb"); put(c, face("alonso", 360), W + 10, H + 6, "rb"); return c

@variant("r4_13", "light paper board · LOST HIM in black", "A light board (paper with a grid, dark lines) for contrast against dark YouTube; faces both sides; black words")
def _():
    c = board(W, H, "paper", "colwill", "right", span=38, fx=0.5, fy=0.56, ring_m=2.5, density="full")
    two_big(c, 520, 520, inset=60)
    put(c, text_layer("LOST HIM", 150, fill=DARK, stroke=WHITE, sw=8), 640, 8, "ct"); return c

@variant("r4_14", "figures, not discs · Alonso big left · FREE MAN white box", "Top-down little men (shoulders + head, turned to the ball) instead of discs; Alonso big left, Maresca smaller right")
def _():
    c = board(W, H, "grass", "colwill", "right", span=30, fx=0.56, fy=0.5, men="figure", ring_m=2.6, disc_m=1.1, label=False)
    grad(c, "l", 460, 190); grad(c, "r", 300, 150)
    put(c, face("alonso", 640), -30, H + 6, "lb"); put(c, face("maresca", 400), W + 20, H + 6, "rb")
    put(c, rot(text_layer("FREE MAN", 112, box=WHITE, fill=DARK, stroke=None, pad=(28, 4)), -3), 840, 22, "ct"); return c

@variant("r4_15", "scoreboard faces · 3-3 chip · 0 SAVES", "Faces as two round badges with a 3-3 chip between them (a score: fast early views, research finding 7), board full bleed, 0 SAVES")
def _():
    c = board(W, H, "flat", "colwill", "right", span=40, fx=0.48, fy=0.62, ring_m=2.6, label=True)
    grad(c, "t", 300, 220)
    put(c, face_circle("maresca", 230, rim=CITY), 360, 14, "rt"); put(c, face_circle("alonso", 230, rim=CHE_GOLD), 920, 14, "lt")
    put(c, text_layer("3-3", 120, box=DARK, fill=WHITE, stroke=None, pad=(26, 0)), 640, 64, "ct")
    put(c, text_layer("0 SAVES", 130, colors=[("0 ", RED), ("SAVES", WHITE)]), 640, H - 16, "cb"); return c

@variant("r4_16", "macro ring · half the frame · LOST HIM tilted", "The ring blown up to half the screen height (board at 12 m across), faces big both sides, LOST HIM tilted")
def _():
    c = board(W, H, "grass", "colwill", "right", span=13, fx=0.5, fy=0.56, ring_m=2.6, disc_m=0.7, label=False)
    grad(c, "l", 380, 190); grad(c, "r", 380, 190); two_big(c, 500, 500, inset=60)
    put(c, rot(text_layer("LOST HIM", 130, box=YEL, fill=DARK, stroke=None, pad=(30, 4)), 4), 640, 16, "ct"); return c

@variant("r4_17", "tilted board card · WHO'S GOT HIM?", "The top-down board printed on a card tilted 6 degrees on a dark backdrop; faces big both sides; the question")
def _():
    c = canvas((20, 22, 30)); b = rounded(board(620, 400, "grass", "colwill", "up", span=26, fy=0.55, density="full", ring_m=2.2, label=False), 16, WHITE, 8)
    put(c, rot(b, 6), 640, 300, "cm"); two_big(c, 520, 520, inset=70)
    put(c, text_layer("WHO'S GOT HIM?", fit("WHO'S GOT HIM?", "pop", 100, 1000), fill=WHITE), 640, 10, "ct"); return c

@variant("r4_18", "navy glow · faces overlap the board · 3 SHOTS / 3 GOALS boxes", "Navy board with glowing lines, both faces huge and overlapping it, the two lines in a white and a red box")
def _():
    c = board(W, H, "navy", "colwill", "up", span=30, fx=0.5, fy=0.62, ring_m=2.4, label=False)
    two_big(c, 600, 600, inset=20)
    put(c, text_layer("3 SHOTS.", 92, box=WHITE, fill=DARK, stroke=None, pad=(22, 2)), 640, 14, "ct")
    put(c, text_layer("3 GOALS.", 92, box=RED, fill=WHITE, stroke=None, pad=(22, 2)), 640, 138, "ct"); return c

@variant("r4_19", "chalk · faces both sides · NOBODY WATCHING", "Chalkboard, the full Colwill play, faces medium both sides, NOBODY WATCHING in chalk-white with a red underline")
def _():
    c = board(W, H, "chalk", "colwill", "up", span=30, fx=0.5, fy=0.64, ring_m=2.4, label=False)
    two_big(c, 470, 470, inset=40)
    put(c, text_layer("NOBODY WATCHING", fit("NOBODY WATCHING", "pop", 110, 1200), fill=(240, 242, 236)), 640, 16, "ct")
    ImageDraw.Draw(c).line([(220, 150), (1060, 140)], fill=RED + (255,), width=12); return c

@variant("r4_20", "other Alonso photo (talking) · 0 SAVES red", "The second Alonso photo (mid-sentence, 2018) huge right, Maresca smaller left, flat board, 0 SAVES in red outline")
def _():
    c = board(W, H, "flat", "colwill", "right", span=34, fx=0.40, fy=0.58, ring_m=2.5)
    grad(c, "r", 460, 180); grad(c, "l", 300, 150)
    put(c, face("alonso_talk", 700), W + 40, H + 30, "rb"); put(c, face("maresca", 380), -20, H + 6, "lb")
    put(c, text_layer("0 SAVES", 150, fill=RED, stroke=WHITE, sw=10), 470, 14, "ct"); return c

@variant("r4_21", "heads cut big at the top corners · board below · FREE MAN", "Both heads cropped tight and big in the top corners (badge size 300), board wide below, FREE MAN between the heads")
def _():
    c = board(W, H, "flat", "colwill", "right", span=36, fx=0.5, fy=0.70, ring_m=2.5)
    grad(c, "t", 330, 220)
    put(c, face_circle("maresca", 290, rim=CITY, zoom=1.0), 10, 10, "lt"); put(c, face_circle("alonso", 290, rim=CHE_GOLD), W - 10, 10, "rt")
    put(c, text_layer("FREE", 120, fill=WHITE), 640, 20, "ct"); put(c, text_layer("MAN", 120, fill=YEL), 640, 140, "ct"); return c

@variant("r4_22", "spotlight · black + one round board · LOST HIM", "Black screen, the board only inside one big circle around the free man (spotlight), faces both sides, LOST HIM")
def _():
    c = canvas((6, 6, 8)); d = 470; b = board(d, d, "grass", "colwill", "right", span=16, fx=0.5, fy=0.5, focus=(48.6, 2.2), ring_m=2.4, label=False)
    m = Image.new("L", (d, d), 0); ImageDraw.Draw(m).ellipse([0, 0, d - 1, d - 1], fill=255); b.putalpha(m)
    put(c, b, 640, 250, "cm"); ImageDraw.Draw(c).ellipse([640 - d / 2 - 4, 250 - d / 2 - 4, 640 + d / 2 + 4, 250 + d / 2 + 4], outline=(255, 255, 255, 255), width=6)
    two_big(c, 500, 500, inset=70)
    put(c, text_layer("LOST HIM", 130, fill=YEL), 640, H - 10, "cb"); return c

# ---------------------------------------------------------------- layout clones (measured on each reference at 1280x720: content area of the 480x360 file, y 45-315, x 8/3)
@variant("c1_b3n0", "clone of b3n0GbhvLtU (HOW ALONSO CAN BEAT MARESCA)", "Exact layout: faces huge at both sides (x 0-380 / 940-1280, chins at y 520), the board in the middle (x 330-940, y 8-520), a white rounded box across the bottom (x 20-1260, y 530-705) with condensed black caps")
def _():
    c = canvas((34, 92, 196)); g = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dg = ImageDraw.Draw(g)
    for k in range(10): dg.ellipse([200 + k * 30, -200 + k * 20, 1080 - k * 30, 600 - k * 20], fill=(70, 150, 240, 18))
    c.alpha_composite(g.filter(ImageFilter.GaussianBlur(40)))
    b = board(610, 512, "royal", "colwill", "up", span=30, fy=0.52, ring_m=2.2, label=True); put(c, b, 330, 8, "lt")
    put(c, face("maresca", 560, px=6), -40, 528, "lb"); put(c, face("alonso", 540, px=6), W + 30, 528, "rb")
    d = ImageDraw.Draw(c); d.rounded_rectangle([20, 530, 1260, 705], radius=16, fill=(250, 250, 250, 255), outline=(14, 30, 92, 255), width=7)
    t = "3 SHOTS. 3 GOALS. 0 SAVES."; s = fit(t, "anton", 160, 1190); d.text((640, 618), t, font=font(s, "anton"), fill=(10, 10, 12), anchor="mm"); return c

@variant("c2_xB", "clone of xB-xdMZTzvA (ALONSO OUTCLASSED HIM)", "Exact layout: full-bleed pitch, two slanted boxed lines top left (white box x 75-440 y 0-75 black text; red box x 25-735 y 62-185 white text, both tilted -2 deg), the manager huge right (x 760-1280, head top y 30); the badges' spot (x 480-760, y 510-690) holds the second manager")
def _():
    c = board(W, H, "grass", "colwill", "right", span=40, fx=0.40, fy=0.50, ring_m=2.6, label=True)
    put(c, face("alonso", 720, px=6), W + 60, H + 40, "rb")
    put(c, face_circle("maresca", 170, rim=WHITE), 520, 520, "lt")
    put(c, rot(text_layer("CITY", 70, box=WHITE, fill=DARK, stroke=None, pad=(24, 0), radius=2), 2), 75, 10, "lt")
    put(c, rot(text_layer("LOST HIM", 104, box=(200, 20, 30), fill=WHITE, stroke=None, pad=(30, 0), radius=2), 2), 25, 64, "lt"); return c

@variant("c3_e7Vb", "clone of e7Vbb_rITho (No Space To Breathe)", "Exact layout: the manager huge left (x 0-660, top of head y 0, white sticker edge), dark stands top right, two lines right-aligned at x 600-1250 (white plain y 70-200; white italic on a red box y 205-330), the pitch drawing in the lower right (y 330-720); second manager small at bottom right")
def _():
    c = canvas((22, 20, 46)); b = board(800, 400, "flat", "colwill", "right", span=26, fx=0.48, fy=0.55, ring_m=2.2, label=False)
    put(c, b, W, H, "rb"); grad(c, "t", 380, 0)
    put(c, face("maresca", 760, px=8), -60, H + 40, "lb")
    put(c, face_circle("alonso", 170, rim=CHE_GOLD), W - 14, H - 14, "rb")
    put(c, text_layer("Nobody", 118, f="pop", fill=WHITE, stroke=None), 880, 70, "ct")
    put(c, text_layer("Watching", 112, f="ita", box=(236, 22, 32), fill=WHITE, stroke=None, pad=(30, 0), radius=0), 895, 206, "ct"); return c

@variant("c4_LSd2", "clone of LSd2dBYT6Uo (Total Football 2.0)", "Exact layout: black board seen from above with grey lines, sentence-case title top left (x 20-630, y 80-150) + a red rounded box with the number (x 645-830, y 30-165), yellow spot discs, the manager huge right (x 780-1280, y 0-720); second manager medium bottom left")
def _():
    c = board(W, H, "dark", "colwill", "up", span=40, fx=0.36, fy=0.66, ring_m=2.2, disc_m=0.9, label=False)
    grad(c, "t", 200, 200, BLACK)
    put(c, face("alonso", 730, px=6), W + 110, H + 40, "rb"); put(c, face("maresca", 300, px=5), -10, H + 6, "lb")
    put(c, text_layer("Saves made", 82, f="popb", fill=WHITE, stroke=None), 22, 84, "lt")
    put(c, text_layer("0", 110, f="pop", box=(226, 30, 40), fill=WHITE, stroke=None, pad=(36, 2), radius=14), 690, 28, "lt"); return c

@variant("c5_gN7g", "clone of gN7gqmWEDwo (EXPLOIT THIS!)", "Exact layout: full-bleed pitch, the manager right (x 950-1280, smiling), a rough white brush strip bottom left (x 30-930, y 480-700) with heavy black italic caps (x 80-880, y 535-660); second manager small top left")
def _():
    c = board(W, H, "grass", "colwill", "right", span=42, fx=0.42, fy=0.40, ring_m=2.6, label=True)
    put(c, face("alonso", 640, px=6), W + 60, H + 20, "rb")
    put(c, face_circle("maresca", 160, rim=WHITE), 18, 18, "lt")
    put(c, brush(900, 220), 30, 480, "lt")
    put(c, rot(text_layer("LOST HIM!", 150, f="pop", fill=(8, 8, 8), stroke=None, shadow=False), 0).transform((900, 200), Image.AFFINE, (1, 0.18, -40, 0, 1, 0), Image.BICUBIC), 70, 520, "lt"); return c

@variant("c6_LDZN", "clone of LDZN2wbyM4M (CRACKING THE CODE)", "Exact layout: royal-blue ground, the pitch in a dark-bordered rounded panel (x 22-960, y 28-555), the manager huge right (x 650-1280), a navy rounded bar (x 18-1060, y 575-705) with white caps and the last word yellow; second manager in the panel's top-left logo spot")
def _():
    c = canvas((26, 60, 220)); p = rounded(board(930, 520, "grass", "colwill", "right", span=36, fx=0.44, fy=0.55, ring_m=2.4, label=True), 26, (10, 16, 50), 5)
    put(c, p, 20, 26, "lt"); put(c, face("alonso", 720, px=6), W + 60, H + 30, "rb")
    put(c, face_circle("maresca", 150, rim=WHITE), 44, 44, "lt")
    d = ImageDraw.Draw(c); d.rounded_rectangle([18, 575, 1060, 705], radius=20, fill=(10, 22, 80, 255))
    put(c, text_layer("NOBODY WATCHING", 96, f="pop", stroke=None, colors=[("NOBODY ", WHITE), ("WATCHING", (250, 236, 40))], shadow=False), 540, 640, "cm"); return c

# ---------------------------------------------------------------- run
def sheet(ids):
    full = [Image.open(f"{OUT}/{i}.jpg") for i in ids]; cols = 2; rows = (len(full) + 1) // 2
    S = Image.new("RGB", (cols * 660 + 20 + 2 * 340, rows * 380 + 20), (24, 24, 28)); d = ImageDraw.Draw(S); f = font(20)
    for k, im in enumerate(full):
        r, q = divmod(k, cols); x, y = 10 + q * 660, 10 + r * 380
        S.paste(im.resize((640, 360), Image.LANCZOS), (x, y)); d.text((x + 6, y + 4), ids[k], font=f, fill=YEL, stroke_width=3, stroke_fill=DARK)
        S.paste(im.resize((320, 180), Image.LANCZOS), (10 + cols * 660 + q * 340, y + 90))
    S.save(f"{OUT}/sheet_r4.jpg", quality=80); print(f"{OUT}/sheet_r4.jpg")

if __name__ == "__main__":
    want = sys.argv[1:]; os.makedirs(OUT + "/small", exist_ok=True)
    for v in V:
        if want and v["id"] not in want: continue
        c = v["fn"]().convert("RGBA"); credit(c, v["id"] == "r4_20"); c = c.convert("RGB"); c.save(f"{OUT}/{v['id']}.jpg", quality=90)
        c.resize((320, 180), Image.LANCZOS).save(f"{OUT}/small/{v['id']}_320.jpg", quality=88); print(v["id"], v["label"])
    json.dump([{k: v[k] for k in ("id", "label", "tests")} for v in V], open(f"{OUT}/variants.json", "w"), indent=1)
    sheet([v["id"] for v in V if os.path.exists(f"{OUT}/{v['id']}.jpg")])
