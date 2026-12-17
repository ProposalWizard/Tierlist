#!/usr/bin/env python3
"""Where are they now? - the wrapper for v63 (United), v64 (Arsenal), v65 (Benfica).

Harry, 17 Dec 2026: "considering united and arsenal play this week let's choose their
teams and do this with them" (reference: Score 90's Monaco 2016/17 reel).

The picture and the music come from the v45 builder, unchanged in method:
  docs/marketing/videos/v45-msn-where-now/build.py  (pan, grey flash, badge pops,
  "retired" and "free" shields, its own music on the badge notes).
This script only adds, on top of that video:
  * the hook, two lines, top of the safe area (FACT-KIB-019: y 270-1420), all the way through;
  * the closing question in a gold pill once the last badge has landed;
  * the logo, drawn by kit2.brand_big only (RUL-KIB-012).
No sound is added (RUL-KIB-010): the v45 music is the only audio.

  python3 where_now.py --photo PHOTO --players players.json --out OUT.mp4 \
      --hook "MAN UNITED'S 2017|EUROPA LEAGUE WINNERS" --sub "WHERE ARE THEY NOW?" \
      --question "WHO HAD THE BEST CAREER?" [--sheet SHEET.jpg]
"""
import argparse, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
V45 = os.path.abspath(HERE + "/../v45-msn-where-now/build.py")
sys.path.insert(0, os.path.abspath(HERE + "/../../statics"))
import kit2  # noqa: E402

W, H = 1080, 1920
FONT = "/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf"
GOLD = (255, 205, 40)
HOLD = 1.5         # s: the last frame is held this long after the v45 video so the question can be read


def fit_font(d, text, size, maxw):
    while size > 30:
        f = ImageFont.truetype(FONT, size)
        if d.textlength(text, font=f) <= maxw:
            return f
        size -= 4
    return ImageFont.truetype(FONT, size)


def text_layer(lines, top, fills, sizes, maxw=W - 150):
    """Big white lines with a soft dark shadow; returns an RGBA layer."""
    im = Image.new("RGBA", (W, H))
    sh = Image.new("RGBA", (W, H))
    d, ds = ImageDraw.Draw(im), ImageDraw.Draw(sh)
    y = top
    for t, fill, s in zip(lines, fills, sizes):
        f = fit_font(d, t, s, maxw)
        ds.text((W / 2 + 4, y + 7), t, font=f, fill=(0, 0, 0, 230), anchor="ma", stroke_width=8, stroke_fill=(0, 0, 0, 230))
        d.text((W / 2, y), t, font=f, fill=fill, anchor="ma", stroke_width=6, stroke_fill=(10, 10, 14, 255))
        y += int(f.size * 1.12)
    out = sh.filter(ImageFilter.GaussianBlur(10))
    out.alpha_composite(im)
    return out, y


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--photo", required=True)
    ap.add_argument("--players", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--hook", required=True, help="hook lines split by |")
    ap.add_argument("--sub", default="WHERE ARE THEY NOW?")
    ap.add_argument("--question", default="WHO HAD THE BEST CAREER?")
    ap.add_argument("--sheet", default=None)
    ap.add_argument("--keep-raw", action="store_true")
    a = ap.parse_args()

    raw = os.path.splitext(a.out)[0] + ".raw.mp4"
    r = subprocess.run([sys.executable, V45, "--photo", a.photo, "--players", a.players, "--out", raw,
                        "--mask-check", os.path.splitext(a.out)[0] + ".maskcheck.jpg"],
                       check=True, capture_output=True, text=True)
    print(r.stdout)
    lands = [float(l.split("badge lands")[1].split("s,")[0]) for l in r.stdout.splitlines() if "badge lands" in l]
    q_at = round(max(lands) + 0.45, 2)        # the question comes in once the last badge has landed

    # hook: a soft dark band so it reads over the stands, then the lines (inside y 270-1420)
    hook = Image.new("RGBA", (W, H))
    band = Image.new("L", (W, H))
    ImageDraw.Draw(band).rectangle([0, 0, W, 560], fill=150)
    band = band.filter(ImageFilter.GaussianBlur(70))
    hook.paste(Image.new("RGBA", (W, H), (6, 8, 14, 255)), (0, 0), band)
    lines = a.hook.split("|") + [a.sub]
    fills = [(255, 255, 255, 255)] * (len(lines) - 1) + [GOLD + (255,)]
    sizes = [86] * (len(lines) - 1) + [100]
    tl, _ = text_layer(lines, 292, fills, sizes)
    hook.alpha_composite(tl)
    kit2.brand_big(hook, cx=W // 2, y=1850, icon=64, size=36)   # at the very bottom, on the grass: never over a player   # below the players' faces, above the caption zone

    # question: a gold pill in the lower safe area
    q = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(q)
    f = fit_font(d, a.question, 74, W - 220)
    tw = d.textlength(a.question, font=f)
    y0, y1 = 1250, 1250 + int(f.size * 1.55)
    sh = Image.new("RGBA", (W, H))
    ImageDraw.Draw(sh).rounded_rectangle([W / 2 - tw / 2 - 46, y0 + 10, W / 2 + tw / 2 + 46, y1 + 10], radius=60, fill=(0, 0, 0, 170))
    q.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
    d.rounded_rectangle([W / 2 - tw / 2 - 46, y0, W / 2 + tw / 2 + 46, y1], radius=60, fill=GOLD + (255,), outline=(20, 12, 0, 255), width=6)
    d.text((W / 2, (y0 + y1) / 2), a.question, font=f, fill=(16, 10, 0, 255), anchor="mm")

    tmp = os.path.splitext(a.out)[0]
    hook.save(tmp + ".hook.png"); q.save(tmp + ".q.png")
    fc = (f"[0:v]tpad=stop_mode=clone:stop_duration={HOLD}[b];[0:a]apad=pad_dur={HOLD}[a];"
          f"[1:v]format=rgba[h];[2:v]format=rgba,fade=t=in:st={q_at}:d=0.25:alpha=1[q];"
          f"[b][h]overlay=0:0[v1];[v1][q]overlay=0:0:enable='gte(t,{q_at})'[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-loop", "1", "-i", tmp + ".hook.png",
                    "-loop", "1", "-i", tmp + ".q.png", "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-t", str(17.0 + HOLD), "-movflags", "+faststart", a.out], check=True)
    for p in (tmp + ".hook.png", tmp + ".q.png") + (() if a.keep_raw else (raw,)):
        os.remove(p)
    if a.sheet:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.out, "-vf",
                        "fps=1,scale=270:480,drawtext=text='%{pts\\:hms}':fontcolor=yellow:fontsize=18:x=6:y=6:box=1:boxcolor=black@0.6,tile=9x2",
                        "-frames:v", "1", a.sheet], check=True)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
