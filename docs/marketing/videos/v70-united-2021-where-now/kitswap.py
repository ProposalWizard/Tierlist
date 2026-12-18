#!/usr/bin/env python3
"""Where are they now? v70, the KIT SWAP build (Harry, 17 Dec 2026).

Harry on v67: "ours isn't executed anywhere near as good as them, too many people half cut off,
also it showed them in their new clubs kits." The reference is Score 90's Monaco 2016/17 reel
(.recordings/monaco-ref/video2.mp4, 9.5 s): ONE team photo framed close (heads to boots fill the
height, about two and a half players across), a straight left-to-right pan, and as the camera
reaches each player he flashes white and comes back IN HIS CURRENT CLUB'S KIT with that club's
badge on his chest. Retired = the player goes light grey + a white shield with hung-up boots.
Free agent = light grey + a white shield with a red no-entry sign. Everyone stays changed.

What this builder does (no AI, no paid calls):
  * the kit swap is a REAL recent photo of the player in his current kit, cut out (rembg BiRefNet,
    or UEFA's own 2026/27 cut-out), matched to his face in the team photo (size and place), upper
    body over his old body. Back-row swaps are hidden behind the front row with SAM masks of the
    front-row players (masks/front_<name>.png), so no one in front gets covered.
  * swap = 2 frames white silhouette, then the new picture with a white glow fading over 7 frames
    and a small 1.08 -> 1.0 settle; the badge pops 3 frames later (0.5 -> 1.12 -> 1.0).
  * the hook at the top (inside the safe area, above every head), the question in a gold pill
    after the last badge, the logo by kit2.brand_big on the grass under the boots (RUL-KIB-012).
  * sound: the v45 builder's own generated music, every swap on a note; nothing else (RUL-KIB-010).

  python3 kitswap.py <folder>            # reads <folder>/video.json and <folder>/players.json
  python3 kitswap.py <folder> --check    # stills only: final state, per-player close-ups
"""
import argparse, json, math, os, subprocess, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = "/home/user/Tierlist"
sys.path.insert(0, os.path.abspath(HERE + "/../../statics"))
sys.path.insert(0, os.path.abspath(HERE + "/../v45-msn-where-now"))
import kit2  # noqa: E402
from build import make_music, with_shadow  # noqa: E402  (v45, unchanged)

W, H, FPS = 1080, 1920, 30
FONT = ROOT + "/.recordings/fonts/Poppins-ExtraBold.ttf"
GOLD = (255, 205, 40)


# ------------------------------------------------------------------ shields
def _shield_pts(S, inset):
    top, bot = S * 0.06 + inset, S * 0.96 - inset
    l, r = S * 0.10 + inset, S * 0.90 - inset
    pts = [(l, top + S * 0.05), (S / 2, top), (r, top + S * 0.05)]
    for j in range(31):
        t = j / 30
        pts.append((r - (r - S / 2) * t ** 1.6, top + S * 0.05 + (bot - top - S * 0.05) * t))
    for j in range(30, -1, -1):
        t = j / 30
        pts.append((l + (S / 2 - l) * t ** 1.6, top + S * 0.05 + (bot - top - S * 0.05) * t))
    return pts


def _white_shield(S):
    """The reference's shield: white body, a grey rim."""
    im = Image.new("RGBA", (S, S))
    d = ImageDraw.Draw(im)
    d.polygon(_shield_pts(S, 0), fill=(120, 128, 138, 255))
    d.polygon(_shield_pts(S, S * 0.035), fill=(250, 251, 252, 255))
    return im, d


