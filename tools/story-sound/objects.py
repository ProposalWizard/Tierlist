"""The things of "Half Each": every [sound ...] the script asks for that the game had no recording of, the small things
people do on screen (a boot out of the mud, a glovebox that will not shut), and what a place does now and then (a dog,
a train, a drip). Made in code; metal, wood, glass, spoons and water come from the CC0 library VSCO 2 CE.

A file with TAKES holds several versions one after the other, each in a slot of the same length; the game plays one.
"""
import numpy as np
import kit
from kit import SR, rng, n_of, t_axis, db, white, shape, lp, hp, bp, curve, slow, reson, env, fades, add, norm, rms, room, verb
from places import lib, game, puddle_drop, grass_drop, shout, moving, grains, drops, panel_drop

LEAD = 0.05   # a slot starts with this much nothing: MP3 readers do not agree to the last 1/20 of a second


def slots(parts, sec):
    """Several takes in one file, `sec` seconds each."""
    out = np.zeros(n_of(sec) * len(parts))
    for i, p in enumerate(parts):
        p = np.asarray(p)[:n_of(sec - LEAD - 0.01)]
        add(out, fades(p, 0.0005, 0.03), i * sec + LEAD)
    return out


def far(x, r, cut=1400, echo=0.5, sec=0.8):
    return verb(lp(x, cut, 1), room(sec, r, cut * 1.2, 0.05), echo)


def trim(x, before=0.004, floor=0.02):
    i = int(np.argmax(np.abs(x) > floor * np.abs(x).max())); return x[max(0, i - n_of(before)):]


# ── animals ──────────────────────────────────────────────────────────────
def bark(r, f0=330, L=0.15):
    m = n_of(L + 0.05); t = np.arange(m) / SR
    p = f0 * (0.72 + 0.75 * np.exp(-((t - 0.035) / 0.040) ** 2) + 0.16 * np.exp(-t / 0.08))
    src = kit.glottis(p, r, 0.09, 2.0) + 0.22 * white(m, r)
    y = kit.mouth(src, [(0, "e"), (0.05, "A"), (L, "o")], r, 1.02, (140, 180, 240, 320), (1, .9, .5, .25))
    return fades(y * np.minimum(1, t / 0.008) * np.exp(-np.maximum(t - 0.05, 0) / 0.045), 0.002, 0.02)


def dog():
    r = rng(101)
    a = np.zeros(n_of(1.5)); add(a, norm(bark(r, 310)), 0.0); add(a, norm(bark(r, 290, 0.13)), 0.34, 0.85)
    b = np.zeros(n_of(1.5)); add(b, norm(bark(r, 300, 0.17)), 0.0, 0.9); add(b, norm(bark(r, 330)), 0.42); add(b, norm(bark(r, 285, 0.12)), 0.66, 0.6)
    return slots([far(x, r, 1900, 0.55, 0.9) for x in (a, b)], 2.0)


def note(f0, f1, L, r, trill=0.0, rate=28, curve_=0.0, breath=0.02):
    """One note of a bird: nearly a pure whistle that slides."""
    m = n_of(L); t = np.arange(m) / SR; u = t / L
    f = f0 + (f1 - f0) * u + curve_ * np.sin(np.pi * u) + trill * np.sin(2 * np.pi * rate * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.10 * np.sin(2 * ph + 0.4) + breath * white(m, r)
    return y * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.7


def birds():
    """A blackbird in the hedge: fluty, unhurried, then a bit of scribble at the end. Four phrases."""
    r = rng(102); takes = []
    phrases = [[(2050, 2250, .20, 0, 0), (2600, 2350, .16, 0, 90), (1900, 1980, .26, 0, -60), (2450, 2900, .13, 0, 0)],
               [(2300, 2300, .22, 40, 0), (1850, 2100, .18, 0, 80), (2750, 2500, .20, 0, 0)],
               [(1750, 1900, .28, 0, 60), (2350, 2200, .12, 0, 0), (2350, 2200, .12, 0, 0), (2900, 2600, .18, 0, 60)],
               [(2500, 2300, .15, 0, 0), (2050, 2050, .30, 30, 0), (2700, 3000, .12, 0, 0), (2100, 1950, .20, 0, 0)]]
    for ph in phrases:
        x = np.zeros(n_of(2.4)); at = 0.0
        for f0, f1, L, tr, c in ph:
            add(x, note(f0, f1, L, r, tr, 26, c), at, r.uniform(0.7, 1)); at += L + r.uniform(0.02, 0.07)
        for k in range(int(r.integers(5, 9))):
            f = r.uniform(3600, 6200); L = r.uniform(0.025, 0.06); add(x, note(f, f * r.uniform(0.8, 1.25), L, r, 300, 90, 0, 0.06), at + 0.03, r.uniform(0.10, 0.28)); at += L + r.uniform(0.008, 0.03)
        takes.append(far(x, r, 5200, 0.35, 0.9))
    return slots(takes, 2.4)


def pigeon():
    """A wood pigeon on somebody's chimney: coo COO coo, coo coo."""
    r = rng(103); x = np.zeros(n_of(3.6)); at = 0.0
    for L, f, g, gap in ((.22, 455, .55, .07), (.52, 480, 1.0, .10), (.50, 440, .85, .20), (.26, 455, .7, .10), (.34, 430, .65, .1)):
        m = n_of(L); t = np.arange(m) / SR; u = t / L
        p = f * (1 + 0.035 * np.sin(np.pi * u) - 0.03 * u)
        ph = 2 * np.pi * np.cumsum(p) / SR
        y = (np.sin(ph) + 0.16 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)) * (1 + 0.16 * np.sin(2 * np.pi * 24 * t)) + 0.10 * bp(white(m, r), 350, 900, 1)
        add(x, y * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.6, at, g); at += L + gap
    return far(x, r, 1500, 0.5, 1.0)[:n_of(3.8)]


# ── the town ─────────────────────────────────────────────────────────────
def car_wet():
    """A car on a wet road: you hear the tyres, not the engine. Two of them."""
    r = rng(104); takes = []
    for L, peak, w in ((4.2, 1.9, .62), (4.2, 2.2, .85)):
        m = n_of(L); t = np.arange(m) / SR; d = (t - peak) / w
        near = 1 / (1 + d ** 2)                                   # goes by at a steady speed
        tone = moving(white(m, r), lambda f, x: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / (1150 + 1500 / (1 + ((x - peak) / w) ** 2))) / 1.05) ** 2))
        hiss = hp(white(m, r), 3200, 1) * near ** 2.2
        body = bp(white(m, r), 90, 330, 1) * near
        x = tone / rms(tone) * near + 0.32 * hiss / rms(hiss) + 0.55 * body / rms(body)
        takes.append(verb(fades(x, 0.5, 0.7), room(0.5, r, 2500, 0.03), 0.2)[:m])
    return slots(takes, 4.3)


def bus():
    """A bus: heard before it is seen, slows, sighs, thinks about it, and goes."""
    r = rng(105); L = 6.0; m = n_of(L); t = np.arange(m) / SR
    speed = np.interp(t, [0, 1.6, 2.7, 3.3, 4.0, 6.0], [1.0, .85, .42, .40, .55, 1.0])
    near = np.interp(t, [0, 1.4, 2.6, 3.6, 4.6, 6.0], [.05, .35, 1, 1, .6, .08]) ** 1.2
    ph = np.cumsum(21 + 26 * speed) / SR
    eng = np.zeros(m)
    for k, a in ((1, .5), (2, 1), (3, .45), (4, .7), (6, .35), (8, .24), (12, .14), (16, .08)):
        eng += a * np.sin(2 * np.pi * k * ph + r.uniform(0, 6)) * (1 + 0.15 * slow(m, r, 6, False))
    knock = bp(white(m, r), 700, 2200, 1) * np.exp(-((ph * 2) % 1) * 7)
    tyres = bp(white(m, r), 600, 3200, 1) * speed
    sq = np.zeros(m)
    for f, a in ((2140, 1), (3260, .4)):
        sq += a * np.sin(2 * np.pi * np.cumsum(f * (1 - 0.05 * np.clip((t - 1.9) / 0.8, 0, 1) + 0.004 * slow(m, r, 9, False))) / SR)
    sq *= np.exp(-0.5 * ((t - 2.25) / 0.24) ** 2)
    air = hp(white(m, r), 1700, 1) * np.where(t > 2.95, np.exp(-(t - 2.95) / 0.22), 0) * np.clip((t - 2.95) / 0.01, 0, 1)
    air += 0.5 * hp(white(m, r), 1700, 1) * np.where(t > 3.45, np.exp(-(t - 3.45) / 0.08), 0) * np.clip((t - 3.45) / 0.005, 0, 1)
    x = (eng / rms(eng) + 0.30 * knock / rms(knock)) * near + 0.5 * tyres / rms(tyres) * near + 0.10 * sq / (rms(sq) + 1e-9) * 0.35 + 0.42 * air
    x = shape(x, curve([(40, -14), (90, -4), (200, 0), (900, 0), (2500, -4), (7000, -14)]))
    return fades(verb(x, room(0.6, r, 2500, 0.03), 0.25)[:m], 0.35, 0.8)


