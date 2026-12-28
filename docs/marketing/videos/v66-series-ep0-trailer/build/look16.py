"""Episode 1's look: the shorts' own look (v81 build/look.py), on a 16:9 picture, 1920 x 1080. Set EP1_TALL=1 for the 9:16 short.

The game is a phone game, so in 16:9 the phone stands on a dark, soft copy of its own picture. Our words go on the plain
dark strip at the bottom (y > BAND) or in the empty space beside the phone, never on the game's own words or on a player."""
import glob, os, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
V81 = "/home/user/Tierlist/docs/marketing/videos/v81-devlog-shorts/build"
sys.path.append(V81)
import look
TALL = os.environ.get("EP1_TALL") == "1"
if not TALL: look.W, look.H = 1920, 1080
from look import *
W, H = look.W, look.H
NIGHT = np.array((9, 12, 20), np.float32); BAND = 926
REC = "/home/user/Tierlist/.recordings/v66-ep1"; FOOT = REC + "/footage"; OLD = "/home/user/Tierlist/.recordings/v66-old-builds"; TMP = "/dev/shm/ep1/fr"


class Film:
    """One clip, as single pictures in memory. ss = picture dots per css px of the phone page (or per px of the 1920 x 1080 website films). fps = pictures a second at real speed."""
    def __init__(self, name, ss, fps, src=None, fit=False):
        """fit = a film from Harry's camera: made 1920 x 1080 and 30 pictures a second first"""
        self.name, self.ss, self.fps, self.c = name, ss, fps, {}; d = f"{TMP}/{name}"; src = src or f"{FOOT}/{name}.mp4"
        if not glob.glob(d + "/*.jpg") or os.path.getmtime(d) < os.path.getmtime(src):
            os.makedirs(d, exist_ok=True); [os.remove(f) for f in glob.glob(d + "/*")]
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-threads", "2", "-i", src, *(["-vf", "fps=30,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080"] if fit else []), "-q:v", "2", "-start_number", "0", f"{d}/f%05d.jpg"], check=True)
        self.f = sorted(glob.glob(d + "/f*.jpg")); self.n = len(self.f); h, w = cv2.imread(self.f[0]).shape[:2]; self.pw, self.ph = w / ss, h / ss

    def img(self, i, k=1.0):
        i = max(0, min(self.n - 1, int(i + 1e-3))); key = (i, k)
        if key not in self.c:
            if len(self.c) > 6: self.c.pop(next(iter(self.c)))
            im = cv2.cvtColor(cv2.imread(self.f[i]), cv2.COLOR_BGR2RGB); self.c[key] = im if k == 1 else cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        return self.c[key]

    def pane(self, i, cam, w, h, border=cv2.BORDER_REPLICATE):
        """cam = (css x, css y, px per css px): the spot in the middle of a w x h picture, and how close"""
        cx, cy, s = cam; r = s / self.ss; k = 1.0 if r > .75 else .6 if r > .42 else .3; im = self.img(i, k); q = s / (self.ss * k)
        M = np.float32([[q, 0, w / 2 - cx * s + (q - 1) / 2], [0, q, h / 2 - cy * s + (q - 1) / 2]])
        return cv2.warpAffine(im, M, (w, h), flags=cv2.INTER_LINEAR if q <= 1 else cv2.INTER_CUBIC, borderMode=border)

    def stage(self, i, cam, cx=None, w=None, h=None, r=34, edge=True):
        """the phone standing on a dark, soft copy of its own picture. cam as in pane; cx = where its middle is on screen"""
        w, h = w or W, h or H; px, py, s = cam; cx = w / 2 if cx is None else cx; X0, X1, Y0, Y1 = cx - px * s, cx + (self.pw - px) * s, h / 2 - py * s, h / 2 + (self.ph - py) * s
        if X0 <= 1 and X1 >= w - 1 and Y0 <= 1 and Y1 >= h - 1: return self.pane(i, (px + (w / 2 - cx) / s, py, s), w, h)
        fr = self.back(i, w, h); im = self.pane(i, (px + (w / 2 - cx) / s, py, s), w, h); m = Image.new("L", (w // 2, h // 2)); ImageDraw.Draw(m).rounded_rectangle([X0 / 2, Y0 / 2, X1 / 2, Y1 / 2], r * s / 2, fill=255)
        a = cv2.resize(np.asarray(m), (w, h), interpolation=cv2.INTER_LINEAR)[:, :, None] / 255.0; fr = (fr * (1 - a) + im * a).astype(np.uint8)
        if edge:
            e = Image.new("RGBA", (w, h)); ImageDraw.Draw(e).rounded_rectangle([X0, Y0, X1, Y1], r * s, outline=(108, 120, 140, 255), width=5); q = np.asarray(e); b = q[:, :, 3:] / 255.0; fr = (fr * (1 - b) + q[:, :, :3] * b).astype(np.uint8)
        return fr

    def back(self, i, w, h):
        im = self.img(int(i) // 6 * 6, .3); hh, ww = im.shape[:2]; k = w / ww; b = cv2.resize(im[int(hh * .25):int(hh * .25 + h / k)], (w // 24, h // 24), interpolation=cv2.INTER_AREA); b = cv2.GaussianBlur(b, (0, 0), 6)
        b = cv2.resize(b, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32); return (b * .22 + NIGHT * .78)


def on(cam, x, y, cx=None, w=None, h=None):
    """where a css spot of the phone is on screen (same numbers as stage)"""
    w, h = w or W, h or H; return ((w / 2 if cx is None else cx) + (x - cam[0]) * cam[2], h / 2 + (y - cam[1]) * cam[2])


def floor(fr, y=BAND, a=1.0, soft=34):
    """the plain dark strip at the bottom that our captions stand on"""
    if a <= .01: return fr
    y = int(y); k = np.clip((np.arange(H - y + soft) / soft), 0, 1)[:, None, None] * a; fr[y - soft:] = (fr[y - soft:] * (1 - k) + NIGHT * k).astype(np.uint8); return fr


def slow(u, pts):
    """seconds on screen -> picture number, through (second, picture) points"""
    return float(np.interp(u, [p[0] for p in pts], [p[1] for p in pts]))


@functools.lru_cache(None)
def stamp(kind, date="", col=WHITE, size=40):
    """JULY / TODAY / BEFORE with its date, like the shorts' tag"""
    f, g = F("ExtraBold", size), F("SemiBold", int(size * .8)); w1 = int(f.getlength(kind)) + 44; w2 = int(g.getlength(date)) + 38 if date else 0; h = int(size * 1.55); im = Image.new("RGBA", (w1 + w2, h)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w1 + w2 - 1, h - 1], 16, fill=INK + (225,)); d.rounded_rectangle([0, 0, w1, h - 1], 16, fill=col + (255,))
    if w2: d.rectangle([w1 - 18, 0, w1, h - 1], fill=col + (255,)); d.text((w1 + 17, h / 2), date, font=g, fill=WHITE + (255,), anchor="lm")
    d.text((22, h / 2), kind, font=f, fill=(WHITE if col == RED else INK) + (255,), anchor="lm"); return Sprite(shadowed(im, 9, 5, 110, 20))


@functools.lru_cache(None)
def big(t, col=WHITE, size=150, st=10):
    """the thumbnail's words: heavy, black edge"""
    f = F("Black", size); w = int(f.getlength(t)) + 2 * st + 20; im = Image.new("RGBA", (w, int(size * 1.3) + 2 * st)); ImageDraw.Draw(im).text((st + 10, st - size * .12), t, font=f, fill=col + (255,), stroke_width=st, stroke_fill=(6, 8, 12, 255)); return Sprite(shadowed(im, 12, 8, 150, 26))
