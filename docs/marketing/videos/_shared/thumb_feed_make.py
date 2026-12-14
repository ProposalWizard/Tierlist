#!/usr/bin/env python3
"""Render the 1280x720 feed thumbnails described in one video's thumb-feed.json (Harry, 14 Dec 2026).

Why: our last videos got 2.4-2.5% CTR with 82% of impressions from Browse, so thumbnails must stop a STRANGER
scrolling the home feed: one big real face (press photo cut-out, clean edge, NO white outline, never AI-made or
AI-altered), 2-3 words, no tactic drawings, high contrast.

    python3 thumb_feed_make.py <video folder>      renders every "thumbs" entry to <media>/<id>.jpg

Photos live in .recordings/ (never in git). A "cut" path ending in .png with transparency is used as is; any other
photo is cut out once with BiRefNet (rembg birefnet-general) and cached as <photo>.cut.png next to it.

Each thumb in the JSON:
  id, idea          short name, and the one idea it tests
  bg                "#hex" | ["#top-left", "#bottom-right"] gradient | {"blur": photo, "tint": "#hex", "dim": 0..1}
  glow              optional "#hex": a soft light behind the face (no outline, just light)
  vignette          optional 0..1: darken the corners
  layers            [{cut, h, cx, bottom, crop:[x0,y0,x1,y1] (0..1 of the photo, to zoom on a face),
                      flip, mono, dark (0..1 darker), fade (px of bottom fade), shadow}]
  text              [{t, x, y, w (max width), size, color, box (fill colour or null), anchor tl|tr|bl|br|tc,
                      tilt, stroke, font (bold|black|anton|italic), center, under (draw behind the player)}]
                    "|" breaks a line
  stamp             optional {t, x, y, size, color, tilt}: a hollow rubber-stamp word
  panels            optional [{img, box:[x0,y0,x1,y1], crop:[x0,y0,x1,y1] (0..1 of the picture), slant (px: the right
                    edge's top moves right by slant, bottom left by slant), mono, sat (colour 0..2), dim (0..1),
                    tint "#hex", mix}]: flat picture panels (our own drawings, a scene) drawn over bg, under the people.
                    The niche's "AGE 0 | grown-up" split is two panels + a divider (THUMBNAIL_RESEARCH.md).
  divider           optional {x, slant, w, color} or a list of them: the line between panels
                    (a panel can also take border (px) + border_color: a framed inset, like a photo)
  arrows            optional [{from:[x,y], to:[x,y], bend (px sideways), w, color}]: the hand-drawn "YOU" arrow
""" 
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

W, H = 1280, 720
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../.."))
FONTS = {"bold": REPO + "/.recordings/fonts/Poppins-ExtraBold.ttf", "black": REPO + "/.recordings/fonts/Poppins-Black.ttf",
         "anton": REPO + "/.recordings/fonts/Anton-Regular.ttf", "italic": REPO + "/.recordings/fonts/Poppins-BlackItalic.ttf"}
_SES = None


def font(kind, n):
    p = FONTS.get(kind, FONTS["bold"])
    return ImageFont.truetype(p if os.path.exists(p) else FONTS["bold"], n)


def rgb(h, a=255):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


def path(p):
    return p if os.path.isabs(p) else os.path.join(REPO, p)


def cutout(p):
    """RGBA cut-out of a real photo. Already-transparent PNGs pass through; others go through BiRefNet once."""
    src = path(p)
    im = Image.open(src)
    if im.mode == "RGBA" and np.asarray(im)[..., 3].min() < 10:
        return im
    cache = src.rsplit(".", 1)[0] + ".cut.png"
    if os.path.exists(cache):
        return Image.open(cache).convert("RGBA")
    global _SES
    from rembg import remove, new_session
    _SES = _SES or new_session("birefnet-general")
    out = remove(im.convert("RGB"), session=_SES)
    a = np.array(out)
    al = a[..., 3].astype(np.float32)
    al = np.clip((al - 20) * 255.0 / 215, 0, 255)          # firm up the soft halo so no light fringe shows
    a[..., 3] = al.astype(np.uint8)
    out = Image.fromarray(a)
    out.save(cache)
    return out


