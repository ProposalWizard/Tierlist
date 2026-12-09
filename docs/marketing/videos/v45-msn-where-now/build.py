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
  {"name": "Messi", "badge": "badges/intermiami.png" or "retired",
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
POP = [0.5, 1.0]        # badge scale on the swap frame and the next
GREY = [0.5, 1.0]       # how grey the player is on those frames


# ---------------------------------------------------------------- badges
def retired_shield(size=600):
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
def body_mask(photo_np, box, chest=None, size=None):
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
        m[y0 + int(0.04 * (y1 - y0)):min(y1, cy + int(0.9 * s)),
          max(x0, cx - int(0.28 * s)):min(x1, cx + int(0.28 * s))] = cv2.GC_FGD
        mode = cv2.GC_INIT_WITH_MASK
    else:
        mode = cv2.GC_INIT_WITH_RECT
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    bgr = photo_np[:, :, ::-1].copy()
    cv2.grabCut(bgr, m, (x0, y0, x1 - x0, y1 - y0), bgd, fgd, 4, mode)
    fg = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    if chest is not None and size and y1 > cy + 1.6 * s:   # legs: whole box minus grass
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
def make_music(path, bpm=120.0, dur=DUR, sr=44100, start=0.5):
    """Original upbeat instrumental: kick, clap, hats, bass, plucked chords
    (B minor - G - D - A), same tempo and energy as the reference bed."""
    n = int(dur * sr)
    out = np.zeros(n, np.float32)
    beat = 60.0 / bpm
    rng = np.random.default_rng(7)
    t_all = np.arange(n) / sr

    def add(sig, at):
        i = int(at * sr)
        if i >= n:
            return
        j = min(n, i + len(sig))
        out[i:j] += sig[: j - i]

    def kick():
        t = np.arange(int(0.35 * sr)) / sr
        f = 50 + 110 * np.exp(-t * 30)
        return (np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-t * 9)).astype(np.float32) * 0.9

    def clap():
        t = np.arange(int(0.25 * sr)) / sr
        nz = rng.standard_normal(len(t)).astype(np.float32)
        env = np.exp(-t * 22) + 0.6 * np.exp(-np.maximum(t - 0.012, 0) * 30) * (t > 0.012)
        nz = np.convolve(nz, np.ones(3) / 3, "same")
        return nz * env * 0.35

    def hat(open_=False):
        t = np.arange(int((0.18 if open_ else 0.05) * sr)) / sr
        nz = rng.standard_normal(len(t)).astype(np.float32)
        nz = np.diff(np.concatenate([[0], nz]))            # bright
        return nz * np.exp(-t * (14 if open_ else 70)) * 0.12

    def tone(freq, length, kind="pluck", amp=0.2):
        t = np.arange(int(length * sr)) / sr
        if kind == "bass":
            s = np.sign(np.sin(2 * np.pi * freq * t)) * 0.5 + np.sin(2 * np.pi * freq * t)
            s = np.convolve(s, np.ones(24) / 24, "same")
            env = np.minimum(1, t * 200) * np.exp(-t * 3)
        else:
            s = sum(np.sin(2 * np.pi * freq * k * t + k) / k ** 1.3 for k in range(1, 6))
            env = np.minimum(1, t * 400) * np.exp(-t * 6)
        return (s * env * amp).astype(np.float32)

    midi = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    prog = [(47, [59, 62, 66]), (43, [59, 62, 67]), (38, [57, 62, 66]), (45, [57, 61, 64])]
    bar = 4 * beat
    b = 0
    tpos = start
    while tpos < dur:
        root, chord = prog[(b // 4) % 4] if False else prog[b % 4]
        for k in range(4):                                   # 4 beats a bar
            at = tpos + k * beat
            add(kick(), at)
            if k in (1, 3):
                add(clap(), at)
            add(hat(), at + beat / 2)
            add(hat(), at + beat / 4 * 3) if k == 3 else None
            add(tone(midi(root), beat * 0.45, "bass", 0.32), at)
            add(tone(midi(root + 12), beat * 0.4, "bass", 0.18), at + beat / 2)
        for k, at in enumerate([0, 0.75, 1.5, 2.5, 3.0]):    # pluck rhythm
            for m in chord:
                add(tone(midi(m + 12), beat * 0.6, "pluck", 0.07), tpos + at * beat)
        if b % 2 == 1:                                       # little lead fill
            for k, m in enumerate([chord[2] + 12, chord[1] + 12, chord[0] + 12, chord[1] + 12]):
                add(tone(midi(m + 12), beat * 0.3, "pluck", 0.05), tpos + 2 * beat + k * beat / 2)
        tpos += bar
        b += 1
    # soft lead-in so the first 0.5 s is not silent, fade out at the end
    out += (np.sin(2 * np.pi * midi(59) * t_all) * 0.03 * np.clip(1 - t_all / start, 0, 1)).astype(np.float32)
    fade = np.clip((dur - t_all) / 0.6, 0, 1)
    out *= fade
    out = np.tanh(out * 1.2) / np.tanh(1.2)
    out /= max(1e-6, np.abs(out).max() / 0.89)
    pcm = (out * 32767).astype(np.int16)
    st = np.stack([pcm, pcm], 1)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(sr)
        wf.writeframes(st.tobytes())


# ---------------------------------------------------------------- render
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--photo", required=True)
    ap.add_argument("--players", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--sheet", default=None, help="contact sheet path (frames every 1 s)")
    ap.add_argument("--retired-badge", default=None, help="save the drawn retired shield here")
    a = ap.parse_args()

    spec = json.load(open(a.players))
    crop, travel_px, sharpen = None, None, 0
    if isinstance(spec, dict):
        crop, travel_px = spec.get("crop"), spec.get("travel_px")
        sharpen = spec.get("sharpen", 0)
        spec = spec["players"]
    assert len(spec) == len(SWAPS), f"need {len(SWAPS)} players, got {len(spec)}"

    photo = Image.open(a.photo).convert("RGB")
    if crop:
        photo = photo.crop((0, crop[0], photo.width, crop[1]))
        for p in spec:
            p["chest"] = [p["chest"][0], p["chest"][1] - crop[0]]
            p["box"] = [p["box"][0], p["box"][1] - crop[0], p["box"][2], p["box"][3] - crop[0]]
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
    grey = np.repeat(grey[:, :, None], 3, 2) * 0.97 + 4      # same flat grey look

    shield = retired_shield()
    if a.retired_badge:
        shield.save(a.retired_badge)

    def pan_x(t):
        return x_start + travel * min(t, PAN_END) / PAN_END

    players = []
    for i, p in enumerate(spec):
        box = [v * k for v in p["box"]]
        cx, cy = p["chest"][0] * k, p["chest"][1] * k
        mask = body_mask(np.asarray(big), box, (cx, cy), p["size"] * k)
        src = shield if p["badge"] == "retired" else Image.open(p["badge"]).convert("RGBA")
        bw = int(p["size"] * k)
        bh = int(bw * src.height / src.width)
        b = with_shadow(src.resize((bw, bh), Image.LANCZOS))
        # swap time: the reference's, nudged so he is well on screen
        ts = SWAPS[i]
        for _ in range(200):
            sx = cx - pan_x(ts)
            if 0.12 * W <= sx <= 0.88 * W:
                break
            ts += 0.05 if sx > 0.88 * W else -0.05
            ts = min(max(ts, 0.2), DUR - 1.0)
        if not (0.0 <= cx - pan_x(ts) <= W):
            print(f"  WARNING: {p['name']} is off screen at his swap; check chest x / crop")
        players.append(dict(name=p["name"], mask=mask, badge=b, cx=cx, cy=cy,
                            f0=int(round(ts * FPS))))
        print(f"  {p['name']:<12} swap {ts:5.2f}s  badge {bw}px  ({p['badge']})")

    wav = os.path.splitext(a.out)[0] + ".music.wav"
    make_music(wav)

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
        for p in players:                                  # grey players
            d = f - p["f0"]
            if d < 0:
                continue
            g = GREY[min(d, len(GREY) - 1)]
            m = p["mask"][:, xi:x1, None] * g
            if m.max() > 0:
                img = img * (1 - m) + grey[:, xi:x1] * m
        if fr > 1e-3 and img.shape[1] > W:                # sub-pixel pan
            img = img[:, :W] * (1 - fr) + img[:, 1:W + 1] * fr
        frame = Image.fromarray(np.clip(img[:, :W], 0, 255).astype(np.uint8))
        for p in players:                                  # badges on top
            d = f - p["f0"]
            if d < 0:
                continue
            s = POP[min(d, len(POP) - 1)]
            bb = p["badge"]
            if s != 1.0:
                bb = bb.resize((max(1, int(bb.width * s)), max(1, int(bb.height * s))), Image.LANCZOS)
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
                        "fps=1,scale=270:480,drawtext=text='%{pts\\:hms}':fontcolor=yellow:fontsize=18:x=6:y=6:box=1:boxcolor=black@0.6,tile=9x2",
                        "-frames:v", "1", a.sheet], check=True)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
