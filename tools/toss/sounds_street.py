"""The Street's own sounds, made the same way as the garden's.

   python tools/toss/sounds_street.py public/mind-the-window/sound/street
"""
import numpy as np
from sound_kit import *

for i, k in enumerate((1.0, 0.93, 1.07)): # leather on wet tarmac: the slap, then the spray
    save(f"wet{i + 1}", garden(mix((ball(1.3 * k, 0.13), 1, 0), (thump(0.12, 175 * k, 84 * k, 0.06), 0.7, 0), (hiss(0.03, 1000, 6500, 0.011), 0.55, 0), (hiss(0.24, 2600, 9500, 0.17, 0.008), 0.30, 0.006), *[(drip(R.uniform(1100, 2300), 0.03), 0.10, at) for at in R.uniform(0.05, 0.2, 3)]), 0.12), 0.8)
for i, k in enumerate((1.0, 0.91)):
    save(f"panel{i + 1}", garden(mix((ring(0.7, [(96 * k, 1, 0.22), (171 * k, 0.8, 0.18), (263 * k, 0.6, 0.15), (418 * k, 0.45, 0.13), (697 * k, 0.3, 0.10), (1130 * k, 0.16, 0.08)], 0.04), 1, 0), (hiss(0.03, 600, 5200, 0.012), 0.6, 0)), 0.12), 0.85) # the side of a bus
    save(f"roof{i + 1}", garden(mix((ring(0.8, [(67 * k, 1, 0.34), (118 * k, 0.8, 0.27), (207 * k, 0.5, 0.2), (347 * k, 0.4, 0.14), (590 * k, 0.2, 0.1)], 0.10), 1, 0), (thump(0.2, 130 * k, 60 * k, 0.12), 0.7, 0), (hiss(0.04, 500, 4000, 0.016), 0.5, 0)), 0.12), 0.95) # a car roof popping in and out
    save(f"canvas{i + 1}", garden(mix((thump(0.4, 210 * k, 88 * k, 0.24, 0.05), 1, 0), (hiss(0.3, 160, 1500, 0.18, 0.004), 0.6, 0), (hiss(0.5, 2200, 8000, 0.4, 0.05), 0.16, 0.03), *[(drip(R.uniform(900, 2100), 0.03), 0.12, at) for at in np.sort(R.uniform(0.15, 0.6, 7))]), 0.10), 0.9) # a tight wet awning, then its drips
    save(f"slate{i + 1}", garden(mix((ring(0.3, [(560 * k, 1, 0.07), (1040 * k, 0.8, 0.06), (1730 * k, 0.5, 0.04), (2620 * k, 0.3, 0.03)]), 1, 0), (ball(1.2 * k, 0.07), 0.6, 0), (hiss(0.03, 900, 6500, 0.013), 0.7, 0)), 0.13), 0.8)
    save(f"seat{i + 1}", mix((thump(0.2, 130 * k, 66 * k, 0.1), 1, 0), (hiss(0.12, 200, 1600, 0.07, 0.002), 0.5, 0), (ring(0.4, [(730 * k, 0.4, 0.12), (1430 * k, 0.2, 0.08)]), 0.3, 0.01)), 0.7)
