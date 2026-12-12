"""thumbs_r5: three close copies of three winning thumbnails, for "Alonso Just Exposed Maresca's Weak Spot" (Man City 3-3 Chelsea, 12 Dec 2026).

  t5_1  copies xB-xdMZTzvA "Alonso Just Toyed With Iraola's Tactics": broadcast wide shot, red ring discs + glowing lines in
        perspective, yellow spotlight + red arrow on the free man, ALONSO / EXPOSED HIM in tilted boxes, Alonso right, badges.
  t5_2  copies e7Vbb_rITho "How PSG Systematically Broke Down Man City": Maresca huge on the left, wide shot right with flat red
        discs + white lines, "No One / Marking" (white on top, white italic on a red slanted box).
  t5_3  copies LSd2dBYT6Uo "PSG's Tactic Looks Wrong... But Broke Europe": near-black perspective board, two players on yellow
        discs with speech-bubble labels, dashed ring + dotted curved arrow, "Free Man" + red box "x3", Alonso right.

  python3 thumbs_r5.py          render all (t5_1.jpg, t5_1b.jpg, ...) + sheet.jpg (original left, ours right)

HOW TO SWAP IN BETTER INPUTS (one command re-renders everything):
  * A new wide shot: copy PLATE1 (or PLATE2) below, set path, then fill `lines` (pixel spots of 4+ known pitch points:
    where box lines meet, etc., in that picture) and the player feet (pixels in that picture). The drawing is placed in
    perspective from `lines`, so nothing else changes. scale/ox/oy pick which part of the shot shows. Point USE_PLATE_1/2 at it.
  * A better manager photo: set PHOTO_* to the file; its cut-out mask is made once with BiRefNet and cached in cut/.
    Then adjust that photo's PLACE_* numbers (scale, x, y) until the head sits where the original's head sits.
Media lives in .recordings/v54-live/thumbs-r5/ (never committed).
"""
import math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageEnhance

# ============================================================== INPUTS (edit these)
REPO = "/home/user/Tierlist"
R5 = REPO + "/.recordings/v54-live/thumbs-r5"
OUT = R5
FD = REPO + "/.recordings/fonts"

# Background plates. Each plate = a picture + where it sits on the 1280x720 canvas + the pitch points + the players.
#   path     the picture.  mirror: flip it left-right first (all pixel numbers below are then in the FLIPPED picture).
#   scale/ox/oy   the picture is scaled by `scale` and its top-left corner put at (ox, oy) on the canvas (crop = negative ox/oy).
#   lines    known pitch points: (metres from the goal line into the field, metres across, far side negative) -> (px, py) in the picture
#   city / chelsea / others   player feet (px, py) in the picture;  key = the free man;  chain = City men joined by lines, in order
#   ph       a player's height in picture pixels (sets how big a box is kept around each player when he is put back on top)
#   grade    'footage' (low-res fan video: denoise, darker, greener) or 'clean'
PLATE1_LINES = [((0, -9.16), (472, 405)), ((5.5, -9.16), (652, 445)), ((5.5, 9.16), (147, 579)), ((16.5, 20.16), (205, 812)),
                ((0, -20.16), (740, 340)), ((16.5, -20.16), (1273, 459)), ((0, 3.66), (120, 487))]
PLATE1_CITY = [(315, 562), (382, 517), (530, 505), (635, 422), (615, 610), (410, 465), (440, 445), (550, 405)]
PLATE1_CHE = [(250, 516), (282, 472), (325, 475), (532, 370), (700, 550), (822, 520), (893, 715)]
PLATE1 = dict(   # Harry's fan footage of Colwill's goal (20'), from high in the stand
    path=R5 + "/photos/wide_colwill_goal.webp", mirror=False, scale=1.181, ox=0, oy=-165, ph=48, grade="footage", disc=0.9,
    lines=PLATE1_LINES, city=PLATE1_CITY, chelsea=PLATE1_CHE, others=[(390, 440)],
    key=(250, 516), chain=[0, 1, 2, 3])
PLATE2 = dict(   # the same goal footage, framed for the face-left layout (the six-yard box sits right of the face)
    path=R5 + "/photos/wide_colwill_goal.webp", mirror=False, scale=1.23, ox=419, oy=-87, ph=48, grade="footage", disc=1.05,
    lines=PLATE1_LINES, city=PLATE1_CITY, chelsea=PLATE1_CHE, others=[(390, 440)], key=(250, 516), chain=[0, 1, 2, 3])
PLATE2_FK = dict(   # Harry's free-kick footage (Palmer free next to the keeper, far left); option, see t5_2c
    path=R5 + "/photos/wide_colwill_freekick.webp", mirror=False, scale=2.0, ox=40, oy=-50, ph=34, grade="footage", disc=1.05,
    lines=[((0, -20.16), (255, 120)), ((16.5, -20.16), (525, 162.5)), ((0, -9.16), (132.5, 157.5)), ((5.5, -9.16), (220, 172.5))],
    city=[(342, 317), (389, 299), (414, 282), (447, 266), (425, 275), (491, 247), (534, 285), (650, 182), (675, 222)],
    chelsea=[(480, 340), (74, 220), (395, 260), (424, 237), (447, 225), (470, 262), (615, 302)], others=[(103, 207), (470, 310)],
    key=(480, 340), chain=[0, 1, 2, 3, 5])
