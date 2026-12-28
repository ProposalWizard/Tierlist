"""Episode 1: what is on screen, scene by scene. Every picture is worked out from the time u (seconds into the scene) alone,
so a slower or faster read from Harry only stretches the scene. cam = (css x, css y, px per css px)."""
from look16 import *
from look import _poly
import lines
JF = OLD + "/2026-07-24 - goal from a tight angle, the keeper dives - 60fps.mp4"; J1 = OLD + "/2026-07-22 - the first match ever - 49s.mp4"
AGAIN = "that version, run again"
MID = BAND / 2   # the middle of the picture above the caption strip
SIDE = 226       # the middle of the empty ground left of the phone (and, from the other edge, right of it), while px per css px stays under 2.65
WHOLE = 1.045    # px per css px when the whole phone is in the picture, above the captions
NOW = "December 2026"


def put(x, y, s, X=None, Y=MID):
    """the cam that shows css spot (x, y) at screen spot (X, Y). X is measured from the middle of the pane"""
    return (x - (X or 0) / s, y + (H / 2 - Y) / s, s)


def loop(fr, cx, cy, rx, ry, p=1.0, th=12, col=RED):
    """the red ring for a line of words: flatter than an oval, so it does not cut through the first and last letters"""
    if p <= 0: return
    a = np.radians(-118 + np.arange(max(2, int(150 * clip01(p)))) * (374 / 149)); f = lambda v: np.sign(v) * np.abs(v) ** .42; g = 1 + .012 * np.sin(a * 1.5 + .6); pts = np.stack([cx + rx * g * f(np.cos(a)), cy + ry * g * f(np.sin(a))], 1); _poly(fr, pts, WHITE, th + 8); _poly(fr, pts, col, th)


@functools.lru_cache(None)
def two(a, b, size=30, align="l"):
    """two small lines on a dark plate: the date, and what we are looking at"""
    f, g = F("ExtraBold", size), F("SemiBold", int(size * .82)); w = int(max(f.getlength(a), g.getlength(b))) + 36; h = int(size * 2.9); im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, w - 1, h - 1], 14, fill=INK + (225,))
    x = 18 if align == "l" else w / 2; d.text((x, h * .3), a, font=f, fill=WHITE + (255,), anchor=align + "m"); d.text((x, h * .72), b, font=g, fill=(205, 212, 222, 255), anchor=align + "m"); return Sprite(shadowed(im, 8, 4, 100, 16))


class Scene:
    ids, after, before = [], .5, 0.0   # after = seconds of picture after the last word, before = before the first word
    gaps = {}                          # extra seconds after a line inside the scene

    def __init__(self, V):
        self.V, self.on, t = V, {}, self.before
        for k in self.ids: self.on[k] = t; t += V[k]["sec"] + self.gaps.get(k, .18)
        self.talk = t - (self.gaps.get(self.ids[-1], .18) if self.ids else 0); self.len = self.talk + self.after; self.setup(); self.len = round(self.len * FPS) / FPS

    def setup(self): pass
    def end(self, k): return self.on[k] + self.V[k]["sec"]
    def parts(self, k):
        """when each caption part of a line starts (by its length: close enough, and it follows his speed)"""
        ps = lines.CAPS[k].replace("*", "").split("|"); w = [len(p) + 3 * p.count(",") + 7 * (p.count(".") + p.count("?")) for p in ps]; w[-1] -= 7; s = sum(w); a = 0; o = []
        for x in w: o.append(self.on[k] + self.V[k]["sec"] * a / s); a += x
        return o
    def draw(self, u): raise NotImplementedError
    def events(self): return []   # (sound, second, loudness, why)
    def crowd(self): return []    # (from, to, loudness): only over real match pictures
    his, plain = False, False     # his = one of Harry's own parts; plain = the words are already in the picture, so no caption

    # ---- our own words. Every one is written down in self.boxes, so the check can see if it stands on the game (self.seen)
    def lay(self, fr, sp, x, y, k=1.0, a=1.0, name="", pad=26):
        """one of our signs, middle on (x, y)"""
        if a <= .01: return
        paste(fr, sp, x, y, k, a, "c"); self.boxes.append((x - sp.w / 2 + pad, y - sp.h / 2 + pad, x + sp.w / 2 - pad, y + sp.h / 2 - pad, name))

    def era(self, fr, word, date, what, col=WHITE, a=1.0, x=None, y=330, drop=0.0):
        """the big month at the left of the phone, with its true date"""
        x = SIDE if x is None else x; self.lay(fr, big(word, col, 84 if len(word) < 6 else 74), x, y - 40 * (1 - out(a)) + drop, 1, a, word, 44); self.lay(fr, two(date, what, 26, "m"), x, y + 98 + drop, 1, a, "the date", 16)

    def say(self, fr, rows, v, x=None, y=430, size=62, gap=1.18):
        """a few big words at the right of the phone. rows = [(text, colour)], v = seconds since they came"""
        x = W - SIDE if x is None else x
        for i, (t, c) in enumerate(rows):
            k = v - i * .1
            if k > 0: self.lay(fr, text(t, size, c, "ExtraBold", 4), x, y + i * size * gap, .85 + .15 * pop(k / .2), out(k / .1), t)

    def phone(self, film, i, cam, cx=None, **k):
        """the phone on its soft ground; its place on screen is kept for the check"""
        fr = film.stage(i, cam, cx, **k); c = W / 2 if cx is None else cx; self.seen.append((c - cam[0] * cam[2], H / 2 - cam[1] * cam[2], c + (film.pw - cam[0]) * cam[2], H / 2 + (film.ph - cam[1]) * cam[2])); return fr

    def window(self, film, i, cam, w=1450, h=816, x=446, y=56):
        """a website in its own frame at the right; the camera moves inside the frame"""
        fr = film.back(i, W, H).astype(np.uint8); im = film.pane(i, cam, w, h); m = Image.new("L", (w, h)); ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], 26, fill=255); a = np.asarray(m)[:, :, None] / 255.0; r = fr[y:y + h, x:x + w]; r[:] = (r * (1 - a) + im * a).astype(np.uint8)
        e = Image.new("RGBA", (W, H)); ImageDraw.Draw(e).rounded_rectangle([x, y, x + w, y + h], 26, outline=(108, 120, 140, 255), width=4); q = np.asarray(e); b = q[:, :, 3:] / 255.0; fr = (fr * (1 - b) + q[:, :, :3] * b).astype(np.uint8); self.seen.append((x, y, x + w, y + h)); return fr


