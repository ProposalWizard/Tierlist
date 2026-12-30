# Four directions for the game's main theme, and a second version of the first (Harry, 28 Dec 2026,
# card B6: "we need to work on more custom music"). Every tune here is written for Knowitball.
# python3 themes.py A B C D A2      (A stadium, B street, C sunday, D floodlights, A2 small then huge)
# Not in the game yet: Harry picks a direction first. Measured by themes_check.py.
import sys, copy
import numpy as np
from themekit import *

ST = 'Strings/'; WW = 'Woodwinds/'
KEYS = 'Chordophones/Zithers/Upright Piano, Knight/Sustains/*vl[123]_rr1_*.wav'
STRUCK = 'Idiophones/Struck Idiophones/'
_made = {}


def rec(key):
    """One of each instrument, loaded once."""
    if key not in _made:
        lib, pat, kw = {
            'vln': (VSCO, ST + 'Violin Section/susVib/*.wav', dict(named=True, off=12, release=0.35)),
            'vlnS': (VSCO, ST + 'Violin Section/Spic/*.wav', dict(named=True, off=12, release=0.12, sustain=False)),
            'vla': (VSCO, ST + 'Viola Section/susvib/*.wav', dict(named=True, off=12, release=0.35)),
            'vlaS': (VSCO, ST + 'Viola Section/spic/*.wav', dict(named=True, off=12, release=0.12, sustain=False)),
            'vc': (VSCO, ST + 'Cello Section/susvib/*.wav', dict(named=True, off=12, release=0.35)),
            'vcS': (VSCO, ST + 'Cello Section/spic/*.wav', dict(named=True, off=12, release=0.12, sustain=False)),
            'cb': (VSCO, ST + 'Solo Contrabass/SusVib/*.wav', dict(named=True, off=12, release=0.3)),
            'cbP': (VSCO, ST + 'Solo Contrabass/Pizz/*.wav', dict(named=True, off=12, release=0.25, sustain=False)),
            'horn': (VSCO, 'Brass/F Horn/sus/*.wav', dict(named=True, off=12, release=0.3)),
            'tpt': (VSCO, 'Brass/Trumpet/sus*/*.wav', dict(named=True, off=12, release=0.22)),
            'tbn': (VSCO, 'Brass/Tenor Trombone/sus/*.wav', dict(named=True, off=12, release=0.25)),
            'tbnS': (VSCO, 'Brass/Tenor Trombone/stac/*.wav', dict(named=True, off=12, release=0.2, sustain=False)),
            'tuba': (VSCO, 'Brass/Tuba/sus/*.wav', dict(named=True, off=12, release=0.25)),
            'flute': (VSCO, WW + 'Flute/susvib/*.wav', dict(named=True, off=12, release=0.25)),
            'timp': (VSCO, 'Percussion/Timpani/Timpani*_Hit*.wav', dict(known=dict(Timpani1=41.6, Timpani2=46.8, Timpani3=49.5, Timpani4=52.4, Timpani5=54.6), release=1.2, sustain=False)),
            'timpR': (VSCO, 'Percussion/Timpani/Rolls/*.wav', dict(release=0.3, pitched=False)),
            'bd': (VSCO, 'Percussion/BDrumNewhit*.wav', dict(release=0.8, pitched=False, sustain=False)),
            'sn': (VSCO, 'Percussion/Snare2-HitSN*.wav', dict(release=0.3, pitched=False, sustain=False)),
            'snR': (VSCO, 'Percussion/Snare2-rollSN*.wav', dict(release=0.15, pitched=False)),
            'crash': (VSCO, 'Percussion/cymbal-crash1_*.wav', dict(release=2.5, pitched=False, sustain=False)),
            'swell': (VSCO, 'Percussion/susCymb1-cresc-Short*.wav', dict(release=0.15, pitched=False, sustain=False)),
            'tamb': (VSCO, 'Percussion/Tamb1-Hit*.wav', dict(release=0.3, pitched=False, sustain=False)),
            'clap': (VCSL, STRUCK + 'Claps/Clap_*.wav', dict(release=0.3, pitched=False, sustain=False)),
            'shake': (VCSL, STRUCK + 'Shaker, Small/*.wav', dict(release=0.1, pitched=False, sustain=False)),
            'hhc': (VCSL, STRUCK + 'Hi-Hat Cymbal/HiHat_HitC*.wav', dict(release=0.08, pitched=False, sustain=False)),
            'hho': (VCSL, STRUCK + 'Hi-Hat Cymbal/HiHat_HitLoose*.wav', dict(release=0.12, pitched=False, sustain=False)),
            'glock': (VCSL, STRUCK + 'Glockenspiel/*.wav', dict(release=1.2, named=True, off=12, sustain=False)),
            'piano': (VCSL, KEYS, dict(release=0.35, named=True, off=12, sustain=False)),
            'pick': (VCSL, 'Chordophones/Composite Chordophones/Strumstick/Finger/*.wav', dict(release=0.35, named=True, off=12, sustain=False)),
            'harm': (VCSL, 'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Vib/*.wav', dict(release=0.14, named=True, off=12)),
            'organ': (VCSL, 'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud/*.wav', dict(release=0.6, named=True)),
            'organP': (VCSL, 'Aerophones/Edge-blown Aerophones/Pipe Organ/Loud Pedal/*.wav', dict(release=0.6, named=True)),
            'ep': (VCSL, 'Electrophones/TX81Z/FM Piano/*.wav', dict(release=0.25, named=True, sustain=False)),
        }[key]
        _made[key] = Rec(lib, pat, **kw)
    r = copy.copy(_made[key]); r.last = None; return r


# ================================================================ A  THE WALK OUT: stadium orchestra
# The hook: leap up a fifth, step back, climb. Said three times, each one higher, then home.
HOOK = [('F4', 1.5), ('C5', 1.5), ('Bb4', 1), ('D5', 3, 4), ('C5', .5), ('Bb4', .5),
        ('G4', 1.5), ('D5', 1.5), ('C5', 1), ('Eb5', 3, 4), ('D5', .5), ('C5', .5),
        ('Bb4', 1.5), ('F5', 1.5), ('Eb5', 1), ('G5', 3, 6), ('F5', .5), ('D5', .5),
        ('C5', 1.5), ('D5', 1.5), ('A4', 1), ('Bb4', 4)]
