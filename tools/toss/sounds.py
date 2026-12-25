"""Every knock, clang and splash of Mind the Window, made from nothing but sums (no recordings).

   python tools/toss/sounds.py OUT          writes OUT/<name>.mp3 (needs numpy and ffmpeg)

A knock is a handful of ringing notes (a thing's own notes) and a puff of noise (the slap of leather).
What a thing is made of is mostly how high its notes are and how fast they die.
"""
import subprocess, sys, os
import numpy as np

SR = 44100; OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(11)
T = lambda s: np.arange(int(SR * s)) / SR

def ring(dur, notes, wob=0.0):
    """notes: (hertz, loudness, seconds to die away to a thousandth)"""
    t = T(dur); y = np.zeros_like(t)
    for f, a, d in notes: y += a * np.sin(2 * np.pi * f * t * (1 + wob * np.exp(-t * 40)) + R.uniform(0, 6.28)) * np.exp(-6.9 * t / d)
    return y
def band(y, lo, hi, soft=0.25):
    F = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); lf = np.log2(np.maximum(f, 1)); g = 1 / (1 + np.exp(-(lf - np.log2(lo)) / soft)) / (1 + np.exp((lf - np.log2(hi)) / soft)); return np.fft.irfft(F * g, len(y))
def hiss(dur, lo, hi, d, attack=0.0015):
    t = T(dur); y = band(R.normal(0, 1, len(t)), lo, hi); y /= np.abs(y).max() + 1e-9; return y * np.exp(-6.9 * t / d) * np.minimum(1, t / attack)
def thump(dur, f0, f1, d, drop=0.03): t = T(dur); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / drop)) / SR) * np.exp(-6.9 * t / d) * np.minimum(1, t / 0.0012)
def mix(*parts):
    n = max(len(p[0]) + int(p[2] * SR) for p in parts); y = np.zeros(n)
    for p, g, at in parts: i = int(at * SR); y[i:i + len(p)] += p * g
    return y
def garden(y, wet=0.10):
    """The slap off the fences and the house: a few early copies and a short dull tail."""
    tail = int(0.5 * SR); out = np.concatenate([y, np.zeros(tail)]); dull = band(np.concatenate([y, np.zeros(tail)]), 120, 2600)
    for at, g in ((0.017, 0.5), (0.029, 0.42), (0.043, 0.3), (0.061, 0.22), (0.088, 0.13)): i = int(at * SR); out[i:] += dull[:-i] * g * wet * 2
    n = band(R.normal(0, 1, tail), 200, 2400) * np.exp(-np.arange(tail) / SR * 16); n /= np.sqrt((n ** 2).sum()); L = len(out) + tail; F = np.fft.irfft(np.fft.rfft(dull, L) * np.fft.rfft(n, L), L)[:len(out)]; return out + F * wet * 0.55
def save(name, y, peak=0.85, kb=80, fade=0.03):
    y = np.atleast_2d(y); m = np.abs(y).max(); y = np.tanh(y / m * 1.25) / np.tanh(1.25) * peak; n = int(fade * SR); y[:, -n:] *= np.linspace(1, 0, n)
    if y.shape[0] == 1: # cut the silent end
        live = np.nonzero(np.abs(y[0]) > 0.0015)[0]; y = y[:, :min(y.shape[1], live[-1] + 400)]
    raw = (y.T * 32767).astype("<i2").tobytes(); p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", str(y.shape[0]), "-i", "-", "-codec:a", "libmp3lame", "-b:a", f"{kb}k", "-write_xing", "0", f"{OUT}/{name}.mp3"], input=raw); assert p.returncode == 0
    print(f"{name:12s} {y.shape[1] / SR:5.2f}s {os.path.getsize(f'{OUT}/{name}.mp3') / 1024:5.1f} KB")

# a football is a hollow thing: this is the air in it answering
ball = lambda k=1.0, d=0.09: ring(0.3, [(232 * k, 1, d), (376 * k, 0.55, d * 0.8), (611 * k, 0.28, d * 0.55), (905 * k, 0.16, d * 0.4)])

for i, k in enumerate((1.0, 0.94, 1.07)):
    save(f"kick{i + 1}", garden(mix((thump(0.32, 175 * k, 52 * k, 0.17), 1.0, 0), (hiss(0.09, 300, 3200, 0.035), 0.75, 0), (hiss(0.03, 2500, 9000, 0.012), 0.35, 0), (ball(0.82 * k, 0.10), 0.36, 0.002), (hiss(0.22, 2200, 8000, 0.16, 0.02), 0.10, 0.012)), 0.06), 0.95)
