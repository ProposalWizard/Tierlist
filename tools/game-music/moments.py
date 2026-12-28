# UNDER THE LIGHTS, everywhere (Harry picked theme D on card B6, 28 Dec 2026: "we need to work on more custom music").
# The main theme's tune (themes.py LEAD) arranged for each big moment and each everyday screen, in one sound world:
# the same synths, the same chords, the tune always there. Nothing here is a new song.
#   python3 moments.py home|training|shop|garden|casino|signing|signed|trophy|matchday|final|night|golden|promotion|relegation|retirement
# then  python3 moments_out.py  puts them into the game (public/star/music, level with the other tracks).
# One piece at a time: each holds its samples in memory.
import sys
from themekit import *
from themes import rec, LEAD

CH = {'F#': ['F#3', 'A3', 'C#4', 'E4'], 'D': ['F#3', 'A3', 'D4', 'E4'], 'A': ['E3', 'A3', 'C#4', 'E4'], 'E': ['E3', 'G#3', 'B3', 'F#4'],
      'Bm': ['F#3', 'B3', 'D4', 'A4'], 'C#m': ['G#3', 'B3', 'C#4', 'E4'], 'Asus': ['E3', 'A3', 'B3', 'E4'], 'A/C#': ['E3', 'A3', 'C#4', 'B4'], 'Aend': ['E3', 'A3', 'C#4', 'A4']}
LO = {'F#': 'F#1', 'D': 'D2', 'A': 'A1', 'E': 'E1', 'Bm': 'B1', 'C#m': 'C#2', 'Asus': 'A1', 'A/C#': 'C#2', 'Aend': 'A1'}
FOUR = ['F#', 'D', 'A', 'E']
# the way home: the tune's own climb, then down on to the key note (sixteenths, as LEAD)
END = [(0, 'E5', 3), (3, 'C#6', 3, 5), (6, 'A5', 3), (9, 'B5', 3), (12, 'E6', 4, 7), (16, 'C#6', 3), (19, 'D6', 3), (22, 'C#6', 3), (25, 'B5', 3), (28, 'E6', 4, 6)]
def part(a, b): return [(x[0] - a * 16, *x[1:]) for x in LEAD if a * 16 <= x[0] < b * 16]     # bars a to b of the tune


def lights(p, gains, **over):
    """The theme's own instruments. gains: section -> loudness next to the tune."""
    saw, D = Supersaw, {}
    D['pad'] = lambda: (saw(voices=7, cents=16, cutoff=1500, a=0.12, d=1, sus=0.9, r=0.5), dict(width=1.2, send=0.35, drift=0, eqs=[('hp', 160)], pump=0.5))
    D['chords'] = lambda: (saw(voices=9, cents=19, cutoff=6500, a=0.004, d=0.6, sus=0.75, r=0.12), dict(width=1.3, send=0.25, drift=0, touch=2, eqs=[('hp', 200), ('peak', 400, -2, 1)], pump=0.6))
    D['arp'] = lambda: (saw(voices=2, cents=7, cutoff=1100, q=1.6, fenv=2.4, fd=0.07, a=0.002, d=0.12, sus=0.15, r=0.08), dict(pan=-0.2, width=1.4, send=0.3, drift=0.001, touch=6, eqs=[('hp', 250)], pump=0.4))
    D['lead'] = lambda: (saw(voices=5, cents=10, cutoff=4200, q=0.9, fenv=1.0, fd=0.12, a=0.003, d=0.3, sus=0.7, r=0.14), dict(width=0.8, send=0.32, drift=0.001, touch=2, eqs=[('hp', 300), ('peak', 2200, 1.5, 0.8)], pump=0.3))
    D['low'] = lambda: (saw(voices=5, cents=9, cutoff=1500, q=1.0, fenv=1.4, fd=0.15, a=0.004, d=0.4, sus=0.7, r=0.14, width=0.6), dict(width=0.7, send=0.25, drift=0.001, touch=2, eqs=[('hp', 110), ('peak', 1500, 2, 0.8)], pump=0.3))
    D['soft'] = lambda: (FM(ratio=2, index=0.9, idecay=0.12, d=0.6, sus=0.4, r=0.3, chorus=6), dict(send=0.5, drift=0.004, touch=3, eqs=[('hp', 250)], pump=0.15))
    D['top'] = lambda: (FM(ratio=2, index=0.7, idecay=0.1, d=0.4, sus=0.3, r=0.2, chorus=8), dict(width=1.4, send=0.45, drift=0.001, eqs=[('hp', 600)], pump=0.2))
    D['keys'] = lambda: (FM(ratio=1, index=1.0, idecay=0.35, a=0.004, d=1.1, sus=0.25, r=0.25, chorus=4), dict(width=1.0, send=0.22, drift=0.006, touch=5, eqs=[('hp', 120)], pump=0.1))
    D['pluck'] = lambda: (FM(ratio=4, index=0.8, idecay=0.03, d=0.16, sus=0.0, r=0.12, chorus=4), dict(width=1.1, send=0.32, drift=0.003, touch=5, eqs=[('hp', 200)]))
    D['bell'] = lambda: (FM(ratio=3.5, index=0.55, idecay=0.4, d=1.1, sus=0.0, r=0.6, chorus=5), dict(width=1.3, send=0.5, drift=0.004, touch=4, eqs=[('hp', 400)]))
    D['bass'] = lambda: (saw(voices=3, cents=6, cutoff=480, q=1.2, fenv=2.0, fd=0.09, a=0.002, d=0.25, sus=0.6, r=0.05, width=0.3), dict(width=0.3, send=0.02, drift=0, touch=3, eqs=[('low', 90, 2)], pump=0.7))
    D['sub'] = lambda: (Sub(drive=1.2, grit=0.0, r=0.08), dict(send=0, drift=0, touch=1, pump=0.8))
    D['roundbass'] = lambda: (Sub(drive=1.5, grit=0.12, r=0.06), dict(send=0.03, drift=0.004, touch=4))
    D['piano'] = lambda: (rec('piano'), dict(send=0.35, drift=0.009, touch=4, width=0.7, eqs=[('hp', 70), ('peak', 380, -2, 1), ('high', 5000, 2)]))
    D['guitar'] = lambda: (Guitar(0.5), dict(send=0.25, drift=0.008, touch=6, pan=0.25, eqs=[('hp', 90)]))
    D['cellos'] = lambda: (rec('vc'), dict(send=0.4, drift=0.01, width=0.7, eqs=[('hp', 60)]))
    D['trumpets'] = lambda: (rec('tpt'), dict(send=0.35, drift=0.006, width=0.6, eqs=[('hp', 200)]))
    D['horns'] = lambda: (rec('horn'), dict(send=0.4, drift=0.006, width=0.6, eqs=[('hp', 120)]))
    D['bones'] = lambda: (rec('tbn'), dict(send=0.35, drift=0.006, width=0.6, eqs=[('hp', 80)]))
    D['timps'] = lambda: (rec('timp'), dict(send=0.3, drift=0.003))
    D['kick'] = lambda: (None, dict(send=0.01, drift=0, touch=1)); D['softkick'] = lambda: (None, dict(send=0.05, drift=0.002, touch=3, eqs=[('high', 2500, -8)]))
    D['clap'] = lambda: (rec('clap'), dict(width=1.2, send=0.22, drift=0.001, touch=3, eqs=[('hp', 400)])); D['snap'] = lambda: (None, dict(send=0.2, drift=0.002, touch=3))
    D['hats'] = lambda: (rec('hhc'), dict(pan=0.12, send=0.05, drift=0.002, touch=6, eqs=[('hp', 5000)])); D['open'] = lambda: (rec('hho'), dict(pan=-0.1, send=0.06, drift=0, touch=4, eqs=[('hp', 4000)]))
    D['tom'] = lambda: (None, dict(send=0.3, drift=0.002, touch=5)); D['fx'] = lambda: (None, dict(send=0.25, drift=0)); D['crash'] = lambda: (rec('crash'), dict(width=1.3, send=0.2, drift=0, eqs=[('hp', 400)]))
    for k, g in gains.items():
        inst, o = D[k](); o.update(over.get(k, {})); p.section(k, inst, gain=g, **o)