def train():
    """A train on the viaduct, a mile off, about ten coaches of it."""
    r = rng(106); L = 9.0; m = n_of(L); t = np.arange(m) / SR
    e = np.sin(np.pi * np.clip(t / L, 0, 1)) ** 1.4
    roll = shape(white(m, r), curve([(45, -6), (110, 0), (260, -3), (600, -11), (1500, -22), (4000, -40)])) * (1 + 0.25 * slow(m, r, 3, False))
    clack = np.zeros(m); at = 0.6
    while at < L - 0.9:
        for o, g in ((0, 1), (0.105, .8), (0.36, .75), (0.465, .6)):
            q = n_of(0.09); add(clack, bp(white(q, r), 180, 900, 1) * env(q, 0.002, 0.018), at + o + r.uniform(-.004, .004), g * r.uniform(.7, 1))
        at += 0.86
    sing = bp(white(m, r), 1500, 2300, 2) * e ** 3
    x = roll / rms(roll) + 0.42 * clack / rms(clack) + 0.06 * sing / rms(sing)
    return fades(verb(x * e, room(1.6, r, 1200, 0.08), 0.8)[:m], 0.8, 1.0)


def icecream():
    """An ice-cream van two streets away: eight seconds of a tune that is ours, on a worn-out chime, through a horn."""
    r = rng(107); L = 8.6; x = np.zeros(n_of(L)); beat = 0.31; at = 0.1
    tune = [(76, 1), (79, 1), (76, 1), (72, 1), (74, 1.5), (76, .5), (74, 1), (67, 1), (72, 1), (74, 1), (76, 1), (77, .5), (76, .5), (74, 2), (71, 1), (74, 1), (79, 1), (77, .5), (74, .5), (72, 2.5)]
    for p, b in tune:
        f = 440 * 2 ** ((p - 69) / 12); m = n_of(1.0); t = np.arange(m) / SR
        y = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / d) for k, a, d in ((1, 1, .42), (2.01, .35, .22), (3.02, .5, .16), (5.43, .22, .07)))
        add(x, fades(y, 0.002, 0.05), at + r.uniform(-.012, .012), r.uniform(.8, 1)); at += b * beat * r.uniform(0.985, 1.02)
    n = len(x); t = np.arange(n) / SR
    wob = np.clip(np.arange(n) + SR * (0.0016 * np.sin(2 * np.pi * 0.7 * t) + 0.0035 * np.sin(2 * np.pi * 0.21 * t)), 0, n - 1)
    x = np.interp(wob, np.arange(n), x); x = np.tanh(x / np.abs(x).max() * 1.8)
    x = bp(x, 650, 2300, 2) * np.interp(t, [0, 2.5, 6.0, L], [.25, 1, .9, .12]) * (1 + 0.25 * slow(n, r, 0.6, False))
    return fades(verb(x, room(1.4, r, 2000, 0.09), 0.8)[:n], 0.5, 1.2)


def horn(L):
    """A car horn: two reeds, slightly out with each other, and the street giving it back."""
    r = rng(108); m = n_of(L + 0.9); t = np.arange(m) / SR; x = np.zeros(m)
    gate = np.clip(t / 0.018, 0, 1) * np.clip((L - t) / 0.035, 0, 1)
    for f in (415, 523):
        f = f * (1 - 0.05 * np.exp(-t / 0.02)); ph = 2 * np.pi * np.cumsum(f * (1 + 0.002 * slow(m, r, 5, False))) / SR
        for k in range(1, 15):
            x += np.sin(k * ph + 0.3 * k) * (k ** -0.55) * np.exp(-((k - 4.5) / 6) ** 2)
    x = np.tanh(x / np.abs(x).max() * 1.6) * gate
    x = shape(x, curve([(200, -14), (420, 0), (1500, 0), (3200, -4), (7000, -18)]))
    return verb(x, room(0.8, r, 2600, 0.045), 0.35)[:m]


def alarm():
    """A car alarm going off behind a goal: nobody runs."""
    r = rng(109); L = 5.2; m = n_of(L); t = np.arange(m) / SR
    f = 720 + 760 * (0.5 + 0.5 * signal_tri(t * 1.55)); ph = 2 * np.pi * np.cumsum(f) / SR
    a = sum(np.sin(k * ph) / k ** 0.8 for k in (1, 2, 3, 4, 5)) * (t < 3.1)
    q = np.where((t * 4.4) % 1 < 0.5, 940, 690.0); ph2 = 2 * np.pi * np.cumsum(q) / SR
    b = sum(np.sin(k * ph2) / k ** 0.7 for k in (1, 3, 5)) * ((t >= 3.1) & (t < 4.0))
    x = np.tanh((a + b) * 0.9); x = bp(x, 600, 3600, 2)
    return fades(verb(x, room(1.0, r, 2600, 0.07), 0.6)[:m], 0.01, 0.6)


def signal_tri(x):
    return 2 * np.abs(2 * (x - np.floor(x + 0.5))) - 1


# ── balls, fences, doors ─────────────────────────────────────────────────
def sheet_metal(i, ratio=1.0):
    return trim(kit.resample(lib(f"Miscellania Raw/Misc 1/metal_hit{i}.wav"), ratio))


def door_hit(r, where, L=2.35):
    """A ball on an up-and-over garage door at midnight. where 0 (low, by the ground) to 1 (high, by the track): the
    sheet answers higher, and the row of doors next to it shakes on for a second after."""
    m = n_of(L); x = np.zeros(m); t = np.arange(m) / SR
    boom = np.sin(2 * np.pi * np.cumsum(56 + 14 * where + 66 * np.exp(-t / 0.028)) / SR) * np.exp(-t / 0.075)
    add(x, boom, 0, 0.55); add(x, lp(white(m, r), 2600, 2) * np.exp(-t / 0.006), 0, 0.8)
    sheet = 0.62 + 0.34 * where
    add(x, lp(norm(sheet_metal(4, sheet)), 2100, 1), 0.001, 0.55)
    add(x, bp(norm(sheet_metal(4, sheet * 1.7)), 600, 3800, 1), 0.001, 0.85)      # (what a phone's speaker can play of it)
    hit = np.zeros(n_of(0.5)); hit[:n_of(0.004)] = np.hanning(n_of(0.004))
    add(x, reson(hit, [f * sheet * 1.45 for f in (92, 147, 203, 288, 371, 455)], [.55, .5, .42, .3, .25, .2], [1, .8, .7, .5, .35, .25]), 0.001, 0.05)
    for k in range(9):                                            # the door jumping in its frame
        add(x, bp(norm(sheet_metal(3, 1.4 + 0.4 * where))[:n_of(0.10)] * env(n_of(0.10), 0.001, 0.02), 400, 4200, 1), 0.05 + k * 0.037 + r.uniform(-.006, .006), 0.62 * 0.78 ** k)
    for d in range(1, 5):                                         # the next ones along, looser and further off
        for k in range(int(r.integers(5, 9))):
            q = bp(norm(sheet_metal(3, r.uniform(1.3, 2.0)))[:n_of(0.09)] * env(n_of(0.09), 0.001, 0.018), 400, 3600 - 450 * d, 1)
            add(x, q, 0.05 * d + k * r.uniform(0.050, 0.075) + 0.06, 0.55 * 0.76 ** d * 0.82 ** k)
    return verb(x, room(0.9, r, 1800, 0.05), 0.4)[:m]


