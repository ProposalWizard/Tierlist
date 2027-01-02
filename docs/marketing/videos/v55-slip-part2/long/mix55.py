"""v55 long: the sound. One music bed from 0:00, 14.5 dB under the voice, and since v6.1 (25 Dec 2026) sound effects that each belong to
something on screen (sfx55.py reads them off the picture code, so they move with the timings; RUL-KIB-010). The bed lifts a little in the
pauses, drops out for the hook question and for the answer (sfx55.dips), and fades out over the end-screen hold.
~~NO sound effects at all~~ was the v3 to v6 rule (v54 RUNBOOK); --no-sfx still makes that mix.

  python3 mix55.py            -> .recordings/v55-slip2/mix.wav (-14 LUFS integrated, limiter)
  python3 mix55.py --mux      -> also joins picture.mp4 + mix.wav into knowitball-v55-slip2-long-v2.mp4 (AAC)
  python3 mix55.py --onto <film.mp4> --name <new.mp4>   -> the same picture, copied, with the new sound (never overwrites a film)
  --drop whip,tick            -> leaves out those sounds (any names from sfx55.SOUNDS; "whip" = all whooshes, "bed" = the crowd under the 3D shots)
  --music <file>              -> a different bed (default: the Cunha bed, 340 s)"""
import json, subprocess, os, sys
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d, maximum_filter1d, minimum_filter1d

REC = "/home/user/Tierlist/.recordings/v55-slip2"; SR = 48000
RUN = os.environ.get("V55_RUN", REC + "/v6")        # one folder per version (v4, v5, v6): timings, voice, mix. Older cut: V55_RUN=.recordings/v55-slip2/v5
TARGET = -14.0
MUSIC = "/home/user/Tierlist/.recordings/v54-live/music/cunha_bed_long.mp3"
FX_DUCK, FX_ROOM = -5.0, 10.0                             # effects sit this much lower while he talks
UNDER_TALK, UNDER_GAP = float(os.environ.get("MUS_TALK", 14.5)), float(os.environ.get("MUS_GAP", 10.0))         # music sits this many dB under the voice: while talking / in the pauses

def load(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
def integ(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    L = [l for l in r.splitlines() if l.strip().startswith(("I:", "Peak:"))]
    return float([l for l in L if l.strip().startswith("I:")][-1].split()[1]), float([l for l in L if l.strip().startswith("Peak:")][-1].split()[1])

def main(B=None):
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
    fx = bed = np.zeros(N, np.float32); ev = []
    if "--no-sfx" not in sys.argv:
        import sfx55
        if B is None: import build55 as B            # the short hands in its own scenes (short/short55.py)
        no = sfx55.left_out(sys.argv); ev, sc = sfx55.cues(B)
        if no:
            n0 = len(ev); ev = [e for e in ev if not e[1].startswith(no)]; sc = [] if "bed" in no else sc
            print(f"LEFT OUT: {', '.join(no)}: {n0 - len(ev)} sounds gone, the other {len(ev)} stay where they were" + (", no crowd bed" if "bed" in no else ""))
        dp = sfx55.dips(B); json.dump(dict(events=ev, bed=sc, dips=dp), open(RUN + "/sfx_events.json", "w"), indent=0); fx, bed = sfx55.track(ev, sc, N, lvr)
        d = np.ones(N, np.float32)
        for a, b in dp: d[int(a * SR):int(b * SR)] = 0.09                                  # -21 dB: the room goes quiet, then the bed comes back on a word
        d = uniform_filter1d(d, int(0.22 * SR)); env = env * d; bed = bed * d
        fx = fx * 10 ** (uniform_filter1d(np.where(tk, FX_DUCK, 0.0).astype(np.float32), int(0.12 * SR)) / 20)
        h = int(0.02 * SR); lvl = lambda x: np.sqrt(uniform_filter1d(np.pad(x, (0, -len(x) % h)).reshape(-1, h).__pow__(2).mean(1), 13) + 1e-12); room = lvl(v) * 10 ** (-FX_ROOM / 20); g = np.where(lvl(v) > 10 ** ((lvr - 14) / 20), np.minimum(1.0, room / (lvl(fx) + 1e-9)), 1.0)
        fx = fx * np.interp(np.arange(N) / h, np.arange(len(g)) + 0.5, uniform_filter1d(minimum_filter1d(g, 5), 5)).astype(np.float32)      # never closer than FX_ROOM dB to a word
    mix = v + m * env + fx + bed
    pre = RUN + "/mix_pre.wav"; sf.write(pre, mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype="FLOAT")
    gain = TARGET - integ(pre)[0]; out = RUN + "/mix.wav"
    for _ in range(6):
        af = f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=1:release=50,aresample=48000"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", af, "-c:a", "pcm_s16le", out], check=True)
        I, P = integ(out); gain += TARGET - I
        if abs(I - TARGET) < 0.15: break
    os.remove(pre)
    mt = rms_db((m * env)[tk]); print(f"voice {lvr:.1f} dB, music under talk {mt:.1f} dB ({lvr - mt:.1f} dB below); talking {100 * talk.mean():.0f}%; {I:.1f} LUFS, true peak {P:.1f} dBTP; {len(ev)} effects")
    if ev:
        w = int(0.4 * SR); k = np.arange(0, N - w, w // 2); ok = [i for i in k if tk[i:i + w].all()]; e = fx + bed; gap = np.array([rms_db(v[i:i + w]) - rms_db(e[i:i + w]) for i in ok]); j = np.argsort(gap)[:6]
        print(f"VOICE OVER EFFECTS while talking: {lvr - rms_db(e[tk]):.1f} dB on average; 0.4 s windows: median {np.median(gap):.1f}, worst 5% {np.percentile(gap, 5):.1f}, worst {gap.min():.1f} dB at " + ", ".join(f"{ok[i] / SR:.1f}s ({gap[i]:.0f})" for i in j))
        for a, b in dp: print(f"dip {a:.2f}-{b:.2f} s: music {rms_db((m * env)[int((a + .15) * SR):int((b - .15) * SR)]):.1f} dB against {mt:.1f} dB under the talk")
    if "--onto" in sys.argv:
        film = sys.argv[sys.argv.index("--onto") + 1]; fin = REC + "/" + sys.argv[sys.argv.index("--name") + 1]
        if os.path.exists(fin): raise SystemExit(f"{fin} is there already: never overwrite a cut, pick a new name")
        subprocess.run(["ffmpeg", "-v", "error", "-i", film, "-i", out, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", fin], check=True)
        print("->", fin, "%.1f LUFS, %.1f dBTP after AAC" % integ(fin))
    if "--mux" in sys.argv:
        fin = REC + "/" + (sys.argv[sys.argv.index("--name") + 1] if "--name" in sys.argv else "knowitball-v55-slip2-long-v2.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", RUN + "/picture.mp4", "-i", out, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", fin], check=True)
        print("->", fin, f"{integ(fin)[0]:.1f} LUFS after AAC")

if __name__ == "__main__": main()