def tune(p, name, beat, notes, vel, shift=0, mark=False, slow=1.0, hold=.94):
    for x in notes: p.play(name, P(x[1]) + shift, beat + x[0] / 4 * slow, x[2] / 4 * slow * hold, vel + (x[3] if len(x) > 3 else 0), tune=mark)
def low(ch, up=0):
    r = P(LO[ch]) + up
    return r + 12 if r < 30 else r
def vo(ch, up=0, oct=0): return [P(x) + up + 12 * oct for x in CH[ch]]
def arp(p, at, ch, vel, cut, up=0, every=1, bars=1, sec='arp', oct=1):
    v = vo(ch, up)
    for i in range(0, 16 * bars, every): m = [v[0], v[2], v[1], v[3], v[2], v[1], v[3], v[2]][(i * 3) % 8]; p.play(sec, m + 12 * oct + (12 if i % 8 == 6 else 0), at + i / 4, .2 * (every if every < 3 else 1), vel + (12 if i % 3 == 0 else 0), **(dict(cut=cut) if cut else {}))
KK = kick(100, f0=48, punch=190, dec=0.2, click=0.35); SOFTK = kick(100, f0=46, punch=90, dec=0.17, click=0.05)
def tomhit(f, dec=0.22): n = int(SR * dec * 5); t = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-t / 0.03))) / SR) * np.exp(-t / dec); x[-300:] *= np.linspace(1, 0, 300); return np.vstack([x, x]) * 0.7


def drive(p, at, ch, up=0, big=True, kicks=True, clap=True):
    """One bar of the theme's full drive."""
    r = low(ch, up); s = lambda i: at + i / 4
    for i in (2, 3, 6, 7, 10, 11, 14, 15): p.play('bass', r + (12 if i in (7, 15) else 0), s(i), .22, 88 if i % 4 == 2 else 76)
    for i in (0, 4, 8, 12): p.play('sub', r, s(i) + .25, .7, 86)
    if kicks:
        for q in range(4): p.hit('kick', at + q, 100, y=KK); p.kicks.append((at + q) * p.B)
    if clap: [(p.hit('clap', at + o, 88), p.hit('snap', at + o, 80, y=noise_hit(p.rng, 0.045, 1200, 9000))) for o in (1, 3)]
    for i in range(16): p.hit('hats', s(i), (60, 38, 0, 44)[i % 4], dur=.12) if i % 4 != 2 else p.hit('open', s(i), 84, dur=.4)
    if big:
        for q, d in ((0, .7), (3, .7), (6, .95), (10, .45), (12, .95)): p.play('chords', vo(ch, up, 1), s(q), d, 84); p.play('chords', vo(ch, up)[0], s(q), d, 80)