# bass note, the chord above it (mid register)
CH = {'Bb': ('Bb', ['Bb3', 'D4', 'F4']), 'Gm': ('G', ['Bb3', 'D4', 'G4']), 'Cm': ('C', ['C4', 'Eb4', 'G4']), 'Eb': ('Eb', ['Bb3', 'Eb4', 'G4']),
      'Bb/D': ('D', ['Bb3', 'D4', 'F4']), 'F': ('F', ['A3', 'C4', 'F4']), 'Fsus': ('F', ['Bb3', 'C4', 'F4']), 'Gb': ('Gb', ['Bb3', 'Db4', 'Gb4']), 'Ab': ('Ab', ['C4', 'Eb4', 'Ab4'])}
LOW = {'Bb': 'Bb2', 'G': 'G2', 'C': 'C3', 'Eb': 'Eb3', 'D': 'D3', 'F': 'F2', 'Gb': 'Gb2', 'Ab': 'Ab2'}


def orchestra(p):
    p.section('horns', rec('horn'), width=0.6, gain=-1, pan=-0.3, send=0.38, players=3, drift=0.013, late=0.006, eqs=[('peak', 350, -2, 1), ('peak', 1600, 2, 1)])
    p.section('trumpets', rec('tpt'), width=0.6, gain=0, pan=0.22, send=0.3, players=2, drift=0.009, eqs=[('peak', 3000, 1.5, 0.8)])
    p.section('bones', rec('tbn'), width=0.6, gain=-5, pan=0.35, send=0.3, players=2, drift=0.01)
    p.section('tuba', rec('tuba'), width=0.6, gain=-8, pan=0.2, send=0.2, eqs=[('low', 110, -1)])
    p.section('violins', rec('vln'), width=0.6, gain=-2, pan=-0.45, send=0.33, players=2, drift=0.012, eqs=[('peak', 2800, -1.5, 1), ('high', 9000, 2)])
    p.section('violas', rec('vla'), width=0.6, gain=-9, pan=0.12, send=0.3, players=1, drift=0.012)
    p.section('cellos', rec('vc'), width=0.6, gain=-6, pan=0.4, send=0.26, players=2, drift=0.011)
    p.section('basses', rec('cb'), width=0.4, gain=-5.5, pan=0.3, send=0.14, drift=0.01, eqs=[('hp', 36)])
    p.section('vnShort', rec('vlnS'), width=0.6, gain=-12, pan=-0.45, send=0.25, drift=0.007, touch=7)
    p.section('vaShort', rec('vlaS'), width=0.6, gain=-11, pan=0.1, send=0.22, drift=0.007, touch=7)
    p.section('vcShort', rec('vcS'), width=0.6, gain=-8, pan=0.4, send=0.2, drift=0.006, touch=7)
    p.section('timps', rec('timp'), width=0.6, gain=-7, pan=0.05, send=0.25, drift=0.005)
    p.section('bigdrum', rec('bd'), width=0.5, gain=-4.5, send=0.25, drift=0.004, eqs=[('low', 80, 2)])
    p.section('snare', rec('sn'), width=0.6, gain=-13, pan=-0.1, send=0.3, drift=0.004, touch=8)
    p.section('cymbals', rec('crash'), width=0.6, gain=-14, pan=0.25, send=0.25, drift=0.003, eqs=[('hp', 250)])
    p.section('swell', rec('swell'), width=0.6, gain=-15, pan=-0.2, send=0.2, drift=0, eqs=[('hp', 250)])
    p.section('bells', rec('glock'), width=0.6, gain=-15, pan=0.3, send=0.35, drift=0.006)
    p.section('claps', rec('clap'), gain=-14, width=1.3, send=0.35, drift=0.012, touch=10, players=3, eqs=[('hp', 300)])


def drive(p, bar, ch, vel, high=False):
    """the engine under the tune: short strings in sixteenths, leaning 3 + 3 + 2"""
    root, tones = CH[ch]; a, b, c = [P(x) for x in tones]; lo = P(LOW[root])
    acc = {0: 24, 6: 18, 12: 14}
    for i in range(16):
        at = bar * 4 + i / 4; v = vel + acc.get(i, 0) - (0 if i % 2 == 0 else 8)
        p.play('vcShort', (lo + 12 if lo < 48 else lo) if i in (0, 6, 12) else (a - 12 if i % 2 else c - 12), at, .22, v)
        p.play('vaShort', [c, a, b, a][i % 4], at, .22, v - 8)
        if high: p.play('vnShort', [a, b, c, b][i % 4] + 12, at, .22, v - 6)