def boots_shield(size=600):
    """Retired (the reference): a white shield with a pair of boots hung up by their laces."""
    S = size * 3
    im, d = _white_shield(S)
    ink = (40, 44, 50, 255)
    lace = max(6, S // 120)
    hx, hy = S * 0.50, S * 0.20
    d.ellipse([hx - S * 0.025, hy - S * 0.025, hx + S * 0.025, hy + S * 0.025], outline=ink, width=lace)
    d.line([(hx, hy + S * 0.02), (S * 0.41, S * 0.42)], fill=ink, width=lace)
    d.line([(hx, hy + S * 0.02), (S * 0.59, S * 0.40)], fill=ink, width=lace)

    def boot(cx, top, flip):
        s = -1 if flip else 1
        q = S * 0.78                                               # boot size
        pts = [(cx - s * q * 0.05, top), (cx + s * q * 0.05, top), (cx + s * q * 0.065, top + q * 0.17),
               (cx + s * q * 0.055, top + q * 0.24), (cx - s * q * 0.17, top + q * 0.24),
               (cx - s * q * 0.195, top + q * 0.205), (cx - s * q * 0.07, top + q * 0.13)]
        d.polygon(pts, fill=ink)
        for j in range(3):
            sx = cx - s * (q * 0.13 - j * q * 0.08)
            d.rectangle([sx - q * 0.013, top + q * 0.24, sx + q * 0.013, top + q * 0.268], fill=ink)
        d.line([(cx - s * q * 0.025, top + q * 0.05), (cx - s * q * 0.10, top + q * 0.165)],
               fill=(250, 251, 252, 255), width=lace)
    boot(S * 0.41, S * 0.42, False)
    boot(S * 0.59, S * 0.40, True)
    return im.resize((size, size), Image.LANCZOS)


def free_shield_white(size=600):
    """Free agent (the reference): a white shield with a red no-entry sign."""
    S = size * 3
    im, d = _white_shield(S)
    cx, cy, r = S / 2, S * 0.47, S * 0.23
    red = (214, 38, 38, 255)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=red)
    d.ellipse([cx - r * 0.74, cy - r * 0.74, cx + r * 0.74, cy + r * 0.74], fill=(250, 251, 252, 255))
    bar = Image.new("L", (S, S))
    ImageDraw.Draw(bar).rectangle([cx - r * 0.9, cy - r * 0.13, cx + r * 0.9, cy + r * 0.13], fill=255)
    im.paste(Image.new("RGBA", (S, S), red), (0, 0), bar.rotate(-45, center=(cx, cy)))
    return im.resize((size, size), Image.LANCZOS)


# ------------------------------------------------------------------ helpers
def ease_out(u):
    u = min(1.0, max(0.0, u))
    return 1 - (1 - u) ** 3


def fit_font(d, text, size, maxw):
    while size > 30:
        f = ImageFont.truetype(FONT, size)
        if d.textlength(text, font=f) <= maxw:
            return f
        size -= 2
    return ImageFont.truetype(FONT, size)


class Layer:
    """An RGBA picture placed on the big canvas at (x, y), kept as float arrays for fast blending."""
    def __init__(self, img, x, y):
        a = np.asarray(img.convert("RGBA"), np.float32)
        self.rgb, self.a = a[:, :, :3], a[:, :, 3:] / 255.0
        self.x, self.y = int(x), int(y)
        self.h, self.w = self.a.shape[:2]


def blend(dst, layer, x0, alpha=1.0, white=0.0, flat_white=False, scale=1.0, cx=None, cy=None):
    """Composite `layer` onto the window `dst` (canvas columns x0 .. x0+W). white = glow amount;
    flat_white = a white silhouette; scale about (cx, cy) in canvas px."""
    lay = layer
    if scale != 1.0:
        im = Image.fromarray(np.concatenate([lay.rgb, lay.a * 255], 2).astype(np.uint8), "RGBA")
        nw, nh = max(1, round(lay.w * scale)), max(1, round(lay.h * scale))
        im = im.resize((nw, nh), Image.BILINEAR)
        nx = cx + (lay.x - cx) * scale
        ny = cy + (lay.y - cy) * scale
        lay = Layer(im, nx, ny)
    lx0, ly0 = lay.x - x0, lay.y
    sx0, sy0 = max(0, -lx0), max(0, -ly0)
    dx0, dy0 = max(0, lx0), max(0, ly0)
    w = min(lay.w - sx0, W - dx0)
    h = min(lay.h - sy0, H - dy0)
    if w <= 0 or h <= 0:
        return
    src = lay.rgb[sy0:sy0 + h, sx0:sx0 + w]
    a = lay.a[sy0:sy0 + h, sx0:sx0 + w] * alpha
    if flat_white:
        src = np.full_like(src, 255.0)
    elif white > 0:
        src = src * (1 - white) + 255.0 * white
    reg = dst[dy0:dy0 + h, dx0:dx0 + w]
    reg[:] = reg * (1 - a) + src * a