FULL = dict(pad=-9, chords=-5, arp=-11, lead=0, soft=-8, top=-10, bass=-5, sub=-7.5, kick=-3, clap=-9, snap=-14, hats=-16, open=-14, fx=-16, crash=-14)
def land(p, at, ch='Aend', up=0, brass=True, vel=100):
    """The last chord, left to ring."""
    r = low(ch, up); p.hit('kick', at, 110, y=KK); p.kicks.append(at * p.B); p.hit('crash', at, 108, dur=5)
    p.play('chords', vo(ch, up, 1) + [vo(ch, up)[0]], at, 3.4, vel - 8, swell=(1, .8, .3)); p.play('pad', vo(ch, up), at, 5, 80, cut=2400, swell=(1, .8, .2)); p.play('sub', r, at, 3.4, 88); p.play('bass', r, at, 2, 84)
    p.play('lead', [P('A5') + up, P('C#6') + up], at, 3, vel - 4, swell=(1, .75, .25)); p.play('lead', P('A4') + up, at, 3, vel - 18, swell=(1, .7, .2)); p.play('top', P('A6') + up, at, 3, 84)
    if brass: p.play('trumpets', [P('A4') + up, P('E5') + up], at, 3, 98, swell=(1, .85, .8)); p.play('bones', [r + 12, r + 24], at, 3, 96, swell=(1, .85, .8)); p.play('timps', r + (12 if r < 40 else 0), at, 2, 104)


# ================================================================ THE EVERYDAY SCREENS: calm, the tune now and then
def home():
    """Home: evening, feet up. The tune comes twice a minute, the rest is chords and air."""
    p = Piece('13-home', 96, 24, seed=1301, swing=0.18)
    lights(p, dict(pad=-8, keys=-3, soft=0, piano=-1, arp=-12, roundbass=-6, softkick=-8, snap=-13, hats=-17, bell=-8), pad=dict(pump=0.0, width=0.7), keys=dict(width=0.8, eqs=[('hp', 140), ('high', 1800, 4)]), soft=dict(eqs=[('hp', 250), ('high', 1500, 5)]))
    for b in range(24):
        at = b * 4; ch = FOUR[b % 4]; v = vo(ch); r = low(ch); sec = b // 4
        p.play('pad', v, at, 4, 70, cut=[1100, 1300, 1500, 1900, 1500, 1200][sec], legato=True)
        for o, d, ve in ((0, 1.4, 70), (1.75, .7, 54), (2.5, 1.3, 60)): p.play('keys', v if o else [r + 12] + v, at + o, d, ve)
        if sec in (1, 2, 3, 4):
            p.play('roundbass', r, at, 1.4, 84); p.play('roundbass', r, at + 1.75, .6, 66); p.play('roundbass', r + (7 if ch != 'E' else 12), at + 2.5, 1.2, 74)
            for o, ve in ((0, 90), (2.5, 72)): p.hit('softkick', at + o, ve, y=SOFTK)
            for o in (1, 3): p.hit('snap', at + o, 74, y=noise_hit(p.rng, 0.03, 1400, 7000))
            for i in range(0, 16, 2): p.hit('hats', at + i / 4, 40 if i % 4 else 56, dur=.12)
        if sec in (0, 3, 5): arp(p, at, ch, 60, 900, every=2)
    tune(p, 'soft', 16, part(0, 4), 74, -12, mark=True); tune(p, 'bell', 16, part(0, 1), 52)
    tune(p, 'piano', 48, part(4, 8), 70, -12, mark=True); tune(p, 'soft', 64, part(0, 2), 62, -12); tune(p, 'bell', 82, part(0, 1), 44)
    return p, dict(width=0.62, rooms=(1.6, 0.02, 0.45, 31, 0.9), master=[('peak', 320, -1.5, 0.8), ('high', 7000, 2)])


def training():
    """Training: a steady pulse to work to. Light feet, no big drums."""
    p = Piece('14-training', 118, 20, seed=1401)
    lights(p, dict(pad=-9, arp=-6, pluck=0, soft=-5, bass=-7, sub=-9, softkick=-5, snap=-15, hats=-18, tom=-13))
    for b in range(20):
        at = b * 4; ch = FOUR[b % 4]; r = low(ch); sec = b // 4
        p.play('pad', vo(ch), at, 4, 72, cut=[800, 1000, 1200, 1500, 1000][sec], legato=True); arp(p, at, ch, 72, [900, 1200, 1400, 1700, 1100][sec])
        for q in range(4): p.hit('softkick', at + q, 92 if q % 2 == 0 else 74, y=SOFTK); p.kicks.append((at + q) * p.B)
        if sec: [p.play('bass', r, at + i / 4, .2, 78) for i in (2, 6, 10, 14)]; [p.play('sub', r, at + i, .6, 78) for i in (0, 2)]
        if sec in (1, 2, 3): [p.hit('snap', at + o, 76, y=noise_hit(p.rng, 0.035, 1300, 8000)) for o in (1, 3)]; [p.hit('hats', at + i / 4, (54, 30, 46, 30)[i % 4], dur=.12) for i in range(16)]
        if b % 4 == 3: [p.hit('tom', at + 3 + i / 4, 60 + 10 * i, y=tomhit(150 - 18 * i)) for i in range(4)]
    tune(p, 'pluck', 16, part(0, 4), 80, mark=True); tune(p, 'pluck', 48, part(4, 8), 84, mark=True); tune(p, 'soft', 48, part(4, 8), 62, -12)
    return p, dict(width=0.8, rooms=(1.1, 0.015, 0.5, 32, 0.8), master=[('peak', 320, -1.5, 0.8), ('high', 8000, 1.5)])


