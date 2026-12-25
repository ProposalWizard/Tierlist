"""v55 long v6: every scene (24 Dec 2026, Harry: "re-look at every single video ... re-script redo the visuals"). The case: the charge, the
case against, the case for, the doubters, the penalty, the verdict. scenes55.py holds the shared pieces (cards, stills, wall) and v5.

What is different from v5: every picture is a film shot (film55.py) in a place of its own; the man in the explanation is Bellingham; the words
sit over a moving 3D scene. A scene is fn(u, c) as before; everything hangs on c.w("word"). shot at = (line, word)."""
import math, os
import numpy as np
from PIL import Image, ImageDraw
import scenes55 as S5
from scenes55 import *
import film55 as F, anim6 as A
from comments55 import VIEWS, YT_COUNT

_fast = []
def fast(T): return False                                         # the whips carry their own blur (build55.whip)
def bind(b): S5.bind(b)
# ================================================================== who is who: skin and kits from scenes55.KIT, + name and number
def _k(n, num=None, back=None, ink=(255, 255, 255), **o): return dict(S5.KIT[n], num=num, back=back, ink=ink, **o)
def _t(shirt, shorts, skin, hair=(40, 28, 20)): return dict(shirt=shirt, shorts=shorts, socks=shirt, skin=skin, hair=hair, boots=(236, 236, 236))
F.KITS.update(
    bellrm=_k("bellrm", "5", "BELLINGHAM", (196, 160, 60), trim=(196, 160, 60)), bell=_k("bell", "10", "BELLINGHAM", (26, 36, 86)),
    cunha=_k("cunha", "10", "CUNHA", curly=1, beard=(40, 28, 22)), mbfra=_k("mbfra", "10", "MBAPPÉ"), pulusa=_k("pulusa", "10", "PULISIC", (33, 45, 69)), dzbih=_k("dzbih", "11", "DZEKO", (212, 167, 44)),
    welbha=_k("welbha", "18", "WELBECK"), terry=_k("terry", "26", "TERRY"), grey=dict(S5.KIT["grey"]), ref=dict(shirt=(24, 26, 30), shorts=(18, 18, 22), socks=(24, 26, 30), skin=(214, 172, 140), hair=(80, 70, 60), boots=(20, 20, 20)),
    keeper=_k("keeper", gloves=(240, 240, 240)), kgreen=dict(_t((60, 170, 90), (60, 170, 90), (214, 172, 140)), gloves=(244, 244, 244)), kgold=dict(_t((222, 176, 50), (222, 176, 50), (222, 184, 154), (120, 90, 60)), gloves=(244, 244, 244)),
    t0=_t((206, 60, 60), (240, 240, 240), (222, 180, 150)), t1=_t((40, 92, 176), (240, 240, 240), (150, 104, 78)), t2=_t((240, 240, 240), (30, 40, 70), (196, 150, 118)), t3=_t((40, 140, 96), (240, 240, 240), (110, 74, 54)),
    t4=_t((236, 180, 50), (30, 50, 110), (222, 180, 150), (120, 90, 55)), t5=_t((120, 50, 120), (240, 240, 240), (150, 104, 78)),
    manu=_t((206, 26, 40), (240, 240, 240), (214, 172, 140)), che=_t((18, 64, 160), (18, 64, 160), (150, 104, 78)), eng=_t((244, 244, 246), (26, 36, 86), (214, 172, 140)), slo=_t((30, 70, 170), (30, 70, 170), (222, 184, 154)))
TEAMS = ["t0", "t1", "t2", "t3", "t4", "t5"]

# ================================================================== the camera and the ball
def cm(u, D, a, b=None, hand=0.018, roll=0.0, cy=520, z=1.18):
    """a, b = (eye, look, foc): an eased move from a to b over the shot, a little handheld."""
    k = min(1.0, max(0.0, u / max(0.1, D))); k = 0.75 * k + 0.25 * k * k * (3 - 2 * k); b = b or a; m = lambda p, q: np.array(p, float) * (1 - k) + np.array(q, float) * k
    return F.cam(m(a[0], b[0]), m(a[1], b[1]), (a[2] * (1 - k) + b[2] * k) * z, cy, roll=roll, hand=hand, t=u)
def slow(u, *pts): return float(np.interp(u, [p[0] for p in pts], [p[1] for p in pts]))
def fly(p0, p1, q, lift=0.0, bend=0.0):
    p0, p1 = np.array(p0, float), np.array(p1, float); p = p0 + (p1 - p0) * q; p[1] += lift * 4 * q * (1 - q); p[2] += bend * 4 * q * (1 - q); return p
def ball_kick(t, tk, p0, p1, T=0.8, lift=0.4, bend=0.0, lead=5.0, end="net"):
    """(pos, spin), trail: he pushes it ahead of him, meets it at tk, it flies to p1 in T s, then drops in the net (or rolls on)."""
    p0 = np.array(p0, float)
    if t < tk: d = lead * (tk - t) * 0.55 + 0.35 * abs(math.sin((tk - t) * 6)) * min(1, (tk - t) * 2); return (p0 - np.array([d, 0, 0]), (0, 0, -(9 - d) / 0.11 * 0.5)), None
    q = (t - tk) / T; sp = (8 * (t - tk), 3 * (t - tk), -14 * (t - tk))
    if q <= 1: n = 12; return (fly(p0, p1, q, lift, bend), sp), [fly(p0, p1, max(0, q - 0.30 * (1 - i / n)), lift, bend) for i in range(n + 1)]
    v = t - tk - T; p1 = np.array(p1, float)
    if end == "net": return (p1 + np.array([min(0.9, 3 * v), max(0.11 - p1[1], -4.5 * v * v), 0.2 * v]), (8 * T, 0, -14 * T - 3 * v)), None
    d = (p1 - p0) / T; return (np.array([p1[0] + d[0] * v, max(0.11, p1[1]), p1[2] + d[2] * v]), sp), None
def bulge(t, tk, T, p1):
    v = t - tk - T; return None if v < 0 else (p1[1], p1[2], 0.55 * math.exp(-v * 3) * min(1, v * 12))

# ================================================================== drawing on a shot
def pic(P, C, men, **k):
    """A film shot; every man's head goes to the overlap check, and the men's true shape too (build55.problems)."""
    nm = {}; F.MASK[0] = "want"; im = F.shot(P, C, men, names=nm, **k); C.names = nm
    for q, b in nm.items():
        if q.startswith("head:"): reg(q, b)
    return im
def tag(im, C, who, t, bg=YEL, fg=INK, sub=None, side=None):
    """The name chip over his head (or beside him when there is no room), never on him."""
    b = C.names.get("body:" + who); h = C.names.get("head:" + who)
    if not b or h[2] < 0 or h[0] > W: return
    d = ImageDraw.Draw(im); f = PX(32); w = d.textlength(t, font=f) + 40; hh = 52 + (36 if sub else 0); x = (h[0] + h[2]) / 2; y = min(b[1], h[1]) - 26 - 52
    if side or y - (36 if sub else 0) < 150: y = min(max(150 + hh, h[1]), 780); x = b[0] - 24 - w / 2 if (side == "l" or (not side and b[0] - 24 - w > SAFE[0])) else b[2] + 24 + w / 2
    x = min(max(x, SAFE[0] + w / 2), SAFE[2] - w / 2); y = min(y, 800)
    d.rectangle([x - w / 2 + 6, y + 6, x + w / 2 + 6, y + 56], fill=(14, 17, 22)); d.rectangle([x - w / 2, y, x + w / 2, y + 50], fill=bg); d.text((x - w / 2 + 20, y + 6), t, font=f, fill=fg); reg("label:tag:" + t, (x - w / 2, y, x + w / 2, y + 56))
    if sub: fs = PX(22); ws = d.textlength(sub, font=fs) + 24; d.rectangle([x - ws / 2, y - 34, x + ws / 2, y - 2], fill=(14, 17, 22)); d.text((x - ws / 2 + 12, y - 32), sub, font=fs, fill=WHITE); reg("label:tagsub:" + t, (x - ws / 2, y - 34, x + ws / 2, y - 2))
def at(im, u, t, txt, cx, cy, size=52, bg=YEL, fg=INK, name=None):
    if u > t: stamp(im, txt, u - t, cx, cy, size=size, bg=bg, fg=fg if bg not in (RED, GREEN) else WHITE, name=name)
def card(im, cid, u, x, y, w=620, size=30, glow=False): L = ccard(cid, w, size, glow=glow); put_ccard(im, L, u, x, y, cid); return L
def score(im, u, a, sa, b, sb, clock=None, x=SAFE[0], y=176, big=1.0):
    """The TV score bug: small, in a corner, over the match."""
    if u <= 0: return
    d = ImageDraw.Draw(im); f = PX(int(34 * big)); fs = AN(int(46 * big)); h = int(64 * big); wa = d.textlength(a, font=f) + 40; wb = d.textlength(b, font=f) + 40; ws = int(120 * big); k = eout(min(1, u / 0.25)); x -= (1 - k) * 60; W0 = wa + ws + wb
    d.rectangle([x + 8, y + 8, x + W0 + 8, y + h + 8], fill=(14, 17, 22)); d.rectangle([x, y, x + W0, y + h], fill=KT.CREAM); d.rectangle([x + wa, y, x + wa + ws, y + h], fill=(14, 17, 22))
    for t, xx, ff, c_ in ((a, x + 20, f, INK), (b, x + wa + ws + 20, f, INK)): d.text((xx, y + h / 2), t, font=ff, fill=c_, anchor="lm")
    d.text((x + wa + ws / 2, y + h / 2), f"{sa}-{sb}", font=fs, fill=WHITE, anchor="mm"); reg("label:bug", (x, y, x + W0, y + h))
    if clock: w = d.textlength(clock, font=f) + 36; d.rectangle([x + W0 + 10, y, x + W0 + 10 + w, y + h], fill=RED); d.text((x + W0 + 10 + w / 2, y + h / 2), clock, font=f, fill=WHITE, anchor="mm"); reg("label:clock", (x + W0 + 10, y, x + W0 + 10 + w, y + h))
def zone(J, col=(60, 200, 110), hot=(236, 60, 50), out=False, foot=None):
    """His base on the grass: the patch between his two feet (drawn under him)."""
    q = [J[k] for k in ("ankL", "toeL", "toeR", "ankR")]
    if foot: a_, b_ = J["ank" + foot], J["toe" + foot]; w_ = np.cross(b_ - a_, [0, 1.0, 0]); w_ = w_ / (np.linalg.norm(w_) + 1e-6) * 0.09; q = [a_ - w_, b_ - w_, b_ + w_, a_ + w_]
    c = sum(q) / 4; q = [c + (p - c) * 1.25 for p in q]
    def under(img, C):
        P_ = [C.p((p[0], 0.0, p[2])) for p in q]
        if min(p[2] for p in P_) < 0.3: return
        import cv2; cx = sum(p[0] for p in P_) / 4; cy = sum(p[1] for p in P_) / 4; P_ = sorted(P_, key=lambda p: math.atan2(p[1] - cy, p[0] - cx)); m = np.zeros(img.shape[:2], np.uint8); poly = np.array([[p[0] * 8, p[1] * 8] for p in P_], np.int32)
        cv2.polylines(m, [poly], True, 255, int(max(26, 0.16 * C.foc / C.dist)), cv2.LINE_AA, 3); cv2.fillPoly(m, [poly], 255, cv2.LINE_AA, 3); a = (m.astype(np.float32) / 255 * 0.72)[..., None]; img[:] = img * (1 - a) + np.array(hot if out else col, np.float32) / 255 * a
    return under
def dot(im, C, J, off=(0, 0), k=1.0, col=RED):
    """The dot: his centre, round about the belly button, with a line down to the grass."""
    up = J["chest"] - J["pelvis"]; p = J["pelvis"] + up / np.linalg.norm(up) * 0.14 + np.array([off[0], 0, off[1]]); a = C.p(p); g = C.p((p[0], 0.0, p[2])); d = ImageDraw.Draw(im); r = 0.062 * C.foc / a[2] * k
    if a[2] < 0.3: return
    dotted(d, a[:2], g[:2], col=WHITE, w=6, dash=14, gap=9); d.ellipse([g[0] - 15, g[1] - 7, g[0] + 15, g[1] + 7], fill=WHITE, outline=DARK, width=2)
    d.ellipse([a[0] - r - 6, a[1] - r - 6, a[0] + r + 6, a[1] + r + 6], fill=WHITE); d.ellipse([a[0] - r, a[1] - r, a[0] + r, a[1] + r], fill=col, outline=DARK, width=3)
