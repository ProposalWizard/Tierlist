"""Drawing kit for the 16:9 long video: the short's look (Poppins Tifo labels, stamps, real cut-outs, realistic pitch,
our 3D men) rebuilt for 1920x1080. Scenes live in scenes_long.py, timing/face/render in build_long.py."""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import men3d
from men3d import (Cam, pitch, goal, KITS, ease, draw_men7, skeleton7, mix7, striker, ball_at, contact_spot, keeper_at,
                   keeper_shuffle, run_pose, TC, PX, BOX, reg, draw_ball)
from poses_snap import *

W, H = 1920, 1080
SAFE = (96, 54, 1824, 1026)            # 5 % title-safe
REPO = men3d.REPO
WHITE, DARK, GREEN, RED, YEL = (255, 255, 255), (8, 12, 18), (52, 208, 88), (232, 40, 56), (255, 214, 40)
INK = (12, 12, 14); GREY = (120, 128, 142); UTD = (200, 16, 46)
KITS = dict(KITS)
KITS["mbappe"] = dict(KITS["mbappe"], shirt=(30, 46, 108), shorts=(26, 38, 90), socks=(30, 46, 108), boots=(236, 186, 60))
men3d.KITS = KITS
GX = 0.0
TARGET_FAR = (GX + 0.3, 0.55, 3.1)
C_X0, C_Z0 = -22.0, -6.0

class _Ctx:                       # set by build_long: word times etc.
    wt = None
CTX = _Ctx()

# ------------------------------------------------------------------ easing + small helpers
def sstep(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def eout(x): x = min(1, max(0, x)); return 1 - (1 - x) ** 3
def pop(u):
    if u <= 0: return 0.0
    if u < 0.12: return 1.15 * u / 0.12
    if u < 0.22: return 1.15 - 0.15 * (u - 0.12) / 0.1
    return 1.0
def fade(L, a):
    if a >= 0.999: return L
    L = L.copy(); L.putalpha(L.getchannel("A").point(lambda v: int(v * max(0, a)))); return L
def pad(L, p=12):
    o = Image.new("RGBA", (L.width + 2 * p, L.height + 2 * p), (0, 0, 0, 0)); o.paste(L, (p, p), L); return o
def sized(L, h): return L.resize((max(1, int(L.width * h / L.height)), int(h)), Image.LANCZOS)
def trim(L): a = L.getchannel("A").point(lambda v: 255 if v > 60 else 0); return L.crop(a.getbbox())
def clean(L):
    a = L.getchannel("A").filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: 255 if v > 140 else 0)
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1)); o = L.copy(); o.putalpha(a); return o
def outline(L, w=6, col=WHITE):
    a = L.getchannel("A").point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(w * 2 + 1))
    o = Image.new("RGBA", L.size, (0, 0, 0, 0)); o.paste(Image.new("RGBA", L.size, col + (255,)), (0, 0), a); o.paste(L, (0, 0), L); return o
def outline2(L, w=8):
    a = L.getchannel("A").point(lambda v: 255 if v > 100 else 0).filter(ImageFilter.MaxFilter(w * 2 + 1)).filter(ImageFilter.GaussianBlur(1.2))
    o = Image.new("RGBA", L.size, (0, 0, 0, 0)); o.paste(Image.new("RGBA", L.size, WHITE + (255,)), (0, 0), a); o.alpha_composite(L); return o
def silhouette(L):
    from scipy import ndimage as nd
    a = np.array(L); a[..., :3] = (20, 24, 32); m = a[..., 3] > 40; f = nd.binary_fill_holes(nd.binary_closing(m, iterations=3))
    a[..., 3] = np.where(nd.binary_erosion(f, iterations=2), 255, a[..., 3]); return Image.fromarray(a)
def shadowed(L, r=18, off=(10, 14), a=120):
    s = Image.new("RGBA", (L.width + 2 * r + abs(off[0]), L.height + 2 * r + abs(off[1])), (0, 0, 0, 0))
    m = L.getchannel("A").point(lambda v: int(v * a / 255)); sh = Image.new("RGBA", L.size, (0, 0, 0, 255)); sh.putalpha(m)
    s.paste(sh, (r + off[0], r + off[1]), sh); s = s.filter(ImageFilter.GaussianBlur(r / 2)); s.alpha_composite(L, (r, r)); return s

