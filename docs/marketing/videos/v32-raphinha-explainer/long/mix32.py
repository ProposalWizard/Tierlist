"""v32 long: the sound. The voice (voice.wav from timings.py) + our own music bed (ElevenLabs, music/bed.mp3) ducked under the
voice (it lifts in the pauses) + a sound for every transition, chapter card, stamp, count, goal and reveal. Every time
comes from events.json (build32.py --cues or --picture): nothing is placed by hand, so a new voice re-times the sound too.

  python3 mix32.py            -> .recordings/v32long/mix.wav (-14 LUFS integrated, limiter)
  python3 mix32.py --mux      -> also joins picture.mp4 + mix.wav into knowitball-v32-long.mp4 (AAC)"""
import json, subprocess, os, sys
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d

REC = "/home/user/Tierlist/.recordings/v32long"; LIB = "/home/user/Tierlist/.recordings/v31v7sfx/"; LIB2 = "/home/user/Tierlist/.recordings/v31long/v4/sfx/"
SR = 48000; MUSIC = REC + "/music/bed.mp3"; TARGET = -14.0
UNDER_TALK, UNDER_GAP = 17.0, 9.5            # music sits this many dB under the voice: while talking / in the pauses

def load(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
_C = {}
def snd(name):
    if name not in _C:
        p = LIB2 + name if os.path.exists(LIB2 + name) else LIB + name; x = load(p)
        n = int(0.004 * SR); x[:n] *= np.linspace(0, 1, n); x[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR)); _C[name] = x
    return _C[name]

# (file, offset from the event in s, level dB against the voice, max length s)
TRANS = {
    "cut":      [],          # v4: Harry "I HATE the sound effect at 5 seconds" (the hard whoosh on the 5.3 s cut): plain cuts are silent
    "whip":     [("whoosh_light.mp3", -0.22, -10, 0.7)],
    "glitch":   [("var_beep.mp3", -0.12, -17, 0.35), ("watch_click.mp3", -0.05, -14, 0.3)],
    "zoomblur": [("surf_whoosh.mp3", -0.3, -11, 0.9)],
    "leak":     [("whoosh_light.mp3", -0.35, -16, 0.8), ("ping.mp3", 0.0, -20, 0.8)],
    "page":     [("card_flip.mp3", -0.15, -10, 0.6)],
    "tear":     [("card_flip.mp3", -0.1, -10, 0.5)],
    "ballcam":  [("kick.mp3", -0.25, -7, 0.5), ("whoosh_light.mp3", -0.12, -13, 0.7)],
    "tiles":    [("photo_snap.mp3", -0.1, -11, 0.5)],
    "brush":    [("surf_whoosh.mp3", -0.25, -13, 0.8)],
    "iris":     [("reveal_hit.mp3", -0.05, -14, 1.2)],
    "crest":    [("boom_sting.mp3", -0.05, -12, 1.4), ("whoosh_light.mp3", -0.3, -14, 0.7)],
    "shutter":  [("watch_click.mp3", -0.05, -10, 0.4), ("whoosh_light.mp3", -0.2, -16, 0.6)],
}
HIT = {
    "stamp":  [("stamp_thud.mp3", 0.0, -12, 0.8)],
    "rise":   [("whoosh_light.mp3", -0.2, -15, 0.6), ("ping.mp3", 0.05, -18, 0.8)],
    "lock":   [("watch_click.mp3", 0.0, -9, 0.4), ("stamp_thud.mp3", 0.02, -15, 0.6)],
    "unlock": [("watch_click.mp3", 0.0, -6, 0.4), ("reveal_hit.mp3", 0.05, -6, 1.6)],
    "pin":    [("stamp_thud.mp3", 0.0, -14, 0.5)],
    "pour":   [("ball_pop.mp3", 0.0, -16, 0.6), ("crowd-cheer-small.mp3", 0.4, -17, 1.6)],
    "slam":   [("boom_sting.mp3", -0.02, -9, 1.6)],
    "whoosh": [("whoosh_light.mp3", -0.15, -17, 0.6)],
    "letter": [("stamp_thud.mp3", 0.0, -19, 0.5)],             # v4 title: each HOW? letter landing, soft
    "swish":  [("whoosh_light.mp3", -0.1, -19, 0.6)],          # v4 title: a man arriving
    "count":  [("tick.mp3", 0.0, -16, 0.5)],
    "reveal": [("reveal_hit.mp3", -0.02, -8, 1.6)],
    "goal":   [("kick.mp3", -0.05, -8, 0.5), ("goal-net.mp3", 0.25, -13, 0.9), ("crowd-cheer-small.mp3", 0.3, -15, 1.4)],
}

