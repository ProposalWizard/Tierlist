"""The small printed things: balls, bursts, splinters, coins, figures. Drawn flat at 4x, shrunk. `python bits.py <out> <font.ttf>`"""
import sys, os, math, random, json
from PIL import Image, ImageDraw, ImageFont
out, font = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); S = 4
C = dict(navy="#1c2442", cream="#fbf0d6", white="#fffaf0", tomato="#e8432e", mustard="#f6b52e", gold="#ffc93c", sky="#9fd3e0", blue="#2d73bd", wood="#d3954f", plank="#b5743a", lime="#c8e63c", teal="#2aa198", brick="#c4573b", stone="#d9c9a5")
def new(w, h): im = Image.new("RGBA", (w * S, h * S)); return im, ImageDraw.Draw(im)
def keep(im, name): im.resize((im.width // S, im.height // S), Image.LANCZOS).save(f"{out}/{name}.png")
def poly(d, pts, fill, line=2.5): p = [(x * S, y * S) for x, y in pts]; d.polygon(p, fill=C.get(fill, fill)); line and d.line(p + [p[0], p[1]], fill=C["navy"], width=int(line * S), joint="curve")
def dots(im, mask, col, pitch=5, r=1.7):
    o = Image.new("RGBA", im.size); d = ImageDraw.Draw(o)
    for j in range(0, im.height // S + pitch, pitch):
        for i in range(0, im.width // S + pitch, pitch): x = (i + (pitch / 2 if (j // pitch) % 2 else 0)) * S; y = j * S; d.ellipse((x - r * S, y - r * S, x + r * S, y + r * S), fill=C.get(col, col))
    a = Image.new("RGBA", im.size); a.paste(o, (0, 0), mask); im.alpha_composite(a)
# the ball, eight turns
for k in range(8):
    im, d = new(44, 44); d.ellipse((3 * S, 3 * S, 41 * S, 41 * S), fill=C["white"], outline=C["navy"], width=3 * S); a = k / 8 * math.tau
    m = Image.new("L", im.size); q = ImageDraw.Draw(m); q.ellipse((5 * S, 5 * S, 39 * S, 39 * S), fill=255); p = Image.new("RGBA", im.size); e = ImageDraw.Draw(p)
    for x, y, r in [(0, 0, 7.5)] + [(math.cos(a + i * math.tau / 5) * 15.5, math.sin(a + i * math.tau / 5) * 15.5, 6.5) for i in range(5)]: e.regular_polygon((int((22 + x) * S), int((22 + y) * S), int(r * S)), 5, rotation=-math.degrees(a) + (36 if x or y else 0), fill=C["navy"])
    for i in range(5): t = a + i * math.tau / 5; e.line([(22 * S, 22 * S), ((22 + math.cos(t) * 15) * S, (22 + math.sin(t) * 15) * S)], fill=C["navy"], width=int(1.6 * S))
    im.paste(p, (0, 0), Image.composite(p.getchannel("A"), Image.new("L", im.size), m)); keep(im, f"ball{k}")
def burst(name, size, n, inner, outer, mid, seed, jag=0.25):
    R = random.Random(seed); im, d = new(size, size); c = size / 2
    def ring(k): R.seed(seed); return [(c + math.cos(i / (2 * n) * math.tau) * (size * 0.48 * k * (1 - jag * R.random()) if i % 2 == 0 else size * 0.48 * k * inner), c + math.sin(i / (2 * n) * math.tau) * (size * 0.48 * k * (1 - jag * R.random()) if i % 2 == 0 else size * 0.48 * k * inner)) for i in range(2 * n)]
    poly(d, ring(1), outer, 3); poly(d, ring(0.68), mid, 0); poly(d, ring(0.36), "white", 0); keep(im, name)
burst("burst0", 110, 9, 0.55, "tomato", "gold", 4); burst("burst1", 110, 11, 0.58, "gold", "cream", 8); burst("burst2", 190, 13, 0.6, "tomato", "gold", 15, 0.35); burst("burst3", 90, 8, 0.5, "sky", "white", 3)
def puff(name, size, col, seed):
    R = random.Random(seed); im, d = new(size, size); c = size / 2; b = [(c + math.cos(a) * size * 0.2, c + math.sin(a) * size * 0.16, size * R.uniform(0.17, 0.25)) for a in [i / 6 * math.tau for i in range(6)]] + [(c, c, size * 0.24)]
    for x, y, r in b: d.ellipse(((x - r - 1.3) * S, (y - r - 1.3) * S, (x + r + 1.3) * S, (y + r + 1.3) * S), fill=C["navy"])
    for x, y, r in b: r -= 1.3; d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=C.get(col, col))
    m = Image.new("L", im.size); q = ImageDraw.Draw(m)
    for x, y, r in b: r -= 2; q.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=255)
    q.ellipse(((c - size * 0.62) * S, (c - size * 0.72) * S, (c + size * 0.28) * S, (c + size * 0.18) * S), fill=0); dots(im, m, "#1c244266"); keep(im, name)
puff("puff0", 84, "cream", 1); puff("puff1", 84, "stone", 5); puff("smoke0", 120, "tomato", 2); puff("smoke1", 120, "#f07a5f", 7); puff("steam", 70, "white", 4)
for i, (c, p) in enumerate([("wood", [(2, 8), (30, 2), (34, 9), (5, 16)]), ("plank", [(3, 3), (22, 6), (27, 14), (6, 12)]), ("cream", [(3, 4), (17, 3), (19, 15), (5, 16)]), ("tomato", [(3, 5), (24, 2), (25, 11), (8, 15)]), ("brick", [(3, 4), (16, 3), (17, 12), (4, 13)]), ("mustard", [(3, 3), (20, 5), (18, 13), (5, 14)])]): im, d = new(38, 20); poly(d, p, c, 2.2); keep(im, f"bit{i}")
for k, w in enumerate((1, 0.72, 0.2, 0.72)): im, d = new(40, 40); d.ellipse(((20 - 17 * w) * S, 3 * S, (20 + 17 * w) * S, 37 * S), fill=C["gold"], outline=C["navy"], width=3 * S); w > 0.3 and d.ellipse(((20 - 10 * w) * S, 10 * S, (20 + 10 * w) * S, 30 * S), fill=C["mustard"], outline=C["navy"], width=int(1.4 * S)); keep(im, f"coin{k}")
def star(name, size, col, line=3, k=0.5): im, d = new(size, size); c = size / 2; r = c - line; poly(d, [(c + math.sin(i / 10 * math.tau) * (r if i % 2 == 0 else r * k), c + size * 0.03 - math.cos(i / 10 * math.tau) * (r if i % 2 == 0 else r * k)) for i in range(10)], col, line); keep(im, name)
star("star", 44, "sky"); star("gstar", 64, "gold", 4); star("nostar", 64, "#1c244255", 0); star("spark", 30, "white", 2, 0.3)
im, d = new(44, 44); d.rounded_rectangle((4 * S, 12 * S, 40 * S, 33 * S), 7 * S, fill=C["gold"], outline=C["navy"], width=3 * S); [d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=C["mustard"]) for x, y, r in ((13, 19, 2.5), (22, 26, 3), (31, 19, 2.4), (29, 27, 1.8))]; keep(im, "sponge")
im, d = new(28, 28); poly(d, [(10, 3), (18, 3), (18, 10), (25, 10), (25, 18), (18, 18), (18, 25), (10, 25), (10, 18), (3, 18), (3, 10), (10, 10)], "lime", 2); keep(im, "plus")
im, d = new(18, 26); poly(d, [(9, 2), (15, 14), (13, 21), (9, 23), (5, 21), (3, 14)], "sky", 2); keep(im, "drop")
im, d = new(60, 30); d.ellipse((1 * S, 1 * S, 59 * S, 29 * S), fill="#1c244270"); keep(im, "shade")
def ringpic(name, col, fill): im, d = new(256, 256); d.ellipse((6 * S, 6 * S, 250 * S, 250 * S), fill=fill, outline=C["navy"], width=7 * S); d.ellipse((9 * S, 9 * S, 247 * S, 247 * S), outline=C[col], width=8 * S); keep(im, name)
ringpic("ring-sponge", "lime", "#c8e63c40"); ringpic("ring-roar", "gold", "#ffc93c48"); ringpic("ring-smoke", "tomato", "#e8432e40"); ringpic("ring-range", "white", "#fffaf026"); ringpic("ring-near", "tomato", "#e8432e30")
im, d = new(8, 8); d.rectangle((0, 0, 32, 32), fill="#ffffff"); keep(im, "white")
im, d = new(160, 103); poly(d, [(80, 2), (158, 51.5), (80, 101), (2, 51.5)], "#ffffffb0", 0); p = [(80 * S, 4 * S), (155 * S, int(51.5 * S)), (80 * S, 99 * S), (5 * S, int(51.5 * S)), (80 * S, 4 * S)]; d.line(p, fill="#ffffff", width=5 * S, joint="curve"); keep(im, "dia")
import random as _r
for i in range(6):   # what grows in the grass: blades, daisies, clover, a worn patch
    q = _r.Random(i + 5); im, d = new(70, 46)
    if i < 2:
        for k in range(5): x = 20 + k * 7 + q.random() * 3; d.line([(x * S, 34 * S), ((x + q.uniform(-5, 5)) * S, (20 + q.random() * 6) * S)], fill="#4f8a3c", width=int(2.6 * S))
    elif i < 4:
        for k in range(4 + i): x, y = 12 + q.random() * 46, 10 + q.random() * 26; d.ellipse([(x - 3.4) * S, (y - 2.6) * S, (x + 3.4) * S, (y + 2.6) * S], fill="#fffaf0"); d.ellipse([(x - 1.3) * S, (y - 1) * S, (x + 1.3) * S, (y + 1) * S], fill="#f6b52e")
    else:
        for k in range(16): x, y = 8 + q.random() * 54, 8 + q.random() * 30; e = 1 + q.random() * 2.4; d.ellipse([(x - e) * S, (y - e * .7) * S, (x + e) * S, (y + e * .7) * S], fill="#86a94b")
    keep(im, f"tuft{i}")
im, d = new(48, 60)   # a pointer
poly(d, [(24, 57), (4, 27), (16, 27), (16, 4), (32, 4), (32, 27), (44, 27)], "gold", 3.5); keep(im, "arrow")
im, d = new(44, 44); d.ellipse((4 * S, 4 * S, 40 * S, 40 * S), fill=C["tomato"], outline=C["navy"], width=3 * S); [d.line([(14 * S, a * S), (30 * S, (44 - a) * S)], fill=C["white"], width=5 * S) for a in (14, 30)]; keep(im, "bad")
im, d = new(56, 44); poly(d, [(4, 16), (16, 16), (36, 4), (36, 40), (16, 28), (4, 28)], "cream", 3); [d.arc(((30 + k * 6) * S, (22 - 8 - k * 4) * S, (40 + k * 6) * S, (22 + 8 + k * 4) * S), -60, 60, fill=C["navy"], width=3 * S) for k in (0, 1)]; keep(im, "horn")
im, d = new(40, 52); poly(d, [(12, 16), (28, 16), (28, 48), (12, 48)], "tomato", 3); poly(d, [(12, 24), (28, 24), (28, 32), (12, 32)], "white", 2); d.ellipse((6 * S, 2 * S, 24 * S, 16 * S), fill=C["tomato"], outline=C["navy"], width=2 * S); d.ellipse((18 * S, 3 * S, 35 * S, 17 * S), fill="#f07a5f", outline=C["navy"], width=2 * S); keep(im, "can")
# figures for damage and loot
F = ImageFont.truetype(font, 34 * S)
for c, n in [(str(i), str(i)) for i in range(10)] + [("+", "plus2"), ("£", "pound"), ("-", "minus"), ("!", "bang"), ("x", "times")]:
    b = F.getbbox(c, stroke_width=int(3.5 * S)); w = (b[2] - b[0]) // S + 2; im, d = new(w, 46); d.text((-b[0] + S, 2 * S), c, font=F, fill=C["white"], stroke_width=int(3.5 * S), stroke_fill=C["navy"]); keep(im, f"n-{n}")
def word(name, text, col, size=40):
    G = ImageFont.truetype(font, size * S); b = G.getbbox(text, stroke_width=int(5 * S)); im, d = new((b[2] - b[0]) // S + 6, (b[3] - b[1]) // S + 6); d.text((3 * S - b[0], 3 * S - b[1]), text, font=G, fill=C["navy"], stroke_width=int(5 * S), stroke_fill=C["navy"]); d.text((3 * S - b[0], 1 * S - b[1]), text, font=G, fill=C[col]); im = im.rotate(6, expand=True, resample=Image.BICUBIC); keep(im.crop((0, 0, im.width // S * S, im.height // S * S)), name)
word("w-smash", "SMASH!", "gold"); word("w-offside", "OFFSIDE!", "gold"); word("w-thud", "THUD!", "cream", 30); word("w-in", "YOU'RE IN!", "lime", 52); word("w-boing", "BOOF!", "gold", 34)
