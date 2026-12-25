"""v77: how everything looks. Colours, text, boxes, captions, the webcam box and the TEST stamp.

Rules built in, so a card cannot break them by accident:
  - text under 44 px is refused;
  - text that would touch the webcam corner (right of 1350, below 750) is refused;
  - Claude is always orange, ChatGPT always teal green; plates carry dark text (white on them is too weak to read);
  - every frame leaves through finish(), which puts the TEST stamp on anything made with test values or test footage."""
import functools, math, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); VID = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, os.path.join(VID, "_shared"))
from facecam_fx import clamp01, ease_in_out, ease_out_cubic   # our own movement curves  # noqa: E402
cv2.setNumThreads(1)
REPO = os.path.abspath(os.path.join(VID, "..", "..", "..")); FONTS = os.path.join(REPO, ".recordings", "fonts")
MEDIA = os.path.join(REPO, ".recordings", "v77-gpt-vs-claude-fm27")
W, H, FPS = 1920, 1080, 30
INK, PANEL, LINE, DIM, SOFT, WHITE = (14, 15, 18), (30, 32, 37), (74, 77, 84), (128, 131, 138), (190, 193, 199), (255, 255, 255)
AI = {"claude": (0xD9, 0x77, 0x57), "chatgpt": (0x10, 0xA3, 0x7F)}
RES = {"W": (142, 224, 72), "D": (255, 208, 54), "L": (240, 72, 72)}      # season dots only
XB, BD, SB = "Poppins-ExtraBold.ttf", "Poppins-Bold.ttf", "Poppins-SemiBold.ttf"
MIN = 44                                      # nothing smaller than this on the 1920 picture
CAM = (1368, 770, 552, 310)                   # where his webcam sits on the finished picture
NOTEXT = (1350, 750)                          # no text right of and below this corner
CAP_Y, CAP_LINE = 884, 78                     # captions: two lines, 884 to 1040. Cards stay above 866.
BAR_H = 76                                    # the build clock


class DoesNotFit(Exception): pass


# ------------------------------------------------------------------ sprites: pictures made once, put on fast
class Sprite:
    __slots__ = ("pre", "inv", "w", "h", "base", "cap", "adv")
    def __init__(self, im, base=0, cap=0, adv=0):
        a = np.asarray(im.convert("RGBA")); al = a[..., 3:4].astype(np.uint16)
        self.pre = ((a[..., :3] * al + 127) // 255).astype(np.uint8); self.inv = np.repeat(255 - a[..., 3:4], 3, 2)
        self.h, self.w = a.shape[:2]; self.base, self.cap, self.adv = base, cap, adv
    def scaled(self, s):
        o = object.__new__(Sprite); w, h = max(1, round(self.w * s)), max(1, round(self.h * s)); m = cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR
        o.pre, o.inv = cv2.resize(self.pre, (w, h), interpolation=m), cv2.resize(self.inv, (w, h), interpolation=m)
        o.w, o.h, o.base, o.cap, o.adv = w, h, self.base * s, self.cap * s, self.adv * s; return o

@functools.lru_cache(64)
def font(size, name=XB): return ImageFont.truetype(os.path.join(FONTS, name), size)
@functools.lru_cache(4000)
def text_w(s, size, name=XB): return font(size, name).getlength(s)

@functools.lru_cache(700)
def text_sprite(s, size, col=WHITE, name=XB, stroke=0):
    if size < MIN: raise DoesNotFit(f"\"{s}\" is {size} px: nothing under {MIN} px")
    f = font(size, name); p = 6 + stroke; w = math.ceil(f.getlength(s)) + 2 * p; base = p + math.ceil(size * 1.06); h = base + math.ceil(size * .32) + p
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0) if stroke else col + (0,))
    ImageDraw.Draw(im).text((p, base), s, font=f, fill=col + (255,), anchor="ls", stroke_width=stroke, stroke_fill=INK + (255,))
    return Sprite(im, base, size * .698, w - 2 * p)

