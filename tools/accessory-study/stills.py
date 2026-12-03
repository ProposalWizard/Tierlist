#!/usr/bin/env python3
"""
Before/after stills for the photo study, phone size (390 x 844 at 2x = 780 x 1688, webp). OUR renders only: each
render gets the real photos' spread drawn on it, in its own head frame (from measure.py's record of that render):
  green band   where the cap's lower edge sits over the brow in the photos (middle half; thin lines: 10th-90th)
  orange band  where the cap's top sits (the same)
  white tick   the estimated skull top (the same estimate as on the photos)

    python3 -I tools/accessory-study/stills.py SUMMARY.json BEFORE.jsonl AFTER.jsonl HEAD-VIEW OUT.webp "title"
      HEAD-VIEW: a render's file name without .png (e.g. h3-front)
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont


def font(sz):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def rec_for(path, key):
    for ln in open(path):
        r = json.loads(ln)
        if os.path.basename(r["file"]).startswith(key + ".") and "frame" in r:
            return r
    return None


def panel(rec, S, label, W=760):
    im = Image.open(rec["file"]).convert("RGB")
    ox, oy, ux, uy, FH, FW = rec["frame"]
    rx, ry = -uy, ux
    d = ImageDraw.Draw(im, "RGBA")
    m = rec.get("m", {})

    def P(fx, fy):
        return (ox + rx * fx * FH + ux * fy * FH, oy + ry * fx * FH + uy * fy * FH)

    def band(lo, hi, col, half=0.75):
        d.polygon([P(-half, lo), P(half, lo), P(half, hi), P(-half, hi)], fill=col + (70,))

    def line(y, col, half=0.8, w=3):
        d.line([P(-half, y), P(half, y)], fill=col + (255,), width=w)

    e = S["measures"].get("edgeAboveBrow", {}).get("all")
    t = S["measures"].get("topAboveVertex", {}).get("all")
    vy = m.get("vertexEst")
    if e:
        band(e["p25"], e["p75"], (40, 200, 90)); line(e["p10"], (40, 200, 90), w=2); line(e["p90"], (40, 200, 90), w=2)
    if t and vy is not None:
        band(vy + t["p25"], vy + t["p75"], (255, 150, 30)); line(vy + t["p10"], (255, 150, 30), w=2); line(vy + t["p90"], (255, 150, 30), w=2)
        line(vy, (255, 255, 255), half=0.25, w=4)
    line(0, (250, 230, 60), half=0.45, w=2)  # brow
    k = W / im.width
    im = im.resize((W, int(im.height * k)), Image.LANCZOS)
    d2 = ImageDraw.Draw(im)
    d2.rectangle([0, 0, W, 54], fill=(16, 20, 24))
    d2.text((16, 10), label, fill="white", font=font(30))
    return im


def main():
    S = json.load(open(sys.argv[1]))
    before, after = rec_for(sys.argv[2], sys.argv[4]), rec_for(sys.argv[3], sys.argv[4])
    out, title = sys.argv[5], sys.argv[6]
    canvas = Image.new("RGB", (780, 1688), (16, 20, 24))
    d = ImageDraw.Draw(canvas)
    d.text((20, 18), title, fill="white", font=font(32))
    d.text((20, 62), "green: cap edge in 100s of photos", fill=(120, 230, 150), font=font(24))
    d.text((20, 92), "orange: cap top in the photos", fill=(255, 180, 90), font=font(24))
    y = 130
    for rec, lab in ((before, "BEFORE"), (after, "AFTER")):
        if rec is None:
            continue
        p = panel(rec, S, lab)
        canvas.paste(p, (10, y))
        y += p.height + 12
    canvas.save(out, "WEBP", quality=80)
    print(out)


if __name__ == "__main__":
    main()
