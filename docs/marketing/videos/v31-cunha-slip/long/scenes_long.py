"""One scene per script paragraph (index = paragraph number in youtube-long.md section 4).
Each scene is f(u, D, w): u = seconds since the paragraph's voice started (a little negative just before), D = seconds
until the next scene, w(word, nth=0) = when that word is said (seconds into the paragraph). Returns an RGBA 1920x1080.
The content sits between the top bar (y < 140) and the captions (y > 880). Something moves every 2-4 s."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from core_long import *

CY_FEET = 790            # where the 3D men's feet land on screen in the usual side-on shot

# ================================================================== CHAPTER: THE SLIP
def s00(u, D, w):
    """Watch Matheus Cunha shoot. Hit it. Fall over. Hit it. Fall over. ... basically his celebration."""
    im = pitch_real(); d = ImageDraw.Draw(im)
    hits = [w("hit", 0), w("hit", 1)]; falls = [w("fall", 0), w("fall", 1)]; t_cel = w("celebration") - 0.1
    h = 560; base_y = 860
    # the hero: big, centre, until the first "Hit it"
    if u < hits[0] - 0.05:
        k = eout((u + 0.15) / 0.3); L = cut("cunha", h + 60); x = W / 2 - L.width / 2; y = base_y - L.height - (1 - k) * 700
        put(im, L, x, y, "body:cunha_photo" if k > 0.99 else "fx:drop")
        if u > 0.35: label(im, "MATHEUS CUNHA", W / 2 + 430, 300, size=46, bg=UTD, name="name")
        return im
    slots = [(760, hits[0], falls[0]), (1300, hits[1], falls[1])]
    for i, (cx, th, tf) in enumerate(slots):
        if u < th - 0.05: continue
        L = cut("cunha", h); k = eout((u - th + 0.05) / 0.22)
        if u < tf:     # dropped in, standing
            y = base_y - L.height - (1 - k) * 600; put(im, L, cx - L.width / 2, y, f"body:c{i}" if k > 0.99 else "fx:drop")
            if k > 0.99: stamp(im, "HIT IT", u - th - 0.1, cx - 120, 230, size=44, bg=GREEN, fg=INK, rot=3, name=f"hit{i}")
        else:          # topples over its feet (pivot bottom-right), lands with a thud
            q = min(1.0, (u - tf) / 0.32) ** 2; ang = 80 * q                 # topples to the left over his planted foot
            R = L.rotate(ang, expand=True, resample=Image.BICUBIC)
            px, py = L.width * 0.42, L.height - 8; dx, dy = px - L.width / 2, py - L.height / 2; a = math.radians(ang)
            rx_ = R.width / 2 + dx * math.cos(a) + dy * math.sin(a); ry_ = R.height / 2 - dx * math.sin(a) + dy * math.cos(a)
            bounce = -14 * math.sin(math.pi * min(1, max(0, (u - tf - 0.32) / 0.2))) if u > tf + 0.32 else 0
            put(im, R, cx - L.width / 2 + px - rx_, base_y - 8 - ry_ + bounce, f"body:c{i}f")
            if u > tf + 0.3: stamp(im, "FALL OVER", u - tf - 0.3, cx - 200, 330, size=44, bg=RED, rot=-4, name=f"fall{i}")
    if u >= t_cel - 0.4:          # the real "on the floor" photo slides in on the right: his celebration
        k = eout((u - t_cel + 0.4) / 0.35); F = cut("floor", 300); x = 1640 - F.width / 2 + (1 - k) * 700
        put(im, F, x, base_y - F.height + 10, "body:floor")
        if u > t_cel: stamp(im, "his celebration", u - t_cel, 1580, 470, size=40, bg=YEL, fg=INK, rot=-3, name="cel")
    return im

def _fall_freeze(at, cam_k=0.0):
    x0, z0 = C_X0, C_Z0; J = striker("cunha", at, x0, z0); b = ball_at("cunha", at, x0, z0, TARGET_FAR, 2.2)
    tr = trail("cunha", at, x0, z0, TARGET_FAR, 2.2, n=14, dt=0.03)
    p0 = striker("cunha", TC, x0, z0)["pelvis"]
    cam = cam16([p0[0] - 4.6, 1.9, p0[2] - 3.4], [p0[0] + 7.5, 0.6, p0[2] + 4.4], foc=1250 + 120 * cam_k, cy=470)
    K = keeper_at(at, TARGET_FAR[2], TC + 0.32)
    return scene3d(cam, [(K, KITS["keeper"], "keeper"), (J, KITS["cunha"], "cunha")], [(b, tr)]), cam, J
def s01(u, D, w):
    """But what if the fall isn't a mistake? What if it's the whole point?  -> hard freeze, a '?' draws itself."""
    tz = w("whole") - 0.05
    at = TC - 0.35 + min(u + 0.15, tz) * 0.45 if u < tz else TC - 0.35 + (tz + 0.15) * 0.45
    at = min(at, TC + 0.62)
    im, cam, J = _fall_freeze(at)
    if u < tz: label(im, "a mistake?", 560, 230, size=44, bg=(30, 36, 50), name="mistake") if u > w("mistake") - 0.1 else None
    if u >= tz:                     # freeze: colour drains, push in, a big white "?" draws itself
        q = sstep(0, 0.25, u - tz); im = tint(im, 1 - 0.55 * q, 1 - 0.15 * q)
        hp = cam.p(J["head"]); im = zoom(im, 1 + 0.06 * sstep(0, 1.5, u - tz), hp[0], hp[1] + 120)
        d = ImageDraw.Draw(im); k = sstep(0.05, 0.6, u - tz); cx, cy = 1340, 420
        pts = [(cx - 70 + 140 * (0.5 - 0.5 * math.cos(a)), cy - 80 - 80 * math.sin(a)) for a in np.linspace(math.pi, -0.2, 18)] + [(cx + 70, cy - 40), (cx, cy + 20), (cx, cy + 80)]
        drawn_line(d, pts, k, col=WHITE, w=26)
        if k >= 1: d.ellipse([cx - 20, cy + 118, cx + 20, cy + 158], fill=WHITE, outline=DARK, width=5)
        reg("label:?", (cx - 90, cy - 170, cx + 90, cy + 160))
    illus(im); return im

def s02(u, D, w):        # CAM 1 (the face covers this; this picture shows only under the wipes)
    im, cam, J = _fall_freeze(TC + 0.55); return tint(im, 0.45, 0.85)

def s03(u, D, w):
    """Today: why Cunha ends up on the floor, why it makes him so hard to stop, and why one of the best players ... too."""
    im = dark_bg(); d = ImageDraw.Draw(im)
    keys = [w("floor") - 0.25, w("stop") - 0.25, w("too") - 0.3]
    for i, (t0, title) in enumerate(zip(keys, ["Why he falls", "Why he's hard to stop", "Who else does it"])):
        k = eout((u - t0) / 0.35)
        if k <= 0: continue
        cx = 400 + i * 560; cy = 500 + (1 - k) * 260; bw, bh = 470, 560
        card = Image.new("RGBA", (bw, bh), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
        c.rounded_rectangle([0, 0, bw - 1, bh - 1], radius=26, fill=(18, 26, 40), outline=WHITE, width=5)
        c.rectangle([0, 60, 14, bh - 60], fill=GREEN)
        c.text((34, 24), f"0{i + 1}", font=PX(44), fill=GREEN)
        f = PX(38); tw = c.textlength(title, font=f); c.text((bw / 2 - tw / 2, bh - 92), title, font=f, fill=WHITE)
        if i == 0: ic = cut("floor", 250)
        elif i == 1: ic = outline(pad(man_icon("keeper", 0, 300, keeper=True)), 5)
        else: ic = mystery(320)
        card.alpha_composite(ic, (int(bw / 2 - ic.width / 2), int(bh - 120 - ic.height)))
        card = card.rotate((-2, 1.5, -1)[i] * k, expand=True, resample=Image.BICUBIC)
        put(im, fade(card, min(1, k * 1.6)), cx - card.width / 2, cy - card.height / 2, f"label:card{i}" if k > 0.99 else "fx:moving")
    return im

# ================================================================== CHAPTER 1: THE NUMBERS
def s04(u, D, w):
    """First, is he actually good at this, or does he just fall over a lot?"""
    im = pitch_real(); L = cut("cunha", 560); x = W / 2 - L.width / 2
    put(im, L, x, 860 - L.height, "body:cunha_photo")
    t1, t2 = w("good") - 0.1, w("fall") - 0.1
    stamp(im, "GOOD AT IT?", u - t1, 470, 330, size=52, bg=GREEN, fg=INK, rot=-4, name="good")
    stamp(im, "OR JUST FALLS OVER?", u - t2, 1440, 540, size=46, bg=RED, rot=3, name="falls")
    return im

def _net(im, x0, y0, w_, h_, balls, title, num, col, B):
    d = ImageDraw.Draw(im)
    for i in range(0, w_, 26): d.line([(x0 + i, y0), (x0 + i + 10, y0 + h_)], fill=(200, 205, 215), width=2)
    for j in range(0, h_, 26): d.line([(x0, y0 + j), (x0 + w_, y0 + j)], fill=(220, 220, 230), width=2)
    d.rectangle([x0 - 14, y0 - 14, x0 + w_ + 14, y0], fill=WHITE); d.rectangle([x0 - 14, y0, x0, y0 + h_], fill=WHITE); d.rectangle([x0 + w_, y0, x0 + w_ + 14, y0 + h_], fill=WHITE)
    bw = B.width - 6; cols = w_ // bw
    for i, (frac, pr) in enumerate(balls):
        r_, c_ = divmod(i, cols); x = x0 + 10 + c_ * bw; y = y0 + h_ - B.height - r_ * (bw - 8) - (1 - eout(pr)) * 520
        b = B if frac >= 1 else B.crop((0, 0, int(B.width * frac), B.height)); im.alpha_composite(b, (int(x), int(y)))
    f = PX(40); tw = d.textlength(title, font=f); d.text((x0 + w_ / 2 - tw / 2, y0 - 76), title, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK)
    reg("label:" + title, (x0 + w_ / 2 - tw / 2, y0 - 76, x0 + w_ / 2 + tw / 2, y0 - 26))
    f = PX(96); tw = d.textlength(num, font=f); d.text((x0 + w_ + 40, y0 + h_ / 2 - 70), num, font=f, fill=col, stroke_width=7, stroke_fill=DARK)
    reg("label:num " + title, (x0 + w_ + 40, y0 + h_ / 2 - 50, x0 + w_ + 40 + tw, y0 + h_ / 2 + 60))
_BALL = None
def real_ball(r):
    s = 4 * r; a = np.zeros((s, s, 4), np.uint8)
    yy, xx = np.mgrid[0:s, 0:s]; dx = (xx - s / 2) / (s / 2); dy = (yy - s / 2) / (s / 2); rr = dx * dx + dy * dy; ins = rr <= 1
    z = np.sqrt(np.clip(1 - rr, 0, 1)); lig = np.clip(0.25 + 0.75 * (z * 0.7 - dx * 0.35 - dy * 0.45), 0, 1)
    for c in range(3): a[..., c] = (lig * 250).astype(np.uint8)
    a[..., 3] = ins * 255; L = Image.fromarray(a); d = ImageDraw.Draw(L); c = s / 2
    for ang, dist, sz in [(-20, 0.15, 0.22)] + [(-110 + 72 * i, 0.85, 0.17) for i in range(5)]:
        px = c + dist * c * math.cos(math.radians(ang)) * 0.8; py = c + dist * c * math.sin(math.radians(ang)) * 0.8
        d.polygon([(px + sz * c * math.cos(math.radians(ang + 90 + 72 * j)), py + sz * c * math.sin(math.radians(ang + 90 + 72 * j))) for j in range(5)], fill=(40, 42, 50))
    m = Image.new("L", (s, s), 0); ImageDraw.Draw(m).ellipse([0, 0, s - 1, s - 1], fill=255); L.putalpha(Image.fromarray(np.minimum(np.array(m), np.array(L.getchannel("A")))))
    sh = Image.new("RGBA", (s + 20, s + 20), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([4, 4, s + 16, s + 16], fill=(0, 0, 0, 110)); sh = sh.filter(ImageFilter.GaussianBlur(5)); sh.paste(L, (6, 2), L)
    return sh.resize(((s + 20) // 2, (s + 20) // 2), Image.LANCZOS)
def s05(u, D, w):
    """Wolves 2024/25: 15 goals from chances worth 8.6. Balls drop into two nets; the extra turn green; +6.4."""
    global _BALL
    if _BALL is None: _BALL = real_ball(40)
    im = dark_bg(); t0 = w("fifteen") - 0.1; te = w("worth") - 0.05; BEAT = 0.12
    def dropped(n, t_start, frac_last=1.0):
        out = []
        for i in range(n + (1 if frac_last < 1 else 0)):
            ti = t_start + i * BEAT
            if u < ti: break
            out.append((frac_last if i == n else 1.0, (u - ti) / 0.22))
        return out
    sc = dropped(15, t0); ex = dropped(8, te, 0.6)
    _net(im, 300, 330, 420, 330, ex, "Expected (xG)", "8.6" if len(ex) == 9 and ex[-1][1] >= 1 else str(len(ex)), (200, 206, 220), _BALL)
    _net(im, 1080, 330, 420, 330, sc, "Scored", str(len(sc)), GREEN, _BALL)
    label(im, "Wolves · Premier League 2024/25 · no penalties", W / 2, 190, size=34, bg=(30, 36, 50), name="wolves")
    ts = w("six") - 0.05
    if u >= ts: stamp(im, "+6.4 more than expected", u - ts, W / 2, 790, size=50, bg=YEL, fg=INK, name="stamp")
    source(im, "Source: Opta Analyst, 28 May 2025", y=846 if u < ts else 846, x=SAFE[0]); return im

def s06(u, D, w):
    """Over his last two seasons at Wolves, only Phil Foden beat his expected goals by more. (bar chart)"""
    im = dark_bg(); d = ImageDraw.Draw(im)
    label(im, "Goals minus expected goals", 700, 210, size=46, name="title")
    label(im, "Premier League, 2023/24 + 2024/25, no penalties", 700, 262, size=28, fg=(190, 198, 210), name="sub")
    t_years = w("two") - 0.1; t_bar = w("only") - 0.1
    rows = [("Phil Foden", 10.5, (108, 172, 228), t_bar), ("Matheus Cunha", 8.7, UTD, t_bar + 0.45)]
    X0, scale = 520, 62
    for i, (nm, v, col, t0) in enumerate(rows):
        y = 380 + i * 170; k = eout((u - t0) / 0.6) if u > t0 else 0.0
        f = PX(40); tw = d.textlength(nm, font=f); d.text((X0 - 30 - tw, y + 18), nm, font=f, fill=WHITE, stroke_width=4, stroke_fill=DARK)
        reg("label:" + nm, (X0 - 30 - tw, y + 18, X0 - 30, y + 70))
        d.rounded_rectangle([X0, y, X0 + 10.5 * scale, y + 100], radius=14, fill=(30, 38, 54))
        if k > 0:
            d.rounded_rectangle([X0, y, X0 + max(20, v * scale * k), y + 100], radius=14, fill=col)
            if k > 0.95: label(im, f"+{v}", X0 + v * scale + 90, y + 50, size=52, fg=WHITE, name=f"v{i}")
    if u > t_years: stamp(im, "2 seasons", u - t_years, 1260, 230, size=36, bg=GREEN, fg=INK, rot=-3, name="2s")
    source(im, "Source: Opta / Premier League, 1 Jun 2025", x=SAFE[0]); return im

S07_PH = {"Arsenal": ("ars_athletic_s42.jpg", (0.42, 0.5), "TV frame via The Athletic"), "Liverpool": ("liv_afp_getty.jpg", (0.42, 0.45), "AFP / Getty Images"),
          "Brighton": ("bri_independent_s38.jpg", (0.55, 0.5), "via The Independent"), "Leeds": ("lee_pl.jpg", (0.5, 0.35), "premierleague.com")}
_S07 = {}
def _s07_photo(opp, w_, h_):
    if opp not in _S07:
        fn, fc, _ = S07_PH[opp]; P = Image.open(STILLS_DIR + fn).convert("RGB"); s_ = max(w_ / P.width, h_ / P.height)
        P = P.resize((int(P.width * s_ + 0.5), int(P.height * s_ + 0.5)), Image.LANCZOS)
        x0 = min(max(0, int(P.width * fc[0] - w_ / 2)), P.width - w_); y0 = min(max(0, int(P.height * fc[1] - h_ / 2)), P.height - h_)
        _S07[opp] = P.crop((x0, y0, x0 + w_, y0 + h_)).convert("RGBA")
    return _S07[opp]
def s07(u, D, w):
    """Man United: four goals from chances worth six in a hundred or less (v2: a real photo from each of those matches)."""
    im = dark_bg(); d = ImageDraw.Draw(im)
    label(im, "At Man United: the xG of the chance", W / 2, 200, size=44, name="title")
    games = [("Arsenal", "0.04"), ("Liverpool", "0.04"), ("Brighton", "0.05"), ("Leeds", "0.06")]
    t0 = w("four") - 0.05; CW, CH, PH = 380, 470, 230
    for i, (opp, xg) in enumerate(games):
        k = (u - t0 - i * 0.3) / 0.4; cx = 300 + i * 440
        if k <= 0: continue
        q = min(1, k); sx = abs(math.cos(math.pi * (1 - q) / 2)) if q < 1 else 1.0     # flips in
        card = Image.new("RGBA", (CW, CH), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
        c.rounded_rectangle([0, 0, CW - 1, CH - 1], radius=24, fill=UTD, outline=WHITE, width=6)
        P = _s07_photo(opp, CW - 24, PH); card.alpha_composite(P, (12, 12)); c = ImageDraw.Draw(card)
        c.text((20, PH - 16), "Photo: " + S07_PH[opp][2], font=PX(15), fill=WHITE, stroke_width=2, stroke_fill=DARK)
        f = PX(34); tw = c.textlength("v " + opp, font=f); c.text((CW / 2 - tw / 2, PH + 22), "v " + opp, font=f, fill=WHITE)
        f = PX(96); tw = c.textlength(xg, font=f); c.text((CW / 2 - tw / 2 - 30, PH + 70), xg, font=f, fill=WHITE)
        c.text((CW / 2 + tw / 2 - 20, PH + 128), "xG", font=PX(34), fill=(255, 220, 220))
        c.text((CW / 2 - c.textlength("GOAL", font=PX(28)) / 2, CH - 52), "GOAL", font=PX(28), fill=YEL)
        card = card.resize((max(2, int(CW * sx)), CH)); put(im, card, cx - card.width / 2, 280, f"label:card{i}")
    ts = w("six") - 0.05
    if u > ts: stamp(im, "6 in 100 or less", u - ts, W / 2, 800, size=46, bg=YEL, fg=INK, name="six")
    source(im, "xG per chance: The Conventional Playmaker (blog), 2025/26", x=SAFE[0], y=846); return im

def s08(u, D, w):        # CAM 2 sits on top of this
    im = dark_bg(); label(im, "So how?", W / 2, H / 2, size=90, name="how"); return im

# ================================================================== CHAPTER 2: SPEED
def s09(u, D, w):
    """Here's the first clue. Watch the run-up.  Side-on, Cunha sprinting in, slow."""
    at = 0.05 + (u + 0.2) * 0.32; at = min(at, 0.85)
    J = striker("cunha", at, C_X0, C_Z0); cam = side_cam(J, dist=6.2, h=1.15, ahead=0.4, foc=1300, cy=540)
    im = scene3d(cam, [(J, KITS["cunha"], "cunha")]); d = ImageDraw.Draw(im)
    tc = w("clue") - 0.1
    if u > tc: stamp(im, "CLUE 1", u - tc, 360, 260, size=56, bg=YEL, fg=INK, rot=-3, name="clue")
    tr = w("watch") - 0.1
    if u > tr:
        k = sstep(0, 0.4, u - tr); a = cam.p(J["ankL"]); b = cam.p(J["ankR"]); cx = (a[0] + b[0]) / 2; cy = max(a[1], b[1]) + 10
        d.ellipse([cx - 190 * k, cy - 50 * k, cx + 190 * k, cy + 50 * k], outline=YEL, width=7)
        label(im, "the run-up", cx + 330, cy - 20, size=40, fg=YEL, name="runup")
    illus(im); return im

