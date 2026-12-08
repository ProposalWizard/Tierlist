"""The social header on the goal-frame art (Harry, 8 Dec 2026: "the header could be better ... using the goal frame still").
The old banner's board texture and net, its old wordmark painted out, the locked logo D wordmark set in its place.
    python3 banner_goal.py  ->  .recordings/brand-kit/header-goal-*.jpg"""
import sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
import kit2
kit2.WORD_GOLD = False
OUT = "/home/user/Tierlist/.recordings/brand-kit/"
src = Image.open("/home/user/Tierlist/docs/marketing/brand/knowitball-youtube-banner.jpg").convert("RGBA")
W, H = src.size
# paint out the old wordmark: the planks run up and down, so the same columns from higher up continue them
x0, x1, y0, y1 = 768, 2110, 500, 975
patch = src.crop((x0, y0 - 420, x1, y1 - 420))
mask = Image.new("L", patch.size, 0); mask.paste(255, (10, 24, patch.width - 24, patch.height - 24)); mask = mask.filter(ImageFilter.GaussianBlur(6))
clean = src.copy(); clean.paste(patch, (x0, y0), mask)

def word_only(size):
    """Just the KNOWITBALL wordmark: brand_big with a 2 px icon, then the dot is trimmed off by the empty gap after it."""
    c = Image.new("RGBA", (size * 9, int(size * 3)))
    kit2.brand_big(c, cx=c.width // 2, y=int(size * 1.2), icon=2, size=size)
    c = c.crop(c.getbbox()); col = np.array(c)[..., 3].max(0) > 8
    gap = next(i for i in range(len(col)) if not col[i]); start = next(i for i in range(gap, len(col)) if col[i])
    c = c.crop((start, 0, c.width, c.height)); return c.crop(c.getbbox())

def lockup(size):
    c = Image.new("RGBA", (size * 9, int(size * 2.4))); kit2.brand_big(c, cx=c.width // 2, y=int(size * 0.3), icon=int(size * 1.8), size=size)
    return c.crop(c.getbbox())

def put(base, mark, cx, cy, w):
    m = mark.resize((w, int(mark.height * w / mark.width)), Image.LANCZOS); b = base.copy()
    b.alpha_composite(m, (int(cx - m.width / 2), int(cy - m.height / 2))); return b

# YouTube 2560x1440: the text-safe strip is the middle 1546x423 (x 507-2053, y 508-931). Keep the word inside it.
yt = put(clean, word_only(260), 1430, 720, 1180)
yt.convert("RGB").save(OUT + "header-goal-youtube-2560x1440.jpg", quality=95)
# X / Twitter 1500x500: crop the art (net on the left), word on the right half
xh = clean.crop((0, 300, 2560, 300 + 853)).resize((1500, 500), Image.LANCZOS)
xh = put(xh, word_only(200), 930, 250, 820)
xh.convert("RGB").save(OUT + "header-goal-x-1500x500.jpg", quality=95)
# a square / profile version: the net and ball, as the icon already is
print("ok")