def themeA():
    p = Piece('theme-a-stadium', 96, 20, seed=41); orchestra(p)
    form = ['Bb', 'Bb', 'Gm', 'Fsus'] + ['Bb', 'Gm', 'Cm', 'Eb', 'Bb/D', 'Eb', 'F', 'Bb'] + ['Bb', 'Gm', 'Cm', 'Eb', 'Bb/D', 'Eb', 'F', 'turn']
    for b, ch in enumerate(form):
        intro, lift = b < 4, b >= 12; k = 0 if intro else (1 if not lift else 2); at = b * 4
        parts = [(ch, 0, 4)] if ch != 'turn' else [('Gb', 0, 2), ('Ab', 2, 2)]
        drive(p, b, parts[0][0], [60 + 5 * b, 75, 88][k], high=lift) if ch != 'turn' else None
        for c, off, d in parts:
            root, tones = CH[c]; lo = P(LOW[root])
            if b or True:
                p.play('basses', lo - 12 if lo > 43 else lo, at + off, d, [70, 80, 92][k]); p.play('cellos', lo, at + off, d, [68, 75, 88][k], legato=b > 0)
            p.play('violas', tones[:2] if intro else tones, at + off, d, [54 + 4 * b, 66, 76][k], swell=(0.8, 1.05, 0.95))
            if k: p.play('horns' if lift else 'bones', [t for t in tones], at + off, d, [0, 54, 66][k], swell=(0.75, 1.05, 0.9))
            if lift: p.play('bones', [P(t) - 12 for t in tones[1:]] + [lo], at + off, d, 80, swell=(1, 0.8, 0.85)); p.play('tuba', lo, at + off, d, 84)
        # drums: the 3 + 3 + 2 of the tune, walked out on
        r = P(LOW[CH[parts[0][0]][0]]); r = r if 41 <= r <= 53 else r - 12
        for i, off in enumerate((0, 1.5, 3)):
            p.hit('bigdrum', at + off, [64 + 6 * b, 86, 100][k] - (0, 10, 16)[i])
            if not intro or b >= 2 or i == 0: p.play('timps', r if r >= 40 else r + 12, at + off, 1.2, [64 + 5 * b, 78, 92][k] - (0, 9, 6)[i])
        if intro and b >= 1 or k: [p.hit('claps', at + o, [56 + 4 * b, 64, 82][k]) for o in ((2.5,) if k < 2 else (1, 2.5, 3.5))]
        if lift:
            for o, v in ((1, 78), (3, 84), (3.5, 46), (3.75, 54)): p.hit('snare', at + o, v)
    # the call, far off, in the opening
    p.line('horns', [('F4', 1.5), ('C5', 1.5), ('Bb4', 1), ('F4', 4)], 4, vel=70, shape=(0, 4, -4))
    p.line('trumpets', [('F4', 1.5), ('C5', 1.5), ('Bb4', 3)], 10, vel=54)
    # hook: horns and violins, trumpets join half way
    p.line('horns', HOOK, 16, vel=86, tune=True); p.line('violins', HOOK, 16, vel=76); p.line('cellos', [(P(m) - 12, d, *r) for m, d, *r in HOOK], 16, vel=60)
    p.line('trumpets', HOOK[12:], 32, vel=78)
    # lift: trumpets carry it, violins an octave over, horns answer underneath
    p.line('trumpets', HOOK, 48, vel=100, tune=True); p.line('violins', HOOK, 48, vel=96, shift=12); p.line('bells', HOOK, 48, vel=70, shift=12, legato=False)
    p.line('horns', HOOK, 48, vel=82)
    p.line('cellos', [('D4', 2), ('F4', 2), ('G4', 2), ('F4', 2), ('Eb4', 2), ('G4', 2), ('Bb4', 2), ('G4', 2), ('F4', 2), ('Bb4', 2), ('Bb4', 2), ('G4', 2), ('F4', 2), ('F4', 1), ('Eb4', 1), ('Db4', 2), ('Eb4', 2)], 48, vel=84)
    for b in (4, 12): p.hit('cymbals', b * 4, 82 + b, dur=5)
    p.hit('cymbals', 32, 64, dur=4); p.hit('cymbals', 64, 74, dur=4)
    for b, v in ((3, 62), (11, 84), (19, 58)): p.hit('swell', b * 4 + 1.0, v, dur=3)
    for i in range(8): p.hit('snare', 46 + i / 4, 44 + 6 * i)
    return p, dict(rooms=(2.6, 0.026, 0.5, 5, 1.3), master=[('low', 90, -0.5), ('peak', 330, -1.5, 0.8), ('high', 8000, 2.5)])


# ================================================================ B  CAGE NIGHTS: UK street, two-step drums, sub bass, keys
RIFF = [  # sixteenth, note, length in sixteenths, touch
    [(0, 'G5', 2, 6), (3, 'Eb5', 2, 0), (6, 'F5', 3, 4), (10, 'Bb4', 2, -4), (12, 'C5', 4, 5)],
    [(4, 'Ab5', 2, 4), (7, 'G5', 2, 0), (10, 'F5', 2, -2), (12, 'Eb5', 3, 2)],
    [(0, 'G5', 2, 6), (3, 'Eb5', 2, 0), (6, 'F5', 3, 4), (10, 'Bb5', 2, 6), (12, 'G5', 4, 5)],
    [(4, 'F5', 2, 2), (7, 'G5', 2, 2), (10, 'F5', 2, -2), (12, 'D5', 4, 0)]]
KEYS_B = [('C', ['Eb4', 'G4', 'Bb4', 'D5']), ('F', ['Eb4', 'Ab4', 'C5', 'G5']), ('Ab', ['C4', 'Eb4', 'G4', 'C5']), ('G', ['Bb3', 'D4', 'F4', 'C5'])]


