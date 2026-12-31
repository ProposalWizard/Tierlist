"""The Rooftops' own sounds, made the same way as the others.

   python tools/toss/sounds_rooftops.py public/mind-the-window/sound/rooftops
"""
import numpy as np
from sound_kit import *

for i, k in enumerate((1.0, 0.92, 1.07)): # leather on wet roofing felt, with the hollow building under it
    save(f"felt{i + 1}", garden(mix((ball(1.15 * k, 0.12), 1, 0), (thump(0.22, 120 * k, 58 * k, 0.13), 0.9, 0), (hiss(0.03, 700, 5200, 0.012), 0.45, 0), (hiss(0.18, 2600, 9000, 0.12, 0.006), 0.16, 0.005)), 0.10), 0.8)
for i, k in enumerate((1.0, 0.9)): # planks of the crane's tray, chains jumping
    save(f"tray{i + 1}", garden(mix((ring(0.35, [(148 * k, 1, 0.13), (262 * k, 0.8, 0.10), (455 * k, 0.5, 0.07)]), 1, 0), (ball(1.1 * k, 0.08), 0.5, 0), *[(ring(0.25, [(R.uniform(1500, 3800), 1, 0.07), (R.uniform(3800, 6000), 0.5, 0.05)]), 0.13, at) for at in R.uniform(0.01, 0.22, 7)]), 0.10), 0.85)
    save(f"straw{i + 1}", mix((hiss(0.25, 900, 6500, 0.14, 0.004), 1, 0), (thump(0.2, 110 * k, 60 * k, 0.1), 0.6, 0)), 0.6)
# through the skylight: the crack, the sheet letting go, then splinters landing on a bed and floorboards two metres down
bits = [(ring(0.5, [(f, 1, d), (f * 1.52, 0.6, d * 0.7), (f * 2.31, 0.35, d * 0.5)]), g, at) for f, d, g, at in zip(R.uniform(1900, 5200, 46), R.uniform(0.05, 0.28, 46), R.uniform(0.05, 0.3, 46), np.concatenate([R.uniform(0.0, 0.18, 20), R.uniform(0.45, 1.0, 26)]))]
save("smash", garden(mix((hiss(0.06, 1200, 11000, 0.03, 0.0005), 1, 0), (hiss(0.5, 2600, 12000, 0.34, 0.004), 0.6, 0.008), (ring(0.5, [(610, 1, 0.16), (1420, 0.8, 0.13), (2510, 0.6, 0.10)], 0.06), 0.7, 0), *bits), 0.16), 0.92, 96)
save("light", mix((ring(0.06, [(1900, 1, 0.02), (3400, 0.6, 0.012)]), 1, 0), (hiss(0.02, 1200, 7000, 0.007), 0.8, 0), (ring(0.06, [(1500, 0.8, 0.02)]), 0.6, 0.045)), 0.6)
# hot air: a deep breath out of the roof, tin louvres rattling
n = int(1.3 * SR); t = np.arange(n) / SR; e = np.minimum(1, t / 0.05) * np.exp(-t * 2.4); rat = (np.sin(2 * np.pi * 31 * t) > 0.6) * 1.0
save("blow", garden(mix((band(R.normal(0, 1, n), 140, 1500) * e, 1, 0), (band(R.normal(0, 1, n), 1500, 7000) * e * 0.35, 1, 0), (band(R.normal(0, 1, n) * rat, 900, 4200) * e, 0.35, 0)), 0.12), 0.85)
# the power: a fist-sized button, a breaker the size of a door, then the whole town humming up a chord
d = 4.2; t = T(d); up = 1 / (1 + np.exp(-(t - 1.5) * 3.2)) * np.exp(-np.maximum(0, t - 2.4) * 1.3); hum = sum(a * np.sin(2 * np.pi * np.cumsum(f * (0.5 + 0.5 / (1 + np.exp(-(t - 0.9) * 5)))) / SR + p) for f, a, p in ((50, 1, 0), (100, 0.8, 1), (150, 0.35, 2), (200, 0.35, .4), (300, 0.22, 3), (400, 0.12, 1.2), (599, 0.09, 2.2), (801, 0.06, 0)))
buzz = np.sign(np.sin(2 * np.pi * 100 * t)) * sum(np.exp(-((t - c) / w) ** 2) for c, w in ((0.62, 0.03), (0.74, 0.02), (0.95, 0.06), (1.22, 0.03), (1.3, 0.03)))
save("power", garden(mix((ring(0.2, [(410, 1, 0.05), (930, 0.6, 0.03)]), 0.6, 0), (thump(0.5, 95, 38, 0.32), 1.3, 0.16), (ring(0.9, [(88, 1, 0.4), (151, 0.8, 0.3), (263, 0.5, 0.2)], 0.05), 0.9, 0.16), (hum * up, 0.42, 0), (band(buzz, 220, 4200), 0.22, 0), *[(ring(1.2, [(f, 1, 0.7), (f * 2, 0.3, 0.4)]), 0.16, at) for f, at in ((523, 1.5), (659, 1.75), (784, 2.0), (1047, 2.3))]), 0.25), 0.9, 96, 0.4)
save("button", mix((ring(0.2, [(330, 1, 0.06), (720, 0.6, 0.04)]), 1, 0), (ball(1, 0.07), 0.6, 0), (hiss(0.02, 900, 6000, 0.008), 0.6, 0)), 0.75)

