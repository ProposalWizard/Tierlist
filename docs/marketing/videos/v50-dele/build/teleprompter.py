"""Teleprompter video for the Dele v4 script (reads ../script-v4.md). python3 prompter.py <words_per_sec> <out.mp4> [mirror]"""
import sys, re, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
WPS = float(sys.argv[1]); OUT = sys.argv[2]; MIRROR = len(sys.argv) > 3
W, H, FPS = 1920, 1080, 30
F = "/home/user/Tierlist/.recordings/fonts/"
body = ImageFont.truetype(F + "Poppins-Bold.ttf", 68)
cue = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 40)
head = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 44)
WHITE, YEL, GREEN, GREY = (245, 245, 245), (255, 214, 0), (61, 220, 132), (120, 130, 125)
TEXTW = 1500; X0 = (W - TEXTW) // 2

import os
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "script-v4.md")
sheet = open(SRC).read().split("## Recording sheet")[1].split("## Facts")[0]
paras, CHAP, CUES = [], {}, {}
pending = None
for p in [x.strip() for x in sheet.split("\n\n") if x.strip()]:
    if p.startswith("###"): pending = p.lstrip("# ").upper(); continue
    cam = "[CAM" in p
    p = re.sub(r"\[[^\]]*\]\s*", "", p).strip()
    if not p: continue
    if pending: CHAP[p[:25]] = pending; pending = None
    if cam: CUES[p[:25]] = "TO CAMERA: look in the lens"
    paras.append(p)
CHAP.setdefault(paras[0][:25], "INTRO")

def wrap(text, f, w):
    out, line = [], ""
    for wd in text.split():
        t = (line + " " + wd).strip()
        if ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f) <= w: line = t
        else: out.append(line); line = wd
    out.append(line); return out

# lay out: items = (kind, text); compute y and the time each body line is read
LH, CH, GAP = 96, 62, 70
rows = []   # (y, kind, text, words)
y = H  # start below the screen; the reading line is at 40% height
for p in paras:
    for k, v in CHAP.items():
        if p.startswith(k): rows.append((y, "head", v, 0)); y += CH + 10
    for k, v in CUES.items():
        if p.startswith(k):
            for ln in wrap(v, cue, TEXTW): rows.append((y, "cue", ln, 0)); y += CH
            y += 6
    for ln in wrap(p, body, TEXTW): rows.append((y, "body", ln, len(ln.split()))); y += LH
    y += GAP
rows.append((y + 40, "head", "END · hold 2 s, then cut", 0))
TOT_H = y + H

canvas = Image.new("RGB", (W, TOT_H), (8, 10, 12)); d = ImageDraw.Draw(canvas)
for ry, k, t, _ in rows:
    f, c = {"body": (body, WHITE), "cue": (cue, YEL), "head": (head, GREEN)}[k]
    d.text((X0, ry), t, font=f, fill=c)
big = np.asarray(canvas)

# timing: each body line takes words/WPS; a breath after each paragraph; a cue gives 0.8 s to get ready
READ_Y = int(H * 0.40)
T, Y = [0.0, 4.0], [rows[0][0] - READ_Y] * 2
t = 4.0
for i, (ry, k, txt, n) in enumerate(rows):
    t += n / WPS if k == "body" else (0.8 if k == "cue" else 0.6)
    if k == "body" and (i + 1 == len(rows) or rows[i + 1][0] - ry > LH + 5): t += 0.5   # end of a paragraph
    T.append(t); Y.append(ry + (LH if k == "body" else CH) - READ_Y)
T.append(t + 4); Y.append(Y[-1])
dur = T[-1]
print(f"{len(rows)} rows, {sum(r[3] for r in rows)} words, {dur:.0f} s at {WPS} words/s")

p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
mark = np.zeros((H, W, 3), np.uint8)
for i in range(int(dur * FPS)):
    tt = i / FPS; off = int(np.interp(tt, T, Y)); off = max(0, min(off, TOT_H - H))
    fr = big[off:off + H].copy()
    # reading line + dim above/below
    fr[:READ_Y - 60] = (fr[:READ_Y - 60] * 0.45).astype(np.uint8)
    fr[READ_Y + 150:] = (fr[READ_Y + 150:] * 0.6).astype(np.uint8)
    fr[READ_Y - 62:READ_Y - 58, 60:200] = GREEN; fr[READ_Y - 62:READ_Y - 58, W - 200:W - 60] = GREEN
    if tt < 4.0:
        im = Image.fromarray(fr); dd = ImageDraw.Draw(im)
        s = str(3 - int(tt)) if tt < 3 else "GO"
        dd.text((W // 2, H // 2), s, font=ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 260), fill=GREEN, anchor="mm")
        fr = np.asarray(im)
    if MIRROR: fr = fr[:, ::-1]
    p.stdin.write(np.ascontiguousarray(fr).tobytes())
p.stdin.close(); p.wait(); print(OUT)
