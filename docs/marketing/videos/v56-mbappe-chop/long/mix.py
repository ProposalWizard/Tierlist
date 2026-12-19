"""v56 long v3: the sound. The voice + one music bed PER CHAPTER (m1-m6 from audio_gen.py, crossfaded at the chapter
cards; Harry v2 note 0:24 "the music could be more interesting"), about 14.5 dB under the voice while he talks and about
11 dB under in his pauses. Sound effects only where the picture does the thing (the slow-mo chops, the touch, the fall,
the pencil, the rewind, the TV, the photos): Harry asked for them by name in v2 note 0:06 ("matching sound effects").
The cue list is written by `build.py --events` (sfx_events.json), so the sounds sit on the frames. Then the mux.

  python3 mix.py [--mux] [--name "v56 The Mbappe Chop long v1.mp4"]
  -> .recordings/v56-mbappe-chop/mix.wav (-14 LUFS) and, with --mux, the finished mp4 next to it"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d
REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
AUD = REC + "/audio"
RUN = os.environ.get("V56_RUN", REC)              # v7: the clone voice's timings/voice/picture live in .recordings/v56-mbappe-chop/v7
SFX = {"shutter": "/home/user/Tierlist/.recordings/sfx-pool/tiktok/camera_shutter.wav"}
XF = 1.2   # crossfade between chapter beds, seconds
SR = 48000; UNDER_TALK, UNDER_GAP = 14.5, 12.5      # v6: a smaller swing, smoothed longer (Harry: "no pumping")
ARGS = sys.argv[1:]

def load(p):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
def integ(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1])

def chapter_starts(tj):
    """The five chapter cards' times, the same ones build.py --list prints (first line of each chapter)."""
    L = {l["key"]: l for l in tj["lines"]}; return [L[k]["start"] - 0.75 for k in ("L07", "L14", "L20", "L26", "L32")]
def reveal_t(tj):
    l = [l for l in tj["lines"] if l["key"] == "L34"][0]; w = [w for w in l["words"] if w[0].startswith("Cristiano")][0]; return l["start"] + w[1]
def main():
    total = json.load(open(RUN + "/timings.json"))["total"]; N = int(total * SR)
    v = load(RUN + "/voice.wav"); v = np.pad(v, (0, max(0, N - len(v))))[:N]
    hop = int(0.05 * SR); fr = v[: len(v) // hop * hop].reshape(-1, hop); vdb = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    lv = np.median(vdb[vdb > -50]); talk = maximum_filter1d((vdb > lv - 14).astype(np.uint8), size=8, origin=-2).astype(bool)
    tk = np.pad(np.repeat(talk, hop), (0, N))[:N]; lvr = rms_db(v[tk])
    tj = json.load(open(RUN + "/timings.json")); cards = chapter_starts(tj); edges = [0.0] + cards + [total]
    m = np.zeros(N, np.float32)
    for i in range(6):
        a, b = edges[i], edges[i + 1]; src = load(f"{AUD}/m{i + 1}.mp3"); src = src / (np.sqrt(np.mean(src ** 2)) + 1e-9) * 0.1
        off = 0
        if i == 5:   # the last bed's turn (about 20 s in) lands on the reveal
            off = max(0, int((20.0 - (reveal_t(tj) - a)) * SR))
        L = int((b - a + XF) * SR) + 1; seg = src[off:]
        while len(seg) < L:  # loop with a short crossfade
            x = int(1.0 * SR); tail = seg[-x:] * np.linspace(1, 0, x); head = src[:x] * np.linspace(0, 1, x)
            seg = np.concatenate([seg[:-x], tail + head, src[x:]])
        seg = seg[:L].copy(); x = int(XF * SR)
        if i > 0: seg[:x] *= np.linspace(0, 1, x)
        if i < 5: seg[-x:] *= np.linspace(1, 0, x)
        s0 = int(max(0, a - (XF / 2 if i else 0)) * SR); e0 = min(N, s0 + len(seg)); m[s0:e0] += seg[: e0 - s0]
    lm = rms_db(m)
    g = np.where(tk, lvr - UNDER_TALK - lm, lvr - UNDER_GAP - lm).astype(np.float32)
    env = 10 ** (uniform_filter1d(g, int(0.9 * SR)) / 20)
    fi, fo = int(0.4 * SR), int(2.5 * SR); env[:fi] *= np.linspace(0.4, 1, fi); env[N - fo:] *= np.linspace(1, 0, fo)
    mix = v + m * env
    fx = np.zeros(N, np.float32); ev = json.load(open(RUN + "/sfx_events.json")) if os.path.exists(RUN + "/sfx_events.json") else []
    cache = {}
    for t0, name, gain in ev:
        p = SFX.get(name, f"{AUD}/{name}.mp3")
        if not os.path.exists(p): print("missing sfx", name); continue
        if p not in cache: c = load(p); cache[p] = c / (np.abs(c).max() + 1e-9)
        c = cache[p]; s0 = int(t0 * SR); e0 = min(N, s0 + len(c))
        if 0 <= s0 < N: fx[s0:e0] += c[: e0 - s0] * gain * 10 ** ((lvr - 9) / 20) / 0.3
    duck = 10 ** (uniform_filter1d(np.where(tk, -4.0, 0.0).astype(np.float32), int(0.3 * SR)) / 20)   # v6: effects sit 4 dB lower while he talks
    mix = mix + fx * duck
    if os.path.exists(RUN + "/amb.json") and os.path.exists(AUD + "/crowd.mp3"):          # v6: a quiet crowd under every 3D shot
        c = load(AUD + "/crowd.mp3"); c = c / (np.sqrt(np.mean(c ** 2)) + 1e-9); x = int(0.8 * SR); bed = c.copy()
        while len(bed) < N:
            bed = np.concatenate([bed[:-x], bed[-x:] * np.linspace(1, 0, x) + c[:x] * np.linspace(0, 1, x), c[x:]])
        mask = np.zeros(N, np.float32)
        for a0, b0 in json.load(open(RUN + "/amb.json")): mask[int(a0 * SR): int(b0 * SR)] = 1.0
        mask = uniform_filter1d(mask, int(0.5 * SR)); mix = mix + bed[:N] * mask * 10 ** ((lvr - 24) / 20)
    # measured check: how far under the voice the bed really sits while he talks
    under = lvr - rms_db((m * env)[tk])
    pre = RUN + "/mix_pre.wav"; sf.write(pre, mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype="FLOAT")
    gain = -14.0 - integ(pre); out = RUN + "/mix.wav"
    for _ in range(4):                                     # v6: 4 passes (2 left it at -14.6), limiter at -1.4 dBFS for the AAC; v7: run at 4x so in-between-sample peaks are caught too (v7 hit 0.0 dBTP)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.85:level=false,aresample=48000", "-c:a", "pcm_s16le", out], check=True)
        gain += -14.0 - integ(out)
    print(f"music under the voice while talking: {under:.1f} dB; {integ(out):.1f} LUFS -> {out}")
    if "--mux" in ARGS:
        name = ARGS[ARGS.index("--name") + 1] if "--name" in ARGS else "v56 The Mbappe Chop long v1.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", RUN + "/picture.mp4", "-i", out, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", f"{REC}/{name}"], check=True)
        print(f"{REC}/{name}")

if __name__ == "__main__": main()
