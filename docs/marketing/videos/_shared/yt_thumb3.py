"""Three YouTube Test & Compare thumbnails for the Cunha long video (Harry, 7 Dec 2026: "the thumbnail has to show
that he's scoring a goal"). Each shows a goal with the ball in the net. python3 yt_thumb3.py <outdir>"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import yt_thumb2 as T2
B = T2.B; W, H, YEL = 1280, 720, (255, 214, 0)
PH = "/home/user/Tierlist/.recordings/v31/photos/"; BALL = "/home/user/Tierlist/public/star/ball.png"

def goal(im, x0, y0, w, h, ball_at=None, ball_r=34):
    """A goal seen from the front: net first, then white posts with a dark edge, then the ball bulging the net."""
    d = ImageDraw.Draw(im, "RGBA")
    d.rectangle([x0, y0, x0 + w, y0 + h], fill=(10, 30, 15, 70))
    s = 22
    for x in range(x0, x0 + w + 1, s): d.line([(x, y0), (x, y0 + h)], fill=(255, 255, 255, 110), width=2)
    for y in range(y0, y0 + h + 1, s): d.line([(x0, y), (x0 + w, y)], fill=(255, 255, 255, 110), width=2)
    pw = max(10, w // 40)
    for box in ([x0 - pw, y0 - pw, x0, y0 + h], [x0 + w, y0 - pw, x0 + w + pw, y0 + h], [x0 - pw, y0 - pw, x0 + w + pw, y0]):
        d.rectangle([box[0] - 3, box[1] - 3, box[2] + 3, box[3] + 3], fill=(0, 0, 0, 200)); d.rectangle(box, fill=(255, 255, 255, 255))
    if ball_at:
        bx, by = ball_at
        # net bulge: a soft light ring round the ball
        g = Image.new("L", im.size, 0); ImageDraw.Draw(g).ellipse([bx - ball_r * 2.2, by - ball_r * 2.2, bx + ball_r * 2.2, by + ball_r * 2.2], fill=110)
        im.alpha_composite(Image.new("RGBA", im.size, (255, 255, 255, 255)), (0, 0)) if False else None
        im.paste(Image.composite(Image.new("RGBA", im.size, (255, 255, 255, 255)), im, g.filter(ImageFilter.GaussianBlur(18))), (0, 0))
        b = Image.open(BALL).convert("RGBA").resize((2 * ball_r, 2 * ball_r), Image.LANCZOS)
        im.alpha_composite(b, (int(bx - ball_r), int(by - ball_r)))

def trail(im, pts):
    """A dashed yellow curl from the boot to the ball."""
    d = ImageDraw.Draw(im)
    for i in range(0, len(pts) - 1, 2):
        d.line([pts[i], pts[i + 1]], fill=(0, 0, 0), width=14); d.line([pts[i], pts[i + 1]], fill=YEL, width=8)

def curve(P0, P1, P2, n=36, t1=1.0): return [((1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]) for t in np.linspace(0, t1, n)]

def cut(path, h, outline=10):
    C = Image.open(path).convert("RGBA"); s = h / C.height; C = C.resize((int(C.width * s), int(C.height * s)), Image.LANCZOS)
    return B.outline2(pad(C, outline + 4), outline), s  # pad first: an outline touching the picture's edge got cut off flat (Ballon d'Or, 8 Dec)

def pad(C, p):
    P = Image.new("RGBA", (C.width + 2 * p, C.height + 2 * p), (0, 0, 0, 0)); P.paste(C, (p, p)); return P

def shadowed(im, C, x, y):
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.alpha_composite(C, (x + 14, y + 14)); a = np.array(sh); a[..., :3] = 0; a[..., 3] = (a[..., 3] * 0.45).astype(np.uint8)
    im.alpha_composite(Image.fromarray(a).filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(C, (x, y))

def label(im, words, x, y, maxw, size=130, anchor="tl", tilt=3):
    lines = words.split("|"); dd = ImageDraw.Draw(Image.new("L", (1, 1))); f = B.PX(size)
    def sz(f): bbs = [dd.textbbox((0, 0), ln, font=f) for ln in lines]; return bbs, max(b[2] - b[0] for b in bbs), sum(b[3] - b[1] for b in bbs) + 22 * (len(lines) - 1)
    bbs, tw, th = sz(f)
    while tw > maxw: f = B.PX(f.size - 6); bbs, tw, th = sz(f)
    L = Image.new("RGBA", (tw + 64, th + 52), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    dl.rectangle([8, 8, L.width - 1, L.height - 1], fill=(0, 0, 0, 200)); dl.rectangle([0, 0, L.width - 9, L.height - 9], fill=YEL)
    yy = 20
    for ln, bb in zip(lines, bbs): dl.text((28 - bb[0], yy - bb[1]), ln, font=f, fill=(12, 12, 12)); yy += bb[3] - bb[1] + 22
    L = L.rotate(tilt, expand=True, resample=Image.BICUBIC)
    if anchor == "tr": x -= L.width
    if anchor == "bl": y -= L.height
    if anchor == "br": x -= L.width; y -= L.height
    im.alpha_composite(L, (int(x), int(y))); return (int(x), int(y), L.width, L.height)

def ring(im, cx, cy, rx=78, ry=52):
    ImageDraw.Draw(im).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=(235, 30, 40), width=12)

def save(im, out): im.convert("RGB").save(out, quality=95); print(out, "brightness", round(np.asarray(im.convert("L")).mean()))

def thumb_A(out):
    """Title 1. Cunha strikes, the ball curls into the top corner, the planted foot circled, ON PURPOSE?"""
    im = T2.pitch(); goal(im, 700, 70, 520, 250, ball_at=(1150, 128), ball_r=40)
    C, s = cut(PH + "cut_cunha_strike.png", 740); hx, hy = -20, H - C.height + 10; shadowed(im, C, hx, hy)
    boot = (hx + int(1000 * s), hy + int(1150 * s))
    trail(im, curve(boot, (780, 260), (1110, 150), t1=0.97))
    fx, fy = hx + 10 + int(476 * s), min(hy + 10 + int(1290 * s), H - 60); ring(im, fx, fy)
    label(im, "ON|PURPOSE?", W - 30, H - 20, 470, anchor="br"); save(im, out)

def thumb_B(out):
    """Title 2. Left: he shoots. Middle top: GOAL. Right: on the floor. SCORES. FALLS."""
    im = T2.pitch(); goal(im, 380, 40, 400, 200, ball_at=(722, 90), ball_r=34)
    C, s = cut(PH + "cut_cunha_strike.png", 600); hx, hy = -40, H - C.height + 10; shadowed(im, C, hx, hy)
    boot = (hx + int(1000 * s), hy + int(1150 * s)); trail(im, curve(boot, (640, 420), (705, 118), t1=0.95))
    F, s2 = cut(PH + "cut_cunha_floor.png", 400); shadowed(im, F, W - F.width + 10, H - F.height + 30)
    label(im, "SCORES.|FALLS.", W - 20, 30, 400, size=110, anchor="tr", tilt=-3); save(im, out)

def thumb_C(out):
    """Title 3. Cunha and Mbappé, the same lean, both balls in the net behind. SAME LEAN."""
    im = T2.pitch(); goal(im, 330, 50, 620, 260, ball_at=(880, 110), ball_r=38)
    C, s = cut(PH + "cut_cunha_strike.png", 660); shadowed(im, C, -40, H - C.height + 20)
    M, s3 = cut(PH + "cut_mbappe_strike.png", 560); M = M.transpose(Image.FLIP_LEFT_RIGHT) if False else M
    shadowed(im, M, W - M.width + 10, H - M.height - 10)
    label(im, "SAME|LEAN", 650, 350, 300, size=120, anchor="tl", tilt=2); save(im, out)

def thumb_D(out):
    """The black one with more to it (Harry, 7 Dec): THE CUNHA SLIP + EXPLAINED, a spotlit goal behind him with the ball in
    the top corner, the curl from his boot, the planted foot circled."""
    im = Image.new("RGBA", (W, H), (12, 14, 18, 255))
    g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse([560, -120, 1380, 820], fill=120)
    im = Image.composite(Image.new("RGBA", (W, H), (70, 84, 96, 255)), im, g.filter(ImageFilter.GaussianBlur(120)))
    # a strip of dark grass at the bottom so he stands somewhere
    gr = Image.new("L", (W, H), 0); ImageDraw.Draw(gr).rectangle([0, 560, W, H], fill=160)
    im = Image.composite(Image.new("RGBA", (W, H), (28, 92, 44, 255)), im, gr.filter(ImageFilter.GaussianBlur(40)))
    goal(im, 720, 40, 520, 240, ball_at=(1170, 98), ball_r=38)
    C, s = cut(PH + "cut_cunha_strike.png", 690, 9); hx, hy = W - C.width - 60, H - C.height + 10; shadowed(im, C, hx, hy)
    ring(im, hx + 10 + int(476 * s), min(hy + 10 + int(1290 * s), H - 58), 70, 48)
    d = ImageDraw.Draw(im); y = 120
    for ln in ("THE CUNHA", "SLIP"):
        f = B.PX(140)
        while d.textlength(ln, font=f) > 560: f = B.PX(f.size - 4)
        bb = d.textbbox((0, 0), ln, font=f); d.text((60 + 7 - bb[0], y + 7 - bb[1]), ln, font=f, fill=(0, 0, 0)); d.text((60 - bb[0], y - bb[1]), ln, font=f, fill=(255, 255, 255)); y += bb[3] - bb[1] + 28
    f2 = B.PX(72); bb = d.textbbox((0, 0), "EXPLAINED", font=f2); y += 16
    d.rectangle([52, y, 52 + bb[2] - bb[0] + 56, y + bb[3] - bb[1] + 42], fill=B.GREEN); d.text((80 - bb[0], y + 21 - bb[1]), "EXPLAINED", font=f2, fill=(10, 12, 16))
    save(im, out)

def thumb_E(out):
    """WHY DOES HE FALL? (Harry, 7 Dec): the ball is in the net, and he is on the floor."""
    im = T2.pitch(); goal(im, 640, 40, 600, 270, ball_at=(1170, 104), ball_r=42)
    F, s = cut(PH + "cut_cunha_floor.png", 470); shadowed(im, F, W - F.width - 20, H - F.height + 20)
    label(im, "WHY DOES|HE FALL?", 40, 380, 560, size=130, anchor="tl", tilt=-2)
    save(im, out)

if __name__ == "__main__":
    o = sys.argv[1] if len(sys.argv) > 1 else "/home/user/Tierlist/.recordings/v31long"
    thumb_A(o + "/thumb_A.jpg"); thumb_B(o + "/thumb_B.jpg"); __import__("yt_thumb").thumb(o + "/thumb_C.jpg", "THE CUNHA|SLIP", "EXPLAINED", PH + "cut_cunha_strike.png")   # Harry: plain black, no goal; thumb_E(o + "/thumb_D.jpg")
