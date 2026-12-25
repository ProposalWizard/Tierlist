"""Mixes scenes into one file from what the game really asked for, so they can be measured (and listened to) as they play.

    npx tsx tests/star/storySound.mts log rec-late,rec-half scene.json      the real player, reading at the talk screen's pace
    python3 tools/story-sound/mixdown.py scene.json out.wav                 the same levels, crossings and filters as storyDesk.ts
"""
import json, os, sys
import numpy as np
from scipy import signal
import kit
from kit import SR, db, n_of

HOPS = 100                                                  # control values a second


def curve(points, secs, start=0.0):
    """setTargetAtTime: towards each value from its moment on, with its own time constant."""
    n = int(secs * HOPS) + 2; y = np.empty(n); v = start; to, tc = start, .1; k = 0; pts = sorted(points, key=lambda p: p[0])
    for i in range(n):
        while k < len(pts) and pts[k][0] <= i / HOPS: to, tc = pts[k][1], max(.004, pts[k][2] / 3); k += 1
        v += (to - v) * (1 - np.exp(-1 / HOPS / tc)); y[i] = v
    return np.repeat(y, SR // HOPS)


def biquad(x, kind, f):
    return signal.sosfilt(signal.butter(2, min(f, SR / 2.1), kind, fs=SR, output="sos"), x)


def moving_lp(x, low):
    """A lowpass whose corner changes: done in blocks."""
    if len(set(np.round(low[::SR // 10], 0))) == 1: return x if low[0] > 19000 else biquad(x, "lowpass", low[0])
    out = np.zeros(len(x)); step = SR // 10; zi = np.zeros((1, 2))
    for i in range(0, len(x), step):
        sos = signal.butter(2, min(low[i], SR / 2.1), "lowpass", fs=SR, output="sos"); out[i:i + step], zi = signal.sosfilt(sos, x[i:i + step], zi=zi)
    return out


def mixdown(log):
    secs = log["secs"]; N = n_of(secs); files = log["files"]; pad = log["pad"]; kept = {}
    def read(f):
        if f not in kept: x = kit.read(os.path.join(kit.OUT, f + ".mp3")); kept[f] = x.mean(1) if x.ndim > 1 else x
        return kept[f]
    of = lambda op: [n for n in log["notes"] if n["op"] == op]
    def bus(op, low): return curve([(n["t"], low if n["a"][0] else 1.0, (n["a"][1] if len(n["a"]) > 1 else (.5 if n["a"][0] else 2.6))) for n in of(op)], secs, 1.0)[:N]
    cuts = [n["t"] for n in of("cut")]
    places, things, music = np.zeros(N), np.zeros(N), np.zeros(N)
    loops = {l for n in of("mix") for l in n["a"][0]}
    for l in sorted(loops):
        g, lo, hi, last = [], [], None, None
        for n in of("mix"):
            x = n["a"][0].get(l); g.append((n["t"], db(x["db"]) if x else 0.0, n["a"][1]))
            if x: lo.append((n["t"], x.get("low", 20000), n["a"][1] if last else .001)); hi = hi or x.get("high"); last = x
        g += [(t, 0.0, .02) for t in cuts]
        a = read("story-" + l); k = n_of(pad); one = a[k:k + n_of(files["story-" + l]["secs"])]
        x = np.tile(one, int(np.ceil(N / len(one))) + 1)[:N]
        if hi: x = biquad(x, "highpass", hi)
        places += moving_lp(x, curve(lo, secs, 20000)[:N]) * curve(g, secs)[:N]
    for n in of("cue"):
        c, take = n["a"][0], n["a"][1]; lev = n["a"][3] if len(n["a"]) > 3 and n["a"][3] is not None else c["db"]; f = c["file"]; x = read(f); t = files.get(f, {})
        if t.get("takes"): m = n_of(t["secs"] / t["takes"]); i = take % t["takes"]; x = x[i * m:(i + 1) * m]
        for kind, key in (("lowpass", "low"), ("highpass", "high")):
            if c.get(key): x = biquad(x, kind, c[key])
        kit.add(things, x, n["t"], db(lev))
    songs = of("music")
    for i, n in enumerate(songs):
        p = n["a"][0]
        if not p: continue
        end = songs[i + 1]["t"] if i + 1 < len(songs) else secs + 9; out = songs[i + 1]["a"][1] if i + 1 < len(songs) else 1
        y = np.zeros(N)
        for f in p["files"]:
            x = read(f["file"])
            if files[f["file"]].get("loop"): k = n_of(pad); x = np.tile(x[k:k + n_of(files[f["file"]]["secs"])], 12)
            if f.get("to"): x = x[:n_of(f["to"] - f.get("at", 0))]
            kit.add(y, x, n["t"] + f.get("at", 0))
        music += y * curve([(n["t"], db(p["db"]), max(.001, n["a"][1])), (end, 0, max(.02, out))], secs)[:N]
    return places * bus("hush", .45), things, music * bus("duck", .4)


if __name__ == "__main__":
    log = json.load(open(sys.argv[1])); parts = mixdown(log); all_ = sum(parts)
    kit.write_wav(sys.argv[2], np.clip(all_, -1, 1))
    for name, x in (("all of it", all_), ("the place", parts[0]), ("things", parts[1]), ("music", parts[2])):
        print(f"{name:10} {kit.loudness(x):6.1f} LUFS  peak {20 * np.log10(np.abs(x).max() + 1e-9):6.1f} dBFS   on a phone {kit.loudness(kit.hp(x, 350, 2)):6.1f} LUFS")
