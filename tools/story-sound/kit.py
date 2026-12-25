"""Small tools for the sounds of the story mode "Half Each": noise, filters, rooms, voices, loops, levels, files.

Everything here is numpy maths. Nothing is downloaded and nothing is played: sounds go to disk and are measured by
measure.py. Fixed seeds, so the same files come out every time.
"""
import os, subprocess, tempfile, wave
import numpy as np
from scipy import signal

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "public", "sfx")


def rng(seed):
    return np.random.default_rng([20261225, seed])


def n_of(sec):
    return int(round(sec * SR))


def t_axis(sec):
    return np.arange(n_of(sec)) / SR


def db(x):
    return 10 ** (np.asarray(x, dtype=float) / 20)


# ── noise and filters. With loop=True the sound is treated as a ring: its end runs into its start, so a filtered loop
#    has no seam to hide.
def white(n, r):
    return r.standard_normal(n)


def shape(x, gain, loop=False):
    """Shape a sound by a gain curve over frequency (zero phase). gain(f) -> gain."""
    n = len(x)
    m = n if loop else int(2 ** np.ceil(np.log2(n + SR // 4)))
    X = np.fft.rfft(x, m)
    f = np.fft.rfftfreq(m, 1 / SR)
    return np.fft.irfft(X * gain(np.maximum(f, 1e-3)), m)[:n]


def lp(x, fc, order=2, loop=False):
    return shape(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)), loop)


def hp(x, fc, order=2, loop=False):
    return shape(x, lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * order)), loop)


def bp(x, lo, hi, order=2, loop=False):
    return shape(x, lambda f: 1 / np.sqrt(1 + (lo / f) ** (2 * order)) / np.sqrt(1 + (f / hi) ** (2 * order)), loop)


def curve(points):
    """A gain curve through (Hz, dB) points, straight lines on a log scale: how a real place's noise falls away."""
    fs = np.log2([p[0] for p in points]); ds = np.array([p[1] for p in points], float)
    return lambda f: 10 ** (np.interp(np.log2(np.maximum(f, 1)), fs, ds) / 20)


def slow(n, r, fc, loop=True):
    """A slow random wander around 0, about -1..1, that changes no faster than fc Hz."""
    m = n if loop else n * 2
    f = np.fft.rfftfreq(m, 1 / SR)
    k = int(np.searchsorted(f, fc * 4)) + 2
    S = np.zeros(len(f), complex)
    w = np.exp(-0.5 * (f[:k] / fc) ** 2); w[0] = 0
    S[:k] = (r.standard_normal(k) + 1j * r.standard_normal(k)) * w
    y = np.fft.irfft(S, m)[:n]
    return y / (np.std(y) * 2.2 + 1e-12)


def reson(x, freqs, decays, gains):
    """Ring a body: a sum of damped modes (Hz, seconds to fall 60 dB, gain) struck by x."""
    y = np.zeros(len(x))
    for f0, t60, g in zip(freqs, decays, gains):
        if f0 >= SR / 2.2:
            continue
        rad = 10 ** (-3 / (t60 * SR)); w = 2 * np.pi * f0 / SR
        y += signal.lfilter([g * np.sin(w)], [1, -2 * rad * np.cos(w), rad * rad], x)
    return y


def env(n, a=0.002, d=0.1, curve_=1.0, hold=0.0):
    """Attack (linear) then hold, then exponential fall (d = seconds to fall to 1/e)."""
    t = np.arange(n) / SR
    y = np.where(t < a, t / max(a, 1e-6), np.exp(-np.maximum(t - a - hold, 0) / d))
    return y ** curve_


def fades(x, a=0.002, z=0.01):
    y = np.array(x, float)
    i, o = min(len(y), n_of(a)), min(len(y), n_of(z))
    if i > 1:
        y[:i] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, i))
    if o > 1:
        y[-o:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, o))
    return y


def add(buf, x, at, gain=1.0, loop=False):
    """Mix x into buf at `at` seconds. loop: what runs off the end comes back in at the start."""
    i = n_of(at)
    if loop:
        idx = (i + np.arange(len(x))) % len(buf)
        np.add.at(buf, idx, x * gain)
        return buf
    if i < 0:
        x = x[-i:]; i = 0
    m = min(len(x), len(buf) - i)
    if m > 0:
        buf[i:i + m] += x[:m] * gain
    return buf


