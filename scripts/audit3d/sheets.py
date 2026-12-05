#!/usr/bin/env python3
"""3D AUDIT CONTACT SHEETS (docs/plans/3D_AUDIT.md).
Reads docs/plans/3d-audit/sheets.json:
  { "areas": { "<area>": { "title": "...", "score": 4.2, "shots": [["raw/<file>.webp", "caption"], ...] } },
    "overview": { "title": "...", "shots": [["raw/<file>.webp", "caption"], ...] } }
Writes docs/plans/3d-audit/<area>.webp (one sheet per area) and docs/plans/3d-audit/_overview.webp.
Tiles are phone stills cut to 360 px wide, four to a row, a caption under each: readable on a phone.
  python3 scripts/audit3d/sheets.py
  python3 scripts/audit3d/sheets.py docs/plans/audit-fixes     (another folder with its own sheets.json: the fixes' before/after)
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "plans", "3d-audit")
spec = json.load(open(os.path.join(ROOT, "sheets.json")))
F = "/usr/share/fonts/truetype/dejavu/"
big = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 34)
mid = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 22)
small = ImageFont.truetype(F + "DejaVuSans.ttf", 19)
TW, PAD, COLS = 360, 14, 4
TH = int(TW * 844 / 390)


def wrap(d, text, font, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=font) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines


def sheet(title, shots, out, cols=COLS, sub=None):
    cols = min(cols, max(1, len(shots)))
    rows = (len(shots) + cols - 1) // cols
    cap_h = 96
    W = cols * TW + (cols + 1) * PAD
    head = 64 + (34 if sub else 0)
    H = head + rows * (TH + cap_h + PAD) + PAD
    im = Image.new("RGB", (W, H), (16, 18, 22))
    d = ImageDraw.Draw(im)
    d.text((PAD, 14), title, font=big, fill=(245, 245, 245))
    if sub: d.text((PAD, 58), sub, font=small, fill=(190, 196, 205))
    for i, (f, cap) in enumerate(shots):
        r, c = divmod(i, cols)
        x, y = PAD + c * (TW + PAD), head + r * (TH + cap_h + PAD)
        p = os.path.join(ROOT, f)
        if os.path.exists(p):
            t = Image.open(p).convert("RGB").resize((TW, TH), Image.LANCZOS)
            im.paste(t, (x, y))
        else:
            d.rectangle([x, y, x + TW, y + TH], fill=(60, 30, 30)); d.text((x + 10, y + 10), "missing", font=mid, fill=(255, 200, 200))
        lines = wrap(d, cap, small, TW - 6)[:4]
        for k, ln in enumerate(lines):
            d.text((x + 2, y + TH + 6 + k * 22), ln, font=small, fill=(230, 232, 236))
    im.save(out, "WEBP", quality=78, method=6)
    print(out, im.size)


for name, a in spec["areas"].items():
    sheet(f"{a['title']}  {a['score']}/10" if "score" in a else a["title"], a["shots"], os.path.join(ROOT, f"{name}.webp"), sub=a.get("sub"))
o = spec.get("overview")
if o: sheet(o["title"], o["shots"], os.path.join(ROOT, "_overview.webp"), cols=4, sub=o.get("sub"))
