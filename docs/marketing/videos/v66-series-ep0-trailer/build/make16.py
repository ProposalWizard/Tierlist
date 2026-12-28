"""Episode 1, "I'm Making My Own Football Game (I Can't Code)": the whole 16:9 picture edit.

    python3 build/make16.py                 the whole film
    python3 build/make16.py still E03 0.4 2.1   single pictures: scene, seconds into that scene
    python3 build/make16.py sheet [E03 ...]     one picture every 3 seconds (or every half second of the scenes named)
    python3 build/make16.py check           is anything of ours on the game's own words, and how long does the picture stand still?
    python3 build/make16.py times           when every scene starts
    python3 build/make16.py short [...]     the same for the 9:16 short (short9.py)
One render at a time, nice 10. Out: .recordings/v66-ep1/
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if "short" in sys.argv[1:2]: os.environ["EP1_TALL"] = "1"; sys.argv.pop(1)   # the 9:16 short
import lines
from look16 import *
if TALL: import short9 as scenes16
else: import scenes16
CAP_X, CAP_Y, CAP_W, CAP_S = (502, 1492, 830, 66) if TALL else (W / 2, 984, 1740, 60); SR = 48000; SFX = "/home/user/Tierlist/public/sfx/"; NAME = "v66 short - I Can't Code. This Is My Football Game" if TALL else "v66 Episode 1 - I'm Making My Own Football Game (I Can't Code)"


@functools.lru_cache(None)
def guide_mark():
    f = F("SemiBold", 21); t = "GUIDE VOICE, not Harry"; w = int(f.getlength(t)) + 28; im = Image.new("RGBA", (w, 36)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, w - 1, 35], 11, fill=INK + (200,), outline=(255, 225, 77, 190), width=2); d.text((14, 18), t, font=f, fill=YEL + (255,), anchor="lm"); return Sprite(im)


class Cut:
    def __init__(self, names=None):
        self.V = lines.voices(); self.S, t = [], 0.0
        for c in scenes16.SCENES:
            if names and c.__name__ not in names: continue
            s = c(self.V); s.t0 = t; t += s.len; self.S.append(s)
        self.len = t; self.n = round(t * FPS)

    def at(self, t):
        s = [x for x in self.S if x.t0 <= t + 1e-6][-1]; return s, t - s.t0

    def frame(self, t):
        s, u = self.at(t); s.boxes, s.seen = [], []; fr = s.draw(u); line = next((k for k in s.ids if s.on[k] - 1e-6 <= u < s.end(k) + .25), None)
        if line and not getattr(s, "plain", False):
            ps = s.parts(line); k = max(j for j, a in enumerate(ps) if a <= u + 1e-6); cp = caption(lines.CAPS[line].split("|")[k], CAP_S, CAP_W); v = u - ps[k]; y = s.cap_y if hasattr(s, "cap_y") else CAP_Y
            s.lay(fr, cp, CAP_X, y, .9 + .1 * pop(v / .16), out(v / .07) if t > .05 else 1, "the caption", 34)
        if line and self.V[line]["who"] == "guide": m = guide_mark(); paste(fr, m, W - m.w - 20, H - m.h - 10)
        return fr


def load(p):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()


def mix_sound(C, out_wav):
    """the shorts' sound: the voice, the game's own sounds, the crowd only over real match pictures. No music."""
    import pyloudnorm as pyln
    n = int(C.len * SR) + 1; v, m, env = (np.zeros(n, np.float32) for _ in range(3))
    def add(dst, x, t, g=1.0):
        a = int(max(0, t) * SR); b = min(n, a + len(x))
        if b > a: dst[a:b] += x[:b - a] * g
    for s in C.S:
        for k in s.ids: add(v, load(C.V[k]["wav"]), s.t0 + s.on[k])
        if getattr(s, "wav", None): add(v, load(s.wav), s.t0)   # his live match brings its own sound
        for name, t, g, why in s.events(): add(m, load(SFX + name + ".mp3")[:int((s.t0 + s.len + 1.2 - s.t0 - t) * SR)], s.t0 + t, g)
        for a, b, g in s.crowd(): env[int((s.t0 + a) * SR):int((s.t0 + min(b, s.len)) * SR)] = g
    bed = load(SFX + "match-crowd.mp3")[:int(3.1 * SR)]; f = int(.25 * SR); loop = bed[:-f].copy(); loop[:f] = loop[:f] * np.linspace(0, 1, f) + bed[-f:] * np.linspace(1, 0, f)
    lp = np.tile(loop, n // len(loop) + 2)[:n]; box = lambda x, k: np.convolve(np.concatenate([[0.0], x]).cumsum()[k:] - np.concatenate([[0.0], x]).cumsum()[:-k], [1.0 / k])
    def smooth(x, k): y = np.zeros(n); q = box(x, k); y[k // 2:k // 2 + len(q)] = q; return y.astype(np.float32)   # the same as a running mean, but quick on five minutes
    m += lp * smooth(env, int(.12 * SR)); duck = 1 - .45 * np.clip(smooth(np.abs(v), int(.12 * SR)) / .06, 0, 1); x = v + m * duck
    st = np.stack([x, x], 1); L = pyln.Meter(SR).integrated_loudness(st); st *= 10 ** ((-13.5 - L) / 20); sf.write(out_wav + ".raw.wav", st, SR, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out_wav + ".raw.wav", "-af", "alimiter=limit=0.84:attack=3:release=60:level=false", "-ar", str(SR), out_wav], check=True); os.remove(out_wav + ".raw.wav")


class Watch:
    """looks at every finished picture: does the picture stand still, and is one of our signs on another, or on the phone?"""
    STEP = 6   # compare with the picture .2 s earlier

    def __init__(self, C): self.C, self.old, self.still, self.bad = C, [], [], {}

    def look(self, i, fr):
        s, u = self.C.at(i / FPS); g = cv2.cvtColor(cv2.resize(fr, (240, 135), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY).astype(np.int16); self.old.append(g)
        if len(self.old) > self.STEP:
            d = np.abs(g - self.old.pop(0)).ravel(); top = np.partition(d, -160)[-160:].mean()   # the 160 dots (half a percent of the picture) that changed most
            self.still.append((i, s.his, bool(top < 5)))
        B = s.boxes; w = []
        for a, b in ((a, b) for n, a in enumerate(B) for b in B[n + 1:]):
            if min(a[2], b[2]) - max(a[0], b[0]) > 3 and min(a[3], b[3]) - max(a[1], b[1]) > 12: w.append(f"{a[4]} is on {b[4]}")
        for b in B:
            if b[0] < 8 or b[2] > W - 8 or b[1] < 8 or b[3] > H - 8: w.append(f"{b[4]} is over the edge")
            for x0, y0, x1, y1 in s.seen:
                if min(x1, b[2]) - max(x0, b[0]) > 3 and min(y1, (1400 if TALL else BAND) - 20, b[3]) - max(y0, b[1]) > 3: w.append(f"{b[4]} is on the game")
        for x in w: self.bad.setdefault((type(s).__name__, x), []).append(round(u, 2))

    def report(self):
        run = best = tot = at = 0
        for i, his, st in self.still:
            run = run + 1 if st and not his else 0; tot += st and not his
            if run > best: best, at = run, i
        own = sum(s.len for s in self.C.S if s.his); o = [f"length {self.C.len:.1f} s, of that {own:.1f} s his own parts", f"still picture outside his parts: {tot / FPS:.1f} s in total; the longest is {(best + (self.STEP if best else 0)) / FPS:.1f} s, ending at {at / FPS:.1f} s"]
        for (s, x), t in self.bad.items(): o.append(f"LOOK AT {s}: {x}, from {t[0]} to {t[-1]} s ({len(t)} pictures)")
        return "\n".join(o)


def main():
    os.nice(max(0, 10 - os.nice(0))); mode = sys.argv[1] if len(sys.argv) > 1 else "video"; os.makedirs(REC + "/check", exist_ok=True)
    if mode == "still":
        C = Cut([sys.argv[2]])
        for t in map(float, sys.argv[3:]): p = f"{REC}/check/{sys.argv[2]}-{t:05.2f}.png"; Image.fromarray(C.frame(t)).save(p); print(p)
        return
    C = Cut(sys.argv[2:] or None)
    if mode == "times":
        for s in C.S: print(f"{int(s.t0 // 60)}:{s.t0 % 60:04.1f}  {type(s).__name__:8} {s.len:5.1f} s")
        print(f"{C.len:.1f} s"); return
    if mode == "sheet":
        st = .5 if sys.argv[2:] or TALL else 3; T = np.arange(0, C.len - .03, st); N, w, h = (9, 216, 384) if TALL else (6, 320, 180); im = Image.new("RGB", (N * (w + 4), (h + 6) * ((len(T) + N - 1) // N)))
        for j, t in enumerate(T): im.paste(Image.fromarray(C.frame(t)).resize((w, h), Image.LANCZOS), (j % N * (w + 4), j // N * (h + 6))); ImageDraw.Draw(im).text((j % N * (w + 4) + 5, j // N * (h + 6) + 3), f"{t:.1f}", fill=(255, 255, 0))
        p = f"{REC}/check/{'short-' if TALL else ''}sheet{'-' + '-'.join(sys.argv[2:]) if sys.argv[2:] else ''}.jpg"; im.save(p, quality=88); print(p); return
    E = Watch(C)
    if mode == "check":
        for i in range(C.n): E.look(i, C.frame(i / FPS))
        print(E.report()); return
    used = [k for s in C.S for k in s.ids]; guide = [k for k in used if C.V[k]["who"] == "guide"]; ver = "v1" if len(guide) == len(used) else next(f"harry{n}" for n in range(1, 99) if not os.path.exists(f"{REC}/{NAME} - harry{n}.mp4"))
    dst = f"{REC}/{NAME} - {ver}.mp4"; wav = "/dev/shm/ep1/mix.wav"; mix_sound(C, wav); print(f"{C.len:.1f} s, {C.n} pictures", flush=True)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-threads", "3", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{C.n / FPS:.4f}", "-movflags", "+faststart", dst], stdin=subprocess.PIPE)
    for i in range(C.n):
        fr = C.frame(i / FPS); p.stdin.write(fr.tobytes()); E.look(i, fr)
        if i % 300 == 0: print(f"  {i}/{C.n}", flush=True)
    p.stdin.close(); assert p.wait() == 0; print(dst); print(E.report()); print("still the guide voice: " + (", ".join(guide) or "nothing"))


if __name__ == "__main__": main()
