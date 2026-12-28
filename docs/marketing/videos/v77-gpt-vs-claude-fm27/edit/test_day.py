"""v77: a made-up filming day, to try the cutter with before anything is filmed. Every picture says TEST, the voice is an offline computer voice.

  python3 test_day.py            the pretend raw files, in .recordings/v77-gpt-vs-claude-fm27/test/raw/
  python3 test_day.py voice      only the voice lines (slow: about 5 seconds of work for each second of speech)

What it copies from the real day: 10-minute OBS files, a check-in that runs over the end of one file, a fluffed take before AND after a good one,
two seconds of nothing before the name in the reveal, dead air between lines, the 8 challenges done on one game and then on the other."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
import cards
from look import *            # noqa: F401,F403
T = os.path.join(MEDIA, "test"); RAW, VOX, SR = os.path.join(T, "raw"), os.path.join(T, "voice"), 24000
P = {l["k"]: l["t"] for l in json.load(open(os.path.join(HERE, "..", "kit", "prompter.json")))}
fill_in = lambda k, *v: __import__("functools").reduce(lambda s, x: __import__("re").sub(r"\[[^\]]*\]", x, s, count=1), v, P[k])
LINES = {**{k: P[k] for k in "G1 M0 G2 O1 M1 R1 R2 W1 W2 P1 S2 E1 N4 L0 L1 L2 L3 L4 L5 L6 L7 L8 J1 J3 V4b X1 X2 Z1 Z2 Z3 SH1 SH2".split()}, "sa": "This is Claude's game.", "sb": "This is ChatGPT's game.", "O4": fill_in("O4", "Tester"), "C1": "Claude has a league table already. ChatGPT still hasn't got any players.", "C2": "Okay, ChatGPT has just made a pitch.",
         "C3": "Claude just asked me a question. All I'm allowed to say is, your call, keep going.", "C4": "They're both playing test matches now.", "C5": "ChatGPT's finished already. Nineteen minutes.", "S3": "Sending. Three. Two. One.", "E2": fill_in("E2", "ChatGPT's"), "N3": fill_in("N3", "Claude"),
         "N1": fill_in("N1", "nobody ever gets tired, the ball goes straight through people, and I can't find the squad page", "every game ends nil nil, the players are just dots, and the news never changes"), "W2b": "One line asked for a tool only Claude has. I took it out. Nothing else changed.",
         "pa": "Right, this is Claude's game. Oh, there's a proper table. And they actually run!", "pb": "Now this is ChatGPT's game. Wait, what? My keeper's playing up front. That's broken.", "L2x": "Two. I'm offering one pound for the, the best... no, sorry.", "react2": "Sending it. And they've said no. Good. That's a pass.",
         "r1": "Twentieth. Sixteen played, eleven points. That's a pass.", "r3": "He's signed. And he's starting. Look, he's on the pitch. That's a pass.", "r4": "Go on. Go on! It's in! One nil. And it says one nil.", "r4b": "It's in the net. And it still says nil nil. That's a fail.",
         "r5": "We've won. My striker kept a clean sheet. That's a fail.", "r5b": "Lost six nil. Perfect, that's a pass.", "r6": "We've won away! We're off the bottom. Come on.", "L6b": fill_in("L6b", "Claude", "sixteenth", "forty", "stay up"), "L6b2": fill_in("L6b", "ChatGPT", "eighteenth", "thirty three", "go down"),
         "r7": "Yep. It adds up. That's a pass.", "r8": "Ten games, ten defeats. And the board says they're happy with me!", "r8b": "I've been sacked! They've sacked me. Finally.", "L9": fill_in("L9", "thirty", "thirty five"), "V1": "Game A was made by... ChatGPT.", "V3x": "Out of a hundred, Claude got seventy... wait, let me do that again.",
         "V3": fill_in("V3", "Claude", "seventy one", "ChatGPT", "eighty two"), "j1a": "This one looks good. I can actually see the players running. Looks, eight out of ten.", "j1b": "Game A. It feels like something Claude would do.", "j2a": "I can't work out how to make a sub. That's annoying. Easy to use, seven.",
         "j2b": "Game B. Definitely Game B.", "j3a": "They've just turned my bid down. That's exactly what the real game does to me.", "j3b": "I think it's Game B."}
WHO = {"j1": "bm_lewis", "j2": "am_michael", "j3": "bf_isabella"}

def voices():
    os.makedirs(VOX, exist_ok=True); todo = [k for k in LINES if not os.path.exists(f"{VOX}/{k}.wav")]
    if not todo: return
    from kokoro_onnx import Kokoro
    K = os.path.join(REPO, ".recordings", "kokoro"); k = Kokoro(f"{K}/kokoro-v1.0.onnx", f"{K}/voices-v1.0.bin")
    for n in todo: v = WHO.get(n[:2], "bm_george"); a, sr = k.create(LINES[n], voice=v, speed=1.15, lang="en-us" if v[0] == "a" else "en-gb"); sf.write(f"{VOX}/{n}.wav", a, sr); print("voice", n, flush=True)
def vox(k):
    x, sr = sf.read(f"{VOX}/{k}.wav", dtype="float32")
    if k == "V1":                                                                       # two seconds of nothing before the name, as the script asks
        e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, "same")); q = np.flatnonzero(e[int(.8 * sr):-int(.6 * sr)] < .004); i = int(.8 * sr) + int(np.median(q)) if len(q) else int(.62 * len(x)); x = np.r_[x[:i], np.zeros(int(1.9 * sr), np.float32), x[i:]]
    return x

# ------------------------------------------------------------------ what is on the pretend screens
G = cards.TestFootage()
def person(c, x, y, w, h, loud, col=(150, 150, 150)):
    c.box(x, y, w, h, (92, 94, 100)); r = int(h * .5); sp = dot(r, col); c.put(sp, x + w / 2 - r / 2, y + h * .14); b = dot(int(h * 1.1), col); c.put(b, x + w / 2 - b.w / 2, y + h * .72) if y + h * .72 + b.h <= H + b.h else None; m = 4 + int(loud * h * .09); c.box(x + w / 2 - h * .07, y + h * .47, h * .14, m, INK)
def app(c, x, name, col, u, seed):
    """A drawn stand-in for a coding app: grey bars instead of words, so nothing here can be taken for the real thing."""
    c.box(x, 0, 960, H, (24, 25, 29)); c.box(x, 0, 960, 64, (40, 42, 48)); c.text(f"TEST {name}", x + 24, 34, 44, col); r = np.random.default_rng(seed); rows = 25; shown = int(u * 260); first = max(0, shown - rows)
    W_ = r.integers(120, 760, 300); C_ = r.integers(0, 4, 300)
    for i in range(first, shown): y = 84 + (i - first) * 38; c.box(x + 28 + (i % 3) * 26, y, int(W_[i]), 20, [(86, 90, 100), (120, 124, 134), col, (70, 74, 82)][C_[i]])
def scene(name, t, clock, loud):
    c = Canvas()
    if name == "apps":
        left = max(0, clock[1] - (t - clock[0])); u = 1 - left / clock[1]; app(c, 0, "CLAUDE", AI["claude"], min(1, u * 1.15), 1); app(c, 960, "CODEX", AI["chatgpt"], min(1, u * 1.45), 2); c.box(640, 0, 640, 200, WHITE); c.digits(f"{int(left // 60):02d}:{int(left % 60):02d}", 960, 100, 150, INK, a="m")
    elif name in ("chat", "pickers"):
        c.box(0, 0, W, H, (24, 25, 29)); c.text("TEST CHAT WINDOW" if name == "chat" else "TEST MODEL PICKERS", 60, 60, 60); r = np.random.default_rng(5)
        for i in range(14): c.box(200, 150 + i * 60, int(r.integers(300, 1000)), 26, (86, 90, 100))
    elif name == "face": person(c, 0, 0, W, H, loud); c.text("TEST", 960, 960, 120, INK, a="m"); return c.a
    elif name.startswith("bid"):                                                        # the £1 bid, once: the box opens, the money goes in, he sends it, the answer comes. "bid2@31.5" = part 2, started at second 31.5
        k, _, t0 = name.partition("@"); u = t - float(t0); a, b, v, wait = {"bid1": (0, 1.25, 1, 0), "bid2": (1.5, 3.0, .4, 0), "bid3": (3.0, 5.8, 1, .5)}[k]; c.a = fill(G.pic("bid", min(b, a + max(0, u - wait) * v))).copy()
    else:
        k, _, n = name.partition(":"); im = G.pic(k, t if not n else (int(n) + .5) / 15); c.a = fill(im).copy()
    person(c, 1440, 810, 480, 270, loud); return c.a

# ------------------------------------------------------------------ writing a file
def write(name, secs, fps, says, shows, clock=(0, 3600), every=None, abr="64k"):
    """says = [(second, line)], shows = [(from second, scene)]. every = seconds between full pictures (OBS default: about 8)."""
    out = os.path.join(RAW, name)
    if os.path.exists(out): return
    n = int(secs * SR); a = np.random.default_rng(3).standard_normal(n).astype(np.float32) * .0009
    for at, x in says: i = int(at * SR); x = x[:max(0, n - max(0, i))] if i >= 0 else x[-i:]; i = max(0, i); a[i:i + len(x)] += x[:n - i] * .7
    wav = out + ".wav"; sf.write(wav, a, SR); e = np.sqrt(np.convolve(a ** 2, np.ones(1200) / 1200, "same")); e = np.clip(e / .12, 0, 1)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "veryfast", "-crf", "27", "-g", str(max(1, int((every or 8) * fps))), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", abr, "-ac", "1", "-threads", "3", out + ".part.mp4"], stdin=subprocess.PIPE)
    for k in range(int(secs * fps)): t = k / fps; sc = [s for s0, s in shows if s0 <= t][-1]; p.stdin.write(np.ascontiguousarray(scene(sc, t, clock, float(e[min(n - 1, int(t * SR))]))).tobytes())
    p.stdin.close(); p.wait(); os.replace(out + ".part.mp4", out); os.remove(wav); print(f"{name}  {secs:.0f} s  {os.path.getsize(out) / 1e6:.1f} MB", flush=True)
def talk(name, script, fps=15, clock=(0, 3600)):
    """script = lines, waits (numbers) and scenes ("show matchA") one after the other."""
    t, says, shows = 1.0, [], []
    for s in script:
        if isinstance(s, (int, float)): t += s
        elif s.startswith("show "): shows.append((0.0 if not shows else t, s[5:] + (f"@{t:.2f}" if s[5:8] == "bid" else "")))
        else: x = vox(s); says.append((t, x)); t += len(x) / SR
    write(name, t + 1.5, fps, says, shows, clock)
def round_(starts, secs, says):
    """A round as OBS writes it: a new file every 10 minutes. The clock starts when he has said 'one'."""
    go = says[0][0] + len(vox(says[0][1])) / SR; full = 3600 if secs > 1900 else 1800
    for k, s in enumerate(starts): d = min(600, secs - 600 * k); write(f"2026-01-01 {s}.mp4", d, .5, [(at - 600 * k, vox(l)) for at, l in says if at + 12 > 600 * k and at < 600 * k + d], [(0, "apps")], (go - 600 * k, full), abr="32k")

def same(n): return ["show pages:0", f"Z{n}", 1, "sa", 2, "show matchA", 11, "show pages:0", 1, "sb", 2, "show matchB", 11]      # the same shot after round n: hands off for ten seconds in each game
def main():
    voices()
    if sys.argv[1:] == ["voice"]: return
    os.makedirs(RAW, exist_ok=True); L = lambda n, *x: [f"L{n}", *x]
    talk("2026-01-01 09-50-00.mp4", ["show chat", 1, "W1", 4, "W2", 1, "W2b", 3, "show pickers", "P1", 1], 5)
    round_(["10-00-00", "10-10-00", "10-20-00", "10-30-00", "10-40-00", "10-50-00"], 3600, [(6, "S2"), (595, "C1"), (1290, "C2"), (2050, "C3"), (2900, "C4")])
    talk("2026-01-01 11-00-00.mp4", ["show pages:3", 3, "E1", 2, "show matchA", 1, "pa", 3, "show matchB", 1, "pb", 3, *same(1), "show pages:0", "E2", 2, "show pages:4", "N1", 2], 15)
    round_(["11-05-00", "11-15-00", "11-25-00"], 1500, [(3, "S3"), (1172, "C5")])
    talk("2026-01-01 11-32-00.mp4", ["show matchA", 1, "pa", 2, "show matchB", 1, "pb", 2, "N3", 2, *same(2), "show pages:0", "N4", 1], 15)
    round_(["11-40-00", "11-50-00", "12-00-00"], 1790, [(3, "S3"), (905, "C2")])
    talk("2026-01-01 12-50-00.mp4", [*same(3), 1])
    a = ["show pages:0", "L0", 2, "L1", .8, "show pages:6", 1.4, "r1", 4, "show bid1", "L2x", 1.6, *L(2, .6), "show bid2", 5, "show bid3", "react2", 2.0, "L2x", 5, "show pages:4", *L(3, 1.8, "show matchB", "r3"), 3, "show matchA", *L(4, 1.5, "r4"), 4, "show matchB", *L(5, 3, "r5"), 3, "show matchA", *L(6, 3, "r6"), 4, "show pages:6", "L6b", 4, *L(7, 3, "r7"), 3, "show pages:7", *L(8, 3, "r8"), 5]
    b = ["show pages:0", 1, "L1", .8, "show pages:6", 1.2, "r1", 3, "show bid1", *L(2, 1), "show bid2", 6, "show bid3", "react2", 3, "show pages:4", *L(3, 2, "show matchA", "r3"), 3, "show matchB", *L(4, 2, "r4b"), 3, "show matchA", *L(5, 3, "r5b"), 3, "show matchB", *L(6, 3, "r6"), 3, "show pages:6", "L6b2", 3, *L(7, 3, "r7"), 3, "show pages:7", *L(8, 3, "r8", 4, "r8b"), 3, "show pages:0", "L9", 2]
    talk("2026-01-01 13-00-00.mp4", a); talk("2026-01-01 13-12-00.mp4", b)
    talk("DJI_20260101150000_0001_D.MP4", ["show face", "O1", 3, "O4", 3, "M1", 3, "R1", 3, "R2", 4, "V1", 3, "V3x", 2.2, "V3", 3, "V4b", 3, "X1", 3, "X2", 6, "G1", 3, "M0", 3, "G2", 3, "J1", 2])
    talk("DJI_20260101153000_0002_D.MP4", ["show face", "SH1", 3, "SH2", 2])              # the two lines that are only for the short
    for j, w in ((1, "mikey"), (2, "leo"), (3, "tester")): talk(f"judge-{w}.mp4", [f"show match{'AB'[j % 2]}", 1, f"j{j}a", 3, "J3", 1.2, f"j{j}b", 1])
if __name__ == "__main__": main()
