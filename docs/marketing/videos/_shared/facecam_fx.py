"""Facecam effects kit for Knowitball YouTube long videos (16:9, 1920x1080, 30 fps).

README
======
Harry, 9 Dec 2026: "these could also help with making facecam sections more interesting
in the edit". The ideas come from a TikTok of 20 code-built effects on a talking head
(.recordings/ref-facecam-fx/). We copy the IDEA of each effect, not its graphics.

Every effect is one call: clip in, clip out. Times are seconds into THAT clip. The clip's
own sound is kept. Frames are streamed through ffmpeg (nothing is saved as PNGs).

    import sys; sys.path.insert(0, "docs/marketing/videos/_shared")
    import facecam_fx as fx
    C = ".recordings/haaland-long/facecam_03.mp4"

    # 1. Person matte (the base). Cached next to the clip as facecam_03.matte.mp4 (grey).
    #    Every other effect calls it for you; call it yourself only to check it.
    fx.person_matte(C)
    fx.matte_check(C, "matte_check.mp4")                       # him on green + the matte, to eyeball it

    # 2. Graphic behind him: slides in at 2.0 s, slides out at 6.0 s.
    fx.graphic_behind(C, "o2.mp4", fx.stat_card("36", "PREMIER LEAGUE GOALS", "2022/23"), start=2.0, end=6.0)
    fx.graphic_behind(C, "o2.mp4", "lockbox.png", start=2.0, end=6.0, cx=0.5, height=0.9)   # any image

    # 3. Head stack: each word drops onto his head at its own time.
    fx.head_stack(C, "o3.mp4", ["BENZEMA", "MESSI", "VAN NISTELROOY", "MULLER"], times=[1.0, 1.6, 2.2, 2.8], end=6.0)

    # 4. Clone row: faded, time-delayed copies of him slide out either side.
    fx.clone_row(C, "o4.mp4", start=1.0, end=4.0, n=4)

    # 5. Impact frame: 3 frames of black/white ink + a big word at 3.2 s.
    fx.impact_frame(C, "o5.mp4", at=3.2, word="RECORD")

    # 6. Paper tear: the facecam tears open at 4.0 s onto the next shot (image or clip).
    fx.paper_tear(C, "o6.mp4", next_shot="pitch.png", at=4.0, dur=0.7, tail=2.0)

    # 7. Dolly zoom: the room rushes at him while he holds his size, 2.0 s to 3.5 s.
    fx.dolly_zoom(C, "o7.mp4", start=2.0, end=3.5, amount=1.3)

    # Chain effects by feeding one output into the next call (the matte is re-made per file,
    # so put the matte-free ones, paper tear, last).

Command line (one effect per call):
    python3 facecam_fx.py matte CLIP
    python3 facecam_fx.py stack CLIP OUT 1.0,1.6,2.2 BENZEMA MESSI "VAN NISTELROOY"
    python3 facecam_fx.py impact CLIP OUT 3.2 RECORD
    python3 facecam_fx.py clones CLIP OUT 1.0 4.0
    python3 facecam_fx.py behind CLIP OUT IMAGE 2.0 6.0
    python3 facecam_fx.py tear CLIP OUT NEXT 4.0
    python3 facecam_fx.py dolly CLIP OUT 2.0 3.5
    python3 facecam_fx.py demo           # rebuilds .recordings/facecam-fx/demo.mp4 from the test clip

The matte: mediapipe "selfie segmenter" (Google, Apache-2.0, model auto-downloaded to
.recordings/facecam-fx/models/), run at 640 px wide (the model alone ~75 frames/s here; with the clean-up and
file writing ~14 frames/s, so a 10-minute facecam takes ~20 minutes once), then
cleaned: stray blobs dropped, smoothed over time where the picture is still (no flicker),
snapped to the real edges with a guided filter at half size. Needs `pip install mediapipe`
and the GLES library (`apt-get install libgles2`).
Look at a matte with matte_check() before trusting it on a new background or new lighting.
"""
from __future__ import annotations

import json
import math
import os
import subprocess
import sys
import urllib.request
from collections import deque

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
WORK = os.path.join(REPO, ".recordings", "facecam-fx")
FONT_XB = os.path.join(REPO, ".recordings", "fonts", "Poppins-ExtraBold.ttf")
MODEL_URL = ("https://storage.googleapis.com/mediapipe-models/image_segmenter/"
             "selfie_segmenter/float16/latest/selfie_segmenter.tflite")
MODEL = os.path.join(WORK, "models", "selfie_segmenter.tflite")

# House colours (same as the explainer: v32 core_long.py)
WHITE, DARK, GREEN, YEL, RED = (255, 255, 255), (8, 12, 18), (52, 208, 88), (255, 214, 40), (232, 40, 56)
CREAM, INK = (244, 238, 224), (10, 10, 12)


# ------------------------------------------------------------------ video in / out
def probe(path):
    """Width, height, fps, frame count and duration of a video."""
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets",
                        "-show_entries", "stream=width,height,r_frame_rate,nb_read_packets:format=duration",
                        "-of", "json", path], capture_output=True, text=True, check=True)
    j = json.loads(r.stdout); s = j["streams"][0]
    a, b = s["r_frame_rate"].split("/")
    return dict(w=int(s["width"]), h=int(s["height"]), fps=float(a) / float(b),
                n=int(s.get("nb_read_packets", 0)), dur=float(j["format"]["duration"]))


