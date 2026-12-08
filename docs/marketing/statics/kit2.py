"""Knowitball photo statics v2 (7 Dec 2026): the FotMob / Football Tracker look.
A big real photo of the star as the hero, a dark see-through "app card" over the lower part
(line-up, score cards, mini table, scorer list), one huge green number where there is one, a small KNOWITBALL mark.
Same facts as v1: each post reads its JSON in inputs/ (never edit a fact here).

    python3 kit2.py            all five posts, both sizes
    python3 kit2.py 1 4        only posts 1 and 4

Output: .recordings/statics/v2/<n>-<name>-4x5.png (1080x1350, Facebook) and -1x1.png (1080x1080, YouTube community).
Photos are third-party press photos and live only in .recordings/statics/photos/ (never in git):
  raw/hero/*.jpg  the press photos (Google Images via Apify, 7 Dec 2026)
  cut_*.png       hero cut-outs (rembg BiRefNet-general)
  heads/*.png     line-up headshots (rembg isnet, face found with OpenCV YuNet)
  bg_stadium_*.png  empty-stadium backgrounds made with Higgsfield (gpt_image_2_6, no people)
"""
import sys, os, json
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))
REC = "/home/user/Tierlist/.recordings/"
PH = REC + "statics/photos/"
OUT = REC + "statics/v2/"
W = 1080
LIME = (118, 240, 72)
WHITE = (255, 255, 255)
GREY = (160, 166, 176)
CARD = (17, 19, 23)
INTER = "/usr/share/fonts/opentype/inter/"


def F(n, w="Bold"):
    return ImageFont.truetype(INTER + f"Inter-{w}.otf", n)


def A(n):
    return ImageFont.truetype(REC + "fonts/Anton-Regular.ttf", n)


def load(name):
    return json.load(open(f"{HERE}/inputs/{name}.json"))


# ------------------------------------------------------------------ picture helpers
def cover(img, w, h, fx=0.5, fy=0.5):
    img = img.convert("RGB"); k = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    x = int((img.width - w) * fx); y = int((img.height - h) * fy)
    return img.crop((x, y, x + w, y + h))


