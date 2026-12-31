"""The shapes the clean places are made of (30 Dec 2026). Each draws one plain, softly lit thing on a Sheet (smooth.py): s, where it stands (x, base y),
how big, its three colours from shade to light, and sometimes a second set of colours for what is on it."""
from smooth import *
mixc = lambda a, b, t: rgb(a) * (1 - t) + rgb(b) * t if isinstance(a, str) and isinstance(b, str) else (rgb(a) if isinstance(a, str) else a) * (1 - t) + (rgb(b) if isinstance(b, str) else b) * t
hexs = lambda c: "#" + "".join(f"{int(round(float(np.clip(v, 0, 1)) * 255)):02x}" for v in c)
import colorsys
def R(c, k=1.0):
    """Shade, colour, light: the shade is a deeper version of the same colour leaning to violet, the light leans to yellow. Never grey, never black."""
    c = rgb(c) if isinstance(c, str) else c; h, l, s = colorsys.rgb_to_hls(*np.clip(c, 0, 1)); cool = lambda h, to, k: (h + ((to - h + .5) % 1 - .5) * k) % 1
    return (np.array(colorsys.hls_to_rgb(cool(h, .74, .10 * k), l * (1 - .24 * k), min(1, s * 1.02))), c, np.array(colorsys.hls_to_rgb(cool(h, .15, .10 * k), 1 - (1 - l) * (1 - .36 * k), s)))
def T(s, x, y0, y1, w0, w1, cs, r=.12, vt=.3, hl=.26, soft=0, k=1.0, off=0):
    """A post, a box, a cone: w0 half wide at the foot, w1 at the top."""
    h = y1 - y0; dx = s.dx(x); f = np.clip((s.Y - y0) / h, 0, 1); hw = w0 + (w1 - w0) * f; c = 1 / math.hypot(1, (w1 - w0) / h); r = min(r, max(min(w0, w1), .02), h / 2); a, b = (np.abs(dx) - hw + r) * c, np.abs(s.Y - (y0 + y1) / 2) - h / 2 + r
    s.lay(np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r, ramp(cs, .5 + off - hl * dx / max(w0, w1) + vt * (f - .5)), soft, k)
def arch(s, x, y0, y1, w, cs, k=1.0, vt=.35, soft=0): dx = s.dx(x); s.lay(np.where(s.Y > y1, np.hypot(dx, s.Y - y1) - w, np.maximum(np.abs(dx) - w, y0 - s.Y)), ramp(cs, .5 + vt * (s.Y - (y0 + y1) / 2) / (y1 - y0 + w) - .1 * dx / w), soft, k)
def ring(s, x, y, r, w, cs, k=1.0): dx = s.dx(x); q = np.hypot(dx, s.Y - y); s.lay(np.abs(q - r) - w, ramp(cs, .5 + .3 * (s.Y - y) / r - .2 * dx / r), 0, k)
def seg(s, x0, y0, x1, y1, w, cs, w1=None):
    dx = s.dx(x0); vx, vy = x1 - x0, y1 - y0; t = np.clip((dx * vx + (s.Y - y0) * vy) / (vx * vx + vy * vy), 0, 1); W = w + ((w if w1 is None else w1) - w) * t; s.lay(np.hypot(dx - t * vx, s.Y - y0 - t * vy) - W, ramp(cs, .35 + .4 * t))
def lens(s, x, y, a, L, w, cs, sag=0):
    dx, dy = s.dx(x), s.Y - y; u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a); t = np.clip(u / L, 0, 1); v = v + sag * t * t; s.lay(np.where((u > 0) & (u < L), np.abs(v) - w * np.sin(math.pi * np.clip(t, .02, .98)) ** .7, np.hypot(np.where(u < 0, u, u - L), v)), ramp(cs, .3 + .5 * t + .2 * np.sign(v)))