def frames(path, size=None, gray=False, fps=None):
    """Yield every frame as uint8 numpy (RGB, or grey), streamed. size=(w,h) scales+crops to fill."""
    vf = []
    if size:
        w, h = size
        vf.append(f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h}")
    if fps:
        vf.append(f"fps={fps}")
    info = probe(path); w, h = size or (info["w"], info["h"])
    ch = 1 if gray else 3
    cmd = ["ffmpeg", "-v", "error", "-i", path] + (["-vf", ",".join(vf)] if vf else []) + \
          ["-f", "rawvideo", "-pix_fmt", "gray" if gray else "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=w * h * ch * 4)
    try:
        while True:
            buf = p.stdout.read(w * h * ch)
            if len(buf) < w * h * ch:
                break
            a = np.frombuffer(buf, np.uint8)
            yield a.reshape(h, w) if gray else a.reshape(h, w, 3)
    finally:
        if p.poll() is None:          # stopped early: end ffmpeg quietly (no "broken pipe" noise)
            p.kill()
        p.stdout.close(); p.wait()


class Writer:
    """Pipe frames into an H.264 mp4. audio=a file whose sound is laid under it (optional)."""

    def __init__(self, out, w, h, fps=30, audio=None, gray=False, crf=18):
        self.w, self.h, self.gray = w, h, gray
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray" if gray else "rgb24",
               "-s", f"{w}x{h}", "-r", str(fps), "-i", "-"]
        if audio:
            cmd += ["-i", audio, "-map", "0:v", "-map", "1:a?", "-c:a", "aac", "-b:a", "160k", "-shortest"]
        cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf),
                "-pix_fmt", "gray" if gray else "yuv420p", "-movflags", "+faststart", out]
        self.p = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    def write(self, f):
        f = np.asarray(f)
        if f.dtype != np.uint8:
            f = np.clip(f, 0, 255).astype(np.uint8)
        self.p.stdin.write(np.ascontiguousarray(f).tobytes())

    def close(self):
        self.p.stdin.close(); self.p.wait()

    def __enter__(self): return self
    def __exit__(self, *a): self.close()


# ------------------------------------------------------------------ easing + small helpers
def clamp01(x): return max(0.0, min(1.0, x))
def ease_out_cubic(u): u = clamp01(u); return 1 - (1 - u) ** 3
def ease_in_out(u): u = clamp01(u); return u * u * (3 - 2 * u)
def ease_in_quad(u): u = clamp01(u); return u * u
def ease_out_back(u, s=1.4):
    u = clamp01(u) - 1; return 1 + (s + 1) * u ** 3 + s * u ** 2


def font(size, path=FONT_XB):
    return ImageFont.truetype(path, int(size))


def pil_rgba(src):
    """A path, PIL image or numpy array -> PIL RGBA."""
    if isinstance(src, Image.Image):
        return src.convert("RGBA")
    if isinstance(src, np.ndarray):
        return Image.fromarray(src).convert("RGBA")
    return Image.open(src).convert("RGBA")


def paste_layer(H, W, img_rgb, img_a, x, y):
    """Place an (h,w,3)+(h,w) layer at top-left (x,y) on an empty full frame, clipped. -> rgb, a."""
    x, y = int(round(x)), int(round(y)); h, w = img_a.shape
    rgb = np.zeros((H, W, 3), np.float32); a = np.zeros((H, W), np.float32)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 > x0 and y1 > y0:
        rgb[y0:y1, x0:x1] = img_rgb[y0 - y:y1 - y, x0 - x:x1 - x]
        a[y0:y1, x0:x1] = img_a[y0 - y:y1 - y, x0 - x:x1 - x]
    return rgb, a


def over(bg, fg, a):
    """bg, fg float/uint8 (H,W,3); a float (H,W) 0..1."""
    a3 = a[..., None]
    return bg * (1 - a3) + fg * a3


# ------------------------------------------------------------------ 1. person matte
def _segmenter():
    import mediapipe as mp
    from mediapipe.tasks import python as mpt
    from mediapipe.tasks.python import vision
    if not os.path.exists(MODEL):
        os.makedirs(os.path.dirname(MODEL), exist_ok=True)
        urllib.request.urlretrieve(MODEL_URL, MODEL)
    opts = vision.ImageSegmenterOptions(base_options=mpt.BaseOptions(model_asset_path=MODEL),
                                        running_mode=vision.RunningMode.VIDEO, output_confidence_masks=True)
    return mp, vision.ImageSegmenter.create_from_options(opts)


def _drop_blobs(m):
    """Keep the person: the biggest blob and any blob at least 12% of its size."""
    hard = (m > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(hard, 8)
    if n <= 2:
        return m
    areas = st[1:, cv2.CC_STAT_AREA]; big = areas.max()
    keep = np.zeros(n, np.float32); keep[1:] = (areas >= 0.12 * big)
    km = keep[lab]
    km = cv2.dilate(km, np.ones((9, 9), np.uint8))          # let the soft edge of kept blobs survive
    km = cv2.GaussianBlur(km, (0, 0), 2)
    return m * np.clip(km, 0, 1)


def person_matte(clip, out=None, force=False, work_w=640):
    """Cut the person from the background on every frame. Returns the path of a grey mp4
    (white = person) cached next to the clip. Re-made only when the clip is newer."""
    out = out or os.path.splitext(clip)[0] + ".matte.mp4"
    if not force and os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(clip):
        return out
    info = probe(clip); W, H, fps = info["w"], info["h"], info["fps"]
    mp, seg = _segmenter()
    ww, wh = work_w, int(round(work_w * H / W))
    hw, hh = W // 2, H // 2
    prev = prev_g = None; last_ts = -1
    with Writer(out, W, H, fps, gray=True, crf=16) as wr:
        for i, f in enumerate(frames(clip)):
            small = cv2.resize(f, (ww, wh), interpolation=cv2.INTER_AREA)
            ts = max(last_ts + 1, int(round(i * 1000 / fps))); last_ts = ts
            r = seg.segment_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=small), ts)
            m = np.squeeze(r.confidence_masks[0].numpy_view()).astype(np.float32)
            m = _drop_blobs(m)
            # time smoothing: heavy where the picture is still (kills flicker), light where it moves
            g = cv2.GaussianBlur(cv2.cvtColor(small, cv2.COLOR_RGB2GRAY).astype(np.float32), (0, 0), 1.5)
            if prev is not None:
                diff = cv2.GaussianBlur(np.abs(g - prev_g), (0, 0), 3)
                k = np.clip(0.35 + diff / 10.0, 0.35, 1.0)
                m = prev + k * (m - prev)
            prev, prev_g = m, g
            # snap to real edges: guided filter at half size, guided by the picture
            guide = cv2.resize(f, (hw, hh), interpolation=cv2.INTER_AREA)
            up = cv2.resize(m, (hw, hh), interpolation=cv2.INTER_LINEAR)
            gf = cv2.ximgproc.guidedFilter(guide, up, 6, 1e-3)
            a = np.clip((gf - 0.3) / 0.4, 0, 1); a = a * a * (3 - 2 * a)      # firm edge, still soft
            a = cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR)
            wr.write(a * 255)
    try:
        seg.close()
    except Exception:
        pass
    return out