def shop():
    """The shops: a bounce in the step, plucked notes and finger clicks."""
    p = Piece('15-shop', 104, 16, seed=1501, swing=0.34)
    lights(p, dict(pluck=0, keys=-4, pad=-14, roundbass=-3, softkick=-5, snap=-12, hats=-18, bell=-10, soft=-7))
    for b in range(16):
        at = b * 4; ch = FOUR[b % 4]; r = low(ch); v = vo(ch); sec = b // 4
        p.play('pad', v, at, 4, 60, cut=1100, legato=True)
        for i in (2, 5, 10, 13): p.play('keys', v, at + i / 4, .3, 72 if i % 4 == 2 else 58)
        for i, m, d in ((0, 0, .6), (3, 0, .3), (6, 7, .4), (8, 12, .4), (11, 7, .3), (14, 0, .4)): p.play('roundbass', r + (m if not (m == 7 and r > 40) else -5), at + i / 4, d, 88 if i in (0, 8) else 72)
        for o, ve in ((0, 92), (1.5, 60), (2, 84)): p.hit('softkick', at + o, ve, y=SOFTK)
        for o in (1, 3): p.hit('snap', at + o, 88, y=noise_hit(p.rng, 0.022, 1500, 6500))
        for i in range(16): p.hit('hats', at + i / 4, (50, 26, 58, 30)[i % 4], dur=.1)
        if sec == 2: [p.play('bell', v[k % 4] + 24, at + k * .75, .5, 60) for k in range(5)]
    tune(p, 'pluck', 0, part(0, 4), 84, mark=True); tune(p, 'pluck', 16, part(4, 8), 86, mark=True); tune(p, 'soft', 16, part(4, 8), 62, -12); tune(p, 'pluck', 48, part(0, 2), 80); tune(p, 'bell', 57, part(0, 1)[:4], 58)
    return p, dict(width=0.75, rooms=(0.9, 0.012, 0.5, 33, 0.7), master=[('peak', 320, -1.5, 0.8), ('high', 8000, 1.5)])


def garden():
    """The garden and your house: guitar, piano, late sun. No drums."""
    p = Piece('16-garden', 76, 16, seed=1601)
    lights(p, dict(guitar=-3, piano=0, pad=-9, soft=-6, cellos=-10, bell=-16), pad=dict(pump=0, width=0.6), guitar=dict(eqs=[('hp', 90), ('high', 5000, -9)]))
    for b in range(16):
        at = b * 4; ch = ['F#', 'D', 'A', 'E', 'D', 'A/C#', 'Bm', 'E'][b % 8]; v = vo(ch); r = low(ch) + (12 if low(ch) < 38 else 0)
        for i, m in enumerate([r, v[0], v[1], v[2], v[3], v[2], v[1], v[2]]): p.play('guitar', m, at + i / 2, 1.6 if i else 3.6, 84 if i == 0 else 66 + 6 * (i == 4))
        p.play('pad', v, at, 4, 66, cut=900 if b < 8 else 1200, legato=True)
        if b >= 8: p.play('cellos', r, at, 4, 60, swell=(.7, 1, .8), legato=b > 8)
        if b % 4 == 3: p.play('bell', v[3] + 24, at + 2, 1, 50)
    tune(p, 'piano', 0, part(0, 2), 72, -12, mark=True); tune(p, 'piano', 8, part(2, 4), 74, -12, mark=True)
    tune(p, 'soft', 32, part(0, 2), 70, -12, mark=True); tune(p, 'piano', 40, part(6, 8), 72, -12); tune(p, 'piano', 48, part(0, 1), 66, -12)
    return p, dict(width=0.7, rooms=(2.0, 0.02, 0.5, 34, 1.0), master=[('peak', 300, -1.5, 0.8), ('high', 7000, 2)])


def casino():
    """The casino: after midnight. Warm keys, a walking bass, brushes."""
    p = Piece('17-casino', 88, 16, seed=1701, swing=0.62)
    lights(p, dict(keys=-3, soft=0, pad=-15, roundbass=-4, softkick=-10, snap=-11, hats=-14, piano=-1, bell=-9), keys=dict(width=0.8, eqs=[('hp', 140), ('high', 1800, 5)]), soft=dict(eqs=[('hp', 250), ('high', 1500, 5)]), pad=dict(width=0.6))
    V = {'F#': ['E3', 'G#3', 'A3', 'C#4'], 'D': ['F#3', 'A3', 'C#4', 'E4'], 'A': ['G#3', 'B3', 'C#4', 'E4'], 'E': ['D3', 'G#3', 'C#4', 'F#4']}; walk = {'F#': (0, 3, 7, 6), 'D': (0, 4, 7, 6), 'A': (0, 4, 7, 9), 'E': (0, 4, 7, 1)}
    for b in range(16):
        at = b * 4; ch = FOUR[b % 4]; v = V[ch]; r = low(ch)
        p.play('pad', v, at, 4, 56, cut=800, legato=True)
        for o, d, ve in (((.75, 1.1, 70), (2.75, .5, 58)) if b % 2 == 0 else ((0, .5, 60), (1.75, 1.6, 72))): p.play('keys', v, at + o, d, ve)
        for q, m in enumerate(walk[ch]): p.play('roundbass', r + m, at + q, .85, 84 if q % 2 == 0 else 74)
        p.hit('softkick', at, 70, y=SOFTK)
        for o in (1, 3): p.hit('snap', at + o, 70, y=noise_hit(p.rng, 0.05, 2500, 9000))
        for i in (0, 4, 7, 8, 12, 15): p.hit('hats', at + i / 4, 56 if i % 8 == 4 else 42, dur=.2)
    tune(p, 'soft', 0, part(0, 4), 78, -12, mark=True); tune(p, 'piano', 32, part(4, 8), 74, -12, mark=True); tune(p, 'bell', 32, part(4, 5), 46); tune(p, 'soft', 56, part(6, 8), 66, -12)
    return p, dict(width=0.7, rooms=(1.2, 0.015, 0.4, 35, 0.8), master=[('peak', 300, -1.5, 0.8), ('high', 7000, 1.5)])


