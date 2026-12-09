"""v43 long: every scene. A scene is a function f(c) -> RGBA 1920x1080 frame (before the chapter bar, captions and tile).
c.u = seconds since the scene started, c.dur = its length, c.w("word") = seconds (scene time) when that word of this line
is said, c.at("L14", "Doku") = the same for any line. SCENES at the bottom says which scene starts on which line."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from kit import *                                                         # noqa: F401,F403
import kit as K

# ------------------------------------------------------------------ cached pictures
_C = {}
def cached(key, fn):
    if key not in _C: _C[key] = fn()
    return _C[key]
def alone(kind, size=(W, H)):
    """Haaland alone on the pitch, side-on, waiting (3D). The pass never comes."""
    def mk():
        Wd, Hd = size; cam = cam16([-14.4, 1.4, 6.0], [-17.0, 0.95, 0], foc=1150, cy=Hd * 0.50, Wd=Wd, Hd=Hd)
        im = scene3d(cam, [man("haaland", STAND, -16, 0, yaw=0)], kind=kind, size=size)
        if kind == "dark":
            yy, xx = np.mgrid[0:Hd, 0:Wd]; c = cam.p([-16, 0.9, 0]); m = np.exp(-(((xx - c[0]) / (Wd * 0.22)) ** 2 + ((yy - c[1]) / (Hd * 0.45)) ** 2))
            a = np.asarray(im).astype(np.float32); a[..., :3] *= (0.25 + 0.95 * m)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
        return im
    return cached(("alone", kind, size), mk)
def zoomed(im, s, cx=W / 2, cy=H / 2):
    if abs(s - 1) < 1e-3: return im.copy()
    Wd, Hd = im.size; w, h = int(Wd * s), int(Hd * s); Z = im.resize((w, h), Image.BILINEAR)
    x = int(cx * s - cx); y = int(cy * s - cy); return Z.crop((x, y, x + Wd, y + Hd))
def sprite(kit_, pose_=None, h=520):
    """A 3D man on a clear background (for the reveal)."""
    def mk():
        p = pose_ or STAND; J = skeleton7(p, (0, 0), yaw=-30)
        cam = Cam([0.9, 1.0, 4.2], [0, 0.95, 0], fov=34, W=700, H=900, cy=450)
        L = Image.new("RGBA", (700, 900), (0, 0, 0, 0)); men3d.draw_men7(L, cam, [(J, KITS[kit_], kit_)], boxes=False)
        L = L.crop(L.getbbox()); L = L.resize((int(L.width * h / L.height), h), Image.LANCZOS)
        return L
    return cached(("spr", kit_, h), mk)

def chapter_card(c, part, name, icon, kind="warm"):
    im = world(kind); k = c.u
    s = 1.0 + 0.03 * c.u / max(1, c.dur)
    tifo(im, part, 960, 356, size=44, bg=YEL, fg=INK, k=pop(k - 0.05), name="part")
    tifo(im, name, 960, 500, size=110, bg=WHITE, fg=INK, k=pop(k - 0.18), rot=-1.5, name="chap")
    icon(im, 960, 700, min(1, max(0, (k - 0.35) / 0.4)), c.u)
    return zoomed(im, s)
def icon_magnet(im, cx, cy, k, t):
    if k <= 0: return
    d = ImageDraw.Draw(im); r = 70 * eout(k)
    d.arc([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=RED, width=int(36 * k)); d.rectangle([cx - r - 18 * k, cy, cx - r + 18 * k, cy + 50 * k], fill=(230, 230, 236))
    d.rectangle([cx + r - 18 * k, cy, cx + r + 18 * k, cy + 50 * k], fill=(230, 230, 236))
    for i in range(3):
        a = (t * 1.2 + i / 3) % 1; rr = r + 30 + 60 * a
        d.arc([cx - rr, cy - rr + 30, cx + rr, cy + rr + 30], 200, 340, fill=(255, 255, 255, 0) if a > 0.95 else (200, 206, 214), width=3)
def icon_eye(im, cx, cy, k, t):
    if k <= 0: return
    d = ImageDraw.Draw(im); w = 110 * eout(k); h = 52 * eout(k)
    d.chord([cx - w, cy - h, cx + w, cy + h], 0, 360, fill=WHITE, outline=INK, width=6)
    blink = abs(math.sin(t * 1.3)) > 0.97
    if not blink: d.ellipse([cx - 32, cy - 32, cx + 32, cy + 32], fill=INK); d.ellipse([cx - 10, cy - 18, cx + 4, cy - 4], fill=WHITE)
    else: d.rectangle([cx - w, cy - 4, cx + w, cy + 4], fill=INK)
def stopwatch(im, cx, cy, r, secs, k=1.0, col=WHITE, frac_label=None):
    """A stopwatch face; the hand goes round once every 2 s (secs = time shown)."""
    if k <= 0: return
    r = r * k; d = ImageDraw.Draw(im)
    d.rectangle([cx - r * 0.14, cy - r * 1.28, cx + r * 0.14, cy - r * 1.05], fill=col, outline=INK, width=4)
    d.ellipse([cx - r - 6, cy - r - 6, cx + r + 6, cy + r + 6], fill=INK); d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    for i in range(12):
        a = i / 12 * 2 * math.pi; d.line([(cx + r * 0.82 * math.sin(a), cy - r * 0.82 * math.cos(a)), (cx + r * 0.95 * math.sin(a), cy - r * 0.95 * math.cos(a))], fill=INK, width=4)
    a = secs / 2.0 * 2 * math.pi
    d.pieslice([cx - r * 0.8, cy - r * 0.8, cx + r * 0.8, cy + r * 0.8], -90, -90 + math.degrees(a), fill=(255, 120, 120))
    d.line([(cx, cy), (cx + r * 0.82 * math.sin(a), cy - r * 0.82 * math.cos(a))], fill=RED, width=max(3, int(r * 0.06)))
    d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], fill=INK)
    reg("label:stopwatch%d" % int(cx), (cx - r - 6, cy - r * 1.3, cx + r + 6, cy + r + 6))
def icon_watch(im, cx, cy, k, t): stopwatch(im, cx, cy, 70, t % 2.0, k)
def boot(im, cx, cy, s=1.0, k=1.0, col=GOLD):
    if k <= 0: return
    s *= k; d = ImageDraw.Draw(im)
    pts = [(-40, -60), (10, -60), (14, 0), (70, 18), (76, 40), (-44, 40)]
    P = [(cx + x * s, cy + y * s) for x, y in pts]
    d.polygon(P, fill=col, outline=INK); d.line(P + [P[0]], fill=INK, width=max(2, int(5 * s)))
    d.rectangle([cx - 46 * s, cy + 40 * s, cx + 80 * s, cy + 56 * s], fill=(120, 90, 20), outline=INK, width=3)
    for i in range(4): d.ellipse([cx + (-30 + i * 30) * s - 6 * s, cy + 56 * s, cx + (-30 + i * 30) * s + 6 * s, cy + 66 * s], fill=INK)
def padlock(im, cx, cy, s=1.0, open_=0.0, col=(220, 186, 70)):
    d = ImageDraw.Draw(im); w, h = 46 * s, 38 * s; lift = 22 * s * open_
    d.arc([cx - w * 0.62, cy - h * 1.35 - lift, cx + w * 0.62, cy - h * 0.1 - lift], 180, 360, fill=INK, width=int(15 * s))
    d.arc([cx - w * 0.62, cy - h * 1.35 - lift, cx + w * 0.62, cy - h * 0.1 - lift], 180, 360, fill=(200, 204, 212), width=int(9 * s))
    d.line([(cx + w * 0.62 - 4 * s, cy - h * 0.7 - lift), (cx + w * 0.62 - 4 * s, cy - h * 0.1 - lift * (1 - open_))], fill=(200, 204, 212), width=int(9 * s))
    d.line([(cx - w * 0.62 + 4 * s, cy - h * 0.7 - lift), (cx - w * 0.62 + 4 * s, cy - h * 0.15)], fill=(200, 204, 212), width=int(9 * s))
    d.rounded_rectangle([cx - w, cy - h * 0.35, cx + w, cy + h], radius=int(8 * s), fill=col, outline=INK, width=int(4 * s))
    d.ellipse([cx - 7 * s, cy + h * 0.15, cx + 7 * s, cy + h * 0.45], fill=INK)

# ------------------------------------------------------------------ the YOUR NIGHT tile (drawn by build.py over every frame from L08 to L23)
TILE = (96, 134, 330, 266)
def tile_img(w, h, open_=0.0, shake=0.0):
    A = alone("cold"); L = A.resize((int(w), int(h)), Image.BILINEAR).convert("RGBA")
    L.alpha_composite(Image.new("RGBA", L.size, (4, 10, 24, 120))); d = ImageDraw.Draw(L); d.rectangle([0, 0, w - 1, h - 1], outline=WHITE, width=max(3, int(w / 70)))
    s = w / 234; padlock(L, w * 0.5, h * 0.42, s=s * 0.9, open_=open_)
    f = PX(max(16, int(24 * s))); t = "YOUR NIGHT"; d.text(((w - tw(t, f)) / 2, h - 34 * s - 4), t, font=f, fill=WHITE, stroke_width=3, stroke_fill=INK)
    return L
def draw_tile(im, rect, open_=0.0, shake=0.0, name="tile"):
    x0, y0, x1, y1 = rect; dx = 10 * math.sin(shake * 60) * (1 if shake > 0 else 0)
    L = tile_img(x1 - x0, y1 - y0, open_); im.alpha_composite(L, (int(x0 + dx), int(y0))); reg(name, (x0, y0, x1, y1))

# ------------------------------------------------------------------ the scenes
def s_open_split(c):
    """L01: blue Madrid night left (10 touches, 0 shots), warm Camp Nou right (a big 24)."""
    im = Image.new("RGBA", (W, H)); L = zoomed(alone("cold", (960, H)), 1.0 + 0.05 * c.u / c.dur, 480, 520); im.paste(L, (0, 0))
    R = world("warm").crop((480, 0, 1440, H)); im.paste(R, (960, 0)); d = ImageDraw.Draw(im); d.rectangle([954, 0, 966, H], fill=WHITE)
    counter(im, "TOUCHES", min(10, int(10 * sstep(0, 0.6, c.u)) if c.u < 0.6 else 10), 300, 250, size=110, name="t10")
    counter(im, "SHOTS", 0, 660, 250, size=110, col=(255, 120, 120), name="s0")
    k = pop(c.u - 0.15);
    if k > 0:
        f = PX(int(380 * k)); t = "24"; w_ = tw(t, f)
        d.text((1440 - w_ / 2, 470 - 280 * k), t, font=f, fill=WHITE, stroke_width=10, stroke_fill=INK)
        if k >= 0.99: reg("label:24", (1440 - w_ / 2, 230, 1440 + w_ / 2, 560))
        tifo(im, "TOUCHES", 1440, 650, size=56, k=k, name="touches24")
    tifo(im, "REAL MADRID 3-0", 480, 790, size=36, bg=COLD, fg=WHITE, k=pop(c.u - 0.4), name="rm")
    return im
def s_madrid_still(c):
    im = grade(zoomed(alone("cold"), 1.06 + 0.05 * c.u / c.dur), "cold", 0.4); im = Image.blend(im, Image.new("RGBA", (W, H), (4, 8, 20, 255)), 0.45)
    snapshot(im, "madrid.jpg", "Haaland at the Bernabeu, 11 Mar 2026", c.u, c.dur, tag="Real Madrid 3-0 Man City · UCL last 16, 1st leg · 11 Mar 2026", pos=(960, 470), rot=-2, pw=860)
    return im
def s_ball_round(c):
    """L03: warm 3D. Haaland stands still; the ball goes round everyone else; his counter ticks slowly to 24."""
    t = c.u; cam = cam16([-30 + 1.2 * t / c.dur, 10.5, 17], [-17, 0, -1], foc=1250)
    route = [(-27, 0.11, 5), (-21, 0.11, 9), (-12, 0.11, 8), (-22, 0.11, -6), (-29, 0.11, -2), (-19, 0.11, 3), (-27, 0.11, 5)]
    seg = (t * 0.9) % (len(route) - 1); i = int(seg); f = seg - i
    b = np.array(route[i]) + (np.array(route[i + 1]) - np.array(route[i])) * ease(f)
    men = [man("haaland", STAND, -16, 0, yaw=0)]
    for (x, y, z), kit_ in zip(route[:6], ["city", "city", "city", "city", "city", "city"]):
        if (x, z) in ((-19, 3),): kit_ = "barca"
        men.append(man("city" if kit_ == "city" else kit_, READY, x - 0.6, -z, yaw=0))
    for x, z in ((-13, -3), (-11, 2), (-18, -4), (-24, 1)): men.append(man("barca", READY, x, z, yaw=180))
    men = [(J, k_, n) for J, k_, n in men]
    im = scene3d(cam, men, balls=[[b[0], 0.11, -b[2]]], kind="warm")
    hp = cam.p([-16, 2.4, 0]); n = int(24 * sstep(0.2, c.dur * 0.98, t))
    tifo(im, f"HAALAND · {n} TOUCHES", hp[0], hp[1] - 40, size=34, bg=SKYB, fg=INK, name="hcount")
    tifo(im, "Barcelona 2-1 Man City · UCL · 8 Dec 2026", 1240, 196, size=30, bg=WHITE, k=pop(t - 0.3), name="match")
    illus(im); return im
def s_average(c):
    im = world("warm"); put(im, cut("head", 760), 1460, 900, name="body:head")
    v = 24.2 * sstep(0.1, c.w("twenty") + 0.6, c.u); f = PX(230); t = f"{v:.1f}"; d = ImageDraw.Draw(im)
    d.text((660 - tw(t, f) / 2, 250), t, font=f, fill=WHITE, stroke_width=10, stroke_fill=INK); reg("label:242", (660 - tw("24.2", f) / 2, 290, 660 + tw("24.2", f) / 2, 500))
    tifo(im, "TOUCHES PER 90 MINUTES", 660, 580, size=40, k=pop(c.u - 0.3), name="per90")
    stamp(im, "3RD-LOWEST IN THE PL", c.u - c.w("lowest"), 660, 700, size=44, bg=YEL, fg=INK, name="lowest")
    credit(im, "Opta · Premier League 2025-26, to 15 Oct 2025 · min. 300 mins")
    return zoomed(im, 1 + 0.03 * c.u / c.dur)
def s_scored(c):
    im = world("warm"); put(im, cut("scream", 620), 470, 880, name="body:scream", k=pop(c.u))
    snapshot(im, "header73.jpg", "Haaland's 73' header at the Camp Nou, 8 Dec 2026", c.u - 0.1, c.dur, tag="73' · Barcelona 2-1 Man City", pos=(1330, 450), rot=3, pw=720)
    return zoomed(im, 1 + 0.03 * c.u / c.dur)
def _td(kind="warm", x0=14, x1=56, cy=520): return TopDown(x0, x1, cy=cy, kind=kind)
def s_passes(c):
    td = _td(); im = topdown_bg(td); H_ = (40, 1)
    for word, (tx, ty), nm, mins in (("Doku", (46, -2.5), "DOKU", "52'"), ("Cherki", (33.5, 4.5), "CHERKI", "88'")):
        u = c.u - c.w(word) + 0.2
        if u > 0:
            arrow(im, td.p(*H_), td.p(tx, ty), col=YEL, k=eout(u / 0.35), dash=True)
            if u > 0.35:
                dot(im, td, tx, ty, SKYB, nm[0]); arrow(im, td.p(tx, ty), td.p(52.4, (ty) * 0.2), col=WHITE, k=eout((u - 0.35) / 0.3))
                tag_dot(im, td, tx, ty, f"{nm} {mins}", size=34, k=pop(u - 0.4), name=nm)
    dot(im, td, *H_, SKYB, "9", r_m=1.15); tag_dot(im, td, *H_, "HAALAND", dy=2.8, size=26, bg=SKYB, name="h")
    illus(im); return im
def s_two_nights(c):
    im = Image.new("RGBA", (W, H)); im.paste(zoomed(alone("cold", (960, H)), 1.08, 480, 520), (0, 0)); R = world("warm").crop((480, 0, 1440, H)); im.paste(R, (960, 0))
    put(im, cut("fists", 560), 1440, 840, name="body:fists"); d = ImageDraw.Draw(im); d.rectangle([954, 0, 966, H], fill=WHITE)
    tifo(im, "10 touches · 0 shots", 480, 300, size=46, bg=COLD, fg=WHITE, k=pop(c.u - 0.1), name="l10")
    tifo(im, "24 touches · 1 goal", 1440, 300, size=46, bg=WARM, fg=INK, k=pop(c.u - 0.4), name="r24")
    stamp(im, "NOTHING", c.u - c.w("nothing"), 480, 520, size=60, bg=INK, rot=-5, name="nothing")
    stamp(im, "GOAL", c.u - c.w("goal"), 1440, 470, size=72, bg=GREEN, fg=INK, rot=4, name="goal")
    return im
def s_passenger(c):
    """L08: the Madrid half shrinks into the YOUR NIGHT tile (top left); the warm world takes the screen."""
    im = world("warm"); put(im, cut("fists", 640), 1200, 880, name="body:fists", k=1)
    k = eout(c.u / 0.7); x0 = lerp(0, TILE[0], k); y0 = lerp(0, TILE[1], k); x1 = lerp(960, TILE[2], k); y1 = lerp(H, TILE[3], k)
    draw_tile(im, (x0, y0, x1, y1), name="tilemove" if k < 1 else "tile")
    tifo(im, "PASSENGER?", 1200, 260, size=64, bg=YEL, k=pop(c.u - c.w("passenger")), rot=-3, name="pass")
    return im
def s_card_magnet(c): return chapter_card(c, "PART 1", "THE MAGNET", icon_magnet)
def s_card_hide(c): return chapter_card(c, "PART 2", "HIDE, THEN POUNCE", icon_eye)
def s_card_time(c): return chapter_card(c, "PART 3", "EVERY TOUCH COSTS TIME", icon_watch)

D1, D2 = (45.5, -3.6), (46.5, 3.4)
def _magnet_state(c, kind="warm", pull=None):
    td = _td(kind); im = topdown_bg(td)
    hx = lerp(30, 41.5, sstep(0, 3.0, c.u)) if pull is None else 41.5; hy = lerp(-6, 0.6, sstep(0, 3.0, c.u)) if pull is None else 0.6
    p = pull if pull is not None else 0.0
    d1 = (lerp(D1[0], 43.6, p), lerp(D1[1], -2.0, p)); d2 = (lerp(D2[0], 44.2, p), lerp(D2[1], 2.4, p))
    return td, im, (hx, hy), d1, d2
def s_magnet(c):
    hold_at = c.line_end; pull = sstep(hold_at, hold_at + 1.6, c.u)
    td, im, Hh, d1, d2 = _magnet_state(c, pull=None)
    if c.u > hold_at: Hh = (41.5, 0.6)
    d1 = (lerp(D1[0], 43.6, pull), lerp(D1[1], -2.0, pull)); d2 = (lerp(D2[0], 44.2, pull), lerp(D2[1], 2.4, pull))
    filings(im, td, Hh[0], Hh[1], [d1, d2], pull)
    ring = sstep(c.w("defenders") - 0.1, c.w("defenders") + 0.3, c.u)
    for i, dd in enumerate((d1, d2)): dot(im, td, *dd, BARCA, None, ring=ring * (1 + 0.02 * c.u), name="d%d" % i)
    dot(im, td, *Hh, SKYB, "9", r_m=1.15); tag_dot(im, td, *Hh, "HAALAND", dy=2.9, size=26, bg=SKYB, name="h")
    if c.u > c.w("Them", 0) and c.u < hold_at: stamp(im, "THEM", c.u - c.w("Them"), td.p(46, -6)[0], td.p(46, -6)[1], size=48, bg=YEL, fg=INK, name="them")
    illus(im); return im
def _gap(im, td, at, k, pulse=0.0, col=YEL):
    c_ = td.p(*at); glow(im, c_[0], c_[1], td.r(4.5) * (0.6 + 0.4 * k) * (1 + 0.08 * math.sin(pulse * 7)), col=col, a=k)
def s_gap(c):
    td, im, Hh, d1, d2 = _magnet_state(c, pull=1.0)
    _gap(im, td, (48.5, 0.2), sstep(0.2, 1.4, c.u))
    for i, dd in enumerate((d1, d2)): dot(im, td, *dd, BARCA, None, ring=1, name="d%d" % i)
    dot(im, td, *Hh, SKYB, "9", r_m=1.15)
    k = c.u - c.w("out")
    if k > 0:
        for a, b in ((D1, d1), (D2, d2)): dot(im, td, *a, (90, 90, 100), None, r_m=1.0, alpha=110)
        stamp(im, "OUT OF POSITION", k, td.p(45, -7.2)[0], td.p(45, -7.2)[1], size=40, bg=RED, name="oop")
    tag_dot(im, td, 48.5, 0.2, "THE GAP", dy=-0.2, size=30, bg=YEL, k=pop(c.u - 1.0), name="gap")
    illus(im); return im
def s_guess(c):
    td, im, Hh, d1, d2 = _magnet_state(c, pull=1.0); _gap(im, td, (48.5, 0.2), 1, pulse=c.u)
    for i, dd in enumerate((d1, d2)): dot(im, td, *dd, BARCA, None, ring=1, name="d%d" % i)
    dot(im, td, *Hh, SKYB, "9", r_m=1.15); dot(im, td, 36, -5.5, (130, 140, 150), "?", r_m=1.3)
    stamp(im, "WHO?", c.u - c.w("who"), td.p(36, -5.5)[0] - 170, td.p(36, -5.5)[1], size=56, bg=YEL, fg=INK, name="who")
    illus(im); return im
def s_doku(c):
    td, im, Hh, d1, d2 = _magnet_state(c, pull=1.0); _gap(im, td, (48.5, 0.2), 1 - 0.5 * sstep(1.5, 2.5, c.u), pulse=c.u)
    for i, dd in enumerate((d1, d2)): dot(im, td, *dd, BARCA, None, ring=1, name="d%d" % i)
    k = sstep(0.0, 1.0, c.u); dk = (lerp(36, 47.8, k), lerp(-5.5, -0.6, k))
    dot(im, td, *Hh, SKYB, "9", r_m=1.15)
    arrow(im, td.p(*Hh), td.p(*dk), col=YEL, dash=True, k=sstep(0.6, 1.0, c.u))
    dot(im, td, *dk, SKYB, "D", r_m=1.15); tag_dot(im, td, *dk, "DOKU", dy=-2.8, size=32, k=pop(c.u - 0.15), name="doku")
    arrow(im, td.p(*dk), td.p(52.4, 1.2), col=WHITE, k=sstep(1.1, 1.4, c.u))
    snapshot(im, "doku52.jpg", "Doku's 52' shot from Haaland's pass, 8 Dec 2026", c.u - c.w("middle"), c.dur - c.w("middle"), tag="52' · Assist: Haaland", pos=(560, 560), rot=-3, pw=620)
    stamp(im, "52'", c.u - c.w("Fifty"), 1230, 760, size=64, bg=YEL, fg=INK, name="52")
    tifo(im, "Assist: Haaland", 1560, 760, size=36, k=pop(c.u - c.w("pass")), name="ast")
    illus(im); return im
def s_cherki(c):
    td = _td(); im = topdown_bg(td); Hh = (44, -1.5); g = (35.4, 2.6)
    _gap(im, td, g, sstep(0, 0.6, c.u), pulse=c.u)
    for i, dd in enumerate(((45.5, -4.2), (46.5, 1.4))): dot(im, td, *dd, BARCA, None, ring=1, name="d%d" % i)
    k = sstep(0.2, 1.1, c.u); ck = (lerp(28, g[0], k), lerp(6.5, g[1], k))
    dot(im, td, *Hh, SKYB, "9", r_m=1.15); arrow(im, td.p(*Hh), td.p(*ck), col=YEL, dash=True, k=sstep(0.8, 1.2, c.u))
    dot(im, td, *ck, SKYB, "C", r_m=1.15); tag_dot(im, td, *ck, "CHERKI", dy=2.9, size=32, k=pop(c.u - c.w("Cherki")), name="cherki")
    arrow(im, td.p(*ck), td.p(52.4, 1.0), col=WHITE, k=sstep(1.3, 1.7, c.u))
    tag_dot(im, td, 37.8, -3.6, "EDGE OF THE BOX", dy=0, size=28, bg=YEL, k=pop(c.u - c.w("outside")), name="edge")
    snapshot(im, "cherki88.jpg", "Cherki's 88' shot from outside the box, 8 Dec 2026", c.u - 1.2, c.dur - 1.2, tag="88' · Assist: Haaland", pos=(560, 560), rot=3, pw=600)
    stamp(im, "88'", c.u - c.w("eighty"), 1260, 780, size=64, bg=YEL, fg=INK, name="88")
    tifo(im, "Assist: Haaland", 1580, 780, size=36, k=pop(c.u - c.w("eighty") - 0.3), name="ast")
    illus(im); return im
def s_where(c):
    td, im, Hh, d1, d2 = _magnet_state(c, pull=1.0); k = sstep(0.4, 1.4, c.u)
    for a, b in ((D1, d1), (D2, d2)):
        dot(im, td, *a, (150, 150, 160), None, r_m=1.25, alpha=int(150 * k)); arrow(im, td.p(*a), td.p(*b), col=(220, 220, 230), w=6, head=20, k=k)
    _gap(im, td, (46.2, -0.1), sstep(c.w("gap") - 0.2, c.w("gap") + 0.5, c.u), pulse=c.u)
    for i, dd in enumerate((d1, d2)): dot(im, td, *dd, BARCA, None, ring=1, name="d%d" % i)
    dot(im, td, *Hh, SKYB, "9", r_m=1.15)
    tifo(im, "EXCUSE?", 470, 336, size=58, bg=WHITE, rot=-3, k=pop(c.u - c.w("excuse")), name="excuse")
    tag_dot(im, td, 46.2, -0.1, "WHERE THEY STOOD", dy=6.0, size=32, bg=YEL, k=pop(c.u - c.w("gap")), name="stood")
    illus(im); return im

BALLP = (31.5, 4.2)
def _hide(c, kind="warm", hx=None, freeze=0.0, arrows=0.0, stop=0.0):
    td = TopDown(26, 56, cy=520, kind=kind); im = topdown_bg(td); DD = (47.5, 0.0)
    ang = math.degrees(math.atan2(td.p(*BALLP)[1] - td.p(*DD)[1], td.p(*BALLP)[0] - td.p(*DD)[0]))
    beam(im, td, *DD, ang, k=sstep(0, 0.5, c.u) if c.key == "L18" else 1.0, spread=46, length=22)
    dot(im, td, 30.6, 4.9, SKYB, None); ball2d(im, td.p(*BALLP))
    dot(im, td, *DD, BARCA, None, r_m=1.15); c_ = td.p(*DD); ImageDraw.Draw(im).ellipse([c_[0] - 26, c_[1] - 12, c_[0] - 10, c_[1] + 4], fill=WHITE)
    hx = hx or (41.5, 1.6)
    if arrows > 0:
        a = 0.6 * arrows * (1 - stop)
        for lab, tgt in (("L", (50.5, 3.2)), ("R", (50.5, -3.2))):
            col = tuple(int(v * a + 40 * (1 - a)) for v in WHITE)
            if a > 0.05:
                arrow(im, td.p(*hx), td.p(*tgt), col=col, w=7, head=24, dash=True); p_ = td.p(*tgt); tifo(im, lab, p_[0] + 40, p_[1], size=40, bg=YEL if a > 0.4 else (120, 110, 60), k=1, name="arr" + lab)
    dot(im, td, *hx, SKYB, "9", r_m=1.15)
    return td, im
def s_eyes(c):
    td, im = _hide(c); tag_dot(im, td, 47.5, 0, "HIS EYES", dy=-2.8, size=30, bg=YEL, k=pop(c.u - 0.3), name="eyes"); illus(im); return im
def s_pick(c):
    m = sstep(0.0, 2.0, c.u); hx = (lerp(41.5, 43.6, m), lerp(1.6, -2.4, m))
    td, im = _hide(c, hx=hx, arrows=sstep(c.w("Left") - 0.2, c.w("Left") + 0.3, c.u))
    if c.u > c.line_end:
        im = grade(im, "cold", 0.25); stamp(im, "PICK ONE", c.u - c.line_end, 960, 280, size=60, bg=WHITE, fg=INK, name="pick")
    illus(im); return im
def s_stop(c):
    hx = (43.6, -2.4); td, im = _hide(c, hx=hx, arrows=1.0, stop=sstep(0, 0.4, c.u))
    p = td.p(*hx); stamp(im, "STOP", c.u - c.w("stops"), p[0], p[1] - 110, size=80, bg=RED, name="stop")
    stamp(im, "NEITHER", c.u - 0.05, 520, 300, size=56, bg=WHITE, fg=INK, name="neither"); illus(im); return im
def s_stop3d(c):
    """L21: 3D. The defender's run carries him on; the grass where Haaland stands lights up."""
    t = c.u; dx = -20.0 + 5.2 * t; hxp = -20.4 + 5.2 * min(t, 0.55) - 2.6 * max(0, min(t, 0.9) - 0.55) ** 2 * 1.0
    cam = cam16([-14.5 + 1.2 * t / c.dur, 3.2, 13.0], [-13.0, 0.8, 0], foc=1500)
    hp_ = run_pose(t, 1.5) if t < 0.55 else mix7(run_pose(0.55, 1.5), STAND, sstep(0.55, 1.0, t))
    men = [(skeleton7(hp_, (hxp, 1.6), yaw=0), KITS["haaland"], "haaland"), runner("barca", t, dx, -1.2, yaw=0)]
    im = scene3d(cam, men, kind="warm")
    k = sstep(c.w("space") - 0.3, c.w("space") + 0.6, t)
    if k > 0:
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        pts = [cam.p([hxp + 1.6 * math.cos(a), 0.02, -1.6 + 1.6 * math.sin(a)])[:2] for a in np.linspace(0, 2 * math.pi, 40)]
        d.polygon(pts, fill=YEL + (int(120 * k),)); L = L.filter(ImageFilter.GaussianBlur(10)); im.alpha_composite(L)
        men3d.draw_men7(im, cam, [men[0]], boxes=False)
        hp = cam.p([hxp, 0, -1.6]); tifo(im, "SPACE", hp[0], hp[1] + 70, size=40, bg=YEL, k=pop(t - c.w("space")), name="space")
    tifo(im, "KEEPS RUNNING", 1380, 300, size=40, bg=WHITE, k=pop(t - c.w("keeps")), name="keeps")
    illus(im); return im
