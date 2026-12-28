#!/usr/bin/env python3
"""The ball hitting the post, made in code (card M52, Dec 2026).

    python3 scripts/sfx/post.py            # writes public/sfx/match-post.mp3

The match's post is two plain tones made by the phone. This is a proper hit:
  - the ball: a short leather thud, first and lowest;
  - the metal: an aluminium tube has a handful of notes that are not in tune
    with each other; the high ones die at once, the low "donk" rings on, and
    each is two notes a hair apart, so it shimmers;
  - the net clips rattling, very quiet, after it.

Not used by the match yet: it waits on the Sound Lab's compare page for a yes.
No samples: numpy maths, own work, CC0. Needs python3, numpy, scipy, ffmpeg.
"""
import importlib.util, os, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("arcade", os.path.join(HERE, "arcade.py"))
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)
SR = A.SR
rng = np.random.default_rng(20261228)  # fixed: the same file every run

# note (Hz), how loud, how long it rings (s)
TUBE = [(286, 0.75, 0.30), (612, 1.0, 0.34), (1043, 0.62, 0.24), (1587, 0.42, 0.16),
        (2214, 0.30, 0.10), (3170, 0.22, 0.06), (4460, 0.14, 0.035)]


def post():
    dur = 1.2
    t = A.t_axis(dur)
    ball = A.sweep_sine(170, 70, dur, 0.03) * np.exp(-t / 0.05) * 0.9
    slap = A.lowpass(rng.standard_normal(len(t)), 2200, 2) * np.exp(-t / 0.005) * 0.8
    metal = np.zeros(len(t))
    for f, g, ring in TUBE:
        a, b = rng.uniform(0, 2 * np.pi, 2)
        metal += g * np.exp(-t / ring) * (np.sin(2 * np.pi * f * t + a) + 0.7 * np.sin(2 * np.pi * f * 1.0045 * t + b)) / 1.7
    metal *= np.minimum(1, t / 0.0012)
    rattle = A.bandpass(rng.standard_normal(len(t)), 3500, 7500, 2)
    rattle *= np.clip((t - 0.05) / 0.05, 0, 1) * np.exp(-t / 0.16) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * t)) * 0.05
    return A.level(A.fade(ball + slap + metal + rattle, 0.4, 120), -14.0)


def main():
    name = "match-post"
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, name + ".wav")
        A.write_wav(wav, post())
        mp3 = os.path.join(A.OUT, name + ".mp3")
        A.to_mp3(wav, mp3, 96)
    row = {"name": name, "file": f"/sfx/{name}.mp3", "duration": A.duration(mp3),
           "kb": round(os.path.getsize(mp3) / 1024, 1), "purpose": "Ball hits the post or bar (waiting on the Sound Lab, not in the match yet)",
           "prompt": "Made in code: scripts/sfx/post.py (own work, CC0)."}
    A.update_manifest([row])
    print(f"{name}.mp3  {row['duration']} s  {row['kb']} KB")


if __name__ == "__main__":
    main()
