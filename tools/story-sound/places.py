"""The places of "Half Each": one quiet loop each, that nobody should notice until it stops.

    VSCO_DIR=/path/to/VSCO-2-CE python3 tools/story-sound/make.py places

Made in code, with a few real recordings from the CC0 library VSCO 2 CE (a chain, a wood click, a rumble of outside air)
and, for the big crowds, the grain of the game's own crowd recordings. A sound that would be noticed the second time
round (a dog, a train, a glass) is never in the loop: it is a small file of its own in objects.py, played now and then.
"""
import os
import numpy as np
import kit
from kit import SR, rng, n_of, t_axis, db, white, shape, lp, hp, bp, curve, slow, reson, env, fades, add, norm, rms, room, verb

LIB = os.environ.get("VSCO_DIR", "")
def lib(p):
    if not os.path.isdir(LIB):
        raise SystemExit("Set VSCO_DIR to a copy of github.com/sgossner/VSCO-2-CE first (see make.py).")
    return kit.read(os.path.join(LIB, p))


game = lambda n: kit.read(os.path.join(kit.OUT, n + ".mp3"))


# ── rain ─────────────────────────────────────────────────────────────────
def drops(n, rate, kinds, r, spread=0.85, wander=None):
    """Thousands of single drops on a ring of n samples. kinds: the sounds one drop can make; each drop has its own
    size (most are small, a few are not)."""
    out = np.zeros(n)
    per = rate * n / SR / len(kinds)
    for k in kinds:
        m = r.poisson(per)
        at = r.integers(0, n, m)
        g = np.exp(r.normal(0, spread, m)) * r.choice([-1, 1], m)
        if wander is not None:
            g = g * wander[at]
        tr = np.zeros(n); np.add.at(tr, at, g)
        K = np.zeros(n); K[:len(k)] = k
        out += np.fft.irfft(np.fft.rfft(tr) * np.fft.rfft(K), n)
    return out


def grass_drop(r):
    """A drop on wet grass: a tiny soft tick, most of it high."""
    d = r.uniform(0.0015, 0.006); n = n_of(0.03)
    c = np.exp(r.uniform(np.log(1300), np.log(7500)))
    return bp(white(n, r) * np.exp(-np.arange(n) / SR / d), c * 0.6, c * 1.5, 2) * (2500 / c) ** 0.35


def leaf_drop(r):
    n = n_of(0.04); d = r.uniform(0.004, 0.011); c = r.uniform(420, 1300)
    return bp(white(n, r) * np.exp(-np.arange(n) / SR / d), c * 0.6, c * 1.8, 2) * 0.9


def puddle_drop(r):
    """The plink: a bubble shut in by the drop, its note rising a little as it dies (Hz about 3 / radius in metres)."""
    n = n_of(0.07); t = np.arange(n) / SR
    f = np.exp(r.uniform(np.log(1100), np.log(4200))); d = 0.16 / np.sqrt(f) * r.uniform(0.7, 1.3) * 2
    ph = 2 * np.pi * np.cumsum(f * (1 + r.uniform(0.02, 0.10) * t / d)) / SR
    y = np.sin(ph) * np.exp(-t / d) * np.minimum(1, t / 0.0007)
    return y * 0.55


def rain_open(sec=12):
    """Rain on the Rec: grass, mud and the odd puddle, no roof."""
    r = rng(1); n = n_of(sec)
    w = 1 + 0.16 * slow(n, r, 0.22) + 0.07 * slow(n, r, 1.1)
    far = shape(white(n, r), curve([(60, -44), (200, -26), (500, -13), (1200, -5), (2400, -3), (4500, -7), (8000, -15), (14000, -30)]), True) * w
    far2 = shape(white(n, r), curve([(90, -14), (260, -9), (600, -13), (1400, -30), (4000, -60)]), True) * (1 + 0.3 * slow(n, r, 0.35))
    near = drops(n, 260, [grass_drop(r) for _ in range(26)], r, 0.72, w)
    soft = drops(n, 80, [leaf_drop(r) for _ in range(14)], r, 0.65, w)
    plink = drops(n, 7, [puddle_drop(r) for _ in range(18)], r, 0.7)
    x = far / rms(far) + 0.24 * far2 / rms(far2) + 0.55 * near / rms(near) + 0.55 * soft / rms(soft) + 0.15 * plink / rms(plink)
    x = shape(x, curve([(3000, 0), (6000, -3), (10000, -9), (16000, -24)]), True)
    return verb(x, room(0.35, r, 3500), 0.12, True), sec