def shape(w, h, draw, k=4):
    """Draw smooth shapes: draw(d, k) paints on a k-times bigger picture."""
    im = Image.new("RGBA", (w * k, h * k)); draw(ImageDraw.Draw(im), k); return Sprite(im.resize((w, h), Image.LANCZOS))
@functools.lru_cache(64)
def tick(s, col=INK):
    return shape(s, s, lambda d, k: d.line([(s * k * .16, s * k * .54), (s * k * .41, s * k * .78), (s * k * .85, s * k * .24)], fill=col + (255,), width=int(s * k * .155), joint="curve"))
@functools.lru_cache(64)
def cross(s, col=SOFT):
    def f(d, k):
        a, b, w = s * k * .22, s * k * .78, int(s * k * .15); d.line([(a, a), (b, b)], fill=col + (255,), width=w); d.line([(a, b), (b, a)], fill=col + (255,), width=w)
    return shape(s, s, f)
@functools.lru_cache(64)
def dot(s, col): return shape(s, s, lambda d, k: d.ellipse([k, k, (s - 1) * k, (s - 1) * k], fill=col + (255,)))
@functools.lru_cache(64)
def ring(s, col, w=5): return shape(s, s, lambda d, k: d.ellipse([k, k, (s - 1) * k, (s - 1) * k], outline=col + (255,), width=w * k))
@functools.lru_cache(64)
def padlock(s, lift=0, col=WHITE):
    """A padlock s px wide. lift 0 = shut, 100 = open."""
    u = lift / 100; h = int(s * 1.42)
    def f(d, k):
        S = s * k; w = int(S * .115); top = S * (.06 - .0 * u) + S * .12 * (1 - u); x0, x1 = S * .2, S * .8
        d.arc([x0, top, x1, top + (x1 - x0)], 180, 360, fill=col + (255,), width=w)
        d.rectangle([x0, top + S * .3, x0 + w, S * .72], fill=col + (255,))
        d.rectangle([x1 - w, top + S * .3, x1, S * (.72 - .24 * u)], fill=col + (255,))
        d.rounded_rectangle([S * .06, S * .62, S * .94, S * 1.38], S * .09, fill=col + (255,))
        d.ellipse([S * .41, S * .84, S * .59, S * 1.02], fill=INK + (255,)); d.rectangle([S * .465, S * .94, S * .535, S * 1.19], fill=INK + (255,))
    return shape(s, h, f)


