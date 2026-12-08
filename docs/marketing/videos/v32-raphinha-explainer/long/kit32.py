"""v32 long: the look for "How Barcelona Turned a 10-Goal Winger Into Europe's Top Scorer" (16:9, 1920x1080).

Real photos and cut-outs (press / Wikimedia, stills only, credited small) live in .recordings/v32long/photos and never go
in git. Our own 3D men (men3d) are marked ILLUSTRATION. A NEW set of transitions for this video (Harry, 8 Dec: "we don't
want the same transitions every single video"): whip, ballcam, leak, crest, tear, page, glitch, zoomblur, brush, iris,
tiles, shutter, cut. None of the Cunha video's net / runner / slide / keeper / flip wipes."""
import math, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
import core_long as K
from core_long import (W, H, SAFE, WHITE, DARK, GREEN, RED, YEL, INK, GREY, PX, reg, BOX, sstep, eout, fade, pad, sized, trim,
                       clean, outline, outline2, silhouette, shadowed, put, paste_at, label, illus, arrow, dotted, drawn_line,
                       q_glyph, fit_q, pitch_real, blank, dark_bg, zoom, tint)

REPO = K.REPO
REC = REPO + "/.recordings/v32long"
PH = REC + "/photos/"
GOLD = (236, 190, 70); GARNET = (165, 22, 60); BLAUGRANA = (22, 52, 130); LEEDS_Y = (255, 205, 0); PAPER = (240, 232, 214)
PSB = lambda s: ImageFont.truetype(REPO + "/.recordings/fonts/Poppins-SemiBoldItalic.ttf", int(s))
PB = lambda s: ImageFont.truetype(REPO + "/.recordings/fonts/Poppins-Bold.ttf", int(s))

def bk(x): return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2     # back-out ease (overshoot ~1.1)
def pop(u, d=0.32):
    if u <= 0: return 0.0
    if u >= d: return 1.0
    return bk(u / d)
K.pop = pop

# ================================================================== credits for every real photo (shown small on screen)
CREDIT = {
    "flick_fe": "Photo via Football España", "bdo_outlook": "Photo via Outlook India", "bdo_si": "Photo via Sports Illustrated",
    "sign_442": "Photo via FourFourTwo", "sign_score": "Getty Images via theScore", "sign_fcb": "Photo: FC Barcelona",
    "sign_fe": "Photo via Football España", "bielsa_fotmob": "Photo via FotMob", "bielsa_yahoo": "Photo via Yahoo Sports",
    "bielsa_yahoo2": "Photo via Yahoo Sports", "brent_yahoo": "Photo via Yahoo Sports", "brent_442": "Photo via FourFourTwo",
    "brent_sky": "Photo via Sky Sports", "knee_caught": "TV frame via CaughtOffside", "knee_sportbible": "TV frame via SPORTbible",
    "bay_si": "Photo via Sports Illustrated", "bay_yahoo": "Photo via Yahoo Sports", "bay_cbs": "Photo via CBS Sports",
    "cel_101": "Photo via 101 Great Goals", "cel_excel": "Photo via Excélsior", "cel_wst": "Photos via World Soccer Talk",
    "dep_score": "Getty Images via theScore", "mb_sky": "Photo via Sky Sports", "ps_bbg2": "Getty Images via Barça Blaugranes",
    "pr_4": "Photo via Yahoo Sports", "bz_1": "Photo via Yahoo Sports", "bz_7": "Photo via Sports Illustrated", "bz_8": "Photo: FC Barcelona", "dep_bd": "Photo via bdnews24", "dep_qt": "Photo via Qatar Tribune",
}
def credit(im, name, y=None, x=None):
    t = CREDIT.get(name, "Press photo")
    d = ImageDraw.Draw(im); f = PX(19); tw = d.textlength(t, font=f); x = (SAFE[2] - tw) if x is None else x; y = 1040 if y is None else y
    n = sum(1 for k_ in BOX if k_.startswith("fx:credit")); y -= 26 * n                 # a second credit in one frame stacks above the first
    d.text((x, y), t, font=f, fill=(226, 230, 236), stroke_width=3, stroke_fill=DARK); reg("fx:credit" + (str(n) if n else ""), (x, y, x + tw, y + 26))

# ================================================================== photos: full-screen, 2.5D parallax, always moving
_P = {}
def _photo(name):
    if name not in _P:
        P = Image.open(PH + "web/" + name + ".jpg").convert("RGB")
        m = None
        if os.path.exists(PH + "fg_" + name + ".png"):
            A = Image.open(PH + "fg_" + name + ".png").getchannel("A").resize(P.size, Image.BILINEAR)
            A = A.point(lambda v: 255 if v > 128 else 0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.5))
            m = A
        _P[name] = (P, m)
    return _P[name]