def glow(s, x, y, r, c, k=.6): s.lay(s.X * 0 - 9, c, 0, k * np.clip(1 - np.hypot(s.dx(x), s.Y - y) / r, 0, 1) ** 1.6)
def peak(s, x, b, w, h, cs, cap=None, top=.06):
    dx = s.dx(x); f = np.clip((s.Y - b) / h, 0, 1); hw = w * (top + (1 - top) * (1 - f) ** 1.45); d = np.maximum(np.abs(dx) - hw, s.Y - b - h) * .62; t = .3 + .45 * f - .22 * dx / hw; s.lay(d, ramp(cs, t), .1)
    if cap: s.lay(np.maximum(d, b + h * .62 + .055 * h * np.sin(dx / hw * 7 + x) - s.Y), ramp(cap, .5 - .4 * dx / hw), .06)
def pine(s, x, b, h, cs, cap=None):
    w = h * .27; T(s, x, b - .3, b + h * .25, w * .16, w * .16, ("#5a3c50", "#7a5058", "#946460"))
    for i in range(3):
        y0 = b + h * (.12 + .25 * i); ww = w * (1 - .24 * i); hh = h * (.50 - .06 * i); T(s, x, y0, y0 + hh, ww, ww * .08, cs, h * .035, .5)
        if cap: T(s, x, y0 + hh * .52, y0 + hh * 1.01, ww * .56, ww * .07, cap, h * .03, .3)
def tree(s, x, b, h, cs, fl=None, seed=0):
    r = h * .3; T(s, x, b - .4, b + h * .55, h * .07, h * .045, ("#8a5a58", "#a87060", "#c89070"))
    for ox, oy, k in ((-.75, .0, .62), (.78, -.02, .6), (-.35, .45, .72), (.42, .42, .7), (0, .05, .8)): lump(s, x + ox * r, b + h * .62 + oy * r, r * k, r * k * .92, cs)
    if fl: Q = np.random.RandomState(seed); [lump(s, x + math.cos(a) * r * q, b + h * .68 + math.sin(a) * r * q * .75, h * .035, h * .035, fl) for a, q in zip(Q.uniform(0, 6.28, 9), Q.uniform(.2, 1.1, 9))]
def bare(s, x, b, h, cs): seg(s, x, b - .4, x + h * .05, b + h * .6, h * .06, cs, h * .035); [seg(s, x + h * .04 * k, b + h * y, x + h * (.04 * k + dx), b + h * (y + dy), h * .032, cs, h * .012) for k, y, dx, dy in ((.5, .38, -.28, .3), (.7, .45, .3, .34), (.9, .58, -.12, .42), (.9, .58, .12, .36))]
def palm(s, x, b, h, cs, tr=("#a8705a", "#cc9468", "#ecbc84"), lean=.16):
    P = [(x + lean * h * (i / 6) ** 1.6, b - .3 + (h + .3) * i / 6) for i in range(7)]; [seg(s, *P[i], *P[i + 1], h * (.05 - .003 * i), tr) for i in range(6)]; tx, ty = P[-1]
    for a, k in ((2.75, .9), (.4, .9), (2.2, .85), (.95, .85), (3.35, .7), (-.2, .7)): lens(s, tx, ty, a, h * .46 * k, h * .075, cs, h * .16 * (1 if math.cos(a) > 0 else -1))
    [lump(s, tx + o * h * .045, ty - h * .04, h * .038, h * .038, tr) for o in (-1, 1)]
def mesa(s, x, b, w, h, cs, n=4):
    for i in range(n): k = [0, -.10, .05, -.05, .08][(i + int(x)) % 5]; T(s, x + k * w * .4, b + h * i / n - .1, b + h * (i + 1) / n, w * (1 - .13 * i / n + k), w * (.97 - .13 * (i + 1) / n + k), cs, h * .06, .22, .22, 0, 1, -.08 + .13 * (i % 2))
def roof(s, x, y, w, h, cs): T(s, x, y, y + h, w, w * .05, cs, h * .05, .3, .34)
def tower(s, x, b, w, h, cs, rf=None, win=None, cone=True):
    T(s, x, b - 1, b + h, w, w, cs, .1); T(s, x, b + h - w * .5, b + h, w * 1.18, w * 1.18, cs, .1, .2, .26, 0, 1, .08)
    if cone and rf: roof(s, x, b + h - .05, w * 1.45, w * 2.6, rf)
    else: [T(s, x + o * w * .86, b + h - .05, b + h + w * .38, w * .24, w * .24, cs, .06, .2, .1, 0, 1, .08) for o in (-1, 0, 1)]
    if win: [arch(s, x + o * w * .42, b + h * k, b + h * k + w * .38, w * .17, win) for o, k in ((0, .7), (-1, .42), (1, .42))]
