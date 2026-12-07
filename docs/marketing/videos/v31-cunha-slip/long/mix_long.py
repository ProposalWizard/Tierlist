"""v31 LONG v2 sound: Harry's cut voice + the ElevenLabs music bed (ducked) + whooshes and the reveal hit, then a
measured gain + true-peak limiter to -14 LUFS, true peak under -1.5 dB.

  python3 mix_long.py <cues.json> <voice_cut.wav> <bed.mp3> <sfx dir> <out.wav>

cues.json (written by the build): {"total": s, "speech": [[a, b], ...] (output seconds), "chapters": [t, ...],
"wipes": [t, ...], "reveal": t}. Nothing in here is made up per frame: the duck follows the speech intervals."""
import json, subprocess, sys, os
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d

SR = 48000
DUCK_VOICE, DUCK_GFX = 14.0, 8.0      # bed sits this many dB under the voice: while he talks / where only graphics play
FADE_IN, FADE_OUT = 1.0, 2.0

def load(path, sr=SR):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()
def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)

def main(cues, voice, bed, sfx, out):
    C = json.load(open(cues)); N = int(C["total"] * SR)
    v = load(voice); v = np.pad(v, (0, max(0, N - len(v))))[:N]
    b = load(bed); b = np.tile(b, int(np.ceil(N / len(b))))[:N] if len(b) < N else b[:N]
    talk = np.zeros(N, bool)
    for a, e in C["speech"]: talk[int(max(0, a - 0.12) * SR):int((e + 0.25) * SR)] = True
    lv = rms_db(v[talk]) if talk.any() else -20.0; lb = rms_db(b)
    g_talk = lv - DUCK_VOICE - lb; g_gfx = lv - DUCK_GFX - lb               # dB gains for the bed
    g = np.where(talk, g_talk, g_gfx).astype(np.float32)
    g = uniform_filter1d(g, int(0.35 * SR))                                   # smooth: no pumping
    env = 10 ** (g / 20)
    env[:int(FADE_IN * SR)] *= np.linspace(0, 1, int(FADE_IN * SR)); env[-int(FADE_OUT * SR):] *= np.linspace(1, 0, int(FADE_OUT * SR))
    mix = v + b * env
    def add(name, t, db):
        x = load(os.path.join(sfx, name)) * 10 ** (db / 20); i = int(max(0, t) * SR); j = min(N, i + len(x)); mix[i:j] += x[:j - i]
    for t in C["chapters"]: add("whoosh_light.mp3", t - 0.3, lv - 4 - rms_db(load(os.path.join(sfx, "whoosh_light.mp3"))))
    if C.get("reveal") is not None: add("reveal_hit.mp3", C["reveal"] - 0.02, lv - 2 - rms_db(load(os.path.join(sfx, "reveal_hit.mp3"))))
    tmp = out + ".pre.wav"; sf.write(tmp, mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype="FLOAT")
    # loudness: measured gain to -14 LUFS through a 4x-oversampled limiter at -2.6 dBFS (loudnorm alone stopped at -15.1,
    # held back by the true-peak ceiling), then measure again and correct once. v2 result: -14.0 LUFS, true peak -2.1 dB after AAC.
    def integ(path):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
        return float([l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1])
    gain = -14.0 - integ(tmp)
    for _ in range(2):
        af = f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.74:level=false:attack=1:release=50,aresample=48000"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", af, "-c:a", "pcm_s16le", out], check=True)
        gain += -14.0 - integ(out)
    os.remove(tmp)
    print(f"voice {lv:.1f} dBFS rms (speech), bed gain {g_talk:.1f} dB under talk / {g_gfx:.1f} dB in graphics-only stretches")

if __name__ == "__main__": main(*sys.argv[1:6])