def panel_drop(r, thin=1.0):
    """A drop on a van's roof: a knuckle on thin steel with a lining glued under it."""
    n = n_of(0.16); hit = np.zeros(n); k = n_of(r.uniform(0.0006, 0.0018)); hit[:k] = np.hanning(k + 2)[1:-1]
    lo = np.exp(r.uniform(np.log(150), np.log(420), 5)); mid = np.exp(r.uniform(np.log(420), np.log(1500), 9)); hi = np.exp(r.uniform(np.log(1500), np.log(4200), 7))
    f = np.concatenate([lo, mid, hi]) * thin
    t60 = np.concatenate([r.uniform(0.07, 0.15, 5), r.uniform(0.035, 0.09, 9), r.uniform(0.012, 0.035, 7)])
    g = np.concatenate([r.uniform(0.25, 1.0, 5), r.uniform(0.3, 1.0, 9), r.uniform(0.2, 0.7, 7)]) * r.choice([-1, 1], 21)
    y = reson(hit, f, t60, g)
    y += 0.25 * bp(white(n, r) * np.exp(-np.arange(n) / SR / 0.0025), 1800, 6500, 1) * np.abs(y).max()
    return y / (rms(y) + 1e-9)


def rain_roof(sec=12):
    """Sat in the van in the rain: the roof drums, the rest of the rain is outside."""
    r = rng(2); n = n_of(sec)
    w = 1 + 0.2 * slow(n, r, 0.2) + 0.1 * slow(n, r, 0.9)
    roof = drops(n, 60, [panel_drop(r) for _ in range(34)], r, 0.55, w)
    patter = drops(n, 170, [panel_drop(r, 1.7) for _ in range(26)], r, 0.5, w)
    glass = drops(n, 26, [grass_drop(r) for _ in range(12)], r, 0.7, w)
    out = shape(white(n, r), curve([(50, -20), (150, -8), (400, -5), (900, -12), (2000, -24), (6000, -46)]), True) * w
    x = roof / rms(roof) + 0.5 * patter / rms(patter) + 0.12 * glass / rms(glass) + 0.42 * out / rms(out)
    x = shape(x, curve([(40, -12), (120, -2), (300, 0), (1200, -1), (3500, -7), (9000, -20)]), True)
    return verb(x, room(0.09, r, 2500, 0.004), 0.2, True), sec


# ── outside air ──────────────────────────────────────────────────────────
def moving(x, gain, hop=1024):
    """Shape a ring of sound by a gain that moves with time: gain(f, seconds) -> gain. Overlapped windows, no seam."""
    n = len(x); m = int(np.ceil(n / hop)); hop = n / m
    N = 4096; win = np.hanning(N + 1)[:-1]
    f = np.fft.rfftfreq(N, 1 / SR); out = np.zeros(n); w2 = np.zeros(n)
    for i in range(m):
        s = int(round(i * hop)); idx = (s + np.arange(N)) % n
        seg = np.fft.irfft(np.fft.rfft(x[idx] * win) * gain(f, (s + N / 2) / SR), N) * win
        np.add.at(out, idx, seg); np.add.at(w2, idx, win ** 2)
    return out / (w2 + 1e-6)


def rumble(n, r):
    """Real outside air (VSCO 2 CE "ambience1"), its low end only, cut into long overlapping pieces round the ring."""
    src = lp(lib("Miscellania Raw/Misc 1/ambience1.wav"), 420, 2); src = src / rms(src)
    out = np.zeros(n); k = n_of(3.2); win = np.sin(np.linspace(0, np.pi, k)) ** 1.0
    step = n / round(n / (k / 2)); i = 0.0
    while i < n - 1:
        a = r.integers(n_of(0.6), len(src) - k - n_of(0.4)); add(out, src[a:a + k] * win, i / SR, 1, True); i += step
    return out / rms(out)