def house(s, x, b, w, h, cs, rf, win, cap=None):
    T(s, x + w * .5, b + h, b + h * 1.75, w * .12, w * .12, cs); T(s, x, b - 1, b + h, w, w, cs, .08, .2, .12); roof(s, x, b + h - .1, w * 1.22, h * .85, rf)
    if cap: T(s, x, b + h + h * .22, b + h + h * .8, w * .86, w * .07, cap, h * .06, .2)
    for ox, oy in ((-.5, .5), (.5, .5), (0, 1.12)): q = w * .16 if oy < 1 else w * .12; T(s, x + ox * w, b + h * oy, b + h * oy + q * 2.3, q, q, win, .06, .3, .1)
def stack(s, x, b, w, h, cs, band, smoke=None):
    T(s, x, b - 1, b + h, w, w * .72, cs, .1); [T(s, x, b + h * k, b + h * k + w * .4, w * (1.08 - .28 * k), w * (1.06 - .28 * k), band, .1, .1) for k in (.55, .93)]
    if smoke: [lump(s, x + w * (.4 * i), b + h + w * (1.0 + .95 * i), w * (.8 + .22 * i), w * (.65 + .16 * i), smoke) for i in range(4)]
def tank(s, x, b, w, h, cs, band): dome(s, x, b + h * .72, w, h * .3, cs, 2.2); T(s, x, b - 1, b + h * .78, w, w, cs, .1, .1, .32); [T(s, x, b + h * k, b + h * k + h * .05, w * 1.04, w * 1.04, band, .05, .1, .32) for k in (.2, .72)]
def gear(s, x, y, r, cs, hub, n=10): dx, dy = s.dx(x), s.Y - y; q = np.hypot(dx, dy); a = np.arctan2(dy, dx); tth = r * (1 + .10 * np.clip(np.sin(a * n) * 3, -1, 1)); s.lay(np.maximum(q - tth, r * .34 - q), ramp(cs, .5 + .28 * dy / r - .2 * dx / r)); ring(s, x, y, r * .62, r * .05, (cs[0], cs[0], cs[1])); ring(s, x, y, r * .36, r * .08, hub)
def wheel(s, x, y, r, cs, cab, lights=None):
    seg(s, x, y, x - r * .5, y - r * 1.5, r * .05, cs); seg(s, x, y, x + r * .5, y - r * 1.5, r * .05, cs); [seg(s, x, y, x + math.cos(i * math.pi / 5) * r, y + math.sin(i * math.pi / 5) * r, r * .018, cs) for i in range(10)]; ring(s, x, y, r, r * .04, cs); ring(s, x, y, r * .72, r * .02, cs); lump(s, x, y, r * .12, r * .12, cab[0])
    for i in range(10): a = i * math.pi / 5; lump(s, x + math.cos(a) * r, y + math.sin(a) * r - r * .06, r * .1, r * .1, cab[i % len(cab)])
def tent(s, x, b, w, h, a, c, flag, n=8):
    dx = s.dx(x); f = np.clip((s.Y - b) / h, 0, 1); lo = f < .42; hw = np.where(lo, w * (1 - .1 * f / .42), w * 1.12 * np.clip((1 - f) / .58, 0, 1) ** 1.35 + w * .015); d = np.maximum(np.abs(dx) - hw, np.maximum(s.Y - b - h, b - 1 - s.Y)) * .75; u = np.clip(dx / np.maximum(hw, .01), -1, 1); k = np.floor((np.arcsin(u) / math.pi + .5) * n) % 2 == 0; t = .55 - .3 * u + .1 * f; s.lay(d, np.where(k[..., None], ramp(a, t), ramp(c, t))); T(s, x, b + h * .39, b + h * .45, w * 1.12, w * 1.12, flag, .1, .1); seg(s, x, b + h, x, b + h * 1.16, w * .02, flag); lens(s, x, b + h * 1.12, .1, w * .3, h * .035, flag)