PLATE_HF = dict(  # fallback: Higgsfield gpt_image_2_6 stadium (no crests, no text, tiny anonymous players)
    path=R5 + "/src/bg_p1.jpg", mirror=False, scale=0.6737, ox=0, oy=-135, ph=90, grade="clean",
    lines=[((0, -34.0), (400, 505)), ((0, -20.16), (250, 608)), ((16.5, -20.16), (885, 608)), ((16.5, 20.16), (490, 1127)),
           ((5.5, -9.16), (360, 701)), ((0, -9.16), (120, 701)), ((5.5, 9.16), (83, 930))],
    city=[(258, 970), (300, 890), (360, 825), (410, 745), (495, 680), (590, 818), (710, 952), (990, 765)],
    chelsea=[(590, 690), (515, 768), (435, 858), (490, 940), (770, 780), (830, 980)], others=[(115, 798)],
    key=(490, 940), chain=[0, 1, 2, 3, 4, 5, 6])
# Sky Sports HD highlights (1280x720 broadcast frames, .recordings/v54-sky/stills/). Pitch points and feet read off a pixel grid.
PLATE_HD_COLWILL_LINES = [((0, -20.16), (303, 200)), ((16.5, -20.16), (733, 205)), ((16.5, 20.16), (687, 652)), ((0, 20.16), (33, 643)),
                          ((0, -9.16), (253, 288)), ((5.5, -9.16), (400, 290)), ((5.5, 9.16), (327, 481)), ((0, 9.16), (137, 480))]
#   city: 0 sliding at Neto, 1-5 the line in front of the six-yard box (none on Colwill), 6-9 further out
PLATE_HD_COLWILL_CITY = [(393, 272), (396, 332), (420, 352), (467, 385), (497, 372), (503, 443), (435, 262), (667, 427), (810, 257), (977, 353)]
#   chelsea: Neto (byline, ball), Colwill (#6, free at the six-yard line), #22, a third runner, then the rest
PLATE_HD_COLWILL_CHE = [(379, 262), (382, 365), (367, 372), (370, 410), (623, 317), (640, 360), (1173, 283), (1083, 380), (930, 457), (1260, 247)]
PLATE_HD_COLWILL = dict(   # Colwill's goal (20'), Sky high replay at 25.6 s: Neto's cut-back leaves his foot, Colwill free
    path=R5 + "/photos/hd_colwill.png", mirror=False, scale=1.15, ox=-150, oy=-40, ph=22, grade="clean", disc=0.9, hide=[(58, 30, 296, 90)],
    lines=PLATE_HD_COLWILL_LINES, city=PLATE_HD_COLWILL_CITY, chelsea=PLATE_HD_COLWILL_CHE, others=[(265, 327), (970, 300)],
    key=(382, 365), chain=[6, 0, 1, 2, 3, 5, 7])
PLATE_HD_COLWILL_2 = dict(PLATE_HD_COLWILL, scale=1.45, ox=280, oy=-20, disc=1.0)   # face-left layout
PLATE_HD_ROGERS = dict(   # Rogers' header (74'), Sky main camera at 81.5 s: Neto's corner coming in; Rogers (#17, chelsea[6]) rising
    #   in the near-post cluster with City men on him (checked against the behind-goal replay at 92.5 s). Not a free man.
    path=R5 + "/photos/hd_rogers.png", mirror=False, scale=1.6, ox=-260, oy=-72, ph=30, grade="clean", disc=0.65,
    hide=[(58, 30, 296, 90), (58, 590, 196, 652)],
    lines=[((0, -20.16), (347, 220)), ((0, 20.16), (1157, 432)), ((16.5, 20.16), (627, 533)), ((16.5, -20.16), (-145, 263)),
           ((5.5, 9.16), (710, 380)), ((0, 9.16), (860, 355)), ((5.5, -9.16), (367, 280)), ((0, -9.16), (493, 261))],
    city=[(508, 303), (430, 297), (427, 363), (567, 330), (607, 343), (663, 350), (853, 443)],
    chelsea=[(723, 370), (80, 343), (330, 340), (303, 400), (593, 527), (537, 340), (590, 357), (450, 333)],
    others=[(23, 343), (660, 297)], key=(590, 357), chain=[1, 3, 4, 5])
USE_PLATE_1 = PLATE_HD_COLWILL   # was PLATE1 (fan footage); PLATE_HF = the AI stadium
USE_PLATE_2 = PLATE_HD_COLWILL_2 # was PLATE2 (fan footage); PLATE_HD_ROGERS = option t5_2r

PHOTO_ALONSO_1 = R5 + "/photos/alonso_A_1920.webp"     # t5_1 (Harry's pick)
PHOTO_MARESCA_2 = R5 + "/photos/maresca_A_2000.webp"   # t5_2 (Harry's pick)
PHOTO_ALONSO_3 = R5 + "/photos/alonso_B_1200.webp"     # t5_3 (Harry's pick)
# Placement: scale of the photo, then where its top-left corner goes on the 1280x720 canvas. EXTEND = rows of chest to
# continue downwards (dark fade) when the photo stops above the bottom of the frame.
PLACE_1 = dict(scale=0.565, x=580, y=0, extend=0, light="left")
PLACE_2 = dict(scale=0.80, x=-215, y=-62, extend=0, light="right")
PLACE_3 = dict(scale=1.08, x=262, y=-20, extend=0, light="left")

FIGS = R5 + "/src/figs.jpg"              # 4 anonymous Higgsfield player figures on black (t5_3 board only)
REFS = {1: R5 + "/ref/xB-xdMZTzvA.jpg", 2: R5 + "/ref/e7Vbb_rITho.jpg", 3: R5 + "/ref/LSd2dBYT6Uo.jpg"}

TEXT1 = [("ALONSO", "EXPOSED HIM"), ("ALONSO", "OUTCLASSED HIM")]
TEXT2 = [("No One", "Marking"), ("Left", "Unmarked")]
TEXT3 = [("Free Man", "x3"), ("Unmarked", "x3")]
# ============================================================== end of inputs

W, H = 1280, 720
RED = (232, 22, 34)

def font(name, px): return ImageFont.truetype(f"{FD}/{name}.ttf", int(px))

