# v22 meme cut: two held beats where Pochettino "says" one of his real quotes, in a speech bubble.
#   python3 meme.py [grass.mp3] [notnice.mp3]
# With no audio files the holds are 1.6 s and silent (the bubble carries it). Give a clip and that hold
# lasts as long as the clip (+0.25 s) and plays it. Reads the finished cut, writes
#   ../knowitball-v22-poch-training-cones-memes.mp4  (+ cover stays as it is)
# Quotes (both real, Pochettino at Man United, Nov 2026):
#   "I think we are animals of the grass"  - first press conference, before Liverpool (The Independent)
#   "I am not nice"                        - Goal interview / The Independent
import sys, os, subprocess, json
from PIL import Image, ImageDraw, ImageFilter, ImageFont
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import compose as C
OUT = C.OUTDIR; WK = C.WORKROOT + "/memes"; os.makedirs(WK, exist_ok=True)
SRC = f"{OUT}/{C.NAME}.mp4"; DST = f"{OUT}/{C.NAME}-memes.mp4"
FB = ImageFont.truetype(C.A + "LuckiestGuy.ttf", 76)
FT = ImageFont.truetype(C.A + "LuckiestGuy.ttf", 30)
# at: cut point in the finished cut (a gap in the voice); frame: the 3D moment held; bubble box + where the tail points
BEATS = [
    dict(at=13.24, frame=13.30, lines=["WE ARE", "ANIMALS OF", "THE GRASS"], box=(330, 470, 930, 780), tail=(300, 850)),
    dict(at=55.45, frame=55.45, lines=["I AM", "NOT NICE."], box=(560, 620, 930, 860), tail=(700, 470)),
]

def hold_frame(b, path):
    tl, meta = C.load("main")
    f = int(round(b["frame"] * C.FPS)); f -= f % 2
    fd = f"{C.WORKROOT}/frames30" if os.path.exists(f"{C.WORKROOT}/frames30/f{f:05d}.jpg") else f"{C.WORKROOT}/frames"
    im = Image.open(f"{fd}/f{f:05d}.jpg").convert("RGB").resize((C.W, C.H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    d = ImageDraw.Draw(im, "RGBA")
    txt, clock = C.bug_state(b["frame"], tl, meta, "main"); C.draw_bug(d, txt, clock)
    x0, y0, x1, y1 = b["box"]; tx, ty = b["tail"]
    mx = (x0 + x1) / 2; base = y1 - 30 if ty > y1 else y0 + 30
    bx = min(max(tx, x0 + 90), x1 - 150)          # tail leaves the box above/below the speaker
    for k, col in ((10, (24, 18, 10)), (0, (255, 255, 255))):   # outline, then fill
        d.polygon([(bx - k, base), (bx + 90 + k, base), (tx, ty)], fill=col)
        d.rounded_rectangle([x0 - k, y0 - k, x1 + k, y1 + k], radius=46, fill=col)
    d.polygon([(bx + 4, base), (bx + 86, base), (tx, ty)], fill=(255, 255, 255))
    lh = 84; y = (y0 + y1) / 2 - lh * len(b["lines"]) / 2 + 4
    for ln in b["lines"]:
        w = d.textlength(ln, font=FB); d.text((mx - w / 2, y), ln, font=FB, fill=(24, 18, 10)); y += lh
    q = "REAL QUOTE"; w = d.textlength(q, font=FT)
    d.rounded_rectangle([x1 - w - 46, y0 - 22, x1 - 6, y0 + 22], radius=10, fill=(218, 20, 30))
    d.text((x1 - w - 26, y0 - 16), q, font=FT, fill=(255, 255, 255))
    im.save(path, quality=93)

def run(cmd): subprocess.run(cmd, check=True)

def main(clips):
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", SRC]))
    parts, t = [], 0.0
    for i, b in enumerate(BEATS):
        parts.append(("cut", t, b["at"])); parts.append(("hold", i)); t = b["at"]
    parts.append(("cut", t, dur))
    files = []
    for n, p in enumerate(parts):
        out = f"{WK}/p{n}.mp4"
        if p[0] == "cut":
            run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{p[1]:.3f}", "-to", f"{p[2]:.3f}", "-i", SRC,
                 "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p", "-r", "30",
                 "-c:a", "aac", "-ar", "44100", "-ac", "2", out])
        else:
            b = BEATS[p[1]]; png = f"{WK}/hold{p[1]}.jpg"; hold_frame(b, png)
            clip = clips[p[1]] if p[1] < len(clips) else None
            if clip:
                cd = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clip]))
                hd = cd + 0.25
                audio = ["-i", clip, "-filter_complex", f"[1:a]loudnorm=I=-15:TP=-1.5,apad,atrim=0:{hd:.3f}[a]", "-map", "0:v", "-map", "[a]"]
            else:
                hd = 1.6
                audio = ["-f", "lavfi", "-t", f"{hd}", "-i", "anullsrc=r=44100:cl=stereo", "-map", "0:v", "-map", "1:a"]
            run(["ffmpeg", "-loglevel", "error", "-y", "-loop", "1", "-t", f"{hd:.3f}", "-i", png, *audio,
                 "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p", "-r", "30",
                 "-c:a", "aac", "-ar", "44100", "-ac", "2", "-shortest", out])
        files.append(out)
    open(f"{WK}/list.txt", "w").write("".join(f"file '{f}'\n" for f in files))
    run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{WK}/list.txt",
         "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
         "-movflags", "+faststart", DST])
    print(DST, subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", DST]).decode().strip(), "s")

if __name__ == "__main__":
    main(sys.argv[1:])