def put(im, L, x, y, name):
    """Paste and record the box of what is actually drawn (for the overlap check)."""
    im.alpha_composite(L, (int(x), int(y)))
    a = np.array(L.getchannel("A")) > 100; ys, xs = np.nonzero(a)
    if len(xs): reg(name, (x + xs.min(), y + ys.min(), x + xs.max(), y + ys.max()))
def paste_at(im, L, s, cx, cy, name=None):
    if s <= 0.01: return
    P = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.LANCZOS)
    im.alpha_composite(P, (int(cx - P.width / 2), int(cy - P.height / 2)))
    if name: reg(name, (cx - P.width / 2, cy - P.height / 2, cx + P.width / 2, cy + P.height / 2))

def label(im, t, cx, cy, size=40, fg=WHITE, bg=None, name=None, sw=5, alpha=1.0):
    d = ImageDraw.Draw(im); f = PX(size); w = d.textlength(t, font=f); bb = d.textbbox((0, 0), t, font=f)
    x = cx - w / 2; y = cy - (bb[1] + bb[3]) / 2
    if bg is not None:
        box = (x - 20, cy - size * 0.72, x + w + 20, cy + size * 0.72); d.rounded_rectangle(box, radius=12, fill=bg); d.text((x, y), t, font=f, fill=fg)
    else:
        box = (x - sw, y + bb[1] - sw, x + w + sw, y + bb[3] + sw); d.text((x, y), t, font=f, fill=fg, stroke_width=sw, stroke_fill=DARK)
    reg("label:" + (name or t), box); return box
def stamp(im, t, u, cx, cy, size=52, bg=RED, fg=WHITE, rot=0, name=None):
    s = pop(u)
    if s <= 0.01: return
    f = PX(size); w = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f)); h = int(size * 1.45)
    L = Image.new("RGBA", (w + 64, h + 14), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([5, 5, w + 58, h + 8], radius=16, fill=bg, outline=WHITE, width=5)
    d.text((32, 7 + h / 2 - size * 0.66), t, font=f, fill=fg)
    if rot: L = L.rotate(rot, expand=True, resample=Image.BICUBIC)
    paste_at(im, L, s, cx, cy, "label:" + (name or t))
def illus(im, x=None, y=150):
    d = ImageDraw.Draw(im); f = PX(20); t = "ILLUSTRATION"; w = d.textlength(t, font=f); x = SAFE[2] - w if x is None else x
    d.text((x, y), t, font=f, fill=(220, 226, 236), stroke_width=3, stroke_fill=DARK); reg("label:illustration", (x - 3, y, x + w + 3, y + 30))
def source(im, t, x=None, y=850):
    d = ImageDraw.Draw(im); f = PX(20); w = d.textlength(t, font=f); x = SAFE[2] - w if x is None else x
    d.text((x, y), t, font=f, fill=(190, 198, 210), stroke_width=3, stroke_fill=DARK); reg("label:source", (x - 3, y, x + w + 3, y + 30))
def arrow(d, a, b, col=WHITE, w=12, head=34):
    d.line([a, b], fill=DARK, width=w + 8); d.line([a, b], fill=col, width=w)
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    p1 = (b[0] - head * math.cos(ang - 0.5), b[1] - head * math.sin(ang - 0.5)); p2 = (b[0] - head * math.cos(ang + 0.5), b[1] - head * math.sin(ang + 0.5))
    d.polygon([b, p1, p2], fill=col, outline=DARK)
def dotted(d, a, b, col=YEL, w=8, dash=18, gap=12):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = int(L / (dash + gap)) + 1
    for i in range(n):
        s0 = i * (dash + gap) / max(1, L); s1 = min(1, (i * (dash + gap) + dash) / max(1, L))
        if s0 >= 1: break
        p0 = (a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0); p1 = (a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1)
        d.line([p0, p1], fill=DARK, width=w + 6); d.line([p0, p1], fill=col, width=w)
def drawn_line(d, pts, k, col=WHITE, w=10):
    """Draw a polyline on, k = 0..1 of its length."""
    if k <= 0 or len(pts) < 2: return
    segs = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:])]; L = sum(segs) * min(1, k); out = [pts[0]]; acc = 0
    for (a, b), s in zip(zip(pts, pts[1:]), segs):
        if acc + s >= L: t = (L - acc) / max(1e-6, s); out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); break
        out.append(b); acc += s
    d.line(out, fill=DARK, width=w + 8, joint="curve"); d.line(out, fill=col, width=w, joint="curve")

