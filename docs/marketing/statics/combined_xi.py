"""Combined XI static (Facebook 4:5, 1080x1350), FotMob's best photo-post type (research 7 Dec 2026).
Club shirts drawn in club colours (no crests, no photos). python3 combined_xi.py <out.png>"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter
F = "/home/user/Tierlist/.recordings/fonts/"
def P(n, w="ExtraBold"): from PIL import ImageFont; return ImageFont.truetype(F + f"Poppins-{w}.ttf", n)
W, H = 1080, 1350
GREEN = (61, 220, 132)
CLUBS = {"BAR": dict(a=(165, 0, 68), b=(0, 77, 152), stripes=True, name="BARÇA"),
         "MCI": dict(a=(108, 171, 221), b=(108, 171, 221), stripes=False, name="MAN CITY")}
# 4-3-3; my pick from the 7 Dec team news (Yamal, Pedri, De Jong out). Rows top (attack) to bottom (keeper).
XI = [[("Raphinha", "BAR"), ("Haaland", "MCI"), ("Semenyo", "MCI")],
      [("Gavi", "BAR"), ("Rodri", "BAR"), ("E. Fernández", "MCI")],
      [("Gvardiol", "MCI"), ("Cubarsí", "BAR"), ("Rúben Dias", "MCI"), ("Koundé", "BAR")],
      [("Donnarumma", "MCI")]]
def pitch():
    im = Image.new("RGB", (W, H), (14, 40, 24)); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = 70, 300, W - 70, H - 120
    for i, y in enumerate(range(y0, y1, 64)): d.rectangle([x0, y, x1, min(y + 64, y1)], fill=(24, 92, 48) if i % 2 else (28, 104, 54))
    L = (255, 255, 255, 90); o = Image.new("RGBA", (W, H)); e = ImageDraw.Draw(o)
    e.rectangle([x0, y0, x1, y1], outline=L, width=4); cx = W // 2
    e.line([(x0, y0 + 10), (x1, y0 + 10)], fill=(0, 0, 0, 0))
    e.ellipse([cx - 110, y0 - 110, cx + 110, y0 + 110], outline=L, width=4)
    e.rectangle([cx - 230, y1 - 190, cx + 230, y1], outline=L, width=4); e.rectangle([cx - 110, y1 - 70, cx + 110, y1], outline=L, width=4)
    im = im.convert("RGBA"); im.alpha_composite(o)
    v = Image.new("L", (W, H), 0); ImageDraw.Draw(v).rectangle([0, 0, W, H], outline=200, width=120)
    return Image.composite(Image.new("RGBA", (W, H), (8, 12, 10, 255)), im, v.filter(ImageFilter.GaussianBlur(90)))
def shirt(c, s=118):
    S = Image.new("RGBA", (s, s)); d = ImageDraw.Draw(S); k = s / 100
    poly = [(30, 8), (42, 4), (50, 10), (58, 4), (70, 8), (96, 26), (84, 44), (74, 38), (74, 96), (26, 96), (26, 38), (16, 44), (4, 26)]
    poly = [(x * k, y * k) for x, y in poly]
    m = Image.new("L", (s, s)); ImageDraw.Draw(m).polygon(poly, fill=255)
    body = Image.new("RGBA", (s, s), c["a"] + (255,))
    if c["stripes"]:
        bd = ImageDraw.Draw(body)
        for i in range(0, s, int(20 * k)): bd.rectangle([i + int(10 * k), 0, i + int(20 * k) - 1, s], fill=c["b"] + (255,))
    S.paste(body, (0, 0), m)
    d.polygon(poly, outline=(255, 255, 255), width=max(3, int(3 * k)))
    sh = Image.new("RGBA", (s + 20, s + 20)); a = m.point(lambda v: v // 2); sh.paste((0, 0, 0, 255), (10, 14), a)
    sh = sh.filter(ImageFilter.GaussianBlur(6)); sh.alpha_composite(S, (10, 6)); return sh
def main(out):
    im = pitch(); d = ImageDraw.Draw(im)
    # header
    t1, t2 = "BARÇA × CITY", "COMBINED XI"
    f1 = P(96); f2 = P(54)
    d.text((W // 2, 70), t1, font=f1, fill=(255, 255, 255), anchor="mt")
    bb = d.textbbox((W // 2, 190), t2, font=f2, anchor="mt"); d.rectangle([bb[0] - 26, bb[1] - 14, bb[2] + 26, bb[3] + 16], fill=GREEN)
    d.text((W // 2, 190), t2, font=f2, fill=(10, 12, 16), anchor="mt")
    rows = [400, 640, 870, 1080]
    for row, y in zip(XI, rows):
        n = len(row); xs = [W * (i + 1) / (n + 1) for i in range(n)]
        if n == 4: xs = [180, 413, 667, 900]
        for (name, club), x in zip(row, xs):
            sh = shirt(CLUBS[club]); im.alpha_composite(sh, (int(x - sh.width / 2), int(y - sh.height / 2)))
            f = P(34); tb = d.textbbox((x, y + 74), name, font=f, anchor="mt")
            d.rounded_rectangle([tb[0] - 14, tb[1] - 8, tb[2] + 14, tb[3] + 10], 10, fill=(255, 255, 255))
            d.text((x, y + 74), name, font=f, fill=(12, 14, 16), anchor="mt")
    # key + who's out
    fk = P(28, "Bold"); y = H - 104; x = 90
    for c in ("BAR", "MCI"):
        sh = shirt(CLUBS[c], 46); im.alpha_composite(sh, (x, y - 14)); d.text((x + 70, y + 10), CLUBS[c]["name"], font=fk, fill=(255, 255, 255), anchor="lm"); x += 280
    d.text((W - 80, y + 10), "KNOWITBALL", font=P(30), fill=GREEN, anchor="rm")
    d.text((W // 2, H - 22), "Out for Barça: Lamine Yamal, Pedri, Frenkie de Jong", font=P(24, "Bold"), fill=(200, 205, 200), anchor="mb")
    im.convert("RGB").save(out); print(out)
if __name__ == "__main__": main(sys.argv[1])
