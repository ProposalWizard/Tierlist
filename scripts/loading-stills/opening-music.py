#!/usr/bin/env python3
"""
THE OPENING'S MUSIC (card B1; Harry, 30 Dec 2026: "music needs changing for the opening"). Three pieces, each written
for Knowitball and for this picture; which one plays is OPENING_MUSIC in lib/star/loading/introSound.ts:

    choir   a slow build: a choir and strings swell out of the dark, open as the title lands, climb three chords, home
    drums   the terrace: big drums, claps and a crowd singing "oh" in one voice, 132 beats a minute, a last stamp
    piano   four quiet notes on a grand piano, alone; it opens out as the title lands on the golden ball, strings under it

The first one (28 Dec 2026, intro-sound.py) is kept: intro-sound-<opening>.mp3.

    VSCO_DIR=... VCSL_DIR=... python3 scripts/loading-stills/opening-music.py [choir|drums|piano ...] [icon|lift|roar ...]

Writes public/star/loading/intro-music-<piece>-<opening>.mp3 and prints what it measured. Played by the kit of
tools/game-music (its README says how to fetch the two free, CC0 orchestra libraries), a choir written below (no
recordings of singers), and crowd recordings already in public/sfx.

Times are the picture's own, from the lights coming up (as intro-sound.py): the glint at 1.0-1.3 s, the title lands at
HIT, the piece has died away by END, and after it, apart, the soft flash of the last beat (INTRO_SOUND.flash).
"""
import importlib.util, os, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parents[2]
os.environ.setdefault('CUES_OUT', tempfile.gettempdir() + '/opening-music')
sys.path.insert(0, str(ROOT / 'tools/game-music'))
from themekit import P, Piece, Rec, SR, VCSL, VSCO, FM, Sub, Supersaw, _svf, env, eq, hz, limit, pl, resample_poly  # noqa: E402
_s = importlib.util.spec_from_file_location('first', ROOT / 'scripts/loading-stills/intro-sound.py')
first = importlib.util.module_from_spec(_s); _s.loader.exec_module(first)   # its crowd, floodlights, cannons and flash

HIT, END, FLASH, TOTAL, LOUD = 1.38, 9.2, 9.4, 11.0, -17.0
SK = 'Membranophones/Struck Membranophones/'


# ---------------------------------------------------------------- a choir, from nothing: many slightly different voices
#          (formant Hz, level dB, width Hz) of each vowel, for low and high voices
VOWEL = {'oo': ([(340, 0, 60), (640, -14, 80), (2500, -30, 120), (2900, -32, 130)], [(370, 0, 70), (760, -13, 90), (2750, -34, 140), (3700, -38, 160)]),
         'ah': ([(640, 0, 90), (1080, -5, 100), (2550, -13, 140), (2900, -15, 150)], [(800, 0, 100), (1200, -5, 110), (2850, -17, 150), (3800, -21, 180)]),
         'oh': ([(430, 0, 80), (820, -7, 95), (2500, -17, 140), (2900, -19, 150)], [(480, 0, 90), (920, -8, 100), (2800, -21, 150), (3700, -26, 170)])}


