"""FA Cup third round draw static (Harry, 7 Dec 2026: "fa cup 3rd round draw rn, once done make a full static").
All 32 ties from inputs/6-fa-cup-r3-draw.json, two columns, each club with a coloured dot for its level, the big ties
outlined in lime. Same look as kit2.py (dark glass card on a Higgsfield empty-stadium plate, KNOWITBALL mark).
    python3 fa_cup_draw.py  ->  .recordings/statics/v2/6-fa-cup-r3-draw-4x5.png and -1x1.png"""
import json
from kit2 import *

LV = {"PL": ((61, 195, 255), "Premier League"), "CH": ((255, 196, 0), "Championship"), "L1": ((255, 120, 60), "League One"),
      "L2": ((200, 120, 255), "League Two"), "NL": ((235, 235, 235), "Non-league")}

def draw(H):
    D = load("6-fa-cup-r3-draw"); sq = H == W; lvl = {c: k for k, v in D["level"].items() for c in v}
    im = backdrop(Image.open(PH + "bg_stadium_a.png"), W, H, blur=6, bright=0.55, tint=(10, 40, 120), fy=0.35)
    d = ImageDraw.Draw(im); brand(im)
    ty = 60 if not sq else 44
    d.text((60, ty + 22), "THE EMIRATES FA CUP", font=F(30, "Black"), fill=LIME, anchor="lm")
    shadow_text(im, (56, ty + 52), "THIRD ROUND DRAW", A(108 if not sq else 92), WHITE)
    d = ImageDraw.Draw(im)
    top = ty + (190 if not sq else 165); bot = H - (120 if not sq else 96)
    glass(im, (36, top, W - 36, bot)); d = ImageDraw.Draw(im)
    n = len(D["ties"]); rows = (n + 1) // 2; gap = 8; rh = (bot - top - 40 - gap * (rows - 1)) / rows
    colw = (W - 72 - 60) / 2; fs = int(min(28, rh * 0.5))
    for i, (h, a) in enumerate(D["ties"]):
        c = i // rows; r = i % rows; x0 = 36 + 20 + c * (colw + 20); y0 = top + 20 + r * (rh + gap); cy = y0 + rh / 2
        big = h in D["big"]
        o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o)
        od.rounded_rectangle([x0, y0, x0 + colw, y0 + rh], rh / 2, fill=(255, 255, 255, 26 if not big else 40), outline=LIME + (255,) if big else None, width=3)
        im.alpha_composite(o); d = ImageDraw.Draw(im)
        mid = x0 + colw / 2; f = F(fs, "Black" if big else "SemiBold")
        d.text((mid, cy), "v", font=F(fs - 4, "Bold"), fill=GREY, anchor="mm")
        for name, side in ((h, -1), (a, 1)):
            col = LV[lvl[name]][0]; fn = fit(d, name, lambda s: F(s, "Black" if big else "SemiBold"), fs, colw / 2 - 58)
            if side < 0:
                d.text((mid - 22, cy), name, font=fn, fill=WHITE, anchor="rm"); dx = x0 + 18
            else:
                d.text((mid + 22, cy), name, font=fn, fill=WHITE, anchor="lm"); dx = x0 + colw - 18
            d.ellipse([dx - 7, cy - 7, dx + 7, cy + 7], fill=col)
    # legend + date
    ly = bot + (36 if not sq else 30); fl = F(22 if not sq else 20, "SemiBold"); items = [(LV[k][0], LV[k][1]) for k in LV]
    tot = sum(d.textlength(t, font=fl) + 50 for _, t in items) - 22; x = (W - tot) / 2
    for col, t in items:
        d.ellipse([x, ly - 8, x + 16, ly + 8], fill=col); d.text((x + 24, ly), t, font=fl, fill=(215, 220, 228), anchor="lm"); x += d.textlength(t, font=fl) + 50
    shadow_text(im, (W / 2, ly + (46 if not sq else 38)), D["when"], F(28 if not sq else 24, "Bold"), WHITE, anchor="mm", blur=6)
    return im

if __name__ == "__main__":
    for H, tag in ((1350, "4x5"), (1080, "1x1")):
        draw(H).convert("RGB").save(OUT + f"6-fa-cup-r3-draw-{tag}.png"); print(OUT + f"6-fa-cup-r3-draw-{tag}.png")
