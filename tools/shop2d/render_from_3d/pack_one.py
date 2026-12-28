"""The 33 one-of-each pictures → public/star/shop2d/one/ (WebP, see-through, trimmed to the thing itself, 720 × 540 at most).

python3 tools/shop2d/render_from_3d/pack_one.py <pngDir> public/star/shop2d/one

Also: the smartwatch model's screen is blank, so a watch face is drawn onto it here; and the seven boots
(shop2d/items3d/boot-*.webp, the 3D shop's own models) are copied in at the same size, so the flat shop reads one folder.
"""
import glob, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
SIZE = (720, 540)


def save(im, name):
    """Cut the empty edges off (so the thing fills its place in the shop), then make it small."""
    a = np.asarray(im)[..., 3]; ys, xs = np.where(a > 40)  # its faint floor shadow may run past the cut, softly
    pad = 14; box = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad), min(im.height, ys.max() + pad))
    im = im.crop(box); k = min(SIZE[0] / im.width, SIZE[1] / im.height, 1)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(f"{out}/{name}.webp", "WEBP", quality=84, method=6)


def watch_face():
    """Kick-off time and three filling rings, 640 × 780, on black."""
    im = Image.new("RGBA", (640, 780), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, 639, 779), 120, fill=(4, 6, 10, 255))
    font = lambda s: ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf", s)
    d.text((320, 96), "SAT 9 AUG", font=font(52), fill=(255, 180, 60), anchor="mm")
    d.text((320, 208), "15:00", font=font(178), fill=(255, 255, 255), anchor="mm")
    cx, cy = 320, 520
    for r, col, frac in ((196, (250, 90, 80), .82), (142, (70, 220, 120), .66), (88, (70, 170, 255), .9)):
        dark = tuple(int(c * .26) for c in col)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=dark, width=42)
        d.arc((cx - r, cy - r, cx + r, cy + r), -90, -90 + 360 * frac, fill=col, width=42)
        for a in (-90, -90 + 360 * frac):
            x, y = cx + math.cos(math.radians(a)) * (r - 21), cy + math.sin(math.radians(a)) * (r - 21)
            d.ellipse((x - 21, y - 21, x + 21, y + 21), fill=col)
    return im


def warp(im, quad, size):
    """Put `im` on the four corners `quad` (top left, top right, bottom right, bottom left) of a picture of `size`."""
    w, h = im.size
    A, b = [], []
    for (x, y), (u, v) in zip(quad, ((0, 0), (w, 0), (w, h), (0, h))):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
    k = np.linalg.solve(np.array(A, float), np.array(b, float))
    return im.transform(size, Image.PERSPECTIVE, tuple(k), Image.BICUBIC)


for f in sorted(glob.glob(src + "/*.png")):
    name = os.path.basename(f)[:-4]
    im = Image.open(f).convert("RGBA")
    if name == "smartwatch":  # corners read off the 1440 × 1080 render (tools: one.json, yaw -15, turn 270)
        face = warp(watch_face(), ((613, 302), (904, 297), (921, 657), (616, 672)), im.size)
        shine = im.convert("RGB")  # keep the glass's own reflections on top of the face
        im.alpha_composite(face)
        s = np.asarray(shine).astype(float); a = np.asarray(im).astype(float); m = np.asarray(face)[..., 3:4] / 255
        a[..., :3] = np.minimum(255, a[..., :3] + np.clip(s - 26, 0, 255) * .55 * m); im = Image.fromarray(a.astype("uint8"), "RGBA")
    save(im, name)
for f in sorted(glob.glob("public/star/shop2d/items3d/boot-*.webp")):
    save(Image.open(f).convert("RGBA"), os.path.basename(f)[:-5])
fs = glob.glob(out + "/*.webp")
print(len(fs), "pictures,", sum(map(os.path.getsize, fs)) // 1024, "KB, biggest", max(map(os.path.getsize, fs)) // 1024, "KB")