# ---------------------------------------------------------------- cut-outs
def mask_for(photo):
    os.makedirs(R5 + "/cut", exist_ok=True)
    p = R5 + "/cut/" + os.path.basename(photo).split(".")[0] + "_mask.png"
    if not os.path.exists(p):   # own process: BiRefNet needs ~5 GB; one photo at a time
        subprocess.run([sys.executable, "-c", "import sys\nfrom rembg import remove, new_session\nfrom PIL import Image\n"
                        "s=new_session('birefnet-general')\nim=Image.open(sys.argv[1]).convert('RGB')\n"
                        "remove(im,session=s,only_mask=True).save(sys.argv[2])", photo, p], check=True)
    return Image.open(p).convert("L")

def grade(rgb, light):
    """Classic photo grade only (no AI): clarity, contrast curve, sharpen, and a side light across the frame."""
    a = np.asarray(rgb).astype(np.float32) / 255
    blur = np.asarray(rgb.filter(ImageFilter.GaussianBlur(28))).astype(np.float32) / 255
    a = np.clip(a + 0.25 * (a - blur), 0, 1)                                    # clarity (local contrast)
    a = np.clip((a - 0.5) * 1.12 + 0.5, 0, 1)                                   # contrast
    a = a ** 1.05
    h, w = a.shape[:2]
    g = np.linspace(1.12, 0.80, w) if light == "left" else np.linspace(0.80, 1.12, w)
    a = np.clip(a * g[None, :, None], 0, 1)                                     # side light
    lum = a.mean(2, keepdims=True); a = np.clip(lum + (a - lum) * 0.92, 0, 1)   # a touch less saturated, like press photos
    im = Image.fromarray((a * 255).astype(np.uint8))
    return im.filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))

def cutout(photo, place):
    src = Image.open(photo).convert("RGB"); m = mask_for(photo)
    s = place["scale"]; size = (round(src.width * s), round(src.height * s))
    src = src.resize(size, Image.LANCZOS); m = m.resize(size, Image.LANCZOS)
    rgb = grade(src, place["light"])
    m = m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))   # clean, tight edge, no halo
    cut = rgb.convert("RGBA"); cut.putalpha(m)
    ext = place.get("extend", 0)
    if ext:   # the photo stops at the chest: carry the bottom rows down, blurred and darkened (clothes only, never the face)
        band = cut.crop((0, cut.height - 6, cut.width, cut.height)).resize((cut.width, ext), Image.BILINEAR)
        band = band.filter(ImageFilter.GaussianBlur(6))
        arr = np.asarray(band).astype(np.float32); fade = np.linspace(0.9, 0.55, ext)[:, None, None]
        arr[..., :3] *= fade; band = Image.fromarray(arr.astype(np.uint8))
        big = Image.new("RGBA", (cut.width, cut.height + ext), (0, 0, 0, 0)); big.paste(cut, (0, 0)); big.paste(band, (0, cut.height))
        cut = big
    return cut

def put_face(canvas, cut, place, shadow=0.55):
    x, y = place["x"], place["y"]
    a = cut.getchannel("A")
    sh = Image.new("RGBA", cut.size, (0, 0, 0, 0)); sh.putalpha(a.point(lambda v: int(v * shadow)))
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    off = -10 if place["light"] == "right" else 10
    canvas.alpha_composite(sh, (x + off, y + 4)) if 0 else _paste(canvas, sh, x + off, y + 4)
    _paste(canvas, cut, x, y)

def _paste(canvas, im, x, y):
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0)); layer.paste(im, (x, y), im)
    canvas.alpha_composite(layer)

# ---------------------------------------------------------------- perspective
def homography(pairs):
    import cv2
    src = np.float32([p[0] for p in pairs]); dst = np.float32([p[1] for p in pairs])
    Hm, _ = cv2.findHomography(src, dst); return Hm

def proj(Hm, x, z):
    v = Hm @ np.array([x, z, 1.0]); return (v[0] / v[2], v[1] / v[2])

def unproj(Hm, px, py):
    v = np.linalg.inv(Hm) @ np.array([px, py, 1.0]); return (v[0] / v[2], v[1] / v[2])

def disc_poly(Hm, foot, r, n=48):
    wx, wz = unproj(Hm, *foot)
    return [proj(Hm, wx + r * math.cos(t), wz + r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]

def players_mask(plate, feet, w=40, h=100):
    """Only the players' own pixels (non-grass) in a box above each foot: they go back on top of the drawing."""
    a = np.asarray(plate.convert("HSV")).astype(int)
    grass = (a[..., 0] > 45) & (a[..., 0] < 110) & (a[..., 1] > 70)
    m = np.zeros(grass.shape, bool)
    for fx, fy in feet:
        x0, x1, y0, y1 = int(fx - w), int(fx + w), int(fy - h), int(fy + 8)
        m[y0:y1, x0:x1] = ~grass[y0:y1, x0:x1]
    # white pitch lines are not players
    rgb = np.asarray(plate).astype(int); white = (rgb.min(2) > 200) & (np.ptp(rgb, 2) < 25)
    line = white & ~np.pad(white, 3)[3:-3, 6:] if False else white
    m &= ~(line & ~_near_body(m))
    return Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.7))

def _near_body(m):
    from scipy import ndimage
    core = ndimage.binary_opening(m, np.ones((5, 5)))
    return ndimage.binary_dilation(core, np.ones((7, 7)))

def glow(layer, radius, strength=1.0):
    g = layer.filter(ImageFilter.GaussianBlur(float(radius)))
    if strength != 1.0:
        a = g.getchannel("A").point(lambda v: min(255, int(v * strength))); g.putalpha(a)
    return g

