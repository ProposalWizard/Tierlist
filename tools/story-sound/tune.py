"""The music of "Half Each": one tune in two halves, played by the recordings of VSCO 2 CE (CC0).

    B flat, four in a bar, 76 beats a minute, eight bars.
    The first four bars ASK and stop on the open chord: Jamie's, an upright piano.
    The last four ANSWER, half a beat late, with a bit of cheek, and come home: Marv's, a clarinet.
    They are written to fit on top of each other as well: that is the ending of the story.

make.py runs this. Nobody has to be able to read music to check it: measure.py says which note sounds when.
"""
import os
import numpy as np
from scipy import fft, ndimage, signal
import kit
from kit import SR, add, bp, db, fades, hp, lp, n_of, norm, rms, rng, room, slow
from places import lib

BEAT = 60 / 76
BAR = 4 * BEAT
HALF = 4 * BAR                                              # sound.ts HALF: where the answer comes in

# ── the tune: (beat, note, beats long). Notes are piano keys: 60 is middle C, 70 the B flat above it ──
ASKS = [(0, 70, 1.5), (1.5, 74, .5), (2, 77, 2), (4, 79, 1), (5, 77, 1), (6, 74, 2), (8, 70, 1.5), (9.5, 74, .5), (10, 79, 2), (12, 77, 1), (13, 75, 1), (14, 72, 2)]
ANSWERS = [(.5, 65, .5), (1, 67, .5), (1.5, 65, .5), (2, 62, 2), (4.5, 63, .5), (5, 67, .5), (5.5, 63, .5), (6, 65, 1), (7, 62, 1),
           (8.5, 62, .5), (9, 65, .5), (9.5, 70, .5), (10, 70, 1), (11, 67, 1), (12, 65, .5), (12.5, 63, .5), (13, 60, .5), (13.5, 57, .5), (14, 58, 2)]
# the left hand: a note at a time, and nothing at all under the last one of the question
LEFT_ASKS = [(0, 46, 2), (1, 53, 1), (2, 62, 2), (4, 51, 2), (5, 58, 1), (6, 46, 2), (7, 53, 1), (8, 43, 2), (9, 50, 1), (10, 51, 2), (11, 58, 1), (12, 53, 2), (13, 57, 1)]
LEFT_ANSWERS = [(0, 46, 2), (1, 53, 1), (2, 53, 2), (4, 51, 2), (6, 46, 2), (7, 53, 1), (8, 43, 2), (9, 50, 1), (10, 51, 2), (12, 41, 2), (13, 51, 1), (14, 46, 2), (14, 53, 2)]


def at(notes, beat, up=0, vel=None):
    return [(b + beat, n + up, d) if vel is None else (b + beat, n + up, d, vel) for b, n, d in notes]


# ── the players ───────────────────────────────────────────────────────
_kept = {}
smooth = lambda x, secs: ndimage.uniform_filter1d(x, n_of(secs), mode="constant")


def sample(path):
    if path not in _kept:
        x = lib(path); e = smooth(np.abs(x), .02); level = np.median(e[n_of(.35):n_of(1.4)])
        _kept[path] = (x, int(np.argmax(e > .5 * level)))
    return _kept[path]