def air_day(sec=12):
    """Open ground on a still day: next to nothing, a road a long way off, leaves."""
    r = rng(3); n = n_of(sec)
    base = shape(white(n, r), curve([(50, -10), (120, -4), (350, -8), (900, -17), (2500, -25), (6000, -32), (14000, -46)]), True) * (1 + 0.2 * slow(n, r, 0.15))
    leaves = moving(white(n, r), lambda f, t: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / 3300) / 0.95) ** 2) * 1.0)
    lv = np.clip(0.55 + 0.6 * slow(n, r, 0.28), 0.05, 2) * (1 + 0.25 * slow(n, r, 3.5))
    x = base / rms(base) + 0.5 * rumble(n, r) + 0.20 * leaves / rms(leaves) * lv
    return x, sec


def wind(sec=12):
    """The training ground: wind over an open field and through a wire fence. Gusts, never a howl."""
    r = rng(4); n = n_of(sec)
    g = np.clip(0.72 + 0.34 * slow(n, r, 0.2) + 0.14 * slow(n, r, 0.7), 0.3, 1.5); gt = lambda t: g[int(t * SR) % n]
    body = moving(white(n, r), lambda f, t: 1 / (1 + (np.maximum(f, 1) / (170 + 330 * gt(t))) ** 2.1) * np.minimum(1, (f / 45) ** 2))
    whistle = np.zeros(n)
    for c, q in ((560, 9), (830, 12), (1240, 14)):
        wob = slow(n, r, 0.5)
        whistle += moving(white(n, r), lambda f, t, c=c, q=q, wob=wob: 1 / np.sqrt(1 + (q * (f / (c * (0.8 + 0.3 * gt(t)) * (1 + 0.05 * wob[int(t * SR) % n])) - 1)) ** 2 * 4) * gt(t) ** 2.4)
    grass = shape(white(n, r), curve([(400, -30), (1500, -10), (4000, 0), (8000, -6), (15000, -24)]), True) * g ** 2 * (1 + 0.3 * slow(n, r, 6))
    x = body * g ** 0.5 / rms(body * g ** 0.5) + 0.20 * whistle / rms(whistle) + 0.17 * grass / rms(grass)
    return x, sec


def night(sec=12):
    """A town at night from a back street: a road far off, one car that never gets near, a bit of hiss from nowhere."""
    r = rng(5); n = n_of(sec)
    hush = shape(white(n, r), curve([(40, -12), (90, -2), (220, 0), (480, -7), (1000, -17), (2500, -31), (8000, -42)]), True) * (1 + 0.22 * slow(n, r, 0.12))
    cars = np.zeros(n)
    for at, wide, lo, g in ((3.1, 2.4, 330, 1.0), (9.8, 3.1, 260, 0.75), (13.6, 1.9, 400, 0.45)):
        k = n_of(wide * 4); t = np.linspace(-2, 2, k)
        add(cars, bp(white(k, r), lo * 0.6, lo * 3.2, 1) * np.exp(-t ** 2 * 1.4), at - wide * 2, g * 1.0, True)
    x = hush / rms(hush) + 0.62 * rumble(n, r) + 0.42 * cars / rms(cars)
    return verb(x, room(0.8, r, 1500), 0.2, True), sec


# ── hums ─────────────────────────────────────────────────────────────────
def lamp(sec=10):
    """The one light in the cage that works: mains through old gear, a hundred little strikes a second."""
    r = rng(6); n = n_of(sec); t = np.arange(n) / SR
    x = np.zeros(n)
    for k in range(1, 46):
        f = 100 * k
        a = (k ** -0.75) * (1.6 if 3 <= k <= 11 else 1.0) * (0.45 if k in (2, 5, 8) else 1) * r.uniform(0.55, 1.25)
        x += a * np.cos(2 * np.pi * f * t + r.uniform(-0.6, 0.6))
    x += 0.5 * np.sin(2 * np.pi * 50 * t)
    fizz = hp(white(n, r), 2600, 2, True) * np.clip(np.cos(2 * np.pi * 100 * t), 0, 1) ** 6
    dip = 1 - 0.30 * np.clip(slow(n, r, 1.6) - 0.35, 0, 1) * (0.5 + 0.5 * np.sign(slow(n, r, 11)))
    x = (x / rms(x) + 0.16 * fizz / rms(fizz)) * (1 + 0.05 * slow(n, r, 2)) * dip
    x = shape(x, curve([(50, -9), (100, -5), (300, 0), (1000, -1), (3000, -8), (8000, -20)]), True)
    return verb(x, room(0.25, r, 2500), 0.15, True), sec


