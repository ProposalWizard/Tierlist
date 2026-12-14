# Premier League round image, v2: the "big games" look (Harry, 12 Dec 2026: "more Premier League feely ... maybe a
# Bruno and a Haaland, be a little bit more nice to look at").
# One 1080x1350 still. Two player cut-outs at the top over our own Premier-League-feel background (deep purple,
# magenta and cyan light, no PL logo), the title, the big games as large cards, the rest as small rows.
#
#   python3 docs/marketing/photo-posts/pl_round_v2.py docs/marketing/photo-posts/examples/pl_fixtures_mw15.json
#   python3 docs/marketing/photo-posts/pl_round_v2.py docs/marketing/photo-posts/examples/pl_results_mw15.json [--espn]
#
# JSON: as pl_round.py, plus
#   "big": true on each game to show large (best 4; 2 to 4 work),
#   "players": [{"cut": ".recordings/pl-images/cut/haaland_b.png", "side": "left"}, {... "side": "right"}]
#     cut-outs made with rembg (birefnet-general) from a photo that stays in .recordings/ (never in git).
# Results: a game with no "score" shows two empty boxes to fill in.
import importlib.util, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../..")
_s = importlib.util.spec_from_file_location("pl_round", HERE + "/pl_round.py"); pr = importlib.util.module_from_spec(_s); _s.loader.exec_module(pr)
pp = pr.pp; ANT, INT = pp.ANT, pp.INT; W, H = 1080, 1350
PURPLE = (56, 0, 60); DEEP = (22, 0, 30); MAGENTA = (233, 0, 82); CYAN = (4, 245, 255); LIME = (0, 255, 133)
WHITE = (255, 255, 255); SOFT = (220, 205, 230)
DAYS = {"2026-12-12": "SAT", "2026-12-13": "SUN", "2026-12-14": "MON"}


def day3(d):
    import datetime
    return datetime.date.fromisoformat(d).strftime("%a").upper()


def glow(im, box, colour, alpha, blur):
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).ellipse(box, fill=alpha); m = m.filter(ImageFilter.GaussianBlur(blur))
    im.paste(Image.new("RGBA", im.size, colour + (255,)), (0, 0), m)


def background():
    y = np.linspace(0, 1, H)[:, None, None]
    col = PURPLE * (1 - y) + np.array(DEEP) * y
    im = Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8")).convert("RGBA")
    glow(im, [-420, -260, 560, 760], MAGENTA, 150, 190)          # magenta light top left
    glow(im, [560, -200, 1500, 700], CYAN, 95, 200)              # cyan light top right
    glow(im, [200, 900, 900, 1600], (120, 0, 140), 120, 220)     # purple pool low down
    # diagonal light bands, our own shape language (PL-feel, not the PL's artwork)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for x0, wd, a, c in ((-300, 120, 34, MAGENTA), (-120, 26, 60, WHITE), (640, 160, 30, CYAN), (880, 24, 55, WHITE), (1020, 70, 28, LIME)):
        d.polygon([(x0, H), (x0 + wd, H), (x0 + wd + 900, 0), (x0 + 900, 0)], fill=c + (a,))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(3)))
    # fine dot grid, like a stadium screen
    dots = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dd = ImageDraw.Draw(dots)
    for yy in range(8, H, 18):
        for xx in range(8, W, 18): dd.point((xx, yy), fill=(255, 255, 255, 16))
    im.alpha_composite(dots)
    return im


def player(im, cut, side, top=30, height=660, crop=None, cx=None, contrast=1.06, fadefrac=0.38):
    """crop: [x0, y0, x1, y1] of the cut-out to keep (for wide poses); cx: centre x on the page (default by side)."""
    p = Image.open(REPO + "/" + cut if not cut.startswith("/") else cut).convert("RGBA")
    if crop: p = p.crop(tuple(crop))
    k = height / p.height; p = p.resize((int(p.width * k), height), Image.LANCZOS)
    p = ImageEnhance.Contrast(p).enhance(contrast); p = ImageEnhance.Color(p).enhance(1.08)
    # fade the bottom into the page
    a = np.array(p.split()[3]).astype(float); fade = np.clip((height - np.arange(height)) / (height * fadefrac), 0, 1)[:, None]
    p.putalpha(Image.fromarray((a * fade).astype("uint8")))
    rim = CYAN if side == "left" else MAGENTA          # coloured rim light behind
    sil = Image.new("RGBA", p.size, rim + (0,)); sil.putalpha(p.split()[3].filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.75)))
    x = int((cx if cx is not None else (W * 0.27 if side == "left" else W * 0.80)) - p.width / 2)
    im.alpha_composite(sil, (x + (-10 if side == "left" else 10), top)); im.alpha_composite(p, (x, top))


def card(im, g, box, results):
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=26, fill=(26, 0, 34, 215), outline=(255, 255, 255, 60), width=2)
    d.rounded_rectangle([0, 0, w - 1, 8], radius=4, fill=MAGENTA + (255,))
    im.alpha_composite(lay, (x0, y0)); d = ImageDraw.Draw(im)
    cx = (x0 + x1) / 2; by = y0 + 82; bs = 100
    for name, bx in ((g["home"], x0 + w * 0.22), (g["away"], x1 - w * 0.22)):
        d.ellipse([bx - 64, by - 64, bx + 64, by + 64], fill=(255, 255, 255, 255))
        b = pr.badge(name, bs - 10); im.alpha_composite(b, (int(bx - b.width / 2), int(by - b.height / 2)))
        f = INT(27, "ExtraBold"); t = name.upper()
        while d.textlength(t, font=f) > w * 0.42: f = INT(f.size - 2, "ExtraBold")
        d.text((bx, by + 88), t, font=f, fill=WHITE, anchor="mm")
    if results:
        s = g.get("score")
        for i, sx in enumerate((cx - 33, cx + 33)):
            d.rounded_rectangle([sx - 27, by - 36, sx + 27, by + 36], radius=10, fill=WHITE if s else None, outline=WHITE, width=3)
            if s: d.text((sx, by + 2), str(s[i]), font=ANT(56), fill=DEEP, anchor="mm")
    else:
        d.text((cx, by - 18), g.get("time", "TBC"), font=ANT(58), fill=WHITE, anchor="mm")
        d.text((cx, by + 32), day3(g["date"]), font=INT(24, "ExtraBold"), fill=CYAN, anchor="mm")


