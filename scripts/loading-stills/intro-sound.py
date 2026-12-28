#!/usr/bin/env python3
"""
THE OPENING'S SOUND (card B3, lib/star/loading/introSound.ts): one track for each of the three openings, made here from
the game's own things only: the notes and instruments of tools/cutscene-music/make_beds.py (written for Knowitball) and
crowd recordings already in public/sfx. Nothing is downloaded.

    python3 scripts/loading-stills/intro-sound.py [icon|lift|roar]        (needs numpy, scipy, av, ffmpeg)

Writes public/star/loading/intro-sound-<name>.mp3. Times are the picture's own, from the lights coming up
(components/star/loading/curtain.css and trophies.css):

    0-1.3 s    a low swell and the crowd rising out of the dark
               lift: a drum roll and strings climbing with the cup (0.38 on)
               roar: the floodlights, three clunks (0.34, 0.60, 0.86), and the ball swinging up
    1.0-1.3    the shimmer on the glint
    1.38       the title lands: the hit (introSound.ts INTRO_SOUND.hit)
    to 5.3     the chord and the crowd die away
    5.5-7.1    apart from the track: the soft flash of the last beat (INTRO_SOUND.flash)
"""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[2]
sys.path.append(str(ROOT / "tools/cutscene-music"))
from make_beds import SR, brass, bass, hz, reverb, strings, swell, timpani, tom  # noqa: E402

HIT, END, FLASH, TOTAL = 1.38, 5.3, 5.5, 7.1
N = int(TOTAL * SR)
rng = np.random.default_rng(28)