for i, k in enumerate((1.0, 0.92, 1.08)):
    save(f"grass{i + 1}", mix((thump(0.2, 120 * k, 62 * k, 0.11), 1, 0), (ball(0.9 * k, 0.05), 0.22, 0), (hiss(0.18, 1400, 7000, 0.12, 0.004), 0.20, 0), (hiss(0.05, 250, 1400, 0.03), 0.35, 0)), 0.7)
    save(f"slab{i + 1}", garden(mix((ball(1.45 * k, 0.16), 1, 0), (hiss(0.03, 1200, 7000, 0.010), 0.6, 0), (thump(0.1, 190 * k, 96 * k, 0.05), 0.6, 0)), 0.09), 0.8)
    save(f"wood{i + 1}", garden(mix((ring(0.4, [(148 * k, 1, 0.13), (263 * k, 0.8, 0.10), (421 * k, 0.55, 0.075), (688 * k, 0.4, 0.05), (1130 * k, 0.2, 0.03)]), 1, 0), (hiss(0.03, 500, 4200, 0.013), 0.8, 0), (ball(1.1 * k, 0.05), 0.35, 0)), 0.10), 0.85)
    save(f"rim{i + 1}", garden(mix((ring(0.3, [(402 * k, 1, 0.075), (731 * k, 0.8, 0.055), (1190 * k, 0.5, 0.04), (1875 * k, 0.28, 0.024)]), 1, 0), (hiss(0.02, 1200, 7000, 0.008), 0.6, 0)), 0.09), 0.75)
    save(f"bin{i + 1}", garden(mix((ring(0.6, [(92 * k, 1, 0.26), (141 * k, 0.8, 0.2), (227 * k, 0.65, 0.14), (352 * k, 0.4, 0.09), (540 * k, 0.22, 0.05)], 0.05), 1, 0), (hiss(0.05, 400, 3600, 0.02), 0.7, 0)), 0.10), 0.9)
    save(f"clay{i + 1}", garden(mix((ring(0.4, [(934 * k, 1, 0.11), (1718 * k, 0.75, 0.09), (2590 * k, 0.5, 0.07), (3870 * k, 0.3, 0.045), (5200 * k, 0.15, 0.03)]), 1, 0), (hiss(0.015, 2500, 9000, 0.007), 0.5, 0), (thump(0.08, 260, 150, 0.04), 0.5, 0)), 0.10), 0.7)
for i, k in enumerate((1.0, 0.9)):
    save(f"brick{i + 1}", garden(mix((ball(1.2 * k, 0.085), 1, 0), (hiss(0.05, 700, 5200, 0.022), 0.9, 0), (thump(0.1, 160, 88, 0.055), 0.7, 0)), 0.16), 0.85)
    save(f"cloth{i + 1}", mix((hiss(0.42, 90, 900, 0.30, 0.018), 1, 0), (hiss(0.4, 900, 5200, 0.22, 0.03) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * k * T(0.4))), 0.34, 0.01), (thump(0.15, 105 * k, 58 * k, 0.1), 0.8, 0)), 0.75)
    save(f"tyre{i + 1}", garden(mix((thump(0.3, 150 * k, 74 * k, 0.15), 1, 0), (ring(0.3, [(187 * k, 0.6, 0.11), (301 * k, 0.3, 0.07)]), 1, 0), (hiss(0.04, 300, 2000, 0.018), 0.6, 0)), 0.07), 0.8)
    save(f"tube{i + 1}", garden(mix((ring(0.7, [(611 * k, 1, 0.26), (1486 * k, 0.7, 0.2), (2710 * k, 0.42, 0.13), (4290 * k, 0.2, 0.07)]), 1, 0), (hiss(0.015, 1500, 8000, 0.006), 0.7, 0), (thump(0.08, 240, 140, 0.05), 0.5, 0)), 0.10), 0.7)
    save(f"glass{i + 1}", garden(mix((ring(0.6, [(1620 * k, 1, 0.15), (2874 * k, 0.8, 0.12), (4410 * k, 0.5, 0.09), (6230 * k, 0.3, 0.06)]), 0.7, 0), (ring(0.4, [(118 * k, 1, 0.13), (204 * k, 0.6, 0.09)]), 0.9, 0), (hiss(0.012, 2500, 9000, 0.005), 0.7, 0)), 0.12), 0.7)
    save(f"leaf{i + 1}", sum(np.pad(hiss(0.03, 1800, 9000, 0.016, 0.003), (int(a * SR), int((0.42 - a) * SR)))[:int(0.44 * SR)] * g for a, g in zip(np.sort(R.uniform(0, 0.36, 26)), R.uniform(0.3, 1, 26))), 0.5)