def tuned(x, semis, secs=None):
    """The same recording, so many semitones higher."""
    if secs: x = x[:n_of(secs * 2 ** (semis / 12))]
    n = fft.next_fast_len(len(x) + 4000); m = int(round(n * 2 ** (-semis / 12)))
    X = np.fft.rfft(x, n); Y = np.zeros(m // 2 + 1, complex); k = min(len(X), len(Y)); Y[:k] = X[:k]
    return np.fft.irfft(Y, m)[:int(len(x) * m / n)] * m / n


def loud(x):
    """How loud a note is to an ear (or a phone): its middle."""
    return rms(bp(x, 180, 5000, 1))


def piano(notes, secs, when=lambda b: b * BEAT, seed=1, ring=.32):
    """notes: (beat, key, beats long, how hard 0..1). The recordings are four keys apart; hard ones are another recording."""
    r = rng(300 + seed); out = np.zeros(n_of(secs))
    for b, key, d, v in notes:
        j = int(np.clip(round((key - 21) / 4), 0, 22)); touch = 1 if v < .3 else 2 if v < .8 else 3
        x, _ = sample(f"Keys/Upright Piano/Player_dyn{touch}_rr1_{2 * j:03d}.wav")
        t0, t1 = when(b), when(b + d) + ring; y = tuned(x, key - 21 - 4 * j, t1 - t0 + .4)[:n_of(t1 - t0 + .35)]
        y = y / loud(y[:n_of(.5)]) * db(-22 + 22 * v) * .1
        k = n_of(.3); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, min(k, len(y)))) ** 2                      # the damper comes down
        add(out, fades(y, .0005, .01), t0 + r.uniform(-.007, .007) + (.012 if key > 64 else 0), db(r.uniform(-.6, .6)))
    return out


CLAR = {50: "D2", 53: "F2", 58: "A#2", 62: "D3", 65: "F3", 70: "A#3", 74: "D4", 77: "F4", 82: "A#4"}


def clarinet(notes, secs, when=lambda b: b * BEAT, seed=1, late=.0):
    """notes: (beat, key, beats long, how loud 0..1, how). how: "" tongued · "~" slurred from the one before · "." short · "^" a scoop up into it."""
    r = rng(330 + seed); out = np.zeros(n_of(secs))
    for i, (b, key, d, v, how) in enumerate(notes):
        near = min(CLAR, key=lambda k: abs(k - key)); x, on = sample(f"Woodwinds/Clarinet/susLong/DCClar_susLong_{CLAR[near]}_v{2 if near > 58 else 1}_rr1_sum.wav")   # (his low notes are the brightest: the softer recording there)
        t0, t1 = when(b) + late + r.uniform(-.008, .008), when(b + d) + late
        slur_out = i + 1 < len(notes) and "~" in notes[i + 1][4]
        if "." in how: t1 = t0 + (t1 - t0) * .55
        elif not slur_out: t1 -= .05
        L = t1 - t0 + (.045 if slur_out else .09)
        y = tuned(x, key - near, min(len(x) / SR, L + 1.2)); o = int(on * 2 ** ((near - key) / 12))
        skip = o + n_of(.05) if "~" in how else max(0, o - n_of(.035))
        y = y[skip:]
        if len(y) < n_of(L): y = np.concatenate([y, np.zeros(n_of(L) - len(y))])
        if "^" in how:                                                                                      # it starts a bit flat and gets there
            m = n_of(L + .1); t = np.arange(m) / SR; pos = np.cumsum(2 ** (-.7 * np.exp(-t / .055) / 12)); y = np.interp(np.minimum(pos, len(y) - 1), np.arange(len(y)), y)
        y = y[:n_of(L)] / loud(y[n_of(.08):n_of(max(.2, min(L, .7)))]) * db(-20 + 20 * v) * .1
        t = np.linspace(0, 1, len(y))
        if L > 1.1: y = y * np.interp(t, [0, .3, .62, 1], [.86, 1.06, 1, .62])                              # a long note breathes
        a, z = (.03, .045) if "~" in how else (.012, 0), .045 if slur_out else .085
        y = fades(y, a[0], z)
        add(out, y, t0)
    k = r.standard_normal(len(out)); breath = bp(k, 1500, 6500, 1) / rms(bp(k[:SR], 1500, 6500, 1))
    e = smooth(np.abs(out), .03)
    out = out + .8 * hp(out, 650, 1)                                                                         # a phone has nothing down where he lives: more of what it can play
    return lp(out, 5200, 1) + breath * e * .012                                                              # a little of his breath


