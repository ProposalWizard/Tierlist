# Cut a man out of the pure green background (stars.mjs): alpha from how much greener than red/blue a pixel is, the
# green spill taken off the edges, the bright day light brought down a little. python3 stars_key.py <in dir> <out dir>
import sys, glob, os, numpy as np
from PIL import Image, ImageFilter
def sticker(im, w=4):   # the white edge the island's badges have, so he stands out from the map
    a = im.getchannel("A"); fat = a.filter(ImageFilter.MaxFilter(2 * w + 1)).filter(ImageFilter.GaussianBlur(0.8))
    bg = Image.new("RGBA", im.size, (255, 255, 255, 0)); bg.putalpha(fat); bg.alpha_composite(im); return bg
src, dst = sys.argv[1:3]
for f in sorted(glob.glob(os.path.join(src, "f*.png"))):
    a = np.asarray(Image.open(f).convert("RGB"), np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = np.maximum(r, b); key = np.clip(g - mx, 0, 1)
    al = np.clip(1 - key * 1.02, 0, 1); al[al < 0.06] = 0
    fg = (a - (1 - al)[..., None] * np.array([0, 1, 0], np.float32)) / np.maximum(al, 0.06)[..., None]
    fg[..., 1] = np.where(al < 0.99, np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2])), fg[..., 1])
    fg = np.clip(fg, 0, 1) ** 1.35
    out = np.dstack([fg, al]); sticker(Image.fromarray((out * 255 + 0.5).astype(np.uint8), "RGBA")).save(os.path.join(dst, os.path.basename(f)[:-4] + ".webp"), quality=86, method=4)
    os.remove(f)
