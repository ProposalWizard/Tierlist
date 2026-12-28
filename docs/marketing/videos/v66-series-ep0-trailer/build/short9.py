"""The 9:16 short from ../short.md: six shots, on lines he reads for the episode. Same films, same rules as the episode.
Made with: python3 build/make16.py short [still <shot> <second> | sheet | check]
The game's picture stands between two plain dark strips: our big words on the top one, the spoken words on the bottom one."""
from look16 import *
import lines
from scenes16 import Scene, E13, two, loop, JF, AGAIN, NOW
TOP, BOT, CX, CAP = 480, 1400, 502, 1492   # the picture stands from TOP to BOT; right of 960 and under 1540 the apps put their own buttons
PH = BOT - TOP


def put(x, y, s, Y=PH / 2, h=PH): return (x, y + (h / 2 - Y) / s, s)
def on(cam, x, y, top=TOP, h=PH): return W / 2 + (x - cam[0]) * cam[2], top + h / 2 + (y - cam[1]) * cam[2]


class Shot(Scene):
    cap_y = CAP
    def frame(self, film, i, cam, top=TOP, h=PH, fr=None):
        """the game between the two strips"""
        if fr is None: fr = np.zeros((H, W, 3), np.uint8); fr[:] = NIGHT
        im = film.pane(i, cam, W, h).astype(np.float32); y = np.arange(h); k = np.clip(np.minimum(y, h - 1 - y) / 24, 0, 1)[:, None, None]; fr[top:top + h] = (im * k + NIGHT * (1 - k)).astype(np.uint8); return fr

    def words(self, fr, rows, u, date=""):
        """the big words of the shot, on the top strip, and the date of an old version under them"""
        y = 332 if len(rows) == 1 else 272
        for i, (t, c) in enumerate(rows): v = u - i * .1; self.lay(fr, big(t, c, 104 if len(t) < 13 else 90 if len(t) < 18 else 78), W / 2, y + i * 104, .86 + .14 * pop(v / .2) if u > .05 or i else 1, out(v / .1) if self.t0 > 0 else 1, t, 50)
        if date: self.lay(fr, note(date), W / 2, 456, 1, 1, "the date", 16)


class S1(Shot):
    """the best goal, straight in, then the game's own replay of it"""
    ids = ["E01"]; before = 0.0; after = .3
    def setup(self): self.p, self.v = Film("e01-goal", 5, 60), Film("e01-video", 1, 30); self.c = 2.05; self.len = max(self.len, self.c + 1.85)
    def draw(self, u):
        if u < self.c: f = 116 + u * 60; fr = self.frame(self.p, f, mix(put(195, 330, 2.77), put(222, 236, 3.9), (f - 180) / 38))
        else: fr = self.frame(self.v, 97 + (u - self.c) * 30, (862, 540, .88 + .01 * (u - self.c)))
        self.words(fr, [("I CAN'T CODE", YEL)], 1); return fr
    def events(self): return [("kick-hard", (189 - 116) / 60, .8, "the bicycle kick"), ("goal-net", (230 - 116) / 60, .8, "the net"), ("crowd-cheer-stadium", (232 - 116) / 60, .5, "the goal"), ("goal-net", self.c + .85, .4, "the net again")]
    def crowd(self): return [(0, self.len, .1)]


class S2(Shot):
    """July on top, today underneath, the same moment; then today's own goal video of that goal"""
    ids = ["E03"]; before = .1; after = .35; A, B, HH = 392, 952, 448
    def setup(self): self.a, self.b, self.v = Film("july24", 2, 60, JF), Film("e03-today", 5, 60), Film("e03-video", 1, 30); self.vid = self.parts("E03")[2] - .05; self.len = max(self.len, self.vid + 2.0); self.c = 1.42; self.m = [(0, 96), (self.c, 181), (self.c + .01, 104), (self.vid, 104 + (self.vid - self.c) * 27)]
    def label(self, fr, word, col, l1, l2, y): s, t = big(word, col, 92), two(l1, l2, 26); self.lay(fr, s, 60 + s.w / 2, y, 1, 1, word, 44); self.lay(fr, t, 60 + s.w + t.w / 2 - 16, y + 4, 1, 1, "the date", 16)
    def draw(self, u):
        if u >= self.vid: v = u - self.vid; fr = self.frame(self.v, min(263, 199 + v * 30), (840, 540, .88 + .03 * v)); self.label(fr, "TODAY", YEL, NOW, "the game's own goal video", 400); return fr
        f = slow(u, self.m); g = (f - 108) / 50; second = clip01((u - self.c) / .01); fr = self.frame(self.a, f, mix((195, 296, 2.95), (206, 288, 3.5), second * (u - self.c) / 1.6), self.A, self.HH); fr = self.frame(self.b, f + 2, mix((193, 208, 2.95), (230, 182, 3.7), g), self.B, self.HH, fr); self.label(fr, "JULY", WHITE, "24 July 2026", AGAIN, 336); self.label(fr, "TODAY", YEL, NOW, "the game now", 896); return fr
    def events(self): return [("kick-hard", .15, .6, "both kicks"), ("goal-net", (162 - 96) / 60, .7, "the net"), ("kick-hard", self.c + .03, .35, "both kicks again, slow"), ("goal-net", self.vid + 25 / 30, .6, "the net in the goal video"), ("crowd-cheer-stadium", self.vid + 26 / 30, .35, "the goal")]
    def crowd(self): return [(0, self.len, .09)]


