"""The evening sky photo: turned so its sun sits where the garden's sun is, lifted a little so it
clears the fence, its own sun taken out (the lamp is the sun), and written out for the game."""
import glob, math, os
import numpy as np
from PIL import Image

SUN_U = 0.60            # where the sun is across the photo
SUN_EL = 12.6           # how high it is in the photo, degrees
LIFT = 1.45             # the photo stretched upwards by this much above the horizon
SKY_GAIN = 2.6

def rows_for(el_deg):
    """Garden height angle → the photo's own height angle."""
    e = np.asarray(el_deg, float); return np.where(e > 0, 90 - 90 * ((90 - e) / 90) ** (1 / 1.0) if LIFT == 1 else lifted(e), e)
def lifted(e): # stretched near the horizon, easing back to true at the top
    t = np.clip(e / 90, 0, 1); return 90 * (t / LIFT + (1 - 1 / LIFT) * t ** 3)

def sample(photo, az_deg, el_deg, sun_az):
    """photo: H×W×3 (top row = straight up). Bilinear, wraps round."""
    H, W = photo.shape[:2]; u = (SUN_U + (az_deg - sun_az) / 360) % 1; v = 0.5 - rows_for(el_deg) / 180
    x = u * W - .5; y = np.clip(v * H - .5, 0, H - 1.001); x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    a = photo[y0, x0 % W]; b = photo[y0, (x0 + 1) % W]; c = photo[y0 + 1, x0 % W]; d = photo[y0 + 1, (x0 + 1) % W]; return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

def load_hdr(packs):
    import bpy
    im = bpy.data.images.load(f"{packs}/hdri_vondelpark/v_4k.hdr"); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3].copy(); bpy.data.images.remove(im); return a

def sky_image(packs, sun):
    """For lighting: Blender's own layout, sun clipped out."""
    import bpy
    p = load_hdr(packs); W, H = 2048, 1024; az = 90 + ((np.arange(W) + .5) / W - .5) * 360; el = 90 - (np.arange(H) + .5) / H * 180
    A, E = np.meshgrid(az, el); s = sample(p, A, E, sun["az"]); L = s.max(-1, keepdims=True); s = s * np.minimum(1, 6.0 / np.maximum(L, 1e-6))
    im = bpy.data.images.new("evening", W, H, float_buffer=True); im.colorspace_settings.name = "Linear Rec.709"; im.pixels.foreach_set(np.dstack([s, np.ones((H, W))])[::-1].astype(np.float32).ravel()); im.update(); return im