def roof_hit(r, L=2.35):
    """Over the door and on to the roof: three bounces on tin, a roll, and it is somebody else's ball."""
    m = n_of(L); x = np.zeros(m)
    for at, g, ratio in ((0, 1, 1.35), (.42, .62, 1.5), (.70, .42, 1.42), (.88, .3, 1.55)):
        k = n_of(.12); t = np.arange(k) / SR
        add(x, np.sin(2 * np.pi * np.cumsum(120 + 70 * np.exp(-t / .02)) / SR) * np.exp(-t / .03), at, .5 * g)
        add(x, bp(norm(sheet_metal(3, ratio * 1.3)), 350, 4000, 1)[:n_of(.35)] * env(n_of(.35), .001, .08), at, 1.5 * g)
    q = n_of(.95); t = np.arange(q) / SR; ridges = (np.sin(2 * np.pi * np.cumsum(np.linspace(19, 10, q)) / SR) > .7) * 1.0
    roll = reson(np.diff(ridges, prepend=0).clip(0) * r.uniform(.5, 1.2, q), [310, 520, 870, 1430], [.10, .08, .06, .04], [1, .8, .6, .4]) * np.linspace(1, .25, q)
    add(x, roll, 1.02, .55 / (np.abs(roll).max() + 1e-9))
    return verb(x, room(0.9, r, 2200, 0.05), 0.35)[:m]


def garage():
    r = rng(110)
    small = curve([(60, -8), (140, -4), (350, 0), (800, 5), (2500, 6), (6000, 2)])      # so that a phone can play it
    takes = [norm(shape(x, small)) for x in (door_hit(r, .15), door_hit(r, .85), door_hit(r, .5), roof_hit(r))]
    return slots([*takes[:3], .7 * takes[3]], 2.5)


def fence_rattle(r, L=1.1, near=1.0):
    ch = lib("Miscellania Raw/Misc 1/chaingrindLoop.wav"); a = int(r.uniform(2.6, 6.2) * SR); m = n_of(L)
    c = hp(ch[a:a + m], 700, 2); c = c / rms(c) * 0.12
    t = np.arange(m) / SR
    shake = (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 8.5 * t * (1 - 0.18 * t)))) * np.exp(-t / (0.26 * near))
    x = c * shake * np.clip(t / 0.004, 0, 1); m2 = min(m, n_of(0.3))
    x[:m2] += 0.5 * lp(white(m2, r), 520, 2) * np.exp(-np.arange(m2) / SR / 0.022)
    return x


def wire():
    """A ball into a chain-link fence. Two of them."""
    r = rng(111)
    return slots([verb(fence_rattle(r), room(0.4, r, 2500, 0.03), 0.25) for _ in range(2)], 1.5)


def knock():
    """The ref's knuckles on a steel door, down a concrete tunnel."""
    r = rng(112); x = np.zeros(n_of(1.9)); w = trim(lib("VSCO 1 Percussion/varWood/log_drum/slitdrum0_ppp_1.wav")); w = norm(w)
    for i, at in enumerate((0.0, 0.21, 0.43)):
        hit = lp(kit.resample(w, 0.62 * r.uniform(.98, 1.02)), 1500, 1)[:n_of(0.25)] + 0.0
        add(x, hit, at, (0.85, 0.8, 1.0)[i]); add(x, lp(norm(sheet_metal(5, 0.8))[:n_of(0.22)], 900, 1) * 0.35, at, 1)
    return verb(x, room(1.5, r, 2200, 0.03), 0.6)[:n_of(1.9)]


def door():
    """A kitchen door: a handle, a hush of air, a latch."""
    r = rng(113); x = np.zeros(n_of(1.1)); c = [norm(trim(lib(f"VSCO 1 Percussion/varWood/{n}.wav"))) for n in ("slapstick_quiet1", "slapstick_quiet2", "wood_click_mp")]
    add(x, lp(kit.resample(c[2], 0.7)[:n_of(.05)], 2400, 1), 0.0, 0.22); add(x, lp(kit.resample(c[2], 0.55)[:n_of(.05)], 1800, 1), 0.06, 0.16)
    m = n_of(0.34); add(x, bp(white(m, r), 180, 700, 1) * np.hanning(m) ** 1.5, 0.10, 0.10)
    q = n_of(0.22); tt = np.arange(q) / SR
    add(x, np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-tt / .02)) / SR) * np.exp(-tt / 0.045), 0.46, 0.75)
    add(x, lp(kit.resample(c[0], 0.5)[:n_of(.2)], 1500, 1), 0.46, 0.8); add(x, lp(kit.resample(c[2], 0.9)[:n_of(.04)], 3500, 1), 0.485, 0.25)
    return verb(x, room(0.3, r, 2200), 0.3)[:n_of(1.1)]


# ── indoors ──────────────────────────────────────────────────────────────
def glass():
    """A glass put down, two glasses touched, one collected. Real bar-room weight: thick glass, short ring."""
    r = rng(114); takes = []
    for hits in ([(0, 1)], [(0, .8), (.09, 1)], [(0, .7), (.16, .5), (.23, .9)]):
        x = np.zeros(n_of(1.0))
        for at, g in hits:
            q = n_of(0.7); h = np.zeros(q); h[:18] = np.hanning(18); f = r.uniform(1750, 2500)
            y = reson(h, [f, f * 1.58, f * 2.37, f * 3.3], [.26, .17, .10, .06], [1, .75, .6, .35]); add(x, y / np.abs(y).max(), at, g)
            add(x, lp(white(n_of(.03), r), 700, 1) * env(n_of(.03), .001, .006), at, 0.25 * g)
        takes.append(verb(x, room(0.5, r, 3500, 0.01), 0.4))
    return slots(takes, 1.1)


def fruit_machine():
    """The fruit machine in the corner, asking."""
    r = rng(115); x = np.zeros(n_of(3.4)); at = 0
    for p in (72, 76, 79, 84, 79, 84, 88, 84, 91, 88, 91, 96):
        f = 440 * 2 ** ((p - 69) / 12); q = n_of(0.16); t = np.arange(q) / SR
        y = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 3, 5, 7)) * np.exp(-t / 0.055); add(x, fades(y, .001, .02), at, 0.6); at += 0.105
    for k in range(7):
        f = 880 * (1.5 if k % 2 else 1); q = n_of(0.10); t = np.arange(q) / SR; add(x, np.sin(2 * np.pi * f * t) * np.exp(-t / .04) + .3 * np.sin(6 * np.pi * f * t) * np.exp(-t / .02), 1.5 + k * 0.15, 0.4)
    return verb(lp(x, 2800, 1), room(0.6, r, 2400, 0.02), 0.6)[:n_of(3.4)]


def drip():
    r = rng(116); ks = []
    while len(ks) < 4:
        y = puddle_drop(r); ks.append(y)
    out = []
    for i, y in enumerate(ks):
        x = np.zeros(n_of(0.9)); add(x, kit.resample(y / np.abs(y).max(), (0.62, 0.5, 0.75, 0.56)[i]), 0); add(x, grass_drop(r) * 0.15, 0)
        out.append(verb(x, room(1.2, r, 4200, 0.012), 0.55)[:n_of(0.95)])
    return slots(out, 1.0)


def pipe():
    """A pipe in the wall, knocking to be let out."""
    r = rng(117); out = []
    for hits in ([(0, 1), (.19, .7), (.36, .45)], [(0, .8), (.52, 1)]):
        x = np.zeros(n_of(1.3))
        for at, g in hits:
            q = n_of(0.5); h = np.zeros(q); h[:60] = np.hanning(60); y = reson(h, [178, 341, 560, 893, 1420], [.30, .24, .16, .10, .05], [1, .9, .6, .4, .25]); add(x, y / np.abs(y).max(), at, g)
        out.append(verb(lp(x, 1500, 1), room(0.8, r, 1800, 0.02), 0.45))
    return slots(out, 1.5)


def cutlery():
    """Somebody else's teaspoon (real ones: VSCO 2 CE "spoons_fun")."""
    r = rng(118); s = lib("Miscellania Raw/Misc 2/spoons_fun.wav"); e = np.abs(s); th = 0.08 * e.max(); hits = []; i = 0
    while i < len(e):
        if e[i] > th: hits.append(i); i += n_of(0.12)
        else: i += 1
    out = []
    for take in range(3):
        x = np.zeros(n_of(1.2)); at = 0
        for k in range(int(r.integers(2, 5))):
            h = hits[int(r.integers(1, len(hits) - 2))]; c = fades(s[max(0, h - 60):h + n_of(0.10)], .0005, .03); c = c / np.abs(c).max()
            add(x, c * r.uniform(.4, 1), at); at += r.uniform(.07, .26)
        out.append(verb(lp(x, 5200, 1), room(0.7, r, 3500, 0.015), 0.6))
    return slots(out, 1.4)


