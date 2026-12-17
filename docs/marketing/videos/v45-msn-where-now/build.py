#!/usr/bin/env python3
"""MSN Barca - where are they now (9:16 format remake).

Copies the format of a reference reel (.recordings/msn-ref/video.mp4):
one real team photo, a slow left-to-right pan, and one by one each
player turns grey and his CURRENT club badge pops onto his chest.
Retired players get a grey shield with a white standing figure.

Measured from the reference (30 fps, 17.0 s, 360x640):
  * pan: linear, 29.6 px/s at 360 px wide = 1.317 frame widths in total,
    moving from 0.0 s to 16.1 s, then it holds still to the end. No zoom,
    no vertical drift (phase correlation, dy = 0).
  * swaps (first frame the badge shows): 0.30 1.10 2.20 2.63 4.30 5.75
    8.20 10.10 11.55 13.20 14.60 s, in left-to-right pan order.
  * pop: frame 1 the badge is about 50 % size, frame 2 full size (no
    bounce). The same two frames the player goes black and white
    (half grey, then fully grey) and STAYS grey. The face is never
    covered; the badge sits on the chest (front row) or upper chest
    just under the chin (back row).
  * sound: music only, about 118-120 BPM, beats every 0.5 s from 0.58 s.
    No pop or whoosh on the swaps (no onsets off the beat grid).

Usage:
  python3 build.py --photo PHOTO.jpg --players players.json --out OUT.mp4
players.json: a list in pan order (left to right), each
  {"name": "Messi", "badge": "badges/intermiami.png" or "retired" or "free" (no club),
   "chest": [x, y], "size": badge_width_px,
   "box": [x0, y0, x1, y1]}      # all in PHOTO pixels; box = whole body
Optional top level: {"crop": [y0, y1], "travel_px": N, "sharpen": pct, "players": [...]}
crop = which rows of the photo fill the 1920 px height; travel_px = pan length in
output px when the team is wider than the reference's 1.32 screens; sharpen =
unsharp-mask strength for small photos.
Frames are streamed into ffmpeg (no frame dumps on disk).
"""
import argparse, json, math, os, subprocess, sys, wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H, FPS, DUR = 1080, 1920, 30, 17.0
PAN_END = 16.1          # s, pan stops here and holds
PAN_TRAVEL = 1.317      # frame widths
SWAPS = [0.30, 1.10, 2.20, 2.63, 4.30, 5.75, 8.20, 10.10, 11.55, 13.20, 14.60]
# v2 (frame by frame on the reference, Navas 0.27-0.33 s, Modric 14.63 s):
# frame 1 a tiny badge (~15 %) and no grey yet, frame 2 ~55 % and the player
# half grey, frame 3 full size and fully grey. The grey is soft and light
# (lifted blacks), not a hard black-and-white.
POP = [0.15, 0.55, 1.0]   # badge scale on the three frames
GREY = [0.0, 0.45, 1.0]   # how grey the player is on those frames
# v3: measured on the whole reference, the grey is a FLASH, not a state.
# Every player (retired or not) goes grey on his swap, holds ~0.7 s, then
# fades back to full colour over ~0.6 s (Vazquez: grey 1.07-1.77 s, colour
# again by 2.4 s; Navas, Kovacic, Kroos, Marcelo the same). So only one or
# two players are ever grey at once and the photo ends in full colour.
WIPE_F = 10      # frames: soft left-to-right grey wipe across the player, eased, ends on the note
HOLD_F = 20      # frames fully grey after the note
BACK_F = 18      # frames to fade back to colour
BADGE_F = 9      # frames: badge eases in (scale 0.6 -> 1.06 -> 1, fade in), ends on the note
BPM, BEAT0 = 120.0, 0.20  # our music grid; every badge lands on a note of it