def warp(J, dx=0, dz=0): return {k: v + np.array([dx, 0, dz]) for k, v in J.items()}
ST = A.strike_ball()                                            # where the ball is when his foot meets it (his run starts at 0)
def look(J, dy=0.0): p = J["pelvis"]; return np.array([p[0], p[1] + dy, p[2]])

# ================================================================== CHAPTER: THE CHARGE
def s_shot(u, c):
    """0:00: he shoots, he scores, he is down. From the grass by the far post side, night, the Bernabeu lights."""
    t = 0.62 + u * 0.86; x0, z0 = -21.0, 1.5; J = A.shotfall(t, x0, z0); tg = (0.6, 1.3, -2.7); (b, sp), tr = ball_kick(t, A.TC, ST + [x0, 0, z0], tg, 0.75, 0.5, 0.6)
    p = look(J); C = cm(u, c.D, ((-9.2, 0.62, 6.6), (p[0] + 0.6, 0.86, p[2]), 1330), ((-9.6, 0.62, 5.9), (p[0] + 0.5, 0.62, p[2]), 1450), cy=560)
    im = pic("bernabeu", C, [(J, "bellrm", "bell")], balls=[(b, sp)], trail=tr, t=u, cheer=sstep(1.4, 2, t), far=[(A.keeper(t, A.TC + 0.12, -2.4), "keeper"), (A.run(t, -31, -8, v=4.0), "t1")])
    title_q(im, u); at(im, u, c.w("after") - 0.05, "SHOT", 1560, 230, 60, GREEN, name="w"); tag(im, C, "bell", "JUDE BELLINGHAM", bg=WHITE, side="r" if t < 1.32 else None); illus16(im); return im
def s_pass(u, c):
    """A pass at full stretch, on a bright afternoon, from above and in front."""
    t = 0.24 + u * 0.92; x0, z0 = -40.0, 8.0; J = A.stretch(t, x0, z0, 25); q = A.stretch(0.52, x0, z0, 25)["toeL"]; a = math.radians(25); dr = np.array([math.cos(a), 0, -math.sin(a)]); tk = 0.50
    b = np.array([q[0], 0.11, q[2]]) + dr * 0.12 + (dr * 9 + np.array([0, 0, 5.0])) * max(0, t - tk) + dr * 1.0 * min(0, t - tk); p = look(J)
    C = cm(u, c.D, ((-32.4, 2.5, 9.6), (-37.0, 0.55, 6.9), 1290), ((-32.8, 2.2, 9.2), (-36.6, 0.4, 6.6), 1330), z=1.3); im = pic("dayaway", C, [(J, "bellrm", "bell")], balls=[(b, (0, 0, -40 * t))], t=u, far=[(A.run(t, -44, 13, 25, v=5), "t4")])
    title_q(im, u); at(im, u, c.w("pass") - 0.25, "PASS", 1560, 230, 60, YEL, name="w"); illus16(im); return im
def s_tackle(u, c):
    """A slide tackle in the evening sun, from the grass, he comes past the camera."""
    t = 0.10 + u * 0.80; x0, z0 = -34.0, -6.0; J = A.tackle(t, x0, z0); bx = x0 + 4.25; b = np.array([bx + max(0, t - 0.52) * 6.5, 0.11, z0 + max(0, t - 0.52) * 5.0]); D = A.run(t + 0.2, bx + 0.6, z0 + 1.55, -8, v=5.4)
    p = look(J); C = cm(u, c.D, ((-25.6, 0.55, -10.6), (p[0] + 1.2, 0.62, p[2] + 0.5), 1350), ((-25.2, 0.7, -10.0), (p[0] + 0.7, 0.40, p[2] + 0.4), 1420), cy=560)
    im = pic("dusk", C, [(J, "bellrm", "bell"), (D, "t3", "opp")], balls=[(b, (0, 0, -40 * t))], t=u); title_q(im, u); at(im, u, 0.0, "TACKLE", 1560, 230, 60, KT.CREAM, name="w"); illus16(im); return im
def _named(im, u, C, who, name, cid, x, y, w=520, size=30, part1=False):
    tag(im, C, who, name, bg=YEL, side="r" if who == "mb" and u > 0.55 else "l" if who == "dz" else None)
    if part1: kicker(im, "THE MAN FROM PART 1", u, col=RED)
    elif cid: card(im, cid, u - 0.12, x, y, w, size)
    illus16(im)
def s_cunha(u, c):
    """Cunha, the man from part 1: his shot, red ground, camera behind the goal line."""
    t = slow(u, (0, 0.75), (0.9, 1.35), (1.7, 1.95), (3.6, 3.2)); x0, z0 = -22.0, -5.0; J = A.shotfall(t, x0, z0, 0); tg = (0.7, 0.6, 3.0); (b, sp), tr = ball_kick(t, A.TC, ST + [x0, 0, z0], tg, 0.8, 0.3, -0.8); p = look(J)
    C = cm(u, c.D, ((-7.6, 1.9, -9.6), (p[0] + 0.9, 0.80, p[2] + 0.5), 1270), ((-9.4, 1.2, -8.8), (p[0] + 0.5, 0.5, p[2] + 0.4), 1420)); im = pic("red", C, [(J, "cunha", "cunha")], balls=[(b, sp)], trail=tr, t=u, cheer=sstep(1.4, 2.2, t), far=[(A.keeper(t, A.TC + 0.1, 2.7), "kgreen")])
    _named(im, u, C, "cunha", "MATHEUS CUNHA", None, 0, 0, part1=True); return im
def s_mbappe(u, c):
    t = 0.98 + u * 0.80; x0, z0 = -20.0, 8.5; J = A.shotfall(t, x0, z0, 14); a = math.radians(14); s = A.shotfall(A.TC, x0, z0, 14)["toeR"]; tg = (0.6, 0.5, -2.9); (b, sp), tr = ball_kick(t, A.TC, (s[0] + 0.1, 0.11, s[2]), tg, 0.7, 0.2, 0.9); p = look(J)
    C = cm(u, c.D, ((-18.6, 1.35, 11.4), (p[0] + 1.2, 0.72, p[2] - 0.8), 1180), ((-18.0, 1.1, 11.0), (p[0] + 1.2, 0.5, p[2] - 0.8), 1250), z=1.42); im = pic("paris", C, [(J, "mbfra", "mb")], balls=[(b, sp)], trail=tr, t=u, far=[(A.keeper(t, A.TC + 0.12, -2.4), "kgold")])
    _named(im, u, C, "mb", "KYLIAN MBAPPÉ", "mbappe", 96, 180, 470, 34); return im
def s_pulisic(u, c):
    t = 0.14 + u * 0.72; x0, z0 = -26.0, 2.0; J = A.skid(t, x0, z0, 0); b = np.array([x0 + 1.4 + 5.0 * min(t, 0.42) + 1.5 * max(0, t - 0.42), 0.11, z0 - 0.75 - 5.2 * max(0, t - 0.42)]); p = look(J)
    C = cm(u, c.D, ((-17.2, 0.85, -2.2), (p[0] + 0.2, 0.72, p[2] - 0.5), 1330), ((-17.6, 0.8, -2.6), (p[0] + 0.1, 0.5, p[2] - 0.5), 1420)); im = pic("usa", C, [(J, "pulusa", "pu")], balls=[(b, (0, 0, -40 * t))], t=u)
    _named(im, u, C, "pu", "CHRISTIAN PULISIC", "pulisic", 96, 180, 520, 34); return im
def _oh_ball(t, x, z, to=(0.7, 1.7, 1.6), T=0.6):
    m = A.overhead(A.TO, x, z, 180)["toeR"]; m = np.array([m[0] + 0.05, m[1] + 0.13, m[2]]); s = np.array([x - 2.7, 2.25, z + 0.9])
    if t < A.TO: q = 1 - (A.TO - t) / 0.75; return (fly(s, m, q, 0.12), (0, 5 * t, 9 * t)), None
    q = (t - A.TO) / T
    if q <= 1: return (fly(m, to, q, 0.12), (0, 0, -20 * t)), [fly(m, to, max(0, q - 0.35 * (1 - i / 10)), 0.12) for i in range(11)]
    v = t - A.TO - T; return (np.array([to[0] + min(0.8, 3 * v), max(0.11, to[1] - 4.5 * v * v), to[2]]), (0, 0, -20 * t)), None
def s_dzeko(u, c):
    t = 0.30 + u * 0.66; J = A.overhead(t, -9.0, 0.5, 180); (b, sp), tr = _oh_ball(t, -9.0, 0.5); C = cm(u, c.D, ((-12.6, 0.6, 5.4), (-8.6, 1.28, 0.3), 1120), ((-12.2, 0.55, 5.0), (-8.6, 1.1, 0.3), 1150), cy=540, z=1.1)
    im = pic("euro", C, [(J, "dzbih", "dz")], balls=[(b, sp)], trail=tr, t=u, far=[(A.keeper(t, A.TO + 0.1, 1.2), "kgreen")]); _named(im, u, C, "dz", "EDIN DZEKO", "dzeko", 1290, 200, 500, 34); return im
def s_welbeck(u, c):
    t = 0.12 + u * 0.72; J = A.poke(t, -7.2, 0.8); q = A.poke(0.42, -7.2, 0.8)["toeL"]; k = max(0, t - 0.42); b = np.array([min(0.9, q[0] + 0.14 + 5.5 * k), 0.11, q[2] - 1.2 * k]) if t > 0.42 else np.array([q[0] + 0.14, 0.11, q[2] + (0.42 - t) * 6]); p = look(J)
    C = cm(u, c.D, ((-3.2, 3.3, 6.6), (-4.9, 0.75, 0.0), 1230), ((-3.0, 2.9, 6.2), (-4.6, 0.7, 0.0), 1280)); im = pic("grey", C, [(J, "welbha", "we"), (A.keeper(0, 9, 0, z0=-2.4, x=-1.2), "kgold", "k")], balls=[(b, (0, 0, -40 * t))], t=u)
    _named(im, u, C, "we", "DANNY WELBECK", "welbeck", 96, 176, 560, 26); return im
def s_red(u, c): return S5.s_o_alaves(u, c)
SIX = [("BELLINGHAM", "bellrm", lambda t: A.ps(A.LIEUP)), ("CUNHA", "cunha", lambda t: A.ps(A.SIT, py=0.13)), ("MBAPPÉ", "mbfra", lambda t: A.LIE), ("PULISIC", "pulusa", lambda t: A.HURT[3]), ("DZEKO", "dzbih", lambda t: A.LIEUP), ("WELBECK", "welbha", lambda t: A.FRONT)]
def six_men(up=None, t=0.0):
    """The six, on the grass in a row. up(i) = seconds since man i started to get up (negative = still down)."""
    out = []
    for i, (nm, kit, p) in enumerate(SIX):
        x, z = -30.0 + 2.3 * i, 0.5 * (i % 2); yaw = (-78, -98, -84, -70, -96, -88)[i]; q = up(i) if up else -1
        if q <= 0: P_ = dict(p(t)); P_["py"] += 0.006 * math.sin(t * 2 + i); J = A.pose_at(P_, x, z, yaw)
        else: J = A.put(A.getup(p(0), q), x, z, yaw)
        out.append((J, kit, nm))
    return out
def six_tags(im, C, only=None):
    d = ImageDraw.Draw(im); f = PX(28)
    for i, (nm, _, _) in enumerate(SIX):
        b = C.names.get("body:" + nm)
        if not b or (only and nm not in only): continue
        w = d.textlength(nm, font=f) + 28; x = (b[0] + b[2]) / 2; y = b[1] - 62; x = min(max(x, SAFE[0] + w / 2), SAFE[2] - w / 2); d.rectangle([x - w / 2 + 5, y + 5, x + w / 2 + 5, y + 47], fill=(14, 17, 22)); d.rectangle([x - w / 2, y, x + w / 2, y + 42], fill=WHITE if i == 0 else YEL); d.text((x - w / 2 + 14, y + 4), nm, font=f, fill=INK); reg("label:t6:" + nm, (x - w / 2, y, x + w / 2, y + 47))
