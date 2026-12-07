"""FA Cup third round draw static, v2 (Harry 7 Dec: "another more dynamic attempt").
A diagonal Chelsea-blue / United-red split for the headline tie with an AI trophy (Harry: no need to keep using the Cunha image), three "upset alert" cards
(Exeter v Man City with Haaland, Bradford v Arsenal with Odegaard, Coventry v non-league Barrow), then every other tie.
Facts: inputs/6-fa-cup-r3-draw.json. Photos: press photos, .recordings only (see kit2.py).
    python3 fa_cup_draw2.py -> .recordings/statics/v2/6b-fa-cup-r3-draw-4x5.png and -1x1.png"""
from kit2 import *
from fa_cup_draw import LV
import numpy as np
BLUE, RED = (3, 70, 148), (200, 16, 46)

def cutout(path, h):
    c = Image.open(path).convert("RGBA"); c = c.crop(c.getchannel("A").getbbox()); return c.resize((int(c.width * h / c.height), h), Image.LANCZOS)

def outline(c, w=6):
    a = c.getchannel("A").filter(ImageFilter.MaxFilter(2 * w + 1)); o = Image.new("RGBA", c.size, (255, 255, 255, 0)); o.putalpha(a); o.alpha_composite(c); return o

def draw(H):
    D = load("6-fa-cup-r3-draw"); sq = H == W; lvl = {c: k for k, v in D["level"].items() for c in v}
    im = backdrop(Image.open(PH + "bg_stadium_a.png"), W, H, blur=8, bright=0.35, tint=(8, 12, 30), fy=0.4)
    hb = 470 if not sq else 380                                         # hero band height
    # diagonal split: blue left, red right, a lime slash between
    yy, xx = np.mgrid[0:hb, 0:W]; cut = xx < 560 - (yy - hb / 2) * 0.35
    band = np.zeros((hb, W, 4), np.uint8); band[cut] = BLUE + (235,); band[~cut] = RED + (235,)
    hero = Image.fromarray(band, "RGBA"); g = Image.new("L", (1, hb)); g.putdata([int(255 * min(1, (hb - y) / 90)) for y in range(hb)])
    hero.putalpha(Image.fromarray(np.minimum(np.array(hero.getchannel("A")), np.array(g.resize((W, hb))))))
    im.alpha_composite(hero)
    # blurred players behind the names (Higgsfield AI, anonymous, no badges): blue on the Chelsea side, red on the United side
    for nm, xpos, flip in (("blue", 90, False), ("red", 430, True)):
        p = cutout(PH + f"cut_pl_{nm}.png", int(hb * 1.15))
        if flip: p = p.transpose(Image.FLIP_LEFT_RIGHT)
        a = p.getchannel("A"); p = ImageEnhance.Brightness(p.convert("RGB")).enhance(0.95).convert("RGBA"); p.putalpha(a.point(lambda v: int(v * 0.9)))
        p = p.filter(ImageFilter.GaussianBlur(4))
        lay = Image.new("RGBA", im.size); lay.alpha_composite(p, (xpos, hb - p.height + 60))
        m = Image.new("L", (1, H)); m.putdata([255 if y < hb - 120 else max(0, int(255 * (hb - y) / 120)) for y in range(H)]); m = m.resize(im.size)
        lay.putalpha(Image.fromarray(np.minimum(np.array(lay.getchannel("A")), np.array(m)))); im.alpha_composite(lay)
    d = ImageDraw.Draw(im); d.line([(560 + hb / 2 * 0.35 + 8, 0), (560 - hb / 2 * 0.35 + 8, hb)], fill=LIME, width=14)
    # Cunha for United, right side, breaking the band
    tr = cutout(PH + "cut_trophy.png", hb - 30 if not sq else hb - 20).rotate(-6, expand=True, resample=Image.BICUBIC)   # Higgsfield AI trophy, no real person
    tx, tyy = W - tr.width - 30, (hb - tr.height) // 2 + 10
    glow = Image.new("RGBA", im.size); ImageDraw.Draw(glow).ellipse([tx - 60, tyy, tx + tr.width + 60, tyy + tr.height], fill=(255, 255, 255, 70))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(60))); im.alpha_composite(tr, (tx, tyy)); d = ImageDraw.Draw(im)
    d.text((W - 24, hb - 18), "AI illustration", font=F(16, "SemiBold"), fill=(230, 230, 230), anchor="rd")
    brand(im, "tl")
    ty = 192 if not sq else 176; fz = 136 if not sq else 104
    shadow_text(im, (50, ty), "CHELSEA", A(fz), WHITE)
    vx, vy = 290, ty + (190 if not sq else 146)
    d = ImageDraw.Draw(im); d.ellipse([vx - 44, vy - 44, vx + 44, vy + 44], fill=LIME); d.text((vx, vy), "v", font=A(64), fill=(10, 12, 10), anchor="mm")
    shadow_text(im, (360, vy - (62 if not sq else 48)), "MAN UTD", A(fz), WHITE)
    d = ImageDraw.Draw(im)
    tag = "FA CUP ROUND 3: THE DRAW IS IN"; ft = F(30, "Black"); tw = d.textlength(tag, font=ft)
    o = Image.new("RGBA", (int(tw + 40), 56), (0, 0, 0, 0)); od = ImageDraw.Draw(o); od.rectangle([0, 0, o.width, 56], fill=LIME); od.text((20, 28), tag, font=ft, fill=(10, 12, 10), anchor="lm")
    o = o.rotate(4, expand=True, resample=Image.BICUBIC); im.alpha_composite(o, (44, 112 if not sq else 98))
    y = hb + 14
    if not sq:   # three upset-alert cards
        cards = [("Exeter", "Man City", "League Two v the holders", REC + "statics/photos/cut_haaland_fists.png"),
                 ("Bradford", "Arsenal", "League One v the champions", REC + "statics/photos/cut_odegaard.png"),
                 ("Coventry", "Barrow", "the last non-league side", None)]
        cw = (W - 80 - 2 * 16) / 3; ch = 236
        d.text((40, y + 6), "UPSET ALERT", font=F(28, "Black"), fill=LIME, anchor="lt"); y += 46
        for k, (h, a, sub, ph) in enumerate(cards):
            x0 = 40 + k * (cw + 16); glass(im, (x0, y, x0 + cw, y + ch), r=24, alpha=200)
            if ph:
                p = cutout(ph, ch - 20); p = p.crop((max(0, (p.width - int(cw)) // 2), 0, max(0, (p.width - int(cw)) // 2) + int(cw) - 8, p.height))
                m = Image.new("L", p.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, p.width, p.height + 40], 24, fill=255)
                a_ = np.array(p.getchannel("A")).astype(float) * (np.array(m) / 255) * np.linspace(0.1, 0.5, p.height)[:, None]; p.putalpha(Image.fromarray(a_.astype(np.uint8)))
                im.alpha_composite(p, (int(x0 + 4), int(y + ch - p.height)))
            sh = Image.new("RGBA", im.size); ImageDraw.Draw(sh).rounded_rectangle([x0 + 2, y + 80, x0 + cw - 2, y + ch - 2], 22, fill=(8, 10, 14, 120)); im.alpha_composite(sh)
            d = ImageDraw.Draw(im); cx = x0 + cw / 2
            fh = fit(d, h, lambda s: F(s, "Black"), 38, cw - 30)
            shadow_text(im, (cx, y + 120), h.upper(), fh, WHITE, anchor="mm", blur=6); shadow_text(im, (cx, y + 160), "v " + a.upper(), fit(d, "v " + a.upper(), lambda s: F(s, "Black"), 30, cw - 30), LIME, anchor="mm", blur=6)
            d = ImageDraw.Draw(im); d.text((cx, y + ch - 24), sub, font=F(20, "SemiBold"), fill=(220, 224, 230), anchor="mm")
        y += ch + 18
        skip = {"Chelsea", "Exeter", "Bradford", "Coventry"}
    else:
        skip = {"Chelsea"}
    rest = [t for t in D["ties"] if t[0] not in skip]
    bot = H - (70 if not sq else 56); glass(im, (30, y, W - 30, bot), r=26); d = ImageDraw.Draw(im)
    rows = (len(rest) + 1) // 2; rh = (bot - y - 24) / rows; colw = (W - 60 - 36) / 2; fs = int(min(26, rh * 0.62))
    for i, (h, a) in enumerate(rest):
        c, r = i // rows, i % rows; x0 = 30 + 12 + c * (colw + 12); cy = y + 12 + r * rh + rh / 2; mid = x0 + colw / 2; big = h in D["big"]
        if r % 2 == 0:
            o = Image.new("RGBA", im.size); ImageDraw.Draw(o).rounded_rectangle([x0, cy - rh / 2 + 2, x0 + colw, cy + rh / 2 - 2], 10, fill=(255, 255, 255, 14)); im.alpha_composite(o); d = ImageDraw.Draw(im)
        fw = "Black" if big else "SemiBold"
        d.text((mid, cy), "v", font=F(fs - 4, "Bold"), fill=GREY, anchor="mm")
        for name, side in ((h, -1), (a, 1)):
            fn = fit(d, name, lambda s: F(s, fw), fs, colw / 2 - 46); col = LV[lvl[name]][0]
            if side < 0: d.text((mid - 18, cy), name, font=fn, fill=LIME if big else WHITE, anchor="rm"); dx = x0 + 14
            else: d.text((mid + 18, cy), name, font=fn, fill=LIME if big else WHITE, anchor="lm"); dx = x0 + colw - 14
            d.ellipse([dx - 6, cy - 6, dx + 6, cy + 6], fill=col)
    ly = bot + (34 if not sq else 28); fl = F(20, "SemiBold"); items = [(LV[k][0], LV[k][1]) for k in LV]
    tot = sum(d.textlength(t, font=fl) + 42 for _, t in items) + d.textlength("·  w/c 9 Jan 2027", font=F(20, "Black")); x = (W - tot) / 2
    for col, t in items:
        d.ellipse([x, ly - 7, x + 14, ly + 7], fill=col); d.text((x + 20, ly), t, font=fl, fill=(215, 220, 228), anchor="lm"); x += d.textlength(t, font=fl) + 42
    d.text((x, ly), "·  w/c 9 Jan 2027", font=F(20, "Black"), fill=WHITE, anchor="lm")
    return im

if __name__ == "__main__":
    for H, t in ((1350, "4x5"), (1080, "1x1")):
        draw(H).convert("RGB").save(OUT + f"6b-fa-cup-r3-draw-{t}.png"); print(OUT + f"6b-fa-cup-r3-draw-{t}.png")