def themeB():
    p = Piece('theme-b-street', 132, 24, seed=52, swing=0.30); rng = p.rng
    p.section('keys', rec('ep'), gain=-5, pan=-0.1, width=1.0, send=0.22, drift=0.006, eqs=[('hp', 170), ('peak', 450, -2, 1), ('high', 6000, 3)], pump=0.25)
    p.section('stab', FM(ratio=1.0, index=2.2, idecay=0.09, d=0.16, sus=0.12, r=0.12, chorus=9), gain=-11, pan=0.25, width=1.4, send=0.35, drift=0.005, eqs=[('hp', 260)], pump=0.25)
    p.section('lead', FM(ratio=3.0, index=1.1, idecay=0.07, a=0.002, d=0.35, sus=0.35, r=0.12, sub=0.35, chorus=4), gain=0, pan=0.0, send=0.28, drift=0.005, eqs=[('hp', 220), ('peak', 2500, 2, 0.8)], pump=0.15)
    p.section('leadHigh', Supersaw(voices=3, cents=9, cutoff=2600, fenv=1.6, fd=0.07, d=0.2, sus=0.45, r=0.1), gain=-5, width=1.2, send=0.35, drift=0.006, eqs=[('hp', 400)], pump=0.2)
    p.section('strings', rec('vln'), gain=-10, pan=0.0, width=1.4, send=0.4, players=2, drift=0.012, eqs=[('hp', 300)], pump=0.3)
    p.section('sub', Sub(), gain=-5.5, send=0.0, drift=0.002, touch=2, pump=0.35)
    p.section('kick', None, gain=-3, send=0.02, drift=0, touch=3); p.section('snare', None, gain=-5, send=0.14, drift=0.0015, touch=4)
    p.section('clap', rec('clap'), gain=-9, width=1.3, send=0.2, drift=0.002, eqs=[('hp', 500)]); p.section('rim', None, gain=-17, pan=0.3, send=0.25, drift=0.002, touch=7)
    p.section('hats', rec('hhc'), gain=-14, pan=0.15, send=0.06, drift=0.002, touch=9, eqs=[('hp', 4000), ('high', 9000, 3)])
    p.section('open', rec('hho'), gain=-16, pan=0.15, send=0.08, drift=0.002, eqs=[('hp', 3500)]); p.section('shaker', rec('shake'), gain=-17, pan=-0.35, send=0.08, drift=0.004, touch=9, eqs=[('hp', 2500)])
    p.section('fx', None, gain=-16, send=0.3, drift=0)
    kk = kick(100, f0=50, punch=210, dec=0.16, click=0.3)
    body = lambda: sum_pad(noise_hit(rng, 0.055, 1500, 11000), tone(195, 0.05) * 0.5)
    rim = lambda: noise_hit(rng, 0.008, 1500, 5000) + 0
    for b in range(24):
        at = b * 4; s = lambda i: at + i / 4; i = b % 4; root, vo = KEYS_B[i]
        intro, hook1, brk, lift = b < 4, 4 <= b < 12, 12 <= b < 16, b >= 16; last = b in (3, 11, 15, 23)
        # keys: pushed chords; in the opening and the break they hold
        if intro or brk: p.play('keys', vo, at, 3.6, 78 + b % 4 * 2); p.play('keys', vo[1:], s(10), 1.2, 60)
        else:
            for q, d, v in ((0, 1.2, 74), (6, .5, 64), (10, 1.1, 70)): p.play('keys', vo, s(q), d, v)
            for q, v in ((3, 62), (9, 50), (14, 66)): p.play('stab', [P(x) + (12 if lift else 0) for x in vo[:3]], s(q), .2, v)
        # bass
        r = P({'C': 'C2', 'F': 'F1', 'Ab': 'Ab1', 'G': 'G1'}[root])
        if hook1 or lift:
            pat = [(0, 0, 2.6, 96), (4, 12, .8, 78), (7, 0, 1.6, 88), (10, 0, 2.6, 96), (14, 7 if i % 2 else 12, 1.4, 82)]
            for q, iv, d, v in pat: p.play('sub', r + iv, s(q), d / 4 * 0.95, v, slide=-5 if q == 10 else 0)
        elif brk: p.play('sub', r, at, 3.4, 70)
        elif b >= 2: p.play('sub', r, at, 3.2, 70 + 6 * (b - 2))
        # drums
        if hook1 or lift:
            for q, v in ((0, 100), (10, 94)) + (((7, 60),) if b % 2 else ()): 
                p.hit('kick', s(q), v, y=kk); p.kicks.append(p.when(s(q)))
            for q in (4, 12): p.hit('snare', s(q), 96, y=body()); p.hit('clap', s(q), 78)
            for q, v in ((3, 22), (9, 30), (15, 34)): p.hit('snare', s(q), v, y=body())
            for q in range(16): p.hit('hats', s(q), [70, 34, 88, 46][q % 4], dur=.12)
            for q in (2, 14): p.hit('open', s(q), 72, dur=.35)
            if lift: [p.hit('shaker', s(q), 80 if q % 4 == 2 else 52, dur=.2) for q in range(16)]
            for q in (6, 11): p.hit('rim', s(q), 66, y=rim())
        elif intro and b >= 1 or brk:
            for q in range(2, 16, 4): p.hit('hats', s(q), 46 + 6 * (b % 4), dur=.12)
            for q in (4, 12): p.hit('rim', s(q), 60, y=rim())
            if brk or b >= 2: [p.hit('shaker', s(q), 44 + (14 if q % 4 == 2 else 0), dur=.2) for q in range(16)]
        if last and not b == 23:
            for q, v in ((13, 60), (14, 74), (15, 88)): p.hit('snare', s(q), v, y=body())
        # tune
        if not (intro and b < 2):
            for q, m, d, v in RIFF[i]:
                if intro: p.play('keys', P(m), s(q), d / 4, 80 + v)
                else:
                    p.play('lead', m, s(q), d / 4 * .95, (70 if brk else 86) + v, tune=hook1 or lift)
                    if lift: p.play('leadHigh', P(m) + 12, s(q), d / 4 * .95, 74 + v); p.play('leadHigh', P(m), s(q), d / 4 * .95, 80 + v)
        if brk or lift: p.play('strings', [P(vo[-1]), P(vo[1]) + 12], at, 4, 58 + (b - 12) * 3 if brk else 66, legato=b > 12, swell=(0.8, 1.05, 0.95))
    p.put('fx', riser(4 * p.B, rng, vel=80), 15 * 4 * p.B); p.put('fx', riser(2 * p.B, rng, vel=45), 3.5 * 4 * p.B)
    p.section('crash', rec('crash'), gain=-17, send=0.2, drift=0, eqs=[('hp', 500)]); p.hit('crash', 16, 80, dur=4); p.hit('crash', 64, 92, dur=4)
    return p, dict(rooms=(1.1, 0.012, 0.6, 8, 0.8), master=[('low', 80, 0.5), ('peak', 300, -1.5, 0.8), ('high', 9000, 0)])


def tone(f, dec):
    n = int(dec * 6 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * (f * t + 0.6 * np.exp(-t / 0.01))) * np.exp(-t / dec) * np.minimum(1, t / 0.0005); return np.vstack([x, x])


def sum_pad(a, b):
    n = max(a.shape[1], b.shape[1]); return np.pad(a, ((0, 0), (0, n - a.shape[1]))) + np.pad(b, ((0, 0), (0, n - b.shape[1])))


