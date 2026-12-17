#!/usr/bin/env python3
"""Repaint each player's kit in his current club's colours, ON his body, with no AI (Harry, 17 Dec 2026:
"now you've seen how it comes out try and do the others as best as possible with no higgsfield").

How (the Higgsfield look, without the model):
  * who owns each pixel: SAM person masks (one per player); where two overlap, the front row wins, then the
    player whose face is nearest left-right.
  * which of his pixels are KIT: a colour rule for the old kit (e.g. red + black for United, white + red trim
    for Benfica's away kit), never skin (skin hues are kept), never the head (everything above his chin is kept).
  * which PART (shirt / shorts / socks): United's red vs black splits shirt from shorts+socks by colour, then
    the black is cut at the knee line; a white kit uses the hand-set waist and hem lines in kit.json.
  * the folds and light: the old kit's brightness, smoothed only over its main colour (so sponsors, numbers and
    trim do not print through), divided by its median -> a shade map. New pixel = new colour x shade.
  * patterns: plain, vertical stripes, sleeves of a second colour.
Writes, per player, a crop of the photo with only his kit changed: <out>/<name>.png, plus kit.used.json with the
crop boxes, for the kit-swap builder (v70 kitswap.py `edit`, which keeps only the pixels that changed).

  python3 kitpaint.py <folder>      # reads <folder>/kit.json
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = "/home/user/Tierlist"


def hsv(rgb):
    r, g, b = [rgb[..., i] for i in range(3)]
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)
    return h, s, mx


def colour_class(rgb, kind):
    """Boolean masks for the OLD kit's colours, and skin."""
    h, s, v = hsv(rgb)
    red = ((h >= 335) | (h <= 10)) & (s > 0.55) & (v > 0.22)
    black = (v < 0.30) & (s < 0.55)
    white = (s < 0.22) & (v > 0.52)
    gold = (h > 36) & (h < 70) & (s > 0.35) & (v > 0.45)
    skin = (((h > 10) & (h < 40)) & (s > 0.12) & (s < 0.75) & (v > 0.12)) | (((h <= 10) | (h >= 345)) & (s < 0.45) & (v > 0.45) & ~white)
    if kind == "red_black":          # United 2020/21: red shirt (white stripes, gold sponsor), black shorts and socks
        return {"shirt": red | (white & ~skin) | gold, "lower": black & ~skin, "main_shirt": red, "main_lower": black, "skin": skin}
    if kind == "white_red":          # Benfica 2015/16 away: white with red trim
        k = (white | red) & ~skin
        return {"all": k, "main": white, "skin": skin}
    if kind == "keeper_grey":        # De Gea 2021: dark grey keeper kit with orange
        orange = (h > 12) & (h < 40) & (s > 0.62) & (v > 0.45)
        grey = (s < 0.28) & (v > 0.12) & (v < 0.62)
        return {"all": (grey | orange) & ~(skin & ~orange), "main": grey, "skin": skin & ~orange}
    if kind == "keeper_yellow":
        k = ((h > 40) & (h < 75) & (s > 0.35) & (v > 0.35)) | (black & ~skin)
        return {"all": k & ~skin, "main": (h > 40) & (h < 75) & (s > 0.35), "skin": skin}
    raise ValueError(kind)


def shade_map(L, part, main, sigma, power):
    m = (part & main).astype(np.float32)
    if m.sum() < 50:
        m = part.astype(np.float32)
    num = ndimage.gaussian_filter(L * m, sigma)
    den = ndimage.gaussian_filter(m, sigma) + 1e-6
    Ls = num / den
    # where the old colour is missing for a while (a sponsor, crest or number), take the light from further away
    num2 = ndimage.gaussian_filter(L * m, sigma * 7); den2 = ndimage.gaussian_filter(m, sigma * 7) + 1e-6
    wgt = np.clip((den - 0.15) / 0.5, 0, 1)
    Ls = Ls * wgt + (num2 / den2) * (1 - wgt)
    med = np.median(Ls[part]) if part.any() else 1.0
    sh = (Ls / (med + 1e-6)) ** power
    return np.clip(sh, 0.38, 1.45)


def fill_logos(part, skin, fw):
    """Sponsors, crests and numbers sit INSIDE the kit: fill those holes, but never a hand or arm lying on it."""
    filled = ndimage.binary_fill_holes(part)
    holes, n = ndimage.label(filled & ~part)
    if n:
        sizes = ndimage.sum(np.ones_like(holes), holes, range(1, n + 1))
        skinf = ndimage.mean(skin.astype(float), holes, range(1, n + 1))
        bad = [i + 1 for i in range(n) if sizes[i] > 0.06 * fw * fw and skinf[i] > 0.5]
        if bad:
            filled &= ~np.isin(holes, bad)
    return filled