# ---------------------------------------------------------------- badges
def retired_shield(size=600, figure=True):
    """Grey shield, white rim, white standing man in a suit (drawn here)."""
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    def shield(inset):
        top, bot = S * 0.06 + inset, S * 0.96 - inset
        l, r = S * 0.10 + inset, S * 0.90 - inset
        pts = [(l, top + S * 0.05), (S / 2, top), (r, top + S * 0.05)]
        for k in range(0, 31):                    # curved sides to a point
            t = k / 30
            x = r - (r - S / 2) * (t ** 1.6)
            y = top + S * 0.05 + (bot - top - S * 0.05) * t
            pts.append((x, y))
        for k in range(30, -1, -1):
            t = k / 30
            x = l + (S / 2 - l) * (t ** 1.6)
            y = top + S * 0.05 + (bot - top - S * 0.05) * t
            pts.append((x, y))
        return pts

    d.polygon(shield(0), fill=(236, 240, 243, 255))
    d.polygon(shield(S * 0.035), fill=(86, 101, 114, 255))
    d.polygon(shield(S * 0.06), fill=(236, 240, 243, 255))
    d.polygon(shield(S * 0.075), fill=(96, 112, 126, 255))
    if not figure:
        return im.resize((size, size), Image.LANCZOS)
    wh = (255, 255, 255, 255)
    cx = S / 2
    hr = S * 0.065                                    # head
    d.ellipse([cx - hr, S * 0.20, cx + hr, S * 0.20 + 2 * hr], fill=wh)
    body_top = S * 0.20 + 2 * hr + S * 0.01
    d.polygon([(cx - S * 0.12, body_top + S * 0.03), (cx + S * 0.12, body_top + S * 0.03),
               (cx + S * 0.10, S * 0.56), (cx - S * 0.10, S * 0.56)], fill=wh)
    d.rounded_rectangle([cx - S * 0.12, body_top, cx + S * 0.12, body_top + S * 0.08],
                        radius=S * 0.04, fill=wh)
    d.polygon([(cx - S * 0.025, body_top), (cx + S * 0.025, body_top),
               (cx, body_top + S * 0.12)], fill=(96, 112, 126, 255))   # tie gap
    d.polygon([(cx - S * 0.095, S * 0.55), (cx - S * 0.01, S * 0.55),
               (cx - S * 0.02, S * 0.80), (cx - S * 0.075, S * 0.80)], fill=wh)
    d.polygon([(cx + S * 0.01, S * 0.55), (cx + S * 0.095, S * 0.55),
               (cx + S * 0.075, S * 0.80), (cx + S * 0.02, S * 0.80)], fill=wh)
    return im.resize((size, size), Image.LANCZOS)


def free_shield(size=600):
    """v63 (Dec 2026, the Score 90 Monaco reel): a free agent gets the same grey
    shield with a white no-entry sign instead of the standing man."""
    S = size * 4
    im = retired_shield(S, figure=False)
    d = ImageDraw.Draw(im)
    cx, cy, r = S / 2, S * 0.46, S * 0.20
    d.ellipse([cx - r - S * 0.03, cy - r - S * 0.03, cx + r + S * 0.03, cy + r + S * 0.03], fill=(96, 112, 126, 255))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 255))
    d.ellipse([cx - r * 0.78, cy - r * 0.78, cx + r * 0.78, cy + r * 0.78], fill=(206, 40, 40, 255))
    d.rounded_rectangle([cx - r * 0.56, cy - r * 0.15, cx + r * 0.56, cy + r * 0.15], radius=r * 0.08, fill=(255, 255, 255, 255))
    return im.resize((size, size), Image.LANCZOS)


def with_shadow(badge):
    """Badge on a slightly larger canvas with a small soft drop shadow."""
    bw, bh = badge.size
    pad = int(bw * 0.12)
    can = Image.new("RGBA", (bw + 2 * pad, bh + 2 * pad), (0, 0, 0, 0))
    a = badge.split()[3]
    sh = Image.new("RGBA", badge.size, (0, 0, 0, 0))
    sh.putalpha(a.point(lambda v: int(v * 0.55)))
    off = max(2, int(bw * 0.025))
    can.alpha_composite(sh, (pad + off, pad + off))
    can = can.filter(ImageFilter.GaussianBlur(bw * 0.025))
    can.alpha_composite(badge, (pad, pad))
    return can


