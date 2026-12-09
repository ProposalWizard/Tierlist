"""v43 long v4: the sound. mix3.py pointed at v4/ (Harry's own voice, already cleaned by timings3.py: highpass 70 Hz, light de-noise, light compression).
The voice (voice.wav from timings.py) + our own music bed (ElevenLabs, music_bed.mp3, ~136 bpm) ducked under the voice
(it lifts in the pauses) + a sound for every transition and hit. Every time comes from events.json (build.py --picture),
so a new voice (Harry's take) re-times the sound too. The magnet hum is made here (no file).

  python3 mix2.py          -> .recordings/v43/long/v2/mix.wav (-14 LUFS integrated, limiter)
  python3 mix2.py --mux    -> also joins v2/picture.mp4 + mix.wav into "001 - The Haaland Paradox - Long - v2 - 16x9.mp4" (AAC)"""
import json, subprocess, os, sys
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d

REC = "/home/user/Tierlist/.recordings/v43/long/v4"; LIB3 = "/home/user/Tierlist/.recordings/sfx-pool/tiktok/"; LIB = "/home/user/Tierlist/.recordings/v31v7sfx/"; LIB2 = "/home/user/Tierlist/.recordings/v31long/v4/sfx/"
SR = 48000; MUSIC = "/home/user/Tierlist/.recordings/v43/long/music_bed.mp3"; TARGET = -14.0
UNDER_TALK, UNDER_GAP = 17.0, 9.5            # music sits this many dB under the voice: while talking / in the pauses
OUT = "/home/user/Tierlist/.recordings/v43/long/001 - The Haaland Paradox - Long - v4 - 16x9.mp4"
OUT = os.environ.get("MIX_OUT", OUT)                                       # v4.1: patch to a new file

def load(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
def hum(dur=3.2):
    """A low magnet hum: 55 Hz + harmonics, a slow wobble, swelling in and out."""
    t = np.arange(int(dur * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((55, 1.0), (110, 0.55), (165, 0.25), (220, 0.12), (330, 0.05)))
    x *= 0.75 + 0.25 * np.sin(2 * np.pi * 5.5 * t)
    env = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 1.2); return (x * env).astype(np.float32)
_C = {}
def snd(name):
    if name not in _C:
        if name == "hum": _C[name] = hum(); return _C[name]
        p = next(d + name for d in (LIB3, LIB2, LIB) if os.path.exists(d + name)); x = load(p)
        n = int(0.004 * SR); x[:n] *= np.linspace(0, 1, n); x[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR)); _C[name] = x
    return _C[name]

# (file, offset from the event in s, level dB against the voice, max length s)
TRANS = {
    "cut":   [],                                                        # plain cuts are silent (Harry, v31: "I HATE the sound effect at 5 seconds")
    "wipe":  [("whoosh_light.mp3", -0.25, -14, 0.7)],
    "punch": [("whoosh_hit.mp3", -0.18, -10, 0.8), ("boom_sting.mp3", 0.0, -15, 1.2)],   # a re-hook: the visual punch gets a hit
    "cam":   [("card_flip.mp3", -0.1, -16, 0.5)],
}
HIT = {
    "hum":    [("hum", 0.0, -12, 3.2)],
    "stamp":  [("stamp_thud.mp3", 0.0, -12, 0.8)],
    "unlock": [("watch_click.mp3", 0.0, -6, 0.4), ("reveal_hit.mp3", 0.05, -7, 1.6)],
    "slam":   [("boom_sting.mp3", -0.02, -9, 1.6)],
    "count":  [("tick.mp3", 0.0, -16, 0.5)],
    "reveal": [("reveal_hit.mp3", -0.02, -9, 1.6)],
    "lock":   [("watch_click.mp3", 0.0, -8, 0.4), ("stamp_thud.mp3", 0.02, -12, 0.6)],
    "whoosh": [("whoosh_light.mp3", -0.1, -14, 0.7)],
    "click":  [("mouse_click.wav", 0.0, -14, 0.3)],
    "roar":   [("crowd-cheer-small.mp3", -0.05, -12, 1.6)],                       # v4.4c: the celebrate flash
    "roll":   [("whoosh_light.mp3", 0.2, -22, 0.9)],
    "camera": [("camera_click.wav", -0.05, -13, 0.5)],
    "ding":   [("ding.wav", 0.0, -15, 0.8)],
    "countdown": [("tick.mp3", 0.0, -9, 0.5)],
    "riser":  [("metallic_riser.wav", 0.0, -14, 1.4)],
    "goal":   [("kick.mp3", -0.05, -8, 0.5), ("goal-net.mp3", 0.25, -13, 0.9), ("crowd-cheer-small.mp3", 0.3, -15, 1.4)],
}

