#!/usr/bin/env python3
"""Where-are-they-now music in the Score 90 reference's style (Harry, 17 Dec 2026: "the sound effects suck";
then "Remake the sound" after we measured the reference).

What the reference does (measured on .recordings/monaco-ref/video2.mp4): one bright bell-like hit on every
kit swap and nothing else on top, a soft held chord underneath that steps every ~2.6 s, light bass, sound up to
~10 kHz. So: every sound here belongs to something on screen (RUL-KIB-010): a bell per swap, a lower darker
bell for a retired/free player, a chord step every few players, and a last ring when the question lands.

  python3 wn_music.py --swaps 1.425,2.175,... --dur 11.88 --out music.wav [--grey 9] [--question 9.3]
"""
import argparse
import numpy as np
from scipy.io import wavfile

SR = 48000


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def bell(f, dur=1.6, bright=1.0):
    t = np.arange(int(SR * dur)) / SR
    out = np.zeros_like(t)
    # a struck bell / glockenspiel: slightly inharmonic partials, higher ones die faster
    for ratio, amp, dec in ((1, 1.0, 2.2), (2.0, 0.55 * bright, 3.5), (3.0, 0.30 * bright, 5.0),
                            (4.16, 0.22 * bright, 7.0), (5.43, 0.12 * bright, 9.0), (6.8, 0.07 * bright, 12.0)):
        out += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-dec * t)
    click = np.random.default_rng(1).standard_normal(len(t)) * np.exp(-t * 300) * 0.25 * bright
    att = np.clip(t / 0.002, 0, 1)
    return (out + click) * att


def pad(notes, dur, fade=0.35):
    t = np.arange(int(SR * dur)) / SR
    out = np.zeros_like(t)
    for m in notes:
        for det in (-0.06, 0.0, 0.06):                         # three slightly detuned voices: soft and wide
            f = hz(m + det)
            out += np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3 * f * t)
    env = np.minimum(np.clip(t / fade, 0, 1), np.clip((dur - t) / fade, 0, 1))
    return out * env / (len(notes) * 3)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--swaps", required=True)
    ap.add_argument("--dur", type=float, required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--grey", default="", help="1-based swap numbers that are retired/free (darker bell)")
    ap.add_argument("--question", type=float, default=None)
    ap.add_argument("--per_chord", type=int, default=4)
    a = ap.parse_args()
    swaps = [float(x) for x in a.swaps.split(",")]
    grey = {int(x) for x in a.grey.split(",") if x}
    n = int(SR * (a.dur + 0.2))
    L = np.zeros(n); R = np.zeros(n)

    def add(sig, t, gain, pan=0.0):
        i = int(t * SR); j = min(n, i + len(sig))
        if i >= n:
            return
        L[i:j] += sig[:j - i] * gain * (1 - max(0, pan))
        R[i:j] += sig[:j - i] * gain * (1 + min(0, pan))

    # chords: Am - F - C - G - Am (one per `per_chord` swaps), the bell climbs through each chord
    chords = [(57, 60, 64), (53, 57, 60), (60, 64, 67), (55, 59, 62), (57, 60, 64)]
    starts = [0.0] + [swaps[i] - 0.02 for i in range(0, len(swaps), a.per_chord)][1:]
    ends = starts[1:] + [a.dur + 0.2]
    for k, (s, e) in enumerate(zip(starts, ends)):
        add(pad([m + 12 for m in chords[k % len(chords)]], e - s + 0.35), s, 0.16)   # mid register, no sub
    for i, t in enumerate(swaps):
        ch = chords[(i // a.per_chord) % len(chords)]
        step = i % a.per_chord
        m = ch[step % 3] + 12 * (1 + step // 3) + 12            # chord tone, climbing, bell register (C5-C7)
        pan = (i / max(1, len(swaps) - 1)) * 0.6 - 0.3          # follows the camera left to right
        if (i + 1) in grey:
            add(bell(hz(ch[0] + 12), 1.8, bright=0.35), t, 0.55, pan)          # retired: lower, darker
        else:
            add(bell(hz(m), 1.8), t, 0.6, pan)
    if a.question is not None:                                   # the question lands: the root chord rings out
        for m in (69, 76, 81):
            add(bell(hz(m), 2.5, bright=0.6), a.question, 0.25)
    x = np.stack([L, R], 1)
    # light low cut (the reference has light bass) and a gentle limiter
    from scipy.signal import butter, sosfilt
    x = sosfilt(butter(4, 160, "highpass", fs=SR, output="sos"), x, axis=0)
    x = x / (np.abs(x).max() + 1e-9) * 0.89                  # clean peak normalise, no drive
    wavfile.write(a.out, SR, (x * 32767).astype(np.int16))
    print("wrote", a.out)


if __name__ == "__main__":
    main()