_BG = {}
def _bgfill(name, P):
    """The background layer for the parallax: the photo, a little soft, the subject area blurred out so no ghost shows."""
    if name not in _BG:
        _, m = _photo(name); B = P.filter(ImageFilter.GaussianBlur(2.2))
        if m is not None:
            hole = m.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(18))
            smear = P.resize((P.width // 16, P.height // 16), Image.BILINEAR).filter(ImageFilter.GaussianBlur(3)).resize(P.size, Image.BICUBIC)
            B = Image.composite(smear, B, hole)
        _BG[name] = B
    return _BG[name]
def _view(img, z, cx, cy, mode=Image.BILINEAR):
    """Crop a W:H window of zoom z (1 = cover) centred at (cx, cy) in img's own pixels, resized to the frame."""
    s = max(W / img.width, H / img.height) * max(1.0, z); cw, ch = min(img.width, W / s), min(img.height, H / s)
    cx = min(max(cw / 2, cx), img.width - cw / 2); cy = min(max(ch / 2, cy), img.height - ch / 2)
    return img.resize((W, H), mode, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2))
def photo(name, u, dur, focus=(0.5, 0.45), z=(1.04, 1.13), pan=(0.0, 0.0), par=True, shade=True, tag=None, cred=True, grade=None):
    """A real still that is never static: a slow push (z0 -> z1 over dur), a drift (pan = fraction of the frame), and a
    parallax: the cut-out subject moves 40 % more than the background. Returns RGBA."""
    P, m = _photo(name); k = sstep(-0.2, dur + 0.2, u)
    zz = z[0] + (z[1] - z[0]) * k; cx = P.width * (focus[0] + pan[0] * (k - 0.5)); cy = P.height * (focus[1] + pan[1] * (k - 0.5))
    if m is not None and par:
        bg = _view(_bgfill(name, P), zz * 0.985, cx - P.width * pan[0] * 0.25 * (k - 0.5), cy)
        zf = zz * (1 + 0.035 * k); fx = cx + P.width * pan[0] * 0.4 * (k - 0.5)
        fg = _view(P, zf, fx, cy); fm = _view(m, zf, fx, cy, Image.BILINEAR)
        im = Image.composite(fg, bg, fm).convert("RGBA")
    else:
        im = _view(P, zz, cx, cy).convert("RGBA")
    if grade == "flash": im = tint(im, 0.25, 0.85)
    if shade:
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
        for i in range(12): d.rectangle([0, H - 260 + i * 22, W, H], fill=(0, 0, 0, 12))
        for i in range(8): d.rectangle([0, 0, W, 150 - i * 18], fill=(0, 0, 0, 12))
        im.alpha_composite(sh)
    if tag: photo_tag(im, tag)
    if cred: credit(im, name)
    return im
def photo_tag(im, t, x=SAFE[0], y=136, col=GARNET):
    d = ImageDraw.Draw(im); f = PX(34); tw = d.textlength(t, font=f)
    d.rounded_rectangle([x, y, x + tw + 58, y + 60], radius=12, fill=(8, 12, 18)); d.rectangle([x, y, x + 12, y + 60], fill=col)
    d.text((x + 34, y + 8), t, font=f, fill=WHITE); reg("label:phototag", (x, y, x + tw + 58, y + 60))

# ================================================================== cut-outs (real people), cleaned, white outline
_CUTS = {}; _LC = {}
def _load_cut(name):
    if name not in _LC: _LC[name] = _load_cut_(name)
    return _LC[name]
def _load_cut_(name):
    src = {"flick": PH + "cut_flick.png", "dembele": PH + "cut_dembele_bdo.png", "raph_leeds": PH + "cut_raph_leeds.png",
           "raph_sign": PH + "cut_raph_sign.png", "bielsa": PH + "cut_bielsa.png",
           "raph": REPO + "/.recordings/statics/photos/cut_raphinha.png", "haaland": REPO + "/.recordings/statics/photos/cut_haaland_fists.png",
           "messi": REPO + "/.recordings/statics/photos/cut_messi.png", "mbappe": PH + "cut_mbappe_rm.png",
           "mbappe_full": PH + "cut_mbappe_rm.png", "press_lead": PH + "cut_press_lead.png", "press_run": PH + "cut_press_run.png",
           "bay_three": PH + "cut_bay_three.png", "bay_arms": PH + "cut_bay_arms.png", "bay_fcb": PH + "cut_bay_fcb.png", "raph_head": REPO + "/.recordings/statics/photos/heads/Raphinha.png"}[name]
    L = Image.open(src).convert("RGBA")
    if max(L.size) > 2200: L.thumbnail((2200, 2200), Image.LANCZOS)
    a = L.getchannel("A").point(lambda v: 255 if v > 90 else 0)
    a = a.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(7))        # drop thin bits (a microphone stand)
    from scipy import ndimage as nd
    lab, n = nd.label(np.array(a) > 0)
    if n > 1:
        sizes = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); keep = 1 + int(np.argmax(sizes))
        a = Image.fromarray(((lab == keep) * 255).astype(np.uint8))
    L.putalpha(Image.fromarray(np.minimum(np.array(L.getchannel("A")), np.array(a.filter(ImageFilter.GaussianBlur(1.0))))))
    if name == "dembele": L = L.crop((0, 0, int(L.width * 0.66), L.height))      # the lectern edge on the right
    return clean(trim(L))
def cut(name, h, line=True, fadebot=0.0):
    key = (name, int(h), line, fadebot)
    if key not in _CUTS:
        L = sized(_load_cut(name), int(h))
        if fadebot > 0:
            a = np.array(L.getchannel("A")).astype(np.float32); n = int(L.height * fadebot)
            a[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.4; L.putalpha(Image.fromarray(a.astype(np.uint8)))
        _CUTS[key] = outline2(pad(L, 12)) if line else pad(L, 12)
    return _CUTS[key]
def head_box(name, L, x, y, frac=(0.18, 0.02, 0.82, 0.30)):
    """The face of a cut-out pasted at (x, y): a rough box for the overlap check (top 30 %, middle 64 %)."""
    reg("head:" + name, (x + L.width * frac[0], y + L.height * frac[1], x + L.width * frac[2], y + L.height * frac[3]))
def mystery(h):
    S = outline2(pad(silhouette(sized(_load_cut("mbappe_full"), int(h))), 12)).copy(); qx, qy, g = fit_q(S, margin=8, top=int(h * 0.38))
    S.alpha_composite(g, (int(qx), int(qy))); return S

# ================================================================== backgrounds
_BGS = {}
def night_bg(hue=(9, 14, 26), glow=(40, 30, 70), seed=1):
    key = (hue, glow, seed)
    if key not in _BGS:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); r = np.sqrt(((xx - W * 0.5) / W) ** 2 + ((yy - H * 0.45) / H) ** 2)
        a = np.array(hue, np.float32) + np.array(glow, np.float32) * np.clip(1 - r * 1.7, 0, 1)[..., None]
        rng = np.random.default_rng(seed); a += rng.normal(0, 2.2, a.shape)
        _BGS[key] = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
    return _BGS[key].copy()