# ---------------------------------------------------------------- masks
def body_mask(photo_np, box, chest=None, size=None, legs=True):
    """Soft person mask inside box, by GrabCut (no download needed).
    A strip down the middle of the player (head to thighs) is marked as
    sure-player so GrabCut never drops the face or shirt; grass is never
    greyed (the pitch stays green, as in the reference)."""
    import cv2
    x0, y0, x1, y1 = [int(v) for v in box]
    h, w = photo_np.shape[:2]
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(w, x1), min(h, y1)
    m = np.full((h, w), cv2.GC_BGD, np.uint8)
    m[y0:y1, x0:x1] = cv2.GC_PR_BGD
    if chest is not None and size:
        cx, cy, s = int(chest[0]), int(chest[1]), int(size)
        cv2.ellipse(m, (cx, (y0 + y1) // 2), (int((x1 - x0) * 0.42), int((y1 - y0) * 0.5)),
                    0, 0, 360, cv2.GC_PR_FGD, -1)
        m[:y0, :] = cv2.GC_BGD; m[y1:, :] = cv2.GC_BGD
        m[:, :x0] = cv2.GC_BGD; m[:, x1:] = cv2.GC_BGD
        top = y0 + int(0.04 * (y1 - y0)) if legs else max(y0, cy - int(0.4 * s))
        m[top:min(y1, cy + int(0.9 * s)),
          max(x0, cx - int(0.28 * s)):min(x1, cx + int(0.28 * s))] = cv2.GC_FGD
        mode = cv2.GC_INIT_WITH_MASK
    else:
        mode = cv2.GC_INIT_WITH_RECT
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    bgr = photo_np[:, :, ::-1].copy()
    cv2.grabCut(bgr, m, (x0, y0, x1 - x0, y1 - y0), bgd, fgd, 4, mode)
    fg = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    if False:  # v3: no box fill for legs (it left straight edges); GrabCut outline only   # legs: whole box minus grass
        pad = int((x1 - x0) * 0.08)
        fg[cy + int(1.3 * s):y1, x0 + pad:x1 - pad] = 255
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    grass = (hsv[:, :, 0] > 30) & (hsv[:, :, 0] < 85) & (hsv[:, :, 1] > 60)
    grass[: int(h * 0.55)] = False
    fg[grass] = 0
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    fg = cv2.GaussianBlur(fg, (0, 0), 2.0)
    return fg.astype(np.float32) / 255.0


# ---------------------------------------------------------------- music
def poly_masks(spec, size, k, front_order, cache_dir=None, check_path=None, photo=None):
    """v4: one hand-drawn polygon per player (photo px). Overlaps go to the
    front row (later in front_order wins among the front row), then every mask
    is shrunk 2 photo px and feathered (~5 photo px), so grey never crosses
    onto a neighbour. Returns {name: float mask at output size}."""
    import cv2
    w, h = size                                           # output (big) size
    hard = {}
    for p in spec:
        m = np.zeros((h, w), np.uint8)
        cv2.fillPoly(m, [np.round(np.array(p["poly"], np.float32) * k).astype(np.int32)], 1, cv2.LINE_AA)
        for c in p.get("cut", []):                        # e.g. the pennant
            cv2.fillPoly(m, [np.round(np.array(c, np.float32) * k).astype(np.int32)], 0)
        hard[p["name"]] = m
    names = [p["name"] for p in spec]
    front = [n for n in front_order if n in hard]
    back = [n for n in names if n not in front]
    taken = np.zeros((h, w), np.uint8)
    for i, n in enumerate(front):                         # later in the list stands in front
        for later in front[i + 1:]:
            hard[n] = hard[n] & (1 - hard[later])
    for n in front:
        taken |= hard[n]
    for n in back:
        hard[n] = hard[n] & (1 - taken)
    if photo is not None:                                 # the polygons are hand-drawn: trim the
        hsv = cv2.cvtColor(np.asarray(photo.resize((w, h), Image.BILINEAR))[:, :, ::-1].copy(),
                           cv2.COLOR_BGR2HSV)             # grass that shows between legs
        grass = ((hsv[:, :, 0] >= 33) & (hsv[:, :, 0] <= 85) & (hsv[:, :, 1] >= 60) & (hsv[:, :, 2] >= 70)).astype(np.uint8)
        grass[: int(0.6 * h)] = 0                         # pitch only (below the advertising boards)
        grass = cv2.morphologyEx(grass, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        for n in names:
            hard[n] = hard[n] & (1 - grass)
    er = max(1, int(round(2 * k)))
    kern = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * er + 1, 2 * er + 1))
    out = {}
    for n in names:
        m = cv2.erode(hard[n], kern).astype(np.float32)
        out[n] = cv2.GaussianBlur(m, (0, 0), 2.0 * k)    # soft edge, about 5 photo px wide
        if cache_dir:
            os.makedirs(cache_dir, exist_ok=True)
            Image.fromarray((out[n] * 255).astype(np.uint8)).resize(
                (int(round(w / k)), int(round(h / k))), Image.LANCZOS).save(
                os.path.join(cache_dir, n.replace(" ", "_") + ".png"))
    if check_path is not None and photo is not None:  # each mask tinted a different colour
        cols = [(255, 60, 60), (60, 255, 60), (60, 120, 255), (255, 255, 60), (255, 60, 255), (60, 255, 255),
                (255, 150, 40), (150, 80, 255), (40, 255, 150), (255, 255, 255), (255, 120, 180)]
        o = np.asarray(photo, np.float32).copy()
        small = (photo.width, photo.height)
        for i, n in enumerate(names):
            m = np.asarray(Image.fromarray((out[n] * 255).astype(np.uint8)).resize(small, Image.LANCZOS),
                           np.float32)[..., None] / 255 * 0.55
            o = o * (1 - m) + np.array(cols[i % len(cols)], np.float32) * m
        Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(check_path, quality=95)
    return out


