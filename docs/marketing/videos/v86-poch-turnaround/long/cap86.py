#!/usr/bin/env python3
"""The new captions (Harry, 30 Dec: "let's change up the captions"): 1 to 4 big words at a time, no box, the spoken word pops in yellow. Laid over a finished film.
python3 cap86.py film.mp4 sound.wav out.mp4 [from s] [to s] · python3 cap86.py --still 12.5 film.mp4 out.jpg"""
import json, os, re, subprocess, sys, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFont
H_ = os.path.dirname(os.path.abspath(__file__)); RUN = os.path.abspath(H_ + "/../../../../../.recordings/v86-poch-turnaround/run"); FPS, W, SH, Y0 = 30, 1920, 170, 878
sys.path.insert(0, H_ + "/../../v55-slip-part2/long")
from scenes55 import AN
D = json.load(open(RUN + "/timings.json")); SMALL = {"a", "an", "the", "of", "to", "in", "at", "on", "and", "by", "is", "it", "but", "for", "with", "his", "their", "they", "that's", "there's"}
CH = []                                                                # chunks: (start, end, [(word, start, end)])
for l in D["lines"]:
    cur = []
    ws = [(w, l["start"] + a, l["start"] + b) for w, a, b in l["words"]]
    for i, x in enumerate(ws):
        cur.append(x); t = x[0]; n = sum(len(c[0]) + 1 for c in cur); nxt = ws[i + 1] if i + 1 < len(ws) else None
        stop = nxt is None or t[-1] in ".,?!" or n + len(nxt[0]) > 22 or (len(cur) >= 4) or nxt[1] - x[2] > .35
        if stop:
            carry = []
            while nxt and len(cur) > 1 and cur[-1][0].lower() in SMALL: carry.insert(0, cur.pop())       # a small word goes with what follows it
            CH.append([cur[0][1], cur[-1][2], cur]); cur = carry
for a, b in zip(CH, CH[1:]): a[1] = min(b[0], a[1] + .45)
CH[-1][1] += .5
clean = lambda w: re.sub(r"[.,!]+$", "", w).upper()
@functools.lru_cache(4000)
def strip(ci, act, pop):
    """One state: chunk ci, word act lit, pop 0..3 (how far its little jump has gone)."""
    im = Image.new("RGBA", (W, SH), (0, 0, 0, 0)); d = ImageDraw.Draw(im); ws = [clean(w[0]) for w in CH[ci][2]]; size = 104; f = AN(size); gap = 40
    while sum(d.textlength(w, font=f) for w in ws) + gap * (len(ws) - 1) > 1500: size -= 4; f = AN(size)
    x = (W - sum(d.textlength(w, font=f) for w in ws) - gap * (len(ws) - 1)) / 2; y = SH / 2; later = None
    for i, w in enumerate(ws):
        L = d.textlength(w, font=f)
        if i == act: later = (x + L / 2, w)
        else: d.text((x + 4, y + 6), w, font=f, fill=(0, 0, 0, 190), anchor="lm", stroke_width=9, stroke_fill=(0, 0, 0, 190)); d.text((x, y), w, font=f, fill=(255, 255, 255), anchor="lm", stroke_width=8, stroke_fill=(12, 14, 18))
        x += L + gap
    if later: k = (1.0, 1.13, 1.09, 1.04)[pop]; g = AN(int(size * k)); d.text((later[0] + 4, y + 6), later[1], font=g, fill=(0, 0, 0, 190), anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0, 190)); d.text((later[0], y), later[1], font=g, fill=(255, 214, 40), anchor="mm", stroke_width=9, stroke_fill=(12, 14, 18))
    return im.tobytes()
EMPTY = bytes(W * SH * 4)
def state(T):
    for ci, (a, b, ws) in enumerate(CH):
        if a - .03 <= T < b:
            act = max([0] + [i for i, w in enumerate(ws) if w[1] - .03 <= T]); return ci, act, 3 if (n := int((T - ws[act][1] + .03) * FPS)) == 2 else min(n + 1, 3) if n < 2 else (0 if n > 2 else 3)
def by(T): s = state(T); return strip(*s) if s else EMPTY
if __name__ == "__main__":
    A = sys.argv[1:]
    if A[0] == "--still":
        t = float(A[1]); subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", A[2], "-frames:v", "1", "/dev/shm/c.png"], check=True); m = Image.open("/dev/shm/c.png").convert("RGBA"); m.alpha_composite(Image.frombytes("RGBA", (W, SH), by(t)), (0, Y0)); m.convert("RGB").save(A[3], quality=90); sys.exit()
    a, b = (float(A[3]), float(A[4])) if len(A) > 4 else (0, D["total"])
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-t", str(b - a), "-i", A[0], "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{SH}", "-r", str(FPS), "-i", "-", "-ss", str(a), "-t", str(b - a), "-i", A[1], "-filter_complex", f"[0:v][1:v]overlay=0:{Y0}:format=auto,{os.environ.get("VF", "null")},format=yuv420p[v]", "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-preset", "medium", "-crf", os.environ.get("CRF", "18"), "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", str(b - a), "-movflags", "+faststart", A[2]], stdin=subprocess.PIPE)
    for n in range(int(round((b - a) * FPS))): p.stdin.write(by(a + n / FPS))
    p.stdin.close(); print("ok" if p.wait() == 0 else "FAILED", len(CH), "captions")