# ================================================================ C  SUNDAY MORNING: strummed guitar, old upright piano, harmonica; six-eight
SUN = [('D5', 2, 3), ('B4', 1), ('E5', 2, 3), ('D5', 1), ('A4', 5), ('B4', 1), ('C5', 2), ('B4', 1), ('G4', 2), ('E4', 1), ('D4', 4), ('F#4', 1), ('A4', 1),
       ('D5', 2, 3), ('B4', 1), ('E5', 2, 3), ('D5', 1), ('G5', 5, 5), ('D5', 1), ('E5', 2), ('D5', 1), ('C5', 2), ('A4', 1), ('G4', 6)]
UP = [('G5', 2, 2), ('F#5', 1), ('B4', 3), ('C5', 2), ('E5', 1), ('G5', 3, 2), ('D5', 2), ('G5', 1), ('B5', 3, 2), ('A5', 5), ('F#5', 1),
      ('G5', 2, 2), ('F#5', 1), ('B5', 3, 4), ('E5', 2), ('G5', 1), ('C6', 3, 5), ('B5', 2), ('A5', 1), ('E5', 3), ('A5', 4, 3), ('F#5', 2)]
GT = {  # bass, then the picked strings low to high
    'G': ('G2', ['D3', 'G3', 'B3', 'D4']), 'Em': ('E2', ['E3', 'G3', 'B3', 'E4']), 'C': ('C3', ['E3', 'G3', 'C4', 'E4']), 'D': ('D2', ['D3', 'A3', 'D4', 'F#4']), 'Dsus': ('D2', ['D3', 'A3', 'D4', 'G4']),
    'G/B': ('B2', ['D3', 'G3', 'B3', 'G4']), 'Am': ('A2', ['E3', 'A3', 'C4', 'E4']), 'D7': ('D2', ['D3', 'A3', 'C4', 'F#4'])}


def themeC():
    p = Piece('theme-c-sunday', 204, 28, beats=6, seed=63)   # 204 eighths a minute = 68 slow beats
    p.section('guitar', rec('pick'), gain=-5, pan=-0.28, send=0.13, drift=0.010, touch=7, eqs=[('hp', 90), ('peak', 250, -2, 1), ('high', 7000, 2)])
    p.section('guitar2', Guitar(0.55), gain=-8, pan=0.38, send=0.16, drift=0.012, touch=7, eqs=[('hp', 80), ('peak', 220, -2, 1)])
    p.section('piano', rec('piano'), gain=0, pan=0.08, width=0.8, send=0.2, drift=0.011, touch=5, eqs=[('hp', 90), ('peak', 380, -2, 1), ('high', 5000, 3)])
    p.section('mouth', rec('harm'), gain=-3, pan=-0.12, send=0.32, drift=0.012, touch=4, late=-0.02, eqs=[('hp', 250), ('peak', 2600, -2, 1), ('high', 4500, -5), ('lp', 7500)])
    p.section('bass', rec('cbP'), gain=-6, pan=0.0, send=0.08, drift=0.009, eqs=[('hp', 38), ('peak', 900, 2, 1)])
    p.section('violins', rec('vln'), gain=-9, pan=-0.35, send=0.35, players=2, drift=0.018); p.section('violas', rec('vla'), gain=-12, pan=0.2, send=0.33, drift=0.018); p.section('cellos', rec('vc'), gain=-10, pan=0.4, send=0.3, players=1, drift=0.016)
    p.section('shaker', rec('shake'), gain=-25, pan=0.45, send=0.12, drift=0.008, touch=9, eqs=[('hp', 2000)]); p.section('tamb', rec('tamb'), gain=-19, pan=-0.4, send=0.2, drift=0.007, touch=8, eqs=[('hp', 1500)])
    p.section('drum', rec('bd'), gain=-12, send=0.12, drift=0.007); p.section('brush', None, gain=-19, pan=0.1, send=0.2, drift=0.007, touch=8); p.section('claps', rec('clap'), gain=-19, width=1.3, send=0.3, drift=0.016, players=3, touch=10, eqs=[('hp', 400)])
    p.section('bells', rec('glock'), gain=-17, pan=0.3, send=0.4, drift=0.01)
    A = ['G', 'Am', 'C', 'Dsus', 'G/B', 'C', 'D7', 'G']; Bd = ['Em', 'C', 'G/B', 'D', 'Em', 'C', 'Am', 'D7']; form = ['G', 'C', 'G', 'Dsus'] + A + Bd + A
    for b, ch in enumerate(form):
        at = b * 6; lo, st = GT[ch]; intro, v1, mid, end = b < 4, 4 <= b < 12, 12 <= b < 20, b >= 20
        k = [0, 1, 2, 3][intro * 0 + v1 * 1 + mid * 2 + end * 3]; v = (74, 66, 70, 76)[k]
        for i, s in enumerate((0, 1, 2, 3, 2, 1)):                                            # the picking hand
            m = P(st[s]) if ch != 'Dsus' or i < 3 or s != 3 else P('F#4')
            p.play('guitar', m, at + i, 2.6 if i else 5, v + (8, -6, 0, 5, -4, -2)[i])
        if k >= 1: p.play('guitar2', lo if P(lo) >= 40 else P(lo) + 12, at, 5.5, v - 4); [p.play('guitar2', P(x) + 0, at + 3 + j * .06, 2.4, v - 12) for j, x in enumerate(st[1:])]
        if intro and b >= 0: p.play('guitar2', lo if P(lo) >= 40 else P(lo) + 12, at, 5.5, 66)
        if k >= 1:
            r = P(lo) if P(lo) < 48 else P(lo) - 12; r = r if r >= 28 else r + 12
            p.play('bass', r, at, 2.8, (0, 72, 82, 90)[k]); p.play('bass', r + (7 if r + 7 < 50 else 0), at + 3, 2.4, (0, 58, 70, 80)[k])
            if k == 3 and b % 2: p.play('bass', r + 2 if ch != 'G' else r, at + 5, .9, 62)
        if k >= 2:
            tri = [P(x) for x in st[1:]]; p.play('violas', [tri[0], tri[1]], at, 6, (0, 0, 58, 66)[k], legato=b > 12, swell=(.8, 1.05, .95)); p.play('cellos', P(lo) if P(lo) >= 40 else P(lo) + 12, at, 6, (0, 0, 60, 68)[k], legato=b > 12)
            for i in range(6): p.hit('shaker', at + i, 74 if i in (0, 3) else 44, dur=.5)
            p.hit('drum', at, 70 + 6 * (k - 2)); p.hit('brush', at + 3, 80, y=noise_hit(p.rng, 0.05, 900, 9000, vel=100))
        if k == 3: p.hit('tamb', at + 3, 78); p.hit('claps', at + 3, 66); p.hit('drum', at + 5, 44)
        # left hand of the piano
        if k in (1, 3): p.play('piano', [P(st[1]), P(st[2])], at + 0, 5, 44 + 6 * (k == 3)); p.play('piano', P(st[2]) if k == 1 else [P(st[1]), P(st[2])], at + 3, 2.6, 36 + 6 * (k == 3))
        if k == 2: p.play('piano', [P(x) for x in st[1:]], at, 5.5, 50); p.play('piano', P(st[3]) + 12, at + 4, 1.8, 36)
    p.line('piano', [('D5', 2), ('B4', 1), ('E5', 3), (None, 6), ('A4', 1), ('F#4', 1), ('A4', 1), ('C5', 3)], 6, vel=68, legato=False)
    p.line('piano', SUN, 24, vel=84, tune=True)
    p.line('mouth', UP, 72, vel=78, tune=True, gap=0.12); p.line('violins', UP, 72, vel=56, shift=-12)
    p.line('piano', SUN, 120, vel=88, tune=True); p.line('piano', SUN, 120, vel=66, shift=12); p.line('mouth', SUN, 120, vel=76, gap=0.12)
    p.line('violins', [('B4', 3), ('C5', 3), ('C5', 6), ('C5', 3), ('B4', 3), ('A4', 4), ('A4', 2), ('B4', 3), ('C5', 3), ('E5', 6), ('C5', 3), ('F#4', 3), ('G4', 3), ('B4', 3)], 120, vel=66)
    p.line('bells', SUN, 120, vel=52, shift=12, legato=False)
    return p, dict(rooms=(1.5, 0.014, 0.45, 12, 0.7), master=[('low', 110, 0.5), ('peak', 300, -1.5, 0.8), ('high', 7000, 1)])