def s_hookq(u, c):
    """The question, over the six men on the grass."""
    C = cm(u, c.D, ((-25.6, 2.9, 11.4), (-24.3, 0.25, 0.4), 1330), ((-23.4, 2.0, 10.2), (-24.25, 0.35, 0.4), 1290), cy=640, z=1.12); men = six_men(t=u); im = pic("bernabeu", C, men, t=u, ap=2.5)
    six_tags(im, C); at(im, u, c.w("cheating") - 0.1, "CHEATING?", 480, 260, 84, KT.CREAM, name="q1"); at(im, u, c.w("reason") - 0.1, "OR WHY HE'S ONE OF THE BEST?", 1250, 260, 64, YEL, name="q2"); illus16(im); return im
def s_views(u, c):
    """Part 1's real thumbnail and its views, over Cunha's goal from part 1."""
    t = 0.7 + u * 0.55; x0, z0 = -19.5, 5.5; J = A.shotfall(t, x0, z0); tg = (0.7, 0.8, -2.8); (b, sp), tr = ball_kick(t, A.TC, ST + [x0, 0, z0], tg, 0.8, 0.12, 0.5); C = cm(u, c.D, ((-21.5, 3.6, 13.2), (-11.6, 0.6, 3.6), 1500), ((-19.0, 3.0, 12.6), (-11.0, 0.4, 3.8), 1600), cy=640, z=1.15)
    im = pic("dusk", C, [(J, "cunha", "cunha")], balls=[(b, sp)], trail=tr, t=u, cheer=1); L = part1_card(700); put_ccard(im, L, u + 0.2, 100, 190, "thumb"); at(im, u, 0.15, "PART 1", 716, 712, 34, RED, name="p1")
    at(im, u, c.w("two") - 0.05, "THIS IS PART 2", 1400, 215, 60, YEL, name="p2"); tv = c.w("thirty") - 0.7
    if u > tv: k = eout(min(1, (u - tv) / 1.1)); big_text(im, f"{int(round(VIEWS * k)):,}", 1400, 350, 130, fg=YEL, name="views"); label(im, "VIEWS ON PART 1 · 17 DEC 2026", 1400, 455, size=30, bg=(14, 17, 22), fg=WHITE, name="vl")
    srcline(im, "Source: YouTube, 17 Dec 2026"); return im
def _wall(im, k, x=300, w=1320, cols=3, size=24, y0=140, y1=884):
    """Every comment as a real card, scrolling over the stadium (never under the bar or the caption)."""
    Wl = wall_layer(cols, size, 16, w); vh = y1 - y0; off = (Wl.height - vh) * k; lay = Wl.crop((0, int(off), Wl.width, int(off) + vh)); a = np.asarray(lay.getchannel("A")).astype(np.float32); r = np.clip(np.minimum(np.arange(vh), np.arange(vh)[::-1]) / 46, 0, 1)[:, None]
    lay.putalpha(Image.fromarray((a * r).astype(np.uint8))); comp(im, lay, x, y0); reg("fx:wall", (x, y0, x + w, y1))
def s_read(u, c):
    """Every comment we were sent, over the full ground; he stands and looks up at them."""
    C = cm(u, c.D, ((-61, 3.0, 15.0), (-54, 4.2, -30), 1150), ((-60, 2.2, 13.6), (-54, 4.6, -30), 1190), cy=560, z=1); im = pic("bernabeu", C, [], t=u, ap=0.0); _wall(im, sstep(0.0, c.D, u) * 0.96 + 0.02 * u, y0=270)
    at(im, u, c.w("sixty") - 0.1, f"{YT_COUNT} COMMENTS. WE READ EVERY ONE.", W / 2, 206, 60, YEL, name="n64"); return im

# ================================================================== CHAPTER: THE CASE AGAINST
def s_cheat(u, c):
    """A dive: nobody touches him (a plain grey man: this is not anybody)."""
    t = slow(u, (0, 0.0), (0.7, 0.42), (2.4, 1.15)); J = A.dive(t, -17.0, 2.0); D = A.run(t * 0.8, -18.6, -1.6, 0, v=4.2); C = cm(u, c.D, ((-9.6, 0.7, 7.4), (-13.8, 0.72, 2.4), 1330), ((-9.4, 0.62, 6.8), (-13.0, 0.5, 2.4), 1380))
    im = pic("red", C, [(J, "grey", "m"), (D, "t1", "d")], t=u, selfsh=True); at(im, u, c.w("cheating") - 0.1, "THE CASE: HE'S CHEATING", 560, 230, 56, RED, name="ch"); illus16(im); return im