# the wheelie bin lid: slap, boom, and the rattle after
save("lid", garden(mix((hiss(0.05, 350, 5200, 0.022), 1.0, 0), (ring(0.7, [(83, 1, 0.3), (129, 0.9, 0.24), (208, 0.7, 0.16), (331, 0.5, 0.1), (557, 0.3, 0.06)], 0.05), 1.0, 0), (ring(0.25, [(182, 1, 0.08), (377, 0.6, 0.05)]), 0.42, 0.085), (hiss(0.03, 400, 4200, 0.012), 0.35, 0.085), (ring(0.2, [(194, 1, 0.06), (401, 0.6, 0.04)]), 0.22, 0.145), (hiss(0.02, 400, 4200, 0.01), 0.18, 0.145)), 0.14), 0.95)
# the lid leaning back on the fence
save("lidback", garden(mix((ring(0.4, [(163, 1, 0.13), (271, 0.7, 0.09), (455, 0.4, 0.05)]), 1, 0), (hiss(0.03, 400, 4000, 0.012), 0.6, 0)), 0.10), 0.7)
# trampoline: the mat's low note bends, forty springs jangle
t = T(1.1); boing = np.sin(2 * np.pi * np.cumsum(74 + 46 * np.exp(-t * 7) + 5 * np.sin(2 * np.pi * 7.5 * t)) / SR) * np.exp(-5.2 * t) * np.minimum(1, t / 0.006)
jang = sum(ring(1.0, [(f, 1, d)]) for f, d in zip(R.uniform(900, 4300, 18), R.uniform(0.12, 0.5, 18))) / 18 * (0.55 + 0.45 * np.sin(2 * np.pi * 9 * T(1.0)))
save("boing", garden(mix((boing, 1, 0), (jang, 0.75, 0.03), (hiss(0.06, 150, 1100, 0.04, 0.004), 0.5, 0)), 0.05), 0.9)
# into the water: a slap, the hole closing (a note that shoots up), drips
def drip(f, d): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.9 * (t / d) ** 1.6)) / SR) * np.exp(-5.5 * t / d) * np.minimum(1, t / 0.002)
save("splash", garden(mix((hiss(0.55, 500, 6500, 0.42, 0.006), 0.6, 0), (hiss(0.2, 120, 900, 0.14, 0.004), 0.9, 0), (drip(235, 0.16), 1.0, 0.05), (drip(410, 0.09), 0.5, 0.13), *[(drip(R.uniform(700, 1700), R.uniform(0.03, 0.06)), R.uniform(0.08, 0.28), at) for at in np.sort(R.uniform(0.16, 0.75, 13))]), 0.10), 0.85)
# into the grass box
save("box", mix((thump(0.2, 115, 62, 0.1), 1, 0), (hiss(0.25, 700, 6000, 0.17, 0.006), 0.6, 0), (ring(0.2, [(212, 0.6, 0.06), (388, 0.3, 0.04)]), 0.6, 0)), 0.8)
# the washing-up bowl
save("bowl", garden(mix((ring(0.4, [(311, 1, 0.12), (522, 0.6, 0.08), (838, 0.35, 0.05)]), 0.8, 0), (hiss(0.35, 600, 7000, 0.26, 0.005), 0.5, 0), (drip(290, 0.14), 0.9, 0.04), *[(drip(R.uniform(800, 1900), 0.04), 0.2, at) for at in R.uniform(0.12, 0.5, 8)]), 0.16), 0.85)
# the gnome going over: a rocking scrape, then the thud
save("topple", garden(mix((ring(0.25, [(880, 1, 0.07), (1640, 0.6, 0.05)]), 0.35, 0), (thump(0.3, 140, 60, 0.15), 1.0, 0.10), (ring(0.4, [(790, 1, 0.09), (1510, 0.7, 0.07), (2380, 0.4, 0.05)]), 0.6, 0.10), (ring(0.3, [(905, 1, 0.06), (1760, 0.6, 0.04)]), 0.25, 0.21)), 0.10), 0.85)
# the pull: one small stretch of leather per notch
for i, f in enumerate((1500, 1720)): save(f"notch{i + 1}", mix((ring(0.05, [(f, 1, 0.016), (f * 1.62, 0.5, 0.01)]), 1, 0), (hiss(0.02, 1800, 7000, 0.008), 0.6, 0)), 0.35, 64)
# air past a ball
t = T(0.42); save("whoosh", hiss(0.42, 380, 2600, 3, 0.05) * np.sin(np.pi * np.clip(t / 0.42, 0, 1)) ** 2, 0.4, 64)