def norm(x, peak=1.0):
    return x / (np.abs(x).max() + 1e-12) * peak


def rms(x):
    return float(np.sqrt(np.mean(np.asarray(x) ** 2)) + 1e-12)


def resample(x, ratio):
    """Play faster (ratio > 1, higher) or slower."""
    n = int(len(x) / ratio)
    return np.interp(np.arange(n) * ratio, np.arange(len(x)), x)


# ── a room: a short pattern of first echoes, then a tail whose highs die first
def room(sec, r, bright=4000, size=0.012, early=7, wet_low=200):
    n = n_of(sec * 1.15)
    t = np.arange(n) / SR
    tail = np.zeros(n)
    for lo, hi, k in ((wet_low, 500, 1.0), (500, 1500, 0.9), (1500, 4000, 0.65), (4000, 9000, 0.4)):
        if lo > bright:
            continue
        tail += bp(r.standard_normal(n), lo, min(hi, max(bright, lo * 1.5)), 2) * np.exp(-6.9 * t / (sec * k))
    tail *= np.clip(t / (size * 2.2), 0, 1) ** 1.5
    tail = tail / (np.sqrt(np.sum(tail ** 2)) + 1e-12)
    ir = np.zeros(n)
    for i in range(early):
        at = size * (1 + i * 0.8 + r.uniform(-0.25, 0.25))
        k = n_of(at)
        if k < n:
            ir[k] += (0.55 ** i) * r.choice([-1, 1]) * 0.5
    ir = lp(ir, bright, 1) + tail * 0.9
    return ir / (np.sqrt(np.sum(ir ** 2)) + 1e-12)


def verb(x, ir, wet=0.3, loop=False, tail=True):
    if loop:
        n = len(x); m = np.zeros(n); k = len(ir)
        for s in range(0, k, n):
            seg = ir[s:s + n]; m[:len(seg)] += seg
        w = np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(m), n)
        return x + wet * w
    w = signal.fftconvolve(x, ir)
    d = np.zeros(len(w)); d[:len(x)] = x
    y = d + wet * w
    return y if tail else y[:len(x)]


# ── people: a throat (pulses at the pitch) through a mouth (moving resonances) with breath and hiss
VOWELS = {"a": (730, 1200, 2500, 3400), "o": (480, 830, 2450, 3300), "e": (530, 1840, 2500, 3500), "i": (300, 2200, 2950, 3600),
          "u": (330, 900, 2250, 3200), "@": (510, 1450, 2450, 3400), "A": (640, 1080, 2450, 3350), "y": (270, 2250, 3000, 3600), "w": (300, 620, 2250, 3200)}


def glottis(f0, r, rough=0.012, tilt=1.0):
    """The buzz of a throat following a pitch curve (Hz per sample): pulses that are never quite even."""
    n = len(f0)
    jit = 1 + rough * slow(n, r, 14, loop=False) + rough * 0.5 * slow(n, r, 45, loop=False)
    ph = np.cumsum(f0 * jit) / SR
    fr = ph % 1.0
    # a rounded pulse: opens slowly, shuts fast
    op = 0.62
    g = np.where(fr < op, 0.5 - 0.5 * np.cos(np.pi * fr / op), np.cos(np.pi / 2 * np.clip((fr - op) / 0.16, 0, 1)))
    d = np.diff(g, prepend=g[0]) * SR / 400
    return lp(d, 3200 * tilt, 1)


def mouth(src, marks, r, speaker=1.0, widths=(80, 100, 150, 220), gains=(1.0, 0.7, 0.35, 0.16)):
    """Run a source through vowels that move: marks = [(seconds, vowel)], straight lines between them. (Mouths side by
    side: for shouts and crowds. talk() below is the careful one.)"""
    ts = [m[0] for m in marks]
    F = np.array([VOWELS[m[1]] for m in marks], float) * speaker
    out = np.zeros(len(src)); tt = np.arange(0, len(src), HOP) / SR
    for k in range(4):
        out += gains[k] * _ring(src, np.interp(tt, ts, F[:, k]), np.full(len(tt), widths[k] * speaker), side=True)
    return out


HOP = 220


