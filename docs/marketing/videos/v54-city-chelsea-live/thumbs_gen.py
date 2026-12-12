"""thumbs_gen: YouTube thumbnail GENERATOR for the City v Chelsea fast analysis (1280x720 JPG).

Built 12 Dec 2026. Harry: make variants to TEST an idea, not hundreds for no reason. One round = one idea, 6-12 options.
A thumbnail is DATA (a spec). Change a spec, re-run; nothing is hand-made.

  python3 thumbs_gen.py specs.json                 render every spec + contact sheets (12 per sheet)
  python3 thumbs_gen.py specs.json --only r1a,r1b  render some
  python3 thumbs_gen.py --cut RAW.jpg FACE_ID [--crop l,t,r,b] [--fade 0.12]   make a face cut-out (rembg BiRefNet)

Images go to .recordings/v54-live/thumbs/ (never committed). 3D backgrounds are cached in thumbs/_bg by spec; delete _bg after changing drawing code. Faces: .recordings/v54-live/thumbs/faces/<id>.png,
listed in faces.json there (who, mood, licence, author, file page). Unknown face id -> a black silhouette placeholder.

SPEC (every key optional except id; "defaults" in the specs file fill the rest):
  id, tests        file name; one line saying what this option tests
  layout           face-left | face-right | two-faces | no-face
  faces            [face id, ...]  (face-left/right: 1; two-faces: 2). A face id not in faces.json = silhouette.
  face_h           face height as a share of 720 (0.95 = huge, 0.6 = medium)
  words            ["SECRET", "WEAPON"] (1-4 caps words); lines: explicit line split, e.g. [["SECRET"], ["WEAPON"]]
  box              yellow | red | white | blue | black   (box colour; text colour follows)
  text_h           text line height in px (default 120; it shrinks to fit)
  frame_dim        0-0.7: darken the 3D away from the focus (pushes it back behind a face)
  frame            {"moment": "moments/m1.json", "t": 0.4, "cam": "behind" | {"look": [names] or [x, z], "yaw": deg,
                     "dist": m, "height": m, "fov": deg}, "zoom": 1.0, "focus": [names] (lands on the free side), "dim": 0.0-0.7}
                   yaw 0 = camera behind the attack looking at the goal (+x); 90 = from the z- side.
  overlay          {"ring": [names], "lines": [[a, b], ...], "arrows": [[a, b], ...], "zone": {"around": [names], "pad": m,
                    "color": "red"}, "tags": [names], "color": "yellow"}
  badges, score    true/false; score_text "0-1"; badge_pos corner | under (corner = top corner on the face side)
  focus_x, focus_y where the focus lands on the 1280x720 (0-1); frame zoom (default 1.35) gives the room to move it
"""
import json, math, os, sys, hashlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import play3d as P3
REPO = P3.REPO
OUT = REPO + "/.recordings/v54-live/thumbs"; FACES = OUT + "/faces"; BGC = OUT + "/_bg"
W, H = 1280, 720
NOGO = (W - 200, H - 60, W, H)          # YouTube timestamp: no face, no text here
COL = {"yellow": (255, 214, 60), "red": (232, 36, 44), "white": (250, 250, 250), "blue": (40, 120, 230), "black": (14, 16, 24),
       "cyan": (60, 230, 255), "city": (108, 171, 221), "green": (80, 240, 120)}
INK = {"yellow": (14, 16, 24), "red": (255, 255, 255), "white": (14, 16, 24), "blue": (255, 255, 255), "black": (255, 214, 60)}
DARK = (14, 16, 24)
def font(n, s): return ImageFont.truetype(f"{P3.FONTS}/{n}.ttf", int(s))

# ---------- faces ----------
def faces_db():
    p = FACES + "/faces.json"
    return json.load(open(p)) if os.path.exists(p) else {}