class Card(Scene):
    """One of Harry's own parts. No film of him yet = a plain card with the line and its length. With his film in the folder: his film, whole."""
    his, after, before, head, foot = True, .25, .25, "HARRY, to camera", ""

    def setup(self):
        k = self.ids[0]; v = self.V[k]["video"]; self.film = None
        if v: self.before = self.after = 0.0; self.on = {k: 0.0}; self.len = self.V[k]["sec"]; self.film = Film("harry-" + k, 1, FPS, v, fit=True)
        else: self.plain = True

    def draw(self, u):
        if self.film: return floor(self.film.pane(u * FPS, (960, 540, 1.0), W, H), BAND, .55, 120)
        fr = np.zeros((H, W, 3), np.uint8); fr[:] = (22, 27, 36); paste(fr, self.face(), 0, 0); k = clip01(u / self.len); cv2.rectangle(fr, (160, 880), (W - 160, 888), (58, 66, 80), -1); cv2.rectangle(fr, (160, 880), (160 + int((W - 320) * k), 888), YEL, -1); return fr

    @functools.lru_cache(None)
    def face(self):
        im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im); f = F("ExtraBold", 46); w = int(f.getlength(self.head)) + 56; d.rounded_rectangle([160, 130, 160 + w, 214], 20, fill=YEL + (255,)); d.text((188, 172), self.head, font=f, fill=INK + (255,), anchor="lm")
        d.text((160 + w + 30, 172), "/".join(self.ids), font=F("SemiBold", 40), fill=(150, 160, 175, 255), anchor="lm"); y = 290
        for k in self.ids:
            size = 72 if sum(len(lines.TEXT[i]) for i in self.ids) < 150 else 62; g = F("Bold", size); row = ""; rows = []
            for w_ in lines.TEXT[k].split():
                if g.getlength(row + " " + w_) > W - 340: rows.append(row); row = w_
                else: row = (row + " " + w_).strip()
            for r in rows + [row]: d.text((160, y), r, font=g, fill=WHITE + (255,)); y += int(size * 1.36)
            y += 26
        if self.foot: d.text((160, y + 10), self.foot, font=F("SemiBold", 40), fill=(176, 186, 198, 255))
        d.text((160, 930), f"{sum(self.V[k]['sec'] for k in self.ids):.1f} seconds in the guide voice. Your film goes here.", font=F("SemiBold", 34), fill=(150, 160, 175, 255)); return Sprite(im)


def card(k, **a): return type(k, (Card,), {"ids": [k], **a})


class E01(Scene):
    """The goal as you play it on the phone, all the way into the net, then the goal video the game made of that same goal."""
    ids = ["E01"]; before = .2; KICK, GOAL = 189, 230

    def setup(self):
        self.p, self.v = Film("e01-goal", 5, 60), Film("e01-video", 1, 30); self.m = [(0, 74), (2.72, 74 + 163)]; self.c1 = 2.72; self.c2 = self.c1 + 1.75; self.len = max(self.len, self.c2 + 1.5)

    def draw(self, u):
        if u < self.c1:
            f = slow(u, self.m); a = mix(put(195, 422, WHOLE), put(238, 350, 2.35), (u - .6) / .5); cam = mix(a, put(222, 236, 3.6), (f - 196) / 32); fr = self.phone(self.p, f, cam); return floor(fr)
        i = 97 + (u - self.c1) * 30 if u < self.c2 else min(217, 172 + (u - self.c2) * 30); z = 1 + .03 * (u - self.c1); return floor(self.v.pane(i, (960, 520, z), W, H))

    def events(self): t = lambda f: (f - 74) / 60; return [("match-pass", .3, .35, "the cross"), ("kick-hard", t(self.KICK), .8, "the bicycle kick"), ("goal-net", t(self.GOAL), .8, "the net"), ("crowd-cheer-stadium", t(self.GOAL) + .03, .5, "the goal"), ("goal-net", self.c1 + .85, .4, "the net again"), ("goal-net", self.c2 + 1.05, .35, "the net, from behind the goal")]
    def crowd(self): return [(0, self.len, .1)]


