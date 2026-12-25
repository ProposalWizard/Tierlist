"""v77: sound. Our own effects (made here, one per thing that lands on screen), our own game music, the computer voice, the final mix.
No whooshes, risers or random dings: every effect belongs to something you see (house rule RUL-KIB-010)."""
import functools, os, re, subprocess, sys
import numpy as np
from look import REPO, VID
sys.path.insert(0, os.path.join(VID, "_shared"))
import kit                                              # our drums, made in numpy  # noqa: E402
SR = 48000
_t = lambda d: np.arange(int(d * SR)) / SR
_norm = lambda x: (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
def _noise(d, lo, hi, seed=1):
    x = np.random.default_rng(seed).standard_normal(int(d * SR)); f = np.fft.rfftfreq(len(x), 1 / SR); X = np.fft.rfft(x); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
@functools.lru_cache(16)
def effect(name):
    if name in ("stamp", "boom"):                       # a rubber stamp coming down on paper; boom = the big one, for the reveal and the winner
        big = name == "boom"; t = _t(.55 if big else .3); f = (52 if big else 78) + (90 if big else 70) * np.exp(-t / .02)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (.16 if big else .055)); p = _noise(.09, 500, 5200) * np.exp(-_t(.09) / .016); x[:len(p)] += .9 * p / np.abs(p).max() * (.7 if big else 1)
        if big: k = kit.kick(.8); x[:min(len(x), len(k))] += .8 * k[:len(x)]
        return _norm(kit.room(x.copy(), .8))
    if name == "tick": t = _t(.05); return _norm(np.sin(2 * np.pi * 1450 * t) * np.exp(-t / .006) + .6 * _noise(.05, 1800, 7000, 3) / 3 * np.exp(-t / .004))      # a pen on paper
    if name == "unlock":                                # a padlock: the key turns, then the bar jumps up
        out = np.zeros(int(.42 * SR))
        for at, g in ((0, .55), (.2, 1.0)):
            t = _t(.16); y = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in ((1870, 1, .02), (3140, .7, .015), (5210, .5, .01), (420, .8, .02))); out[int(at * SR):int(at * SR) + len(y)] += g * y
        return _norm(out)
    if name == "click":                                 # a mouse button: down, then up
        out = np.zeros(int(.16 * SR))
        for at, g, f in ((0, 1.0, 2400), (.075, .6, 3100)): t = _t(.03); y = (np.sin(2 * np.pi * f * t) * np.exp(-t / .0022) + _noise(.03, 1500, 9000, 7) / 3 * np.exp(-t / .003)) * g; out[int(at * SR):int(at * SR) + len(y)] += y
        return _norm(out)
    raise KeyError(name)
GAIN = {"stamp": .42, "boom": .62, "tick": .10, "unlock": .35, "click": .30}

# ------------------------------------------------------------------ our own game music (public/star/music, written for Knowitball)
@functools.lru_cache(4)
def _music(name):
    ts = open(os.path.join(REPO, "lib", "star", "gameMusic.ts")).read(); m = re.search(rf'"{name}": {{ loop: (\w+), pre: ([\d.]+), len: ([\d.]+)', ts)
    x = read(os.path.join(REPO, "public", "star", "music", name + ".mp3"), ch=2); pre, n = int(float(m[2]) * SR), int(float(m[3]) * SR); return x[pre:pre + n] if m[1] == "true" else x
def music(name, secs):
    x = _music(name); n = int(secs * SR); return np.tile(x, (-(-n // len(x)), 1))[:n]

def read(path, a=None, d=None, ch=1, chain=None):
    """A stretch of any file as floats. chain = clean-up filters, run with half a second of lead-in so they have settled."""
    lead = min(.5, a) if a is not None and chain else 0; cmd = ["ffmpeg", "-v", "error"] + (["-ss", f"{a - lead:.3f}"] if a is not None else []) + (["-t", f"{d + lead:.3f}"] if d else []) + ["-i", path, "-vn", "-ac", str(ch), "-ar", str(SR)]
    r = subprocess.run(cmd + (["-af", chain] if chain else []) + ["-f", "f32le", "-"], capture_output=True)
    if r.returncode: raise SystemExit(f"cannot read the sound of {path}: {r.stderr.decode()[:200]}")
    x = np.frombuffer(r.stdout, np.float32); x = x.reshape(-1, ch) if ch > 1 else x; return x[int(lead * SR):].copy()
def edges(x, s=.010):
    n = min(int(s * SR), len(x) // 2)
    if n: r = np.linspace(0, 1, n, dtype=np.float32); x[:n] *= r if x.ndim == 1 else r[:, None]; x[-n:] *= r[::-1] if x.ndim == 1 else r[::-1, None]
    return x

# ------------------------------------------------------------------ the computer voice for the last messages (offline, free)
def computer_voice(text, out, voice="bf_emma"):
    if not os.path.exists(out):
        from kokoro_onnx import Kokoro
        import soundfile as sf
        K = os.path.join(REPO, ".recordings", "kokoro"); x, sr = Kokoro(f"{K}/kokoro-v1.0.onnx", f"{K}/voices-v1.0.bin").create(text, voice=voice, speed=1.12, lang="en-gb"); os.makedirs(os.path.dirname(out), exist_ok=True)
        sf.write(out + ".part.wav", x, sr); os.replace(out + ".part.wav", out)
    return out

def loudness(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
