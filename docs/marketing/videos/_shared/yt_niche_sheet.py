#!/usr/bin/env python3
"""Contact sheets from yt_niche.py's niche.json: thumbnails in a grid, each with rank, views, views/day,
views/subscriber and the title, so you LOOK at what wins (THUMBNAIL_RESEARCH.md step 2).

    python3 yt_niche_sheet.py <slug> <group> [n]     group = a key in niche/groups.json, or "all"
Writes .recordings/thumbs/<slug>/niche/sheet_<group>.jpg (never in git).
"""
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../.."))
slug, group = sys.argv[1], sys.argv[2]; n = int(sys.argv[3]) if len(sys.argv) > 3 else 30
base = f"{REPO}/.recordings/thumbs/{slug}/niche"
vids = {v["id"]: v for v in json.load(open(f"{base}/niche.json"))["videos"]}
ids = list(vids) if group == "all" else json.load(open(f"{base}/groups.json"))[group]
ids = [i for i in ids if os.path.exists(f"{base}/img/{i}.jpg")][:n]
TW, TH, CAP, COLS = 480, 270, 92, 5
rows = (len(ids) + COLS - 1) // COLS
S = Image.new("RGB", (COLS * (TW + 12) + 12, rows * (TH + CAP + 12) + 12), (18, 18, 18))
d = ImageDraw.Draw(S)
fb = ImageFont.truetype(f"{REPO}/.recordings/fonts/Poppins-ExtraBold.ttf", 22) if os.path.exists(f"{REPO}/.recordings/fonts/Poppins-ExtraBold.ttf") else ImageFont.load_default()
fs = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15) if os.path.exists("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf") else ImageFont.load_default()
def k(x): return f"{x/1e6:.1f}M" if x >= 1e6 else f"{x/1e3:.0f}K" if x >= 1e3 else str(int(x))
for i, vid in enumerate(ids):
    v = vids[vid]; x = 12 + (i % COLS) * (TW + 12); y = 12 + (i // COLS) * (TH + CAP + 12)
    im = Image.open(f"{base}/img/{vid}.jpg").convert("RGB").resize((TW, TH))
    S.paste(im, (x, y))
    d.rectangle([x, y, x + 44, y + 32], fill=(255, 210, 63)); d.text((x + 6, y + 2), str(i + 1), font=fb, fill=(0, 0, 0))
    vps = f"{v['vps']:.0f}x subs" if v.get("vps") else "subs ?"
    d.text((x, y + TH + 4), f"{k(v['views'])} views  {k(v['vpd'])}/day  {vps}  {k(v['subs'])} subs", font=fb, fill=(255, 255, 255))
    for j, line in enumerate(textwrap.wrap(f"{v['channel']}: {v['title']}", 58)[:2]):
        d.text((x, y + TH + 36 + j * 19), line, font=fs, fill=(170, 170, 170))
out = f"{base}/sheet_{group}.jpg"; S.save(out, quality=88); print(out, len(ids))