def s_derby(c):
    td = TopDown(22, 58, cy=470, kind="warm"); im = topdown_bg(td)
    km = sstep(c.w("backed") - 0.2, c.w("backed") + 1.0, c.u); lm = (lerp(46.0, 50.4, km), lerp(0.4, 0.8, km))
    Hh = (43.5, 0.6); sg = (49.8, -5.0)
    dot(im, td, *lm, (210, 16, 40), "LM", r_m=1.4); dot(im, td, *sg, SKYB, "SG", r_m=1.3)
    if km > 0: arrow(im, td.p(46.0, 0.4), td.p(*lm), col=(230, 230, 236), w=6, head=20, k=km)
    kp = sstep(c.w("pull") - 0.1, c.w("pull") + 0.4, c.u)
    if kp > 0:
        arrow(im, td.p(*sg), td.p(*Hh), col=YEL, dash=True, k=kp)
        if kp >= 1: arrow(im, td.p(*Hh), td.p(52.4, -1.5), col=WHITE, k=sstep(c.w("found") + 0.1, c.w("found") + 0.4, c.u))
    dot(im, td, *Hh, SKYB, "9", r_m=1.15)
    p = td.p(*Hh); stamp(im, "STOOD STILL", c.u - c.w("stood"), p[0], p[1] + 120, size=40, bg=RED, name="still")
    if c.u > c.w("Ten"):
        a, b = td.p(*Hh), td.p(52.5, Hh[1]); d = ImageDraw.Draw(im); d.line([(a[0], a[1] - 60), (b[0], a[1] - 60)], fill=YEL, width=5)
        tifo(im, "10 YARDS", (a[0] + b[0]) / 2, a[1] - 100, size=30, bg=YEL, k=pop(c.u - c.w("Ten")), name="10y")
    snapshot(im, "derby2022.jpg", "Haaland's 3rd goal v Man United, 2 Oct 2022: the pull-back, him unmarked", c.u - 0.2, c.dur - 0.2,
             tag="Man City 6-3 Man United · 2 Oct 2022 · 65'", pos=(620, 560), rot=-3, pw=660)
    illus(im); return im