class Choir:
    """voices people on each note. vowel may be a pair: it opens from the first to the second. gang: a crowd, not a choir."""
    def __init__(s, voices=7, vowel=('ah', 'ah'), a=0.25, r=0.5, gang=False): s.voices, s.vowel, s.a, s.r, s.gang = voices, vowel, a, r, gang

    def note(s, midi, dur, vel, rng, cents=0.0, legato=False, swell=None, vowel=None, opens=1.0):
        n = int((dur + s.r * 1.5) * SR); t = np.arange(n) / SR; out = np.zeros((2, n)); v0, v1 = vowel or s.vowel; hi = 1 if midi >= 62 else 0
        for k in range(s.voices):
            late = rng.uniform(0, 0.045 if s.gang else 0.03); off = rng.normal(0, 17 if s.gang else 7) + cents
            # nobody holds a note dead still: a slow wander, and a vibrato that comes in after the start
            wander = np.interp(t, np.linspace(0, n / SR, 12), rng.normal(0, 9 if s.gang else 4, 12))
            vib = np.sin(2 * np.pi * rng.uniform(4.8, 5.9) * t + rng.uniform(0, 6)) * (6 if s.gang else 17) * np.clip((t - 0.25) / 0.6, 0, 1)
            scoop = (-130 if s.gang else -35) * np.exp(-t / 0.05)
            f = hz(midi + (off + wander + vib + scoop) / 100); d = f / SR; ph = (np.cumsum(d) + rng.random()) % 1.0
            x = 2 * ph - 1; m = ph < d; u = ph[m] / d[m]; x[m] -= u + u - u * u - 1; m = ph > 1 - d; u = (ph[m] - 1) / d[m]; x[m] -= u * u + u + u + 1
            x = _svf(x, np.full(n, 2600.0 if s.gang else 1700.0), 0.6, 0) + rng.standard_normal(n) * (0.05 if s.gang else 0.03)     # a throat is softer than a saw; and breath
            y = 0; size = rng.uniform(0.95, 1.06); mix = np.clip(t / (dur * opens), 0, 1)
            for (f0, g0, w0), (f1, g1, w1) in zip(VOWEL[v0][hi], VOWEL[v1][hi]):
                fc = (f0 + (f1 - f0) * mix) * size; y = y + _svf(x, fc, (f0 + f1) / (w0 + w1), 2) * (w0 + w1) / (f0 + f1) * 10 ** ((g0 + (g1 - g0) * mix) / 20)
            y = y + 0.12 * _svf(x, np.full(n, 420.0), 0.7, 0)
            e = env(n, s.a * rng.uniform(0.8, 1.2), 1, 0.92, s.r, dur); i = int(late * SR); y = np.pad(y * e, (i, 0))[:n]
            p = 0 if s.voices == 1 else (2 * k / (s.voices - 1) - 1) * 0.9; out[0] += y * np.sqrt((1 - p) / 2); out[1] += y * np.sqrt((1 + p) / 2)
        if swell: out *= np.interp(np.arange(n), np.linspace(0, n, len(swell)), swell)
        return out * 0.5 / np.sqrt(s.voices) * (vel / 100) ** 1.4


# ---------------------------------------------------------------- the players
_made = {}
def rec(key):
    if key not in _made:
        lib, pat, kw = {
            'vln': (VSCO, 'Strings/Violin Section/susVib/*.wav', dict(named=True, off=12, release=0.5)),
            'vla': (VSCO, 'Strings/Viola Section/susvib/*.wav', dict(named=True, off=12, release=0.5)),
            'vc': (VSCO, 'Strings/Cello Section/susvib/*.wav', dict(named=True, off=12, release=0.5)),
            'cb': (VSCO, 'Strings/Solo Contrabass/SusVib/*.wav', dict(named=True, off=12, release=0.4)),
            'timp': (VSCO, 'Percussion/Timpani/Timpani*_Hit*.wav', dict(known=dict(Timpani1=41.6, Timpani2=46.8, Timpani3=49.5, Timpani4=52.4, Timpani5=54.6), release=1.4, sustain=False)),
            'roll': (VSCO, 'Percussion/Timpani/Rolls/Timpani2*.wav', dict(release=0.3, pitched=False)),
            'swell': (VSCO, 'Percussion/susCymb1-cresc-Short*.wav', dict(release=0.2, pitched=False, sustain=False)),
            'crash': (VSCO, 'Percussion/cymbal-crash1_*.wav', dict(release=2.5, pitched=False, sustain=False)),
            'big': (VSCO, 'Percussion/BDrumNewhit*.wav', dict(release=0.9, pitched=False, sustain=False)),
            'big2': (VCSL, SK + 'Bass Drum 2/bassdrum_hit_*.wav', dict(release=0.9, pitched=False, sustain=False)),
            'tom': (VCSL, SK + 'Tom 1/Mallet/TomH_HitM*.wav', dict(release=0.5, pitched=False, sustain=False)),
            'rope': (VCSL, SK + 'Snare Drum, Rope Tension/Low/RopeSnare_low_sn*.wav', dict(release=0.3, pitched=False, sustain=False)),
            'claps': (VCSL, 'Idiophones/Struck Idiophones/Claps/*Clap_*.wav', dict(release=0.3, pitched=False, sustain=False)),
            'glock': (VCSL, 'Idiophones/Struck Idiophones/Glockenspiel/*.wav', dict(release=1.5, named=True, off=12, sustain=False)),
            'grand': (VCSL, 'Chordophones/Zithers/Grand Piano, Steinway B/Sus/*.wav', dict(release=0.9, named=True, off=0, sustain=False)),
        }[key]
        _made[key] = Rec(lib, pat, **kw)
    return _made[key]