class E03(Scene):
    """JULY and TODAY: the same moment, a goal from a tight angle on the left, the keeper dives and is beaten. Both kicks fall on the same picture (July 105, today 107).
    Then the goal video today's game made of that same goal, across the whole screen, under "and this is what it looks like today"."""
    ids = ["E03"]; before = 1.5; after = .5

    def setup(self):
        self.a, self.b, self.v = Film("july24", 2, 60, JF), Film("e03-today", 5, 60), Film("e03-video", 1, 30); self.cut = 2.85; p = self.parts("E03"); self.vid = max(p[2] - .05, self.cut + 56 / 30 + .1); self.len = max(self.len, self.vid + 2.1)
        self.m1 = [(0, 10), (self.cut, 181)]; self.m2 = [(self.cut, 106), (self.vid + 1, 106 + (self.vid + 1 - self.cut) * 30)]   # real speed, then the same again at half speed

    def cams(self, u, f):
        """July stays wide: its shapes are big. Today goes in the moment he strikes it: the man, the ball and the goal, then with the ball into the net"""
        near = put(158, 222, 3.35, 0, 423); net = put(283, 196, 4.7, 0, 423); go = (f - 108) / (160 - 108)
        if u < self.cut:
            p = ease((u - 1.0) / .5); j, t = put(195, 361, 2.62, 0, 423), mix(near, net, go); return mix(put(195, 422, WHOLE, 110), j, p), mix(put(195, 422, WHOLE, -110), t, p), p
        q = (u - self.cut) / (self.vid - self.cut); return mix(put(196, 320, 3.5, 0, 423), put(212, 298, 4.3, 0, 423), q), mix(put(150, 226, 3.7, 0, 423), put(284, 184, 5.4, 0, 423), go), 1

    def draw(self, u):
        if u >= self.vid:
            v = u - self.vid; fr = floor(self.v.pane(min(263, 199 + v * 30), (960, 500, 1.02 + .03 * v), W, H), BAND - 76); s = big("TODAY", YEL, 92); y = BAND - 34; paste(fr, s, 24, y - s.h / 2); t = two(NOW, "the goal video the game makes itself", 25); paste(fr, t, 24 + s.w - 34, y - t.h / 2 + 2); return fr
        f = slow(u, self.m1 if u < self.cut else self.m2); fr = np.zeros((H, W, 3), np.uint8); hw = W // 2; ca, cb, p = self.cams(u, f + 2); whole = 1 - p
        fr[:, :hw] = self.a.stage(f, ca, w=hw); fr[:, hw:] = self.b.stage(f + 2, cb, w=hw)
        if whole < 1: x = int(5 * (1 - whole)); fr[:, hw - x:hw + x] = 255
        fr = floor(fr, BAND - 76 * (1 - whole)); w = clip01(whole * 4 - 3); c = clip01((u - 1.42) / .12)
        for X, word, col, l1, l2, x0 in ((190, "JULY", WHITE, "24 July 2026", AGAIN, 20), (W - 190, "TODAY", YEL, NOW, "the game now", hw + 24)):
            paste(fr, big(word, col, 88), X, 400, 1, w, "c"); paste(fr, two(l1, l2, 28, "m"), X, 500, 1, w, "c")
            s = big(word, col, 92); y = BAND - 34; paste(fr, s, x0, y - s.h / 2, 1, c); paste(fr, two(l1, l2, 25), x0 + s.w - 34, y - two(l1, l2, 25).h / 2 + 2, 1, c)
        return fr

    def events(self): k = (105 - 10) / 60; return [("kick-hard", k, .6, "both kicks"), ("goal-net", (162 - 10) / 60, .7, "today's ball in the net"), ("crowd-cheer-stadium", (164 - 10) / 60, .28, "the goal"), ("kick-hard", self.cut + .02, .35, "both kicks again, slowed down"), ("goal-net", self.cut + 56 / 30, .5, "today's ball in the net"), ("goal-net", self.vid + 25 / 30, .6, "the net in the goal video"), ("crowd-cheer-stadium", self.vid + 26 / 30, .35, "the goal")]
    def crowd(self): return [(0, self.len, .09)]


class E04(Scene):
    """The website of 21 March 2026, run again. Real photos of players are swapped for the grey silhouette with the surname; nothing else in the picture is changed."""
    ids = ["E04"]; before = .35; after = .75

    def setup(self): self.f = Film("e04-march", 1.5, 30)

    def draw(self, u):
        p = self.parts("E04")[3]; q = (u - p + .5) / 1.0; cam = mix((960, 540, .7552), (622, 560, 1.2), q); fr = self.window(self.f, 14 + u * 30 * 1.3, cam); fr = floor(fr); self.era(fr, "MARCH", "21 March 2026", AGAIN, a=clip01((u - .1) / .2)); return fr

    def events(self): return [("ui-tap", (14 + 0) / 39 + .55 + k * 41 / 39, .35, "a card is dropped in a tier") for k in range(6)]


class E05(Scene):
    """June's draft game, then today's Home screen: one player, at a club in the lowest league you can start in, then the night he wins the Golden Ball (what the game calls the Ballon d'Or)."""
    ids = ["E05"]; before = 1.0; after = 1.1

    def setup(self): self.d, self.h, self.g = Film("e05-june", 2.25, 30), Film("e05-home", 4, 30), Film("e05-ball", 4, 30); self.p = self.parts("E05"); self.c1, self.c2 = self.p[1] - .12, self.p[5] - .1

    def draw(self, u):
        p = self.p
        if u < self.c1:
            cam = mix((640, 360, 1450 / 1280), (800, 300, 1.75), (u - 1.75) / .8); fr = floor(self.window(self.d, 12 + u * 30 * 1.36, cam)); self.era(fr, "JUNE", "30 June 2026", AGAIN, a=clip01((u - .1) / .2)); return fr
        if u < self.c2:
            i = 4 + (u - self.c1) * 30; i = i if i < 100 else 100 - abs((i - 100) % 160 - 80) + 0 if i < 100 else 20 + (i - 20) % 80   # stays before the tap that opens the table
            a = mix(put(195, 422, WHOLE), put(195, 470, 1.4), (u - self.c1 - .9) / (p[3] - self.c1 - .9)); a = mix(a, put(195, 560, 2.3), (u - p[3] + .25) / .5); cam = mix(a, put(195, 300, 2.62), (u - p[4] + .2) / .5); fr = floor(self.phone(self.h, i, cam)); self.era(fr, "TODAY", NOW, "the game now", YEL, clip01((u - self.c1) / .15))
            q = u - p[4] - .15
            if q > 0: x, y = on(cam, 111, 283); loop(fr, x, y, 292, 44, q / .35, 11)
            if q > .3: self.say(fr, [("the lowest", WHITE), ("league you", WHITE), ("can start in", YEL)], q - .3, size=52, y=360)
            return fr
        v = u - self.c2; fr = floor(self.phone(self.g, min(100, 25 + v * 30), mix(put(195, 330, 1.7), put(204, 330, 2.6), v / 1.6))); self.era(fr, "TODAY", NOW, "the game now", YEL); return fr

    def events(self): return [("ui-tap", .32, .5, "SPIN"), ("star-tick", 1.6, .4, "the reel stops"), ("ui-tap", self.p[4] - .1, .3, "the ring"), ("crowd-cheer-stadium", self.c2 + .25, .35, "his name comes up")]