def s_unlock(c):
    """L23: the tile comes forward, shakes, and the padlock opens on 'didn't'."""
    im = Image.blend(world("warm"), world("cold"), sstep(c.w("didn") - 0.2, c.dur, c.u))
    k = eout(c.u / 0.6); cx, cy = lerp((TILE[0] + TILE[2]) / 2, 960, k), lerp((TILE[1] + TILE[3]) / 2, 500, k); w = lerp(234, 700, k); h = w * 132 / 234
    sh = c.u if c.w("one", 1) - 0.1 < c.u < c.w("didn") else 0.0
    op = sstep(c.w("didn"), c.w("didn") + 0.3, c.u)
    draw_tile(im, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), open_=op, shake=sh, name="label:tilebig")
    return im
def s_your_night(c):
    im = grade(zoomed(alone("cold"), 1.0 + 0.06 * c.u / c.dur, 700, 540), "cold", 0.3)
    snapshot(im, "madrid.jpg", "Haaland at the Bernabeu, 11 Mar 2026", c.u - 0.5, c.dur - 0.5, tag="Real Madrid 3-0 Man City · 11 Mar 2026", pos=(700, 470), rot=-2, pw=760)
    n = int(10 * sstep(c.w("Ten"), c.w("Ten") + 0.5, c.u))
    if c.u > c.w("Ten") - 0.1: counter(im, "TOUCHES", n, 1520, 340, size=150, name="c10")
    if c.u > c.w("Zero") - 0.1: counter(im, "SHOTS", 0, 1520, 660, size=150, col=(255, 130, 130), name="c0")
    return im
