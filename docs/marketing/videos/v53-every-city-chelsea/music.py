"""v53 music: ONE own-made track, built note by note in numpy (no samples, no paid tools, no AI music).
Harry 12 Dec 2026: "switch it up on the animation and sounds, link the results directly to a track".
v27/v28 had no music, only a drum or marimba hit per result. v53 has a real track: a 132 bpm house groove in
A minor (Am - F - C - G), four-on-the-floor kick, off-beat bass, pumping chords, claps, hats.
build.py does NOT trust this file's grid: it runs beat detection (librosa) on the rendered track and puts
every result on a detected beat.
Layout in beats (0.4545 s each):
  0-3   intro (no kick: pad, hats, plucks)      4-61  groove, one result per beat (58 games)
  62-63 snare fill                              64    the end hit (crash + big chord)
  64-79 outro groove (end card, then Discord)   80    last chord rings out
    python3 docs/marketing/videos/v53-every-city-chelsea/music.py   ->  .recordings/v53-every-city-chelsea/track.wav"""
import os, json, wave
import numpy as np
from scipy.signal import butter, sosfilt

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v53-every-city-chelsea"; os.makedirs(WK, exist_ok=True)
SR = 44100; BPM = 132; B = 60 / BPM
N_BEATS = 80; TAIL = 1.6
L = int((N_BEATS * B + TAIL) * SR)
rng = np.random.default_rng(53)
mixL = np.zeros(L, np.float32); mixR = np.zeros(L, np.float32)

def t_(d): return np.arange(int(d * SR)) / SR
def lp(x, f, order=2): return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def norm(x): return x / (np.abs(x).max() + 1e-9)
def put(x, t, g=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= L: return
    n = min(len(x), L - i); l = g * np.sqrt(0.5 * (1 - pan)); r = g * np.sqrt(0.5 * (1 + pan))
    mixL[i:i + n] += x[:n] * l; mixR[i:i + n] += x[:n] * r
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def saw(f, d, det=0.0):
    t = t_(d); ph = (f * (1 + det)) * t + rng.random()
    return 2 * (ph % 1.0) - 1

# ---- drums
def kick():
    t = t_(0.42); f = 48 + 140 * np.exp(-t / 0.03)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.2)
    x[:60] += rng.standard_normal(60) * 0.3 * np.linspace(1, 0, 60)
    return norm(np.tanh(1.6 * x))
def clap():
    t = t_(0.28); n = bp(rng.standard_normal(len(t)), 900, 5000); env = np.zeros(len(t))
    for k, off in enumerate((0.0, 0.009, 0.018, 0.027)):
        i = int(off * SR); env[i:] = np.maximum(env[i:], np.exp(-t[:len(t) - i] / (0.008 if k < 3 else 0.07)))
    return norm(n * env)
def hat(open_=False):
    t = t_(0.2 if open_ else 0.05); return norm(hp(rng.standard_normal(len(t)), 7000, 4) * np.exp(-t / (0.06 if open_ else 0.012)))
def snare():
    t = t_(0.22); body = np.sin(2 * np.pi * 200 * t) * np.exp(-t / 0.05)
    return norm(0.5 * body + bp(rng.standard_normal(len(t)), 1500, 8000) * np.exp(-t / 0.08))
def crash():
    t = t_(2.2); return norm(hp(rng.standard_normal(len(t)), 4000, 2) * np.exp(-t / 0.7))

# ---- tonal parts
CHORDS = {"Am": [57, 60, 64], "F": [53, 57, 60], "C": [55, 60, 64], "G": [55, 59, 62]}
ROOT = {"Am": 45, "F": 41, "C": 48, "G": 43}
PROG = ["Am", "F", "C", "G"]
OUTRO = ["F", "G", "Am", "Am"]
def pump(d):   # sidechain: duck after every kick
    t = t_(d); return 1 - 0.65 * np.exp(-((t % B) / 0.09))
def pad(chord, d, cutoff):
    x = sum(saw(hz(m), d, det) for m in CHORDS[chord] for det in (-0.006, 0.0, 0.007))
    x = lp(x, cutoff, 2) / 9
    t = t_(d); env = np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.05)
    return x * env
def bass(m, d):
    t = t_(d); f = hz(m); x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.25 * lp(saw(f, d), 600)
    return x * np.minimum(1, t / 0.005) * np.exp(-t / 0.16)
def pluck(m, d=0.22):
    t = t_(d); f = hz(m); x = lp(saw(f, d) + saw(f, d, 0.004), 2400) * np.exp(-t / 0.07)
    return x

def bar_chord(bar):
    return PROG[(bar - 1) % 4] if bar < 16 else OUTRO[(bar - 16) % 4]

K, CL, HC, HO, SN, CR = kick(), clap(), hat(), hat(True), snare(), crash()
for bar in range(0, 20):
    t0 = bar * 4 * B; ch = "Am" if bar == 0 else bar_chord(bar)
    intro = bar == 0
    # pad chords: one per bar, pumping; filtered closed in the intro, opening up as the groove goes on
    cut = 700 if intro else 1500 + 1600 * min(1, bar / 15)
    p = pad(ch, 4 * B, cut) * (1.0 if intro else pump(4 * B)); put(p, t0, 0.55, -0.15); put(p, t0, 0.55, 0.15)
    for k in range(4):
        tb = t0 + k * B
        if not intro: put(K, tb, 0.95)
        if k in (1, 3): put(CL, tb, 0.55 if not intro else 0.4, 0.05)
        put(HO, tb + B / 2, 0.22, 0.3)
        for s in range(4): put(HC, tb + s * B / 4, 0.1 + (0.05 if s == 2 else 0), -0.3)
        if not intro:
            put(bass(ROOT[ch], B / 2), tb + B / 2, 0.55)
            put(bass(ROOT[ch] + 12, B / 4), tb + 3 * B / 4, 0.2)
        # pluck arpeggio on every beat (gives each beat a clear onset, also in the intro)
        notes = CHORDS[ch]; put(pluck(notes[k % 3] + 12), tb, 0.22, 0.25 if k % 2 else -0.25)
    if bar == 15:   # beats 62-63 (bar 15, beats 2-3): snare fill into the end hit
        for s in range(8): put(SN, t0 + 2 * B + s * B / 4, 0.18 + 0.05 * s, 0.0)
# the end hit on beat 64 and the last chord on beat 80
put(CR, 64 * B, 0.5, 0.2); put(norm(pad("Am", 2.5, 2600) * np.exp(-t_(2.5) / 0.8)), 64 * B, 0.5)
put(K, 80 * B, 0.9); put(CR, 80 * B, 0.35, -0.2); put(norm(pad("Am", TAIL, 1800) * np.exp(-t_(TAIL) / 0.5)), 80 * B, 0.45)

st = np.stack([mixL, mixR], 1); st = np.tanh(st / (np.abs(st).max() + 1e-9) * 1.4) * 0.89
with wave.open(WK + "/track.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
json.dump({"bpm": BPM, "beat": B, "grid_beats": [i * B for i in range(N_BEATS + 1)], "reveal_beats": [4, 61],
           "end_beat": 64, "last_beat": 80, "length": L / SR}, open(WK + "/track_grid.json", "w"))
print(WK + "/track.wav", round(L / SR, 2), "s")
