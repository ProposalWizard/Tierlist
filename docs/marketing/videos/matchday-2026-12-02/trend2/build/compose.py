"""trend2: put the Snapchat caption, the 'AI parody' tag and the knowitball mark on the Higgsfield dance clip.

    python3 compose.py <dance.mp4> [--offset S]

The dance clip comes from Higgsfield Genjutsu motion control (hf_mult_motion_control), driven by trend-ref-2,
so its drop sits where the reference's does: DROP seconds into the clip (measured, see script.md).
Writes, per result (loss/win/draw): <cut>/knowitball-trend2-<cut>.mp4 (silent track) and
<cut>/knowitball-trend2-<cut>-CLICK-CHECK.mp4 (a faint click on the drop and on each beat after it, for checking only).
Words stay in the safe box x 64-940, y 270-1420 (FACT-KIB-019).
"""
import os, sys, json, subprocess
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE)
src = sys.argv[1]
W, H, FPS = 1080, 1920, 30
SAFE_L, SAFE_R = 64, 940
CX = (SAFE_L + SAFE_R) // 2
F = "/usr/share/fonts/opentype/inter/"
C = json.load(open(os.path.join(HERE, "captions.json")))
DROP = C["_drop_s"]; BEAT = C["_beat_s"]; BAR_Y = C["_bar_centre_y"]

def wrap(text, font, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if font.getlength(t) <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur); return lines

def overlay_png(text, path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    font = ImageFont.truetype(F + "Inter-Medium.otf", 46)
    lines = wrap(text, font, SAFE_R - SAFE_L - 24)
    lh = 58; bh = lh * len(lines) + 30; top = BAR_Y - bh // 2
    d.rectangle([0, top, W, top + bh], fill=(0, 0, 0, 150))
    for i, ln in enumerate(lines):
        d.text((CX, top + 15 + lh * i + lh // 2), ln, font=font, fill=(255, 255, 255, 255), anchor="mm")
    tag = ImageFont.truetype(F + "Inter-SemiBold.otf", 26)
    t = "AI parody"; tw = tag.getlength(t); x0, y0 = SAFE_L, 292
    d.rounded_rectangle([x0, y0, x0 + tw + 28, y0 + 44], radius=22, fill=(0, 0, 0, 120))
    d.text((x0 + 14, y0 + 22), t, font=tag, fill=(255, 255, 255, 235), anchor="lm")
    mf = ImageFont.truetype(F + "Inter-Bold.otf", 28)
    d.text((SAFE_R - 6, 1398), "knowitball", font=mf, fill=(255, 255, 255, 200), anchor="rm", stroke_width=2, stroke_fill=(0, 0, 0, 110))
    im.save(path); return top, top + bh

dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]).decode())
tmp = os.path.join(HERE, "tmp"); os.makedirs(tmp, exist_ok=True)
# guide click: a short faint tick on the drop (louder) and every beat after it
clicks = [(DROP, 0.5)] + [(DROP + k * BEAT, 0.18) for k in range(1, 60) if DROP + k * BEAT < dur - 0.05]
expr = "+".join(f"{a}*sin(2*PI*1800*(t-{s:.3f}))*exp(-60*(t-{s:.3f}))*gte(t,{s:.3f})" for s, a in clicks)
click = os.path.join(tmp, "click.wav")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"aevalsrc='{expr}':s=48000:d={dur:.3f}", "-ac", "2", click], check=True)
VF = (f"[0:v]scale=1080:1920:flags=lanczos,unsharp=5:5:0.8,fps={FPS},setsar=1[b];[b][1]overlay=0:0,format=yuv420p[v]")
for cut in ("loss", "win", "draw"):
    os.makedirs(os.path.join(OUT, cut), exist_ok=True)
    ov = os.path.join(tmp, f"ov-{cut}.png"); band = overlay_png(C[cut], ov)
    for kind, audio in (("", ["-f", "lavfi", "-t", f"{dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]), ("-CLICK-CHECK", ["-i", click])):
        out = os.path.join(OUT, cut, f"knowitball-trend2-{cut}{kind}.mp4")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-i", ov, *audio, "-filter_complex", VF,
                        "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-crf", "17", "-preset", "slow",
                        "-c:a", "aac", "-b:a", "128k", "-t", f"{dur:.3f}", "-movflags", "+faststart", out], check=True)
        print(cut, out, f"{dur:.2f}s", "bar", band)
