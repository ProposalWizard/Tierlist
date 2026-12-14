"""v56 long: the sound. The voice + ONE music bed (the Cunha bed) from 0:00, about 14.5 dB under the voice while he
talks and about 11 dB under in his pauses, fading out at the end. Nothing else: no stings, no whooshes, no hits
(Harry's hard rule, v54 RUNBOOK). Then the mux with the picture.

  python3 mix.py [--mux] [--name "v56 The Mbappe Chop long v1.mp4"]
  -> .recordings/v56-mbappe-chop/mix.wav (-14 LUFS) and, with --mux, the finished mp4 next to it"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d
REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
MUSIC = "/home/user/Tierlist/.recordings/v54-live/music/cunha_bed_long.mp3"
SR = 48000; UNDER_TALK, UNDER_GAP = 14.5, 11.0
ARGS = sys.argv[1:]

def load(p):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
def integ(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1])

def main():
    total = json.load(open(REC + "/timings.json"))["total"]; N = int(total * SR)
    v = load(REC + "/voice.wav"); v = np.pad(v, (0, max(0, N - len(v))))[:N]
    hop = int(0.05 * SR); fr = v[: len(v) // hop * hop].reshape(-1, hop); vdb = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    lv = np.median(vdb[vdb > -50]); talk = maximum_filter1d((vdb > lv - 14).astype(np.uint8), size=8, origin=-2).astype(bool)
    tk = np.pad(np.repeat(talk, hop), (0, N))[:N]; lvr = rms_db(v[tk])
    m = load(MUSIC)
    if len(m) < N: m = np.tile(m, int(np.ceil(N / len(m))))
    m = m[:N]; lm = rms_db(m[: min(N, 120 * SR)])
    g = np.where(tk, lvr - UNDER_TALK - lm, lvr - UNDER_GAP - lm).astype(np.float32)
    env = 10 ** (uniform_filter1d(g, int(0.4 * SR)) / 20)
    fi, fo = int(0.4 * SR), int(2.5 * SR); env[:fi] *= np.linspace(0.4, 1, fi); env[N - fo:] *= np.linspace(1, 0, fo)
    mix = v + m * env
    # measured check: how far under the voice the bed really sits while he talks
    under = lvr - rms_db((m * env)[tk])
    pre = REC + "/mix_pre.wav"; sf.write(pre, mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype="FLOAT")
    gain = -14.0 - integ(pre); out = REC + "/mix.wav"
    for _ in range(2):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=false", "-c:a", "pcm_s16le", out], check=True)
        gain += -14.0 - integ(out)
    print(f"music under the voice while talking: {under:.1f} dB; {integ(out):.1f} LUFS -> {out}")
    if "--mux" in ARGS:
        name = ARGS[ARGS.index("--name") + 1] if "--name" in ARGS else "v56 The Mbappe Chop long v1.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", REC + "/picture.mp4", "-i", out, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", f"{REC}/{name}"], check=True)
        print(f"{REC}/{name}")

if __name__ == "__main__": main()