def thick_segment(d, p, q, w0, w1, fill):
    """A line that is wider at the near end (perspective), as a polygon."""
    dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L
    d.polygon([(p[0] + nx * w0 / 2, p[1] + ny * w0 / 2), (q[0] + nx * w1 / 2, q[1] + ny * w1 / 2),
               (q[0] - nx * w1 / 2, q[1] - ny * w1 / 2), (p[0] - nx * w0 / 2, p[1] - ny * w0 / 2)], fill=fill)

def trim(Hm, foot, other, r):
    """Pull a segment end back to the disc's rim (in world metres) so lines meet the rings, not the feet."""
    a = np.array(unproj(Hm, *foot)); b = np.array(unproj(Hm, *other)); v = b - a; v /= np.linalg.norm(v)
    return proj(Hm, *(a + v * r))

# ---------------------------------------------------------------- text blocks
def skew(im, k):
    """Italic-style slant: shift each row right by k * (rows from the bottom)."""
    w, h = im.size; extra = int(abs(k) * h) + 2
    return im.transform((w + extra, h), Image.AFFINE, (1, k, -k * h if k > 0 else 0, 0, 1, 0), Image.BICUBIC)

def text_img(txt, f, fill, pad=(0, 0)):
    b = f.getbbox(txt); w, h = b[2] - b[0], b[3] - b[1]
    im = Image.new("RGBA", (w + 2 * pad[0], h + 2 * pad[1]), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((pad[0] - b[0], pad[1] - b[1]), txt, font=f, fill=fill); return im

def shadow_of(im, blur, alpha, color=(0, 0, 0)):
    s = Image.new("RGBA", im.size, color + (0,)); s.putalpha(im.getchannel("A").point(lambda v: int(v * alpha)))
    return s.filter(ImageFilter.GaussianBlur(blur))

# ---------------------------------------------------------------- the plate with the drawing on it
SS = 2   # the plate is drawn at 2x the canvas, then shrunk (smooth edges)

def load_plate(cfg):
    """The picture placed on a 2x canvas, graded; returns (image, homography, points) all in 2x-canvas pixels."""
    import cv2
    src = Image.open(cfg["path"]).convert("RGB")
    if cfg.get("hide"):   # broadcast graphics (score bug, clock): filled from the pixels around them (classic inpaint, no AI)
        a = np.asarray(src).copy(); m = np.zeros(a.shape[:2], np.uint8)
        for x0, y0, x1, y1 in cfg["hide"]: m[y0:y1, x0:x1] = 255
        src = Image.fromarray(cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA))
    if cfg.get("mirror"): src = src.transpose(Image.FLIP_LEFT_RIGHT)
    if cfg["grade"] == "footage":   # low-res fan video: light denoise before scaling (pitch only; never a face)
        src = Image.fromarray(cv2.fastNlMeansDenoisingColored(np.asarray(src), None, 3, 3, 7, 21))
    s = cfg["scale"] * SS; ox, oy = cfg["ox"] * SS, cfg["oy"] * SS
    big = src.resize((round(src.width * s), round(src.height * s)), Image.LANCZOS)
    canvas = Image.new("RGB", (W * SS, H * SS), (10, 14, 22))
    canvas.paste(big, (int(ox), int(oy)))
    if ox > 0:   # left of the picture (behind the face): dark, with a soft ramp into the picture
        dark = Image.new("RGB", canvas.size, (8, 10, 16)); ramp = np.zeros((canvas.height, canvas.width), np.float32)
        ramp[:, int(ox):] = np.clip((np.arange(canvas.width - int(ox)) / (140 * SS)), 0, 1)[None, :]
        canvas = Image.composite(canvas, dark, Image.fromarray((ramp * 255).astype(np.uint8)))
    if cfg["grade"] == "footage":
        a = np.asarray(canvas).astype(np.float32)
        a = a * np.array([0.80, 0.93, 0.98])                   # less yellow (broadcast green)
        a = np.clip((a - 38) / (238 - 38), 0, 1) ** 1.25 * 255  # lift the haze: levels + darker mids
        lum = a.mean(2, keepdims=True); a = np.clip(lum + (a - lum) * 1.18, 0, 255); canvas = Image.fromarray(a.astype(np.uint8))
    T = np.array([[s, 0, ox], [0, s, oy], [0, 0, 1.0]])
    Hm = T @ homography(cfg["lines"])
    tp = lambda p: (p[0] * s + ox, p[1] * s + oy)
    pts = dict(city=[tp(p) for p in cfg["city"]], chelsea=[tp(p) for p in cfg["chelsea"]], others=[tp(p) for p in cfg["others"]],
               key=tp(cfg["key"]), chain=[tp(cfg["city"][i]) for i in cfg["chain"]], ph=cfg["ph"] * s)
    return canvas, Hm, pts

def ppm(Hm, foot):
    """Pixels per metre (across the pitch) at a foot position: line and ring sizes follow the perspective."""
    wx, wz = unproj(Hm, *foot); a = np.array(proj(Hm, wx, wz)); b = np.array(proj(Hm, wx, wz + 1)); c = np.array(proj(Hm, wx + 1, wz))
    return float(np.linalg.norm(a - b) + np.linalg.norm(a - c)) / 2

