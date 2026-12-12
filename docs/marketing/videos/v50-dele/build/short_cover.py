# Vertical cover for the Dele Alli short (Harry, 12 Dec 2026: "need a vertical cover for dele alli vid").
# Built on the short's own last frame (both figures, "BOTH AT 20", no caption) + the short's title and its two numbers:
# Dele at 20: 18 league goals in 37 games (2016/17); Bellingham at 20: 19 in 28 (2023/24) - as in the short and upload.md.
#   python3 docs/marketing/videos/v50-dele/build/short_cover.py "<short.mp4>"   -> .recordings/v50-dele/cover-short-9x16.png
import importlib.util, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter
REPO = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../../../..")
sp = importlib.util.spec_from_file_location("pp", REPO + "/docs/marketing/photo-posts/build.py"); pp = importlib.util.module_from_spec(sp); sp.loader.exec_module(pp)
W, H = 1080, 1920; GREEN = (46, 204, 113); WHITE = (255, 255, 255); INK = (8, 14, 20)
src = sys.argv[1]; tmp = REPO + "/.recordings/v50-dele/_last.png"
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "46.0", "-i", src, "-frames:v", "1", tmp], check=True)
im = Image.open(tmp).convert("RGBA"); os.remove(tmp)
# darken the top (progress bar) so the title owns it
g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).rectangle([0, 0, W, 640], fill=235); g = g.filter(ImageFilter.GaussianBlur(50))
im.paste(Image.new("RGBA", (W, H), INK + (255,)), (0, 0), g)
l1 = pp.fit_italic("WAS PRIME DELE", 130, WHITE, W - 80, shadow=INK, sw=5)
l2 = pp.fit_italic("BETTER THAN", 110, WHITE, W - 80, shadow=INK, sw=5)
l3 = pp.fit_italic("BELLINGHAM?", 150, GREEN, W - 80, shadow=INK, sw=5)
y = 330
for l in (l1, l2, l3): im.alpha_composite(l, (int(W / 2 - l.width / 2), y)); y += l.height - 6
d = ImageDraw.Draw(im)
# a VS badge over the small rewind icon between the figures
d.ellipse([W / 2 - 100, 668, W / 2 + 100, 868], fill=GREEN, outline=WHITE, width=7)
d.text((W / 2, 770), "VS", font=pp.ANT(100), fill=INK, anchor="mm")
# the two numbers under the figures
for cx, big, small in ((200, "18 GOALS", "IN 37 GAMES"), (W - 200, "19 GOALS", "IN 28 GAMES")):
    f = pp.ANT(78); tw = d.textlength(big, font=f)
    d.rounded_rectangle([cx - tw / 2 - 24, 1300, cx + tw / 2 + 24, 1410], radius=18, fill=WHITE)
    d.text((cx, 1356), big, font=f, fill=INK, anchor="mm")
    d.text((cx, 1448), small, font=pp.INT(34, "ExtraBold"), fill=WHITE, anchor="mm", stroke_width=3, stroke_fill=INK)
out = REPO + "/.recordings/v50-dele/cover-short-9x16.png"; im.convert("RGB").save(out); print(out)
