# The theme kit (28 Dec 2026): what cuelib.py cannot do. Several sections with their own room,
# tone and loudness, played with human timing, plus synths written from scratch (no samples),
# and a proper last stage (glue, limiter, -16 LUFS). Used by themes.py.
# Real recordings: VSCO 2 CE and VCSL, both CC0 (README.md says how to fetch them).
import os, glob, json, re, math
from collections import OrderedDict
from functools import lru_cache
import numpy as np, soundfile as sf, soxr, librosa, pyloudnorm as pl
from numba import njit
from scipy.signal import sosfilt, fftconvolve, butter, resample_poly

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
VSCO = os.environ.get('VSCO_DIR', os.path.join(HERE, 'vsco'))
VCSL = os.environ.get('VCSL_DIR', os.path.join(HERE, 'vcsl'))
OUT = os.environ.get('CUES_OUT', os.path.join(HERE, 'cues'))
CACHE = os.path.join(OUT, 'theme_pitches.json')
os.makedirs(OUT, exist_ok=True)
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11}


def P(s):
    """'Bb4' -> 70. Numbers pass straight through."""
    if not isinstance(s, str): return s
    return 12 * (int(s[-1]) + 1) + NOTE[s[:-1]]


# ---------------------------------------------------------------- recordings
_pc = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
@lru_cache(48)
def _load(path):
    sr0 = sf.info(path).samplerate; y, sr = sf.read(path, frames=int(sr0 * 9.5), dtype='float32', always_2d=True); y = y.T
    y = np.vstack([y[0], y[-1]]) if y.shape[0] > 1 else np.vstack([y, y])
    if sr != SR: y = np.vstack([soxr.resample(c, sr, SR) for c in y])
    env = np.abs(y).max(0); k = int(np.argmax(env > env.max() * 0.03)); y = y[:, max(0, k - 90):]
    return sosfilt(butter(2, 28, 'hp', fs=SR, output='sos'), y).astype(np.float32)


