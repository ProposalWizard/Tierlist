"""v32 v4 (copied from mix3.py, for build4.py: silent cards, 3D hook with the cross, Tifo goals page, no photo cards, the 3D chase end) sound pass: voice on top, the music bed as the lead under it, quiet sparse effects. Writes final_<V>.mp4.
Run with V32=A or V32=B after the frames are rendered:  python3 mix7.py <bed.wav>  (a 43.0 s loop whose beats sit on
build7's BEAT_LEN / BEAT_PHASE grid). Prints every sound and its time, and the loudness."""
import os, sys, json, subprocess
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/v32-raphinha-explainer")
import build4 as b
from build4 import START, SS, DUR, wtime, TC, TOTAL, VARIANT as V

SR = 48000; N = int(round(TOTAL * SR)); FX = "/home/user/Tierlist/.recordings/v31v7sfx/"; OUT = b.SCRATCH
def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def db(x): return 10 ** (x / 20)

# ---------------------------------------------------------------- voice: 80 Hz cut + gentle compression, per line
voice = np.zeros(N, np.float32)
for k in b.LINES:
    x = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{b.WK}/vo/{k}.wav", "-af",
                        "highpass=f=80:poles=2,acompressor=threshold=0.125:ratio=2.5:attack=8:release=160:makeup=1",
                        "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(x, np.float32); i = int(round(START[k] * SR)); n = min(len(x), N - i); voice[i:i + n] += x[:n]
voice *= db(-3) / np.abs(voice).max()

# ---------------------------------------------------------------- music: the bed given on the command line (43.0 s, 48 kHz stereo)
BED = sys.argv[1]
bed, sr = sf.read(BED, dtype="float32"); assert sr == SR and len(bed) == N, (sr, len(bed) / sr)
n3 = int(0.003 * SR); bed = bed.copy(); bed[:n3] *= np.linspace(0, 1, n3)[:, None]; bed[-n3:] *= np.linspace(1, 0, n3)[:, None]
# level moves: a short dip before the push-in on Mbappe, a lift as it lands
T_PUSH = START["nums"] + b._tp()
moves = [(T_PUSH - 0.6, T_PUSH - 0.3, -6.0), (T_PUSH - 0.02, T_PUSH + 0.05, 2.0), (T_PUSH + 1.0, T_PUSH + 1.6, 0.0)]
tt = np.arange(N) / SR; lvl = np.zeros(N)
cur = 0.0; last = 0.0
for a, c, v in moves:
    lvl[(tt >= last)] = cur
    seg = (tt >= a) & (tt < c); lvl[seg] = cur + (v - cur) * (tt[seg] - a) / (c - a); lvl[tt >= c] = v; cur = v; last = c
bed = bed * db(lvl)[:, None]
# ducking: about 7 dB under the voice, 60 ms down, 300 ms back up
fr = int(0.01 * SR); env = np.array([np.sqrt((voice[i:i + fr] ** 2).mean()) for i in range(0, N, fr)])
on = (20 * np.log10(env + 1e-9) > -38).astype(float)
g = np.zeros_like(on); cur = 0.0
for i, v in enumerate(on):
    cur = cur + (v - cur) * (1 - np.exp(-0.01 / (0.06 if v > cur else 0.30))); g[i] = cur
duck = db(-7.0 * np.repeat(g, fr)[:N])[:, None]
v_act = np.sqrt((voice[np.repeat(on, fr)[:N] > 0] ** 2).mean())            # the voice's level while speaking
m_rms = np.sqrt((bed ** 2).mean())
music = bed * (v_act * db(-2.0) / m_rms) * duck                              # un-ducked 2 dB under the voice, ducked 9 dB under

# ---------------------------------------------------------------- effects: when each one plays (seconds), from the picture's own clock
cues = []
def cue(t, name, gain_db, what):
    if 0 <= t < TOTAL: cues.append((round(float(t), 3), name, gain_db, what))
# the REASON cards: whoosh into a hit that lands on the slam (whoosh_hit peaks 0.16 s in)
for k, (top, sub) in b.CARDS.items():
    t_slam = b.card_window(k)[0] + b.CARD_IN; cue(t_slam - 0.16, "whoosh_hit", -17, f"{top} / {sub} card slams in")