def _speed_meter(im, x, y, v, name, col=GREEN):
    d = ImageDraw.Draw(im); d.text((x, y - 44), "SPEED", font=PX(28), fill=WHITE, stroke_width=4, stroke_fill=DARK)
    d.rounded_rectangle([x, y, x + 300, y + 30], radius=15, fill=(30, 38, 54), outline=DARK, width=3)
    d.rounded_rectangle([x, y, x + max(30, 300 * v), y + 30], radius=15, fill=col); reg("label:" + name, (x, y - 44, x + 300, y + 30))
def s10(u, D, w):
    """Most strikers take one big braking step right before they shoot ... that brake is where a lot of the power comes from."""
    tb = w("braking") - 0.1
    at = 0.25 + max(0.0, u + 0.2) * 0.35 if u < tb else min(1.25, 0.25 + (tb + 0.2) * 0.35 + (u - tb) * 0.45)
    at = min(at, 0.62 + (u - tb) * 0.45) if u >= tb else min(at, 0.62)
    G = grey_brake(at, C_X0, C_Z0); cam = side_cam(G, dist=6.0, h=1.15, ahead=0.3, foc=1300, cy=540)
    im = scene3d(cam, [(G, KITS["ghost"], "ghost")]); d = ImageDraw.Draw(im)
    v = 1.0 - 0.6 * sstep(0.55, 1.0, at); _speed_meter(im, 1380, 230, v, "speed", GREEN if v > 0.7 else RED)
    if at > 0.7:
        f = cam.p(G["ankL"]); q = pop(at - 0.7)
        d.ellipse([f[0] - 90, f[1] - 22, f[0] + 90, f[1] + 34], outline=RED, width=8)
        stamp(im, "BRAKE", at - 0.72, f[0], f[1] + 75, size=46, bg=RED, name="brake")
    tp = w("power") - 0.2
    if u > tp: stamp(im, "brake in the last stride = power", u - tp, 760, 230, size=36, bg=YEL, fg=INK, name="power")
    if u > w("sports") - 0.1: source(im, "Augustus et al., Univ. of Chichester", x=SAFE[0], y=846)
    label(im, "a typical striker", 360, 300, size=34, fg=(200, 208, 220), name="typical")
    illus(im); return im