def scene(p, opening, crowd, cheer, small=False):
    """What the picture itself sounds like, the same in all three pieces: the ground filling up out of the dark, the crowd
    as the title lands, and the opening's own things (the lift's cannons, the roar's floodlights and cameras)."""
    T = lambda s: s / p.B
    n = int(END * SR); t = np.arange(n) / SR
    c = first.recording('match-crowd' if opening == 'roar' else 'story-crowd-big'); c = np.hstack([c] * int(np.ceil(n / c.shape[1])))[:, :n]
    c = np.vstack([first.band(x, 140, 1500) for x in c]) * np.interp(t, [0, 1.3, 1.6, 4.5, 7.5, END], [0.08, 0.8, 1, 0.6, 0.4, 0])
    p.section('ground', None, gain=crowd, send=0.15, drift=0, touch=0); p.hit('ground', 0, 100, y=c)
    h = first.recording('crowd-cheer-small' if small or opening == 'icon' else 'crowd-cheer-stadium'); u = np.arange(h.shape[1]) / SR
    p.section('cheer', None, gain=cheer, send=0.25, drift=0, touch=0, eqs=[('lp', 2600)] if small else []); p.hit('cheer', T(HIT - 0.05), 100, y=h * np.interp(u, [0, 0.15, 0.8, 3.6], [0, 1, 0.8, 0]))
    two = lambda x, pan=0.0: np.vstack([x * (1 - pan), x * (1 + pan)])
    if opening == 'lift':
        p.section('cannons', None, gain=-15 if small else -9, send=0.3, drift=0, touch=0)
        for at, pan in ((0, -0.7), (0.05, 0.7)): p.hit('cannons', T(HIT + at), 100, y=two(first.band(first.rng.standard_normal(int(0.4 * SR)), 200, 4200) * np.exp(-np.arange(int(0.4 * SR)) / SR * 16) * 0.4, pan))
    if opening == 'roar':
        p.section('lamps', None, gain=-10 if small else -6, send=0.4, drift=0, touch=0); p.section('air', None, gain=-16, send=0.3, drift=0, touch=0); p.section('cameras', None, gain=-15, send=0.4, drift=0, touch=0)
        for at, v in ((0.34, 0.8), (0.60, 0.9), (0.86, 1.0)): p.hit('lamps', T(at), 100, y=two(first.clunk(v)))
        p.hit('air', T(0.5), 100, y=two(first.whoosh(0.95, 0.88, 200, 3800), 0.3)); p.hit('cameras', T(HIT + 0.05), 100, y=first.recording('cut-camera-shutters'))