def row(im, g, box, results):
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0; cy = (y0 + y1) / 2
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(lay).rounded_rectangle([0, 0, w - 1, h - 1], radius=18, fill=(255, 255, 255, 22), outline=(255, 255, 255, 40), width=2)
    im.alpha_composite(lay, (x0, y0)); d = ImageDraw.Draw(im); cx = (x0 + x1) / 2
    f = INT(21, "ExtraBold")
    for name, bx, anc, tx in ((g["home"], x0 + 32, "rm", cx - 50), (g["away"], x1 - 32, "lm", cx + 50)):
        d.ellipse([bx - 27, cy - 27, bx + 27, cy + 27], fill=WHITE)
        b = pr.badge(name, 40); im.alpha_composite(b, (int(bx - b.width / 2), int(cy - b.height / 2)))
        t = name.upper(); ff = f
        while d.textlength(t, font=ff) > 132: ff = INT(ff.size - 1, "ExtraBold")
        d.text((tx, cy), t, font=ff, fill=WHITE, anchor=anc)
    if results:
        s = g.get("score")
        for i, sx in enumerate((cx - 22, cx + 22)):
            d.rounded_rectangle([sx - 18, cy - 22, sx + 18, cy + 22], radius=7, fill=WHITE if s else None, outline=WHITE, width=2)
            if s: d.text((sx, cy + 1), str(s[i]), font=ANT(34), fill=DEEP, anchor="mm")
    else:
        d.text((cx, cy - 11), g.get("time", ""), font=ANT(30), fill=WHITE, anchor="mm")
        d.text((cx, cy + 18), day3(g["date"]), font=INT(15, "ExtraBold"), fill=CYAN, anchor="mm")


def render(post):
    results = post["kind"] == "results"
    games = sorted(post["games"], key=lambda g: (g["date"], g.get("time", "")))
    big = [g for g in games if g.get("big")][:4]; small = [g for g in games if g not in big]
    im = background()
    for p in post.get("players", []): player(im, p["cut"], p["side"], top=p.get("top", 30), height=p.get("height", 660), crop=p.get("crop"), cx=p.get("cx"), contrast=p.get("contrast", 1.06))
    # dark band under the title so the words always read over the players
    band = Image.new("L", (W, H), 0); ImageDraw.Draw(band).rectangle([0, 380, W, 560], fill=200)
    im.paste(Image.new("RGBA", (W, H), DEEP + (255,)), (0, 0), band.filter(ImageFilter.GaussianBlur(60)))
    d = ImageDraw.Draw(im)
    pp.paste(im, pp.italic("MATCHWEEK " + str(post["matchweek"]), ANT(112), WHITE, shadow=DEEP, sw=4), W / 2, 360, "mt")
    sub = ("RESULTS" if results else "FIXTURES") + "  ·  PREMIER LEAGUE"
    f = INT(30, "ExtraBold"); tw = d.textlength(sub, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 28, 500, W / 2 + tw / 2 + 28, 550], radius=25, fill=MAGENTA)
    d.text((W / 2, 525), sub, font=f, fill=WHITE, anchor="mm")
    # big games: 2 x 2
    X0, X1, GAP = 40, W - 40, 20; cw = (X1 - X0 - GAP) / 2; top = 574; ch = 222
    for i, g in enumerate(big):
        cx0 = X0 + (i % 2) * (cw + GAP); cy0 = top + (i // 2) * (ch + GAP)
        card(im, g, (int(cx0), int(cy0), int(cx0 + cw), int(cy0 + ch)), results)
    y = top + ((len(big) + 1) // 2) * (ch + GAP) + 4
    rh = 70
    for i, g in enumerate(small):
        rx0 = X0 + (i % 2) * (cw + GAP); ry0 = y + (i // 2) * (rh + 10)
        row(im, g, (int(rx0), int(ry0), int(rx0 + cw), int(ry0 + rh)), results)
    d = ImageDraw.Draw(im)
    foot = post.get("footer", "UK kick-off times" if not results else "Full time")
    d.text((W / 2, H - 26), f"{foot}  ·  {post.get('season', '')}", font=INT(20, "SemiBold"), fill=SOFT, anchor="mm")
    ic = Image.open(pp.ICON).convert("RGBA"); ic.thumbnail((64, 64)); im.alpha_composite(ic, (W - 40 - ic.width, 26))
    d.text((W - 40 - ic.width - 12, 58), "KNOWITBALL", font=INT(22, "ExtraBold"), fill=WHITE, anchor="rm")
    return im


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or not a[0].endswith(".json"): sys.exit("usage: pl_round_v2.py <round>.json [--espn] [--out file.png]")
    post = json.load(open(a[0]))
    if "--espn" in a: post = pr.espn_fill(post); print("scores from ESPN:", [(g["home"], g.get("score"), g["away"]) for g in post["games"]])
    out = a[a.index("--out") + 1] if "--out" in a else f"{pr.OUT}/{os.path.splitext(os.path.basename(a[0]))[0]}_v2.png"
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    render(post).convert("RGB").save(out, optimize=True); print(out)
