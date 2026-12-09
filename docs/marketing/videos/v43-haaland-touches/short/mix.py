"""v43 short: the sound pass (from v32 tools/mix4.py, simplified). Voice on top, the v32 music bed ducked under it, quiet
effects at the times build.py's sound_cues() gives, a looped crowd bed, loudness to -14 LUFS. Writes
.recordings/v43/short/haaland-short-<V>.mp4 and <V>/sound_list.json.
  V43=A python3 mix.py [bed.wav]     (run after build.py --render)"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as b
from build import START, TOTAL, VARIANT as V
SR = 48000; N = int(round(TOTAL * SR)); FX = "/home/user/Tierlist/.recordings/v31v7sfx/"; POOL = "/home/user/Tierlist/.recordings/sfx-pool/tiktok/"
BED = sys.argv[1] if len(sys.argv) > 1 else "/home/user/Tierlist/.recordings/v32/v4music/bed5_loop.wav"
def load(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path] + (["-af", af] if af else []) + ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
def db(x): return 10 ** (x / 20)

voice = np.zeros(N, np.float32)
for k in b.LINES:
    x = load(f"{b.WK}/vo/{k}.wav", "highpass=f=80:poles=2,acompressor=threshold=0.125:ratio=2.5:attack=8:release=160:makeup=1")
    i = int(round(START[k] * SR)); n = min(len(x), N - i); voice[i:i + n] += x[:n]
voice *= db(-3) / np.abs(voice).max()

bed, sr = sf.read(BED, dtype="float32"); assert sr == SR, sr
bed = bed[:N] if len(bed) >= N else np.pad(bed, ((0, N - len(bed)), (0, 0)))
n3 = int(0.003 * SR); bed[:n3] *= np.linspace(0, 1, n3)[:, None]; bed[-n3:] *= np.linspace(1, 0, n3)[:, None]
fr = int(0.01 * SR); env = np.array([np.sqrt((voice[i:i + fr] ** 2).mean()) for i in range(0, N, fr)])
on = (20 * np.log10(env + 1e-9) > -38).astype(float); g = np.zeros_like(on); cur = 0.0
for i, v in enumerate(on):
    cur = cur + (v - cur) * (1 - np.exp(-0.01 / (0.06 if v > cur else 0.30))); g[i] = cur
duck = db(-7.0 * np.repeat(g, fr)[:N])[:, None]
v_act = np.sqrt((voice[np.repeat(on, fr)[:N] > 0] ** 2).mean()); m_rms = np.sqrt((bed ** 2).mean())
music = bed * (v_act * db(-2.0) / m_rms) * duck

cues = b.sound_cues(); SFX = {}
def sample(name):
    if name not in SFX:
        if name == "#clocktick":     # a clean wooden clock tick (synthesized): a 6 ms click into two damped resonances
            n = int(0.09 * SR); tt = np.arange(n) / SR; rng0 = np.random.default_rng(7)
            x = (rng0.standard_normal(n) * np.exp(-tt / 0.0015) * 0.6 + np.sin(2 * np.pi * 2350 * tt) * np.exp(-tt / 0.012)
                 + 0.6 * np.sin(2 * np.pi * 1180 * tt) * np.exp(-tt / 0.02)).astype(np.float32)
            SFX[name] = x / np.abs(x).max(); return SFX[name]
        x = load(POOL + name[1:] + ".wav") if name.startswith("@") else load(FX + name + ".mp3")
        if name == "tick": x = x[int(0.09 * SR): int(0.19 * SR)]
        if name == "whistle-start": x = x[: int(0.46 * SR)]
        a = np.nonzero(np.abs(x) > np.abs(x).max() * 0.02)[0]; x = x[max(0, a[0] - int(0.003 * SR)):]
        n = int(0.004 * SR); x[:n] *= np.linspace(0, 1, n); x[-n * 4:] *= np.linspace(1, 0, n * 4)
        SFX[name] = x / np.abs(x).max()
    return SFX[name]
fx = np.zeros(N, np.float32)
for t, name, gdb, what in cues:
    i = int(round(t * SR)); gd = gdb
    if name == "#clocktick" and voice[i:i + int(0.1 * SR)].std() > 0.01: gd -= 4      # ducked a little under speech, not out
    x = sample(name) * db(gd); n = min(len(x), N - i - int(0.02 * SR))
    if n <= 0: continue
    x = x[:n].copy(); f = min(n, int(0.03 * SR)); x[-f:] *= np.linspace(1, 0, f); fx[i:i + n] += x
amb = load(FX + "crowd_amb.mp3")[int(3.0 * SR): int(11.5 * SR)]; L = len(amb); xf = int(1.0 * SR)
bA = np.zeros(N + xf, np.float32); pos = 0; r = np.linspace(0, 1, xf)
while pos < N + xf:
    seg = amb.copy(); seg[:xf] *= r; seg[-xf:] *= r[::-1]; n = min(len(seg), N + xf - pos); bA[pos:pos + n] += seg[:n]; pos += L - xf
ambience = bA[:N].copy(); ambience[:xf] += bA[N:N + xf]; ambience *= v_act * db(-24.0) / np.sqrt((ambience ** 2).mean())

rng = np.random.default_rng(31); Li = int(0.45 * SR); tt = np.arange(Li) / SR
ir = rng.standard_normal(Li) * np.exp(-6.9 * tt / 0.35); ir[: int(0.008 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum())
def room(x, wet):
    if x.ndim == 1: return x + wet * fftconvolve(x, ir)[:N]
    return np.stack([x[:, c] + wet * fftconvolve(x[:, c], ir)[:N] for c in range(x.shape[1])], 1)
mix = room(music, 0.14) + (voice + room(fx * float(np.abs(voice).max() / db(-3)), 0.18) + ambience)[:, None]
OUT = b.WK; pre = f"{OUT}/mix_pre.wav"; sf.write(pre, mix.astype(np.float32), SR, subtype="FLOAT")
def measure(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    return json.loads(r[r.rindex("{"): r.rindex("}") + 1])
m = measure(pre)
flt = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
       f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
wav = f"{OUT}/mix.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pre, "-af", flt, "-ar", str(SR), "-c:a", "pcm_f32le", wav], check=True)
y, _ = sf.read(wav, dtype="float32"); y = y[:N] if len(y) >= N else np.pad(y, ((0, N - len(y)), (0, 0))); sf.write(wav, y, SR, subtype="FLOAT")
fin = os.environ.get("V43_OUT", f"{b.ROOT}/haaland-short-{V}.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{OUT}/picture.mp4", "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", fin], check=True)
os.remove(pre)
fm = measure(fin)
json.dump({"variant": V, "total_s": TOTAL, "bed": BED, "loudness": {"LUFS": fm["input_i"], "true_peak": fm["input_tp"]},
           "sounds": [dict(t=c[0], sound=c[1], level_db=c[2], what=c[3]) for c in cues]}, open(f"{OUT}/sound_list.json", "w"), indent=1, ensure_ascii=False)
print(V, fin, "| LUFS", fm["input_i"], "| TP", fm["input_tp"], "|", len(cues), "sounds")