def coaster(s, y, amps, cs, light, dy=.5):
    f = lambda X: y + sum(a * np.sin(X / s.W * 2 * math.pi * k + p) for a, k, p in amps); Y = f(s.X); g = np.gradient(Y, axis=1) / (s.W / s.px); c = 1 / np.sqrt(1 + g * g)
    j = np.abs((s.X + .75) % 1.5 - .75); s.lay(np.maximum(j - .07, s.Y - Y), cs[1], 0, .8); s.lay(np.maximum(np.abs((s.Y % 3) - 1.5) - .05, s.Y - Y), cs[1], 0, .6); s.lay(np.abs(s.Y - Y) * c - .22, cs[2])
    for x in np.arange(.5, s.W, s.W / 60): lump(s, x, float(f(x)) + dy, .2, .2, light)
def rib(s, x, b, r, cs, w=.09): dx = s.dx(x); q = np.hypot(dx, (s.Y - b) * .82); a = np.clip((s.Y - b) / r, 0, 1.3); s.lay(np.maximum(np.abs(q - r) - r * w * (1.25 - .5 * a), b - 1 - s.Y), ramp(cs, .4 + .4 * a - .2 * dx / r))
def horn(s, x, b, w, h, cs, lean=.3): f = np.clip((s.Y - b) / h, 0, 1); dx = s.dx(x) - lean * h * f * f; hw = w * (1 - f) ** .8 + .02; s.lay(np.maximum(np.maximum(np.abs(dx) - hw, s.Y - b - h) * .85, b - 1 - s.Y), ramp(cs, .3 + .5 * f - .25 * dx / w), .04)
def gem(s, x, b, w, h, cs, lean=0):
    dx = s.dx(x) - lean * (s.Y - b); f = np.clip((s.Y - b) / h, 0, 1); hw = np.where(f < .7, w * (.72 + .4 * f), w * np.clip((1 - f) / .3, 0, 1)); u = dx / w; s.lay(np.maximum(np.maximum(np.abs(dx) - hw, s.Y - b - h) * .8, b - .5 - s.Y), ramp(cs, np.where(u < -.28, .78, np.where(u < .32, .98, .32)) - .3 * (1 - f)), .05)
def clock(s, x, b, w, h, cs, rf, face): T(s, x, b - 1, b + h, w, w, cs, .1); T(s, x, b + h * .52, b + h, w * 1.15, w * 1.15, cs, .15, .2, .26, 0, 1, .06); roof(s, x, b + h - .05, w * 1.4, w * 1.9, rf); y = b + h * .76; r = w * .78; lump(s, x, y, r, r, rf); lump(s, x, y, r * .84, r * .84, face); seg(s, x, y, x, y + r * .6, r * .06, rf); seg(s, x, y, x + r * .42, y + r * .12, r * .06, rf); [arch(s, x + o * w * .45, b + h * .2, b + h * .3, w * .2, face) for o in (-1, 1)]
def cake(s, x, b, w, h, cs, ice, tiers=3, candle=None):
    for i in range(tiers):
        y0, y1 = b + h * i / tiers, b + h * (i + 1) / tiers; ww = w * (1 - .27 * i); T(s, x, y0 - (1 if not i else 0), y1, ww, ww, cs, .25, .1, .3); dx = s.dx(x); low = y1 - h / tiers * (.38 + .12 * np.sin(dx / ww * 9 + i)); q = np.maximum(np.abs(dx) - ww * 1.05, np.maximum(s.Y - y1 - h * .02, low - s.Y)); s.lay(q, ramp(ice, .6 - .28 * dx / ww), .12)
    if candle: [(T(s, x + o * w * .16, b + h, b + h * 1.16, w * .035, w * .035, ice, .04), glow(s, x + o * w * .16, b + h * 1.24, w * .5, candle[1], .5), lump(s, x + o * w * .16, b + h * 1.22, w * .05, w * .09, candle)) for o in (-1, 0, 1)]