class E06(Scene):
    """The first match ever made, 22 July 2026 (89f1369ec), run again."""
    ids = ["E06"]; before = .25; after = 1.35; YOU = (207, 199)

    def setup(self): self.f = Film("july22", 2, 30, J1); self.p = self.parts("E06"); p = self.p; self.c1 = p[2] - .1; self.m2 = [(self.c1, 953), (p[3] - .05, 1007), (p[3] + .95, 1018), (self.len, 1018 + (self.len - p[3] - .95) * 30)]

    def draw(self, u):
        p = self.p
        if u < self.c1:
            cam = mix(put(195, 422, WHOLE), put(195, 235, 2.2), (u - p[1] + .55) / .6); cam = mix(cam, put(195, 230, 2.62), (u - p[1]) / 1.6); fr = floor(self.phone(self.f, slow(u, [(0, 141), (p[1], 180), (self.c1, 203)]), cam)); q = u - p[1] - .05
            if q > 0: x, y = on(cam, *self.YOU); ring(fr, x, y, 62, 62, q / .3, 12); arrow(fr, x + 330, y + 210, x + 78, y + 50, (q - .1) / .25)
        else: cam = mix(put(195, 262, 1.9), put(195, 236, 2.2), (u - self.c1) / (self.len - self.c1)); fr = floor(self.phone(self.f, slow(u, self.m2), cam))
        self.era(fr, "JULY", "22 July 2026", AGAIN, a=clip01(u / .15) if u < 1 else 1); return fr

    def events(self): p = self.p; return [("star-tick", self.c1 + .12, .35, "the clock"), ("star-tick", self.c1 + .75, .35, "the clock"), ("ui-tap", p[3], .5, "the box comes up"), ("kick-hard", p[3] + 1.0, .6, "the shot"), ("goal-net", p[3] + 1.12, .5, "the net"), ("crowd-cheer-small", p[3] + 1.5, .4, "GOAL!")]


class E06b(Scene):
    """The first goalkeeper who could dive, 24 July 2026 (de8efac17). Real speed once, then the dive on its own, slow."""
    ids = ["E06b"]; before = .2; after = 2.35

    def setup(self): self.f = Film("july24", 2, 60, JF); self.p = self.parts("E06b"); self.c = self.p[2] - .1; self.m1 = [(0, 182 - self.c * 60), (self.c, 182)]; self.m2 = [(self.c, 108), (self.len, 108 + (self.len - self.c) * 17)]

    def draw(self, u):
        if u < self.c: f = slow(u, self.m1); cam = mix(put(195, 422, WHOLE), put(200, 300, 2.5), (u - .7) / .55); fr = floor(self.phone(self.f, f, cam)); self.era(fr, "JULY", "24 July 2026", AGAIN); return fr
        f = slow(u, self.m2); cam = mix(put(205, 300, 4.95), put(215, 298, 5.6), (u - self.c) / (self.len - self.c)); fr = floor(self.phone(self.f, f, cam), BAND - 76); s = big("JULY", WHITE, 92); y = BAND - 34; paste(fr, s, 24, y - s.h / 2); t = two("24 July 2026", AGAIN, 25); paste(fr, t, 24 + s.w - 34, y - t.h / 2 + 2); return fr

    def events(self): return [("kick-hard", (105 - slow(0, self.m1)) / 60, .6, "the shot"), ("goal-net", (152 - slow(0, self.m1)) / 60, .5, "the net"), ("kick-soft", self.c + .02, .4, "the shot again, slow"), ("goal-net", self.c + (152 - 108) / 17, .55, "the net again")]
    def crowd(self): return []


def dice(a, b, c, size=230):
    """a die, turned by a, b, c (radians). Drawn by us: always under the word ILLUSTRATION"""
    k = 2; n = size * k; im = Image.new("RGBA", (n, n)); d = ImageDraw.Draw(im); ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    R = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]) @ np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]); r = n * .3
    P = {1: [(0, 0)], 2: [(-.5, -.5), (.5, .5)], 3: [(-.5, -.5), (0, 0), (.5, .5)], 4: [(-.5, -.5), (.5, .5), (-.5, .5), (.5, -.5)], 5: [(-.5, -.5), (.5, .5), (-.5, .5), (.5, -.5), (0, 0)], 6: [(-.5, -.55), (-.5, 0), (-.5, .55), (.5, -.55), (.5, 0), (.5, .55)]}
    for num, nor, ux, uy in ((6, (0, 0, 1), (1, 0, 0), (0, 1, 0)), (1, (0, 0, -1), (1, 0, 0), (0, 1, 0)), (2, (1, 0, 0), (0, 1, 0), (0, 0, 1)), (5, (-1, 0, 0), (0, 1, 0), (0, 0, 1)), (3, (0, 1, 0), (1, 0, 0), (0, 0, 1)), (4, (0, -1, 0), (1, 0, 0), (0, 0, 1))):
        N, X, Y = R @ np.array(nor, float), R @ np.array(ux, float), R @ np.array(uy, float)
        if N[2] <= .02: continue
        q = lambda x, y: tuple((n / 2 + (N + X * x + Y * y)[:2] * r)); sh = int(150 + 105 * min(1, N[2] * .75 + max(0, -N[1]) * .35)); d.polygon([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], fill=(sh, sh, int(sh * .97), 255), outline=(20, 24, 30, 255), width=5)
        for x, y in P[num]: d.polygon([q(x + .2 * np.cos(t), y + .2 * np.sin(t)) for t in np.linspace(0, 6.28, 22)], fill=(196, 34, 28, 255) if num == 1 else (18, 20, 26, 255))
    return Sprite(shadowed(im.resize((size, size), Image.LANCZOS), 12, 10, 150, 26))