def cut(raw, fid, crop=None, fade=0.0):
    """BiRefNet cut-out (rembg, model already in ~/.rembg), biggest piece kept, optional crop box and bottom fade."""
    from rembg import remove, new_session
    from scipy import ndimage as nd
    os.makedirs(FACES, exist_ok=True)
    src = Image.open(raw).convert("RGB")
    if crop: src = src.crop(crop)
    im = remove(src, session=new_session("birefnet-general")).convert("RGBA")
    a = np.array(im.getchannel("A")); lab, n = nd.label(a > 100)
    if n > 1:
        sz = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); keep = (lab == 1 + int(np.argmax(sz)))
        keep = nd.binary_dilation(keep, iterations=4); a = np.where(keep, a, 0)
    if fade:
        h = a.shape[0]; k = int(h * fade); a = a.astype(np.float32); a[h - k:] *= np.linspace(1, 0, k)[:, None]; a = a.astype(np.uint8)
    im.putalpha(Image.fromarray(a)); im = im.crop(im.getbbox()); im.save(f"{FACES}/{fid}.png"); print(f"{FACES}/{fid}.png", im.size)

def silhouette(h):
    """Placeholder: black head-and-shoulders with a white outline (no photo yet)."""
    s = 4; w = int(h * 0.82); L = Image.new("L", (w * s, h * s), 0); d = ImageDraw.Draw(L)
    cx = w * s / 2; hr = h * s * 0.2
    d.ellipse([cx - hr * 0.86, h * s * 0.08, cx + hr * 0.86, h * s * 0.08 + hr * 2.2], fill=255)
    d.rectangle([cx - hr * 0.42, h * s * 0.45, cx + hr * 0.42, h * s * 0.6], fill=255)
    d.chord([0, h * s * 0.56, w * s, h * s * 1.5], 180, 360, fill=255)
    L = L.resize((w, h), Image.LANCZOS); im = Image.new("RGBA", (w, h), (10, 10, 14, 0)); im.putalpha(L)
    d = ImageDraw.Draw(im); d.text((w / 2, h * 0.32), "?", font=font("Anton-Regular", h * 0.2), fill=(255, 255, 255), anchor="mm")
    return im

def face_img(fid, h):
    db = faces_db(); p = f"{FACES}/{fid}.png"
    if fid in db and os.path.exists(p):
        f = Image.open(p).convert("RGBA"); k = h / f.height
        f = f.resize((max(1, int(f.width * k)), h), Image.LANCZOS)
        if db[fid].get("flip"): f = f.transpose(Image.FLIP_LEFT_RIGHT)
        return f, False
    return silhouette(h), True

def outlined(f, px=7, col=(255, 255, 255)):
    """White sticker outline + soft dark shadow, the YouTube cut-out look."""
    pad = px * 3; L = Image.new("RGBA", (f.width + 2 * pad, f.height + pad), (0, 0, 0, 0))
    a = Image.new("L", L.size, 0); a.paste(f.getchannel("A"), (pad, pad))
    sh = Image.new("RGBA", L.size, (0, 0, 0, 0)); sh.putalpha(a.filter(ImageFilter.MaxFilter(px * 2 + 1)).filter(ImageFilter.GaussianBlur(px * 2)).point(lambda v: int(v * 0.8)))
    ring = Image.new("RGBA", L.size, col + (0,)); ring.putalpha(a.filter(ImageFilter.MaxFilter(px * 2 + 1)))
    L.alpha_composite(sh); L.alpha_composite(ring); L.alpha_composite(f, (pad, pad)); return L, pad

# ---------- the 3D background ----------
_mo = {}
def moment(path):
    if path not in _mo: _mo[path] = P3.Moment(json.load(open(os.path.join(HERE, path))), P3.load_match())
    return _mo[path]

def named(mo, t):
    return {a["name"]: J for J, kit, a in mo.men(t) if a}