# ================================================================ 1  THE CHOIR
def choir(opening):
    """D, G over B, A (held back, then let go), D: one breath a chord, each higher than the last."""
    p = Piece('opening-choir', 60, 2, loop=False, tail=5.0, seed=301); H = HIT
    p.section('top', Choir(9, a=0.16, r=0.7), gain=0, width=1.0, send=0.5, drift=0.003, touch=2, eqs=[('hp', 250), ('peak', 2800, 3, 0.8)])
    p.section('sop', Choir(8, a=0.22, r=0.7), gain=-6, width=1.1, send=0.55, drift=0.004, touch=2, eqs=[('hp', 200)])
    p.section('men', Choir(8, a=0.22, r=0.7), gain=-4, width=1.1, send=0.55, drift=0.004, touch=2, eqs=[('hp', 90), ('peak', 350, -2, 0.8)])
    p.section('violins', rec('vln'), gain=-4, width=1.1, send=0.45, drift=0.006, eqs=[('hp', 180), ('high', 6000, -2)]); p.section('violas', rec('vla'), gain=-8, send=0.45, drift=0.006, eqs=[('hp', 110)])
    p.section('cellos', rec('vc'), gain=-6, send=0.4, drift=0.006, eqs=[('hp', 50)]); p.section('basses', rec('cb'), gain=-8, send=0.3, drift=0.006, eqs=[('hp', 35)])
    p.section('timps', rec('timp'), gain=0, send=0.4, drift=0, touch=0); p.section('roll', rec('roll'), gain=-15, send=0.4, drift=0, touch=0)
    p.section('cym', rec('swell'), gain=-17, send=0.3, drift=0, touch=0, eqs=[('hp', 300)]); p.section('big', rec('big'), gain=-1, send=0.35, drift=0, touch=0)
    scene(p, opening, -17, -13)
    # out of the dark, mouths nearly closed
    for m, v in (('D3', 74), ('A3', 66), ('D4', 60)): p.play('men' if P(m) < 62 else 'sop', m, 0.05, H - 0.1, v, vowel=('oo', 'ah'), swell=(0.05, 0.25, 0.6, 1, 0.8))
    p.play('cellos', ['D2', 'A2'], 0.05, H - 0.05, 78, swell=(0.05, 0.3, 0.7, 1.1)); p.play('basses', 'D2', 0.05, H - 0.05, 80, swell=(0.05, 0.3, 0.7, 1.1)); p.play('violas', ['F#3', 'A3'], 0.4, H - 0.4, 60, swell=(0.05, 0.4, 1.1))
    p.hit('roll', 0.35, 90, y=rec('roll').note(60, H - 0.4, 92, p.rng, swell=(0, 0.2, 0.6, 1.2))); w = rec('swell').note(60, 3.2, 90, p.rng); k = int(np.argmax(np.convolve(np.abs(w).max(0), np.ones(2000) / 2000, 'same')))
    p.put('cym', w, H - k / SR)
    #          at   how long   low   men                  women                  the top line
    for at, d, lo, men, wom, vel in ((0.0, 2.0, 'D2', ['D3', 'A3'], ['F#4'], 88), (2.0, 1.5, 'B1', ['B2', 'G3'], ['D4', 'G4'], 90), (3.5, 0.75, 'A1', ['A2', 'E3', 'A3'], ['E4', 'A4'], 94), (4.25, 0.8, 'A1', ['A2', 'E3', 'A3'], ['E4', 'A4'], 96), (5.05, 2.3, 'D2', ['D3', 'A3'], ['F#4', 'A4'], 100)):
        sw = (0.8, 1, 0.92, 0.95) if d < 2.2 else (0.9, 1.05, 0.8, 0.45, 0.2)
        p.play('men', men, H + at, d, vel, swell=sw, legato=at > 0); p.play('sop', wom, H + at, d, vel - 12, swell=sw)
        p.play('cellos', [lo.replace('1', '2') if lo[-1] == '1' else 'D3', P(lo) if P(lo) > 35 else P(lo) + 12], H + at, d, vel - 6, swell=sw, legato=at > 0); p.play('basses', P(lo) if P(lo) >= 28 else P(lo) + 12, H + at, d, vel - 4, swell=sw, legato=at > 0)
        p.play('violas', [P(x) for x in wom], H + at, d, vel - 14, swell=sw, legato=at > 0)
    for at, m, d, v in ((0, 'A4', 1.25, 92), (1.25, 'B4', 0.75, 88), (2.0, 'D5', 1.5, 95), (3.5, 'D5', 0.75, 97), (4.25, 'C#5', 0.8, 96), (5.05, 'D5', 2.3, 100)):
        sw = (0.9, 1.05, 0.8, 0.45, 0.2) if at > 5 else (0.88, 1.05, 0.95); p.play('top', m, H + at, d, v, tune=True, swell=sw); p.play('violins', P(m) + 12, H + at, d, v - 8, swell=sw, legato=at > 0); p.play('violins', m, H + at, d, v - 6, swell=sw, legato=at > 0)
    p.play('sop', 'F#5', H + 5.05, 2.3, 74, swell=(0.5, 1, 0.8, 0.4, 0.15))
    p.play('timps', 'D2', H, 2, 112); p.hit('big', H, 104, dur=2); p.play('timps', 'A2', H + 3.5, 1, 78); p.play('timps', 'D2', H + 5.05, 2, 100); p.hit('big', H + 5.05, 92, dur=2)
    return p, dict(width=0.75, rooms=(3.2, 0.03, 0.5, 5, 1.6), master=[('peak', 330, -2, 0.8), ('high', 3500, 3)])