BOW = {"cello": ("Strings/Cello Section/susvib/susvib_{}_v{}_1.wav", {36: "C1", 40: "E1", 43: "G1", 47: "B1", 50: "D2", 53: "F2", 57: "A2", 60: "C3", 64: "E3", 67: "G3"}, (1, 3)),
       "trem": ("Strings/Cello Section/trem/trem_{}_v{}_1.wav", {}, (1, 3)),
       "viola": ("Strings/Viola Section/susvib/ViolaEns_susvib_{}_v{}_1.wav", {48: "C2", 50: "D2", 52: "E2", 55: "G2", 59: "B2", 62: "D3", 65: "F3", 69: "A3", 72: "C4", 76: "E4"}, (1, 2)),
       "violin": ("Strings/Violin Section/susVib/VlnEns_susVib_{}_v{}.wav", {55: "G2", 57: "A2", 59: "B2", 62: "D3", 66: "F#3", 69: "A3", 72: "C4", 76: "E4", 79: "G4", 83: "B4"}, (1, 2))}


def bow(who, key, secs, v, a=.5, z=.8, skip=0.0, hard=False):
    """A section holds one note."""
    path, keys, layers = BOW[who]; near = min(keys, key=lambda k: abs(k - key))
    x, on = sample(path.format(keys[near], layers[1 if hard else 0]))
    y = tuned(x, key - near)[int(on * 2 ** ((near - key) / 12)) + n_of(skip):]
    want = n_of(secs)
    while len(y) < want:                                                                                    # longer than one bow: another, over the end of the first
        k = n_of(1.4); more = y[n_of(1.0):]; w = np.linspace(0, np.pi / 2, k); y = np.concatenate([y[:-k], y[-k:] * np.cos(w) + more[:k] * np.sin(w), more[k:]])
    y = y[:want]; e = np.maximum(smooth(np.abs(bp(y, 180, 5000, 1)), .7), 1e-6)
    y = y * (np.median(e) / e) ** .75                                                                       # the players of the recording swell: ours decides that itself
    return fades(y / loud(y) * db(-20 + 20 * v) * .1, a, z)


def hit(path, secs, v, semis=0, z=.6):
    x, _ = sample(path); y = x[int(np.argmax(np.abs(x) > .05 * np.abs(x).max())):]
    return fades(norm(tuned(y, semis, secs) if semis else y[:n_of(secs)]) * db(-24 + 24 * v) * .5, .0005, z)


TIMP = "Percussion/Timpani/"

# ── the room they are all in ──────────────────────────────────────────
def mix(parts, wet=.22, sec=1.25, stereo=False, bright=4800):
    """parts: (sound, left -1 … 1 right). One small room round all of them."""
    n = max(len(p) for p, _ in parts); L, R = np.zeros(n), np.zeros(n)
    for p, pan in parts:
        a = (pan + 1) * np.pi / 4; L[:len(p)] += p * np.cos(a) * 1.4142; R[:len(p)] += p * np.sin(a) * 1.4142
    one = np.zeros(n)
    for p, _ in parts: one[:len(p)] += p
    ir = [room(sec, rng(380 + k), bright, .016, 6, 180) for k in (0, 1)]
    w = [hp(signal.fftconvolve(one, i)[:n], 160, 1) * wet * 4.2 for i in ir]
    return np.stack([L + w[0], R + w[1]], 1) if stereo else (L + R) / 2 + (w[0] + w[1]) / 2 ** .5 / 1.4


def hand(notes, melody, left=()):
    """How hard each note is played: the tune sings, the left hand keeps out of its way."""
    v = []
    for i, (b, n, d) in enumerate(notes):
        up = (n - 70) / 9 * .10; long = .04 if d >= 2 else -.05 if d < 1 else 0
        v.append((b, n, d, float(np.clip(melody + up + long - (.05 if i == len(notes) - 1 else 0), .15, .95))))
    return v + [(b, n, d, melody - .30 - (.05 if b % 2 else 0)) for b, n, d in left]