def fridge(sec=12):
    """A fridge minding its own business. Also the drinks machine and the strip lights, turned up or down."""
    r = rng(7); n = n_of(sec); t = np.arange(n) / SR; x = np.zeros(n)
    for f, a in ((50, .5), (100, 1.0), (150, .22), (200, .62), (250, .12), (300, .34), (400, .26), (500, .14), (600, .17), (700, .07), (800, .1), (1000, .05), (1200, .06)):
        beat = 1 + 0.10 * np.sin(2 * np.pi * (round(0.25 * sec) / sec) * t + r.uniform(0, 6)) + 0.05 * slow(n, r, 0.6)
        x += a * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) * beat
    motor = shape(white(n, r), curve([(60, -8), (180, 0), (500, -5), (1200, -14), (3000, -26), (9000, -44)]), True)
    tray = bp(white(n, r), 1500, 4200, 1, True) * np.clip(np.sin(2 * np.pi * 100 * t), 0, 1) ** 8 * np.clip(0.4 + slow(n, r, 0.5), 0, 2)
    return verb(x / rms(x) + 0.34 * motor / rms(motor) + 0.05 * tray / rms(tray), room(0.18, r, 2500, 0.006), 0.2, True), sec


def extractor(sec=12):
    """The chip shop's fan, across a wet pavement: a hum with air in it and one bent blade."""
    r = rng(8); n = n_of(sec); t = np.arange(n) / SR
    rot = 23.0; x = np.zeros(n)
    for k, a in ((4, 1.0), (8, .55), (12, .30), (16, .16), (20, .10), (24, .07)):
        x += a * np.sin(2 * np.pi * rot * k * t + 0.22 * np.sin(2 * np.pi * rot * t) + r.uniform(0, 6)) * (1 + 0.16 * np.sin(2 * np.pi * rot * t + k))
    x += 0.35 * np.sin(2 * np.pi * 100 * t) + 0.12 * np.sin(2 * np.pi * 200 * t)
    airy = shape(white(n, r), curve([(60, -16), (150, -5), (400, 0), (900, -3), (2000, -10), (5000, -22), (12000, -38)]), True)
    airy *= 1 + 0.16 * np.sin(2 * np.pi * rot * t) + 0.10 * slow(n, r, 0.8)
    tick = np.zeros(n)
    for i in range(int(rot * sec / 4)):
        add(tick, bp(white(n_of(0.012), r), 900, 2600, 1) * env(n_of(0.012), 0.001, 0.003), i * 4 / rot, 0.5 + 0.4 * r.random(), True)
    y = x / rms(x) * 0.62 + airy / rms(airy) + 0.05 * tick / rms(tick)
    return verb(y, room(0.5, r, 1800), 0.25, True), sec


def clock(sec=8):
    """A kitchen clock: eight seconds of tick and tock, no two quite the same (real wood clicks, VSCO 2 CE)."""
    r = rng(9); n = n_of(sec); x = np.zeros(n)
    src = [lib(f"VSCO 1 Percussion/varWood/wood_click_pp_{i}.wav") for i in (1, 2, 3)]
    src = [s[max(0, int(np.argmax(np.abs(s))) - 60):][:n_of(0.12)] for s in src]
    for i in range(int(sec)):
        tock = i % 2; s = fades(kit.resample(src[(i * 2 + tock) % 3], (1.72, 1.45)[tock]), 0.0003, 0.02)
        s = hp(s, 700, 1); s = s / np.abs(s).max()
        m = len(s); cog = bp(white(m, r), 2600, 7000, 1) * env(m, 0.0004, 0.0035); cog = cog / np.abs(cog).max()
        add(x, 0.55 * s * np.exp(-np.arange(m) / SR / 0.016) + 0.5 * cog, i + r.uniform(-0.002, 0.002), (0.9, 1.0)[tock] * r.uniform(0.88, 1.06), True)
        add(x, bp(white(n_of(0.02), r), 1800, 5200, 1) * env(n_of(0.02), 0.001, 0.004), i + 0.085, 0.10, True)
    return verb(x, room(0.22, r, 3500, 0.006), 0.35, True), sec


