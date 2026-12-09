"""Teleprompter video for the Haaland long script (adapted from v31's teleprompter.py; v31 is not edited).
Every line comes from script.md (lines.py), so a script change re-makes the prompter.
White = voice-over lines. YELLOW = the lines Harry says TO CAMERA (with a yellow cue above). Green = chapter names.

  python3 teleprompter.py [words_per_sec=2.6] [mirror]   -> .recordings/v43/long/teleprompter.mp4 (or teleprompter-mirror.mp4)"""
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
import lines

ARGS = sys.argv[1:]; WPS = float(next((a for a in ARGS if a.replace(".", "").isdigit()), "2.6")); MIRROR = "mirror" in ARGS
OUT = lines.REC + ("/teleprompter-mirror.mp4" if MIRROR else "/teleprompter.mp4")
W, H, FPS = 1920, 1080, 30
F = "/home/user/Tierlist/.recordings/fonts/"
body = ImageFont.truetype(F + "Poppins-Bold.ttf", 68)
cue = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 40)
head = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 44)
WHITE, YEL, GREEN = (245, 245, 245), (255, 214, 0), (61, 220, 132)
TEXTW = 1500; X0 = (W - TEXTW) // 2

CHAP = {"open": "THE OPEN", "magnet": "PART 1 · THE MAGNET", "hide": "PART 2 · HIDE, THEN POUNCE", "madrid": "BACK TO MADRID",
        "time": "PART 3 · EVERY TOUCH COSTS TIME", "answer": "THE ANSWER", "proof": "THE PROOF", "end": "THE LAST LINE"}
CAMCUE = {"L09": "TO CAMERA · a real question, eyebrows up",
          "L26": "TO CAMERA · concede it, small nod on 'right'",
          "L42": "TO CAMERA · lean in, slow on 'several greats'",
          "L48": "TO CAMERA · point down to the comments",
          "L49": "TO CAMERA · flat, certain. Hold 1 s after 'hiding'"}

def wrap(text, f, w):
    out, line = [], ""
    for wd in text.split():
        t = (line + " " + wd).strip()
        if ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f) <= w: line = t
        else: out.append(line); line = wd
    out.append(line); return out

LH, CH, GAP = 96, 62, 56
rows = []; y = H; last = None          # rows: (y, kind, text, words)
for r in lines.load():
    if r["chapter"] != last and not r["cam"]: rows.append((y, "head", CHAP.get(r["chapter"], r["chapter"].upper()), 0)); y += CH + 10; last = r["chapter"]
    if r["cam"]:
        for ln in wrap(CAMCUE.get(r["key"], "TO CAMERA"), cue, TEXTW): rows.append((y, "cue", ln, 0)); y += CH
        y += 6
    for ln in wrap(r["text"], body, TEXTW): rows.append((y, "cam" if r["cam"] else "body", ln, len(ln.split()))); y += LH
    y += GAP + int(r["hold"] * 40)
rows.append((y + 40, "head", "END · hold 2 s, then cut", 0))
TOT_H = y + H

canvas = Image.new("RGB", (W, TOT_H), (8, 10, 12)); d = ImageDraw.Draw(canvas)
for ry, k, t, _ in rows:
    f, c = {"body": (body, WHITE), "cam": (body, YEL), "cue": (cue, YEL), "head": (head, GREEN)}[k]
    d.text((X0, ry), t, font=f, fill=c)
big = np.asarray(canvas)

READ_Y = int(H * 0.40)
T, Y = [0.0, 4.0], [rows[0][0] - READ_Y] * 2; t = 4.0
for i, (ry, k, txt, n) in enumerate(rows):
    t += n / WPS if k in ("body", "cam") else (0.8 if k == "cue" else 0.6)
    if k in ("body", "cam") and (i + 1 == len(rows) or rows[i + 1][0] - ry > LH + 5): t += 0.5
    T.append(t); Y.append(ry + (LH if k in ("body", "cam") else CH) - READ_Y)
T.append(t + 4); Y.append(Y[-1]); dur = T[-1]
print(f"{len(rows)} rows, {sum(r[3] for r in rows)} words, {dur:.0f} s at {WPS} words/s")

p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                      "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
for i in range(int(dur * FPS)):
    tt = i / FPS; off = int(np.interp(tt, T, Y)); off = max(0, min(off, TOT_H - H))
    fr = big[off:off + H].copy()
    fr[:READ_Y - 60] = (fr[:READ_Y - 60] * 0.45).astype(np.uint8)
    fr[READ_Y + 150:] = (fr[READ_Y + 150:] * 0.6).astype(np.uint8)
    fr[READ_Y - 62:READ_Y - 58, 60:200] = GREEN; fr[READ_Y - 62:READ_Y - 58, W - 200:W - 60] = GREEN
    if tt < 4.0:
        im = Image.fromarray(fr); dd = ImageDraw.Draw(im)
        dd.text((W // 2, H // 2), str(3 - int(tt)) if tt < 3 else "GO", font=ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 260), fill=GREEN, anchor="mm")
        fr = np.asarray(im)
    if MIRROR: fr = fr[:, ::-1]
    p.stdin.write(np.ascontiguousarray(fr).tobytes())
p.stdin.close(); p.wait(); print(OUT)