def s11(u, D, w):
    """But it does something else. It tells the keeper the shot is coming.  From behind the striker towards the keeper."""
    tt = w("tells") - 0.2; at = min(0.95, 0.35 + max(0, u) * 0.18) if u < tt else min(1.02, 0.95 + (u - tt) * 0.3)
    x0, z0 = -14.0, -2.2; G = grey_brake(at, x0, z0); K = keeper_shuffle(TC - 0.8 + max(0, u) * 0.4, 1e9, 0.0, z0=-0.2)
    p = G["pelvis"]; cam = cam16([p[0] - 4.6, 2.1, p[2] - 4.2], [p[0] + 9, 0.7, p[2] + 3.4], foc=1200, cy=470)
    im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (G, KITS["ghost"], "ghost")]); d = ImageDraw.Draw(im, "RGBA")
    if u > tt:
        a = cam.p(G["ankL"]); b = cam.p(K["head"])
        for j in range(3):                                   # signal rings travel from the braking foot to the keeper
            v = ((u - tt) * 1.2 - j * 0.25) % 1.0; x = a[0] + (b[0] - a[0]) * v; y = a[1] + (b[1] - a[1]) * v; r = 30 + 50 * v
            d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], outline=(255, 214, 40, int(255 * (1 - v))), width=6)
        stamp(im, "SHOT COMING!", u - tt - 0.3, b[0], b[1] - 120, size=40, bg=YEL, fg=INK, name="coming")
    illus(im); return im

def s12(u, D, w):
    """Keepers want to be set ... Feet down, ready either way. FIFA: set before a shot -> save more than 20 % more likely."""
    tset = w("feet") - 0.1; tfifa = w("fifa") - 0.1
    if u < tset: K = keeper_shuffle(TC - 1.5 + max(0, u) * 0.6, 1e9, 0.0, z0=0.0)
    else: K = skeleton7(mix7(K_SET, K_SET, 0), (GX - 0.9, 0.0), yaw=180)
    p = K["pelvis"]; cam = cam16([p[0] - 5.2, 1.1, p[2] + 1.2], [p[0], 0.85, p[2] + 0.4], foc=1250, cy=520)
    im = scene3d(cam, [(K, KITS["keeper"], "keeper")]); d = ImageDraw.Draw(im)
    kx = cam.p(K["head"])[0]
    if u < tset: label(im, "moving", kx + 300, 300, size=40, fg=(220, 226, 236), name="moving")
    else:
        a = cam.p([K["ankL"][0], 0, K["ankL"][2]]); b = cam.p([K["ankR"][0], 0, K["ankR"][2]])
        for q in (a, b): d.ellipse([q[0] - 46, q[1] - 14, q[0] + 46, q[1] + 14], outline=GREEN, width=7)
        stamp(im, "SET", u - tset, kx, 230, size=60, bg=GREEN, fg=INK, name="set")
    if u > tfifa:                                         # the stat card slides in from the right
        k = eout((u - tfifa) / 0.4); cx = 1500 + (1 - k) * 700
        card = Image.new("RGBA", (560, 300), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
        c.rounded_rectangle([0, 0, 559, 299], radius=24, fill=(18, 26, 40), outline=WHITE, width=5)
        c.text((36, 26), "Set before the shot:", font=PX(34), fill=WHITE); c.text((36, 86), "save chance", font=PX(34), fill=WHITE)
        c.text((36, 140), "+20%", font=PX(110), fill=GREEN)
        put(im, card, cx - 280, 340, "label:fifa" if k > 0.99 else "fx:moving")
        source(im, "FIFA Training Centre, Women's World Cup 2023 analysis", x=SAFE[0], y=846)
    illus(im); return im

def _brake_vs(at, kind, Wd=960, set_on_brake=True):
    """Half a split screen: a striker (grey brakes / Cunha doesn't) and the keeper, side-on from the pitch."""
    x0, z0 = -14.5, -1.0
    if kind == "grey": S = grey_brake(min(at, 1.3), x0, z0); kitn = "ghost"
    else: S = striker("cunha", min(at, TC + 0.25), x0, z0); kitn = "cunha"
    t_set = 0.8 if kind == "grey" else 99
    K = skeleton7(mix7(K_SET, K_SET, 0), (GX - 0.9, -0.3), yaw=180) if at > t_set else keeper_shuffle(at, 1e9, 0, z0=-0.3)
    cam = cam16([-7.5, 1.4, 8.0], [-7.5, 0.8, -0.6], foc=780, cy=560, Wd=Wd)
    b = ball_at("cunha", min(at, TC + 0.25), x0, z0, TARGET_FAR, 1.0) if kind == "cunha" else None
    im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (S, KITS[kitn], kitn)], [(b, None)] if b is not None else [], size=(Wd, H))
    return im, cam, S, K, at > t_set