def scissors():
    """Mum's scissors: long steel, a slice and a click. One slow cut, then two quick ones."""
    r = rng(119); out = []
    for cuts in ([(0, .30)], [(0, .17), (.27, .15)]):
        x = np.zeros(n_of(1.0))
        for at, L in cuts:
            q = n_of(L); u = np.arange(q) / q; y = np.zeros(q)
            for f in (3150, 4400, 5900, 7600):
                y += bp(white(q, r), f * (0.93), f * 1.07, 2) * (3000 / f) ** .3
            y = y / rms(y) * 0.10 * (0.25 + 0.75 * u ** 1.4) * (1 + 0.5 * np.sin(2 * np.pi * 95 * u * L / 0.17)); add(x, fades(y, .02, .004), at)
            k = n_of(0.06); h = np.zeros(k); h[:12] = np.hanning(12); c = reson(h, [2650, 4120, 6350], [.05, .035, .02], [1, .8, .5]); add(x, c / np.abs(c).max(), at + L, 0.55)
        out.append(verb(x, room(0.25, r, 4500, 0.006), 0.25))
    return slots(out, 1.1)


def flush():
    """Upstairs. You hear it come down through the ceiling."""
    r = rng(120); L = 4.8; m = n_of(L); t = np.arange(m) / SR
    rush = moving(white(m, r), lambda f, x: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / (520 + 260 * np.exp(-x / 0.8))) / 0.9) ** 2)) * np.interp(t, [0, .12, .5, 1.6, 2.6, L], [0, .5, 1, .8, .28, .10])
    b = lib("Miscellania Raw/Misc 1/bubbles.wav"); b = b / rms(b) * rms(rush) * 0.9; g = np.zeros(m); add(g, b, 1.5, 1.0); add(g, kit.resample(b, .8), 0.4, .7)
    fill = bp(white(m, r), 900, 1700, 2) * np.interp(t, [0, 2.2, 3, L], [0, 0, .22, .16]); clunk = np.zeros(m); add(clunk, lp(white(n_of(.05), r), 500, 2) * env(n_of(.05), .001, .012), 0.02, 2.5)
    x = rush + g + fill * rms(rush) * 2 + clunk * rms(rush) * 2
    return fades(verb(lp(x, 750, 2), room(0.4, r, 900, 0.01), 0.4)[:m], 0.01, 0.9)


def paper():
    """A sheet lets go of its bit of tape, comes down the door and lands on the tiles."""
    r = rng(121); m = n_of(1.5); x = np.zeros(m)
    k = n_of(.05); add(x, hp(white(k, r), 2500, 1) * env(k, .001, .012), 0, .35)
    for i, at in enumerate((.10, .23, .37, .52, .66)):
        q = n_of(.13); add(x, bp(white(q, r), 600, 3600, 1) * np.hanning(q) ** 1.3 * (1 + .6 * np.sin(2 * np.pi * 60 * np.arange(q) / SR)), at + r.uniform(-.01, .01), .16 + .02 * i)
    s = norm(trim(lib("VSCO 1 Percussion/varWood/slapstick_quiet2.wav")))[:n_of(.2)]; add(x, hp(kit.resample(s, .8), 350, 1), .86, .5)
    q = n_of(.22); add(x, hp(white(q, r), 1800, 1) * env(q, .003, .05), .87, .12)
    return verb(x, room(0.9, r, 4200, 0.01), 0.35)[:m]


def tear():
    """A page out of a notebook, slowly: he means it."""
    r = rng(122); L = 1.15; m = n_of(L); t = np.arange(m) / SR; x = np.zeros(m); at = 0.03
    while at < L - .2:
        u = at / L; q = n_of(r.uniform(.004, .012)); add(x, bp(white(q, r), 1100 + 900 * u, 6500, 1) * np.hanning(q), at, r.uniform(.35, 1) * (0.55 + .6 * u)); at += r.exponential(.0048 - .0022 * u) + .0012
    sh = bp(white(m, r), 1400, 5200, 1) * np.interp(t, [0, .1, .75, .95, 1.0, L], [0, .3, .5, .8, 0, 0]); x += sh * .22
    q = n_of(.12); add(x, bp(white(q, r), 500, 3000, 1) * env(q, .002, .03), L - .19, .35)
    return verb(x, room(.3, r, 4500), .1)[:m]


def kettle():
    """A tap into a kettle that is already full."""
    r = rng(123); L = 5.0; m = n_of(L); t = np.arange(m) / SR
    tap = bp(white(m, r), 700, 5200, 1); tap = tap / rms(tap); b = lib("Miscellania Raw/Misc 1/bubbles2.wav"); b2 = lib("Miscellania Raw/Misc 1/bubbles4.wav"); g = np.zeros(m)
    for i in range(7): add(g, kit.resample(norm(b if i % 2 else b2), r.uniform(1.25, 1.75)), i * .72 + r.uniform(0, .2), r.uniform(.6, 1))
    over = drops(m, 90, [puddle_drop(r) for _ in range(16)], r, .7)
    x = .34 * tap * (1 + .15 * slow(m, r, 3, False)) + .9 * g / rms(g) + .45 * over / rms(over)
    x *= np.interp(t, [0, .15, L - .7, L], [0, 1, 1, 0]); return verb(shape(x, curve([(120, -14), (350, -2), (1200, 0), (4000, -7), (9000, -20)])), room(.3, r, 3500, .007), .3)[:m]


# ── the van and the old car ──────────────────────────────────────────────
def wiper():
    """One stroke: rubber over wet glass, and the arm knocking at the end."""
    r = rng(124); m = n_of(1.0); t = np.arange(m) / SR; q = n_of(.52); u = np.arange(q) / q
    rub = bp(white(q, r), 420, 2400, 1) * np.sin(np.pi * u) ** .6 * (1 + .25 * slow(q, r, 30, False)); x = np.zeros(m); add(x, rub / rms(rub) * .10, 0.02)
    sq = np.sin(2 * np.pi * np.cumsum(620 + 160 * u + 25 * slow(q, r, 20, False)) / SR) * np.exp(-((u - .8) / .10) ** 2); add(x, sq, .02, .022)
    for at, g in ((.0, .35), (.56, 1)):
        k = n_of(.09); h = np.zeros(k); h[:90] = np.hanning(90); y = reson(h, [118, 233, 410, 690], [.06, .05, .03, .02], [1, .8, .5, .3]); add(x, y / np.abs(y).max(), at, .42 * g)
    return verb(x, room(.1, r, 2000, .004), .2)[:m]


def glovebox():
    """It shuts. It thinks about it. It opens. Two of those."""
    r = rng(125); out = []; c = norm(trim(lib("VSCO 1 Percussion/varWood/slapstick_quiet1.wav"))); w = norm(trim(lib("VSCO 1 Percussion/varWood/wood_click_mp.wav")))
    for gap in (.50, .34):
        x = np.zeros(n_of(1.7)); add(x, lp(kit.resample(c, .62)[:n_of(.16)], 1700, 1), 0, .85); k = n_of(.12); tt = np.arange(k) / SR
        add(x, np.sin(2 * np.pi * np.cumsum(105 + 60 * np.exp(-tt / .015)) / SR) * np.exp(-tt / .03), 0, .5); add(x, hp(kit.resample(w, 1.4)[:n_of(.03)], 900, 1), .012, .35)
        at = gap; add(x, hp(kit.resample(w, 1.15)[:n_of(.03)], 700, 1), at, .42)
        q = n_of(.16); f = 480; cr = kit.glottis(np.linspace(46, 70, q), r, .1); add(x, bp(cr, 350, 1500, 1) * np.hanning(q), at + .03, .10)
        drop = lp(kit.resample(c, .8)[:n_of(.07)], 1400, 1); drop = drop * env(len(drop), .0005, .02)
        for i, d in enumerate((.20, .285, .335, .365)): add(x, drop, at + d, .55 * .52 ** i)
        out.append(verb(x, room(.09, r, 2400, .004), .3))
    return slots(out, 1.6)