# a car alarm two doors down: up and up, then two notes, off the brick
def tone(f, d): t = T(d); ph = 2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape)) / SR; return (np.sin(ph) + 0.34 * np.sin(3 * ph) + 0.14 * np.sin(5 * ph)) * np.minimum(1, np.minimum(t, d - t) / 0.006)
t = T(0.30); up = 720 + 860 * (t / 0.30); alarm = mix(*[(tone(up, 0.30), 0.8, i * 0.32) for i in range(4)], *[(tone(f, 0.15), 0.75, 1.36 + i * 0.17) for i, f in enumerate((980, 760) * 5)])
save("alarm", garden(band(alarm, 420, 5200), 0.55), 0.6, 64, 0.2)
# down the drainpipe: knocks from side to side, faster and lower
knocks = np.cumsum(0.13 * 0.86 ** np.arange(13)); save("pipe", garden(mix(*[(ring(0.35, [(k * 402 * (1 - 0.32 * a), 1, 0.14), (k * 811 * (1 - 0.32 * a), 0.55, 0.10), (k * 1395, 0.25, 0.06)]), 0.55 + 0.45 * a, at) for at, a, k in zip(knocks, np.linspace(0, 1, 13), R.uniform(0.94, 1.06, 13))], (hiss(0.95, 200, 900, 3, 0.2) * np.linspace(0.3, 1, int(0.95 * SR)), 0.30, 0)), 0.10), 0.8)
save("spout", garden(mix((ball(1.2, 0.09), 1, 0), (hiss(0.3, 1200, 7500, 0.2, 0.004), 0.7, 0), *[(drip(R.uniform(600, 1500), 0.05), 0.22, at) for at in R.uniform(0.03, 0.35, 6)]), 0.1), 0.75)
t = T(0.62); creak = np.sin(2 * np.pi * np.cumsum(310 + 160 * t / 0.62 + 40 * np.sin(2 * np.pi * 7 * t)) / SR); rasp = (np.sin(2 * np.pi * np.cumsum(38 + 50 * t) / SR) > 0.35) * 1.0
save("gate", garden(mix((band(creak * rasp, 250, 3800) * np.sin(np.pi * t / 0.62), 0.5, 0), (ring(0.4, [(143, 1, 0.13), (251, 0.7, 0.09), (433, 0.5, 0.06)]), 1.0, 0.52), (ring(0.4, [(1210, 0.5, 0.1), (2370, 0.3, 0.07)]), 0.35, 0.52)), 0.14), 0.8)
save("van", garden(mix((ring(0.3, [(620, 1, 0.05), (1190, 0.7, 0.04)]), 0.6, 0), (ring(0.7, [(78, 1, 0.26), (133, 0.8, 0.2), (229, 0.5, 0.15), (391, 0.3, 0.1)], 0.05), 1, 0.13), (hiss(0.05, 300, 3000, 0.02), 0.6, 0.13), (ring(0.6, [(84, 1, 0.22), (141, 0.8, 0.18), (241, 0.5, 0.12)], 0.05), 0.7, 0.24)), 0.16), 0.95)
save("ladder", garden(mix(*[(ring(0.7, [(k * 512, 1, 0.22), (k * 1093, 0.8, 0.18), (k * 1871, 0.55, 0.12), (k * 2954, 0.3, 0.08)]), g, at) for k, g, at in ((1, 1, 0), (1.08, 0.6, 0.09), (0.95, 0.45, 0.17), (1.12, 0.3, 0.23), (1.02, 0.2, 0.28))], (thump(0.2, 140, 60, 0.1), 0.6, 0)), 0.18), 0.9)
t = T(1.6); buzz = np.sign(np.sin(2 * np.pi * 100 * t)) * (np.exp(-((t - 0.10) / 0.03) ** 2) + 0.7 * np.exp(-((t - 0.24) / 0.05) ** 2) + 0.18 * (t > 0.34) * np.exp(-(t - 0.34) * 3))
save("lamp", garden(mix((ring(1.5, [(1318, 1, 0.9), (2637, 0.5, 0.6), (3560, 0.35, 0.45), (5270, 0.2, 0.25)]), 1, 0), (ring(0.5, [(233, 0.7, 0.14)]), 0.6, 0), (band(buzz, 180, 3600), 0.30, 0)), 0.2), 0.8)
save("dish", garden(mix((ring(1.3, [(438, 1, 0.8), (1047, 0.8, 0.6), (1893, 0.5, 0.42), (2790, 0.3, 0.3)], 0.02), 1, 0), (hiss(0.02, 1200, 8000, 0.008), 0.6, 0)), 0.18), 0.85)
save("switch", mix((ring(0.06, [(1900, 1, 0.02), (3400, 0.6, 0.012)]), 1, 0), (hiss(0.02, 1200, 7000, 0.007), 0.8, 0), (ring(0.06, [(1500, 0.8, 0.02)]), 0.6, 0.045)), 0.6)

# after the rain, going round for ever: gutters dripping, a town a long way off
L = 24.0; n, noise = wrap(L); t = np.arange(n) / SR; st = np.array([noise(45, 260) * 0.030 * (0.7 + 0.3 * np.sin(2 * np.pi * t * 2 / L + s)) + noise(260, 1500) * 0.010 + noise(2500, 8500) * 0.0045 for s in (0, 1.4)])
for at in np.sort(R.uniform(0, L, 74)): y = garden(np.concatenate([drip(R.uniform(650, 2300), R.uniform(0.03, 0.07)), np.zeros(200)]), 0.35); lay(st, y, at, R.uniform(0.012, 0.055), R.uniform(0.05, 0.95))
for at in (3.1, 10.7, 17.9): lay(st, garden(band(R.normal(0, 1, int(3.4 * SR)), 120, 900) * np.sin(np.pi * np.linspace(0, 1, int(3.4 * SR))) ** 2, 0.4), at, 0.010, 0.3 + 0.2 * (at > 9)) # a car on a wet road, streets away
save_loop("street", st, 0.5)
# rain itself, laid over the top while it lasts
L = 8.0; n, noise = wrap(L); st = np.array([noise(900, 9500) * 0.05 + noise(240, 900) * 0.022 for _ in range(2)])
for at in R.uniform(0, L, 420): lay(st, hiss(0.02, 1800, 9000, 0.008, 0.0008), at, R.uniform(0.02, 0.12), R.uniform(0, 1))
save_loop("rain", st, 0.5, 80)
# the bus: a big slow engine under a rattling floor
L = 4.0; n, noise = wrap(L); t = np.arange(n) / SR; f0 = 29.0; pulse = 0.6 + 0.4 * np.sin(2 * np.pi * f0 / 2 * t) ** 2; eng = sum(np.sin(2 * np.pi * f0 * h * t + p) / h ** 0.75 for h, p in zip((1, 2, 3, 4, 6, 8, 12), R.uniform(0, 6.28, 7)))
st = np.array([eng * 0.09 * pulse + noise(70, 420) * 0.05 * pulse + noise(900, 3200) * 0.008 * pulse for _ in range(2)]); save_loop("bus", st, 0.6, 72)