class E07(Scene):
    """Still 22 July: the clock jumps over an empty pitch and West Ham have scored. The dice is ours, the match is real."""
    ids = ["E07"]; before = .3; after = .8

    def setup(self): self.f = Film("july22", 2, 30, J1); self.p = p = self.parts("E07"); self.land = p[2] + .45; self.m = [(0, 716), (p[1], 747), (self.land, 771), (self.land + .01, 772), (self.land + 1.2, 784)]   # 772 = the score turns to 3-1

    def draw(self, u):
        p, L = self.p, self.land; cam = mix(put(195, 422, WHOLE), put(195, 265, 1.9), (u - .9) / .7); cam = mix(cam, put(195, 190, 2.5), (u - p[2] + .2) / .5); cam = mix(cam, put(195, 560, 2.4), (u - p[3] + .1) / .55); cam = mix(cam, put(195, 590, 2.64), (u - p[4]) / 2)
        fr = floor(self.phone(self.f, slow(u, self.m), cam)); self.era(fr, "JULY", "22 July 2026", AGAIN); x, y = W - SIDE, 410
        q = u - p[1] - .1
        if q > 0:
            e = clip01((u - p[1] - .1) / (L - p[1] - .1)); w = (1 - out(e)) ; fall = abs(np.cos(e * 9)) * (1 - e) ** 1.2 * 120
            self.lay(fr, dice(.42 + w * 11, -.5 + w * 14, .12 + w * 7), x, y - fall, .7 + .3 * out(q / .2), 1, "the dice"); self.lay(fr, illo("the dice"), x, 170, 1, out(q / .2), "ILLUSTRATION", 16)
        if u > L: self.say(fr, [("THEY", RED), ("SCORED", RED)], u - L, y=580, size=72)
        if L + .1 < u < p[3] - .1: X, Y = on(cam, 215, 29); ring(fr, X, Y, 58, 58, (u - L - .1) / .25, 12)
        if u > p[3] + .45: X, Y = on(cam, 102, 602); loop(fr, X, Y, 102 * cam[2], 11.5 * cam[2], (u - p[3] - .45) / .35, 11)
        return fr

    def events(self): p = self.p; return [("star-tick", p[1] + .15 + i * .17, .3, "the dice rolls") for i in range(int((self.land - p[1] - .2) / .17))] + [("ui-confirm", self.land, .45, "the dice lands"), ("crowd-groan", self.land + .1, .5, "West Ham have scored")]


class E08(Scene):
    """July falls out of the picture. The real match of 19 August 2026 (33f75be09), run again: a pass, men who run, a keeper who tips it over."""
    ids = ["E08"]; before = .45; after = .9

    def setup(self): self.j = Film("july22", 2, 30, J1); self.a, self.b = Film("e08-pass", 4, 60), Film("e08-run", 4, 60); self.p = p = self.parts("E08"); self.c1, self.c2 = p[3] - .1, p[4] - .1; f2 = min(176, 96 + (self.c2 - self.c1) * 60); self.m = [(self.c1, 96), (self.c2, f2), (self.c2 + (206 - f2) / 42, 206), (self.c2 + (206 - f2) / 42 + .9, 233)]; self.hit = self.m[2][0]

    def draw(self, u):
        p = self.p; v = u - self.c1
        if v < 0: f = 62 + v * 34 + 22 if v < -.65 else 95 + (v + .65) * 60; cam = mix(put(195, 422, WHOLE), put(195, 470, 2.4), (u - p[1] - .1) / .7); film = self.a
        else: film, f = self.b, slow(u, self.m); cam = mix(mix(put(195, 470, 2.4), put(195, 420, 2.62), v / (self.c2 - self.c1)), put(195, 232, 2.62), (u - self.c2 + .1) / .8)
        fr = self.phone(film, f, cam); g = clip01((u - p[0] - .75) / .7)
        if g < 1:
            q = g * g; old = self.j.stage(784, put(195, 422, WHOLE)); M = cv2.getRotationMatrix2D((W / 2, 900), -24 * q, 1); M[1, 2] += 1250 * q; M[0, 2] += 160 * q; m = Image.new("L", (W, H)); s = WHOLE; ImageDraw.Draw(m).rounded_rectangle([W / 2 - 195 * s, MID - 422 * s, W / 2 + 195 * s, MID + 422 * s], 34 * s, fill=255)
            im = cv2.warpAffine(old, M, (W, H), flags=cv2.INTER_LINEAR); a = cv2.warpAffine(np.asarray(m), M, (W, H))[:, :, None] / 255.0; fr = (fr * (1 - a) + im * a).astype(np.uint8)
        fr = floor(fr); self.era(fr, "JULY", "22 July 2026", AGAIN, a=1 - clip01(g * 2), drop=600 * g * g); self.era(fr, "AUGUST", "19 August 2026", AGAIN, YEL, clip01(g * 3 - 1.6))
        if u > self.c2 + .35: x, y = on(cam, 195, 146); ring(fr, x, y, 84, 84, (u - self.c2 - .35) / .3, 12)
        return fr

    def events(self): p = self.p; return [("kick-soft", p[0] + .8, .5, "July falls away"), ("match-pass", self.c1 - .62, .5, "a pass"), ("match-pass", self.c1 + .02, .5, "the pass to the runner"), ("kick-hard", self.c1 + .62, .6, "his shot"), ("keeper-save", self.hit, .8, "the keeper gets there"), ("crowd-groan", self.hit + .15, .35, "saved")]
    def crowd(self): return [(self.p[0] + 1.2, self.len, .1)]


