"""YouTube thumbnail for the fast analysis, 1280x720. Reads match.json:
  "thumb": {"text": ["HAALAND", "BROKE THEM"], "hero": ".recordings/pl-images/players/haaland_cut.png"}
Score + badges top left, 2 big lines of text left, the hero cut-out right (third-party photo: stays in .recordings).
  python3 thumb.py [--out file.jpg]"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build as B
REPO, LIVE = B.REPO, B.LIVE
W, H = 1280, 720

def thumb(out):
    m = B.P3.load_match(); th = m.get("thumb", {}); im = B.bg(W, H, m).convert("RGBA")
    hero = th.get("hero")
    if hero and os.path.exists(REPO + "/" + hero):
        c = Image.open(REPO + "/" + hero).convert("RGBA"); c = c.crop(c.getbbox()); s = 700 / c.height; c = c.resize((int(c.width * s), 700), Image.LANCZOS)
        glow = Image.new("RGBA", c.size, (255, 255, 255, 0)); glow.putalpha(c.getchannel("A").filter(ImageFilter.MaxFilter(15)))
        x = W - c.width + 40; im.alpha_composite(glow, (x, H - c.height + 20)); im.alpha_composite(c, (x, H - c.height + 20))
    im = im.convert("RGB"); d = ImageDraw.Draw(im)
    hs, as_ = m["score"]
    B.badge_disc(im, m["home_badge"], 92, 92, 58); B.badge_disc(im, m["away_badge"], 372, 92, 58); d = ImageDraw.Draw(im)
    d.text((232, 92), f"{hs}-{as_}", font=B.font("Anton-Regular", 110), fill=(255, 255, 255), anchor="mm", stroke_width=5, stroke_fill=(14, 16, 24))
    lines = th.get("text") or ["3 MOMENTS", "THAT DECIDED IT"]; y = 210
    for i, ln in enumerate(lines[:2]):
        size = 150
        while d.textlength(ln, font=B.font("Anton-Regular", size)) > 700: size -= 6
        f = B.font("Anton-Regular", size); col = (255, 214, 60) if i == 0 else (255, 255, 255)
        d.text((40, y), ln, font=f, fill=col, stroke_width=8, stroke_fill=(14, 16, 24)); y += size + 18
    d.text((44, H - 48), "KNOWITBALL", font=B.font("Poppins-ExtraBold", 30), fill=(220, 220, 235))
    im.save(out, quality=95); print(out); return out

if __name__ == "__main__":
    a = sys.argv[1:]; thumb(a[a.index("--out") + 1] if "--out" in a else f"{LIVE}/city-chelsea-thumb.jpg")
