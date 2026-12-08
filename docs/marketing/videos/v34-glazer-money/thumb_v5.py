"""v5 thumbnails, 8 Dec 2026 (Harry on G/H: "don't like those options give me a new set"). Built on the video's own
AI illustrations (hf/), each with one idea: I = green-and-gold fans, J = the stadium pouring gold away, K = the leaking stand.
python3 thumb_v5.py -> .recordings/glazer-long/thumb_I.png, thumb_J.png, thumb_K.png, thumbs_IJK.jpg"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/v33-utd-saudi"); sys.path.insert(0, ".")
from static3 import P
from PIL import Image, ImageDraw, ImageEnhance
import importlib.util
spec = importlib.util.spec_from_file_location("t4", "thumb_v4.py"); src = open("thumb_v4.py").read().split("G().convert")[0]
ns = {}; exec(compile(src, "thumb_v4", "exec"), ns)
grey_cut, hard, block, INK, CREAM, GOLD, RED = ns["grey_cut"], ns["hard"], ns["block"], ns["INK"], ns["CREAM"], ns["GOLD"], ns["RED"]
O = "/home/user/Tierlist/.recordings/glazer-long/"; W, H = 1280, 720
def bg(name, dark=0.35, focus=0.5, sat=1.0):
    b = Image.open(O + "hf/" + name).convert("RGB"); s = max(W / b.width, H / b.height)
    b = b.resize((int(b.width * s), int(b.height * s)), Image.LANCZOS); x = int((b.width - W) * focus)
    b = ImageEnhance.Color(b.crop((x, 0, x + W, H))).enhance(sat).convert("RGBA")
    b.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, int(255 * dark)))); return b
def ai(d): d.text((W - 14, H - 12), "AI illustration", font=P(18, "Bold"), fill=(225, 225, 225), anchor="rd")
def big(d, xy, t, size, fill, sw=12): d.text(xy, t, font=P(size), fill=fill, stroke_width=sw, stroke_fill=INK)
def I():
    im = bg("w10.png", 0.25, 0.5, 1.25); g = grey_cut("glazer_cut.png", 600); hard(im, g, W - g.width + 10, H - g.height + 30)
    d = ImageDraw.Draw(im); big(d, (50, 70), "£1BN", 230, GOLD, 14)
    block(im, 56, 380, "AND COUNTING", P(70), (0, 110, 60), CREAM, rot=-3); ai(d); return im
def J():
    im = bg("w5.png", 0.15, 0.3); d = ImageDraw.Draw(im)
    block(im, 650, 70, "WHERE DID", P(84), CREAM, INK, rot=-2); big(d, (650, 230), "£1BN", 220, GOLD, 14)
    block(im, 664, 500, "GO?", P(96), RED, CREAM, rot=3); ai(d); return im
def K():
    im = bg("w3.png", 0.3, 0.35); g = grey_cut("glazer_cut.png", 560); hard(im, g, W - g.width + 10, H - g.height + 30)
    d = ImageDraw.Draw(im); block(im, 50, 60, "UNITED PAID £1BN", P(70), GOLD, INK, rot=-2)
    block(im, 50, 210, "FOR THIS?", P(110), RED, CREAM, rot=2); ai(d); return im
for n, f in (("I", I), ("J", J), ("K", K)): f().convert("RGB").save(O + f"thumb_{n}.png")
s = Image.new("RGB", (3 * 640 + 20, 360 + 190), (40, 40, 40))
for i, n in enumerate("IJK"):
    t = Image.open(O + f"thumb_{n}.png"); s.paste(t.resize((640, 360)), (i * 650, 0)); s.paste(t.resize((320, 180)), (i * 650, 370))
s.save(O + "thumbs_IJK.jpg"); print(O + "thumbs_IJK.jpg")