# ------------------------------------------------------------------ real cut-outs (press photos stay in .recordings)
PHD = REPO + "/.recordings/v31/photos/"
RC = clean(trim(Image.open(PHD + "cut_cunha_strike.png").convert("RGBA")))
RM = clean(trim(Image.open(PHD + "cut_mbappe_strike.png").convert("RGBA")))
RF = clean(trim(Image.open(PHD + "cut_cunha_floor.png").convert("RGBA")))
_CUT = {}
def cut(name, h):
    key = (name, int(h))
    if key not in _CUT:
        src = {"cunha": RC, "mbappe": RM, "floor": RF, "sil": RM}[name]
        L = sized(src, h)
        if name == "sil": L = silhouette(L)
        _CUT[key] = outline2(pad(L, 12))
    return _CUT[key]
def q_glyph(sz, col=YEL):
    f = PX(sz); sw = max(4, sz // 28); bb = ImageDraw.Draw(Image.new("L", (1, 1))).textbbox((0, 0), "?", font=f, stroke_width=sw)
    L = Image.new("RGBA", (bb[2] - bb[0] + 4, bb[3] - bb[1] + 4), (0, 0, 0, 0))
    ImageDraw.Draw(L).text((2 - bb[0], 2 - bb[1]), "?", font=f, fill=col, stroke_width=sw, stroke_fill=DARK); return L
_QF = {}
def fit_q(sil, margin=14, top=300):
    """Biggest "?" fully inside the black body (from build7)."""
    key = (sil.size, margin)
    if key in _QF: return _QF[key]
    from scipy.signal import fftconvolve
    from scipy import ndimage as nd
    body = (np.array(sil.convert("RGB")).sum(2) < 150) & (np.array(sil.getchannel("A")) > 200)
    body = nd.binary_erosion(body, iterations=margin); dist = nd.distance_transform_edt(body)
    for sz in range(top, 30, -6 if top < 120 else -10):
        g = q_glyph(sz); gm = (np.array(g.getchannel("A")) > 20).astype(np.float32)
        out = fftconvolve((~body).astype(np.float32), gm[::-1, ::-1], mode="valid"); ok = out < 0.5
        if ok.any():
            gh, gw = gm.shape; ys, xs = np.nonzero(ok)
            score = [dist[y + gh // 2, x + gw // 2] for y, x in zip(ys, xs)]; i = int(np.argmax(score))
            _QF[key] = (xs[i], ys[i], g); return _QF[key]
    g = q_glyph(40); _QF[key] = (0, 0, g); return _QF[key]
def mystery(h):
    """The black Mbappé silhouette with the "?" fully inside, as one layer."""
    S = cut("sil", h).copy(); qx, qy, g = fit_q(S, margin=8, top=int(h * 0.4)); S.alpha_composite(g, (int(qx), int(qy))); return S

# ------------------------------------------------------------------ backgrounds
_PITCH = {}
def pitch_real(h0=500, dim=1.0):
    """Realistic stadium + mown grass (build7's pitch_real, laid out for 16:9)."""
    key = (h0, dim)
    if key in _PITCH: return _PITCH[key].copy()
    rng = np.random.default_rng(7); img = np.zeros((H, W, 3), np.float32)
    y = np.linspace(0, 1, h0)[:, None]; img[:h0] = (np.array([12, 16, 28]) * (1 - y) + np.array([22, 26, 36]) * y)[:, None, :]
    top = int(h0 * 0.45)
    crowd = rng.random((h0 - top, W)) * 0.5; crowd = np.array(Image.fromarray((crowd * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))) / 255
    cc = rng.integers(0, 4, (h0 - top, W)); pal = np.array([[60, 40, 45], [45, 48, 70], [70, 70, 78], [40, 44, 50]], np.float32)
    img[top:h0] = img[top:h0] * 0.5 + pal[cc] * crowd[..., None] * 1.3
    L = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    glow = Image.new("L", (W, H), 0); g = ImageDraw.Draw(glow)
    for x in (180, 640, 1100, 1560, 1900): g.ellipse([x - 110, top - 150, x + 110, top - 40], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(70)); L = Image.composite(Image.new("RGB", (W, H), (210, 220, 235)), L, glow)
    img = np.array(L).astype(np.float32)
    ys = np.arange(h0, H); dd = 6000.0 / (ys - h0 + 30)
    stripe = np.where((np.floor(dd / 4.5) % 2) == 0, 1.0, 0.84)[:, None]
    base = np.array([46, 128, 54], np.float32); far = np.array([70, 104, 82], np.float32)
    t = np.clip((ys - h0) / (H - h0), 0, 1)[:, None] ** 0.6
    col = (far * (1 - t) + base * t)[:, None, :] * stripe[..., None]
    n = rng.normal(0, 1, ((H - h0) // 3, W // 1)).astype(np.float32)
    nI = Image.fromarray(np.clip(128 + n * 45, 0, 255).astype(np.uint8)).resize((W, H - h0), Image.BILINEAR)
    blot = Image.fromarray(np.clip(128 + rng.normal(0, 1, (30, 50)) * 50, 0, 255).astype(np.uint8)).resize((W, H - h0), Image.BICUBIC)
    n = (np.array(nI).astype(np.float32) - 128) / 128 * 0.7 + (np.array(blot).astype(np.float32) - 128) / 128 * 0.5
    amp = (0.05 + 0.12 * t)[..., None]
    img[h0:] = np.broadcast_to(col, (H - h0, W, 3)) * (1 + n[..., None] * amp)
    L = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)); d2 = ImageDraw.Draw(L)
    B = Image.new("RGB", (W, 28), (14, 17, 24)); dB = ImageDraw.Draw(B)
    pal = [(38, 52, 88), (70, 30, 36), (26, 58, 46), (48, 48, 56), (60, 52, 30)]
    for i in range(16): dB.rectangle([i * W // 16 + 2, 4, (i + 1) * W // 16 - 2, 24], fill=pal[(i * 3) % 5])
    B = B.filter(ImageFilter.GaussianBlur(1.6)); L.paste(B, (0, h0 - 28))
    d2.line([(0, h0), (W, h0)], fill=(10, 12, 16), width=3)
    d2.line([(0, h0 + 60), (W, h0 + 36)], fill=(225, 232, 225), width=5)
    d2.line([(300, H), (1200, h0 + 46)], fill=(225, 232, 225), width=8)
    yy, xx = np.mgrid[0:H, 0:W]; v = 1 - 0.35 * (((xx - W / 2) / (W / 1.1)) ** 2 + ((yy - H * 0.55) / (H / 1.1)) ** 2)
    a = np.array(L).astype(np.float32) * np.clip(v, 0.6, 1)[..., None] * dim
    _PITCH[key] = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA"); return _PITCH[key].copy()
_SKY = None
def blank():
    global _SKY
    if _SKY is None:
        y = np.linspace(0, 1, H)[:, None, None]; a, b = np.array([10, 16, 30]), np.array([30, 44, 70])
        _SKY = Image.fromarray(np.broadcast_to(a + (b - a) * y, (H, W, 3)).astype("uint8"))
    return _SKY.copy()
_DARK = None
def dark_bg():
    """The card background: deep navy with a soft pitch-green glow, faint pitch lines."""
    global _DARK
    if _DARK is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W * 0.5) / W) ** 2 + ((yy - H * 0.62) / H) ** 2)
        base = np.array([9, 14, 24], np.float32); glow = np.array([18, 58, 36], np.float32)
        a = base + glow * np.clip(1 - r * 1.6, 0, 1)[..., None]
        L = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(L)
        for x in range(-200, W + 200, 160): d.line([(x, H), (W / 2 + (x - W / 2) * 0.35, 380)], fill=(22, 40, 34), width=2)
        _DARK = L.convert("RGBA")
    return _DARK.copy()

# ------------------------------------------------------------------ 3D for 16:9
def cam16(eye, look, foc=1350, cy=560, Wd=W, Hd=H):
    """fig3d.Cam with a focal length in pixels (a 16:9 frame wants a wider horizontal angle than the 9:16 short)."""
    fov = 2 * math.degrees(math.atan((Wd / 2) / foc)); return Cam(eye, look, fov=fov, W=Wd, H=Hd, cy=cy)
_SKYC = {}
def scene3d(cam, men, balls=(), gx=GX, size=None):
    Wd, Hd = size or (W, H)
    if (Wd, Hd) not in _SKYC:
        y = np.linspace(0, 1, Hd)[:, None, None]; a, b = np.array([10, 16, 30]), np.array([30, 44, 70])
        _SKYC[(Wd, Hd)] = Image.fromarray(np.broadcast_to(a + (b - a) * y, (Hd, Wd, 3)).astype("uint8"))
    im = _SKYC[(Wd, Hd)].copy(); pitch(im, cam, gx=gx); goal(im, cam, gx=gx)
    near = min(cam.p(m[0]["pelvis"])[2] for m in men) if men else 1e9
    far = [b for b in balls if cam.p(b[0])[2] > near]
    for b in far: draw_ball(im, cam, b[0], b[1])
    if men: draw_men7(im, cam, men)
    for b in balls:
        if b not in far: draw_ball(im, cam, b[0], b[1])
    return im.convert("RGBA")
def side_cam(J, dist=6.5, h=1.2, ahead=0.6, foc=1350, cy=560, Wd=W, Hd=H):
    p = J["pelvis"]; return cam16([p[0] + ahead, h, p[2] + dist], [p[0] + ahead, 0.8, p[2]], foc=foc, cy=cy, Wd=Wd, Hd=Hd)
def trail(kind, at, x0, z0, tgt, curl, fly=0.62, n=10, dt=0.025):
    return [ball_at(kind, at - i * dt, x0, z0, tgt, curl, fly) for i in range(n, -1, -1)] if at > TC else None
def grey_brake(at, x0, z0):
    """A grey striker: sprints, then one big braking step (G_BRAKE) before the strike."""
    gx = x0 + (7 * min(at, 0.7) + 2.6 * max(0, at - 0.7) - 1.3 * max(0, min(at, 1.4) - 0.7) ** 2)
    gp = mix7(run_pose(at, 1.55 if at < 0.7 else 1.1), G_BRAKE, sstep(0.55, 1.0, at)); return skeleton7(gp, (gx, z0))
def man_icon(kind, at, h, yaw_cam=0.0, dist=3.2, keeper=False):
    J = keeper_at(TC - 0.5, 0, 9) if keeper else striker(kind, at, 0, 0); p = J["pelvis"]; a = math.radians(yaw_cam)
    cam = Cam([p[0] + dist * math.sin(a), 0.9, p[2] + dist * math.cos(a)], [p[0], 0.75, p[2]], fov=46, W=600, H=600, cy=300)
    L = Image.new("RGBA", (600, 600), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS["keeper" if keeper else kind], "keeper" if keeper else kind)], text=False, boxes=False)
    a_ = np.array(L); g = (a_[..., 1] > 80) & (a_[..., 0] < 60) & (a_[..., 2] < 70); a_[g, 3] = 0; L = Image.fromarray(a_); L = L.crop(L.getbbox())
    return L.resize((int(h * L.width / L.height), int(h)), Image.LANCZOS)