def integ(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    L = [l for l in r.splitlines() if l.strip().startswith(("I:", "Peak:"))]
    return float([l for l in L if l.strip().startswith("I:")][-1].split()[1]), float([l for l in L if l.strip().startswith("Peak:")][-1].split()[1])

def mux():
    out = REC + "/mix.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", REC + "/picture.mp4", "-i", out, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", OUT], check=True)
    print("->", OUT, f"{integ(OUT)[0]:.1f} LUFS after AAC")
def main():
    if "--mux-only" in sys.argv: return mux()
    C = json.load(open(REC + "/events.json")); N = int(C["total"] * SR) + SR // 2
    T = json.load(open(REC + "/timings.json"))
    v = load(REC + "/voice.wav"); v = np.pad(v, (0, max(0, N - len(v))))[:N]
    hop = int(0.05 * SR); fr = v[:len(v) // hop * hop].reshape(-1, hop); vdb = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    lv = np.median(vdb[vdb > -50]); talk = vdb > lv - 12
    talk = maximum_filter1d(talk.astype(np.uint8), size=6, origin=-1).astype(bool)
    tk = np.repeat(talk, hop); tk = np.pad(tk, (0, max(0, N - len(tk))))[:N]; lvr = rms_db(v[tk])
    tmp = REC + "/music_eq.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", MUSIC, "-af", "equalizer=f=2500:t=q:w=1.2:g=-4,equalizer=f=60:t=q:w=1:g=-2", "-ac", "1", "-ar", str(SR), tmp], check=True)
    m = load(tmp); os.remove(tmp)
    if "beat_shift" in T:                                      # v4.4: start the music so its beats sit on the shifted cut grid
        per = 60 / json.load(open(os.path.dirname(REC) + "/beats.json"))["bpm"]; d = T["beat_shift"] % per; m = m[int(((per - d) % per) * SR):]
    if len(m) < N:
        xf = int(2 * SR); out_ = m.copy()
        while len(out_) < N: out_ = np.concatenate([out_[:-xf], out_[-xf:] * np.linspace(1, 0, xf) + m[:xf] * np.linspace(0, 1, xf), m[xf:]])
        m = out_
    m = m[:N]; lm = rms_db(m[int(30 * SR): int(200 * SR)])
    g = np.where(tk, lvr - UNDER_TALK - lm, lvr - UNDER_GAP - lm).astype(np.float32)
    es = int(T["end_screen"] * SR); g[es:] = lvr - 6 - lm                # the end screen: music up, no voice
    g = uniform_filter1d(g, int(0.3 * SR)); env = 10 ** (g / 20)
    fi = int(0.15 * SR); env[:fi] *= np.linspace(0.6, 1, fi)
    end = int(C["total"] * SR); fo = int(2.0 * SR); env[end - fo:end] *= np.linspace(1, 0, fo) ** 1.5; env[end:] = 0
    mix = v + m * env
    rng = np.random.default_rng(43); placed = []
    def add(name, t, db, maxlen=None, pitch=True):
        x = snd(name)
        if maxlen: x = x[: int(maxlen * SR)].copy(); x[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))
        if pitch and name != "hum": r = 1 + rng.uniform(-0.03, 0.03); x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x).astype(np.float32)
        lvl = lvr + db + rng.uniform(-1.0, 1.0) - rms_db(x[np.abs(x) > 0.01 * np.abs(x).max()])
        i = int(max(0, t) * SR); j = min(N, i + len(x))
        if j > i: mix[i:j] += x[: j - i] * 10 ** (lvl / 20); placed.append((round(t, 2), name))
    for tr in C["transitions"]:
        for f, off, db, ml in TRANS.get(tr["kind"], TRANS["cut"]): add(f, tr["t"] + off, db, ml)
    for t, kind in C["hits"]:
        for f, off, db, ml in HIT.get(kind, HIT["stamp"]): add(f, t + off, db, ml)
    pre = REC + "/mix_pre.wav"; sf.write(pre, mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype="FLOAT")
    gain = TARGET - integ(pre)[0]; out = REC + "/mix.wav"
    for _ in range(6):
        af = f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=1:release=50,aresample=48000"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", af, "-c:a", "pcm_s16le", out], check=True)
        I, P = integ(out); gain += TARGET - I
        if abs(I - TARGET) < 0.15: break
    os.remove(pre)
    print(f"voice {lvr:.1f} dB; talking {100 * talk.mean():.0f}% of the time; {len(placed)} sounds placed; {I:.1f} LUFS, true peak {P:.1f} dBFS")
    if "--mux" in sys.argv: mux()

if __name__ == "__main__": main()