w = lambda k, word, n=0: START[k] + wtime(k, word, n)
# the hook: the push into 3D, Mbappe runs in, the red cross on "leading"
h = b.LINES[0]; t_sw = b._hook_switch()
cue(t_sw - 0.05, "whoosh_light", -23, "hook: the photo pushes into the 3D pitch")
if V == "A":
    cues.append((round(t_sw + 0.15, 3), "steps", -24, "hook: Mbappe runs in beside Raphinha", 0.45))
    cue(w(h, "leading") - 0.1, "stamp_thud", -16, "hook: red cross over Mbappe")
    cue(w(h, "leading") - 0.25, "ping", -23, "hook: Raphinha's name becomes EUROPE'S TOP SCORER")
else:
    cue(w(h, "explained") - 0.1, "stamp_thud", -18, "hook: EUROPE'S TOP SCORER stamp")
# setup (Tifo goals page): the number ticks 0 -> 10, the season flips, the colour wipes to garnet and it ticks 10 -> 34
t10 = START["setup"] + wtime("setup", "10") - 0.15; t34 = START["setup"] + wtime("setup", "34") - 0.3
for i in range(6): cue(t10 + i * 0.075, "tick", -27, f"setup: the number ticks up ({i + 1})")
cue(t10 + 0.7, "ping", -24, "setup: the season flips to 2023/24, still 10")
cue(t34 - 0.03, "whoosh_light", -21, "setup: the garnet colour wipes in")
for i in range(8): cue(t34 + i * 0.055, "tick", -27, f"setup: 10 -> 34 tick {i + 1}")
cue(t34 + 0.45, "reveal_hit", -16, "setup: lands on 34 (gold)")
# Reason 1: the dot moves wing -> No. 9 on the board, the stamp; the defender's choice; Yamal's goal
t_go = START["r1a2"] + wtime("r1a2", "off") - 0.1; t_nine = START["r1a2"] + wtime("r1a2", "number") - 0.1
cues.append((round(t_go, 3), "steps", -26, "board: his dot runs from the left wing to No. 9", round(t_nine + 0.2 - t_go, 3)))
cue(t_nine + 0.2, "ping", -22, "board: the No.9 ring")
cue(START["r1a2"] + DUR["r1a2"] + b.AFTER["r1a2"] - b.TILT, "whoosh_light", -23, "the board tilts back into the 3D pitch")
cue(w("r1b", "follow") - 0.1, "ping", -24, "r1b: arrow 'follow him'")
cue(w("r1b", "leave") - 0.1, "ping", -22, "r1b: arrow 'leave Yamal free'")
cue(START["r1c"] + (TC - 0.35), "kick", -15, "r1c: Yamal shoots")
cue(START["r1c"] + TC + 0.62 - 0.35, "goal-net", -20, "r1c: ball in the net"); cue(START["r1c"] + TC + 0.67 - 0.35, "crowd-cheer-small", -24, "r1c: small roar")
cue(START["r1c"] + TC + 0.62 - 0.35, "stamp_thud", -19, "r1c: GOAL stamp")
# Reason 2: the press (steps), the photos and the stamp, the finish
t0 = START["r2a"] + wtime("r2a", "with") - 0.15
cues.append((round(START["r2a"] + 0.4, 3), "steps", -24, "r2a: Raphinha closes the man down", round(max(0.3, t0 - START["r2a"] - 0.4), 3)))
t_f = START["r2a"] + wtime("r2a", "finishes"); cue(t_f, "kick", -15, "r2a: the shot")
cue(t_f + 0.62, "goal-net", -20, "r2a: ball in the net"); cue(t_f + 0.66, "crowd-cheer-small", -24, "r2a: small roar")
for i in range(7): cue(w("r2b", "shoots") - 0.1 + i * 0.17, "kick-soft", -27, f"r2b: shot {i + 1} on the shot map")
cue(w("r2b", "over") - 0.05, "stamp_thud", -17, "r2b: '3+ SHOTS / GAME' stamp")
# the example: the press, then three celebration photos, the HAT-TRICK stamp
t_then = START["ex"] + wtime("ex", "then") - 0.1
cues.append((round(START["ex"] + 0.05, 3), "steps", -25, "ex: the press from the left", round(t_then - START["ex"] - 0.1, 3)))
cue(SS["ex"] - 0.02, "whistle-start", -27, "cut into the Bayern match: short referee whistle")
for i in range(3):
    cue(t_then + 0.05 + i * 0.36, "kick", -17, f"ex: goal {i + 1} struck"); cue(t_then + 0.05 + i * 0.36 + 0.32, "goal-net", -21, f"ex: goal {i + 1} in")
