#!/usr/bin/env python3
"""No-AI kit repaint for the Liverpool 2019 line-up (Harry, 22 Dec 2026: "try without higgsfeild for now").
_shared/kitpaint.py failed here (Liverpool's red is too near skin for its rules), so this one is simpler:
  * own pixels: SAM masks, front row wins, then the nearest face left-right; never above the chin.
  * kit = own pixels that are saturated red (hue 340-9, sat > 0.6), closed and hole-filled inside the outline
    (sponsor, crest and trim become kit too), minus skin-hued pixels.
  * parts by the hand-set waist and hem lines (kit.json style numbers below), socks below the hem.
  * shade = the red's own brightness smoothed, over its median -> folds and light carry over.
Writes <rec>/paint/<name>.png (a crop of the photo with only his kit changed) + crops.json for kitswap `edit`.
  python3 lfc_paint.py
"""
import json, os, colorsys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = "/home/user/Tierlist"
HERE = os.path.dirname(os.path.abspath(__file__))
REC = ROOT + "/.recordings/v75-liverpool-2019-where-now"
photo = np.asarray(Image.open(ROOT + "/.recordings/where-now-photos/liverpool2019.jpg").convert("RGB"), np.float32)
H, W = photo.shape[:2]
P = json.load(open(HERE + "/players.draft.json"))["players"]
KIT = json.load(open(HERE + "/lfc_kits.json"))

rgb = photo / 255.0
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
mx, mn = rgb.max(-1), rgb.min(-1); d = mx - mn + 1e-6
hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
sat = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0); val = mx
red = ((hue >= 340) | (hue <= 9)) & (sat > 0.6) & (val > 0.05)
white = (sat < 0.25) & (val > 0.55)
skin = (hue > 9) & (hue < 45) & (sat > 0.15) & (val > 0.08)
L = photo.mean(2) / 255.0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

masks = [np.asarray(Image.open(f"{REC}/pmask/{p['name']}.png").convert("L")) > 128 for p in P]
best = np.full((H, W), -1, int); bs = np.full((H, W), 1e9)
for i, (p, m) in enumerate(zip(P, masks)):
    cx = p["face"][0] + p["face"][2] / 2
    sc = np.abs(xx - cx) + (0 if p["row"] == "front" else 5000)
    t = m & (sc < bs); best[t] = i; bs[t] = sc[t]


def hexrgb(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


def shade(part, sigma=3.0):
    m = (part & red).astype(np.float32)
    if m.sum() < 50: m = part.astype(np.float32)
    num = ndimage.gaussian_filter(L * m, sigma); den = ndimage.gaussian_filter(m, sigma) + 1e-6
    n2 = ndimage.gaussian_filter(L * m, sigma * 6); d2 = ndimage.gaussian_filter(m, sigma * 6) + 1e-6
    w = np.clip((den - 0.15) / 0.5, 0, 1); Ls = (num / den) * w + (n2 / d2) * (1 - w)
    med = np.median(Ls[part]) if part.any() else 0.3
    return np.clip(Ls / (med + 1e-6), 0.25, 1.6)


os.makedirs(REC + "/paint", exist_ok=True); used = {}
for i, p in enumerate(P):
    k = KIT.get(p["name"])
    if not k: continue
    fx, fy, fw = p["face"]; cx = fx + fw / 2
    own = (best == i) & (yy > fy + fw * k.get("chin", 0.92))
    for bx in k.get("keep_boxes", []): own[bx[1]:bx[3], bx[0]:bx[2]] = False
    kit = own & red
    kit = ndimage.binary_closing(kit, iterations=3)
    kit = ndimage.binary_fill_holes(kit) & own
    kit &= ~(skin & ~red)                                   # arms, legs, hands stay real
    kit = ndimage.binary_opening(kit, iterations=1)
    lab, n = ndimage.label(kit)                             # drop specks
    if n > 1:
        sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        kit = np.isin(lab, [j + 1 for j in range(n) if sz[j] > 0.05 * fw * fw])
    edge = ndimage.binary_dilation(kit, iterations=3) & own & ~(skin & ~red) & ~white & (sat > 0.35)
    kit = kit | edge                                        # the red rim round the shirt goes too
    out = photo.copy()
    parts = {"shirt": kit & (yy < k["waist"]), "shorts": kit & (yy >= k["waist"]) & (yy < k["hem"]), "socks": kit & (yy >= k["hem"])}
    for nm, part in parts.items():
        if not part.any(): continue
        spec = k[nm]; sh = shade(part)[..., None]
        col = np.broadcast_to(hexrgb(spec["colour"]), out.shape).copy()
        if spec.get("stripes"):
            sw = spec.get("stripe_w", 0.4) * fw
            idx = (np.floor((xx - cx) / sw + 0.5) % 2).astype(int)
            col = np.where(idx[..., None] == 1, hexrgb(spec["stripes"]), col)
        if spec.get("sleeves"):
            col = np.where((np.abs(xx - cx) > spec.get("sleeve_from", 1.05) * fw)[..., None], hexrgb(spec["sleeves"]), col)
        bright = float(hexrgb(spec["colour"]).mean()) / 255
        if bright > 0.8:                                        # white: folds as grey, lit parts stay white
            new = np.clip(col * (0.30 + 0.62 * np.clip(sh, 0.3, 1.45)), 0, 255)
        else:                                                   # colours: never lighter than ~1.15x (no pink claret)
            new = np.clip(col * np.clip(sh, 0.35, 1.15), 0, 255)
        out[part] = new[part]
    ys, xs = np.where(own)
    x0, x1 = max(0, xs.min() - 20), min(W, xs.max() + 20); y0, y1 = max(0, int(fy - fw)), min(H, ys.max() + 20)
    Image.fromarray(out[y0:y1, x0:x1].astype(np.uint8)).save(f"{REC}/paint/{p['name']}.png")
    used[p["name"]] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]
    print(f"{p['name']:<10} kit px {int(kit.sum()):>7}  crop {used[p['name']]}")
json.dump(used, open(REC + "/paint/crops.json", "w"), indent=1)
