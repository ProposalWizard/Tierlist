"""The Gaffers band. Every note written here for Knowitball; played by the CC0 VSCO 2 CE recordings (tools/game-music/README.md says how to fetch them: Brass, Percussion).
VSCO_DIR=... python3 tools/gaffers/music.py  -> public/gaffers/sound/m-*.mp3. The three match layers are the same length and start together."""
import os, sys, subprocess, numpy as np, soundfile as sf, pyloudnorm as pl
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")); sys.path.insert(0, R + "/tools/game-music")
from sampler import Inst, Mix, SR
from cuelib import P, chord
OUT = R + "/public/gaffers/sound"; TMP = os.environ.get("TMPDIR", "/tmp")
SP = dict(tuba=("Brass/Tuba/stac/*.wav", .1, .12, 1.0, True), tubaL=("Brass/Tuba/sus/*.wav", .1, .25, .8, True), tbn=("Brass/Tenor Trombone/stac/*.wav", .35, .12, .8, True), tbnL=("Brass/Tenor Trombone/sus/*.wav", .35, .25, .6, True),
  tpt=("Brass/Trumpet/stac/*.wav", -.3, .12, .8, True), tptL=("Brass/Trumpet/sus/*.wav", -.3, .22, .62, True), mute=("Brass/Trumpet/straightM-sus/*.wav", -.25, .2, .8, True), wah=("Brass/Trumpet/harmonM-sus/*.wav", -.2, .25, .9, True),
  bd=("Percussion/BDrumNewhit*.wav", 0, .6, 1.2, False), sn=("Percussion/Snare2-HitNS*.wav", -.1, .25, .62, False), roll=("Percussion/Snare2-rollNS*.wav", -.1, .2, .5, False), crash=("Percussion/cymbal-crash1_*.wav", .25, 2, .6, False), tamb=("Percussion/Tamb*.wav", .3, .15, .55, False), cow=("Percussion/Cowbell*.wav", -.35, .15, .4, False), glock=("Percussion/Glock/*.wav", .25, .9, .45, True), timp=("Percussion/Timpani/Timpani*_Hit*.wav", .05, 1, .9, True))
_I = {}
def retune(inst):
    """The shared sampler's pitch reading can be a quarter-semitone out on short notes. Read each take again, on the held part."""
    import librosa
    from sampler import load
    for f in inst.files:
        y = load(f).mean(0)[int(.04 * SR):int(.6 * SR)]; mid = 440 * 2 ** ((inst.pitch[f] - 69) / 12)
        if len(y) < 9000: continue
        q, v, _ = librosa.pyin(y / (abs(y).max() + 1e-9), fmin=mid / 1.3, fmax=mid * 1.3, sr=SR, frame_length=8192, hop_length=512, resolution=.02); q = q[v]
        n = 12 * np.log2(np.median(q) / 440) + 69 if len(q) > 3 else 99
        if abs(n - inst.pitch[f]) < .6: inst.pitch[f] = float(n)  # further out than that is a misreading, not a tuning
def I(k):
    if k not in _I: a, pan, rel, g, pt = SP[k]; _I[k] = Inst(a, pan=pan, release=rel, gain=g, pitched=pt); pt and retune(_I[k])
    return _I[k]
rng = np.random.default_rng(5)
from scipy.signal import butter, sosfilt
def clap():
    n = int(.22 * SR); t = np.arange(n) / SR; x = np.zeros((2, n))
    for d in (0, .009, .019, .028): e = np.where(t >= d, np.exp(-(t - d) * (38 if d == .028 else 190)), 0); x += rng.standard_normal((2, n)) * e
    return sosfilt(butter(2, [750, 3800], "band", fs=SR, output="sos"), x) * .15
