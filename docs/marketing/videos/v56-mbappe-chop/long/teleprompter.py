"""Teleprompter for Harry to record the v56 long voice (adapted from v43's teleprompter.py; v43 is not edited).
Every line comes from lines.json, so a script change re-makes the prompter. Green = chapter names, white = the lines.
Read one line, breathe, read the next. If you fluff a line, say the whole line again: split_take.py keeps the LAST read.

  python3 teleprompter.py [words_per_sec=2.6] [mirror]   -> .recordings/v56-mbappe-chop/teleprompter.mp4"""
import json, os, sys, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
ARGS = sys.argv[1:]; WPS = float(next((a for a in ARGS if a.replace(".", "").isdigit()), "2.6")); MIRROR = "mirror" in ARGS
OUT = REC + ("/teleprompter-mirror.mp4" if MIRROR else "/teleprompter.mp4")
W, H, FPS = 1920, 1080, 30
F = "/home/user/Tierlist/.recordings/fonts/"
body = ImageFont.truetype(F + "Poppins-Bold.ttf", 68); head = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 44)
WHITE, GREEN = (245, 245, 245), (61, 220, 132)
TEXTW = 1500; X0 = (W - TEXTW) // 2

def wrap(text, f, w):
    out, line = [], ""
    for wd in text.split():
        t = (line + " " + wd).strip()
        if ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f) <= w: line = t
        else: out.append(line); line = wd
    out.append(line); return out

LH, CH, GAP = 96, 62, 56
rows = []; y = H; last = None
for key, chap, text in json.load(open(HERE + "/lines.json")):
    if chap != last: rows.append((y, "head", chap, 0)); y += CH + 10; last = chap
    for ln in wrap(text, body, TEXTW): rows.append((y, "body", ln, len(ln.split()))); y += LH
    y += GAP
rows.append((y + 40, "head", "END · stay quiet 2 s, then stop", 0)); TOT_H = y + H
canvas = Image.new("RGB", (W, TOT_H), (8, 10, 12)); d = ImageDraw.Draw(canvas)
for ry, k, t, _ in rows: d.text((X0, ry), t, font=body if k == "body" else head, fill=WHITE if k == "body" else GREEN)
big = np.asarray(canvas); READ_Y = int(H * 0.40)
T, Y = [0.0, 4.0], [rows[0][0] - READ_Y] * 2; t = 4.0
for i, (ry, k, txt, n) in enumerate(rows):
    t += n / WPS if k == "body" else 0.6
    if k == "body" and (i + 1 == len(rows) or rows[i + 1][0] - ry > LH + 5): t += 0.6
    T.append(t); Y.append(ry + (LH if k == "body" else CH) - READ_Y)
T.append(t + 4); Y.append(Y[-1]); dur = T[-1]
print(f"{len(rows)} rows, {sum(r[3] for r in rows)} words, {dur:.0f} s at {WPS} words/s")
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                      "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
for i in range(int(dur * FPS)):
    tt = i / FPS; off = max(0, min(int(np.interp(tt, T, Y)), TOT_H - H)); fr = big[off:off + H].copy()
    fr[:READ_Y - 60] = (fr[:READ_Y - 60] * 0.45).astype(np.uint8); fr[READ_Y + 150:] = (fr[READ_Y + 150:] * 0.6).astype(np.uint8)
    fr[READ_Y - 62:READ_Y - 58, 60:200] = GREEN; fr[READ_Y - 62:READ_Y - 58, W - 200:W - 60] = GREEN
    if tt < 4.0:
        im = Image.fromarray(fr); ImageDraw.Draw(im).text((W // 2, H // 2), str(3 - int(tt)) if tt < 3 else "GO", font=ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 260), fill=GREEN, anchor="mm"); fr = np.asarray(im)
    if MIRROR: fr = fr[:, ::-1]
    p.stdin.write(np.ascontiguousarray(fr).tobytes())
p.stdin.close(); p.wait(); print(OUT)
