"""v3 (Harry's own voice): v2's scenes (scenes2.py, unchanged) + the scenes for his new lines.
SCENES says which scene starts on which line of edl_v3.json. "cam" = his facecam (cut from rec.mp4, effects by facecam_fx)."""
import math
from PIL import ImageDraw
from scenes2 import *                                                    # noqa: F401,F403
import scenes2 as S2
globals().update({k: v for k, v in vars(S2).items() if k.startswith('_') and not k.startswith('__')})   # its helpers too

class _Shift:
    """Replays a v2 scene on a new line: the listed words get fixed scene times, every other word reads the real one."""
    def __init__(s, c, fixed): s._c = c; s._f = fixed
    def __getattr__(s, k): return getattr(s._c, k)
    def w(s, word, nth=0): return s._f[word] if word in s._f else s._c.w(word, nth)

def s_too_many(c):
    """L25b (new): a generic attacker takes touch after touch, the counter climbs, three defenders close him down."""
    td = TD(14, 56, 60, 1860, 560); im = pitch2d(td)
    t0, t1 = c.w("many", 1) - 0.3, c.w("intensity"); n_t = 5
    k = sstep(t0, t1, c.u); touches = min(n_t, int(k * n_t + (1 if c.u > t0 else 0)))
    ax = lerp(30.0, 39.0, k); ay = lerp(-2.0, 1.0, k) + 0.6 * math.sin(c.u * 7)
    close = sstep(t0 + 0.4, t1 + 0.3, c.u)
    defs = [(lerp(46, ax + 2.2, close), lerp(-10, ay - 1.6, close)), (lerp(47, ax + 2.6, close), lerp(9, ay + 1.8, close)),
            (lerp(40, ax + 0.6, close), lerp(16, ay + 2.6, close))]
    for x, y in defs: pdot(im, td, x, y, (214, 50, 50), None, r=24)
    a = pdot(im, td, ax, ay, SKYB, "ATTACKER", r=26, name="att")
    bx = a[0] + 34 * (0.6 + 0.4 * math.cos(c.u * 9)); ball2d(im, (bx, a[1] + 8))
    if c.u > c.w("intensity") - 0.1:
        rr = 120 - 40 * eout((c.u - c.w("intensity")) / 0.5); d = ImageDraw.Draw(im)
        d.ellipse([a[0] - rr, a[1] - rr, a[0] + rr, a[1] + rr], outline=(214, 50, 50), width=10)
    if c.u > t0 - 0.1: counter(im, "TOUCHES", touches, 1500, 330, size=170, col=(255, 130, 130) if touches >= 3 else WHITE, name="tc")
    tifo(im, "TOO MANY TOUCHES", 760, 330, size=56, bg=WHITE, k=pop(c.u - c.w("touches")), rot=-2, name="tmt")
    if c.u > c.w("high") - 0.1: stamp(im, "CLOSED DOWN", c.u - c.w("high"), 1500, 610, size=56, bg=RED, rot=3, name="cd")
    if c.u > c.w("goals") - 0.1: stamp(im, "NO GOAL", c.u - c.w("goals"), 760, 450, size=48, bg=YEL, fg=INK, rot=2, name="ng")
    illus(im); return im

def s_first(c):
    """L25c: the one-touch v two-touch race again, now with FIRST TIME."""
    return S2.s_one_two(_Shift(c, {"touch": 0.55}))

SCENES = dict(S2.SCENES)
SCENES.update({
    "L07b": (None, "cam"), "L07c": (None, "cam"), "L08a": (None, "cam"), "L08": (s_lockbox_in, "wipe"),
    "L24": (None, "cam"), "L25": (s_one_two, "wipe"), "L25b": (s_too_many, "wipe"), "L25c": (s_first, "wipe"),
    "L31": (None, "cam"), "L32": (None, "cam"),
})