def background(spec):
    bg = spec.get("bg", "#0b0d10")
    if isinstance(bg, str):
        im = Image.new("RGBA", (W, H), rgb(bg))
    elif isinstance(bg, list):
        a, b = np.array(rgb(bg[0])[:3], float), np.array(rgb(bg[1])[:3], float)
        yy, xx = np.mgrid[0:H, 0:W]
        t = ((xx / W) * 0.65 + (yy / H) * 0.35)[..., None]
        im = Image.fromarray(np.uint8(a * (1 - t) + b * t)).convert("RGBA")
    else:
        ph = Image.open(path(bg["blur"])).convert("RGB")
        ph = ImageOps.fit(ph, (W, H), centering=tuple(bg.get("center", (0.5, 0.4))))
        ph = ph.filter(ImageFilter.GaussianBlur(bg.get("radius", 22)))
        im = ph.convert("RGBA")
        if bg.get("tint"):
            im = Image.blend(im, Image.new("RGBA", (W, H), rgb(bg["tint"])), bg.get("mix", 0.45))
        if bg.get("dim"):
            im = Image.blend(im, Image.new("RGBA", (W, H), (0, 0, 0, 255)), bg["dim"])
    if spec.get("glow"):
        g = Image.new("L", (W, H), 0)
        gx, gy, gr = spec.get("glow_at", (900, 330, 330))
        ImageDraw.Draw(g).ellipse([gx - gr, gy - gr, gx + gr, gy + gr], fill=spec.get("glow_a", 150))
        im = Image.composite(Image.new("RGBA", (W, H), rgb(spec["glow"])), im, g.filter(ImageFilter.GaussianBlur(gr * 0.5)))
    return im


def layer(im, L):
    C = cutout(L["cut"])
    if L.get("crop"):
        x0, y0, x1, y1 = L["crop"]
        C = C.crop((int(x0 * C.width), int(y0 * C.height), int(x1 * C.width), int(y1 * C.height)))
    else:
        C = C.crop(C.getbbox())
    if L.get("flip"):
        C = ImageOps.mirror(C)
    s = L["h"] / C.height
    C = C.resize((max(1, int(C.width * s)), int(L["h"])), Image.LANCZOS)
    a = np.array(C).astype(np.float32)
    if L.get("mono"):
        g = a[..., :3] @ [0.299, 0.587, 0.114]
        a[..., :3] = np.clip((g[..., None] - 128) * 1.25 + 128, 0, 255)
    if L.get("pop", 0):           # a little more contrast and colour: real photo, not altered features
        m = a[..., :3].mean(axis=2, keepdims=True)
        a[..., :3] = np.clip((a[..., :3] - 128) * (1 + L["pop"]) + 128 + (a[..., :3] - m) * L["pop"], 0, 255)
    if L.get("dark"):
        a[..., :3] *= 1 - L["dark"]
    n = L.get("fade", 0)
    if n:
        a[-n:, :, 3] *= np.linspace(1, 0, n)[:, None]
    C = Image.fromarray(a.astype(np.uint8))
    x = int(L.get("cx", 900) - C.width / 2)
    y = int(L.get("bottom", H) - C.height) if "top" not in L else int(L["top"])
    if L.get("shadow", True):
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sh.alpha_composite(C, (x, y)) if -C.width < x < W and -C.height < y < H else None
        sa = np.array(sh)
        sa[..., :3] = 0
        sa[..., 3] = (sa[..., 3] * 0.55).astype(np.uint8)
        im.alpha_composite(Image.fromarray(sa).filter(ImageFilter.GaussianBlur(28)))
    im.alpha_composite(C, (x, y))


