"""Harry's recordings in, one command, the episode and the short made again with him in them.

    python3 build/harry.py --camera DJI_0012.MP4 --voice DJI_0013.MP4 --live obs.mp4 --face DJI_0014.MP4 --make

--camera   he talks to camera: E02 E03 E03b E10 E16 to E19. One long take or several files. Every line goes in as his film.
--voice    he only talks: E01, E04 to E09, E11 to E13. Sound or video, only the sound is used. Can be the same file as --camera.
--live     the screen recording of his match (E14, E15). It needs no more than this: the tool listens for the two lines and takes
           10 seconds from "Okay. New career." and 65 seconds up to "That's the bit that annoys me."
--cut      other pieces of the match: --cut 6:02-6:14 --cut 21:30-22:35   (times in the screen recording)
--face     his face while he plays: a small picture in the corner, laid on the screen by its sound. --corner br | bl | tr | tl
--make     then the episode and the short are made. Without it: only cut, and the list of what it heard, to check first.

He can fluff a line, stop for two seconds and say it again: the last good read wins. Any part may be left out or come later:
what is missing keeps its card or the guide voice, and the film's last lines say which. Nothing here goes to git or to a paid service.
"""
import argparse, os, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lines
sys.path.append("/home/user/Tierlist/docs/marketing/videos/v81-devlog-shorts/build")
import take as T
SR = 48000; OUT = lines.REC + "/harry"; HERE = os.path.dirname(os.path.abspath(__file__)); LOOK = "fps=30,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1"
X264 = ["-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-ar", "48000"]
SCRIPT = list(lines.TEXT)


def ff(*a): subprocess.run(["nice", "-n", "10", "ffmpeg", "-v", "error", "-y", "-threads", "3", *a], check=True)
def sec(t): p = [float(x) for x in t.split(":")]; return sum(x * 60 ** i for i, x in enumerate(reversed(p)))
def clock(t): return f"{int(t // 60)}:{t % 60:04.1f}"


def find(src, want):
    """-> his sound, {line: (from, to, how well, what it heard)}. The lines are looked for in the order of the script and in the order he films them; the better fit counts"""
    x, W, P = T.hear(src); P = T.edges(x, P); best = None
    cam = [k for k in SCRIPT if k in lines.CAMERA]; rest = [k for k in SCRIPT if k not in lines.CAMERA]
    for order in ([k for k in SCRIPT if k in want], [k for k in cam + rest if k in want]):
        M = T.match([T.words(lines.TEXT[k]) for k in order], W); s = sum(m[2] for m in M if m)
        if best is None or s > best[0] + .01: best = (s, order, M)
    _, order, M = best; o = {}
    for i, (k, m) in enumerate(zip(order, M)):
        if not m or m[2] < .55: continue
        p, q, r = m; before = max([n[1] for n in M[:i] if n] or [-1]); after = min([n[0] for n in M[i + 1:] if n] or [len(W)]); f, e = p, q
        while f - 1 > before and W[f - 1][3] == W[p][3]: f -= 1
        while e + 1 < after and W[e + 1][3] == W[q][3]: e += 1
        a = P[W[p][3]][0] - .08 if p - f <= 2 and (f == 0 or W[f - 1][3] != W[p][3]) else W[p][1] - .05
        b = P[W[q][3]][1] + .12 if e - q <= 2 and (e + 1 == len(W) or W[e + 1][3] != W[q][3]) else W[q][2] + .05
        o[k] = (max(0, a), min(len(x) / SR, b), r, " ".join(w[0] for w in W[p:q + 1]))
    return x, o


def clean(k):
    for e in ("wav", "m4a", "mp3", "mp4", "mov", "aac", "flac"):
        if os.path.exists(f"{OUT}/{k}.{e}"): os.remove(f"{OUT}/{k}.{e}")


def say(src, o, want):
    for k in want:
        if k in o: a, b, r, h = o[k]; print(f"  {k:5} {clock(a):>7} to {clock(b)}  {'ok   ' if r > .8 else 'CHECK'} {r:.2f}  heard: {h}")
        else: print(f"  {k:5} NOT HEARD in {os.path.basename(src)}:  {lines.TEXT[k]}")


def camera(src):
    want = list(lines.CAMERA); print("to camera:", src, flush=True); x, o = find(src, want); say(src, o, want)
    for k, (a, b, r, h) in o.items():
        a, b = max(0, a - .12), min(len(x) / SR, b + .25); w = f"/dev/shm/{k}.wav"; sf.write(w, x[int(a * SR):int(b * SR)], SR); clean(k)   # a breath of picture before and after, so the cut is not on his lips
        ff("-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", src, "-i", w, "-map", "0:v:0", "-map", "1:a", "-vf", LOOK, *X264, "-shortest", f"{OUT}/{k}.mp4"); os.remove(w)
    return set(o)


