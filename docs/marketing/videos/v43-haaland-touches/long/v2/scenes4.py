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
    c = S3._Shift(c, {"averages": 0.0, "twenty": 0.25})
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
    st = "/home/user/Tierlist/.recordings/v43/long/stills/madrid.jpg"
    if kR < 1 and os.path.exists(st):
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
    if c.u > c.w("ten") - 0.1: counter(im, "TOUCHES", 10, 700, 420, size=120, name="t10")
    if c.u > c.w("no") - 0.1: counter(im, "SHOTS", 0, 700, 660, size=120, col=(255, 130, 130), name="s0")
    if kR >= 1:
        tifo(im, "Barcelona 2-1 Man City · 8 Dec", 1440, 200, size=30, bg=WARM, fg=INK, k=1, name="bartag")
        if c.u > c.r("L06", "barely") - 0.1: counter(im, "TOUCHES", 24, 1660, 400, size=110, name="t24")
        if c.u > c.r("L06", "scored") - 0.1: stamp(im, "1 GOAL", c.u - c.r("L06", "scored"), 1660, 590, size=54, bg=GREEN, fg=INK, name="g1")
        if c.u > c.r("L06", "two") - 0.1: stamp(im, "2 CHANCES MADE", c.u - c.r("L06", "two"), 1610, 700, size=40, bg=YEL, fg=INK, rot=2, name="ch2")
    return im

def s_promise(c):
    """L09 (Harry 76.9: "make visuals for this"): three locked '?' cards (the three things), then 24 TOUCHES = ENOUGH."""
    im = A.backdrop("stadium_warm"); im = Image.blend(im, Image.new("RGBA", im.size, (8, 10, 16, 255)), 0.45)
    fig(im, "haaland", "idle", c.T, 1500, 1010, 84, name="haaland")
    for i, (x, w_) in enumerate(((330, "know"), (640, "exactly"), (950, "why"))):
        u = c.u - c.w(w_) + 0.1
        if u > 0:
            k = pop(u); tifo(im, f"{i + 1}", x, 250, size=40, bg=INK, fg=WHITE, k=k, name=f"n{i}", shadow=False)
            tifo(im, "?", x, 350, size=110, bg=YEL, fg=INK, k=k, rot=-3 + 3 * i, name=f"q{i}")
    u = c.u - c.w("twenty") + 0.1
    if u > 0:
        n = min(24, int(24 * min(1, u / 0.6)) + 1); f = PX(220); t = str(n); d = ImageDraw.Draw(im)
        d.text((640 - tw(t, f) / 2, 470), t, font=f, fill=YEL, stroke_width=9, stroke_fill=INK); reg("label:p24", (640 - tw("24", f) / 2, 500, 640 + tw("24", f) / 2, 700))
        tifo(im, "TOUCHES", 640, 740, size=48, bg=WHITE, k=pop(u - 0.2), name="ptouch")
    if c.u > c.w("enough") - 0.1: stamp(im, "IS MORE THAN ENOUGH", c.u - c.w("enough"), 640, 840, size=50, bg=GREEN, fg=INK, rot=-2, name="enough")
    return zoomed(im, 1 + 0.03 * c.u / c.dur)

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
    tifo(im, "Who next? Tell me in the comments", ES_BUBBLE[0], ES_BUBBLE[1] + ES_BUBBLE[2] + 46, size=26, bg=WHITE, k=pop(c.u - c.w("comments")), name="whonext")
    return im

SCENES.update({"L01": (S2.s_hero, "cam"), "L05": (s_split4, "wipe"), "L09": (s_promise, "wipe"), "L24": (S2.s_onetouch_card, "punch"),
               "L31": (S2.s_answer, "wipe"), "L32": (S2.s_boots, "wipe"), "L34": (s_endscreen, "wipe"), "END": "same"})