# ================================================================ D  UNDER THE LIGHTS: driving electronic, big saws, pumping
LEAD = [(0, 'E5', 3), (3, 'C#6', 3, 5), (6, 'A5', 3), (9, 'B5', 3), (12, 'F#5', 4), (16, 'A5', 3), (19, 'B5', 7, 4), (28, 'A5', 2), (30, 'B5', 2),
        (32, 'E5', 3), (35, 'C#6', 3, 5), (38, 'A5', 3), (41, 'B5', 3), (44, 'E6', 4, 7), (48, 'C#6', 3), (51, 'B5', 11, 3),
        (64, 'E5', 3), (67, 'C#6', 3, 5), (70, 'A5', 3), (73, 'B5', 3), (76, 'F#5', 4), (80, 'A5', 3), (83, 'C#6', 3), (86, 'D6', 8, 5),
        (96, 'E6', 3, 7), (99, 'C#6', 3), (102, 'A5', 3), (105, 'C#6', 3), (108, 'B5', 4), (112, 'B5', 3), (115, 'C#6', 3), (118, 'B5', 10, 3)]
PADS = [('F#', ['F#3', 'A3', 'C#4', 'E4']), ('D', ['F#3', 'A3', 'D4', 'E4']), ('A', ['E3', 'A3', 'C#4', 'E4']), ('E', ['E3', 'G#3', 'B3', 'F#4'])]


