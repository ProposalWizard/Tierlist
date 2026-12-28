#!/usr/bin/env python3
"""A numbered contact sheet of chance pictures, from above, to check by eye.

Reads JSON on stdin: {"title": "...", "pictures": [{"name", "note", "ball": {x,y},
"players": [{x, y, side: "you"|"teammate"|"opponent", label}]}]} in pitch metres
(goal at the top), writes the sheet to the path given.

  npx tsx scripts/chances/drawings.mts cutback | python3 scripts/chances/sheet.py out.jpg
  ... out.jpg --pick   for the person who picks: two across, cut to the players, names only

White with a gold ring = you, blue = team-mate, red = them, yellow = keeper,
black dot = ball. The red dashed line is the offside line.
"""
import json, sys
from PIL import Image, ImageDraw, ImageFont

S = 11            # pixels a metre
W, D = 68, 40     # metres shown across, and out from the goal line
CX = 34.0
COLS = 3
PICK = "--pick" in sys.argv
NAMES = {"cutback": "Cutbacks", "byline_cross": "Crosses", "through_ball": "Through balls", "corner": "Corners"}

def font(n):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",):
        try: return ImageFont.truetype(p, n)
        except OSError: pass
    return ImageFont.load_default()

def picture(p, n):
    im = Image.new("RGB", (W * S, (D + 6) * S), "#2f7d3b")
    d = ImageDraw.Draw(im)
    oy = 5 * S
    P = lambda x, y: (x * S, y * S + oy)
    for k in range(0, D, 6):
        if (k // 6) % 2: d.rectangle([*P(0, k), *P(W, min(D, k + 6))], fill="#2a7336")
    ln = dict(fill="#cfe8d2", width=2)
    d.rectangle([0, 0, W * S, oy], fill="#1c3b24")
    d.line([P(0, 0), P(W, 0)], **ln)
    for a, b, h in ((CX - 20.16, CX + 20.16, 16.5), (CX - 9.16, CX + 9.16, 5.5)):
        d.line([P(a, 0), P(a, h), P(b, h), P(b, 0)], **ln)
    d.arc([*P(CX - 9.15, 11 - 9.15), *P(CX + 9.15, 11 + 9.15)], 37, 143, **ln)
    d.ellipse([*P(CX - .25, 10.75), *P(CX + .25, 11.25)], fill="#cfe8d2")
    d.rectangle([*P(CX - 3.66, -2), *P(CX + 3.66, 0)], outline="white", width=3)
    opp = sorted(q["y"] for q in p["players"] if q["side"] == "opponent")
    if len(opp) > 1:
        y = min(opp[1], p["ball"]["y"])
        for x in range(0, W, 2): d.line([P(x, y), P(x + 1, y)], fill="#ff8a80", width=1)
    f = font(12)
    for q in p["players"]:
        col, ring, r = {"you": ("white", "#ffc107", 9), "teammate": ("#2f6bff", "white", 9)}.get(q["side"], ("#e23b3b", "white", 9))
        if q.get("label") == "GK": col = "#ffe04a"
        x, y = P(q["x"], q["y"])
        d.ellipse([x - r, y - r, x + r, y + r], fill=col, outline=ring, width=3 if q["side"] == "you" else 1)
        if q.get("label") and (not PICK or q["label"] in ("GK", "YOU")):
            d.text((x + 10 if x < (W - 8) * S else x - 42, y - 7), q["label"][:6], font=f, fill="white")
    x, y = P(p["ball"]["x"], p["ball"]["y"])
    d.ellipse([x - 5, y - 5, x + 5, y + 5], fill="black", outline="white", width=1)
    d.rectangle([0, 0, 46, 34], fill="black")
    d.text((8, 5), str(n), font=font(22), fill="white")
    d.text((54, 5 if PICK else 4), p.get("name", "")[:70], font=font(20 if PICK else 15), fill="white")
    if not PICK: d.text((54, 24), p.get("note", "")[:100], font=font(12), fill="#cfe8d2")
    return im

def main():
    global D, COLS
    data = json.load(sys.stdin); out = sys.argv[1]
    if PICK:
        COLS = 2
        D = int(max(q["y"] for p in data["pictures"] for q in p["players"])) + 3
        kind, _, which = data.get("title", "").partition(": ")
        data["title"] = f"{NAMES.get(kind, kind)}: {len(data['pictures'])} {which} drawings. White = you, blue = your side, red = them, dashed = offside line"
    ims = [picture(p, i + 1) for i, p in enumerate(data["pictures"])]
    w, h = ims[0].size; g = 8; rows = -(-len(ims) // COLS)
    sheet = Image.new("RGB", (COLS * (w + g) + g, rows * (h + g) + g + 40), "#111")
    ImageDraw.Draw(sheet).text((12, 9), data.get("title", ""), font=font(20), fill="white")
    for i, im in enumerate(ims): sheet.paste(im, (g + (i % COLS) * (w + g), 40 + g + (i // COLS) * (h + g)))
    sheet.save(out, quality=88)

main()