cue(t_then + 0.9, "crowd-cheer-small", -21, "ex: crowd after the third")
cue(w("ex", "four") - 0.08, "stamp_thud", -16, "ex: 'HAT-TRICK / 4-1' stamp")
# the race: a soft tick each game the board moves on
last_g = 1
for i in range(int(round((START["race"] + DUR["race"] + 0.3 - SS["race"]) * 30))):
    T = SS["race"] + i / 30; g = int(b.race_g(T))
    if g > last_g: cue(T, "tick", -28, f"race: game {g}"); last_g = g
cue(w("nums", "kylian") - 0.08, "stamp_thud", -18, "nums: 'KYLIAN MBAPPE' stamp over the 3D pair")
cue(w("nums", "21") - 0.1, "ping", -22, "nums: Raphinha's bar grows to 21")
cue(w("nums", "14") - 0.1, "ping", -24, "nums: Mbappe's bar grows to 14")
cue(START["nums"] + DUR["nums"], "crowd-cheer-small", -22, "nums: Raphinha celebrates, Mbappe folds his arms")
cue(T_PUSH, "boom_sting", -18, "nums: push-in on the 3D Mbappe, stops at chest height")
cue(T_PUSH + 0.1, "crowd_ooh", -23, "nums: crowd 'ooh'")
# the end: Raphinha runs at us, Mbappe chases
cues.append((round(SS["end2"] + 0.1, 3), "steps", -25, "end: the chase, both running", round(b.T_TAIL - SS["end2"] - 0.3, 3)))
cue(b.T_TAIL - 0.05, "whoosh_light", -24, "loop: the chase pushes up into frame 0")
# the clock
if V == "B":
    cue(b.T_CLICK - 0.01, "watch_click", -16, "the stopwatch pill lands: CLICK, the clock starts")
    for t in b.clock_ticks(): cue(t, "tick", -27 if t < b.T_ZERO * (1 - 33 / TOTAL) else -25, "stopwatch tick")
    cue(b.T_ZERO, "alarm", -19, "the clock hits 0:00: stopwatch alarm (ends before the loop)")
else:
    for k, lab in (("r1a2", "Reason 1"), ("r2a", "Reason 2"), ("race", "The race")):
        cue(SS[k], "tick", -26, f"progress bar moves to '{lab}'")
    cue(b.T_ZERO, "whistle-start", -20, "full-time referee whistle (ends before the loop)")

# ---------------------------------------------------------------- build the effects stem
SFX = {}
def sample(name):
    if name not in SFX:
        x = load(FX + name + ".mp3")
        if name == "tick": x = x[int(0.09 * SR): int(0.19 * SR)]                     # the first click only (the file has tick-tock)
        if name == "whistle-start": x = x[: int(0.46 * SR)]                          # one blast
        a = np.nonzero(np.abs(x) > np.abs(x).max() * 0.02)[0]; x = x[max(0, a[0] - int(0.003 * SR)):]  # trim lead silence
        n = int(0.004 * SR); x[:n] *= np.linspace(0, 1, n); x[-n * 4:] *= np.linspace(1, 0, n * 4)
        SFX[name] = x / np.abs(x).max()
    return SFX[name]
