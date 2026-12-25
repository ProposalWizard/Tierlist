#!/usr/bin/env python3
"""Thumbnail rounds of 25 Dec 2026 for four long videos (thumbnail-lab skill): PL Past & Present Imperialism,
UCL Imperialism, ChatGPT vs Claude make FM27, and the Mbappé chop rescue.

    python3 thumb_rounds_1225.py [pl ucl fm mb]     renders to .recordings/thumbs/<slug>/lab/<id>.jpg
                                                    and writes each video folder's lab json

No paid tools, no AI faces. Harry and players are real stills cut out (never changed); the maps are our own island
geometry with every club still holding its own land (nothing from a locked war is read). Game screens in the FM27
set are PLACEHOLDER boxes until the two games exist. Images stay in .recordings/.
"""
import json, os, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import thumb_feed_make as tf  # noqa: E402

REPO = tf.REPO
R = os.path.join(REPO, ".recordings") + "/"
T = R + "thumbs/"
VIDEOS = os.path.join(REPO, "docs/marketing/videos")
W, H = 1280, 720
BLACK, GREEN, YELLOW, RED, WHITE = "#0b0c10", "#3bcf53", "#ffd21f", "#e8262b", "#ffffff"
CLAUDE, GPT = "#d97757", "#10a37f"


# ---------------------------------------------------------------- drawing helpers
def flat(c):
    return Image.new("RGBA", (W, H), tf.rgb(c))


def grad(a, b, horizontal=False):
    s = Image.new("RGB", (1, 2))
    s.putpixel((0, 0), tf.rgb(a)[:3]); s.putpixel((0, 1), tf.rgb(b)[:3])
    if horizontal:
        return s.rotate(90, expand=True).resize((W, H), Image.BILINEAR).convert("RGBA")
    return s.resize((W, H), Image.BILINEAR).convert("RGBA")


def glow(im, cx, cy, r, colour, a=150):
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(L).ellipse([cx - r, cy - r, cx + r, cy + r], fill=tf.rgb(colour, a))
    im.alpha_composite(L.filter(ImageFilter.GaussianBlur(r * 0.45)))
    return im


def sky():
    im = grad("#8fd6ff", "#0b72c9")
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L); rnd = random.Random(3)
    for _ in range(46):
        x, y, r = rnd.randint(-60, 1340), rnd.randint(-30, 250), rnd.randint(25, 80)
        d.ellipse([x - r * 1.7, y - r * .7, x + r * 1.7, y + r * .7], fill=(255, 255, 255, 120))
    im.alpha_composite(L.filter(ImageFilter.GaussianBlur(14)))
    return im


def night():
    im = grad("#101a4a", "#04061a")
    glow(im, 180, 40, 330, "#3b6cff", 120); glow(im, 1100, 60, 330, "#3b6cff", 120)
    return im


def sepia(c):
    a = c.getchannel("A")
    g = ImageOps.colorize(ImageOps.grayscale(c.convert("RGB")), "#2a1c0e", "#f1dcb0").convert("RGBA")
    g.putalpha(a)
    return g


CACHE = {}


def load(p):
    if p not in CACHE:
        c = Image.open(p).convert("RGBA")
        bb = c.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
        CACHE[p] = c.crop(bb)
    return CACHE[p]


def harry(n):
    c = load(T + "_harry/" + n + ".cut.png")
    return c.crop((0, 0, c.width, int(c.height * .93)))      # the print on his shirt stays out of frame


def player(n):
    if n == "haaland":
        return load(R + "pl-images/players/haaland_cut.png")
    if n == "bruno":
        return load(R + "pl-images/players/bruno_cut.png")
    if n == "mbrm":   # Real Madrid kit (the kit of the story)
        return load(R + "v32long/photos/cut_mbappe_rm.png")
    return load(T + "_cuts/" + n + ".cut.png")


def put(im, c, h, cx, bottom=720, flip=False, old=False, halo=None, shadow=True, sharp=True, crop=None, tilt=0):
    """A real cut-out, resized only (no change to the face). crop = share of the height kept from the top."""
    if crop:
        c = c.crop((0, 0, c.width, int(c.height * crop)))
    k = h / c.height
    c = c.resize((max(1, int(c.width * k)), int(h)), Image.LANCZOS)
    if sharp and k > 1.15:
        a = c.getchannel("A")
        c = c.convert("RGB").filter(ImageFilter.UnsharpMask(2, 60, 2)).convert("RGBA"); c.putalpha(a)
    if old:
        c = sepia(c)
    if flip:
        c = ImageOps.mirror(c)
    if tilt:
        c = c.rotate(tilt, expand=True, resample=Image.BICUBIC)
    x, y = int(cx - c.width / 2), int(bottom - c.height)
    if shadow or halo:
        pad = 60
        m = Image.new("L", (c.width + 2 * pad, c.height + 2 * pad), 0)
        m.paste(c.getchannel("A"), (pad, pad))
        col = tf.rgb(halo)[:3] if halo else (0, 0, 0)
        s = Image.new("RGBA", m.size, col + (0,))
        s.putalpha(m.filter(ImageFilter.GaussianBlur(22 if halo else 16)).point(lambda v: min(255, int(v * (1.3 if halo else .7)))))
        paste(im, s, x - pad + (0 if halo else 10), y - pad + (0 if halo else 12))
    paste(im, c, x, y)


def paste(im, c, x, y):
    L = Image.new("RGBA", im.size, (0, 0, 0, 0))
    L.paste(c, (x, y))
    im.alpha_composite(L)


def txt(im, t, x, y, size=120, color=WHITE, font="black", anchor="tl", stroke=8, box=None, w=1240, tilt=0, drop=True):
    tf.text(im, dict(t=t, x=x, y=y, size=size, color=color, font=font, anchor=anchor, stroke=0 if box else stroke,
                     box=box, w=w, tilt=tilt, drop=drop))


def arrow(im, a, b, color=WHITE, w=18, bend=0):
    tf.arrows(im, {"arrows": [{"from": list(a), "to": list(b), "bend": bend, "w": w, "color": color}]})


def ring(im, x, y, r, color=YELLOW, w=12):
    d = ImageDraw.Draw(im)
    d.ellipse([x - r - 5, y - r - 5, x + r + 5, y + r + 5], outline=(0, 0, 0, 255), width=w + 10)
    d.ellipse([x - r, y - r, x + r, y + r], outline=tf.rgb(color), width=w)