def make_music(path, accents=(), bpm=BPM, dur=DUR, sr=44100, start=BEAT0):
    """Original calm melodic bed in the reference's tone: 120 BPM, no drums,
    no bass, a soft mid-range keys melody moving in eighth notes over gentle
    chords (E minor - C - G - D), warm (little top end), sustained notes.
    Every time in `accents` gets a stronger, higher melody note with its
    chord, so each badge lands on a note. Our own notes; no reference audio."""
    n = int(dur * sr)
    out = np.zeros(n, np.float32)
    half = 60.0 / bpm
    t_all = np.arange(n) / sr
    midi = lambda m: 440.0 * 2 ** ((m - 69) / 12)

    def add(sig, at):
        i = int(round(at * sr))
        if i >= n or i + len(sig) <= 0:
            return
        a0 = max(0, -i); i = max(0, i)
        j = min(n, i + len(sig) - a0)
        out[i:j] += sig[a0:a0 + j - i]

    def keys(m, length, amp):
        """Soft electric-piano: sine + quiet bell partial, gentle attack."""
        f = midi(m)
        t = np.arange(int(length * sr)) / sr
        s = (np.sin(2 * np.pi * f * t + 0.6 * np.sin(2 * np.pi * f * t) * np.exp(-t * 6))
             + 0.18 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 4)
             + 0.05 * np.sin(2 * np.pi * 3.5 * f * t) * np.exp(-t * 9))
        env = np.minimum(1, t / 0.012) * np.exp(-t * 2.2)
        return (s * env * amp).astype(np.float32)

    def pad(ms, length, amp):
        t = np.arange(int(length * sr)) / sr
        s = sum(np.sin(2 * np.pi * midi(m) * t) + 0.3 * np.sin(2 * np.pi * midi(m) * 1.003 * t)
                for m in ms)
        env = np.minimum(1, t / 0.25) * np.minimum(1, (length - t) / 0.3)
        return (s * env * amp).astype(np.float32)

    # E minor - C - G - D, one chord per 4 s; a melody note on every beat (0.5 s)
    chords = [[52, 55, 59], [48, 52, 55], [55, 59, 62], [50, 54, 57]]
    lines = [[71, 67, 64, 67, 71, 74, 72, 71],     # over Em
             [72, 67, 64, 67, 72, 76, 74, 72],     # over C
             [74, 71, 67, 71, 74, 79, 78, 74],     # over G
             [74, 69, 66, 69, 74, 78, 76, 74]]     # over D
    accents = sorted(accents)
    k = 0
    while start + k * half < dur:
        at = start + k * half
        c = (k // 8) % 4
        if k % 8 == 0:
            add(pad([m + 12 for m in chords[c]], 8 * half + 0.3, 0.020), at)
            add(keys(chords[c][0], 1.6, 0.10), at)
        is_acc = any(abs(at - a) < 0.02 for a in accents)
        m = lines[c][k % 8]
        if is_acc:                                 # the badge note: up an octave step, louder, with its chord
            add(keys(chords[c][2] + 24, 1.4, 0.24), at)
            for cm in chords[c]:
                add(keys(cm + 12, 1.2, 0.07), at)
        else:
            add(keys(m, 0.9, 0.14 if k % 2 == 0 else 0.10), at)
        k += 1
    out += (np.sin(2 * np.pi * midi(64) * t_all) * 0.02 * np.clip(1 - t_all / max(start, 0.05), 0, 1)).astype(np.float32)
    # a little room: two short echoes, then soften the top end
    for d, g in ((0.09, 0.22), (0.23, 0.12)):
        sh = int(d * sr)
        out[sh:] += out[:-sh] * g
    out = np.convolve(out, np.ones(6) / 6, "same").astype(np.float32)
    out *= np.clip((dur - t_all) / 0.6, 0, 1)
    out = np.tanh(out * 1.1) / np.tanh(1.1)
    out /= max(1e-6, np.abs(out).max() / 0.89)
    pcm = (out * 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(sr)
        wf.writeframes(np.stack([pcm, pcm], 1).tobytes())


# ---------------------------------------------------------------- render
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--photo", required=True)
    ap.add_argument("--players", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--sheet", default=None, help="contact sheet path (frames every 1 s)")
    ap.add_argument("--retired-badge", default=None, help="save the drawn retired shield here")
    ap.add_argument("--sheet-fps", type=float, default=1.0)
    ap.add_argument("--mask-check", default=None, help="save the tinted mask check image here")
    ap.add_argument("--mask-only", action="store_true", help="stop after the masks")
    ap.add_argument("--sheet-end", type=float, default=None, help="only this many seconds in the sheet")
    a = ap.parse_args()

    spec = json.load(open(a.players))
    crop, travel_px, sharpen = None, None, 0
    spec_front = []
    if isinstance(spec, dict):
        crop, travel_px = spec.get("crop"), spec.get("travel_px")
        sharpen = spec.get("sharpen", 0)
        spec_front = spec.get("front_order", [])
        spec = spec["players"]
    assert len(spec) == len(SWAPS), f"need {len(SWAPS)} players, got {len(spec)}"

    photo = Image.open(a.photo).convert("RGB")
    if crop:
        photo = photo.crop((0, crop[0], photo.width, crop[1]))
        for p in spec:
            p["chest"] = [p["chest"][0], p["chest"][1] - crop[0]]
            p["box"] = [p["box"][0], p["box"][1] - crop[0], p["box"][2], p["box"][3] - crop[0]]
            for key in ("poly",):
                if key in p:
                    p[key] = [[x, y - crop[0]] for x, y in p[key]]
            p["cut"] = [[[x, y - crop[0]] for x, y in c] for c in p.get("cut", [])]
    k = H / photo.height                                  # photo px -> output px
    big = photo.resize((round(photo.width * k), H), Image.LANCZOS)
    if sharpen:                       # a small photo blown up to 1920 tall goes soft
        big = big.filter(ImageFilter.UnsharpMask(radius=2.5, percent=int(sharpen), threshold=2))
    BW = big.width
    # start with the first player about a fifth of the way in, as the reference
    x_start = min(max(0.0, spec[0]["chest"][0] * k - 0.22 * W), max(0.0, BW - W))
    travel = min(travel_px or PAN_TRAVEL * W, BW - W - x_start)
    print(f"photo {photo.size} -> {BW}x{H}, pan {travel:.0f}px")

    base = np.asarray(big, np.float32)
    grey = base @ np.array([0.299, 0.587, 0.114], np.float32)
    grey = np.repeat(grey[:, :, None], 3, 2) * 0.80 + 34     # soft, light grey (as the reference)

    shield = retired_shield()
    if a.retired_badge:
        shield.save(a.retired_badge)

    def pan_x(t):
        return x_start + travel * min(t, PAN_END) / PAN_END

    pm = None
    if all("poly" in p for p in spec):
        pm = poly_masks(spec, (BW, H), k, spec_front,
                        cache_dir=os.path.join(os.path.dirname(os.path.abspath(a.players)), "masks"),
                        check_path=a.mask_check, photo=photo)
        if a.mask_only:
            return
    players = []
    for i, p in enumerate(spec):
        box = [v * k for v in p["box"]]
        cx, cy = p["chest"][0] * k, p["chest"][1] * k
        if pm is not None:
            mask = pm[p["name"]]
        else:
            mask = body_mask(np.asarray(big), box, (cx, cy), p["size"] * k,
                             legs=p.get("row", "front") == "front")
        if pm is None and p.get("exclude") or p.get("not_hue"):
            import cv2
            keep = np.ones_like(mask)
            for ex in p.get("exclude", []):               # e.g. the pennant
                x0e, y0e, x1e, y1e = [int(v * k) for v in ex]
                keep[y0e:y1e, x0e:x1e] = 0
            if p.get("not_hue"):                          # e.g. the keeper's light-blue kit
                lo, hi, smin, vmin = p["not_hue"]           # hue range, and (sat >= smin or val >= vmin)
                hsv = cv2.cvtColor(np.asarray(big)[:, :, ::-1].copy(), cv2.COLOR_BGR2HSV)
                hit = (hsv[:, :, 0] >= lo) & (hsv[:, :, 0] <= hi)
                hit = (hit & ((hsv[:, :, 1] >= smin) | (hsv[:, :, 2] >= vmin))).astype(np.uint8)
                hit = cv2.morphologyEx(hit, cv2.MORPH_OPEN, np.ones((11, 11), np.uint8))  # drop specks
                keep[hit > 0] = 0
            keep = cv2.GaussianBlur(keep, (0, 0), 6)      # no hard edges
            mask = mask * keep
        src = (shield if p["badge"] == "retired" else free_shield() if p["badge"] == "free"
               else Image.open(p["badge"]).convert("RGBA"))
        bw = int(p["size"] * k)
        bh = int(bw * src.height / src.width)
        b = with_shadow(src.resize((bw, bh), Image.LANCZOS))
        # swap time: the reference's, nudged so he is well on screen
        half = 60.0 / BPM                                 # snap to our beat grid
        ts = BEAT0 + round((SWAPS[i] - BEAT0) / half) * half
        for _ in range(200):
            sx = cx - pan_x(ts)
            if 0.12 * W <= sx <= 0.88 * W:
                break
            ts += half if sx > 0.88 * W else -half
            ts = min(max(ts, 0.2), DUR - 1.0)
        if not (0.0 <= cx - pan_x(ts) <= W):
            print(f"  WARNING: {p['name']} is off screen at his swap; check chest x / crop")
        if "beat" in p:                                   # hand-picked landing time
            ts = float(p["beat"])
        land = int(round(ts * FPS))                       # full-size frame = the note
        players.append(dict(name=p["name"], mask=mask, badge=b, cx=cx, cy=cy,
                            row=p.get("row", "front"), bx0=box[0], bx1=box[2],
                            land=land, f0=land - BADGE_F, land_t=land / FPS))
        print(f"  {p['name']:<12} swap {ts:5.2f}s  badge {bw}px  ({p['badge']})")

    # depth: the front row stands in front of the back row
    front = np.zeros_like(players[0]["mask"])
    for pl in players:
        if pl["row"] == "front":
            front = np.maximum(front, pl["mask"])
    for pl in players:
        if pl["row"] == "back" and pm is None:          # polygon masks are already resolved
            pl["mask"] = pl["mask"] * (1 - front)

    def ease(u):
        u = min(max(u, 0.0), 1.0)
        return u * u * (3 - 2 * u)

    def grey_amount(pl, f):
        """(wipe progress 0..1 or None when done, overall amount 0..1)"""
        L = pl["land"]
        if f < L - WIPE_F or f > L + HOLD_F + BACK_F:
            return None, 0.0
        if f <= L:
            return ease((f - (L - WIPE_F)) / WIPE_F), 1.0
        if f <= L + HOLD_F:
            return None, 1.0
        return None, 1.0 - ease((f - L - HOLD_F) / BACK_F)

    def badge_state(pl, f):
        """(scale, opacity) or None before it starts"""
        d = f - pl["f0"]
        if d < 0:
            return None
        u = min(1.0, d / BADGE_F)
        if u >= 1.0:
            return 1.0, 1.0
        # ease-out-back: 0.6 -> about 1.06 -> 1
        c = 1.7
        e = 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2
        return 0.6 + 0.4 * e, min(1.0, u / 0.6)

    wav = os.path.splitext(a.out)[0] + ".music.wav"
    make_music(wav, accents=[pl["land_t"] for pl in players])
    for pl in players:
        print(f"  {pl['name']:<12} badge lands {pl['land_t']:.3f}s, note at "
              f"{BEAT0 + round((pl['land_t'] - BEAT0) * BPM / 60) * 60 / BPM:.3f}s")

    nfr = int(DUR * FPS)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav,
           "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", a.out]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(nfr):
        t = f / FPS
        x = pan_x(t)
        xi = int(math.floor(x)); fr = x - xi
        x1 = min(xi + W + 1, BW)
        img = base[:, xi:x1].copy()
        for p in players:                                  # grey flash
            prog, amt = grey_amount(p, f)
            if amt <= 0:
                continue
            m = p["mask"][:, xi:x1] * amt
            if prog is not None:                           # soft wipe, left to right
                feather = 0.35 * (p["bx1"] - p["bx0"])
                front_x = p["bx0"] - feather + prog * (p["bx1"] - p["bx0"] + 2 * feather)
                cols = np.arange(xi, x1, dtype=np.float32)
                m = m * np.clip((front_x - cols) / feather, 0, 1)[None, :]
            if m.max() > 0:
                m = m[:, :, None]
                img = img * (1 - m) + grey[:, xi:x1] * m
        if fr > 1e-3 and img.shape[1] > W:                # sub-pixel pan
            img = img[:, :W] * (1 - fr) + img[:, 1:W + 1] * fr
        frame = Image.fromarray(np.clip(img[:, :W], 0, 255).astype(np.uint8))
        for p in players:                                  # badges on top
            st = badge_state(p, f)
            if st is None:
                continue
            s, op = st
            bb = p["badge"]
            if s != 1.0:
                bb = bb.resize((max(1, int(bb.width * s)), max(1, int(bb.height * s))), Image.LANCZOS)
            if op < 1.0:
                bb = bb.copy(); bb.putalpha(bb.split()[3].point(lambda v: int(v * op)))
            px, py = int(p["cx"] - x - bb.width / 2), int(p["cy"] - bb.height / 2)
            if px > W or px + bb.width < 0:
                continue
            frame.paste(bb, (px, py), bb)
        ff.stdin.write(frame.tobytes())
    ff.stdin.close()
    ff.wait()
    os.remove(wav)
    if a.sheet:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.out, "-vf",
                        (f"trim=end={a.sheet_end}," if a.sheet_end else "") +
                        f"fps={a.sheet_fps},scale=270:480,drawtext=text='%{{pts\\:hms}}':fontcolor=yellow:fontsize=18:x=6:y=6:box=1:boxcolor=black@0.6,"
                        + (f"tile=6x{math.ceil(a.sheet_end * a.sheet_fps / 6)}" if a.sheet_end else "tile=9x2"),
                        "-frames:v", "1", a.sheet], check=True)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