# ================================================================ THE BIG MOMENTS
def signing():
    """The pen is on the table: it hopes, and does not resolve. Loops until you sign."""
    p = Piece('18-signing', 120, 8, seed=1801)
    lights(p, dict(pad=-9, piano=-5, soft=0, arp=-13, sub=-8, softkick=-8, bell=-7), pad=dict(width=0.7), soft=dict(eqs=[('hp', 250), ('high', 1500, 5)]))
    for b in range(8):
        at = b * 4; ch = ['F#', 'D', 'A', 'E', 'D', 'A/C#', 'Bm', 'E'][b]; v = vo(ch); r = low(ch)
        p.play('pad', v, at, 4, 74, cut=900 + 170 * b, legato=True); arp(p, at, ch, 62, 900 + 160 * b)
        for i in range(8): p.play('piano', v if i % 2 == 0 else v[1:3], at + i / 2, .45, 58 + 2 * b - 8 * (i % 2)); p.play('piano', r + 12, at, 3.6, 62) if i == 0 else None
        p.play('sub', r, at, 3.6, 74)
        for o, ve in ((0, 92), (.5, 62), (2, 86), (2.5, 58)): p.hit('softkick', at + o, ve, y=SOFTK)
    tune(p, 'soft', 0, part(0, 4), 80, mark=True); tune(p, 'soft', 16, part(0, 1), 82, mark=True); tune(p, 'bell', 16, part(0, 1), 60); tune(p, 'soft', 24, part(6, 8), 80, mark=True)
    return p, dict(width=0.7, rooms=(1.7, 0.02, 0.6, 21, 1.0), master=[('peak', 320, -1.5, 0.8), ('high', 8000, 1.5)])


def signed():
    """Signed: everything opens at once, and it lands."""
    p = Piece('19-signed', 120, 5, loop=False, tail=4.5, seed=1901); lights(p, {**FULL, 'trumpets': -8, 'bones': -9, 'timps': -9, 'bell': -9})
    p.hit('crash', 0, 104, dur=4); p.play('timps', 'D3', 0, 1.5, 96)
    for b, ch in enumerate(['D', 'E', 'D', 'E']): drive(p, b * 4, ch); p.play('pad', vo(ch), b * 4, 4, 78, cut=2600, legato=True); arp(p, b * 4, ch, 78, 2400); p.play('bones', [low(ch) + 12, low(ch) + 19], b * 4, 3.9, 84)
    N = part(4, 6)[:5] + [(16, 'A5', 3), (19, 'C#6', 3), (22, 'B5', 9, 4)]
    for at, n in ((0, N), (8, END)): tune(p, 'lead', at, n, 96, mark=True); tune(p, 'lead', at, n, 78, -12); tune(p, 'top', at, n, 82, 12); tune(p, 'trumpets', at, n, 92, -12)
    [p.play('timps', 'E3', 15 + i / 4, .3, 60 + 14 * i) for i in range(4)]; land(p, 16); [p.play('bell', P(m) + 12, 16.5 + i * .5, 1, 66 - 4 * i) for i, m in enumerate(['E5', 'A5', 'C#6', 'E6'])]
    return p, dict(rooms=(2.0, 0.02, 0.6, 21, 1.1), master=[('low', 70, 0.5), ('peak', 320, -1.5, 0.8), ('high', 9000, 1)])


def trophy():
    """The cup goes up: the whole tune, everyone in, a tone higher, and a real last chord."""
    p = Piece('20-trophy', 126, 9, loop=False, tail=5.5, seed=2001); lights(p, {**FULL, 'trumpets': -5, 'horns': -9, 'bones': -8, 'timps': -8, 'bell': -10}); up = 2
    form = ['F#', 'D', 'A', 'E', 'F#', 'Bm', 'D', 'E']
    for b, ch in enumerate(form):
        at = b * 4; drive(p, at, ch, up); p.play('pad', vo(ch, up), at, 4, 78, cut=2600, legato=True); arp(p, at, ch, 78, 2400, up); r = low(ch, up)
        p.play('bones', [r + 12, r + 24], at, 3.9, 88, swell=(1.1, .85, .9)); p.play('horns', vo(ch, up)[1:3], at, 3.9, 78, legato=b > 0); p.play('timps', r + 12 if r < 40 else r, at, 1, 100)
    N = part(0, 4) + [(x[0] + 64, *x[1:]) for x in part(6, 7)] + [(80, 'B5', 3), (83, 'C#6', 3), (86, 'D6', 8, 5)]
    for at, n in ((0, N), (24, END)): tune(p, 'lead', at, n, 98, up, mark=True); tune(p, 'lead', at, n, 82, up - 12); tune(p, 'top', at, n, 86, up + 12); tune(p, 'trumpets', at, n, 100, up - 12)
    for b, v in ((0, 110), (16, 94)): p.hit('crash', b, v, dur=5)
    p.put('fx', riser(4 * p.B, p.rng, vel=70), 28 * p.B); [p.play('timps', 'F#3', 31 + i / 4, .3, 64 + 14 * i) for i in range(4)]; land(p, 32, up=up, vel=106)
    [p.play('bell', P(m) + 12 + up, 32.5 + i * .5, 1, 70 - 4 * i) for i, m in enumerate(['E5', 'A5', 'C#6', 'E6', 'A6'])]
    return p, dict(rooms=(2.6, 0.025, 0.6, 21, 1.3), master=[('low', 70, 0.5), ('peak', 320, -1.5, 0.8), ('high', 9000, 1)])