def s13(u, D, w):
    """And that braking step is the keeper's cue to get set."""
    at = min(1.25, 0.3 + max(0, u + 0.2) * 0.4)
    im, cam, S, K, is_set = _brake_vs(at, "grey", Wd=W)
    d = ImageDraw.Draw(im)
    if at > 0.72:
        a = cam.p(S["ankL"]); b = cam.p(K["head"]); drawn_line(d, [(a[0], a[1] + 10), ((a[0] + b[0]) / 2, a[1] - 160), (b[0], b[1] - 60)], sstep(0.72, 0.95, at), col=YEL, w=8)
        stamp(im, "BRAKE", at - 0.72, a[0], a[1] + 70, size=40, bg=RED, name="brake")
    if is_set: stamp(im, "SET", at - 0.8, cam.p(K["head"])[0], 250, size=56, bg=GREEN, fg=INK, name="set")
    if u > w("cue") - 0.1: label(im, "the cue", W / 2 - 40, 300, size=44, fg=YEL, name="cue")
    illus(im); return im

def s14(u, D, w):
    """Cunha doesn't give him the cue. Full sprint, no brake. The keeper's still moving when the ball's gone. (split)"""
    at = min(1.35, 0.3 + max(0, u + 0.2) * 0.3)
    A, ca, SA, KA, setA = _brake_vs(at, "grey"); B, cb, SB, KB, setB = _brake_vs(at, "cunha")
    im = Image.new("RGBA", (W, H)); im.paste(A, (0, 0)); im.paste(B, (960, 0))
    d = ImageDraw.Draw(im); d.rectangle([956, 0, 964, H], fill=WHITE)
    label(im, "Most strikers: brake", 480, 200, size=38, bg=(30, 36, 50), name="lt")
    label(im, "Cunha: no brake", 1440, 200, size=38, bg=UTD, name="rt")
    if setA: stamp(im, "SET", at - 0.8, ca.p(KA["head"])[0], 300, size=46, bg=GREEN, fg=INK, name="setA")
    if at > TC - 0.02:
        kh = cb.p(KB["head"]); stamp(im, "NOT SET", at - TC + 0.02, min(1700, 960 + kh[0]), 300, size=46, bg=RED, name="notset")
    tl = w("still") - 0.1
    if u > tl: stamp(im, "keeper still moving", u - tl, 1440, 770, size=36, bg=YEL, fg=INK, name="moving")
    illus(im); return im

def _r1_why(u, Wd=W, cx_off=0):
    """From behind the keeper: the ball leaves the boot while his feet are still off the grass (build7 _r1_why)."""
    x0, z0 = -17.0, -5.0; tgt = (GX + 0.3, 0.5, 2.9)
    at = TC - 0.38 + 0.38 * min(1, max(0, u) / 0.5) if u < 2.2 else TC + (u - 2.2) * 0.5
    J = striker("cunha", at, x0, z0); K = keeper_shuffle(at, TC + 0.32, tgt[2])
    b = ball_at("cunha", at, x0, z0, tgt, 1.6, fly=0.7); tr = trail("cunha", at, x0, z0, tgt, 1.6, fly=0.7)
    cam = cam16([-12.6, 1.7, -9.6], [-3.4, 0.6, -0.4], foc=1100 if Wd == W else 900, cy=560, Wd=Wd)
    im = scene3d(cam, [(J, KITS["cunha"], "cunha"), (K, KITS["keeper"], "keeper")], [(b, tr)], size=(Wd, H))
    d = ImageDraw.Draw(im)
    if u > 0.45:
        ga = cam.p([K["ankL"][0], 0, K["ankL"][2]]); gb = cam.p([K["ankR"][0], 0, K["ankR"][2]]); cx = (ga[0] + gb[0]) / 2; gy = max(ga[1], gb[1])
        d.ellipse([cx - 130, gy - 36, cx + 130, gy + 36], outline=YEL, width=8)
        for a_, g_ in ((cam.p(K["ankL"]), ga), (cam.p(K["ankR"]), gb)):
            if g_[1] - a_[1] > 10: arrow(d, (a_[0], a_[1] + 6), (g_[0], g_[1] - 4), col=YEL, w=6, head=16)
        stamp(im, "feet off the grass", u - 0.45, min(Wd - 220, max(220, cx)), min(820, gy + 80), size=34, bg=YEL, fg=INK, name="offgrass")
    return im
def s15(u, D, w):        # CAM 3 split: this is the right half's picture (and the whole frame under the wipes)
    im = _r1_why(u); illus(im); return im

def s16(u, D, w):
    """But if you don't brake, all that speed has to go somewhere. So where does it go? Slow motion, a momentum arrow."""
    at = 0.55 + max(0, u + 0.15) * (TC + 0.18 - 0.55) / max(1.0, w("where") + 0.3)
    at = min(at, TC + 0.18)
    J0 = striker("cunha", 0.9, C_X0, C_Z0); cam = side_cam(J0, dist=5.6, h=1.1, ahead=0.9, foc=1250, cy=520)
    J = striker("cunha", at, C_X0, C_Z0); b = ball_at("cunha", at, C_X0, C_Z0, (GX + 0.3, 0.55, -3.0), -0.6)
    im = scene3d(cam, [(J, KITS["cunha"], "cunha")], [(b, trail("cunha", at, C_X0, C_Z0, (GX + 0.3, 0.55, -3.0), -0.6))]); d = ImageDraw.Draw(im)
    pc = cam.p(J["chest"]); L = 120 + 900 * sstep(-0.1, w("somewhere") + 0.3, u)
    tip = (min(SAFE[2] - 60, pc[0] + L), pc[1]); arrow(d, (pc[0] + 20, pc[1]), tip, col=WHITE, w=18, head=48)
    label(im, "ALL THAT SPEED", pc[0] + 260, pc[1] - 70, size=42, name="speed")
    tw = w("where", 1) - 0.1 if u > w("so") else 99
    if u > tw: stamp(im, "?", u - tw, tip[0] - 40, tip[1] + 90, size=70, bg=YEL, fg=INK, name="q")
    label(im, "slow motion", 270, 230, size=30, fg=(200, 208, 220), name="slowmo")
    illus(im); return im

# ================================================================== CHAPTER 3: THE PLANT
def s17(u, D, w):
    """Into his standing foot. That's the second clue.  Low and close on the standing foot at the strike."""
    at = min(TC + 0.02, TC - 0.25 + max(0, u + 0.2) * 0.3)
    J = striker("cunha", at, C_X0, C_Z0); f = J["ankL"]
    cam = cam16([f[0] + 0.3, 0.8, f[2] + 4.4], [f[0] + 0.3, 0.6, f[2]], foc=1150, cy=560)
    b = ball_at("cunha", at, C_X0, C_Z0, TARGET_FAR, 2.2)
    im = scene3d(cam, [(J, KITS["cunha"], "cunha")], [(b, None)]); d = ImageDraw.Draw(im)
    pc = cam.p(J["chest"]); pf = cam.p([f[0], 0.02, f[2]]); k = sstep(0, 0.6, u + 0.1)
    arrow(d, (pc[0] - 150, pc[1] - 40), (pc[0] - 150 + (pf[0] - 30 - pc[0] + 150) * k, pc[1] - 40 + (pf[1] - 40 - pc[1] + 40) * k), col=WHITE, w=16, head=44)
    if k > 0.95:
        d.ellipse([pf[0] - 110, pf[1] - 30, pf[0] + 110, pf[1] + 30], outline=YEL, width=8); label(im, "standing foot", pf[0] - 330, pf[1] - 10, size=40, fg=YEL, name="sf")
    tc = w("second") - 0.1
    if u > tc: stamp(im, "CLUE 2", u - tc, 1500, 250, size=56, bg=YEL, fg=INK, rot=3, name="clue2")
    illus(im); return im

