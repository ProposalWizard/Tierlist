# v44: every face crop as it shows in the video (circle on the club gradient), 2x size, labelled player + seasons + photo date.
# Run from .recordings/v44: python3 <this> era_spec.json out.jpg
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFont
SPEC = json.load(open(sys.argv[1])); F = "/home/user/Tierlist/.recordings/fonts/"
fb = ImageFont.truetype(F + "Poppins-Bold.ttf", 22); fs = ImageFont.truetype(F + "Poppins-Bold.ttf", 17)
D = 376; C = 6; R = (len(SPEC) + C - 1) // C; CW, CH = 420, 540
fx = ImageFont.truetype(F + "Poppins-Bold.ttf", 14)
sheet = Image.new("RGB", (C * CW, R * CH), (14, 20, 48)); d = ImageDraw.Draw(sheet)
SEAS = json.load(open("/home/user/Tierlist/docs/marketing/videos/v44-ucl-scorers-race/data.json"))["seasons"]
for i, r in enumerate(SPEC):
    nxt = [q["from"] for q in SPEC if q["key"] == r["key"] and SEAS.index(q["from"]) > SEAS.index(r["from"])]
    to = SEAS[SEAS.index(min(nxt, key=SEAS.index)) - 1] if nxt else "2026-27"
    x = (i % C) * CW + (CW - D) // 2; y = (i // C) * CH + 10
    yy = np.linspace(0, 1, D)[:, None, None]; g = (np.array([60, 90, 200]) * (1 - yy) + np.array([20, 30, 90]) * yy).astype(np.uint8)
    base = Image.fromarray(np.broadcast_to(g, (D, D, 3)).copy()).convert("RGBA")
    import os
    if not os.path.exists("faces/era/out/" + r["name"] + ".png"): d.text((x, y + 100), "MISSING " + r["name"], font=fb, fill=(255, 80, 80)); continue
    f = Image.open("faces/era/out/" + r["name"] + ".png").convert("RGBA").resize((D, D), Image.LANCZOS); base.alpha_composite(f)
    m = Image.new("L", (D, D), 0); ImageDraw.Draw(m).ellipse([0, 0, D - 1, D - 1], fill=255)
    sheet.paste(base.convert("RGB"), (x, y), m)
    d.ellipse([x, y, x + D, y + D], outline=(255, 255, 0), width=1)
    d.line([(x, y + D * 0.125), (x + D, y + D * 0.125)], fill=(255, 80, 80)); d.line([(x, y + D * 0.875), (x + D, y + D * 0.875)], fill=(255, 80, 80))
    d.text((x, y + D + 8), f"{r['key'].upper()}  {r['from']} to {to}", font=fb, fill=(255, 255, 255))
    d.text((x, y + D + 38), f"photo: {r['date']}", font=fs, fill=(150, 220, 150))
    src = r["source"]; src = src if len(src) < 52 else src[:49] + "..."
    d.text((x, y + D + 62), "Commons: " + src, font=fx, fill=(185, 200, 235))
sheet.save(sys.argv[2], quality=88); print(sheet.size)
