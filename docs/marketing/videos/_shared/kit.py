"""Shared by the video templates (_template-every-game, _template-race). Harry, 6 Dec 2026:
- "our sound is a bit too piano/musical sounding, there's sounds more like a drum/snare that fits into a beat"
- "something pop up around 15 seconds in that says, like our content, follow to see more :)"
- "at like 40 seconds - looking for a growing football community - join our discord"
Drums are made in numpy (real instruments, RUL-KIB-010): kick, snare, clap, closed hi-hat, crash."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SR = 44100
_rng = np.random.default_rng(7)

def _t(d): return np.arange(int(d * SR)) / SR
def _hp(x, k=2):
    for _ in range(k): x = np.diff(x, prepend=0.0)
    return x
def _norm(x): return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)

def kick(pitch=1.0):
    t = _t(0.45); f = (45 + 110 * np.exp(-t / 0.035)) * pitch
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.22)
    x[:80] += _rng.standard_normal(80) * 0.25 * np.linspace(1, 0, 80)
    return _norm(x)

def snare(pitch=1.0):
    t = _t(0.32)
    body = np.sin(2 * np.pi * 185 * pitch * t) * np.exp(-t / 0.06) * 0.55
    noise = _hp(_rng.standard_normal(len(t)), 1) * np.exp(-t / 0.11) * 0.6
    return _norm(body + noise)

def clap():
    t = _t(0.3); n = _hp(_rng.standard_normal(len(t)), 1); env = np.zeros(len(t))
    for k, off in enumerate((0.0, 0.011, 0.022)):
        i = int(off * SR); env[i:] = np.maximum(env[i:], np.exp(-(t[: len(t) - i]) / (0.012 if k < 2 else 0.09)))
    return _norm(n * env)

def hat(open_=False):
    t = _t(0.25 if open_ else 0.06)
    return _norm(_hp(_rng.standard_normal(len(t)), 3) * np.exp(-t / (0.08 if open_ else 0.018)))

def crash():
    t = _t(1.6)
    return _norm(_hp(_rng.standard_normal(len(t)), 2) * np.exp(-t / 0.55) * np.minimum(1, t / 0.002))

def room(x, wet=1.0):
    """A small room: four short echoes so the hits sit together."""
    dry = x.copy()
    for d, g in ((0.029, 0.18), (0.047, 0.13), (0.073, 0.09), (0.113, 0.06)):
        k = int(d * SR); x[k:] += dry[:-k] * g * wet
    return x

# ------------------------------------------------------------------ pop-up cards
def _font(path, s): return ImageFont.truetype(path, s)
LG_PATH = None
def follow_card(lg_path):
    w0, h0 = 860, 400
    card = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 1], radius=48, fill=(236, 192, 74, 255), outline=(14, 44, 28, 255), width=8)
    def ct(y, t, s, col=(14, 44, 28)):
        f = _font(lg_path, s); tw = d.textlength(t, font=f); d.text(((w0 - tw) / 2, y), t, font=f, fill=col)
    ct(60, "LIKE OUR CONTENT?", 74)
    ct(170, "FOLLOW TO SEE MORE :)", 62)
    f = _font(lg_path, 44); t = "+ FOLLOW"; tw = d.textlength(t, font=f)
    d.rounded_rectangle([(w0 - tw) / 2 - 36, 268, (w0 + tw) / 2 + 36, 344], radius=22, fill=(14, 44, 28, 255))
    d.text(((w0 - tw) / 2, 280), t, font=f, fill=(244, 236, 214))
    return card

def discord_card(lg_path):
    w0, h0 = 880, 560
    card = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 1], radius=52, fill=(88, 101, 242, 255), outline=(255, 255, 255, 255), width=8)
    def ct(y, t, s, col=(255, 255, 255), sw=4):
        f = _font(lg_path, s); tw = d.textlength(t, font=f); d.text(((w0 - tw) / 2, y), t, font=f, fill=col, stroke_width=sw, stroke_fill=(30, 33, 90))
    ct(50, "LOOKING FOR A GROWING", 54, (255, 226, 0)); ct(118, "FOOTBALL COMMUNITY?", 54, (255, 226, 0))
    ct(210, "JOIN OUR DISCORD", 84)
    f = _font(lg_path, 50); t = "LINK IN BIO"; tw = d.textlength(t, font=f)
    d.rounded_rectangle([(w0 - tw) / 2 - 40, 360, (w0 + tw) / 2 + 40, 446], radius=24, fill=(255, 226, 0, 255))
    d.text(((w0 - tw) / 2, 372), t, font=f, fill=(30, 33, 90))
    return card

def popup_scale(T, t_in, hold):
    """0 when hidden; pops in with a small overshoot, holds, shrinks out."""
    u = T - t_in
    if u < 0 or u > hold + 0.25: return 0.0
    if u < 0.27: v = u / 0.27; return 0.55 + 0.6 * v / 0.75 if v < 0.75 else 1.0 + 0.1 * (1 - (v - 0.75) / 0.25)
    if u > hold: return max(0.0, 1.0 - (u - hold) / 0.25)
    return 1.0

def paste_popup(im, card, s, cy):
    if s <= 0.01: return
    pc = card.resize((max(1, int(card.width * s)), max(1, int(card.height * s))), Image.LANCZOS)
    im.paste(pc, (int(im.width / 2 - pc.width / 2), int(cy - pc.height / 2)), pc)

POP_FOLLOW = 15.0; POP_HOLD = 2.8
def pop_discord_time(total): return 40.0 if total >= 46 else max(POP_FOLLOW + 5, total * 0.72)

# ------------------------------------------------------------------ the small follow prompt (Harry 6 Dec, 2nd note)
# "the like our content was slightly too big and for slightly too long, maybe have it go by in a blank slot
#  a few times with a different noise and have the follow element pop up"
# So: no big card. A small tile rides past in an empty slot 3 times; as it passes, a "+ FOLLOW" button pops.
def cowbell():
    """The follow noise: a cowbell (a real instrument, RUL-KIB-010), so it never sounds like a result."""
    t = _t(0.5)
    x = np.sign(np.sin(2 * np.pi * 562 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 845 * t)) * 0.5
    x = _hp(x, 1) * 0.15 + x * 0.25
    return _norm(x * (np.exp(-t / 0.035) * 0.6 + np.exp(-t / 0.18) * 0.4))

def follow_times(total, discord):
    """Three passes, spread out, never within 3 s of the Discord pop-up."""
    out = []
    for f in (0.22, 0.44, 0.64):
        t = max(6.0, total * f)
        if abs(t - discord) < 3.0: t = discord - 3.5
        out.append(round(t, 2))
    return out

def follow_tile(lg_path, w0=340, h0=110):
    tile = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(tile)
    # Harry 6 Dec: not yellow; a dark tile like the results, bright white text with a clear outline
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 1], radius=20, fill=(16, 48, 31, 245), outline=(255, 59, 92, 255), width=4)
    for y, t, s in ((12, "LIKE OUR CONTENT?", 32), (58, "FOLLOW FOR MORE :)", 32)):
        f = _font(lg_path, s); tw = d.textlength(t, font=f)
        d.text(((w0 - tw) / 2, y), t, font=f, fill=(255, 255, 255), stroke_width=3, stroke_fill=(8, 20, 14))
    return tile

def follow_button(lg_path):
    f = _font(lg_path, 40); t = "+ FOLLOW"
    tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f)); w0, h0 = tw + 70, 78
    b = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(b)
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 1], radius=39, fill=(255, 59, 92, 255), outline=(255, 255, 255, 255), width=5)
    d.text(((w0 - tw) / 2, 16), t, font=f, fill=(255, 255, 255))
    return b

def button_scale(T, t_in, hold=0.9):
    """The button pops (0 -> 1.2 -> 1), holds under a second, then shrinks away."""
    u = T - t_in
    if u < 0 or u > hold + 0.18: return 0.0
    if u < 0.12: return 1.2 * u / 0.12
    if u < 0.22: return 1.2 - 0.2 * (u - 0.12) / 0.1
    if u > hold: return max(0.0, 1.0 - (u - hold) / 0.18)
    return 1.0

def paste_at(im, lay, s, cx, cy):
    if s <= 0.01: return
    pc = lay.resize((max(1, int(lay.width * s)), max(1, int(lay.height * s))), Image.LANCZOS)
    im.paste(pc, (int(cx - pc.width / 2), int(cy - pc.height / 2)), pc)