def scoop(s, x, b, r, flav, cone=None):
    if cone: T(s, x, b - 1, b + r * .5, r * .5, r * .9, cone, .1)
    y = b + r * .8
    for i, f in enumerate(flav): q = r * (1 - .16 * i); lump(s, x, y, q, q * .92, f); [lump(s, x + o * q * .5, y - q * .62, q * .34, q * .3, f) for o in (-1.4, -.45, .5, 1.4)]; y += q * 1.12
    lump(s, x, y - r * .1, r * .2, r * .2, ("#d02850", "#ff5a78", "#ffb0b8"))
def lolly(s, x, b, r, h, a, c): seg(s, x, b - 1, x, b + h, r * .1, ("#e8d8e8", "#fff4fa", "#ffffff")); dx, dy = s.dx(x), s.Y - b - h; q = np.hypot(dx, dy); an = np.arctan2(dy, dx); k = np.sin(an * 3 + q / r * 7) > 0; t = .5 + .3 * dy / r - .2 * dx / r; s.lay(q - r, np.where(k[..., None], ramp(a, t), ramp(c, t)))
def crane(s, x, b, h, w, cs): [seg(s, x + o, b - 1, x + o * .8, b + h, .12, cs) for o in (-.7, .7)]; [seg(s, x - .7, b + y, x + .7, b + y + h / 6, .07, cs) for y in np.arange(0, h - .1, h / 6)]; seg(s, x - w * .35, b + h, x + w, b + h, .2, cs); seg(s, x, b + h * 1.2, x + w * .9, b + h, .07, cs); seg(s, x, b + h * 1.2, x - w * .3, b + h, .07, cs); seg(s, x, b + h, x, b + h * 1.2, .16, cs); seg(s, x + w * .75, b + h, x + w * .75, b + h * .55, .06, cs); T(s, x + w * .75, b + h * .42, b + h * .55, .9, .9, cs)
def island(s, x, y, w, cs, top): [(lambda q, ww, hh: (lambda dx, f: s.lay(np.maximum(np.maximum(np.abs(dx) - ww * np.sqrt(np.clip(1 - f, 0, 1)) ** 1.3, s.Y - y) * .8, y - hh - s.Y), ramp(cs, .75 - .5 * f - .25 * dx / ww), .05))(s.dx(q), np.clip((y - s.Y) / hh, 0, 1)))(x + o * w, k * w, d * w) for o, k, d in ((.42, .56, .7), (-.45, .52, .62), (0, .8, 1.15))]; lump(s, x, y, w * 1.04, w * .17, top)
def ship(s, x, b, h, cs, sail): seg(s, x, b - 1, x + h * .05, b + h, h * .028, cs); seg(s, x - h * .26, b + h * .78, x + h * .34, b + h * .8, h * .016, cs); dx, f = s.dx(x + h * .04), np.clip((s.Y - b - h * .36) / (h * .42), 0, 1); s.lay(np.maximum(np.abs(dx) - h * (.29 - .05 * np.sin(f * math.pi)), np.maximum(s.Y - b - h * .78, b + h * (.36 + .04 * np.sin(dx / h * 26)) - s.Y)), ramp(sail, .35 + .4 * f - .5 * dx / h))
def fall(s, x, b, w, h, cs): dx = s.dx(x); s.lay(np.maximum(np.abs(dx) - w - .06 * w * np.sin(s.Y * 1.3), np.maximum(s.Y - b - h, b - 1 - s.Y)), ramp(cs, .55 + .3 * np.sin(dx / w * 7) * .8), .1); [lump(s, x + o * w * .8, b + .2, w * .5, w * .32, cs) for o in (-1, 1, 0)]
def mill(s, x, b, h, cs, rf, sail): T(s, x, b - 1, b + h, h * .2, h * .13, cs, .1); dome(s, x, b + h - .1, h * .15, h * .14, rf, 2, floor=True); [(seg(s, x, b + h, x + math.cos(a) * h * .62, b + h + math.sin(a) * h * .62, h * .015, rf), lens(s, x + math.cos(a) * h * .14, b + h + math.sin(a) * h * .14, a, h * .48, h * .055, sail)) for a in (.5, 2.07, 3.64, 5.21)]; lump(s, x, b + h, h * .04, h * .04, rf)
def glass(s, x, b, w, h, fr, pane): T(s, x, b - 1, b + h * .6, w, w, pane, .1, .3, .1, 0, .9); T(s, x, b + h * .58, b + h, w, w * .5, pane, .2, .3, .1, 0, .9); [T(s, x + o * w * .33, b - 1, b + h * .6, .1, .1, fr, .05) for o in (-3, -2, -1, 0, 1, 2, 3)]; [T(s, x, b + h * k, b + h * k + .24, w * q, w * q, fr, .1) for k, q in ((.3, 1.02), (.58, 1.05), (.97, .54))]; [seg(s, x + o * w * .33, b + h * .6, x + o * w * .165, b + h, .08, fr) for o in (-3, -2, -1, 0, 1, 2, 3)]
def bean(s, x, h, w, cs, lf):
    c = lambda y, p: w * 1.5 * np.sin(y * .42 + p); y = np.minimum(s.Y, h)
    for p in (0, 3.14): dx = s.dx(x) - c(y, p); s.lay(np.maximum((np.abs(dx) - w * (1 - .45 * y / h)) * .8, s.Y - h), ramp(cs, .5 - .35 * dx / w + .2 * y / h))
    for i, yy in enumerate(np.arange(2.5, h - 1, 3.4)): a = .5 if i % 2 else 2.64; lens(s, x + c(yy, 0) * .5, yy, a, w * 5.2, w * 1.35, lf, w * 1.1 * (1 if i % 2 else -1))
