"""The reel cover for an "every X v Y game" video (Harry, 6 Dec 2026: "create a new cover that is made for it,
like an arsenal vs spurs graphic"). A face-off: the pitch split on a diagonal in the two clubs' colours, both badges
big on white discs, VS in the middle, the title on top, the game count and a question underneath. It does NOT give
the answer away, so people watch to find out.

  python3 docs/marketing/videos/_template-every-game/cover.py docs/marketing/videos/<folder>/config.json
writes <folder>/cover.jpg (1080x1920). The video build also writes cover.jpg (the end frame) - run this after it.

Config keys it reads: title1/title2, a/b (short, espn or logo), and optional a.cover / b.cover ([r,g,b], the side's
background colour; Spurs' kit is white, so its side is navy). The game count and years come from the data file."""
import csv, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

CFG_PATH = next(a for a in sys.argv[1:] if a.endswith(".json"))
CFG = json.load(open(CFG_PATH)); D = os.path.dirname(os.path.abspath(CFG_PATH))
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
ANT = lambda s: ImageFont.truetype(FA + "Anton.ttf", s)
W, H = 1080, 1920; DARK = (10, 22, 16); GOLD = (236, 192, 74); WHITE = (255, 255, 255)
WK = REPO + "/.recordings/" + CFG["id"]

rows = list(csv.DictReader(open(os.path.join(D, CFG["data"]))))[: CFG.get("games", 10 ** 6)]
years = (rows[0]["date"][:4], rows[-1]["date"][:4])

def badge(code, t):
    f = f"{WK}/badges/{code.lower()}.png"
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        url = (f"https://a.espncdn.com/i/teamlogos/soccer/500/{t['espn']}.png" if t.get("espn") else
               "https://cagkgfketucousksgtbk.supabase.co/storage/v1/object/public/tierlist-images/club-logos/" + t["logo"] + ".png")
        subprocess.run(["curl", "-sf", "-o", f, url], check=True)
    return Image.open(f).convert("RGBA")

def disc(code, t, r, ring):
    lay = Image.new("RGBA", (2 * r + 40, 2 * r + 40), (0, 0, 0, 0))
    sh = Image.new("L", lay.size, 0); ImageDraw.Draw(sh).ellipse([20, 32, 2 * r + 20, 2 * r + 32], fill=170)   # soft drop shadow
    lay.paste((0, 0, 0, 255), (0, 0), sh.filter(ImageFilter.GaussianBlur(16)))
    d = ImageDraw.Draw(lay); d.ellipse([20, 20, 2 * r + 20, 2 * r + 20], fill=WHITE, outline=ring, width=14)
    b = badge(code, t); bb = b.getbbox(); b = b.crop(bb) if bb else b
    k = r * 1.45 / max(b.size); b = b.resize((int(b.width * k), int(b.height * k)), Image.LANCZOS)
    lay.paste(b, (r + 20 - b.width // 2, r + 20 - b.height // 2), b)
    return lay

def text_c(d, y, t, f, fill=WHITE, sw=6):
    while d.textlength(t, font=f) > W - 110: f = ANT(f.size - 2)     # never touches the edges
    w = d.textlength(t, font=f); d.text(((W - w) / 2, y), t, font=f, fill=fill, stroke_width=sw, stroke_fill=DARK)

A, B = CFG["a"], CFG["b"]
# Harry 6 Dec: "simplify it a lot" - our plain gradient, the two badges, one line of text. Nothing else.
yy = np.linspace(0, 1, H)[:, None, None]
top, bot = np.array([12, 46, 30]), np.array([58, 18, 60])
im = Image.fromarray(np.broadcast_to(top + (bot - top) * yy, (H, W, 3)).astype("uint8")).convert("RGBA")
d = ImageDraw.Draw(im)
def plain_disc(code, t, r):
    lay = Image.new("RGBA", (2 * r, 2 * r), (0, 0, 0, 0)); ImageDraw.Draw(lay).ellipse([0, 0, 2 * r - 1, 2 * r - 1], fill=WHITE)
    b = badge(code, t); bb = b.getbbox(); b = b.crop(bb) if bb else b
    k = r * 1.4 / max(b.size); b = b.resize((int(b.width * k), int(b.height * k)), Image.LANCZOS)
    lay.paste(b, (r - b.width // 2, r - b.height // 2), b); return lay
r = 215
im.alpha_composite(plain_disc("A", A, r), (W // 2 - 2 * r - 30, 760))
im.alpha_composite(plain_disc("B", B, r), (W // 2 + 30, 760))
text_c(d, 470, CFG.get("cover_title", f"{A['short']} v {B['short']}"), ANT(150))
text_c(d, 1300, CFG.get("cover_line", "EVERY GAME EVER"), ANT(96))
out = os.path.join(D, "cover.jpg"); im.convert("RGB").save(out, quality=94); print(out)