def text(im, T):
    lines = T["t"].split("|")
    d = ImageDraw.Draw(im)
    size = T.get("size", 150)
    f = font(T.get("font", "black"), size)
    while max(d.textlength(l, font=f) for l in lines) > T.get("w", 600) and size > 30:
        size -= 4
        f = font(T.get("font", "black"), size)
    bbs = [d.textbbox((0, 0), l, font=f) for l in lines]
    gap = int(size * 0.12)
    tw = max(b[2] - b[0] for b in bbs)
    th = sum(b[3] - b[1] for b in bbs) + gap * (len(lines) - 1)
    pad = int(size * 0.22) if T.get("box") else 0
    L = Image.new("RGBA", (tw + 2 * pad + 20, th + 2 * pad + 20), (0, 0, 0, 0))
    dl = ImageDraw.Draw(L)
    if T.get("box"):
        dl.rectangle([10, 10, 10 + tw + 2 * pad, 10 + th + 2 * pad], fill=rgb(T["box"]))
    y = 10 + pad
    for l, b in zip(lines, bbs):
        lw = b[2] - b[0]
        x = 10 + pad + (tw - lw) // 2 if T.get("center") else 10 + pad
        sw = T.get("stroke", 0 if T.get("box") else max(4, size // 18))
        dl.text((x - b[0], y - b[1]), l, font=f, fill=rgb(T.get("color", "#ffffff")),
                stroke_width=sw, stroke_fill=rgb(T.get("stroke_color", "#000000")))
        y += b[3] - b[1] + gap
    if T.get("tilt"):
        L = L.rotate(T["tilt"], expand=True, resample=Image.BICUBIC)
    if T.get("drop", True) and T.get("box"):
        sh = Image.new("RGBA", L.size, (0, 0, 0, 0))
        sa = np.array(L)
        sa[..., :3] = 0
        sa[..., 3] = (sa[..., 3] * 0.6).astype(np.uint8)
        sh = Image.fromarray(sa)
    else:
        sh = None
    x, y = T.get("x", 60), T.get("y", 60)
    an = T.get("anchor", "tl")
    if an[1] == "r":
        x -= L.width
    if an[1] == "c":
        x -= L.width // 2
    if an[0] == "b":
        y -= L.height
    if sh is not None:
        im.alpha_composite(sh, (int(x + 10), int(y + 10)))
    im.alpha_composite(L, (int(x), int(y)))


def stamp(im, S):
    f = font("black", S.get("size", 110))
    d0 = ImageDraw.Draw(im)
    bb = d0.textbbox((0, 0), S["t"], font=f)
    p = 26
    L = Image.new("RGBA", (bb[2] - bb[0] + 2 * p, bb[3] - bb[1] + 2 * p), (0, 0, 0, 0))
    d = ImageDraw.Draw(L)
    c = rgb(S.get("color", "#e8322b"))
    d.rectangle([4, 4, L.width - 5, L.height - 5], outline=c, width=12)
    d.text((p - bb[0], p - bb[1]), S["t"], font=f, fill=c)
    L = L.rotate(S.get("tilt", -8), expand=True, resample=Image.BICUBIC)
    im.alpha_composite(L, (int(S["x"] - L.width / 2), int(S["y"] - L.height / 2)))


def vignette(im, k):
    v = Image.new("L", (W, H), 0)
    ImageDraw.Draw(v).rectangle([0, 0, W, H], outline=255, width=140)
    v = v.filter(ImageFilter.GaussianBlur(110)).point(lambda p: int(p * k))
    return Image.composite(Image.new("RGBA", (W, H), (0, 0, 0, 255)), im, v)


def _poly(box, slant):
    x0, y0, x1, y1 = box
    return [(x0, y0), (x1 + slant, y0), (x1 - slant, y1), (x0, y1)]


def panels(im, spec):
    for P in spec.get("panels", []):
        x0, y0, x1, y1 = P["box"]
        sl = P.get("slant", 0)
        pic = Image.open(path(P["img"])).convert("RGB")
        if P.get("crop"):
            a, b, c, d = P["crop"]
            pic = pic.crop((int(a * pic.width), int(b * pic.height), int(c * pic.width), int(d * pic.height)))
        bw, bh = x1 - x0 + 2 * abs(sl), y1 - y0
        pic = ImageOps.fit(pic, (bw, bh), Image.LANCZOS, centering=tuple(P.get("center", (0.5, 0.5))))
        if P.get("mono"):
            pic = ImageOps.grayscale(pic).convert("RGB")
        if "sat" in P:
            from PIL import ImageEnhance
            pic = ImageEnhance.Color(pic).enhance(P["sat"])
        if P.get("tint"):
            pic = Image.blend(pic, Image.new("RGB", pic.size, rgb(P["tint"])[:3]), P.get("mix", 0.3))
        if P.get("dim"):
            pic = Image.blend(pic, Image.new("RGB", pic.size, (0, 0, 0)), P["dim"])
        m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).polygon(_poly(P["box"], sl), fill=255)
        full = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        full.paste(pic.convert("RGBA"), (x0 - abs(sl), y0))
        im.paste(full, (0, 0), m)
        if P.get("border"):
            ImageDraw.Draw(im).polygon(_poly(P["box"], sl), outline=rgb(P.get("border_color", "#ffffff")), width=P["border"])
    Ds = spec.get("divider") or []
    for D in ([Ds] if isinstance(Ds, dict) else Ds):
        x, sl, w = D["x"], D.get("slant", 0), D.get("w", 14)
        ImageDraw.Draw(im).polygon([(x + sl - w / 2, 0), (x + sl + w / 2, 0), (x - sl + w / 2, H), (x - sl - w / 2, H)], fill=rgb(D.get("color", "#ffffff")))


def arrows(im, spec):
    d = ImageDraw.Draw(im)
    for A in spec.get("arrows", []):
        (ax, ay), (bx, by) = A["from"], A["to"]
        mx, my = (ax + bx) / 2, (ay + by) / 2
        nx, ny = -(by - ay), bx - ax
        ln = max(1, (nx * nx + ny * ny) ** 0.5)
        cx, cy = mx + nx / ln * A.get("bend", 60), my + ny / ln * A.get("bend", 60)
        pts = [((1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx, (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * by)
               for t in [i / 40 for i in range(41)]]
        c, w = rgb(A.get("color", "#ff2a2a")), A.get("w", 16)
        for col, ww in ((rgb("#000000"), w + 10), (c, w)):
            d.line(pts, fill=col, width=ww, joint="curve")
            (px, py), (qx, qy) = pts[-4], pts[-1]
            vx, vy = qx - px, qy - py
            vl = max(1, (vx * vx + vy * vy) ** 0.5); vx, vy = vx / vl, vy / vl
            hs = w * 3.2 + (ww - w)
            d.polygon([(qx + vx * (ww - w) / 2, qy + vy * (ww - w) / 2),
                       (qx - vx * hs - vy * hs * 0.6, qy - vy * hs + vx * hs * 0.6),
                       (qx - vx * hs + vy * hs * 0.6, qy - vy * hs - vx * hs * 0.6)], fill=col)


def render(spec, out):
    im = background(spec)
    panels(im, spec)
    for T in spec.get("text", []):
        if T.get("under"):          # big word BEHIND the player
            text(im, T)
    for L in spec.get("layers", []):
        layer(im, L)
    if spec.get("vignette"):
        im = vignette(im, spec["vignette"])
    if spec.get("stamp"):
        stamp(im, spec["stamp"])
    for T in spec.get("text", []):
        if not T.get("under"):
            text(im, T)
    arrows(im, spec)
    im.convert("RGB").save(out, quality=93)
    return out


if __name__ == "__main__":
    folder = sys.argv[1].rstrip("/")
    cfg = json.load(open(os.path.join(folder, "thumb-feed.json")))
    media = path(cfg["media"])
    os.makedirs(media, exist_ok=True)
    only = set(sys.argv[2:])
    for t in cfg["thumbs"]:
        if only and t["id"] not in only:
            continue
        try:
            print(render(t, os.path.join(media, t["id"] + ".jpg")), flush=True)
        except FileNotFoundError as e:
            print("SKIP", t["id"], "photo missing:", e, flush=True)