def paper_bg(seed=3):
    """Scrapbook paper for the Leeds memories: warm cream with fibres and a soft vignette."""
    key = ("paper", seed)
    if key not in _BGS:
        rng = np.random.default_rng(seed); a = np.ones((H, W, 3), np.float32) * np.array(PAPER, np.float32)
        n = Image.fromarray(np.clip(128 + rng.normal(0, 1, (H // 2, W // 2)) * 40, 0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        a *= (1 + (np.array(n, np.float32) - 128) / 128 * 0.05)[..., None]
        yy, xx = np.mgrid[0:H, 0:W]; v = 1 - 0.32 * (((xx - W / 2) / (W / 1.2)) ** 2 + ((yy - H / 2) / (H / 1.1)) ** 2)
        a *= v[..., None]; L = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(L)
        for _ in range(500):
            x, y = rng.uniform(0, W), rng.uniform(0, H); ang = rng.uniform(0, math.pi); ln = rng.uniform(6, 26)
            d.line([(x, y), (x + ln * math.cos(ang), y + ln * math.sin(ang))], fill=(206, 196, 176), width=1)
        _BGS[key] = L.convert("RGBA")
    return _BGS[key].copy()
def blueprint_bg():
    if "bp" not in _BGS:
        L = Image.new("RGBA", (W, H), (18, 52, 104, 255)); d = ImageDraw.Draw(L)
        for x in range(0, W, 40): d.line([(x, 0), (x, H)], fill=(40, 84, 140), width=1 if x % 200 else 3)
        for y in range(0, H, 40): d.line([(0, y), (W, y)], fill=(40, 84, 140), width=1 if y % 200 else 3)
        _BGS["bp"] = L
    return _BGS["bp"].copy()

# ================================================================== little graphic pieces
def big_text(im, t, cx, cy, size, fg=WHITE, sw=8, name=None, font=None, alpha=1.0):
    d = ImageDraw.Draw(im); f = font or PX(size); w = d.textlength(t, font=f); bb = d.textbbox((0, 0), t, font=f)
    x = cx - w / 2; y = cy - (bb[1] + bb[3]) / 2; d.text((x, y), t, font=f, fill=fg, stroke_width=sw, stroke_fill=DARK)
    reg("label:" + (name or t), (x - sw, y + bb[1] - sw, x + w + sw, y + bb[3] + sw)); return (x, y + bb[1], x + w, y + bb[3])
def stamp(im, t, u, cx, cy, size=64, bg=RED, fg=WHITE, rot=0, name=None, out=None):
    """A Tifo stamp: slams in on a back-out curve; `out` = seconds after which it punches forward and fades."""
    s = pop(u); al = 1.0
    if out is not None and u > out: q = min(1.0, (u - out) / 0.18); s *= 1 + 0.25 * q; al = 1 - q
    if s <= 0.01 or al <= 0.01: return
    f = PX(size); w = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f)); h = int(size * 1.45)
    L = Image.new("RGBA", (w + 64, h + 14), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([5, 5, w + 58, h + 8], radius=16, fill=bg, outline=WHITE, width=5)
    d.text((32, 7 + h / 2 - size * 0.66), t, font=f, fill=fg)
    if rot: L = L.rotate(rot, expand=True, resample=Image.BICUBIC)
    paste_at(im, fade(L, al), s, cx, cy, "label:" + (name or t))
K.stamp = stamp
def tick(d, x, y, s=40, col=GREEN):
    d.line([(x - s * 0.5, y), (x - s * 0.15, y + s * 0.35), (x + s * 0.55, y - s * 0.45)], fill=DARK, width=int(s * 0.32) + 6, joint="curve")
    d.line([(x - s * 0.5, y), (x - s * 0.15, y + s * 0.35), (x + s * 0.55, y - s * 0.45)], fill=col, width=int(s * 0.32), joint="curve")
def cross(d, x, y, s=40, col=RED, k=1.0):
    for a, b in (((x - s / 2, y - s / 2), (x + s / 2, y + s / 2)), ((x + s / 2, y - s / 2), (x - s / 2, y + s / 2))):
        e = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
        d.line([a, e], fill=DARK, width=int(s * 0.3) + 6); d.line([a, e], fill=col, width=int(s * 0.3))
def strike(d, box, k, col=RED, w=12):
    x0, y0, x1, y1 = box; ym = (y0 + y1) / 2
    if k > 0: d.line([(x0 - 10, ym + 6), (x0 - 10 + (x1 - x0 + 20) * min(1, k), ym - 6)], fill=col, width=w)
def panel(im, box, fill=(12, 18, 30, 235), r=22, outline_=None):
    d = ImageDraw.Draw(im, "RGBA"); d.rounded_rectangle(box, radius=r, fill=fill, outline=outline_, width=4 if outline_ else 0)
def tifo(im, t, cx, cy, size=56, bg=WHITE, fg=INK, edge=GREEN, name=None, rot=0.0, s=1.0):
    """A Tifo label box with a green edge (the house title look)."""
    f = PX(size); w = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f)); hh = int(size * 1.4)
    L = Image.new("RGBA", (w + 80, hh + 18), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rectangle([10, 10, w + 74, hh + 14], fill=(0, 0, 0, 110)); d.rectangle([0, 0, w + 64, hh + 4], fill=bg)
    if edge: d.rectangle([0, 0, 16, hh + 4], fill=edge)
    d.text((40, hh / 2 + 2 - size * 0.68), t, font=f, fill=fg)
    if rot: L = L.rotate(rot, expand=True, resample=Image.BICUBIC)
    if s > 0.01: paste_at(im, L, s, cx, cy, "label:" + (name or t))
_BALL = {}
def real_ball(r):
    if r in _BALL: return _BALL[r]
    s = 4 * r; a = np.zeros((s, s, 4), np.uint8)
    yy, xx = np.mgrid[0:s, 0:s]; dx = (xx - s / 2) / (s / 2); dy = (yy - s / 2) / (s / 2); rr = dx * dx + dy * dy; ins = rr <= 1
    z = np.sqrt(np.clip(1 - rr, 0, 1)); lig = np.clip(0.25 + 0.75 * (z * 0.7 - dx * 0.35 - dy * 0.45), 0, 1)
    for c in range(3): a[..., c] = (lig * 250).astype(np.uint8)
    a[..., 3] = ins * 255; L = Image.fromarray(a); d = ImageDraw.Draw(L); c = s / 2
    for ang, dist, sz in [(-20, 0.15, 0.22)] + [(-110 + 72 * i, 0.85, 0.17) for i in range(5)]:
        px = c + dist * c * math.cos(math.radians(ang)) * 0.8; py = c + dist * c * math.sin(math.radians(ang)) * 0.8
        d.polygon([(px + sz * c * math.cos(math.radians(ang + 90 + 72 * j)), py + sz * c * math.sin(math.radians(ang + 90 + 72 * j))) for j in range(5)], fill=(40, 42, 50))
    m = Image.new("L", (s, s), 0); ImageDraw.Draw(m).ellipse([0, 0, s - 1, s - 1], fill=255); L.putalpha(Image.fromarray(np.minimum(np.array(m), np.array(L.getchannel("A")))))
    _BALL[r] = L.resize((s // 2, s // 2), Image.LANCZOS); return _BALL[r]
def padlock(open_=0.0, scale=1.0, label_="THE HABIT", glow=0.0):
    """The padlock card. open_ 0..1 lifts the shackle and turns it. A full layer, ~520x560 at scale 1."""
    Wd, Hd = 560, 600; L = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    if glow > 0:
        g = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0)); ImageDraw.Draw(g).ellipse([20, 60, Wd - 20, Hd - 20], fill=GOLD + (int(150 * glow),))
        L.alpha_composite(g.filter(ImageFilter.GaussianBlur(40)))
    bx0, by0, bx1, by1 = 90, 250, 470, 560
    lift = 70 * eout(open_); cx = (bx0 + bx1) / 2
    sh = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    ds.arc([cx - 130, 70 - lift, cx + 130, 330 - lift], 180, 360, fill=DARK, width=74); ds.arc([cx - 130, 70 - lift, cx + 130, 330 - lift], 180, 360, fill=(196, 202, 212), width=56)
    ds.line([(cx - 130 + 28, 200 - lift), (cx - 130 + 28, 270 - lift)], fill=DARK, width=74); ds.line([(cx - 130 + 28, 200 - lift), (cx - 130 + 28, 270 - lift)], fill=(196, 202, 212), width=56)
    ds.line([(cx + 130 - 28, 200 - lift), (cx + 130 - 28, 270 - lift * 0.2)], fill=DARK, width=74); ds.line([(cx + 130 - 28, 200 - lift), (cx + 130 - 28, 270 - lift * 0.2)], fill=(196, 202, 212), width=56)
    if open_ > 0: sh = sh.rotate(-28 * eout(open_), center=(cx - 102, 260), resample=Image.BICUBIC)
    L.alpha_composite(sh)
    d.rounded_rectangle([bx0 - 8, by0 - 8, bx1 + 8, by1 + 8], radius=46, fill=DARK); d.rounded_rectangle([bx0, by0, bx1, by1], radius=40, fill=GOLD)
    d.rounded_rectangle([bx0 + 16, by0 + 16, bx1 - 16, by0 + 60], radius=20, fill=(250, 214, 110))
    d.ellipse([cx - 34, 340, cx + 34, 408], fill=DARK); d.polygon([(cx - 18, 390), (cx + 18, 390), (cx + 26, 470), (cx - 26, 470)], fill=DARK)
    f = PX(46); tw = d.textlength(label_, font=f); d.rounded_rectangle([cx - tw / 2 - 26, 488, cx + tw / 2 + 26, 548], radius=12, fill=DARK)
    d.text((cx - tw / 2, 490), label_, font=f, fill=GOLD)
    return L if scale == 1 else L.resize((int(Wd * scale), int(Hd * scale)), Image.LANCZOS)
def polaroid(name, pw=520, caption=None, rot=-3.0, focus=(0.5, 0.45), tape=True):
    """A printed photo on the scrapbook page: white border, a handwritten caption, tape on the top."""
    key = ("pol", name, pw, caption, rot, focus)
    if key in _CUTS: return _CUTS[key]
    P, _ = _photo(name); ph = int(pw * 0.72); s = max(pw / P.width, ph / P.height)
    cw, ch = pw / s, ph / s; cx = min(max(cw / 2, P.width * focus[0]), P.width - cw / 2); cy = min(max(ch / 2, P.height * focus[1]), P.height - ch / 2)
    img = P.resize((pw, ph), Image.LANCZOS, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2))
    bd, bot = 20, 96 if caption else 26
    C = Image.new("RGBA", (pw + 2 * bd, ph + bd + bot), (252, 251, 246, 255)); C.paste(img, (bd, bd)); d = ImageDraw.Draw(C)
    if caption:
        f = PSB(40)
        while d.textlength(caption, font=f) > pw - 20: f = PSB(f.size - 2)
        d.text((bd + 10, ph + bd + 22), caption, font=f, fill=(26, 30, 40))
    cr = CREDIT.get(name, "")
    if cr: f = PX(15); d.text((pw + bd - d.textlength(cr, font=f) - 6, ph + bd - 24), cr, font=f, fill=WHITE, stroke_width=2, stroke_fill=DARK)
    if tape:
        T = Image.new("RGBA", (190, 52), (236, 226, 170, 190)); C2 = Image.new("RGBA", (C.width, C.height + 30), (0, 0, 0, 0)); C2.paste(C, (0, 30))
        T = T.rotate(4, expand=True); C2.alpha_composite(T, (C.width // 2 - T.width // 2, 6)); C = C2
    C = C.rotate(rot, expand=True, resample=Image.BICUBIC)
    sh = Image.new("RGBA", (C.width + 60, C.height + 60), (0, 0, 0, 0)); a = np.array(C.getchannel("A")) * 0.5
    sh.paste(Image.new("RGBA", C.size, (0, 0, 0, 255)), (34, 40), Image.fromarray(a.astype(np.uint8))); sh = sh.filter(ImageFilter.GaussianBlur(12))
    sh.alpha_composite(C, (20, 20)); _CUTS[key] = sh; return sh
def drop_in(im, L, u, cx, cy, name, d_in=0.3, rot0=8):
    """A card dropped on the page: big + turned -> settles (0.3 s)."""
    if u <= 0: return
    k = eout(min(1, u / d_in)); s = 1.35 - 0.35 * k; al = min(1.0, u / 0.08)
    M = L.resize((int(L.width * s), int(L.height * s)), Image.BILINEAR)
    if k < 1: M = M.rotate(rot0 * (1 - k), expand=True, resample=Image.BICUBIC)
    im.alpha_composite(fade(M, al), (int(cx - M.width / 2), int(cy - M.height / 2)))
    if k >= 1: reg("label:card:" + name, (cx - M.width / 2 + 30, cy - M.height / 2 + 30, cx + M.width / 2 - 30, cy + M.height / 2 - 30))
def count_text(n0, n1, k): return str(int(round(n0 + (n1 - n0) * min(1, max(0, k)))))
def grain(im, T, amt=10):
    rng = np.random.default_rng(int(T * 30) % 997); n = rng.normal(0, amt, (H // 3, W // 3)).astype(np.float32)
    N = Image.fromarray(np.clip(128 + n, 0, 255).astype(np.uint8)).resize((W, H), Image.NEAREST)
    a = np.asarray(im.convert("RGB"), np.float32) + (np.asarray(N, np.float32)[..., None] - 128) * 0.6
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
def shake(im, amp, T):
    if amp < 0.5: return im
    dx = amp * math.sin(T * 91); dy = amp * math.cos(T * 77); out = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    big = im.resize((int(W * 1.03), int(H * 1.03)), Image.BILINEAR); out.alpha_composite(big, (int(-W * 0.015 + dx), int(-H * 0.015 + dy))); return out

# ================================================================== TRANSITIONS (new set for v32)
def _rgb(x): return x.convert("RGB")
def hblur(im, k):
    """Horizontal motion blur, k = smear in pixels (fast: scale down in x, back up)."""
    if k < 2: return im
    f = max(2, int(k / 3)); return im.resize((max(8, W // f), H), Image.BILINEAR).resize((W, H), Image.BILINEAR).filter(ImageFilter.BoxBlur(1))
def radial(im, amt, cx=W / 2, cy=H / 2, n=6):
    """A zoom blur: average of n copies scaled up to (1 + amt) about (cx, cy)."""
    if amt < 0.004: return im
    acc = np.zeros((H, W, 3), np.float32)
    for i in range(n): acc += np.asarray(zoom(im.convert("RGB"), 1 + amt * i / (n - 1), cx, cy), np.float32)
    return Image.fromarray((acc / n).astype(np.uint8)).convert("RGBA")
_SHIELD = None
def shield_mask(s, cx=W / 2, cy=H / 2):
    pts = [(-1, -1.1), (1, -1.1), (1, 0.15), (0.55, 0.85), (0, 1.15), (-0.55, 0.85), (-1, 0.15)]
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon([(cx + x * s, cy + y * s) for x, y in pts], fill=255); return m, [(cx + x * s, cy + y * s) for x, y in pts]
def transition(kind, A, B, p, T=0.0):
    A = A.convert("RGBA"); B = B.convert("RGBA")
    if p <= 0: return A
    if p >= 1: return B
    if kind == "cut":                                    # hard cut + 2-frame flash + a punch on B
        if p < 0.5: return A
        q = (p - 0.5) / 0.5; out = zoom(B, 1.05 - 0.05 * eout(q)); out.alpha_composite(Image.new("RGBA", (W, H), (255, 255, 255, int(200 * (1 - q) ** 2)))); return out
    if kind in ("whip", "whipL"):                         # whip-pan: both pictures slide with a heavy smear
        sgn = 1 if kind == "whip" else -1; q = sstep(0, 1, p); off = int(W * q) * sgn
        out = Image.new("RGBA", (W, H), (0, 0, 0, 255)); out.alpha_composite(A, (-off, 0)) if abs(off) < W else None
        out.alpha_composite(B, (W * sgn - off, 0)); return hblur(out, 260 * math.sin(math.pi * q))
    if kind == "ballcam":                                 # a ball is kicked at the camera, fills the frame, B behind it
        q = p; r = 40 * math.exp(q * math.log(2400 / 40)); cx = W * (0.5 + 0.12 * math.sin(q * 3)); cy = H * (0.9 - 0.45 * sstep(0, 0.6, q))
        if q < 0.55:
            out = radial(A, 0.06 * q, cx, cy, 4); L = real_ball(max(8, int(r))).rotate(-q * 1500, resample=Image.BICUBIC)
            out.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2))); return out
        k = sstep(0.55, 1, q); out = radial(B, 0.18 * (1 - k), W / 2, H / 2, 5)
        if k < 0.6:
            wf = Image.new("RGBA", (W, H), (248, 248, 250, int(255 * (1 - k / 0.6) ** 2))); out.alpha_composite(wf)
        return out
    if kind == "leak":                                    # a warm film light-leak sweeps across, A burns out, B burns in
        q = sstep(0, 1, p); base = A if p < 0.5 else B
        yy, xx = np.mgrid[0:H:4, 0:W:4].astype(np.float32); cx = -400 + (W + 800) * q
        g = np.exp(-(((xx - cx) / 520) ** 2 + ((yy - H * 0.4) / 700) ** 2)) + 0.6 * np.exp(-(((xx - cx + 500) / 300) ** 2 + ((yy - H * 0.8) / 300) ** 2))
        g *= (0.35 + 1.4 * math.sin(math.pi * q))
        G = Image.fromarray(np.clip(g * 255, 0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        a = np.asarray(base.convert("RGB"), np.float32); gg = np.asarray(G, np.float32)[..., None] / 255
        a = a + gg * np.array([255, 150, 60], np.float32) * 1.1 + math.sin(math.pi * q) ** 3 * 120
        return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
    if kind == "crest":                                   # zoom through a garnet-and-blue shield (our own drawing, no real crest)
        q = sstep(0, 1, p); s = 30 * math.exp(q * math.log(2600 / 30))
        m, pts = shield_mask(s); out = zoom(A, 1 + 0.25 * q); inner = zoom(B, 1.35 - 0.35 * q)
        out.paste(inner, (0, 0), m); d = ImageDraw.Draw(out)
        if s < 1400:
            d.line(pts + [pts[0]], fill=WHITE, width=max(4, int(s * 0.06)))
            bw = max(3, int(s * 0.12)); d.line(pts[:2], fill=GARNET, width=bw)
        return out
    if kind == "tear":                                    # A (Leeds) tears down the middle and is pulled apart: B is underneath
        q = sstep(0, 1, p); gap = (W * 0.62) * q ** 1.4; rng = np.random.default_rng(11)
        ys = np.linspace(0, H, 40); jag = rng.uniform(-28, 28, len(ys))
        out = B.copy(); d0 = ImageDraw.Draw(out, "RGBA"); d0.rectangle([0, 0, W, H], fill=(0, 0, 0, int(90 * (1 - q))))
        for side in (-1, 1):
            m = Image.new("L", (W, H), 0)
            poly = [(W / 2 + jag[i] + side * 4, y) for i, y in enumerate(ys)]
            poly = poly + ([(W, H), (W, 0)] if side > 0 else [(0, H), (0, 0)])
            ImageDraw.Draw(m).polygon(poly, fill=255); half = Image.new("RGBA", (W, H), (0, 0, 0, 0)); half.paste(A, (0, 0), m)
            dx = side * gap / 2; rot = side * 6 * q
            half = half.rotate(rot, center=(W / 2 + side * W / 2, H), resample=Image.BILINEAR)
            out.alpha_composite(half, (int(dx), 0))
            dd = ImageDraw.Draw(out)
            edge = [(W / 2 + jag[i] + side * 4 + dx, y) for i, y in enumerate(ys)]
            dd.line(edge, fill=(250, 250, 250), width=10)
            for i in range(0, len(edge) - 1, 2): dd.line([edge[i], (edge[i][0] - side * rng.uniform(6, 22), edge[i][1] + 8)], fill=(235, 235, 235), width=3)
        return out
    if kind == "page":                                    # a scrapbook page turns (right to left), B is the next page
        q = sstep(0, 1, p); xf = W * (1 - q); out = B.copy()
        if xf > 2:
            out.paste(A.crop((0, 0, int(xf), H)), (0, 0))
            bw = int(min(W - xf, xf, 360 * math.sin(math.pi * q) + 40))
            if bw > 4:
                back = A.crop((int(xf), 0, min(W, int(xf + bw)), H)).transpose(Image.FLIP_LEFT_RIGHT).convert("RGB")
                back = Image.blend(back, Image.new("RGB", back.size, PAPER), 0.78).convert("RGBA")
                g = np.linspace(0.65, 1.0, back.width)[None, :, None]; ba = np.asarray(back, np.float32); ba[..., :3] *= g
                out.alpha_composite(Image.fromarray(ba.astype(np.uint8)), (int(xf - back.width), 0))
            sh = Image.new("RGBA", (80, H), (0, 0, 0, 0)); sa = np.zeros((H, 80, 4), np.uint8); sa[..., 3] = (np.linspace(120, 0, 80)[None, :]).astype(np.uint8)
            out.alpha_composite(Image.fromarray(sa), (int(min(W - 1, xf)), 0))
        return out
    if kind == "glitch":                                  # a digital glitch hit: RGB split, torn slices, blocks (rehooks)
        base = A if p < 0.5 else B; q = 1 - abs(2 * p - 1); rng = np.random.default_rng(int(p * 97) + 3)
        a = np.asarray(base.convert("RGB")).copy(); sh = int(36 * q)
        if sh: a[..., 0] = np.roll(a[..., 0], sh, 1); a[..., 2] = np.roll(a[..., 2], -sh, 1)
        for _ in range(int(14 * q) + 1):
            y0 = int(rng.uniform(0, H - 20)); hh = int(rng.uniform(8, 70)); a[y0:y0 + hh] = np.roll(a[y0:y0 + hh], int(rng.uniform(-160, 160) * q), 1)
        for _ in range(int(10 * q)):
            x0, y0 = int(rng.uniform(0, W - 120)), int(rng.uniform(0, H - 60)); a[y0:y0 + int(rng.uniform(10, 60)), x0:x0 + int(rng.uniform(40, 220))] = rng.choice([[52, 208, 88], [255, 255, 255], [10, 12, 16]])
        return Image.fromarray(a).convert("RGBA")
    if kind == "zoomblur":                                # punch in through A, land on B
        if p < 0.5: q = p / 0.5; return radial(zoom(A, 1 + 0.6 * q ** 2), 0.25 * q, n=5)
        q = (p - 0.5) / 0.5; return radial(zoom(B, 1.4 - 0.4 * eout(q)), 0.25 * (1 - q), n=5)
    if kind == "brush":                                   # a rough green paint stroke sweeps across, B is behind it
        q = sstep(0, 1, p)
        def edge(k):                                      # a rough diagonal edge at progress k (0 = off left, 1 = off right)
            x0 = -700 + (W + 1400) * k; pts = []
            for i in range(41):
                y = -20 + (H + 40) * i / 40; pts.append((x0 + 0.45 * (H / 2 - y) + 26 * math.sin(i * 1.7) + 14 * math.sin(i * 4.3), y))
            return pts
        front = edge(sstep(0, 0.62, q)); back = edge(sstep(0.38, 1, q))
        out = A.copy()
        mB = Image.new("L", (W, H), 0); ImageDraw.Draw(mB).polygon([(-900, -20)] + back + [(-900, H + 20)], fill=255)
        mG = Image.new("L", (W, H), 0); ImageDraw.Draw(mG).polygon([(-900, -20)] + front + [(-900, H + 20)], fill=255)
        out.paste(Image.new("RGBA", (W, H), GREEN + (255,)), (0, 0), mG.filter(ImageFilter.GaussianBlur(1.5)))
        out.paste(B, (0, 0), mB.filter(ImageFilter.GaussianBlur(1.5)))
        return out
    if kind == "iris":                                    # a spotlight closes on A and opens on B
        out = (A if p < 0.5 else B).copy(); q = abs(2 * p - 1); r = 30 + 1250 * q ** 1.6
        m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).ellipse([W / 2 - r, H / 2 - r, W / 2 + r, H / 2 + r], fill=255); m = m.filter(ImageFilter.GaussianBlur(30))
        bg = Image.new("RGBA", (W, H), (0, 0, 0, 255)); bg.paste(out, (0, 0), m); return bg
    if kind == "tiles":                                   # the frame breaks into squares that turn over diagonally
        out = A.copy(); n = 120; cols = 16; rows = 9
        for i in range(cols):
            for j in range(rows):
                k = sstep(0, 1, (p - (i + j) / (cols + rows) * 0.55) / 0.45)
                if k <= 0: continue
                x0, y0 = i * n, j * n; src = A if k < 0.5 else B; s = abs(1 - 2 * k)
                tile = src.crop((x0, y0, x0 + n, y0 + n)); ImageDraw.Draw(out).rectangle([x0, y0, x0 + n, y0 + n], fill=(8, 12, 18))
                if s > 0.02: tw = max(1, int(n * s)); out.paste(tile.resize((tw, n)), (x0 + (n - tw) // 2, y0))
        return out
    if kind == "shutter":                                 # a camera aperture closes and opens
        out = (A if p < 0.5 else B).copy(); q = abs(2 * p - 1); R = 1300 * q + 1
        d = ImageDraw.Draw(out); nb = 7; rot = (1 - q) * 1.2
        for i in range(nb):
            a0 = 2 * math.pi * i / nb + rot; a1 = a0 + 2 * math.pi / nb
            p1 = (W / 2 + R * math.cos(a0), H / 2 + R * math.sin(a0)); p2 = (W / 2 + R * math.cos(a1), H / 2 + R * math.sin(a1))
            far1 = (W / 2 + 3000 * math.cos(a0 - 0.6), H / 2 + 3000 * math.sin(a0 - 0.6)); far2 = (W / 2 + 3000 * math.cos(a1 - 0.6), H / 2 + 3000 * math.sin(a1 - 0.6))
            d.polygon([p1, p2, far2, far1], fill=(14, 16, 22), outline=(60, 64, 72))
        return out
    raise ValueError(kind)

# ================================================================== v3: THE TIFO PRINT LOOK (Harry's Frame.io notes, 8 Dec 2026)
# Every background is a flat chapter colour with paper grain and an engraved stadium; every cut-out is greyscale with a
# flat shadow; every pop-up is a chunky flat block (no rounded stickers, no tilt). Overrides the older pieces above.
from PIL import ImageOps, ImageChops
ANTON = REPO + "/.recordings/fonts/Anton-Regular.ttf"; _AF = {}
def AN(s):
    s = max(8, int(s))
    if s not in _AF: _AF[s] = ImageFont.truetype(ANTON, s)
    return _AF[s]
CREAM = (250, 246, 236); NAVY = (18, 32, 74)
NOW = [0.0]; CHAP = [lambda T: 0]
PALC = [(150, 28, 62), (238, 228, 206), (18, 32, 74), (36, 84, 170), (214, 72, 52), (200, 146, 36), (238, 228, 206), (22, 120, 72)]
def chap_col(T=None): return PALC[min(len(PALC) - 1, CHAP[0](NOW[0] if T is None else T))]
def is_light(col): return sum(col) > 520
def shade(c, k): return tuple(max(0, min(255, int(v * k))) for v in c)
_ENG = {}
def engraving():
    if "e" not in _ENG:
        p = ImageOps.fit(Image.open(PH + "web/bay_cbs.jpg").convert("L"), (W, H)); e = p.filter(ImageFilter.GaussianBlur(1.2)).filter(ImageFilter.FIND_EDGES)
        _ENG["e"] = e.point(lambda v: 150 if v > 34 else 0).filter(ImageFilter.GaussianBlur(0.6))
    return _ENG["e"]
_GR = {}
def tifo_ground(col=None, lines=True):
    col = col or chap_col(); key = (col, lines)
    if key not in _GR:
        im = Image.new("RGB", (W, H), col); glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse([W * .1, -H * .3, W * .9, H * 1.1], fill=255)
        im = Image.composite(Image.new("RGB", (W, H), shade(col, 1.15)), im, glow.filter(ImageFilter.GaussianBlur(260)))
        if lines: im.paste(Image.new("RGB", (W, H), shade(col, 0.86 if is_light(col) else 0.72)), (0, 0), engraving())
        rng = np.random.default_rng(7); n = Image.fromarray(np.clip(128 + rng.normal(0, 40, (H // 2, W // 2)), 0, 255).astype(np.uint8)).resize((W, H))
        im = ImageChops.overlay(im, Image.merge("RGB", (n, n, n)).point(lambda v: 128 + (v - 128) // 3))
        _GR[key] = im.convert("RGBA")
    return _GR[key].copy()
def night_bg(hue=(9, 14, 26), glow=(40, 30, 70), seed=1): return tifo_ground()
def paper_bg(seed=3): return tifo_ground()
def mono_cut(L):
    """The print treatment: greyscale, punchy, grainy (alpha kept)."""
    g = ImageOps.autocontrast(L.convert("L"), cutoff=1); g = ImageOps.colorize(g, (16, 16, 18), (246, 242, 232), mid=(120, 118, 112))
    n = Image.effect_noise(L.size, 28).convert("L"); g = ImageChops.overlay(g, Image.merge("RGB", (n, n, n)).point(lambda v: 128 + (v - 128) // 2))
    return Image.merge("RGBA", (*g.split(), L.split()[3]))
COLOUR_CUTS = set()                                   # names that stay in colour (none by default: the print look is greyscale)
def cut(name, h, line=False, fadebot=0.0):
    key = (name, int(h), line, fadebot, "v3")
    if key not in _CUTS:
        L = sized(_load_cut(name), int(h))
        if name not in COLOUR_CUTS: L = mono_cut(L)
        if fadebot > 0:
            a = np.array(L.getchannel("A")).astype(np.float32); n = int(L.height * fadebot)
            a[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.4; L.putalpha(Image.fromarray(a.astype(np.uint8)))
        _CUTS[key] = outline2(pad(L, 12)) if line else pad(L, 12)
    return _CUTS[key]
def flat_shadow(im, C, x, y, off=(20, 16), col=None):
    col = col or shade(chap_col(), 0.55); S = Image.new("RGBA", C.size, col + (255,)); S.putalpha(C.getchannel("A"))
    x, y = int(x + off[0]), int(y + off[1]); cx0, cy0 = max(0, -x), max(0, -y)
    if cx0 < S.width and cy0 < S.height: im.alpha_composite(S.crop((cx0, cy0, S.width, S.height)), (x + cx0, y + cy0))
def block(t, font, bg, fg, padx=28, pady=14, edge=None, shadow=True):
    m = ImageDraw.Draw(Image.new("L", (1, 1))); bb = m.textbbox((0, 0), t, font=font); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    ex = 22 if edge else 0; bw, bh = tw + 2 * padx + ex, th + 2 * pady; o = 12 if shadow else 0
    L = Image.new("RGBA", (bw + o, bh + o), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    if shadow: d.rectangle([o, o, bw + o - 1, bh + o - 1], fill=(14, 17, 22, 255))
    d.rectangle([0, 0, bw - 1, bh - 1], fill=bg)
    if edge: d.rectangle([0, 0, ex - 1, bh - 1], fill=edge)
    d.text((ex + padx - bb[0], pady - bb[1]), t, font=font, fill=fg); return L
def _bg(bg): return CREAM if bg == WHITE else bg
def stamp(im, t, u, cx, cy, size=64, bg=RED, fg=WHITE, rot=0, name=None, out=None):
    """v3: a chunky flat block in Anton that drops into place (no tilt, no white rim)."""
    if u <= 0: return
    k = eout(min(1, u / 0.16)); s = 1.25 - 0.25 * k; al = min(1.0, u / 0.06)
    if out is not None and u > out: q = min(1.0, (u - out) / 0.18); al *= 1 - q
    if al <= 0.01: return
    L = block(t.upper(), AN(size * 1.15), _bg(bg), fg if _bg(bg) != CREAM else INK, padx=26, pady=12)
    paste_at(im, fade(L, al) if al < 1 else L, s, cx, cy + 14 * (1 - k), "label:" + (name or t))
K.stamp = stamp
def tifo(im, t, cx, cy, size=56, bg=WHITE, fg=INK, edge=GREEN, name=None, rot=0.0, s=1.0):
    """v3: the house label block: flat colour, a chapter edge, a hard ink shadow."""
    if s <= 0.01: return
    b = _bg(bg); L = block(t, PX(size), b, fg if not (b == CREAM and fg == WHITE) else INK, edge=edge)
    paste_at(im, L, min(s, 1.15), cx, cy, "label:" + (name or t))
def big_text(im, t, cx, cy, size, fg=WHITE, sw=8, name=None, font=None, alpha=1.0):
    """v3: big Anton words with a flat offset shadow (no outline)."""
    f = font or AN(size * 1.2); m = ImageDraw.Draw(Image.new("L", (1, 1))); bb = m.textbbox((0, 0), t, font=f); w, h = bb[2] - bb[0], bb[3] - bb[1]
    o = max(4, int(size / 16)); L = Image.new("RGBA", (w + o + 4, h + o + 4), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.text((o - bb[0], o - bb[1]), t, font=f, fill=(14, 17, 22, 255)); d.text((-bb[0], -bb[1]), t, font=f, fill=fg)
    if alpha < 1: L = fade(L, alpha)
    x, y = cx - w / 2, cy - h / 2; im.alpha_composite(L, (int(x), int(y))) if x >= 0 and y >= 0 else paste_at(im, L, 1.0, cx, cy)
    reg("label:" + (name or t), (x, y, x + w, y + h)); return (x, y, x + w, y + h)
_core_label = label
def label(im, t, cx, cy, size=40, fg=WHITE, bg=None, name=None, sw=5, alpha=1.0):
    if bg is None: return _core_label(im, t, cx, cy, size, fg, bg, name, sw, alpha)
    b = _bg(bg); L = block(t, PX(size), b, fg if not (b == CREAM and fg == WHITE) else INK, padx=20, pady=10)
    x, y = cx - L.width / 2, cy - L.height / 2; comp_ = Image.new("RGBA", im.size, (0, 0, 0, 0)); im.alpha_composite(L, (int(max(0, x)), int(max(0, y))))
    box = (x, y, x + L.width, y + L.height); reg("label:" + (name or t), box); return box
K.label = label
def photo_tag(im, t, x=SAFE[0], y=136, col=GARNET):
    L = block(t, PX(34), (14, 17, 22), WHITE, edge=col, padx=22, pady=10); im.alpha_composite(L, (int(x), int(y))); reg("label:phototag", (x, y, x + L.width, y + L.height))
def panel(im, box, fill=(12, 18, 30, 235), r=22, outline_=None):
    d = ImageDraw.Draw(im, "RGBA"); x0, y0, x1, y1 = box; d.rectangle([x0 + 14, y0 + 14, x1 + 14, y1 + 14], fill=YEL + (255,)); d.rectangle(box, fill=(18, 22, 32, 255), outline=(14, 17, 22, 255), width=4)
    d.rectangle([x0, y0, x1, y0 + 12], fill=chap_col() + (255,) if not is_light(chap_col()) else GARNET + (255,))

# ---------------------------------------------------------------- the lock, built and lit (not a flat icon)
def _metal(w, h, dark, mid, light, axis=0):
    """A cylinder-shaded metal fill w x h: dark edges, a bright band, a hot specular line."""
    t = np.linspace(-1, 1, w if axis == 0 else h); z = np.sqrt(np.clip(1 - t * t, 0, 1))
    lig = np.clip(0.18 + 0.82 * (z * 0.75 - t * 0.35), 0, 1); spec = np.exp(-((t + 0.35) / 0.08) ** 2) * 0.9
    c = (np.array(dark)[None] * (1 - lig)[:, None] + np.array(light)[None] * lig[:, None]) * 0.88 + np.array(mid)[None] * 0.12
    c = np.clip(c + spec[:, None] * 255 * 0.5, 0, 255)
    a = np.broadcast_to(c[None, :, :], (h, w, 3)) if axis == 0 else np.broadcast_to(c[:, None, :], (h, w, 3))
    return Image.fromarray(a.astype(np.uint8)).convert("RGBA")
def padlock(open_=0.0, scale=1.0, label_="THE HABIT", glow=0.0):
    """v3: a lit, metal padlock with depth: a chrome shackle tube, a brass body with bevels and a lit face, a cut keyhole,
    a soft floor shadow. open_ 0..1 lifts and turns the shackle."""
    key = ("lock3", round(open_, 3), round(scale, 3), label_, round(glow, 2))
    if key in _CUTS: return _CUTS[key]
    Wd, Hd = 560, 640; L = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0))
    if glow > 0:
        g = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0)); ImageDraw.Draw(g).ellipse([30, 80, Wd - 30, Hd - 60], fill=(255, 200, 90, int(140 * glow))); L.alpha_composite(g.filter(ImageFilter.GaussianBlur(50)))
    sh = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([100, 560, 470, 610], fill=(0, 0, 0, 150)); L.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    bx0, by0, bx1, by1 = 92, 260, 468, 560; cx = (bx0 + bx1) / 2; lift = 80 * eout(open_)
    # shackle: a tube = many concentric arcs from dark to light to dark
    S = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0)); ds = ImageDraw.Draw(S); R0, tw = 122, 50
    for i in range(tw):
        t = i / (tw - 1) * 2 - 1; z = math.sqrt(max(0, 1 - t * t)); lig = 0.15 + 0.85 * max(0, z * 0.8 - t * 0.3); sp = math.exp(-((t + 0.3) / 0.1) ** 2)
        col = tuple(int(min(255, 70 + 160 * lig + 120 * sp)) for _ in range(3)); col = (col[0], col[1], min(255, col[2] + 10)); r = R0 - tw / 2 + i
        ds.arc([cx - r, 210 - r - lift, cx + r, 210 + r - lift], 180, 360, fill=col, width=2)
        for sx in (-1, 1):
            x = cx + sx * r; y1 = 300 - (lift * 0.15 if sx > 0 else lift); ds.line([(x, 210 - lift), (x, y1)], fill=col, width=2)
    if open_ > 0: S = S.rotate(-26 * eout(open_), center=(cx - R0, 290), resample=Image.BICUBIC)
    L.alpha_composite(S)
    # body: brass, lit from top-left, with a bevel and a raised face
    m = Image.new("L", (Wd, Hd), 0); ImageDraw.Draw(m).rounded_rectangle([bx0, by0, bx1, by1], radius=44, fill=255)
    body = _metal(Wd, Hd, (92, 52, 8), (200, 150, 50), (255, 222, 120), axis=0)
    vert = np.linspace(1.12, 0.78, Hd)[:, None, None]; b = np.asarray(body.convert("RGB"), np.float32) * vert
    body = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).convert("RGBA"); L.paste(body, (0, 0), m)
    d = ImageDraw.Draw(L, "RGBA")
    d.rounded_rectangle([bx0, by0, bx1, by1], radius=44, outline=(60, 34, 4, 255), width=5)
    d.rounded_rectangle([bx0 + 8, by0 + 8, bx1 - 8, by1 - 8], radius=38, outline=(255, 236, 170, 150), width=3)
    face = [bx0 + 34, by0 + 34, bx1 - 34, by1 - 34]; d.rounded_rectangle([face[0] + 4, face[1] + 6, face[2] + 4, face[3] + 6], radius=26, fill=(70, 40, 6, 120))
    fm = Image.new("L", (Wd, Hd), 0); ImageDraw.Draw(fm).rounded_rectangle(face, radius=26, fill=255)
    fc = _metal(Wd, Hd, (150, 100, 24), (230, 180, 70), (255, 232, 150), axis=1); L.paste(fc, (0, 0), fm)
    d = ImageDraw.Draw(L, "RGBA"); d.line([(face[0] + 30, face[1] + 14), (face[2] - 30, face[1] + 14)], fill=(255, 250, 220, 200), width=5)
    # keyhole: cut in, dark with a lit lower lip
    ky = 380; d.ellipse([cx - 30, ky - 30, cx + 30, ky + 30], fill=(20, 12, 2, 255)); d.polygon([(cx - 16, ky + 14), (cx + 16, ky + 14), (cx + 24, ky + 86), (cx - 24, ky + 86)], fill=(20, 12, 2, 255))
    d.arc([cx - 32, ky - 32, cx + 32, ky + 32], 20, 160, fill=(255, 226, 140, 220), width=3)
    # rivets
    for rx_ in (bx0 + 22, bx1 - 22):
        for ry_ in (by0 + 22, by1 - 22): d.ellipse([rx_ - 7, ry_ - 7, rx_ + 7, ry_ + 7], fill=(120, 76, 14, 255)); d.ellipse([rx_ - 4, ry_ - 5, rx_ + 1, ry_], fill=(255, 236, 170, 255))
    # the engraved plate
    f = PX(40); tw_ = d.textlength(label_, font=f); d.rectangle([cx - tw_ / 2 - 22, 482, cx + tw_ / 2 + 22, 536], fill=(26, 18, 6, 255))
    d.text((cx - tw_ / 2, 484), label_, font=f, fill=(255, 214, 110))
    out = L if scale == 1 else L.resize((int(Wd * scale), int(Hd * scale)), Image.LANCZOS)
    if len(_CUTS) < 4000: _CUTS[key] = out
    return out