def starter():
    """The van, from the kitchen: it takes him three goes."""
    r = rng(126); L = 6.4; m = n_of(L); x = np.zeros(m)
    def crank(at, d, catch):
        q = n_of(d); t = np.arange(q) / SR; rate = 5.6 * (1 - .10 * t / d); ph = np.cumsum(rate) / SR; load = .55 + .45 * np.cos(2 * np.pi * ph)
        whine = sum(a * np.sin(2 * np.pi * np.cumsum(f * (1 + .10 * (1 - load))) / SR) for f, a in ((172, 1), (344, .6), (516, .5), (860, .25))); grit = bp(white(q, r), 300, 1500, 1)
        add(x, fades((whine * .32 + .7 * grit) * (.35 + load ** 2), .02, .05), at, .55)
        if catch:
            k = n_of(L - at - d); u = np.arange(k) / SR; f = 11.5 + 9 * np.exp(-((u - .32) / .28) ** 2); p = np.cumsum(f) / SR; e = np.zeros(k)
            for h, a in ((1, .2), (2, .4), (4, 1), (6, .4), (8, .7), (12, .4), (16, .25), (24, .12)): e += a * np.sin(2 * np.pi * h * p + r.uniform(0, 6))
            kn = bp(white(k, r), 500, 1900, 1) * np.exp(-((4 * p) % 1) * 7); y = e / rms(e) * .30 + .13 * kn / rms(kn); add(x, fades(y, .04, 1.0) * (1 + .5 * np.exp(-((u - .32) / .3) ** 2)), at + d - .05)
    crank(0, .85, False); crank(1.45, 1.0, False); crank(3.1, 1.1, True)
    return fades(verb(x, room(.3, r, 1400, .02), .3)[:m], .01, .7)


def car():
    """An old car pulls in, gets its breath, and keeps its wipers going."""
    r = rng(127); L = 5.6; m = n_of(L); t = np.arange(m) / SR
    f = np.interp(t, [0, 1.8, 2.5, 3.0, L], [15.5, 13, 9.5, 11.6, 11.4]); ph = np.cumsum(f) / SR; e = np.zeros(m)
    for h, a in ((1, .25), (2, .5), (3, .2), (4, 1), (6, .4), (8, .55), (10, .2), (12, .25), (16, .15), (20, .09)): e += a * np.sin(2 * np.pi * h * ph + r.uniform(0, 6)) * (1 + .18 * slow(m, r, 7, False))
    pop = bp(white(m, r), 250, 1100, 1) * np.exp(-((4 * ph) % 1) * 6) * (1 + .5 * slow(m, r, 9, False)); near = np.interp(t, [0, 1.6, 2.4, L], [.10, .75, 1, .9])
    tyre = bp(white(m, r), 500, 3000, 1) * np.interp(t, [0, 1.2, 2.3, 2.5, L], [.4, 1, .5, 0, 0]); x = (e / rms(e) * .5 + .28 * pop / rms(pop)) * near + .30 * tyre / rms(tyre) * near
    k = n_of(.30); br = kit.glottis(np.linspace(95, 70, k), r, .05); add(x, bp(br, 700, 2600, 1) * np.hanning(k), 2.25, .10)
    w = wiper(); w = w / np.abs(w).max()
    for at in (.7, 2.0, 3.3, 4.6): add(x, w, at, .42 * np.interp(at, [0, 2, L], [.4, 1, 1]))
    return fades(verb(shape(x, curve([(40, -10), (110, 0), (900, 0), (3000, -7), (8000, -20)])), room(.35, r, 2500, .02), .2)[:m], .3, 1.1)


def window():
    """A car window, wound down by hand: seven squeaks."""
    r = rng(128); m = n_of(2.0); x = np.zeros(m)
    for i in range(6):
        q = n_of(.20); u = np.arange(q) / q; f = 640 + 120 * np.sin(np.pi * u) + 40 * i; y = sum(np.sin(2 * np.pi * k * np.cumsum(f * (1 + .02 * slow(q, r, 40, False))) / SR) / k for k in (1, 2, 3)) * np.sin(np.pi * u) ** 2
        rub = bp(white(q, r), 500, 2600, 1) * np.sin(np.pi * u); add(x, .10 * y + .30 * rub, .05 + i * .245 + r.uniform(-.012, .012), r.uniform(.7, 1))
        k = n_of(.04); add(x, lp(white(k, r), 900, 2) * env(k, .001, .008), .05 + i * .245 + .1, .35)
    k = n_of(.08); add(x, lp(white(k, r), 600, 2) * env(k, .001, .015), 1.55, .8)
    return verb(x, room(.12, r, 2400, .005), .25)[:m]


# ── what people wear and carry ───────────────────────────────────────────
def boots():
    """A boot out of the mud, and the other one."""
    r = rng(129); m = n_of(1.7); x = np.zeros(m)
    for at, g in ((0, 1), (.72, .8)):
        q = n_of(.34); u = np.arange(q) / q; suck = moving(white(q + 4096, r), lambda f, t: np.exp(-.5 * (np.log2(np.maximum(f, 20) / (330 + 2600 * np.clip(t, 0, .34)))/ .55) ** 2))[:q] * u ** 1.6; add(x, suck / rms(suck) * .16, at, g)
        for k in range(5): add(x, kit.resample(puddle_drop(r), .32), at + .27 + k * .018 + r.uniform(0, .01), .5 * g * r.uniform(.4, 1))
        k = n_of(.06); add(x, lp(white(k, r), 800, 2) * env(k, .001, .010), at + .34, .85 * g)
    return verb(x, room(.25, r, 2500, .02), .1)[:m]


def box():
    """A shoebox lid, off and on."""
    r = rng(130); m = n_of(1.3); x = np.zeros(m); q = n_of(.24)
    add(x, bp(white(q, r), 500, 3200, 1) * np.hanning(q) * (1 + .7 * np.sin(2 * np.pi * 34 * np.arange(q) / SR)), 0, .16)
    s = norm(trim(lib("VSCO 1 Percussion/varWood/slapstick_quiet1.wav")))
    for at, rt, g in ((.62, .42, .8), (.70, .5, .35)): add(x, lp(kit.resample(s, rt)[:n_of(.16)], 1100, 1), at, g)
    k = n_of(.10); tt = np.arange(k) / SR; add(x, np.sin(2 * np.pi * 165 * tt) * np.exp(-tt / .02), .62, .35)
    return verb(x, room(.12, r, 2200, .005), .25)[:m]


def tape():
    """Tape off a roll, then torn: somebody marking a boot."""
    r = rng(131); m = n_of(1.35); x = np.zeros(m); t = np.arange(m) / SR; at = 0.0
    while at < .85: q = n_of(.006); add(x, bp(white(q, r), 900, 5200, 1) * np.hanning(q), at, r.uniform(.5, 1)); at += .0062 * r.uniform(.6, 1.5)
    x *= np.interp(t, [0, .06, .55, .84, .87, 1.35], [0, .7, 1, .9, 0, 0]); q = n_of(.09); add(x, hp(white(q, r), 1500, 1) * env(q, .001, .02), .98, .9)
    return verb(x, room(.3, r, 3500, .02), .1)[:m]


def zipper():
    """The bag with the folder in it, slowly, all the way round (a real ratchet: VSCO 2 CE)."""
    r = rng(132); m = n_of(1.7); x = np.zeros(m); s = lib("Percussion/Ratchet1-Crank_v1_rr1_Sum.wav"); c = trim(s)[:n_of(.018)]; c = fades(hp(c / np.abs(c).max(), 1400, 1), .0004, .006); at = .02
    while at < 1.45: u = at / 1.45; add(x, c, at, r.uniform(.4, 1) * (.7 + .3 * np.sin(6 * u))); at += (.019 - .009 * np.sin(np.pi * u)) * r.uniform(.92, 1.08)
    return verb(lp(x, 6500, 1), room(.3, r, 3500, .02), .12)[:m]


# ── phones ───────────────────────────────────────────────────────────────
def buzz(r, L, table=True):
    q = n_of(L); t = np.arange(q) / SR; f = 158 * (1 - .10 * np.exp(-t / .04)); ph = 2 * np.pi * np.cumsum(f * (1 + .004 * slow(q, r, 12, False))) / SR
    x = sum(a * np.sin(k * ph + k) for k, a in ((1, .6), (2, 1), (3, .7), (4, .5), (6, .35), (8, .2), (11, .1)))
    rat = bp(white(q, r), 1200, 3800, 1) * np.clip(np.sin(ph), 0, 1) ** 5
    return fades(x / rms(x) * .10 + (.05 if table else .015) * rat / rms(rat), .03, .05)


def text():
    """A phone on a bench: two short shudders."""
    r = rng(133); x = np.zeros(n_of(1.0)); add(x, buzz(r, .20), 0); add(x, buzz(r, .26), .33)
    return verb(shape(x, curve([(100, -8), (300, 0), (2500, 0), (7000, -12)])), room(.2, r, 2600, .01), .25)[:n_of(1.0)]