def mattes(clip):
    """Yield the cached matte of each frame as float32 0..1."""
    for m in frames(person_matte(clip), gray=True):
        yield m.astype(np.float32) / 255.0


def choke(a, px=2, soft=1.2):
    """Pull the matte edge in by px and re-soften it: stops a halo of the old background."""
    if px > 0:
        a = cv2.erode(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * px + 1, 2 * px + 1)))
    return cv2.GaussianBlur(a, (0, 0), soft) if soft else a


def decontam(f, a, k=21):
    """Replace colours in the soft edge with the person's own nearby colours (no old-wall fringe)."""
    f = f.astype(np.float32)
    core = (a > 0.92).astype(np.float32)
    num = cv2.blur(f * core[..., None], (k, k)); den = cv2.blur(core, (k, k))[..., None]
    est = num / np.maximum(den, 1e-4)
    band = ((a > 0.01) & (a < 0.92) & (den[..., 0] > 0.02)).astype(np.float32)[..., None]
    return f * (1 - band) + est * band


def cutout(f, a, px=2):
    """Person pixels + a clean alpha, ready to put over a new background."""
    return decontam(f, a), choke(a, px)


def head_track(clip, smooth=0.25):
    """Per frame: (head_x, head_top_y, head_width) from the matte, smoothed. Pixels of the clip."""
    out = []; s = None
    for a in mattes(clip):
        H, W = a.shape; q = cv2.resize(a, (W // 4, H // 4), interpolation=cv2.INTER_AREA) > 0.5
        rows = np.where(q.sum(1) > 2)[0]
        if len(rows) == 0:
            v = s if s is not None else (W / 2, H * 0.15, W * 0.12)
        else:
            top = rows[0]; band = q[top:top + max(3, H // 4 // 8)]
            xs = np.where(band.any(0))[0]
            hx = xs.mean() if len(xs) else W / 8
            r2 = q[min(top + H // 4 // 10, q.shape[0] - 1)]; xs2 = np.where(r2)[0]
            hw = (xs2.max() - xs2.min()) if len(xs2) else W / 32
            # the head is the part of the silhouette near the top: keep its width sane
            v = (hx * 4, top * 4, float(np.clip(hw * 4, W * 0.06, W * 0.22)))
        s = v if s is None else tuple(p + smooth * (c - p) for p, c in zip(s, v))
        out.append(s)
    return out


def matte_check(clip, out, bg=GREEN):
    """Him cut out on a flat colour, the raw matte in the corner. For eyeballing the edge."""
    info = probe(clip); W, H = info["w"], info["h"]
    plate = np.empty((H, W, 3), np.float32); plate[:] = bg
    with Writer(out, W, H, info["fps"], audio=clip) as wr:
        for f, a in zip(frames(clip), mattes(clip)):
            fg, ca = cutout(f, a)
            o = over(plate, fg, ca)
            pip = cv2.resize(a, (W // 4, H // 4))[..., None] * 255
            o[24:24 + H // 4, W - W // 4 - 24:W - 24] = pip
            wr.write(o)
    return out


# ------------------------------------------------------------------ cards to put behind him
def stat_card(big, small, kicker="", w=980, h=760, colour=YEL):
    """A big-number card: dark panel, yellow number, white Tifo line under it."""
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=46, fill=DARK + (255,))
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=46, outline=GREEN + (255,), width=10)
    fs = 420
    while d.textlength(big, font=font(fs)) > w - 120:
        fs -= 10
    f = font(fs); bb = d.textbbox((0, 0), big, font=f)
    d.text(((w - (bb[2] - bb[0])) / 2 - bb[0], 70 - bb[1] + (440 - (bb[3] - bb[1])) / 2), big, font=f, fill=colour)
    fs2 = 74
    while d.textlength(small, font=font(fs2)) > w - 140:
        fs2 -= 2
    f2 = font(fs2); tw = d.textlength(small, font=f2)
    y2 = h - 230
    d.rectangle([(w - tw) / 2 - 26, y2 - 8, (w + tw) / 2 + 26, y2 + fs2 * 1.25], fill=WHITE + (255,))
    d.text(((w - tw) / 2, y2), small, font=f2, fill=DARK)
    if kicker:
        f3 = font(52); tk = d.textlength(kicker, font=f3)
        d.text(((w - tk) / 2, h - 110), kicker, font=f3, fill=(200, 206, 214))
    return im


def pitch_card(w=1500, h=980):
    """A top-down pitch (grass stripes + white lines), for 'graphic behind' or as a next shot."""
    im = Image.new("RGBA", (w, h), (0, 0, 0, 255)); d = ImageDraw.Draw(im)
    for i in range(12):
        d.rectangle([i * w / 12, 0, (i + 1) * w / 12, h], fill=(46, 140, 64) if i % 2 else (54, 156, 72))
    m = 50; lw = 8; L = (240, 246, 240)
    d.rectangle([m, m, w - m, h - m], outline=L, width=lw)
    d.line([w / 2, m, w / 2, h - m], fill=L, width=lw)
    r = h * 0.15; d.ellipse([w / 2 - r, h / 2 - r, w / 2 + r, h / 2 + r], outline=L, width=lw)
    for side in (0, 1):
        x0 = m if side == 0 else w - m; s = 1 if side == 0 else -1
        for depth, y0, y1 in ((0.15, 0.2, 0.8), (0.055, 0.37, 0.63)):
            xa, xb = sorted([x0, x0 + s * w * depth])
            d.rectangle([xa, h * y0, xb, h * y1], outline=L, width=lw)
    return im


# ------------------------------------------------------------------ 2. graphic behind him
def graphic_behind(clip, out, graphic, start, end, cx=0.68, cy=0.48, height=0.72,
                   slide=0.45, from_side="right", shadow=0.4):
    """He stays in front; a graphic slides in behind him at `start` and back out by `end`.
    graphic = image path / PIL image (transparent PNGs keep their shape).
    cx, cy = where its centre sits (0..1 of the frame); height = its height (0..1 of the frame)."""
    info = probe(clip); W, H, fps = info["w"], info["h"], info["fps"]
    g = pil_rgba(graphic); s = height * H / g.height
    if g.width * s > W * 0.95:
        s = W * 0.95 / g.width
    g = g.resize((max(1, int(g.width * s)), max(1, int(g.height * s))), Image.LANCZOS)
    ga = np.asarray(g).astype(np.float32); grgb, galpha = ga[..., :3], ga[..., 3] / 255.0
    gw, gh = g.size; x_end = cx * W - gw / 2; y_end = cy * H - gh / 2
    x_off = (W + 40 - x_end) if from_side == "right" else (-gw - 40 - x_end)
    with Writer(out, W, H, fps, audio=clip) as wr:
        for i, (f, a) in enumerate(zip(frames(clip), mattes(clip))):
            t = i / fps
            if t < start or t > end:
                wr.write(f); continue
            u_in = (t - start) / slide; u_out = (end - t) / slide
            k = ease_out_back(u_in, 1.1) if u_in < 1 else (ease_out_cubic(u_out) if u_out < 1 else 1.0)
            lr, la = paste_layer(H, W, grgb, galpha, x_end + (1 - k) * x_off, y_end)
            base = over(f.astype(np.float32), lr, la)
            fg, ca = cutout(f, a)
            if shadow:
                sh = cv2.GaussianBlur(np.roll(np.roll(ca, 22, 1), 14, 0), (0, 0), 18) * shadow
                base *= (1 - sh * la)[..., None]
            wr.write(over(base, fg, ca))
    return out


# ------------------------------------------------------------------ 3. head stack
LABEL_STYLES = [(WHITE, DARK), (YEL, DARK), (DARK, WHITE), (GREEN, DARK)]


def tifo_label(text, size, bg=WHITE, fg=DARK, rot=0.0):
    """A Tifo label: Poppins ExtraBold on a solid box, a soft shadow, a small tilt. -> RGBA image."""
    f = font(size); tmp = ImageDraw.Draw(Image.new("L", (1, 1)))
    bb = tmp.textbbox((0, 0), text, font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    px, py = int(size * 0.34), int(size * 0.2)
    bw, bh = tw + 2 * px, th + 2 * py
    pad = int(size * 0.3)
    im = Image.new("RGBA", (bw + 2 * pad, bh + 2 * pad), (0, 0, 0, 0))
    shadow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rectangle([pad + 6, pad + 9, pad + bw + 6, pad + bh + 9], fill=(0, 0, 0, 120))
    im.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(size * 0.12)))
    d = ImageDraw.Draw(im)
    d.rectangle([pad, pad, pad + bw, pad + bh], fill=bg + (255,))
    d.text((pad + px - bb[0], pad + py - bb[1]), text, font=f, fill=fg)
    if rot:
        im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
    return im, bh


def head_stack(clip, out, words, times, end=None, size=None, drop=0.32, seed=3, sink=0.12, anchor="auto", top=None):
    """Words drop one by one and pile up on his head (Tifo labels). times[i] = when word i lands.
    end = when the pile clears (falls away); None = it stays to the end of the clip.
    size = label text size in px (None = fit the words into the room above his head).
    anchor = "head", "shoulder" (the pile sits on his shoulder beside his head) or "auto"
    (head when there is room above it, else the shoulder on the emptier side).
    top = a y (px) the falling words never cross: above it they are invisible and fade in over 40 px below it
    (e.g. top=150 keeps them off a progress bar at the top of the frame). None = they fall in from above the frame."""
    assert len(words) == len(times)
    info = probe(clip); W, H, fps = info["w"], info["h"], info["fps"]
    track = head_track(clip)
    rng = np.random.default_rng(seed)
    room = float(np.median([t[1] for t in track]))
    size_given = size
    if size is None:
        size = int(np.clip(room / (max(len(words), 3) * 1.45), 46, 80))
    labels = []
    for i, w in enumerate(words):
        bg, fg = LABEL_STYLES[i % len(LABEL_STYLES)]
        im, bh = tifo_label(w.upper(), size, bg, fg, rot=float(rng.uniform(-6, 6)))
        arr = np.asarray(im).astype(np.float32)
        labels.append(dict(rgb=arr[..., :3], a=arr[..., 3] / 255.0, bh=bh, w=im.width, h=im.height,
                           dx=float(rng.uniform(-0.08, 0.08)) * im.width))
    need = sum(L["bh"] * 1.04 for L in labels) + 30
    if anchor == "auto":
        anchor = "head" if room >= need else "shoulder"
    if anchor == "shoulder" and size_given is None and size < 62:   # more room on the shoulder: bigger words
        return head_stack(clip, out, words, times, end, 62, drop, seed, sink, "shoulder", top)
    mx = float(np.median([t[0] for t in track])); side = 1 if (W - mx) >= mx else -1
    q = 4; prof = None                                   # silhouette top, per column (quarter size)
    with Writer(out, W, H, fps, audio=clip) as wr:
        for i, (f, a) in enumerate(zip(frames(clip), mattes(clip))):
            t = i / fps; hx, htop, hwid = track[min(i, len(track) - 1)]
            sm = cv2.resize(a, (W // q, H // q), interpolation=cv2.INTER_AREA) > 0.5
            col = np.where(sm.any(0), sm.argmax(0), H // q).astype(np.float32) * q
            prof = col if prof is None else prof + 0.3 * (col - prof)
            live = [j for j, T in enumerate(times) if t >= T - drop]
            if not live or (end is not None and t > end + 0.5):
                wr.write(f); continue
            o = f.astype(np.float32)
            if anchor == "head":
                cx = hx
            else:                                        # beside the head, clear of the face
                widest = max(L["w"] for L in labels)
                cx = hx + side * (hwid * 0.6 + widest * 0.5 + 10)
                cx = min(max(cx, widest / 2 + 10), W - widest / 2 - 10)
            clear = 0.0 if end is None else ease_in_quad((t - end) / 0.5)
            land = None
            for j in range(len(labels)):
                L = labels[j]
                x = cx - L["w"] / 2 + L["dx"]
                if j == 0:                               # rests on the highest point under it
                    x0, x1 = int(max(0, x + L["w"] * 0.2) // q), int(min(W - 1, x + L["w"] * 0.8) // q)
                    land = float(prof[x0:x1 + 1].min()) + sink * L["bh"]
                else:
                    land -= labels[j - 1]["bh"] * 1.04
                if j not in live:
                    continue
                u = (t - (times[j] - drop)) / drop
                if u < 1:                                # falling, speeding up
                    y_bot = land - (1 - u * u) * (land + L["h"] + 40)
                else:                                    # small bounce on landing
                    dt = t - times[j]; y_bot = land - 16 * abs(math.sin(dt * 15)) * math.exp(-dt * 10)
                for k in range(j + 1, len(times)):       # each landing knocks the words under it down a touch
                    dt = t - times[k]
                    if 0 <= dt < 0.4:
                        y_bot += 7 * math.sin(dt * 22) * math.exp(-dt * 9)
                if clear:
                    x += (1 if j % 2 else -1) * clear * W * 0.35; y_bot += clear * clear * H * 0.9
                y = y_bot - (L["h"] + L["bh"]) / 2       # the label image is padded around its box
                fa = 1.0 if top is None else clamp01((y + (L["h"] - L["bh"]) / 2 - top) / 40.0)
                if fa <= 0: continue
                lr, la = paste_layer(H, W, L["rgb"], L["a"] * (1 - clear) * fa, x, y)
                o = over(o, lr, la)
            wr.write(o)
    return out


# ------------------------------------------------------------------ 4. clone row
def clone_row(clip, out, start, end, n=4, delay=0.1, spacing=0.2, slide=0.4, fade=0.8):
    """2-4 faded copies of him in a row behind him, each a little later in time, sliding out
    either side at `start` and back in by `end`. spacing = gap between copies (0..1 of width)."""
    info = probe(clip); W, H, fps = info["w"], info["h"], info["fps"]
    lag = max(1, int(round(delay * fps))); hist = deque(maxlen=n * lag + 1)
    with Writer(out, W, H, fps, audio=clip) as wr:
        for i, (f, a) in enumerate(zip(frames(clip), mattes(clip))):
            t = i / fps
            fg, ca = cutout(f, a)
            hist.append((fg, ca))
            if t < start or t > end:
                wr.write(f); continue
            u_in = (t - start) / slide; u_out = (end - t) / slide
            k = ease_out_cubic(u_in) if u_in < 1 else (ease_in_out(u_out) if u_out < 1 else 1.0)
            o = f.astype(np.float32)
            # furthest first, so nearer copies cover them
            for c in range(n, 0, -1):
                idx = max(0, len(hist) - 1 - c * lag); cf, cm = hist[idx]
                rank = (c + 1) // 2; side = -1 if c % 2 else 1
                sc = 1 - 0.09 * rank
                # scale about the bottom centre, then slide sideways
                M = np.float32([[sc, 0, (1 - sc) * W / 2 + side * k * rank * spacing * W],
                                [0, sc, (1 - sc) * H]])
                wf = cv2.warpAffine(cf, M, (W, H), flags=cv2.INTER_LINEAR)
                wm = cv2.warpAffine(cm, M, (W, H), flags=cv2.INTER_LINEAR)
                dim = 1 - 0.14 * rank                                   # further = darker
                op = k * fade * (1 - 0.18 * (rank - 1))
                o = over(o, wf * dim, wm * op)
            o = over(o, fg, ca)                                         # the real him, on top
            wr.write(o)
    return out


# ------------------------------------------------------------------ 5. impact frame
def _rays(H, W, cx, cy, seed, n=110, inner=0.22):
    rng = np.random.default_rng(seed)
    m = Image.new("L", (W, H), 0); d = ImageDraw.Draw(m); R = math.hypot(W, H)
    for _ in range(n):
        ang = rng.uniform(0, 2 * math.pi); wid = rng.uniform(0.003, 0.014)
        r0 = H * inner * rng.uniform(0.9, 1.6)
        pts = [(cx + r0 * math.cos(ang), cy + r0 * math.sin(ang)),
               (cx + R * math.cos(ang - wid), cy + R * math.sin(ang - wid)),
               (cx + R * math.cos(ang + wid), cy + R * math.sin(ang + wid))]
        d.polygon(pts, fill=255)
    return np.asarray(m).astype(np.float32) / 255.0


def _ink(f, a):
    """Black/white ink drawing of the person: dark areas filled, edges drawn as lines."""
    g = cv2.cvtColor(f, cv2.COLOR_RGB2GRAY)
    g = cv2.bilateralFilter(g, 9, 40, 7)
    lines = cv2.adaptiveThreshold(g, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, 15, 9) == 0
    p = a > 0.5
    thr = np.percentile(g[p], 16) if p.sum() > 100 else 60
    dark = g < thr
    ink = (lines | dark).astype(np.uint8)
    ink = cv2.morphologyEx(ink, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))     # drop speckle
    return ink.astype(np.float32)


def impact_frame(clip, out, at, word="IMPACT", n_frames=3, word_y=None):
    """At `at` seconds: n_frames of high-contrast black/white (him inked, speed rays, a big word),
    flipping negative each frame, then straight back to the clip."""
    info = probe(clip); W, H, fps = info["w"], info["h"], info["fps"]
    i0 = int(round(at * fps)); track = head_track(clip)
    with Writer(out, W, H, fps, audio=clip) as wr:
        for i, (f, a) in enumerate(zip(frames(clip), mattes(clip))):
            k = i - i0
            if not (0 <= k < n_frames):
                wr.write(f); continue
            hx, htop, hw = track[i]
            ca = choke(a, 1, 0.8)
            ink = _ink(f, a)
            rays = _rays(H, W, hx, htop + hw * 0.7, seed=i)
            neg = k % 2 == 1
            paper, black = np.float32(CREAM), np.float32(INK)
            # background: paper with black rays (negative: black with paper rays)
            bgm = rays if not neg else 1 - rays
            o = paper * (1 - bgm[..., None]) + black * bgm[..., None]
            # him: ink on paper (negative: paper on ink), with a thick outline
            pm = ink if not neg else 1 - ink
            person = paper * (1 - pm[..., None]) + black * pm[..., None]
            ring = cv2.dilate((ca > 0.5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
            ring = cv2.GaussianBlur(ring.astype(np.float32), (0, 0), 1.0)
            o = over(o, np.full_like(o, CREAM if neg else INK), ring)
            o = over(o, person, ca)
            # the word: below his chin, never on the face
            fs = int(H * 0.2); fnt = font(fs)
            while ImageDraw.Draw(Image.new("L", (1, 1))).textlength(word, font=fnt) > W * 0.82:
                fs -= 8; fnt = font(fs)
            chin = htop + hw * 1.45
            yc = word_y * H if word_y else max(H * 0.74, chin + fs * 0.7)
            yc = min(yc, H - fs * 0.62)
            tm = Image.new("L", (W, H), 0); d = ImageDraw.Draw(tm)
            bb = d.textbbox((0, 0), word, font=fnt)
            tx = (W - (bb[2] - bb[0])) / 2 - bb[0] + (6 if k == 1 else 0)
            ty = yc - (bb[3] - bb[1]) / 2 - bb[1]
            d.text((tx, ty), word, font=fnt, fill=255, stroke_width=int(fs * 0.035), stroke_fill=128)
            tmask = np.asarray(tm).astype(np.float32)
            fill = (tmask > 200).astype(np.float32); stroke = ((tmask > 60) & (tmask <= 200)).astype(np.float32)
            stroke = cv2.GaussianBlur(stroke + fill, (0, 0), 0.8)
            fill = cv2.GaussianBlur(fill, (0, 0), 0.8)
            txt_col, edge_col = (INK, CREAM) if not neg else (CREAM, INK)
            o = over(o, np.full_like(o, edge_col), np.clip(stroke, 0, 1))
            o = over(o, np.full_like(o, txt_col), fill)
            # a hard 3% punch-in for the hit
            s = 1.03 + 0.015 * (k % 2)
            M = cv2.getRotationMatrix2D((W / 2, H / 2), 0, s)
            o = cv2.warpAffine(o, M, (W, H), borderMode=cv2.BORDER_REFLECT)
            wr.write(o)
    return out


# ------------------------------------------------------------------ 6. paper tear
def _tear_path(H, W, seed, x0=0.5):
    rng = np.random.default_rng(seed); y = np.arange(H, dtype=np.float32)
    x = x0 * W + 0.04 * W * np.sin(y / H * 2.3 + rng.uniform(0, 6)) + 0.015 * W * np.sin(y / H * 9 + rng.uniform(0, 6))
    walk = np.cumsum(rng.normal(0, 1.6, H)); walk -= np.linspace(walk[0], walk[-1], H)
    zig = cv2.GaussianBlur(rng.normal(0, 2.2, (H, 1)).astype(np.float32), (1, 0), 1.2).ravel()
    return x + walk + zig


def _fiber(H, seed, base=5, var=14):
    rng = np.random.default_rng(seed)
    w = base + var * np.abs(np.convolve(rng.normal(0, 1, H + 40), np.ones(14) / 14, "same")[20:20 + H]) * 3
    w += rng.uniform(0, 3, H)
    return w


def _next_frames(src, W, H, fps):
    """Frames of the next shot: a video (looped from its start) or a still (slow push-in)."""
    ext = os.path.splitext(src)[1].lower() if isinstance(src, str) else ""
    if isinstance(src, str) and ext in (".mp4", ".mov", ".webm", ".mkv", ".m4v"):
        while True:
            got = False
            for fr in frames(src, size=(W, H), fps=fps):
                got = True; yield fr
            if not got:
                return
    img = pil_rgba(src).convert("RGB")
    s = max(W / img.width, H / img.height); img = img.resize((math.ceil(img.width * s), math.ceil(img.height * s)), Image.LANCZOS)
    arr = np.asarray(img); y0 = (arr.shape[0] - H) // 2; x0 = (arr.shape[1] - W) // 2
    arr = arr[y0:y0 + H, x0:x0 + W]; i = 0
    while True:
        z = 1 + 0.0012 * i; i += 1
        yield cv2.warpAffine(arr, cv2.getRotationMatrix2D((W / 2, H / 2), 0, z), (W, H), borderMode=cv2.BORDER_REFLECT)


def paper_tear(clip, out, next_shot, at, dur=0.7, tail=2.0, seed=5, paper=(246, 243, 236), x=0.5):
    """At `at` the facecam rips top-to-bottom and the two halves fly apart onto the next shot.
    next_shot = image or video path (or PIL image). tail = seconds of the next shot after the tear.
    x = where the rip runs (0..1 of the width); 0.5 splits him down the middle like the reference."""
    info = probe(clip); W, H, fps = info["w"], info["h"], info["fps"]
    total = int(round((at + dur + tail) * fps)); i_at = int(round(at * fps))
    xs = _tear_path(H, W, seed, x); fl, fr_ = _fiber(H, seed + 1), _fiber(H, seed + 2, base=2, var=5)   # one side shows more white, like real paper
    X = np.arange(W, dtype=np.float32)[None, :]
    d = X - xs[:, None]
    left_a = np.clip(0.5 - d, 0, 1); right_a = np.clip(0.5 + d, 0, 1)
    left_fib = np.clip(d + fl[:, None] + 0.5, 0, 1) * left_a       # white paper core along each torn edge
    right_fib = np.clip(fr_[:, None] - d + 0.5, 0, 1) * right_a
    grain = np.random.default_rng(seed).normal(0, 6, (H, W, 1)).astype(np.float32)
    P = np.float32(paper)
    nxt = _next_frames(next_shot, W, H, fps)
    src = frames(clip); last = None
    with Writer(out, W, H, fps, audio=clip) as wr:
        for i in range(total):
            f = next(src, None)
            if f is None:
                f = last
            last = f
            if i < i_at:
                wr.write(f); continue
            nb = next(nxt).astype(np.float32)
            u = (i - i_at) / max(1, dur * fps)
            if u >= 1:
                wr.write(nb); continue
            ff = f.astype(np.float32)
            crack = clamp01(u / 0.22)                     # the rip runs down from the top first
            p = ease_in_quad(clamp01((u - 0.15) / 0.85))  # then the halves fly apart
            o = nb.copy()
            for side, pa, fib in ((-1, left_a, left_fib), (1, right_a, right_fib)):
                rgb = over(ff, P + grain, fib * crack)          # the white core shows as it opens
                alpha = pa
                # each half turns about its own bottom corner, so the top opens first
                ang = side * (1.5 * crack + 9 * p)              # degrees, top swings outwards
                piv = (0.0, H) if side < 0 else (W, H)
                M = cv2.getRotationMatrix2D(piv, -ang, 1.0)
                M[0, 2] += side * (6 * crack + p * W * 0.72)
                M[1, 2] += p * H * 0.08
                wr_rgb = cv2.warpAffine(rgb, M, (W, H), flags=cv2.INTER_LINEAR)
                wr_a = cv2.warpAffine(alpha, M, (W, H), flags=cv2.INTER_LINEAR)
                sh = cv2.GaussianBlur(np.roll(np.roll(wr_a, 16, 0), side * 12, 1), (0, 0), 14) * 0.55
                o = o * (1 - sh[..., None])
                o = over(o, wr_rgb, wr_a)
            wr.write(o)
    return out


# ------------------------------------------------------------------ 7. dolly zoom
def _pyramid_fill(img, known):
    """Fill unknown pixels from the known ones around them (push-pull). img float (h,w,3)."""
    levels = []; c, k = img * known[..., None], known.copy()
    while min(k.shape) > 4:
        levels.append((c, k))
        c = cv2.pyrDown(c); k = cv2.pyrDown(k)
    est = c / np.maximum(k, 1e-4)[..., None]
    for c, k in reversed(levels):
        up = cv2.resize(est, (k.shape[1], k.shape[0]), interpolation=cv2.INTER_LINEAR)
        own = c / np.maximum(k, 1e-4)[..., None]
        w = np.clip(k * 4, 0, 1)[..., None]
        est = own * w + up * (1 - w)
    return est


def dolly_zoom(clip, out, start, end, amount=1.3, back=0.25, blur=True):
    """Vertigo: from `start` to `end` the room behind him rushes forward (scales up to `amount`)
    while he holds his size. back = seconds to ease back after `end` (0 = snap back)."""
    info = probe(clip); W, H, fps = info["w"], info["h"], info["fps"]
    track = head_track(clip); mem = None; seen = None
    sw, shh = W // 4, H // 4
    with Writer(out, W, H, fps, audio=clip) as wr:
        for i, (f, a) in enumerate(zip(frames(clip), mattes(clip))):
            t = i / fps
            # remember the wall wherever it has been seen (fills behind him on a still camera)
            small = cv2.resize(f, (sw, shh), interpolation=cv2.INTER_AREA).astype(np.float32)
            bgk = (cv2.resize(cv2.dilate(a, np.ones((61, 61), np.uint8)), (sw, shh)) < 0.05).astype(np.float32)
            if mem is None:
                mem, seen = small.copy(), bgk.copy()
            mem = mem * (1 - bgk[..., None]) + small * bgk[..., None]; seen = np.maximum(seen, bgk)
            if t < start or t > end + back:
                wr.write(f); continue
            z = ease_in_out((t - start) / max(1e-3, end - start)) if t <= end else \
                (1 - ease_in_out((t - end) / back) if back > 0 else 0)
            s = 1 + (amount - 1) * z
            known = np.maximum(bgk, seen * 0.999)
            fill_src = np.where(bgk[..., None] > 0, small, mem)
            filled = _pyramid_fill(fill_src, known)
            plate_small = np.where(bgk[..., None] > 0, small, filled)
            hole = cv2.resize(1 - bgk, (W, H), interpolation=cv2.INTER_LINEAR)
            plate = over(f.astype(np.float32), cv2.resize(plate_small, (W, H), interpolation=cv2.INTER_CUBIC),
                         np.clip(hole, 0, 1))
            hx, htop, hw = track[i]; c = (hx, htop + hw)
            spd = abs((amount - 1) * (ease_in_out((t + 1 / fps - start) / max(1e-3, end - start)) - z)) if t <= end else 0
            taps = 5 if (blur and spd > 0.002) else 1
            bg = np.zeros_like(plate)
            for k in range(taps):
                sk = s * (1 + spd * 1.6 * (k / max(1, taps - 1) - 0.5))
                bg += cv2.warpAffine(plate, cv2.getRotationMatrix2D(c, 0, sk), (W, H), borderMode=cv2.BORDER_REFLECT)
            bg /= taps
            fg, ca = cutout(f, a)
            wr.write(over(bg, fg, ca))
    return out


# ------------------------------------------------------------------ demo reel
def _label_bar(text, W):
    im, _ = tifo_label(text, 54, WHITE, DARK)
    arr = np.asarray(im).astype(np.float32)
    return arr[..., :3], arr[..., 3] / 255.0


def demo(test_clip=None, out=None, keep_parts=False):
    """Run every effect on the test clip and join them into one labelled reel."""
    test_clip = test_clip or os.path.join(WORK, "test_head.mp4")
    out = out or os.path.join(WORK, "demo.mp4")
    P = lambda n: os.path.join(WORK, f"part_{n}.mp4")
    import time
    t0 = time.time(); person_matte(test_clip, force=True); mt = time.time() - t0
    n = probe(test_clip)["n"]
    print(f"matte: {n} frames in {mt:.1f} s = {n / mt:.1f} frames/s")
    parts = [
        ("1  PERSON MATTE", matte_check(test_clip, P(1)), 0.0, 4.0),
        ("2  GRAPHIC BEHIND HIM", graphic_behind(test_clip, P(2), stat_card("36", "PREMIER LEAGUE GOALS", "HAALAND 2022/23"),
                                                start=0.6, end=4.2, cx=0.77, cy=0.52, height=0.62), 0.0, 5.0),
        ("3  HEAD STACK", head_stack(test_clip, P(3), ["BENZEMA", "MESSI", "VAN NISTELROOY", "MULLER"],
                                     times=[0.8, 1.4, 2.0, 2.6], end=4.6), 0.2, 5.4),
        ("4  CLONE ROW", clone_row(test_clip, P(4), start=0.6, end=3.4, n=4), 0.0, 4.2),
        ("5  IMPACT FRAME", impact_frame(test_clip, P(5), at=1.5, word="RECORD"), 0.6, 2.6),
        ("6  PAPER TEAR", paper_tear(test_clip, P(6), pitch_card(), at=1.5, dur=0.7, tail=1.6), 0.6, 3.8),
        ("7  DOLLY ZOOM", dolly_zoom(test_clip, P(7), start=0.8, end=2.6, amount=1.35), 0.2, 3.6),
    ]
    info = probe(test_clip); W, H, fps = info["w"], info["h"], info["fps"]
    with Writer(out, W, H, fps) as wr:
        for name, path, a, b in parts:
            lr, la = _label_bar(name, W); lab = paste_layer(H, W, lr, la, 30, 26)
            for i, fr in enumerate(frames(path)):
                t = i / fps
                if t < a:
                    continue
                if t > b:
                    break
                wr.write(over(fr.astype(np.float32), *lab))
    if not keep_parts:
        for _, p, _, _ in parts:
            os.remove(p)
    return out


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or a[0] == "demo":
        print(demo(keep_parts="--keep" in a))
    elif a[0] == "matte":
        print(person_matte(a[1], force="--force" in a))
    elif a[0] == "stack":
        print(head_stack(a[1], a[2], a[4:], [float(x) for x in a[3].split(",")]))
    elif a[0] == "impact":
        print(impact_frame(a[1], a[2], float(a[3]), a[4] if len(a) > 4 else "IMPACT"))
    elif a[0] == "clones":
        print(clone_row(a[1], a[2], float(a[3]), float(a[4])))
    elif a[0] == "behind":
        print(graphic_behind(a[1], a[2], a[3], float(a[4]), float(a[5])))
    elif a[0] == "tear":
        print(paper_tear(a[1], a[2], a[3], float(a[4])))
    elif a[0] == "dolly":
        print(dolly_zoom(a[1], a[2], float(a[3]), float(a[4])))
    else:
        print(__doc__)
