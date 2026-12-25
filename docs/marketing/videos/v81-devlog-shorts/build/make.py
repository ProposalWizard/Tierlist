"""v81: "Day N of building my football game", three shorts from three real patch notes.

    python3 build/make.py s1            the whole short (voice, picture, sound)
    python3 build/make.py all
    python3 build/make.py s1 still 2.4 9.0     single frames, to look at
    python3 build/make.py s1 sheet             one picture a second
    python3 build/make.py s1 times             only the tables, the teleprompter and the upload words

The day number, the date it goes up: config.json. The words: lines.json. Harry's own voice: see voice.py.
Footage: .recordings/v81-devlog-shorts/footage/<clip>.mp4 (filmed by build/film/, real game). One render at a time, nice 10.
Out: .recordings/v81-devlog-shorts/v81-<s1> - <title> - v2.mp4
"""
import json, os, shutil, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, voice
from look import *
from look import _poly
from scenes import SCENES

REC = voice.REC; FOOT = f"{REC}/footage"; TMP = "/dev/shm/v81r"; SR = 48000; SFX = ROOT + "public/sfx/"
VERSION = "v2"   # the guide voice. v1 (today's graphics with the old bug put back) is kept on disk and never posted; Harry's own voice starts at v3


def unpack(clips):
    """mp4 -> jpg frames in memory, so any frame can be read straight away"""
    for c in clips:
        d = f"{TMP}/{c}"
        if os.path.isdir(d) and len(os.listdir(d)) > 3: continue
        os.makedirs(d, exist_ok=True); subprocess.run(["ffmpeg", "-v", "error", "-y", "-threads", "2", "-i", f"{FOOT}/{c}.mp4", "-q:v", "2", "-start_number", "0", f"{d}/f%04d.jpg"], check=True)


class Time:
    """where every line and every caption part starts, from the length of the voice files"""
    def __init__(self, rows, gap, pause, tail):
        self.rows, self.on, self.part, t = rows, {}, {}, 0.0
        for r in rows:
            i = r["id"]; self.on[i] = t; ps = r["say"].split("|"); wt = [len(p) + 3 * p.count(",") + 7 * (p.count(".") + p.count("?")) for p in ps]; wt[-1] -= 7; s = sum(wt); a = 0; self.part[i] = []
            for w in wt: self.part[i].append(t + r["sec"] * a / s); a += w
            t += r["sec"] + gap + pause.get(i, 0)
        self.total = t - gap + tail

    def end(self, i): ks = list(self.on); k = ks.index(i); return self.on[ks[k + 1]] if k + 1 < len(ks) else self.total


def frame(sc, T, cfg, t):
    line = [i for i in T.on if T.on[i] <= t + 1e-6][-1]; fr = sc.draw(line, t); r = next(r for r in T.rows if r["id"] == line)
    if line == "L9": return fr
    if r["cap"]:
        k = max(j for j, a in enumerate(T.part[line]) if a <= t + 1e-6); u = t - T.part[line][k]; paste(fr, caption(r["cap"].split("|")[k], sc.cap_size.get((line, k), 74)), 502, sc.cap_y, 0.88 + 0.12 * pop(u / 0.16) if t > 0.05 else 1, 1 if t < 0.05 else out(u / 0.07), "c")
    kick = 1 + 0.16 * (1 - out((t - T.on["L2"]) / 0.45)) if t >= T.on["L2"] else 1
    chip = day_chip(cfg["day"]); paste(fr, chip, 64 - 16 + chip.w * (kick - 1) * 0, 286 - 16, kick)
    return fr


def load(name, n=None):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", name, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout; return np.frombuffer(raw, np.float32).copy()