def s_never(c):
    td, im, Hh, d1, d2 = _magnet_state(c, kind="cold", pull=1.0)
    k1 = sstep(c.w("magnet") - 0.2, c.w("magnet") + 0.3, c.u); filings(im, td, *Hh, [d1, d2], k1, col=(180, 200, 230))
    for i, dd in enumerate((d1, d2)): dot(im, td, *dd, MADRID, None, ring=k1, name="d%d" % i)
    kb = sstep(c.w("hid") - 0.2, c.w("hid") + 0.3, c.u)
    if kb > 0: beam(im, td, 47.5, -4.5, 200, k=kb, spread=40, length=14, col=(150, 190, 255))
    _gap(im, td, (48.5, 0.2), sstep(c.w("gap") - 0.2, c.w("gap") + 0.4, c.u), col=(120, 180, 255))
    dot(im, td, *Hh, SKYB, "9", r_m=1.15)
    kp = sstep(c.w("pass") - 0.3, c.w("pass") + 0.4, c.u)
    if kp > 0:
        a, b = td.p(24, -5), td.p(*Hh); e = lerp2(a, b, 0.55 * kp); arrow(im, a, e, col=(200, 210, 230), dash=True, head=1, k=1); ball2d(im, e)
        if c.u > c.w("never"):
            stamp(im, "NO PASS", c.u - c.w("never"), e[0], e[1] - 90, size=48, bg=RED, name="nopass")
    illus(im); return im
