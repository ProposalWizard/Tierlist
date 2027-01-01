#!/usr/bin/env python3
"""The captions Harry picked (30 Dec, option 3: "3 is good"): a short phrase at a time, two weights, names, numbers and key words in bold, soft shadow, no box. Laid over a finished film.
(The all-capital yellow-pop version before it: "horrible captions, horrible". Never again.)
python3 cap87.py film.mp4 sound.wav out.mp4 [from s] [to s] · python3 cap87.py --still 12.5 film.mp4 out.jpg"""
import json, os, re, subprocess, sys, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFont
H_ = os.path.dirname(os.path.abspath(__file__)); RUN = os.environ["V55_RUN"]; FPS, W, SH, Y0 = 30, 1920, 170, 878
TALL = bool(os.environ.get("FT_TALL")); FH, WMAX = 1080, 1500
if TALL: W, FH, Y0, WMAX = 1080, 1920, 1250, 900          # 9:16: under the action, over the buttons
sys.path.insert(0, H_ + "/../../v55-slip-part2/long")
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
for x, y in zip(D["lines"], D["lines"][1:]):                          # the last word never hangs over a chapter card
    if x["chapter"] != y["chapter"]:
        for c in CH:
            if c[0] < x["start"] + x["dur"] <= c[1]: c[1] = x["start"] + x["dur"] + .03
import glob
def font(n):
    for r, ds, fs in os.walk(os.path.abspath(H_ + "/../../../../..")):
        ds[:] = [x for x in ds if x != "node_modules"]
        if n in fs: return os.path.join(r, n)