class E09(Scene):
    """Eight real matches of the August version, played by a script. The picture goes back until there are 300 of them (each film is shown many times, and the picture says so). The numbers are from our notes of 7 August 2026."""
    ids = ["E09"]; before = .4; after = 1.2; COLS, ROWS, PX, PY = 30, 10, 64, 92.6

    def setup(self): self.f = [Film("e09-" + k, 584 / 390, 30) for k in "2003 2011 2024 2037 2050 2068 2075 2081".split()]; self.p = self.parts("E09"); self.end_ = self.p[2] - .15; self.small = {}

    def tile(self, k, i, w, h):
        film = self.f[k]; im = film.img(i, 1.0); r = im[int(8 * film.ss):int(574 * film.ss)]; return cv2.resize(r, (w, h), interpolation=cv2.INTER_AREA if w < r.shape[1] else cv2.INTER_CUBIC)

    def draw(self, u):
        q = ease((u - .75) / (self.end_ - .75)); z = float(np.exp(np.log(9.6) * (1 - q))); cx, cy = 15.5 + (15 - 15.5) * q, 4.5 + (5 - 4.5) * q; w, h = self.PX * z, self.PY * z; fr = np.zeros((H, W, 3), np.uint8); fr[:] = NIGHT; got = {}; g = max(1, round(1.2 * z ** .6)); tw, th = max(2, int(w) - g), max(2, int(h) - g); seen = 0
        for r in range(self.ROWS):
            for c in range(self.COLS):
                x, y = int(W / 2 + (c - cx) * w), int(MID + (r - cy) * h)
                if x + tw <= 0 or x >= W or y + th <= 0 or y >= BAND: continue
                n = r * self.COLS + c; k = (n * 5 + r) % 8; i = int((10 + n * 37 % 90 + u * 24)) % 200; seen += 1
                if (k, i) not in got: got[k, i] = self.tile(k, i, tw, th)
                x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + tw), min(H, y + th); fr[y0:y1, x0:x1] = got[k, i][y0 - y:y1 - y, x0 - x:x1 - x]
        n = 300 if u >= self.end_ else int(300 * clip01((u - .5) / (self.end_ - .5)) ** 1.6); k = ease((u - .35) / .4); fr = light(fr, [(-900, -900, 10)], k, .34) if k > 0 else fr; fr = floor(fr); b = u - self.p[2] - .05
        if b < 0: self.lay(fr, big(str(n), WHITE, 300, 14), W / 2, MID - 60, 1, k, "the counter", 60); self.lay(fr, text("matches", 84, WHITE, "ExtraBold", 6), W / 2, MID + 130, 1, k, "matches")
        else: self.lay(fr, big("1.75", YEL, 300, 14), W / 2, MID - 60, .8 + .2 * pop(b / .25), out(b / .1), "the number", 60); self.lay(fr, text("goals a match", 84, WHITE, "ExtraBold", 6), W / 2, MID + 130, 1, out(b / .1), "goals a match"); self.lay(fr, two("300 matches", "our own notes, 7 August 2026", 30, "m"), W / 2, MID + 260, 1, out((b - .3) / .2), "the source", 16)
        self.lay(fr, note("the match of 19 August 2026, run again. Eight films, each one shown many times"), W / 2, 900, 1, clip01((q - .5) * 3), "the honest line", 16); return fr

    def events(self): return [("star-tick", .6 + i * .11, .28, "the counter") for i in range(int((self.end_ - .6) / .11))] + [("ui-confirm", self.p[2], .5, "the number")]
    def crowd(self): return [(0, self.len, .07)]


def then_now(sc, fr, now, date):
    """BEFORE in red with the old version's date, TODAY in green: the shorts' own pair, at the left of the phone"""
    if now: sc.era(fr, "NOW", NOW, "the game now", GREEN)
    else: sc.era(fr, "BEFORE", date, AGAIN, RED)