def phone():
    """A phone ringing on a table: it shudders, and plays four notes nobody chose."""
    r = rng(134); x = np.zeros(n_of(3.6))
    for k in range(2):
        add(x, buzz(r, .95), k * 1.75, .8)
        for i, p in enumerate((76, 81, 80, 76, 73, 76)):
            f = 440 * 2 ** ((p - 69) / 12); q = n_of(.4); t = np.arange(q) / SR; y = np.sin(2 * np.pi * f * t) * np.exp(-t / .11) + .28 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / .025); add(x, fades(y, .001, .05), k * 1.75 + i * .15, .30)
    return verb(shape(x, curve([(100, -9), (350, 0), (3500, 0), (8000, -10)])), room(.3, r, 3200, .01), .25)[:n_of(3.6)]


def ringing():
    """What you hear in your ear while it rings at his end."""
    m = n_of(2.2); t = np.arange(m) / SR; g = ((t % 3.0) < .4) | (((t % 3.0) >= .6) & ((t % 3.0) < 1.0)); g = lp(g.astype(float), 60, 2)
    x = (np.sin(2 * np.pi * 400 * t) + np.sin(2 * np.pi * 450 * t)) * g; x = np.tanh(x * 1.2)
    return fades(bp(x, 380, 3000, 1), .01, .2)


# ── crowds ───────────────────────────────────────────────────────────────
def chant():
    """WHO ARE YA? Twice, by about thirty voices with terrace all round them. The words are in the vowels."""
    r = rng(135); L = 4.9; m = n_of(L); x = np.zeros(m); beat = .335
    for v in range(32):
        late = r.normal(0, .030); f = 2 ** r.normal(0, 1.7 / 12) * (212 if r.random() < .82 else 330); sp = r.uniform(.94, 1.05) * (1 if f < 290 else 1.13); g = r.uniform(.5, 1)
        for rep in range(2):
            t0 = .10 + late + rep * beat * 6.0 + r.normal(0, .014); D = beat * 3.75; q = n_of(D + .15); t = np.arange(q) / SR
            p = f * np.interp(t, [0, beat * .9, beat * 1.05, beat * 1.9, beat * 2.05, beat * 2.5, D], [.96, 1.0, 1.04, 1.02, 1.17, 1.12, .84]) * (1 + .010 * np.sin(2 * np.pi * r.uniform(4.5, 6.5) * t + r.uniform(0, 6)))
            a = np.interp(t, [0, .05, beat * .75, beat * .97, beat * 1.12, beat * 1.75, beat * 1.96, beat * 2.12, beat * 2.8, D, D + .1], [0, .8, .85, .38, .95, .85, .42, 1.0, .95, .3, 0])
            src = kit.glottis(p, r, .03, 1.7) * a + .03 * white(q, r) * a; H = n_of(.07); src[:H] += .22 * white(H, r) * np.hanning(H)
            y = kit.mouth(src, [(0, "u"), (beat * .45, "u"), (beat * .95, "w"), (beat * 1.12, "a"), (beat * 1.7, "A"), (beat * 1.98, "y"), (beat * 2.2, "a"), (D, "@")], r, sp, (90, 110, 170, 240), (1, .95, .55, .28))
            add(x, y / (np.abs(y).max() + 1e-9), t0, g)
    bed = grains(game("crowd-cheer-stadium"), m, r, (.4, .8), 7, 2.4, (.1, .6)); x = x / rms(x) + .32 * bed / rms(bed)
    x = shape(x, curve([(120, -10), (260, 0), (1100, 0), (2600, -4), (4500, -12), (9000, -28)]))
    return fades(verb(x, room(1.3, r, 2600, .04), .55)[:m], .05, .7)


def shouts():
    """Training, the far pitch: four men who all want the ball."""
    r = rng(136)
    return slots([far(np.concatenate([shout(r, f, v, L), np.zeros(n_of(.6))]), r, 1700, .6, .9) for f, v, L in ((215, "ea", .30), (188, "Ao", .38), (240, "ei", .26), (172, "oA", .45))], 1.5)


# ── feet: four surfaces, four steps each ─────────────────────────────────
def steps_mud():
    r = rng(141); out = []
    for i in range(4):
        x = np.zeros(n_of(.42)); k = n_of(.09); tt = np.arange(k) / SR; add(x, np.sin(2 * np.pi * np.cumsum(62 + 40 * np.exp(-tt / .015)) / SR) * np.exp(-tt / .028), 0, .55); add(x, lp(white(k, r), 700, 2) * env(k, .003, .020), 0, .8)
        q = n_of(.16); s = bp(white(q, r), 500, 2600, 1) * np.hanning(q) ** .7; add(x, s, .06, .16)
        for j in range(int(r.integers(4, 8))): add(x, kit.resample(puddle_drop(r), r.uniform(.35, .7)), .07 + r.uniform(0, .13), r.uniform(.1, .36))
        out.append(x * r.uniform(.85, 1))
    return slots(out, .5)


def steps_tile():
    """Studs on tile: five little hammers and a scrape."""
    r = rng(142); out = []; c = [norm(trim(lib(f"VSCO 1 Percussion/varWood/{n}.wav"))) for n in ("claves_pp1", "wood_click_pp_1", "wood_click_pp_2")]
    for i in range(4):
        x = np.zeros(n_of(.45))
        for j, d in enumerate(np.sort(r.uniform(0, .016, 3)).tolist() + np.sort(r.uniform(.060, .095, 3)).tolist()):
            s = kit.resample(c[int(r.integers(3))], r.uniform(.72, 1.25))[:n_of(.03)]; add(x, s * np.exp(-np.arange(len(s)) / SR / .006), d, r.uniform(.4, 1) * (1 if j < 3 else .7))
        k = n_of(.05); add(x, lp(white(k, r), 900, 2) * env(k, .001, .010), 0, .55)
        out.append(verb(x, room(.9, r, 3800, .012), .30))
    return slots(out, .55)


def steps_road():
    """Trainers on a wet pavement."""
    r = rng(143); out = []
    for i in range(4):
        x = np.zeros(n_of(.4)); k = n_of(.05)
        add(x, lp(white(k, r), 1300, 2) * env(k, .001, .009), 0, .8); add(x, lp(white(k, r), 1600, 2) * env(k, .002, .010), .085, .42)
        q = n_of(.13); add(x, bp(white(q, r), 2200, 7000, 1) * np.hanning(q), .02, .13); add(x, bp(white(q, r), 2600, 8000, 1) * np.hanning(q), .11, .09)
        out.append(verb(x, room(.35, r, 2600, .025), .18) * r.uniform(.85, 1))
    return slots(out, .5)


def steps_soft():
    """Shoes on carpet or lino: hardly there."""
    r = rng(144); out = []
    for i in range(4):
        x = np.zeros(n_of(.35)); k = n_of(.09); tt = np.arange(k) / SR; add(x, np.sin(2 * np.pi * 84 * tt) * np.exp(-tt / .022), 0, .5); add(x, lp(white(k, r), 480, 2) * env(k, .004, .018), 0, .9)
        q = n_of(.12); add(x, bp(white(q, r), 900, 3200, 1) * np.hanning(q), .05, .035); out.append(verb(x, room(.2, r, 1500, .008), .15) * r.uniform(.85, 1))
    return slots(out, .45)


# ── the things the second draft asks for ─────────────────────────────────
def van_stops():
    """Something comes down a wet road, sees a football in it, and stops."""
    r = rng(140); L = 4.6; m = n_of(L); t = np.arange(m) / SR
    f = np.interp(t, [0, 1.0, 2.0, 2.35, L], [24, 21, 12.5, 11.2, 11.4]); ph = np.cumsum(f) / SR; e = np.zeros(m)
    for h, a in ((1, .2), (2, .5), (3, .2), (4, 1), (6, .4), (8, .6), (10, .2), (12, .3), (16, .2), (20, .12)): e += a * np.sin(2 * np.pi * h * ph + r.uniform(0, 6)) * (1 + .18 * slow(m, r, 7, False))
    near = np.interp(t, [0, 1.1, 1.9, L], [.05, .6, 1, .85]); knock = bp(white(m, r), 500, 1700, 1) * np.exp(-((4 * ph) % 1) * 7)
    tyre = shape(white(m, r), curve([(300, -24), (900, -6), (2200, 0), (5000, -3), (9000, -14)])) * np.interp(t, [0, 1.0, 1.55, 2.05, 2.1, L], [.10, .75, 1, .25, 0, 0])
    k = n_of(.75); u = np.linspace(0, 1, k); sq = np.zeros(k)      # wet brakes: two notes that beat, and give up
    for f0, g in ((2140, 1), (2215, .7), (4290, .25)): sq += g * np.sin(2 * np.pi * np.cumsum(f0 * (1 - .035 * u ** 2)) / SR)
    sq *= np.sin(np.pi * u) ** .6 * (1 + .5 * slow(k, r, 22, False))
    x = (e / rms(e) * .42 + .22 * knock / rms(knock)) * near + .46 * tyre / rms(tyre) * near
    add(x, sq, 1.32, .16)
    c = n_of(.25); add(x, lp(white(c, r), 260, 2) * env(c, .01, .06), 2.08, .7)          # the body rocks on its springs
    return fades(verb(shape(x, curve([(40, -12), (110, 0), (900, 0), (4000, -5), (9000, -18)])), room(.5, r, 2600, .03), .25)[:m], .25, 1.5)


