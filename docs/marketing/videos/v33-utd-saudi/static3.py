"""v33 static v3 (Harry 7 Dec: "add a glazers/ratcliffe and unknown saudi in there").
Real photos: Joel Glazer (Wikimedia Commons, CC0), Jim Ratcliffe (press photo found via Google Images on goal.com; not cleared, Wikimedia blocked us).
The Saudi buyer is an anonymous black silhouette with a "?" (Higgsfield, no real person). Background: Higgsfield AI illustration.
python3 static3.py -> .recordings/news-utd/static_v3_4x5.png, static_v3_1x1.png"""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = "/home/user/Tierlist/.recordings/news-utd"; RL = R + "/real/"; FT = "/home/user/Tierlist/.recordings/fonts/"
GREEN, YEL, RED, WHITE, DARK, SAUDI = (61, 220, 132), (255, 214, 0), (225, 30, 45), (255, 255, 255), (12, 14, 16), (0, 108, 53)
def P(n, w="ExtraBold"): return ImageFont.truetype(FT + f"Poppins-{w}.ttf", n)
def outline(L, w=6):
    a = L.getchannel("A").filter(ImageFilter.MaxFilter(w * 2 + 1)); O = Image.new("RGBA", L.size, WHITE + (0,)); O.putalpha(a); O.alpha_composite(L); return O
def fit(L, h):
    bb = L.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox(); L = L.crop(bb); return L.resize((int(L.width * h / L.height), h), Image.LANCZOS)
def person(name, h):
    L = Image.open(RL + name).convert("RGBA"); L = fit(L, h); return outline(Image.fromarray(np.pad(np.array(L), ((8, 8), (8, 8), (0, 0)))), 5)
def saudi(h):
    im = Image.open(RL + "saudi_sil.png").convert("L"); a = im.point(lambda v: 255 if v < 110 else 0)
    L = Image.new("RGBA", im.size, (8, 10, 12, 255)); L.putalpha(a); L = fit(L, h); L = Image.fromarray(np.pad(np.array(L), ((8, 8), (8, 8), (0, 0))))
    d = ImageDraw.Draw(L); d.text((L.width / 2, L.height * 0.6), "?", font=P(int(h * 0.42)), fill=WHITE, anchor="mm"); return outline(L, 5)
def make(W, H, out):
    bg = Image.open(R + "/hf/h0.png").convert("RGB"); s = max(W / bg.width, H / bg.height); bg = bg.resize((int(bg.width * s), int(bg.height * s)), Image.LANCZOS)
    im = bg.crop(((bg.width - W) // 2, 0, (bg.width - W) // 2 + W, H)).convert("RGBA")
    g = Image.new("L", (1, H)); g.putdata([int(90 + 165 * max(0, (y / H - 0.3) / 0.7) ** 0.8) for y in range(H)]); g = g.resize((W, H))
    im.alpha_composite(Image.composite(Image.new("RGBA", (W, H), (0, 0, 0, 255)), Image.new("RGBA", (W, H), (0, 0, 0, 0)), g))
    d = ImageDraw.Draw(im); m = int(W * 0.06)
    def box(xy, t, f, fg, bg_, pad=(22, 12), anchor="la"):
        b = d.textbbox(xy, t, font=f, anchor=anchor); d.rectangle([b[0] - pad[0], b[1] - pad[1], b[2] + pad[0], b[3] + pad[1]], fill=bg_); d.text(xy, t, font=f, fill=fg, anchor=anchor); return b
    # the three owners, side by side
    ph = int(H * (0.34 if H > W else 0.29)); ybase = int(H * (0.52 if H > W else 0.49))
    have_r = os.path.exists(RL + "ratcliffe_cut.png")
    cast = [("glazer_cut.png", "THE GLAZERS", "~69%", RED)] + ([("ratcliffe_cut.png", "RATCLIFFE", "~29%", (40, 44, 52))] if have_r else []) + [(None, "SAUDI GROUP", "???", SAUDI)]
    n = len(cast); slot = (W - 2 * m) / n
    for i, (fn, lab, pct, col) in enumerate(cast):
        L = person(fn, ph) if fn else saudi(int(ph * 1.08)); cx = m + slot * (i + 0.5)
        if L.width > slot * 0.98: L = L.resize((int(slot * 0.98), int(L.height * slot * 0.98 / L.width)), Image.LANCZOS)
        im.alpha_composite(L, (int(cx - L.width / 2), ybase - L.height))
        d = ImageDraw.Draw(im); box((cx, ybase + 8), lab, P(34 if n == 3 else 40), WHITE, col, pad=(16, 8), anchor="ma")
    d = ImageDraw.Draw(im); box((m + 22, m + 12), "BREAKING", P(44), WHITE, RED); bb = d.textbbox((0, 0), "KNOWITBALL", font=P(40)); box((W - m - 22 - bb[2], m + 14), "KNOWITBALL", P(40), DARK, GREEN)
    # headline + facts
    y = ybase + 90
    for t, f, fg, bgc in [("SAUDI GROUP EXPLORING", P(66), WHITE, SAUDI), ("A MAN UNITED BID", P(80), DARK, YEL)]:
        b = d.textbbox((m + 22, y), t, font=f); d.rectangle([m, b[1] - 14, b[2] + 22, b[3] + 14], fill=bgc); d.text((m + 22, y), t, font=f, fill=fg); y = b[3] + 30
    facts = ["Not PIF (Newcastle's owners). No names yet", "2005: Glazers borrowed £500m+ to buy United", "Still owes £1bn+ (incl. transfer fees)"] if H > W else ["Not PIF. No names yet", "Glazers' 2005 deal: £500m+ borrowed", "Still owes £1bn+ (incl. transfer fees)"]
    y += 8
    for t in facts:
        d.rectangle([m, y + 8, m + 12, y + 40], fill=YEL); d.text((m + 30, y), t, font=P(34, "Bold"), fill=WHITE); y += 52
    cred = "Mike Keegan · BBC · Photos: Wikimedia (Glazer), Goal (Ratcliffe) · AI background"
    d.text((m, H - m + 10), cred, font=P(20, "Bold"), fill=(190, 190, 190), anchor="ls")
    im.convert("RGB").save(out, quality=95); print(out, "bottom of text", y)
make(1080, 1350, R + "/static_v3_4x5.png"); make(1080, 1080, R + "/static_v3_1x1.png")
