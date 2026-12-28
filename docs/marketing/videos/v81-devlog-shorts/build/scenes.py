"""v81: what is on screen, line by line, for each short. Every picture is worked out from the time t alone.

Footage keys and where they were filmed are in build/film/README.md. "cam" = (css x, css y, px per css px): the spot on
the phone page that sits in the middle of the 1080 x 1920 picture, and how close we are.
"""
import cv2, numpy as np
from PIL import Image, ImageDraw
from look import *
from look import _poly


def lin(t, pts):
    """time -> clip frame, through (time, frame) points"""
    return float(np.interp(t, [p[0] for p in pts], [p[1] for p in pts]))


def when(f, pts):
    """the first time the clip reaches frame f"""
    for (a, x), (b, y) in zip(pts, pts[1:]):
        if x <= f <= y and y > x: return a + (b - a) * (f - x) / (y - x)
    return pts[-1][0]


def band(fr, y):
    """a dark strip above the picture's own top edge, for the captions, when the goal is the shot"""
    y = int(y)
    if y <= 0: return fr
    fr[:min(H, y)] = (12, 17, 22); g = np.linspace(.62, 0, 26)[:, None, None]; k = min(26, H - y); fr[y:y + k] = (fr[y:y + k] * (1 - g[:k])).astype(np.uint8); return fr


def strip(fr, y, a):
    """the same strip, fading in and out"""
    if a <= .01 or y <= 0: return fr
    return cv2.addWeighted(band(fr.copy(), y), a, fr, 1 - a, 0)


UI = {"old match": [(0, 0, 390, 108, "the site menu"), (8, 118, 382, 156, "the scoreboard"), (8, 158, 382, 200, "the stats")], "new match": [(8, 12, 382, 56, "the scoreboard"), (8, 60, 382, 98, "the stats")],
      "old goalie": [(0, 0, 390, 100, "the site menu"), (12, 112, 378, 160, "the bank and streak"), (90, 172, 300, 238, "the hint")], "old awards": [(12, 10, 378, 118, "the title"), (12, 118, 378, 418, "the trophies"), (12, 455, 378, 543, "the Golden Boot card")], "new goalie": [(12, 10, 378, 58, "the bank and streak"), (90, 70, 300, 136, "the hint")]}   # css boxes of the game's own words
TOP = 478   # on a whole-phone shot the phone starts here: day chip and caption on the plain dark ground above it