# ------------------------------------------------------------------ the canvas
class Canvas:
    """One finished-size frame. Everything is put on through here."""
    nocam = False                                                                       # True only on a card that never has his webcam in it
    def __init__(self, a=None): self.a = np.full((H, W, 3), INK, np.uint8) if a is None else a
    # boxes
    def box(self, x, y, w, h, col, alpha=1.0):
        x0, y0, x1, y1 = max(0, round(x)), max(0, round(y)), min(self.a.shape[1], round(x + w)), min(self.a.shape[0], round(y + h))
        if x1 <= x0 or y1 <= y0 or alpha <= 0: return
        r = self.a[y0:y1, x0:x1]
        if alpha >= 1: r[:] = col
        else: cv2.addWeighted(r, 1 - alpha, np.full_like(r, col), alpha, 0, dst=r)
    def frame(self, x, y, w, h, col, t=5):
        for q in ((x, y, w, t), (x, y + h - t, w, t), (x, y, t, h), (x + w - t, y, t, h)): self.box(*q, col)
    # sprites
    def put(self, s, x, y, alpha=1.0):
        x, y = round(x), round(y); x0, y0, x1, y1 = max(0, x), max(0, y), min(self.a.shape[1], x + s.w), min(self.a.shape[0], y + s.h)
        if x1 <= x0 or y1 <= y0 or alpha <= 0.004: return
        r = self.a[y0:y1, x0:x1]; p, i = s.pre[y0 - y:y1 - y, x0 - x:x1 - x], s.inv[y0 - y:y1 - y, x0 - x:x1 - x]
        if alpha < 1: p = cv2.convertScaleAbs(p, alpha=alpha); i = cv2.convertScaleAbs(i, alpha=alpha, beta=255 * (1 - alpha))
        cv2.add(cv2.multiply(r, i, scale=1 / 255), p, dst=r)
    def image(self, im, x, y):
        x, y = round(x), round(y); h, w = im.shape[:2]; x0, y0, x1, y1 = max(0, x), max(0, y), min(self.a.shape[1], x + w), min(self.a.shape[0], y + h)
        if x1 > x0 and y1 > y0: self.a[y0:y1, x0:x1] = im[y0 - y:y1 - y, x0 - x:x1 - x]
    # text. (x, y): y is the middle of the capital letters. a: l, m or r = which end x is.
    def text(self, s, x, y, size, col=WHITE, name=XB, a="l", alpha=1.0, scale=1.0, stroke=0, fit=None):
        s = str(s); size = self.fit(s, size, name, fit) if fit else size
        sp = text_sprite(s, size, col, name, stroke); w = sp.adv
        x0 = x - (0 if a == "l" else w / 2 if a == "m" else w)
        if x0 + w > NOTEXT[0] and y + sp.cap / 2 > NOTEXT[1] and not self.nocam: raise DoesNotFit(f"\"{s}\" would sit on the webcam corner")
        if x0 < 0 or x0 + w > W + 2: raise DoesNotFit(f"\"{s}\" runs off the picture")
        if scale != 1.0:
            sp = sp.scaled(scale); x0 = x - (0 if a == "l" else sp.adv / 2 if a == "m" else sp.adv)
        self.put(sp, x0 - 6 - stroke, y + sp.cap / 2 - sp.base, alpha); return w
    @staticmethod
    def fit(s, size, name, width):
        while text_w(s, size, name) > width:
            size -= 2
            if size < MIN: raise DoesNotFit(f"\"{s}\" is too long for its box ({width} px at {MIN} px): shorten it")
        return size
    def digits(self, s, x, y, size, col=WHITE, name=XB, a="l", alpha=1.0):
        """Numbers that do not jiggle: every figure gets the same width."""
        dw = max(text_w(c, size, name) for c in "0123456789"); ws = [dw if c.isdigit() else text_w(c, size, name) for c in s]
        x0 = x - (0 if a == "l" else sum(ws) / 2 if a == "m" else sum(ws))
        for c, w in zip(s, ws):
            self.text(c, x0 + w / 2, y, size, col, name, "m", alpha); x0 += w
    def label(self, s, x, y, size, bg=WHITE, fg=INK, a="l", pad=None, h=None, w=None, scale=1.0, alpha=1.0, fit=None, name=XB):
        """Our label: a solid box with ExtraBold on it. y = top of the box. Returns (x, y, w, h)."""
        size = self.fit(s, size, name, fit or w - 28) if fit or w else size; pad = round(size * .36) if pad is None else pad
        bw = w or round(text_w(s, size, name)) + 2 * pad; bh = h or round(size * 1.34)
        x = x - (0 if a == "l" else bw / 2 if a == "m" else bw)
        if scale == 1.0 and alpha == 1.0: self.box(x, y, bw, bh, bg); self.text(s, x + bw / 2, y + bh / 2, size, fg, name, "m"); return x, y, bw, bh
        cx, cy = x + bw / 2, y + bh / 2; self.box(cx - bw * scale / 2, cy - bh * scale / 2, bw * scale, bh * scale, bg, alpha)
        if x + bw > NOTEXT[0] and y + bh > NOTEXT[1]: raise DoesNotFit(f"\"{s}\" would sit on the webcam corner")
        self.text(s, cx, cy, size, fg, name, "m", alpha, scale); return x, y, bw, bh
    def gap(self, x, y, w, h, name=""):
        """A blank nobody has filled in: stripes, a question mark and which blank it is. Never a guess."""
        self.image(_stripes(max(1, round(w)), max(1, round(h))), x, y); self.frame(x, y, w, h, WHITE, 4); big = min(h * .7, 200)
        if big >= MIN and not (x + w > NOTEXT[0] and y + h > NOTEXT[1]):
            s = f"? {name}".strip(); size = int(min(big, 60))
            while size > MIN and text_w(s, size) > w - 20: size -= 2
            if text_w(s, size) > w - 20: s, size = "?", int(min(big, 90))
            if text_w(s, size) <= w: self.label(s, x + w / 2, y + h / 2 - size * .67, size, INK, WHITE, "m", pad=8)