def zoom(im, s, cx=W / 2, cy=H / 2):
    """Scale the picture about (cx, cy) and crop back to the frame (for push-ins / drift)."""
    if abs(s - 1) < 1e-3: return im
    w, h = int(W * s), int(H * s); Z = im.resize((w, h), Image.BILINEAR)
    x = int(cx * s - cx); y = int(cy * s - cy); return Z.crop((x, y, x + W, y + H))
def tint(im, sat=1.0, bright=1.0):
    a = np.array(im.convert("RGB")).astype(np.float32); g = a.mean(2, keepdims=True)
    a = (g + (a - g) * sat) * bright; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")

# ------------------------------------------------------------------ v2: real match stills (third-party photos stay in .recordings)
STILLS_DIR = REPO + "/.recordings/v31long/stills/"
_PH = {}
def _photo_base(fn, focus):
    key = (fn, focus)
    if key not in _PH:
        P = Image.open(STILLS_DIR + fn).convert("RGB"); Wb, Hb = int(W * 1.08), int(H * 1.08)
        s = max(Wb / P.width, Hb / P.height); P = P.resize((int(P.width * s + 0.5), int(P.height * s + 0.5)), Image.LANCZOS)
        x0 = min(max(0, int(P.width * focus[0] - Wb / 2)), P.width - Wb); y0 = min(max(0, int(P.height * focus[1] - Hb / 2)), P.height - Hb)
        _PH[key] = P.crop((x0, y0, x0 + Wb, y0 + Hb))
    return _PH[key]