def _ring(x, freqs, widths, side=False):
    """One resonance that moves, a new setting every 5 ms. side: for mouths side by side; otherwise in a row (0 dB at the bottom)."""
    y = np.empty(len(x)); zi = np.zeros(2)
    for j, s in enumerate(range(0, len(x), HOP)):
        w = 2 * np.pi * freqs[j] / SR; rad = np.exp(-np.pi * widths[j] / SR); a1 = -2 * rad * np.cos(w); a2 = rad * rad
        b0 = (1 - rad) * np.sqrt(1 - 2 * rad * np.cos(2 * w) + rad * rad) if side else 1 + a1 + a2
        y[s:s + HOP], zi = signal.lfilter([b0], [1, a1, a2], x[s:s + HOP], zi=zi)
    return y


#        where the tongue goes for a consonant (second and third resonance), the pitch of its puff of air
PLACE = {"lips": (900, 2300, 900), "teeth": (1750, 2650, 4200), "back": (2050, 2350, 1900)}


def talk(syllables, r, f0, rate=5.0, speaker=1.0, tune=None, breath=0.05):
    """Nonsense in the shape of English: stops, hisses, hums and short vowels, at talking speed, on a falling tune.
    This is what makes a room sound like people talking rather than people singing: most of talk is not vowel.
    tune: pitch marks [(share of the phrase, times f0)]."""
    P = {k: [] for k in ("t", "f1", "f2", "f3", "av", "ah", "af", "fc")}
    now = [0.03]; cur = dict(f1=500, f2=1500, f3=2500, av=0, ah=0, af=0, fc=3000); stress = []
    def put(dt, **kw):
        cur.update(kw); now[0] += dt
        for k in cur: P[k].append(cur[k])
        P["t"].append(now[0])
    put(0)
    vowels = "aoeiu@A@@eA"
    for i in range(syllables):
        hit = r.random() < 0.36 or i == syllables - 1; slow_ = 5.0 / rate
        F = np.array(VOWELS[vowels[r.integers(len(vowels))]][:3], float) * speaker * r.uniform(0.95, 1.05, 3)
        if not hit: F = 0.55 * F + 0.45 * np.array((500, 1450, 2450)) * speaker
        kind = r.choice(["voiced", "stop", "hiss", "hum", "glide", "none"], p=[.24, .22, .19, .16, .14, .05]); pl = PLACE[["lips", "teeth", "teeth", "back"][r.integers(4)]]
        loc = dict(f2=pl[0] * speaker, f3=pl[1] * speaker)
        if kind == "voiced": put(.018, av=.12, f1=230, **loc); put(.045 * slow_, av=.10); put(.004, af=.35, fc=pl[2]); put(.008, af=0, av=.7)
        elif kind == "stop": put(.012, av=0, f1=300, **loc); put(.060 * slow_); put(.003, af=.8, fc=pl[2]); put(.010, af=.1, ah=.5); put(r.uniform(.015, .045), ah=.35, af=0); put(.006, av=.7, ah=.1)
        elif kind == "hiss": s_ = r.random(); put(.016, av=.04, af=.55 * (1 if s_ < .6 else .35), fc=5600 if s_ < .6 else 2900 if s_ < .8 else 4300, f1=300, **loc); put(r.uniform(.05, .10) * slow_); put(.012, af=0, av=.6)
        elif kind == "hum": put(.014, av=.34, f1=270, f2=1150, f3=2300); put(r.uniform(.035, .065) * slow_); put(.008, av=.6)
        elif kind == "glide": g = VOWELS["wy"[r.integers(2)]] if r.random() < .5 else (360, 1250, 2300 if r.random() < .5 else 1700); put(.022, av=.45, f1=g[0], f2=g[1], f3=g[2]); put(.03)
        stress.append((now[0] + .03, hit))
        put(.024, f1=F[0], f2=F[1], f3=F[2], av=1.0 if hit else .62, ah=breath)
        put((r.uniform(.07, .13) if hit else r.uniform(.02, .06)) * slow_, av=(.9 if hit else .5))
        if r.random() < .30:
            c = r.random()
            if c < .4: put(.014, av=0, ah=0, **loc); put(.045)
            elif c < .75: put(.016, av=.3, f1=280, f2=1200); put(.04)
            else: put(.02, av=.03, af=.4, fc=5400); put(.05); put(.012, af=0)
    put(.05, av=0, ah=0, af=0); put(.05)
    L = now[0]; n = n_of(L); t = np.arange(n) / SR; tt = np.arange(0, n, HOP) / SR
    g = lambda k, at=t: np.interp(at, P["t"], P[k])
    u = t / L; p = np.interp(u, *zip(*(tune or [(0, 1.12), (.25, 1.08), (.8, .92), (1, .74)])))
    for at, hit in stress: p = p + (r.uniform(.08, .26) if hit else r.uniform(-.03, .05)) * np.exp(-0.5 * ((t - at) / .055) ** 2)
    src = glottis(f0 * p, r, .022) * g("av") + .05 * white(n, r) * (g("ah") * 4 + breath * g("av"))
    x = src
    for k, bw in (("f1", 85), ("f2", 105), ("f3", 160)): x = _ring(x, g(k, tt), np.full(len(tt), bw * speaker))
    x = _ring(x, np.full(len(tt), 3500 * speaker), np.full(len(tt), 260.0)); x = np.diff(x, prepend=0) * 9 + x * .35
    hiss = np.zeros(n); af = g("af"); wn = white(n, r)
    for fc in (900, 1900, 2900, 4200, 5600): hiss += bp(wn, fc * .72, fc * 1.45, 2) * af * np.exp(-0.5 * (np.log2(g("fc") / fc) / .3) ** 2)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
    return x + hiss * 1.15


