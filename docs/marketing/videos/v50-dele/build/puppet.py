"""Photo cut-out puppets (Harry, 11 Dec 2026: "real animation/motion graphics alongside the 3d").
After Effects style: a real photo cut-out is split into a head and a body, each with a pivot
(head at the neck, body at the feet). The head bobs (scale + a small turn), the body squashes
and stretches on the same beat, and the whole person can hop, flip, lean, slump and slide.

    P = Puppet('dele_clap', head=(0.36, 0.80, 0.36), h=560)
    P.draw(im, x, y_feet, **pose)          # pose from the move helpers below, merged with merge()

head=(x0, x1, neck): the head box as fractions of the trimmed cut-out (left, right, neck line).
head=None keeps the cut-out in one piece (a group photo, or a small head on a jumping body).
The cut-outs live in .recordings/v50-dele/src/ and never go in git."""
import os, math
from PIL import Image, ImageDraw, ImageFilter
REC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../../.recordings'))
SRC = f'{REC}/v50-dele/src'

# ---------------------------------------------------------------- easing
def clamp(x): return 0.0 if x < 0 else 1.0 if x > 1 else x
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)
def eout(x): x = clamp(x); return 1 - (1 - x) ** 3
def back_out(x, s=1.7): x = clamp(x) - 1; return 1 + x * x * ((s + 1) * x + s)
def pulse(ph):
    """The reference's 'cyclic 0.25 0 0.15 0 0' beat: a big kick, a smaller one, then rest."""
    ph %= 1.0
    if ph < 0.25: return math.sin(math.pi * ph / 0.25)
    if ph < 0.45: return 0.6 * math.sin(math.pi * (ph - 0.25) / 0.2)
    return 0.0