class E11(Scene):
    """Three long shots of 21 September 2026 (15fd6a297), kicked on the same picture. Two get through, one hits our own man. Then today's, from about the same place."""
    ids = ["E11"]; before = .5; HIM, BALL = (76, 494), (76, 511); KICK, HIT = 88, 109

    def setup(self):
        self.o, self.x, self.y, self.n = Film("e11-old", 4, 60), Film("e11-oka", 3, 60), Film("e11-okb", 3, 60), Film("e11-now", 5, 60); self.p = p = self.parts("E11"); self.hit = p[1] - .05; self.t0 = self.hit - (self.HIT - 40) / 60; self.goin = self.hit + .55; self.cut = max(self.goin + 3.3, self.end("E11") + .25); self.m = [(self.cut, 40), (self.cut + .75, 85), (self.cut + .76, 85), (self.cut + 1.55, 85), (self.cut + 1.56, 85), (self.cut + 2.45, 138), (self.cut + 3.4, 190)]; self.len = self.cut + 3.3

    def three(self, u):
        """three phones next to each other, all at the same picture"""
        f = 40 + max(0, u - self.t0) * 60; fr = np.zeros((H, W, 3), np.uint8); w = W // 3; g = ease((u - self.goin) / .5); cams = [put(195, 414, 1.62)] * 3; out_ = []
        for i, film in enumerate((self.x, self.o, self.y)): fr[:, i * w:(i + 1) * w] = film.stage(min(f, self.HIT + 3) if i == 1 else min(f, 175), cams[i], w=w)
        return fr

    def draw(self, u):
        if u < self.goin:
            fr = floor(self.three(u)); w = W // 3; v = u - self.hit
            if v > .05: x, y = on(put(195, 414, 1.62), *self.HIM, w=w); ring(fr, w + x, y + 6, 62, 62, (v - .05) / .25, 11)
            for i, t in enumerate(("1", "2", "3")): self.lay(fr, big(t, WHITE, 96), i * w + 78, 322, 1, 1, "shot " + t, 44)
            self.lay(fr, note("21 September 2026, that version, run again"), 310, 1050, 1, 1, "the date", 16); return fr
        if u < self.cut:
            v = u - self.goin; cam = mix(put(195, 414, 1.62), put(195, 470, 2.62), v / .45); cam = mix(cam, put(195, 486, 2.66), (v - .45) / 2.8); fr = floor(self.phone(self.o, self.HIT + 3, cam)); x, y = on(cam, *self.HIM); fr = light(fr, [(x, y + 16, 190)], ease(v / .3), .5); ring(fr, x, y + 14, 104, 118, 1); arrow(fr, x + 420, y + 190, x + 128, y + 52, (v - .5) / .3); then_now(self, fr, False, "21 September 2026")
            self.lay(fr, text("your own", 54, WHITE, "ExtraBold", 6), x + 590, y + 170, 1, out((v - .75) / .15)); self.lay(fr, text("team-mate", 54, WHITE, "ExtraBold", 6), x + 590, y + 236, 1, out((v - .75) / .15)); self.say(fr, [("1 in 3", YEL), ("long shots", WHITE), ("blocked", WHITE)], v - 1.1, y=380, size=60); return fr
        f = slow(u, self.m); v = u - self.cut; near = put(195, 440, 2.62); cam = mix(put(195, 422, WHOLE), near, (v - .2) / .5) if v < 1.56 else mix(near, put(195, 262, 2.62), (v - 1.6) / .6); fr = self.phone(self.n, f, cam); q = v - .8; x, y = on(near, 105, 425)
        if 0 < q < .78: fr = light(fr, [(x, y, 190)], ease(q / .15), .5); ring(fr, x, y, 104, 118, q / .25, 13, GREEN); self.lay(fr, text("nobody there", 54, WHITE, "ExtraBold", 6), x + 330, y - 20, 1, out((q - .2) / .15), "")
        fr = floor(fr); then_now(self, fr, True, ""); return fr

    def events(self): k = lambda f: self.t0 + (f - 40) / 60; return [("kick-hard", k(94), .7, "all three shots"), ("match-pass", k(self.HIT), .7, "it hits our own man"), ("crowd-groan", self.hit + .1, .4, "blocked"), ("kick-hard", self.cut + 1.6, .7, "today's shot"), ("goal-net", self.cut + 2.45, .8, "the net"), ("crowd-cheer-stadium", self.cut + 2.5, .4, "the goal")]
    def crowd(self): return [(0, self.goin, .1), (self.cut, self.len, .1)]


class E12(Scene):
    """Goalkeeper mode of 21 September 2026 (4f3ce12de): no grass. Then the same shot in today's game."""
    ids = ["E12"]; before = .35; UP = 102   # today's page has no site menu, so everything sits 102 css px higher

    def setup(self): self.o, self.n = Film("e12-old", 4, 60), Film("e12-now", 4, 60); self.p = p = self.parts("E12"); self.stop = p[1] + .55; self.cut = max(self.stop + 3.1, self.end("E12") + .2); self.len = self.cut + 3.0

    def draw(self, u):
        now = u >= self.cut; dy = -self.UP if now else 0; near = put(195, 428 + dy, 2.62)
        if not now:
            f = 118 - max(0, self.stop - u) * 34; v = u - self.stop; cam = mix(put(195, 422, WHOLE), put(195, 428, 2.45), (u - .75) / .6); cam = mix(cam, near, max(0, v) / (self.cut - self.stop)); fr = self.phone(self.o, f, cam)
            if v > 0: self.marks(fr := light(fr, [on(cam, 195, 516) + (420,)], ease(v / .3), .62), cam, v / .4, RED); self.say(fr, [("no grass", RED)], v - .25, y=650, size=60)
            q = u - self.p[2] - .1
            if q > 0: self.lay(fr, self.bubble(), W - SIDE, 330, .86 + .14 * pop(q / .22), out(q / .12), "the bug report", 30)
        else:
            v = u - self.cut; cam = mix(put(195, 422, WHOLE), near, (v - .15) / .5); f = slow(v, [(0, 60), (.75, 118), (1.35, 118), (2.4, 181), (3, 215)]); fr = self.phone(self.n, f, cam)
            if .55 < v < 1.5: self.marks(fr, cam, (v - .55) / .3, GREEN); 
            if v > .7: self.say(fr, [("grass", GREEN)], v - .7, y=650, size=60)
        fr = floor(fr); then_now(self, fr, now, "21 September 2026"); return fr

    def marks(self, fr, cam, p, col): x, y = on(cam, 195, 516 - (self.UP if col == GREEN else 0)); ring(fr, x, y, 400, 120, p, 14, col)

    @staticmethod
    @functools.lru_cache(None)
    def bubble():
        """the bug report, word for word (SESSION_LOG.md, 22 Sep 2026)"""
        rows = ["\u201ci dont even see", "any green lol", "wheres the pitch", "it looks like im on", "an ice rink\u201d"]; f = F("SemiBold", 36); w, h = 400, 326; im = Image.new("RGBA", (w, h + 24)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, w - 1, h - 1], 30, fill=(255, 255, 255, 255)); d.polygon([(60, h - 4), (106, h - 4), (52, h + 22)], fill=(255, 255, 255, 255))
        for i, r in enumerate(rows): d.text((26, 16 + i * 50), r, font=f, fill=INK + (255,))
        d.text((26, 276), "our bug report, 22 Sep", font=F("Medium", 24), fill=(110, 120, 132, 255)); return Sprite(shadowed(im, 14, 8, 120, 30))

    def events(self): return [("ui-tap", self.stop, .5, "stop"), ("phone-notification", self.p[2] + .1, .5, "the bug report"), ("kick-hard", self.cut + 1.45, .6, "today's shot")]


