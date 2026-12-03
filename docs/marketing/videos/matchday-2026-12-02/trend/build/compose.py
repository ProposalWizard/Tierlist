"""Put the caption on the filmed frames and make the three cuts (win / loss / draw).

    python3 compose.py <frames dir>      (frames from film.mjs: frame_00000.png ..., 1080x1920, 30 fps)

Each cut: the Snapchat-style caption (white words on a see-through black bar across the frame, words inside the
safe box x 64-940, FACT-KIB-019), a small "made in our game" tag, a tiny "knowitball" mark on the last 0.6 s,
and a silent sound track (the trend's sound is added in the TikTok app; RUL-KIB-010).
"""
import os, sys, json, subprocess
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
frames = sys.argv[1]
W, H, FPS = 1080, 1920, 30
SAFE_L, SAFE_R = 64, 940
CX = (SAFE_L + SAFE_R) // 2
F = "/usr/share/fonts/opentype/inter/"
CAPTIONS = json.load(open(os.path.join(HERE, "captions.json")))
BAR_Y = CAPTIONS.get("_bar_centre_y", 1180)

def wrap(text, font, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if font.getlength(t) <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur)
    return lines

def caption_png(text, path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    font = ImageFont.truetype(F + "Inter-Medium.otf", 46)
    lines = wrap(text, font, SAFE_R - SAFE_L - 24)
    lh = 58; bh = lh * len(lines) + 30
    top = BAR_Y - bh // 2
    d.rectangle([0, top, W, top + bh], fill=(0, 0, 0, 150))
    for i, ln in enumerate(lines):
        d.text((CX, top + 15 + lh * i + lh // 2), ln, font=font, fill=(255, 255, 255, 255), anchor="mm")
    # "made in our game": small, top left, inside the safe box
    tag = ImageFont.truetype(F + "Inter-SemiBold.otf", 26)
    tw = tag.getlength("made in our game"); x0, y0 = SAFE_L, 292
    d.rounded_rectangle([x0, y0, x0 + tw + 28, y0 + 44], radius=22, fill=(0, 0, 0, 110))
    d.text((x0 + 14, y0 + 22), "made in our game", font=tag, fill=(255, 255, 255, 230), anchor="lm")
    im.save(path)
    return top, top + bh

def mark_png(path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(F + "Inter-Bold.otf", 30)
    d.text((CX, 1395), "knowitball", font=f, fill=(255, 255, 255, 215), anchor="mm", stroke_width=2, stroke_fill=(0, 0, 0, 120))
    im.save(path)

n = len([f for f in os.listdir(frames) if f.startswith("frame_") and f.endswith(".png")])
dur = n / FPS
tmp = os.path.join(HERE, "tmp"); os.makedirs(tmp, exist_ok=True)
mark = os.path.join(tmp, "mark.png"); mark_png(mark)
for cut, text in CAPTIONS.items():
    if cut.startswith("_"): continue
    os.makedirs(os.path.join(OUT, cut), exist_ok=True)
    cap = os.path.join(tmp, f"cap-{cut}.png"); band = caption_png(text, cap)
    out = os.path.join(OUT, cut, f"knowitball-trend-locked-in-{cut}.mp4")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", os.path.join(frames, "frame_%05d.png"),
                    "-i", cap, "-i", mark, "-f", "lavfi", "-t", f"{dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo",
                    "-filter_complex", f"[0][1]overlay=0:0[a];[a][2]overlay=0:0:enable='gte(t,{dur - 0.6:.3f})',format=yuv420p[v]",
                    "-map", "[v]", "-map", "3:a", "-c:v", "libx264", "-crf", "17", "-preset", "slow", "-r", str(FPS),
                    "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", out], check=True)
    print(cut, out, f"{dur:.2f}s", "bar y", band)