def s18(u, D, w):
    """Watch from behind. Plants wide, leans away, hips open, wraps it into the far corner. (build7 S_plant, 16:9)"""
    t_plant = w("plants") - 0.1; t_lean = w("leans") - 0.1; t_hips = w("hips") - 0.1; t_wrap = w("wrap") - 0.1
    x0, z0 = C_X0, C_Z0
    if u < t_lean: at = 0.9 + (1.02 - 0.9) * eout(max(0, u + 0.2) / max(0.4, t_lean))
    elif u < t_wrap: at = 1.02 + (1.12 - 1.02) * sstep(0, 1, (u - t_lean) / 0.8)
    else: at = 1.12 + (TC + 0.66 - 1.12) * min(1, (u - t_wrap) / 1.8)
    J = striker("cunha", at, x0, z0); b = ball_at("cunha", at, x0, z0, TARGET_FAR, 2.2)
    tr = trail("cunha", at, x0, z0, TARGET_FAR, 2.2, n=14, dt=0.03) if at < TC + 0.75 else None
    p0 = striker("cunha", TC, x0, z0)["pelvis"]
    cam = cam16([p0[0] - 5.9, 2.0, p0[2] - 0.6], [p0[0] + 6.5, 0.4, p0[2] + 2.4], foc=1150, cy=440)
    K = keeper_at(at, TARGET_FAR[2], TC + 0.32)
    im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (J, KITS["cunha"], "cunha")], [(b, tr)]); d = ImageDraw.Draw(im)
    pb = cam.p(contact_spot("cunha", x0, z0)); ga = cam.p([J["ankL"][0], 0, J["ankL"][2]])
    if u > t_plant and u < t_wrap + 0.4:
        d.line([ga[:2], (pb[0], pb[1] + 10)], fill=WHITE, width=7); label(im, "wide plant", ga[0] - 170, ga[1] + 40, size=38, name="wide")
    if u > t_lean and u < t_wrap + 0.4:
        top = cam.p(J["head"]); bot = cam.p(J["pelvis"])
        d.line([bot[:2], (bot[0], bot[1] - 300)], fill=(220, 228, 236), width=5)
        d.line([bot[:2], (bot[0] + (top[0] - bot[0]) * 1.3, bot[1] + (top[1] - bot[1]) * 1.3)], fill=GREEN, width=9)
        label(im, "leans away", bot[0] - 300, bot[1] - 200, size=38, fg=GREEN, name="lean")
    if u > t_hips and u < t_wrap + 0.4:
        h = cam.p(J["pelvis"]); d.arc([h[0] - 120, h[1] - 60, h[0] + 120, h[1] + 60], 200, 340, fill=YEL, width=8)
        label(im, "hips open", h[0] + 220, h[1] + 60, size=36, fg=YEL, name="hips")
    if u > t_wrap and at > TC + 0.25:
        fc = cam.p(TARGET_FAR); r = 46 + 10 * math.sin(u * 9)
        d.ellipse([fc[0] - r, fc[1] - r, fc[0] + r, fc[1] + r], outline=YEL, width=7); label(im, "far corner", fc[0], fc[1] - 100, size=40, fg=YEL, name="corner")
    illus(im); return im

def s19(u, D, w):
    """1,000+ Premier League goals: 44 % of the ones from outside the box were curlers. (a donut that fills)"""
    im = dark_bg(); d = ImageDraw.Draw(im)
    t0 = w("forty") - 0.2; k = eout((u - t0) / 0.9) if u > t0 else 0.0
    cx, cy, R = 620, 520, 250
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(40, 48, 64));
    if k > 0: d.pieslice([cx - R, cy - R, cx + R, cy + R], -90, -90 + 360 * 0.44 * k, fill=GREEN)
    d.ellipse([cx - R * 0.58, cy - R * 0.58, cx + R * 0.58, cy + R * 0.58], fill=(12, 18, 28))
    num = f"{int(round(44 * k))}%"; f = PX(96); tw = d.textlength(num, font=f); d.text((cx - tw / 2, cy - 70), num, font=f, fill=WHITE)
    reg("label:donut", (cx - R, cy - R, cx + R, cy + R))
    tt = w("study") - 0.1
    if u > tt:
        label(im, "Goals from outside the box", 1320, 330, size=44, name="t1")
        label(im, "Premier League 2021/22", 1320, 390, size=32, fg=(190, 198, 210), name="t2")
    if k > 0.6: stamp(im, "were CURLERS", (u - t0 - 0.6), 1320, 520, size=58, bg=GREEN, fg=INK, rot=-2, name="curl")
    if u > tt + 0.3: label(im, "1,000+ goals studied", 1320, 640, size=34, bg=(30, 36, 50), name="n")
    source(im, "David Grey, Friends of Football NZ (self-published)", x=SAFE[0]); return im

def _contact(at=TC + 0.01, foc=1250, cy=520, ahead=0.0):
    x0, z0 = C_X0, C_Z0; J = striker("cunha", at, x0, z0); p0 = striker("cunha", TC, x0, z0)["pelvis"]
    cam = cam16([p0[0] - 4.8 + ahead, 1.7, p0[2] + 0.2], [p0[0] + 6.0 + ahead, 0.5, p0[2] + 0.7], foc=foc, cy=cy)
    b = ball_at("cunha", max(at, TC + 0.4), x0, z0, TARGET_FAR, 2.2)
    return J, cam, b
def s20(u, D, w):
    """But look where his weight is now. Outside his standing foot. Leaning away. At full speed. (dotted weight line)"""
    J, cam, b = _contact(); K = keeper_at(TC + 0.5, TARGET_FAR[2], TC + 0.32)
    im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (J, KITS["cunha"], "cunha")], [(b, None)]); d = ImageDraw.Draw(im)
    tw_ = w("weight") - 0.1
    if u > tw_:
        com = (J["pelvis"] + J["chest"]) / 2; c2 = cam.p(com); g2 = cam.p([com[0], 0, com[2]])
        q = sstep(0, 0.45, u - tw_); end = (c2[0] + (g2[0] - c2[0]) * q, c2[1] + (g2[1] - c2[1]) * q)
        d.ellipse([c2[0] - 16, c2[1] - 16, c2[0] + 16, c2[1] + 16], fill=YEL, outline=DARK, width=4); dotted(d, c2[:2], end)
        if q > 0.95:
            d.ellipse([g2[0] - 18, g2[1] - 10, g2[0] + 18, g2[1] + 10], fill=YEL, outline=DARK, width=3)
            fl = cam.p([J["ankL"][0], 0, J["ankL"][2]]); d.ellipse([fl[0] - 30, fl[1] - 12, fl[0] + 30, fl[1] + 12], outline=WHITE, width=5)
            label(im, "foot", fl[0] + 90, fl[1] + 46, size=34, name="foot"); label(im, "weight", g2[0] - 130, g2[1] + 46, size=34, fg=YEL, name="weightlab")
    to = w("outside") - 0.1
    if u > to: stamp(im, "weight OUTSIDE the foot", u - to, 470, 230, size=44, bg=YEL, fg=INK, name="outside")
    tf = w("full") - 0.1
    if u > tf: stamp(im, "+ FULL SPEED", u - tf, 380, 330, size=40, bg=RED, name="full")
    illus(im); return im

def s21(u, D, w):
    """Once the ball's gone, nothing's holding him up. So down he goes. (slip in 3D; the face takes 'So down he goes')"""
    tg = w("gone") - 0.1; at = TC + 0.01 + max(0, u - tg) * 0.6 if u > tg else TC + 0.01
    at = min(at, TC + 0.9)
    J, cam, b = _contact(at)
    b = ball_at("cunha", TC + 0.62, C_X0, C_Z0, TARGET_FAR, 2.2)
    im = scene3d(cam, [(J, KITS["cunha"], "cunha")], [(b, None)]); d = ImageDraw.Draw(im)
    if at > TC + 0.1:
        pf = cam.p(J["ankL"]); k = min(1, (at - TC) / 0.3)
        for i in range(3): d.line([(pf[0] + 40 + 50 * i, pf[1] + 10 + 10 * i), (pf[0] + 40 + 50 * i + 90 * k, pf[1] + 10 + 10 * i)], fill=WHITE, width=6)
    if at > TC + 0.4: stamp(im, "SLIP!", (at - TC - 0.4) / 0.5, 1380, 260, size=96, bg=RED, rot=-5, name="slip")
    tn = w("nothing") - 0.1
    if u > tn and at < TC + 0.4: label(im, "nothing holding him up", 1380, 270, size=40, fg=YEL, name="nothing")
    illus(im); return im

def s22(u, D, w):
    """Arsenal 2-3 Man United, Jan 2026: worth 0.04, bent round Gabriel into the bottom corner. (top-down, illustrative)"""
    im = blank().convert("RGBA"); d = ImageDraw.Draw(im)
    S = 19; GXp = 1620; CY = 520
    def P(dep, lat): return (GXp - dep * S, CY + lat * S)   # dep: metres out from the goal line; lat: across
    for i in range(14): d.rectangle([GXp - (i + 1) * 70, 160, GXp - i * 70, 880], fill=(44, 132, 62) if i % 2 else (50, 144, 68))
    Lc = (236, 244, 236); d.line([P(0, -19), P(0, 19)], fill=Lc, width=5)
    for hw, dp in ((20.16, 16.5), (9.16, 5.5)): d.line([P(0, -hw), P(dp, -hw), P(dp, hw), P(0, hw)], fill=Lc, width=5)
    sp = P(11, 0); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=Lc)
    r = 9.15 * S; d.arc([sp[0] - r, sp[1] - r, sp[0] + r, sp[1] + r], 127, 233, fill=Lc, width=5)
    g0, g1 = P(0, -3.66), P(-1.6, 3.66); d.rectangle([g0[0], g0[1], g1[0], g1[1]], outline=WHITE, width=7)
    shooter, gab, ctrl, corner = np.array(P(23, 6)), np.array(P(19.5, 3.8)), np.array(P(10, -8)), np.array(P(0.3, -3.1))
    tb = w("bent") - 0.2; k = ease((u - tb) / 1.0) if u > tb else (1.0 if u > D - 0.01 else 0.0)
    pts = [tuple((1 - s) ** 2 * shooter + 2 * (1 - s) * s * ctrl + s * s * corner) for s in np.linspace(0, k, 51)]
    if k > 0.02: d.line(pts, fill=DARK, width=18); d.line(pts, fill=WHITE, width=10); q = pts[-1]; d.ellipse([q[0] - 14, q[1] - 14, q[0] + 14, q[1] + 14], fill=WHITE, outline=DARK, width=4)
    for (x, y), col, lab, dy in ((shooter, UTD, "Cunha", 56), (gab, (240, 240, 240), "Gabriel", -58), (np.array(P(1.0, 0.8)), (40, 200, 120), "Raya", 58)):
        d.ellipse([x - 28, y - 28, x + 28, y + 28], fill=col, outline=DARK, width=6)
        f = PX(34); tw = d.textlength(lab, font=f); d.text((x - tw / 2, y + dy - 22), lab, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK)
        reg("label:" + lab, (x - tw / 2, y + dy - 14, x + tw / 2, y + dy + 26))
    label(im, "Arsenal 2-3 Man United", 560, 260, size=50, name="title"); label(im, "25 Jan 2026 · Cunha's 87th-minute winner", 560, 320, size=30, fg=(220, 226, 236), name="sub")
    tx = w("worth") + 0.35
    if u > tx: stamp(im, "0.04 xG", u - tx, 560, 520, size=72, bg=(30, 150, 70), name="xg")
    t4 = w("four") - 0.1
    if u > t4: label(im, "4 goals in every 100 shots like it", 560, 640, size=36, bg=DARK, name="4in100")
    illus(im); source(im, "positions are an illustration", x=SAFE[0]); return im