def edit_layer(p, photo, cy0, k, front_union, CW):
    """An AI kit edit of a crop of the team photo (Higgsfield, Harry 17 Dec 2026: "Yes use Higgsfield").
    The edit comes back pixel-aligned with the crop, so the new kit is taken only where the picture
    changed, and only inside this player's own region: his SAM outline (front row) or a torso box
    (back row, then hidden behind the front row). Faces, skin, team-mates and the crowd stay real."""
    from scipy import ndimage
    e = p["edit"]
    x0, y0, w, h = e["crop"]
    orig = np.asarray(photo.crop((x0, y0, x0 + w, y0 + h)).convert("RGB"), np.float32)
    new = np.asarray(Image.open(os.path.join(ROOT, e["img"])).convert("RGB").resize((w, h), Image.LANCZOS), np.float32)
    if "pick_rgb" in e:                                           # a model that redraws everything: take the new kit by colour
        r_, g_, b_, tol = e["pick_rgb"]
        m = np.sqrt(((new - np.array([r_, g_, b_], np.float32)) ** 2).sum(2)) < tol
    else:
        diff = np.abs(new - orig).mean(2)
        m = diff > e.get("thr", 20)
    m = ndimage.binary_opening(m, iterations=2)
    m = ndimage.binary_closing(m, iterations=e.get("close", 10))
    m = ndimage.binary_fill_holes(m)
    reg = np.zeros((h, w), bool)
    rms = e.get("region_mask", [])
    for rmp in ([rms] if isinstance(rms, str) else rms):
        rm = np.asarray(Image.open(os.path.join(ROOT, rmp)).convert("L"))[y0:y0 + h, x0:x0 + w] > 128
        reg |= ndimage.binary_dilation(rm, iterations=e.get("grow", 25))
    if "region_box" in e:
        bx0, by0, bx1, by1 = e["region_box"]
        reg[max(0, by0 - y0):max(0, by1 - y0), max(0, bx0 - x0):max(0, bx1 - x0)] = True
    for bx0, by0, bx1, by1 in e.get("keep_boxes", []):             # e.g. the pennant: always the real one
        reg[max(0, by0 - y0):max(0, by1 - y0), max(0, bx0 - x0):max(0, bx1 - x0)] = False
    m &= reg
    a = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(e.get("feather", 2.5))), np.float32)
    rgba = Image.fromarray(np.dstack([new, a]).clip(0, 255).astype(np.uint8), "RGBA")
    rgba = rgba.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    rgba = rgba.filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
    arr = np.asarray(rgba, np.float32).copy()
    X0, Y0 = int(round(x0 * k)), int(round((y0 - cy0) * k))
    if front_union is not None:                                   # back row: behind the men in front
        hh, ww = arr.shape[:2]
        cx0_, cy0_ = max(0, X0), max(0, Y0)
        cx1_, cy1_ = min(CW, X0 + ww), min(H, Y0 + hh)
        arr[cy0_ - Y0:cy1_ - Y0, cx0_ - X0:cx1_ - X0, 3] *= (1 - front_union[cy0_:cy1_, cx0_:cx1_])
    return Layer(Image.fromarray(arr.clip(0, 255).astype(np.uint8), "RGBA"), X0, Y0)