def themeD():
    p = Piece('theme-d-floodlights', 126, 24, seed=74); rng = p.rng
    p.section('pad', Supersaw(voices=7, cents=16, cutoff=1500, a=0.12, d=1, sus=0.9, r=0.4), gain=-9, width=1.2, send=0.35, drift=0, eqs=[('hp', 160)], pump=0.65)
    p.section('chords', Supersaw(voices=9, cents=19, cutoff=6500, a=0.004, d=0.6, sus=0.75, r=0.12), gain=-5, width=1.3, send=0.25, drift=0, touch=2, eqs=[('hp', 200), ('peak', 400, -2, 1)], pump=0.6)
    p.section('arp', Supersaw(voices=2, cents=7, cutoff=1100, q=1.6, fenv=2.4, fd=0.07, a=0.002, d=0.12, sus=0.15, r=0.08), gain=-11, pan=-0.2, width=1.4, send=0.3, drift=0.001, touch=6, eqs=[('hp', 250)], pump=0.45)
    p.section('lead', Supersaw(voices=5, cents=10, cutoff=4200, q=0.9, fenv=1.0, fd=0.12, a=0.003, d=0.3, sus=0.7, r=0.14), gain=0, width=0.8, send=0.32, drift=0.001, touch=2, eqs=[('hp', 300), ('peak', 2200, 1.5, 0.8)], pump=0.3)
    p.section('leadSoft', FM(ratio=2, index=0.9, idecay=0.12, d=0.6, sus=0.4, r=0.3, chorus=6), gain=-7, send=0.5, drift=0.003, touch=3, eqs=[('hp', 300)], pump=0.2)
    p.section('leadTop', FM(ratio=2, index=0.7, idecay=0.1, d=0.4, sus=0.3, r=0.2, chorus=8), gain=-10, width=1.4, send=0.45, drift=0.001, eqs=[('hp', 600)], pump=0.3)
    p.section('bass', Supersaw(voices=3, cents=6, cutoff=480, q=1.2, fenv=2.0, fd=0.09, a=0.002, d=0.25, sus=0.6, r=0.05, width=0.3), gain=-5, width=0.3, send=0.02, drift=0, touch=3, eqs=[('low', 90, 2)], pump=0.8)
    p.section('sub', Sub(drive=1.2, grit=0.0), gain=-7.5, send=0, drift=0, touch=1, pump=0.85)
    p.section('piano', rec('piano'), gain=-4, send=0.35, drift=0.004, eqs=[('hp', 200), ('high', 4000, 4)], pump=0.2)
    p.section('kick', None, gain=-3, send=0.01, drift=0, touch=1); p.section('clap', rec('clap'), gain=-9, width=1.2, send=0.22, drift=0.001, touch=3, eqs=[('hp', 400)]); p.section('snap', None, gain=-14, send=0.2, drift=0, touch=2)
    p.section('hats', rec('hhc'), gain=-16, pan=0.12, send=0.05, drift=0.001, touch=6, eqs=[('hp', 5000)]); p.section('open', rec('hho'), gain=-14, pan=-0.1, send=0.06, drift=0, touch=4, eqs=[('hp', 4000)])
    p.section('fx', None, gain=-16, send=0.25, drift=0); p.section('crash', rec('crash'), gain=-15, width=1.3, send=0.2, drift=0, eqs=[('hp', 400)])
    kk = kick(100, f0=48, punch=190, dec=0.2, click=0.35)
    for b in range(24):
        at = b * 4; s = lambda i: at + i / 4; root, vo = PADS[b % 4]; r = P({'F#': 'F#1', 'D': 'D2', 'A': 'A1', 'E': 'E1'}[root])
        intro, hook1, brk, lift = b < 4, 4 <= b < 12, 12 <= b < 16, b >= 16
        p.play('pad', vo, at, 4, 74 if intro else 72 if not brk else 82, cut=[900 + 400 * b, 1700, 900 + 700 * (b - 12), 2600][0 if intro else 1 if hook1 else 2 if brk else 3], legato=True)
        cut = 1200 + 420 * b if intro else 1500 if hook1 else 900 + 550 * (b - 12) if brk else 2400
        for i in range(16):                                                                   # the running figure
            m = [vo[0], vo[2], vo[1], vo[3], vo[2], vo[1], vo[3], vo[2]][(i * 3 + b) % 8]; p.play('arp', P(m) + 12 + (12 if i % 8 == 6 else 0), s(i), .2, 74 + (12 if i % 3 == 0 else 0) - (14 if hook1 else 0), cut=cut)
        if hook1 or lift:
            for i in (2, 3, 6, 7, 10, 11, 14, 15): p.play('bass', r + 12 * (r < 30) + (12 if i in (7, 15) else 0), s(i), .22, 88 if i % 4 == 2 else 76)
            for i in (0, 4, 8, 12): p.play('sub', r + 12 * (r < 30), s(i) + .25, .7, 86)
            p.hit('clap', at + 1, 88); p.hit('clap', at + 3, 88); [p.hit('snap', at + o, 80, y=noise_hit(rng, 0.045, 1200, 9000)) for o in (1, 3)]
            for i in range(16): p.hit('hats', s(i), (56, 34, 0, 40)[i % 4] + (14 if lift else 0), dur=.12) if i % 4 != 2 else p.hit('open', s(i), 84, dur=.4)
        if lift:
            for q, d in ((0, .7), (3, .7), (6, .95), (10, .45), (12, .95)): p.play('chords', [P(x) + 12 for x in vo], s(q), d, 84); p.play('chords', P(vo[0]), s(q), d, 80)
        if hook1 or lift or (intro and b >= 2):
            for q in range(4): p.hit('kick', at + q, 100 if not intro else 58 + 10 * (b - 2), y=kk); p.kicks.append((at + q) * p.B)
        if brk: p.play('sub', r + 12 * (r < 30), at, 3.7, 66); p.play('piano', [P(x) + 12 for x in vo[:3]] + [P(vo[0]) - 12], at, 3.8, 62)
        if b == 15: [p.hit('snap', s(i), 30 + 4.2 * i, y=noise_hit(rng, 0.04, 1000, 9000)) for i in range(16)]
        if b == 14: [p.hit('snap', at + i / 2, 24 + 2 * i, y=noise_hit(rng, 0.04, 1000, 9000)) for i in range(8)]
    def tune(name, off, notes, vel, shift=0, mark=False):
        for x in notes: p.play(name, P(x[1]) + shift, off * 4 + x[0] / 4, x[2] / 4 * .94, vel + (x[3] if len(x) > 3 else 0), tune=mark)
    tune('leadSoft', 2, [n for n in LEAD if n[0] < 32], 74)
    tune('lead', 4, LEAD, 84, mark=True); tune('leadSoft', 4, LEAD, 66)
    tune('piano', 12, [n for n in LEAD if n[0] < 64], 78, mark=True); tune('leadSoft', 12, [n for n in LEAD if n[0] < 64], 56, -12)
    tune('lead', 16, LEAD, 96, mark=True); tune('lead', 16, LEAD, 80, -12); tune('leadTop', 16, LEAD, 84, 12)
    p.put('fx', riser(8 * p.B, rng, vel=100), 14 * 4 * p.B); p.put('fx', riser(4 * p.B, rng, vel=60), 3 * 4 * p.B); p.put('fx', riser(3 * p.B, rng, vel=35), 23.25 * 4 * p.B)
    p.hit('crash', 16, 86, dur=4); p.hit('crash', 64, 100, dur=5); p.hit('crash', 32, 60, dur=3); p.hit('crash', 80, 78, dur=4)
    return p, dict(rooms=(1.7, 0.02, 0.6, 21, 1.0), master=[('low', 70, 0.5), ('peak', 320, -1.5, 0.8), ('high', 9000, 1)])