def s_stopwatch_intro(c):
    cam = cam16([-26 + 2 * c.u / c.dur, 1.7, 0.8], [0, 0.8, 0], foc=1300)
    im = scene3d(cam, [man("haaland", READY, -15, 0.5, yaw=0), man("barca", READY, -12.5, 3.5, yaw=-60)], kind="warm")
    k = pop(c.u - c.w("stopwatch" if False else "touch") + 0.2); stopwatch(im, 1500, 470, 160, c.u, k=min(1, k))
    tifo(im, "TIME", 1500, 720, size=48, bg=YEL, k=pop(c.u - c.w("Time", 1)), name="time")
    illus(im); return im
def _one_two(c, side, t0):
    """One half of the split: side 0 = one touch (ball gone before the defender arrives), 1 = two touches (blocked)."""
    Wd = 960; t = c.u - t0; cam = cam16([-10.8, 1.5, 5.8], [-8.6, 0.8, 0], foc=950, Wd=Wd, Hd=H)
    sx = -9.0; arrive = 0.5; dpos = lambda tt: (lerp(-16, sx - 0.9 + side * 0.4, sstep(0, 1.15, tt)), lerp(4.5, 0.6, sstep(0, 1.15, tt)))
    if t < arrive: b = [lerp(sx - 6, sx + 0.5, t / arrive), 0.11, lerp(-5, -0.2, t / arrive)]
    elif side == 0:
        u = min(1, (t - arrive) / 0.35); b = [lerp(sx + 0.5, 0.2, u), lerp(0.11, 0.9, u), lerp(-0.2, 1.2, u)]
    else:
        if t < 0.85: b = [lerp(sx + 0.5, sx + 1.4, (t - arrive) / 0.35), 0.11, -0.2]
        else: u = min(1, (t - 0.85) / 0.4); b = [lerp(sx + 1.4, sx - 0.2, u), 0.11, lerp(-0.2, -2.2, u)]
    dx, dz = dpos(t)
    men = [man("haaland", READY if t < arrive else run_pose(0.2), sx, 0, yaw=0), runner("barca", t, dx, -dz, yaw=-30)]
    im = scene3d(cam, men, balls=[b], kind="warm", size=(Wd, H))
    shown = max(0, min(t - arrive, 0.02 if side == 0 else 0.4)) if t > arrive else 0
    stopwatch(im, 480, 222, 66, shown * 4, k=1)
    tifo(im, "1 TOUCH" if side == 0 else "2 TOUCHES", 480, 340, size=40, bg=GREEN if side == 0 else RED, fg=INK if side == 0 else WHITE, name="ot%d" % side)
    if side == 1 and t > 0.9: stamp(im, "BLOCKED", t - 0.9, 480, 800, size=48, bg=RED, name="blk")
    if side == 0 and t > arrive + 0.35: stamp(im, "GONE", t - arrive - 0.35, 480, 800, size=48, bg=GREEN, fg=INK, name="gone")
    return im
