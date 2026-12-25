#!/usr/bin/env python3
"""The starter's match sounds, made from maths (numpy): no samples, no recordings, no paid service. Ours."""
import os, subprocess, tempfile, wave
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; rng = np.random.default_rng(80)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sounds"); os.makedirs(out, exist_ok=True)
T = lambda s: np.arange(int(SR * s)) / SR
def band(x, lo, hi, n=2): return sosfilt(butter(n, [lo, hi], "bandpass", fs=SR, output="sos"), x)
def noise(s): return rng.standard_normal(int(SR * s))
def save(name, x, peak=0.8):
    x = x / np.abs(x).max() * peak
    f = min(200, len(x) // 8)
    if "loop" not in name: x[-f:] *= np.linspace(1, 0, f)
    w = tempfile.mktemp(suffix=".wav")
    with wave.open(w, "wb") as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(SR); h.writeframes((x * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", w, "-b:a", "96k", os.path.join(out, name + ".mp3")], check=True); os.remove(w)
def kick(s, f0, f1, snap):
    t = T(s); ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 45)) / SR
    return np.sin(ph) * np.exp(-t * 22) + snap * band(noise(s), 900, 5200) / 3 * np.exp(-t * 90)
save("sound-kick-hard", kick(.4, 210, 62, .9)); save("sound-kick-soft", kick(.3, 240, 95, .35), .5)
t = T(1.1); g = band(noise(1.1), 1500, 7500) * (np.exp(-t * 5) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t))) + .5 * kick(1.1, 130, 60, .1)
save("sound-net", g, .6)
def voices(s, n, lo, hi):
    """a crowd: many wavering sung vowels plus breath noise"""
    t = T(s); x = np.zeros_like(t)
    for _ in range(n):
        f = rng.uniform(lo, hi); w = np.cumsum(f * (1 + .02 * np.sin(2 * np.pi * rng.uniform(.3, 5) * t + rng.uniform(0, 6)))) / SR
        a = .5 + .5 * np.sin(2 * np.pi * rng.uniform(.1, .7) * t + rng.uniform(0, 6))
        x += a * (2 * ((w + rng.random()) % 1) - 1)
    return band(x / np.sqrt(n), 350, 1500) + .6 * band(noise(s), 400, 2200)
def loop(x, f=1.0):
    n = int(SR * f); k = np.sqrt(np.linspace(0, 1, n)); y = x[:-n].copy(); y[:n] = x[:n] * k + x[-n:] * k[::-1]; return y
save("sound-crowd-loop", loop(voices(9, 90, 110, 330)), .4)
s = 5; t = T(s); env = np.minimum(1, t / .35) * np.exp(-np.maximum(0, t - 1.4) * .7); save("sound-crowd-roar", voices(s, 130, 170, 520) * env, .85)
s = 2.2; t = T(s); save("sound-crowd-ooh", voices(s, 110, 140, 260) * np.minimum(1, t / .2) * np.exp(-np.maximum(0, t - .6) * 2), .6)
t = T(.7); save("sound-whistle", (np.sin(2 * np.pi * np.cumsum(2850 + 70 * np.sign(np.sin(2 * np.pi * 34 * t))) / SR) + .15 * band(noise(.7), 2500, 5000)) * np.minimum(1, t / .02) * np.minimum(1, (.7 - t) / .05), .4)
t = T(.9); save("sound-whoosh", band(noise(.9), 300, 2600) * np.sin(np.pi * t / .9) ** 3, .55)
t = T(1.6); save("sound-hit", np.sin(2 * np.pi * np.cumsum(38 + 90 * np.exp(-t * 14)) / SR) * np.exp(-t * 2.6) + .15 * band(noise(1.6), 80, 900) * np.exp(-t * 7), .9)
t = T(.25); save("sound-step", (np.sin(2 * np.pi * 85 * t) * np.exp(-t * 40) + .5 * band(noise(.25), 700, 3500) * np.exp(-t * 45)), .4)
t = T(1.0); beat = lambda d: np.where(t > d, np.sin(2 * np.pi * 52 * (t - d)) * np.exp(-np.maximum(0, t - d) * 20), 0); save("sound-heartbeat", beat(0.0) + .7 * beat(.28), .8)
# breath, rain, thunder, studs on concrete, and a riser that stops dead (for just before a drop)
t = T(.95); a = band(noise(.95), 900, 4200) * np.sin(np.pi * np.minimum(1, t / .95)) ** 1.6 * .6
t = T(1.35); b = (band(noise(1.35), 350, 1500) + .45 * band(noise(1.35), 1500, 3800)) * np.minimum(1, t / .08) * np.exp(-t * 2.6)
save("sound-breath", np.concatenate([a, np.zeros(int(.12 * SR)), b]), .5)
s = 9; x = .5 * band(noise(s), 1400, 9000) + .35 * band(noise(s), 250, 1200)
for _ in range(1500):
    i = rng.integers(0, len(x) - 900); n = rng.integers(180, 800); f = rng.uniform(1500, 6500); q = np.arange(n) / SR
    x[i:i + n] += rng.uniform(.4, 2.2) * np.sin(2 * np.pi * f * q) * np.exp(-q * rng.uniform(250, 900))
save("sound-rain-loop", loop(x), .4)
s = 5.5; t = T(s); env = sum(rng.uniform(.4, 1) * np.where(t > d, np.exp(-np.maximum(0, t - d) * rng.uniform(1.2, 3)), 0) for d in (0, .12, .5, 1.1, 1.7, 2.4)); save("sound-thunder", band(noise(s), 28, 170) * env + .12 * band(noise(s), 200, 1800) * np.exp(-t * 5), .85)
t = T(.12); save("sound-studs", band(noise(.12), 2200, 8000) * np.exp(-t * 95) + .5 * np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 120) + .5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 60), .45)
t = T(2.0); save("sound-riser", (band(noise(2.0), 500, 7000) * .5 + .5 * np.sin(2 * np.pi * np.cumsum(120 * 2 ** (t * 1.6)) / SR)) * (t / 2) ** 2.4, .6)
