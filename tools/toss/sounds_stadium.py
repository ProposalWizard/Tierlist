"""The Stadium's own sounds, made the same way as the others.

   python tools/toss/sounds_stadium.py public/mind-the-window/sound/stadium
"""
import numpy as np
from sound_kit import *

def bowl(y, wet=0.3):
    """The answer of a big empty bowl: a clear copy from the far stand, and a long soft tail."""
    tail = int(1.5 * SR); out = np.concatenate([y, np.zeros(tail)]); dull = band(out, 140, 2400); n = band(R.normal(0, 1, tail), 160, 2000) * np.exp(-np.arange(tail) / SR * 4.2); n /= np.sqrt((n ** 2).sum()); L = len(out) + tail; F = np.fft.irfft(np.fft.rfft(dull, L) * np.fft.rfft(n, L), L)[:len(out)]
    for at, g in ((0.19, 0.30), (0.33, 0.20), (0.47, 0.11)): i = int(at * SR); out[i:] += dull[:-i] * g * wet
    return out + F * wet * 0.5
for i, k in enumerate((1.0, 0.91, 1.08)): # leather on cut grass with room round it
    save(f"turf{i + 1}", bowl(mix((ball(1.1 * k, 0.10), 1, 0), (thump(0.2, 115 * k, 56 * k, 0.12), 1, 0), (hiss(0.05, 900, 6000, 0.03), 0.32, 0)), 0.16), 0.8)
for i, k in enumerate((1.0, 0.9)): # a plastic seat; the white pipe of the goal
    save(f"seat{i + 1}", bowl(mix((ring(0.3, [(205 * k, 1, 0.07), (388 * k, 0.9, 0.06), (742 * k, 0.5, 0.04)]), 1, 0), (hiss(0.03, 800, 6000, 0.012), 0.5, 0), (ball(1.1 * k, 0.07), 0.5, 0), (ring(0.15, [(300 * k, 1, 0.04)]), 0.3, 0.09)), 0.2), 0.85)
    save(f"post{i + 1}", bowl(mix((ring(1.1, [(318 * k, 1, 0.75), (702 * k, 0.75, 0.6), (1312 * k, 0.5, 0.42), (2140 * k, 0.25, 0.25)], 0.015), 1, 0), (ball(1.05 * k, 0.07), 0.8, 0), (hiss(0.02, 1500, 9000, 0.007), 0.5, 0)), 0.3), 0.9, 96)
t = T(2.2); skin = sum(a * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-t * 26))) / SR) * np.exp(-t * d) for f, a, d in ((54, 1, 2.6), (86, 0.7, 3.4), (124, 0.45, 4.6), (171, 0.25, 7)))
save("boom", bowl(mix((skin, 1, 0), (hiss(0.06, 300, 4200, 0.03, 0.0006), 0.5, 0), (ball(0.8, 0.1), 0.4, 0), (ring(0.5, [(760, 1, 0.2), (1210, 0.6, 0.15)]), 0.05, 0.01)), 0.4), 0.95, 96, 0.4)
d = 1.3; t = T(d); save("screen", bowl(mix((ring(0.7, [(96, 1, 0.3), (211, 0.8, 0.22), (433, 0.5, 0.15)]), 1, 0), (np.sin(2 * np.pi * np.cumsum(220 + 1500 * (t / d) ** 2) / SR) * np.minimum(1, t / 0.2) * np.exp(-np.maximum(0, t - 0.7) * 6) * 0.25, 1, 0.12), *[(ring(1.0, [(f, 1, 0.6), (f * 2.005, 0.35, 0.4)]), 0.22, at) for f, at in ((523, 0.55), (659, 0.66), (784, 0.77), (1047, 0.88))]), 0.3), 0.85, 96, 0.3)
save("button", mix((ring(0.2, [(330, 1, 0.06), (720, 0.6, 0.04)]), 1, 0), (ball(1, 0.07), 0.6, 0), (hiss(0.02, 900, 6000, 0.008), 0.6, 0)), 0.75)

def voices(st, L, count, loud, lo=170, hi=420, seed=3):
    """People a long way off: many small voices, each a throat and two vowels sliding about."""
    r = np.random.default_rng(seed)
    for _ in range(count):
        q = T(r.uniform(0.5, 1.6)); f = r.uniform(lo, hi) * (1 + 0.10 * np.sin(2 * np.pi * r.uniform(0.4, 1.3) * q + r.uniform(0, 6)) + 0.02 * np.sin(2 * np.pi * 5.5 * q)); ph = np.cumsum(f) / SR; saw = sum(np.sin(2 * np.pi * ph * h) / h for h in range(1, 9)); v1, v2 = r.uniform(480, 850), r.uniform(950, 1700); y = band(saw, v1 * 0.8, v1 * 1.25, 0.12) + 0.5 * band(saw, v2 * 0.85, v2 * 1.2, 0.1); y *= np.maximum(0, np.sin(np.pi * q / q[-1])) ** 1.2; lay(st, garden(y / (np.abs(y).max() + 1e-9), 0.6), r.uniform(0, L), loud * r.uniform(0.3, 1), r.uniform(0.05, 0.95))
# the ground filling up, going round for ever: the big soft roar that never stops, voices in it, a drum somewhere, somebody's whistle
L = 24.0; n, noise = wrap(L); tt = np.arange(n) / SR; sw = lambda k, p: 0.5 + 0.5 * np.sin(2 * np.pi * k * tt / L + p)
st = np.array([noise(240, 900) * 0.030 * (0.6 + 0.4 * sw(2, s) * sw(5, 1 + s)) + noise(700, 2000) * 0.011 * (0.4 + 0.6 * sw(3, s + 2)) + noise(50, 260) * 0.018 for s in (0, 0.8)])
voices(st, L, 210, 0.016)
for bar in range(3):
    for at in (0, 0.55, 1.1, 1.38, 1.66): lay(st, bowl(thump(0.35, 120, 62, 0.22), 0.6), 3.2 + bar * 2.2 + at, 0.030, 0.3)
    for at in (1.1, 1.38, 1.66): lay(st, bowl(band(R.normal(0, 1, int(0.12 * SR)), 700, 3200) * np.exp(-np.linspace(0, 7, int(0.12 * SR))), 0.5), 3.2 + bar * 2.2 + at, 0.018, 0.62) # clapping along
for at in (13.4, 19.0): q = T(0.5); lay(st, bowl(np.sin(2 * np.pi * np.cumsum(2100 + 500 * np.sin(np.pi * q / 0.5)) / SR) * np.sin(np.pi * q / 0.5), 0.6), at, 0.007, 0.8)
save_loop("stadium", st, 0.5)
L = 4.0; n, noise = wrap(L); tt = np.arange(n) / SR; w = sum(np.sin(2 * np.pi * f * tt) * a for f, a in ((142, 1), (284, .6), (568, .3), (1136, .12))) # the camera on its wires: a clean little motor
save_loop("spider", np.array([w * 0.07 * (0.9 + 0.1 * np.sin(2 * np.pi * 8 * tt)) + noise(1400, 5200) * 0.016 for _ in range(2)]), 0.4)