def photo(fn, u, dur, tag=None, credit=None, focus=(0.5, 0.5), tag_xy=None):
    """A full-screen real photo: a slow push in (Ken Burns, 1.00 -> 1.07), a match tag pill and a small credit."""
    B = _photo_base(fn, focus); cw = int(B.width / (1 + 0.07 * sstep(0, max(0.5, dur), u))); ch = cw * H // W
    x0 = (B.width - cw) // 2; y0 = (B.height - ch) // 2
    im = B.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.BILINEAR).convert("RGBA")
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rectangle([0, H - 230, W, H], fill=(0, 0, 0, 70)); im.alpha_composite(sh)   # shade for the captions
    d = ImageDraw.Draw(im)
    if tag:
        f = PX(34); tw = d.textlength(tag, font=f); x, y = tag_xy or (SAFE[0], 150)
        d.rounded_rectangle([x, y, x + tw + 56, y + 62], radius=12, fill=(8, 12, 18)); d.rectangle([x, y, x + 12, y + 62], fill=UTD if "Man United" in tag else (30, 46, 108))
        d.text((x + 34, y + 10), tag, font=f, fill=WHITE); reg("label:phototag", (x, y, x + tw + 56, y + 62))
    if credit:
        f = PX(20); tw = d.textlength(credit, font=f)
        d.text((W - 30 - tw, H - 36), credit, font=f, fill=(230, 232, 236), stroke_width=3, stroke_fill=DARK)
    return im