# ── levels and files
def soft_limit(x, peak_db=-1.0, knee=0.7):
    lim = db(peak_db); k = knee * lim; a = np.abs(x)
    over = a > k
    y = np.array(x, float)
    y[over] = np.sign(x[over]) * (k + (lim - k) * np.tanh((a[over] - k) / (lim - k)))
    return y


def write_wav(path, x):
    x = np.asarray(x, float)
    ch = 1 if x.ndim == 1 else x.shape[1]
    d = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())


def read(path, mono=True):
    """Any sound file as numbers, through ffmpeg."""
    ch = 1 if mono else 2
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], capture_output=True, check=True)
    x = np.frombuffer(p.stdout, "<f4").astype(float)
    return x if mono else x.reshape(-1, 2)


def lufs(path):
    """Integrated loudness, loudest short stretch (3 s), true peak: by ffmpeg's own meter."""
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=verbose", "-f", "null", "-"], capture_output=True, text=True)
    I = pk = lra = None
    for ln in p.stderr.splitlines():
        s = ln.strip()
        if s.startswith("I:"): I = float(s.split()[1])
        elif s.startswith("Peak:"): pk = float(s.split()[1]) if s.split()[1] != "-inf" else -120.0
        elif s.startswith("LRA:"): lra = float(s.split()[1])
    return I, lra, pk


def loudness(x):
    """LUFS of a sound held in memory (anything under 3 s is repeated so the meter can read it)."""
    y = np.asarray(x, float)
    if len(y) < 3 * SR:
        y = np.tile(y, (int(np.ceil(3 * SR / len(y))),) + (1,) * (y.ndim - 1))
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "a.wav"); write_wav(p, np.clip(y, -1, 1)); return lufs(p)[0]


def to_lufs(x, target, peak_db=-3.0):
    """Set a loop's loudness; peaks are softened, never cut."""
    x = np.asarray(x, float); x = x / (np.abs(x).max() + 1e-12) * 0.5
    x = x * db(target - loudness(x))
    return soft_limit(x, peak_db)


def to_peak(x, peak_db):
    return norm(np.asarray(x, float), db(peak_db))


def mp3(x, name, kbps=64, out=OUT, rate=SR):
    os.makedirs(out, exist_ok=True)
    path = os.path.join(out, name + ".mp3")
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "a.wav"); write_wav(p, x)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", p, "-ar", str(rate), "-codec:a", "libmp3lame", "-b:a", f"{kbps}k", "-map_metadata", "-1", "-id3v2_version", "0", "-write_xing", "0", path], check=True)
    return path


PRE = 0.25


def mp3_loop(x, name, kbps=64, out=OUT, rate=SR):
    """A loop is stored with a bit of its own end before it and a bit of its own start after it: the game loops from
    PRE to PRE + length, so what an MP3 adds at its two ends is never heard."""
    k = n_of(PRE)
    return mp3(np.concatenate([x[-k:], x, x[:k]]), name, kbps, out, rate)