def breath(notes, v=.62):
    """Marv's half on his clarinet: short, short, slurred, held; one little flick up to the top note."""
    how = [".", ".", "~", "~", ".", ".", "~", "~", "~", ".", "~", ".", "^", "~", "", "~", "~", "~", "~"]
    vv = [.52, .60, .58, .62, .52, .62, .56, .62, .56, .55, .62, .66, .74, .64, .62, .60, .56, .52, .58]
    out = []
    for (b, n, d), h, x in zip(notes, how, vv):
        if h == "^": out.append((b - .16, n - 5, .16, x + v - .72, ""))                                    # the grace note
        out.append((b, n, d, x + v - .62, h if h != "^" else "~"))
    return out


def sung(notes, v=.62):
    """The question, on his clarinet: all in one breath a bar pair."""
    return [(b, n, d, v + (n - 63) / 9 * .10 + (.03 if d >= 2 else 0), "" if i in (0, 6) else "~") for i, (b, n, d) in enumerate(notes)]


def slower(bars, last=1.35):
    """Time that leans back over the last bar."""
    b0 = 4 * (bars - 1)
    bend = lambda b: b * BEAT if b <= b0 else b0 * BEAT + BEAT * ((b - b0) + (last - 1) * (b - b0) ** 2 / 8)
    return lambda b: bend(b) if b <= b0 + 4 else bend(b0 + 4) + (b - b0 - 4) * BEAT


# ── the pieces ────────────────────────────────────────────────────────
def asks_piano():
    return mix([(piano(hand(ASKS[:-1] + [(14, 72, 5)], .60, LEFT_ASKS), 16.4, seed=1), 0)])                 # the last note is left hanging


def answers_piano():
    return mix([(piano(hand(ANSWERS, .60, LEFT_ANSWERS), 16.4, seed=2), 0)])


def answers_clarinet():
    return mix([(clarinet(breath(ANSWERS), 14.4, seed=1, late=.03), 0)], wet=.26)


def asks_clarinet():
    return mix([(clarinet(sung([(b, n - 12, d) for b, n, d in ASKS]), 14.4, seed=2, late=.02), 0)], wet=.26)


END = [(46, .5), (53, .42), (58, .40), (62, .42), (65, .46), (70, .55)]


def each():
    """His question; the answer, on the beat for once; and then both of them at the same time."""
    when = slower(12, 1.5); L = when(48) + 5.6
    ask2 = ASKS[:-1] + [(14, 74, 2)]                                     # together, the question comes home as well
    p = hand(ASKS, .60, LEFT_ASKS) + [(b + 16, n, d, .26) for b, n, d in LEFT_ANSWERS] + [(b + 32, n, d, v) for b, n, d, v in hand(ask2, .64, LEFT_ANSWERS)]
    p += [(48 + i * .07, n, 5, v) for i, (n, v) in enumerate(END)]
    c = [(b + 16, n, d, v, h) for b, n, d, v, h in breath(ANSWERS, .64)] + [(b + 32, n, d, v, h) for b, n, d, v, h in breath(ANSWERS[:-1] + [(14, 58, 1.9)], .66)] + [(48, 62, 3.6, .56, "")]
    return mix([(piano(p, L, when, 3, .34), -.22), (clarinet(c, L, when, 3), .24)], stereo=True)


def pair():
    """Both at once from the first bar; then each plays the other's."""
    when = slower(8, 1.5); L = when(32) + 5.6
    ask2 = ASKS[:-1] + [(14, 74, 2)]
    p = hand(ask2, .62, LEFT_ANSWERS) + [(b + 16, n, d, v) for b, n, d, v in hand([(b, n + 12, d) for b, n, d in ANSWERS], .56, LEFT_ANSWERS)] + [(32 + i * .07, n, 5, v) for i, (n, v) in enumerate(END)]
    c = breath(ANSWERS, .64) + [(b + 16, n, d, v, h) for b, n, d, v, h in sung([(b, n - 12, d) for b, n, d in ask2], .66)] + [(32, 62, 3.6, .56, "")]
    return mix([(piano(p, L, when, 4, .34), -.22), (clarinet(c, L, when, 4), .24)], stereo=True)