def matchday():
    """The team sheets: it builds and holds its breath, over and over, until kick-off."""
    p = Piece('21-matchday', 126, 16, seed=2101)
    lights(p, dict(pad=-8, low=0, soft=-6, arp=-7, bass=-5, sub=-7, kick=-4, tom=-7, snap=-14, hats=-17, fx=-16, crash=-16))
    for b in range(16):
        at = b * 4; ch = 'D' if b == 13 else ['F#', 'F#', 'D', 'E'][b % 4]; r = low(ch); s = lambda i: at + i / 4; h = b >= 8
        p.play('pad', vo(ch), at, 4, 76, cut=800 + 130 * b, legato=True); arp(p, at, ch, 74, 1000 + 110 * b)
        for i in range(16):
            if i % 4: p.play('bass', r, s(i), .2, 84 if i % 4 == 2 else 70, cut=380 + 25 * b)
        for q in range(4): p.hit('kick', at + q, 96 if h or q % 2 == 0 else 70, y=KK); p.kicks.append((at + q) * p.B)
        p.play('sub', r, at + .25, 3.4, 78)
        for i, f, v in ((3, 110, 80), (6, 110, 90), (11, 90, 84), (14, 82, 96)): p.hit('tom', s(i), v if h else v - 24, y=tomhit(f))
        if h: [p.hit('snap', at + o, 84, y=noise_hit(p.rng, 0.05, 900, 8000)) for o in (1, 3)]
        for i in range(0, 16, 1 if h else 2): p.hit('hats', s(i), 52 if i % 4 == 0 else 34, dur=.1)
        if b in (7, 15): [p.hit('snap', s(i), 26 + 4 * i, y=noise_hit(p.rng, 0.04, 1000, 9000)) for i in range(16)]
    tune(p, 'low', 0, part(0, 2), 80, -24, mark=True); tune(p, 'low', 16, part(0, 2), 84, -24, mark=True); tune(p, 'low', 32, part(0, 4), 92, -12, mark=True); tune(p, 'low', 48, part(4, 8), 94, -12, mark=True); tune(p, 'soft', 32, LEAD, 64)
    p.put('fx', riser(8 * p.B, p.rng, vel=80), 24 * p.B); p.put('fx', riser(8 * p.B, p.rng, vel=100), 55.5 * p.B); p.hit('crash', 32, 88, dur=4); p.hit('crash', 0, 70, dur=4)
    return p, dict(rooms=(1.9, 0.02, 0.5, 21, 1.1), master=[('low', 70, 0.5), ('peak', 320, -1.5, 0.8), ('high', 9000, 1)])


def final():
    """The cup final's team sheets: the same drive, but the tune is twice as broad, in the brass, over drums."""
    p = Piece('22-cup-final', 126, 16, seed=2201)
    lights(p, dict(pad=-7, trumpets=0, horns=-3, bones=-6, timps=-7, low=-6, arp=-10, bass=-6, sub=-8, kick=-4, tom=-8, snap=-15, hats=-18, crash=-14, fx=-17, cellos=-9))
    for b in range(16):
        at = b * 4; ch = ['F#', 'F#', 'D', 'D', 'A', 'A', 'E', 'E'][b % 8]; r = low(ch); s = lambda i: at + i / 4
        p.play('pad', vo(ch), at, 4, 78, cut=1100 + 90 * b, legato=True); arp(p, at, ch, 74, 1300 + 80 * b)
        for i in range(16):
            if i % 4: p.play('bass', r, s(i), .2, 86 if i % 4 == 2 else 72, cut=480)
        for i in range(8): p.play('cellos', (r + 12 if r < 38 else r) + (7 if i in (3, 6) else 0), at + i / 2, .42, 84 if i % 3 == 0 else 68)
        for q in range(4): p.hit('kick', at + q, 98, y=KK); p.kicks.append((at + q) * p.B)
        for o, v in ((0, 104), (1.5, 84), (3, 90)): p.play('timps', r + 12 if r < 40 else r, at + o, 1, v)
        for i, f, v in ((3, 110, 84), (6, 110, 94), (11, 90, 88), (14, 82, 100)): p.hit('tom', s(i), v, y=tomhit(f))
        [p.hit('snap', at + o, 84, y=noise_hit(p.rng, 0.06, 900, 8000)) for o in (1, 3)]; p.play('bones', [r + 12, r + 19], at, 3.9, 80, legato=b % 2 == 1)
        for i in range(0, 16, 2): p.hit('hats', s(i), 50 if i % 4 == 0 else 34, dur=.1)
    for at, n in ((0, part(0, 4)), (32, part(4, 8))): tune(p, 'trumpets', at, n, 98, -12, mark=True, slow=2, hold=.97); tune(p, 'horns', at, n, 90, -12, slow=2, hold=.97); tune(p, 'low', at, n, 84, -24, slow=2)
    p.hit('crash', 0, 100, dur=5); p.hit('crash', 32, 96, dur=5); p.put('fx', riser(8 * p.B, p.rng, vel=80), 55.5 * p.B)
    return p, dict(rooms=(2.6, 0.025, 0.5, 21, 1.4), master=[('low', 70, 0.5), ('peak', 320, -1.5, 0.8), ('high', 9000, 1)])


def night():
    """Golden Ball night, while the names are read: the tune as small as it goes, a heartbeat, a held breath."""
    p = Piece('23-golden-ball-night', 90, 12, seed=2301)
    lights(p, dict(pad=-4, bell=0, piano=-3, sub=-7, softkick=-7, arp=-13, soft=-8), pad=dict(pump=0, width=0.7))
    for b in range(12):
        at = b * 4; ch = ['F#', 'D', 'A', 'E', 'F#', 'D', 'Bm', 'E', 'F#', 'D', 'Bm', 'E'][b]; v = vo(ch); r = low(ch)
        p.play('pad', v, at, 4, 70, cut=700 + 60 * b, legato=True, swell=(.75, 1, .8)); p.play('sub', r, at, 3.7, 70); arp(p, at, ch, 54, 900, every=2)
        for o, ve in ((0, 88), (.5, 62)): p.hit('softkick', at + o, ve, y=SOFTK); p.hit('softkick', at + 2 + o, ve - 10, y=SOFTK)
        if b % 2: p.play('piano', [r + 12, v[1], v[3]], at, 3.8, 50)
    tune(p, 'bell', 0, part(0, 2), 72, mark=True); tune(p, 'piano', 16, part(0, 1), 62, -12, mark=True); tune(p, 'soft', 24, part(6, 8), 60); tune(p, 'bell', 32, part(4, 6), 74, mark=True)
    return p, dict(width=0.7, rooms=(2.4, 0.025, 0.55, 36, 1.3), master=[('peak', 320, -1.5, 0.8), ('high', 8000, 2)])