@functools.lru_cache(64)
def _stripes(w, h):
    y, x = np.mgrid[0:h, 0:w]; m = ((x + y) // 22 % 2).astype(bool); a = np.empty((h, w, 3), np.uint8); a[:] = (70, 72, 78); a[m] = (108, 111, 118); return a


# ------------------------------------------------------------------ movement
def slam(t, at, frm=1.7, d=.17):
    """Size of something that slams in at `at`: 0 before, big, then settled at 1 with a tiny kick back."""
    u = t - at
    if u < 0: return 0.0
    if u < d: return frm + (0.95 - frm) * ease_out_cubic(u / d)
    return .95 + .05 * clamp01((u - d) / .07)
def ramp(t, at, d=.3): return ease_out_cubic((t - at) / d) if t > at else 0.0
def smooth(t, at, d): return ease_in_out((t - at) / d) if t > at else 0.0
def mix(a, b, u): return tuple(round(x + (y - x) * u) for x, y in zip(a, b))


# ------------------------------------------------------------------ moving backgrounds and the webcam
def fill(im, w=W, h=H):
    """Scale and crop a picture so it fills w x h."""
    H0, W0 = im.shape[:2]
    if (W0, H0) == (w, h): return im
    s = max(w / W0, h / H0); cw, ch = min(W0, round(w / s)), min(H0, round(h / s)); x, y = (W0 - cw) // 2, (H0 - ch) // 2
    return cv2.resize(im[y:y + ch, x:x + cw], (w, h), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR)
def crop(im, r, w, h):
    """Part r = (x, y, w, h) of a picture, scaled to w x h."""
    x, y, cw, ch = (round(v) for v in r); q = im[y:y + ch, x:x + cw]
    return cv2.resize(q, (w, h), interpolation=cv2.INTER_AREA if w < cw else cv2.INTER_CUBIC)
def backdrop(im, light=.25, colour=.25):
    """The same footage, out of focus, dark and nearly grey: movement behind a card that never fights the words."""
    s = cv2.GaussianBlur(cv2.resize(im, (240, 135), interpolation=cv2.INTER_AREA), (0, 0), 5); g = cv2.cvtColor(cv2.cvtColor(s, cv2.COLOR_RGB2GRAY), cv2.COLOR_GRAY2RGB)
    return cv2.resize(cv2.convertScaleAbs(cv2.addWeighted(s, colour, g, 1 - colour, 0), alpha=light, beta=6), (W, H), interpolation=cv2.INTER_LINEAR)
def webcam(c, im):
    """His camera, bottom right, with a dark edge. im: any picture of him; it is cropped to fit."""
    x, y, w, h = CAM; c.box(x - 6, y - 6, w + 6, h + 6, INK); c.image(fill(im, w, h), x, y)


# ------------------------------------------------------------------ captions
def _names(words):
    """Which words are an AI's name: 'Claude', 'Claude's', 'ChatGPT', 'GPT'."""
    out = []
    for w in words:
        k = "".join(ch for ch in w.lower() if ch.isalpha()); out.append("claude" if k in ("claude", "claudes") else "chatgpt" if k in ("chatgpt", "chatgpts", "gpt") else None)
    return out
def caption_chunks(words, size=62, max_w=1000, hold=.35):
    """words = [[text, start, end, who?], ...] on the cut's clock -> chunks of one or two lines, never more than two. A new voice starts a new one."""
    who = lambda w: w[3] if len(w) > 3 else None
    space = text_w(" ", size); out = []; cur = None
    def width(ln): return sum(text_w(w[0], size) for w in ln) + space * (len(ln) - 1) + 44
    for i, w in enumerate(words):
        prev = words[i - 1] if i else None; brk = cur is None or who(w) != who(prev) or w[1] - prev[2] > .6 or (prev[0][-1:] in ".?!" and w[1] - prev[2] > .12) or w[1] - cur["t0"] > 3.4
        if not brk:
            L = cur["lines"]
            if width(L[-1] + [w]) <= max_w: L[-1].append(w); continue
            if len(L) == 1 and prev[0][-1:] not in ".?!": L.append([w]); continue
        cur = dict(t0=w[1], lines=[[w]]); out.append(cur)
    for a, b in zip(out, out[1:]):                                                       # no last word of a sentence alone in a caption of its own
        z = a["lines"][-1]
        if sum(len(l) for l in b["lines"]) == 1 and sum(len(l) for l in a["lines"]) > 4 and z[-1][0][-1:] not in ".?!" and b["t0"] - z[-1][2] < .4 and who(z[-1]) == who(b["lines"][0][0]):
            m = min(2, len(z)); b["lines"][0][:0] = z[-m:]; del z[-m:]; b["t0"] = b["lines"][0][0][1]; a["lines"] = [l for l in a["lines"] if l]
    for a, b in zip(out, out[1:] + [None]):
        end = a["lines"][-1][-1][2] + hold; a["t1"] = min(end, b["t0"]) if b else end
        if len(a["lines"]) == 2 and len(a["lines"][1]) == 1 and len(a["lines"][0]) > 2:      # no word left alone on line two
            while width([a["lines"][0][-1]] + a["lines"][1]) < width(a["lines"][0][:-1]) * .8: a["lines"][1].insert(0, a["lines"][0].pop())
    return out
def draw_caption(c, chunk, t, cx=960, size=62, top=CAP_Y, ahead=True):
    """ahead=False: only the words he has said so far. For the cards that hold a number back: the caption must not give it away first."""
    space = text_w(" ", size); y = top if len(chunk["lines"]) == 2 else top + CAP_LINE
    for ln in chunk["lines"]:
        ws = [text_w(w[0], size) for w in ln]; bw = sum(ws) + space * (len(ln) - 1) + 44; x = cx - bw / 2; k = len(ln) if ahead else sum(w[1] <= t for w in ln)
        if not k: break
        c.box(x, y, sum(ws[:k]) + space * (k - 1) + 44, CAP_LINE, WHITE); x += 22; names = _names([w[0] for w in ln])
        for w, tw, ai in list(zip(ln, ws, names))[:k]:
            on = w[1] <= t < w[2] + .04; col = AI[ai] if ai else INK
            if on: c.box(x - 9, y + 5, tw + 18, CAP_LINE - 10, col); col = INK if ai else WHITE
            sp = text_sprite(w[0], size, col); c.put(sp, x - 6, y + CAP_LINE / 2 + sp.cap / 2 - sp.base); x += tw + space
        y += CAP_LINE


# ------------------------------------------------------------------ the last step for every frame
@functools.lru_cache(1)
def _test_strip():
    im = Image.new("RGB", (26 * 2, H * 2), WHITE); d = ImageDraw.Draw(im)
    for y in range(-60, H * 2 + 60, 60): d.polygon([(0, y + 52), (52, y), (52, y + 30), (0, y + 82)], fill=INK)
    return np.asarray(im.resize((26, H), Image.LANCZOS))
def finish(c, test):
    """Every frame of every video leaves through here. test = made from test values or test footage."""
    if test:
        b = c.a.shape[0]; [c.image(_test_strip(), 0, y) for y in range(0, b, H)]; c.box(0, b - 68, 196, 68, WHITE); sp = text_sprite("TEST", 52, INK); c.put(sp, 26, b - 34 + sp.cap / 2 - sp.base)
    return c.a