def hiding():
    """A held low note and a clock, once a second. Twelve seconds, round and round."""
    n = n_of(12); x = np.zeros(n)
    for k, t in enumerate((0, 4, 8)):
        add(x, bow("cello", 46, 6.6, .62, 2.6, 2.6, .8 + .3 * k), t, loop=True)
        add(x, bow("cello", 41, 6.6, .40, 2.6, 2.6, .5 + .3 * k), t + 2, loop=True)
    add(x, bow("violin", 71, 9.0, .20, 4.0, 4.0, 1.0), 1.5, loop=True)                                     # half a tone out, hardly there: something is not right
    ir = room(1.4, rng(390), 3500, .016, 6, 180); w = np.zeros(n); add(w, signal.fftconvolve(x, ir), 0, loop=True); x = x + w * .8
    tick = [hit(f"VSCO 1 Percussion/varWood/wood_click_pp_{i}.wav", .12, .5, -3, .05) for i in (1, 2)]
    for s in range(12): add(x, lp(tick[s % 2], 3800, 1), s + .02, 1.5 if s % 2 else 1.8, loop=True)
    return hp(x, 60, 1, loop=True)


def walkout():
    """The walk out: the question's first notes, in long steps, everybody playing, and a door opens."""
    b = 60 / 92; L = 18.5; low, high = np.zeros(n_of(L)), np.zeros(n_of(L)); r = rng(395)
    up = lambda t: .30 + .56 * np.clip(t / 14, 0, 1) ** 1.2
    # feet: two on the drum, every bar
    for i in range(22):
        t = i * b
        if t > 14.2: break
        add(low, hit(TIMP + ("Timpani2_Hit_v1_rr1_Sum.wav" if i % 2 else "Timpani1_Hit_v1_rr1_Sum.wav"), 2.4, up(t) * (.62 if i % 2 else .8)), t + r.uniform(-.006, .006))
    line = [(0, 58, 6), (6, 62, 2), (8, 65, 6), (14, 67, 2), (16, 65, 6)]
    for s, n, d in line:
        t, L_ = s * b, d * b
        for who, o, v in (("cello", -12, .0), ("viola", 0, -.04), ("violin", 12, -.06)):
            if who == "violin" and s < 8: continue
            add(high, bow(who, n + o, L_ + .5, up(t + L_ / 2) + v, .25, .5, .1, hard=s >= 14), t)
    for s, n, d in ((0, 46, 8), (8, 41, 6), (14, 39, 2), (16, 46, 6)): add(low, bow("cello", n, d * b + .5, up(s * b) * .9, .3, .5, .1, hard=s >= 14), s * b)
    end = 22 * b
    for p, v in ((TIMP + "Timpani1_Hit_v3_rr1_Sum.wav", .95), ("Percussion/BDrumNewhit_v5_rr1_Sum.wav", .8)): add(low, hit(p, 3.6, v, 0, 1.4), end)
    for who, n, v in (("cello", 46, .84), ("cello", 53, .76), ("viola", 58, .80), ("viola", 65, .78), ("violin", 70, .80), ("violin", 77, .82)): add(high, bow(who, n, 3.6, v, .04, 2.4, .25, hard=True), end)
    return mix([(low, -.05), (high, .05)], wet=.34, sec=2.0, stereo=True)