# ── people a long way off, and people round you ──────────────────────────
def talker(n, r, f0, busy=0.62, speaker=1.0):
    """One person talking on a ring of n samples: phrases, gaps, somebody else's turn. No words."""
    out = np.zeros(n); at = r.uniform(0, 1.2); total = n / SR
    while at < total - 0.3:
        y = kit.talk(int(r.integers(3, 13)), r, f0 * r.uniform(0.93, 1.09), r.uniform(4.4, 6.2), speaker)
        add(out, fades(y, 0.01, 0.03) * r.uniform(0.7, 1.15) * (1.4 if r.random() < 0.1 else 1), at, 1, True)
        at += len(y) / SR + r.exponential(1.0 / busy) * 0.62 + 0.10
    return out


def murmur(sec, r, people, busy=0.6):
    n = n_of(sec); x = np.zeros(n)
    for i in range(people):
        woman = r.random() < 0.38
        f0 = r.uniform(175, 235) if woman else r.uniform(88, 142)
        far = r.uniform(0.35, 1.0)
        y = talker(n, r, f0, busy, 1.14 if woman else r.uniform(0.94, 1.03))
        x += lp(y, 900 + 2600 * far, 1, True) * far
    return x


def pub(sec=12):
    """The Feathers at eleven in the morning: a dozen people, none of them near, no words."""
    r = rng(10); x = murmur(sec, r, 13, 0.6); n = len(x)
    x = verb(x, room(0.55, r, 3000, 0.010), 0.55, True)
    roomy = shape(white(n, r), curve([(50, -4), (120, 0), (300, -8), (900, -22), (3000, -36)]), True)
    x = shape(x / rms(x) + 0.18 * roomy / rms(roomy), curve([(60, -12), (150, -2), (500, 0), (1500, -2), (3500, -9), (8000, -22)]), True)
    return x, sec


def grains(src, n, r, size=(0.35, 0.8), each=9, semis=2.0, part=(0.2, 0.8), swell=None):
    """A crowd that never ends, from a crowd that does: overlapping pieces of a recording, each a little higher or lower."""
    out = np.zeros(n); total = n / SR; mean = np.mean(size); m = int(total * each / mean)
    a, b = int(part[0] * len(src)), int(part[1] * len(src))
    for i in range(m):
        k = n_of(r.uniform(*size)); ra = 2 ** (r.normal(0, semis) / 12); need = int(k * ra) + 4
        if b - a - need < 10:
            continue
        s = r.integers(a, b - need); g = np.interp(np.arange(k) * ra, np.arange(need), src[s:s + need]) * np.hanning(k)
        at = (i + r.random()) / m * total; e = 1.0 if swell is None else swell[int(at * SR) % n]
        add(out, g, at, r.uniform(0.6, 1.2) * e, True)
    return out


def crowd_line(sec=12):
    """A Sunday league touchline: about twenty people, mostly not looking. Claps, one laugh of a man, no roar."""
    r = rng(11); n = n_of(sec)
    x = murmur(sec, r, 9, 0.34)
    out = shape(x / rms(x), curve([(100, -10), (300, -2), (900, 0), (2200, -3), (5000, -12), (10000, -26)]), True)
    shouts = np.zeros(n)
    for at, f0, vs, L in ((2.2, 205, "Ao", 0.42), (6.9, 168, "ei", 0.34), (7.6, 190, "Au", 0.5), (12.4, 224, "oA", 0.38)):
        add(shouts, shout(r, f0, vs, L), at, r.uniform(0.6, 1.0), True)
    claps = np.zeros(n)
    for who in range(4):
        t0 = r.uniform(9.2, 9.7); p = r.uniform(0.24, 0.33)
        for i in range(int(r.integers(4, 8))):
            q = n_of(0.05); c = r.uniform(900, 1500)
            add(claps, bp(white(q, r), c, c * 2.4, 1) * env(q, 0.0006, 0.006), t0 + i * p + r.uniform(-0.02, 0.02), r.uniform(0.5, 1), True)
    x = out + 1.1 * shouts / (rms(shouts) * 4) + 0.55 * claps / (rms(claps) * 9)
    return verb(x, room(0.45, r, 2600, 0.03), 0.22, True), sec


