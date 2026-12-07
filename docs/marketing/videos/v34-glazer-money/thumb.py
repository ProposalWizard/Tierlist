"""YouTube thumbnails for v34 (1280x720). Real photos: Joel Glazer (Commons CC0), Ratcliffe (press photo, not cleared).
Backgrounds: Higgsfield AI illustrations from the video. python3 thumb.py -> .recordings/glazer-long/thumb_A.png, thumb_B.png"""
import sys; sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/v33-utd-saudi")
from static3 import person, P, Image, ImageDraw, ImageFilter, YEL, RED, WHITE
O = "/home/user/Tierlist/.recordings/glazer-long/"; W, H = 1280, 720
def bg(name, dark=0.45):
    b = Image.open(O + "hf/" + name).convert("RGB"); s = max(W / b.width, H / b.height)
    b = b.resize((int(b.width * s), int(b.height * s)), Image.LANCZOS).crop((0, 0, W, H)).convert("RGBA")
    b.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, int(255 * dark)))); return b
def shadow_text(d, xy, t, f, fill, sw=10):
    d.text(xy, t, font=f, fill=fill, stroke_width=sw, stroke_fill=(0, 0, 0))
def tag(d, x, y, t, f, bgc, fg=WHITE):
    bb = d.textbbox((x, y), t, font=f); d.rectangle((bb[0] - 14, bb[1] - 10, bb[2] + 14, bb[3] + 10), fill=bgc); d.text((x, y), t, font=f, fill=fg)
def A():
    im = bg("w2.png", 0.35); g = person("glazer_cut.png", 560); im.alpha_composite(g, (W - g.width - 30, H - g.height + 40))
    d = ImageDraw.Draw(im)
    tag(d, 50, 48, "MAN UNITED", P(40), RED)
    shadow_text(d, (44, 130), "£1 BILLION", P(150), YEL)
    shadow_text(d, (48, 300), "ON DEBT", P(130), WHITE)
    shadow_text(d, (50, 470), "WHERE DID IT GO?", P(62), WHITE, 7)
    d.text((W - 16, H - 14), "AI illustration", font=P(18, "Bold"), fill=(220, 220, 220), anchor="rd"); return im
def B():
    im = bg("w5.png", 0.3); r = person("ratcliffe_cut.png", 520); g = person("glazer_cut.png", 470)
    im.alpha_composite(r, (W - r.width - 10, H - r.height + 30)); im.alpha_composite(g, (W - r.width - g.width + 90, H - g.height + 40))
    d = ImageDraw.Draw(im)
    shadow_text(d, (44, 60), "HOW THE", P(96), WHITE)
    shadow_text(d, (44, 175), "GLAZERS", P(130), YEL)
    shadow_text(d, (44, 330), "BOUGHT UNITED", P(76), WHITE, 8)
    shadow_text(d, (44, 430), "WITH UNITED'S", P(76), WHITE, 8)
    shadow_text(d, (44, 530), "MONEY", P(110), RED, 10)
    d.text((W - 16, H - 14), "AI illustration", font=P(18, "Bold"), fill=(220, 220, 220), anchor="rd"); return im
A().convert("RGB").save(O + "thumb_A.png"); B().convert("RGB").save(O + "thumb_B.png")
s = Image.new("RGB", (1280, 360 * 2 + 10), (40, 40, 40))
s.paste(Image.open(O + "thumb_A.png").resize((640, 360)), (0, 0)); s.paste(Image.open(O + "thumb_B.png").resize((640, 360)), (640, 0))
s.paste(Image.open(O + "thumb_A.png").resize((320, 180)), (0, 370)); s.paste(Image.open(O + "thumb_B.png").resize((320, 180)), (330, 370))
s.save(O + "thumbs_compare.jpg")

# v2, Harry 7 Dec: "more like the cunha one, simplistic, viral vibes". Flat background, one cut-out, few words, one box.
def flat(c1, c2, stripes=False):
    im = Image.new("RGBA", (W, H), c1 + (255,)); d = ImageDraw.Draw(im)
    if stripes:
        for i in range(0, W, 160): d.rectangle((i, 0, i + 79, H), fill=c2 + (255,))
    return im
def C():
    im = flat((14, 16, 20), (14, 16, 20)); g = person("glazer_cut.png", 600); im.alpha_composite(g, (W - g.width - 60, H - g.height + 20))
    d = ImageDraw.Draw(im)
    shadow_text(d, (60, 110), "THE GLAZER", P(104), WHITE, 0); shadow_text(d, (60, 235), "DEBT", P(150), WHITE, 0)
    tag(d, 66, 440, "EXPLAINED", P(78), (61, 220, 132), (12, 14, 16)); return im