def s_one_two(c):
    im = Image.new("RGBA", (W, H)); BOX.clear()
    L = _one_two(c, 0, c.w("One") - 0.3); b0 = dict(BOX); BOX.clear()
    R = _one_two(c, 1, c.w("Two") - 0.3); b1 = dict(BOX); BOX.clear()
    im.paste(L, (0, 0)); im.paste(R, (960, 0)); ImageDraw.Draw(im).rectangle([954, 0, 966, H], fill=WHITE)
    for k_, v in b0.items(): BOX[k_ + "L"] = v
    for k_, v in b1.items(): BOX[k_ + "R"] = (v[0] + 960, v[1], v[2] + 960, v[3])
    illus(im); return im
def _goal73(c, kf):
    """The 73' goal on a top-down: free kick, Semenyo's cross deflects off Kounde, Haaland heads in at the far post. kf = 0..1."""
    td = TopDown(24, 58, cy=540, kind="warm"); im = topdown_bg(td)
    fk = (34.5, -6.2); kd = (46.4, -1.6); hh = (50.9, 3.0)
    dot(im, td, *kd, BARCA, "K", r_m=1.3); dot(im, td, *fk, SKYB, "S", r_m=1.3); dot(im, td, *hh, SKYB, "9", r_m=1.15)
    tag_dot(im, td, *fk, "FREE KICK", dy=2.6, size=28, bg=WHITE, name="fk")
    p1 = curve(td.p(*fk), td.p(41, -7.5), td.p(*kd)); p2 = curve(td.p(*kd), td.p(49.5, -2.5), td.p(*hh), 12); p3 = [td.p(*hh), td.p(52.8, 2.2)]
    e = polyline(im, p1, kf / 0.55, col=WHITE, w=7)
    if kf > 0.55:
        c_ = td.p(*kd); glow(im, c_[0], c_[1], 50, col=YEL, a=1 - sstep(0.6, 0.8, kf)); tag_dot(im, td, *kd, "DEFLECTION", dy=2.8, size=28, bg=YEL, name="defl")
        e = polyline(im, p2, (kf - 0.55) / 0.3, col=WHITE, w=7)
    if kf > 0.85: e = polyline(im, p3, (kf - 0.85) / 0.15, col=GREEN, w=9); tag_dot(im, td, *hh, "HEADER", dy=-2.8, size=30, bg=GREEN, name="hdr")
    if e: ball2d(im, e)
    return td, im
def s_goal73(c):
    kf = sstep(c.w("free") - 0.2, c.w("header") + 0.4, c.u); td, im = _goal73(c, kf)
    st = max(0.0, c.u - (c.w("header") + 0.2)); stopwatch(im, 1700, 730, 104, min(st, 0.06), k=pop(c.u - c.w("header")))
    stamp(im, "73'", c.u - 0.15, 260, 330, size=70, bg=YEL, fg=INK, name="73")
    illus(im); return im
def s_barely(c):
    td, im = _goal73(c, 1.0); im = grade(im, "warm", 0.2)
    stopwatch(im, 1700, 730, 104, 0.06, k=1); stamp(im, "ONE TOUCH", c.u - c.w("barely"), 1650, 884, size=40, bg=GREEN, fg=INK, name="onet")
    snapshot(im, "header73.jpg", "Haaland's 73' header at the Camp Nou, 8 Dec 2026", c.u - 0.1, c.dur + 0.3, tag="73' · Barcelona 2-1 Man City", pos=(620, 470), rot=-3, pw=640)
    return zoomed(im, 1.02 + 0.04 * sstep(0, c.dur, c.u), 1700, 730)
def s_2833(c):
    im = world("warm"); k = sstep(c.w("twenty") - 0.2, c.w("thirty") + 0.3, c.u)
    d = ImageDraw.Draw(im)
    for i in range(33):
        a = -math.pi / 2 + i / 33 * 2 * math.pi; x, y = 1440 + 260 * math.cos(a), 480 + 260 * math.sin(a)
        if i / 33 < k * 1.02:
            col = GREEN if i < 28 else (150, 150, 160); d.ellipse([x - 20, y - 20, x + 20, y + 20], fill=INK); d.ellipse([x - 16, y - 16, x + 16, y + 16], fill=col)
    n = int(28 * k); f = PX(180); t = f"{n} / 33"; d.text((640 - tw(t, f) / 2, 300), t, font=f, fill=WHITE, stroke_width=8, stroke_fill=INK)
    reg("label:2833", (640 - tw("28 / 33", f) / 2, 340, 640 + tw("28 / 33", f) / 2, 520))
    tifo(im, "ONE-TOUCH GOALS", 640, 610, size=48, bg=GREEN, fg=INK, k=pop(c.u - c.w("one", 1)), name="otg")
    credit(im, "Premier League 2022-23, by late April · Mail Sport")
    return zoomed(im, 1 + 0.03 * c.u / c.dur)