def under():
    """Under a big match: a drum like a heart, a held bass, no tune. Sixteen seconds, round and round."""
    n = n_of(16); x = np.zeros(n)
    for k in range(4):
        add(x, bow("cello", 46, 6.4, .52, 2.2, 2.2, .3 + .3 * k), 4 * k, loop=True)
        add(x, bow("cello", 41 if k < 3 else 42, 6.4, .46, 2.2, 2.2, .5 + .2 * k), 4 * k + 2, loop=True)
    beat = hit("Percussion/BDrumNewhit_v2_rr1_Sum.wav", .9, .62, 3, .5); skin = hit(TIMP + "Timpani1_Hit_v1_rr1_Sum.wav", 1.3, .56, 0, .8)
    for i in range(8):
        for d, g in ((0, 1.0), (.36, .55)): add(x, beat, 2 * i + d, g, loop=True); add(x, skin, 2 * i + d, g * .8, loop=True)
    ir = room(1.6, rng(396), 3000, .02, 6, 160); w = np.zeros(n); add(w, signal.fftconvolve(x, ir), 0, loop=True)
    return hp(x + w * .7, 50, 1, loop=True)


def stab():
    """The paper lands: one hit, low, and it is left to ring."""
    n = n_of(3.6); x = np.zeros(n)
    for key, v in ((34, .95), (35, .9), (41, .85), (46, .9), (52, .7)): add(x, piano([(0, key, 4, v)], 3.6, lambda b: b * .8, key, .2), 0)
    add(x, hit(TIMP + "Timpani1_Hit_v3_rr1_Sum.wav", 3.2, .85, 0, 1.2), 0); add(x, hit("Percussion/BDrumNewhit_v5_rr1_Sum.wav", 2.0, .7), 0)
    add(x, bow("cello", 46, 2.2, .80, .02, 1.6, .2, hard=True), .01)
    return fades(mix([(x, 0)], wet=.3, sec=1.6), .0005, .9)


def dad():
    """Dad says it. Strings, as quiet as they go: four chords, and the last one is the question's."""
    L = 31; x = np.zeros(n_of(L)); step = 7.2
    for i, chord in enumerate([(43, 58, 62), (39, 55, 58, 63), (46, 53, 58, 62), (41, 57, 60)]):
        for key in chord:
            who = "cello" if key < 55 else "viola"
            add(x, bow(who, key, step + 2.0, .50 if key == chord[-1] else .40, 1.7, 2.0, .2), i * step)
    return fades(mix([(x, 0)], wet=.4, sec=2.0, bright=3500), .3, 2.0)


#        maker, kbps, loudness (LUFS), sample rate, goes round
TUNE = {
    "story-asks-piano": (asks_piano, 40, -20, 24000, False),
    "story-answers-clarinet": (answers_clarinet, 32, -20, 24000, False),
    "story-asks-clarinet": (asks_clarinet, 32, -20, 24000, False),
    "story-answers-piano": (answers_piano, 40, -20, 24000, False),
    "story-each": (each, 56, -19, 32000, False),
    "story-pair": (pair, 64, -19, 32000, False),
    "story-hiding": (hiding, 24, -23, 16000, True),
    "story-walkout": (walkout, 64, -18, 32000, False),
    "story-under": (under, 24, -22, 16000, True),
    "story-stab": (stab, 48, -18, 24000, False),
    "story-dad": (dad, 24, -24, 16000, False),
}


def make(only, wav):
    for name, (f, kbps, lufs, rate, loop) in TUNE.items():
        if only and name not in only: continue
        x = kit.to_lufs(f(), lufs, -3.0)
        if not loop: x = np.apply_along_axis(lambda c: fades(c, .001, .4), 0, x)
        if wav: os.makedirs(wav, exist_ok=True); kit.write_wav(os.path.join(wav, name + ".wav"), x); print(f"{name:24} {len(x) / SR:6.2f} s", flush=True); continue
        p = kit.mp3_loop(x, name, kbps, rate=rate) if loop else kit.mp3(x, name, kbps, rate=rate)
        print(f"{name:24} {len(x) / SR:6.2f} s  {os.path.getsize(p) / 1024:6.1f} KB", flush=True)
