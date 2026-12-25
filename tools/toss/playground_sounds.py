"""The School Playground's own sounds, from sums like the rest (it borrows the tools at the top of sounds.py).

   python tools/toss/playground_sounds.py OUT       writes OUT/frost.mp3 (the morning, going round for ever) and the toys' sounds
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(f"{HERE}/sounds.py").read()
exec(SRC.split("# a football is a hollow thing")[0]) # ring, band, hiss, thump, mix, garden, save

# the hand bell over the doors: a clapper that hits it five times as it swings
strike = lambda g: mix((ring(2.0, [(1046, 1, 1.5), (2110, .7, 1.0), (3180, .45, .6), (4390, .3, .35), (524, .35, 1.7), (5870, .12, .2)]), g, 0), (hiss(.01, 2500, 9000, .004), .4 * g, 0))
save("schoolbell", garden(mix(*[(strike(g), 1, at) for g, at in ((1, 0), (.62, .19), (.8, .37), (.45, .56), (.3, .76))]), .14), .8, 72)
# the seesaw slaps down and its old bolt creaks
t = T(.34); creak = band(np.sign(np.sin(2 * np.pi * np.cumsum(62 + 80 * t / .34) / SR)) * (1 + .4 * R.normal(size=len(t))), 700, 2600) * np.sin(np.pi * t / .34); creak /= np.abs(creak).max()
save("seesaw", garden(mix((thump(.3, 150, 55, .16), 1, 0), (ring(.4, [(203, 1, .14), (341, .7, .1), (577, .4, .07)]), .7, 0), (hiss(.05, 300, 3000, .02), .6, 0), (creak, .16, .03)), .10), .9)
# ice letting go
save("crack", garden(mix(*[(ring(.12, [(R.uniform(2400, 5200), 1, .03), (R.uniform(5200, 8000), .6, .02)]), g, at) for g, at in zip(R.uniform(.25, 1, 11), np.sort(np.r_[0, .012, R.uniform(.02, .30, 9)]))], (hiss(.08, 900, 7000, .04), .9, 0), (hiss(.3, 3000, 9000, .2, .02), .2, .05)), .10), .75)
# the roundabout: a boot-worn deck and a dry bearing
t = T(.9); sq = np.sin(2 * np.pi * np.cumsum(880 + 130 * np.sin(2 * np.pi * 1.3 * t)) / SR) * np.sin(np.pi * t / .9) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 31 * t))
save("roundabout", garden(mix((ring(.4, [(118, 1, .2), (187, .7, .15), (296, .4, .1)]), 1, 0), (hiss(.7, 140, 700, .6, .08), .35, .02), (sq, .07, .06)), .10), .8)
# pigeons going up: wings clapping, faster then further
fl = np.cumsum(np.r_[0, np.linspace(.055, .085, 15)]); save("flutter", garden(mix(*[(hiss(.06, 350, 3800, .035, .008), (1 - i / 17) * u, at + d) for d, u in ((0, 1), (.09, .7), (.21, .6)) for i, at in enumerate(fl)]), .12), .55)
# the tubes over the classroom: a switch, a plink, a plink
save("lights", garden(mix((hiss(.02, 900, 6000, .006), 1, 0), (ring(.12, [(2900, 1, .04), (4100, .5, .03)]), .4, .16), (ring(.12, [(3100, 1, .04), (4500, .5, .03)]), .5, .33), (ring(.7, [(100, .5, .7), (200, .4, .7), (400, .1, .6)]), .12, .34)), .06), .5)

# a hard bright morning, going round for ever: thin still air, one robin close by, rooks far off, a drip off the gutter
P = SRC.split("# a summer evening, going round for ever")[1].split("for at, kind, g, pan, far in")[0]; exec(P.split("\n", 1)[1]); st = st * np.array([[.46], [.46]])
def rook(f): d = R.uniform(.22, .3); u = T(d); y = band(np.sign(np.sin(2 * np.pi * np.cumsum(f + 40 * np.sin(np.pi * u / d)) / SR)) + .5 * R.normal(size=len(u)), 600, 2200); return y / np.abs(y).max() * np.sin(np.pi * u / d) ** .6
def drop(f): u = T(.09); return np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * u / .09)) / SR) * np.exp(-6.9 * u / .06) * np.minimum(1, u / .002)
def trill(): return mix(*[(note(a, b, d, w, 45), g, at) for a, b, d, w, g, at in ((4700, 3600, .09, 150, .8, 0), (3300, 5100, .07, 0, .7, .12), (5600, 4500, .15, 300, .5, .23), (3900, 3100, .14, 0, .8, .43), (3100, 3150, .22, 90, .6, .62), (5000, 5900, .08, 200, .4, .9))])
def put(y, at, g, pan, wet): y = garden(y, wet); idx = (int(at * SR) + np.arange(len(y))) % n; st[0, idx] += y * g * np.sqrt(1 - pan); st[1, idx] += y * g * np.sqrt(pan)
for at, g, pan in ((1.4, .055, .72), (7.9, .05, .70), (9.6, .035, .74), (16.2, .055, .22), (21.7, .04, .25)): put(song("robin") if at in (7.9, 21.7) else trill(), at, g, pan, .26)
for at, g, pan in ((4.6, .024, .15), (5.05, .020, .17), (5.6, .022, .14), (12.8, .018, .85), (13.3, .021, .83), (19.0, .017, .4), (19.5, .015, .42)): put(rook(R.uniform(250, 300)), at, g, pan, .6)
for at in np.arange(.7, 23.5, 2.93): put(drop(R.uniform(1300, 1700)), at + R.uniform(-.15, .15), .02, .35, .3)
for at in (11.2, 11.36, 11.52): put(song("tit")[:int(.28 * SR)], at, .012, .9, .5)
m = np.abs(st).max(); y = np.clip(st / m, -1, 1) * .5; raw = np.concatenate([y, y[:, :int(.05 * SR)]], 1)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "72k", f"{OUT}/frost.mp3"], input=(raw.T * 32767).astype("<i2").tobytes(), check=True); print(f"frost {raw.shape[1] / SR:.2f}s {os.path.getsize(f'{OUT}/frost.mp3') / 1024:.0f} KB")