def s23(u, D, w):
    """Afterwards he said the shot had to be perfect. And that it's the one he likes to do the most. (quote card)"""
    im = dark_bg(); L = cut("cunha", 640); k = eout((u + 0.2) / 0.4); put(im, L, 160 - (1 - k) * 500, 880 - L.height, "body:cunha_photo")
    d = ImageDraw.Draw(im); x = 820
    d.text((x - 20, 150), "“", font=PX(200), fill=GREEN); reg("label:qmark", (x - 20, 190, x + 80, 300))
    lines = [("The shot had to be perfect ...", w("perfect") - 0.6), ("that shot is the one", w("one") - 0.4), ("I like to do the most.", w("one") - 0.1)]
    for i, (t, t0) in enumerate(lines):
        a = sstep(0, 0.3, u - t0)
        if a <= 0: continue
        f = PX(56); y = 330 + i * 92; d.text((x + (1 - a) * 40, y), t, font=f, fill=WHITE if a > 0.99 else (200, 200, 200)); reg(f"label:q{i}", (x, y + 10, x + d.textlength(t, font=f), y + 76))
    if u > w("most") - 0.2: d.rectangle([x, 330 + 2 * 92 + 80, x + 560 * sstep(0, 0.3, u - w("most") + 0.2), 330 + 2 * 92 + 90], fill=GREEN)
    label(im, "Matheus Cunha, ESPN Brasil (translated)", x + 380, 690, size=28, fg=(190, 198, 210), name="src"); return im

def s24(u, D, w):        # CAM 4 sits on top
    J, cam, b = _contact(TC + 0.9); return tint(scene3d(cam, [(J, KITS["cunha"], "cunha")], [(b, None)]), 0.5, 0.8)

def s25(u, D, w):
    """So is this just a Cunha thing?  Real Cunha and a '?' (v2: no early peek of the silhouette, the reveal waits for "Kylian")."""
    im = pitch_real(); L = cut("cunha", 560); put(im, L, 640 - L.width / 2, 860 - L.height, "body:cunha_photo")
    tq = w("thing") - 0.2
    if u > tq: stamp(im, "just a Cunha thing?", u - tq, 640, 230, size=48, bg=YEL, fg=INK, rot=-3, name="thing")
    return im

# ================================================================== CHAPTER 4: MBAPPÉ (the short's tease -> reveal, build7 S_tease/_reveal)
def reveal_at(D): return D            # kept for old callers: the reveal now lands in p27, on "Kylian"
def mb_pair(u_in, ru=None):
    """Cunha left, the black "?" silhouette right (slides in over u_in 0..0.4). ru = seconds since "Kylian" (None = not yet):
    build7's _reveal: the "?" pops off up and fades, the silhouette fills with the real Mbappé from the feet up (0.2 s),
    two ripple rings, a white flash, then the KYLIAN MBAPPÉ stamp."""
    im = pitch_real(); C = cut("cunha", 560); put(im, C, 560 - C.width / 2, 860 - C.height, "body:cunha_photo")
    S = cut("sil", 560); R = cut("mbappe", 560); k = eout((u_in + 0.2) / 0.4); mx = 1340 - S.width / 2 + (1 - k) * 800; my = 860 - S.height
    ccx, ccy = mx + S.width / 2, my + S.height * 0.42
    f = eout(ru / 0.2) if ru is not None and ru > 0 else 0.0
    put(im, S if f < 1 else R, mx, my, "body:mbappe")
    if 0 < f < 1:
        m = Image.new("L", R.size, 0); ImageDraw.Draw(m).rectangle([0, int(R.height * (1 - f)), R.width, R.height], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(18)); Rm = R.copy(); Rm.putalpha(Image.fromarray(np.minimum(np.array(R.getchannel("A")), np.array(m)))); im.alpha_composite(Rm, (int(mx), int(my)))
    qx, qy, qL = fit_q(S, margin=8, top=int(560 * 0.4))
    if ru is None or ru < 0.3:                              # the "?" (pops off on the reveal: up, bigger, fading)
        kk = max(0.0, ru or 0.0) / 0.3; a = 1 - kk if ru is not None and ru > 0 else 1.0
        if a > 0.02:
            L = qL.resize((int(qL.width * (1 + 0.6 * kk)), int(qL.height * (1 + 0.6 * kk))), Image.LANCZOS)
            if a < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * a)))
            im.alpha_composite(L, (int(mx + qx + qL.width / 2 - L.width / 2), int(my + qy + qL.height / 2 - L.height / 2 - 260 * eout(kk))))
    if ru is not None and 0 <= ru < 0.45:                   # ripple rings out from his chest
        d = ImageDraw.Draw(im, "RGBA")
        for j in range(2):
            v = (ru - 0.08 * j) / 0.37
            if 0 < v < 1: r = 60 + 700 * eout(v); d.ellipse([ccx - r, ccy - r, ccx + r, ccy + r], outline=(255, 255, 255, int(230 * (1 - v))), width=int(16 * (1 - v)) + 2)
    if ru is not None and 0 <= ru < 0.22:                   # white flash
        im.alpha_composite(Image.new("RGBA", (W, H), (255, 255, 255, int(235 * (1 - ru / 0.22) ** 1.5))))
    if ru is not None and ru >= 0.1: stamp(im, "KYLIAN MBAPPÉ", ru - 0.1, 1340, 220, size=66, bg=GREEN, rot=-3, name="revealname")
    return im
def s26(u, D, w):
    """Turns out, one of the best players in the world does it too.  The '?' silhouette slides in and holds (no reveal yet)."""
    im = mb_pair(u)
    tb = w("best") - 0.1
    if u > tb: stamp(im, "one of the best in the world?", u - tb, 640, 230, size=44, bg=YEL, fg=INK, rot=-3, name="best")
    return im

MX0, MZ0 = -22.0, -6.0
def _mb_side(at, foc=1300, cy=540, Wd=W, dist=5.0):
    M = striker("mbappe", at, MX0, MZ0); J0 = striker("mbappe", TC, MX0, MZ0)
    tx = min(M["pelvis"][0] + 0.6, J0["pelvis"][0] + 0.4)                 # the camera runs with him, then settles on the strike
    cam = cam16([tx, 1.0, MZ0 + dist], [tx, 0.8, MZ0], foc=foc, cy=cy, Wd=Wd)
    b = ball_at("mbappe", at, MX0, MZ0, TARGET_FAR, 2.2)
    return M, cam, b
def s27_3d(u, D, w):
    """World Cup, France 3-1 Senegal, ~30 yards. Freeze: standing leg bent, shooting leg fully stretched."""
    tf = w("freeze") - 0.1
    at = min(TC, 0.4 + max(0, u + 0.2) * (TC - 0.4) / max(0.5, tf + 0.2)) if u < tf else TC
    M, cam, b = _mb_side(at)
    im = scene3d(cam, [(M, KITS["mbappe"], "mbappe")], [(b, None)])
    if u >= tf: im = zoom(tint(im, 0.9, 1.0), 1 + 0.05 * sstep(0, 2.0, u - tf), *cam.p(M["pelvis"])[:2])
    d = ImageDraw.Draw(im)
    label(im, "France 3-1 Senegal · World Cup · 16 Jun 2026", 560, 210, size=32, bg=(30, 46, 108), name="tag")
    if u >= tf: stamp(im, "FREEZE", u - tf, 1500, 220, size=44, bg=WHITE, fg=INK, rot=2, name="freeze")
    zf = 1 + 0.05 * sstep(0, 2.0, u - tf) if u >= tf else 1.0
    def P(j): p = cam.p(M[j]); c = cam.p(M["pelvis"]); return (c[0] + (p[0] - c[0]) * zf, c[1] + (p[1] - c[1]) * zf)
    t1 = w("standing") - 0.1; t2 = w("shooting") - 0.1; tw_ = w("wrong") - 0.1
    if u > tw_ and u < t1: stamp(im, "looks wrong", u - tw_, 1500, 330, size=40, bg=RED, name="wrong")
    if u > t1:
        drawn_line(d, [P("hipL"), P("kneeL"), P("ankL")], sstep(0, 0.4, u - t1), col=YEL, w=10)
        a = P("kneeL"); label(im, "standing leg: bent", a[0] - 330, a[1] + 40, size=36, fg=YEL, name="bent")
    if u > t2:
        drawn_line(d, [P("hipR"), P("kneeR"), P("ankR"), P("toeR")], sstep(0, 0.4, u - t2), col=GREEN, w=10)
        a = P("toeR"); label(im, "shooting leg: straight", min(SAFE[2] - 230, a[0] + 220), a[1] - 70, size=36, fg=GREEN, name="straight")
    illus(im); return im