def crown(im, cx, bottom, w=230, tilt=-10):
    h = int(w * .66)
    L = Image.new("RGBA", (w + 20, h + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    pts = [(10, h), (10, h * .12), (w * .28, h * .52), (w * .5 + 10, 8), (w * .72, h * .52), (w + 10, h * .12), (w + 10, h)]
    d.polygon(pts, fill=(255, 205, 40, 255), outline=(120, 70, 0, 255), width=6)
    d.rectangle([10, h - h * .22, w + 10, h], fill=(235, 170, 20, 255), outline=(120, 70, 0, 255), width=5)
    for i, col in enumerate(((220, 30, 50), (30, 110, 230), (220, 30, 50))):
        x = 10 + w * (.22 + .28 * i)
        d.ellipse([x - 12, h - h * .2, x + 12, h - h * .2 + 24], fill=col + (255,))
    L = L.rotate(tilt, expand=True, resample=Image.BICUBIC)
    paste(im, L, int(cx - L.width / 2), int(bottom - L.height))


def icon(im, name, cx, cy, size, tile=None):
    if tile:
        d = ImageDraw.Draw(im)
        r = size * .78
        d.rounded_rectangle([cx - r, cy - r, cx + r, cy + r], int(r * .35), fill=tf.rgb(tile), outline=(255, 255, 255, 255), width=8)
    c = Image.open(T + "_logos/" + name + ".png").convert("RGBA").resize((int(size), int(size)), Image.LANCZOS)
    paste(im, c, int(cx - size / 2), int(cy - size / 2))


# ---------------------------------------------------------------- badges and the island
BM = {k: json.load(open(R + k + "/map.json")) for k in ("badges-pl", "badges-ucl")}


def badge(im, club, cx, cy, size, kit="badges-pl", old=False, disc=True, tag=None):
    b = load(R + kit + "/trim/" + BM[kit][club]["file"])
    if disc:
        r = size * .66
        L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(L).ellipse([cx - r + 6, cy - r + 10, cx + r + 6, cy + r + 10], fill=(0, 0, 0, 110))
        im.alpha_composite(L.filter(ImageFilter.GaussianBlur(7)))
        ImageDraw.Draw(im).ellipse([cx - r, cy - r, cx + r, cy + r], fill=(245, 236, 214, 255) if old else (255, 255, 255, 255),
                                   outline=(20, 20, 20, 255), width=max(3, int(size * .04)))
    k = size / max(b.size)
    b = b.resize((int(b.width * k), int(b.height * k)), Image.LANCZOS)
    if old:
        b = sepia(b)
    paste(im, b, int(cx - b.width / 2), int(cy - b.height / 2))
    if tag:
        txt(im, tag, cx, cy + size * .5, size=int(size * .3), anchor="tc", box="#111111", color=WHITE, drop=False)


PLS = json.load(open(R + "pl-past-present/scene/scene.json"))
UCS = json.load(open(R + "ucl-imperialism/style-v5/work/scene.json"))
NEON = ["#e8202a", "#1d63e0", "#2fc44a", "#ffd21f", "#e0269b", "#8a3ff0", "#ff7a1a", "#17c3d6"]


def island(im, scene, box, group, colours, depth=30, border=6, shade=None):
    """Our own island drawn from its cell shapes. group(cell) -> key; colours[key] = hex. Borders only between
    different keys. Returns {key: (x, y)} centres and a cell-id -> (x, y) map, in canvas pixels."""
    xs = [p[0] for p in scene["coast"]]; ys = [p[1] for p in scene["coast"]]
    bx, by, bw, bh = box
    sx, sy = bw / (max(xs) - min(xs)), (bh - depth) / (max(ys) - min(ys))
    S = 2
    tr = lambda p, dy=0: (((p[0] - min(xs)) * sx + bx) * S, ((p[1] - min(ys)) * sy + by + dy) * S)
    L = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    keys = {c["id"]: group(c) for c in scene["cells"]}
    coast = scene["coast"]
    sh = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    ImageDraw.Draw(sh).polygon([tr(p, depth + 22) for p in coast], fill=(0, 20, 60, 130))
    L.alpha_composite(sh.filter(ImageFilter.GaussianBlur(30)))
    def mask(dy):
        m = Image.new("L", L.size, 0)
        ImageDraw.Draw(m).polygon([tr(p, dy) for p in coast], fill=255)
        return m
    top = Image.new("RGBA", L.size, (0, 0, 0, 0)); d = ImageDraw.Draw(top)
    for c in scene["cells"]:
        col = tf.rgb(colours[keys[c["id"]]])
        d.polygon([tr(p) for p in c["poly"]], fill=col, outline=col)
    for e in scene["edges"]:
        if e["a"] in keys and e["b"] in keys and keys[e["a"]] != keys[e["b"]]:
            d.line([tr(p) for p in e["pts"]], fill=(10, 10, 10, 255), width=(border + 4) * S, joint="curve")
            d.line([tr(p) for p in e["pts"]], fill=(255, 255, 255, 255), width=border * S, joint="curve")
    top.putalpha(mask(0))
    # the side of the slab: the same colours, darker, pushed down
    side = Image.new("RGBA", L.size, (0, 0, 0, 0))
    dark = top.point(lambda v: int(v * .55)); dark.putalpha(top.getchannel("A"))
    for dy in range(depth * S, 0, -4):
        side.paste(dark, (0, dy), dark)
    L.alpha_composite(side); L.alpha_composite(top)
    d = ImageDraw.Draw(L)
    ring_ = [tr(p) for p in coast]
    d.line(ring_ + ring_[:1], fill=(10, 10, 10, 255), width=(border + 4) * S, joint="curve")
    d.line(ring_ + ring_[:1], fill=(255, 255, 255, 255), width=border * S, joint="curve")
    L = L.resize((W, H), Image.LANCZOS)
    if shade:
        L = shade(L)
    im.alpha_composite(L)
    at = {c["id"]: (tr((c["cx"], c["cy"]))[0] / S, tr((c["cx"], c["cy"]))[1] / S) for c in scene["cells"]}
    acc = {}
    for c in scene["cells"]:
        a = acc.setdefault(keys[c["id"]], [0, 0, 0])
        w = c.get("area", 1)
        a[0] += at[c["id"]][0] * w; a[1] += at[c["id"]][1] * w; a[2] += w
    return {k: (v[0] / v[2], v[1] / v[2]) for k, v in acc.items()}, at


def quad(scene):
    xs = [p[0] for p in scene["coast"]]; ys = [p[1] for p in scene["coast"]]
    mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    return lambda c: (0 if c["cx"] < mx else 1) + (0 if c["cy"] < my else 2)


def four(im, scene, box, clubs, kit="badges-pl", cols=("#e8202a", "#1d63e0", "#2fc44a", "#ffd21f"), bsize=None,
         arrows=True, centre=None, old=()):
    """Pazjor's layout: four big lands, a badge in each, arrows into the middle."""
    at, _ = island(im, scene, box, quad(scene), dict(enumerate(cols)), depth=34, border=8)
    bx, by, bw, bh = box
    mid = (bx + bw / 2, by + bh / 2 - 17)
    bsize = bsize or bw * .17
    for i, club in enumerate(clubs):
        x, y = at[i]
        x, y = x + (x - mid[0]) * .1, y + (y - mid[1]) * .06
        if arrows:
            v = (mid[0] - x, mid[1] - y)
            arrow(im, (x + v[0] * .30, y + v[1] * .30), (x + v[0] * .84, y + v[1] * .84), w=11)
        badge(im, club, x, y, bsize, kit, old=i in old)
    if centre == "trophy":
        put(im, player_trophy(), bh * .46, mid[0], mid[1] + bh * .23, shadow=True)
    elif centre:
        txt(im, centre, mid[0], mid[1] - 55, size=110, anchor="tc")
    return at


def player_trophy():
    """The project's cup, with the red and blue ribbons turned white so no club is hinted as winner."""
    if "cup" not in CACHE:
        c = load(R + "statics/photos/cut_trophy.png")
        h, sat, v = c.convert("RGB").convert("HSV").split()
        m = sat.point(lambda x: 255 if x > 110 else 0)
        silver = ImageOps.grayscale(c.convert("RGB")).point(lambda x: min(255, int(x * 1.1 + 120))).convert("RGB")
        out = Image.composite(silver, c.convert("RGB"), m).convert("RGBA"); out.putalpha(c.getchannel("A"))
        CACHE["cup"] = out
    return CACHE["cup"]


def full_map(im, scene, box, kit="badges-pl", bsize=44, colours=None):
    cells = {c["id"]: c for c in scene["cells"]}
    if colours is None:
        colours = {i: c.get("col") or c["c1"] for i, c in cells.items()}
    _, at = island(im, scene, box, lambda c: c["id"], colours, depth=26, border=4)
    for i, c in cells.items():
        if c["key"] in BM[kit]:
            badge(im, c["key"], at[i][0], at[i][1], bsize, kit, old=c["key"].endswith(" Past"), disc=True)
    return at


def bright(scene):
    ids = [c["id"] for c in scene["cells"]]
    cols = ["#e8202a", "#1d63e0", "#2fc44a", "#ffd21f", "#e0269b", "#8a3ff0", "#ff7a1a", "#17c3d6"]
    taken = {}
    for i in ids:
        used = {taken.get(j) for j in scene["adj"][i]}
        free = [x for x in cols if x not in used] or cols
        taken[i] = free[i % len(free)]
    return taken


# ---------------------------------------------------------------- PL Past & Present
def pl():
    four_clubs = ["Man United Present", "Chelsea Present", "Arsenal Present", "Man City Present"]
    O = []
    def opt(i, rnd, idea, words):
        def wrap(f):
            O.append((i, rnd, idea, words, f)); return f
        return wrap

    def cunha(im, top, box, size=128):
        txt(im, top, 52, 86, size=size, stroke=0, w=690)
        txt(im, box, 52, 388, size=68, box=GREEN, color=BLACK, w=600, drop=False)

    @opt("p01", "R1 Cunha", "Pixel layout of thumb_C.jpg (6.2%), Harry on the right", "PAST v PRESENT / IMPERIALISM")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#1c2230", 230); put(im, harry("excited"), 640, 950); cunha(im, "PAST v|PRESENT", "IMPERIALISM"); return im

    @opt("p02", "R1 Cunha", "Cunha words, our island in the player's place", "PAST v PRESENT / IMPERIALISM")
    def _():
        im = flat(BLACK); glow(im, 930, 380, 430, "#1c2a48", 230)
        four(im, PLS, (600, 150, 660, 450), ["Man United Past", "Arsenal Present", "Liverpool Past", "Man City Present"], old=(0, 2), arrows=False)
        cunha(im, "PAST v|PRESENT", "IMPERIALISM"); return im

    @opt("p03", "R2 copies", "Copy Pazjor PREMIER LEAGUE IMPERIALISM (qFT608EqQpQ): sky, 4-land island, arrows, host right", "PAST v PRESENT")
    def _():
        im = sky(); four(im, PLS, (20, 185, 870, 505), four_clubs); txt(im, "PAST v PRESENT", 455, 34, size=104, anchor="tc", stroke=10)
        put(im, harry("excited"), 620, 1068); return im

    @opt("p04", "R2 copies", "Copy Pazjor 'Last Player Standing' (9.5M): huge face left, crown, island right", "PAST v NOW")
    def _():
        im = flat("#63bdf2"); four(im, PLS, (420, 120, 835, 560), four_clubs, centre=None)
        put(im, harry("grin"), 700, 250); crown(im, 252, 108, 230); txt(im, "PAST v NOW", 840, 14, size=96, anchor="tc"); return im

    @opt("p05", "R2 copies", "Copy Pazjor Past & Present Football (4.5M): full players standing on the island", "THEN v NOW")
    def _():
        im = sky(); island(im, PLS, (330, 350, 930, 345), quad(PLS), dict(enumerate(["#e8202a", "#1d63e0", "#2fc44a", "#ffd21f"])), depth=34, border=8)
        put(im, player("henry"), 470, 530, 660, old=True); put(im, player("bruno"), 480, 1110, 660); put(im, player("haaland"), 470, 875, 650)
        put(im, harry("ooh"), 600, 175); txt(im, "THEN v NOW", 810, 20, size=112, anchor="tc"); return im

    @opt("p06", "R2 copies", "Copy ROBERT PG historical map (4.6M): badges on the map, one legend and one star flanking", "PAST / NOW")
    def _():
        im = flat("#0f4f8f"); full_map(im, PLS, (60, 20, 1160, 670), bsize=52, colours=bright(PLS))
        put(im, player("henry"), 600, 185, old=True, halo=WHITE); put(im, player("haaland"), 590, 1110, halo=WHITE)
        txt(im, "PAST", 40, 590, size=104, box="#6d4a22"); txt(im, "NOW", 1240, 590, size=104, box=RED, anchor="tr"); return im

    @opt("p07", "R2 copies", "Copy Bordeaux '138 TEAMS' (855k): whole map, giant count, host right", "40 TEAMS")
    def _():
        im = grad("#1668d9", "#0a2d6b"); full_map(im, PLS, (15, 20, 960, 600), bsize=50, colours=bright(PLS))
        put(im, harry("ooh"), 700, 1085); txt(im, "40 TEAMS", 30, 520, size=190, color=YELLOW, font="anton", stroke=12, w=830); return im

    @opt("p08", "R2 copies", "Copy MoreCrunch 'Last Player Standing' (2.8M): heads in the lands, arrows to the middle", "THEN v NOW")
    def _():
        im = sky(); at, _a = island(im, PLS, (440, 40, 820, 650), quad(PLS), dict(enumerate(["#e8202a", "#1d63e0", "#2fc44a", "#ffd21f"])), depth=34, border=8)
        for k, (p, old) in enumerate((("henry", True), ("haaland", False), ("cantona", True), ("bruno", False))):
            x, y = at[k]; put(im, player(p), 245, x, y + 122, old=old, crop=.55 if p in ("henry", "haaland", "bruno") else .8, halo=WHITE)
        for k in range(4):
            x, y = at[k]; v = (850 - x, 350 - y); arrow(im, (x + v[0] * .55, y + v[1] * .55), (x + v[0] * .85, y + v[1] * .85))
        put(im, harry("ooh"), 700, 230); return im

    def halves(L):
        a = L.crop((0, 0, 640, H))
        L.paste(sepia(a), (0, 0))
        return L

    def split_island(im, box=(30, 190, 1220, 500)):
        cells = bright(PLS)
        island(im, PLS, box, lambda c: c["id"], cells, depth=34, border=4, shade=halves)
        ImageDraw.Draw(im).line([(640, 0), (640, 720)], fill=(255, 255, 255, 255), width=16)

    @opt("p09", "R3 past v present", "The whole island cut in two: left half old brown, right half colour; a legend and a star", "PAST | NOW")
    def _():
        im = grad("#3b2a18", "#1a120a"); r = grad("#8fd6ff", "#0b72c9"); im.paste(r.crop((640, 0, W, H)), (640, 0)); split_island(im)
        put(im, player("henry"), 560, 250, old=True, halo=WHITE); put(im, player("haaland"), 560, 1040, halo=WHITE)
        txt(im, "PAST", 320, 18, size=150, anchor="tc"); txt(im, "NOW", 960, 18, size=150, anchor="tc"); return im

    @opt("p10", "R3 past v present", "Same split, Harry in the middle as the judge", "PAST | NOW")
    def _():
        im = grad("#3b2a18", "#1a120a"); r = grad("#8fd6ff", "#0b72c9"); im.paste(r.crop((640, 0, W, H)), (640, 0)); split_island(im)
        badge(im, "Arsenal Past", 240, 390, 210, old=True); badge(im, "Arsenal Present", 1040, 390, 210)
        put(im, harry("ooh"), 540, 640); txt(im, "PAST", 270, 18, size=150, anchor="tc"); txt(im, "NOW", 1010, 18, size=150, anchor="tc"); return im

    @opt("p11", "R3 past v present", "Two giant men and two words, the island only a base", "THEN / NOW")
    def _():
        im = grad("#3a2914", "#120c06"); r = grad("#d6202a", "#4a0508")
        m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon([(700, 0), (W, 0), (W, H), (580, H)], fill=255); im.paste(r, (0, 0), m)
        put(im, player("henry"), 760, 330, 800, old=True, halo="#f1dcb0"); put(im, player("haaland"), 720, 965, 760, halo=WHITE)
        txt(im, "THEN", 30, 540, size=150); txt(im, "NOW", 1250, 540, size=150, anchor="tr", color=YELLOW); return im

    @opt("p12", "R3 past v present", "One club against itself: the same badge old and new, Harry deciding", "PAST v NOW")
    def _():
        im = sky(); island(im, PLS, (30, 250, 840, 430), lambda c: 0 if c["cx"] < 800 else 1, {0: "#8a5a32", 1: "#e8202a"}, depth=36, border=10)
        badge(im, "Arsenal Past", 250, 440, 230, old=True, tag="PAST"); badge(im, "Arsenal Present", 660, 440, 230, tag="NOW")
        arrow(im, (385, 440), (500, 440), color=YELLOW, w=22); arrow(im, (525, 505), (410, 505), color=YELLOW, w=22)
        txt(im, "WHO WINS?", 455, 30, size=130, anchor="tc"); put(im, harry("ooh"), 640, 1075); return im

    @opt("p13", "R3 past v present", "The video's own CIVIL WAR card: one club's two lands clash", "CIVIL WAR")
    def _():
        im = grad("#57090c", "#0d0203"); island(im, PLS, (60, 210, 830, 470), lambda c: 0 if c["cx"] < 800 else 1, {0: "#8a5a32", 1: "#c8161d"}, depth=36, border=14)
        badge(im, "Man United Past", 260, 430, 240, old=True, tag="PAST"); badge(im, "Man United Present", 690, 430, 240, tag="NOW")
        txt(im, "CIVIL WAR", 465, 26, size=150, anchor="tc", color=YELLOW, stroke=10); put(im, harry("ooh"), 640, 1120, halo=RED); return im

    @opt("p14", "R3 words", "p03 layout, words THEN v NOW, face with the surprised mouth", "THEN v NOW")
    def _():
        im = sky(); four(im, PLS, (20, 185, 870, 505), four_clubs); txt(im, "THEN v NOW", 455, 26, size=128, anchor="tc", stroke=11)
        put(im, harry("ooh"), 620, 1068); return im

    @opt("p15", "R3 words", "p03 layout, words LEGENDS v TODAY", "LEGENDS v TODAY")
    def _():
        im = sky(); four(im, PLS, (20, 185, 870, 505), ["Man United Past", "Chelsea Present", "Arsenal Past", "Man City Present"], old=(0, 2))
        txt(im, "LEGENDS v TODAY", 455, 40, size=92, anchor="tc", stroke=10, w=900); put(im, harry("excited"), 620, 1068); return im

    @opt("p16", "R3 readability", "p03 with half the lands aged brown: past and present inside the four-land map", "PAST v PRESENT")
    def _():
        im = sky(); four(im, PLS, (20, 185, 870, 505), ["Arsenal Past", "Arsenal Present", "Man United Present", "Man United Past"],
                         cols=("#8a5a32", "#e8202a", "#c8161d", "#6e4626"), old=(0, 3))
        txt(im, "PAST v PRESENT", 455, 34, size=104, anchor="tc", stroke=10); put(im, harry("excited"), 620, 1068); return im

    @opt("p17", "R3 face", "p03 with the big grin and a crown", "PAST v PRESENT")
    def _():
        im = sky(); four(im, PLS, (20, 185, 870, 505), four_clubs); txt(im, "PAST v PRESENT", 455, 34, size=104, anchor="tc", stroke=10)
        put(im, harry("grin"), 620, 1070); crown(im, 1070, 188, 190, 8); return im

    @opt("p18", "R3 face", "Face twice: old-brown Harry left, colour Harry right (no AI, one still tinted)", "THEN | NOW")
    def _():
        im = grad("#3b2a18", "#1a120a"); r = sky(); im.paste(r.crop((640, 0, W, H)), (640, 0))
        put(im, harry("worry"), 620, 260, old=True, flip=True); put(im, harry("grin"), 640, 1030)
        txt(im, "THEN", 320, 14, size=130, anchor="tc"); txt(im, "NOW", 960, 14, size=130, anchor="tc"); return im

    @opt("p19", "control", "CONTROL: no face at all, island only", "PAST v PRESENT")
    def _():
        im = sky(); four(im, PLS, (90, 165, 1100, 535), four_clubs); txt(im, "PAST v PRESENT", 640, 24, size=116, anchor="tc", stroke=10); return im

    @opt("p20", "control", "CONTROL: no map, only Harry and the two words", "PAST v PRESENT")
    def _():
        im = flat("#b3161b"); put(im, harry("ok_hands"), 680, 920); txt(im, "PAST|v|PRESENT", 50, 90, size=160, w=620); return im

    return O


# ---------------------------------------------------------------- UCL
def ucl():
    K = "badges-ucl"
    big = ["Real Madrid", "Barcelona", "Man City", "PSG"]
    O = []
    def opt(i, rnd, idea, words):
        def wrap(f):
            O.append((i, rnd, idea, words, f)); return f
        return wrap

    def map36(im, box, bsize=50):
        full_map(im, UCS, box, K, bsize=bsize, colours=bright(UCS))

    def heads(im, names, cxs, h, bottom, halo=WHITE):
        for n, x in zip(names, cxs):
            put(im, player(n), h, x, bottom, halo=halo)

    def fourT(im, box=(20, 165, 880, 540), clubs=big, centre="trophy"):
        four(im, UCS, box, clubs, K, centre=centre)

    @opt("u01", "R1 Cunha", "Pixel layout of thumb_C.jpg, the trophy in the player's place", "36 CLUBS / 1 WINNER")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#1c2a48", 240); put(im, player_trophy(), 660, 950, 700)
        txt(im, "36|CLUBS", 52, 70, size=150, stroke=0); txt(im, "1 WINNER", 52, 430, size=72, box=GREEN, color=BLACK, drop=False); return im

    @opt("u02", "R1 Cunha", "Cunha layout with Harry", "UCL IMPERIALISM")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#1c2a48", 240); put(im, harry("excited"), 640, 950)
        txt(im, "UCL", 52, 90, size=190, stroke=0); txt(im, "IMPERIALISM", 52, 388, size=68, box=GREEN, color=BLACK, w=640, drop=False); return im

    @opt("u03", "R2 copies", "Copy Pazjor / FC27 Imperialism: sky, 4 lands, arrows, trophy, host right", "no words")
    def _():
        im = sky(); fourT(im, (20, 100, 900, 590)); put(im, harry("excited"), 640, 1080); return im

    @opt("u04", "R2 copies", "Copy Pazjor 9.5M: huge face left with crown, map right", "no words")
    def _():
        im = flat("#63bdf2"); fourT(im, (430, 60, 830, 630)); put(im, harry("grin"), 700, 250); crown(im, 252, 108, 230); return im

    @opt("u05", "R2 copies", "Copy the Russian rival ifTMWicR4tI (227k, 38k a day): 36-land map, two stars holding it, host right, 36 CLUBS on top", "36 CLUBS")
    def _():
        im = night(); im.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 0)))
        ImageDraw.Draw(im).rectangle([0, 520, W, H], fill=(26, 130, 52, 255))
        map36(im, (140, 130, 780, 490), 42)
        put(im, player("haaland"), 540, 130); put(im, player("mbrm"), 500, 820); put(im, harry("ooh"), 640, 1090)
        txt(im, "36 CLUBS", 480, 14, size=110, anchor="tc"); arrow(im, (750, 50), (690, 165), color=RED, w=16, bend=-50); return im

    @opt("u06", "R2 copies", "Copy 156 TEAMS: whole 36-club map, giant count, host right", "36 CLUBS")
    def _():
        im = night(); map36(im, (15, 20, 965, 600), 54); put(im, harry("ooh"), 700, 1085)
        txt(im, "36 CLUBS", 30, 520, size=190, color=YELLOW, font="anton", stroke=12, w=830); return im

    @opt("u07", "R2 copies", "Copy Parrins Calcio (1.1M): face left, badges round the cup on flat colours", "no words")
    def _():
        im = flat("#1d63e0"); fourT(im, (390, 30, 870, 670), ["Inter", "Real Madrid", "Man City", "Arsenal"]); put(im, harry("ooh"), 690, 245); return im

    @opt("u08", "R2 copies", "Copy Ghiellini (1.1M): giant cup in the middle of a blurred map, face right", "no words")
    def _():
        im = night(); map36(im, (-60, 20, 1100, 690), 58); im = im.filter(ImageFilter.GaussianBlur(3)); glow(im, 480, 360, 330, "#ffffff", 90)
        put(im, player_trophy(), 690, 480, 705, halo="#9fc4ff"); put(im, harry("ooh"), 640, 1050); return im

    @opt("u09", "R2 copies", "Copy 'only the winners' (894k): a row of stars around the cup, face right", "WHO WINS?")
    def _():
        im = night(); heads(im, ["yamal", "kane", "dembele", "haaland", "mbrm"], [85, 250, 415, 610, 790], 450, 720, None)
        put(im, player_trophy(), 430, 470, 735); put(im, harry("excited"), 620, 1085, halo=BLACK)
        txt(im, "WHO WINS?", 440, 24, size=140, anchor="tc"); return im

    @opt("u10", "R2 copies", "Copy Goodwin FC26 Imperialism: one star with the cup left, four lands right (no crown, so no winner is hinted)", "no words")
    def _():
        im = sky(); fourT(im, (470, 90, 790, 590), centre=None); put(im, player("yamal"), 620, 250, halo=WHITE)
        put(im, player_trophy(), 400, 420, 735); return im

    @opt("u11", "R2 copies", "Copy MoreCrunch heads in lands: four stars, arrows to the cup", "no words")
    def _():
        im = sky(); at, _a = island(im, UCS, (420, 40, 840, 650), quad(UCS), dict(enumerate(["#e8202a", "#1d63e0", "#2fc44a", "#ffd21f"])), depth=34, border=8)
        for k, n in enumerate(("mbrm", "haaland", "yamal", "kane")):
            x, y = at[k]; put(im, player(n), 250, x, y + 125, crop=.55 if n == "haaland" else .8, halo=WHITE)
        put(im, player_trophy(), 270, 842, 495); put(im, harry("ooh"), 700, 225); return im

    @opt("u12", "R2 copies", "Copy RF10 (Imperialismo Champions League): name banner on top, map, giant cup right", "IMPERIALISM")
    def _():
        im = flat("#10206b"); map36(im, (20, 135, 880, 560), 48); put(im, player_trophy(), 650, 1090, 705, halo="#9fc4ff")
        txt(im, "IMPERIALISM", 465, 14, size=124, anchor="tc", w=890); return im

    @opt("u13", "R3 words", "u03 layout, words LAST CLUB WINS", "LAST CLUB WINS")
    def _():
        im = sky(); fourT(im, (20, 175, 880, 525)); txt(im, "LAST CLUB WINS", 460, 34, size=106, anchor="tc", stroke=10); put(im, harry("excited"), 630, 1075); return im

    @opt("u14", "R3 words", "u06 layout, words 36 to 1", "36 → 1")
    def _():
        im = night(); map36(im, (15, 30, 965, 620), 54); put(im, harry("grin"), 660, 1085)
        txt(im, "36", 40, 500, size=210, color=WHITE, font="anton", stroke=12); arrow(im, (275, 620), (420, 620), color=YELLOW, w=34)
        txt(im, "1", 450, 500, size=210, color=YELLOW, font="anton", stroke=12); return im

    @opt("u15", "R3 words", "u03 layout, a question", "WHO TAKES EUROPE?")
    def _():
        im = sky(); fourT(im, (20, 195, 880, 505)); txt(im, "WHO TAKES EUROPE?", 455, 40, size=88, anchor="tc", stroke=10, w=900); put(im, harry("ooh"), 630, 1075); return im

    @opt("u16", "R3 look", "Night-match colours instead of the niche's sky blue (to stand out in a sky-blue row)", "LAST CLUB WINS")
    def _():
        im = night(); fourT(im, (20, 175, 880, 525)); txt(im, "LAST CLUB WINS", 460, 34, size=106, anchor="tc", stroke=10, color=YELLOW); put(im, harry("excited"), 630, 1075, halo="#5b8cff"); return im

    @opt("u17", "R3 mystery", "Copy the '?' land (Niche Football Hub): every badge round one empty crown", "?")
    def _():
        im = sky(); clubs = [c["key"] for c in UCS["cells"] if c["key"] in BM[K]]
        pos = [(x, y) for y in (80, 220, 360, 500, 640) for x in range(75, 880, 118)]
        pos = [p for p in pos if (p[0] - 440) ** 2 + (p[1] - 360) ** 2 > 185 ** 2][:len(clubs)]
        for c, (x, y) in zip(clubs, pos):
            badge(im, c, x, y, 76, K)
        d = ImageDraw.Draw(im); d.ellipse([290, 210, 590, 510], fill=(12, 22, 70, 255), outline=(255, 255, 255, 255), width=10)
        txt(im, "?", 440, 245, size=240, anchor="tc"); crown(im, 440, 232, 170, 0); put(im, harry("ooh"), 650, 1085); return im

    @opt("u18", "control", "CONTROL: no face, the four-land map and the cup", "no words")
    def _():
        im = sky(); fourT(im, (90, 40, 1100, 660)); return im

    @opt("u19", "control", "CONTROL: face and cup, no map", "36 CLUBS")
    def _():
        im = night(); put(im, player_trophy(), 670, 330, 705, halo="#9fc4ff"); put(im, harry("ooh"), 700, 960); txt(im, "36|CLUBS", 620, 40, size=130, anchor="tc"); return im

    @opt("u20", "R2 copies", "Copy MaxWell 'ЛЧ ИМПЕРИАЛИЗМ': face left, Europe map, huge name along the bottom", "UCL IMPERIALISM")
    def _():
        im = night(); map36(im, (330, 20, 930, 560), 50); put(im, harry("grin"), 680, 215)
        txt(im, "UCL IMPERIALISM", 800, 560, size=118, anchor="tc", w=900, stroke=12); return im

    return O