class S3(Shot):
    """a yellow circle that stretches into an oval. At real speed, then slow"""
    ids = ["E06b"]; before = .1; after = 1.5
    def setup(self): self.f = Film("july24", 2, 60, JF); self.c = 1.2; self.m = [(0, 100), (self.c, 172), (self.c + .01, 106), (self.len, 158)]
    def draw(self, u): f = slow(u, self.m); fr = self.frame(self.f, f, put(200, 338, 3.4) if u < self.c else mix(put(212, 298, 4.8), put(216, 297, 5.3), (u - self.c) / 4)); self.words(fr, [("THIS WAS", WHITE), ("HIM DIVING", YEL)], u, "24 July 2026, that version, run again"); return fr
    def events(self): return [("kick-hard", .1, .6, "the shot"), ("goal-net", .87, .5, "the net"), ("goal-net", self.len - .3, .4, "the net again")]


class S4(Shot):
    """no grass: stop, ring, the bug report's word, then the same ring on today's"""
    ids = ["E12"]; before = .05; after = 1.5; UP = 102
    def setup(self): self.o, self.n = Film("e12-old", 4, 60), Film("e12-now", 4, 60); self.stop = 1.0; self.cut = self.end("E12") + .15; self.b = self.parts("E12")[2] - .05
    def draw(self, u):
        now = u >= self.cut; dy = -self.UP if now else 0; cam = put(195, 428 + dy, 2.77)
        if now: v = u - self.cut; fr = self.frame(self.n, slow(v, [(0, 118), (.3, 118), (1.35, 181)]), cam); p, col = v / .25, GREEN
        else: v = u - self.stop; cam = mix(put(195, 428, 2.77), put(195, 436, 2.95), v / 4); fr = self.frame(self.o, 118 - max(0, -v) * 34, cam); p, col = v / .35, RED
        if p > 0: x, y = on(cam, 195, 516 + dy); ring(fr, x, y, 400, 118, p, 15, col)
        self.words(fr, [("NOW IT'S", WHITE), ("GRASS", GREEN)] if now else [("BUG REPORT:", WHITE), ("\u201cAN ICE RINK\u201d", RED)] if u > self.b else [("WE FORGOT", WHITE), ("THE GRASS", RED)], u - (self.cut if now else self.b if u > self.b else 0), "December 2026, the game now" if now else "21 September 2026, that version, run again"); return fr
    def events(self): return [("ui-tap", self.stop, .5, "stop"), ("kick-hard", self.cut + .5, .5, "today's shot")]


class S5(Shot):
    """the centre back on top of the scorers"""
    ids = ["E13"]; before = .1; after = .35
    def setup(self): self.f = Film("e13-old", 4, 30); self.p = self.parts("E13")
    def draw(self, u):
        cam = (195, 470, 2.77 + .02 * u); fr = self.frame(self.f, 60 + min(45, u * 60), cam, TOP, 640)
        x, y = on(cam, 348, 505, TOP, 640); ring(fr, x, y, 84, 92, (u - .5) / .3, 14); 
        for i, (a, b, c, X) in enumerate((("he plays", "CENTRE BACK", WHITE, 270), ("the game said", "STRIKER", RED, 790))):
            v = u - (self.p[0] + .7 if i == 0 else self.p[1] + .55); self.lay(fr, text(a, 34, (205, 212, 222), "SemiBold", 0, False), X, 1176, 1, out(v / .12), a); self.lay(fr, text(b, 62, c, "ExtraBold", 0, False), X, 1252, .86 + .14 * pop(v / .2), out(v / .1), b)
            if v > .25: loop(fr, X, 1256, 232 if i == 0 else 172, 42, (v - .25) / .3, 11)
        self.words(fr, [("HE WON THE", WHITE), ("GOLDEN BOOT", YEL)], u, "8 October 2026, that version, run again"); return fr
    def events(self): return [("ui-tap", .5, .5, "24 goals"), ("ui-tap", self.p[0] + .95, .5, "centre back"), ("crowd-groan", self.p[1] + .7, .4, "striker")]


class S6(Shot):
    """a goal from today, and the question"""
    ids = ["E18b"]; before = .1; after = 1.6; plain = True
    def setup(self): self.v = Film("e01-video", 1, 30)
    def draw(self, u):
        fr = self.frame(self.v, min(217, 172 + u * 24), (800, 520, .9 + .04 * u)); self.words(fr, [("WHICH CLUB", WHITE), ("WOULD YOU START AT?", YEL)], u); paste(fr, pill(), W / 2, 1490, 1, out((u - .3) / .2), "c"); return fr
    def events(self): return [("goal-net", 1.2, .5, "the net"), ("crowd-cheer-stadium", 1.25, .35, "the goal")]
    def crowd(self): return [(0, self.len, .1)]


SCENES = [S1, S2, S3, S4, S5, S6]
