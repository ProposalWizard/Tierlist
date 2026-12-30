"""The Moon's own sounds. There is no air, so what you hear is the base humming through your boots, very quiet, and one very big rocket.
    python3 tools/toss/sounds_moon.py public/mind-the-window/sound/moon"""
from sound_kit import *

# the bed: a slow far chord, a hum, and now and then a single note like a radio finding a star
L = 24.0; n, noise = wrap(L); t = np.arange(n) / SR; st = np.zeros((2, n)); whole = lambda f: round(f * L) / L
for f, g, r, pan in ((55, .5, 1, .5), (82.5, .34, 2, .35), (110, .3, 1, .65), (138.6, .16, 3, .3), (165, .15, 2, .7), (207.6, .09, 1, .45), (277.2, .05, 3, .6)):
    for k, d in enumerate((-.06, .07)): y = np.sin(2 * np.pi * whole(f + d) * t + k) * (.62 + .38 * np.sin(2 * np.pi * r * t / L + f)); st[0] += y * g * np.sqrt(1 - pan); st[1] += y * g * np.sqrt(pan)
a = noise(60, 240); st += np.stack([a, np.roll(a, 9000)]) * .05
for at, f, pan in ((2.6, 1108.7, .25), (7.9, 830.6, .7), (12.2, 1244.5, .4), (16.8, 1661.2, .8), (20.5, 1108.7, .55)): lay(st, ring(3.6, [(f, 1, 3.2), (f * 2.003, .22, 1.8)], .0) * np.minimum(1, T(3.6) / .05), at, .035, pan); lay(st, ring(3.6, [(f, 1, 3.2)]) * np.minimum(1, T(3.6) / .05), at + .5, .013, 1 - pan)
save_loop("moon", st, .5, 56)
# electric wheels and the lift
L = 2.0; n, noise = wrap(L); t = np.arange(n) / SR; st = np.zeros((2, n)); y = sum(np.sin(2 * np.pi * f * t + f) * g for f, g in ((96, .6), (192, .34), (288.5, .16), (577, .05))) * (.85 + .15 * np.sin(2 * np.pi * 6 * t)); a = noise(80, 420); st += np.stack([y + a * .12, y + np.roll(a, 4000) * .12]); save_loop("motor", st, .4, 48)
# the airlock: bolts, then the doors
y = mix((thump(.3, 130, 62, .2), .9, 0), (ring(.3, [(210, .5, .12), (333, .3, .1)]), .5, .01), (hiss(1.1, 180, 900, 1.3, .12), .3, .12), (thump(.4, 95, 45, .3), .8, 1.12)); save("door", band(y, 40, 1500), .8, 64)
# the rocket: a click, a rumble that grows and then goes away upwards
d = 7.0; t = T(d); r = band(R.normal(0, 1, len(t)), 28, 330); r /= r.std(); q = band(R.normal(0, 1, len(t)), 300, 1500); q /= q.std(); env = np.clip((t - .85) / .6, 0, 1) ** 1.5 * np.exp(-np.maximum(0, t - 2.4) * .72); flut = .8 + .2 * band(R.normal(0, 1, len(t)), 4, 18) / .1 * .05
y = r * env * flut + q * env * .12; y += np.pad(thump(.5, 90, 38, .4), (int(.8 * SR), 0))[:len(t)] * 2.4 if len(np.pad(thump(.5, 90, 38, .4), (int(.8 * SR), 0))) >= len(t) else np.pad(np.pad(thump(.5, 90, 38, .4), (int(.8 * SR), 0)), (0, len(t)))[:len(t)] * 2.4
save("launch", y, .85, 80, .8)