REV_HOLD, REV_TR = 1.0, 0.4             # build7: the revealed photo holds ~1 s over "Kylian Mbappé", then a ball wipe
TRANSFN = None                           # set by build_long: TRANSFN(kind, A, B, p) = the short's transitions
MB_STILL = dict(fn="mb_AOO2HQSW3BHTFN57FSE5IKRSVM.jpg", focus=(0.5, 0.55), tag="France 3-1 Senegal · World Cup · 16 Jun 2026", credit="Photo: AP")
def kylian_at(w): return max(0.6, w("kylian") - 0.05)
def s27(u, D, w):
    """p27: the tease layout; on "Kylian" the short's reveal; a ball wipe into the real match photo; a flip into the 3D
    run-up, which lands on the freeze."""
    tk = kylian_at(w); a0 = tk + REV_HOLD; tf = w("freeze") - 0.1; a1 = max(a0 + REV_TR + 1.2, tf - 1.1)
    def ph(x): return photo(MB_STILL["fn"], x - a0, a1 - a0, MB_STILL["tag"], MB_STILL["credit"], MB_STILL["focus"])
    if u < a0: return mb_pair(9.0, (u - tk) if u >= tk else None)
    if TRANSFN is None: return s27_3d(u, D, w)
    if u < a0 + REV_TR:
        A = mb_pair(9.0, a0 - tk); Bm = ph(u); BOX.clear(); return TRANSFN("ball", A, Bm, (u - a0) / REV_TR)
    if u < a1 - 0.25: return ph(u)
    if u < a1 + 0.25:
        A = ph(min(u, a1 - 0.25)); Bm = s27_3d(u, D, w); BOX.clear(); return TRANSFN("flip", A, Bm, (u - a1 + 0.25) / 0.5)
    return s27_3d(u, D, w)