# ================================================================ 2  THE TERRACE
def drums(opening):
    """Drums first, everything else is a crowd. D minor, no chords at all: a low line, one tune, everybody on it."""
    p = Piece('opening-drums', 132, 4, loop=False, tail=5.0, seed=302); H = HIT / p.B; s = lambda i: H + i / 4
    p.section('gang', Choir(11, vowel=('oh', 'oh'), a=0.03, r=0.16, gang=True), gain=0, width=1.2, send=0.2, drift=0.004, touch=3, eqs=[('hp', 130), ('peak', 1500, 3, 0.8)])
    p.section('gang8', Choir(7, vowel=('oh', 'oh'), a=0.03, r=0.16, gang=True), gain=-7, width=1.3, send=0.25, drift=0.006, touch=3, eqs=[('hp', 250)])
    p.section('big', rec('big'), gain=-4, send=0.14, drift=0, touch=2); p.section('big2', rec('big2'), gain=-7, send=0.14, drift=0, touch=2)
    p.section('toms', rec('tom'), gain=-6, pan=-0.15, width=1.2, send=0.16, drift=0.002, touch=4); p.section('rope', rec('rope'), gain=-8, pan=0.12, send=0.14, drift=0.002, touch=4)
    p.section('claps', rec('claps'), gain=-6, width=1.4, send=0.2, drift=0.007, touch=8, eqs=[('hp', 350)]); p.section('low', Supersaw(voices=3, cents=7, cutoff=620, q=1.1, fenv=2.2, fd=0.08, a=0.003, d=0.25, sus=0.6, r=0.06, width=0.4), gain=-8, width=0.4, send=0.04, drift=0, touch=3, cp=dict(thr=-20, ratio=3))
    p.section('sub', Sub(drive=1.6, grit=0.1, r=0.06), gain=-9, send=0, drift=0, touch=1); p.section('crash', rec('crash'), gain=-16, width=1.3, send=0.2, drift=0, touch=0, eqs=[('hp', 400)])
    scene(p, opening, -15, -9)
    crowdclap = lambda b, v: [p.hit('claps', b, v - 6 * k) for k in range(4)]
    # in the dark: two stamps, then the drums run at it
    p.hit('big', H - 3, 64, dur=2); p.hit('big', H - 2, 78, dur=2); crowdclap(H - 2, 50); crowdclap(H - 1, 74); p.hit('big', H - 1, 92, dur=1)
    for i in range(-7, 0): p.hit('toms', s(i), 58 + 6 * (i + 7), dur=.5); p.hit('rope', s(i), 40 + 8 * (i + 7), dur=.4) if i > -5 else None
    p.play('gang', 'C4', H - 0.5, 0.45, 82)
    LOW = [('D2', 0), ('D2', 1.5), ('D2', 2), ('C2', 3.5), ('F2', 4), ('F2', 5.5), ('C2', 6), ('C2', 7.5), ('F2', 8), ('F2', 9.5), ('G2', 10), ('A2', 11), ('A2', 11.5)]
    for m, b in LOW: d = .42 if b % 1 else .85; p.play('low', [m, P(m) + 12], H + b, d, 92); p.play('sub', m, H + b, d, 90)
    for bar in range(3):
        at = H + bar * 4
        for o, v in ((0, 118), (1.5, 88), (2, 108), (3.5, 82)): p.hit('big', at + o, v, dur=2); p.hit('big2', at + o, v - 6, dur=2)
        for i in range(16):
            v = (92, 46, 60, 84, 50, 44, 88, 48, 90, 46, 62, 84, 54, 64, 76, 88)[i]; p.hit('toms', at + i / 4, v + 4 * bar, dur=.5)
            if i in (4, 12): p.hit('rope', at + i / 4, 112, dur=.6)
            elif i in (7, 10, 14, 15): p.hit('rope', at + i / 4, 54 + 8 * bar, dur=.3)
        for o in ((1, 3, 3.5) if bar < 2 else (0, 1, 2, 2.5, 3, 3.5)): crowdclap(at + o, 96)
    TUNE = [('A3', 0, .9), ('A3', 1, .42), ('G3', 1.5, .42), ('A3', 2, 1.6), ('D4', 4, .9), ('C4', 5, .42), ('A3', 5.5, .42), ('G3', 6, 1.6), ('A3', 8, .9), ('C4', 9, .9), ('D4', 10, .9), ('E4', 11, .85)]
    for m, b, d in TUNE: p.play('gang', m, H + b, d, 96, tune=True); p.play('gang8', P(m) + 12 if P(m) < 60 else m, H + b, d, 84); p.play('gang8', P(m) - 12, H + b, d, 84)
    # the last stamp: everyone, and the crowd goes up
    e = H + 12; p.play('gang', 'D4', e, 1.9, 104, tune=True, swell=(1, 1, .8, .5)); p.play('gang8', ['D3', 'A3', 'D5'], e, 1.9, 92, swell=(1, 1, .8, .5)); p.hit('big', e, 124, dur=5); p.hit('big2', e, 120, dur=5); p.hit('toms', e, 110, dur=2); p.hit('rope', e, 116, dur=1); crowdclap(e, 108); p.hit('crash', e, 104, dur=5); p.hit('crash', H, 92, dur=4)
    p.play('low', ['D2', 'D3'], e, 2.2, 96, swell=(1, .7, .2)); p.play('sub', 'D2', e, 1.6, 92, swell=(1, .7, .2))
    g = first.recording('crowd-cheer-stadium'); u = np.arange(g.shape[1]) / SR; p.hit('cheer', e, 100, y=g * np.interp(u, [0, .2, 1.2, 2.4], [0, 1, .9, 0]))
    return p, dict(rooms=(1.1, 0.02, 0.5, 7, 1.4), master=[('low', 80, 1), ('peak', 380, -2, 0.8), ('high', 6000, 2)])