# up there at dusk, going round for ever: wind over the parapets, the town far below, a siren streets away, starlings
L = 24.0; n, noise = wrap(L); t = np.arange(n) / SR; sw = lambda k, p: 0.5 + 0.5 * np.sin(2 * np.pi * k * t / L + p)
st = np.array([noise(120, 520) * 0.034 * (0.35 + 0.65 * sw(3, s) * sw(5, 1 + s)) + noise(500, 1300) * 0.012 * sw(3, s) ** 2 + noise(40, 220) * 0.034 + noise(300, 1100) * 0.006 for s in (0, 0.9)])
for at in (4.2, 9.5, 15.3, 20.1): m = int(3 * SR); lay(st, garden(band(R.normal(0, 1, m), 110, 800) * np.sin(np.pi * np.linspace(0, 1, m)) ** 2, 0.5), at, 0.010, R.uniform(0.2, 0.8)) # traffic
tt = T(5.0); far = np.sin(2 * np.pi * np.cumsum(760 + 210 * np.sin(2 * np.pi * 0.55 * tt)) / SR) * np.sin(np.pi * tt / 5) ** 2; lay(st, garden(band(far, 400, 1600), 0.9), 11.0, 0.006, 0.8)
for at in (6.1, 18.4): lay(st, garden(ring(0.5, [(392, 1, 0.4), (494, 0.8, 0.4)]), 0.9), at, 0.010, 0.25) # a horn
for at in np.sort(R.uniform(0, L, 60)): q = T(R.uniform(0.04, 0.10)); f = R.uniform(2600, 4600); lay(st, garden(np.concatenate([np.sin(2 * np.pi * np.cumsum(f + R.uniform(-900, 900) * q / q[-1]) / SR) * np.sin(np.pi * q / q[-1]), np.zeros(200)]), 0.7), at, 0.004, R.uniform(0.2, 0.8))
save_loop("rooftops", st, 0.5)
# the crane working: an electric winch and a drum that needs grease
L = 4.0; n, noise = wrap(L); t = np.arange(n) / SR; w = sum(np.sin(2 * np.pi * f * t + p) * a for f, a, p in ((58, 1, 0), (116, .7, 1), (174, .3, 2), (406, .22, .5), (812, .10, 1.4))); tick = np.maximum(0, np.sin(2 * np.pi * 6.5 * t)) ** 24
save_loop("crane", np.array([w * 0.10 * (0.85 + 0.15 * np.sin(2 * np.pi * 13 * t)) + noise(600, 2600) * 0.016 + noise(900, 5000) * tick * 0.05 for _ in range(2)]), 0.5)
# the goods train: wheels over joints, four beats and a rest, a long low rumble
L = 3.6; n, noise = wrap(L); st = np.array([noise(38, 240) * 0.10 + noise(240, 900) * 0.03 + noise(1800, 5200) * 0.006 for _ in range(2)])
for r in range(2):
    for at in (0.0, 0.17, 0.62, 0.79): lay(st, garden(mix((ring(0.3, [(182, 1, 0.10), (410, 0.7, 0.08), (930, 0.4, 0.06)]), 1, 0), (thump(0.2, 90, 45, 0.12), 1.1, 0)), 0.3), at + r * 1.8, 0.35, 0.5)
save_loop("train", st, 0.6)