def haze(fr, a, y=600):
    """the top of the picture goes soft and dark behind the captions, so the game's own small words there do not fight with them"""
    if a <= .01: return fr
    t = fr[:y]; q = cv2.GaussianBlur(cv2.resize(t, (W // 8, y // 8), interpolation=cv2.INTER_AREA), (0, 0), 5); q = cv2.resize(q, (W, y), interpolation=cv2.INTER_LINEAR) * .5
    m = (np.clip((y - np.arange(y)) / 90, 0, 1) * a)[:, None, None]; fr[:y] = (t * (1 - m) + q * m).astype(np.uint8); return fr


BLUE, BLUE2, SKIN, KIT2 = (31, 70, 168), (20, 46, 118), (104, 66, 44), (244, 196, 48)


@functools.lru_cache(None)
def man(size=92, col=BLUE, hair=(30, 24, 20)):
    """a simple drawn player from above, for the ILLUSTRATION cards"""
    k = 4; s = size * k; im = Image.new("RGBA", (s, s)); d = ImageDraw.Draw(im); d.ellipse([s * .1, s * .3, s * .98, s * .9], fill=(0, 0, 0, 80))
    d.ellipse([s * .04, s * .26, s * .26, s * .62], fill=SKIN + (255,)); d.ellipse([s * .74, s * .26, s * .96, s * .62], fill=SKIN + (255,))
    d.rounded_rectangle([s * .13, s * .22, s * .87, s * .68], s * .22, fill=col + (255,), outline=(12, 18, 40, 255), width=k * 3); d.ellipse([s * .31, s * .16, s * .69, s * .56], fill=hair + (255,), outline=(10, 10, 10, 255), width=k * 2)
    return im.resize((size, size), Image.LANCZOS)


@functools.lru_cache(None)
def ball(size=38):
    k = 4; s = size * k; im = Image.new("RGBA", (s, s)); d = ImageDraw.Draw(im); d.ellipse([2, 2, s - 3, s - 3], fill=(250, 250, 250, 255), outline=(20, 20, 20, 255), width=k * 2); d.regular_polygon((s / 2, s / 2, s * .2), 5, fill=(20, 20, 20, 255))
    for a in range(5): x, y = s / 2 + s * .42 * np.sin(a * 2 * np.pi / 5), s / 2 - s * .42 * np.cos(a * 2 * np.pi / 5); d.ellipse([x - s * .07, y - s * .07, x + s * .07, y + s * .07], fill=(20, 20, 20, 255))
    return im.resize((size, size), Image.LANCZOS)


@functools.lru_cache(None)
def grass(w, h, r=26):
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im); n = max(1, round(h / 74))
    for i in range(n): d.rectangle([0, i * h // n, w, (i + 1) * h // n], fill=((44, 142, 46) if i % 2 else (38, 128, 41)) + (255,))
    m = Image.new("L", (w * 2, h * 2)); ImageDraw.Draw(m).rounded_rectangle([0, 0, w * 2 - 1, h * 2 - 1], r * 2, fill=255); im.putalpha(m.resize((w, h), Image.LANCZOS)); return im


def goal(d, cx, y, w, h, lw=6):
    x0, x1 = cx - w / 2, cx + w / 2
    for i in range(1, 8): d.line([(x0 + i * w / 8, y - h), (x0 + i * w / 8, y)], fill=(255, 255, 255, 90), width=2)
    for i in range(1, 4): d.line([(x0, y - h + i * h / 4), (x1, y - h + i * h / 4)], fill=(255, 255, 255, 90), width=2)
    d.line([(x0, y), (x0, y - h), (x1, y - h), (x1, y)], fill=(255, 255, 255, 255), width=lw, joint="curve")


def lines_px(d, pts, col, w): d.line(pts, fill=col, width=w, joint="curve")


class Base:
    pause, tail, cap_y, clips, cap_size = {}, 2.4, 470, [], {}   # cap_size: (line, part) -> a smaller size, to keep a caption on one line

    def __init__(self, T, clip): self.T, self.on, self.part, self.clip = T, T.on, T.part, clip; self.setup()

    def foot(self, fr, kind, date, illo_why=None, a=1.0):
        """the small BEFORE / NOW tag with its date, and the honest label under it. self.spot = where, so it never sits on a player"""
        x, y = self.spot; self.under = fr[int(y):int(y) + (128 if kind == "BEFORE" else 62), int(x):int(x) + (400 if kind == "BEFORE" else 365)].copy(); s = tag(kind, date); paste(fr, s, x - 20, y - 20, alpha=a); self.boxes = [(x, y, x + s.w - 40, y + s.h - 40, "the tag")]
        if illo_why: paste(fr, illo(illo_why), x - 16, y + 80 - 16, alpha=a)

    spot, seen, boxes, under, cap_wide, words = (64, 1286), None, [], None, False, []

    def shows(self, cam, page, hide=0):
        """remember what is on screen, for the check: the camera, which of the game's own words are there, and the height above which they are covered"""
        self.seen = (cam, page, hide); self.cap_wide = float(at(cam, 0, 0)[1] > 380 and cam[2] < 2.2)

    def sky(self): return False   # is the blue ball screen up?

    def slide(self, a, b, q): q = ease(q); self.spot = (a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)

    def was(self, fr, date):
        """a real old version of the game, run again: BEFORE, its true date, and the plain line under it"""
        self.foot(fr, "BEFORE", date); x, y = self.spot; n = note(); paste(fr, n, x - 16, y + 71 - 16); self.boxes.append((x, y + 71, x + n.w - 32, y + 71 + n.h - 32, "the line under the tag")); return fr

    def L9(self, t): fr = dim_blur(self.last(), .34); end_card(fr, t - self.on["L9"], self.like); return fr

    def draw(self, line, t): self.t = t; return getattr(self, line)(t)


# ================================================================ s1: my own team-mates were blocking my shots
class S1(Base):
    """BEFORE is the real match of 21 Sep 2026 (15fd6a297), run again: three chances it dealt itself, three shots its own team-mates stopped.
    NOW is today's real match: a long shot from about the same place, dealt by today's own chance maker. Nobody is placed by hand in either."""
    clips = ["s1-old", "s1-new", "s1-old1", "s1-old2"]; pause = {"L7": 0.75, "L6": 0.1}; like = "if your mates do this too"
    B, N = "21 SEP 2026", "25 DEC 2026"
    HIM, BALL, PASS = (217, 461), (218, 548), (195, 334)   # css px on the old page: the man in the way, the ball in the frozen picture, the game's own word
    KICK, FREEZE, HIT, HOLD = 117, 126, 135, 139           # s1-old: ball leaves, frozen in the air, his own man has it, the word has settled
    TW, TC, TN, TL = (240, 1088), (64, 1286), (240, 905), (64, 905)        # where the tag goes: whole phone then, close, whole phone now. Always on empty grass
    HIM2, BALL2, GOAL2 = (276, 349), (210, 456), (213, 158); KICK2, FREEZE2, NET2 = 122, 134, 194   # s1-new

    def setup(self):
        k = lambda n: self.clip(n, 0, 0, 3); self.b, self.a, self.h1, self.h2 = map(k, self.clips); o, p = self.on, self.part; f = 1 / FPS   # footage is 60 pictures a second, so one a frame = half speed
        put = lambda x, y, s, X=540, Y=735: (x + (540 - X) / s, y + (960 - Y) / s, s)   # puts the spot (x, y) at (X, Y) on screen
        self.wide = put(195, 0, 1.7, 540, TOP); self.put = put   # the whole phone, top to bottom, under the caption; the same in both games
        self.close = put(*self.HIM, 4.7, 560, 760); self.tight = put(*self.HIM, 7.4, 560, 742); self.word = put(*self.PASS, 4.5, 540, 742)
        self.h1in = put(198, 333, 3.3, 540, 690); self.h2in = put(195, 334, 2.4, 540, 600); self.lane = put(197, 158, 2.96, 540, 720)
        self.t2 = 1.85; self.m1 = [(0, 78), (16 * f, 94), (46 * f, 118)]; self.m2 = [(self.t2, 77), (self.t2 + 5 * f, 82), (self.t2 + 35 * f, 106)]
        self.k0 = o["L3"] - (self.FREEZE - self.KICK) * f; self.m3 = [(self.k0 - 117 * f, 0), (o["L3"], self.FREEZE)]
        self.m4 = [(o["L4"], self.KICK), (o["L4"] + 18 * f, self.HIT), (o["L4"] + 26 * f, self.HOLD)]
        self.aim6 = o["L6"] + 38 * f; self.m6 = [(o["L6"], 50), (self.aim6, 88)]; self.m6b = [(self.aim6, 118), (self.aim6 + 16 * f, self.FREEZE2)]
        self.t7 = p["L7"][2] + .72 - 60 * f; self.m7 = [(self.t7, self.FREEZE2), (self.t7 + 60 * f, self.NET2), (self.t7 + 140 * f, 274)]

    def sky(self): return self.on["L2"] <= self.t < self.k0 and 78 <= lin(self.t, self.m3) < 117

    # ---- pictures
    def L1(self, t):
        """two long shots, two of his own men: the whole phone first, then in"""
        if t < self.t2: c, m, spot, hit = self.h1, self.m1, (198, 470), 94; q = (t - 1.05) / .35; cam = mix(self.wide, self.h1in, q); self.slide(self.TW, (64, 880), q); top = 1 if 0 < q < 1 else 1 - clip01((t - 1.4) / .15) if q >= 1 else 0
        else: c, m, spot, hit = self.h2, self.m2, (147, 577), 82; v = t - self.t2; cam = (self.h2in[0], self.h2in[1], self.h2in[2] * (1 + .02 * v)); self.spot = (110, 690); top = 0
        fr = cover(phone(c.view(lin(t, m), cam), cam), TOP, top); self.shows(cam, "old match", TOP if top else 0); self.cap_wide = max(self.cap_wide, float(top > .5)); u = t - when(hit, m); self.words = [(self.PASS[0] - 70, self.PASS[1] - 21, self.PASS[0] + 70, self.PASS[1] + 21, "the word PASS")] if u > .15 else []
        if u > 0: ring(fr, *at(cam, *spot), 31 * cam[2], p=u / .2)
        return self.was(fr, self.B)

    def L2(self, t):
        """the whole phone of that day: the scoreboard, somebody aiming, the ball screen; then in for the kick"""
        if t < self.k0: q = (t - self.on["L2"]) / (self.k0 - self.on["L2"]); cam = self.put(195, 0, 1.7 + .05 * q, 540, TOP); self.spot = self.TW
        else: cam = self.close; self.spot = self.TC
        self.shows(cam, "old match")
        return self.was(phone(self.b.view(lin(t, self.m3), cam), cam), self.B)

    def marks(self, fr, cam, him, ball, r=1.0, a=1.0, dark=1.0):
        hx, hy = at(cam, *him); bx, by = at(cam, *ball); s = cam[2] / 4.7; fr = light(fr, [(hx, hy, 170 * s), (bx, by, 110 * s), (*at(cam, 236, 604), 150 * s)], dark)
        arrow(fr, bx, by - 58 * s, hx, hy + 148 * s, a, 15, 44); ring(fr, hx, hy, 122 * s, p=r); return fr

    def L3(self, t):
        u = t - self.on["L3"]; v = t - self.part["L3"][1]; fr = self.b.view(self.FREEZE, self.close); self.spot = self.TC; self.shows(self.close, "old match")
        return self.was(self.marks(fr, self.close, self.HIM, self.BALL, v / .3, u / .3, ease(u / .25)), self.B)

    def L4(self, t):
        """the same shot once more, all the way: it stops at his own man. In close, so the game's own word stays off the screen until L5"""
        u = t - self.on["L4"]; cam = mix(self.close, self.tight, u / .5); cam = (cam[0], cam[1], cam[2] * (1 + .05 * clip01((u - .6) / 2.7)))
        self.spot = self.TC; self.shows(cam, "old match"); fr = self.b.view(lin(t, self.m4), cam); k = u - 18 / FPS - .08
        if k > 0: x, y = at(cam, *self.HIM); paste(fr, text("BLOCKED", 92, RED, "Black", 8), x, y + 330, 1.25 - .25 * out(k / .14), out(k / .08), "c")
        return self.was(fr, self.B)

    def L5(self, t):
        """held on the block; then up to the word the old game put on it"""
        p = self.part["L5"]; w = t - p[2] + .001; q = float(w >= 0)   # a straight cut to the word, so it never slides through the caption
        cam = (self.word[0], self.word[1], self.word[2] * (1 + .025 * w + .05 * (1 - out(w / .25)))) if q else (self.tight[0], self.tight[1], self.tight[2] * 1.05)
        self.spot = (64, 950) if q else self.TC; self.shows(cam, "old match"); x, y = self.PASS; self.words = [(x - 70, y - 21, x + 70, y + 21, "the word PASS")]; fr = self.b.view(self.HOLD, cam); hx, hy = at(cam, *self.HIM)
        if q < 1: ring(fr, hx, hy, 26 * cam[2], p=(t - p[0]) / .25)
        else: ring(fr, hx, hy, 26 * cam[2])
        u = t - p[2] - .45
        if u > 0: x, y = at(cam, *self.PASS); ring(fr, x, y, 86 * cam[2], 33 * cam[2], p=u / .3)
        return self.was(fr, self.B)

    def L6(self, t):
        """today's game, the whole phone first: aim, shoot, freeze; then in on the man, who is off to the side of the shot"""
        u = t - self.on["L6"]; w = t - self.part["L6"][2] + .1; q = w / .4; cam = mix(self.wide, self.lane, q); top = TOP + 82 * clip01(q * 5) if q > 0 else 0; self.slide(self.TN, self.TL, q); self.shows(cam, "new match", top); f = lin(t, self.m6) if t < self.aim6 else lin(t, self.m6b)
        fr = cover(phone(self.a.view(f, cam), cam), top); v = t - self.m6b[-1][0]
        if v > 0: fr = self.lane_marks(fr, cam, v / .3, (w - .35) / .3, ease(v / .25))
        if u < .1: fr = cv2.addWeighted(fr, 1 - .55 * (1 - u / .1), np.full_like(fr, 255), .55 * (1 - u / .1), 0)
        self.foot(fr, "NOW", self.N); return fr

    def lane_marks(self, fr, cam, a, r, dark):
        """the arrow goes all the way to the goal; the ring is on the team-mate"""
        s = cam[2]; bx, by = at(cam, *self.BALL2); gx, gy = at(cam, *self.GOAL2); hx, hy = at(cam, *self.HIM2); fr = light(fr, [(hx, hy, 40 * s), (bx, by, 30 * s), (gx, gy, 52 * s), ((bx + gx) / 2, (by + gy) / 2, 60 * s)], dark)
        arrow(fr, bx, by - 14 * s, gx, gy + 14 * s, a, 13, 40, GREEN)
        if r > 0: ring(fr, hx, hy, 25 * s, p=r, col=GREEN)
        return fr

    def follow(self, t):
        """with the ball up to the goal; then back out, so the scoreboard is in the picture when it says 1 1"""
        a = mix(self.lane, (214, 158 + 170 / 4.2, 4.2), (t - self.t7 - .3) / 1.2); return mix(a, self.wide, (t - self.t7 - 2.35) / .45)

    def L7(self, t):
        u = t - self.on["L7"]; cam = self.follow(t); q = (t - self.t7 - 2.35) / .45; top = TOP + 82 * (1 - clip01(q * 6 - 5)) if q < 1 else 0; self.slide(self.TL, self.TN, q); self.shows(cam, "new match", top); fr = cover(phone(self.a.view(lin(t, self.m7), cam), cam), top); k = 1 - ease((t - self.t7 + .25) / .25)
        if k > .02: fr = self.lane_marks(fr, cam, 1, 1, k) if k > .5 else light(fr, [], 0)
        al = 1 - ease((t - self.part["L7"][2] + .05) / .2)
        if al > 0: self.stat(fr, u, al)
        self.foot(fr, "NOW", self.N); return fr

    def stat(self, fr, u, al):
        v = t0 = self.part["L7"][1] - self.on["L7"]; k = out((u - .15) / .25) * al
        paste(fr, self.box(), CX, 1130, .94 + .06 * k, k, "c"); a, b = text("34%", 118, RED, "Black", 0, False), text("0%", 118, GREEN, "Black", 0, False)
        paste(fr, a, CX - 216, 1088, alpha=k, anchor="c"); q = u - t0 - .55
        if q > 0: arrow(fr, CX - 44, 1092, CX + 66, 1092, q / .2, 12, 34, WHITE); paste(fr, b, CX + 204, 1088, .7 + .3 * pop(q / .25), out(q / .1) * al, "c")

    @staticmethod
    @functools.lru_cache(None)
    def box():
        im = panel(800, 288); d = ImageDraw.Draw(im); f, g = F("SemiBold", 34), F("Medium", 29)
        for s, y, q, c in (("team-mate in the line of a long shot", 180, f, WHITE), ("our own test", 226, g, (190, 199, 210))): d.text(((800 - q.getlength(s)) / 2, y), s, font=q, fill=c + (255,))
        return Sprite(shadowed(im, 14, 8, 130, 30))

    def L8(self, t): return self.angle(t)

    def last(self): return phone(self.a.view(236, self.wide), self.wide)

    # ---- drawn card (ILLUSTRATION)
    def angle(self, t):
        """tight angle: he is in the way, and the only free spot is offside"""
        p = self.part["L8"]; u = t - self.on["L8"]; fr = dim_blur(self.last(), .30); w, h, y0 = 876, 520, 610; im = grass(w, h).copy(); d = ImageDraw.Draw(im); Y = 120
        off = ease((t - p[3] + .5) / .35); z = Image.new("RGBA", (w, h)); zd = ImageDraw.Draw(z); zd.rectangle([300, Y, w - 14, 262], fill=RED + (int(118 * off),)); im.alpha_composite(z); d = ImageDraw.Draw(im)
        goal(d, 560, Y, 300, 78); lines_px(d, [(14, Y), (w - 14, Y)], (255, 255, 255, 220), 6); lines_px(d, [(250, Y), (250, 400), (w - 14, 400)], (255, 255, 255, 150), 4)
        b0 = (118, 236); aim = (470, Y - 26); mid = (300, 190)
        for q in np.arange(.08, .97, .06): x, y = b0[0] + (aim[0] - b0[0]) * q, b0[1] + (aim[1] - b0[1]) * q; d.line([(x, y), (x + 12, y - 5)], fill=(255, 255, 255, 200), width=6)
        im.alpha_composite(ball(42), (b0[0] - 21, b0[1] - 21)); mv = ease((t - p[2] - .1) / .5); gx, gy = mid[0] + 250 * mv, mid[1] + 14 * mv
        if mv > .05: gh = man().copy(); gh.putalpha(gh.getchannel("A").point(lambda v: v * 120 // 255)); im.alpha_composite(gh, (int(gx - 46), int(gy - 46)))
        im.alpha_composite(man(), (mid[0] - 46, mid[1] - 46)); im.alpha_composite(man(col=(24, 34, 74)), (68 - 46, 268)) if False else None
        if off > 0: f = F("Black", 58); lay = Image.new("RGBA", (w, h)); ImageDraw.Draw(lay).text((w - 24 - f.getlength("OFFSIDE"), 178), "OFFSIDE", font=f, fill=WHITE + (int(255 * off),)); im.alpha_composite(lay)
        k = out(u / .25); paste(fr, Sprite(im), 64, y0, 1, k); q = t - p[1]
        if q > -.05: paste(fr, text("1 in 80", 104, YEL, "Black", 6), 64 + 640, y0 + 432, .8 + .2 * pop(q / .25), out(q / .1), "c"); paste(fr, text("was 1 in 9", 40, WHITE, "SemiBold"), 64 + 220, y0 + 446, alpha=out((q - .25) / .2), anchor="c")
        paste(fr, text("TIGHT ANGLES", 42, WHITE, "ExtraBold"), CX, y0 + h + 42, alpha=k, anchor="c"); paste(fr, illo(""), 64 - 16, 1366 - 16); return fr

    # ---- sound: only what is on screen
    def events(self):
        o = self.on; net = when(self.NET2, self.m7); hit = o["L4"] + 18 / FPS
        return [("kick-hard", 0.0, .5, "first long shot is struck"), ("match-pass", when(94, self.m1), 1.0, "it hits his own man"), ("kick-hard", when(77, self.m2), .5, "second long shot is struck"), ("match-pass", when(82, self.m2), 1.0, "it hits his own man"),
                ("kick-hard", self.k0, .55, "the main shot is struck"), ("kick-hard", o["L4"], .55, "the same shot again"), ("match-pass", hit, 1.0, "it hits his own man"), ("kick-hard", self.aim6 + 4 / FPS, .5, "today's long shot is struck"),
                ("goal-net", net, .8, "the ball goes in the net"), ("crowd-cheer-stadium", net + .05, .32, "the crowd, on the goal")]

    def sounds(self): return [(n, t, g) for n, t, g, _ in self.events()]

    def crowd(self): o = self.on; return [(0, o["L8"], .10)]


# ================================================================ s2: a centre-back won the Golden Boot
class S2(Base):
    """BEFORE is the real season awards screen of 8 Oct 2026 (b08c900ef), run again: a season that version played by itself, which Khusanov won on 24. NOW is today's awards night."""
    clips = ["s2-old", "s2-now"]; pause = {"L3": 0.15, "L7": 0.5}; like = "if he still deserves it"; cap_y = 1180; cap_size = {("L3", 0): 49, ("L3", 2): 54, ("L7", 0): 66, ("L7", 1): 66}
    B, N = "8 OCT 2026", "25 DEC 2026"; TOP2 = 604     # the words sit on the plain dark ground above this line: day chip, caption, tag. The phone starts under it
    CARD, FACE, GOALS, TEAM = (195, 499), (88, 511), (354, 511), (195, 350)   # css px on the old screen: the Golden Boot card, his face and name, the 24, and him up front in the Team of the Season
    MAN = (162.5, 311); WORD = (764, 690)   # today: the middle of the winner in the frozen picture (css px), and where the word by him goes (screen px)

    def setup(self):
        self.b, self.a = self.clip("s2-old", 0, 0, 3), self.clip("s2-now", 0, 0, W / 390); o, p = self.on, self.part; put = lambda x, y, s, X=540, Y=960: (x + (540 - X) / s, y + (960 - Y) / s, s)
        self.ha = len(self.a) - 1; self.still = 100   # today: the frozen picture = the last one. The old screen: a picture with every card in and no scrolling yet
        self.wide = put(195, 0, 1.62, 540, self.TOP2); self.card = put(*self.CARD, 2.6, 510, 850); self.card2 = put(*self.CARD, 2.74, 510, 850); self.team = put(*self.TEAM, 3.3, 540, 880)
        self.nwide = put(195, 0, 1.7, 540, self.TOP2); self.full = (195, 346.6, W / 390); self.stop = (207.7, 333.4, 3.1); self.near = (195, 499, 3.3); self.near2 = (178, 330, 3.3)

    def old(self, f, cam):
        """the old screen under the plain dark ground, with the date and the honest line side by side above it"""
        fr = cover(phone(self.b.view(f, cam), cam), self.TOP2 - 30); self.cap_at = 424; x, y = 64, 506; s = tag("BEFORE", self.B); n = note(); paste(fr, s, x - 20, y - 20); nx = x + s.w - 40 + 16; paste(fr, n, nx - 16, y + (s.h - 40 - (n.h - 32)) / 2 - 16)
        self.boxes = [(x, y, x + s.w - 40, y + s.h - 40, "the tag"), (nx, y, nx + n.w - 32, y + n.h - 32, "the line by the tag")]; self.seen = (cam, "old awards", self.TOP2 - 4); return fr

    def only(self, fr, cam, a):
        """everything but the Golden Boot card goes dark"""
        (x0, y0), (x1, y1) = at(cam, 11, 454), at(cam, 379, 544); keep = fr[int(y0):int(y1), max(0, int(x0)):int(x1)].copy(); top = fr[:self.TOP2 - 30].copy(); fr = (fr * (1 - .58 * a)).astype(np.uint8); fr[int(y0):int(y1), max(0, int(x0)):int(x1)] = keep; fr[:self.TOP2 - 30] = top; return fr

    def L1(self, t): return self.old(min(109, 26 + t * FPS), mix(self.wide, self.card, (t - 1.15) / .5))

    def L2(self, t):
        """slowly in on his card, then the 24"""
        o, q = self.on["L2"], t - self.part["L2"][1] - .1; k = (t - o) / (self.on["L3"] - o); cam = tuple(a + (b - a) * k for a, b in zip(self.card, self.card2)); fr = self.only(self.old(self.still, cam), cam, ease((t - o) / .4))
        if q > 0: x, y = at(cam, 352, 511); ring(fr, x, y, 86, 74, p=q / .3)
        return fr

    def L3(self, t):
        """ring on him and what he really is, then the scroll down that old screen did: up front in the Team of the Season"""
        p, u = self.part["L3"], t - self.on["L3"]; v = t - p[2] + .1
        if v < 0:
            fr = self.only(self.old(self.still, self.card2), self.card2, 1); x, y = at(self.card2, 114, 511); ring(fr, x, y, 250, 74, p=(u - .1) / .35)
            a = (t - p[1] + .08) / .3
            if a > 0: x, y = at(self.card2, 271, 511); paste(fr, self.word("CENTRE-BACK", RED, 36), x, y, .8 + .2 * pop(a), out(a / .4), "c")
            return fr
        cam = mix(self.card2, self.team, (v - .1) / .9); fr = self.old(110 + min(v / 1.0, 1) * 40 if v < 1.0 else 150, cam); w = v - 1.05
        if w > 0: x, y = at(cam, *self.TEAM); fr = self.dark(fr, [(x, y, 330)], ease(w / .25)); ring(fr, x, y, 176, 132, p=w / .3)
        return fr

    def dark(self, fr, spots, a):
        """dim the game round the point, but not our own words above it"""
        top = fr[:self.TOP2 - 30].copy(); fr = light(fr, spots, a, .5); fr[:self.TOP2 - 30] = top; return fr

    def marks(self, fr, word, col, r=1.0, a=1.0, dark=1.0):
        """today: the ring on him and one arrow from the word"""
        x, y = at(self.stop, *self.MAN); lx, ly = self.WORD; fr = light(fr, [(x, y, 260), (lx, ly, 170)], dark, .5)
        ring(fr, x, y, 178, 262, p=r, th=14); arrow(fr, lx - 40, ly + 112, x + 204, y + 42, a, 17, 52)
        if a > 0: paste(fr, self.word(word, col), lx, ly, .8 + .2 * pop(a), out(a / .4), "c")
        return fr

    @staticmethod
    @functools.lru_cache(None)
    def word(w, col, z=62):
        f = F("Black", z); ls = w.split("|"); k = z / 62; lh = int(78 * k); wd = int(max(f.getlength(x) for x in ls) + 56 * k); im = Image.new("RGBA", (wd, lh * len(ls) + int(26 * k))); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, im.width - 1, im.height - 1], int(20 * k), fill=col + (255,))
        for i, x in enumerate(ls): d.text(((wd - f.getlength(x)) / 2, 2 + lh * i), x, font=f, fill=(WHITE if col == RED else INK) + (255,))
        return Sprite(shadowed(im, 12, 6, 130, 26))

    def L7(self, t):
        """today's awards night: the whole phone first, then in. He walks up, lifts it, and stops: ring, arrow, STRIKER"""
        p, f = self.part["L7"], (t - self.on["L7"]) * FPS; u = (f - self.ha) / FPS; q = (t - p[1]) / .5; k = clip01((f / self.ha - .55) / .4); cam = mix(self.nwide, mix(self.full, self.stop, k), q)
        fr = phone(self.a.view(min(self.ha, f), cam), cam, 693); fr = cover(fr, self.TOP2 - 30, 1 if q < 1 else 1 - clip01((q - 1) / .4)); self.cap_at = 424 if q < 0 else 1180
        if u > 0: fr = self.marks(fr, "STRIKER", GREEN, (u - .02) / .28, (t - max(p[2], self.on["L7"] + self.ha / FPS + .25) + .05) / .3, ease(u / .25))
        self.spot = (64, 506) if q < 0 else (575, 1290)   # close: on the stage and the pillar, never on him
        self.foot(fr, "NOW", self.N); return fr

    def last(self): return self.a.view(self.ha, self.full)

    # ---- drawn cards (ILLUSTRATION)
    @staticmethod
    @functools.lru_cache(None)
    def row(name, sub, n, hot):
        """one line of the scorers' list"""
        w, h = 820, 176; im = panel(w, h, 26, (30, 38, 49, 255), (YEL + (255,)) if hot == "you" else (255, 255, 255, 34)); d = ImageDraw.Draw(im)
        d.text((112, 14), name, font=F("ExtraBold", 62), fill=(YEL if hot == "you" else WHITE) + (255,)); d.text((114, 102), sub, font=F("SemiBold", 38), fill=(RED if hot == "bad" else GREY) + (255,))
        f = F("Black", 112); d.text((w - 34 - f.getlength(str(n)), 0), str(n), font=f, fill=(YEL if hot == "you" else WHITE) + (255,)); return Sprite(shadowed(im, 12, 7, 120, 26))

    @staticmethod
    @functools.lru_cache(None)
    def boot(size=96): return Sprite(shadowed(emoji("\U0001F3C6", size), 6, 4, 130, 14))

    def L4(self, t):
        """you are top on 23, then he slides in above you on 24 and takes the trophy"""
        p, u = self.part["L4"], t - self.on["L4"]; fr = dim_blur(self.b.view(self.still, self.near), .30); y0, y1 = 516, 732
        paste(fr, text("TOP SCORERS", 46, WHITE, "ExtraBold"), CX, 444, alpha=out(u / .2), anchor="c")
        n = int(round(23 * ease((t - p[1] + .1) / .75))); v = t - p[2] - .05; k = ease(v / .32); yy = y0 + (y1 - y0) * k
        paste(fr, self.row("YOU", "striker", n, "you"), CX, yy + 88, alpha=out(u / .25), anchor="c")
        if v > 0: paste(fr, self.row("KHUSANOV", "centre-back", 24, "bad" if t > p[3] else ""), CX + 1000 * (1 - out(v / .35)), y0 + 88, anchor="c")
        q = (t - p[2] - .42) / .3; b = self.boot(); by = (yy if v < .42 else y1) + 88
        if v < .42: paste(fr, b, 152, by, pop((t - p[1] - .6) / .25) if t > p[1] + .6 else 0, 1, "c")
        else: z = ease(q); paste(fr, b, 152, y1 + 88 + (y0 - y1) * z, 1 + .25 * np.sin(np.pi * clip01(q)), 1, "c")
        if t > p[3] + .1: ring(fr, 328, y0 + 129, 158, 34, (t - p[3] - .1) / .3, 8)
        paste(fr, illo("what it means for you"), 64 - 16, 1366 - 16); return fr

    @staticmethod
    @functools.lru_cache(None)
    def slot(top, name, lab, col):
        """one striker place on the team sheet: who is in it, and what the squad builder calls him"""
        w, h = 820, 190; im = panel(w, h, 26, (30, 38, 49, 255)); d = ImageDraw.Draw(im); d.text((34, 14), top, font=F("SemiBold", 34), fill=GREY + (255,))
        d.text((34, 66), name, font=F("ExtraBold", 66), fill=(WHITE if lab else GREY) + (255,))
        if lab:
            f = F("Black", 64); bw = 150; d.rounded_rectangle([w - 34 - bw, 50, w - 34, 142], 20, fill=col + (255,)); d.text((w - 34 - bw / 2 - f.getlength(lab) / 2, 51), lab, font=f, fill=(INK if col != RED else WHITE) + (255,))
        return Sprite(shadowed(im, 12, 7, 120, 26))

    def sheet(self, t):
        """City's two striker places. Nobody left for the second, so a centre-back goes in and gets the slot's name"""
        p, q6, o = self.part["L5"], self.part["L6"], self.on; u = t - o["L5"]; fr = dim_blur(self.b.view(self.still, self.near), .30); a = out(u / .25); y0, y1 = 496, 722
        paste(fr, text("MAN CITY, STRIKERS", 46, WHITE, "ExtraBold"), CX, 430, alpha=a, anchor="c"); paste(fr, self.slot("striker 1", "HAALAND", "ST", GREEN), CX, y0 + 95, alpha=a, anchor="c")
        inn = t - p[2] - .15; call = t - p[3] - .1; back = t - q6[1] - .05
        if inn < .3: paste(fr, self.slot("striker 2", "nobody left", "", GREY), CX, y1 + 95, alpha=a * (1 - out(inn / .25)), anchor="c")
        if inn > 0:
            lab, col = ("CB", GREY) if call < 0 else ("ST", RED) if back < 0 else ("CB", GREEN); s = 1 + .07 * (1 - out((call if back < 0 else back) / .3)) if call > 0 else 1
            paste(fr, self.slot("striker 2", "KHUSANOV", lab, col), CX, y1 + 95 + 260 * (1 - out(inn / .3)), s, out(inn / .15), "c")
        g = t - p[4] - .1
        if g > 0 and back < 0: paste(fr, text("24 goals", 92, RED, "Black", 7), CX, 1002, .8 + .2 * pop(g / .25), out(g / .1), "c")
        if back > .3: paste(fr, text("still a defender", 60, GREEN, "ExtraBold", 6), CX, 1000, .85 + .15 * pop((back - .3) / .25), out((back - .3) / .12), "c")
        paste(fr, illo("how the squad builder picks"), 64 - 16, 1366 - 16); return fr

    def L5(self, t): return self.sheet(t)

    def L6(self, t): return self.sheet(t)

    def L8(self, t):
        """19 seasons, 19 ticks"""
        p, u = self.part["L8"], t - self.on["L8"]; fr = dim_blur(self.a.view(self.ha, self.near2), .30); n = int(np.clip((u - .1) / 1.35 * 19, 0, 19)); c = 5; sz = 104; gx = (876 - c * sz) / (c - 1); x0, y0 = 64, 410
        for i in range(19):
            r, k = divmod(i, c); w = 876 - 0; off = (sz + gx) / 2 if r == 3 else 0; x, y = x0 + k * (sz + gx) + sz / 2 + off, y0 + r * (sz + 14) + sz / 2
            if i < n: paste(fr, self.tick(), x, y, .6 + .4 * pop((u - .1 - i * 1.35 / 19) / .18), 1, "c")
            else: cv2.rectangle(fr, (int(x - sz / 2), int(y - sz / 2)), (int(x + sz / 2), int(y + sz / 2)), (70, 80, 92), 3, cv2.LINE_AA)
        paste(fr, text(f"{n} of 19", 116, YEL, "Black", 7), CX, 946, alpha=out(u / .2), anchor="c"); k = out((t - p[1]) / .2)
        if k > 0: paste(fr, text("Golden Boots won by an attacker", 40, WHITE, "SemiBold", 4), CX, 1034, alpha=k, anchor="c")
        paste(fr, illo("our own test seasons"), 64 - 16, 1366 - 16); return fr

    @staticmethod
    @functools.lru_cache(None)
    def tick(): return Sprite(mark(True, 104))

    # ---- sound: the game's own cheer, which it plays when a winner's name is read out. Nothing else
    def events(self): return [("match-crowd", 0, .30, "a cheer. Ours: the old screen was silent"), ("match-crowd", self.on["L7"], .30, "the same cheer, the same night again")]

    def sounds(self): return [(n, t, g) for n, t, g, _ in self.events()]

    def crowd(self): return []


# ================================================================ s3: we forgot to draw the grass
class S3(Base):
    """BEFORE is the real goalkeeper mode of 21 Sep 2026 (4f3ce12de), run again. NOW is today's. The first shot is the same shot and the same dive in both, picture for picture."""
    clips = ["s3-old", "s3-new"]; pause = {"L7": 0.12, "L8": 0.45}; like = "if you'd still play it"; cap_size = {("L1", 0): 57, ("L7", 1): 56, ("L8", 0): 66}
    B, N = "21 SEP 2026", "25 DEC 2026"; UP = 102   # today's page has no site menu on top, so everything sits 102 css px higher
    KEEPER, LINE = (194, 387), 431      # css px on the old page: the middle of the keeper, and where the goal line is drawn now
    TW, TC = (240, 1262), (64, 1286)    # where the tag goes: on the whole phone, and close. Always on the empty floor under the goal
    STAND, HIT, SAVE = 70, 165, 168     # first shot: stood waiting; the last picture before the save; the save

    def setup(self):
        self.b, self.a = (self.clip(n, 0, 0, 3) for n in self.clips); o, p = self.on, self.part; f = 1 / FPS; now = lambda c: (c[0], c[1] - self.UP, c[2])
        self.wide = (195, (960 - TOP) / 1.7, 1.7); self.wide2 = now(self.wide); self.near = (195, 378.4, 4.0); self.near2 = now(self.near); self.dive2 = now((176, 388, 3.4))
        self.m1 = [(0, 310), (o["L2"], 310 + o["L2"] * FPS)]; self.m2 = [(o["L2"], 0), (o["L3"] - 131 * f, 0), (o["L3"], 131)]
        self.m4 = [(o["L4"], 112), (o["L4"] + 53 * f, self.HIT)]; self.m8 = [(o["L8"], self.STAND), (o["L8"] + 200 * f, self.STAND + 200)]

    def push(self, c, f, cam, q, page):
        """the push in from the whole phone: plain dark behind the caption while the camera moves, then the game again, soft at the top"""
        top = 0 if q <= 0 else 1 if q < 1 else 1 - clip01((q - 1) / .4); self.slide(self.TW, self.TC, q); y = TOP + 90 * clip01(q * 5); self.shows(cam, page, 0 if q <= 0 else y if q < 1 else 535); self.cap_wide = 1 - ease(q)
        return cover(haze(phone(c.view(f, cam), cam), ease(q)), y, top)

    def L1(self, t):
        q = (t - 1.05) / .45; cam = mix(self.wide, (208, 398, 3.05), q); return self.was(self.push(self.b, lin(t, self.m1), cam, q, "old goalie"), self.B)

    def L2(self, t):
        """the whole phone of that day: the bank, the stake, the start button, then a shot"""
        q = (t - self.part["L2"][1] - .4) / 1.1; cam = mix(self.wide, (195, 384, 2.95), q); fr = self.was(self.push(self.b, lin(t, self.m2), cam, q, "old goalie"), self.B)
        if t > self.part["L2"][2] - .05: v = t - self.part["L2"][2] + .05; paste(fr, self.bubble(), CX, 1112, .86 + .14 * pop(v / .22), out(v / .12), "c")
        return fr

    @staticmethod
    @functools.lru_cache(None)
    def bubble():
        """the bug report, word for word (SESSION_LOG.md, 22 Sep 2026)"""
        rows = ["\u201ci dont even see any green lol", "wheres the pitch it looks like", "im on an ice rink\u201d"]; f = F("SemiBold", 42); w, h = 760, 236; im = Image.new("RGBA", (w, h + 26)); d = ImageDraw.Draw(im)
        d.rounded_rectangle([0, 0, w - 1, h - 1], 38, fill=(255, 255, 255, 255)); d.polygon([(70, h - 4), (120, h - 4), (62, h + 24)], fill=(255, 255, 255, 255))
        for i, r in enumerate(rows): d.text((40, 16 + i * 56), r, font=f, fill=INK + (255,))
        d.text((40, 190), "our own bug report, 22 Sep", font=F("Medium", 26), fill=(110, 120, 132, 255)); return Sprite(shadowed(im, 14, 8, 120, 30))

    def marks(self, fr, r=1.0, a=1.0, dark=1.0):
        """ring on the keeper, arrow to what he is standing on: the same marks in the same place, before and now"""
        x, y = at(self.near, *self.KEEPER); fr = light(fr, [(x, y, 280), (590, 1262, 200)], dark, .56); ring(fr, x, y, 268, 240, p=r, th=14); arrow(fr, 838, 1412, 618, 1272, a, 17, 56); return fr

    def L3(self, t):
        u = t - self.on["L3"]; self.spot = self.TC; self.shows(self.near, "old goalie", 535); return self.was(self.marks(haze(self.b.view(self.STAND, self.near), 1), u / .35, (t - self.part["L3"][1] + .75) / .3, ease(u / .25)), self.B)

    def L4(self, t):
        """the dive, then stop: the dashes are where the goal line should be"""
        u = t - self.on["L4"]; cam = mix((195, 384, 3.0), (163, 392, 3.5), (u - .2) / 1.3); self.spot = self.TC; self.shows(cam, "old goalie", 535); fr = haze(self.b.view(lin(t, self.m4), cam), 1); q = t - self.part["L4"][1] - .1
        if q > 0:
            fr = light(fr, [(*at(cam, 160, self.LINE), 420)], ease(q / .3) * .8, .6); x0, y = at(cam, 34, self.LINE); x1, _ = at(cam, 306, self.LINE); dashed(fr, x0, y, x1, y, q / .5, 9, 34, 24, YEL)
            if q > .45: paste(fr, text("no goal line", 52, YEL, "ExtraBold", 5), 752, y + 58, alpha=out((q - .45) / .15), anchor="c")
        return self.was(fr, self.B)

    def side(self, t, gone):
        """from the side: the camera, the 35 cm it ignores, and the pitch that started 5 cm away"""
        p, o = self.part, self.on; fr = dim_blur(self.b.view(self.STAND, self.near), .34); X, Y, W0, H0 = 64, 610, 876, 640; paste(fr, self.sheet(), X - 30, Y - 30, 1, out((t - o["L5"]) / .25)); gy = Y + 470; cx = X + 96; cm = 9.4
        x5, x35 = cx + 5 * cm, cx + 35 * cm; g = ease((t - o["L5"] - .15) / .75); k = clip01((t - gone) / .28) if gone else 0
        z = ease((t - p["L5"][3] - .1) / .35)
        if z > 0:
            x = cx + (x35 - cx) * z; r = fr[Y + 96:gy + 58, int(cx):int(x)]; r[:] = (r * .52 + np.array(RED) * .48).astype(np.uint8)
            if z > .9: _poly(fr, [(x35, Y + 96), (x35, gy + 58)], WHITE, 5)
        for d0 in range(0, 860 - 60, 26): cv2.line(fr, (X + 40 + d0, gy + 58), (X + 52 + d0, gy + 58), (110, 122, 136), 3)
        if k < 1:
            x1 = x5 + (X + W0 - 20 - x5) * g; lay = fr[gy:gy + 46, int(x5):int(x1)]; a = (1 - k)
            if lay.size:
                n = np.arange(int(x5), int(x5) + lay.shape[1]); c = np.where(((n // 74) % 2)[None, :, None], np.array((44, 142, 46)), np.array((56, 168, 58))); lay[:] = (lay * (1 - a) + c * a).astype(np.uint8)
        ky = gy + (0 if k < 1 else 0); paste(fr, self.guy(), X + 690, ky - 92, alpha=out((t - o["L5"] - .6) / .3), anchor="c"); paste(fr, self.cam_icon(), cx - 8, Y + 214, alpha=out((t - o["L5"]) / .25), anchor="c")
        dashed(fr, cx, Y + 262, cx, gy + 58, out((t - o["L5"] - .1) / .3), 4, 12, 12, (180, 190, 200))
        q = t - p["L5"][1]
        if q > 0: _poly(fr, [(x5, gy + 6), (x5, gy + 74)], YEL, 6); paste(fr, text("5 cm", 62, YEL, "Black", 4), x5 + 34, gy + 112, .8 + .2 * pop(q / .22), out(q / .1), "c")
        q = t - p["L5"][4]
        if q > 0: paste(fr, text("35 cm", 62, WHITE, "Black", 4), x35 + 10, Y + 52, .8 + .2 * pop(q / .22), out(q / .1), "c"); paste(fr, text("ignored", 38, WHITE, "Bold", 3), (cx + x35) / 2 + 24, Y + 150, alpha=out((q - .1) / .15), anchor="c")
        if g > .8 and k < .5: paste(fr, text("the pitch", 40, WHITE, "Bold", 4), X + 560, gy + 24, alpha=out((g - .8) / .2) * (1 - 2 * k), anchor="c")
        if gone and t > gone + .1:
            v = t - gone - .1; paste(fr, text("SKIPPED", 104, RED, "Black", 8), X + 560, gy + 26, 1.25 - .25 * out(v / .16), out(v / .08), "c")
        paste(fr, illo("from the side"), 64 - 16, 1366 - 16); return fr

    @staticmethod
    @functools.lru_cache(None)
    def sheet(): return Sprite(shadowed(panel(876, 640, 34, (20, 27, 36, 252)), 14, 8, 130, 30))

    @staticmethod
    @functools.lru_cache(None)
    def cam_icon():
        k = 3; im = Image.new("RGBA", (150 * k, 110 * k)); d = ImageDraw.Draw(im); d.rounded_rectangle([6 * k, 24 * k, 104 * k, 96 * k], 14 * k, fill=(236, 240, 245, 255), outline=INK + (255,), width=4 * k); d.polygon([(104 * k, 48 * k), (140 * k, 30 * k), (140 * k, 90 * k), (104 * k, 72 * k)], fill=(236, 240, 245, 255), outline=INK + (255,)); d.ellipse([34 * k, 38 * k, 78 * k, 82 * k], fill=INK + (255,)); d.ellipse([46 * k, 50 * k, 66 * k, 70 * k], fill=(90, 160, 235, 255)); return Sprite(im.resize((150, 110), Image.LANCZOS))

    @staticmethod
    @functools.lru_cache(None)
    def guy():
        """a plain keeper from the side, so the strip reads as a pitch"""
        k = 3; im = Image.new("RGBA", (110 * k, 190 * k)); d = ImageDraw.Draw(im); y = (240, 190, 40, 255); s = (222, 170, 140, 255); n = (228, 232, 238, 255); o = INK + (255,)
        d.rounded_rectangle([40 * k, 120 * k, 54 * k, 180 * k], 6 * k, fill=y, outline=o, width=2 * k); d.rounded_rectangle([58 * k, 120 * k, 72 * k, 180 * k], 6 * k, fill=y, outline=o, width=2 * k); d.rounded_rectangle([34 * k, 172 * k, 56 * k, 186 * k], 5 * k, fill=n); d.rounded_rectangle([54 * k, 172 * k, 76 * k, 186 * k], 5 * k, fill=n)
        d.rounded_rectangle([34 * k, 100 * k, 78 * k, 136 * k], 8 * k, fill=n); d.rounded_rectangle([32 * k, 48 * k, 80 * k, 112 * k], 16 * k, fill=y, outline=o, width=2 * k); d.line([(40 * k, 64 * k), (14 * k, 92 * k)], fill=y, width=15 * k); d.ellipse([4 * k, 84 * k, 24 * k, 104 * k], fill=(245, 245, 245, 255), outline=o, width=2 * k)
        d.ellipse([36 * k, 10 * k, 76 * k, 52 * k], fill=s, outline=o, width=2 * k); d.pieslice([34 * k, 6 * k, 78 * k, 50 * k], 180, 360, fill=(150, 70, 40, 255)); return Sprite(im.resize((110, 190), Image.LANCZOS))

    def L5(self, t): return self.side(t, 0)

    def L6(self, t): return self.side(t, self.part["L6"][0] + .42)

    def L7(self, t):
        """the same moment on both phones; the grass comes up from the bottom of the screen"""
        u = t - self.part["L7"][0]; w = ease((u - .2) / 1.0); b = phone(self.b.view(self.STAND, self.wide), self.wide); a = phone(self.a.view(self.STAND, self.wide2), self.wide2); y = int(1660 - w * (1660 - 470)); fr = b; self.spot = self.TW; self.shows(self.wide, "old goalie") if w < 1 else self.shows(self.wide2, "new goalie")
        if w > 0: fr[y:] = a[y:]
        if 0 < w < 1 and y > 660: fr[max(0, y - 4):y + 4, 209:872] = (240, 255, 240)
        if w >= 1: fr = a
        if w < .5: return self.was(fr, self.B)
        self.foot(fr, "NOW", self.N); return fr

    def L8(self, t):
        u = t - self.on["L8"]; q = (u - .25) / .9; cam = mix(self.wide2, self.dive2, q); fr = self.push(self.a, lin(t, self.m8), cam, q, "new goalie"); self.foot(fr, "NOW", self.N); return fr

    def last(self): return phone(self.a.view(self.STAND, self.wide), self.wide)

    def events(self):
        return [("kick-hard", when(322, self.m1), .45, "the shot is struck"), ("keeper-save", when(372, self.m1) - .045, .8, "the full-stretch save"), ("kick-hard", when(130, self.m4), .5, "the shot is struck"),
                ("kick-hard", when(130, self.m8), .5, "the same shot is struck"), ("keeper-save", when(self.SAVE, self.m8) - .045, .85, "the save"), ("crowd-cheer-small", when(self.SAVE, self.m8) + .08, .3, "the crowd, on the save")]

    def sounds(self): return [(n, t, g) for n, t, g, _ in self.events()]

    def crowd(self): o = self.on; return [(0, o["L5"], .09), (o["L7"], o["L9"], .09)]


SCENES = {"s1": S1, "s2": S2, "s3": S3}