# ================================================================ A2  THE WALK OUT, twice: a new career's menu (one old piano), then Golden Ball night
def themeA2():
    p = Piece('theme-a2-small-then-huge', 84, 14, loop=False, tail=5.5, seed=99); orchestra(p)
    p.section('piano', rec('piano'), gain=-4, width=0.6, send=0.3, drift=0.014, touch=4, eqs=[('hp', 80), ('peak', 380, -2, 1), ('high', 5000, 2)])
    p.section('organ', rec('organ'), gain=-8, width=1.3, send=0.45, drift=0.01, eqs=[('hp', 120)]); p.section('pedal', rec('organP'), gain=-8, send=0.25, drift=0.01)
    p.section('rolls', rec('timpR'), gain=-14, send=0.3, drift=0); p.section('snRoll', rec('snR'), gain=-18, send=0.3, drift=0)
    # small: the first two climbs, alone, a little slow to speak
    p.line('piano', HOOK[:12], 0, vel=62, tune=True, shape=(0, 4, 2, -2))
    for b, (lo, mid) in enumerate([('Bb2', ['F3', 'D4']), ('G2', ['D3', 'Bb3']), ('C3', ['G3', 'Eb4']), ('Eb3', ['Bb3'])]):
        p.play('piano', lo, b * 4, 3.9, 46); p.play('piano', mid[0], b * 4 + 1, 2.8, 36); [p.play('piano', m, b * 4 + 2, 1.9, 34) for m in mid[1:]]
    p.line('bells', HOOK[6:12], 8, vel=40, shift=12, legato=False)
    p.play('violas', ['C4', 'Eb4'], 8, 4, 34, swell=(.2, .8, 1)); p.play('violas', ['Bb3', 'Eb4'], 12, 4, 44, legato=True); p.play('cellos', 'Eb3', 12, 4, 46, swell=(.3, .8, 1))
    # one bar of lift-off into a key a whole tone up
    for m, v in ((['D4', 'G4'], 58), (['B3'], 54)): p.play('violas', m, 16, 4, v, swell=(.4, .7, 1.3))
    p.play('basses', 'G1', 16, 4, 74, swell=(.5, .8, 1.3)); p.play('cellos', 'G2', 16, 4, 74, swell=(.5, .8, 1.3)); p.play('horns', ['D4', 'F4'], 16, 4, 66, swell=(.3, .7, 1.3))
    p.play('violins', ['G4', 'B4'], 16, 4, 62, swell=(.3, .7, 1.4)); p.hit('swell', 17.3, 100, dur=2.7); p.hit('rolls', 16, 74, dur=4); p.hit('snRoll', 18, 70, dur=2)
    # huge: everyone, whole tone higher
    up = 2; form = ['Bb', 'Gm', 'Cm', 'Eb', 'Bb/D', 'Eb', 'F', 'Bb', 'end']
    for i, ch in enumerate(form):
        at = 20 + i * 4; root, tones = CH['Bb' if ch == 'end' else ch]; lo = P(LOW[root]) + up; t = [P(x) + up for x in tones]; d = 4 if ch != 'end' else 4.5
        if ch != 'end': driveUp(p, at, lo, t, 90)
        p.play('basses', lo - 12 if lo > 43 else lo, at, d, 96); p.play('cellos', lo, at, d, 90); p.play('tuba', lo, at, d, 88); p.play('pedal', lo - 12 if lo - 12 >= 29 else lo, at, d, 86)
        p.play('bones', [x - 12 for x in t[1:]] + [lo], at, d, 86, swell=(1.1, .85, .9)); p.play('violas', t, at, d, 80); p.play('organ', t + [t[0] + 12], at, d, 80, legato=i > 0)
        r = lo if 41 <= lo <= 53 else lo - 12; r = r if r >= 40 else r + 12
        for j, o in enumerate((0, 1.5, 3) if ch != 'end' else (0,)): p.hit('bigdrum', at + o, 108 - 8 * j); p.play('timps', r, at + o, 1.2, 100 - 6 * j)
        if ch != 'end':
            for o, v in ((1, 84), (2.5, 50), (2.75, 56), (3, 90), (3.5, 60), (3.75, 68)): p.hit('snare', at + o, v)
    H = HOOK[:-1] + [('Bb4', 1.5), ('C5', 1.5), ('D5', 1)]
    p.line('trumpets', H, 20, vel=104, shift=up, tune=True); p.line('violins', H, 20, vel=100, shift=up + 12); p.line('horns', H, 20, vel=92, shift=up); p.line('bells', H, 20, vel=84, shift=up + 12, legato=False)
    p.line('cellos', [('D4', 2), ('F4', 2), ('G4', 2), ('F4', 2), ('Eb4', 2), ('G4', 2), ('Bb4', 2), ('G4', 2), ('F4', 2), ('Bb4', 2), ('Bb4', 2), ('G4', 2), ('F4', 2), ('F4', 1), ('Eb4', 1), ('D4', 2), ('F4', 2)], 20, vel=86, shift=up)
    p.play('trumpets', ['E5', 'G5'], 52, 4.5, 104); p.play('violins', ['C6', 'E6'], 52, 4.5, 100); p.play('horns', ['G4', 'C5'], 52, 4.5, 92)
    for b, v in ((20, 108), (36, 90), (52, 112)): p.hit('cymbals', b, v, dur=5)
    p.hit('swell', 49.3, 92, dur=2.7)
    return p, dict(rooms=(3.0, 0.03, 0.5, 5, 1.5), master=[('low', 90, -0.5), ('peak', 330, -1.5, 0.8), ('high', 8000, 2.5)])


def driveUp(p, at, lo, t, vel):
    for i in range(16):
        v = vel + {0: 20, 6: 16, 12: 12}.get(i, 0) - (0 if i % 2 == 0 else 8)
        p.play('vcShort', (lo + 12 if lo < 48 else lo) if i in (0, 6, 12) else t[2 if i % 2 == 0 else 0] - 12, at + i / 4, .22, v); p.play('vaShort', [t[2], t[0], t[1], t[0]][i % 4], at + i / 4, .22, v - 6); p.play('vnShort', [t[0], t[1], t[2], t[1]][i % 4] + 12, at + i / 4, .22, v - 6)


ALL = {'A': themeA, 'B': themeB, 'C': themeC, 'D': themeD, 'A2': themeA2}
if __name__ == '__main__':
    for k in sys.argv[1:] or list(ALL):
        p, m = ALL[k](); p.save(p.mix(**m))