# ================================================================ 3  THE PIANO
def piano(opening):
    """One player, near the strings of the thing. Everything before the title is one hand."""
    p = Piece('opening-piano', 60, 2, loop=False, tail=5.0, seed=303); H = HIT
    p.section('hand', rec('grand'), gain=0, width=0.8, send=0.32, drift=0.006, touch=2, eqs=[('hp', 45), ('peak', 320, -2, 0.9), ('high', 5000, 1.5)]); p.section('left', rec('grand'), gain=-5, width=0.8, send=0.28, drift=0.006, touch=2, eqs=[('hp', 35), ('peak', 250, -2, 0.9)])
    p.section('violins', rec('vln'), gain=-11, width=1.2, send=0.6, drift=0.01, eqs=[('hp', 200), ('high', 4500, -4)]); p.section('violas', rec('vla'), gain=-13, width=1.1, send=0.6, drift=0.01, eqs=[('hp', 120), ('high', 4500, -4)]); p.section('cellos', rec('vc'), gain=-11, send=0.5, drift=0.01, eqs=[('hp', 50)])
    p.section('glock', rec('glock'), gain=-20, send=0.7, drift=0.003, touch=2); p.section('deep', rec('big'), gain=-16, send=0.4, drift=0, touch=0, eqs=[('lp', 400)])
    scene(p, opening, -19, -17, small=True)
    for at, m, v in ((0.05, 'A3', 44), (0.42, 'D4', 48), (0.75, 'E4', 53), (1.07, 'A4', 60)): p.play('hand', m, at, 3.0 - at, v, tune=True)
    p.play('glock', 'F#6', 1.02, 2, 46)
    # it opens: the bottom of the piano, and the tune at the top
    p.hit('deep', H, 60, dur=3); p.play('left', ['D1', 'D2'], H, 1.8, 84); p.play('hand', ['A4', 'D5'], H, 1.6, 74); p.play('glock', 'D7', H + 0.02, 2, 50)
    RH = [('F#5', 0, 1.0, 92), ('E5', .84, .5, 74), ('D5', 1.26, .5, 72), ('A5', 1.68, 1.4, 90), ('G5', 2.94, .5, 76), ('F#5', 3.36, .95, 82), ('E5', 4.24, .9, 78), ('A4', 4.72, .7, 62), ('D5', 5.62, 2.6, 80)]
    for m, at, d, v in RH: p.play('hand', m, H + at, d + .25, v, tune=True)
    for m, at, v in (('D4', 1.68, 60), ('B4', 1.68, 56), ('A4', 3.36, 56), ('D4', 3.36, 52), ('C#5', 4.24, 52), ('F#4', 5.62, 60), ('A4', 5.62, 60), ('A5', 6.02, 52), ('D6', 6.42, 46)): p.play('hand', m, H + at, 2.0, v)
    #  the left hand walks: D, G, D over F#, A, home, a little slower each time
    for notes, at, step in ((['A2', 'D3', 'A3'], .42, .42), (['G1', 'D3', 'G3', 'B3'], 1.68, .42), (['F#2', 'D3', 'A3'], 3.36, .43), (['A1', 'E3', 'A3'], 4.24, .46), (['D2', 'A2', 'D3', 'F#3'], 5.62, .2)):
        for k, m in enumerate(notes): p.play('left', m, H + at + k * step, 1.9 if at < 5 else 2.6, 74 - 6 * k)
    # the strings come in under it, so you only notice them once they are there
    for lo, mid, top, at, d, sw in (('D3', ['A3', 'D4'], 'F#4', 0, 1.7, (0, .35, .8, 1)), ('G2', ['B3', 'D4'], 'G4', 1.68, 1.7, (.8, 1, 1)), ('F#2', ['A3', 'D4'], 'A4', 3.36, .9, (1, 1)), ('A2', ['A3', 'E4'], 'C#5', 4.24, 1.1, (1, 1.1, .9)), ('D2', ['A3', 'F#4'], 'D5', 5.62, 1.9, (.9, .8, .4, .1))):
        p.play('cellos', lo, H + at, d, 74, swell=sw, legato=at > 0); p.play('violas', mid, H + at, d, 66, swell=sw, legato=at > 0); p.play('violins', [top, P(top) + 12] if at > 1 else top, H + at, d, 66, swell=sw, legato=at > 0)
    return p, dict(width=0.75, rooms=(2.4, 0.025, 0.45, 9, 1.2), master=[('high', 3500, 2.5)])


