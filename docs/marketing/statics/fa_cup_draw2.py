"""FA Cup third round draw static, v2 (Harry 7 Dec: "another more dynamic attempt").
A diagonal Chelsea-blue / United-red split for the headline tie with both real badges (Harry 7 Dec: remove the AI trophy, add badges, tidy the text), three "upset alert" cards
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

BDIR = REC + "statics/badges/"; HD = {"Chelsea": "363", "Man Utd": "360"}
_B = {}
def badge(club, size, hd=False):
    k = (club, size)
    if k in _B: return _B[k]
    f = REC + f"badges-hd/espn-{HD[club]}.png" if hd and club in HD else BDIR + f"{club}.png"
    if os.path.exists(f):
        b = Image.open(f).convert("RGBA"); b = b.crop(b.getchannel("A").getbbox()); sc = size / max(b.size)
        b = b.resize((max(1, round(b.width * sc)), max(1, round(b.height * sc))), Image.LANCZOS)
        out = Image.new("RGBA", (size, size)); out.alpha_composite(b, ((size - b.width) // 2, (size - b.height) // 2))
    else:                                                    # no badge in our store (York, Guiseley/Notts Co): a plain disc with initials
        out = Image.new("RGBA", (size * 4, size * 4)); d = ImageDraw.Draw(out); d.ellipse([4, 4, size * 4 - 4, size * 4 - 4], fill=(40, 44, 52), outline=WHITE, width=10)
        ini = "".join(w[0] for w in club.replace("/", " ").split())[:3].upper(); d.text((size * 2, size * 2), ini, font=F(int(size * 1.5), "Black"), fill=WHITE, anchor="mm")
        out = out.resize((size, size), Image.LANCZOS)
    if not hd:                                               # a faint white halo so dark badges (Derby) read on the dark board
        a = out.getchannel("A").filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: int(v * 0.55))
        halo = Image.new("RGBA", out.size, (255, 255, 255, 0)); halo.putalpha(a); halo.alpha_composite(out); out = halo
    _B[k] = out; return out

def draw(H):
    D = load("6-fa-cup-r3-draw"); sq = H == W; lvl = {c: k for k, v in D["level"].items() for c in v}
    im = backdrop(Image.open(PH + "bg_stadium_a.png"), W, H, blur=8, bright=0.35, tint=(8, 12, 30), fy=0.4)
    hb = 500 if not sq else 420                                         # hero band height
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
    brand(im, "tl"); d = ImageDraw.Draw(im)
    tag = "FA CUP ROUND 3: THE DRAW IS IN"; ft = F(30, "Black"); tw = d.textlength(tag, font=ft)
    o = Image.new("RGBA", (int(tw + 40), 56), (0, 0, 0, 0)); od = ImageDraw.Draw(o); od.rectangle([0, 0, o.width, 56], fill=LIME); od.text((20, 28), tag, font=ft, fill=(10, 12, 10), anchor="lm")
    o = o.rotate(3, expand=True, resample=Image.BICUBIC); im.alpha_composite(o, ((W - o.width) // 2, 112 if not sq else 96))
    # the headline tie: both real badges, big, each name centred under its badge
    bs = 180 if not sq else 150; by = 190 if not sq else 166; fz = 96 if not sq else 78
    for x, club, name in ((270, "Chelsea", "CHELSEA"), (810, "Man Utd", "MAN UTD")):
        g = Image.new("RGBA", im.size); ImageDraw.Draw(g).ellipse([x - bs * 0.75, by - 10, x + bs * 0.75, by + bs + 10], fill=(255, 255, 255, 60)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(40)))
        bd = badge(club, bs, hd=True); sh = Image.new("RGBA", im.size); sh.alpha_composite(bd, (x - bs // 2, by + 8))
        a_ = sh.getchannel("A").point(lambda v: int(v * 0.5)); sh = Image.new("RGBA", im.size, (0, 0, 0, 255)); sh.putalpha(a_); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
        im.alpha_composite(bd, (x - bs // 2, by))
        shadow_text(im, (x, by + bs + 18 + fz // 2), name, A(fz), WHITE, anchor="mm")
    vx, vy = 552, by + bs // 2 + 10; d = ImageDraw.Draw(im)
    d.ellipse([vx - 46, vy - 46, vx + 46, vy + 46], fill=LIME); d.text((vx, vy - 2), "v", font=A(66), fill=(10, 12, 10), anchor="mm")
    d = ImageDraw.Draw(im)
    y = hb + (22 if not sq else 10)
    if not sq:   # three upset-alert cards
        cards = [("Exeter", "Man City", "League Two v the holders"), ("Bradford", "Arsenal", "League One v the champions"), ("Coventry", "Barrow", "the last non-league side")]
        cw = (W - 80 - 2 * 16) / 3; ch = 214
        d.text((40, y + 6), "UPSET ALERT", font=F(28, "Black"), fill=LIME, anchor="lt")
        d.text((W - 40, y + 8), "Ties played w/c 9 Jan 2027", font=F(22, "SemiBold"), fill=(205, 210, 218), anchor="rt"); y += 46
        for k, (h, a, sub) in enumerate(cards):
            x0 = 40 + k * (cw + 16); glass(im, (x0, y, x0 + cw, y + ch), r=24, alpha=215); cx = x0 + cw / 2
            for bx, c in ((cx - 62, h), (cx + 62, a)): im.alpha_composite(badge(c, 72), (int(bx - 36), int(y + 18)))
            d = ImageDraw.Draw(im); d.text((cx, y + 54), "v", font=F(26, "Black"), fill=GREY, anchor="mm")
            d.text((cx, y + 122), h.upper(), font=fit(d, h.upper(), lambda s: F(s, "Black"), 36, cw - 30), fill=WHITE, anchor="mm")
            d.text((cx, y + 158), "v " + a.upper(), font=fit(d, "v " + a.upper(), lambda s: F(s, "Black"), 28, cw - 30), fill=LIME, anchor="mm")
            d.text((cx, y + ch - 24), sub, font=F(20, "SemiBold"), fill=(200, 205, 214), anchor="mm")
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
        fw = "Black" if big else "SemiBold"; bsz = int(rh * 0.72)
        d.text((mid, cy), "v", font=F(fs - 6, "Bold"), fill=GREY, anchor="mm")
        for name, side in ((h, -1), (a, 1)):
            bx = mid + side * (16 + bsz / 2); im.alpha_composite(badge(name, bsz), (int(bx - bsz / 2), int(cy - bsz / 2))); d = ImageDraw.Draw(im)
            fn = fit(d, name, lambda s: F(s, fw), fs, colw / 2 - bsz - 60); col = LV[lvl[name]][0]; tx = mid + side * (bsz + 26)
            d.text((tx, cy), name, font=fn, fill=LIME if big else WHITE, anchor="rm" if side < 0 else "lm")
            dx = x0 + 14 if side < 0 else x0 + colw - 14; d.ellipse([dx - 6, cy - 6, dx + 6, cy + 6], fill=col)
    ly = bot + (34 if not sq else 28); fl = F(20, "SemiBold"); items = [(LV[k][0], LV[k][1]) for k in LV]
    tail = "" if not sq else "·  w/c 9 Jan 2027"
    tot = sum(d.textlength(t, font=fl) + 42 for _, t in items) + (d.textlength(tail, font=F(20, "Black")) if tail else -18); x = (W - tot) / 2
    for col, t in items:
        d.ellipse([x, ly - 7, x + 14, ly + 7], fill=col); d.text((x + 20, ly), t, font=fl, fill=(215, 220, 228), anchor="lm"); x += d.textlength(t, font=fl) + 42
    if tail: d.text((x, ly), tail, font=F(20, "Black"), fill=WHITE, anchor="lm")
    return im

if __name__ == "__main__":
    for H, t in ((1350, "4x5"), (1080, "1x1")):
        draw(H).convert("RGB").save(OUT + f"6b-fa-cup-r3-draw-{t}.png"); print(OUT + f"6b-fa-cup-r3-draw-{t}.png")