def sea(s, y, cs, foam=None): s.lay(s.Y - y, ramp(cs, (s.Y / y))); [T(s, x, y - k - .1, y - k, w, w, foam, .05, 0, 0, 0, .7) for x, k, w in ((s.W * .1, .9, s.W * .035), (s.W * .34, 1.6, s.W * .05), (s.W * .58, .8, s.W * .03), (s.W * .8, 2, s.W * .045))] if foam else None
def ribbon(s, y, amp, h, c1, c2, p=0, k=.75): Y = y + amp * np.sin(s.X / s.W * 4 * math.pi + p) + amp * .5 * np.sin(s.X / s.W * 10 * math.pi + p * 2); f = (s.Y - Y) / h; s.lay(s.X * 0 - 9, ramp((c1, c1, c2), f), 0, k * sm(-.04, .1, f) * sm(1, .15, f))
def stars(s, n, c, seed=1, y0=.4): Q = np.random.RandomState(seed); [lump(s, x, y, r, r, (c, c, c)) for x, y, r in zip(Q.uniform(0, s.W, n), Q.uniform(s.H * y0, s.H * .97, n), Q.uniform(.05, .12, n) * s.W / 64)]
# inside
def drops(s, cs, seed=0, n=9, L=.35):
    Q = np.random.RandomState(seed)
    for i in range(n): x = (i + Q.uniform(-.25, .25)) * s.W / n; w = s.W / n * Q.uniform(.22, .42); l = s.H * L * Q.uniform(.5, 1.2); T(s, x, s.H - l, s.H + 1, w * .1, w * 1.4, cs, w * .1, .1, .3)
    T(s, 0, s.H * .965, s.H + 1, s.W, s.W, cs, .1, 0, 0)
