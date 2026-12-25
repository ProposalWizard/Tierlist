"""Cover for the Bellingham short (008), 1080x1920. The plain Cunha cover Harry picked ("plain background, very plain"),
with him big enough to run off the edges, so the photo's own cut never shows.
    python3 cover55.py <out.jpg>
The photo is a press picture: the cover stays in .recordings/, never in git."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, "../../../../.."))
sys.path.insert(0, os.path.join(HERE, "../../_shared")); import plain_cover as P
B, W, H, BG = P.B, 1080, 1920, P.BGS["dark"]
HERO = os.path.join(REPO, ".recordings/v50-dele/src/bell_cut.png")
def cover(out, lines=("ALWAYS ON", "THE FLOOR"), tag="CHEATING?"):
    im = Image.new("RGBA", (W, H), BG + (255,))
    h = Image.open(HERO).convert("RGBA"); s = .74; h = h.resize((int(h.width * s), int(h.height * s)), Image.LANCZOS)
    im.alpha_composite(h.crop((52, 0, 52 + W, h.height)), (0, 748))                       # his right arm leaves the frame before the photo ends
    k = np.zeros((H, W, 4), np.uint8); k[..., :3] = BG                                    # fades to the background, no blur
    k[..., 3] = (np.clip((np.arange(H) - 1480) / 250, 0, 1) * 255).astype(np.uint8)[:, None]; im.alpha_composite(Image.fromarray(k))
    d = ImageDraw.Draw(im); y = 340
    size = 176
    while max(d.textlength(t, font=B.PX(size)) for t in lines) > W - 120: size -= 2
    f = B.PX(size)
    for t in lines:
        b = d.textbbox((0, 0), t, font=f); d.text(((W - (b[2] - b[0])) // 2 - b[0], y - b[1]), t, font=f, fill=(255, 255, 255)); y += b[3] - b[1] + 34
    f2 = B.PX(84); b = d.textbbox((0, 0), tag, font=f2); tw, th = b[2] - b[0], b[3] - b[1] + 40; x = (W - tw) // 2; y += 6
    d.rectangle([x - 34, y, x + tw + 34, y + th], fill=B.GREEN); d.text((x - b[0], y + 20 - b[1]), tag, font=f2, fill=BG)
    f3 = B.PX(40); t = "KNOWITBALL"; d.text(((W - d.textlength(t, font=f3)) // 2, 1776), t, font=f3, fill=(205, 210, 218))
    im.convert("RGB").save(out, quality=95); return out
if __name__ == "__main__": print(cover(sys.argv[1]))