fx = np.zeros(N, np.float32)
for c in cues:
    t, name, gdb = c[0], c[1], c[2]; x = sample(name) * db(gdb) * np.abs(voice).max() / db(-3) * db(-3)
    if name == "steps":
        L = int(c[4] * SR); x = np.resize(x, L).copy(); n = int(0.03 * SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    i = int(round(t * SR)); n = min(len(x), N - i - int(0.02 * SR))           # nothing runs over the loop point
    x = x[:n].copy(); f = min(n, int(0.03 * SR)); x[-f:] *= np.linspace(1, 0, f); fx[i:i + n] += x
# a very quiet stadium crowd under everything, looped so 43.0 s runs back into 0 s
amb = load(FX + "crowd_amb.mp3")[int(3.0 * SR): int(11.5 * SR)]; L = len(amb); xf = int(1.0 * SR)
bedA = np.zeros(N + xf, np.float32); pos = 0; r = np.linspace(0, 1, xf)
while pos < N + xf:
    seg = amb.copy(); seg[:xf] *= r; seg[-xf:] *= r[::-1]; n = min(len(seg), N + xf - pos); bedA[pos:pos + n] += seg[:n]; pos += L - xf
ambience = bedA[:N].copy(); ambience[:xf] += bedA[N:N + xf]                     # wrap the tail onto the start: seamless loop
ambience *= v_act * db(-24.0) / np.sqrt((ambience ** 2).mean())
cues.append((0.0, "crowd_amb", -24, "stadium crowd ambience, the whole video, looped (24 dB under the voice)"))

# ---------------------------------------------------------------- one short room reverb on music + effects (not the voice)
rng = np.random.default_rng(31); L = int(0.45 * SR); tt = np.arange(L) / SR
ir = rng.standard_normal(L) * np.exp(-6.9 * tt / 0.35); ir[: int(0.008 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum())
def room(x, wet=0.16):
    out = np.zeros((N, x.shape[1]) if x.ndim > 1 else N, np.float32)
    if x.ndim == 1: return x + wet * fftconvolve(x, ir)[:N]
    for ch in range(x.shape[1]): out[:, ch] = x[:, ch] + wet * fftconvolve(x[:, ch], ir)[:N]
    return out
music = room(music, 0.14); fx = room(fx, 0.18)

fx = fx + ambience * 0                                                       # (kept separate so its level reads on its own)
mix = music + voice[:, None] + fx[:, None] + room(ambience, 0.0)[:, None]
sf.write(f"{OUT}/mix_{V}_pre.wav", mix, SR, subtype="FLOAT")
# the music level each second (after ducking and the moves), for the report
per_sec = [round(float(20 * np.log10(np.sqrt((music[i * SR:(i + 1) * SR] ** 2).mean()) + 1e-9)), 1) for i in range(int(TOTAL))]
for nm, x in (("voice", voice), ("music", music.mean(1)), ("fx", fx), ("amb", ambience)): sf.write(f"{OUT}/stem_{V}_{nm}.wav", x, SR, subtype="FLOAT")

# ---------------------------------------------------------------- loudness: two-pass loudnorm to -14 LUFS, true peak under -1 dB
def measure(path, extra=""):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", f"loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json{extra}", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return json.loads(r[r.rindex("{"): r.rindex("}") + 1])
m = measure(f"{OUT}/mix_{V}_pre.wav")
flt = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
       f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{OUT}/mix_{V}_pre.wav", "-af", flt, "-ar", str(SR), "-c:a", "pcm_f32le", f"{OUT}/mix_{V}.wav"], check=True)
# keep exactly TOTAL long
y, _ = sf.read(f"{OUT}/mix_{V}.wav", dtype="float32"); y = y[:N] if len(y) >= N else np.pad(y, ((0, N - len(y)), (0, 0))); sf.write(f"{OUT}/mix_{V}.wav", y, SR, subtype="FLOAT")

# ---------------------------------------------------------------- the video: silent copy from the frames, then the final with AAC 192k
sil = f"{OUT}/silent_{V}.mp4"; fin = f"{OUT}/final_{V}.mp4"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{OUT}/preview_{V}.mp4", "-an", "-c:v", "copy", sil], check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sil, "-i", f"{OUT}/mix_{V}.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{TOTAL:.3f}", fin], check=True)
fm = measure(fin)
cues.sort()
json.dump({"variant": V, "total_s": TOTAL, "bed": BED, "music_db_per_second": per_sec, "loudness": {"integrated_LUFS": fm["input_i"], "true_peak_dBTP": fm["input_tp"], "LRA": fm["input_lra"]},
           "sounds": [dict(t=c[0], sound=c[1], level_db=c[2], what=c[3], **({"length_s": c[4]} if len(c) > 4 else {})) for c in cues]},
          open(f"{OUT}/sound_list_{V}.json", "w"), indent=1, ensure_ascii=False)
for c in cues: print(f"{c[0]:6.2f}  {c[1]:11s} {c[2]:4d} dB  {c[3]}")
print(V, "final:", fin, "| integrated", fm["input_i"], "LUFS | true peak", fm["input_tp"], "dBTP | LRA", fm["input_lra"])