def where(mo, t, who, N=None):
    if isinstance(who, (list, tuple)) and len(who) == 2 and all(isinstance(v, (int, float)) for v in who): return np.array([who[0], 0, who[1]], float)
    N = N if N is not None else named(mo, t); pts = [N[n]["pelvis"] for n in (who if isinstance(who, list) else [who]) if n in N]
    return np.mean(pts, 0) if pts or mo is None else mo.ball(t)

def camera(mo, t, cam, RW, RH):
    if isinstance(cam, str): return mo.cam(cam, t, RW, RH)
    c = where(mo, t, cam.get("look", [])); yaw = math.radians(cam.get("yaw", 0)); dist = cam.get("dist", 14); ht = cam.get("height", 6)
    pos = [c[0] - dist * math.cos(yaw), ht, c[2] - dist * math.sin(yaw)]
    return P3.F.Cam(pos, [c[0], cam.get("look_y", 0.9), c[2]], fov=cam.get("fov", 40), W=RW, H=RH)

def glow_line(layer, pts, col, w):
    d = ImageDraw.Draw(layer); g = Image.new("RGBA", layer.size, (0, 0, 0, 0)); dg = ImageDraw.Draw(g)
    dg.line(pts, fill=col + (255,), width=w * 4, joint="curve"); layer.alpha_composite(g.filter(ImageFilter.GaussianBlur(w * 1.6)))
    d.line(pts, fill=col + (255,), width=w, joint="curve"); d.line(pts, fill=(255, 255, 255, 230), width=max(2, w // 3), joint="curve")

def ground_circle(cam, c, r, n=40):
    pts = [cam.p([c[0] + r * math.cos(a), 0.03, c[2] + r * math.sin(a)]) for a in np.linspace(0, 2 * math.pi, n)]
    return [p[:2] for p in pts] if min(p[2] for p in pts) > 0.3 else None

def overlays(im, mo, t, cam, ov, sc):
    """Zone, lines, rings: drawn on the ground UNDER the men (the men are drawn after)."""
    if not ov: return
    base = COL.get(ov.get("color", "yellow"), COL["yellow"]); L = Image.new("RGBA", im.size, (0, 0, 0, 0)); N = named(mo, t)
    z = ov.get("zone")
    if z:
        pts = [N[n]["pelvis"] for n in z.get("around", []) if n in N]
        if pts:
            c = np.mean(pts, 0); r = max([np.hypot(p[0] - c[0], p[2] - c[2]) for p in pts] + [0]) + z.get("pad", 2.0)
            poly = ground_circle(cam, c, r)
            if poly:
                zc = COL.get(z.get("color", "red"), COL["red"]); ImageDraw.Draw(L).polygon(poly, fill=zc + (90,))
                glow_line(L, poly + [poly[0]], zc, int(6 * sc))
    for a, b in ov.get("lines", []) + ov.get("arrows", []):
        if a in N and b in N:
            p, q = cam.p(N[a]["pelvis"] * [1, 0, 1]), cam.p(N[b]["pelvis"] * [1, 0, 1])
            if p[2] > 0.3 and q[2] > 0.3: glow_line(L, [p[:2], q[:2]], base, int(9 * sc))
    for sp in ov.get("spots", []):                     # a target on the grass, e.g. where the ball drops
        poly = ground_circle(cam, np.array([sp[0], 0, sp[1]], float), 0.9)
        if poly: glow_line(L, poly + [poly[0]], (255, 255, 255), int(6 * sc))
    bl = ov.get("block")
    if bl and bl.get("from") in N:                    # the keeper's route to the ball, stopped by a man: red arrow
        p = cam.p(N[bl["from"]]["pelvis"] * [1, 0, 1]); q = cam.p(where(None, t, bl["to"], N))
        if p[2] > 0.3 and q[2] > 0.3: glow_line(L, [p[:2], q[:2]], COL["red"], int(10 * sc))
    for n in ov.get("ring", []):
        if n in N:
            poly = ground_circle(cam, N[n]["pelvis"], ov.get("ring_r", 1.3))
            if poly: ImageDraw.Draw(L).polygon(poly, fill=base + (70,)); glow_line(L, poly + [poly[0]], base, int(8 * sc))
    im.paste(Image.alpha_composite(im.convert("RGBA"), L).convert("RGB"))

def name_tag(im, cam, J, text, col, sc, placed=None):
    h = cam.p(J["head"] + np.array([0, 0.45, 0]))
    if h[2] < 0.3: return
    f = font("Poppins-ExtraBold", 34 * sc); d = ImageDraw.Draw(im); w = d.textlength(text, font=f); x, y = h[0], h[1]
    for (px, py, pw) in (placed if placed is not None else []):     # two tags never overlap: push this one sideways
        if abs(py - y) < f.size + 20 * sc and abs(px - x) < (pw + w) / 2 + 40 * sc:
            x = px + ((pw + w) / 2 + 64 * sc) * (1 if x >= px else -1)
    if placed is not None: placed.append((x, y, w))
    d.rounded_rectangle([x - w / 2 - 18 * sc, y - f.size - 16 * sc, x + w / 2 + 18 * sc, y], radius=12 * sc, fill=col, outline=DARK, width=int(4 * sc))
    d.text((x, y - f.size / 2 - 8 * sc), text, font=f, fill=DARK if sum(col) > 450 else (255, 255, 255), anchor="mm")

def arrowheads(im, mo, t, cam, ov, sc):
    N = named(mo, t); base = COL.get(ov.get("color", "yellow"), COL["yellow"]); d = ImageDraw.Draw(im)
    bl = ov.get("block")
    if bl and bl.get("from") in N:   # a big red X on the keeper's route: he can't get there
        a0 = N[bl["from"]]["pelvis"] * [1, 0, 1]; a1 = where(None, t, bl["to"], N); p = cam.p(a0 + (a1 - a0) * bl.get("x_at", 0.5)); s = 34 * sc
        for k in ((-1, -1, 1, 1), (-1, 1, 1, -1)):
            seg = [(p[0] + k[0] * s, p[1] + k[1] * s), (p[0] + k[2] * s, p[1] + k[3] * s)]
            d.line(seg, fill=DARK, width=int(26 * sc)); d.line(seg, fill=COL["red"], width=int(16 * sc))
        q = cam.p(where(None, t, bl["to"], N)); r = cam.p(N[bl["from"]]["pelvis"] * [1, 0, 1]); ang = math.atan2(q[1] - r[1], q[0] - r[0]); s = 34 * sc
        d.polygon([(q[0] + math.cos(ang) * s, q[1] + math.sin(ang) * s), (q[0] + math.cos(ang + 2.5) * s, q[1] + math.sin(ang + 2.5) * s),
                   (q[0] + math.cos(ang - 2.5) * s, q[1] + math.sin(ang - 2.5) * s)], fill=COL["red"], outline=(255, 255, 255))
    for a, b in ov.get("arrows", []):
        if a in N and b in N:
            p, q = cam.p(N[a]["pelvis"] * [1, 0, 1]), cam.p(N[b]["pelvis"] * [1, 0, 1]); ang = math.atan2(q[1] - p[1], q[0] - p[0]); s = 34 * sc
            d.polygon([(q[0] + math.cos(ang) * s, q[1] + math.sin(ang) * s), (q[0] + math.cos(ang + 2.5) * s, q[1] + math.sin(ang + 2.5) * s),
                       (q[0] + math.cos(ang - 2.5) * s, q[1] + math.sin(ang - 2.5) * s)], fill=base, outline=(255, 255, 255))

def background(fr, ov, target_x, target_y=0.62):
    """Render the 3D frame (cached), crop so the focus lands at target_x, return 1280x720."""
    os.makedirs(BGC, exist_ok=True)
    key = hashlib.md5(json.dumps([fr, ov, round(target_x, 3), round(target_y, 3)], sort_keys=True).encode()).hexdigest()[:16]; p = f"{BGC}/{key}.jpg"
    if os.path.exists(p): return Image.open(p).convert("RGB")
    zoom = fr.get("zoom", 1.35); RW, RH = int(1920 * zoom), int(1080 * zoom); sc = zoom * 1.5
    mo = moment(fr.get("moment", "moments/m1.json")); t = fr.get("t", 0.4); cam = camera(mo, t, fr.get("cam", "behind"), RW, RH)
    im = Image.new("RGB", (RW, RH)); P3.full_pitch(im, cam); overlays(im, mo, t, cam, ov, sc)
    men = mo.men(t); P3.F.draw_men(im, cam, [(J, kit, 1) for J, kit, _ in men]); P3.F.ball(im, cam, mo.ball(t))
    if ov: arrowheads(im, mo, t, cam, ov, sc)
    placed = []
    for n in (ov or {}).get("tags", []):
        n, lab = (n, n.upper()) if isinstance(n, str) else n
        for J, kit, a in men:
            if a and a["name"] == n: name_tag(im, cam, J, lab, COL["yellow"] if a["team"] == mo.spec.get("attacking") else (250, 250, 250), sc, placed)
    f = cam.p(where(mo, t, fr.get("focus", (ov or {}).get("ring") or [])))
    cx = min(RW - 960, max(960, f[0] + (0.5 - target_x) * 1920)); cy = min(RH - 540, max(540, f[1] + (0.5 - target_y) * 1080))
    im = im.crop((int(cx - 960), int(cy - 540), int(cx + 960), int(cy + 540))).resize((W, H), Image.LANCZOS)
    dim = fr.get("dim", 0.0)
    if dim:
        ys, xs = np.mgrid[0:H, 0:W]; fx = target_x * W; r = np.hypot((xs - fx) / W, (ys - H * target_y) / H)
        m = np.clip(1 - dim * np.clip(r / 0.6, 0, 1.4), 0, 1)[..., None]; im = Image.fromarray((np.array(im) * m).astype(np.uint8))
    im.save(p, quality=92); return im

# ---------- text, badges ----------
def lines_of(spec):
    if spec.get("lines"): return [" ".join(l) if isinstance(l, list) else l for l in spec["lines"]]
    w = spec.get("words", []); return [" ".join(w)] if len(w) <= 2 else [" ".join(w[:len(w) // 2]), " ".join(w[len(w) // 2:])]

def text_block(im, spec, x0, x1, y0, align):
    d = ImageDraw.Draw(im); box = spec.get("box", "yellow"); bc, ink = COL[box], INK[box]; y = y0; maxw = x1 - x0
    for i, ln in enumerate(lines_of(spec)):
        s = spec.get("text_h", 120)
        while d.textlength(ln, font=font("Anton-Regular", s)) + 44 > maxw and s > 40: s -= 4
        f = font("Anton-Regular", s); tw = d.textlength(ln, font=f); bw, bh = tw + 44, s * 1.18
        bx = x0 if align == "l" else (x1 - bw if align == "r" else (x0 + x1) / 2 - bw / 2)
        if i % 2 == 1 and spec.get("alt_box", True) and box == "yellow": bc2, ink2 = COL["white"], INK["white"]
        else: bc2, ink2 = bc, ink
        d.rectangle([bx + 8, y + 8, bx + bw + 8, y + bh + 8], fill=DARK)          # hard shadow
        d.rectangle([bx, y, bx + bw, y + bh], fill=bc2)
        d.text((bx + bw / 2, y + bh / 2), ln, font=f, fill=ink2, anchor="mm"); y += bh + 14
    return y

def badge_pill(im, spec, x, y, align):
    if not (spec.get("badges", True) or spec.get("score", True)): return
    sys.path.insert(0, REPO + "/docs/marketing/photo-posts"); import pl_round as pr
    m = P3.load_match(); r = 34; score = spec.get("score_text") or "{}-{}".format(*m["score"])
    f = font("Anton-Regular", 58); tw = ImageDraw.Draw(im).textlength(score, font=f) if spec.get("score", True) else 0
    w = (2 * r * 2 + 30 if spec.get("badges", True) else 0) + tw + 40; h = 2 * r + 16
    x = x if align == "l" else (x - w if align == "r" else x - w / 2)
    d = ImageDraw.Draw(im); d.rounded_rectangle([x, y, x + w, y + h], radius=h / 2, fill=DARK, outline=(255, 255, 255), width=3); cx = x + 20
    if spec.get("badges", True):
        for nm in (m["home_badge"],):
            d.ellipse([cx, y + 8, cx + 2 * r, y + 8 + 2 * r], fill=(255, 255, 255)); b = pr.badge(nm, int(r * 1.5)); im.paste(b, (int(cx + r - b.width / 2), int(y + 8 + r - b.height / 2)), b); cx += 2 * r + 15
    if spec.get("score", True): d.text((cx + tw / 2, y + h / 2), score, font=f, fill=(255, 255, 255), anchor="mm"); cx += tw + 15
    if spec.get("badges", True):
        nm = m["away_badge"]; d.ellipse([cx, y + 8, cx + 2 * r, y + 8 + 2 * r], fill=(255, 255, 255)); b = pr.badge(nm, int(r * 1.5)); im.paste(b, (int(cx + r - b.width / 2), int(y + 8 + r - b.height / 2)), b)

# ---------- one thumbnail ----------
def render(spec):
    lay = spec.get("layout", "face-left"); fr = spec.get("frame", {}); ov = spec.get("overlay")
    tx = {"face-left": 0.68, "face-right": 0.32, "two-faces": 0.5, "no-face": 0.5}[lay]; tx = spec.get("focus_x", tx)
    if "frame_dim" in spec: fr = {**fr, "dim": spec["frame_dim"]}
    im = background(fr, ov, tx, spec.get("focus_y", 0.62)).convert("RGBA"); fh = int(H * spec.get("face_h", 0.9)); placeholders = []
    fids = spec.get("faces", [])
    slots = {"face-left": ["L"], "face-right": ["R"], "two-faces": ["L", "R"], "no-face": []}[lay]
    for fid, slot in zip(fids, slots):
        f, ph = face_img(fid, fh); placeholders += [fid] if ph else []
        if slot == "R" and faces_db().get(fid, {}).get("faces") == "right": f = f.transpose(Image.FLIP_LEFT_RIGHT)   # look into the picture
        if slot == "L" and faces_db().get(fid, {}).get("faces") == "left": f = f.transpose(Image.FLIP_LEFT_RIGHT)
        o, pad = outlined(f)
        x = spec.get("face_x", -20) if slot == "L" else min(NOGO[0] - 10, W + 20) - o.width + pad
        im.alpha_composite(o, (int(x), H - o.height + pad + 4))
    im = im.convert("RGB")
    # ILLUSTRATION label, on the 3D side, never in the timestamp corner
    d = ImageDraw.Draw(im); f = font("Poppins-ExtraBold", 20)
    lx, la = {"face-left": (W - 18, "r"), "face-right": (18, "l"), "two-faces": (18, "l"), "no-face": (W - 18, "r")}[lay]
    ly = H - 78 if lay != "two-faces" else 44
    if lay == "face-right": ly = H - 34
    anchor = {"r": "rd", "l": "ld", "c": "md"}[la]
    d.text((lx, ly), "ILLUSTRATION", font=f, fill=(255, 255, 255), anchor=anchor, stroke_width=3, stroke_fill=DARK)
    # words + badges on the free side
    if lay == "face-left": x0, x1, al = W * 0.47, W - 30, "r"
    elif lay == "face-right": x0, x1, al = 30, W * 0.55, "l"
    elif lay == "two-faces": x0, x1, al = W * 0.25, W * 0.75, "c"
    else: x0, x1, al = 30, W * spec.get("text_w", 0.62), "l"
    yb = text_block(im, spec, x0, x1, spec.get("text_y", 30), al)
    bx = {"l": x0, "r": x1, "c": (x0 + x1) / 2}[al]
    bp = spec.get("badge_pos", "corner" if lay in ("face-left", "face-right") else "under")
    if bp == "corner": badge_pill(im, spec, 20 if lay == "face-left" else W - 20, 20, "l" if lay == "face-left" else "r")
    else: badge_pill(im, spec, bx, yb + 4, al)
    os.makedirs(OUT, exist_ok=True); out = f"{OUT}/{spec['id']}.jpg"; im.save(out, quality=93)
    os.makedirs(OUT + "/small", exist_ok=True); im.resize((320, 180), Image.LANCZOS).save(f"{OUT}/small/{spec['id']}.jpg", quality=93)
    return out, placeholders

def sheets(specs, name):
    """12 per sheet: big (640x360) with number + id, then the same 12 at real phone size 320x180."""
    fl = font("Poppins-ExtraBold", 26); fs = font("Poppins-Bold", 18); outs = []
    for k in range(0, len(specs), 12):
        grp = specs[k:k + 12]; cols = 3; rows = math.ceil(len(grp) / cols); gw, gh = 640, 360; g = 20
        small_rows = math.ceil(len(grp) / 6)
        SW = cols * gw + (cols + 1) * g; SH = 70 + rows * (gh + 76) + 60 + small_rows * (180 + 40) + 20
        sh = Image.new("RGB", (SW, SH), (30, 32, 40)); d = ImageDraw.Draw(sh)
        d.text((g, 20), f"{name}  (sheet {k // 12 + 1}): full size above, real phone size 320x180 below", font=fl, fill=(255, 255, 255))
        for i, s in enumerate(grp):
            im = Image.open(f"{OUT}/{s['id']}.jpg").resize((gw, gh), Image.LANCZOS); x = g + (i % cols) * (gw + g); y = 70 + (i // cols) * (gh + 76)
            sh.paste(im, (x, y)); d.text((x, y + gh + 6), f"{k + i + 1}. {s['id']}", font=fl, fill=(255, 214, 60))
            d.text((x, y + gh + 40), ("tests: " + s.get("tests", ""))[:68], font=fs, fill=(220, 220, 230))
        y0 = 70 + rows * (gh + 76) + 20; d.text((g, y0), "At 320x180 (how most people see it):", font=fl, fill=(255, 255, 255)); y0 += 44
        for i, s in enumerate(grp):
            im = Image.open(f"{OUT}/small/{s['id']}.jpg"); x = g + (i % 6) * (320 + 10); y = y0 + (i // 6) * (180 + 40)
            sh.paste(im, (x, y)); d.text((x, y + 182), str(k + i + 1), font=fs, fill=(255, 214, 60))
        p = f"{OUT}/sheet_{name}_{k // 12 + 1}.jpg"; sh.save(p, quality=90); outs.append(p)
    return outs

if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--cut":
        crop = tuple(int(v) for v in a[a.index("--crop") + 1].split(",")) if "--crop" in a else None
        fade = float(a[a.index("--fade") + 1]) if "--fade" in a else 0.0
        cut(a[1], a[2], crop, fade); sys.exit()
    data = json.load(open(a[0])); dflt = data.get("defaults", {}); specs = [{**dflt, **s} for s in data["specs"]]
    only = a[a.index("--only") + 1].split(",") if "--only" in a else None
    for s in specs:
        if only and s["id"] not in only: continue
        out, ph = render(s); print(out, ("PLACEHOLDER face: " + ",".join(ph)) if ph else "")
    if not only: print("\n".join(sheets(specs, data.get("name", os.path.basename(a[0])[:-5]))))
