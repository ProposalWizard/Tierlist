"""v33 breaking static: Saudi group exploring a Man United bid. 4:5 (Facebook) and 1:1 (YouTube post).
python3 static.py -> .recordings/news-utd/static_4x5.png, static_1x1.png"""
from PIL import Image, ImageDraw, ImageFont
R = "/home/user/Tierlist/.recordings/news-utd"; PH = "/home/user/Tierlist/.recordings/news-utd/hf/h0.png"; FT = "/home/user/Tierlist/.recordings/fonts/"
GREEN, YEL, RED, WHITE, DARK, SAUDI = (61, 220, 132), (255, 214, 0), (225, 30, 45), (255, 255, 255), (12, 14, 16), (0, 108, 53)
def P(n, w="ExtraBold"): return ImageFont.truetype(FT + f"Poppins-{w}.ttf", n)
def make(W, H, out):
    im = Image.open(PH).convert("RGB"); s = max(W / im.width, H / im.height); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    x0 = (im.width - W) // 2; im = im.crop((x0, 0, x0 + W, H)).convert("RGBA")
    g = Image.new("L", (1, H)); g.putdata([int(70 + 175 * max(0, (y / H - 0.25) / 0.75) ** 0.9) for y in range(H)]); g = g.resize((W, H))
    im.alpha_composite(Image.composite(Image.new("RGBA", (W, H), (0, 0, 0, 255)), Image.new("RGBA", (W, H), (0, 0, 0, 0)), g))
    d = ImageDraw.Draw(im); m = int(W * 0.06)
    def box(xy, t, f, fg, bg, pad=(22, 12)):
        b = d.textbbox(xy, t, font=f); d.rectangle([b[0] - pad[0], b[1] - pad[1], b[2] + pad[0], b[3] + pad[1]], fill=bg); d.text(xy, t, font=f, fill=fg); return b
    box((m + 22, m + 12), "BREAKING", P(44), WHITE, RED); bb = d.textbbox((0, 0), "KNOWITBALL", font=P(40)); box((W - m - 22 - bb[2], m + 14), "KNOWITBALL", P(40), DARK, GREEN)
    # headline block from the bottom up
    y = H - m - 40
    d.text((m, y), "Mike Keegan · *Kieran Maguire · BBC  ·  AI illustration", font=P(24, "Bold"), fill=(200, 200, 200), anchor="ls"); y -= 62
    facts = ["Not PIF (Newcastle's owners)", "2005: Glazers borrowed £500m+ to buy United", "£1bn+ paid in finance costs since*", "Still owes £1bn+ (incl. transfer fees)", "Qatar still watching"]
    for t in reversed(facts):
        d.rectangle([m, y - 40, m + 14, y - 6], fill=YEL); d.text((m + 34, y), t, font=P(38, "Bold"), fill=WHITE, anchor="ls"); y -= 58
    y -= 30
    for t, f, fg, bg in reversed([("SAUDI GROUP", P(120), WHITE, SAUDI), ("EXPLORING A", P(64), DARK, WHITE), ("MAN UNITED BID", P(96), DARK, YEL)]):
        b = d.textbbox((0, 0), t, font=f); h = b[3] - b[1]
        while b[2] - b[0] > W - 2 * m - 40: f = P(f.size - 4); b = d.textbbox((0, 0), t, font=f); h = b[3] - b[1]
        d.rectangle([m, y - h - 34, m + b[2] - b[0] + 44, y], fill=bg); d.text((m + 22 - b[0], y - h - 17 - b[1]), t, font=f, fill=fg); y -= h + 34 + 10
    im.convert("RGB").save(out, quality=95); print(out, "text top y", y)
make(1080, 1350, R + "/static_v2_4x5.png"); make(1080, 1080, R + "/static_v2_1x1.png")
