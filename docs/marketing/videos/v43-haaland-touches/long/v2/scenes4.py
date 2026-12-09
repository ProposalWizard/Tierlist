"""v4: scenes3.py + Harry's v3 notes (Frame.io, 9 Dec).
- L02 touch map: a dot lands on the (estimated) heat map for every touch the counter counts, in sync; L33 shows all 24.
- L03: the touches-per-90 number is up and counting from the first frame (no empty left side while he says "And that's normal").
- L03: the red "CHECK BEFORE POSTING" tag is gone (Harry: "remove the check more").
- END: a lit card (darkened stadium), never a black frame."""
import random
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