def plate_with_rings(cfg, style):
    """style 'glow' = t5_1 (red ring discs, glowing red/white lines, yellow disc); 'flat' = t5_2 (flat red discs, white lines)."""
    plate, Hm, P = load_plate(cfg)
    under = Image.new("RGBA", plate.size, (0, 0, 0, 0))
    chain, KEY = P["chain"], P["key"]
    R = cfg.get("disc", 0.95)   # disc radius, metres
    if style == "glow":
        lines = Image.new("RGBA", plate.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lines)
        core = Image.new("RGBA", plate.size, (0, 0, 0, 0)); dc = ImageDraw.Draw(core)
        for p, q in zip(chain, chain[1:]):
            a, b = trim(Hm, p, q, R), trim(Hm, q, p, R); s0, s1 = ppm(Hm, a), ppm(Hm, b)
            thick_segment(dl, a, b, 0.42 * s0, 0.42 * s1, (235, 30, 30, 255))
            thick_segment(dc, a, b, 0.13 * s0, 0.13 * s1, (255, 235, 225, 255))
        g = 0.35 * ppm(Hm, chain[0])
        under.alpha_composite(_tint(glow(lines, g, 1.4), (255, 120, 40))); under.alpha_composite(lines); under.alpha_composite(core)
        rings = Image.new("RGBA", plate.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(rings)
        for f in chain:
            outer = disc_poly(Hm, f, R); inner = disc_poly(Hm, f, R * 0.62); mid = disc_poly(Hm, f, R * 0.82)
            dr.polygon(outer, fill=(150, 18, 18, 235)); dr.polygon(mid, fill=(232, 40, 30, 255))
            dr.polygon(inner, fill=(110, 12, 12, 235)); dr.line(mid + [mid[0]], fill=(255, 200, 150, 255), width=max(2, int(0.05 * ppm(Hm, f))))
        under.alpha_composite(_tint(glow(rings, g, 1.5), (255, 170, 40))); under.alpha_composite(rings)
        key = Image.new("RGBA", plate.size, (0, 0, 0, 0)); dk = ImageDraw.Draw(key)
        dk.polygon(disc_poly(Hm, KEY, R * 1.15), fill=(255, 236, 120, 255)); dk.polygon(disc_poly(Hm, KEY, R * 0.8), fill=(255, 250, 215, 255))
        under.alpha_composite(_tint(glow(key, g * 1.4, 2.0), (255, 215, 50))); under.alpha_composite(key)
    else:
        lines = Image.new("RGBA", plate.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lines)
        for p, q in zip(chain, chain[1:]):
            s0, s1 = ppm(Hm, p), ppm(Hm, q); thick_segment(dl, p, q, 0.32 * s0, 0.32 * s1, (255, 255, 255, 255))
        under.alpha_composite(shadow_of(lines, 3, 0.35)); under.alpha_composite(lines)
        discs = Image.new("RGBA", plate.size, (0, 0, 0, 0)); dd = ImageDraw.Draw(discs)
        for f in chain:
            dd.polygon(disc_poly(Hm, f, R), fill=(170, 0, 10, 255)); dd.polygon(disc_poly(Hm, f, R * 0.9), fill=(236, 16, 28, 255))
        under.alpha_composite(discs)
        key = Image.new("RGBA", plate.size, (0, 0, 0, 0)); dk = ImageDraw.Draw(key)
        dk.polygon(disc_poly(Hm, KEY, R * 1.1), fill=(255, 220, 40, 255)); dk.polygon(disc_poly(Hm, KEY, R * 0.8), fill=(255, 240, 120, 255))
        under.alpha_composite(_tint(glow(key, 0.4 * ppm(Hm, KEY), 1.4), (255, 210, 40))); under.alpha_composite(key)
    base = plate.convert("RGBA"); base.alpha_composite(under)
    ph = P["ph"]
    pm = players_mask(plate, P["city"] + P["chelsea"] + P["others"], w=ph * 0.45, h=ph * 1.05)
    top = plate.convert("RGBA"); top.putalpha(pm); base.alpha_composite(top)   # players stand on the drawing
    return base, Hm, P

def _tint(layer, rgb):
    t = Image.new("RGBA", layer.size, rgb + (0,)); t.putalpha(layer.getchannel("A")); return t

def spotlight(base, foot, top_y, wb, wt, color=(255, 226, 80)):
    """A soft vertical beam from the stands down onto the free man."""
    w, h = base.size; fx, fy = foot; arr = np.zeros((h, w), np.float32)
    for y in range(int(max(0, top_y)), int(min(h, fy + 1))):
        t = (y - top_y) / max(1, fy - top_y); half = (wt + (wb - wt) * t) / 2
        xs = np.arange(max(0, int(fx - half * 1.3)), min(w, int(fx + half * 1.3) + 1)); u = np.abs(xs - fx) / max(1, half)
        arr[y, xs] = np.clip(1.15 - u, 0, 1) ** 1.4 * (0.30 + 0.55 * t ** 1.2)
    arr = np.asarray(Image.fromarray((arr * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(np.float32)[..., None] / 255
    rgb = np.asarray(base.convert("RGB")).astype(np.float32); col = np.array(color, np.float32)[None, None, :]
    out = rgb * (1 - arr * 0.55) + arr * col * 1.05 + rgb * arr * 0.15
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).convert("RGBA")

def vignette(im, k=0.35):
    w, h = im.size; y, x = np.mgrid[0:h, 0:w]; r = np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2))
    f = np.clip(1 - k * np.clip(r - 0.55, 0, None) ** 1.5, 0, 1)
    a = np.asarray(im.convert("RGB")).astype(np.float32) * f[..., None]
    return Image.fromarray(a.astype(np.uint8)).convert("RGBA")

def pop_plate(im, sat=1.12, con=1.06):
    return ImageEnhance.Contrast(ImageEnhance.Color(im.convert("RGB")).enhance(sat)).enhance(con).convert("RGBA")

def badge(name, size):
    sys.path.insert(0, REPO + "/docs/marketing/photo-posts"); import pl_round as pr
    return pr.badge(name, size)

# ---------------------------------------------------------------- t5_1  (xB-xdMZTzvA)
def red_arrow(canvas, start, ctrl, tip, w=34):
    """Curved fat arrow, red with a white edge (like the original's)."""
    S = 3; big = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
    pts = [((1 - t) ** 2 * start[0] + 2 * (1 - t) * t * ctrl[0] + t * t * tip[0],
            (1 - t) ** 2 * start[1] + 2 * (1 - t) * t * ctrl[1] + t * t * tip[1]) for t in np.linspace(0, 0.74, 40)]
    end = pts[-1]; dx, dy = tip[0] - end[0], tip[1] - end[1]; L = math.hypot(dx, dy); ux, uy = dx / L, dy / L; nx, ny = -uy, ux
    def body(wid, col, tp):
        left, right = [], []
        for i, (x, y) in enumerate(pts):
            j = min(i + 1, len(pts) - 1); k = max(i - 1, 0); tx, ty = pts[j][0] - pts[k][0], pts[j][1] - pts[k][1]
            tl = math.hypot(tx, ty) or 1; mx, my = -ty / tl, tx / tl; ww = wid * (0.55 + 0.45 * i / (len(pts) - 1)) / 2
            left.append(((x + mx * ww) * S, (y + my * ww) * S)); right.append(((x - mx * ww) * S, (y - my * ww) * S))
        d.polygon(left + right[::-1], fill=col)
        hw = wid * 1.05
        d.polygon([((end[0] + nx * hw) * S, (end[1] + ny * hw) * S), (tp[0] * S, tp[1] * S), ((end[0] - nx * hw) * S, (end[1] - ny * hw) * S)], fill=col)
    body(w + 9, (255, 255, 255, 255), tip)
    body(w, (226, 22, 30, 255), (tip[0] - ux * 6, tip[1] - uy * 6))
    sm = big.resize((W, H), Image.LANCZOS)
    _paste(canvas, shadow_of(sm, 6, 0.55), 4, 6); canvas.alpha_composite(sm)

def title_boxes_1(line1, line2):
    f1 = font("Poppins-BlackItalic", 82)
    def fit(txt, maxw, start):
        s = start
        while s > 40 and text_img(txt, font("Poppins-BlackItalic", s), (0, 0, 0)).width > maxw: s -= 2
        return font("Poppins-BlackItalic", s)
    f2 = fit(line2, 640, 92)
    L = Image.new("RGBA", (900, 260), (0, 0, 0, 0)); k = 0.16
    t2 = text_img(line2, f2, (255, 255, 255)); x2, y2 = 24, 92; h2 = t2.height + 44; w2 = t2.width + 58
    red = Image.new("RGBA", L.size, (0, 0, 0, 0))
    poly2 = [(x2 + k * h2, y2), (x2 + w2 + k * h2, y2), (x2 + w2, y2 + h2), (x2, y2 + h2)]
    ImageDraw.Draw(red).polygon(poly2, fill=(255, 255, 255, 255))
    ga = np.zeros((L.size[1], L.size[0], 4), np.uint8)
    for yy in range(L.size[1]):
        t = np.clip((yy - y2) / max(1, h2), 0, 1); ga[yy, :, :3] = (int(240 - 50 * t), int(38 - 26 * t), int(40 - 24 * t))
    ga[..., 3] = np.asarray(red.getchannel("A")); grad = Image.fromarray(ga)
    edge = Image.new("RGBA", L.size, (0, 0, 0, 0)); ImageDraw.Draw(edge).polygon(poly2, outline=(110, 0, 8, 255), width=3)
    L.alpha_composite(grad); L.alpha_composite(edge)
    L.alpha_composite(shadow_of(t2, 3, 0.5), (x2 + 29 + int(k * 22) + 3, y2 + 22 + 4))
    L.alpha_composite(t2, (x2 + 29 + int(k * 22), y2 + 22))
    t1 = text_img(line1, f1, (12, 12, 14)); x1, y1 = 72, 6; h1 = t1.height + 34; w1 = t1.width + 56
    wb = Image.new("RGBA", L.size, (0, 0, 0, 0)); ImageDraw.Draw(wb).polygon(
        [(x1 + k * h1, y1), (x1 + w1 + k * h1, y1), (x1 + w1, y1 + h1), (x1, y1 + h1)], fill=(255, 255, 255, 255))
    L.alpha_composite(shadow_of(wb, 6, 0.55)); L.alpha_composite(wb)
    L.alpha_composite(t1, (x1 + 26 + int(k * 17), y1 + 17))
    full = Image.new("RGBA", (L.width + 40, L.height + 40), (0, 0, 0, 0)); full.alpha_composite(shadow_of(L, 9, 0.6), (26, 30)); full.alpha_composite(L, (20, 20))
    return full.rotate(2.2, resample=Image.BICUBIC, expand=True)

_CACHE = {}
def t5_1(txt):
    if "p1" not in _CACHE:
        base, Hm, P = plate_with_rings(USE_PLATE_1, "glow")
        kx, ky = P["key"]; kp = ppm(Hm, P["key"])
        base = spotlight(base, (kx, ky + 0.1 * kp), 150 * SS, 3.4 * kp, 2.2 * kp)
        im = base.resize((W, H), Image.LANCZOS); im = pop_plate(im, 1.1, 1.05); im = vignette(im, 0.25)
        key = (kx / SS, ky / SS); head = P["ph"] / SS
        red_arrow(im, (key[0] + 175, key[1] - head - 150), (key[0] + 60, key[1] - head - 175), (key[0] + 10, key[1] - head - 14), w=30)
        for name, cx, cy, sz in [("Chelsea", 560, 612, 160), ("Man City", 700, 606, 160)]:
            b = badge(name, sz); _paste(im, shadow_of(b, 8, 0.7), int(cx - b.width / 2) + 4, int(cy - b.height / 2) + 7)
            _paste(im, b, int(cx - b.width / 2), int(cy - b.height / 2))
        cut = cutout(PHOTO_ALONSO_1, PLACE_1); put_face(im, cut, PLACE_1)
        _CACHE["p1"] = im
    im = _CACHE["p1"].copy()
    tb = title_boxes_1(*txt); _paste(im, tb, -14, -26)
    return im.convert("RGB")

# ---------------------------------------------------------------- t5_2  (e7Vbb_rITho)
def t5_2(txt, plate=None):
    ck = "p2" if plate is None else "p2:" + plate["path"] + str(plate["scale"])
    if ck not in _CACHE:
        base, Hm, P = plate_with_rings(plate or USE_PLATE_2, "flat")
        im = base.resize((W, H), Image.LANCZOS); im = pop_plate(im, 1.08, 1.04)
        a = np.asarray(im.convert("RGB")).astype(np.float32); hh = np.arange(H)[:, None]
        st = np.clip((330 - hh) / 330, 0, 1); a = a * (1 - 0.40 * st[..., None]) + np.array([30, 10, 60]) * 0.25 * st[..., None]
        xx = np.arange(W)[None, :]; lf = np.clip((700 - xx) / 700, 0, 1); a *= (1 - 0.55 * lf[..., None] ** 1.3)
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
        cut = cutout(PHOTO_MARESCA_2, PLACE_2); put_face(im, cut, PLACE_2, shadow=0.7)
        _CACHE[ck] = im
    im = _CACHE[ck].copy()
    top, bot = txt
    f1 = font("Poppins-Bold", 108); t1 = text_img(top, f1, (255, 255, 255))
    cx = 905; _paste(im, shadow_of(t1, 10, 0.8), int(cx - t1.width / 2) + 3, 80 + 6); _paste(im, t1, int(cx - t1.width / 2), 80)
    f2 = font("Poppins-ExtraBoldItalic", 104); t2 = text_img(bot, f2, (255, 255, 255))
    while t2.width > 650: f2 = font("Poppins-ExtraBoldItalic", f2.size - 4); t2 = text_img(bot, f2, (255, 255, 255))
    bw, bh = max(t2.width + 80, 560), 118; x0 = int(cx - bw / 2); y0 = 210; k = 14
    box = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(box).polygon([(x0 + k, y0 - 2), (x0 + bw + k, y0 - 6), (x0 + bw - 2, y0 + bh), (x0 - 4, y0 + bh + 4)], fill=(238, 18, 26, 255))
    im.alpha_composite(shadow_of(box, 10, 0.55)); im.alpha_composite(box)
    _paste(im, shadow_of(t2, 4, 0.35), int(cx - t2.width / 2) + 2, y0 + (bh - t2.height) // 2 + 3)
    _paste(im, t2, int(cx - t2.width / 2), y0 + (bh - t2.height) // 2)
    return im.convert("RGB")

# ---------------------------------------------------------------- t5_3  (LSd2dBYT6Uo)
def figure(i, height):
    src = Image.open(FIGS).convert("RGB"); m = mask_for(FIGS)
    cols = [(113, 579), (742, 1326), (1491, 1861), (2149, 2584)][i]
    box = (cols[0] - 10, 140, cols[1] + 10, 1330)
    f = src.crop(box).convert("RGBA"); f.putalpha(m.crop(box).filter(ImageFilter.MinFilter(3)))
    f = f.crop(f.getbbox()); k = height / f.height
    return f.resize((round(f.width * k), round(height)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.0, 60, 1))

def rim(fig, color=(255, 255, 255), alpha=0.55):
    """Thin cool rim so a black kit reads on the dark board."""
    a = fig.getchannel("A"); edge = ImageChops.subtract(a, a.filter(ImageFilter.MinFilter(5)))
    r = Image.new("RGBA", fig.size, color + (0,)); r.putalpha(edge.point(lambda v: int(v * alpha)).filter(ImageFilter.GaussianBlur(0.8)))
    out = fig.copy(); out.alpha_composite(r); return out

def bubble(text, fill, fg):
    f = font("Poppins-Bold", 48); t = text_img(text, f, fg)
    w, h = t.width + 44, 74; im = Image.new("RGBA", (w + 20, h + 24), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w, h], 10, fill=fill); d.polygon([(w - 34, h - 1), (w - 8, h - 1), (w - 10, h + 20)], fill=fill)
    im.alpha_composite(t, ((w - t.width) // 2, (h - t.height) // 2 - 2))
    out = Image.new("RGBA", (im.width + 30, im.height + 30), (0, 0, 0, 0)); out.alpha_composite(shadow_of(im, 6, 0.6), (17, 19)); out.alpha_composite(im, (15, 15))
    return out

def board_lines(im):
    """Thin grey penalty-box lines in perspective, like the original's board."""
    Hm = homography([((0, 22), (470, 162)), ((0, -40), (-420, 212)), ((18, 22), (842, 598)), ((18, -40), (-60, 790))])
    S = 3; L = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    def ln(a, b, n=40):
        pts = [proj(Hm, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in np.linspace(0, 1, n)]
        d.line([(x * S, y * S) for x, y in pts], fill=(88, 88, 92, 255), width=2 * S)
    ln((0, 60), (0, -80)); ln((0, 20.16), (16.5, 20.16)); ln((16.5, 20.16), (16.5, -60)); ln((5.5, 9.16), (5.5, -40)) if False else None
    ln((0, 9.16), (5.5, 9.16)); ln((5.5, 9.16), (5.5, -9.16)); ln((5.5, -9.16), (0, -9.16)); ln((60, 34), (-5, 34))
    im.alpha_composite(L.resize((W, H), Image.LANCZOS))

def t5_3(txt):
    im = Image.new("RGBA", (W, H), (14, 14, 16, 255))
    a = np.asarray(im).astype(np.float32); y, x = np.mgrid[0:H, 0:W]
    r = np.hypot((x - 420) / 900, (y - 380) / 600); a[..., :3] += (16 * np.clip(1 - r, 0, 1))[..., None]
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    board_lines(im)
    # discs (flat yellow with a soft glow), as in the original: (335,545) and (553,588), rx 72 ry 36
    dl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(dl)
    for cx, cy in [(335, 545), (553, 588)]: d.ellipse([cx - 72, cy - 36, cx + 72, cy + 36], fill=(250, 226, 70, 255))
    im.alpha_composite(_tint(glow(dl, 16, 1.3), (255, 210, 40))); im.alpha_composite(dl)
    # dashed yellow ring where the run started, dotted white curve to the free man
    S = 3; ov = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    cx, cy, rx, ry = 347, 222, 54, 17
    for t0 in np.arange(0, 2 * math.pi, 2 * math.pi / 22):
        pts = [((cx + rx * math.cos(t)) * S, (cy + ry * math.sin(t)) * S) for t in np.linspace(t0, t0 + 2 * math.pi / 22 * 0.55, 6)]
        d.line(pts, fill=(248, 224, 90, 255), width=4 * S)
    P0, P1, P2 = (402, 236), (710, 250), (645, 522)
    curve = [((1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]) for t in np.linspace(0, 1, 400)]
    acc, last, on = 0, curve[0], True; seg = [curve[0]]
    for p in curve[1:]:
        acc += math.hypot(p[0] - last[0], p[1] - last[1]); last = p; seg.append(p)
        if acc > (13 if on else 9):
            if on: d.line([(x * S, y * S) for x, y in seg], fill=(255, 255, 255, 255), width=5 * S)
            on, acc, seg = not on, 0, [p]
    ex, ey = curve[-1]; px, py = curve[-25]; ang = math.atan2(ey - py, ex - px)
    tip = (ex + 22 * math.cos(ang), ey + 22 * math.sin(ang))
    d.polygon([(tip[0] * S, tip[1] * S), ((ex + 16 * math.cos(ang + 1.75)) * S, (ey + 16 * math.sin(ang + 1.75)) * S),
               ((ex + 16 * math.cos(ang - 1.75)) * S, (ey + 16 * math.sin(ang - 1.75)) * S)], fill=(255, 255, 255, 255))
    im.alpha_composite(ov.resize((W, H), Image.LANCZOS))
    # players on the discs: City man (white bubble), Colwill (red bubble)
    city = rim(figure(3, 118), (200, 220, 255), 0.35); che = rim(figure(0, 112), (210, 225, 255), 0.7)
    _paste(im, city, 335 - city.width // 2, 545 + 8 - city.height); _paste(im, che, 553 - che.width // 2, 588 + 8 - che.height)
    b1 = bubble("DIAS", (236, 236, 238, 255), (20, 20, 22)); _paste(im, b1, 190, 325)
    b2 = bubble("COLWILL", (226, 30, 36, 255), (255, 255, 255)); _paste(im, b2, 352, 355)
    # face
    cut = cutout(PHOTO_ALONSO_3, PLACE_3); put_face(im, cut, PLACE_3, shadow=0.0)
    # title
    word, tag = txt
    f = font("Poppins-Medium", 98); t = text_img(word, f, (250, 250, 250))
    _paste(im, _tint(glow(t, 14, 0.9), (255, 255, 255)), 22, 88); _paste(im, t, 22, 88)
    ft = font("Poppins-Bold", 104); tt = text_img(tag, ft, (255, 255, 255))
    bx0 = 22 + t.width + 22; bw, bh = tt.width + 50, 134
    rb = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(rb).rounded_rectangle([bx0, 32, bx0 + bw, 32 + bh], 16, fill=(228, 32, 36, 255))
    im.alpha_composite(_tint(glow(rb, 18, 1.2), (255, 40, 40))); im.alpha_composite(rb)
    _paste(im, tt, bx0 + (bw - tt.width) // 2, 32 + (bh - tt.height) // 2 - 4)
    return im.convert("RGB")

# ---------------------------------------------------------------- sheet
def sheet(rows, fname="sheet.jpg"):
    cw, ch = 640, 360; lab = 34
    sh = Image.new("RGB", (cw * 3 + 40, (ch + lab) * len(rows) + 20), (24, 24, 28)); d = ImageDraw.Draw(sh); f = font("Poppins-Bold", 22)
    for r, (ref, ours) in enumerate(rows):
        y = 10 + r * (ch + lab)
        for c, (name, path) in enumerate([("ORIGINAL", ref)] + ours):
            x = 10 + c * (cw + 10); d.text((x, y), name, font=f, fill=(230, 230, 230))
            sh.paste(Image.open(path).convert("RGB").resize((cw, ch), Image.LANCZOS), (x, y + lab - 4))
    sh.save(OUT + "/" + fname, quality=90)

def main():
    os.makedirs(OUT, exist_ok=True); rows = []
    for n, fn, texts in [(1, t5_1, TEXT1), (2, t5_2, TEXT2), (3, t5_3, TEXT3)]:
        ours = []
        for j, txt in enumerate(texts):
            p = f"{OUT}/t5_{n}{'' if j == 0 else 'b'}.jpg"; fn(txt).save(p, quality=93); ours.append((f"OURS {n}{'' if j == 0 else 'b'}: " + " / ".join(txt), p)); print(p)
        rows.append((REFS[n], ours))
    p = f"{OUT}/t5_2c.jpg"; t5_2(TEXT2[0], PLATE2_FK).save(p, quality=93); print(p)   # free-kick footage option
    p = f"{OUT}/t5_2r.jpg"; t5_2(TEXT2[0], PLATE_HD_ROGERS).save(p, quality=93); print(p)   # Rogers HD option
    sheet(rows, "sheet_hd.jpg" if USE_PLATE_1 is PLATE_HD_COLWILL else "sheet.jpg"); print(OUT + "/sheet_hd.jpg")

if __name__ == "__main__":
    main()