def s_boots(c):
    im = world("warm")
    for i, (yr, word) in enumerate((("2022-23", "three"), ("2023-24", "Golden"), ("2025-26", "four"))):
        u = c.u - c.w(word) - 0.1 * i; x = 560 + i * 400
        if u > 0: boot(im, x, 430, s=2.0, k=pop(u)); tifo(im, yr, x, 630, size=40, bg=WHITE, k=pop(u - 0.1), name="y" + yr)
    stamp(im, "HERE'S WHY", c.u - c.w("why"), 960, 250, size=52, bg=YEL, fg=INK, name="why")
    return zoomed(im, 1 + 0.04 * c.u / c.dur)

GREATS = [("drogba", "DROGBA", "He", (250, 640), "THE MAGNET"), ("messi", "MESSI", "Hides", (560, 930), "THE HIDE"),
          ("ruud", "VAN NISTELROOY", "Finishes", (1360, 930), "THE FINISH"), ("muller", "MÜLLER", "Reads", (1670, 640), "THE SPACE")]
def _great_sprite(key, lit, h=360):
    if key == "messi": return cut("messi", h * 1.15) if lit else cut("messi", h * 1.15, sil=True)
    return sprite(key if lit else "sil", None, h)
def s_reveal(c, focus=None, merge=0.0, boots_=0.0):
    """L34-L43: Haaland in the middle, the four greats round him, each filling in on its line; focus = the one lit up.
    The band y 150-330 stays free for the facts (focus scenes)."""
    im = world("dark"); keys = ["L34", "L35", "L36", "L37"]; hx = 960
    put(im, fade(cut("fists", 560), 1.0 if not focus else 0.45), hx, 900, name="body:fists")
    for (key, name, word, (x, by), moment), lk in zip(GREATS, keys):
        t_on = c.at(lk, word); lit = c.T >= t_on - 0.05; mx = lerp(x, hx, merge); mb = lerp(by, 880, merge)
        S = _great_sprite(key, lit, 330 if by > 800 else 360); a = 1 - merge * 0.9
        if focus and focus != key and lit: a *= 0.3
        if lit and c.T - t_on < 0.25: glow(im, mx, mb - S.height / 2, 220, col=WHITE, a=1 - (c.T - t_on) / 0.25)
        put(im, fade(S, a), mx, mb, name="body:" + key)
        if lit and merge < 0.5 and (not focus or focus == key):
            ly = mb + 34 if by < 800 else mb - S.height - 34
            kk = pop(c.T - t_on) * (1 - merge * 2)
            tifo(im, name, mx, ly, size=34, bg=YEL if focus == key else WHITE, fg=INK, k=kk, name=key)
            tifo(im, moment, mx, ly + (52 if by < 800 else -52), size=24, bg=INK, fg=WHITE, k=kk, name=key + "m", shadow=False)
    return im
def s_reveal4(c): return s_reveal(c)
def s_messi(c):
    im = s_reveal(c, focus="messi"); k = sstep(c.w("sixty") - 0.2, c.w("sixty") + 0.6, c.u)
    tifo(im, f"~{int(64 * k)}% OF HIS DISTANCE AT WALKING PACE", 960, 200, size=44, bg=WHITE, k=pop(c.u - c.w("FIFA") + 0.3), name="m64")
    if c.u > c.w("FIFA") - 0.3:
        d = ImageDraw.Draw(im); d.rectangle([560, 272, 1360, 304], fill=INK); d.rectangle([564, 276, 564 + 792 * 0.64 * k, 300], fill=GREEN)
        reg("label:m64bar", (560, 272, 1360, 304))
    credit(im, "FIFA tracking data, World Cup 2026 (via NBC)"); return im
def s_ruud(c):
    im = s_reveal(c, focus="ruud"); td = TopDown(34, 56, cy=300, kind="warm", box=(700, 150, 1220, 330))
    k = sstep(c.w("ninety") - 0.2, c.w("ninety") + 0.8, c.u); rng = np.random.default_rng(95); d = ImageDraw.Draw(im)
    d.rectangle([700, 140, 1220, 330], fill=(16, 40, 26), outline=WHITE, width=3); x0, x1 = 700 + (36 - 34) * td.sc, 700 + (52.5 - 34) * td.sc
    d.rectangle([x0, 160, x1, 310], outline=WHITE, width=3)
    for i in range(int(95 * k)):
        if i == 94: px, py = 700 + 22, 235
        else: px, py = rng.uniform(x0 + 12, x1 - 8), rng.uniform(170, 300)
        if i == 94 and c.u < c.w("outside") - 0.1: continue
        col = RED if i == 94 else GREEN; d.ellipse([px - 6, py - 6, px + 6, py + 6], fill=col)
    reg("label:ruudbox", (700, 140, 1220, 330))
    tifo(im, "95 PL GOALS · 1 FROM OUTSIDE THE BOX", 960, 380, size=34, bg=WHITE, k=pop(c.u - c.w("outside")), name="r95")
    return im
def s_muller(c):
    im = s_reveal(c, focus="muller")
    tifo(im, "RAUMDEUTER", 960, 200, size=72, bg=YEL, fg=INK, rot=-2, k=pop(c.u - c.w("Raumdeuter")), name="raum")
    tifo(im, "= space interpreter", 960, 300, size=40, bg=WHITE, k=pop(c.u - c.w("Space")), name="interp")
    credit(im, "His own word, 2011 · bundesliga.com"); return im
def s_mcburnie(c):
    m = sstep(c.dur - 1.6, c.dur - 0.2, c.u); im = s_reveal(c, merge=m)
    im = Image.blend(im, Image.new("RGBA", (W, H), (6, 8, 14, 255)), 0.55 * (1 - m))
    snapshot(im, "mcburnie.jpg", "Oli McBurnie at Hull, autumn 2026", c.u - 0.1, c.dur - 1.4, tag="Oli McBurnie · Hull", pos=(700, 470), rot=-2, pw=600, name="mcb")
    if m < 0.3:
        d = ImageDraw.Draw(im); k = sstep(c.w("Five") - 0.2, c.w("six") + 0.3, c.u)
        for i in range(6):
            if i / 6 < k: ball2d(im, (1160 + i * 90, 430), r=26); d.ellipse([1160 + i * 90 - 32, 398, 1160 + i * 90 + 32, 462], outline=GREEN if i < 5 else RED, width=7)
        tifo(im, "5 GOALS FROM 6 SHOTS", 1385, 560, size=40, bg=WHITE, k=pop(c.u - c.w("Five")), name="mc56")
        tifo(im, "PREMIER LEAGUE · SINCE 25 OCT", 1385, 640, size=26, bg=INK, fg=WHITE, k=pop(c.u - c.w("Five") - 0.2), name="mcsince", shadow=False)
        credit(im, "The Analyst, 1 Dec 2026")
    return im
def s_answer(c):
    im = world("dark")
    for i, (key, _, _, (x, by), _) in enumerate(GREATS):
        S = fade(_great_sprite(key, True, 300), 0.22); put(im, S, 960 + (-420, -200, 200, 420)[i], 840)
    put(im, cut("fists", 660), 960, 870, name="body:fists")
    ub = c.u - c.w("Golden")
    for i in range(3):
        if ub > 0: boot(im, 600 + i * 360, 280, s=1.1, k=pop(ub - 0.12 * i))
    tifo(im, "ALREADY IN THE RIGHT PLACE", 960, 180, size=44, bg=YEL, k=pop(c.u - c.w("right")) * (1 - sstep(c.w("Golden") - 0.3, c.w("Golden"), c.u)), name="rightplace")
    return zoomed(im, 1 + 0.04 * c.u / c.dur)

