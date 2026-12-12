"""New transitions for the Dele long (Harry, v7 notes: "the transitions are good (like the salt/cunha one - get creative
with new ones)"). Each is used ONCE, is motivated by what is on screen, and lasts about 0.5 s. p goes 0 -> 1; A is the
outgoing frame, B the incoming one (both RGBA, 1920x1080)."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1920, 1080
WHITE, NAVY, DARK, YEL = (255, 255, 255), (19, 34, 74), (14, 16, 22), (255, 214, 40)
def ss(a, b, x):
    x = min(1.0, max(0.0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def eio(x):
    x = min(1.0, max(0.0, x)); return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2
_YY, _XX = np.mgrid[0:H, 0:W].astype(np.float32)

def iris(A, B, p, c0=(520, 330), c1=(W / 2, H / 2)):
    """Cartoon iris: closes on Dele's face, opens on the next shot."""
    out = Image.new('RGBA', (W, H), DARK + (255,)); R = math.hypot(W, H)
    if p < 0.5:
        r = R * (1 - eio(p / 0.5)) + 8; src, (cx, cy) = A, c0
    else:
        r = R * eio((p - 0.5) / 0.5) + 8; src, (cx, cy) = B, c1
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255); out.paste(src, (0, 0), m)
    ImageDraw.Draw(out).ellipse([cx - r, cy - r, cx + r, cy + r], outline=WHITE, width=10); return out

def tear(A, B, p):
    """The page rips: a jagged white paper edge runs across, A is pulled away to the left."""
    q = eio(p); x = W * 1.15 - q * (W * 1.3)
    rng = np.random.RandomState(7); jag = np.cumsum(rng.uniform(-14, 14, H // 12 + 2)); jag -= jag.mean()
    edge = np.interp(_YY[:, 0], np.arange(len(jag)) * 12, jag)
    m = ((_XX - (x + edge[:, None])) > 0).astype(np.uint8) * 255
    out = A.copy(); out = out.rotate(-3 * q, center=(0, H), resample=Image.BILINEAR, fillcolor=DARK + (255,))
    out.paste(B, (0, 0), Image.fromarray(m))
    band = ((np.abs(_XX - (x + edge[:, None] - 10)) < 10)).astype(np.uint8) * 255
    out.paste(Image.new('RGBA', (W, H), (248, 246, 238, 255)), (0, 0), Image.fromarray(band).filter(ImageFilter.GaussianBlur(1.2)))
    return out

def chalk(A, B, p):
    """Tactics board: a thick chalk stroke sweeps diagonally and leaves the next shot behind it."""
    q = eio(p); edge = -700 + q * (W + 1400)
    d = (_XX + 0.45 * (_YY - H / 2)) - edge
    rng = np.random.RandomState(3); grain = rng.uniform(0, 1, (H // 4 + 1, W // 4 + 1)).repeat(4, 0).repeat(4, 1)[:H, :W]
    m = (d < 0).astype(np.uint8) * 255; out = A.copy(); out.paste(B, (0, 0), Image.fromarray(m))
    stroke = ((d > -10) & (d < 150) & (grain > 0.18 + 0.5 * np.clip(d / 150, 0, 1))).astype(np.uint8) * 230
    out.paste(Image.new('RGBA', (W, H), (240, 242, 236, 255)), (0, 0), Image.fromarray(stroke)); return out

def flap(A, B, p, cols=8, rows=4):
    """Split-flap scoreboard: tiles flip over one by one, top-left to bottom-right."""
    out = Image.new('RGBA', (W, H), DARK + (255,)); tw, th = W // cols, H // rows
    for r in range(rows):
        for c in range(cols):
            q = ss(0, 1, (p - (c + r) * 0.045) / 0.5); x0, y0 = c * tw, r * th
            src, s = (A, 1 - 2 * q) if q < 0.5 else (B, 2 * q - 1)
            tile = src.crop((x0, y0, x0 + tw, y0 + th)); hh = max(1, int(th * s))
            out.paste(tile.resize((tw, hh), Image.BILINEAR), (x0, y0 + (th - hh) // 2))
            ImageDraw.Draw(out).rectangle([x0, y0, x0 + tw - 1, y0 + th - 1], outline=(0, 0, 0, 255), width=3)
    return out

def shutter(A, B, p):
    """Camera: the shutter blinks shut with a flash and opens on the photos."""
    k = 1 - abs(2 * p - 1); k = ss(0, 1, k * 1.25)
    src = A if p < 0.5 else B; out = src.copy(); h = int(H / 2 * k)
    d = ImageDraw.Draw(out); d.rectangle([0, 0, W, h], fill=(0, 0, 0, 255)); d.rectangle([0, H - h, W, H], fill=(0, 0, 0, 255))
    if 0.5 <= p < 0.75:
        a = int(230 * (1 - (p - 0.5) / 0.25)); out.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, a)))
    return out

def stripes(A, B, p, n=9):
    """Spurs stripes: navy and white diagonal bands sweep in, then pull away on the next shot."""
    out = (A if p < 0.5 else B).copy(); d = ImageDraw.Draw(out); bw = (W + H) / n
    for i in range(n):
        q = ss(0, 1, (p - i * 0.03) / 0.62); cover = 1 - abs(2 * q - 1)
        if cover <= 0: continue
        x = -H + i * bw; L = bw * 1.02 * cover; xs = x if q < 0.5 else x + bw - L
        col = NAVY if i % 2 == 0 else WHITE
        d.polygon([(xs, 0), (xs + L, 0), (xs + L + H, H), (xs + H, H)], fill=col + (255,))
    return out

def spot(A, B, p, c1=(1390, 520)):
    """Lights out, then one spotlight opens on the silhouette."""
    if p < 0.45: return Image.blend(A.convert('RGB'), Image.new('RGB', (W, H)), ss(0, 1, p / 0.45)).convert('RGBA')
    q = eio((p - 0.45) / 0.55); r = 60 + q * math.hypot(W, H)
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).ellipse([c1[0] - r, c1[1] - r * 1.2, c1[0] + r, c1[1] + r * 1.2], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(40)); out = Image.new('RGBA', (W, H), (0, 0, 0, 255)); out.paste(B, (0, 0), m); return out

def feed(A, B, p):
    """Scrolling the comments: A is flicked up and away, B arrives from below with a little overshoot."""
    q = eio(p); y = int(-H * q); out = Image.new('RGBA', (W, H), DARK + (255,))
    s = 1 - 0.06 * math.sin(math.pi * q)
    a2 = A.resize((int(W * s), int(H * s)), Image.BILINEAR); b2 = B.resize((int(W * s), int(H * s)), Image.BILINEAR)
    ox = (W - a2.width) // 2
    out.alpha_composite(a2, (ox, y + (H - a2.height) // 2)); out.alpha_composite(b2, (ox, y + H + (H - b2.height) // 2))
    return out

KINDS = {'iris': iris, 'tear': tear, 'chalk': chalk, 'flap': flap, 'shutter': shutter, 'stripes': stripes, 'spot': spot, 'feed': feed}
