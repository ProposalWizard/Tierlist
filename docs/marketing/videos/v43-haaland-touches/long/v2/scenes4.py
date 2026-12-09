"""v4: scenes3.py + Harry's v3 notes (Frame.io, 9 Dec).
- L02 touch map: a dot lands on the (estimated) heat map for every touch the counter counts, in sync; L33 shows all 24.
- L03: the touches-per-90 number is up and counting from the first frame (no empty left side while he says "And that's normal").
- L03: the red "CHECK BEFORE POSTING" tag is gone (Harry: "remove the check more").
- END: a lit card (darkened stadium), never a black frame."""
import os, random
from PIL import Image, ImageDraw
from scenes3 import *                                                    # noqa: F401,F403
import scenes3 as S3
import scenes2 as S2
globals().update({k: v for k, v in vars(S3).items() if k.startswith('_') and not k.startswith('__')})

# 24 touch spots (metres, City attack right): an ESTIMATE that matches the drawn heat map, not match data
_rng = random.Random(24)
TOUCHES = ([(_rng.uniform(38, 50), _rng.uniform(-11, 11)) for _ in range(13)] + [(_rng.uniform(30, 37), _rng.uniform(-9, 9)) for _ in range(5)]
           + [(0.3, 0.2), (0.6, -0.4)] + [(_rng.uniform(15, 30), _rng.uniform(-16, 16)) for _ in range(4)])
_rng.shuffle(TOUCHES)
def touch_dots(im, cx, cy, pw, n, last_u=9.0):
    """Dots on the touch-map card (touchmap_card's heat map is 1500 px wide, drawn with TD(-52.5, 52.5, 30, 1470, ph/2))."""
    ph = int(pw * 0.66); s = pw / 1500; td = S2.TD(-52.5, 52.5, 30, 1470, 990 / 2); d = ImageDraw.Draw(im)
    for i, (x, y) in enumerate(TOUCHES[:n]):
        px, py = td.p(x, y); X, Y = cx - pw / 2 + px * s, cy - ph / 2 + py * s * (ph / (990 * s))
        r = 11 + (8 * max(0, 1 - last_u / 0.25) if i == n - 1 else 0)
        d.ellipse([X - r - 4, Y - r - 4, X + r + 4, Y + r + 4], fill=INK); d.ellipse([X - r, Y - r, X + r, Y + r], fill=WHITE)
def s_touchmap4(c):
    im = S2.s_touchmap(c)
    t0, t1 = c.w("every"), c.w("Twenty") + 0.2
    if c.u > t0:
        k = sstep(t0, t1, c.u); n = int(REAL_TOUCHES * k)
        if n: touch_dots(im, 700, 590, 1000, n, last_u=c.u - (t0 + (t1 - t0) * (n / REAL_TOUCHES)))
    return im
def s_touchmap_back4(c):
    im = S2.s_touchmap_back(c)
    if c.u > 0.35: touch_dots(im, 880, 515, 980, 24)
    return im

def s_per90_4(c):
    """L03 (v2's s_per90): the number counts from the first frame; no CHECK tag."""
    c = S3._Shift(c, {"averages": 0.0, "twenty": 0.25, "ninety": 0.35})   # label + count from frame 1 (Harry 14.6)
    im = blank(); fig(im, "haaland", "idle", c.T, 1330, 1000, 88, name="haaland")
    k = sstep(c.w("twenty") - 0.2, c.w("ninety") + 0.2, c.u)
    f = PX(230); t = f"{24.2 * k:.1f}"; d = ImageDraw.Draw(im); d.text((560 - tw(t, f) / 2, 250), t, font=f, fill=WHITE, stroke_width=9, stroke_fill=INK)
    reg("label:242", (560 - tw("24.2", f) / 2, 290, 560 + tw("24.2", f) / 2, 480))
    tifo(im, "TOUCHES PER 90 MINUTES", 560, 560, size=40, bg=WHITE, k=pop(c.u - c.w("ninety")), name="p90")
    tifo(im, "3RD-LOWEST IN THE PL", 560, 650, size=44, bg=YEL, k=pop(c.u - c.w("lowest")), rot=-2, name="low")
    if c.u > c.w("goalkeepers") - 0.15:
        u = c.u - c.w("goalkeepers") + 0.15; fig(im, "keeper", "idle", c.T, 1700, 1000, 62 * min(1, eout(u / 0.25)) + 0.01, flip=True, name="keeper")
        stamp(im, "MORE", u - 0.3, 1700, 380, size=50, bg=GREEN, fg=INK, name="more")
    src(im, "Opta via premierleague.com, PL 2025-26 to 15 Oct, min. 300 mins")
    return im