TILE_ORDER = [8, 18, 22]               # tile index (0-23) of Doku 52', the goal 73', Cherki 88' (in time order; the others are touches we can't place)
def s_proof(c):
    """L44-L47: 24 touch tiles drop in; 21 go grey; 2 set up shots; 1 is the goal, and it flies to the far post."""
    T0 = c.at("L44", "Here's"); kgrey = sstep(c.at("L45", "Most") - 0.1, c.at("L45", "Most") + 0.4, c.T)
    kgreen = c.T >= c.at("L46", "Two") - 0.05; kgold = c.T >= c.at("L46", "goal") - 0.05
    fly = sstep(c.at("L47", "One"), c.at("L47", "One") + 0.9, c.T)
    td = TopDown(24, 58, cy=470, kind="warm"); bgp = topdown_bg(td)
    im = Image.blend(world("warm"), bgp, sstep(c.at("L47", "One") - 0.2, c.at("L47", "One") + 0.5, c.T))
    tw_, gap_ = 96, 16; x0 = (W - 12 * tw_ - 11 * gap_) / 2; d = ImageDraw.Draw(im)
    for i in range(24):
        r_, q = divmod(i, 12); x = x0 + q * (tw_ + gap_); y = 380 + r_ * (tw_ + gap_)
        u = c.T - (T0 + i * 0.13)
        if u <= 0: continue
        y -= 300 * (1 - eout(u / 0.25)); special = i in TILE_ORDER
        col = WHITE
        if kgrey > 0 and not special: col = tuple(int(lerp(255, 90, kgrey)) for _ in range(3))
        if special and kgreen: col = GREEN if i != 18 else (GOLD if kgold else WHITE)
        a = 1 - fly if i != 18 else 1
        if i == 18 and fly > 0:
            tgt = td.p(51.0, 3.0); x = lerp(x, tgt[0] - tw_ / 2, eout(fly)); y = lerp(y, tgt[1] - tw_ / 2, eout(fly))
        if a <= 0.02: continue
        box = [x, y, x + tw_, y + tw_]
        L = Image.new("RGBA", (tw_ + 10, tw_ + 10), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.rectangle([8, 8, tw_ + 8, tw_ + 8], fill=(0, 0, 0, 180)); dl.rectangle([0, 0, tw_, tw_], fill=col + (255,), outline=INK, width=4)
        ball2d(L, (tw_ / 2, tw_ / 2), r=18)
        im.alpha_composite(fade(L, a), (int(x), int(y)))
    if kgreen and fly < 0.3:
        for i, lab in ((8, "DOKU 52'"), (22, "CHERKI 88'")):
            r_, q = divmod(i, 12); x = x0 + q * (tw_ + gap_) + tw_ / 2; y = 380 + r_ * (tw_ + gap_)
            tifo(im, lab, x, y + (tw_ + 50 if r_ else -40), size=28, bg=GREEN, fg=INK, k=pop(c.T - c.at("L46", "Two")) * (1 - fly * 3), name=lab)
    if kgold:
        if fly < 0.3:
            r_, q = divmod(18, 12); x = x0 + q * (tw_ + gap_) + tw_ / 2; y = 380 + r_ * (tw_ + gap_)
            tifo(im, "73' GOAL", x, y + tw_ + 50, size=30, bg=GOLD, fg=INK, k=pop(c.T - c.at("L46", "goal")) * (1 - fly * 3), name="73g")
    if fly > 0.95:
        p = td.p(51.0, 3.0); glow(im, p[0], p[1], 140, col=(255, 120, 40), a=sstep(0.95, 1.0, fly))
        tifo(im, "ONE TOUCH · POINT-BLANK", p[0] - 300, p[1] - 160, size=34, bg=YEL, k=pop(c.T - c.at("L47", "One") - 0.9), name="pb")
    n = sum(1 for i in range(24) if c.T >= T0 + i * 0.13)
    if fly < 0.2: tifo(im, f"{n} TOUCHES", 960, 260, size=46, bg=WHITE, name="ntouch")
    illus(im); return im
def s_hiding(c):
    im = zoomed(alone("dark"), 1.0 + 0.10 * sstep(0, c.dur, c.u), 960, 520)
    stamp(im, "HE'S HIDING.", c.u - c.w("hiding"), 960, 250, size=70, bg=WHITE, fg=INK, rot=-2, name="hiding")
    return im
def s_end(c):
    im = world("end"); d = ImageDraw.Draw(im)
    tifo(im, "WHY DOES HAALAND", 520, 330, size=54, bg=WHITE, k=pop(c.u - 0.1), name="e1")
    tifo(im, "BARELY TOUCH THE BALL?", 520, 430, size=54, bg=YEL, k=pop(c.u - 0.2), name="e2")
    put(im, cut("head", 380), 520, 1010, name="body:endhead", k=pop(c.u - 0.3))
    k = pop(c.u - 0.5)
    if k > 0:
        tifo(im, "SUBSCRIBE", 520, 550, size=46, bg=RED, fg=WHITE, k=k, name="sub")
    f = PB(28); t = "Watch next"; d.text((1340, 260), t, font=f, fill=(200, 204, 214))      # x 1150-1820, y 300-800 stays clear for YouTube's end cards
    return im

# ------------------------------------------------------------------ which scene starts on which line (None = the scene before carries on)
# flags: punch = a re-hook hit (flash + zoom), wipe = the house slant wipe in, cam = Harry to camera
SCENES = {
    "L01": (s_open_split, ""), "L02": (s_madrid_still, ""), "L03": (s_ball_round, ""), "L04": (s_average, ""), "L05": (s_scored, ""),
    "L06": (s_passes, ""), "L07": (s_two_nights, ""), "L08": (s_passenger, "punch"), "L09": (None, "cam"),
    "L10": (s_card_magnet, "wipe"), "L11": (s_magnet, ""), "L12": (s_gap, ""), "L13": (s_guess, "punch"), "L14": (s_doku, ""),
    "L15": (s_cherki, ""), "L16": (s_where, ""), "L17": (s_card_hide, "wipe"), "L18": (s_eyes, ""), "L19": (s_pick, "punch"),
    "L20": (s_stop, "punch"), "L21": (s_stop3d, ""), "L22": (s_derby, ""), "L23": (s_unlock, "punch"), "L24": (s_your_night, "wipe"),
    "L25": (s_never, ""), "L26": (None, "cam"), "L27": (s_card_time, "wipe"), "L28": (s_stopwatch_intro, ""), "L29": (s_one_two, ""),
    "L30": (s_goal73, ""), "L31": (s_barely, "punch"), "L32": (s_2833, ""), "L33": (s_boots, "punch"),
    "L34": (s_reveal4, "wipe"), "L35": "same", "L36": "same", "L37": "same",
    "L38": (s_messi, ""), "L39": (s_ruud, ""), "L40": (s_muller, ""), "L41": (s_mcburnie, ""), "L42": (None, "cam"), "L43": (s_answer, ""),
    "L44": (s_proof, "punch"), "L45": "same", "L46": "same", "L47": "same", "L48": (None, "cam"), "L49": (None, "cam"), "L50": (s_hiding, ""),
    "END": (s_end, ""),
}
