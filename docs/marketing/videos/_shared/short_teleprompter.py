"""Synced teleprompter for re-voicing a short: the video (silent) on the left, the script on the right,
each word lights up at the moment the AI voice said it. 3 s countdown first.
python3 short_prompter.py <video.mp4> <words.json> <starts.json> <out.mp4>"""
import sys, json, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
VID, WORDS, STARTS, OUT = sys.argv[1:5]
W, H, FPS, LEAD = 1920, 1080, 30, 3.0
F = "/home/user/Tierlist/.recordings/fonts/"
big = ImageFont.truetype(F + "Poppins-Bold.ttf", 66); small = ImageFont.truetype(F + "Poppins-Bold.ttf", 40)
huge = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 240); lab = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 34)
WHITE, GREEN, GREY, DIM, BG = (245, 245, 245), (61, 220, 132), (110, 118, 114), (70, 76, 73), (8, 10, 12)
words = json.load(open(WORDS)); start = json.load(open(STARTS))
keys = sorted(start, key=start.get)
text = dict(json.load(open(WORDS.replace("words.json", "vo_lines.json"))))
def toks(k):
    tt = text.get(k, "").split()
    return tt if len(tt) == len(words[k]) else [w for w, _ in words[k]]   # real punctuation when the counts match
lines = [[(tk, start[k] + t) for tk, (w, t) in zip(toks(k), words[k])] for k in keys]
TOTAL = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", VID]))
VW, VH = 608, 1080; TX, TW = VW + 90, W - VW - 150
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", VID, "-vf", f"scale={VW}:{VH},fps={FPS}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
first = None
def layout(ln, f, w):
    d = ImageDraw.Draw(Image.new("L", (1, 1))); rows, row, x = [], [], 0; sp = d.textlength(" ", font=f)
    for i, (wd, _) in enumerate(ln):
        tw = d.textlength(wd, font=f)
        if row and x + tw > w: rows.append(row); row, x = [], 0
        row.append((i, x, wd)); x += tw + sp
    rows.append(row); return rows
for fi in range(int((TOTAL + LEAD) * FPS)):
    t = fi / FPS - LEAD
    if t >= 0:
        fr = dec.stdout.read(VW * VH * 3)
        if len(fr) == VW * VH * 3: first = vid = np.frombuffer(fr, np.uint8).reshape(VH, VW, 3)
    elif first is None:
        fr = dec.stdout.read(VW * VH * 3); first = np.frombuffer(fr, np.uint8).reshape(VH, VW, 3); vid = first
    im = Image.new("RGB", (W, H), BG); im.paste(Image.fromarray(vid), (0, 0)); d = ImageDraw.Draw(im)
    # which line: the last one that has started (or the first, during the countdown)
    li = max([i for i, ln in enumerate(lines) if ln[0][1] <= t] or [0])
    if li + 1 < len(lines) and lines[li + 1][0][1] - t < 0.35: li += 1   # jump a beat early so you can see it coming
    rows = layout(lines[li], big, TW); y = max(130, 300 - 50 * (len(rows) - 2))
    d.text((TX, y - 70), f"LINE {li + 1} OF {len(lines)}", font=lab, fill=GREEN)
    for row in rows:
        for i, x, wd in row:
            wt = lines[li][i][1]; nxt = lines[li][i + 1][1] if i + 1 < len(lines[li]) else wt + 0.5
            c = GREEN if wt <= t < nxt else (WHITE if wt <= t else GREY)
            d.text((TX + x, y), wd, font=big, fill=c)
        y += 92
    if li + 1 < len(lines):
        y += 40; d.text((TX, y), "NEXT", font=lab, fill=DIM); y += 50
        for row in layout(lines[li + 1], small, TW):
            d.text((TX, y), " ".join(w for _, _, w in row), font=small, fill=DIM); y += 56
    # time bar
    p = max(0.0, t) / TOTAL; d.rectangle([TX, 1000, TX + TW, 1012], fill=(30, 36, 33)); d.rectangle([TX, 1000, TX + int(TW * p), 1012], fill=GREEN)
    d.text((TX + TW, 1030), f"{max(0.0, t):04.1f} / {TOTAL:.0f} s", font=lab, fill=GREY, anchor="ra")
    if t < 0:
        d.rectangle([0, 0, VW, VH], fill=BG); d.text((VW // 2, H // 2), str(int(-t) + 1), font=huge, fill=GREEN, anchor="mm")
    enc.stdin.write(im.tobytes())
enc.stdin.close(); enc.wait(); print(OUT)
