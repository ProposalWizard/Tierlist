"""v55 long: the sound. Harry's rules: one music bed from 0:00, about 14-15 dB under the voice, NO sound effects at all
(no stings, no whooshes, no risers). The bed lifts a little in the pauses and fades out over the end-screen hold.

  python3 mix55.py            -> .recordings/v55-slip2/mix.wav (-14 LUFS integrated, limiter)
  python3 mix55.py --mux      -> also joins picture.mp4 + mix.wav into knowitball-v55-slip2-long-v2.mp4 (AAC)
  --music <file>              -> a different bed (default: the Cunha bed, 340 s)"""
import json, subprocess, os, sys
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d

REC = "/home/user/Tierlist/.recordings/v55-slip2"; SR = 48000
RUN = os.environ.get("V55_RUN", REC + "/v6")        # one folder per version (v4, v5, v6): timings, voice, mix. Older cut: V55_RUN=.recordings/v55-slip2/v5
TARGET = -14.0
MUSIC = "/home/user/Tierlist/.recordings/v54-live/music/cunha_bed_long.mp3"
UNDER_TALK, UNDER_GAP = 14.5, 10.0         # music sits this many dB under the voice: while talking / in the pauses

def load(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
def integ(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    L = [l for l in r.splitlines() if l.strip().startswith(("I:", "Peak:"))]
    return float([l for l in L if l.strip().startswith("I:")][-1].split()[1]), float([l for l in L if l.strip().startswith("Peak:")][-1].split()[1])

def main():
    global MUSIC
    if "--music" in sys.argv: MUSIC = sys.argv[sys.argv.index("--music") + 1]
    T = json.load(open(RUN + "/timings.json")); total = T["total"]; tail = T.get("tail", 6.0); N = int(total * SR)
    v = load(RUN + "/voice.wav"); v = np.pad(v, (0, max(0, N - len(v))))[:N]
    hop = int(0.05 * SR); fr = v[:len(v) // hop * hop].reshape(-1, hop); vdb = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    lv = np.median(vdb[vdb > -50]); talk = maximum_filter1d((vdb > lv - 12).astype(np.uint8), size=6, origin=-1).astype(bool)
    tk = np.repeat(talk, hop); tk = np.pad(tk, (0, max(0, N - len(tk))))[:N]; lvr = rms_db(v[tk])
    tmp = RUN + "/music_eq.wav"   # a small dip where the voice lives, so the words stay clear
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", MUSIC, "-af", "equalizer=f=2500:t=q:w=1.2:g=-4,equalizer=f=60:t=q:w=1:g=-2", "-ac", "1", "-ar", str(SR), tmp], check=True)
    m = load(tmp); os.remove(tmp)
    if len(m) < N:                # loop with a crossfade if the bed is short (it is 340 s, so normally not)
        xf = int(2 * SR); o = m.copy()
        while len(o) < N: o = np.concatenate([o[:-xf], o[-xf:] * np.linspace(1, 0, xf) + m[:xf] * np.linspace(0, 1, xf), m[xf:]])
        m = o
    m = m[:N]; lm = rms_db(m[int(10 * SR): int(min(len(m) / SR, 200) * SR)])
    g = np.where(tk, lvr - UNDER_TALK - lm, lvr - UNDER_GAP - lm).astype(np.float32)
    env = 10 ** (uniform_filter1d(g, int(0.4 * SR)) / 20)
    fo = int((tail - 0.3) * SR); env[N - fo:] *= np.linspace(1, 0, fo) ** 1.5      # fade to silence over the end-screen hold
    fi = int(0.1 * SR); env[:fi] *= np.linspace(0, 1, fi)                             # no click at 0:00; the bed is there from the first frame
    mix = v + m * env
    pre = RUN + "/mix_pre.wav"; sf.write(pre, mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype="FLOAT")
    gain = TARGET - integ(pre)[0]; out = RUN + "/mix.wav"
    for _ in range(6):
        af = f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=1:release=50,aresample=48000"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", af, "-c:a", "pcm_s16le", out], check=True)
        I, P = integ(out); gain += TARGET - I
        if abs(I - TARGET) < 0.15: break
    os.remove(pre)
    mt = rms_db((m * env)[tk]); print(f"voice {lvr:.1f} dB, music under talk {mt:.1f} dB ({lvr - mt:.1f} dB below); talking {100 * talk.mean():.0f}%; {I:.1f} LUFS, true peak {P:.1f} dBFS; no SFX")
    if "--mux" in sys.argv:
        fin = REC + "/" + (sys.argv[sys.argv.index("--name") + 1] if "--name" in sys.argv else "knowitball-v55-slip2-long-v2.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", RUN + "/picture.mp4", "-i", out, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", fin], check=True)
        print("->", fin, f"{integ(fin)[0]:.1f} LUFS after AAC")

if __name__ == "__main__": main()