def golden():
    """The Golden Ball is yours: the biggest the tune ever gets. Broad and high in the brass, then the full drive, then home."""
    p = Piece('24-golden-ball', 126, 15, loop=False, tail=6.5, seed=2401); lights(p, {**FULL, 'trumpets': -3, 'horns': -6, 'bones': -7, 'timps': -7, 'bell': -9, 'cellos': -9, 'tom': -12}); up = 3
    # the first climb, twice as slow, over held chords and drums
    for b, ch in enumerate(['F#', 'D', 'A', 'E']):
        at = b * 4; r = low(ch, up); p.play('pad', vo(ch, up), at, 4, 84, cut=1800 + 300 * b, legato=True); p.play('chords', vo(ch, up, 1), at, 3.8, 74, swell=(1, .6, .7)); p.play('sub', r, at, 3.6, 88); p.play('bass', r, at, 3.6, 78); arp(p, at, ch, 74, 1500 + 300 * b, up)
        p.play('bones', [r + 12, r + 24], at, 3.9, 96, legato=b > 0); p.play('horns', vo(ch, up)[1:], at, 3.9, 84, legato=b > 0); p.play('cellos', r + 12, at, 3.9, 84, legato=b > 0)
        for o in (0, 1.5, 3): p.play('timps', r + 12 if r < 40 else r, at + o, 1, 106 - 8 * o); p.hit('tom', at + o, 110, y=tomhit(74, .3))
        p.hit('kick', at, 104, y=KK); p.kicks.append(at * p.B)
    n = part(0, 2); [tune(p, k, 0, n, v, up + s, mark=k == 'trumpets', slow=2, hold=.97) for k, v, s in (('trumpets', 106, -12), ('horns', 92, -12), ('lead', 92, 0), ('top', 84, 12))]
    p.put('fx', riser(6 * p.B, p.rng, vel=90), 10 * p.B); [p.hit('snap', 12 + i / 4, 30 + 5 * i, y=noise_hit(p.rng, 0.04, 1000, 9000)) for i in range(16)]
    form = ['F#', 'D', 'A', 'E', 'F#', 'D', 'A', 'E', 'D', 'E']
    for b, ch in enumerate(form):
        at = 16 + b * 4; r = low(ch, up); drive(p, at, ch, up); p.play('pad', vo(ch, up), at, 4, 80, cut=2800, legato=True); arp(p, at, ch, 80, 2600, up)
        p.play('bones', [r + 12, r + 24], at, 3.9, 90, swell=(1.1, .85, .9)); p.play('horns', vo(ch, up)[1:3], at, 3.9, 80, legato=b > 0); p.play('timps', r + 12 if r < 40 else r, at, 1, 102)
    for at, n in ((16, LEAD), (48, END)): tune(p, 'lead', at, n, 100, up, mark=True); tune(p, 'lead', at, n, 84, up - 12); tune(p, 'top', at, n, 88, up + 12); tune(p, 'trumpets', at, n, 104, up - 12)
    for b, v in ((0, 112), (16, 110), (32, 96), (48, 96)): p.hit('crash', b, v, dur=5)
    p.put('fx', riser(4 * p.B, p.rng, vel=80), 52 * p.B); [p.play('timps', 'G3', 55 + i / 4, .3, 64 + 14 * i) for i in range(4)]; land(p, 56, up=up, vel=108)
    [p.play('bell', P(m) + 12 + up, 56.5 + i * .5, 1.5, 74 - 4 * i) for i, m in enumerate(['E5', 'A5', 'C#6', 'E6', 'A6', 'C#7'])]
    return p, dict(rooms=(2.9, 0.028, 0.6, 21, 1.5), master=[('low', 70, 0.5), ('peak', 320, -1.5, 0.8), ('high', 9000, 1)])


def promotion():
    """Going up: the tune, then the tune a whole step higher."""
    p = Piece('25-promotion', 132, 11, loop=False, tail=4.5, seed=2501); lights(p, {**FULL, 'trumpets': -7, 'bones': -9, 'timps': -9, 'piano': -9, 'bell': -10})
    form = [('F#', 0), ('D', 0), ('A', 0), ('E', 0), ('F#', 2), ('D', 2), ('A', 2), ('E', 2), ('D', 2), ('E', 2)]
    for b, (ch, up) in enumerate(form):
        at = b * 4; drive(p, at, ch, up, big=b >= 4); p.play('pad', vo(ch, up), at, 4, 78, cut=1500 + 200 * b, legato=True); arp(p, at, ch, 78, 1500 + 160 * b, up)
        for i in range(8): p.play('piano', vo(ch, up, 1) if i % 2 == 0 else vo(ch, up, 1)[1:3], at + i / 2, .4, 80 - 12 * (i % 2))
        if b >= 4: p.play('bones', [low(ch, up) + 12, low(ch, up) + 24], at, 3.9, 86)
    tune(p, 'lead', 0, part(0, 4), 88, mark=True); tune(p, 'soft', 0, part(0, 4), 70)
    for at, n in ((16, part(4, 8)), (32, END)): tune(p, 'lead', at, n, 98, 2, mark=True); tune(p, 'lead', at, n, 80, -10); tune(p, 'top', at, n, 86, 14); tune(p, 'trumpets', at, n, 96, -10)
    for b, v in ((0, 92), (16, 110), (32, 92)): p.hit('crash', b, v, dur=5)
    p.put('fx', riser(8 * p.B, p.rng, vel=100), 8 * p.B); [p.hit('snap', 14 + i / 4, 40 + 8 * i, y=noise_hit(p.rng, 0.04, 1000, 9000)) for i in range(8)]; [p.play('timps', 'F#3', 39 + i / 4, .3, 64 + 14 * i) for i in range(4)]; land(p, 40, up=2, vel=104)
    return p, dict(rooms=(2.0, 0.02, 0.6, 21, 1.1), master=[('low', 70, 0.5), ('peak', 320, -1.5, 0.8), ('high', 9000, 1)])