# ---------------------------------------------------------------- ChatGPT v Claude, FM27
def slot(im, box, label, tint="#2b2f36", lx=None, lw=None):
    """A clearly marked empty slot for a REAL frame of a game that does not exist yet."""
    x0, y0, x1, y1 = box
    d = ImageDraw.Draw(im)
    d.rectangle(box, fill=tf.rgb(tint))
    st = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
    for x in range(-(y1 - y0), x1 - x0, 46):
        sd.line([(x, y1 - y0), (x + (y1 - y0), 0)], fill=(255, 255, 255, 16), width=16)
    im.alpha_composite(st, (x0, y0))
    for x in range(x0, x1, 48):
        d.line([(x, y0), (min(x + 28, x1), y0)], fill=tf.rgb(YELLOW), width=8); d.line([(x, y1), (min(x + 28, x1), y1)], fill=tf.rgb(YELLOW), width=8)
    for y in range(y0, y1, 48):
        d.line([(x0, y), (x0, min(y + 28, y1))], fill=tf.rgb(YELLOW), width=8); d.line([(x1, y), (x1, min(y + 28, y1))], fill=tf.rgb(YELLOW), width=8)
    s = max(22, min(52, (lw or (x1 - x0)) // 11))
    txt(im, "PLACEHOLDER|" + label, lx or (x0 + x1) // 2, (y0 + y1) // 2 - int(s * 1.3), size=s, anchor="tc", color=YELLOW, stroke=4, w=(lw or (x1 - x0)) - 30)


def fm():
    O = []
    def opt(i, rnd, idea, words):
        def wrap(f):
            O.append((i, rnd, idea, words, f)); return f
        return wrap

    mu = "Man United Present"

    def utd(im, x, y, s, disc=False):
        badge(im, mu, x, y, s, disc=disc)

    def names(im, y=24, s=64):
        icon(im, "openai", 90, y + 40, 62, GPT); txt(im, "ChatGPT", 165, y, size=s, stroke=7)
        txt(im, "Claude", 1115, y, size=s, anchor="tr", stroke=7); icon(im, "claude", 1190, y + 40, 62, CLAUDE)

    @opt("f01", "R1 Cunha", "Pixel layout of thumb_C.jpg, Harry right", "SAVE MAN UNITED / GPT v CLAUDE")
    def _():
        im = flat(BLACK); glow(im, 950, 380, 420, "#3a1416", 240); put(im, harry("worry"), 640, 960)
        txt(im, "SAVE MAN|UNITED", 52, 86, size=128, stroke=0, w=690); txt(im, "GPT v CLAUDE", 52, 410, size=68, box=GREEN, color=BLACK, drop=False); return im

    @opt("f02", "R2 copies", "Copy quisshy ai 'Which AI Can Make the Scariest Horror Game' (416k): two halves, two names, two game frames", "ChatGPT | Claude")
    def _():
        im = flat(BLACK); slot(im, (8, 150, 630, 712), "REAL CHATGPT|GAME FRAME"); slot(im, (650, 150, 1272, 712), "REAL CLAUDE|GAME FRAME")
        icon(im, "openai", 130, 76, 62, GPT); txt(im, "ChatGPT", 215, 28, size=84, stroke=0)
        icon(im, "claude", 790, 76, 62, CLAUDE); txt(im, "Claude", 875, 28, size=84, stroke=0); return im

    @opt("f03", "R2 copies", "f02 plus Harry in the middle (Max Blade layout)", "ChatGPT | Claude")
    def _():
        im = flat(BLACK); slot(im, (8, 140, 630, 712), "REAL CHATGPT|GAME FRAME", lx=190, lw=340); slot(im, (650, 140, 1272, 712), "REAL CLAUDE|GAME FRAME", lx=1090, lw=340)
        icon(im, "openai", 100, 70, 62, GPT); txt(im, "ChatGPT", 180, 22, size=80, stroke=0)
        txt(im, "Claude", 1085, 22, size=80, stroke=0, anchor="tr"); icon(im, "claude", 1170, 70, 62, CLAUDE)
        put(im, harry("ooh"), 560, 640, halo=BLACK); return im

    @opt("f04", "R2 copies", "Copy GothamChess 'ASTRA vs FABLE' (4.8M): logo wall halves, shocked host centre", "ChatGPT | Claude")
    def _():
        im = flat(CLAUDE); ImageDraw.Draw(im).rectangle([640, 0, W, H], fill=tf.rgb(GPT))
        icon(im, "claude", 220, 420, 430); icon(im, "openai", 1060, 420, 430)
        txt(im, "Claude", 230, 30, size=100, anchor="tc"); txt(im, "ChatGPT", 1030, 30, size=100, anchor="tc"); put(im, harry("excited"), 640, 640); return im

    @opt("f05", "R2 copies", "Copy Max Blade: model names on top, two results, hands-on-face reaction centre", "OPUS v ASTRA")
    def _():
        im = flat(BLACK); slot(im, (0, 0, 640, 720), "REAL CLAUDE|GAME FRAME", "#3a2a22", 180, 330); slot(im, (640, 0, 1279, 719), "REAL CHATGPT|GAME FRAME", "#17332b", 1100, 330)
        txt(im, "Opus 5.6", 40, 22, size=82, box=CLAUDE); txt(im, "GPT-6.3", 1240, 22, size=82, box=GPT, anchor="tr"); put(im, harry("ok_hands"), 580, 640, halo=BLACK); return im

    @opt("f06", "R2 copies", "Copy BIPN '1 Minute vs 1 Hour vs 1 Day' (481k): three panels, our three rounds", "ROUND 1 | 2 | 3")
    def _():
        im = flat(WHITE)
        for k, (x0, x1) in enumerate(((0, 420), (432, 848), (860, 1279))):
            slot(im, (x0, 0, x1, 719), f"ROUND {k + 1}|GAME FRAME"); txt(im, f"ROUND {k + 1}", (x0 + x1) // 2, 26, size=76, anchor="tc", w=390)
        utd(im, 640, 590, 190, True); return im

    @opt("f07", "R2 copies", "Copy Football Realm 'They need this' (188k): one line, United badge, red chart falling", "SAVE THEM")
    def _():
        im = grad("#4a0508", "#0c0102"); d = ImageDraw.Draw(im)
        pts = [(0, 250), (170, 330), (300, 280), (470, 440), (640, 390), (820, 560), (990, 500), (1280, 690)]
        d.polygon(pts + [(1280, 720), (0, 720)], fill=(200, 20, 30, 160)); d.line(pts, fill=(255, 60, 60, 255), width=12)
        utd(im, 320, 430, 410); put(im, harry("worry"), 640, 940); txt(im, "Can AI save them?", 640, 24, size=108, anchor="tc"); return im

    @opt("f08", "R2 copies", "Copy Calzio 'Point of no return' (740k): flat teal, badge with a 19th tag, arrow, big words", "SAVE THEM")
    def _():
        im = flat("#0f8f96"); utd(im, 340, 370, 460); txt(im, "19TH", 340, 570, size=74, anchor="tc", box="#15265c")
        txt(im, "CAN AI|SAVE|THEM?", 700, 150, size=140, w=540); arrow(im, (690, 140), (545, 215), w=12, bend=50); return im

    @opt("f09", "R2 copies", "Copy Matt SB points table (57k): bottom of the league, United last, face", "11 PTS")
    def _():
        im = grad("#ff4a1c", "#b30f0f")
        rows = [("Crystal Palace Present", "14 PTS"), ("Ipswich Present", "12 PTS"), (mu, "11 PTS")]
        names_ = [k for k in BM["badges-pl"]]
        for i, (c, p) in enumerate(rows):
            y = 170 + i * 180
            ImageDraw.Draw(im).rounded_rectangle([40, y - 75, 620, y + 75], 20, fill=(255, 255, 255, 255))
            if c not in names_:
                c = [k for k in names_ if k.endswith("Present") and k.split()[0] in c][0]
            badge(im, c, 140, y, 115, disc=False); txt(im, p, 260, y - 60, size=96, color=BLACK, stroke=0)
        put(im, harry("worry"), 660, 960); txt(im, "SAVE UTD", 940, 20, size=96, anchor="tc"); return im

    @opt("f10", "R3 mission", "The mission first: huge badge, a relegation stamp, both AI logos fighting for it", "SAVE UNITED")
    def _():
        im = grad("#8d0d12", "#1b0204"); utd(im, 640, 400, 430)
        icon(im, "openai", 180, 390, 150, GPT); icon(im, "claude", 1100, 390, 150, CLAUDE)
        arrow(im, (300, 390), (410, 390), w=22); arrow(im, (980, 390), (870, 390), w=22)
        txt(im, "SAVE UNITED", 640, 20, size=136, anchor="tc"); txt(im, "FM27, MADE BY AI", 640, 622, size=54, anchor="tc", box=BLACK); return im

    @opt("f11", "R3 mission", "Two game frames with the badge between: which AI's game saves United", "WHO SAVES THEM?")
    def _():
        im = flat(BLACK); slot(im, (8, 170, 630, 712), "REAL CHATGPT|GAME FRAME", "#17332b"); slot(im, (650, 170, 1272, 712), "REAL CLAUDE|GAME FRAME", "#3a2a22")
        utd(im, 640, 540, 280); txt(im, "WHO SAVES THEM?", 640, 26, size=112, anchor="tc"); icon(im, "openai", 90, 250, 70, GPT); icon(im, "claude", 1190, 250, 70, CLAUDE); return im

    @opt("f12", "R3 mission", "The sacked moment (the video's ending card), big frame, Harry head down", "SACKED?")
    def _():
        im = flat(BLACK); slot(im, (30, 30, 860, 690), "REAL SACKING SCREEN|FROM THE GAME"); put(im, harry("worry"), 660, 1040, halo=RED)
        txt(im, "SACKED?", 445, 520, size=170, anchor="tc", color=WHITE, box=RED); return im

    @opt("f13", "R3 mission", "Championship shield crossed out idea: the fear, then the two AIs", "DON'T GO DOWN")
    def _():
        im = flat("#f4f1ea"); utd(im, 330, 440, 430)
        arrow(im, (610, 250), (610, 640), color=RED, w=60)
        txt(im, "RELEGATION?", 640, 26, size=140, anchor="tc", color=BLACK, stroke=0)
        icon(im, "openai", 850, 440, 170, GPT); icon(im, "claude", 1110, 440, 170, CLAUDE); return im

    @opt("f14", "R3 words", "f02 layout, one question on top instead of names", "WHOSE FM27?")
    def _():
        im = flat(BLACK); slot(im, (8, 160, 630, 712), "REAL CHATGPT|GAME FRAME", "#17332b"); slot(im, (650, 160, 1272, 712), "REAL CLAUDE|GAME FRAME", "#3a2a22")
        txt(im, "AI MADE FM27", 640, 20, size=118, anchor="tc"); icon(im, "openai", 110, 620, 90, GPT); icon(im, "claude", 1170, 620, 90, CLAUDE); return im

    @opt("f15", "R3 judged blind", "The video's test: two games labelled A and B, Harry between", "A or B?")
    def _():
        im = flat(BLACK); slot(im, (8, 8, 630, 712), "REAL GAME A|MATCH SCREEN", lx=185, lw=340); slot(im, (650, 8, 1272, 712), "REAL GAME B|MATCH SCREEN", lx=1095, lw=340)
        txt(im, "A", 90, 20, size=170, box=RED); txt(im, "B", 1190, 20, size=170, box="#1d63e0", anchor="tr"); put(im, harry("ooh"), 560, 640, halo=WHITE); return im

    @opt("f16", "R3 face", "Face huge, mission in three words, badge small", "SAVE MY CLUB")
    def _():
        im = grad("#b3161b", "#3a0306"); put(im, harry("grin"), 760, 930); utd(im, 210, 540, 290); txt(im, "SAVE|UNITED", 40, 30, size=150, w=600)
        icon(im, "openai", 1180, 110, 100, GPT); icon(im, "claude", 1180, 280, 100, CLAUDE); return im

    @opt("f17", "R2 copies", "Copy Stefan 3D 'before / after' split with a label each: round 1 against round 3", "HOUR 1 | HOUR 3")
    def _():
        im = flat(WHITE); slot(im, (0, 0, 634, 719), "HOUR 1|GAME FRAME"); slot(im, (646, 0, 1279, 719), "HOUR 3|GAME FRAME")
        txt(im, "HOUR 1", 320, 24, size=110, anchor="tc", color=YELLOW); txt(im, "HOUR 3", 960, 24, size=110, anchor="tc", color=YELLOW)
        icon(im, "claude", 640, 560, 120, CLAUDE); return im

    @opt("f18", "R2 copies", "Copy Zealand 'FM26 | FM27' (500k): real game vs AI game, face centre", "FM27 v AI")
    def _():
        im = grad("#2a1030", "#0a0410"); slot(im, (30, 190, 440, 560), "CHATGPT|FRAME"); slot(im, (840, 190, 1250, 560), "CLAUDE|FRAME")
        txt(im, "ChatGPT", 235, 40, size=84, anchor="tc"); txt(im, "Claude", 1045, 40, size=84, anchor="tc"); put(im, harry("ooh"), 640, 640); return im

    @opt("f19", "control", "CONTROL: no face, no frames: two logos and the badge only", "no words")
    def _():
        im = flat(CLAUDE); ImageDraw.Draw(im).polygon([(700, 0), (W, 0), (W, H), (580, H)], fill=tf.rgb(GPT))
        icon(im, "claude", 260, 360, 330); icon(im, "openai", 1020, 360, 330); utd(im, 640, 370, 330, True); return im

    @opt("f20", "control", "CONTROL: no Manchester United: just 'AI made FM27' and the face", "AI MADE FM27")
    def _():
        im = flat("#141519"); put(im, harry("excited"), 700, 950); txt(im, "AI MADE|FM27", 50, 130, size=170, w=700)
        icon(im, "openai", 150, 590, 110, GPT); icon(im, "claude", 340, 590, 110, CLAUDE); return im

    @opt("f21", "R4 combine", "Mission + both games + Harry: what f03 and f11 each did half of", "SAVE MAN UNITED")
    def _():
        im = flat(BLACK); slot(im, (8, 170, 630, 712), "REAL CHATGPT|GAME FRAME", "#17332b", 190, 340); slot(im, (650, 170, 1272, 712), "REAL CLAUDE|GAME FRAME", "#3a2a22", 1090, 340)
        txt(im, "SAVE MAN UNITED", 640, 24, size=112, anchor="tc"); put(im, harry("worry"), 540, 640, halo=BLACK); utd(im, 640, 625, 140, True)
        icon(im, "openai", 90, 250, 70, GPT); icon(im, "claude", 1190, 250, 70, CLAUDE); return im

    def real(im, box, who, label, tint, lx):
        """The real match screen when .recordings/thumbs/v77-gpt-vs-claude-fm27/frames/<who>.png is there, a marked empty slot until then."""
        f = T + "v77-gpt-vs-claude-fm27/frames/" + who + ".png"
        if not os.path.exists(f):
            return slot(im, box, label, tint, lx, 340)
        im.paste(ImageOps.fit(Image.open(f).convert("RGB"), (box[2] - box[0], box[3] - box[1]), Image.LANCZOS), box[:2])

    @opt("f22", "R4 combine", "f21 without the mission: the Man United job (v79) goes out two days before with that picture, so this one sells the build", "2 HOURS EACH")
    def _():
        im = flat(BLACK); real(im, (8, 170, 630, 712), "gpt", "REAL CHATGPT|GAME FRAME", "#17332b", 190); real(im, (650, 170, 1272, 712), "claude", "REAL CLAUDE|GAME FRAME", "#3a2a22", 1090)
        txt(im, "2 HOURS EACH", 640, 18, size=124, anchor="tc"); put(im, harry("ooh"), 540, 640, halo=BLACK)
        icon(im, "openai", 104, 266, 88, GPT); icon(im, "claude", 1176, 266, 88, CLAUDE); return im

    return O


# ---------------------------------------------------------------- Mbappé rescue
def mb():
    O = []
    def opt(i, rnd, idea, words):
        def wrap(f):
            O.append((i, rnd, idea, words, f)); return f
        return wrap

    PAIR = T + "v56-mbappe-chop/v2src/konsa_pair_clean3.png"
    PAIRC = T + "v56-mbappe-chop/v2src/konsa_pair_clean3.cut.png"
    FALL = T + "_cuts/fall_6.0.png"       # broadcast frame, 800x450: Konsa down, Mbappé away
    FALL2 = T + "_cuts/fall_6.4.png"
    CLOSE = T + "_cuts/chopclose.png"

    def photo(path, crop, sat=1.18, con=1.08):
        p = Image.open(path).convert("RGB")
        a, b, c, d = crop
        p = p.crop((int(a * p.width), int(b * p.height), int(c * p.width), int(d * p.height)))
        k = max(W / p.width, H / p.height)
        p = ImageOps.fit(p, (W, H), Image.LANCZOS)
        if k > 1.3:
            p = p.filter(ImageFilter.UnsharpMask(3, 90, 2))
        return ImageEnhance.Contrast(ImageEnhance.Color(p).enhance(sat)).enhance(con).convert("RGBA")

    def pair():
        return photo(PAIR, (0.0, 0.02, 1.0, 0.99))

    def fall():
        return photo(FALL, (0.46, 0.20, 0.88, 0.62), 1.15, 1.1)

    @opt("m00", "R0 posted", "What the brief says is live: calm press photo + THE MBAPPÉ CHOP EXPLAINED (453 views)", "THE MBAPPÉ CHOP / EXPLAINED")
    def _():
        return Image.open(T + "v56-mbappe-chop/lab/c4.jpg").convert("RGBA")

    @opt("m01", "R1 real moment", "The real two-man photo, full frame, no words", "no words")
    def _():
        return pair()

    @opt("m02", "R1 real moment", "Real photo + circle on the man going down + SIT DOWN", "SIT DOWN.")
    def _():
        im = pair(); ring(im, 1010, 440, 190, RED, 14); txt(im, "SIT|DOWN.", 1250, 14, size=104, stroke=10, anchor="tr"); return im

    @opt("m03", "R1 real moment", "Real photo, the question the defender asks", "WHY DID HE FALL?")
    def _():
        im = pair(); txt(im, "WHY DID HE FALL?", 640, 20, size=104, anchor="tc", stroke=10); arrow(im, (760, 165), (930, 255), color=YELLOW, w=18, bend=40); return im

    @opt("m04", "R1 broadcast", "The chop as TV saw it: defender on the floor, Mbappé gone with the ball, one circle", "no words")
    def _():
        im = fall(); ring(im, 450, 305, 150, YELLOW, 14); return im

    @opt("m05", "R1 broadcast", "Broadcast frame + ON THE FLOOR arrow", "ON THE FLOOR")
    def _():
        im = fall(); txt(im, "ON THE FLOOR", 40, 30, size=120, stroke=10, color=YELLOW); arrow(im, (250, 170), (380, 260), color=YELLOW, w=24); return im

    @opt("m06", "R2 copies", "Copy NXT Raid 'stop it!' (40k): plain lower-case words over the moment", "stop it.")
    def _():
        im = pair(); txt(im, "stop it.", 40, 40, size=190, stroke=12); return im

    @opt("m07", "R2 copies", "Copy Ziggio 'humiliate them.' (221k, 8x subs): grey picture, one white line on top", "every time.")
    def _():
        im = ImageEnhance.Color(fall()).enhance(.55).convert("RGBA"); ImageDraw.Draw(im).rectangle([0, 0, W, 150], fill=(0, 0, 0, 255))
        txt(im, "they fall every time.", 640, 22, size=94, anchor="tc", stroke=0); return im

    @opt("m08", "R2 copies", "Copy Football Forge 'Deadly Feint' (193k, 54x subs): two red words across the action", "THE CHOP")
    def _():
        im = pair(); txt(im, "THE CHOP", 640, 10, size=178, anchor="tc", color=RED, font="anton", stroke=12); return im

    @opt("m09", "R2 copies", "Copy BEYOND THE NINETY 'WHY NOBODY COULD STOP HIM': white line, yellow end, underline", "WHY THEY ALL FALL")
    def _():
        im = pair(); im.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 40))); txt(im, "WHY THEY ALL", 60, 24, size=104, stroke=9)
        txt(im, "FALL", 960, 24, size=104, color=YELLOW, stroke=9); ImageDraw.Draw(im).rectangle([960, 130, 1215, 148], fill=tf.rgb(YELLOW)); return im

    @opt("m10", "R2 copies", "Copy Andrew M Hoops (535k, 34x): yellow bar question, green arrow, circle", "CAN'T STOP IT?")
    def _():
        im = fall(); ImageDraw.Draw(im).rectangle([0, 0, W, 138], fill=tf.rgb(YELLOW))
        txt(im, "WHY CAN'T THEY STOP IT?", 640, 18, size=86, anchor="tc", color=BLACK, stroke=0)
        arrow(im, (130, 180), (320, 280), color="#22c83a", w=44); ring(im, 450, 320, 140, WHITE, 12); return im

    @opt("m11", "R2 copies", "Copy Coach Frikki 'How To Break Ankles' (374k): yellow words, real action", "ANKLES GONE")
    def _():
        im = pair(); txt(im, "ANKLES:|GONE", 40, 30, size=150, color=YELLOW, stroke=11); return im

    @opt("m12", "R2 copies", "Copy Have Hope's 'Mbappe ADOPTED Konsa': scene, hand-written arrow note", "bye.")
    def _():
        im = fall(); txt(im, "bye.", 1250, 430, size=200, color=YELLOW, font="italic", stroke=11, tilt=8, anchor="tr"); arrow(im, (840, 520), (540, 420), color=YELLOW, w=18, bend=-50); ring(im, 450, 305, 150, WHITE, 10); return im

    @opt("m13", "R3 before/after", "Two frames: running together, then the defender is down", "1 SECOND LATER")
    def _():
        a = photo(CLOSE, (0.20, 0.15, 0.82, 1.0)); b = fall()
        im = flat(BLACK); paste(im, a.crop((320, 0, 960, 720)), 0, 0); paste(im, photo(FALL, (0.54, 0.28, 0.82, 0.60), 1.15, 1.1).crop((240, 0, 880, 720)), 640, 0)
        ImageDraw.Draw(im).line([(640, 0), (640, H)], fill=(255, 255, 255, 255), width=14)
        txt(im, "1 SECOND LATER", 960, 24, size=68, anchor="tc", box=RED); return im

    @opt("m14", "R3 before/after", "The close contest, then the fall as an inset", "WATCH HIS FEET")
    def _():
        im = photo(CLOSE, (0.12, 0.12, 0.94, 0.96)); inset = fall().resize((520, 292), Image.LANCZOS)
        paste(im, ImageOps.expand(inset.convert("RGB"), 8, "white").convert("RGBA"), 730, 400)
        txt(im, "THEN THIS", 990, 325, size=56, anchor="tc", box=RED); return im

    @opt("m15", "R3 layout", "Black slab of words left, the real photo right (Cunha rhythm, action not portrait)", "THEY ALL FALL")
    def _():
        im = flat(BLACK); p = pair().resize((960, 540), Image.LANCZOS)
        p.putalpha(Image.new("L", p.size, 255))
        al = p.getchannel("A"); d = ImageDraw.Draw(al)
        for k in range(130):
            d.line([(k, 0), (k, 540)], fill=int(255 * k / 130))
        p.putalpha(al); paste(im, p, 320, 180)
        txt(im, "THEY|ALL|FALL", 44, 40, size=160, stroke=0, w=560); return im

    @opt("m16", "R3 layout", "Cunha copy with the broadcast fall in a slanted panel: the old style, new right side", "THE MBAPPÉ CHOP")
    def _():
        im = flat(BLACK); p = photo(FALL, (0.44, 0.22, 0.84, 0.62))
        m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon([(700, 0), (W, 0), (W, H), (590, H)], fill=255)
        L = flat(BLACK); paste(L, p, 210, 0); im.paste(L, (0, 0), m)
        txt(im, "THE MBAPPÉ|CHOP", 52, 92, size=128, stroke=0, w=580); txt(im, "EXPLAINED", 52, 390, size=70, box=GREEN, color=BLACK, drop=False); return im

    @opt("m17", "R3 freeze", "Freeze-frame diagram: the ball's new path drawn, defender circled", "1 TOUCH")
    def _():
        im = fall(); ring(im, 450, 305, 150, RED, 12); arrow(im, (560, 480), (1000, 440), color=YELLOW, w=22, bend=60)
        txt(im, "1 TOUCH", 1240, 40, size=130, anchor="tr", stroke=10, color=YELLOW); return im

    @opt("m18", "R3 words", "Real photo, a number", "0.5 SECONDS", )
    def _():
        im = pair(); txt(im, "ONE TOUCH.", 1256, 14, size=86, stroke=10, anchor="tr"); txt(im, "HE'S GONE.", 1256, 118, size=86, stroke=10, color=YELLOW, anchor="tr"); return im

    @opt("m19", "control", "CONTROL: broadcast frame, no ring, no words", "no words")
    def _():
        return fall()

    @opt("m20", "control", "CONTROL (test only, never a top pick: Harry, no 3D in thumbnails): our 3D fall", "no words")
    def _():
        p = Image.open(T + "v56-mbappe-chop/photos/f3d_7.0.jpg").convert("RGB").crop((60, 250, 1300, 950))
        return ImageOps.fit(p, (W, H), Image.LANCZOS).convert("RGBA")

    @opt("m21", "R4 bigger", "The floor moment cropped tight so the two men are big on a phone", "ON THE FLOOR")
    def _():
        im = photo(FALL, (0.545, 0.265, 0.835, 0.592), 1.15, 1.12); txt(im, "ON THE FLOOR", 640, 22, size=128, anchor="tc", stroke=11, color=YELLOW); return im

    TT = T + "_cuts/tt_%s.png"      # frames of the chop from the match clip saved in .recordings/tt-mbappe-chop

    def chop(t):
        return photo(TT % t, (0.0, 0.0, 1.0, 1.0), 1.08, 1.06)

    def inset(im, box_w=470, x=34, y=360):
        b = photo(FALL, (0.545, 0.265, 0.835, 0.592), 1.15, 1.1).resize((box_w, int(box_w * 9 / 16)), Image.LANCZOS)
        paste(im, ImageOps.expand(b.convert("RGB"), 10, "white").convert("RGBA"), x, y)

    @opt("m22", "R5 match frame", "The chop happening (sharp match frame) with the man on the floor one second later in a box", "THEN THIS")
    def _():
        im = chop("2.4"); inset(im, 500, 750, 370); txt(im, "THEN THIS", 1005, 300, size=72, anchor="tc", box=RED); return im

    @opt("m23", "R5 match frame", "The chop with the warning, no inset: makes you want the next second", "HE'S ABOUT TO FALL")
    def _():
        im = chop("2.4"); txt(im, "HE'S|ABOUT|TO FALL", 30, 34, size=104, stroke=10, color=YELLOW); ring(im, 315, 655, 100, WHITE, 10); return im

    @opt("m24", "R5 match frame", "The chop, the floor in a box, three words", "THEY ALL FALL")
    def _():
        im = chop("2.25"); inset(im, 500, 750, 370); txt(im, "THEY|ALL FALL", 30, 30, size=116, stroke=11); return im

    return O


# ---------------------------------------------------------------- run
SETS = {"pl": (pl, "pl-past-present-imperialism", "pl-past-present-imperialism"), "ucl": (ucl, "ucl-imperialism", "ucl-imperialism"),
        "fm": (fm, "v77-gpt-vs-claude-fm27", "v77-gpt-vs-claude-fm27"), "mb": (mb, "v56-mbappe-chop-rescue", "v56-mbappe-chop")}


def main():
    want = [a for a in sys.argv[1:] if a in SETS] or list(SETS)
    only = {a for a in sys.argv[1:] if a not in SETS}
    for key in want:
        fn, slug, folder = SETS[key]
        out = T + slug + "/lab"
        os.makedirs(out, exist_ok=True)
        for i, rnd, idea, words, f in fn():
            if only and i not in only:
                continue
            f().convert("RGB").save(f"{out}/{i}.jpg", quality=90)
            print(slug, i, flush=True)


if __name__ == "__main__":
    main()