def column(s, x, w, cs, cap): T(s, x, -1, s.H + 1, w, w, cs, .05, .1, .32); [T(s, x, y, y + w * .5, w * 1.32, w * 1.32, cap, w * .12, .2) for y in (s.H * .25, s.H * .86)]
def pipe(s, y, r, cs, joints, x=None): (s.lay(np.abs(s.Y - y) - r, ramp(cs, .5 + .45 * (s.Y - y) / r)), [T(s, q, y - r * 1.2, y + r * 1.2, r * .3, r * .3, cs, r * .1, .8, 0) for q in joints]) if x is None else (T(s, x, -1, s.H + 1, r, r, cs, .02, 0, .45), [T(s, x, q, q + r * .6, r * 1.2, r * 1.2, cs, r * .1, .1, .45) for q in joints])
def curtain(s, x0, x1, cs, tie=None, y0=-1): w = x1 - x0; dx = s.dx((x0 + x1) / 2); f = np.sin(dx * 2 * math.pi / 1.55 + .5 * np.sin(s.Y * .2)); s.lay(np.maximum(np.abs(dx) - w / 2, y0 - s.Y), ramp(cs, .48 + .36 * f + .1 * (s.Y / s.H - .5))); (T(s, (x0 + x1) / 2, s.H * .42, s.H * .42 + .5, w / 2 + .1, w / 2 + .1, tie, .15) if tie else None)
def swag(s, y, d, n, cs, gold): W = s.W / n; u = (s.X % W) / W; low = y - d * np.sin(u * math.pi) ** .8; s.lay(low - s.Y, ramp(cs, .5 + .3 * np.sin((s.Y - low) * 5))); s.lay(np.abs(s.Y - low) - .14, gold)
def banner(s, x, y, w, h, cs, em): dx = s.dx(x); low = y - h + np.abs(dx) / w * -h * .0 + (1 - np.abs(dx) / w) * -h * .14; s.lay(np.maximum(np.abs(dx) - w, np.maximum(s.Y - y, low - s.Y)), ramp(cs, .5 - .2 * dx / w + .15 * np.sin(dx / w * 5))); T(s, x, y - .1, y + .28, w * 1.2, w * 1.2, em, .1); lump(s, x, y - h * .5, w * .5, w * .5, em); lump(s, x, y - h * .5, w * .3, w * .3, cs)
def candel(s, x, y, w, cs, fl): seg(s, x, y, x, s.H + 1, .06, cs); dx = s.dx(x); q = np.hypot(dx / w, (s.Y - y - w * .3) / (w * .5)); s.lay(np.maximum(np.abs(q - 1) * w * .5 - .12, s.Y - y - w * .3), cs[1]); [(glow(s, x + o * w, y + w * .6, w * 1.1, fl[1], .45), T(s, x + o * w, y + w * .22, y + w * .5, w * .06, w * .06, ("#e8d8c0", "#fff0dc", "#ffffff"), .03), lump(s, x + o * w, y + w * .62, w * .07, w * .13, fl)) for o in (-1, -.5, 0, .5, 1)]
def bulbs(s, y, d, n, c, dots=9): W = s.W / n; u = (s.X % W) / W; s.lay(np.abs(s.Y - y + d * 4 * u * (1 - u)) - .05, c[0]); [(glow(s, (i + (j + .5) / dots) * W, y - d * 4 * ((j + .5) / dots) * (1 - (j + .5) / dots) - .2, .9, c[1], .4), lump(s, (i + (j + .5) / dots) * W, y - d * 4 * ((j + .5) / dots) * (1 - (j + .5) / dots) - .2, .2, .24, c)) for i in range(n) for j in range(dots)]
def shroom(s, x, b, h, cs, st, dot=None): T(s, x, b - .5, b + h * .6, h * .13, h * .09, st, .1); dx = s.dx(x) / (h * .46); dy = (s.Y - b - h * .5) / (h * .5); r = np.hypot(dx, dy); s.lay(np.maximum((r - 1) * h * .46, (b + h * .5 - s.Y) - h * .02), ramp(cs, .4 + .5 * dy - .22 * dx), .02); [lump(s, x + o * h * .46, b + h * y, h * q, h * q * .8, dot) for o, y, q in ((-.45, .68, .07), (.1, .84, .08), (.55, .64, .055))] if dot else None
def coral(s, x, b, h, cs): [(seg(s, x, b - .4, x + dx * h * .55, b + dy * h * .55, h * .08, cs, h * .06), seg(s, x + dx * h * .55, b + dy * h * .55, x + dx * h * .55 + ex * h, b + dy * h * .55 + ey * h, h * .06, cs, h * .05)) for dx, dy, ex, ey in ((-.5, .8, -.05, .34), (.5, .75, .06, .36), (0, 1, .0, .42), (-.5, .8, .16, .28), (.5, .75, -.16, .3))]
def weed(s, x, b, h, w, cs): f = np.clip((s.Y - b) / h, 0, 1); dx = s.dx(x) - w * 1.3 * np.sin(f * 7 + x); s.lay(np.maximum((np.abs(dx) - w * (1 - f) ** .6) * .75, np.maximum(s.Y - b - h, b - 1 - s.Y)), ramp(cs, .25 + .55 * f - .2 * dx / w))
# walls of a room, very quiet
def wall_(s, kind, cs, seed=0):
    v = s.Y / s.H; g = ramp((mixc(cs[1], cs[0], .15), cs[1], mixc(cs[1], cs[0], .6), mixc(cs[0], cs[0] * .8, 1)), v); s.lay(s.X * 0 - 9, g); hi, lo = mixc(cs[1], cs[2], .30), mixc(cs[1], cs[0], .55)
    if kind == "rock":
        Q = np.random.RandomState(seed)
        for i in range(15): x, y, r = Q.uniform(0, s.W), Q.uniform(2, s.H * .85), Q.uniform(2, 5); dx, dy = s.dx(x) / r, (s.Y - y) / (r * .72); q = (np.abs(dx) ** 2.5 + np.abs(dy) ** 2.5) ** .4; s.lay((q - 1) * r * .7, hi, .3, .34 * sm(-1, .9, dy - dx * .3) * (1 - v * .7))
    elif kind == "brick": h, w = 1.6, 4.0; r = np.floor(s.Y / h); u = (s.X + (r % 2) * w / 2) % w; d = np.maximum(np.abs(u - w / 2) - w / 2 + .12, np.abs(s.Y % h - h / 2) - h / 2 + .12); s.lay(-d - .02, lo, .06, .42); z = np.sin((r * 37 + np.floor((s.X + (r % 2) * w / 2) / w) % (s.W / w) * 17.3)) * .5 + .5; s.lay(d + .1, hi, .1, (z > .72) * .32 * (1 - v * .6))
    elif kind == "plank": u = s.X % 4; s.lay(np.minimum(u, 4 - u) - .1, lo, .05, .6); s.lay(np.abs(s.Y - s.H * .55) - .6, hi, .05, .5)
    elif kind == "tile": u, w = s.X % 2, s.Y % 2; s.lay(np.minimum(np.minimum(u, 2 - u), np.minimum(w, 2 - w)) - .06, hi, .04, .55)
    elif kind == "stripe": u = (s.X % 4) - 2; s.lay(np.abs(u) - 1, hi, .1, .5 * (1 - v * .6))
    elif kind == "panel": u, w = s.X % 8, s.Y % 6.4; d = np.minimum(np.minimum(u, 8 - u), np.minimum(w, 6.4 - w)); s.lay(d - .1, lo, .06, .6); s.lay(np.hypot(np.abs(np.abs(u - 4) - 3.4), np.abs(np.abs(w - 3.2) - 2.6)) - .14, hi, .04, .9)
def window(s, x, y, w, h, fr, light, bars=True, beam=.25):
    arch(s, x, y, y + h, w * 1.2, fr); arch(s, x, y + w * .1, y + h, w, light, 1, .5)
    if bars: T(s, x, y, y + h + w, w * .06, w * .06, fr); [T(s, x, y + h * k, y + h * k + w * .12, w, w, fr, .02) for k in (.33, .75)]
    T(s, x, y - w * .22, y + w * .1, w * 1.38, w * 1.38, fr, .1); glow(s, x, y + h * .5, w * 3.2, light[2], beam)
def hole(s, x, y, w, h, light): dx, dy = s.dx(x) / w, (s.Y - y) / h; r = (np.abs(dx) ** 2.2 + np.abs(dy) ** 2.2) ** .45 + .05 * np.sin(np.arctan2(dy, dx) * 5 + x); s.lay((r - 1) * min(w, h), ramp(light, .5 + .4 * dy), .2)