def shout(r, f0, vowels, L, rough=0.035):
    """One shout with nothing in it you could write down."""
    m = n_of(L + 0.12); t = np.arange(m) / SR
    p = f0 * (1 + 0.32 * np.sin(np.pi * np.clip(t / L, 0, 1)) ** 0.8 - 0.22 * np.clip(t / L - 0.45, 0, 1))
    src = kit.glottis(p, r, rough, 1.5) * np.clip(t / 0.03, 0, 1) * np.clip((L + 0.05 - t) / 0.10, 0, 1)
    marks = [(i * L / max(1, len(vowels) - 1), v) for i, v in enumerate(vowels)] if len(vowels) > 1 else [(0, vowels)]
    y = kit.mouth(src, marks, r, r.uniform(0.96, 1.06), gains=(1.0, 0.9, 0.55, 0.25))
    return y / (np.abs(y).max() + 1e-9)


def crowd_small(sec=12):
    """Four to eight thousand in an old ground: you can still hear that it is people."""
    r = rng(12); n = n_of(sec)
    sw = np.clip(1 + 0.35 * slow(n, r, 0.14), 0.4, 1.7)
    a = grains(game("crowd-cheer-small"), n, r, (0.30, 0.65), 7, 2.6, (0.18, 0.75), sw)
    b = grains(game("crowd-cheer-stadium"), n, r, (0.4, 0.9), 9, 2.2, (0.1, 0.6), sw)
    m = murmur(sec, r, 12, 0.7)
    x = 0.42 * a / rms(a) + 0.9 * b / rms(b) + 0.55 * m / rms(m)
    shouts = np.zeros(n)
    for i in range(sec):
        add(shouts, shout(r, r.uniform(150, 260), "".join(r.choice(list("Aoae@"), 2)), r.uniform(0.2, 0.5)), r.uniform(0, sec), r.uniform(0.15, 0.5), True)
    x = x / rms(x) + 0.20 * shouts / rms(shouts)
    x = shape(x, curve([(60, -16), (150, -6), (350, 0), (900, 0), (1800, -5), (3500, -12), (7000, -22), (12000, -36)]), True)
    return verb(x, room(1.1, r, 2400, 0.03), 0.5, True), sec


def crowd_big(sec=12):
    """Eighty thousand: no people in it any more, only weather."""
    r = rng(13); n = n_of(sec)
    sw = np.clip(1 + 0.22 * slow(n, r, 0.10), 0.5, 1.5)
    a = grains(game("crowd-cheer-stadium"), n, r, (0.5, 1.1), 16, 3.0, (0.05, 0.62), sw)
    low = grains(kit.resample(game("crowd-cheer-stadium"), 0.72), n, r, (0.6, 1.2), 12, 3.0, (0.05, 0.62), sw)
    body = shape(white(n, r), curve([(45, -14), (90, -4), (180, 0), (320, -3), (700, -14), (2000, -34)]), True) * sw * (1 + 0.12 * slow(n, r, 1.2))
    x = a / rms(a) + 0.85 * low / rms(low) + 0.75 * body / rms(body)
    x = shape(x, curve([(50, -8), (120, -1), (300, 0), (800, -1), (1600, -6), (3000, -13), (6000, -23), (12000, -38)]), True)
    return verb(x, room(2.2, r, 1800, 0.05), 0.8, True), sec


# ── work ─────────────────────────────────────────────────────────────────
def wash(sec=12):
    """Baz's Hand Car Wash: the jet on a car, water running off it, drips from the roof, a radio through the wall."""
    r = rng(14); n = n_of(sec); t = np.arange(n) / SR
    # the lance sweeps along a panel and back: near, away, and off the car for a moment
    sweep = np.clip(0.75 + 0.42 * slow(n, r, 0.45), 0.25, 1.4); st = lambda x: sweep[int(x * SR) % n]
    jet = moving(white(n, r), lambda f, x: 1 / (1 + (1100 / np.maximum(f, 1)) ** 2.6) / (1 + (f / (3400 + 2600 * st(x))) ** 3))
    jet *= sweep * (1 + 0.20 * slow(n, r, 9))
    spat = drops(n, 170, [panel_drop(r, 1.4) for _ in range(20)], r, 0.8, sweep)
    pump = sum(a * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) for f, a in ((50, .6), (100, 1), (200, .5), (300, .28), (400, .16), (600, .08)))
    run = drops(n, 24, [puddle_drop(r) for _ in range(20)], r, 0.8)
    rad = lp(talker(n, r, 118, 0.9), 520, 3, True); rad = bp(rad, 120, 520, 2, True)
    x = jet / rms(jet) + 0.38 * spat / rms(spat) + 0.22 * pump / rms(pump) + 0.20 * run / rms(run) + 0.09 * rad / rms(rad)
    return verb(x, room(0.7, r, 3500, 0.02), 0.35, True), sec