def recording(name):
    """A game sound as stereo samples."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / f"public/sfx/{name}.mp3"), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float)


def band(x, lo=None, hi=None):
    if lo: x = sosfilt(butter(2, lo, "high", fs=SR, output="sos"), x)
    if hi: x = sosfilt(butter(2, hi, "low", fs=SR, output="sos"), x)
    return x


def line(*pts):
    """A volume line through (seconds, level) points, over the whole file."""
    t = np.arange(N) / SR
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])


class Mix:
    def __init__(self):
        self.dry, self.wet = np.zeros((2, N)), np.zeros((2, N))

    def add(self, x, at, gain=1.0, pan=0.0, room=0.35):
        x = np.atleast_2d(x)
        if x.shape[0] == 1: x = np.vstack([x[0] * np.sqrt((1 - pan) / 2), x[0] * np.sqrt((1 + pan) / 2)]) * np.sqrt(2)
        i = int(at * SR); j = min(N, i + x.shape[1])
        if j <= i: return
        self.dry[:, i:j] += x[:, : j - i] * gain * (1 - room)
        self.wet[:, i:j] += x[:, : j - i] * gain * room

    def out(self):
        # the hall: a different size each side, so it is wide
        w = np.vstack([reverb(self.wet[0], 1.0, 1.0), reverb(self.wet[1], 1.0, 1.07)])
        x = self.dry + w * 0.9
        x = np.vstack([band(c, 28) for c in x])
        # the track is out by END; the last beat's flash is its own piece
        x *= line((0, 0), (0.03, 1), (4.3, 1), (END, 0), (FLASH - 0.01, 0), (FLASH, 1), (TOTAL - 0.35, 1), (TOTAL, 0))
        # one loudness for all three, then a soft ceiling
        x *= 0.92 / np.abs(x[:, int(HIT * SR):int((HIT + 0.4) * SR)]).max()
        return np.tanh(x * 1.35) / np.tanh(1.35) * 0.66


def shimmer(notes, spread, decay=1.3):
    """Small bells, one after the other, high up: light running along metal."""
    n = int((spread + decay * 2.2) * SR); out = np.zeros((2, n)); t = np.arange(n) / SR
    for i, m in enumerate(notes):
        at = spread * i / max(1, len(notes) - 1); k = int(at * SR); u = t[: n - k]; f = hz(m)
        b = (np.sin(2 * np.pi * f * u) + 0.35 * np.sin(2 * np.pi * f * 2.76 * u) * np.exp(-u * 5)) * np.exp(-u * 3 / decay) * np.minimum(1, u / 0.004)
        p = 0.7 * np.sin(i * 2.1)
        out[0, k:] += b * np.sqrt((1 - p) / 2); out[1, k:] += b * np.sqrt((1 + p) / 2)
    return out * 0.09


def boom(vel=1.0, f0=92, f1=38, decay=2.6):
    t = np.arange(int(1.9 * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 16)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * decay) + band(rng.standard_normal(len(t)), 60, 1400) * np.exp(-t * 38) * 0.5) * vel * 0.55 * np.minimum(1, t / 0.002)


def whoosh(dur, peak, lo=300, hi=3400):
    """Air: noise whose tone opens towards `peak` (0-1 of the way)."""
    n = int(dur * SR); t = np.linspace(0, 1, n); x = rng.standard_normal(n)
    e = np.where(t < peak, (t / peak) ** 2.2, np.clip((1 - t) / (1 - peak), 0, 1) ** 1.6)
    a, b = band(x, lo, 900), band(x, 900, hi)
    return (a * e + b * e ** 2.4) * 0.3


def clunk(vel=1.0):
    """A bank of floodlights coming on: a heavy switch, then the hum."""
    t = np.arange(int(1.0 * SR)) / SR
    x = np.sin(2 * np.pi * (58 + 60 * np.exp(-t * 40)) * t) * np.exp(-t * 11)
    for f, g, d in ((311, .30, 26), (742, .22, 34), (1490, .16, 44), (2630, .10, 60)): x = x + np.sin(2 * np.pi * f * t) * np.exp(-t * d) * g
    x += band(rng.standard_normal(len(t)), 500, 5000) * np.exp(-t * 90) * 0.7
    x += (np.sin(2 * np.pi * 100 * t) + 0.5 * np.sin(2 * np.pi * 200 * t)) * np.exp(-t * 4) * 0.07 * np.minimum(1, t / 0.03)
    return x * vel * 0.42


def climb(m0, m1, dur, vel):
    """Strings sliding up from one note to another, louder as they go."""
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    f = hz(m0) * (hz(m1) / hz(m0)) ** (u ** 1.25)
    x = sum(2 * ((np.cumsum(f * (1 + d)) / SR) % 1.0) - 1 for d in (-0.006, 0.0, 0.007))
    return band(x, 120, 3200) * (0.12 + 0.88 * u ** 1.8) * np.minimum(1, (dur - t) / 0.03) * vel * 0.1


def common(m, crowd, hit_crowd, vel=1.0, cheer=0.5):
    # out of the dark: a low D and A, and the ground filling up
    low = bass(26, 2.2) + bass(33, 2.2) * 0.5
    m.add(low * np.interp(np.arange(len(low)) / SR, [0, 1.3, 1.45, 2.4], [0.0, 1.0, 0.7, 0.5]), 0, 0.8, room=0.2)
    for note, pan in ((38, -0.3), (45, 0.3), (50, 0.0)):
        s = strings(note, 1.0, 0.8, 1500); m.add(s * np.minimum(1, np.arange(len(s)) / SR / 1.3) ** 1.5, 0.05, 0.9, pan, 0.5)
    c = recording(crowd); reps = int(np.ceil(N / c.shape[1])); c = np.hstack([c] * reps)[:, :N]
    far = np.vstack([band(x, 140, 1500) for x in c])
    m.add(far * line((0, 0.06), (1.3, 0.55), (1.6, 0.6), (3.0, 0.3), (END, 0), (TOTAL, 0)), 0, 0.9, room=0.2)
    # the crowd as it lands
    h = recording(hit_crowd); t = np.arange(h.shape[1]) / SR
    m.add(h * np.interp(t, [0, 0.12, 0.7, 3.6], [0, 1, 0.8, 0]), HIT - 0.05, cheer, room=0.25)
    # the breath in, and the hit
    m.add(swell(HIT, 1.0), 0, 0.85 * vel, room=0.3)
    m.add(boom(1.0), HIT, 1.0 * vel, room=0.15)
    m.add(timpani(38, 1.0), HIT, 0.9 * vel, room=0.35)


def last_beat(m):
    m.add(whoosh(0.9, 0.28, 260, 5200), FLASH, 0.8, room=0.4)
    m.add(shimmer([86, 90, 93, 98], 0.16, 0.8), FLASH + 0.1, 0.9, room=0.5)


def icon():
    m = Mix(); common(m, "story-crowd-big", "crowd-cheer-small", 0.95, 0.45)
    m.add(shimmer([81, 86, 88, 90, 93, 98], 0.34, 1.5), 0.98, 1.2, room=0.5)
    # a warm major chord, opening upwards
    for note, pan, at in ((50, -0.4, 0), (57, 0.4, 0), (62, -0.1, 0), (66, 0.2, 0.02)): m.add(brass(note, 1.5, 0.8), HIT + at, 0.85, pan, 0.45)
    for note, pan in ((62, -0.5), (66, 0.5), (69, 0.0), (74, 0.2)): m.add(strings(note, 2.3, 0.7, 3400), HIT - 0.1, 0.8, pan, 0.55)
    return m


def lift():
    m = Mix(); common(m, "story-crowd-big", "crowd-cheer-stadium", 0.95, 0.6)
    # the drum roll under the rise: closer and louder until it gets there
    t, k = 0.38, 0
    while t < HIT - 0.03:
        u = (t - 0.38) / (HIT - 0.38); m.add(tom(43, 1.0), t, 0.16 + 0.5 * u ** 1.6, 0.3 * (-1) ** k, 0.3); t += 0.085 - 0.03 * u; k += 1
    for a, b, p in ((50, 62, -0.5), (57, 69, 0.5), (62, 74, 0.0)): m.add(climb(a, b, HIT - 0.42, 1.0), 0.42, 1.1, p, 0.4)
    m.add(shimmer([86, 90, 93, 98], 0.2, 1.5), 1.2, 1.1, room=0.5)
    # the fanfare: up the chord, as the cup stays up there
    for at, notes in ((0, (50, 57, 62, 66)), (0.42, (57, 62, 66, 69)), (0.62, (62, 66, 69, 74))):
        for i, note in enumerate(notes): m.add(brass(note, 0.36 if at < 0.6 else 1.3, 0.8), HIT + at, 0.62, (-0.5, 0.5, -0.15, 0.2)[i], 0.45)
    m.add(timpani(45, 0.7), HIT + 0.42, 0.6, 0.2); m.add(timpani(38, 0.9), HIT + 0.62, 0.8, -0.1)
    for note, pan in ((62, -0.5), (69, 0.5), (74, 0.0), (78, 0.2)): m.add(strings(note, 2.3, 0.7, 3800), HIT, 0.7, pan, 0.55)
    # the confetti cannons, left then right
    for at, p in ((0, -0.7), (0.05, 0.7)): m.add(band(rng.standard_normal(int(0.4 * SR)), 200, 4200) * np.exp(-np.arange(int(0.4 * SR)) / SR * 16) * 0.4, HIT + at, 0.7, p, 0.35)
    return m


def roar():
    m = Mix(); common(m, "match-crowd", "crowd-cheer-stadium", 1.1, 0.85)
    for at, p, v in ((0.34, 0.0, 0.8), (0.60, 0.0, 0.9), (0.86, 0.0, 1.0)): m.add(clunk(v), at, 1.0, p, 0.45)
    m.add(whoosh(0.95, 0.88, 200, 3800), 0.5, 1.0, 0.3, 0.3)
    m.add(boom(0.9, 70, 31, 1.7), HIT + 0.02, 0.9, room=0.1)
    # darker underneath, then it opens: D, G, D
    for at, dur, notes in ((0, 0.75, (38, 50, 57, 62)), (0.72, 0.5, (43, 55, 59, 67)), (1.2, 1.2, (38, 57, 66, 74))):
        for i, note in enumerate(notes): m.add(brass(note, dur, 0.9), HIT + at, 0.72, (0.0, -0.5, 0.5, 0.1)[i], 0.45)
    m.add(timpani(43, 0.9), HIT + 0.72, 0.6, -0.2); m.add(timpani(38, 1.0), HIT + 1.2, 0.8, 0.1)
    for note, pan in ((50, -0.5), (57, 0.5), (66, 0.0)): m.add(strings(note, 2.4, 0.8, 3000), HIT, 0.8, pan, 0.55)
    m.add(shimmer([78, 81, 86, 90, 93, 98], 0.26, 1.6), HIT - 0.04, 1.1, room=0.5)
    # the whole ground's phones and cameras
    s = recording("cut-camera-shutters"); m.add(s, HIT + 0.05, 0.3, room=0.4)
    return m


if __name__ == "__main__":
    for name, make in (("icon", icon), ("lift", lift), ("roar", roar)):
        if len(sys.argv) > 1 and name not in sys.argv[1:]: continue
        m = make(); last_beat(m); x = m.out()
        out = ROOT / f"public/star/loading/intro-sound-{name}.mp3"
        with tempfile.NamedTemporaryFile(suffix=".wav") as w:
            wavfile.write(w.name, SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", w.name, "-c:a", "libmp3lame", "-b:a", "72k", "-joint_stereo", "1", "-map_metadata", "-1", str(out)], check=True)
        print(out.name, round(out.stat().st_size / 1024), "KB")
