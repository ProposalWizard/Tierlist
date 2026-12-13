"""telestrate: draw the analysis on a REAL broadcast still (Harry, 12 Dec 2026: "we actually need the real images too ...
for the actual tactics analysis"). Same yellow / red / white and Poppins ExtraBold as the 3D (play3d.py).

  python3 telestrate.py <in.jpg> <spec.json> <out.jpg>

Output is always 1920x1080 (the still is scaled to fill and centre-cropped). The spec is a JSON list of overlays, in the
INPUT image's pixel coordinates (read them off the still you were given; they are scaled for you):
  {"ring":  [cx, cy, rx], "ry": rx*0.38?}           ellipse on the grass at a man's feet (cx, cy = between his boots)
  {"arrow": [[x, y], [x, y], ...], "dash": false}   3+ points curve through them (Catmull-Rom); head at the last point
  {"zone":  [[x, y], ...]}                          a shaded polygon (translucent fill + outline)
  {"line":  [[x, y], [x, y], ...]}                  straight lines between points with a dot on each (e.g. a back four)
  {"label": [x, y], "text": "..."}                  a box with text, its pointer touching (x, y) (put it above a head)
  {"text":  "caption"}                              the caption bar at the top
Any overlay takes "color": "yellow" (default) | "red" | "white" (line defaults to white).
A small credit "Broadcast still, for analysis" goes bottom-left (inside the area build.py's slow zoom keeps).
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../../..")
FONTS = REPO + "/.recordings/fonts"          # the same fonts play3d.py uses
COL = {"yellow": (255, 214, 60), "red": (233, 40, 60), "white": (255, 255, 255)}   # = play3d.ACOL
DARK = (16, 16, 24); W, H = 1920, 1080; SS = 2   # drawn at 2x, then scaled down (smooth edges)
CREDIT = "Broadcast still, for analysis"

def font(size): return ImageFont.truetype(f"{FONTS}/Poppins-ExtraBold.ttf", int(size))

def smooth(pts, n=12):
    if len(pts) < 3: return [tuple(p) for p in pts]
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (np.array(P[j], float) for j in (i - 1, i, i + 1, i + 2))
        for u in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)))
    return out + [tuple(pts[-1])]

def telestrate(src, spec, credit=True):
    im = src.convert("RGB"); s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    ox, oy = (im.width - W) // 2, (im.height - H) // 2; im = im.crop((ox, oy, ox + W, oy + H))
    if s > 1.5: im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))   # a low-res grab, scaled up
    k = s * SS
    def P(p): return ((p[0] * s - ox) * SS, (p[1] * s - oy) * SS)
    L = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    def lw(px): return int(px * SS)
    for o in spec:
        col = COL.get(o.get("color"), COL["white"] if "line" in o and "color" not in o else COL["yellow"])
        if "zone" in o:
            q = [P(p) for p in o["zone"]]; d.polygon(q, fill=col + (78,)); d.line(q + [q[0]], fill=col + (235,), width=lw(5), joint="curve")
        elif "ring" in o:
            cx, cy, rx = o["ring"]; ry = o.get("ry", rx * 0.38); (X, Y) = P((cx, cy)); RX, RY = rx * k, ry * k
            d.ellipse([X - RX, Y - RY, X + RX, Y + RY], fill=col + (60,))
            d.ellipse([X - RX * 1.35, Y - RY * 1.35, X + RX * 1.35, Y + RY * 1.35], outline=col + (120,), width=lw(4))
            d.ellipse([X - RX - lw(1), Y - RY - lw(1), X + RX + lw(1), Y + RY + lw(1)], outline=DARK + (120,), width=lw(13))
            d.ellipse([X - RX, Y - RY, X + RX, Y + RY], outline=col + (255,), width=lw(8))
        elif "arrow" in o:
            q = [P(p) for p in smooth(o["arrow"])]
            if o.get("dash"):
                acc, on = 0.0, True; segs = []
                for a, b in zip(q, q[1:]):
                    n = max(1, int(math.dist(a, b) / lw(4)))
                    for j in range(n):
                        u0, u1 = j / n, (j + 1) / n; p0 = (a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0); p1 = (a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1)
                        acc += math.dist(p0, p1)
                        if on: segs.append((p0, p1))
                        if acc > lw(22): acc, on = 0.0, not on
                for p0, p1 in segs: d.line([p0, p1], fill=DARK + (150,), width=lw(15))
                for p0, p1 in segs: d.line([p0, p1], fill=col + (255,), width=lw(9))
            else:
                d.line(q, fill=DARK + (150,), width=lw(15), joint="curve"); d.line(q, fill=col + (255,), width=lw(9), joint="curve")
            j = len(q) - 2
            while j > 0 and math.dist(q[j], q[-1]) < lw(14): j -= 1
            (x0, y0), (x1, y1) = q[j], q[-1]; ang = math.atan2(y1 - y0, x1 - x0); sz = lw(30)
            tri = [(x1 + math.cos(ang) * sz, y1 + math.sin(ang) * sz), (x1 + math.cos(ang + 2.5) * sz, y1 + math.sin(ang + 2.5) * sz),
                   (x1 + math.cos(ang - 2.5) * sz, y1 + math.sin(ang - 2.5) * sz)]
            d.polygon(tri, fill=col + (255,), outline=DARK + (200,), width=lw(2))
        elif "line" in o:
            q = [P(p) for p in o["line"]]
            d.line(q, fill=DARK + (140,), width=lw(13)); d.line(q, fill=col + (255,), width=lw(7))
            for a, b in q: r = lw(11); d.ellipse([a - r, b - r, a + r, b + r], fill=col + (255,), outline=DARK + (200,), width=lw(3))
        elif "label" in o:
            X, Y = P(o["label"]); txt = o.get("text", "").upper(); f = font(o.get("size", 44) * SS); w = d.textlength(txt, font=f)
            pad, hgt = lw(20), f.size + lw(26); top = Y - lw(16) - hgt
            x0 = max(lw(20), min(W * SS - lw(20) - w - 2 * pad, X - w / 2 - pad))
            d.polygon([(X - lw(14), top + hgt - 2), (X + lw(14), top + hgt - 2), (X, Y)], fill=col + (255,))
            d.rounded_rectangle([x0, top, x0 + w + 2 * pad, top + hgt], radius=lw(12), fill=col + (255,))
            d.text((x0 + pad + w / 2, top + hgt / 2), txt, font=f, fill=DARK if sum(col) > 450 else (255, 255, 255), anchor="mm")
        elif "text" in o:
            f = font(54 * SS); y = lw(96)
            for ln in wrap(o["text"].upper() if o.get("caps", True) else o["text"], f, W * SS * 0.8, d):
                w = d.textlength(ln, font=f); d.rectangle([W * SS / 2 - w / 2 - lw(22), y - lw(8), W * SS / 2 + w / 2 + lw(22), y + f.size + lw(14)], fill=col + (255,))
                d.text((W * SS / 2, y + f.size / 2 + lw(2)), ln, font=f, fill=DARK, anchor="mm"); y += f.size + lw(26)
    f = font(22 * SS); w = d.textlength(CREDIT, font=f); x, y = lw(104), H * SS - lw(96)   # inside a 1.08 zoom's crop (build.py)
    if credit: d.rounded_rectangle([x - lw(14), y - lw(8), x + w + lw(14), y + f.size + lw(12)], radius=lw(9), fill=(0, 0, 0, 170))
    if credit: d.text((x, y + f.size / 2 + lw(2)), CREDIT, font=f, fill=(255, 255, 255, 235), anchor="lm")
    L = L.resize((W, H), Image.LANCZOS)
    return Image.alpha_composite(im.convert("RGBA"), L).convert("RGB")

def wrap(text, f, maxw, d):
    out, cur = [], ""
    for w in text.split():
        nxt = (cur + " " + w).strip()
        if d.textlength(nxt, font=f) > maxw and cur: out.append(cur); cur = w
        else: cur = nxt
    return out + ([cur] if cur else [])

if __name__ == "__main__":
    if len(sys.argv) != 4: sys.exit(__doc__)
    src, spec, out = sys.argv[1:]
    telestrate(Image.open(src), json.load(open(spec))).save(out, quality=92); print(out)