def s28(u, D, w):
    """The bit of his foot touching the grass: about the size of your palm. 'For most players the standing leg would collapse.'"""
    M = striker("mbappe", TC, MX0, MZ0); f = M["toeL"] * 0.5 + M["ankL"] * 0.5
    cam = cam16([f[0] + 0.3, 0.55, f[2] + 2.3], [f[0] + 0.3, 0.35, f[2]], foc=1200, cy=420)
    im = scene3d(cam, [(M, KITS["mbappe"], "mbappe")]); d = ImageDraw.Draw(im, "RGBA")
    BOX.pop("head:mbappe", None); BOX.pop("body:mbappe", None)          # a close-up on the foot: cropping him is the point
    tp = w("palm") - 0.3; g = cam.p([f[0], 0.0, f[2]])
    if u > tp:
        k = eout((u - tp) / 0.4)
        for r, a in ((95, 60), (70, 110), (48, 200)): d.ellipse([g[0] - r * k, g[1] - r * 0.32 * k, g[0] + r * k, g[1] + r * 0.32 * k], fill=(255, 214, 40, a))
        if k > 0.9:                         # a palm for scale, drawn beside it
            hx, hy = g[0] + 360, g[1] - 60
            d.rounded_rectangle([hx - 60, hy - 50, hx + 60, hy + 70], radius=40, outline=WHITE, width=7)
            for i, (dx, ln) in enumerate(((-45, 80), (-15, 100), (15, 105), (45, 90))): d.rounded_rectangle([hx + dx - 13, hy - 50 - ln, hx + dx + 13, hy - 40], radius=13, outline=WHITE, width=6)
            d.rounded_rectangle([hx - 120, hy - 10, hx - 50, hy + 22], radius=16, outline=WHITE, width=6)
            label(im, "= your palm", hx + 190, hy + 10, size=40, name="palm"); reg("label:hand", (hx - 125, hy - 160, hx + 65, hy + 75))
    tq = w("collapse") - 0.9
    if u > tq:
        k = eout((u - tq) / 0.4); card = Image.new("RGBA", (880, 220), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
        c.rounded_rectangle([0, 0, 879, 219], radius=22, fill=(18, 26, 40), outline=WHITE, width=5)
        c.text((30, 26), "“For most players the standing", font=PX(40), fill=WHITE); c.text((30, 82), "leg is going to collapse.”", font=PX(40), fill=WHITE)
        c.text((30, 152), "Tristan Baker, strength coach", font=PX(26), fill=(190, 198, 210))
        put(im, card, 560 - 440 - (1 - k) * 900, 640, "label:quote" if k > 0.99 else "fx:moving")
    label(im, "contact with the grass", 560, 220, size=36, bg=(30, 46, 108), name="tag")
    illus(im); return im

def s29(u, D, w):
    """Same lean as Cunha. Same trade. Give up balance, get power and angle. (both frozen + a trade-off meter)"""
    A = scene3d(*(lambda J, c, b: (c, [(J, KITS["cunha"], "cunha")], [(b, None)]))(*_half("cunha")), size=(640, H))
    B = scene3d(*(lambda J, c, b: (c, [(J, KITS["mbappe"], "mbappe")], [(b, None)]))(*_half("mbappe")), size=(640, H))
    im = dark_bg(); im.alpha_composite(A, (0, 0)); im.alpha_composite(B, (1280, 0))
    d = ImageDraw.Draw(im); d.rectangle([636, 0, 644, H], fill=WHITE); d.rectangle([1276, 0, 1284, H], fill=WHITE)
    label(im, "Cunha", 320, 220, size=40, bg=UTD, name="cn"); label(im, "Mbappé", 1600, 220, size=40, bg=(30, 46, 108), name="mn")
    tb, tp, ta = w("balance") - 0.1, w("power") - 0.1, w("angle") - 0.1
    rows = [("BALANCE", 0.85, 0.2, tb, RED), ("POWER", 0.3, 0.9, tp, GREEN), ("ANGLE", 0.3, 0.9, ta, GREEN)]
    for i, (nm, a, b_, t0, col) in enumerate(rows):
        y = 330 + i * 150; k = eout((u - t0) / 0.5) if u > t0 else 0.0; v = a + (b_ - a) * k
        f = PX(34); tw = d.textlength(nm, font=f); d.text((960 - tw / 2, y - 50), nm, font=f, fill=WHITE, stroke_width=4, stroke_fill=DARK)
        d.rounded_rectangle([700, y, 1220, y + 44], radius=22, fill=(30, 38, 54)); d.rounded_rectangle([700, y, 700 + max(44, 520 * v), y + 44], radius=22, fill=col if k > 0 else GREY)
        reg(f"label:meter{i}", (700, y - 50, 1220, y + 44))
    ts = w("same", 1) - 0.1
    if u > w("same") - 0.1: stamp(im, "SAME LEAN", u - w("same") + 0.1, 960, 840 - 40, size=40, bg=YEL, fg=INK, name="lean") if u < ts + 0.6 else stamp(im, "SAME TRADE", u - ts, 960, 800, size=40, bg=YEL, fg=INK, name="trade")
    illus(im); return im
def _half(kind):
    x0, z0 = (C_X0, C_Z0) if kind == "cunha" else (MX0, MZ0)
    J = striker(kind, TC, x0, z0); p = J["pelvis"]
    cam = cam16([p[0] + 0.2, 1.1, p[2] + 4.6], [p[0] + 0.2, 0.85, p[2]], foc=820, cy=520, Wd=640)
    return J, cam, ball_at(kind, TC + 0.15, x0, z0, TARGET_FAR, 2.2)

def s30(u, D, w):
    """The difference: Mbappé lands on his shooting foot and keeps running. Cunha's standing foot slides out. (split, in sync)"""
    t_land = w("lands") - 0.3; t_slide = w("slides") - 0.3
    def at_for(t_mark): return TC - 0.3 + 0.28 * min(1.0, max(0, u + 0.2) / max(0.5, t_mark + 0.2)) if u < t_mark else TC + min(0.9, (u - t_mark) * 0.55)
    am = at_for(t_land); ac = at_for(t_slide)
    M = striker("mbappe", am, MX0, MZ0); C = striker("cunha", ac, C_X0, C_Z0)
    def half(J, z0):
        p = list(striker("mbappe" if J is M else "cunha", TC, MX0 if J is M else C_X0, z0)["pelvis"])
        q = J["pelvis"]              # each camera follows its man (run-up and run-on), so he stays inside his half
        p[0] = 0.5 * p[0] + 0.5 * q[0]; p[2] = 0.5 * p[2] + 0.5 * q[2]
        cam = cam16([p[0] + 0.5, 1.1, p[2] + 5.0], [p[0] + 0.5, 0.8, p[2]], foc=900, cy=540, Wd=960)
        return cam
    cm, cc = half(M, MZ0), half(C, C_Z0)
    A = scene3d(cm, [(M, KITS["mbappe"], "mbappe")], size=(960, H)); B = scene3d(cc, [(C, KITS["cunha"], "cunha")], size=(960, H))
    im = Image.new("RGBA", (W, H)); im.paste(A, (0, 0)); im.paste(B, (960, 0)); d = ImageDraw.Draw(im); d.rectangle([956, 0, 964, H], fill=WHITE)
    label(im, "Mbappé", 480, 200, size=40, bg=(30, 46, 108), name="mn"); label(im, "Cunha", 1440, 200, size=40, bg=UTD, name="cn")
    if am > TC + 0.12:
        g = cm.p([M["ankR"][0], 0, M["ankR"][2]]); d.ellipse([g[0] - 70, g[1] - 22, g[0] + 70, g[1] + 22], outline=GREEN, width=8)
        stamp(im, "lands on his shooting foot", am - TC - 0.12, 480, 790, size=34, bg=GREEN, fg=INK, name="lands")
    if ac > TC + 0.15:
        g = cc.p([C["ankL"][0], 0, C["ankL"][2]]); d.line([(960 + g[0] - 60, g[1] + 20), (960 + g[0] + 120, g[1] + 20)], fill=WHITE, width=6)
        stamp(im, "standing foot slides", ac - TC - 0.15, 1440, 790, size=34, bg=RED, name="slides")
    if am > TC + 0.5: stamp(im, "STAYS UP", am - TC - 0.5, 480, 300, size=48, bg=GREEN, fg=INK, rot=-3, name="ok")
    if ac > TC + 0.6: stamp(im, "DOWN", ac - TC - 0.6, 1440, 300, size=48, bg=RED, rot=3, name="x")
    illus(im); return im

def s31(u, D, w):        # the face (scales) sits on top; this is under the wipes
    im = pitch_real(); C = cut("cunha", 480); R = cut("mbappe", 480)
    put(im, C, 520 - C.width / 2, 860 - C.height, "body:c"); put(im, R, 1400 - R.width / 2, 860 - R.height, "body:m")
    stamp(im, "which one's right?", u + 0.2, W / 2, 230, size=46, bg=YEL, fg=INK, name="q"); return im

# ================================================================== CHAPTER 5: THE PRICE
def s32(u, D, w):
    """Honestly? Both."""
    im = pitch_real(); C = cut("cunha", 520); R = cut("mbappe", 520)
    put(im, C, 560 - C.width / 2, 860 - C.height, "body:c"); put(im, R, 1360 - R.width / 2, 860 - R.height, "body:m")
    tb = w("both") - 0.1
    if u > tb:
        stamp(im, "BOTH", u - tb, W / 2, 300, size=110, bg=GREEN, fg=INK, rot=-4, name="both")
    return im

def s33(u, D, w):
    """The fall is just the bill for the shot. Full speed -> keeper not set. Wide plant + lean -> far corner. Both -> nothing to stand on."""
    im = dark_bg(); d = ImageDraw.Draw(im)
    tb = w("bill") - 0.2
    if u > tb: stamp(im, "THE FALL = THE BILL", u - tb, W / 2, 210, size=54, bg=WHITE, fg=INK, rot=-2, name="bill")
    rows = [("FULL SPEED", "keeper not set", w("shoot") - 0.1, RED), ("WIDE PLANT + LEAN", "far corner", w("plant") - 0.1, YEL),
            ("BOTH AT ONCE", "nothing to stand on", w("both") - 0.1, GREEN)]
    for i, (a, b, t0, col) in enumerate(rows):
        if u < t0: continue
        k = eout((u - t0) / 0.3); y = 330 + i * 160; x = 300 - (1 - k) * 250
        d.rounded_rectangle([x, y, x + 1320, y + 120], radius=20, fill=(18, 26, 40), outline=col, width=6)
        d.text((x + 40, y + 26), a, font=PX(52), fill=col); fw = d.textlength(a, font=PX(52))
        arrow(d, (x + 70 + fw, y + 60), (x + 160 + fw, y + 60), col=WHITE, w=10, head=26)
        d.text((x + 200 + fw, y + 30), b, font=PX(46), fill=WHITE); reg(f"label:row{i}", (x, y, x + 1320, y + 120))
    return im

def s34(u, D, w):
    """Mbappé pays the bill and stays on his feet. Cunha pays it on his backside. But the ball's already in the net. (celebrations)"""
    cx, cz = -6.0, -2.0
    tc = w("cunha") - 0.2
    vm = max(0, u + 0.2); pm = mix7(run_pose(1.0), M_FOLD, ease(vm / 0.5)); pm["pitch"] = -4 - 6 * ease(vm / 0.7)
    M = skeleton7(pm, (cx, cz), yaw=90)
    vc = u - tc
    SURF = dict(C_SURF); SURF.update(Lk=92, Rk=92, Lf=48, Rf=48, pitch=18)
    if vc < 0.6: pc = mix7(C_DOWN, C_DOWN, 0)
    elif vc < 1.0: pc = mix7(C_DOWN, C_CROUCH, ease((vc - 0.6) / 0.4))
    elif vc < 1.4: pc = mix7(C_CROUCH, SURF, ease((vc - 1.0) / 0.4))
    else: s = math.sin((vc - 1.4) * 4.2); pc = mix7(SURF, SURF, 0); pc["roll"] = 8 + 7 * s; pc["pitch"] = 18 + 3 * s
    C = skeleton7(pc, (cx + 2.2, cz - 0.3), yaw=55)
    push = 0.6 * sstep(0, D, u)
    cam = cam16([cx + 1.1, 1.05, cz + 5.8 - push], [cx + 1.1, 0.85, cz], foc=1250, cy=560)
    bnet = np.array([GX + 1.2, 0.12, 0.6])
    im = scene3d(cam, [(C, KITS["cunha"], "cunha"), (M, KITS["mbappe"], "mbappe")], [(bnet, None)])
    tm = w("feet") - 0.2
    if u > tm: label(im, "stays on his feet", cam.p(M["pelvis"])[0], 230, size=38, bg=GREEN, fg=INK, name="m")
    tbk = w("ass") - 0.2
    if u > tbk: label(im, "on his backside", cam.p(C["pelvis"])[0], 300, size=38, bg=RED, name="c")
    tn = w("net") - 0.2
    if u > tn: stamp(im, "BUT IT'S IN", u - tn, 1550, 420, size=44, bg=YEL, fg=INK, rot=4, name="in")
    illus(im); return im

def s35(u, D, w):
    """So yes. Cunha actually slips on purpose."""
    im = pitch_real(); F = cut("floor", 470); k = eout((u + 0.2) / 0.35); put(im, F, W / 2 - F.width / 2, 870 - F.height + (1 - k) * 600, "body:floor")
    tp = w("purpose") - 0.15
    if u > w("actually") - 0.1: label(im, "slips...", W / 2 - 420, 260, size=50, name="slips")
    if u > tp: stamp(im, "ON PURPOSE.", u - tp, W / 2 + 260, 250, size=74, bg=GREEN, fg=INK, rot=-4, name="purpose")
    return im

def s36(u, D, w):        # CAM 5 sits on top
    im = pitch_real(dim=0.6); F = cut("floor", 470); put(im, F, W / 2 - F.width / 2, 870 - F.height, "body:floor"); return im

def s37(u, D, w):
    """If you want the next one, subscribe. We'll try to stay on our feet.  End card."""
    im = pitch_real(); F = cut("floor", 440); put(im, F, 520 - F.width / 2, 760 - F.height, "body:floor"); d = ImageDraw.Draw(im)
    ts = w("subscribe") - 0.2; k = eout((u - ts) / 0.35) if u > ts else 0.0
    if k > 0:
        bx = 520 - (1 - k) * 800; by = 790; t = "SUBSCRIBE"; f = PX(50); tw = d.textlength(t, font=f)
        d.rounded_rectangle([bx - tw / 2 - 50, by - 46, bx + tw / 2 + 50, by + 46], radius=46, fill=(230, 33, 23), outline=WHITE, width=5)
        d.text((bx - tw / 2, by - 36), t, font=f, fill=WHITE); reg("label:sub", (bx - tw / 2 - 50, by - 46, bx + tw / 2 + 50, by + 46))
    k2 = eout((u - 0.2) / 0.5)
    x0, y0 = 1060 + (1 - k2) * 900, 300
    d.rounded_rectangle([x0, y0, x0 + 700, y0 + 394], radius=22, fill=(18, 26, 40), outline=WHITE, width=6)
    d.polygon([(x0 + 320, y0 + 150), (x0 + 320, y0 + 250), (x0 + 400, y0 + 200)], fill=WHITE)
    d.text((x0 + 40, y0 - 64), "NEXT VIDEO", font=PX(40), fill=WHITE, stroke_width=4, stroke_fill=DARK)
    reg("label:next" if k2 > 0.99 else "fx:moving", (x0, y0 - 64, x0 + 700, y0 + 394))
    return im

SCENES = [s00, s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19,
          s20, s21, s22, s23, s24, s25, s26, s27, s28, s29, s30, s31, s32, s33, s34, s35, s36, s37]