def grain(im, amt=10):
    n = Image.effect_noise(im.size, 40).convert("L").point(lambda v: 128 + (v - 128) * amt // 40)
    return Image.merge("RGB", [ImageChops.add(c, n, 1, -128) for c in im.convert("RGB").split()])


def vignette(im, strength=200):
    w, h = im.size; m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m)
    d.ellipse([-w * 0.25, -h * 0.2, w * 1.25, h * 1.1], fill=255); m = m.filter(ImageFilter.GaussianBlur(w // 5))
    dark = Image.new("RGB", (w, h), (4, 5, 8))
    return Image.composite(im.convert("RGB"), dark, m.point(lambda v: 255 - (255 - v) * strength // 255))


def backdrop(src, w, h, blur=14, bright=0.55, tint=None, fx=0.5, fy=0.4):
    """A photo as the dark, soft stadium behind the hero (FotMob keeps the press photo's own background, darkened)."""
    b = cover(src, w, h, fx, fy).filter(ImageFilter.GaussianBlur(blur))
    b = ImageEnhance.Brightness(b).enhance(bright); b = ImageEnhance.Color(b).enhance(0.85)
    if tint: b = Image.blend(b, Image.new("RGB", (w, h), tint), 0.22)
    return grain(vignette(b), 7).convert("RGBA")


def place(im, cut, height, cx, top, fade_from=None, fade_to=None, shadow=True, crop=None):
    """Cut-out scaled so its box is `height` tall, centred on cx, top at `top`. Fades to clear between fade_from..fade_to (canvas y)."""
    c = Image.open(PH + cut).convert("RGBA") if isinstance(cut, str) else cut
    if crop: c = c.crop(crop)
    c = c.crop(c.getbbox()); k = height / c.height
    c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
    c = ImageEnhance.Contrast(c).enhance(1.06)
    x, y = int(cx - c.width / 2), int(top)
    if fade_from is not None:
        g = Image.new("L", c.size, 255); gd = ImageDraw.Draw(g)
        for yy in range(c.height):
            Y = y + yy; v = 255 if Y < fade_from else max(0, 255 - int(255 * (Y - fade_from) / max(1, fade_to - fade_from)))
            gd.line([(0, yy), (c.width, yy)], fill=v)
        c.putalpha(ImageChops.multiply(c.getchannel("A"), g))
    if shadow:
        s = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh = Image.new("RGBA", c.size, (0, 0, 0, 255)); sh.putalpha(c.getchannel("A").point(lambda v: v * 150 // 255))
        s.alpha_composite(sh, (x + 10, y + 16)); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(22)))
        # rim light: a thin bright edge so the player lifts off the dark stadium
        rim = Image.new("RGBA", c.size, (210, 225, 255, 0)); a = c.getchannel("A")
        edge = ImageChops.subtract(a, a.filter(ImageFilter.MinFilter(5))).filter(ImageFilter.GaussianBlur(2)).point(lambda v: v * 60 // 255)
        rim.putalpha(edge)
        im.alpha_composite(c, (x, y)); im.alpha_composite(rim, (x, y))
    else:
        im.alpha_composite(c, (x, y))
    return (x, y, x + c.width, y + c.height)


def glass(im, box, r=30, alpha=222, fill=CARD, shape=None):
    """FotMob's dark see-through card: the picture behind is blurred and darkened, with a faint border."""
    x0, y0, x1, y1 = [int(v) for v in box]
    m = Image.new("L", im.size, 0); md = ImageDraw.Draw(m)
    if shape: md.polygon(shape, fill=255)
    else: md.rounded_rectangle([x0, y0, x1, y1], r, fill=255)
    blur = im.filter(ImageFilter.GaussianBlur(26))
    dark = Image.alpha_composite(blur, Image.new("RGBA", im.size, fill + (alpha,)))
    im.paste(dark, (0, 0), m)
    o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o)
    if shape: od.line(shape + [shape[0]], fill=(255, 255, 255, 34), width=2)
    else: od.rounded_rectangle([x0, y0, x1, y1], r, outline=(255, 255, 255, 30), width=2)
    im.alpha_composite(o)


def brand(im, corner="tr"):
    """Small KNOWITBALL mark: a green ball dot and the word, on a dark pill. Readable at phone width (about 11 px tall)."""
    d = ImageDraw.Draw(im); f = F(32, "Black"); t = "KNOWITBALL"; tw = d.textlength(t, font=f)
    h = 60; w = int(tw + 24 + 34 + 26); x = im.width - w - 34 if corner == "tr" else 34; y = 34
    o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o)
    od.rounded_rectangle([x, y, x + w, y + h], h // 2, fill=(10, 11, 14, 190), outline=(255, 255, 255, 40), width=2)
    im.alpha_composite(o); d = ImageDraw.Draw(im)
    cx, cy = x + 13 + 17, y + h // 2; d.ellipse([cx - 15, cy - 15, cx + 15, cy + 15], fill=LIME)
    d.text((cx, cy + 1), "K", font=F(20, "Black"), fill=(10, 12, 10), anchor="mm")
    d.text((x + 13 + 34 + 12, cy + 1), t, font=f, fill=WHITE, anchor="lm")


def shadow_text(im, xy, text, font, fill, anchor="la", off=(0, 6), blur=10, op=170):
    s = Image.new("RGBA", im.size); ImageDraw.Draw(s).text((xy[0] + off[0], xy[1] + off[1]), text, font=font, fill=(0, 0, 0, op), anchor=anchor)
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(blur))); ImageDraw.Draw(im).text(xy, text, font=font, fill=fill, anchor=anchor)


def fit(d, text, font_fn, size, maxw):
    f = font_fn(size)
    while d.textlength(text, font=f) > maxw and size > 10: size -= 2; f = font_fn(size)
    return f


def head(name, club, D, size):
    """A round headshot on a club-coloured disc with a club-coloured ring (FotMob's line-up faces). Initials if no photo."""
    c = D["clubs"][club]; a = tuple(c["a"]); ring = tuple(c.get("line", c["a"]))
    S = size * 2; disc = Image.new("RGBA", (S, S)); dd = ImageDraw.Draw(disc)
    base = tuple(int(v * 0.45) for v in a) if sum(a) < 600 else (70, 72, 80)
    for i in range(S):
        t = i / S; col = tuple(int(base[j] * (1 - t) + 18 * t) for j in range(3)); dd.line([(0, i), (S, i)], fill=col + (255,))
    p = PH + "heads/" + name + ".png"
    if os.path.exists(p):
        h = Image.open(p).convert("RGBA").resize((S, S), Image.LANCZOS); disc.alpha_composite(h)
    else:
        ini = "".join(w[0] for w in name.replace(".", " ").split()[:2]).upper()
        dd.text((S // 2, S // 2), ini, font=F(S // 3, "Black"), fill=WHITE, anchor="mm")
    m = Image.new("L", (S, S)); ImageDraw.Draw(m).ellipse([0, 0, S - 1, S - 1], fill=255)
    out = Image.new("RGBA", (S + 16, S + 16)); out.paste(disc, (8, 8), m)
    od = ImageDraw.Draw(out); od.ellipse([3, 3, S + 12, S + 12], outline=ring + (255,), width=9)
    if c.get("stripes"): od.arc([3, 3, S + 12, S + 12], 200, 340, fill=tuple(c["b"]) + (255,), width=9)
    return out.resize((size + 8, size + 8), Image.LANCZOS)


# ------------------------------------------------------------------ 1 Golden Boot
def golden_boot(H):
    D = load("4-golden-boot")
    im = backdrop(Image.open(PH + "bg_stadium_b.png"), W, H, blur=4, bright=0.8, tint=(40, 110, 190), fy=0.3)
    sq = H == W; top3 = D["rows"][0]; rest = D["rows"][1:]
    if not sq:
        place(im, "cut_haaland_fists.png", 1180, 640, 40, fade_from=840, fade_to=960)
    else:
        place(im, "cut_haaland_fists.png", 900, 690, 40, fade_from=600, fade_to=720)
    # darken the lower body so the number and words read (Football Tracker's bottom gradient)
    g0, g1 = (520, 905) if not sq else (330, 690)
    o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o)
    for yy in range(g0, g1 + 1): od.line([(0, yy), (W, yy)], fill=(6, 8, 12, int(225 * ((yy - g0) / (g1 - g0)) ** 1.3)))
    im.alpha_composite(o); d = ImageDraw.Draw(im)
    # the giant number (Football Tracker): lime, condensed, with a soft shadow
    big = A(400 if not sq else 300); x0 = 56
    nb = (880 if not sq else 668)
    shadow_text(im, (x0, nb), str(top3["v"]), big, LIME, anchor="ls", off=(0, 10), blur=18, op=220)
    nw = d.textlength(str(top3["v"]), font=big) + x0 + 26
    shadow_text(im, (nw, nb), "GOALS", A(118 if not sq else 92), WHITE, anchor="ls", blur=10)
    shadow_text(im, (nw + 2, nb - (122 if not sq else 96)), top3["name"].upper(), A(70 if not sq else 56), LIME, anchor="ls", blur=8)
    # the chasers card
    y0 = 905 if not sq else 690; y1 = H - 40
    glass(im, (40, y0, W - 40, y1))
    d = ImageDraw.Draw(im)
    d.text((76, y0 + 34), D["title"], font=F(30, "Black"), fill=WHITE, anchor="lm")
    d.text((W - 76, y0 + 34), D["label"], font=F(22, "SemiBold"), fill=GREY, anchor="rm")
    d.line([(76, y0 + 66), (W - 76, y0 + 66)], fill=(255, 255, 255, 30), width=2)
    rows = rest; col_w = (W - 80 - 72) // 2; rh = (y1 - y0 - 66 - 48) // 4
    mx = top3["v"]
    for i, r in enumerate(rows):
        cx = 76 + (i // 4) * (col_w + 0); cy = y0 + 66 + 8 + (i % 4) * rh
        pos = 2 + sum(1 for q in rows if q["v"] > r["v"])
        d.text((cx, cy + rh * 0.42), str(pos), font=F(24, "Bold"), fill=GREY, anchor="lm")
        d.text((cx + 36, cy + rh * 0.42), r["name"], font=F(30 if not sq else 27, "Bold"), fill=WHITE, anchor="lm")
        nm_w = d.textlength(r["name"], font=F(30 if not sq else 27, "Bold"))
        d.text((cx + 36 + nm_w + 12, cy + rh * 0.44), r["sub"], font=F(21, "Medium"), fill=GREY, anchor="lm")
        d.text((cx + col_w - 24, cy + rh * 0.42), str(r["v"]), font=A(44 if not sq else 38), fill=WHITE, anchor="rm")
        bw = int((col_w - 100) * r["v"] / mx)
        d.rounded_rectangle([cx + 36, cy + rh * 0.78, cx + 36 + (col_w - 100), cy + rh * 0.78 + 7], 4, fill=(44, 47, 54))
        d.rounded_rectangle([cx + 36, cy + rh * 0.78, cx + 36 + bw, cy + rh * 0.78 + 7], 4, fill=LIME if pos == 2 else (128, 136, 146))
    d.text((W - 76, y1 - 24), D["note"], font=F(20, "Medium"), fill=GREY, anchor="rm")
    brand(im)
    return im


# ------------------------------------------------------------------ 2 Premier League table
def pl_table(H):
    D = load("3-pl-table-mw14"); sq = H == W
    plate = Image.open(PH + "bg_stadium_b.png")
    im = backdrop(plate, W, H, blur=4, bright=0.7, tint=(150, 10, 20), fy=0.3)
    # Cunha, Man United: shoulders up and to the waist, big
    cut = Image.open(REC + "v31/photos/cut_cunha_strike.png").convert("RGBA")
    if not sq:
        place(im, cut, 1500, 600, 40, crop=(0, 0, 1131, 1354), fade_from=520, fade_to=700)
    else:
        place(im, cut, 1250, 640, 30, crop=(0, 0, 1131, 1354), fade_from=380, fade_to=540)
    d = ImageDraw.Draw(im)
    show = [r for r in D["rows"] if r["pos"] <= 3 or r["pos"] >= 17]
    rh = 64 if not sq else 50; head_h = 56 if not sq else 46
    y0 = H - 60 - (head_h + rh * len(show) + (30 if not sq else 22) + 20) - (70 if not sq else 60)
    y1 = H - (130 if not sq else 104)
    glass(im, (40, y0, W - 40, y1)); d = ImageDraw.Draw(im)
    cols = {"#": 104, "Team": 156, "P": 770, "GD": 880, "PTS": 990}
    fh = F(22, "SemiBold"); yy = y0 + head_h // 2 + 8
    for k, x in cols.items(): d.text((x, yy), k, font=fh, fill=GREY, anchor="mm" if k != "Team" else "lm")
    y = y0 + head_h + 8; fr = F(30 if not sq else 26, "SemiBold"); fb = F(30 if not sq else 26, "Black")
    for i, r in enumerate(show):
        if i and r["pos"] - show[i - 1]["pos"] > 1:
            d.text((W // 2, y + (12 if not sq else 8)), "• • •", font=F(22, "Bold"), fill=(110, 115, 125), anchor="mm"); y += (30 if not sq else 22)
        cy = y + rh // 2; hot = r.get("hot")
        if hot:
            o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o)
            od.rounded_rectangle([60, y + 3, W - 60, y + rh - 3], rh // 2, fill=(218, 41, 28, 70), outline=LIME + (255,), width=4)
            im.alpha_composite(o); d = ImageDraw.Draw(im)
        bar = (61, 195, 255) if r["pos"] <= 4 else ((235, 60, 60) if r["pos"] >= 18 else None)
        if bar: d.rounded_rectangle([62 if not hot else 70, cy - rh * 0.28, 68 if not hot else 76, cy + rh * 0.28], 3, fill=bar)
        c = WHITE
        d.text((cols["#"], cy), str(r["pos"]), font=fr, fill=c, anchor="mm")
        d.text((cols["Team"], cy), r["club"], font=fb if hot else fr, fill=c, anchor="lm")
        d.text((cols["P"], cy), str(r["p"]), font=fr, fill=(200, 205, 212), anchor="mm")
        d.text((cols["GD"], cy), r["gd"], font=fr, fill=(200, 205, 212), anchor="mm")
        d.text((cols["PTS"], cy), str(r["pts"]), font=fb, fill=c, anchor="mm")
        y += rh
    # FotMob-style caption under the card
    cap = f"{D['title']} - {D['label']}"
    fy = H - (66 if not sq else 54)
    f = F(38 if not sq else 34, "Black"); tw = d.textlength(D["title"] + " - ", font=f)
    tot = tw + d.textlength(D["label"], font=f); x = (W - tot) / 2
    shadow_text(im, (x, fy), D["title"] + " - ", f, WHITE, anchor="lm", blur=6)
    shadow_text(im, (x + tw, fy), D["label"], f, LIME, anchor="lm", blur=6)
    d = ImageDraw.Draw(im)
    brand(im)
    return im


# ------------------------------------------------------------------ 3 last time Barça played City
def last_time(H, ucl=False):
    D = load("2-barca-city-last-time"); sq = H == W
    LIME_ = (150, 200, 255) if ucl else LIME                                    # the UCL look swaps the green for ice blue
    im = ucl_backdrop(W, H) if ucl else backdrop(Image.open(PH + "bg_stadium_a.png"), W, H, blur=3, bright=0.75, fy=0.25)
    if not sq:
        place(im, "cut_gundogan.png", 1060, 790, 90, fade_from=560, fade_to=700)
        place(im, "cut_messi.png", 1180, 320, 70, fade_from=560, fade_to=720)
    else:
        place(im, "cut_gundogan.png", 800, 800, 60, fade_from=400, fade_to=500)
        place(im, "cut_messi.png", 880, 300, 40, fade_from=400, fade_to=520)
    d = ImageDraw.Draw(im)
    ch = 262 if not sq else 220; gap = 22 if not sq else 14
    y = 640 if not sq else 452
    for m in D["matches"]:
        glass(im, (40, y, W - 40, y + ch), fill=(6, 14, 60) if ucl else CARD, alpha=215 if ucl else 222); d = ImageDraw.Draw(im)
        hs, as_ = m["score"].split("-")
        d.text((W // 2, y + (30 if not sq else 24)), m["when"], font=F(23, "SemiBold"), fill=GREY, anchor="mm")
        sc = A(118 if not sq else 96); cy = y + (112 if not sq else 92)
        win_home = int(hs) > int(as_)
        txt = f"{hs} - {as_}"
        d.text((W // 2, cy), txt, font=sc, fill=WHITE, anchor="mm")
        d.text((W // 2, cy + (70 if not sq else 58)), "Full time", font=F(20, "Medium"), fill=GREY, anchor="mm")
        for side, x in (("home", 220), ("away", W - 220)):
            cl = D["clubs"][m[side]]; won = (side == "home") == win_home
            r = 30 if not sq else 26; cc = tuple(cl["a"])
            d.ellipse([x - r, cy - r - 14, x + r, cy + r - 14], fill=cc)
            if cl.get("stripes"):
                d.pieslice([x - r, cy - r - 14, x + r, cy + r - 14], 90, 270, fill=tuple(cl["b"]))
            d.text((x, cy + r + 8), cl["name"], font=F(28 if not sq else 24, "Black" if won else "Bold"), fill=WHITE if won else (205, 210, 216), anchor="mt")
        # scorers: the starred one in green (the story), the rest grey
        # scorers under the side that scored (FotMob): a side with 0 goals has none, so the last name is the away scorer
        yy = y + ch - (40 if not sq else 34); sc_ = m["scorers"]
        home_s, away_s = (sc_, []) if int(as_) == 0 else (sc_[:-1], sc_[-1:])
        if int(hs) == 0: home_s, away_s = [], sc_
        fsz = 27 if not sq else 23
        for side_list, x, anc in ((home_s, 76, "lm"), (away_s, W - 76, "rm")):
            if not side_list: continue
            parts = [(s.lstrip("*"), s.startswith("*")) for s in side_list]
            txt = ", ".join(p for p, _ in parts); hot = any(h for _, h in parts)
            d.text((x, yy), txt, font=F(fsz, "Black" if hot else "SemiBold"), fill=LIME_ if hot else (215, 220, 226), anchor=anc)

        y += ch + gap
    fy = H - (66 if not sq else 50)
    f = F(40 if not sq else 34, "Black")
    t1 = D["title"] + " "; t2 = D["label"]; tw = d.textlength(t1, font=f); x = (W - tw - d.textlength(t2, font=f)) / 2
    shadow_text(im, (x, fy - (16 if not sq else 12)), t1, f, WHITE, anchor="lm", blur=6)
    shadow_text(im, (x + tw, fy - (16 if not sq else 12)), t2, f, LIME_, anchor="lm", blur=6)
    d = ImageDraw.Draw(im); d.text((W // 2, fy + (30 if not sq else 24)), D["note"], font=F(22, "SemiBold"), fill=GREY, anchor="mm")
    (brand_big(im, icon=80, size=44, y=24) if sq else brand_big(im)) if ucl else brand(im)
    return im


# ------------------------------------------------------------------ 4 + 5 Combined XI
def combined(H, name, heroes):
    D = load(name); sq = H == W
    im = backdrop(Image.open(PH + "bg_stadium_a.png"), W, H, blur=3, bright=0.72, fy=0.2)
    for spec in heroes(sq): place(im, **spec)
    # perspective pitch card (FotMob): narrower at the top
    t = 470 if not sq else 352; b = H - 26
    tw, bw = (330, 520) if not sq else (300, 520)
    shape = [(W // 2 - tw, t), (W // 2 + tw, t), (W // 2 + bw, b), (W // 2 - bw, b)]
    glass(im, (0, 0, 0, 0), shape=shape, alpha=228)
    o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o); L = (255, 255, 255, 26)
    def lerp(y): k = (y - t) / (b - t); return tw + (bw - tw) * k
    for yy in (t + (b - t) * 0.5,):
        od.line([(W // 2 - lerp(yy), yy), (W // 2 + lerp(yy), yy)], fill=L, width=2)
    pb = b - (150 if not sq else 120); pw = lerp(pb) * 0.55
    od.line([(W // 2 - pw, b), (W // 2 - pw * 0.92, pb), (W // 2 + pw * 0.92, pb), (W // 2 + pw, b)], fill=L, width=2)
    yy = t + (b - t) * 0.5; od.ellipse([W // 2 - 90, yy - 36, W // 2 + 90, yy + 36], outline=L, width=2)
    im.alpha_composite(o); d = ImageDraw.Draw(im)
    rows = D["rows"]; n = len(rows)
    hs = 118 if not sq else 92; fs = 26 if not sq else 22
    ys = [t + (70 if not sq else 56) + i * ((b - t - (200 if not sq else 160)) / (n - 1)) for i in range(n)]
    ys[-1] -= 6
    for row, y in zip(rows, ys):
        k = len(row); half = lerp(y + hs / 2) - (70 if k == 4 else 110)
        xs = [W // 2] if k == 1 else [W // 2 - half + 2 * half * j / (k - 1) for j in range(k)]
        for (nm, club), x in zip(row, xs):
            hd = head(nm, club, D, hs); im.alpha_composite(hd, (int(x - hd.width / 2), int(y - hd.height / 2)))
            d = ImageDraw.Draw(im)
            d.text((x, y + hs / 2 + 18), nm, font=F(fs, "Bold"), fill=WHITE, anchor="mm")
    # label box bottom-left (FotMob "Combined / Lineup")
    lx, ly = 34, H - (118 if not sq else 104)
    o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o)
    f1 = F(30 if not sq else 26, "Black"); f2 = F(22 if not sq else 19, "SemiBold")
    w1 = max(d.textlength(D["title"], font=f1), d.textlength(D["label"].capitalize().replace("xi", "XI"), font=f2)) + 44
    od.rounded_rectangle([lx, ly, lx + w1, ly + (84 if not sq else 74)], 14, fill=(12, 13, 16, 235), outline=(255, 255, 255, 40), width=2)
    im.alpha_composite(o); d = ImageDraw.Draw(im)
    d.text((lx + 22, ly + (28 if not sq else 24)), D["title"], font=f1, fill=WHITE, anchor="lm")
    d.text((lx + 22, ly + (62 if not sq else 54)), D["label"].capitalize().replace("xi", "XI"), font=f2, fill=LIME, anchor="lm")
    # club key + the "Out" note, bottom right, small
    note = D["note"]; fn = F(23 if not sq else 20, "SemiBold")
    maxw = W - (lx + w1) - 60
    words = note.split(" "); lines = [""]
    for wd in words:
        tt = (lines[-1] + " " + wd).strip()
        if d.textlength(tt, font=fn) > maxw: lines.append(wd)
        else: lines[-1] = tt
    for i, ln in enumerate(reversed(lines)):
        d.text((W - 40, H - 46 - i * 30), ln, font=fn, fill=(200, 205, 212), anchor="rm")
    brand(im)
    return im


def heroes_barca_city(sq):
    if not sq:
        return [dict(cut="cut_haaland_scream.png", height=620, cx=800, top=130, fade_from=440, fade_to=560),
                dict(cut="cut_raphinha.png", height=640, cx=270, top=90, fade_from=440, fade_to=560)]
    return [dict(cut="cut_haaland_scream.png", height=520, cx=810, top=90, fade_from=320, fade_to=420),
            dict(cut="cut_raphinha.png", height=540, cx=250, top=50, fade_from=320, fade_to=420)]


def heroes_ars_rma(sq):
    if not sq:
        return [dict(cut="cut_odegaard.png", height=640, cx=250, top=110, fade_from=440, fade_to=560),
                dict(cut="cut_bellingham.png", height=560, cx=790, top=110, fade_from=440, fade_to=560, crop=(1640, 0, 3209, 1805))]
    return [dict(cut="cut_odegaard.png", height=540, cx=240, top=60, fade_from=320, fade_to=420),
            dict(cut="cut_bellingham.png", height=470, cx=800, top=60, fade_from=320, fade_to=420, crop=(1640, 0, 3209, 1805))]


# ------------------------------------------------------------------ 5u Combined XI, Champions League look (Harry 7 Dec:
# "let's make it ucl style with the graphics in the background and text")
UCL_NAVY = (4, 10, 48); UCL_BLUE = (18, 44, 150); UCL_CYAN = (0, 210, 255)
def M(n, w="Bold"):
    return ImageFont.truetype(REC + f"fonts/Montserrat-{w}.ttf", n)


def spaced(d, xy, text, font, fill, track, anchor="l"):
    """Wide-tracked capitals, as the competition's own graphics write them."""
    widths = [d.textlength(ch, font=font) for ch in text]; tw = sum(widths) + track * (len(text) - 1)
    x = xy[0] - (tw / 2 if anchor == "m" else tw if anchor == "r" else 0)
    for ch, w in zip(text, widths):
        d.text((x, xy[1]), ch, font=font, fill=fill, anchor="lm"); x += w + track
    return tw


def star(d, cx, cy, r, fill, rot=-90):
    import math
    pts = []
    for k in range(10):
        a = math.radians(rot + 36 * k); rr = r if k % 2 == 0 else r * 0.5
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=fill)


def starball():
    """The starball alone (the logo file also carries the wordmark under it, rows 268 and down)."""
    lg = Image.open(REC + "v35/ucl_logo.png").convert("RGBA").crop((0, 0, 500, 268)); return lg.crop(lg.getbbox())


def ucl_backdrop(w, h):
    """Harry 7 Dec: "use the champions league colours/graphics stars". The competition's navy into near-black with a
    royal-blue glow, the starball big and crisp in silver-white (cropped off the edges, as the broadcast graphics do),
    large white stars (some solid, some outlined) round the edges, and a sprinkle of small ones."""
    import numpy as np, random
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w * 0.5) / (w * 0.8)) ** 2 + ((yy - h * 0.32) / (h * 0.62)) ** 2)
    u = np.clip(r, 0, 1)[..., None] ** 1.2
    top = np.array((26, 46, 170), np.float32); bot = np.array((2, 4, 30), np.float32)
    col = top * (1 - u) + bot * u
    im = Image.fromarray(col.clip(0, 255).astype("uint8"), "RGB").convert("RGBA")
    logo = starball()
    def ball(size, cx, cy, op):
        lg = logo.resize((size, int(logo.height * size / logo.width)), Image.LANCZOS)
        a = lg.getchannel("A").point(lambda v: v * op // 255)
        sil = Image.new("RGBA", lg.size); sd = ImageDraw.Draw(sil)            # silver: white at the top to cool grey below
        for y in range(lg.height):
            k = y / lg.height; c = (int(255 - 70 * k), int(255 - 60 * k), int(255 - 35 * k)); sd.line([(0, y), (lg.width, y)], fill=c + (255,))
        sil.putalpha(a); im.alpha_composite(sil, (int(cx - lg.width / 2), int(cy - lg.height / 2)))
    ball(int(w * 1.05), int(w * 0.86), int(h * 0.20), 95)                      # big, top right, cropped
    ball(int(w * 0.75), int(w * 0.02), int(h * 0.86), 70)                      # smaller, bottom left, cropped
    o = Image.new("RGBA", (w, h)); od = ImageDraw.Draw(o)
    for x0, wd, al in ((-260, 180, 34), (300, 90, 24), (760, 220, 30)):
        od.polygon([(x0, h), (x0 + wd, h), (x0 + wd + 560, 0), (x0 + 560, 0)], fill=(110, 160, 255, al))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(40)))
    # big edge stars, the starball's own shape (five points, fat centre)
    o = Image.new("RGBA", (w, h)); od = ImageDraw.Draw(o)
    for x, y, rr, solid, rot in ((60, 410, 64, True, -80), (1030, 540, 78, True, -95), (45, 770, 40, True, -70),
                                 (1045, 900, 50, True, -100), (995, 170, 38, True, -88), (120, 240, 28, True, -92)):
        if y > h - 80: continue
        if solid: star(od, x, y, rr, (255, 255, 255, 210), rot=rot)
        else:
            star(od, x, y, rr, (255, 255, 255, 200), rot=rot); star(od, x, y, rr - 7, (0, 0, 0, 0), rot=rot)
    g = o.filter(ImageFilter.GaussianBlur(10)); im.alpha_composite(g); im.alpha_composite(o)
    o = Image.new("RGBA", (w, h)); od = ImageDraw.Draw(o); rng = random.Random(9)
    for _ in range(120):
        x, y = rng.uniform(0, w), rng.uniform(0, h); rr = rng.choice((3, 4, 5, 6, 8)); al = rng.randint(70, 200)
        if x < 520 and y < 130: continue                                        # keep the title clear
        star(od, x, y, rr, (235, 242, 255, al), rot=rng.uniform(0, 72))
    im.alpha_composite(o)
    return grain(vignette(im, 120), 5).convert("RGBA")


ICON_CROP = (0, 0, 512, 512)   # Harry 8 Dec: the whole icon, with the advertising boards and grass (was (150, 60, 470, 380))
WORD_GOLD = False  # Harry 8 Dec picked D, the cream wordmark (True = the gold one)
# the gold wordmark's colours: top-to-bottom gradient, rim, drop, glow (logo_options.py tries others)
GOLD = dict(stops=[(0.0, (255, 246, 170)), (0.42, (255, 205, 40)), (0.58, (255, 176, 0)), (1.0, (214, 100, 0))],
            rim=(150, 70, 0), drop=(60, 22, 0), glow=(255, 170, 0, 120), edge=(255, 196, 40, 230))


def brand_big(im, x1=1046, y=30, icon=104, cx=None, size=58):
    """Harry 8 Dec: "make the knowitball logo more prominent". The real brand: the ball-in-the-net icon
    (public/brand/knowitball-icon.png) in a rounded square, and the cream italic wordmark with its dark drop."""
    ic = Image.open("/home/user/Tierlist/public/brand/knowitball-icon.png").convert("RGBA").crop(ICON_CROP).resize((icon, icon), Image.LANCZOS)
    m = Image.new("L", (icon, icon)); ImageDraw.Draw(m).rounded_rectangle([0, 0, icon - 1, icon - 1], max(8, icon * 22 // 104), fill=255); ic.putalpha(m)
    f = ImageFont.truetype(REC + "fonts/Poppins-ExtraBold.ttf", size); t = "KNOWITBALL"
    d = ImageDraw.Draw(im); tw = int(d.textlength(t, font=f)) + 30; th = max(90, int(size * 1.55)); k = size / 58; r = max(8, icon * 22 // 104)
    word = Image.new("RGBA", (tw + 20, th + 20)); wd = ImageDraw.Draw(word)
    if WORD_GOLD:   # Harry 8 Dec: "too grey ... more like the golden ball" then "still more colour": rich metallic gold
        wd.text((14, 10 + 7), t, font=f, fill=GOLD["drop"] + (255,), stroke_width=max(2, size // 14), stroke_fill=GOLD["drop"] + (255,))
        tm = Image.new("L", word.size); ImageDraw.Draw(tm).text((10, 10), t, font=f, fill=255, stroke_width=max(2, size // 18), stroke_fill=255)
        rim = Image.new("RGBA", word.size, GOLD["rim"] + (255,)); word.paste(rim, (0, 0), tm)
        tm = Image.new("L", word.size); ImageDraw.Draw(tm).text((10, 10), t, font=f, fill=255)
        bb = tm.getbbox() or (0, 0, word.size[0], word.size[1]); gr = Image.new("RGBA", word.size); gd = ImageDraw.Draw(gr)
        stops = GOLD["stops"]
        for yy in range(word.size[1]):
            k = min(1, max(0, (yy - bb[1]) / max(1, bb[3] - bb[1])))
            for (k0, c0), (k1, c1) in zip(stops, stops[1:]):
                if k0 <= k <= k1:
                    u = (k - k0) / (k1 - k0); col = tuple(int(a + (b - a) * u) for a, b in zip(c0, c1)); break
            gd.line([(0, yy), (word.size[0], yy)], fill=col + (255,))
        word.paste(gr, (0, 0), tm)
        hl = Image.new("L", word.size); ImageDraw.Draw(hl).rectangle([0, bb[1] + (bb[3] - bb[1]) * 0.30, word.size[0], bb[1] + (bb[3] - bb[1]) * 0.36], fill=110)
        word.paste(Image.new("RGBA", word.size, (255, 255, 230, 255)), (0, 0), ImageChops.multiply(hl, tm))
    else:
        wd.text((10 + round(4 * k), 10 + round(6 * k)), t, font=f, fill=(10, 40, 28, 255)); wd.text((10, 10), t, font=f, fill=(244, 236, 206, 255))
    word = word.transform(word.size, Image.AFFINE, (1, 0.18, -10, 0, 1, 0), resample=Image.BICUBIC)   # italic lean, as the logo
    x0 = x1 - word.width - icon - 14 if cx is None else int(cx - (word.width + icon + round(6 * k)) / 2)
    sh = Image.new("RGBA", im.size); sd = Image.new("RGBA", (icon, icon), (0, 0, 20, 200)); sd.putalpha(m.point(lambda v: v * 200 // 255))
    sh.alpha_composite(sd, (x0 + round(4 * k), y + round(10 * k))); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10 * k)))
    im.alpha_composite(ic, (x0, y))
    o = Image.new("RGBA", im.size); ImageDraw.Draw(o).rounded_rectangle([x0, y, x0 + icon - 1, y + icon - 1], r, outline=GOLD["edge"] if WORD_GOLD else (255, 255, 255, 150), width=4 if WORD_GOLD else max(3, round(3 * k))); im.alpha_composite(o)
    if WORD_GOLD:   # a warm glow behind the wordmark so it lifts off dark grounds
        gl = Image.new("RGBA", im.size); gm = word.getchannel("A").filter(ImageFilter.MaxFilter(9))
        gl.paste(Image.new("RGBA", word.size, GOLD["glow"]), (x0 + icon + round(6 * k), y + (icon - word.height) // 2 + round(4 * k)), gm); im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(14)))
    im.alpha_composite(word, (x0 + icon + round(6 * k), y + (icon - word.height) // 2 + round(4 * k)))


def combined_ucl(H, name, heroes):
    D = load(name); sq = H == W
    im = ucl_backdrop(W, H)
    for spec in heroes(sq): place(im, **spec)
    t = 470 if not sq else 352; b = H - 26
    tw, bw = (330, 520) if not sq else (300, 520)
    shape = [(W // 2 - tw, t), (W // 2 + tw, t), (W // 2 + bw, b), (W // 2 - bw, b)]
    glass(im, (0, 0, 0, 0), shape=shape, alpha=242, fill=(3, 7, 34))          # Harry 8 Dec: more contrast -> a near-solid dark pitch
    o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o); L = (120, 200, 255, 95)
    def lerp(y): k = (y - t) / (b - t); return tw + (bw - tw) * k
    od.line(shape + [shape[0]], fill=(0, 210, 255, 200), width=4)
    yy = t + (b - t) * 0.5; od.line([(W // 2 - lerp(yy), yy), (W // 2 + lerp(yy), yy)], fill=L, width=2)
    pb = b - (150 if not sq else 120); pw = lerp(pb) * 0.55
    od.line([(W // 2 - pw, b), (W // 2 - pw * 0.92, pb), (W // 2 + pw * 0.92, pb), (W // 2 + pw, b)], fill=L, width=2)
    od.ellipse([W // 2 - 90, yy - 36, W // 2 + 90, yy + 36], outline=L, width=2)
    im.alpha_composite(o)
    # a faint starball on the centre circle
    logo = starball()
    lg = logo.resize((150, int(logo.height * 150 / logo.width)), Image.LANCZOS); lg.putalpha(lg.getchannel("A").point(lambda v: v * 60 // 255))
    im.alpha_composite(lg, (W // 2 - 75, int(yy - lg.height / 2)))
    d = ImageDraw.Draw(im)
    rows = D["rows"]; n = len(rows); hs = 118 if not sq else 92; fs = 24 if not sq else 20
    ys = [t + (70 if not sq else 56) + i * ((b - t - (200 if not sq else 160)) / (n - 1)) for i in range(n)]; ys[-1] -= 6
    for row, y in zip(rows, ys):
        k = len(row); half = lerp(y + hs / 2) - (70 if k == 4 else 110)
        xs = [W // 2] if k == 1 else [W // 2 - half + 2 * half * j / (k - 1) for j in range(k)]
        for (nm, club), x in zip(row, xs):
            # a glow in the club's colour behind each face, so the faces lift off the pitch
            cc = tuple(D["clubs"][club]["a"]); gl = Image.new("RGBA", im.size)
            ImageDraw.Draw(gl).ellipse([x - hs * 0.72, y - hs * 0.72, x + hs * 0.72, y + hs * 0.72], fill=cc + (150,))
            im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(18)))
            hd = head(nm, club, D, hs); im.alpha_composite(hd, (int(x - hd.width / 2), int(y - hd.height / 2)))
            ow = Image.new("RGBA", im.size); r0 = hd.width / 2 + 3
            ImageDraw.Draw(ow).ellipse([x - r0, y - r0, x + r0, y + r0], outline=(255, 255, 255, 255), width=3); im.alpha_composite(ow)
            # the name on a solid white plate in dark navy: the strongest contrast on a dark pitch
            f = M(fs + 2, "ExtraBold"); d = ImageDraw.Draw(im); txt = nm.upper()
            tw_ = sum(d.textlength(ch, font=f) for ch in txt) + 1 * (len(txt) - 1); py = y + hs / 2 + 26; ph = fs + 18
            pl = Image.new("RGBA", im.size); ImageDraw.Draw(pl).rounded_rectangle([x - tw_ / 2 - 14, py - ph / 2, x + tw_ / 2 + 14, py + ph / 2], ph // 2, fill=(255, 255, 255, 255))
            sh = pl.copy(); sh.putalpha(pl.getchannel("A").point(lambda v: v * 120 // 255))
            im.alpha_composite(Image.merge("RGBA", (*Image.new("RGB", im.size, (0, 0, 0)).split(), sh.getchannel("A"))).filter(ImageFilter.GaussianBlur(6)), (0, 4))
            im.alpha_composite(pl); d = ImageDraw.Draw(im); spaced(d, (x, py + 1), txt, f, (4, 10, 48), 1, anchor="m")
    # title block top-left: starball + competition line + COMBINED XI + the tie
    lx, ly = 40, 40; d = ImageDraw.Draw(im)
    lg = logo.resize((64, int(logo.height * 64 / logo.width)), Image.LANCZOS)
    wl = Image.new("RGBA", lg.size, WHITE + (0,)); wl.putalpha(lg.getchannel("A")); im.alpha_composite(wl, (lx, ly))
    d = ImageDraw.Draw(im)
    spaced(d, (lx + 80, ly + 18), "CHAMPIONS LEAGUE", M(20, "SemiBold"), (190, 215, 255), 5)
    spaced(d, (lx + 80, ly + 50), "COMBINED XI", M(30, "ExtraBold"), WHITE, 3)
    # the tie, bottom-left, on a navy tag with a cyan edge
    ty = H - (104 if not sq else 92); f1 = M(22 if not sq else 20, "ExtraBold"); title = D["title"]
    tw1 = sum(d.textlength(c, font=f1) for c in title) + 1.5 * (len(title) - 1) + 40
    o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o)
    od.rounded_rectangle([34, ty, 34 + tw1, ty + 54], 27, fill=(4, 10, 48, 235), outline=UCL_CYAN + (200,), width=3)
    im.alpha_composite(o); d = ImageDraw.Draw(im); spaced(d, (54, ty + 28), title, f1, WHITE, 1.5)
    note = D["note"]; fn = M(19 if not sq else 17, "SemiBold"); maxw = W - 40 - (650 if not sq else 700)
    lines = []
    for part in note.split(" · "):                                               # break at the dots first, never mid-phrase
        cur = ""
        for wd in part.split(" "):
            tt = (cur + " " + wd).strip()
            if d.textlength(tt, font=fn) > maxw and cur: lines.append(cur); cur = wd
            else: cur = tt
        lines.append(cur)
    for i, ln in enumerate(reversed(lines)):
        d.text((W - 40, H - 46 - i * 28), ln, font=fn, fill=(255, 255, 255), anchor="rm")
    brand_big(im)
    return im



def heroes_ars_rma_ucl(sq):
    """As heroes_ars_rma, but on the square the two sit lower so the title block top-left stays clear of Odegaard."""
    if not sq: return heroes_ars_rma(sq)
    return [dict(cut="cut_odegaard.png", height=500, cx=270, top=110, fade_from=320, fade_to=420),
            dict(cut="cut_bellingham.png", height=450, cx=800, top=80, fade_from=320, fade_to=420, crop=(1640, 0, 3209, 1805))]


POSTS = {
    1: ("golden-boot", golden_boot),
    2: ("pl-table-mw14", pl_table),
    3: ("barca-city-last-time", last_time),
    4: ("barca-city-combined-xi", lambda H: combined(H, "1-barca-city-combined-xi", heroes_barca_city)),
    5: ("arsenal-madrid-combined-xi", lambda H: combined(H, "5-arsenal-madrid-combined-xi", heroes_ars_rma)),
    33: ("barca-city-last-time-ucl", lambda H: last_time(H, ucl=True)),
    44: ("barca-city-combined-xi-ucl", lambda H: combined_ucl(H, "1-barca-city-combined-xi", heroes_barca_city)),
    55: ("arsenal-madrid-combined-xi-ucl", lambda H: combined_ucl(H, "5-arsenal-madrid-combined-xi", heroes_ars_rma_ucl)),
}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    which = [int(a) for a in sys.argv[1:]] or sorted(POSTS)
    for n in which:
        nm, fn = POSTS[n]
        for H, tag in ((1350, "4x5"), (1080, "1x1")):
            p = f"{OUT}{n}-{nm}-{tag}.png"; fn(H).convert("RGB").save(p, optimize=True); print(p)