def voice(src):
    want = [k for k in SCRIPT if k not in lines.CAMERA and k not in lines.LIVE]; print("voice only:", src, flush=True); x, o = find(src, want); say(src, o, want)
    for k, (a, b, r, h) in o.items(): clean(k); sf.write(f"{OUT}/{k}.wav", x[int(a * SR):int(b * SR)], SR)
    return set(o)


def beat(src):
    """how loud he is, 100 times a second"""
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", "8000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32); n = len(x) // 80; e = np.log(np.sqrt(np.mean(x[:n * 80].reshape(n, 80) ** 2, 1)) + 1e-4); return (e - e.mean()) / (e.std() + 1e-9)


def live(src, face, cuts, corner):
    print("the match:", src, flush=True)
    if not cuts:
        x, o = find(src, list(lines.LIVE)); say(src, o, lines.LIVE)
        if set(o) != set(lines.LIVE): print("  STOP: say which seconds, for example --cut 6:02-6:14 --cut 21:30-22:35"); return False
        a, b = o["E14"][0], o["E15"][1]; cuts = [(max(0, a - .5), b + 1)] if b - a < 78 else [(max(0, a - .5), a + 10), (b - 64, b + 1)]
    off = 0
    if face:
        s, f = beat(src), beat(face); n = 1 << int(np.ceil(np.log2(len(s) + len(f)))); c = np.fft.irfft(np.fft.rfft(f, n) * np.conj(np.fft.rfft(s, n))); k = int(np.argmax(c)); off = (k if k < n // 2 else k - n) / 100; c.sort(); print(f"  his face film runs {off:+.2f} s against the screen film (how sure: {c[-1] / (np.abs(c[:-200]).max() + 1e-9):.1f}, under 1.3 = look at his lips)")
    parts = []; X, Y = {"r": "W-w-36", "l": "36"}[corner[1]], {"b": "H-h-36", "t": "36"}[corner[0]]
    for i, (a, b) in enumerate(cuts):
        p = f"/dev/shm/live{i}.mp4"; parts.append(p); print(f"  piece {i + 1}: {clock(a)} to {clock(b)}, {b - a:.0f} s")
        if face: ff("-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", src, "-ss", f"{max(0, a + off):.3f}", "-t", f"{b - a:.3f}", "-i", face, "-filter_complex", f"[0:v]{LOOK}[s];[1:v]fps=30,scale=480:270:force_original_aspect_ratio=increase,crop=480:270,pad=488:278:4:4:white,setsar=1[f];[s][f]overlay={X}:{Y}[v]", "-map", "[v]", "-map", "0:a:0", *X264, p)
        else: ff("-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", src, "-map", "0:v:0", "-map", "0:a:0", "-vf", LOOK, *X264, p)
    n = len(parts); ff(*[z for p in parts for z in ("-i", p)], "-filter_complex", "".join(f"[{i}:v][{i}:a]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a]", "-map", "[v]", "-map", "[a]", *X264, f"{OUT}/live.mp4"); [os.remove(p) for p in parts]; return True


def main():
    p = argparse.ArgumentParser(); p.add_argument("--camera", action="append", default=[]); p.add_argument("--voice", action="append", default=[]); p.add_argument("--live"); p.add_argument("--face"); p.add_argument("--cut", action="append", default=[]); p.add_argument("--corner", default="br", choices=["br", "bl", "tr", "tl"]); p.add_argument("--make", action="store_true"); a = p.parse_args()
    os.makedirs(OUT, exist_ok=True); bad = False
    for f in a.camera: camera(f)
    for f in a.voice: voice(f)
    if a.live: bad = not live(a.live, a.face, [tuple(map(sec, c.split("-"))) for c in a.cut], a.corner)
    gone = [k for k in SCRIPT if k not in lines.LIVE and not lines.own(k)] + ([] if lines.own("live", ("mp4", "mov")) else ["E14 and E15 (the match)"]); print("still missing: " + (", ".join(gone) or "nothing, it is all him")); sys.stdout.flush()
    if a.make and not bad:
        for x in ([], ["short"]): subprocess.run([sys.executable, HERE + "/make16.py", *x], check=True)


if __name__ == "__main__": main()