LI, BO = font("Montserrat-Light.ttf"), font("Montserrat-ExtraBold.ttf"); SIZE = 64
NUM = {"one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "twelve", "sixteen", "twentieth", "two-nil", "two-one", "two-all", "four-nil", "three-nil", "three-two", "one-all", "nil-nil", "one-nil", "1936", "double"}
KEY = {"half-time", "break", "red", "card", "strange", "first", "goals", "goal", "corner", "short", "deflection", "post", "win", "won", "bottom", "top", "switch", "shape", "binned", "back", "clock", "penalty", "spot", "clean", "sheet", "sessions", "press", "grass", "catch", "fixed", "beaten", "lose", "lost", "follow", "comments", "again", "straight", "shots", "wide", "high"}
low = lambda w: re.sub(r"[^a-z0-9'-]", "", w.lower())
STARTS = {ws[0][1] for _, _, ws in CH} & {l["start"] + l["words"][0][1] for l in D["lines"]}
def heavy(ci):
    """Which words of a phrase are bold: names, numbers and key words; if there are none, the last word that means something."""
    ws = CH[ci][2]; prev = CH[ci - 1][2][-1][0] if ci else "."; out = []
    for w, a, _ in ws: first = prev[-1] in ".?!" or a in STARTS; name = w[0].isupper() and low(w) not in ("i", "i'm") and not (first and low(w) in SMALL | {"so", "now", "then", "here's", "three", "it's", "you", "you'd", "under", "after", "losing", "ahead", "behind", "do", "tell", "which", "what", "between", "even"}); out.append(name or low(w) in NUM | KEY or any(c.isdigit() for c in w)); prev = w
    if not any(out):
        for k in range(len(ws) - 1, -1, -1):
            if low(ws[k][0]) not in SMALL | {"been", "did", "me", "us", "them", "you", "than", "as", "who", "when", "though", "before", "one", "here", "how"}: out[k] = True; break
    return out
@functools.lru_cache(800)
def strip(ci, fade):
    from PIL import ImageFilter
    t = " ".join(w[0] for w in CH[ci][2]).rstrip(".,"); ws = t.split(" "); hv = heavy(ci); size = SIZE
    while True:
        f = [ImageFont.truetype(BO if h else LI, size) for h in hv]; sp = size * .27; L = [g.getlength(w) for g, w in zip(f, ws)]; tot = sum(L) + sp * (len(ws) - 1)
        if tot <= WMAX: break
        size -= 3
    def put(d, c):
        x = (W - tot) / 2
        for g, w, l in zip(f, ws, L): d.text((x, SH / 2 + size * .34), w, font=g, fill=c, anchor="ls"); x += l + sp
    sh = Image.new("L", (W, SH), 0); put(ImageDraw.Draw(sh), 255); a = np.maximum(np.asarray(sh.filter(ImageFilter.GaussianBlur(4)), np.float32) * 2.6, np.asarray(sh.filter(ImageFilter.GaussianBlur(16)), np.float32) * 3.0).clip(0, 225)
    im = Image.merge("RGBA", [Image.new("L", (W, SH), v) for v in (6, 8, 12)] + [Image.fromarray(a.astype(np.uint8))]); tx = Image.new("RGBA", (W, SH), (255, 255, 255, 0)); m = Image.new("L", (W, SH), 0); put(ImageDraw.Draw(m), 255); tx.putalpha(m); im.alpha_composite(tx)
    if fade < 3: o = np.array(im); o[..., 3] = (o[..., 3] * (.4, .7, .88)[fade]).astype(np.uint8); im = Image.fromarray(o)
    return im.tobytes()
EMPTY = bytes(W * SH * 4)
def state(T):
    for ci, (a, b, ws) in enumerate(CH):
        if a - .02 <= T < b - (.05 if ci + 1 < len(CH) and CH[ci + 1][0] - b < .06 else 0): return ci, min(3, max(0, int((T - a + .02) * FPS)))
def by(T): s = state(T); return strip(*s) if s else EMPTY
if __name__ == "__main__":
    A = sys.argv[1:]
    if A[0] == "--still":
        t = float(A[1]); subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", A[2], "-frames:v", "1", "/dev/shm/c.png"], check=True); m = Image.open("/dev/shm/c.png").convert("RGBA"); m.alpha_composite(Image.frombytes("RGBA", (W, SH), by(t)), (0, Y0)); m.convert("RGB").save(A[3], quality=90); sys.exit()
    a, b = (float(A[3]), float(A[4])) if len(A) > 4 else (0, D["total"])
    y = np.arange(FH) / FH; fl = np.zeros((FH, W, 4), np.uint8); fl[..., :3] = (6, 8, 13); fl[..., 3] = (np.clip((y - (.6 if TALL else .755)) / .13, 0, 1) * 170)[:, None]; Image.fromarray(fl).save(A[2] + ".floor.png")          # the bottom goes dark so the thin words read on a white shirt (31 Dec, Leeds)
    Q = D["lines"]; OFF = [(x["start"] + x["dur"], y_["start"] - .1) for x, y_ in zip(Q, Q[1:]) if x["chapter"] != y_["chapter"]]; ON = "not(" + ("+".join(f"between(t,{p_ - a:.2f},{q_ - a:.2f})" for p_, q_ in OFF) or "0") + ")"          # never on a chapter card: a grey band on the cream one (31 Dec)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-t", str(b - a), *(["-f", "concat", "-safe", "0"] if A[0].endswith(".txt") else []), "-i", A[0], "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{SH}", "-r", str(FPS), "-i", "-", "-ss", str(a), "-t", str(b - a), "-i", A[1], "-i", A[2] + ".floor.png", "-filter_complex", f"[0:v][3:v]overlay=0:0:format=auto:enable='{ON}'[g];[g][1:v]overlay=0:{Y0}:format=auto,{os.environ.get("VF", "null")},format=yuv420p[v]", "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-preset", "medium", "-crf", os.environ.get("CRF", "18"), "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", str(b - a), "-movflags", "+faststart", A[2]], stdin=subprocess.PIPE)
    for n in range(int(round((b - a) * FPS))): p.stdin.write(by(a + n / FPS))
    p.stdin.close(); r_ = p.wait(); os.remove(A[2] + ".floor.png"); print("ok" if r_ == 0 else "FAILED", len(CH), "captions")
