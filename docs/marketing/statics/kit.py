"""Knowitball photo-post statics (Facebook 4:5, 1080x1350). One look for all: dark green, Poppins, green label box,
KNOWITBALL bottom right. Each static is one JSON input in inputs/ (the facts, its caption and when to post it).
python3 kit.py inputs/<name>.json [outdir]   or   python3 kit.py all [outdir]"""
import sys, os, json, glob
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FONTS = "/home/user/Tierlist/.recordings/fonts/"
OUT = "/home/user/Tierlist/.recordings/statics"
W, H = 1080, 1350; GREEN = (61, 220, 132); WHITE = (255, 255, 255); DARK = (12, 14, 16); RED = (235, 50, 60); YEL = (255, 214, 0)
def P(n, w="ExtraBold"): return ImageFont.truetype(FONTS + f"Poppins-{w}.ttf", n)
def bg():
    im = Image.new("RGBA", (W, H), (10, 26, 16, 255))
    g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([-200, 200, W + 200, H + 300], fill=110)
    return Image.composite(Image.new("RGBA", (W, H), (24, 70, 40, 255)), im, g.filter(ImageFilter.GaussianBlur(160)))
def header(im, t1, t2, y=70):
    d = ImageDraw.Draw(im); f = P(96)
    while d.textlength(t1, font=f) > W - 120: f = P(f.size - 4)
    d.text((W // 2, y), t1, font=f, fill=WHITE, anchor="mt"); b = d.textbbox((W // 2, y), t1, font=f, anchor="mt")
    if t2:
        f2 = P(54); yy = b[3] + 34; bb = d.textbbox((W // 2, yy), t2, font=f2, anchor="mt")
        d.rectangle([bb[0] - 26, bb[1] - 14, bb[2] + 26, bb[3] + 16], fill=GREEN); d.text((W // 2, yy), t2, font=f2, fill=DARK, anchor="mt")
        return bb[3] + 16
    return b[3]
def footer(im, note=""):
    d = ImageDraw.Draw(im); d.text((W - 70, H - 64), "KNOWITBALL", font=P(32), fill=GREEN, anchor="rm")
    if note: d.text((70, H - 64), note, font=P(24, "Bold"), fill=(190, 200, 192), anchor="lm")
def shirt(c, s=118):
    S = Image.new("RGBA", (s, s)); d = ImageDraw.Draw(S); k = s / 100
    poly = [(x * k, y * k) for x, y in [(30, 8), (42, 4), (50, 10), (58, 4), (70, 8), (96, 26), (84, 44), (74, 38), (74, 96), (26, 96), (26, 38), (16, 44), (4, 26)]]
    m = Image.new("L", (s, s)); ImageDraw.Draw(m).polygon(poly, fill=255)
    body = Image.new("RGBA", (s, s), tuple(c["a"]) + (255,)); bd = ImageDraw.Draw(body)
    if c.get("stripes"):
        for i in range(0, s, int(20 * k)): bd.rectangle([i + int(10 * k), 0, i + int(20 * k) - 1, s], fill=tuple(c["b"]) + (255,))
    if c.get("sleeves"):
        bd.polygon([(0, 0), (30 * k, 0), (26 * k, 44 * k), (0, 44 * k)], fill=tuple(c["b"]) + (255,)); bd.polygon([(70 * k, 0), (s, 0), (s, 44 * k), (74 * k, 44 * k)], fill=tuple(c["b"]) + (255,))
    S.paste(body, (0, 0), m); d.polygon(poly, outline=tuple(c.get("line", WHITE)), width=max(3, int(3 * k)))
    sh = Image.new("RGBA", (s + 20, s + 20)); sh.paste((0, 0, 0, 255), (10, 14), m.point(lambda v: v // 2))
    sh = sh.filter(ImageFilter.GaussianBlur(6)); sh.alpha_composite(S, (10, 6)); return sh
def pill(d, xy, text, f, fg=DARK, bgc=WHITE, anchor="mt", r=10):
    tb = d.textbbox(xy, text, font=f, anchor=anchor); d.rounded_rectangle([tb[0] - 14, tb[1] - 8, tb[2] + 14, tb[3] + 10], r, fill=bgc); d.text(xy, text, font=f, fill=fg, anchor=anchor)

# ------------------------------------------------------------------ templates
def combined_xi(im, D):
    d = ImageDraw.Draw(im); top = header(im, D["title"], D.get("label", "COMBINED XI")) + 40
    x0, y0, x1, y1 = 70, top, W - 70, H - 150
    for i, y in enumerate(range(y0, y1, 64)): d.rectangle([x0, y, x1, min(y + 64, y1)], fill=(24, 92, 48) if i % 2 else (28, 104, 54))
    L = (255, 255, 255, 90); o = Image.new("RGBA", (W, H)); e = ImageDraw.Draw(o); cx = W // 2
    e.rectangle([x0, y0, x1, y1], outline=L, width=4); e.rectangle([cx - 230, y1 - 190, cx + 230, y1], outline=L, width=4); e.rectangle([cx - 110, y1 - 70, cx + 110, y1], outline=L, width=4)
    im.alpha_composite(o)
    rows = D["rows"]; n = len(rows); ys = [y0 + 90 + i * (y1 - y0 - 200) / (n - 1) for i in range(n)]
    for row, y in zip(rows, ys):
        k = len(row); xs = [x0 + 40 + (x1 - x0 - 80) * (j + 0.5) / k for j in range(k)]
        for (name, club), x in zip(row, xs):
            sh = shirt(D["clubs"][club], 112); im.alpha_composite(sh, (int(x - sh.width / 2), int(y - sh.height / 2)))
            pill(d, (x, y + 70), name, P(32 if k < 4 else 30))
    y = H - 104; x = 90
    for c in D["clubs"].values():
        sh = shirt(c, 46); im.alpha_composite(sh, (x, y - 14)); d.text((x + 70, y + 10), c["name"], font=P(28, "Bold"), fill=WHITE, anchor="lm"); x += 300
    d.text((W - 80, y + 10), "KNOWITBALL", font=P(30), fill=GREEN, anchor="rm")
    if D.get("note"): d.text((W // 2, H - 22), D["note"], font=P(24, "Bold"), fill=(200, 205, 200), anchor="mb")

def last_meeting(im, D):
    d = ImageDraw.Draw(im); y = header(im, D["title"], D.get("label")) + 50
    for m in D["matches"]:
        h = 400; d.rounded_rectangle([60, y, W - 60, y + h], 28, fill=(8, 16, 12)); d.rounded_rectangle([60, y, W - 60, y + h], 28, outline=(255, 255, 255, 40), width=2)
        d.text((W // 2, y + 30), m["when"], font=P(30, "Bold"), fill=(180, 190, 184), anchor="mt")
        for side, x in (("home", 250), ("away", W - 250)):
            sh = shirt(D["clubs"][m[side]], 110); im.alpha_composite(sh, (x - sh.width // 2, y + 80)); d.text((x, y + 210), D["clubs"][m[side]]["name"], font=P(34), fill=WHITE, anchor="mt")
        d.text((W // 2, y + 150), m["score"], font=P(150), fill=WHITE, anchor="mt")
        yy = y + 290
        for ln in m["scorers"]:
            hot = ln.startswith("*"); ln = ln.lstrip("*"); f = P(30, "Bold")
            if hot: pill(d, (W // 2, yy), ln, P(32), DARK, YEL)
            else: d.text((W // 2, yy), ln, font=f, fill=(225, 230, 226), anchor="mt")
            yy += 50
        y += h + 40
    footer(im, D.get("note", ""))

def table(im, D):
    d = ImageDraw.Draw(im); y = header(im, D["title"], D.get("label")) + 20
    cols = [("#", 110, "mm"), ("", 170, "lm"), ("P", 760, "mm"), ("GD", 860, "mm"), ("PTS", 970, "mm")]
    for name, x, a in cols: d.text((x, y + 20), name, font=P(26, "Bold"), fill=(170, 180, 174), anchor=a)
    y += 50; rh = min(78, (H - 190 - y) // len(D["rows"]))
    for i, r in enumerate(D["rows"]):
        hot = r.get("hot"); fill = YEL if hot else ((22, 52, 32) if i % 2 else (16, 40, 25))
        d.rounded_rectangle([70, y, W - 70, y + rh - 8], 12, fill=fill); c = DARK if hot else WHITE; cy = y + (rh - 8) // 2
        f = P(int(rh * 0.5)); d.text((110, cy), str(r["pos"]), font=f, fill=c, anchor="mm"); d.text((170, cy), r["club"], font=f, fill=c, anchor="lm")
        fs = P(int(rh * 0.44), "Bold"); d.text((760, cy), str(r["p"]), font=fs, fill=c, anchor="mm"); d.text((860, cy), r["gd"], font=fs, fill=c, anchor="mm")
        d.text((970, cy), str(r["pts"]), font=f, fill=c, anchor="mm"); y += rh
    if D.get("story"): pill(d, (W // 2, y + 24), D["story"], P(34), DARK, GREEN, r=8)
    footer(im, D.get("note", ""))

def big_number(im, D):
    d = ImageDraw.Draw(im); top = header(im, D["title"], D.get("label"))
    f = P(560); n = D["number"]
    while d.textlength(n, font=f) > W - 120: f = P(f.size - 10)
    cy = (top + H - 260) // 2 + 20
    d.text((W // 2 + 10, cy + 12), n, font=f, fill=(0, 0, 0), anchor="mm"); d.text((W // 2, cy), n, font=f, fill=GREEN, anchor="mm")
    y = cy + f.size // 2 + 10; pill(d, (W // 2, y), D["unit"], P(60), DARK, WHITE)
    yy = y + 130
    for ln in D.get("lines", []): d.text((W // 2, yy), ln, font=P(34, "Bold"), fill=(225, 230, 226), anchor="mt"); yy += 52
    footer(im, D.get("note", ""))

def bars(im, D):
    d = ImageDraw.Draw(im); y = header(im, D["title"], D.get("label")) + 50
    rows = D["rows"]; mx = max(r["v"] for r in rows); rh = min(110, (H - 180 - y) // len(rows))
    for i, r in enumerate(rows):
        hot = r.get("hot"); bw = int((W - 480) * r["v"] / mx)
        d.text((80, y + rh // 2 - 18), r["name"], font=P(34), fill=WHITE, anchor="lm"); d.text((80, y + rh // 2 + 20), r.get("sub", ""), font=P(24, "Bold"), fill=(170, 180, 174), anchor="lm")
        d.rounded_rectangle([380, y + 14, 380 + bw, y + rh - 14], 12, fill=GREEN if hot else (90, 120, 100))
        d.text((380 + bw + 20, y + rh // 2), str(r["v"]), font=P(54 if hot else 44), fill=GREEN if hot else WHITE, anchor="lm"); y += rh
    footer(im, D.get("note", ""))

T = dict(combined_xi=combined_xi, last_meeting=last_meeting, table=table, big_number=big_number, bars=bars)
def make(path, outdir=OUT):
    D = json.load(open(path)); im = bg(); T[D["template"]](im, D)
    os.makedirs(outdir, exist_ok=True); out = f"{outdir}/{os.path.splitext(os.path.basename(path))[0]}.png"; im.convert("RGB").save(out); print(out); return out
if __name__ == "__main__":
    a = sys.argv; od = a[2] if len(a) > 2 else OUT
    for p in (sorted(glob.glob(HERE + "/inputs/*.json")) if a[1] == "all" else [a[1]]): make(p, od)
