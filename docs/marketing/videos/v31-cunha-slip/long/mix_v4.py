"""v31 LONG v4 sound (Harry 7 Dec: "make sure the music is better and add sound design").
Harry's cut voice + music B (ElevenLabs, UK garage / lo-fi, even volume) ducked by his ACTUAL voice (it lifts in his
pauses) + a sound for every wipe, face wipe, photo card, chapter card, stamp, the strike, the celebration and the reveal.
Events come from final_v4.py (events.json): nothing is placed by hand.

  python3 mix_v4.py  ->  .recordings/v31long/v4/mix.wav  (-14 LUFS, limiter)"""
import json, subprocess, os
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d

R = "/home/user/Tierlist/.recordings/v31long"; V4 = R + "/v4"; LIB = "/home/user/Tierlist/.recordings/v31v7sfx/"; NEW = V4 + "/sfx/"
SR = 48000; MUSIC = V4 + "/musicB.mp3"
UNDER_TALK, UNDER_GAP = 17.0, 9.0          # music sits this many dB under the voice: while he talks / in his pauses

def load(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
_C = {}
def snd(name):
    if name not in _C:
        p = NEW + name if os.path.exists(NEW + name) else LIB + name; x = load(p)
        n = int(0.004 * SR); x[:n] *= np.linspace(0, 1, n); x[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR)); _C[name] = x
    return _C[name]

# which sound goes with which move: (file, start offset s, level dB against the voice, max length s)
KIND = {
    "flip":    [("card_flip.mp3", -0.18, -12, 0.6), ("whoosh_light.mp3", -0.28, -14, 0.7)],
    "net":     [("whoosh_light.mp3", -0.3, -11, 0.7), ("goal-net.mp3", -0.02, -13, 0.9)],
    "runner":  [("steps.mp3", -0.25, -16, 0.6), ("whoosh_light.mp3", -0.2, -11, 0.7)],
    "slide":   [("surf_whoosh.mp3", -0.3, -10, 1.0)],
    "keeper":  [("whoosh_hit.mp3", -0.32, -10, 1.0)],
    "var":     [("var_beep.mp3", -0.2, -13, 0.6)],
    "ball":    [("kick.mp3", -0.22, -8, 0.5), ("whoosh_light.mp3", -0.1, -14, 0.7)],
    "dissolve": [("whoosh_light.mp3", -0.3, -18, 0.7)],
    "whip":    [("whoosh_light.mp3", -0.25, -11, 0.7)],
    "cut":     [],
}