# stars: three soft bells going up, and one for all three
def bell(f, d=1.1): return ring(d, [(f, 1, d), (f * 2.0, 0.45, d * 0.7), (f * 2.99, 0.22, d * 0.45), (f * 4.1, 0.13, d * 0.25), (f * 5.43, 0.08, d * 0.16)]) * np.minimum(1, T(d) / 0.002)
for i, f in enumerate((587.33, 739.99, 880.0)): save(f"star{i + 1}", garden(mix((bell(f), 1, 0), (bell(f * 2, 0.5), 0.22, 0.012), (hiss(0.02, 3000, 9000, 0.008), 0.15, 0)), 0.16), 0.7)
save("three", garden(mix(*[(bell(f, 1.5), g, at) for f, g, at in ((587.33, 0.7, 0), (739.99, 0.7, 0.07), (880.0, 0.7, 0.14), (1174.66, 1.0, 0.21), (1479.98, 0.5, 0.29))]), 0.2), 0.75, 96)

# a summer evening, going round for ever: air in the trees, birds near and far
L = 24.0; n = int(L * SR); t = np.arange(n) / SR; st = []
def loopband(lo, hi): F = np.zeros(n // 2 + 1, complex); f = np.fft.rfftfreq(n, 1 / SR); lf = np.log2(np.maximum(f, 1)); g = 1 / (1 + np.exp(-(lf - np.log2(lo)) / 0.5)) / (1 + np.exp((lf - np.log2(hi)) / 0.5)); F = g * (R.normal(size=len(f)) + 1j * R.normal(size=len(f))) / np.sqrt(np.maximum(f, 40)); y = np.fft.irfft(F, n); return y / y.std()
gust = 0.55 + 0.25 * np.sin(2 * np.pi * t * 2 / L) + 0.2 * np.sin(2 * np.pi * t * 5 / L + 1)
for side in range(2): st.append(loopband(180, 1100) * 0.020 * gust + loopband(1600, 6500) * 0.011 * gust ** 2 + loopband(50, 160) * 0.016)
st = np.array(st)
def note(f0, f1, d, wob=0, rate=28): u = T(d); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * u / d + wob * np.sin(2 * np.pi * rate * u)) / SR) * np.sin(np.pi * u / d) ** 0.7
def song(kind):
    if kind == "blackbird": return mix(*[(note(a, b, d, w, 30), g, at) for a, b, d, w, g, at in ((1850, 2050, .16, 0, .9, 0), (2300, 2180, .13, 0, .8, .19), (1980, 2520, .2, 40, 1, .35), (2480, 2100, .22, 0, .9, .6), (3900, 4600, .07, 300, .35, .86), (4300, 3700, .08, 300, .3, .95))])
    if kind == "tit": return mix(*[(note(f, f * .985, .11), .8, i * .16) for i, f in enumerate((4350, 3400, 4350, 3400, 4350, 3400))])
    if kind == "robin": return mix(*[(note(a, b, d, w, 42), g, at) for a, b, d, w, g, at in ((4200, 3500, .10, 120, .7, 0), (3100, 4600, .09, 0, .8, .12), (5200, 4300, .16, 260, .6, .24), (3600, 3000, .13, 0, .7, .44), (4800, 5600, .10, 200, .4, .6))])
    return mix(*[(note(5200, 4300, .05), .6, i * .13) for i in range(4)]) # sparrows
for at, kind, g, pan, far in ((1.2, "blackbird", .085, .25, .4), (4.4, "sparrow", .03, .8, .5), (6.1, "tit", .035, .7, .5), (8.6, "blackbird", .06, .3, .55), (11.3, "robin", .04, .85, .5), (13.0, "sparrow", .022, .15, .7), (14.9, "blackbird", .075, .22, .4), (17.8, "tit", .024, .1, .8), (19.6, "robin", .03, .6, .6), (21.6, "sparrow", .028, .75, .5)):
    y = song(kind); y = garden(y, 0.18 + far * 0.5); i = int(at * SR); idx = (i + np.arange(len(y))) % n; st[0, idx] += y * g * np.sqrt(1 - pan); st[1, idx] += y * g * np.sqrt(pan)
m = np.abs(st).max(); y = np.clip(st / m, -1, 1) * 0.5; raw = np.concatenate([y, y[:, :int(.05 * SR)]], 1)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "72k", f"{OUT}/evening.mp3"], input=(raw.T * 32767).astype("<i2").tobytes()); print(f"evening {raw.shape[1] / SR:.2f}s {os.path.getsize(f'{OUT}/evening.mp3') / 1024:.0f} KB")
