"""What every world's sounds are made with: ringing notes, puffs of noise, thumps, an echo, and a way to save them. OUT is the first word on the command line."""
import subprocess, sys, os
import numpy as np

SR = 44100; OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(11)
T = lambda s: np.arange(int(SR * s)) / SR

def ring(dur, notes, wob=0.0):
    """notes: (hertz, loudness, seconds to die away to a thousandth)"""
    t = T(dur); y = np.zeros_like(t)
    for f, a, d in notes: y += a * np.sin(2 * np.pi * f * t * (1 + wob * np.exp(-t * 40)) + R.uniform(0, 6.28)) * np.exp(-6.9 * t / d)
    return y
def band(y, lo, hi, soft=0.25):
    F = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); lf = np.log2(np.maximum(f, 1)); g = 1 / (1 + np.exp(-(lf - np.log2(lo)) / soft)) / (1 + np.exp((lf - np.log2(hi)) / soft)); return np.fft.irfft(F * g, len(y))
def hiss(dur, lo, hi, d, attack=0.0015):
    t = T(dur); y = band(R.normal(0, 1, len(t)), lo, hi); y /= np.abs(y).max() + 1e-9; return y * np.exp(-6.9 * t / d) * np.minimum(1, t / attack)
def thump(dur, f0, f1, d, drop=0.03): t = T(dur); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / drop)) / SR) * np.exp(-6.9 * t / d) * np.minimum(1, t / 0.0012)
def mix(*parts):
    n = max(len(p[0]) + int(p[2] * SR) for p in parts); y = np.zeros(n)
    for p, g, at in parts: i = int(at * SR); y[i:i + len(p)] += p * g
    return y
def garden(y, wet=0.10):
    """The slap off the fences and the house: a few early copies and a short dull tail."""
    tail = int(0.5 * SR); out = np.concatenate([y, np.zeros(tail)]); dull = band(np.concatenate([y, np.zeros(tail)]), 120, 2600)
    for at, g in ((0.017, 0.5), (0.029, 0.42), (0.043, 0.3), (0.061, 0.22), (0.088, 0.13)): i = int(at * SR); out[i:] += dull[:-i] * g * wet * 2
    n = band(R.normal(0, 1, tail), 200, 2400) * np.exp(-np.arange(tail) / SR * 16); n /= np.sqrt((n ** 2).sum()); L = len(out) + tail; F = np.fft.irfft(np.fft.rfft(dull, L) * np.fft.rfft(n, L), L)[:len(out)]; return out + F * wet * 0.55
def save(name, y, peak=0.85, kb=80, fade=0.03):
    y = np.atleast_2d(y); m = np.abs(y).max(); y = np.tanh(y / m * 1.25) / np.tanh(1.25) * peak; n = int(fade * SR); y[:, -n:] *= np.linspace(1, 0, n)
    if y.shape[0] == 1: # cut the silent end
        live = np.nonzero(np.abs(y[0]) > 0.0015)[0]; y = y[:, :min(y.shape[1], live[-1] + 400)]
    raw = (y.T * 32767).astype("<i2").tobytes(); p = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", str(y.shape[0]), "-i", "-", "-codec:a", "libmp3lame", "-b:a", f"{kb}k", "-write_xing", "0", f"{OUT}/{name}.mp3"], input=raw); assert p.returncode == 0
    print(f"{name:12s} {y.shape[1] / SR:5.2f}s {os.path.getsize(f'{OUT}/{name}.mp3') / 1024:5.1f} KB")

# a football is a hollow thing: this is the air in it answering
ball = lambda k=1.0, d=0.09: ring(0.3, [(232 * k, 1, d), (376 * k, 0.55, d * 0.8), (611 * k, 0.28, d * 0.55), (905 * k, 0.16, d * 0.4)])


def wrap(L):
    """Noise that joins up with itself after L seconds."""
    n = int(L * SR); f = np.fft.rfftfreq(n, 1 / SR); lf = np.log2(np.maximum(f, 1))
    def make(lo, hi): g = 1 / (1 + np.exp(-(lf - np.log2(lo)) / 0.5)) / (1 + np.exp((lf - np.log2(hi)) / 0.5)); F = g * (R.normal(size=len(f)) + 1j * R.normal(size=len(f))) / np.sqrt(np.maximum(f, 40)); y = np.fft.irfft(F, n); return y / y.std()
    return n, make
def lay(st, y, at, g, pan):
    """Put a sound into a loop; what runs over the end comes round to the start."""
    n = st.shape[1]; idx = (int(at * SR) + np.arange(len(y))) % n; st[0, idx] += y * g * np.sqrt(1 - pan); st[1, idx] += y * g * np.sqrt(pan)
def save_loop(name, st, level=0.5, kb=72):
    m = np.abs(st).max(); y = np.clip(st / m, -1, 1) * level; raw = np.concatenate([y, y[:, :int(.05 * SR)]], 1)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-codec:a", "libmp3lame", "-b:a", f"{kb}k", f"{OUT}/{name}.mp3"], input=(raw.T * 32767).astype("<i2").tobytes(), check=True); print(f"{name} {raw.shape[1] / SR:.2f}s {os.path.getsize(f'{OUT}/{name}.mp3') / 1024:.0f} KB")
def drip(f, d): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.9 * (t / d) ** 1.6)) / SR) * np.exp(-5.5 * t / d) * np.minimum(1, t / 0.002)