def integ(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    L = [l for l in r.splitlines() if l.strip().startswith(("I:", "Peak:"))]
    return float([l for l in L if l.strip().startswith("I:")][-1].split()[1]), float([l for l in L if l.strip().startswith("Peak:")][-1].split()[1])

def main():
    TAG = sys.argv[sys.argv.index("--tag") + 1] if "--tag" in sys.argv else ""
    C = json.load(open(REC + "/events" + TAG + ".json")); N = int(C["total"] * SR) + SR // 2
    v = load(REC + "/voice" + ("" if os.environ.get("V32L", "A") == "A" else "-" + os.environ["V32L"]) + ".wav"); v = np.pad(v, (0, max(0, N - len(v))))[:N]
    hop = int(0.05 * SR); fr = v[:len(v) // hop * hop].reshape(-1, hop); vdb = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    lv = np.median(vdb[vdb > -50]); talk = vdb > lv - 12
    talk = maximum_filter1d(talk.astype(np.uint8), size=6, origin=-1).astype(bool)
    tk = np.repeat(talk, hop); tk = np.pad(tk, (0, max(0, N - len(tk))))[:N]; lvr = rms_db(v[tk])
    global MUSIC
    if "--music" in sys.argv: MUSIC = sys.argv[sys.argv.index("--music") + 1]
    tmp = REC + "/music_eq.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", MUSIC, "-af", "equalizer=f=2500:t=q:w=1.2:g=-4,equalizer=f=60:t=q:w=1:g=-2", "-ac", "1", "-ar", str(SR), tmp], check=True)
    m = load(tmp); os.remove(tmp)
    if len(m) < N:                                       # loop with a crossfade if the bed is short
        xf = int(2 * SR); out_ = m.copy()
        while len(out_) < N: out_ = np.concatenate([out_[:-xf], out_[-xf:] * np.linspace(1, 0, xf) + m[:xf] * np.linspace(0, 1, xf), m[xf:]])
        m = out_
    m = m[:N]; lm = rms_db(m[int(30 * SR): int(200 * SR)])
    g = np.where(tk, lvr - UNDER_TALK - lm, lvr - UNDER_GAP - lm).astype(np.float32)
    g = uniform_filter1d(g, int(0.3 * SR)); env = 10 ** (g / 20)
    fi, fo = int(0.15 * SR), int(1.4 * SR); env[:fi] *= np.linspace(0.6, 1, fi)
    if "--hold" in sys.argv:                             # v2: the music resolves over the end-screen hold, down to silence at the last frame
        fo2 = int(float(sys.argv[sys.argv.index("--hold") + 1]) * SR); end = int(C["total"] * SR); env[end - fo2:end] *= np.linspace(1, 0, fo2) ** 1.5; env[end:] = 0
    else:
        end = int((C["total"] - 0.05) * SR); env[end - fo:end] *= np.linspace(1, 0.45, fo); env[end:] *= 0.45   # the loop: music still there at the last frame, like the first
    mix = v + m * env
    rng = np.random.default_rng(32); placed = []
    def add(name, t, db, maxlen=None, pitch=True):
        x = snd(name)
        if maxlen: x = x[: int(maxlen * SR)].copy(); x[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))
        if pitch: r = 1 + rng.uniform(-0.03, 0.03); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x).astype(np.float32)
        lvl = lvr + db + rng.uniform(-1.0, 1.0) - rms_db(x[np.abs(x) > 0.01 * np.abs(x).max()])
        i = int(max(0, t) * SR); j = min(N, i + len(x))
        if j > i: mix[i:j] += x[: j - i] * 10 ** (lvl / 20); placed.append((round(t, 2), name))
    for tr in C["transitions"]:
        for f, off, db, ml in TRANS.get(tr["kind"], TRANS["cut"]): add(f, tr["t"] + off, db, ml)
    for cd in C["cards"]: add("riser.mp3", cd["t"] - 1.2, -20, 1.2, pitch=False); add("whoosh_light.mp3", cd["t"] - 0.2, -16, 0.7); add("boom_sting.mp3", cd["t"] + 0.02, -13, 1.5, pitch=False)   # a sting on every chapter card
    add("boom_sting.mp3", C["title"] - 0.02, -10, 1.8, pitch=False)
    if "--tick" in sys.argv:                             # v3: a quiet ticking timer under the progress bar, all the way to the end card
        hold = float(sys.argv[sys.argv.index("--hold") + 1]) if "--hold" in sys.argv else 0.0; t = 1.0
        while t < C["total"] - hold - 0.5: add("tick.mp3", t, -33 if int(t) % 2 else -36, 0.12); t += 1.0
    for t, kind in C["hits"]:
        for f, off, db, ml in HIT.get(kind, HIT["stamp"]): add(f, t + off, db, ml)
    pre = REC + "/mix_pre.wav"; sf.write(pre, mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype="FLOAT")
    gain = TARGET - integ(pre)[0]; out = REC + "/mix" + TAG + ".wav"
    for _ in range(6):
        af = f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=1:release=50,aresample=48000"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", af, "-c:a", "pcm_s16le", out], check=True)
        I, P = integ(out); gain += TARGET - I
        if abs(I - TARGET) < 0.15: break
    os.remove(pre)
    print(f"voice {lvr:.1f} dB; talking {100 * talk.mean():.0f}% of the time; {len(placed)} sounds placed; {I:.1f} LUFS, true peak {P:.1f} dBFS")
    if "--mux" in sys.argv:
        fin = REC + "/knowitball-v32-long" + ("-v2" if TAG == "-v2" else TAG) + ".mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", REC + "/picture" + TAG + ".mp4", "-i", out, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", fin], check=True)
        print("->", fin, f"{integ(fin)[0]:.1f} LUFS after AAC")

if __name__ == "__main__": main()