def study_men(t, spec, x0=0, z0=0):
    out = []
    for i, (x, z, yaw, td) in enumerate(spec): out.append((A.hurt(i % 5, t - td, x0 + x, z0 + z, yaw), TEAMS[(i * 5 + i // 3) % 6], f"s{i}"))
    return out
def s_study1(u, c):
    """The study: a man goes down holding his shin, then the next, on the grass in front of us."""
    t = u; men = study_men(t, [(-33.0, 1.2, 0, 0.35), (-28.6, -3.4, 25, 1.25), (-35.5, -7.5, -20, 1.9), (-26.5, -11, 40, 2.4)]); C = cm(u, c.D, ((-26.2, 1.0, 6.6), (-31.0, 0.78, -0.8), 1280), ((-27.0, 0.8, 5.6), (-31.0, 0.45, -1.0), 1330), z=1.1)
    im = pic("euro", C, men, t=u); at(im, u, 0.1, "A NEW STUDY", 340, 220, 66, YEL, name="st"); at(im, u, 0.55, "FOOTBALL STUDIES, DECEMBER 2026", 520, 316, 38, KT.CREAM, name="st2"); illus16(im); srcline(im, "Source: Nandi et al., Football Studies, 2026"); return im
_r = np.random.default_rng(11); FALLS = []
while len(FALLS) < 64:
    x, z = _r.uniform(-92, -12), _r.uniform(-32, 31)
    if all((x - a) ** 2 + (z - b) ** 2 > 26 for a, b, _, _ in FALLS): FALLS.append((x, z, float(_r.uniform(0, 360)), 0.0))
FALLS = sorted(FALLS, key=lambda f: abs(f[0] + 45) + abs(f[1] - 8))
def _clear(fs, cams, rects=((0, 0, 1920, 135), (1190, 150, 1900, 480), (60, 150, 560, 300), (120, 830, 1800, 1080))):
    """Only the falls that never sit under the words during the shot."""
    ok = []
    for f in fs:
        ps_ = [C.p((f[0], 0.4, f[1])) for C in cams]
        if not any(a < p[0] < b_ and b < p[1] < d_ for p in ps_ for a, b, b_, d_ in rects): ok.append(f)
    return ok
def _count(im, u, n, x=1560, y=300, sub="TIMES A PLAYER WENT DOWN LOOKING HURT"): big_text(im, f"{n}", x, y, 190, fg=YEL, name="count"); label(im, sub, x, y + 150, size=26, bg=(14, 17, 22), fg=WHITE, name="csub")
def s_study2(u, c):
    """Wider: they go down one after another across the pitch, the count runs."""
    D = c.D; mk = lambda u: cm(u, D, ((-46, 5.5, 34.5), (-46, 0, 6), 1150), ((-46, 11.0, 36.5), (-46, 0, 2), 1150), cy=600, z=1); C = mk(u); men = study_men(u, [(x, z, y, 0.1 + i * (D - 0.2) / 13) for i, (x, z, y, _) in enumerate(_clear(FALLS, [mk(q * D / 5) for q in range(6)])[:14])])
    im = pic("euro", C, men, t=u, ap=0.0, selfsh=False); n = int(214 * sstep(0, D, u) + 1); _count(im, u, n, 1530, 270); at(im, u, 0.0, "EURO 2016", 300, 230, 72, KT.CREAM, name="e16"); illus16(im); srcline(im, "Source: Nandi et al., Football Studies, 2026"); return im
def s_filling(u, c):
    """From high in the roof: the pitch fills with men on the floor; 490, 51 games."""
    D = c.D; t = u + 1.4; mk = lambda u: cm(u, D, ((-52, 30, 33), (-51, 0, 0), 1130), ((-52, 38, 26), (-51, 0, -1), 1180), cy=560, z=1); C = mk(u); men = study_men(t, [(x, z, y, 0.0 if i < 14 else 1.4 + (i - 14) / 34 * D * 0.7) for i, (x, z, y, _) in enumerate(_clear(FALLS, [mk(q * D / 5) for q in range(6)])[:48])])
    im = pic("euro", C, men, t=u, ap=0.0, selfsh=False); q = sstep(0, max(0.6, c.w("ninety", end=True)), u); _count(im, u, int(214 + 276 * q), 1530, 270); at(im, u, c.w("fifty") - 0.1, "51 GAMES", 300, 230, 80, KT.CREAM, name="g51"); illus16(im); return im
def s_ten(u, c):
    """One match's worth: ten men down, from the touchline, low, gliding past them."""
    men = [(A.pose_at(A.HURT[i % 5], -58 + 3.4 * i, -1.5 + 3.2 * ((i * 3) % 4), (i * 77) % 360), TEAMS[i % 6], f"s{i}") for i in range(10)]; C = cm(u, c.D, ((-50.0, 1.9, 15.5), (-44.5, 0.2, 2.6), 1080), ((-37.5, 1.5, 15.0), (-41.5, 0.2, 2.6), 1080), cy=620, z=1.1)
    im = pic("dayaway", C, men, t=u, ap=1.2, selfsh=False); at(im, u, c.w("ten") - 0.25, "9.6 A MATCH", 360, 240, 92, YEL, name="96"); illus16(im); srcline(im, "Source: Nandi et al., Football Studies, 2026"); return im
def s_goalup(u, c):
    """One goal up: the score bug says 1-0; the leader's man goes down, a rival waits with the ball."""
    men = [(A.hurt(0, u - 0.5, -37.5, 1.5), "t0", "a"), (A.pose_at(A.STAND, -31.0, 0.2, 170), "t1", "b"), (A.walk(u, -40.5, -2.2, 0), "t1", "c")]; C = cm(u, c.D, ((-39.6, 1.5, 8.2), (-34.2, 0.75, 0.6), 1250), ((-37.6, 1.2, 7.4), (-34.4, 0.6, 0.8), 1290))
    im = pic("grey", C, men, balls=[((-31.3, 0.11, 0.45),)], t=u); score(im, u - c.w("one") + 0.2 if u > c.w("one") - 0.2 else 0, "RED", 1, "BLUE", 0, "ONE GOAL UP", big=1.15); illus16(im); return im
def _block(n, x0, z0, seed):
    r = np.random.default_rng(seed); out = []
    for i in range(n): out.append((x0 + (i % 10) * 2.45 + r.uniform(-0.25, 0.25), z0 - (i // 10) * 1.72 + r.uniform(-0.2, 0.2), float(r.uniform(-25, 25)) + (180 if r.random() < 0.5 else 0), i))
    return out
_BL = (_block(100, -78.5, 13.6, 1), _block(134, -48.0, 13.6, 2)); _LIE = {}
def _lying(side, i, x, z, yaw):
    k = (side, i)
    if k not in _LIE: _LIE[k] = A.pose_at(A.HURT[i % 5], x, z, yaw)
    return _LIE[k]
def s_100v134(u, c):
    """Men, not bars: for every 100 who go down at 0-0, 134 go down when their team is one up."""
    t1 = c.w("thirty") - 0.1; men = []
    for sd, (bl, kit) in enumerate(zip(_BL, ("grey", "t0"))):
        q = sstep(0.0, 0.7, u) * 100 if sd == 0 else (sstep(0.0, 0.7, u) * 100 + 34 * sstep(t1, t1 + 0.9, u))
        for x, z, yaw, i in bl:
            if i < q: men.append((_lying(sd, i, x, z, yaw), "t4" if i >= 100 else kit, f"{sd}_{i}"))
    C = cm(u, c.D, ((-51.5, 31, 33), (-51.5, 0, 1.2), 1120), ((-51.5, 29, 32), (-51.5, 0, 1.4), 1120), cy=560, hand=0.0, z=1); im = F.shot("euro", C, men, t=u, ap=0.0, selfsh=False, ink=0.5); C.names = {}
    for x, a, t in ((560, "LEVEL", "100"), (1370, "ONE GOAL UP", "134" if u > t1 else "100")): label(im, a, x, 196, size=38, bg=(14, 17, 22), fg=WHITE, name="h" + a); big_text(im, t, x + (0 if a == "LEVEL" else 0), 290, 100, fg=YEL if t == "134" else WHITE, name="n" + a)
    at(im, u, t1, "34% MORE OFTEN", W / 2, 292, 52, RED, name="34"); at(im, u, 0.3, "RATE, NOT A COUNT", W / 2, 196, 28, KT.CREAM, name="rate"); illus16(im); srcline(im, "Nandi et al., 2026"); return im
def s_waste(u, c):
    """He stays down; the clock runs; the referee waits."""
    men = [(A.hurt(0, 1.4 + u, -36.2, 2.2, 0), "t0", "a"), (A.pose_at(A.ps(A.STAND, aRf=62, aRe=96, aRab=4, nod=24), -32.6, 0.4, 200), "ref", "r")]; C = cm(u, c.D, ((-31.8, 0.75, 7.4), (-34.0, 0.80, 1.4), 1330), ((-33.0, 0.7, 6.9), (-34.0, 0.74, 1.4), 1400), cy=560, z=1.1); im = pic("dusk", C, men, t=u, far=[(A.walk(u, -41, -7, 0), "t1"), (A.walk(u + 0.5, -28, -9, 180), "t1")])
    s_ = 88 * 60 + 12 + u * 14; d = ImageDraw.Draw(im); score(im, 1, "RED", 1, "BLUE", 0, f"{int(s_ // 60)}:{int(s_ % 60):02d}", big=1.1); at(im, u, c.w("wasting") - 0.1, "WASTING TIME?", 1480, 230, 66, YEL, name="wt"); illus16(im); return im
def s_faking(u, c):
    """Two men, the same fall: from outside you cannot tell."""
    men = [(A.hurt(0, 1.2 + u, -47.0, 0.0, 0), "t2", "a"), (A.hurt(0, 1.2 + u, -41.4, 0.0, 0), "t2", "b")]; C = cm(u, c.D, ((-43.4, 3.4, 8.0), (-42.9, 0.1, 0), 1400), ((-42.4, 2.9, 7.2), (-42.9, 0.15, 0), 1400), cy=600); im = pic("morning", C, men, t=u)
    if u > c.w("faking") - 0.7: at(im, u, c.w("faking") - 0.7, "HURT?", 560, 330, 74, KT.CREAM, name="f1"); at(im, u, c.w("faking") - 0.1, "FAKING?", 1330, 330, 74, RED, name="f2")
    at(im, u, c.w("only") - 0.05, "THE STUDY COULDN'T TELL", W / 2, 820, 52, YEL, name="f3"); illus16(im); return im
def s_notice(u, c):
    """The comment with 6 likes that started this video, over Bellingham getting back up."""
    t = slow(u, (0, 0.0), (0.5, 0.1), (3.0, 1.3)); J = A.put(A.getup(A.LIEUP, t, 1.3), -24.5, 1.0, -58); C = cm(u, c.D, ((-19.6, 1.0, 7.8), (-22.6, 0.85, 1.2), 1230), ((-20.2, 1.0, 7.0), (-22.9, 0.9, 1.4), 1290), cy=560); im = pic("paris", C, [(J, "bellrm", "bell")], t=u, balls=[((-22.2, 0.11, 2.6),)])
    card(im, "bellingham", u - 0.05, 940, 186, 850, 31, glow=False); illus16(im); return im
def _row(u, c, acts, P, C, key):
    """One dolly past Bellingham doing each of them, each the moment it is said."""
    men, balls = [], []
    for i, (wd, fn, tk) in enumerate(acts):
        t = tk + (u - c.w(wd) - 0.12) * 0.85; J, b = fn(t); men.append((J, "bellrm", wd)); balls += b
    im = pic(P, C, men, balls=balls, t=u)
    for wd, _, _ in acts:
        if u > c.w(wd) - 0.08: tag(im, C, wd, wd.upper(), bg=YEL)
    return im
def _r_shot(x, z):
    def f(t): t = max(0.62, min(t, 2.6)); J = A.shotfall(t, x - 7.3, z); (b, sp), _ = ball_kick(t, A.TC, ST + [x - 7.3, 0, z], (x + 16, 1.5, z - 16), 0.9, 0.5); return J, [(b, sp)]
    return f
def _r_pass(x, z):
    q = A.stretch(0.52, x - 3.0, z)["toeL"]
    def f(t): k = max(0, t - 0.5); return A.stretch(max(-0.5, t), x - 3.0, z), [((q[0] + 0.14 + 8 * k, 0.11, q[2] - 3 * k), (0, 0, -40 * k))]
    return f
def _r_tack(x, z):
    def f(t): k = max(0, t - 0.52); return A.tackle(max(-0.5, t), x - 3.6, z), [((x + 0.7 + 6 * k, 0.11, z - 3 * k), (0, 0, -40 * k))]
    return f
def _r_int(x, z):
    q = A.intercept(0.5, x - 2.4, z)["toeR"]
    def f(t): k = t - 0.5; return A.intercept(max(-0.5, t), x - 2.4, z), [((q[0] + 0.12 + (2.5 * k if k > 0 else -k * 1.2), 0.11, q[2] + (3.5 * k if k > 0 else -k * 9)), (30 * k, 0, 0))]
    return f
def _r_oh(x, z):
    def f(t): t = max(0, t); J = A.overhead(t, x, z, 180); (b, sp), _ = _oh_ball(t, x, z, (x + 9, 1.6, z - 2)); return J, [(b, sp)]
    return f
def s_fourways(u, c):
    acts = [("shot", _r_shot(-52, 0), 1.15), ("pass", _r_pass(-46.5, 0.6), 0.45), ("tackle", _r_tack(-41.0, 0), 0.42), ("interception", _r_int(-37.4, 0.6), 0.42)]
    C = cm(u, c.D, ((-46.0, 1.7, 11.0), (-45.4, 0.62, 0.0), 920), ((-42.6, 1.7, 11.4), (-42.9, 0.55, 0.0), 880), cy=580, z=1.25); im = _row(u, c, acts, "training", C, "f"); kicker(im, "BELLINGHAM GOES DOWN AFTER", u); illus16(im); return im
def s_getshim(u, c):
    """He is on the floor, the ball has gone: what did he get?"""
    J = A.pose_at(A.LIEUP, -20.0, 0.0, -25); C = cm(u, c.D, ((-15.6, 0.8, 4.6), (-19.4, 0.52, 0.25), 1380), ((-16.9, 0.6, 3.4), (-19.5, 0.45, 0.2), 1420), cy=600); im = pic("bernabeu", C, [(J, "bellrm", "bell")], t=u); at(im, u, c.w("falling") - 0.15, "WHAT DOES IT GET HIM?", 560, 240, 68, YEL, name="wh"); illus16(im); return im

# ================================================================== CHAPTER: THE CASE FOR
def s_forward(u, c):
    """The forward's comment (83 likes), over Bellingham running on to a ball, slowed right down."""
    t = 0.10 + u * 0.27; J = A.shotfall(t, -23.0, 4.0); (b, sp), tr = ball_kick(t, A.TC, ST + [-23.0, 0, 4.0], (0.5, 1, -2), lead=4.0); p = look(J); C = cm(u, c.D, ((p[0] + 4.4, 0.62, 9.0), (p[0] + 1.7, 0.80, 4.0), 1430), ((p[0] + 3.7, 0.7, 8.6), (p[0] + 1.55, 0.80, 4.0), 1430), cy=560)
    im = pic("dayaway", C, [(J, "bellrm", "bell")], balls=[(b, sp)], t=u); card(im, "forward", u - 0.1, 1010, 186, 790, 30, glow=u > 1.5); illus16(im); return im
def s_angle(u, c):
    """From behind him: the longer his foot stays through the ball, the more of the goal he can pick."""
    t = slow(u, (0, 1.02), (0.9, 1.20), (2.2, 1.5), (4.2, 2.6)); x0, z0 = -20.5, 6.0; J = A.shotfall(t, x0, z0, 8); s = A.shotfall(A.TC, x0, z0, 8)["toeR"]; s = np.array([s[0] + 0.1, 0.11, s[2]]); tg = np.array([0.6, 1.1, -3.0]); (b, sp), tr = ball_kick(t, A.TC, s, tg, 0.75, 0.4, 1.1)
    def under(img, C):
        import cv2; o = img.copy(); n = int(1 + 6 * sstep(0.1, 1.2, u))
        for i in range(n):
            z = 3.1 - i * 1.02; a, q = C.p(s), C.p((0, 0.02, z))
            if a[2] > 0.3: cv2.line(o, (int(a[0]), int(a[1])), (int(q[0]), int(q[1])), (0.98, 0.80, 0.2), 5, cv2.LINE_AA)
        al = 0.6 * (1 - sstep(A.TC + 0.15, A.TC + 0.6, t)); img[:] = img * (1 - al) + o * al
    C = cm(u, c.D, ((-19.2, 2.3, 9.6), (-8.0, 0.7, 2.6), 1060), ((-18.0, 1.9, 9.4), (-8.0, 0.8, 2.4), 1110), cy=560, z=1.3); im = pic("euro", C, [(J, "bellrm", "bell"), (A.keeper(t, A.TC + 0.2, -2.5, 0.8), "kgreen", "k")], balls=[(b, sp)], trail=tr, t=u, under=under, ap=1.0, bulge=bulge(t, A.TC, 0.75, tg))
    at(im, u, c.w("angle") - 0.1, "MORE TIME TO ANGLE IT", 1390, 230, 58, YEL, name="an"); illus16(im); return im
def s_landing(u, c):
    """Close on the fall itself, slow: he lets it happen."""
    t = slow(u, (0, 1.22), (2.3, 1.95)); J = A.shotfall(t, -20.0, -3.0); p = look(J); C = cm(u, c.D, ((-13.5, 0.45, -7.5), (p[0] + 0.3, 0.68, -3.0), 1390), ((-12.4, 0.45, -7.2), (p[0] + 0.3, 0.42, -3.0), 1430), cy=580, z=1.05); (b, sp), tr = ball_kick(t, A.TC, ST + [-20, 0, -3], (0.5, 1.2, 2), 0.8)
    im = pic("moscow", C, [(J, "bellrm", "bell")], balls=[(b, sp)], trail=tr, t=u); at(im, u, c.w("stop") - 0.1, "STOP CARING ABOUT THE LANDING", 620, 236, 50, KT.CREAM, name="sl"); illus16(im); return im
def s_net(u, c):
    """From inside the goal: the ball bends past the keeper into the net towards us; he is on the floor behind it."""
    t = slow(u, (0, 1.22), (0.95, 1.86), (2.6, 2.7)); x0, z0 = -20.0, 1.0; J = A.shotfall(t, x0, z0); tg = np.array([1.5, 1.25, 1.75]); (b, sp), tr = ball_kick(t, A.TC, ST + [x0, 0, z0], tg, 0.65, 0.5, 1.2); K = A.keeper(t, A.TC + 0.18, 2.4, -0.6, 0.8)
    C = cm(u, c.D, ((5.6, 1.7, -2.2), (-6.0, 0.95, 0.5), 1180), ((5.2, 1.6, -1.8), (-6.0, 0.95, 0.6), 1240), cy=560, z=1); im = pic("red", C, [(J, "bellrm", "bell"), (K, "kgold", "k")], balls=[(b, sp)], trail=tr, t=u, net_front=True, net=0.34, bulge=bulge(t, A.TC, 0.65, tg), focus=9, ap=1.2, cheer=1)
    at(im, u, c.w("more") - 0.1, "MORE YOU CAN DO WITH THE BALL", 640, 236, 50, YEL, name="mo"); illus16(im); return im
def s_dot(u, c):
    """The dot is on Bellingham: he stands, we walk round him."""
    a = 0.35 + 0.16 * u; J = A.pose_at(A.ps(A.STAND, pitch=1.5 * math.sin(u * 1.5)), -52.5, 0.0, -80); C = cm(u, c.D, ((-52.5 + 4.6 * math.sin(a), 1.2, 4.6 * math.cos(a)), (-52.5, 0.92, 0), 1420), hand=0.01, cy=555); im = pic("training", C, [(J, "bellrm", "bell")], t=u)
    td = c.w("dot") - 0.1
    if u > td: k = pop(u - td); dot(im, C, J, k=k); label(im, "YOUR CENTRE", 1330, 520, size=44, bg=RED, fg=WHITE, name="ctr")
    illus16(im); return im
def _sway(s): return A.pose_at(A.ps(A.STAND, pitch=1, Lab=12 , Rab=12, aLab=22 + 10 * abs(s), aRab=22 + 10 * abs(s), roll=9 * s), -52.5, 0.0, -90)
def s_over(u, c):
    """The dot stays over his feet: he stays up."""
    s = 0.55 * math.sin(u * 2.4); J = _sway(s); C = cm(u, c.D, ((-52.1, 2.5, 5.9), (-52.5, 0.72, 0), 1330), ((-52.9, 2.7, 5.5), (-52.5, 0.70, 0), 1330), cy=540); im = pic("morning", C, [(J, "bellrm", "bell")], t=u, under=zone(J)); dot(im, C, J)
    at(im, u, c.w("over") - 0.1, "DOT OVER YOUR FEET", 480, 240, 54, KT.CREAM, name="d1"); at(im, u, c.w("stay") - 0.1, "YOU STAY UP", 480, 350, 60, GREEN, name="d2"); illus16(im); return im
def s_outside(u, c):
    """The dot goes past the feet: a step, or the grass."""
    ts, tf = c.w("step") - 0.15, c.w("fall") - 0.25; q = min(1, u / max(0.3, ts)); f = max(0, u - tf); x, z = -52.5, 0.0
    if f <= 0 and u < ts: p = A.mix(A.ps(A.STAND, Lab=7, Rab=7), A.ps(pitch=30, Lf=-25, Rf=-25, Lab=6, Rab=6, Lk=4, Rk=4, aLf=30, aRf=30, aLab=34, aRab=34, aLe=30, aRe=30), sstep(0, 1, q)); J = A.pose_at(p, x + 0.34 * q, z, 0); J0 = J
    elif f <= 0: k = A.ease((u - ts) / 0.4); p = A.mix(A.ps(pitch=30, Lf=-25, Rf=-25, Lab=6, Rab=6, Lk=4, Rk=4, aLf=30, aRf=30, aLab=34, aRab=34, aLe=30, aRe=30), A.ps(pitch=16, Lf=44, Lk=20, Rf=-26, Rk=30, aLf=-20, aRf=36, aLab=30, aRab=30, aLe=40, aRe=40), k); J = A.pose_at(p, x + 0.34 + 0.35 * k, z, 0)
    else: J = A.poke(0.42 + f * 0.8, x - 1.75, z)
    C = cm(u, c.D, ((-50.6, 0.75, 5.6), (-51.8, 0.72, 0), 1330), ((-50.0, 0.7, 5.6), (-51.4, 0.62, 0), 1330), cy=570); im = pic("dusk", C, [(J, "bellrm", "bell")], t=u, under=zone(J, out=u < ts or f > 0) if f < 0.25 else None); dot(im, C, J)
    if f <= 0.0: at(im, u, c.w("outside") - 0.3, "DOT OUTSIDE YOUR FEET", 500, 240, 54, RED, name="o1")
    if ts < u < tf + 9: at(im, u, ts + 0.05, "STEP", 1360, 240, 70, KT.CREAM, name="o2"); at(im, u, tf + 0.15, "OR FALL", 1600, 240, 70, YEL, name="o3")
    illus16(im); return im
def s_threeways(u, c):
    """Three of him at the edge of his balance: bend, reach, hit; each dot is past his feet."""
    k = lambda wd: 0.55 + 0.45 * sstep(-0.35, 0.25, u - c.w(wd)); men = []
    fr = lambda f, a, b, wd: f(a + (b - a) * sstep(-0.45, 0.35, u - c.w(wd)) + 0.05 * max(0, u - c.w(wd) - 0.35))
    J1 = fr(lambda t: A.skid(t, -49.6, 0.6, 0), 0.08, 0.48, "bend"); J2 = fr(lambda t: A.stretch(t, -46.2, 0.0, 0), 0.05, 0.48, "reach"); J3 = fr(lambda t: A.shotfall(t, -46.4, 0.4, 0), 0.92, 1.30, "hit"); q = A.stretch(0.5, -46.2, 0.0)["toeL"]
    C = cm(u, c.D, ((-43.6, 1.35, 9.4), (-42.9, 0.72, 0.0), 1180), ((-42.4, 1.15, 8.8), (-42.9, 0.72, 0.0), 1180), cy=570, z=1.25); im = pic("bernabeu", C, [(J1, "bellrm", "bend"), (J2, "bellrm", "reach"), (J3, "bellrm", "hit")], balls=[((q[0] + 0.2, 0.11, q[2]),)], t=u, under=lambda img, C: [zone(J, out=True, foot=f)(img, C) for J, f, wd in ((J1, "R", "bend"), (J2, "R", "reach"), (J3, "L", "hit")) if u > c.w(wd) - 0.1])
    for J, wd, t in ((J1, "bend", "BEND A RUN"), (J2, "reach", "REACH A BALL"), (J3, "hit", "HIT IT HARD")):
        if u > c.w(wd) - 0.1: dot(im, C, J); tag(im, C, wd, t, bg=YEL)
    illus16(im); return im
def s_past(u, c):
    """Closer on the stretch: the dot, the feet, the gap."""
    t = 0.30 + 0.12 * u; J = A.stretch(t, -30, 0, 0); C = cm(u, c.D, ((-24.4, 2.4, 3.4), (-27.9, 0.62, 0.55), 1290), ((-25.0, 2.1, 3.6), (-27.7, 0.62, 0.55), 1330), cy=580, z=1.1); im = pic("dayaway", C, [(J, "bellrm", "bell")], t=u, under=zone(J, out=True, foot="R")); dot(im, C, J); at(im, u, 0.0, "PAST THE FOOT HE STANDS ON", 560, 240, 58, RED, name="pf"); illus16(im); return im
def s_most(u, c):
    """Most players: he checks his stride, the dot comes back over his feet."""
    t = 0.05 + u * 0.42; J = A.SAFESTEP(t, -30, 0, 0); b = np.array([-25.2 + 1.1 * t, 0.11, 0.3]); C = cm(u, c.D, ((-26.0, 1.05, 6.6), (-27.3, 0.76, 0), 1330), ((-25.6, 0.9, 6.0), (-27.0, 0.78, 0), 1330), cy=560); im = pic("grey", C, [(J, "grey", "m")], balls=[(b, (0, 0, -8 * t))], t=u, under=zone(J)); dot(im, C, J); tag(im, C, "m", "MOST PLAYERS", bg=WHITE); illus16(im); return im
def s_giveup(u, c):
    """He stays up; the ball is a boot's length too far."""
    t = 0.55 + u * 0.5; J = A.SAFESTEP(t, -30, 0, 0); b = np.array([-25.9 + 2.2 * max(0, t - 0.5), 0.11, 0.0]); C = cm(u, c.D, ((-22.6, 1.5, -5.2), (-26.4, 0.65, 0), 1270), ((-22.2, 1.3, -5.0), (-26.0, 0.65, 0), 1270), cy=560); im = pic("grey", C, [(J, "grey", "m")], balls=[(b, (0, 0, -20 * t))], t=u + 2)
    at(im, u, 0.0, "GIVES UP REACH", 470, 240, 58, KT.CREAM, name="g1"); at(im, u, c.w("standing") - 0.2, "STAYS UP", 470, 350, 58, GREEN, name="g2"); illus16(im); return im
def s_dont(u, c):
    """The players you named: three of them, all going for the same kind of ball."""
    t = 0.05 + u * 0.55; men = [(A.poke(t, -33.0, 3.0), "mbfra", "a"), (A.stretch(t + 0.05, -33.4, 0.2), "cunha", "b"), (A.poke(t + 0.03, -32.8, -2.8), "welbha", "c")]; C = cm(u, c.D, ((-23.0, 1.0, 1.6), (-30.2, 0.62, 0.2), 1200), ((-23.6, 0.9, 1.2), (-29.8, 0.5, 0.2), 1230), cy=560, z=1.12)
    im = pic("paris", C, men, balls=[((-28.2, 0.11, 0.2 + 0.0 * i),) for i in range(1)], t=u); kicker(im, "THE PLAYERS YOU NAMED", u); illus16(im); return im
def s_allin(u, c):
    """Bellingham, all in: the same ball, and he gets it."""
    t = slow(u, (0, 0.22), (1.4, 0.52), (2.9, 1.15)); J = A.stretch(t, -30, 0, 0); q = A.stretch(0.5, -30, 0)["toeL"]; b = np.array([q[0] + 0.14 + 7 * max(0, t - 0.5), 0.11, q[2] - 3 * max(0, t - 0.5)]); C = cm(u, c.D, ((-24.6, 0.5, 5.8), (-27.2, 0.62, 0), 1330), ((-23.6, 0.5, 5.2), (-26.3, 0.42, 0), 1330), cy=580)
    im = pic("bernabeu", C, [(J, "bellrm", "bell")], balls=[(b, (0, 0, -30 * t))], t=u, under=zone(J, out=True, foot="R") if t < 0.62 else None)
    if t < 0.75: dot(im, C, J)
    tag(im, C, "bell", "BELLINGHAM", bg=WHITE); at(im, u, 0.05, "ALL IN", 1500, 240, 80, YEL, name="ai"); illus16(im); return im
def _side(u, x0, kit, n, seed, yaw):
    r = np.random.default_rng(seed); return [(A.walk(u + r.uniform(0, 1), x0 + r.uniform(-14, 14), r.uniform(-24, 18), yaw + r.uniform(-25, 25), v=1.4), kit) for _ in range(n)]
def s_euro(u, c):
    """Euro 2024, Gelsenkirchen: the ground, England a goal down."""
    C = cm(u, c.D, ((-88, 13, 25), (-40, 2, -8), 1080), ((-80, 10, 27), (-40, 2, -8), 1120), cy=560, z=1.15); men = [(J, k, f"m{i}") for i, (J, k) in enumerate(_side(u, -42, "eng", 8, 1, 0) + _side(u, -40, "slo", 8, 2, 180))]; im = pic("euro", C, men, t=u, ap=0.0, selfsh=False)
    kicker(im, "EURO 2024 · ROUND OF 16 · 30 JUNE 2024", u); illus16(im); srcline(im, "Sources: UEFA match report via Wikipedia; Sky Sports"); return im
def s_down(u, c):
    """He waits in the box, England white; the clock."""
    J = A.walk(u * 0.9, -17.5, 1.2, -20, v=1.0); C = cm(u, c.D, ((-11.6, 1.1, 5.6), (-16.2, 0.95, 0.9), 1280), ((-11.4, 1.1, 5.3), (-15.9, 1.02, 0.7), 1300), cy=560, z=1.0); im = pic("euro", C, [(J, "bell", "bell"), (A.walk(u, -20.5, -1.8, 10, v=0.8), "slo", "o"), (A.walk(u + 0.4, -13.5, -3.6, 170, v=0.7), "slo", "o2")], t=u + 5)
    t9 = c.w("ninety") - 0.3; s_ = 93 * 60 + 20 + (100 * sstep(t9 - 1.5, t9, u)) + u; score(im, u, "ENGLAND", 0, "SLOVAKIA", 1, f"{int(s_ // 60)}:{int(s_ % 60):02d}", big=1.15); tag(im, C, "bell", "BELLINGHAM", bg=WHITE); illus16(im); return im
def s_oh1(u, c):
    """Upside down: from the grass in front of him, slowed at the top."""
    tk = c.w("overhead") - 0.05; t = slow(u, (0, 0.05), (c.w("upside") - 0.1, 0.40), (tk, A.TO), (tk + 0.9, 0.85)); J = A.overhead(t, -8.4, 0.3, 180); (b, sp), tr = _oh_ball(t, -8.4, 0.3); C = cm(u, c.D, ((-12.4, 0.5, 4.4), (-8.3, 1.18, 0.2), 1130), ((-11.6, 0.45, 4.8), (-8.2, 1.22, 0.2), 1130), cy=560, z=1.05)
    im = pic("euro", C, [(J, "bell", "bell"), (A.pose_at(A.STAND, -11.4, -3.4, 30), "slo", "o")], balls=[(b, sp)], trail=tr, t=u, far=[(A.keeper(t, A.TO + 0.05, 1.2), "kgold")]); at(im, u, c.w("upside") - 0.1, "UPSIDE DOWN", 1470, 236, 64, YEL, name="ud"); illus16(im); return im
def s_oh2(u, c):
    """The same kick from behind the goal; the net; the score."""
    t = slow(u, (0, A.TO - 0.04), (0.5, A.TO + 0.35), (1.0, 1.35), (4, 3.0)); to = np.array([1.4, 1.65, 1.7]); J = A.overhead(t, -8.4, 0.3, 180); (b, sp), tr = _oh_ball(t, -8.4, 0.3, to, 0.5); C = cm(u, c.D, ((6.2, 1.9, -1.9), (-5.0, 0.95, 0.3), 1290), ((5.4, 1.7, -1.5), (-5.0, 0.9, 0.3), 1360), cy=590, z=1)
    im = pic("euro", C, [(J, "bell", "bell"), (A.keeper(t, A.TO + 0.1, 2.0, -0.4, 0.8), "kgold", "k")], balls=[(b, sp)], trail=tr, t=u + 3, net_front=True, net=0.32, bulge=bulge(t, A.TO, 0.5, to), focus=10, ap=1.0, cheer=1)
    score(im, u - 0.4, "ENGLAND", 1, "SLOVAKIA", 1, "90+5'", big=1.15); at(im, u, c.w("extra") - 0.4, "2-1 AFTER EXTRA TIME (KANE)", 1420, 236, 44, KT.CREAM, name="21"); illus16(im); return im
def s_flat(u, c):
    """The landing from above: flat on his back; there is no other way down."""
    t = slow(u, (0, 0.58), (1.7, 1.0), (4.4, 1.5)); J = A.overhead(t, -8.4, 0.3, 180); (b, sp), tr = _oh_ball(t, -8.4, 0.3); C = cm(u, c.D, ((-9.6, 5.4, 3.4), (-7.9, 0.6, 0.25), 1230), ((-8.4, 4.4, 3.2), (-7.7, 0.3, 0.25), 1230), cy=560, roll=0, z=1.05)
    im = pic("euro", C, [(J, "bell", "bell")], t=u + 6); at(im, u, 0.1, "NOBODY LANDS ON THEIR FEET", 540, 236, 50, KT.CREAM, name="nb"); at(im, u, c.w("fall") - 0.1, "THE FALL IS PART OF THE MOVE", 560, 336, 50, GREEN, name="part"); illus16(im); return im
def s_rather(u, c):
    """Reach it, land badly."""
    t = slow(u, (0, 0.16), (0.9, 0.52), (2.6, 1.25)); J = A.poke(t, -8.2, 1.0); q = A.poke(0.42, -8.2, 1.0)["toeL"]; k = max(0, t - 0.42); b = np.array([min(1.4, q[0] + 0.16 + 6.0 * k), 0.11, q[2] - 2.0 * k]); C = cm(u, c.D, ((-1.4, 1.15, 6.2), (-4.4, 0.55, 0.9), 1230), ((-1.8, 0.95, 5.6), (-4.1, 0.45, 0.8), 1280), cy=570)
    im = pic("bernabeu", C, [(J, "bellrm", "bell")], balls=[(b, (0, 0, -30 * k))], t=u); at(im, u, c.w("reach") - 0.1, "REACH IT", 420, 236, 66, GREEN, name="r1"); at(im, u, c.w("land") - 0.1, "LAND BADLY", 460, 346, 56, KT.CREAM, name="r2"); illus16(im); return im
def s_missit(u, c):
    """Stay up, and the ball goes by."""
    t = 0.40 + u * 0.55; J = A.SAFESTEP(t, -8.2, 1.0); b = np.array([-3.6 + 0.3 * u, 0.11, 2.4 - 4.0 * u]); C = cm(u, c.D, ((-7.0, 1.5, 7.6), (-5.0, 0.75, 0.8), 1180), ((-6.6, 1.4, 7.2), (-4.9, 0.75, 0.6), 1180), cy=560); im = pic("training", C, [(J, "bellrm", "bell")], balls=[(b, (-30 * u, 0, 0))], t=u); at(im, u, 0.0, "STAY UP, MISS IT", 460, 236, 60, RED, name="mi"); illus16(im); return im

# ================================================================== CHAPTER: THE DOUBTERS
def s_lottery(u, c):
    """A LOTTERY: the comment, over a shot that goes over the bar."""
    t = slow(u, (0, 0.85), (0.8, 1.2), (3.2, 2.5)); x0 = -21.5; J = A.shotfall(t, x0, 0.5); (b, sp), tr = ball_kick(t, A.TC, ST + [x0, 0, 0.5], (0.5, 4.2, -1.4), 0.9, 0.4, 0, end="on"); C = cm(u, c.D, ((-22.6, 1.4, -2.0), (-10.0, 1.35, -1.9), 1050), ((-21.8, 1.3, -1.9), (-10.0, 1.4, -2.0), 1080), cy=560)
    im = pic("grey", C, [(J, "cunha", "cunha"), (A.keeper(t, A.TC + 0.5, 0.3), "kgreen", "k")], balls=[(b, sp)], trail=tr, t=u, ap=0.8); card(im, "lottery", u - 0.25, 96, 176, 720, 26); illus16(im); return im
def s_hardly(u, c):
    """HE HARDLY FALLS: Cunha celebrates, on his feet."""
    J = A.put(A.pose_at(A.mix(A.run_p(u, 1.0, 0.6), A.CELEB, sstep(0.1, 0.8, u))), -15.5 + 0.9 * u, 6.5, -52); C = cm(u, c.D, ((-9.4, 0.7, 12.0), (-12.2, 1.05, 5.3), 1290), ((-10.0, 0.62, 11.2), (-11.8, 1.05, 5.4), 1330), cy=560, z=1.1); im = pic("red", C, [(J, "cunha", "cunha")], t=u, cheer=1, far=[(A.run(u, -28, 0, -20, v=4), "manu"), (A.run(u + 0.3, -30, 4, -14, v=4.3), "manu")])
    card(im, "hardly", u - 0.1, 1010, 190, 780, 34, glow=u > c.w("hardly") - 0.1); illus16(im); return im
def s_caught(u, c):
    """The Arsenal comment, as he runs at goal."""
    t = 0.0 + u * 0.5; J = A.shotup(min(t, 1.05), -24.0, -3.0); p = look(J); (b, sp), tr = ball_kick(min(t, 1.05), A.TC, ST + [-24, 0, -3], (0.5, 1, 2)); C = cm(u, c.D, ((p[0] + 7.4, 1.8, -7.6), (p[0] + 0.6, 0.95, -3.9), 1290), ((p[0] + 6.6, 1.5, -7.2), (p[0] + 0.6, 0.95, -3.9), 1330), cy=560)
    im = pic("dayaway", C, [(J, "cunha", "cunha")], balls=[(b, sp)], t=u, far=[(A.run(t + 0.4, -30, -8, 6, v=5), "t2")]); card(im, "arsenal", u - 0.1, 96, 190, 700, 38); illus16(im); return im
def s_staysup(u, c):
    """Cunha scores and stays on his feet."""
    t = slow(u, (0, 0.95), (0.7, 1.32), (4.0, 3.6)); x0, z0 = -24.0, -3.0; J = A.shotup(t, x0, z0); s = A.SHOTUP(A.TC)["toeR"]; tg = np.array([0.8, 0.9, 2.9]); (b, sp), tr = ball_kick(t, A.TC, (s[0] + x0 + 0.1, 0.11, s[2] + z0), tg, 0.8, 0.4, -0.7); p = look(J)
    C = cm(u, c.D, ((p[0] - 3.8, 1.35, 2.6), (p[0] + 1.7, 0.95, -2.2), 1200), ((p[0] - 3.2, 1.25, 1.9), (p[0] + 1.6, 1.0, -2.3), 1240), cy=560); im = pic("dayaway", C, [(J, "cunha", "cunha")], balls=[(b, sp)], trail=tr, t=u + 3, cheer=sstep(2, 2.4, t), bulge=bulge(t, A.TC, 0.8, tg), far=[(A.keeper(t, A.TC + 0.15, 2.4), "kgold")])
    at(im, u, c.w("stayed") - 0.1, "STAYED ON HIS FEET", 1470, 236, 54, GREEN, name="sf"); at(im, u, c.w("not") - 0.1, "NOT EVERY TIME", 1520, 340, 54, KT.CREAM, name="net"); illus16(im); return im
def s_needs(u, c):
    """When the action needs everything: Bellingham flat out."""
    t = slow(u, (0, 0.20), (1.2, 0.58), (2.6, 1.05)); J = A.intercept(t, -40.0, 0.0, 0); q = A.intercept(0.5, -40, 0)["toeR"]; k = t - 0.5; b = (q[0] + 0.12 + (2.5 * k if k > 0 else -k * 1.0), 0.11, q[2] + (3.5 * k if k > 0 else -k * 8)); C = cm(u, c.D, ((-32.6, 0.6, 3.2), (-37.3, 0.68, 0.4), 1270), ((-33.2, 0.55, 3.0), (-37.0, 0.5, 0.6), 1320), cy=570)
    im = pic("bernabeu", C, [(J, "bellrm", "bell")], balls=[(b, (30 * k, 0, 0))], t=u); at(im, u, c.w("needs") - 0.1, "WHEN IT NEEDS EVERYTHING", 580, 240, 58, YEL, name="ne"); illus16(im); return im

# ================================================================== CHAPTER: THE PENALTY
def s_spot(u, c):
    """The ball on the spot, the goal, nobody else."""
    C = cm(u, c.D, ((-14.6, 0.34, 1.9), (-9.6, 0.5, 0.2), 1000), ((-13.2, 0.30, 1.0), (-9.6, 0.55, 0.1), 1060), cy=600, z=1.1); im = pic("moscow", C, [(A.keeper(u, 99, 0), "kgold", "k")], balls=[((-11.0, 0.11, 0.0), (0, 0, 0.5))], t=u, focus=4.5, ap=1.8); kicker(im, "THE BEST QUESTION IN THE THREAD", u); illus16(im); return im
def s_penq(u, c):
    """WHY NEVER ON PENALTIES: from the keeper's shoulder, the taker waits."""
    C = cm(u, c.D, ((3.6, 1.9, -3.4), (-8.0, 1.0, 0.6), 1290), ((3.4, 1.8, -2.7), (-8.0, 1.0, 0.7), 1330), cy=520, z=1.0); im = pic("dayaway", C, [(A.pose_at(A.STAND, -14.2, 0.2, 0), "grey", "m"), (A.keeper(u, 99, 0, 0.1), "kgreen", "k")], balls=[((-11.0, 0.11, 0.0),)], t=u, net_front=True, net=0.22, focus=10, ap=1.0); card(im, "penq", u - 0.05, 420, 176, 1080, 46); illus16(im); return im
def s_terry(u, c):
    """John Terry steps up."""
    J = A.walk(u, -20.5, 0.3, 0, v=1.3); p = look(J); C = cm(u, c.D, ((p[0] + 5.0, 0.8, 2.8), (p[0] + 0.1, 0.98, 0.02), 1330), ((p[0] + 4.4, 0.8, 2.3), (p[0] + 0.1, 0.98, 0.02), 1370), cy=560); im = pic("moscow", C, [(J, "terry", "te")], t=u)
    card(im, "terry", u - 0.1, 1090, 200, 720, 38); at(im, u, c.w("john") - 0.1, "JOHN TERRY", 380, 250, 84, YEL, name="jt"); illus16(im); return im
def s_moscow(u, c):
    """Over the roof line and down into the Luzhniki."""
    C = cm(u, c.D, ((-104, 21, 27), (-40, 6, -14), 960), ((-88, 13, 22), (-40, 3, -14), 1010), cy=540, z=1.05); im = pic("moscow", C, [(J, k, f"m{i}") for i, (J, k) in enumerate(_side(u, -56, "manu", 8, 4, 0) + _side(u, -48, "che", 8, 5, 180))], t=u, ap=0.0, selfsh=False)
    at(im, u, 0.05, "MOSCOW", 340, 240, 100, KT.CREAM, name="msk"); at(im, u, c.w("may") - 0.1, "21 MAY 2008", 340, 372, 62, YEL, name="date"); at(im, u, c.w("champions") - 0.1, "CHAMPIONS LEAGUE FINAL", 1370, 236, 56, GREEN, name="clf"); illus16(im); srcline(im, "Sources: Wikipedia (UEFA); The National"); return im
def s_lineup(u, c):
    """The two teams on halfway, watching."""
    men = [(A.pose_at(A.ps(A.STAND, pitch=1 + i % 2, aLf=-14, aRf=-14), -52.6, -8.0 + 1.15 * i, 0), "che", f"c{i}") for i in range(6)] + [(A.pose_at(A.ps(A.STAND, pitch=1 + i % 2, aLf=-14, aRf=-14), -52.6, 2.2 + 1.15 * i, 0), "manu", f"u{i}") for i in range(6)]
    C = cm(u, c.D, ((-42.4, 1.3, -3.6), (-52.6, 1.05, -0.9), 1000), ((-43.2, 1.2, 1.8), (-52.6, 1.05, 0.5), 1000), cy=580, z=1.05); im = pic("moscow", C, men, t=u, selfsh=False); score(im, u - 0.05, "CHELSEA", 1, "MAN UNITED", 1, "AFTER EXTRA TIME" if u > c.w("extra") - 0.1 else None, big=1.2); illus16(im); srcline(im, "Sources: Wikipedia (UEFA); The National"); return im
def s_44(u, c):
    """Penalties, 4-4: Terry puts the ball down."""
    J = A.pose_at(A.mix(A.ps(A.CROUCH, aLf=60, aRf=60, aLe=6, aRe=6), A.STAND, sstep(0.5, 1.7, u)), -11.55, 0.0, 0); C = cm(u, c.D, ((-5.6, 0.7, -3.6), (-11.4, 0.80, 0.2), 1330), ((-6.1, 0.8, -3.4), (-11.4, 0.90, 0.2), 1330), cy=560); im = pic("moscow", C, [(J, "terry", "te")], balls=[((-11.0, 0.11, 0.0),)], t=u)
    score(im, u - c.w("four") + 0.15 if u > c.w("four") - 0.15 else 0, "CHELSEA", 4, "MAN UNITED", 4, "PENS", big=1.2); illus16(im); return im
def s_fifth(u, c):
    """The fifth: from high behind the taker, the whole goal, the keeper small on his line."""
    J = A.pose_at(A.ps(A.STAND, nod=6), -14.35, 0.3, 0); C = cm(u, c.D, ((-20.4, 3.4, 2.6), (-6.0, 0.7, -0.2), 1290), ((-18.4, 2.3, 1.8), (-6.0, 0.8, -0.1), 1330), cy=415, z=1.0); im = pic("moscow", C, [(J, "terry", "te"), (A.keeper(u, 99, 0), "kgold", "k")], balls=[((-11.0, 0.11, 0.0),)], t=u, ap=0.8)
    kicker(im, "CHELSEA'S 5TH PENALTY", u); at(im, u, c.w("win") - 0.25, "SCORE = CHAMPIONS", 1490, 240, 62, YEL, name="win"); illus16(im); return im
PX0 = -11.0 - 3.52; _pp = A.penslip(A.TP, PX0, -0.27)
def _pen(t): 
    """Terry's penalty at t (the plant at A.TP): (joints, ball, trail). The ball clips the outside of the post and goes wide."""
    s = np.array([-11.0, 0.11, 0.0]); post = np.array([-0.05, 0.95, 3.88]); tk = A.TP + 0.11; J = A.penslip(t, PX0, -0.27)
    if t < tk: return J, (s, (0, 0, 0)), None
    q = (t - tk) / 0.55
    if q <= 1: return J, (fly(s, post, q, 0.25), (0, 0, -20 * q)), [fly(s, post, max(0, q - 0.35 * (1 - i / 10)), 0.25) for i in range(11)]
    v = t - tk - 0.55; return J, (post + np.array([3.2 * v, max(-0.84, -2.2 * v * v), 5.0 * v]), (0, 9 * v, -20)), None
def s_runup(u, c):
    """He runs up: behind him, low, the goal ahead."""
    te = c.w("plants") + 0.25; t = slow(u, (0, 0.05), (te, A.TP - 0.02), (te + 1, A.TP + 0.12)); J, b, tr = _pen(t); C = cm(u, c.D, ((-19.6, 1.3, -2.9), (-9.0, 0.88, 0.5), 1190), ((-17.6, 1.05, -2.5), (-9.0, 0.85, 0.5), 1260), cy=560, z=1.1); im = pic("moscow", C, [(J, "terry", "te"), (A.keeper(t, A.TP + 0.05, -2.6), "kgold", "k")], balls=[b], trail=tr, t=u, ap=1.4)
    kicker(im, "CHELSEA'S 5TH PENALTY · 4-4", u); at(im, u, c.w("plants") - 0.1, "PLANTS", 1560, 240, 62, KT.CREAM, name="pl"); illus16(im); return im
def s_slip(u, c):
    """The standing foot goes: side on, slowed down, the whole man."""
    t = slow(u, (0, A.TP - 0.10), (0.35, A.TP + 0.02), (1.7, A.TP + 0.42), (3, A.TP + 0.8)); J, b, tr = _pen(t); C = cm(u, c.D, ((-10.6, 0.5, 5.2), (-10.9, 0.72, -0.1), 1290), ((-10.2, 0.45, 4.9), (-10.6, 0.55, -0.1), 1330), cy=580); im = pic("moscow", C, [(J, "terry", "te")], balls=[b], trail=tr, t=u + 2); at(im, u, 0.30, "SLIP", 420, 250, 96, RED, name="slip"); illus16(im); return im
def s_post(u, c):
    """From behind the goal, by the post: it hits the outside and goes wide."""
    tk = A.TP + 0.11 + 0.55; hit = c.w("post", key="L34") - 0.15; t = slow(u, (0, tk - 0.42), (hit, tk), (hit + 2.6, tk + 0.9)); J, b, tr = _pen(t); C = cm(u, c.D, ((4.6, 1.15, 6.9), (-1.9, 0.98, 3.1), 1080), ((4.3, 1.1, 7.2), (-1.9, 0.95, 3.4), 1080), cy=560, z=1.05); im = pic("moscow", C, [(J, "terry", "te"), (A.keeper(t, A.TP + 0.05, -2.6), "kgold", "k")], balls=[b], trail=tr, t=u, net_front=True, net=0.22, focus=6, ap=1.2)
    at(im, u, hit, "OUTSIDE OF THE POST", 520, 236, 56, YEL, name="post"); at(im, u, c.w("wide", key="L34") - 0.1, "WIDE", 420, 346, 72, RED, name="wide"); illus16(im); return im
def s_vds(u, c):
    """United's keeper saves the last one."""
    tv = c.w("van") + 0.05; t = slow(u, (0, 0.0), (tv, 0.62), (tv + 0.7, 1.0), (tv + 2, 1.6)); K = A.keeper(t, 0.42, 2.0); s = np.array([-11.0, 0.11, 0.0]); h = A.keeper(0.42 + 0.36, 0.42, 2.0); hv = (h["handL"] + h["handR"]) / 2 + np.array([-0.16, 0.02, 0]); tk, T = 0.30, 0.48; q = (t - tk) / T
    b = s if q < 0 else fly(s, hv, q, 0.2) if q <= 1 else hv + np.array([-3.5 * (t - tk - T), max(0.11 - hv[1], 0.6 * (t - tk - T) - 4 * (t - tk - T) ** 2), 2.2 * (t - tk - T)]); tr = [fly(s, hv, max(0, q - 0.35 * (1 - i / 10)), 0.2) for i in range(11)] if 0 < q <= 1 else None
    C = cm(u, c.D, ((-6.6, 0.9, -2.4), (-0.5, 1.10, 1.0), 1080), ((-6.2, 0.8, -1.8), (-0.5, 1.05, 1.2), 1120), cy=560, z=1.0); im = pic("moscow", C, [(K, "kgreen", "k")], balls=[(b, (0, 0, -20 * t))], trail=tr, t=u, near=[], far=[], cheer=sstep(0.8, 1.1, t))
    score(im, u - c.w("six") + 0.1 if u > c.w("six") - 0.1 else 0, "MAN UNITED", 6, "CHELSEA", 5, "PENS", big=1.15); at(im, u, c.w("van") - 0.1, "VAN DER SAR SAVES FROM ANELKA", 1270, 810, 44, GREEN, name="vds"); illus16(im); srcline(im, "Sources: Wikipedia (UEFA); The National") if False else None; return im
def s_still(u, c):
    """The ball is still."""
    J = A.pose_at(A.STAND, -14.2, 0.3, 0); C = cm(u, c.D, ((-7.4, 0.5, 3.0), (-11.9, 0.72, 0.1), 1160), ((-7.9, 0.45, 2.5), (-11.9, 0.70, 0.1), 1190), cy=560); im = pic("moscow", C, [(J, "terry", "te")], balls=[((-11.0, 0.11, 0.0),)], t=u, focus=4.6, ap=1.4); at(im, u, 0.1, "THE BALL IS STILL", 470, 240, 60, KT.CREAM, name="n1"); illus16(im); return im
def s_nobody(u, c):
    """From above: nobody near him."""
    J = A.pose_at(A.STAND, -14.2, 0.3, 0)
    def ring(img, C):
        import cv2; k = eout(min(1, (u + 0.2) / 0.7)) * 5.5; q = [C.p((-13 + k * math.cos(a), 0.0, k * math.sin(a))) for a in np.linspace(0, 2 * math.pi, 90)]; o = img.copy(); cv2.polylines(o, [np.array([[p[0], p[1]] for p in q], np.int32)], True, (0.98, 0.80, 0.2), 7, cv2.LINE_AA); img[:] = img * 0.3 + o * 0.7
    C = cm(u, c.D, ((-23.0, 12.0, 6.0), (-9.6, 0.0, 0.0), 1230), ((-22.0, 13.0, 5.0), (-9.6, 0.0, 0.0), 1230), cy=540, z=1.1); im = pic("moscow", C, [(J, "terry", "te"), (A.keeper(u, 99, 0), "kgold", "k")], balls=[((-11.0, 0.11, 0.0),)], t=u + 4, under=ring, ap=0.0); at(im, u, 0.0, "NOBODY CLOSING HIM DOWN", 440, 236, 52, KT.CREAM, name="n2"); illus16(im); return im
def s_buysnothing(u, c):
    """Terry, sat on the grass: the slip bought nothing."""
    t = A.TP + 1.6 + u * 0.4; J = A.penslip(t, PX0, -0.27); p = look(J); C = cm(u, c.D, ((p[0] + 4.2, 0.95, -4.6), (p[0] + 0.3, 0.52, -0.2), 1330), ((p[0] + 3.6, 0.8, -3.9), (p[0] + 0.3, 0.50, -0.2), 1380), cy=560); im = pic("moscow", C, [(J, "terry", "te")], t=u + 7, k=1.15, sat=0.8); at(im, u, 0.05, "NOTHING TO REACH", 480, 240, 58, KT.CREAM, name="n3"); at(im, u, c.w("buys") - 0.1, "THE SLIP BUYS NOTHING", 520, 346, 58, RED, name="bn"); illus16(im); return im

# ================================================================== CHAPTER: THE VERDICT
def s_dive1(u, c):
    """A dive: nobody there, down he goes."""
    t = slow(u, (0, 0.02), (0.9, 0.5), (2.5, 1.2)); J = A.dive(t, -16.0, -1.0); C = cm(u, c.D, ((-14.6, 1.25, 5.6), (-12.8, 0.66, -0.8), 1280), ((-13.4, 1.0, 5.2), (-12.0, 0.5, -0.8), 1330), cy=560); im = pic("grey", C, [(J, "grey", "m"), (A.walk(u, -19.4, -2.8, 5, v=2.0), "t1", "d")], t=u); at(im, u, c.w("dive") - 0.1, "A DIVE", 1560, 260, 84, RED, name="ad"); illus16(im); return im
def s_dive2(u, c):
    """And then he turns to the referee."""
    t = 1.75 + u * 0.7; J = A.dive(t, -16.0, -1.0, 0); ref = A.pose_at(A.mix(A.STAND, A.ps(A.STAND, aRf=168, aRab=6, aRe=6), sstep(0.9, 1.3, u)), -7.4, -0.8, 180); C = cm(u, c.D, ((-9.6, 1.35, 6.2), (-9.5, 0.92, -0.8), 1280), ((-9.4, 1.2, 5.7), (-9.5, 0.95, -0.8), 1280), cy=580); im = pic("grey", C, [(J, "grey", "m"), (ref, "ref", "r")], t=u + 3); at(im, u, 0.05, "WANTS SOMETHING FROM THE REFEREE", W / 2, 230, 52, KT.CREAM, name="wr"); illus16(im); return im
def s_real1(u, c):
    """The real one, 28 Nov 2026: as the referee gave it."""
    im = real_still("fall", u, c.D, z=(1.16, 1.02), focus=(0.40, 0.58)); kicker(im, "REAL MADRID 1-2 ALAVÉS · 28 NOV 2026", u); at(im, u, c.w("dive") - 0.15, "GIVEN AS A DIVE", 1480, 300, 62, RED, name="gd"); return im
def s_real2(u, c):
    im = real_still("sit", u, c.D, z=(1.02, 1.12), focus=(0.7, 0.45)); at(im, u, c.w("cheating") - 0.35, "IF HE'S RIGHT,", 380, 260, 60, KT.CREAM, name="ic"); at(im, u, c.w("cheating") - 0.1, "THAT'S CHEATING", 400, 366, 60, RED, name="ic2"); return im
def s_butthe(u, c):
    acts = [("shot", _r_shot(-52, 0), 1.10), ("pass", _r_pass(-46.6, 0.8), 0.42), ("tackle", _r_tack(-41.4, 0), 0.40), ("overhead", _r_oh(-35.0, 0.4), 0.45)]
    C = cm(u, c.D, ((-51.5, 0.7, 9.6), (-48.4, 0.80, 0.0), 1000), ((-36.0, 1.0, 10.4), (-38.7, 0.95, 0.0), 960), cy=590, z=1.15); im = _row(u, c, acts, "bernabeu", C, "b"); kicker(im, "BUT THESE?", u, col=GREEN); illus16(im); return im
def s_after(u, c):
    """HE'S AFTER THE BALL: head on, at the ball, everything he has."""
    t = slow(u, (0, 0.14), (1.0, 0.46), (2.6, 0.80)); J = A.poke(t, -31.0, 0.0); q = A.poke(0.42, -31, 0)["toeL"]; k = max(0, t - 0.42); b = np.array([q[0] + 0.16 + 8 * k, 0.11, q[2] + 2.5 * k]); C = cm(u, c.D, ((-22.4, 0.42, 1.5), (-27.5, 0.62, 0.1), 1290), ((-22.8, 0.42, 1.9), (-27.2, 0.5, 0.1), 1330), cy=570)
    im = pic("paris", C, [(J, "bellrm", "bell")], balls=[(b, (0, 0, -30 * k))], t=u); at(im, u, c.w("after") - 0.05, "HE'S AFTER THE BALL", 470, 240, 62, GREEN, name="ab"); illus16(im); return im
def s_howfar(u, c):
    """And he ends up on the floor."""
    t = slow(u, (0, 0.62), (0.9, 0.92), (3, 1.6)); J = A.stretch(t, -24.0, 2.0, 0); p = look(J); C = cm(u, c.D, ((-16.6, 2.6, 6.6), (-19.6, 0.35, 2.0), 1290), ((-17.4, 1.9, 6.0), (-19.6, 0.38, 2.0), 1380), cy=560); im = pic("dusk", C, [(J, "bellrm", "bell")], balls=[((-15.6 + 2.0 * u, 0.11, 0.8 - 0.5 * u), (0, 0, -18 * u))], t=u); at(im, u, c.w("far") - 0.2, "THAT'S HOW FAR HE'LL GO", 520, 240, 58, YEL, name="hf"); illus16(im); return im
UP = [9.0, 0.10, 0.40, 0.70, 1.00, 1.30]                                     # when each of the six starts to get up; Bellingham last
def s_getup(u, c):
    """The six from the hook, up one by one."""
    men = six_men(lambda i: u - UP[i], t=u); C = cm(u, c.D, ((-23.4, 1.9, 9.9), (-24.6, 0.62, 0.4), 1130), ((-25.4, 1.6, 9.9), (-24.8, 0.75, 0.4), 1100), cy=590, z=1.0); im = pic("bernabeu", C, men, balls=[((-30.6, 0.11, 1.75),)], t=u, ap=2.2); at(im, u, c.w("no") - 0.1, "OUR ANSWER: NO", W / 2, 236, 84, GREEN, name="no"); illus16(im); return im
FOOT = A.ps(pitch=3, Lf=-3, Lk=3, Lab=8, Rab=5, Rf=52, Rk=66, aLab=13, aRab=13, aLf=-6, aRf=4, aLe=18, aRe=18)
def s_getup2(u, c):
    """Bellingham gets up last, with the ball."""
    t = max(0, (u - 0.25)) * 0.85; x, z, yaw = -30.0, 0.0, -78; g = A.getup(A.LIEUP, 9, 1.35, FOOT); b = g["toeR"] * 0.7 + g["ankR"] * 0.3; b[1] = 0.11; J = A.put(A.getup(A.LIEUP, t, 1.35, FOOT), x, z, yaw)      # up, and his foot goes on the ball
    b = A.put(dict(b=b), x, z, yaw)["b"]; others = [(A.pose_at(A.ps(A.STAND, pitch=2), -30 + 2.3 * i, 0.5 * (i % 2) - 0.4, -85), SIX[i][1], SIX[i][0]) for i in range(1, 6)]
    C = cm(u, c.D, ((-32.0, 0.75, 6.6), (-28.6, 0.70, 0.3), 1290), ((-31.2, 1.0, 5.4), (-29.2, 0.98, 0.2), 1330), cy=560, z=1.05); im = pic("bernabeu", C, [(J, "bellrm", "bell")], balls=[(b, None)], t=u + 4, far=others, focus=6.0, ap=1.6); tag(im, C, "bell", "BELLINGHAM", bg=WHITE)
    at(im, u, c.w("landing") - 0.1, "HE DOESN'T MIND THE LANDING", 1400, 240, 50, YEL, name="ml"); illus16(im); return im
def _walkoff(u):
    return [(A.walk(u + i * 0.21, -36.0 + 0.2 * (i % 2), -6.0 + 2.0 * i, 0, v=1.2), SIX[(0, 3, 1, 4, 2, 5)[i]][1], f"w{i}") for i in range(6)]
def s_who(u, c):
    """The six walk off towards the lights; the question for part three."""
    C = cm(u, c.D, ((-43.2, 1.6, -1.0), (-34.0, 1.15, -1.0), 1130), ((-42.6, 1.8, -1.0), (-32.0, 1.2, -1.0), 1130), cy=610, z=1.2); im = pic("dusk", C, _walkoff(u), t=u); at(im, u, 0.1, "WHO ELSE HITS THE DECK ON PURPOSE?", W / 2, 230, 66, YEL, name="e1"); illus16(im); return im
def s_end(u, c):
    """The end screen: every comment again on the left, part 1 on the right, room for YouTube's boxes."""
    C = cm(u, c.D, ((-43, 5.5, -1.0), (-14.0, 4.4, -1.0), 1010), ((-41, 9.5, -1.0), (-6.0, 4.8, -1.0), 1010), cy=560, z=1); im = pic("dusk", C, [], balls=[((-34, 0.11, -1.0),)], t=u + 3, ap=0.0); _wall(im, sstep(0, c.D, u) * 0.96 + 0.02, 90, 900, 2, 24)
    L = part1_card(620); put_ccard(im, L, u, 1130, 190, "p1"); at(im, u, 0.1, "PART 1", 1650, 690, 34, RED, name="p1e"); at(im, u, c.w("part") - 0.1, "PART THREE MIGHT BE YOURS", 1440, 780, 48, YEL, name="p3"); return im

# ================================================================== the list: what starts on which word. wh = a whip pan into it (another place), 0 = a hard cut (another angle of the same thing)
SHOTS = [
    ("H1", s_shot, None, 0, 0), ("H1", s_pass, "shot", 0.02, .3), ("H1", s_tackle, "tackle", 0.17, .3), ("O1", s_cunha, "matheus", -0.12, .5), ("O2", s_mbappe, "kylian", -0.05, .3), ("O2", s_pulisic, "christian", -0.05, .3), ("O2", s_dzeko, "edin", -0.05, .3), ("O2", s_welbeck, "danny", -0.05, .3),
    ("O3b", s_red, None, 0, 0), ("Q1", s_hookq, None, 0, 0), ("PR", s_views, None, 0, .5), ("PR", s_read, "views", 0.2, .5),
    ("N1", s_cheat, None, 0, 0), ("N1", s_study1, "new", -0.15, .5), ("N1", s_study2, "counted", -0.15, 0), ("N2", s_filling, None, 0, 0), ("N2", s_ten, "nearly", -0.3, .5), ("N3", s_goalup, None, 0, .5), ("N3", s_100v134, "players", -0.05, .5),
    ("N4", s_waste, None, 0, .5), ("N4", s_faking, "but", -0.1, .5), ("N5", s_notice, None, 0, .5), ("N5", s_fourways, "after", -0.1, .5), ("N6", s_getshim, None, 0, .5),
    ("L08", s_forward, None, 0, 0), ("L08", s_angle, "angle", -0.5, .5), ("L09", s_landing, None, 0, .5), ("L09", s_net, "and", -0.05, .5), ("L11", s_dot, None, 0, .5), ("L12", s_over, None, 0, .5), ("L12", s_outside, "move", -0.05, .5),
    ("L13", s_threeways, None, 0, .5), ("L13", s_past, "push", 0.1, .5), ("L14", s_most, None, 0, .5), ("L14", s_giveup, "they", -0.05, 0), ("L15", s_dont, None, 0, .5), ("L15", s_allin, "all", -0.35, .5),
    ("L23", s_euro, None, 0, .5), ("L23", s_down, "england", -0.05, 0), ("L24", s_oh1, None, 0, 0), ("L24", s_oh2, "kick", 0.15, 0), ("L25", s_flat, None, 0, 0), ("L26", s_rather, None, 0, .5), ("L26", s_missit, "stay", -0.12, .5),
    ("N7", s_lottery, None, 0, 0), ("N7", s_hardly, "another", -0.05, .5), ("L27", s_caught, None, 0, .5), ("L27", s_staysup, "cunha", -0.1, 0), ("L27", s_needs, "when", -0.2, .5),
    ("L29", s_spot, None, 0, 0), ("L29", s_penq, "why", -0.1, .5), ("L30", s_terry, None, 0, .5), ("L31", s_moscow, None, 0, .5), ("L31", s_lineup, "chelsea", -0.1, 0), ("L32", s_44, None, 0, 0), ("L32", s_fifth, "chelsea's", -0.05, 0),
    ("L33", s_runup, None, 0, 0), ("L33", s_slip, "goes", -0.35, 0), ("L34", s_post, "hits", -0.15, 0), ("L35", s_vds, None, 0, 0), ("L39", s_still, None, 0, 0), ("L39", s_nobody, "nobody", -0.1, 0), ("L39", s_buysnothing, "there's", -0.05, 0),
    ("D1", s_dive1, None, 0, 0), ("D1", s_dive2, "get", -0.25, 0), ("N8", s_real1, None, 0, 0), ("N8", s_real2, "right", -0.35, 0), ("N9", s_butthe, None, 0, 0), ("N9", s_after, "he's", -0.1, .5), ("N9", s_howfar, "floor", -0.3, .5),
    ("N10", s_getup, None, 0, .5), ("N10", s_getup2, "partly", 0.0, 0), ("L42", s_who, None, 0, .5), ("L42", s_end, "comments", 0.35, 0)]
def build_list():
    out = []; B = S5.B
    for key, fn, wd, off, wh in SHOTS:
        t = (0.0 if key == "H1" else B.S(key) - 0.12) if wd is None else B.wt(key, wd) + off
        out.append(dict(start=t, fn=fn, name=fn.__name__[2:], key=key, whip=wh))
    out.sort(key=lambda s: s["start"]); return out