def sash():
    """An old sash window going up at midnight: a rub, a rattle of loose glass, the weight knocking in the wall, the top."""
    r = rng(141); m = n_of(1.55); x = np.zeros(m); k = n_of(.62); u = np.linspace(0, 1, k)
    grab = (np.sin(2 * np.pi * np.cumsum(np.interp(u, [0, .2, 1], [22, 46, 64])) / SR) > .3) * 1.0
    rub = shape(white(k, r), curve([(150, -10), (350, 0), (1200, -2), (3000, -12), (8000, -30)])) * (.35 + .65 * lp(grab, 300, 1)) * np.interp(u, [0, .1, .8, 1], [.3, .8, 1, .5])
    add(x, rub / np.abs(rub).max(), 0, .42)
    for at in r.uniform(.05, .6, 10):                              # glass, loose in its putty
        q = n_of(.05); h = np.zeros(q); h[:24] = np.hanning(24)
        g = reson(h, [2350, 3120, 4480], [.03, .025, .02], [1, .8, .5]); add(x, g / np.abs(g).max(), at, r.uniform(.05, .16))
    for at, g in ((.24, .3), (.64, 1), (.72, .4)):                 # the weight in the wall, then the frame meets the top
        q = n_of(.35); h = np.zeros(q); h[:n_of(.003)] = np.hanning(n_of(.003)); w = reson(h, [128, 247, 402, 640, 1050], [.16, .13, .1, .07, .05], [1, .9, .7, .4, .25]); add(x, w / np.abs(w).max(), at, .85 * g)
    return verb(x, room(.8, r, 2600, .045), .35)[:m]


def light_off():
    """The cage's one light goes off on its own: a relay in a box, the hum letting go, the glass cooling."""
    r = rng(142); m = n_of(1.7); t = np.arange(m) / SR; x = np.zeros(m)
    for at, g in ((0, 1), (.011, .55)):
        q = n_of(.25); h = np.zeros(q); h[:n_of(.0012)] = np.hanning(n_of(.0012)); c = reson(h, [430, 1040, 1830, 3050], [.07, .06, .05, .035], [.5, 1, 1, .8]); add(x, c / np.abs(c).max(), at, g)
    hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((100, 1), (200, .7), (300, .5), (600, .25), (1200, .1))) * np.exp(-t / .07); add(x, hum, 0, .16)
    for at, g in ((.62, .10), (1.05, .05)):
        q = n_of(.2); h = np.zeros(q); h[:12] = 1; c = reson(h, [3380, 5120], [.12, .07], [1, .5]); add(x, c / np.abs(c).max(), at, g)
    return verb(x, room(.7, r, 2600, .04), .35)[:m]


def left_foot():
    """They have made him a song. It is two words. A few dozen voices on LEFT, FOOT, and three claps after."""
    r = rng(143); beat = .46; L = beat * 16 + .9; m = n_of(L); x = np.zeros(m); claps = np.zeros(m)
    for v in range(36):
        late = r.normal(0, .032); f = 2 ** r.normal(0, 1.5 / 12) * (208 if r.random() < .82 else 326); sp = r.uniform(.94, 1.05) * (1 if f < 290 else 1.13); g = r.uniform(.5, 1)
        for rep in range(2):
            for word, at, pitch in (("left", 0, 1.12), ("foot", 2, .944)):
                D = beat * 1.55; q = n_of(D + .15); t = np.arange(q) / SR; t0 = .10 + late + (rep * 8 + at) * beat + r.normal(0, .014)
                p = f * pitch * (1 + .05 * np.exp(-t / .06) * (1 if word == "foot" else -1) - .05 * np.clip(t / D, 0, 1) ** 3) * (1 + .010 * np.sin(2 * np.pi * r.uniform(4.5, 6.5) * t + r.uniform(0, 6)))
                end = D * .74                                       # the vowel stops, then an F and a T, or a T
                a = np.interp(t, [0, .035, .10, end - .05, end, end + .02, D], [0, .5, 1, .85, .10, 0, 0])
                src = kit.glottis(p, r, .03, 1.7) * a + .03 * white(q, r) * a
                if word == "left": y = kit.mouth(src, [(0, "y"), (.03, "@"), (.09, "e"), (end, "e"), (D, "@")], r, sp, (90, 110, 170, 240), (1, .95, .55, .28))
                else: y = kit.mouth(src, [(0, "w"), (.06, "u"), (end, "u"), (D, "@")], r, sp, (90, 110, 170, 240), (1, .95, .45, .2))
                y = y / (np.abs(y).max() + 1e-9); hiss = np.zeros(q)
                if word == "foot": H = n_of(.11); add(hiss, bp(white(H, r), 1200, 6500, 1) * np.hanning(H), 0, .30); T = end
                else: H = n_of(.13); add(hiss, bp(white(H, r), 1200, 6500, 1) * np.hanning(H), end - .02, .28); T = end + .12
                add(hiss, hp(white(n_of(.03), r), 2200, 1) * env(n_of(.03), .001, .008), T, .5)
                add(x, y + hiss, t0, g)
            if r.random() < .8:
                for c in (4, 5, 6):
                    q = n_of(.05); fc = r.uniform(850, 1500); add(claps, bp(white(q, r), fc, fc * 2.3, 1) * env(q, .0006, .007), .10 + late * .6 + (rep * 8 + c) * beat + r.normal(0, .012), r.uniform(.4, 1))
    bed = grains(game("crowd-cheer-stadium"), m, r, (.4, .8), 7, 2.4, (.1, .6))
    x = x / rms(x) + .62 * claps / rms(claps) + .30 * bed / rms(bed)
    x = shape(x, curve([(120, -10), (260, 0), (1100, 0), (2600, -3), (4500, -9), (9000, -24)]))
    return fades(verb(x, room(1.3, r, 2800, .04), .5)[:m], .05, .8)


def crossbar():
    """You can hear the bar: a long steel tube, hit once, in a ground that has stopped breathing."""
    r = rng(144); m = n_of(2.9); x = np.zeros(m); h = np.zeros(m); h[:n_of(.0022)] = np.hanning(n_of(.0022))
    ring = reson(h, [176, 178.6, 486, 951, 1572, 2348, 3279], [1.4, 1.2, 1.7, 1.3, .9, .5, .3], [.30, .22, 1.3, 1.25, .95, .55, .3]); x += ring / np.abs(ring).max() * .8
    k = n_of(.12); t = np.arange(k) / SR; add(x, np.sin(2 * np.pi * np.cumsum(90 + 90 * np.exp(-t / .015)) / SR) * np.exp(-t / .03), 0, .6); add(x, lp(white(k, r), 2600, 2) * np.exp(-t / .004), 0, .5)
    return fades(verb(x, room(1.9, r, 2600, .07), .5)[:m], .0005, .5)


#  the first three notes of the tune (tune.py): the phone spells them going down in chapter 1 and up in the last picture
BLIPS = (932.33, 1174.66, 1396.91)


def beeps():
    """A phone's sound turned down, three presses; and turned up, three presses."""
    r = rng(145); out = []
    for notes, vols in ((BLIPS[::-1], (1, .5, .22)), (BLIPS, (.22, .5, 1))):
        x = np.zeros(n_of(1.4))
        for i, (f, g) in enumerate(zip(notes, vols)):
            k = n_of(.13); t = np.arange(k) / SR
            add(x, (np.sin(2 * np.pi * f * t) + .22 * np.sin(4 * np.pi * f * t) + .08 * np.sin(6 * np.pi * f * t)) * env(k, .002, .035), i * .34, g)
        out.append(hp(x, 500, 2))
    return slots(out, 1.5)