class Tune:
    def __init__(s, bpm, bars, swing=0.0): s.B = 60 / bpm; s.len = bars * 4 * s.B; s.m = Mix(s.len + 6); s.sw = swing; s.cl = np.zeros_like(s.m.buf)
    def t(s, b): e = b % 1; return (b + (s.sw if abs(e - .5) < .01 else 0)) * s.B + float(rng.normal(0, .003))
    def n(s, k, p, b, d, v): t = s.t(b); s.m.add(I(k), P(p) if isinstance(p, str) else p, max(0, t), d * s.B, int(np.clip(v + rng.normal(0, 3), 1, 127)), "o")
    def clap(s, b, g=1.): c = clap() * g; i = int(max(0, s.t(b)) * SR); s.cl[:, i:i + c.shape[1]] += c
    def line(s, ks, b, notes, v, oct=0):
        for p, d in notes:
            if p:
                for k in ks: s.n(k, P(p) + oct, b, d * .92, v)
            b += d
    def stab(s, k, name, b, d, v, o=3):
        r, iv = chord(name); 
        for i in iv[:3]: m = 12 * (o + 1) + r + i; s.n(k, m if m < P("A4") else m - 12, b, d, v)
    def mixdown(s, wet=.16):
        w = s.m.hall(s.m.groups.get("o", np.zeros_like(s.m.buf)) + s.cl, seconds=1.3, wet=wet); L = int(s.len * SR); b = w[:, :L].copy(); tail = w[:, L:L * 2]; b[:, :tail.shape[1]] += tail[:, :L]; return b  # the end rings into the start
def save(name, x, lufs, pad=.5, loop=True, ref=None):
    g = 10 ** ((lufs - pl.Meter(SR).integrated_loudness((x if ref is None else ref).T)) / 20); x = np.tanh(x * g * 1.0) if np.abs(x * g).max() > .85 else x * g
    if loop: n = int(pad * SR); x = np.concatenate([x[:, -n:], x, x[:, :n]], 1)
    f = f"{TMP}/{name}.wav"; sf.write(f, x.T, SR); subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f, "-b:a", "112k", f"{OUT}/m-{name}.mp3"], check=True); print(name, round(x.shape[1] / SR, 3), "s")
# The tune: cheeky, stompy, easy to whistle. G major with a flat seventh that sticks its tongue out.
CH = ["G", "G", "C", "G", "G", "Em", "A7", "D7", "G", "G7", "C", "Cm", "G", "D7", "G", "D7"]
A1 = [("D4", .5), ("G4", .5), ("G4", .5), ("A4", .5), ("B4", 1), ("G4", 1), ("B4", .5), ("C5", .5), ("B4", .5), ("A4", .5), ("G4", 2)]
A2 = [("E4", .5), ("G4", .5), ("C5", .5), ("B4", .5), ("A4", 1), ("G4", 1), ("D4", .5), ("D4", .5), ("E4", .5), ("F#4", .5), ("G4", 2)]
A3 = [("D4", .5), ("G4", .5), ("G4", .5), ("A4", .5), ("B4", 1), ("D5", 1), ("B4", .5), ("B4", .5), ("A4", .5), ("G4", .5), ("E4", 2)]
A4 = [("C#5", .5), ("C#5", .5), ("B4", .5), ("A4", .5), ("G4", 1), ("E4", 1), ("F#4", .5), ("A4", .5), ("C5", .5), ("A4", .5), ("D5", 1), (None, 1)]
B1 = [("D5", 1), ("B4", .5), ("G4", .5), ("D5", 1), ("B4", 1), ("F4", .5), ("G4", .5), ("B4", .5), ("D5", .5), ("F4", 2)]
B2 = [("E5", 1), ("C5", .5), ("G4", .5), ("E5", 1), ("C5", 1), ("Eb5", 1), ("C5", .5), ("G4", .5), ("Eb5", 1), ("C5", 1)]
B3 = [("D5", .5), ("B4", .5), ("G4", .5), ("B4", .5), ("D5", 1), ("B4", 1), ("A4", .5), ("F#4", .5), ("D4", .5), ("F#4", .5), ("A4", 1), ("C5", 1)]
B4 = [("B4", .5), ("A4", .5), ("G4", .5), ("D4", .5), ("G4", 1), (None, 1), ("D4", .5), ("E4", .5), ("F#4", .5), ("A4", .5), ("D5", 1), (None, 1)]
MEL = A1 + A2 + A3 + A4 + B1 + B2 + B3 + B4
def bass(T, k, v, busy=True):
    for i, c in enumerate(CH):
        r, iv = chord(c); lo = 24 + r if r >= 7 else 36 + r; fi = lo + 7 if lo + 7 < 48 else lo - 5; b = i * 4
        T.n(k, lo, b, .5, v); T.n(k, fi, b + 2, .5, v - 6)
        if busy: T.n(k, lo, b + 1.5, .3, v - 20); T.n(k, [lo + iv[1], lo + 12][i % 2], b + 3.5, .3, v - 16)
