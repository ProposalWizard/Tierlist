#!/usr/bin/env python3
"""
JOIN FILMED FRAMES INTO ONE CAPTIONED REEL (25 Dec 2026, Everything Left O20).

  python3 scripts/film/reel.py out.mp4 plan.json [--fps 30] [--width 780] [--font Anton.ttf]

plan.json is a list: { "dir": "<folder of f00000.jpg …>", "title": "1  THE GAUNTLET", "sub": "Pace · level 1",
"from": 0.4, "to": 6.2, "fast": [[1.2, 3.8, 3]] }. from/to are seconds in that clip (leave them out for all of it);
"fast" plays a stretch at that many times the speed (a run-up, a wait). The words sit in a band ABOVE the picture, so
nothing on the screen is covered. Prints the length and one line a clip.
"""
import glob, json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
def opt(name, d):
    if name in args:
        i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
    return d
fps = int(opt("--fps", 30)); width = int(opt("--width", 780)); face = opt("--font", None)
out, plan = args[0], json.load(open(args[1]))
BAND = round(width * 0.17)

def font(px, heavy=True):
    for p in ([face] if face and heavy else []) + ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if p and os.path.exists(p): return ImageFont.truetype(p, px)
    return ImageFont.load_default()

def band(title, sub):
    """Title on top, the small line under it, so a long title never runs into it."""
    im = Image.new("RGB", (width, BAND), (10, 14, 18)); d = ImageDraw.Draw(im); x = round(width * 0.04)
    f, g = font(round(BAND * 0.42)), font(round(BAND * 0.26))
    d.text((x, BAND * 0.34), title, font=f, fill=(255, 255, 255), anchor="lm")
    d.text((x, BAND * 0.74), sub, font=g, fill=(74, 222, 128), anchor="lm")
    d.rectangle((0, BAND - 4, width, BAND), fill=(74, 222, 128))
    return im

proc = None; total = 0
for c in plan:
    fr = sorted(glob.glob(os.path.join(c["dir"], "f*.jpg"))); a = round(c.get("from", 0) * fps); b = min(len(fr), round(c["to"] * fps) if "to" in c else len(fr))
    keep, i = [], float(a)
    while i < b:
        keep.append(int(i)); t = i / fps; i += next((s for x, y, s in c.get("fast", []) if x <= t < y), 1)
    top = band(c["title"], c.get("sub", ""))
    for k in keep:
        im = Image.open(fr[k]).convert("RGB"); h = round(im.height * width / im.width); h -= h % 2
        if im.width != width: im = im.resize((width, h), Image.LANCZOS)
        page = Image.new("RGB", (width, BAND + h + (BAND + h) % 2)); page.paste(top, (0, 0)); page.paste(im, (0, BAND))
        if proc is None:
            proc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{page.width}x{page.height}", "-r", str(fps), "-i", "-",
                                     "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "medium", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
        proc.stdin.write(page.tobytes()); total += 1
    print(f'{c["title"]} {c.get("sub", "")}: {len(keep) / fps:.1f} s')
proc.stdin.close(); proc.wait(); print(f"{out}: {total / fps:.1f} s, {os.path.getsize(out) / 1e6:.1f} MB")