def indicator():
    """The indicator: tick, tock, for nobody."""
    r = rng(146); m = n_of(3.9); x = np.zeros(m)
    for i in range(11):
        q = n_of(.08); h = np.zeros(q); h[:n_of(.0008)] = np.hanning(n_of(.0008)); up = i % 2 == 0
        c = reson(h, [780, 1650, 3100, 4700] if up else [610, 1280, 2500, 3900], [.030, .022, .016, .010], [1, .9, .8, .4]); add(x, c / np.abs(c).max(), i * .345, (1 if up else .72) * r.uniform(.94, 1))
    return verb(x, room(.10, r, 2600, .004), .35)[:m]


def keys():
    """Car keys: out of a coat, or back into it."""
    r = rng(147); out = []
    for n, L in ((9, .75), (6, .5)):
        x = np.zeros(n_of(1.1))
        for i in range(n):
            q = n_of(.28); h = np.zeros(q); h[:14] = np.hanning(14); f = r.uniform(2700, 5200)
            c = reson(h, [f, f * 1.52, f * 2.31, f * .61], [r.uniform(.07, .2), .09, .06, .08], [1, .7, .45, .35]); add(x, c / np.abs(c).max(), L * (i / n) ** .8 + r.uniform(0, .035), r.uniform(.3, 1) * (.55 if i == 0 else 1))
        cloth = n_of(.5); add(x, bp(white(cloth, r), 500, 2600, 1) * np.hanning(cloth), .05, .06)
        out.append(verb(x, room(.12, r, 4000, .006), .2)[:len(x)])
    return slots(out, 1.2)


def squeak():
    """New boots. Can you hear that? No. (Leather that sticks and slips: short, rough, two feet.)"""
    r = rng(148); out = []
    for base in (760, 700):
        x = np.zeros(n_of(.80))
        for j, at in enumerate((0, .40)):
            L = .085 if j else .105; k = n_of(L); u = np.linspace(0, 1, k); f = base * (1.13 if j else 1) * (1 + .10 * u + .05 * slow(k, r, 120, False))
            ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1                                         # stick, slip
            y = reson(saw * (.6 + .4 * r.random(k)), [1480, 2350, 3500], [.012, .010, .008], [1, .8, .5]) * np.interp(u, [0, .12, .75, 1], [0, 1, .8, 0])
            add(x, y / np.abs(y).max(), at, .5 if j else .62); q = n_of(.07); add(x, lp(white(q, r), 900, 2) * env(q, .001, .012), at + L * .8, .5)
        out.append(verb(x, room(.7, r, 3200, .02), .30)[:len(x)])
    return slots(out, .9)


def letterbox():
    """A newspaper through a letter box, the right way round."""
    r = rng(149); m = n_of(1.6); x = np.zeros(m)
    k = n_of(.42); add(x, bp(white(k, r), 1300, 6000, 1) * np.hanning(k) ** .7 * (1 + .7 * slow(k, r, 45, False)), .10, .20)
    for at, g in ((.03, .35), (.60, 1), (.665, .45), (.71, .2)):
        q = n_of(.3); h = np.zeros(q); h[:n_of(.0012)] = np.hanning(n_of(.0012)); c = reson(h, [310, 690, 1240, 2130, 3350], [.10, .12, .10, .07, .05], [.8, 1, .8, .6, .35]); add(x, c / np.abs(c).max(), at, .8 * g)
    q = n_of(.12); add(x, lp(white(q, r), 420, 2) * env(q, .002, .025), .92, .9)
    return verb(x, room(.5, r, 2800, .03), .25)[:m]


def housephone():
    """The house phone. You did not know it still worked: two bells and a clapper, ring ring."""
    r = rng(150); m = n_of(2.2); x = np.zeros(m); per = .040
    bells = [reson(np.concatenate([np.hanning(20), np.zeros(n_of(.9))]), [f, f * 2.02, f * 2.93, f * 4.11], [.75, .5, .32, .18], [1, .55, .5, .25]) for f in (1318, 1046)]
    for start in (0, .62):
        for i in range(int(.42 / per)):
            b = bells[i % 2]; add(x, b / np.abs(b).max(), start + i * per + r.uniform(-.001, .001), r.uniform(.75, 1) * .30)
    case = bp(white(m, r), 300, 900, 1) * np.interp(np.arange(m) / SR, [0, .42, .43, .62, 1.04, 1.05, 3], [1, 1, 0, 1, 1, 0, 0]); x += .02 * case / rms(case) * .5
    return fades(lp(verb(x, room(.35, r, 3500, .015), .3), 5200, 1)[:m], .001, .4)


#     name                  maker            kbps  peak dBFS   takes
OBJECTS = {
    "story-dog":          (dog, 32, 24000, -6, 2),
    "story-birds":        (birds, 32, 24000, -8, 4),
    "story-pigeon":       (pigeon, 24, 24000, -8, 1),
    "story-car-wet":      (car_wet, 32, 24000, -8, 2),
    "story-bus":          (bus, 32, 24000, -5, 1),
    "story-train":        (train, 24, 24000, -8, 1),
    "story-icecream":     (icecream, 24, 24000, -8, 1),
    "story-horn":         (lambda: horn(.32), 40, 24000, -6, 1),
    "story-horn-long":    (lambda: horn(1.5), 32, 24000, -6, 1),
    "story-car-alarm":    (alarm, 32, 24000, -8, 1),
    "story-garage":       (garage, 40, 24000, -4, 4),
    "story-wire":         (wire, 48, 32000, -6, 2),
    "story-knock":        (knock, 40, 24000, -5, 1),
    "story-door":         (door, 40, 24000, -6, 1),
    "story-glass":        (glass, 48, 32000, -8, 3),
    "story-fruit-machine": (fruit_machine, 32, 24000, -10, 1),
    "story-drip":         (drip, 48, 32000, -8, 4),
    "story-pipe":         (pipe, 32, 24000, -8, 2),
    "story-cutlery":      (cutlery, 48, 32000, -8, 3),
    "story-scissors":     (scissors, 56, 32000, -8, 2),
    "story-flush":        (flush, 32, 24000, -8, 1),
    "story-paper":        (paper, 56, 32000, -8, 1),
    "story-tear":         (tear, 56, 32000, -8, 1),
    "story-kettle":       (kettle, 40, 32000, -8, 1),
    "story-wiper":        (wiper, 40, 24000, -8, 1),
    "story-glovebox":     (glovebox, 48, 32000, -6, 2),
    "story-starter":      (starter, 32, 24000, -6, 1),
    "story-car":          (car, 32, 24000, -6, 1),
    "story-window":       (window, 40, 24000, -8, 1),
    "story-boots":        (boots, 48, 32000, -6, 1),
    "story-box":          (box, 48, 32000, -8, 1),
    "story-tape":         (tape, 56, 32000, -8, 1),
    "story-zip":          (zipper, 48, 32000, -10, 1),
    "story-text":         (text, 48, 32000, -8, 1),
    "story-phone":        (phone, 48, 32000, -8, 1),
    "story-ringing":      (ringing, 24, 24000, -10, 1),
    "story-chant":        (chant, 40, 24000, -4, 1),
    "story-shouts":       (shouts, 24, 24000, -6, 4),
    "story-steps-mud":    (steps_mud, 48, 32000, -6, 4),
    "story-steps-tile":   (steps_tile, 48, 32000, -6, 4),
    "story-steps-road":   (steps_road, 48, 32000, -6, 4),
    "story-steps-soft":   (steps_soft, 40, 32000, -8, 4),
    "story-van-stops":    (van_stops, 40, 24000, -6, 1),
    "story-sash":         (sash, 56, 32000, -5, 1),
    "story-light-off":    (light_off, 56, 32000, -8, 1),
    "story-left-foot":    (left_foot, 40, 24000, -4, 1),
    "story-bar":          (crossbar, 48, 32000, -5, 1),
    "story-beeps":        (beeps, 32, 24000, -10, 2),
    "story-indicator":    (indicator, 40, 32000, -8, 1),
    "story-keys":         (keys, 48, 32000, -10, 2),
    "story-squeak":       (squeak, 48, 32000, -8, 2),
    "story-letterbox":    (letterbox, 48, 32000, -6, 1),
    "story-housephone":   (housephone, 48, 32000, -8, 1),
}