class Puppet:
    def __init__(self, name, head=None, h=560, src=SRC):
        im = Image.open(f'{src}/{name}.png').convert('RGBA'); im = im.crop(im.split()[-1].getbbox())
        a = im.split()[-1].point(lambda v: 0 if v < 24 else v)         # drop the faint halo round the cut
        im.putalpha(a); self.h = h; self.w = int(im.width * h / im.height)
        im = im.resize((self.w, h), Image.LANCZOS); self.full = im; self.head = None
        if head:
            x0, x1, ny = int(head[0] * self.w), int(head[1] * self.w), int(head[2] * h); ov = max(6, h // 60)
            hd = im.crop((x0, 0, x1, ny + ov)); m = Image.new('L', hd.size, 255); d = ImageDraw.Draw(m)
            for i in range(ov): d.line((0, ny + i, hd.width, ny + i), fill=int(255 * (1 - i / ov)))   # soft lower edge
            hd.putalpha(Image.composite(hd.split()[-1], Image.new('L', hd.size, 0), m))
            body = im.copy(); hole = Image.new('L', im.size, 255); ImageDraw.Draw(hole).rectangle((x0, 0, x1, ny), fill=0)
            body.putalpha(Image.composite(body.split()[-1], Image.new('L', im.size, 0), hole))
            self.body, self.head, self.hx, self.ny = body, hd, x0, ny
        S = int(2.4 * max(h, self.w)); self.S = S
        sh = Image.new('L', (int(self.w * 1.1), max(12, h // 14)), 0); ImageDraw.Draw(sh).ellipse((0, 0, sh.width - 1, sh.height - 1), fill=120)
        self.shadow = sh.filter(ImageFilter.GaussianBlur(max(4, h // 60)))

    def draw(self, im, x, y, sy=1.0, head_s=1.0, head_r=0.0, head_dy=0.0, lean=0.0, flip=0.0, lift=0.0, alpha=1.0, mirror=False, **_):
        """x, y: where the feet stand. sy: body squash (<1) or stretch (>1), width keeps the volume.
        head_s/head_r/head_dy: head scale, turn (deg) and drop (px) round the neck. lean: turn round the
        feet (deg). flip: a turn round the middle (deg). lift: height off the ground (px)."""
        if alpha <= 0.01: return
        if self.head is None: L = self.full.copy()
        else:
            L = self.body.copy(); hd = self.head
            if abs(head_s - 1) > 1e-3: hd = hd.resize((max(1, int(hd.width * head_s)), max(1, int(hd.height * head_s))), Image.BILINEAR)
            if abs(head_r) > 0.05: hd = hd.rotate(head_r, resample=Image.BICUBIC, expand=True, center=(hd.width / 2, self.ny * head_s))
            px = self.hx + self.head.width / 2; ny = self.ny * head_s
            if abs(head_r) > 0.05:   # rotate(expand) moved the pivot; put it back under the neck
                L2 = Image.new('RGBA', (L.width, L.height + 200), (0, 0, 0, 0)); L2.alpha_composite(L, (0, 200)); L = L2
                L.alpha_composite(hd, (int(px - hd.width / 2), int(200 + self.ny + head_dy - (hd.height / 2 + (ny - (self.head.height * head_s) / 2)))))
                L = L.crop((0, 200, L.width, L.height))
            else:
                L.alpha_composite(hd, (int(px - hd.width / 2), int(self.ny + head_dy - ny)))
        if mirror: L = L.transpose(Image.FLIP_LEFT_RIGHT)
        sx = 1.0 / math.sqrt(sy) if sy > 0 else 1.0
        if abs(sy - 1) > 1e-3: L = L.resize((max(1, int(L.width * sx)), max(1, int(L.height * sy))), Image.BILINEAR)
        if alpha < 0.999: L.putalpha(L.split()[-1].point(lambda v: int(v * alpha)))
        g = max(0.25, 1 - lift / (self.h * 1.2))                        # the shadow shrinks as he leaves the ground
        sh = self.shadow.resize((max(1, int(self.shadow.width * g * sx)), self.shadow.height), Image.BILINEAR)
        im.paste((0, 0, 0), (int(x - sh.width / 2), int(y - sh.height / 2)), sh.point(lambda v: int(v * g * alpha)))
        if abs(lean) < 0.05 and abs(flip) < 0.05:
            im.alpha_composite(L, (int(x - L.width / 2), int(y - lift - L.height))); return
        S = self.S; C = Image.new('RGBA', (S, S), (0, 0, 0, 0)); fx, fy = S / 2, S / 2 + L.height / 2   # feet in the canvas
        C.alpha_composite(L, (int(fx - L.width / 2), int(fy - L.height)))
        if abs(lean) >= 0.05: C = C.rotate(lean, resample=Image.BICUBIC, center=(fx, fy))
        if abs(flip) >= 0.05: C = C.rotate(flip, resample=Image.BICUBIC, center=(S / 2, S / 2))
        im.alpha_composite(C, (int(x - fx), int(y - lift - fy)))

# ---------------------------------------------------------------- moves: each returns a dict of pose values
def merge(*ps):
    out = dict(dx=0.0, sy=1.0, head_s=1.0, head_r=0.0, head_dy=0.0, lean=0.0, flip=0.0, lift=0.0, alpha=1.0)
    for p in ps:
        for k, v in p.items():
            if k in ('sy', 'head_s', 'alpha'): out[k] *= v
            else: out[k] += v
    return out
def bob(t, beat=0.55, head=0.12, turn=5.0, body=0.05, on=1.0):
    """The idle bounce: head kicks up 100-112% and turns 0-5 deg, the body stretches on the same beat."""
    c = pulse(t / beat) * on; cb = pulse(t / beat - 0.05) * on
    return dict(head_s=1 + head * c, head_r=turn * c, sy=1 + body * cb)
def hop_in(t, t0, dist, dur=0.5, height=90):
    """Hop in from dist px to the side (negative = from the left), land with a squash."""
    k = (t - t0) / dur
    if k <= 0: return dict(dx=dist, alpha=0.0)
    if k < 1: return dict(dx=dist * (1 - ease(k)), lift=height * math.sin(math.pi * k), sy=1 + 0.08 * math.sin(math.pi * k), lean=-6 * math.copysign(1, dist) * math.sin(math.pi * k))
    q = (t - t0 - dur) / 0.25
    return dict(sy=1 - 0.12 * math.sin(math.pi * clamp(q))) if q < 1 else {}
def slide_out(t, t0, dist, dur=0.4):
    k = (t - t0) / dur
    if k <= 0: return {}
    return dict(dx=dist * ease(k) ** 1.6, lean=8 * math.copysign(1, dist) * math.sin(math.pi * clamp(k)), alpha=1 - clamp((k - 0.8) / 0.2))
def jump_flip(t, t0, height=260, air=0.6):
    """Crouch, jump, a full flip in the air, land with a squash."""
    c = 0.14; k = t - t0
    if k <= 0: return {}
    if k < c: return dict(sy=1 - 0.16 * ease(k / c))
    k -= c
    if k < air:
        q = k / air; return dict(lift=height * 4 * q * (1 - q), flip=-360 * ease(q), sy=1 + 0.10 * math.sin(math.pi * q))
    q = (k - air) / 0.3
    return dict(sy=1 - 0.18 * math.sin(math.pi * clamp(q))) if q < 1 else {}
def hop(t, t0, height=60, dur=0.35):
    k = (t - t0) / dur
    if k <= 0 or k >= 1.6: return {}
    if k < 1: return dict(lift=height * math.sin(math.pi * k), sy=1 + 0.07 * math.sin(math.pi * k))
    return dict(sy=1 - 0.1 * math.sin(math.pi * (k - 1) / 0.6))
def slump(t, t0, dur=1.4):
    """The sad one: shoulders drop, the head hangs and turns down, a slow lean."""
    k = ease((t - t0) / dur)
    return dict(sy=1 - 0.08 * k, head_r=-17 * k, head_dy=18 * k, lean=4 * k)