class E13(Scene):
    """A season of 8 October 2026 (b08c900ef) played to the end. The ring goes on his 24 goals, then on his position, read from that version's own save. Then today's list."""
    ids = ["E13"]; before = .6; GOALS = (348, 505); BOOT = (12, 455, 366, 88)

    def setup(self): self.o, self.n = Film("e13-old", 4, 30), Film("e13-now", 4, 30); self.p = p = self.parts("E13"); self.t = max(1.55, p[0] + .95); self.r2 = self.t + 1.25; self.cut = max(self.r2 + 2.4, self.end("E13") + .5); self.len = self.cut + 3.6

    @staticmethod
    @functools.lru_cache(None)
    def plate(name, rows, foot):
        """what the game had written down about him"""
        w, h = 408, 118 + 126 * len(rows); im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, w - 1, h - 1], 26, fill=(17, 22, 29, 250), outline=(255, 255, 255, 60), width=2); d.text((26, 40), name, font=F("ExtraBold", 38), fill=WHITE + (255,), anchor="lm")
        for i, (a, b, c) in enumerate(rows): d.text((26, 88 + i * 126), a, font=F("SemiBold", 25), fill=(176, 186, 198, 255), anchor="lm"); d.text((26, 142 + i * 126), b, font=F("ExtraBold", 43), fill=c + (255,), anchor="lm")
        d.text((26, h - 24), foot, font=F("Medium", 21), fill=(150, 160, 175, 255), anchor="lm"); return Sprite(shadowed(im, 14, 8, 120, 30))

    def draw(self, u):
        now = u >= self.cut; v = u - self.cut if now else u; t = .95 if now else self.t; near = put(195, 499, 2.62); cam = mix(put(195, 422, WHOLE), near, (v - t + .75) / .6); cam = mix(cam, put(195, 499, 2.66), (v - t) / 3); fr = self.phone(self.n if now else self.o, min(105, 6 + v * 34), cam); q = v - t; x, y = on(cam, *self.GOALS); fr = floor(fr)
        if q > 0: ring(fr, x, y, 88, 90, q / .35, 13, GREEN if now else RED)
        pl = self.plate("Isak", (("he plays", "STRIKER", WHITE), ("the game says", "STRIKER", GREEN)), "from the game's own save") if now else self.plate("Khusanov", (("he plays", "CENTRE BACK", WHITE), ("the game said", "STRIKER", RED)), "from that version's own save"); q2 = v - (t + .7 if now else self.r2); X, Y = W - SIDE + 4, 400
        self.lay(fr, pl, X, Y, .9 + .1 * pop((q2 + .35) / .2), out((q2 + .35) / .12), "his position", 30)
        if q2 > .1 and not now: loop(fr, X - 20, Y - pl.h / 2 + 30 + 142, 178, 34, (q2 - .1) / .3, 11)
        if q2 > .95 and not now: loop(fr, X - 60, Y - pl.h / 2 + 30 + 268, 146, 34, (q2 - .95) / .3, 11)
        then_now(self, fr, now, "8 October 2026"); return fr

    def events(self): return [("ui-confirm", .25, .3, "the cards come in"), ("ui-tap", self.t, .5, "24 goals"), ("ui-tap", self.r2 + .1, .5, "centre back"), ("crowd-groan", self.r2 + .95, .4, "striker"), ("ui-confirm", self.cut + .3, .35, "today's list"), ("crowd-cheer-small", self.cut + 1.7, .3, "a real striker")]


class Live(Card):
    """Harry plays today's game live. Without his film: a card. With it (live.mp4, cut to the 60 to 90 seconds we use): the whole of it, and his own words in it."""
    ids, head, foot = ["E14", "E15"], "HARRY PLAYS, live", "60 to 90 seconds of his match go here: his screen, his face in the corner."; gaps = {"E14": 2.0}; after = .8

    def setup(self):
        v = lines.own("live", ("mp4", "mov")); self.film = Film("harry-live", 1, FPS, v, fit=True) if v else None; self.plain = not v
        if v: self.ids = []; self.on = {}; self.len = self.film.n / FPS; self.wav = v


class End(Scene):
    """The last 9 seconds, for YouTube's own end buttons: two empty frames, over the goal of E01 and E03 as the game's goal video."""
    ids = []

    def setup(self): self.v, self.w = Film("e01-video", 1, 30), Film("e03-video", 1, 30); self.len = 9.0

    def draw(self, u):
        v = self.v.pane(84 + u * 30, (960, 540, 1.0), W, H) if u < 4.4 else self.w.pane(117 + (u - 4.4) * 30, (960, 540, 1.0), W, H); fr = (v * .42).astype(np.uint8); paste(fr, logo(), W / 2 - 540, 20, 1, out(u / .25)); paste(fr, text("Which club would you start at?", 68, YEL, "Black", 6), W / 2, 330, .9 + .1 * pop((u - .2) / .25), out((u - .2) / .12), "c")
        a = out((u - .5) / .2)
        for x, t in ((180, "next episode"), (1000, "best for you")): paste(fr, self.slot(t), x, 440, 1, a)
        paste(fr, pill(), W / 2, 990, 1, a, "c"); return fr

    @staticmethod
    @functools.lru_cache(None)
    def slot(t): im = Image.new("RGBA", (740, 416)); d = ImageDraw.Draw(im); d.rounded_rectangle([2, 2, 737, 413], 18, fill=(9, 12, 20, 120), outline=(255, 255, 255, 190), width=4); d.text((370, 208), t, font=F("SemiBold", 34), fill=(255, 255, 255, 150), anchor="mm"); return Sprite(im)

    def crowd(self): return [(0, 9, .05)]


SCENES = [E01, card("E02"), E03, card("E03b"), E04, E05, E06, E06b, E07, E08, E09, card("E10"), E11, E12, E13, Live, card("E16"), card("E17"), card("E18"), card("E18b"), card("E19"), End]