def main():
    C = json.load(open(V4 + "/events.json")); N = int(C["total"] * SR) + SR
    v = load(V4 + "/voice_cut.wav"); v = np.pad(v, (0, max(0, N - len(v))))[:N]
    # ---- the duck follows his voice: 50 ms loudness, open a little before he speaks and hold through short breaths
    hop = int(0.05 * SR); fr = v[:len(v) // hop * hop].reshape(-1, hop); vdb = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    lv = np.median(vdb[vdb > -50]) if (vdb > -50).any() else -20
    talk = vdb > lv - 18
    talk = maximum_filter1d(talk.astype(np.uint8), size=9, origin=-2).astype(bool)   # ~0.45 s hold, opens 0.1 s early
    tk = np.repeat(talk, hop); tk = np.pad(tk, (0, max(0, N - len(tk))))[:N]; lvr = rms_db(v[tk])
    # ---- music: a gentle presence dip so his voice sits on top, then the duck
    tmp = V4 + "/music_eq.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", MUSIC, "-af", "equalizer=f=2500:t=q:w=1.2:g=-4,equalizer=f=60:t=q:w=1:g=-2", "-ac", "1", "-ar", str(SR), tmp], check=True)
    m = load(tmp); m = m[:N] if len(m) >= N else np.pad(m, (0, N - len(m))); lm = rms_db(m[: int(200 * SR)])
    g = np.where(tk, lvr - UNDER_TALK - lm, lvr - UNDER_GAP - lm).astype(np.float32)
    g = uniform_filter1d(g, int(0.3 * SR)); env = 10 ** (g / 20)
    fi, fo = int(0.6 * SR), int(2.5 * SR); env[:fi] *= np.linspace(0.3, 1, fi)
    end = int((C["total"] - 0.2) * SR); env[end - fo:end] *= np.linspace(1, 0, fo); env[end:] = 0
    mix = v + m * env
    # ---- sound design
    rng = np.random.default_rng(31); placed = []
    def add(name, t, db, maxlen=None, pitch=True):
        x = snd(name)
        if maxlen: x = x[: int(maxlen * SR)].copy(); x[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))
        if pitch:                                             # +-3 % speed so repeats never sound copied
            r = 1 + rng.uniform(-0.03, 0.03); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x).astype(np.float32)
        lvl = lvr + db + rng.uniform(-1.2, 1.2) - rms_db(x[np.abs(x) > 0.01 * np.abs(x).max()])
        i = int(max(0, t) * SR); j = min(N, i + len(x)); mix[i:j] += x[: j - i] * 10 ** (lvl / 20); placed.append((round(t, 2), name))
    faces = [w for w in C["win"] if w[2].startswith("face")]
    for a, e, k, t in C["win"]:
        kind, _, sub = k.partition(":")
        if kind == "wipe":
            if any(abs(f[3] - t) < 0.35 for f in faces): continue          # a face wipe plays there instead
            for f, off, db, ml in KIND.get(sub, KIND["whip"]): add(f, t + off, db, ml)
        elif kind in ("face_in", "face_out"):
            for f, off, db, ml in KIND.get(sub, KIND["whip"]): add(f, t + off, db - 2, ml)
        elif kind == "card_in": add("photo_snap.mp3", t - 0.02, -9)
        elif kind == "card_out": add("whoosh_light.mp3", t - 0.1, -17, 0.6)
        elif kind == "chapter": add("riser.mp3", t - 1.45, -19, 1.45, pitch=False); add("whoosh_hit.mp3", t - 0.12, -9)
    for name, (t, txt) in C["stamps"].items():
        n = str(name)
        if n.startswith("hit"): add("kick.mp3", t - 0.08, -6); add("stamp_thud.mp3", t, -14)
        elif n.startswith("fall"): add("stamp_thud.mp3", t, -11); add("crowd_ooh.mp3", t + 0.05, -19, 1.3)
        elif n == "cel": add("crowd-cheer-small.mp3", t - 0.1, -13)
        else: add("stamp_thud.mp3", t, -13)
    if C.get("reveal") is not None: add("reveal_hit.mp3", C["reveal"] - 0.02, -4, pitch=False)
    op = [w for w in C["win"] if w[2] == "opening"]                       # crowd under the 3D strike, fading out
    if op:
        e = op[0][1]; x = snd("crowd_amb.mp3"); x = np.tile(x, int(np.ceil(e * SR / len(x))))[: int(e * SR)].copy()
        x *= np.concatenate([np.linspace(0, 1, int(0.4 * SR)), np.ones(len(x) - int(0.4 * SR) - int(1.5 * SR)), np.linspace(1, 0, int(1.5 * SR))])
        mix[: len(x)] += x * 10 ** ((lvr - 22 - rms_db(x)) / 20)
    pre = V4 + "/mix_pre.wav"; sf.write(pre, mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype="FLOAT")
    def integ(path):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
        return float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1])
    gain = -14.0 - integ(pre); out = V4 + "/mix.wav"
    for _ in range(2):
        af = f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.74:level=false:attack=1:release=50,aresample=48000"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", af, "-c:a", "pcm_s16le", out], check=True)
        gain += -14.0 - integ(out)
    json.dump(placed, open(V4 + "/sfx_placed.json", "w"))
    print(f"voice {lvr:.1f} dB; talking {100 * talk.mean():.0f}% of the time; {len(placed)} sounds placed; {integ(out):.1f} LUFS")

if __name__ == "__main__": main()