# ---------------------------------------------------------------- out
def flash(piece):
    """The last beat's soft flash. It can come at any moment of the piece, so it has no beat and only notes that fit."""
    m = first.Mix(); m.add(first.whoosh(0.9, 0.28, 260, 5200), 0, 0.5 if piece == 'piano' else 0.8, room=0.4); m.add(first.shimmer([86, 93, 98, 105] if piece == 'drums' else [86, 90, 93, 98], 0.16, 0.8), 0.1, 0.6 if piece == 'piano' else 0.9, room=0.5)
    n = int((TOTAL - FLASH) * SR); w = np.vstack([first.reverb(m.wet[0], 1.0, 1.0), first.reverb(m.wet[1], 1.0, 1.07)]); x = (m.dry + w * 0.9)[:, :n]
    x *= np.interp(np.arange(n) / SR, [0, 0.004, TOTAL - FLASH - 0.35, TOTAL - FLASH], [0, 1, 1, 0]); return x * (0.16 if piece == 'piano' else 0.22) / np.abs(x).max()


def peak(x): return 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=1)).max())


if __name__ == '__main__':
    ask = sys.argv[1:]; meter = pl.Meter(SR)
    for name, make in (('choir', choir), ('drums', drums), ('piano', piano)):
        if any(a in ('choir', 'drums', 'piano') for a in ask) and name not in ask: continue
        for opening in ('icon', 'lift', 'roar'):
            if any(a in ('icon', 'lift', 'roar') for a in ask) and opening not in ask: continue
            p, how = make(opening); p.id += '-' + opening
            z = p.mix(lufs=LOUD, **how); n = int(END * SR); z = np.pad(z, ((0, 0), (0, max(0, n - z.shape[1]))))[:, :n]
            z = z * np.interp(np.arange(n) / SR, [0, 0.03, 7.7, 8.5, END], [0, 1, 1, 0.4, 0])
            for _ in range(5): z = limit(z * 10 ** ((LOUD - meter.integrated_loudness(z.T)) / 20), -2.0)
            x = np.zeros((2, int(TOTAL * SR))); x[:, :n] = z; f = flash(name); i = int(FLASH * SR); x[:, i:i + f.shape[1]] += f[:, : x.shape[1] - i]
            out = ROOT / f'public/star/loading/intro-music-{name}-{opening}.mp3'
            with tempfile.NamedTemporaryFile(suffix='.wav') as w:
                wavfile.write(w.name, SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))
                subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w.name, '-c:a', 'libmp3lame', '-b:a', '64k', '-joint_stereo', '1', '-map_metadata', '-1', str(out)], check=True)
                if os.environ.get('KEEP_WAV'):
                    import json; json.dump(p.score, open(f"{os.environ['KEEP_WAV']}/{name}-{opening}.score", 'w'))
                    wavfile.write(f"{os.environ['KEEP_WAV']}/{name}-{opening}.wav", SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))
            print(out.name, round(out.stat().st_size / 1024), 'KB', f'{meter.integrated_loudness(z.T):.1f} LUFS, true peak {peak(z):.1f} dB')