def D():
    im = flat((205, 28, 40), (190, 22, 34), True); g = person("glazer_cut.png", 620); im.alpha_composite(g, (20, H - g.height + 30))
    d = ImageDraw.Draw(im); x0, y0 = 610, 110
    d.rectangle((x0 + 12, y0 + 12, x0 + 640, y0 + 300), fill=(0, 0, 0)); d.rectangle((x0, y0, x0 + 628, y0 + 288), fill=YEL)
    d.text((x0 + 40, y0 + 22), "WHO PAID", font=P(98), fill=(12, 14, 16)); d.text((x0 + 40, y0 + 150), "FOR IT?", font=P(98), fill=(12, 14, 16))
    tag(d, x0 + 30, y0 + 360, "£1BN+ OF DEBT", P(64), (12, 14, 16), WHITE); return im
C().convert("RGB").save(O + "thumb_C.png"); D().convert("RGB").save(O + "thumb_D.png")
s = Image.new("RGB", (1290, 360), (40, 40, 40))
s.paste(Image.open(O + "thumb_C.png").resize((640, 360)), (0, 0)); s.paste(Image.open(O + "thumb_D.png").resize((640, 360)), (650, 0)); s.save(O + "thumbs_CD.jpg")

# v3, Harry 7 Dec: "one of the thumbnails should have the united badge in some dishevelled way - not everyone knows the glazers".
# Badge: ESPN logo file (club trademark, editorial use). Cracked in two, dirtied, tilted.
import numpy as np
def cracked_badge(h, gap=44, drop=30):
    b = Image.open(O + "mu_badge.png").convert("RGBA").resize((h, h), Image.LANCZOS)
    a = np.array(b).astype(float); a[..., :3] *= 0.82                             # dull it
    rng = np.random.default_rng(3); a[..., :3] += rng.normal(0, 10, a[..., :3].shape); b = Image.fromarray(a.clip(0, 255).astype("uint8"))
    pts = [(h * 0.52, 0)]; y = 0
    while y < h:
        y += h * 0.07; pts.append((h * 0.5 + rng.uniform(-0.07, 0.07) * h, min(y, h)))
    L = Image.new("L", (h, h), 0); ImageDraw.Draw(L).polygon(pts + [(0, h), (0, 0)], fill=255)
    left = Image.new("RGBA", (h, h)); left.paste(b, (0, 0), Image.composite(b.getchannel("A"), Image.new("L", (h, h), 0), L))
    right = Image.new("RGBA", (h, h)); right.paste(b, (0, 0), Image.composite(Image.new("L", (h, h), 0), b.getchannel("A"), L))
    out = Image.new("RGBA", (h + gap + 40, h + drop + 40)); out.alpha_composite(left.rotate(4, resample=Image.BICUBIC), (10, 10))
    out.alpha_composite(right.rotate(-7, resample=Image.BICUBIC), (10 + gap, 10 + drop))
    d = ImageDraw.Draw(out)                                                     # small cracks off the main split
    for _ in range(7):
        x, yy = rng.uniform(0.25, 0.75) * h, rng.uniform(0.15, 0.85) * h; seg = [(x, yy)]
        for _ in range(4): x += rng.uniform(-30, 30); yy += rng.uniform(-30, 30); seg.append((x, yy))
        d.line(seg, fill=(20, 10, 10, 230), width=4)
    return out
def E():
    im = flat((14, 16, 20), (14, 16, 20)); bd = cracked_badge(560); im.alpha_composite(bd, (W - bd.width - 20, (H - bd.height) // 2))
    d = ImageDraw.Draw(im)
    shadow_text(d, (60, 120), "£1BN", P(200), YEL, 0); shadow_text(d, (66, 370), "OF DEBT", P(118), WHITE, 0)
    tag(d, 72, 560, "WHO PAID?", P(60), RED); return im
def F():
    im = flat((0, 92, 46), (0, 82, 40), True); bd = cracked_badge(500); im.alpha_composite(bd, (20, H - bd.height + 10))
    from static3 import saudi; s = saudi(600); im.alpha_composite(s, (W - s.width - 40, H - s.height + 30))
    d = ImageDraw.Draw(im); x0, y0, fnt = 40, 36, P(84); tw = d.textlength("SOLD TO SAUDI?", font=fnt)
    d.rectangle((x0 + 12, y0 + 12, x0 + tw + 72, y0 + 156), fill=(0, 0, 0)); d.rectangle((x0, y0, x0 + tw + 60, y0 + 144), fill=YEL)
    d.text((x0 + 30, y0 + 18), "SOLD TO SAUDI?", font=fnt, fill=(12, 14, 16)); return im
E().convert("RGB").save(O + "thumb_E.png"); F().convert("RGB").save(O + "thumb_F.png")
s = Image.new("RGB", (1290 + 650, 360), (40, 40, 40))
for i, n in enumerate("DEF"): s.paste(Image.open(O + f"thumb_{n}.png").resize((640, 360)), (i * 650, 0))
s.save(O + "thumbs_DEF.jpg")