def _pitch(path, named):
    """The recording's real pitch. Both libraries name the note rightly, some an octave low ('off'); the measurement
    then only corrects the tuning. Without a name it is worked out from the sound alone."""
    key = os.path.relpath(path, os.path.dirname(VSCO))
    if key not in _pc:
        y = _load(path).mean(0)[int(0.06 * SR):int(0.9 * SR)]
        y = librosa.resample(y, orig_sr=SR, target_sr=SR // 2)
        if named is None:
            f0, vf, _ = librosa.pyin(y, fmin=28, fmax=2300, sr=SR // 2, frame_length=4096); f = f0[vf] if np.any(vf) else f0[~np.isnan(f0)]
        else:
            f = librosa.yin(y, fmin=librosa.midi_to_hz(named - 2), fmax=min(9000, librosa.midi_to_hz(named + 2)), sr=SR // 2, frame_length=4096)
            f = f[np.abs(librosa.hz_to_midi(f) - named) < 0.6]
        _pc[key] = float(np.round(librosa.hz_to_midi(np.median(f)), 3)) if len(f) else named
    return _pc[key]


_NM = re.compile(r'[_-]([A-G]#?)(-?\d)(?=[_.])')


class Rec:
    """An instrument made of recordings, every one evened out in loudness so a tune keeps its line."""
    def __init__(s, lib, pat, pitched=True, named=False, off=0, release=0.3, known=None, sustain=True):
        s.files = sorted(sum([glob.glob(os.path.join(lib, p)) for p in ([pat] if isinstance(pat, str) else pat)], []))
        assert s.files, pat
        s.release, s.sustain, s.pitched = release, sustain, pitched
        s.p, s.r, s.speak = {}, {}, {}
        for f in s.files:
            k = 'loud%d ' % sustain + os.path.relpath(f, os.path.dirname(VSCO))
            if k not in _pc: _pc[k] = float(np.sqrt(np.mean(_load(f)[:, :int(SR * (1.2 if sustain else 0.5))] ** 2))) + 1e-9
            s.r[f] = _pc[k]
            k = k.replace('loud', 'speak')     # how long the note takes to speak (a bow or a horn is late; a player leads the beat to land on it)
            if k not in _pc: e = np.sqrt(np.convolve(_load(f)[:, :SR].mean(0) ** 2, np.ones(882) / 882, 'full')); _pc[k] = float(np.argmax(e > 0.5 * np.sort(e)[int(len(e) * .9)]) / SR) - 0.01
            s.speak[f] = max(0.0, _pc[k]) if sustain else 0.0
            if pitched:
                n = None
                if known: s.p[f] = next(v for w, v in known.items() if w in f); continue
                if named:
                    m = _NM.search(os.path.basename(f)); n = 12 * (int(m.group(2)) + 1) + NOTE[m.group(1)] + off
                s.p[f] = _pitch(f, n)
        if pitched: s.files = [f for f in s.files if s.p[f]]
        tmp = f'{CACHE}.{os.getpid()}'; json.dump(_pc, open(tmp, 'w')); os.replace(tmp, CACHE); s.last = None; s.cache = OrderedDict()

    def pick(s, midi, vel, rng):
        c = s.files
        if s.pitched:
            d = {f: abs(s.p[f] - midi) for f in c}; near = min(d.values())
            c = [f for f in c if d[f] <= near + 0.7]
        c = sorted(c, key=lambda f: s.r[f]); n = len(c)
        i = int(np.clip(vel / 127 * n + rng.normal(0, 0.35), 0, n - 1))
        if c[i] == s.last and n > 1: i = i - 1 if i else 1
        s.last = c[i]; return c[i]

    def lead(s, legato): return 0 if not s.sustain else 0.06 if legato else 0.09

    def note(s, midi, dur, vel, rng, cents=0.0, legato=False, swell=None):
        f = s.pick(midi, vel, rng); y = _load(f)
        if s.pitched:
            ratio = round(2 ** ((midi + cents / 100 - s.p[f]) / 12), 5)
            k = (f, ratio)
            if k not in s.cache:
                src = y[:, :int(SR * 7 * max(1, ratio))]
                s.cache[k] = np.vstack([soxr.resample(c, SR * ratio, SR, 'HQ') for c in src]) if abs(ratio - 1) > 2e-4 else src
            s.cache.move_to_end(k); y = s.cache[k]
            if len(s.cache) > 24: s.cache.popitem(last=False)
        lead = s.lead(legato); n = int((dur + s.release + lead) * SR); k0 = int((s.speak[f] - lead) * SR)
        y = y[:, k0:] if k0 >= 0 else np.pad(y, ((0, 0), (-k0, 0)))       # every held note speaks exactly 'lead' seconds in
        if s.sustain and y.shape[1] < n + 2000: y = _stretch(y, n + 4000)
        y = y[:, :n].copy(); m = y.shape[1]
        a = int((0.045 if legato else 0.02 if s.sustain else 0.002) * SR); y[:, :a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
        k = int((dur + lead) * SR)
        if m > k: t = np.linspace(0, 1, m - k); y[:, k:] *= np.exp(-4.5 * t) * (1 - t)
        else: q = min(m, 400); y[:, -q:] *= np.linspace(1, 0, q)
        if swell: y *= np.interp(np.arange(m), np.linspace(0, m, len(swell)), swell)
        return y * (0.12 / s.r[f]) * (vel / 100) ** 1.7


def _stretch(y, n):
    """Make a held note longer: its steady middle is laid end to end with slow crossfades."""
    L = y.shape[1]; a = int(L * 0.35); b = int(L * 0.8); x = min(int(0.25 * SR), (b - a) // 3)
    if b - a < 3000: return np.pad(y, ((0, 0), (0, max(0, n - L))))
    out = y[:, :b].copy(); seg = y[:, a:b]; w = np.sin(np.linspace(0, np.pi / 2, x))
    while out.shape[1] < n:
        out[:, -x:] = out[:, -x:] * w[::-1] + seg[:, :x] * w; out = np.concatenate([out, seg[:, x:]], 1)
    return out


# ---------------------------------------------------------------- synths, written here
@njit(cache=True)
def _saw(f, n, ph):
    o = np.empty(n); d = f / SR
    for i in range(n):
        v = 2 * ph - 1
        if ph < d: t = ph / d; v -= t + t - t * t - 1
        elif ph > 1 - d: t = (ph - 1) / d; v -= t * t + t + t + 1
        o[i] = v; ph += d
        if ph >= 1: ph -= 1
    return o


@njit(cache=True)
def _svf(x, fc, q, mode):
    """State variable filter with a moving cutoff (Simper). mode 0 low, 1 high, 2 band."""
    o = np.empty_like(x); a = b = 0.0; k = 1 / q
    for i in range(len(x)):
        g = math.tan(math.pi * min(fc[i], 19000.0) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2
        v3 = x[i] - b; v1 = a1 * a + a2 * v3; v2 = b + a2 * a + a3 * v3
        a = 2 * v1 - a; b = 2 * v2 - b
        o[i] = v2 if mode == 0 else (x[i] - k * v1 - v2 if mode == 1 else v1)
    return o


@njit(cache=True)
def _ks(noise, n, period, damp, decay):
    """A plucked string (Karplus-Strong) with a tuned fractional delay."""
    N = int(period - 0.5 - 0.0); frac = period - 0.5 - N
    if frac < 0.1: N -= 1; frac += 1
    c = (1 - frac) / (1 + frac); buf = np.zeros(N); buf[:min(N, len(noise))] = noise[:min(N, len(noise))]
    o = np.empty(n); j = 0; lp = 0.0; x1 = y1 = 0.0; prev = 0.0
    for i in range(n):
        v = buf[j]; o[i] = v
        lp = (1 - damp) * v + damp * prev; prev = v
        ap = c * lp + x1 - c * y1; x1 = lp; y1 = ap
        buf[j] = ap * decay; j += 1
        if j >= N: j = 0
    return o


def env(n, a, d, s, r, hold):
    """attack, decay, sustain level, release (seconds); hold = when the key is let go."""
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-5), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    h = np.interp(hold, t, e) if hold < n / SR else 1
    rel = h * np.exp(-(t - hold) / max(r / 4, 1e-4))
    e = np.where(t > hold, rel, e); q = min(n, 300); e[-q:] *= np.linspace(1, 0, q); return e


def hz(m): return 440 * 2 ** ((m - 69) / 12)


class Supersaw:
    def __init__(s, voices=7, cents=14, cutoff=5000, q=0.7, a=0.01, d=0.4, sus=0.8, r=0.25, fenv=0.0, fd=0.2, width=1.0):
        s.__dict__.update(voices=voices, cents=cents, cutoff=cutoff, q=q, a=a, d=d, sus=sus, r=r, fenv=fenv, fd=fd, width=width)

    def note(s, midi, dur, vel, rng, cents=0.0, legato=False, swell=None, cut=None):
        n = int((dur + s.r * 1.6) * SR); o = np.zeros((2, n))
        for k in range(s.voices):
            u = 0 if s.voices == 1 else 2 * k / (s.voices - 1) - 1
            w = _saw(hz(midi + (cents + u * s.cents) / 100), n, rng.random()); pn = u * s.width * (1 if k % 2 else -1)
            o[0] += w * math.sqrt((1 - pn) / 2); o[1] += w * math.sqrt((1 + pn) / 2)
        t = np.arange(n) / SR; c0 = (cut or s.cutoff) * (0.6 + 0.4 * vel / 100)
        fc = np.clip(c0 * (1 + s.fenv * np.exp(-t / s.fd)), 60, 17000)
        o = np.vstack([_svf(c, fc, s.q, 0) for c in o]) * env(n, s.a, s.d, s.sus, s.r, dur)
        if swell: o *= np.interp(np.arange(n), np.linspace(0, n, len(swell)), swell)
        return o * 0.16 / math.sqrt(s.voices) * (vel / 100) ** 1.4


class FM:
    """Bell and organ-like keys: a sine bent by another sine."""
    def __init__(s, ratio=2.0, index=1.6, idecay=0.25, a=0.003, d=0.5, sus=0.25, r=0.2, sub=0.0, chorus=5):
        s.__dict__.update(ratio=ratio, index=index, idecay=idecay, a=a, d=d, sus=sus, r=r, sub=sub, chorus=chorus)

    def note(s, midi, dur, vel, rng, cents=0.0, legato=False, swell=None):
        n = int((dur + s.r * 1.6) * SR); t = np.arange(n) / SR; o = []
        for side in (-1, 1):
            f = hz(midi + (cents + side * s.chorus) / 100); I = s.index * (vel / 100) * (0.25 + 0.75 * np.exp(-t / s.idecay))
            w = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * s.ratio * t))
            if s.sub: w = w + s.sub * np.sin(np.pi * f * t)
            o.append(w)
        return np.vstack(o) * env(n, s.a, s.d, s.sus, s.r, dur) * 0.2 * (vel / 100) ** 1.4


class Guitar:
    """Steel-string guitar: a plucked string, the finger's place on it, and the box."""
    def __init__(s, bright=0.55): s.bright = bright

    def note(s, midi, dur, vel, rng, cents=0.0, legato=False, swell=None):
        n = int((max(dur, 0.2) + 0.5) * SR); f = hz(midi + cents / 100); per = SR / f
        N = int(per) + 2; nz = rng.uniform(-1, 1, N)
        soft = 0.30 + 0.5 * (1 - vel / 127) * (1.1 - s.bright)                # softer pluck, duller string
        for _ in range(2): nz = (1 - soft) * nz + soft * np.roll(nz, 1)
        pk = max(1, int(N * 0.18)); nz = nz - 0.85 * np.roll(nz, pk)          # plucked about a fifth along
        nz -= nz.mean(); nz /= np.abs(nz).max() + 1e-9
        t60 = np.interp(midi, [40, 55, 70, 85], [5.5, 4.2, 2.6, 1.4]); dec = 10 ** (-3 * per / SR / t60)
        x = _ks(nz, n, per, 0.5, dec)
        body = sum(g * _svf(x, np.full(n, fc), q, 2) for fc, q, g in ((102, 6, 0.9), (205, 7, 0.75), (410, 4, 0.35)))
        x = 0.8 * x + body
        th = rng.standard_normal(int(0.012 * SR)) * np.linspace(1, 0, int(0.012 * SR)) ** 2 * 0.05   # finger noise
        x[:len(th)] += th
        x *= env(n, 0.0008, 99, 1, 0.45, dur); p = rng.uniform(-0.12, 0.12)
        return np.vstack([x * (1 - p), x * (1 + p)]) * 0.30 * (vel / 100) ** 1.5


class Sub:
    """Street bass: a sine with grit on top so a phone speaker still plays it. slide = from this many semitones."""
    def __init__(s, drive=2.2, r=0.05, grit=0.35): s.drive, s.r, s.grit = drive, r, grit

    def note(s, midi, dur, vel, rng, cents=0.0, legato=False, swell=None, slide=0):
        n = int((dur + s.r * 2) * SR); t = np.arange(n) / SR
        f = hz(midi + slide * np.exp(-t / 0.045)); ph = 2 * np.pi * np.cumsum(f) / SR
        x = np.tanh(s.drive * np.sin(ph)) / np.tanh(s.drive) * 0.75
        g = _svf(_saw(hz(midi), n, 0.0), 260 + 900 * np.exp(-t / 0.09), 1.1, 0) * s.grit
        x = (x + g) * env(n, 0.004, 0.5, 0.75, s.r, dur)
        return np.vstack([x, x]) * 0.34 * (vel / 100)


def kick(vel=100, f0=47, punch=170, dec=0.23, click=0.25, seed=0):
    n = int(0.5 * SR); t = np.arange(n) / SR
    f = f0 + punch * np.exp(-t / 0.018) + 40 * np.exp(-t / 0.07)
    x = np.tanh(1.7 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t / dec)
    c = np.random.default_rng(seed).standard_normal(n) * np.exp(-t / 0.0022) * click
    x = (x + c) * np.minimum(1, t / 0.0006); x[-500:] *= np.linspace(1, 0, 500)
    return np.vstack([x, x]) * 0.8 * vel / 100


def noise_hit(rng, dec, lo, hi, n=None, vel=100, spread=0.25):
    n = n or int((dec * 7 + 0.01) * SR); t = np.arange(n) / SR; m = rng.standard_normal(n)
    x = np.vstack([m + spread * rng.standard_normal(n), m + spread * rng.standard_normal(n)])
    x = sosfilt(butter(3, [lo, hi], 'bp', fs=SR, output='sos'), x) * np.exp(-t / dec) * np.minimum(1, t / 0.0004)
    q = min(n, 200); x[:, -q:] *= np.linspace(1, 0, q); return x * 0.35 * vel / 100


def riser(dur, rng, lo=300, hi=9000, vel=100):
    n = int(dur * SR); u = np.linspace(0, 1, n); fc = lo * (hi / lo) ** u
    x = np.vstack([_svf(rng.standard_normal(n), fc, 1.6, 2) for _ in (0, 1)]) * u ** 2.2
    q = int(0.02 * SR); x[:, -q:] *= np.linspace(1, 0, q); return x * 0.2 * vel / 100


# ---------------------------------------------------------------- tone, room, glue
def biquad(kind, f, g=0.0, q=0.707):
    A = 10 ** (g / 40); w = 2 * math.pi * f / SR; c, s = math.cos(w), math.sin(w); al = s / (2 * q); r = 2 * math.sqrt(A) * al
    if kind == 'peak': b, a = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    elif kind == 'low': b, a = [A * ((A + 1) - (A - 1) * c + r), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - r)], [(A + 1) + (A - 1) * c + r, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - r]
    elif kind == 'high': b, a = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)], [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    elif kind == 'hp': b, a = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
    else: b, a = [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]
    return np.array(b + a) / a[0]


def eq(x, bands): return sosfilt(np.array([biquad(*b) for b in bands]), x) if bands else x


_IR = {}


def room(seconds, pre=0.018, bright=0.5, seed=3, size=1.0):
    """A hall: early bounces, then a tail whose top dies first."""
    k = (seconds, pre, bright, seed, size)
    if k in _IR: return _IR[k]
    rng = np.random.default_rng(seed); n = int(SR * (seconds * 1.15 + pre)); t = np.arange(n) / SR; ir = np.zeros((2, n))
    edges = [120, 350, 900, 2200, 5000, 11000]; mult = [1.05, 1.1, 1.0, 0.82, 0.55 + 0.2 * bright, 0.3 + 0.2 * bright]
    lo = 60
    for hi, m in zip(edges, mult):
        b = sosfilt(butter(2, [lo, hi], 'bp', fs=SR, output='sos'), rng.standard_normal((2, n)))
        ir += b / np.sqrt(np.mean(b ** 2)) * np.exp(-6.9 * t / (seconds * m)) * (0.6 if hi > 5000 else 1); lo = hi
    ir *= np.clip((t - pre) / 0.03, 0, 1) ** 0.7
    for i in range(14):
        d = pre * 0.5 + size * rng.uniform(0.004, 0.075); g = 9 * 0.8 ** i; j = int(d * SR)
        for c in (0, 1): ir[c, min(n - 1, j + int(rng.integers(0, 40)))] += g * rng.choice([-1, 1]) * rng.uniform(0.5, 1)
    ir /= np.sqrt((ir ** 2).sum() / 2); _IR[k] = ir; return ir


@njit(cache=True)
def _comp(x, thr, ratio, at, rl, knee):
    n = x.shape[1]; g = np.empty(n); e = 0.0; ca = math.exp(-1 / (at * SR)); cr = math.exp(-1 / (rl * SR))
    for i in range(n):
        p = max(abs(x[0, i]), abs(x[1, i])); d = 20 * math.log10(p + 1e-9) - thr
        r = 0.0 if d < -knee / 2 else ((1 - 1 / ratio) * d if d > knee / 2 else (1 - 1 / ratio) * (d + knee / 2) ** 2 / (2 * knee))
        c = ca if r > e else cr; e = c * e + (1 - c) * r; g[i] = 10 ** (-e / 20)
    return g


def comp(x, thr=-18, ratio=2.5, at=0.015, rl=0.18, knee=8, makeup=0.0): return x * _comp(x, thr, ratio, at, rl, knee) * 10 ** (makeup / 20)


def limit(x, ceil_db=-1.5, look=0.004, rel=0.09):
    """Look-ahead limiter on the true (4x) peak."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = 10 ** (ceil_db / 20); up = np.abs(resample_poly(x, 4, 1, axis=1)).max(0)
    pk = up[:x.shape[1] * 4].reshape(-1, 4).max(1); g = np.minimum(1, c / np.maximum(pk, 1e-9)); w = int(look * SR)
    g = minimum_filter1d(g, 2 * w + 1); g = _rel(g, math.exp(-1 / (rel * SR))); return x * uniform_filter1d(g, w)


@njit(cache=True)
def _rel(g, c):
    o = np.empty_like(g); e = 1.0
    for i in range(len(g)): e = g[i] if g[i] < e else c * e + (1 - c) * g[i]; o[i] = e
    return o


# ---------------------------------------------------------------- the piece
class Piece:
    """Sections ('buses') of players. Times in beats from bar 0; swing and human drift are added on the way in."""
    def __init__(s, pid, bpm, bars, beats=4, loop=True, tail=6.0, seed=11, swing=0.0):
        s.id, s.bpm, s.B, s.beats, s.bars, s.loop, s.tail, s.swing = pid, bpm, 60 / bpm, beats, bars, loop, tail, swing
        s.len = bars * beats * s.B; s.n = int((s.len + tail) * SR); s.bus = {}; s.rng = np.random.default_rng(seed); s.score = []; s.kicks = []

    def section(s, name, inst, gain=0.0, pan=0.0, width=1.0, eqs=(), send=0.2, drift=0.008, touch=5, players=1, late=0.0, cp=None, pump=0.0, cents=0):
        s.bus[name] = dict(inst=inst, gain=gain, pan=pan, width=width, eqs=list(eqs), send=send, drift=drift, touch=touch, players=players, late=late, cp=cp, pump=pump, cents=cents, buf=np.zeros((2, s.n), np.float32))

    def when(s, beat):
        """beats -> seconds, with the off sixteenths leaning back when the piece swings"""
        if s.swing:
            q = beat * 4; i = int(round(q))
            if abs(q - i) < 1e-3 and i % 2: beat += s.swing * 0.25
        return beat * s.B

    def put(s, name, y, t):
        b = s.bus[name]['buf']; i = int(round(t * SR))
        if i < 0 and s.loop: i += int(round(s.len * SR))          # a pick-up into bar one belongs at the end of the loop
        if i < 0: y = y[:, -i:]; i = 0
        j = min(b.shape[1], i + y.shape[1])
        if j > i: b[:, i:j] += y[:, :j - i]

    def play(s, name, note, beat, dur, vel=80, tune=False, **kw):
        """one note. note may be a list (a chord). dur in beats."""
        b = s.bus[name]
        for m in (note if isinstance(note, (list, tuple)) else [note]):
            m = P(m)
            if tune: s.score.append((round(s.when(beat), 4), round(dur * s.B, 4), int(m)))
            for k in range(b['players']):
                t = s.when(beat) + b['late'] - (b['inst'].lead(kw.get('legato')) if isinstance(b['inst'], Rec) else 0) + (s.rng.normal(0, b['drift']) if b['drift'] else 0)
                ct = (s.rng.normal(0, 4) if b['players'] > 1 else s.rng.normal(0, 1.5)) + b['cents']
                v = float(np.clip(vel + s.rng.normal(0, b['touch']), 8, 127))
                y = b['inst'].note(m, dur * s.B, v, s.rng, cents=ct, **kw)
                if b['players'] > 1:
                    p = (k / (b['players'] - 1) - 0.5) * 0.7; y = np.vstack([y[0] * (1 - p), y[1] * (1 + p)]) / math.sqrt(b['players'])
                s.put(name, y, t if s.loop else max(0, t))

    def hit(s, name, beat, vel=90, y=None, dur=2):
        b = s.bus[name]; t = (s.when(beat) + b['late'] - (b['inst'].lead(False) if y is None else 0) + (s.rng.normal(0, b['drift']) if b['drift'] else 0)); v = float(np.clip(vel + s.rng.normal(0, b['touch']), 5, 127))
        s.put(name, b['inst'].note(60, dur * s.B, v, s.rng) if y is None else y * v / 100, t)

    def line(s, name, notes, beat, vel=85, shift=0, tune=False, legato=True, shape=None, gap=0.0, **kw):
        """a tune: (note, beats[, velocity change]). Longer and higher notes lean in a little, like a player would."""
        ps = [P(x[0]) for x in notes if x[0]]; mid = np.mean(ps); prev = False; tot = sum(x[1] for x in notes); at = 0
        for x in notes:
            m, d = x[0], x[1]
            if m:
                v = vel + (x[2] if len(x) > 2 else 0) + (P(m) - mid) * 0.7 + (3 if d >= 2 else 0) + (np.interp(at / tot, np.linspace(0, 1, len(shape)), shape) if shape else 0)
                sw = (0.85, 1.05, 0.9) if d * s.B > 0.9 else None
                s.play(name, P(m) + shift, beat + at, d - gap, v, tune=tune, legato=legato and prev, swell=sw, **kw)
            prev = bool(m); at += d
        return beat + at

    def mix(s, rooms, lufs=-16.0, master=(), only=None, width=1.0):
        """rooms: seconds of the hall. Returns the finished stereo sound (loop wrapped, padded half a second each side)."""
        L = int(round(s.len * SR)); dry = np.zeros((2, s.n)); wet = np.zeros((2, s.n)); s.stems = {}; meter = pl.Meter(SR)
        for k, b in s.bus.items():
            if only and k not in only: continue
            x = eq(b['buf'], b['eqs'])
            if b['cp']: x = comp(x, **b['cp'])
            if b['pump'] and s.kicks: x = x * s.duck(b['pump'])
            m, d = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2 * b['width']; a = (b['pan'] + 1) * math.pi / 4
            x = np.vstack([(m + d) * math.cos(a), (m - d) * math.sin(a)]) * 1.414
            # gain is how loud the section sits next to the tune (0), measured the way an ear weighs it, not a guess
            lv = meter.integrated_loudness(x[:, :L].T); k2 = 10 ** ((b['gain'] - 30 - lv) / 20) if np.isfinite(lv) else 0
            x *= k2; s.stems[k] = b['gain']; dry += x; wet += x * b['send']
        ir = room(*rooms) if isinstance(rooms, tuple) else room(rooms)
        w = np.vstack([fftconvolve(eq(wet, [('hp', 180), ('high', 7000, -3)])[c], ir[c])[:s.n] for c in (0, 1)]); y = dry + w
        if s.loop:
            body = y[:, :L].copy(); r = y[:, L:]; k = min(L, r.shape[1]); body[:, :k] += r[:, :k]; y = np.concatenate([body] * 3, 1)
        y = eq(y, [('hp', 32)] + list(master))
        if width != 1: m, d = (y[0] + y[1]) / 2, (y[0] - y[1]) / 2 * width; y = np.vstack([m + d, m - d])
        part = (lambda z: z[:, L:2 * L]) if s.loop else (lambda z: z)
        y *= 10 ** ((-17 - meter.integrated_loudness(part(y).T)) / 20)
        y = comp(y, thr=-14, ratio=1.8, at=0.03, rl=0.25, knee=10)
        for _ in range(4):
            z = limit(y); d = lufs - meter.integrated_loudness(part(z).T)
            if abs(d) < 0.08: break
            y *= 10 ** (d / 20)
        z = limit(y); pre = int(0.5 * SR)
        if s.loop: z = z[:, L - pre:2 * L + pre]
        else:
            a = np.abs(z).max(0); z = z[:, :min(z.shape[1], int(np.nonzero(a > 0.004)[0][-1]) + int(0.3 * SR))]; s.len = z.shape[1] / SR   # end when it has rung out
            q = int(2.5 * SR); z[:, -q:] *= np.linspace(1, 0, q) ** 1.5; z[:, :64] *= np.linspace(0, 1, 64)
        return z

    def duck(s, amount, rel=0.17):
        g = np.ones(s.n); m = int(rel * 1.9 * SR); u = np.arange(m) / m; shape = 1 - amount * (1 - u ** 1.6)
        for t in s.kicks:
            i = int(t * SR); j = min(s.n, i + m)
            if j > i: g[i:j] = np.minimum(g[i:j], shape[:j - i])
        from scipy.ndimage import uniform_filter1d
        return uniform_filter1d(g, 220)

    def save(s, z, extra=None):
        path = os.path.join(OUT, s.id + '.wav'); sf.write(path, z.T, SR, subtype='PCM_24')
        meta = dict(id=s.id, bpm=s.bpm, beats=s.beats, bars=s.bars, loop=s.loop, pre=0.5 if s.loop else 0, len=round(int(round(s.len * SR)) / SR, 6), tune=s.score, stems=s.stems)
        meta.update(extra or {}); json.dump(meta, open(path[:-4] + '.json', 'w')); print(s.id, 'len', meta['len'], flush=True); return path