def rgb(hexs):
    hexs = hexs.lstrip("#")
    return np.array([int(hexs[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def paint_part(out, part, sh, spec, cx, fw, xx):
    base = rgb(spec["colour"])
    col = np.broadcast_to(base, out.shape).copy()
    if spec.get("stripes"):                                       # vertical stripes, centred on the player
        w = spec.get("stripe_w", 0.40) * fw
        idx = np.floor((xx - cx) / w + 0.5).astype(int) % 2
        col = np.where(idx[..., None] == 1, rgb(spec["stripes"]), col)
    if spec.get("sleeves"):                                       # sleeves: far enough out from his middle
        sl = np.abs(xx - cx) > spec.get("sleeve_from", 1.05) * fw
        col = np.where(sl[..., None], rgb(spec["sleeves"]), col)
    new = col * sh[..., None]
    out[part] = np.clip(new[part], 0, 255)


def main():
    folder = os.path.abspath(sys.argv[1])
    cfg = json.load(open(os.path.join(folder, "kit.json")))
    photo = np.asarray(Image.open(os.path.join(ROOT, cfg["photo"])).convert("RGB"), np.float32)
    H, W = photo.shape[:2]
    outdir = os.path.join(ROOT, cfg["out"]); os.makedirs(outdir, exist_ok=True)
    L = photo.mean(2) / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    # ownership of every pixel
    P = cfg["players"]
    masks = [np.asarray(Image.open(os.path.join(ROOT, p["mask"])).convert("L")) > 128 for p in P]
    best = np.full((H, W), -1, int); bscore = np.full((H, W), 1e9)
    for i, (p, m) in enumerate(zip(P, masks)):
        cx = p["face"][0] + p["face"][2] / 2
        score = np.abs(xx - cx) + (0 if p["row"] == "front" else 5000)
        take = m & (score < bscore)
        best[take] = i; bscore[take] = score[take]
    used = {}
    for i, p in enumerate(P):
        if "kit" not in p:
            continue
        own = best == i
        for bx in p.get("keep_boxes", []):                        # e.g. the pennant he holds
            own[bx[1]:bx[3], bx[0]:bx[2]] = False
        fx, fy, fw = p["face"]
        cx, chin = fx + fw / 2, fy + fw * p.get("chin", 1.08)
        own &= yy > chin
        cls = colour_class(photo / 255.0, p["old"])
        out = photo.copy()
        k = p["kit"]
        sig = cfg.get("sigma", 3.0)
        if p["old"] == "red_black":
            shirt = own & cls["shirt"]
            shirt = ndimage.binary_closing(shirt, iterations=2) & own & ~cls["skin"] | (own & cls["main_shirt"])
            lower = own & cls["lower"] & (yy > fy + fw * 1.6)
            lab, n = ndimage.label(ndimage.binary_opening(lower, iterations=1))
            shirt_bottom = np.percentile(yy[shirt], 98) if shirt.any() else fy + 3 * fw
            knee = p.get("knee_y", shirt_bottom + fw * p.get("shorts_len", 1.25))
            shirt = fill_logos(shirt, cls["skin"], fw) & own
            lab, n = ndimage.label(shirt)                          # drop flecks on arms and tattoos
            if n > 1:
                sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
                shirt = np.isin(lab, [i + 1 for i in range(n) if sz[i] > 0.12 * fw * fw])
            shorts = fill_logos(lower & (yy < knee), cls["skin"], fw) & own; socks = lower & (yy >= knee)
            paint_part(out, shirt, shade_map(L, shirt, cls["main_shirt"], sig, 1.0), k["shirt"], cx, fw, xx)
            if "shorts" in k:
                paint_part(out, shorts, shade_map(L, shorts, cls["main_lower"], sig * 1.5, 0.55), k["shorts"], cx, fw, xx)
            if "socks" in k:
                paint_part(out, socks, shade_map(L, socks, cls["main_lower"], sig * 1.5, 0.55), k["socks"], cx, fw, xx)
        else:
            kit = own & cls["all"]
            kit = ndimage.binary_closing(kit, iterations=2) & own & ~cls["skin"]
            waist = p.get("waist_y", 1e9); hem = p.get("hem_y", 1e9)
            kit = fill_logos(kit, cls["skin"], fw) & own
            parts = {"shirt": kit & (yy < waist), "shorts": kit & (yy >= waist) & (yy < hem), "socks": kit & (yy >= hem)}
            for nm, part in parts.items():
                if nm in k and part.any():
                    paint_part(out, part, shade_map(L, part, cls["main"], sig, 1.0), k[nm], cx, fw, xx)
        ys, xs = np.where(own)
        x0, x1 = max(0, xs.min() - 20), min(W, xs.max() + 20)
        y0, y1 = max(0, int(fy - fw)), min(H, ys.max() + 20)
        Image.fromarray(out[y0:y1, x0:x1].astype(np.uint8)).save(os.path.join(outdir, p["name"] + ".png"))
        used[p["name"]] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]
        print(f"{p['name']:<12} painted, crop {used[p['name']]}")
    json.dump(used, open(os.path.join(outdir, "crops.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