# ------------------------------------------------------------------ build
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    folder = os.path.abspath(a.folder)
    v = json.load(open(os.path.join(folder, "video.json")))
    spec = json.load(open(os.path.join(folder, "players.json")))
    rec = os.path.join(ROOT, v["recordings"])
    os.makedirs(rec, exist_ok=True)
    name = os.path.basename(folder)

    photo = Image.open(os.path.join(ROOT, v["photo"])).convert("RGB")
    full_photo = photo
    cy0, cy1 = v.get("crop_y", [0, photo.height])               # photo rows kept (heads to boots)
    photo = photo.crop((0, cy0, photo.width, cy1))
    k = H / photo.height                                           # photo px -> canvas px
    CW = round(photo.width * k)
    big = photo.resize((CW, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
    base = np.asarray(big, np.float32)

    # front-row masks (canvas size), and their union: back-row swaps go behind them
    def load_mask(p):
        m = Image.open(os.path.join(ROOT, p)).convert("L")
        m = m.crop((0, cy0, m.width, cy1)).resize((CW, H), Image.BILINEAR)
        return np.asarray(m.filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255.0
    front_union = np.zeros((H, CW), np.float32)
    for p in spec["players"]:
        if p["row"] == "front":
            p["_mask"] = load_mask(p["mask"])
            front_union = np.maximum(front_union, p["_mask"])

    # ---- per player: the new picture (or the grey) as a layer, and his badge
    for i, p in enumerate(spec["players"]):
        fx, fy, fw = p["face"]                                     # photo px (OpenCV face box: x, y, w)
        fy -= cy0
        fcx, fcy = (fx + fw / 2) * k, (fy + fw / 2) * k            # face centre, canvas px
        p["_fc"] = (fcx, fcy)
        bsize = int(fw * k * p.get("badge_scale", 1.05))
        auto_spot = None
        if p["badge"] in ("retired", "free"):
            # grey: his own pixels (mask) made light grey, as the reference
            m = p["_mask"] if "_mask" in p else load_mask(p["mask"])
            if p["row"] == "back":                                 # grey stays behind the men in front
                m = m * (1 - front_union)
            ys, xs = np.where(m > 0.02)
            x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            g = base[y0:y1, x0:x1] @ np.array([0.299, 0.587, 0.114], np.float32)
            g = g * 0.78 + 60
            rgba = np.dstack([g, g, g, m[y0:y1, x0:x1] * 255]).clip(0, 255).astype(np.uint8)
            p["_layer"] = Layer(Image.fromarray(rgba, "RGBA"), x0, y0)
            badge = boots_shield(600) if p["badge"] == "retired" else free_shield_white(600)
        elif "edit" in p:
            p["_layer"] = edit_layer(p, full_photo, cy0, k, front_union if p["row"] == "back" else None, CW)
            # the white flash is his whole outline (as the reference), not just the pixels that changed
            fm = load_mask(p["mask"])
            for extra in p.get("flash_masks", []):
                fm = np.maximum(fm, load_mask(extra))
            if p["row"] == "back":
                fm = fm * (1 - front_union)
            ys, xs = np.where(fm > 0.02)
            fx0, fx1, fy0, fy1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            wh = np.dstack([np.full((fy1 - fy0, fx1 - fx0, 3), 255.0), fm[fy0:fy1, fx0:fx1] * 255]).astype(np.uint8)
            p["_flash"] = Layer(Image.fromarray(wh, "RGBA"), fx0, fy0)
            badge = Image.open(os.path.join(ROOT, ".recordings/where-now-badges", p["badge"] + ".png")).convert("RGBA")
        else:
            cut = Image.open(os.path.join(ROOT, p["cutout"])).convert("RGBA")
            cx_, cy_, cw_ = p["cut_face"]                          # face box in the cut-out (x, y, w)
            s = (fw * k) / cw_ * p.get("scale", 1.0)
            cut = cut.resize((max(1, round(cut.width * s)), max(1, round(cut.height * s))), Image.LANCZOS)
            if p.get("soften", 0):
                cut = cut.filter(ImageFilter.GaussianBlur(p["soften"]))   # match the softer team photo
            arr = np.asarray(cut, np.float32).copy()
            # where the new body ends: `cut_below_face` face widths under his face box (in the CUT-OUT's
            # own scale). A short picture (cropped at the chest) continues its own shirt down to there:
            # its bottom rows are repeated, which keeps stripes and colours. Then a soft fade, never a
            # hard straight line.
            fade = p.get("fade_px", 40)
            bb = Image.fromarray(arr[:, :, 3].astype(np.uint8)).getbbox()
            if bb:
                yb = bb[3]
                cut_at = p.get("cut_below_face")
                if cut_at:
                    target = int((cy_ + cw_ * (1 + cut_at)) * s)
                    if target > yb and yb >= arr.shape[0] - 3:          # cropped by the photo's edge: extend
                        band = arr[yb - 8:yb - 2].mean(0, keepdims=True)
                        ext = np.repeat(band, target - yb + fade, 0)
                        ext[:, :, :3] *= np.linspace(1.0, 0.93, ext.shape[0])[:, None, None]   # a touch of shade lower down
                        arr = np.concatenate([arr[:yb], ext], 0)
                        yb = target + fade // 2
                    else:
                        yb = min(yb, target + fade // 2)
                if fade:
                    ramp = np.clip((yb - np.arange(arr.shape[0])) / fade, 0, 1)[:, None]
                    arr[:, :, 3] *= ramp
            ox = fcx - (cx_ + cw_ / 2) * s + p.get("dx", 0) * k
            oy = fcy - (cy_ + cw_ / 2) * s + p.get("dy", 0) * k
            if p["row"] == "back":                                 # hide behind the front row
                X0, Y0 = int(round(ox)), int(round(oy))
                hh, ww = arr.shape[:2]
                cx0, cy0 = max(0, X0), max(0, Y0)
                cx1, cy1 = min(CW, X0 + ww), min(H, Y0 + hh)
                sub = front_union[cy0:cy1, cx0:cx1]
                arr[cy0 - Y0:cy1 - Y0, cx0 - X0:cx1 - X0, 3] *= (1 - sub)
                ox, oy = X0, Y0
            p["_layer"] = Layer(Image.fromarray(arr.clip(0, 255).astype(np.uint8), "RGBA"), ox, oy)
            badge = Image.open(os.path.join(ROOT, ".recordings/where-now-badges", p["badge"] + ".png")).convert("RGBA")
        if p["row"] == "back" and "edit" in p and "badge_dx" not in p:
            from scipy import ndimage
            L = p["_layer"]
            vis = ndimage.binary_erosion(L.a[:, :, 0] > 0.6, iterations=2)
            dist = ndimage.distance_transform_edt(vis)
            yy, xx = np.mgrid[0:L.h, 0:L.w]
            cy_, cx_ = yy + L.y, xx + L.x
            ok = (cy_ > fcy + fw * k * 0.75) & (cy_ < fcy + fw * k * 2.6) & (np.abs(cx_ - fcx) < fw * k * 1.2)
            dd = np.where(ok, dist, 0)
            j = np.unravel_index(np.argmax(dd), dd.shape)
            r = dd[j]
            auto_spot = (cx_[j], cy_[j])
            bsize = int(min(bsize, max(fw * k * 0.55, r * 2.1)))
            print(f"{p['name']:<10} back-row badge at {auto_spot[0]:.0f},{auto_spot[1]:.0f}  size {bsize}  clear radius {r:.0f}")
        bb = badge.getbbox(); badge = badge.crop(bb)
        bw = bsize; bh = int(bw * badge.height / badge.width)
        if bh > bsize * 1.15:
            bh = int(bsize * 1.15); bw = int(bh * badge.width / badge.height)
        badge = with_shadow(badge.resize((bw, bh), Image.LANCZOS))
        bcx = fcx + p.get("badge_dx", 0) * k
        bcy = fcy + fw * k * p.get("badge_down", 1.55)
        if auto_spot:
            bcx, bcy = auto_spot
        p["_badge"] = Layer(badge, bcx - badge.width / 2, bcy - badge.height / 2)
        p["_bc"] = (bcx, bcy)

    # ---- timing: one swap every `gap` s on the music grid; a straight pan, as the reference
    n = len(spec["players"])
    beat = 60.0 / v.get("bpm", 160)
    t0 = v.get("first_swap", 0.675)
    gap = beat * v.get("beats_per_swap", 2)
    for i, p in enumerate(spec["players"]):
        p["_t"] = t0 + i * gap
    t_last = spec["players"][-1]["_t"]
    pan_end = t_last + 0.25
    q_at = t_last + 0.55
    dur = q_at + v.get("hold", 2.4)
    xa = W / 2
    xb = min(CW - W / 2, spec["players"][-1]["_fc"][0])

    ps = v.get("pan_start", 0.0)

    def cam(t):                                                    # camera centre, canvas px
        u = min(1.0, max(0.0, (t - ps) / (pan_end - ps)))
        u = u * u * (3 - 2 * u) * 0.25 + u * 0.75                  # straight pan, softened ends
        return xa + (xb - xa) * u

    for p in spec["players"]:
        off = p["_fc"][0] - cam(p["_t"])
        print(f"{p['name']:<10} swap {p['_t']:.2f}s  face {off:+5.0f}px from centre")

    # ---- overlays
    hook = Image.new("RGBA", (W, H))
    band = Image.new("L", (W, H)); ImageDraw.Draw(band).rectangle([0, 0, W, v.get("band_h", 440)], fill=120)
    hook.paste(Image.new("RGBA", (W, H), (6, 8, 14, 255)), (0, 0), band.filter(ImageFilter.GaussianBlur(50)))
    d = ImageDraw.Draw(hook)
    y = v.get("hook_y", 286)
    lines = v["hook"].split("|")
    sizes = v.get("hook_sizes", [74, 70])
    for j, (t, s) in enumerate(zip(lines, sizes)):
        f = fit_font(d, t, s, W - 130)
        fill = (255, 255, 255, 255) if j < len(lines) - 1 else GOLD + (255,)
        d.text((W / 2 + 3, y + 6), t, font=f, fill=(0, 0, 0, 200), anchor="ma", stroke_width=7, stroke_fill=(0, 0, 0, 200))
        d.text((W / 2, y), t, font=f, fill=fill, anchor="ma", stroke_width=6, stroke_fill=(10, 10, 14, 255))
        y += int(f.size * 1.08)
    print("hook ends at y", y)
    logo = Image.new("RGBA", (W, H))
    kit2.brand_big(logo if v.get("hook_until") is not None else hook, cx=W // 2, y=v.get("logo_y", 1838), icon=60, size=34)
    logo_np = np.asarray(logo, np.float32)
    logo_rgb, logo_a = logo_np[:, :, :3], logo_np[:, :, 3:] / 255
    hook_np = np.asarray(hook, np.float32)
    hook_rgb, hook_a = hook_np[:, :, :3], hook_np[:, :, 3:] / 255

    q = Image.new("RGBA", (W, H)); dq = ImageDraw.Draw(q)
    f = fit_font(dq, v["question"], 72, W - 200)
    tw = dq.textlength(v["question"], font=f)
    qy0 = v.get("question_y", 1300); qy1 = qy0 + int(f.size * 1.6)
    shq = Image.new("RGBA", (W, H))
    ImageDraw.Draw(shq).rounded_rectangle([W / 2 - tw / 2 - 44, qy0 + 10, W / 2 + tw / 2 + 44, qy1 + 10], radius=60, fill=(0, 0, 0, 170))
    q.alpha_composite(shq.filter(ImageFilter.GaussianBlur(12)))
    dq.rounded_rectangle([W / 2 - tw / 2 - 44, qy0, W / 2 + tw / 2 + 44, qy1], radius=60, fill=GOLD + (255,), outline=(20, 12, 0, 255), width=6)
    dq.text((W / 2, (qy0 + qy1) / 2), v["question"], font=f, fill=(16, 10, 0, 255), anchor="mm")
    q_np = np.asarray(q, np.float32)
    q_rgb, q_a = q_np[:, :, :3], q_np[:, :, 3:] / 255

    order = [p for p in spec["players"] if p["row"] == "back"] + [p for p in spec["players"] if p["row"] == "front"]
    for p in spec["players"]:                                       # e.g. the pennant Bruno holds stays in front
        if p.get("keep_on_top"):
            m = Image.new("L", (CW, H))
            ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in p["keep_on_top"]], fill=255)
            m = np.asarray(m.filter(ImageFilter.GaussianBlur(2)), np.float32) / 255
            ys, xs = np.where(m > 0)
            x0_, x1_, y0_, y1_ = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            rgba = np.dstack([base[y0_:y1_, x0_:x1_], m[y0_:y1_, x0_:x1_, None] * 255])
            p["_top"] = Layer(Image.fromarray(rgba.astype(np.uint8), "RGBA"), x0_, y0_)

    def frame(t, overlays=True, x_override=None):
        x0 = int(round((x_override if x_override is not None else cam(t)) - W / 2))
        x0 = max(0, min(CW - W, x0))
        out = base[:, x0:x0 + W].copy()
        for p in order:
            dt = t - p["_t"]
            if dt < 0:
                continue
            fi = dt * FPS                                          # frames since the swap
            lay = p["_layer"]
            fcx, fcy = p["_fc"]
            if fi < 2:                                             # white silhouette
                blend(out, p.get("_flash", lay), x0, flat_white=True, alpha=0.92)
            else:
                u = (fi - 2) / 7
                glow = 0.55 * (1 - ease_out(u))
                sc = 1.0 + 0.08 * (1 - ease_out((fi - 2) / 6))
                blend(out, lay, x0, white=glow, scale=sc, cx=fcx, cy=fcy)
            if fi >= 3:                                            # the badge pops
                u = (fi - 3) / 6
                if u < 0.5:
                    bs = 0.5 + 0.62 * (u / 0.5)
                else:
                    bs = 1.12 - 0.12 * ease_out((u - 0.5) / 0.5)
                bx, by = p["_bc"]
                blend(out, p["_badge"], x0, alpha=min(1.0, (fi - 3) / 2 + 0.3), scale=bs, cx=bx, cy=by)
            if "_top" in p and fi >= 2:
                blend(out, p["_top"], x0)
        if overlays:
            hu = v.get("hook_until")
            ha = 1.0 if hu is None else max(0.0, min(1.0, (hu - t) / 0.3))
            if ha > 0:
                out = out * (1 - hook_a * ha) + hook_rgb * hook_a * ha
            if hu is not None:                                     # the logo stays all the way through
                out = out * (1 - logo_a) + logo_rgb * logo_a
            if t >= q_at:
                qa = min(1.0, (t - q_at) / 0.25)
                sc = 0.92 + 0.08 * ease_out((t - q_at) / 0.25)
                if sc < 0.999:
                    qi = Image.fromarray(np.concatenate([q_rgb, q_a * 255], 2).astype(np.uint8), "RGBA")
                    qi = qi.resize((round(W * sc), round(H * sc)), Image.BILINEAR)
                    can = Image.new("RGBA", (W, H)); can.paste(qi, (round(W / 2 - qi.width / 2), round(qy0 + (qy1 - qy0) / 2 - (qy0 + (qy1 - qy0) / 2) * sc)))
                    c = np.asarray(can, np.float32); ca = c[:, :, 3:] / 255 * qa
                    out = out * (1 - ca) + c[:, :, :3] * ca
                else:
                    out = out * (1 - q_a * qa) + q_rgb * q_a * qa
        return np.clip(out, 0, 255).astype(np.uint8)

    if a.check:
        # final state of the whole team, no overlays, at half size; and each player's swap close-up
        full = base.copy()
        tend = dur
        for x_ in range(0, CW, W):
            pass
        tiles = []
        for x0 in range(0, CW, W):
            xc = min(CW - W / 2, x0 + W / 2)
            tiles.append(Image.fromarray(frame(tend, overlays=False, x_override=xc)))
        strip = Image.new("RGB", (CW, H))
        for j, tl in enumerate(tiles):
            xx = min(CW - W, j * W)
            strip.paste(tl, (xx, 0))
        strip.resize((CW // 2, H // 2)).save(os.path.join(rec, "check_final.jpg"), quality=90)
        before = Image.fromarray(base.astype(np.uint8)).resize((CW // 2, H // 2))
        both = Image.new("RGB", (CW // 2, H)); both.paste(before, (0, 0)); both.paste(strip.resize((CW // 2, H // 2)), (0, H // 2))
        both.save(os.path.join(rec, "check_before_after.jpg"), quality=88)
        for p in spec["players"]:
            fr = [Image.fromarray(frame(p["_t"] + dt)).resize((W // 3, H // 3)) for dt in (-0.05, 0.02, 0.12, 0.3)]
            sh = Image.new("RGB", (W // 3 * 4, H // 3))
            for j, f_ in enumerate(fr):
                sh.paste(f_, (j * W // 3, 0))
            sh.save(os.path.join(rec, f"check_swap_{p['name']}.jpg"), quality=85)
        print("check stills in", rec)
        return

    out = os.path.join(rec, name + ".mp4")
    wav = os.path.join(rec, "music.wav")
    make_music(wav, accents=[round(p["_t"], 3) for p in spec["players"]], bpm=v.get("bpm", 160), dur=dur, start=t0 % beat)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "17", "-preset", "medium",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    nf = int(round(dur * FPS))
    for fi in range(nf):
        pr.stdin.write(frame(fi / FPS).tobytes())
    pr.stdin.close(); pr.wait()
    os.remove(wav)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out, "-vf",
                    "fps=2,scale=216:384,drawtext=text='%{pts\\:hms}':fontcolor=yellow:fontsize=14:x=4:y=4:box=1:boxcolor=black@0.6,tile=8x3",
                    "-frames:v", "1", os.path.join(rec, "sheet.jpg")], check=True)
    print("wrote", out, f"{dur:.2f}s")


if __name__ == "__main__":
    main()