def s_end4(c):
    bg = A.backdrop("stadium_cold"); im = Image.blend(bg, Image.new("RGBA", bg.size, (8, 10, 16, 255)), 0.55)
    tifo(im, "THE HAALAND PARADOX", 460, 220, size=48, bg=WHITE, k=pop(c.u - 0.1), name="e1")
    tifo(im, "KNOWITBALL", 460, 300, size=32, bg=INK, fg=WHITE, k=pop(c.u - 0.25), name="e2", shadow=False)
    return im

SCENES = dict(S3.SCENES)
SCENES.update({"L02": (s_touchmap4, "punch"), "L03": (s_per90_4, "wipe"), "L33": (s_touchmap_back4, "wipe"), "END": (s_end4, "cut")})

# ---------------------------------------------------------------- v4 round 2 (Harry's 20 Frame.io notes)
def s_split4(c):
    """L05-L06 (v2's s_split) without the black right half (Harry 35.3/35.5: "just nothing showing on the right side?").
    Until "But", the right half shows the drawn Bernabeu illustration; the 10 / 0 counters sit clear of the figure."""
    im = Image.new("RGBA", (W, H), NAVY + (255,)); BOX.clear()
    L = S2._half("cold", c.T, c.u, "dejected"); bl = dict(BOX); BOX.clear()
    im.paste(L, (0, 0)); [BOX.__setitem__(k + "L", v) for k, v in bl.items()]
    t6 = c.r("L06", "But"); kR = eout((c.u - t6 + 0.15) / 0.35) if c.u > t6 - 0.15 else 0.0
    st = "/home/user/Tierlist/.recordings/v43/long/stills/madrid.jpg"; Pn = PANEL(c.T) if (PANEL and kR < 1) else None
    if Pn is not None:                                            # Harry: his camera as the right half until the split arrives
        im.paste(Pn, (960, 0)); reg("face:panel", (960, 0, W, H))
    elif kR < 1 and os.path.exists(st):
        P = Image.open(st).convert("RGBA"); s_ = max(960 / P.width, H / P.height); P = P.resize((int(P.width * s_), int(P.height * s_)), Image.LANCZOS)
        P = P.crop(((P.width - 960) // 2, (P.height - H) // 2, (P.width - 960) // 2 + 960, (P.height - H) // 2 + H))
        P = zoomed(P, 1 + 0.05 * min(1, c.u / 8), 480, 540) if P.size == (W, H) else P
        im.paste(P, (960, 0)); d = ImageDraw.Draw(im); f = PX(22); d.text((1890 - tw("ILLUSTRATION", f), 1040), "ILLUSTRATION", font=f, fill=(226, 230, 238), stroke_width=3, stroke_fill=INK)
        tifo(im, "Bernabéu · 11 Mar 2026", 1440, 200, size=30, bg=COLD, fg=WHITE, k=pop(c.u - 0.2), name="madr")
    if kR > 0:
        R = S2._half("warm", c.T, c.u - t6, "celebrate" if c.u > c.r("L06", "scored") - 0.1 else "idle"); br = dict(BOX); BOX.clear()
        im.paste(R, (int(960 + (1 - kR) * 960), 0)); [BOX.__setitem__(k + "R", (v[0] + 960, v[1], v[2] + 960, v[3])) for k, v in br.items()]
    ImageDraw.Draw(im).rectangle([954, 0, 966, H], fill=WHITE)
    tifo(im, "Real Madrid 3-0 Man City · 11 Mar", 480, 200, size=30, bg=COLD, fg=WHITE, k=pop(c.u - 0.1), name="madtag")
    dm = c.w("ten") - 0.1 - 0.3                                       # the card holds on the LEFT half, then fades out as the stats come in
    if 0 < c.u - 0.3 < dm:                                             # (v4.1: it used to slide right and stay stuck at the frame edge)
        Lc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        snapshot(Lc, "madrid.jpg", "Haaland at the Bernabeu, 11 Mar 2026", c.u - 0.3, 1e6, tag="Real Madrid 3-0 Man City · 11 Mar 2026",
                 pos=(470, 560), rot=-3, pw=560, name="snapmad")
        a_ = 1 - sstep(dm - 0.3, dm, c.u - 0.3)
        Lc = Lc.crop((0, 0, 950, H)); 
        if a_ < 1: Lc.putalpha(Lc.getchannel("A").point(lambda v: int(v * a_)))
        im.alpha_composite(Lc, (0, 0))
    if c.u > c.w("ten") - 0.1: counter(im, "TOUCHES", 10, 700, 420, size=120, name="t10")
    if c.u > c.w("no") - 0.1: counter(im, "SHOTS", 0, 700, 660, size=120, col=(255, 130, 130), name="s0")
    if kR >= 1:
        tifo(im, "Barcelona 2-1 Man City · 8 Dec", 1440, 200, size=30, bg=WARM, fg=INK, k=1, name="bartag")
        if c.u > c.r("L06", "barely") - 0.1: counter(im, "TOUCHES", 24, 1690, 350, size=100, name="t24")
        if c.u > c.r("L06", "scored") - 0.1: stamp(im, "1 GOAL", c.u - c.r("L06", "scored"), 1690, 510, size=50, bg=GREEN, fg=INK, name="g1")
        if c.u > c.r("L06", "two") - 0.1: stamp(im, "2 CHANCES MADE", c.u - c.r("L06", "two"), 1690, 600, size=36, bg=YEL, fg=INK, rot=2, name="ch2")
    return im

PANEL = None                                                     # build4 sets this: his camera for the right half of L05
ICON = None                                                      # build4 sets this to its chapter-bar icon(n)
def s_promise(c):
    """L09 (Harry 76.9: "make visuals for this"): the promise. Four chapter cards light up one by one (their bar icons),
    the big 24 counts up, IS MORE THAN ENOUGH lands, and the locked chest flies to its corner for the rest of the video."""
    im = A.backdrop("stadium_warm"); im = Image.blend(im, Image.new("RGBA", im.size, (8, 10, 16, 255)), 0.5)
    fig(im, "haaland", "idle", c.T, 1690, 1010, 80, name="haaland")
    d = ImageDraw.Draw(im)
    for i, w_ in enumerate(("end", "video", "know", "exactly")):
        x = 760 + i * 250; y = 330; u = c.u - c.w(w_) + 0.1; lit = u > 0; k = pop(u) if lit else 1.0
        bw, bh = 200, 170; L = Image.new("RGBA", (bw + 16, bh + 16), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.rounded_rectangle([8, 12, bw + 8, bh + 12], radius=22, fill=(0, 0, 0, 120))
        dl.rounded_rectangle([0, 0, bw, bh], radius=22, fill=(250, 250, 246) if lit else (44, 48, 58), outline=INK, width=6)
        if ICON:
            ic = ICON(i).copy(); ic = ic.resize((ic.width * 2, ic.height * 2), Image.LANCZOS)
            if not lit: a_ = ic.getchannel("A"); ic = Image.new("RGBA", ic.size, (14, 16, 22, 255)); ic.putalpha(a_)
            L.alpha_composite(ic, (int(bw / 2 - ic.width / 2), int(bh / 2 - ic.height / 2 - 12)))
        f = PX(30); t = ("1", "2", "3", "THE ANSWER")[i]; dl.text((bw / 2 - tw(t, f) / 2, bh - 46), t, font=f, fill=INK if lit else (120, 126, 140))
        if k < 1: L = L.resize((max(1, int(L.width * k)), max(1, int(L.height * k))), Image.BILINEAR)
        im.alpha_composite(L, (int(x - L.width / 2), int(y - L.height / 2))); reg(f"label:card{i}", (x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2))
    u = c.u - c.w("twenty") + 0.15
    n = 0 if u <= 0 else min(24, int(24 * min(1, u / 0.6)) + 1); f = PX(230); t = str(n)
    d.text((560 - tw(t, f) / 2, 380), t, font=f, fill=YEL if n == 24 else WHITE, stroke_width=9, stroke_fill=INK); reg("label:p24", (560 - tw("24", f) / 2, 420, 560 + tw("24", f) / 2, 620))
    tifo(im, "TOUCHES", 560, 680, size=48, bg=WHITE, k=1.0, name="ptouch")
    if c.u > c.w("enough") - 0.1: stamp(im, "IS MORE THAN ENOUGH", c.u - c.w("enough"), 600, 790, size=48, bg=GREEN, fg=INK, rot=-2, name="enough")
    fly = sstep(c.dur - 0.55, c.dur - 0.05, c.u); cx, cy, cs = CORNER
    lockbox(im, lerp(1130, cx, fly), lerp(680, cy, fly), s=lerp(1.15, cs, fly), lid=0.0, shake=0.0)
    return im

GREATS4 = [("benzema", "BENZEMA", "PULLS DEFENDERS", "Benzema", 560, 330), ("messi", "MESSI", "HIDES", "Messi", 1360, 330),
           ("ruud", "VAN NISTELROOY", "FINISHES", "Van", 500, 720), ("muller", "THOMAS MÜLLER", "READS SPACE", "Thomas", 1420, 720)]
_PORT = {}
def portrait(who, d=230):
    if who not in _PORT:
        L = Image.new("RGBA", (600, 1000), (0, 0, 0, 0)); fig(L, who, "idle", 0.0, 300, 950, 66, shadow=False)
        _PORT[who] = L.crop((170, 395, 430, 655)).resize((d, d), Image.LANCZOS)
    return _PORT[who]
def s_circle(c):
    """L31 (Harry 234.4: "that circle shot ... Haaland in the middle and greats around him"): Haaland in the middle, the
    four greats in a ring around him as round portraits, dark until he names each one, then lit with what he shares."""
    im = A.backdrop("stadium_warm"); im = Image.blend(im, Image.new("RGBA", im.size, (8, 10, 16, 255)), 0.45)
    glow(im, 960, 560, 330, col=WHITE, a=0.25); fig(im, "haaland", "idle", c.T, 960, 1010, 80, name="haaland")
    d = ImageDraw.Draw(im)
    for who, nm, verb, word, x, y in GREATS4:
        d.line([(960, 560), (x, y)], fill=(255, 255, 255, 60), width=4)
    for who, nm, verb, word, x, y in GREATS4:
        u = c.u - c.w(word) + 0.1; lit = u > 0; R = 125
        P = portrait(who).copy()
        if not lit: a_ = P.getchannel("A"); P = Image.new("RGBA", P.size, (20, 22, 30, 255)); P.putalpha(a_)
        D = Image.new("RGBA", (2 * R + 20, 2 * R + 20), (0, 0, 0, 0)); dd = ImageDraw.Draw(D)
        dd.ellipse([10, 16, 2 * R + 10, 2 * R + 16], fill=(0, 0, 0, 120)); dd.ellipse([0, 0, 2 * R, 2 * R], fill=(250, 214, 80) if lit else (52, 56, 68), outline=INK, width=8)
        m = Image.new("L", (2 * R, 2 * R), 0); ImageDraw.Draw(m).ellipse([10, 10, 2 * R - 10, 2 * R - 10], fill=255)
        PP = Image.new("RGBA", (2 * R, 2 * R), (0, 0, 0, 0)); PP.alpha_composite(P, (R - P.width // 2, 2 * R - P.height - 6)); D.paste(PP, (0, 0), Image.composite(PP, Image.new("RGBA", PP.size), m).getchannel("A"))
        k = 1 + 0.12 * max(0, 1 - u / 0.3) if lit else 1.0
        if k != 1: D = D.resize((int(D.width * k), int(D.height * k)), Image.BILINEAR)
        if lit: glow(im, x, y, 190, col=YEL, a=max(0.0, 0.8 - u))
        im.alpha_composite(D, (int(x - D.width / 2 + 5), int(y - D.height / 2 + 5))); reg("label:p" + who, (x - R, y - R, x + R, y + R))
        if lit:
            tifo(im, nm, x, y + R + 30, size=34, bg=WHITE, k=pop(u), name="n" + who)
            tifo(im, verb, x, y + R + 80, size=30, bg=YEL, k=pop(u - 0.15), rot=-2, name="v" + who)
    return im

ES_SLOTS = [(120, 300, 840, 705), (1080, 300, 1800, 705)]      # two YouTube end-screen video slots (16:9, 720x405)
ES_SUB = (500, 880, 100)                                         # the subscribe-button circle (cx, cy, r)
ES_BUBBLE = (1500, 850, 150)                                     # Harry's bubble on the end screen
def s_endscreen(c):
    """L34 + the last 8 s (Harry 257.5: "this is end screen vibes"): a clean YouTube end screen. Two video slots and the
    subscribe circle left empty (faint guides only); Harry in a bubble; a small CTA. No captions over the slots."""
    bg = A.backdrop("stadium_cold"); im = Image.blend(bg, Image.new("RGBA", bg.size, (8, 10, 16, 255)), 0.7)
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    for (x0, y0, x1, y1) in ES_SLOTS: d.rounded_rectangle([x0, y0, x1, y1], radius=18, fill=(255, 255, 255, 14), outline=(255, 255, 255, 46), width=3)
    x, y, r = ES_SUB; d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 14), outline=(255, 255, 255, 46), width=3)
    a = min(1, c.u / 0.4); L.putalpha(L.getchannel("A").point(lambda v: int(v * a))); im.alpha_composite(L)
    for i, b in enumerate(ES_SLOTS): reg(f"label:slot{i}", b)
    reg("label:sub", (x - r, y - r, x + r, y + r))
    tifo(im, "Who next? Tell me in the comments", 960, 800, size=28, bg=WHITE, k=pop(c.u - c.w("comments")), name="whonext")
    return im

SCENES.update({"L01": (S2.s_hero, "cam"), "L05": (s_split4, "wipe"), "L09": (s_promise, "wipe"), "L24": (S2.s_onetouch_card, "punch"),
               "L31": (s_circle, "wipe"), "L32": (S2.s_boots, "wipe"), "L34": (s_endscreen, "wipe"), "END": "same"})

# ---------------------------------------------------------------- real stills (Harry sources them): v4/realstills/<slot>.jpg + credits.txt
REAL = "/home/user/Tierlist/.recordings/v43/long/v4/realstills/"
SLOT_OF = {"madrid.jpg": "madrid", "doku52.jpg": "doku52", "cherki88.jpg": "cherki88", "derby2022.jpg": "derby2022", "header73.jpg": "header73"}
def _real_credit(slot):
    try:
        for ln in open(REAL + "credits.txt", encoding="utf-8"):
            for sep in (":", "|", "=", "\t", " - "):
                if sep in ln and ln.split(sep, 1)[0].strip().lower() in (slot, slot + ".jpg"): return ln.split(sep, 1)[1].strip()
    except OSError: pass
    return "Still: match highlights"
_K_snap = S2.K.snapshot
import json as _json
def _credit_now(fn):
    try: return _json.load(open("/home/user/Tierlist/.recordings/v43/long/stills/credits.json")).get(fn, "")
    except (OSError, ValueError): return ""
def _snap_real(im, fn, what, u, *a, **k):
    """Harry (v4.2): "either find the image or don't have anything". No photo card at all when the still is missing or its
    credit is "Illustration" / "NONE"; else the real still with its credit."""
    if fn != "heatmap.jpg" and (_credit_now(fn).strip().lower() in ("", "illustration", "none") or not os.path.exists(S2.K.STILLS + fn)): return
    slot = SLOT_OF.get(fn)
    for ext in (".jpg", ".png", ".jpeg", ".webp"):
        if slot and os.path.exists(REAL + slot + ext):
            old_s, old_c = S2.K.STILLS, S2.K.still_credit
            S2.K.STILLS = REAL; S2.K.still_credit = lambda f_, s_=slot: _real_credit(s_)
            try: return _K_snap(im, slot + ext, what, u, *a, **k)
            finally: S2.K.STILLS, S2.K.still_credit = old_s, old_c
    return _K_snap(im, fn, what, u, *a, **k)
S2.K.snapshot = _snap_real

# ---------------------------------------------------------------- v4.4 (Harry: "cut out everything from 7 seconds to 43 seconds")
# L02-L06 are cut. L01 goes straight into L09, and L09 plays over the touch map (his pick, option A). The Madrid v Barcelona
# side by side moves to L29 ("Madrid in March, ten touches"). The touch map is not brought back anywhere else.
import copy as _copy
MAP_T0, MAP_T1 = 0.45, 1.95                                      # the 24 dots pop in over 1.5 s (build4 puts a soft tick on each)
def s_map09(c):
    """L09 over the touch map: the match tag, the estimated heat map (its ESTIMATE label), 24 dots with a 1 -> 24 counter."""
    im = blank()
    tifo(im, "Barcelona 2-1 Man City  ·  UCL  ·  Tue 8 Dec", 960, 190, size=42, bg=WHITE, k=pop(c.u - 0.05), name="match")
    touchmap_card(im, 700, 590, 1000, k=eout((c.u - 0.1) / 0.4), name="map")
    if c.u > MAP_T0:
        k = min(1.0, (c.u - MAP_T0) / (MAP_T1 - MAP_T0)); n = max(1, int(round(REAL_TOUCHES * k)))
        touch_dots(im, 700, 590, 1000, n, last_u=c.u - (MAP_T0 + (MAP_T1 - MAP_T0) * n / REAL_TOUCHES))
        counter(im, "TOUCHES", n, 1550, 470, size=190, col=GREEN if n == 24 else WHITE, name="c24")
        if n == 24: stamp(im, "v BARCELONA · CAMP NOU", c.u - MAP_T1, 1550, 700, size=38, bg=YEL, fg=INK, rot=-2, name="vbar")
    if c.u > c.w("enough") - 0.1: stamp(im, "IS MORE THAN ENOUGH", c.u - c.w("enough"), 1550, 815, size=40, bg=GREEN, fg=INK, rot=2, name="enough")
    src(im, "Touches: FotMob (Goal also has 24)")
    return im

def _wipe(A_, B_, p):
    if p >= 1: return B_
    x = -300 + (W + 600) * eout(p); out = A_.copy(); m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon([(-400, 0), (x, 0), (x - 260, H), (-400, H)], fill=255); out.paste(B_, (0, 0), m)
    ImageDraw.Draw(out).polygon([(x, 0), (x + 60, 0), (x - 200, H), (x - 260, H)], fill=WHITE); return out
def _catch_split(c):
    """Madrid left (10 touches, 0 shots, went missing) with the real Bernabeu photo filling the right half, until "But":
    then Camp Nou slides over the right half (24 touches, 1 goal, nobody counts)."""
    im = Image.new("RGBA", (W, H), NAVY + (255,)); BOX.clear()
    L = S2._half("cold", c.T, c.u, "dejected"); bl = dict(BOX); BOX.clear(); im.paste(L, (0, 0)); [BOX.__setitem__(k + "L", v) for k, v in bl.items()]
    tB = c.w("But") - 0.15; kR = eout((c.u - tB) / 0.35) if c.u > tB else 0.0
    st = S2.K.STILLS + "madrid.jpg"; cr = _credit_now("madrid.jpg")
    if kR < 1 and os.path.exists(st) and cr.strip().lower() not in ("", "illustration", "none"):
        P = Image.open(st).convert("RGBA"); s_ = max(960 / P.width, H / P.height); P = P.resize((int(P.width * s_), int(P.height * s_)), Image.LANCZOS)
        P = P.crop(((P.width - 960) // 2, (P.height - H) // 2, (P.width - 960) // 2 + 960, (P.height - H) // 2 + H))
        im.paste(P, (960, 0)); d = ImageDraw.Draw(im); f = PX(24); d.text((1890 - tw(cr, f), 1036), cr, font=f, fill=WHITE, stroke_width=4, stroke_fill=INK)
        tifo(im, "Bernabéu · 11 Mar 2026", 1440, 200, size=30, bg=COLD, fg=WHITE, k=1, name="madr")
    if kR > 0:
        R = S2._half("warm", c.T, c.u - tB, "celebrate" if c.u > c.w("scores") - 0.1 else "idle"); br = dict(BOX); BOX.clear()
        im.paste(R, (int(960 + (1 - kR) * 960), 0)); [BOX.__setitem__(k + "R", (v[0] + 960, v[1], v[2] + 960, v[3])) for k, v in br.items()]
    ImageDraw.Draw(im).rectangle([954, 0, 966, H], fill=WHITE)
    tifo(im, "Real Madrid 3-0 Man City · 11 Mar", 480, 200, size=30, bg=COLD, fg=WHITE, k=1, name="madtag")
    if c.u > c.w("ten") - 0.1: counter(im, "TOUCHES", 10, 700, 420, size=120, name="t10")
    if c.u > c.w("ten") + 0.3: counter(im, "SHOTS", 0, 700, 660, size=120, col=(255, 130, 130), name="s0")
    if c.u > c.w("missing") - 0.1: stamp(im, "WENT MISSING", c.u - c.w("missing"), 640, 860, size=40, bg=RED, rot=-3, name="miss")
    if kR >= 1:
        tifo(im, "Barcelona 2-1 Man City · 8 Dec", 1440, 200, size=30, bg=WARM, fg=INK, k=1, name="bartag")
        counter(im, "TOUCHES", 24, 1690, 350, size=100, name="t24")
        if c.u > c.w("scores") - 0.1: stamp(im, "1 GOAL", c.u - c.w("scores"), 1690, 510, size=50, bg=GREEN, fg=INK, name="g1")
        if c.u > c.w("nobody") - 0.1: stamp(im, "NOBODY COUNTS", c.u - c.w("nobody"), 1690, 610, size=36, bg=YEL, fg=INK, rot=2, name="nobody")
    return im
def s_catch4(c):
    """L29: "it does look terrible" (v2's cold scene) -> the Madrid v Barcelona side by side from "Madrid" -> Ronaldo, same treatment."""
    tM = c.w("Madrid") - 0.15; tR = c.w("Cristiano") - 0.2
    if c.u < tM: return S2.s_catch(c)
    if c.u < tM + 0.35:
        c0 = _copy.copy(c); c0.u = min(c.u, tM - 0.01)                # outgoing frame: before v2's own "10 TOUCHES" appears
        keep = dict(BOX); A_ = S2.s_catch(c0); BOX.clear(); BOX.update(keep); return _wipe(A_, _catch_split(c), (c.u - tM) / 0.35)
    if c.u < tR: return _catch_split(c)
    c2 = _copy.copy(c); c2.u = max(c.u, tR + 0.31); c2.T = c.T + (c2.u - c.u)          # skip v2's censor beat (the split said it)
    if c.u < tR + 0.35:
        keep = dict(BOX); A_ = _catch_split(c); BOX.clear(); BOX.update(keep); return _wipe(A_, S2.s_catch(c2), (c.u - tR) / 0.35)
    return S2.s_catch(c2)

SCENES.update({"L09": (s_map09, "wipe"), "L29": (s_catch4, "wipe")})

# v4.4b (Harry: "that intro is perfect but I still want the shot with the items going into the box after that"):
# L09 = the touch map up to "...why twenty-four touches", then the box shot on "is more than enough for Erling Haaland":
# the four chapter icons drop INTO the open chest one by one on the beat, the lid shuts on "Haaland", the chest flies to its corner.
import json as _j2
_BT = _j2.load(open("/home/user/Tierlist/.recordings/v43/long/beats.json")); _PER = 60 / _BT["bpm"]
def _beat_after(t, shift):
    ph = _BT["phase"] + shift; n = math.ceil((t - ph) / _PER - 1e-6); return ph + n * _PER
BEAT_SHIFT = 0.0                                                 # build4 sets this from timings.json
BOX_C = (1130, 690, 1.15)
def box_plan(c):
    """Scene-relative times: the cut to the box, the 4 drops (start, land), the lid shut, the fly."""
    tC = c.w("is") - 0.15; t0 = c.s["t0"]
    b = _beat_after(t0 + tC + 0.35, BEAT_SHIFT) - t0
    drops = [(b + i * _PER / 2, b + i * _PER / 2 + 0.34) for i in range(4)]     # half-beat steps: all four land before the lid shuts
    shut = c.w("Haaland") - 0.05; return tC, drops, shut
def s_box09(c, tC, drops, shut):
    im = A.backdrop("stadium_warm"); im = Image.blend(im, Image.new("RGBA", im.size, (8, 10, 16, 255)), 0.5)
    fig(im, "haaland", "idle", c.T, 1690, 1010, 80, name="haaland"); d = ImageDraw.Draw(im)
    bx_, by_, bs = BOX_C; fly = sstep(c.dur - 0.5, c.dur - 0.05, c.u); cx, cy, cs = CORNER
    lid = 1.0 - sstep(shut, shut + 0.18, c.u)
    for i in range(4):
        x = 760 + i * 250; y = 330; bw, bh = 200, 170; a, l = drops[i]
        L = Image.new("RGBA", (bw + 16, bh + 16), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
        dl.rounded_rectangle([8, 12, bw + 8, bh + 12], radius=22, fill=(0, 0, 0, 120))
        dl.rounded_rectangle([0, 0, bw, bh], radius=22, fill=(250, 250, 246), outline=INK, width=6)
        ic = ICON(i).copy(); ic = ic.resize((ic.width * 2, ic.height * 2), Image.LANCZOS)
        if c.u < a: L.alpha_composite(ic, (int(bw / 2 - ic.width / 2), int(bh / 2 - ic.height / 2 - 12)))
        f = PX(30); t = ("1", "2", "3", "THE ANSWER")[i]; dl.text((bw / 2 - tw(t, f) / 2, bh - 46), t, font=f, fill=INK)
        kc = 1 - sstep(a + 0.05, a + 0.3, c.u)                   # the emptied card shrinks and fades away (coordinator: "looks unfinished")
        if kc <= 0.01: continue
        if kc < 1:
            L = L.resize((max(1, int(L.width * (0.6 + 0.4 * kc))), max(1, int(L.height * (0.6 + 0.4 * kc)))), Image.BILINEAR)
            L.putalpha(L.getchannel("A").point(lambda v: int(v * kc)))
        im.alpha_composite(L, (int(x - L.width / 2), int(y - L.height / 2))); reg(f"label:card{i}", (x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2))
    n = 24; f = PX(230); t = str(n)
    d.text((560 - tw(t, f) / 2, 380), t, font=f, fill=YEL, stroke_width=9, stroke_fill=INK); reg("label:p24", (560 - tw("24", f) / 2, 420, 560 + tw("24", f) / 2, 620))
    tifo(im, "TOUCHES", 560, 680, size=48, bg=WHITE, k=1.0, name="ptouch")
    if c.u > c.w("enough") - 0.1: stamp(im, "IS MORE THAN ENOUGH", c.u - c.w("enough"), 600, 790, size=48, bg=GREEN, fg=INK, rot=-2, name="enough")
    BX, BY_, BS = lerp(bx_, cx, fly), lerp(by_, cy, fly), lerp(bs, cs, fly)
    lockbox(im, BX, BY_, s=BS, lid=lid, shake=0.0 if c.u < shut or c.u > shut + 0.25 else (c.u - shut))
    if lid > 0.05:                                               # the open mouth, so the icons visibly go IN
        w_ = 150 * BS; ImageDraw.Draw(im).rounded_rectangle([BX - w_ + 16 * BS, BY_ - 34 * BS * lid, BX + w_ - 16 * BS, BY_ + 12 * BS], radius=int(10 * BS), fill=(28, 16, 8))
    for i in range(4):                                           # the icon in flight: card -> straight down into the chest, clipped at the rim
        a, l = drops[i]
        if a <= c.u < l:
            k = (c.u - a) / (l - a); x0, y0 = 760 + i * 250, 318; x1, y1 = bx_, by_ + 30 * bs
            px = lerp(x0, x1, eout(k)); py = lerp(y0, y1, k * k)
            ic = ICON(i).copy(); sc = 2.0 * (1 - 0.35 * k); ic = ic.resize((max(1, int(ic.width * sc)), max(1, int(ic.height * sc))), Image.LANCZOS)
            ox, oy = int(px - ic.width / 2), int(py - ic.height / 2); rim = int(by_ - 34 * bs * lid)
            if oy + ic.height > rim: ic = ic.crop((0, 0, ic.width, max(0, rim - oy)))
            if ic.height > 0: im.alpha_composite(ic, (ox, oy))
    return im
def s_l09b(c):
    tC, drops, shut = box_plan(c)
    if c.u < tC: return s_map09(c)
    B_ = s_box09(c, tC, drops, shut)
    if c.u < tC + 0.35:
        keep = dict(BOX); c0 = _copy.copy(c); c0.u = tC - 0.01; A_ = s_map09(c0); BOX.clear(); BOX.update(keep); return _wipe(A_, B_, (c.u - tC) / 0.35)
    return B_
SCENES.update({"L09": (s_l09b, "wipe")})

# v4.4c (Harry: "Haaland is a bit stagnant... get some motion going, him walking in, doing something"). L01 only, voice unchanged.
# Frame 0 (the thumbnail) already shows him mid-stride with ERLING HAALAND. He walks in on "Erling Haaland is one of", celebrates
# (stadium flash on the beat) on "the best goalscorers", then hands on hips while a ball rolls past his feet on "But he barely touches the ball".
HX0, HX1 = 330, 600
def hero_plan(c):
    t0 = c.s["t0"]; stop = c.w("one")
    cel = _beat_after(t0 + c.w("best") - 0.12, BEAT_SHIFT) - t0               # the flash lands on a beat at "best"
    hips = c.w("But") - 0.1; b0, b1 = c.w("But") + 0.05, c.w("ball")       # the ball: in from the left, past his feet, off right
    return stop, cel, hips, b0, b1
def s_hero4(c):
    stop, cel, hips, b0, b1 = hero_plan(c)
    im = A.backdrop("stadium_warm")
    if cel <= c.u < cel + 0.5: glow(im, 960, 260, 900, col=WHITE, a=0.35 * (1 - (c.u - cel) / 0.5))   # the floodlit roar
    k = eout(min(1.0, c.u / stop)); hx = lerp(HX0, HX1, k)
    if c.u < stop: anim, ta = "walk", c.T
    elif c.u < cel: anim, ta = "idle", c.T
    elif c.u < hips: anim, ta = "celebrate", c.u - cel
    else: anim, ta = "hips", c.u - hips
    if True:
        if c.u > b0:                                                 # the ball rolls in behind his feet and stops just past him (clear of the caption)
            p = eout(min(1.0, (c.u - b0) / (b1 - b0))); bxp = lerp(-80, 930, p); r = 30; by_ = 992
            ball2d(im, (bxp, by_), r=r); dd = ImageDraw.Draw(im); a_ = (bxp + 80) / r
            dd.line([(bxp - r * 0.7 * math.cos(a_), by_ - r * 0.7 * math.sin(a_)), (bxp + r * 0.7 * math.cos(a_), by_ + r * 0.7 * math.sin(a_))], fill=INK, width=4)
    fig(im, "haaland", anim, ta, hx, 1010, 100, name="haaland")
    im = zoomed(im, 1.0 + 0.06 * c.u / c.dur, 600, 600)
    ty = 250 + 180 * sstep(cel - 0.25, cel, c.u) * (1 - sstep(hips - 0.1, hips + 0.25, c.u))   # dips under his raised arms only while he celebrates
    name_tag(im, "ERLING HAALAND", hx + 330, ty, 1.0, size=44, bg=SKYB, name="name")    # slides with him, settles when he stops; chest height, clear of his raised arms
    if c.u > cel - 0.05: stamp(im, "ELITE GOALSCORER", c.u - cel, 1420, 280, size=52, bg=YEL, fg=INK, rot=3, name="elite") if c.u < hips else None
    for i, (t, word) in enumerate((("BARELY", "barely"), ("TOUCHES", "touches"), ("THE BALL", "ball"))):
        stamp(im, t, c.u - c.w(word) + 0.05, 1370, 410 + i * 165, size=96, bg=(WHITE, YEL, WHITE)[i], fg=INK, rot=(-4, 2, -2)[i], name="t" + str(i))
    return im
SCENES.update({"L01": (s_hero4, "cam")})