def van(sec=12):
    """The van, driving: an old diesel that knocks, a road, and a dashboard with things loose in it."""
    r = rng(15); n = n_of(sec); t = np.arange(n) / SR
    # four cylinders, never even: 25 firings a second for a slow road, with a slow lean on the pedal
    cyc = round(12.25 * sec) / sec                      # crank pairs a second; every partial fits the ring
    bend = 2 * np.pi * (0.9 * np.sin(2 * np.pi * 2 * t / sec + 0.6) + 0.5 * np.sin(2 * np.pi * 3 * t / sec))
    x = np.zeros(n)
    for k, a in ((1, .10), (2, .34), (3, .12), (4, 1.0), (5, .10), (6, .34), (8, .70), (10, .16), (12, .42), (16, .25), (20, .15), (24, .10), (28, .07), (32, .06), (40, .04)):
        x += a * np.sin(k * (2 * np.pi * cyc * t + bend * 0.5) + r.uniform(0, 6.28)) * (1 + 0.10 * slow(n, r, 5))
    ph = (4 * (cyc * t + bend * 0.5 / (2 * np.pi))) % 1.0
    knock = bp(white(n, r), 900, 2600, 1, True) * np.exp(-ph * 9) * (1 + 0.5 * slow(n, r, 12))
    road = shape(white(n, r), curve([(40, -8), (90, 0), (220, -3), (500, -11), (1200, -21), (3000, -33), (9000, -50)]), True) * (1 + 0.16 * slow(n, r, 0.5))
    rat = np.zeros(n); at = 0.4
    while at < sec - 0.3:
        for i in range(int(r.integers(2, 7))):
            q = n_of(0.03); f = r.uniform(900, 2400)
            hit = np.zeros(q); hit[:20] = np.hanning(20)
            add(rat, reson(hit, [f, f * 1.47, f * 2.3], [0.02, 0.014, 0.009], [1, .7, .5]), at + i * r.uniform(0.028, 0.05), r.uniform(0.2, 1) * 0.8 ** i, True)
        at += r.exponential(0.75) + 0.12
    y = x / rms(x) + 0.34 * knock / rms(knock) + 0.62 * road / rms(road) + 0.13 * rat / rms(rat)
    y = shape(y, curve([(40, -13), (80, -5), (160, -1), (400, 0), (1200, -1), (3000, -7), (10000, -26)]), True)
    return verb(y, room(0.08, r, 2200, 0.004), 0.25, True), sec


def pipes(sec=12):
    """The dressing room: water going somewhere in the wall, a vent, tiles that give everything back."""
    r = rng(16); n = n_of(sec)
    vent = shape(white(n, r), curve([(40, -8), (110, 0), (260, -3), (600, -10), (1500, -20), (4000, -32), (10000, -48)]), True)
    flow = moving(white(n, r), lambda f, t: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / (980 + 130 * np.sin(2 * np.pi * t / sec * 3))) / 0.42) ** 2))
    flow *= np.clip(0.55 + 0.4 * slow(n, r, 0.25), 0.1, 1.5) * (1 + 0.15 * slow(n, r, 8))
    # three notes the room hums back
    ring = np.fft.irfft(np.fft.rfft(white(n, r)) * sum(g / (1 + (2 * 14 * (np.fft.rfftfreq(n, 1 / SR) / f - 1)) ** 2) for f, g in ((212, 1), (431, .6), (655, .4))), n)
    x = vent / rms(vent) + 0.20 * flow / rms(flow) + 0.16 * ring / rms(ring)
    return verb(x, room(1.3, r, 4200, 0.009), 0.5, True), sec


