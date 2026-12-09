"""v4: fills every REAL STILL slot and the heat map with DRAWN recreations (Tifo paper figures, no photos).
Harry, 9 Dec: "fill in stills, fill in the heat map (I already said just guesstimate)".
  python3 stills4.py   -> .recordings/v43/long/stills/{madrid,doku52,cherki88,derby2022,header73,heatmap}.jpg + credits.json
Every card says it is an illustration; the heat map says ESTIMATE (a guess of where he plays, not data)."""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import scenes2 as S                                                     # noqa (fig, backdrop, pitch2d, TD, kit)
from kit import PX, tw, INK, WHITE, YEL, RED
import art as A
OUT = "/home/user/Tierlist/.recordings/v43/long/stills/"
UTD = (200, 40, 50)                                                     # a Man United red

def ball(im, x, y, r=16):
    d = ImageDraw.Draw(im); d.ellipse([x - r - 3, y - r - 3, x + r + 3, y + r + 3], fill=INK); d.ellipse([x - r, y - r, x + r, y + r], fill=WHITE)
def trail(im, pts, col=(255, 240, 200), w=8):
    d = ImageDraw.Draw(im)
    for (a, b) in zip(pts, pts[1:]): d.line([a, b], fill=col, width=w)
def save(im, fn):
    im = im.convert("RGB").resize((1280, 720), Image.LANCZOS); im.save(OUT + fn, quality=90); print(OUT + fn)

def madrid():
    im = A.backdrop("stadium_cold")
    S.fig(im, "benzema", "idle", 0.4, 1240, 1000, 84, flip=True)
    S.fig(im, "haaland", "dejected", 1.2, 780, 1020, 92)
    save(im, "madrid.jpg")
def chance(fn, anim, t, flip):
    """Haaland's pass: him on the ball, the pass line out to the shooter, two Barca shirts."""
    im = A.backdrop("stadium_warm"); x = 640 if not flip else 1280
    S.fig(im, "barca", "idle", 0.3, 1480 if not flip else 440, 990, 76, flip=not flip)
    S.fig(im, "barca2", "walk", 0.5, 1150 if not flip else 760, 1000, 80, flip=not flip)
    S.fig(im, "haaland", anim, t, x, 1020, 90, flip=flip)
    bx = x + (130 if not flip else -130); trail(im, [(bx, 1000), ((bx + 1920 * (0 if flip else 1)) / 2, 960), (1900 if not flip else 20, 900)])
    ball(im, bx + (90 if not flip else -90), 990)
    save(im, fn)
def derby():
    """The pull-back finds him: he stands still in space, the defender backs off towards his own goal."""
    im = A.backdrop("stadium_warm")
    S.fig(im, "barca", "walk", 0.2, 1420, 960, 70, flip=True, tint=(UTD, 0.75))
    S.fig(im, "haaland", "ready", 0.3, 760, 1020, 92)
    trail(im, [(1900, 1040), (1400, 1035), (900, 1025)]); ball(im, 880, 1022)
    save(im, "derby2022.jpg")
def header():
    im = A.backdrop("stadium_warm")
    S.fig(im, "barca", "idle", 0.7, 1350, 1000, 80, flip=True)
    S.fig(im, "haaland", "celebrate", 0.5, 760, 1020, 84)
    save(im, "header73.jpg")

def heatmap():
    """A GUESS of a Haaland game: hot in and around the box, a few warm spots, cold almost everywhere else."""
    pw, ph = 1500, 990; td = S.TD(-52.5, 52.5, 30, pw - 30, ph / 2); P = S.pitch2d(td, size=(pw, ph)).convert("RGB")
    yy, xx = np.mgrid[0:ph, 0:pw].astype(np.float32); heat = np.zeros((ph, pw), np.float32)
    for (x, y, sx, sy, a) in ((45.5, 0, 4.5, 6.5, 1.0), (48, -3, 3, 3, 0.9), (41, 4, 5, 5, 0.65), (44, -9, 3.5, 3.5, 0.5), (36, 0, 5, 7, 0.4),
                              (47.5, 6.5, 2.5, 2.5, 0.55), (28, -12, 4.5, 4.5, 0.45), (0.5, 0, 3, 3, 0.4), (22, 10, 4.5, 4.5, 0.38), (33, 14, 3.5, 3.5, 0.35)):
        cx, cy = td.p(x, y); heat += a * np.exp(-(((xx - cx) / td.r(sx)) ** 2 + ((yy - cy) / td.r(sy)) ** 2))
    heat = np.clip(heat / heat.max(), 0, 1)
    stops = [(0.0, (40, 140, 70)), (0.25, (120, 200, 60)), (0.5, (240, 230, 60)), (0.75, (245, 150, 40)), (1.0, (220, 40, 40))]
    col = np.zeros((ph, pw, 3), np.float32)
    for (a0, c0), (a1, c1) in zip(stops, stops[1:]):
        m = (heat >= a0) & (heat <= a1); f = ((heat - a0) / (a1 - a0))[..., None]
        col[m] = (np.array(c0) * (1 - f) + np.array(c1) * f)[m]
    alpha = (np.clip((heat - 0.08) / 0.3, 0, 1) * 0.85)[..., None]
    out = np.asarray(P).astype(np.float32) * (1 - alpha) + col * alpha
    im = Image.fromarray(out.astype(np.uint8)).convert("RGBA"); d = ImageDraw.Draw(im)
    f = PX(46); t = "ESTIMATE"; w = tw(t, f); d.rectangle([40, 34, 40 + w + 40, 34 + 72], fill=YEL); d.text((60, 40), t, font=f, fill=INK)
    f2 = PX(30); t2 = "CITY ATTACK THIS WAY >>"; d.text((pw - tw(t2, f2) - 50, ph - 70), t2, font=f2, fill=WHITE, stroke_width=4, stroke_fill=INK)
    im.convert("RGB").save(OUT + "heatmap.jpg", quality=92); print(OUT + "heatmap.jpg")

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    madrid(); chance("doku52.jpg", "point", 0.6, False); chance("cherki88.jpg", "point", 0.9, True); derby(); header(); heatmap()
    cred = {f: "Illustration" for f in ("madrid.jpg", "doku52.jpg", "cherki88.jpg", "derby2022.jpg", "header73.jpg")}
    cred["heatmap.jpg"] = "ESTIMATE · not match data"
    json.dump(cred, open(OUT + "credits.json", "w"), indent=1)
