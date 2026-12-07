"""The explainer COVER template (9:16, 1080x1920): the reel's cover picture for every knowitball-explainer video.
Layout (top to bottom, inside the safe area):
  KNOWITBALL pill + "EXPLAINED" tag  ->  a small kicker line  ->  the BIG title (2 lines, the 2nd in green/yellow)
  ->  the real hero cut-out, big, with a white outline, mid-action  ->  one stamp on the key moment (e.g. "SLIP!")
  ->  the mystery silhouette with "?" (the reveal teased)  ->  nothing important in the bottom 20%.
Everything sits inside y 240..1540 so the 3:4 / 4:5 grid crops still show the title and the face.

python3 explainer_cover.py <out.jpg>      (edits the CONFIG at the bottom for a new video)"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../v31-cunha-slip"))
os.environ.setdefault("V31", "A")
import build7 as B   # pitch_real, outline2, silhouette, fit_q, PX, colours

W, H = 1080, 1920
WHITE, DARK, GREEN, YEL, RED = B.WHITE, B.DARK, B.GREEN, B.YEL, B.RED

def text_w(d, s, f): return d.textlength(s, font=f)

def label(d, x, y, s, f, fg, bg, pad=(26, 14), anchor="mm", tilt=None):
    bb = d.textbbox((0, 0), s, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    L = Image.new("RGBA", (tw + 2 * pad[0] + 20, th + 2 * pad[1] + 20), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rectangle([10 + 8, 10 + 8, 10 + tw + 2 * pad[0] + 8, 10 + th + 2 * pad[1] + 8], fill=(0, 0, 0, 120))   # hard shadow
    dl.rectangle([10, 10, 10 + tw + 2 * pad[0], 10 + th + 2 * pad[1]], fill=bg)
    dl.text((10 + pad[0] - bb[0], 10 + pad[1] - bb[1]), s, font=f, fill=fg)
    if tilt: L = L.rotate(tilt, expand=True, resample=Image.BICUBIC)
    return L

def make_cover(cfg, out):
    im = B.pitch_real().convert("RGBA")
    # darken the top so the title pops, a soft spotlight behind the hero
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    for i in range(60): ds.rectangle([0, 0, W, 900 - i * 10], fill=(6, 8, 14, 3))
    im.alpha_composite(sh)
    spot = Image.new("L", (W, H), 0); ImageDraw.Draw(spot).ellipse([60, 640, 1020, 1640], fill=110)
    spot = spot.filter(ImageFilter.GaussianBlur(120)); im = Image.composite(Image.new("RGBA", (W, H), (235, 240, 230, 255)), im, spot.point(lambda v: v // 3))

    # mystery silhouette (the tease), behind the hero, right side
    if cfg.get("mystery"):
        M = Image.open(cfg["mystery"]).convert("RGBA"); s = cfg.get("mystery_h", 760) / M.height
        M = M.resize((int(M.width * s), int(M.height * s)), Image.LANCZOS)
        S = B.outline2(B.silhouette(M), 7); qx, qy, g = B.fit_q(S, margin=12, top=260)
        S.alpha_composite(g, (int(qx), int(qy)))
        mx, my = cfg.get("mystery_xy", (W - S.width, 780)); mx = min(mx, W - S.width + 10)   # keep the "?" fully on screen
        im.alpha_composite(S, (mx, my))

    # the hero cut-out, big, slightly tipped to sell the fall
    Hc = Image.open(cfg["hero"]).convert("RGBA"); s = cfg.get("hero_h", 1000) / Hc.height
    Hc = Hc.resize((int(Hc.width * s), int(Hc.height * s)), Image.LANCZOS)
    Hc = B.outline2(Hc, 10).rotate(cfg.get("hero_tilt", 0), expand=True, resample=Image.BICUBIC)
    # motion streaks behind him
    st = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dst = ImageDraw.Draw(st)
    hx, hy = cfg.get("hero_xy", (20, 640))
    for yy, ln in cfg.get("streaks", []):   # optional speed lines (only where there is room behind the hero)
        y0 = hy + int(Hc.height * yy); dst.line([(hx + 40 - ln, y0), (hx + 40, y0)], fill=(255, 255, 255, 150), width=10)
    im.alpha_composite(st); im.alpha_composite(Hc, (hx, hy))

    d = ImageDraw.Draw(im)
    # stamp on the key moment
    if cfg.get("stamp"):
        L = label(d, 0, 0, cfg["stamp"], B.PX(96), DARK, YEL, pad=(30, 12), tilt=cfg.get("stamp_tilt", 8))
        im.alpha_composite(L, cfg["stamp_xy"])

    # top: brand pill + EXPLAINED tag
    f = B.PX(40); pill = label(d, 0, 0, "KNOWITBALL", f, WHITE, (12, 14, 20), pad=(28, 12))
    tag = label(d, 0, 0, cfg.get("tag", "EXPLAINED"), f, DARK, GREEN, pad=(24, 12))
    tot = pill.width + tag.width - 24; x0 = (W - tot) // 2
    im.alpha_composite(pill, (x0, 250)); im.alpha_composite(tag, (x0 + pill.width - 24, 250))
    # kicker + big title (Tifo label boxes), centred
    y = 360
    if cfg.get("kicker"):
        L = label(d, 0, 0, cfg["kicker"], B.PX(52), WHITE, (12, 14, 20), pad=(22, 10)); im.alpha_composite(L, ((W - L.width) // 2, y)); y += L.height - 14
    for i, line in enumerate(cfg["title"]):
        fs = cfg.get("title_size", 132); f = B.PX(fs)
        while text_w(d, line, f) > W - 140: fs -= 4; f = B.PX(fs)
        fg, bg = (DARK, WHITE) if i == 0 else (DARK, YEL)
        L = label(d, 0, 0, line, f, fg, bg, pad=(30, 8), tilt=(-2 if i == 0 else 2))
        im.alpha_composite(L, ((W - L.width) // 2, y)); y += L.height - 30
    im.convert("RGB").save(out, quality=95)
    return out

CUNHA = {
    "hero": B.REPO + "/.recordings/v31/photos/cut_cunha_strike.png", "hero_h": 1020, "hero_xy": (-20, 700), "hero_tilt": -6,
    "mystery": B.REPO + "/.recordings/v31/photos/cut_mbappe_strike.png", "mystery_h": 640, "mystery_xy": (700, 900),
    "kicker": "WHY DOES CUNHA", "title": ["ALWAYS FALL", "ON PURPOSE?"],
    "stamp": "SLIP!", "stamp_xy": (70, 1470), "stamp_tilt": 8,
}

if __name__ == "__main__":
    print(make_cover(CUNHA, sys.argv[1] if len(sys.argv) > 1 else "cover.jpg"))