def relegation():
    """Going down: the same tune, half the speed, one piano and the lights going off. It waits with you."""
    p = Piece('26-relegation', 63, 8, seed=2601)
    lights(p, dict(piano=0, pad=-7, sub=-12, cellos=-8, soft=-13), pad=dict(pump=0, width=0.5), piano=dict(send=0.5, drift=0.016))
    for b in range(8):
        at = b * 4; ch = ['F#', 'D', 'Bm', 'C#m', 'F#', 'D', 'Bm', 'F#'][b]; v = vo(ch); r = low(ch) + 12
        p.play('pad', v, at, 4, 64, cut=620, legato=True, swell=(.8, 1, .8)); p.play('piano', [r if r < 50 else r - 12, v[0] - (12 if v[0] - 12 > r else 0)], at, 3.9, 52); p.play('piano', v[1], at + 2, 1.9, 38); p.play('sub', low(ch), at, 3.7, 60)
        if b >= 4: p.play('cellos', r - (12 if r > 50 else 0), at, 4, 56, swell=(.6, 1, .7), legato=b > 4)
    tune(p, 'piano', 0, part(0, 2), 66, -12, mark=True); tune(p, 'piano', 8, [(0, 'E5', 3), (3, 'C#6', 3, 3), (6, 'A5', 3), (9, 'B5', 3), (12, 'F#5', 4), (16, 'G#5', 12)], 62, -12, mark=True)
    tune(p, 'piano', 16, part(0, 1), 68, -12, mark=True); tune(p, 'soft', 16, part(0, 1), 56); tune(p, 'piano', 20, [(0, 'A5', 6), (8, 'F#5', 8)], 60, -12, mark=True); tune(p, 'piano', 24, [(0, 'D6', 3), (3, 'C#6', 3), (6, 'A5', 3), (9, 'B5', 3), (12, 'G#5', 4), (16, 'F#5', 13)], 58, -12, mark=True)
    return p, dict(width=0.55, rooms=(2.6, 0.03, 0.4, 37, 1.3), master=[('peak', 300, -1.5, 0.8), ('high', 6500, 2.5)])


def retirement():
    """The boots come off: the tune once through, slowly, and then it really ends."""
    p = Piece('27-retirement', 69, 13, loop=False, tail=7, seed=2701)
    lights(p, dict(piano=0, pad=-8, sub=-12, cellos=-7, horns=-11, soft=-12, bell=-14), pad=dict(pump=0, width=0.6), piano=dict(send=0.45, drift=0.014))
    form = ['D', 'A/C#', 'Bm', 'E', 'F#', 'D', 'A', 'E', 'D', 'A/C#', 'D', 'E']
    for b, ch in enumerate(form):
        at = b * 4; v = vo(ch); r = low(ch) + 12; r -= 12 if r > 50 else 0
        for i, m in enumerate([r, v[0], v[2], v[1]]): p.play('piano', m, at + i, 3.8 - i * .9, 58 - 8 * (i > 0) + (4 if b >= 8 else 0))
        if b >= 4: p.play('pad', v, at, 4, 66 + b, cut=600 + 70 * b, legato=True); p.play('cellos', r, at, 4, 58 + 2 * b, legato=b > 4, swell=(.7, 1, .85)); p.play('sub', low(ch), at, 3.7, 66)
        if b >= 8: p.play('horns', v[1:3], at, 4, 56, legato=b > 8, swell=(.6, 1, .8))
    tune(p, 'piano', 0, part(0, 4), 72, -12, mark=True); tune(p, 'piano', 16, part(4, 8), 76, -12, mark=True); tune(p, 'soft', 16, part(4, 8), 58)
    tune(p, 'piano', 32, part(0, 2), 82, -12, mark=True); tune(p, 'piano', 32, part(0, 2), 70); tune(p, 'soft', 32, part(0, 2), 62); tune(p, 'piano', 40, END, 74, -12, mark=True)
    p.play('piano', ['A1', 'E3', 'A3', 'C#4'], 48, 6, 62); p.play('piano', 'A4', 48, 6, 70, tune=True); p.play('pad', vo('Aend'), 48, 5, 66, cut=900, swell=(1, .7, .1)); p.play('cellos', 'A2', 48, 5, 60, swell=(1, .8, .3)); p.play('sub', 'A1', 48, 4, 60)
    [p.play('bell', m, 49 + i, 2, 50 - 6 * i) for i, m in enumerate(['E6', 'A6'])]
    return p, dict(width=0.7, rooms=(2.8, 0.03, 0.45, 38, 1.4), master=[('peak', 300, -1.5, 0.8), ('high', 6500, 2.5)])


ALL = dict(home=home, training=training, shop=shop, garden=garden, casino=casino, signing=signing, signed=signed, trophy=trophy, matchday=matchday, final=final, night=night, golden=golden, promotion=promotion, relegation=relegation, retirement=retirement)
if __name__ == '__main__':
    for k in sys.argv[1:]: p, m = ALL[k](); p.save(p.mix(**m))