def gap(sec=12):
    """The van's window, an inch down since March: air through a slot (it hisses, it flutters, now and then it nearly
    whistles) and the wet road outside. In every van scene until the day it is shut."""
    r = rng(17); n = n_of(sec)
    push = np.clip(0.76 + 0.17 * slow(n, r, 0.35) + 0.10 * slow(n, r, 1.6), 0.40, 1.3)      # the speed, and gusts
    st = lambda x: push[int(x * SR) % n]
    # the slot: the faster the air, the higher it hisses
    air = moving(white(n, r), lambda f, x: (f / 300) ** 1.2 / (1 + (f / (900 + 900 * st(x))) ** 3.0)) * push ** 1.5
    # a note the edge of the glass nearly holds
    edge = moving(white(n, r), lambda f, x: np.exp(-0.5 * (np.log2(np.maximum(f, 1) / (640 + 330 * st(x))) / 0.045) ** 2)) * np.clip(push - 0.62, 0, 1) ** 1.4
    # the air in the cab, shaken: the wub-wub of one open window
    beat = np.clip(0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(13.5 + 1.6 * slow(n, r, 0.6)) / SR + 0.8 * slow(n, r, 3)), 0, 1) ** 1.6
    beat = 1 + (beat - 1) * np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / n_of(0.2))   # (the ring closes)
    wub = shape(white(n, r), curve([(40, -10), (75, 0), (150, -2), (300, -12), (800, -34)]), True) * beat * push
    road = shape(white(n, r), curve([(400, -26), (1200, -9), (2600, 0), (4500, -3), (8000, -14), (14000, -34)]), True) * (1 + 0.28 * slow(n, r, 0.5))
    x = air / rms(air) + 0.22 * edge / rms(edge) + 0.60 * wub / rms(wub) + 0.48 * road / rms(road)
    return shape(x, curve([(40, -14), (90, -5), (250, 0), (3000, 0), (6000, -5), (12000, -22)]), True), sec


def match_on_a_set(sec=12):
    """A match on something small: a van's radio, a telly in a hut. A man who never stops talking, a crowd behind him,
    and a speaker the size of a saucer. No words, and nobody anybody knows."""
    r = rng(18); n = n_of(sec); man = np.zeros(n); at = 0.15
    while at < sec - 0.5:
        up = r.random() < 0.22                                       # something is happening
        y = kit.talk(int(r.integers(5, 14)), r, (178 if up else 142) * r.uniform(0.95, 1.06), 6.2 if up else 5.4, 1.0,
                     [(0, 1.0), (.3, 1.10), (.7, 1.12), (1, .92 if up else .78)])
        add(man, fades(y, 0.01, 0.03) * (1.25 if up else 1), at, 1, True)
        at += len(y) / SR + r.uniform(0.10, 0.75)
    crowd = grains(game("crowd-cheer-small"), n, r, (0.35, 0.8), 8, 2.0, (0.2, 0.75))
    x = man / rms(man) + 0.42 * crowd / rms(crowd)
    x = shape(x, curve([(180, -40), (300, -14), (450, -2), (900, 3), (1500, 0), (2200, 3), (3200, -2), (4200, -18), (6000, -44)]), True)
    x = np.tanh(1.5 * x / rms(x) * 0.5) / 1.5
    hiss = shape(white(n, r), curve([(300, -20), (1500, -4), (3500, 0), (5000, -20)]), True)
    x = shape(x + 0.02 * hiss / rms(hiss), curve([(220, -30), (330, -8), (500, 0), (3000, 0), (4000, -14), (6000, -40)]), True)
    return x, sec


# (each is stored at the sample rate it needs, no more: about 1.3 bits a sample everywhere, as 128 kbps stereo has)
#      name                 maker         kbps  loudness of the file (LUFS)  samples a second
PLACES = {
    "story-rain-open":     (rain_open, 32, -26, 32000),
    "story-rain-roof":     (rain_roof, 24, -25, 16000),
    "story-air-day":       (air_day, 24, -28, 24000),
    "story-wind":          (wind, 24, -26, 24000),
    "story-night":         (night, 16, -28, 16000),
    "story-lamp":          (lamp, 16, -28, 16000),
    "story-fridge":        (fridge, 16, -28, 16000),
    "story-extractor":     (extractor, 24, -26, 24000),
    "story-clock":         (clock, 24, -30, 24000),
    "story-pub":           (pub, 24, -26, 16000),
    "story-wash":          (wash, 32, -25, 32000),
    "story-van":           (van, 16, -25, 16000),
    "story-gap":           (gap, 24, -26, 24000),
    "story-set":           (match_on_a_set, 16, -26, 16000),
    "story-pipes":         (pipes, 16, -28, 16000),
    "story-crowd-line":    (crowd_line, 24, -26, 16000),
    "story-crowd-small":   (crowd_small, 24, -24, 16000),
    "story-crowd-big":     (crowd_big, 24, -24, 16000),
}
