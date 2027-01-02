"""The Dam's own sounds, made the same way as the others.

   python tools/toss/sounds_dam.py public/mind-the-window/sound/dam
"""
import numpy as np
from sound_kit import *

def valley(y, wet=0.3):
    """Rock on both sides and a wall behind you: two late answers, each duller than the last, and a long tail."""
    tail = int(2.2 * SR); out = np.concatenate([y, np.zeros(tail)]); d1 = band(out, 120, 1900); d2 = band(out, 120, 1100); n = band(R.normal(0, 1, tail), 120, 1500) * np.exp(-np.arange(tail) / SR * 2.9); n /= np.sqrt((n ** 2).sum()); L = len(out) + tail; F = np.fft.irfft(np.fft.rfft(d1, L) * np.fft.rfft(n, L), L)[:len(out)]
    for at, g, s in ((0.36, 0.34, d1), (0.81, 0.20, d2), (1.22, 0.10, d2)): i = int(at * SR); out[i:] += s[:-i] * g * wet * 1.6
    return out + F * wet * 0.45
# a ball going into deep cold water: the slap, the hole closing, the drops coming back down
drops = [(drip(R.uniform(500, 1500), R.uniform(0.03, 0.07)), R.uniform(0.05, 0.16), 0.22 + R.uniform(0, 0.7)) for _ in range(26)]
save("plunge", valley(mix((hiss(0.5, 350, 7000, 0.30, 0.004), 0.8, 0), (thump(0.4, 190, 62, 0.25), 0.9, 0.005), (drip(210, 0.16), 0.8, 0.07), (hiss(0.7, 900, 9000, 0.6, 0.12), 0.25, 0.12), *drops), 0.18), 0.85, 72, 0.3)
# thick old steel
save("clank", valley(mix((ring(0.8, [(271, 1, 0.5), (618, 0.8, 0.36), (1106, 0.5, 0.25), (1830, 0.22, 0.14)], 0.01), 1, 0), (ball(1, 0.08), 0.8, 0), (hiss(0.02, 1200, 8000, 0.008), 0.4, 0)), 0.3), 0.85, 72, 0.3)
# a huge bag of air taking a football and giving it back
t = T(0.6); save("whump", valley(mix((thump(0.45, 120, 44, 0.34, 0.05), 1, 0), (hiss(0.3, 150, 1300, 0.2, 0.01), 0.5, 0), (np.sin(2 * np.pi * np.cumsum(70 + 150 * np.minimum(1, t / 0.28)) / SR) * np.exp(-((t - 0.16) / 0.09) ** 2), 0.5, 0.05)), 0.25), 0.95, 72, 0.3)
# nothing but net, then four gates: a horn across the valley, steel letting go, and the water
d = 6.0; t = T(d); up = np.clip((t - 1.2) / 1.6, 0, 1); horn = T(1.3); h_ = sum(np.sin(2 * np.pi * f * horn * k_) * g / k_ for f, g in ((147, 1), (185, 0.8), (220, 0.7)) for k_ in (1, 2, 3, 4)) * np.minimum(1, horn / 0.06) * np.minimum(1, (1.3 - horn) / 0.25)
roar = np.array([(band(R.normal(0, 1, len(t)), 60, 480) * 1.0 + band(R.normal(0, 1, len(t)), 480, 4200) * 0.75) * up * up * np.clip((d - t) / 2.6, 0, 1) for _ in range(2)]); roar /= np.abs(roar).max()
one = np.zeros(len(t)); a = mix((hiss(0.5, 1800, 9000, 0.35, 0.02), 0.5, 0), (ring(0.5, [(196, 1, 0.3)]), 0.1, 0), (valley(h_ / 4, 0.3), 0.55, 0.45), (valley(thump(0.6, 90, 38, 0.45), 0.3), 0.9, 0.75)); one[:min(len(a), len(t))] = a[:len(t)]
save("gates", np.array([one + roar[0] * 0.85, one + roar[1] * 0.85]), 0.95, 96, 0.8)
# rotor blades overhead, going round for ever
L = 2.0; n, noise = wrap(L); tt = np.arange(n) / SR; beat = 11; ph = (tt * beat) % 1; chop = np.exp(-ph * 7) * np.minimum(1, ph / 0.03); w = np.sin(2 * np.pi * 66 * tt) * 0.5 + np.sin(2 * np.pi * 132 * tt) * 0.3
save_loop("chopper", np.array([noise(70, 700) * 0.5 * (0.25 + chop) + w * (0.3 + 0.7 * chop) * 0.16 + noise(1200, 5000) * 0.10 * (0.5 + 0.5 * chop) + np.sin(2 * np.pi * 1320 * tt) * 0.008 for _ in range(2)]), 0.5)
# early morning up here: water against stone, the river far down, cold air, the hum of the turbines, one bird and its answer
L = 20.0; n, noise = wrap(L); tt = np.arange(n) / SR; sw = lambda k, p: 0.5 + 0.5 * np.sin(2 * np.pi * k * tt / L + p)
st = np.array([noise(180, 900) * 0.020 * (0.6 + 0.4 * sw(2, s)) + noise(500, 2600) * 0.006 * (0.3 + 0.7 * sw(3, s + 1) * sw(5, s)) + noise(60, 220) * 0.014 + np.sin(2 * np.pi * 50 * tt) * 0.0022 + np.sin(2 * np.pi * 100 * tt) * 0.0016 for s in (0, 1.1)])
for _ in range(34): a = band(R.normal(0, 1, int(0.5 * SR)), 250, 1800) * np.hanning(int(0.5 * SR)) ** 1.5; lay(st, a / np.abs(a).max(), R.uniform(0, L), R.uniform(0.004, 0.013), R.uniform(0.2, 0.8)); lay(st, drip(R.uniform(320, 760), R.uniform(0.04, 0.09)), R.uniform(0, L), R.uniform(0.002, 0.008), R.uniform(0.2, 0.8))
def bird(f, notes):
    return mix(*[(np.sin(2 * np.pi * np.cumsum(f * k * (1 + b * T(s) / s)) / SR) * np.sin(np.pi * np.clip(T(s) / s, 0, 1)) ** 0.7, 1, at) for at, s, k, b in notes])
for at, g, p, f in ((3.1, 0.012, 0.7, 2900), (5.0, 0.005, 0.2, 2750), (12.4, 0.010, 0.6, 2900), (14.1, 0.005, 0.25, 2750)): lay(st, valley(bird(f, [(0, 0.16, 1, 0.1), (0.22, 0.10, 1.25, -0.2), (0.36, 0.30, 0.9, 0.05)]), 0.7), at, g, p)
q = T(1.1); eagle = np.sin(2 * np.pi * np.cumsum(2500 - 900 * (q / 1.1) ** 0.8 + 40 * np.sin(2 * np.pi * 26 * q)) / SR) * np.minimum(1, q / 0.05) * np.exp(-q * 2.2); lay(st, valley(eagle, 0.9), 8.6, 0.007, 0.4)
save_loop("dam", st, 0.5)