def drums(T, v=90, full=True):
    for i in range(16):
        b = i * 4; T.n("bd", 60, b, 1, v + 10); T.n("bd", 60, b + 2, 1, v); T.clap(b + 1); T.clap(b + 3); T.n("tamb", 60, b + 1, .3, v - 30); T.n("tamb", 60, b + 3, .3, v - 30)
        if full: T.n("bd", 60, b + 2.5, .8, v - 18); [T.n("sn", 60, b + q, .2, v - 34 + (20 if q in (1, 3) else 0)) for q in (.5, 1, 1.5, 2.5, 3, 3.5)]
        if full and i % 4 == 3: [T.n("sn", 60, b + 3 + q / 4, .15, v - 20 + q * 7) for q in range(4)]
if __name__ == "__main__":
    a = Tune(126, 16); bass(a, "tuba", 96); drums(a, 88)
    for i, c in enumerate(CH): [a.stab("tbn", c, i * 4 + q, .3, 62) for q in (1, 3)]
    b = Tune(126, 16); b.line(["tpt"], 0, MEL, 88); b.line(["tbn"], 32, MEL[len(A1 + A2 + A3 + A4):], 70, -12)
    for i, c in enumerate(CH): b.stab("tbn", c, i * 4 + 2.5, .4, 72)
    b.n("crash", 60, 0, 3, 74); b.n("crash", 60, 32, 3, 70)
    c = Tune(126, 16)
    for i, h in enumerate(CH): r, iv = chord(h); L = [55 + (r - 7) % 12 + x for x in (iv[0], iv[2], iv[1], iv[2])]; [c.n("tpt", L[q % 4] + (12 if L[q % 4] < 60 else 0), i * 4 + q / 2, .22, 58 + (14 if q % 4 == 0 else 0)) for q in range(8)]; [c.n("sn", 60, i * 4 + q / 4, .12, 40 + (22 if q % 4 == 0 else 0)) for q in range(16)]; [c.n("cow", 60, i * 4 + q, .2, 52) for q in range(4)]; c.n("timp", 43 if r == 7 else 45 if r in (9, 2) else 48 - 0 if r == 0 else 40 + 0, i * 4, 1, 88); c.n("timp", 38, i * 4 + 3, .6, 64)
    A, B, C = a.mixdown() * .72, b.mixdown() * 1.75, c.mixdown() * 1.5; ref = A + B
    save("match-1", A, -21, ref=ref); save("match-2", B, -21, ref=ref); save("match-3", C, -21, ref=ref)
    m = Tune(100, 16, swing=.13); bass(m, "tuba", 74, False); m.line(["mute"], 0, MEL, 70)
    for i, h in enumerate(CH): [m.stab("tbn", h, i * 4 + q, .22, 44) for q in (1, 3)]; m.clap(i * 4 + 1, .45); m.clap(i * 4 + 3, .45); m.n("tamb", 60, i * 4 + 3, .2, 44); m.n("bd", 60, i * 4, .6, 60)
    for q, (p, d) in enumerate([("G5", 1), ("D5", 1), ("B4", 1), ("D5", 1)] * 8): m.n("glock", P(p) + 12, 32 + q, .6, 40)
    save("menu", m.mixdown(.2), -23)
    def sting(name, bpm, beats, f, lufs=-17): t = Tune(bpm, beats / 4); f(t); w = t.m.hall(t.m.groups["o"] + t.cl, seconds=1.4, wet=.18)[:, :int((beats * t.B + 1.6) * SR)]; w[:, -int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR)); save(name, w, lufs, loop=False)
    def chd(t, b, ps, d, v, k="tptL", lo="tbnL"):
        for p in ps: t.n(k if P(p) >= 62 else lo, p, b, d, v)
    def goal(t): t.n("roll", 60, 0, .5, 80); t.line(["tpt"], .5, [("D4", .25), ("G4", .25), ("B4", .5), ("G4", .25), ("B4", .25)], 104); chd(t, 2, ("G3", "B3", "D4", "G4", "D5"), 1.8, 112); t.n("tubaL", "G1", 2, 1.8, 104); t.n("crash", 60, 2, 3, 104); t.n("bd", 60, 2, 1, 116); [t.n("timp", 43, 2 + q / 4, .3, 92) for q in range(4)]
    def conc(t): t.line(["wah"], 0, [("D5", .66), ("C#5", .66), ("C5", .66), ("B4", 1.8)], 96); t.line(["tbnL"], 0, [("Bb3", .66), ("A3", .66), ("Ab3", .66), ("G3", 1.8)], 84); t.n("tubaL", "G1", 2, 1.6, 88)
    def win(t): t.line(["tpt"], 0, [("D4", .33), ("D4", .33), ("D4", .34), ("G4", 1), ("B4", 1), ("A4", .5), ("G4", .5), ("A4", .5), ("B4", .5)], 104); t.stab("tbn", "G", 1, .5, 88); t.stab("tbn", "C", 2, .5, 88); t.stab("tbn", "D", 3, .5, 90); t.stab("tbn", "D7", 4, .5, 92); chd(t, 5, ("G3", "B3", "D4", "G4", "B4", "G5"), 2.6, 116); t.n("tubaL", "G1", 5, 2.6, 108); [t.n("bd", 60, q, .6, 96) for q in (1, 2, 3, 4)]; t.n("crash", 60, 5, 3, 110); t.n("roll", 60, 4, 1, 92); [t.n("timp", 43, 5 + q / 4, .3, 90) for q in range(8)]
    def lose(t): t.line(["mute"], 0, [("B4", .75), ("A4", .25), ("G4", 1), ("E4", 1), ("D4", 2)], 78); t.line(["tbnL"], 0, [("G3", 1), ("E3", 1), ("C3", 1), ("G2", 2)], 70); t.n("tubaL", "G1", 3, 2, 74)
    def kick(t): t.line(["tpt"], 0, [("G4", .5), ("G4", .25), ("G4", .25), ("D5", 1.5)], 100); t.line(["tbn"], 0, [("B3", .5), ("B3", .25), ("B3", .25), ("G3", 1.5)], 92); t.n("tuba", "G1", 1, 1, 100); t.n("bd", 60, 0, .5, 100); t.n("bd", 60, 1, .8, 112); t.n("crash", 60, 1, 2, 88)
    def press(t): t.line(["tpt"], 0, [("G4", .25), ("Ab4", .25), ("A4", .25), ("Bb4", .25), ("B4", .25), ("C5", .25), ("C#5", .25), ("D5", 1.6)], 104); t.line(["tbn"], 0, [("G3", .25), ("Ab3", .25), ("A3", .25), ("Bb3", .25), ("B3", .25), ("C4", .25), ("C#4", .25), ("D4", 1.6)], 96); t.n("roll", 60, 0, 1.7, 90); t.n("bd", 60, 1.75, 1, 116); t.n("crash", 60, 1.75, 2, 100)
    sting("goal", 126, 4, goal); sting("conceded", 116, 4, conc, -19); sting("win", 126, 8, win); sting("lose", 92, 5, lose, -20); sting("kickoff", 126, 3, kick, -18); sting("press", 126, 3.5, press, -18)