def snapshot(fn, u, dur, tag=None, credit=None, focus=(0.5, 0.5), pos=(1430, 470), rot=-3.0, pw=720):
    """v3 (Harry 7 Dec: "don't just stick full screen images for the sake of it"): the real photo as a printed
    snapshot card ON TOP of the scene: white border, the match tag written on the bottom strip, a shadow, a slight tilt.
    Pops in (0.25 s, 1.25 -> 1.0) and slides out to the right (0.25 s). Returns a full-canvas RGBA layer."""
    B = _photo_base(fn, focus); ph = int(pw * 9 / 16); P = B.resize((pw, ph), Image.LANCZOS)
    bd, bot = 16, 74 if tag else 16
    C = Image.new("RGBA", (pw + 2 * bd, ph + bd + bot), (250, 250, 246, 255)); C.paste(P, (bd, bd)); d = ImageDraw.Draw(C)
    if tag:
        f = PX(30)
        while d.textlength(tag, font=f) > pw - 36: f = PX(f.size - 2)
        d.text((bd + 20, ph + bd + 18), tag, font=f, fill=(14, 16, 20))
        d.rectangle([bd, ph + bd, bd + 8, ph + bd + bot - 12], fill=UTD if "Man United" in tag else (30, 46, 108))
    if credit:
        f = PX(16); tw = d.textlength(credit, font=f); d.text((pw + bd - tw, ph + bd - 26), credit, font=f, fill=WHITE, stroke_width=2, stroke_fill=DARK)
    kin = eout(min(1.0, u / 0.25)); kout = max(0.0, (u - (dur - 0.25)) / 0.25) if dur - u < 0.25 else 0.0
    s = 1.25 - 0.25 * kin; r = rot + 6 * (1 - kin)
    C = C.resize((int(C.width * s), int(C.height * s)), Image.BILINEAR).rotate(r, expand=True, resample=Image.BICUBIC)
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sh = Image.new("RGBA", C.size, (0, 0, 0, 0)); a = np.array(C)[..., 3]; sa = np.zeros((C.height, C.width, 4), np.uint8); sa[..., 3] = (a * 0.55).astype(np.uint8)
    sh = Image.fromarray(sa).filter(ImageFilter.GaussianBlur(14))
    x = pos[0] - C.width / 2 + eout(kout) * 1400; y = pos[1] - C.height / 2
    L.alpha_composite(sh, (int(x + 14), int(y + 20))); L.alpha_composite(C, (int(x), int(y)))
    if kin >= 1 and kout == 0: reg("label:snapshot", (int(x), int(y), int(x + C.width), int(y + C.height)))
    return L