def mix_sound(sc, T, out_wav):
    import pyloudnorm as pyln
    n = int(T.total * SR) + 1; v = np.zeros(n, np.float32); m = np.zeros(n, np.float32)
    def add(dst, x, t, g=1.0):
        a = int(t * SR); b = min(n, a + len(x)); dst[a:b] += x[:b - a] * g if b > a else 0
    for r in T.rows: add(v, load(r["wav"]), T.on[r["id"]])
    for name, t, g in sc.sounds():
        add(m, load(SFX + name + ".mp3"), max(0, t), g)
    bed = load(SFX + "match-crowd.mp3"); bed = bed[:int(3.1 * SR)]; f = int(.25 * SR); loop = bed[:-f].copy(); loop[:f] = loop[:f] * np.linspace(0, 1, f) + bed[-f:] * np.linspace(1, 0, f)
    lp = np.tile(loop, int(T.total * SR / len(loop)) + 2)[:n]; env = np.zeros(n, np.float32)
    for a, b, g in sc.crowd(): env[int(a * SR):int(b * SR)] = g   # crowd only over real match pictures; it stops when the picture stops
    k = int(.05 * SR); env = np.convolve(env, np.ones(k) / k, "same"); m += lp * env
    e = np.convolve(np.abs(v), np.ones(int(.12 * SR)) / int(.12 * SR), "same"); duck = 1 - .45 * np.clip(e / .06, 0, 1); x = v + m * duck
    st = np.stack([x, x], 1); L = pyln.Meter(SR).integrated_loudness(st); st *= 10 ** ((-13.5 - L) / 20); sf.write(out_wav + ".raw.wav", st, SR, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out_wav + ".raw.wav", "-af", "alimiter=limit=0.84:attack=3:release=60:level=false", "-ar", str(SR), out_wav], check=True); os.remove(out_wav + ".raw.wav")


def keep_times(s, T, sc):
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "times.json"); d = json.load(open(p)) if os.path.exists(p) else {}
    d[s] = {"total": round(T.total, 2), "voice": "guide" if all(r["voice"] == "guide" for r in T.rows) else "own", "on": {k: round(v, 2) for k, v in T.on.items()}, "sounds": [[n, round(max(0, t), 2), why] for n, t, g, why in sc.events()], "crowd": [[round(a, 2), round(b, 2)] for a, b, g in sc.crowd()]}
    json.dump(d, open(p, "w"), indent=1)


def main():
    s = sys.argv[1]
    if s == "all":
        for k in ("s1", "s2", "s3"): subprocess.run([sys.executable, __file__, k] + sys.argv[2:], check=True)
        return
    mode = sys.argv[2] if len(sys.argv) > 2 else "video"; os.nice(max(0, 10 - os.nice(0)))
    rows = voice.make(s); c = voice.CFG; cfg = {"day": voice.day_of(s), "title": c["shorts"][s]["title"]}; S = SCENES[s]; unpack(S.clips)
    T = Time(rows, c["voice"]["gap"], S.pause, S.tail); sc = S(T, lambda k, *a: Clip(f"{TMP}/{k}", *a)); N = int(T.total * FPS)
    print(f"{s}: day {cfg['day']}, {T.total:.2f} s, {N} frames", {k: round(v, 2) for k, v in T.on.items()}, flush=True)
    if mode == "still":
        for t in map(float, sys.argv[3:]): p = f"{REC}/check/{s}-{t:05.2f}.png"; os.makedirs(REC + "/check", exist_ok=True); Image.fromarray(frame(sc, T, cfg, t)).save(p); print(p)
        return
    if mode == "times": keep_times(s, T, sc); print(kit.write()); return
    if mode == "sheet":
        sec = list(range(int(T.total) + 1)); im = Image.new("RGB", (10 * 192, 342 * ((len(sec) + 9) // 10)))
        for j, t in enumerate(sec): im.paste(Image.fromarray(frame(sc, T, cfg, min(t, T.total - .04))).resize((190, 338), Image.LANCZOS), (j % 10 * 192, j // 10 * 342)); ImageDraw.Draw(im).text((j % 10 * 192 + 5, j // 10 * 342 + 4), str(t), fill=(255, 255, 0))
        os.makedirs(REC + "/check", exist_ok=True); im.save(f"{REC}/check/{s}-sheet.jpg", quality=88); print(f"{REC}/check/{s}-sheet.jpg"); return
    keep_times(s, T, sc); kit.write()   # teleprompter, upload words and script.md follow the day and the new timing
    wav = f"{TMP}/{s}.wav"; mix_sound(sc, T, wav); ver = VERSION if all(r["voice"] == "guide" for r in rows) else next(f"v{n}" for n in range(3, 99) if not os.path.exists(f"{REC}/v81-{s} - {cfg['title']} - v{n}.mp4"))   # his voice never writes over the guide version
    dst = f"{REC}/v81-{s} - {cfg['title']} - {ver}.mp4"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                          "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-threads", "3", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{N / FPS:.4f}", "-movflags", "+faststart", dst], stdin=subprocess.PIPE)
    for i in range(N):
        p.stdin.write(frame(sc, T, cfg, i / FPS).tobytes())
        if i % 150 == 0: print(f"  {i}/{N}", flush=True)
    p.stdin.close(); assert p.wait() == 0; print(dst)


if __name__ == "__main__": main()
