"""Pictures of a move on the match man, from behind and from the side (raster.c does the drawing)."""
import ctypes, io, json, os, struct, subprocess
import numpy as np
from body import ROOT, HERE, CACHE, BR, qmat

FP = np.ctypeslib.ndpointer(np.float32, flags="C_CONTIGUOUS")
IP = np.ctypeslib.ndpointer(np.int32, flags="C_CONTIGUOUS")
UP = np.ctypeslib.ndpointer(np.uint8, flags="C_CONTIGUOUS")
LIGHT = np.array([0.42, 0.80, -0.44], np.float32)
LIGHT /= np.linalg.norm(LIGHT)
KIT = {"red": ((0.80, 0.10, 0.13), (0.95, 0.95, 0.96), (0.80, 0.10, 0.13), (0.80, 0.10, 0.13), (0.16, 0.16, 0.18)),
       # working sheets: the left sock is blue and the right one yellow, so the feet can't be mixed up
       "work": ((0.93, 0.94, 0.96), (0.16, 0.19, 0.28), (0.20, 0.45, 0.95), (0.98, 0.78, 0.10), (0.12, 0.12, 0.13))}
_lib = None
_tex = {}


def lib():
    global _lib
    if _lib is None:
        os.makedirs(CACHE, exist_ok=True)
        src, so = os.path.join(HERE, "raster.c"), os.path.join(CACHE, "raster.so")
        if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(src):
            subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", "-o", so, src, "-lm"], check=True)
        _lib = ctypes.CDLL(so)
        i = ctypes.c_int
        _lib.draw_ground.argtypes = [FP, i, i, FP, FP, i]
        _lib.draw_shadow.argtypes = [FP, IP, i, FP, FP, i, i, FP]
        _lib.draw_body.argtypes = [FP, FP, FP, FP, FP, IP, i, FP, FP, i, i, FP, FP, UP, i, i, UP, i, i, FP, FP]
        _lib.draw_ball.argtypes = [FP, ctypes.c_float, FP, FP, FP, i, i, FP, FP]
    return _lib


def textures(name):
    """The man's own painted skin and his kit mask, out of his model file."""
    if name not in _tex:
        from PIL import Image
        d = open(os.path.join(ROOT, "public", "star", "people3d", name + ".glb"), "rb").read()
        n = struct.unpack("<I", d[12:16])[0]
        j, base = json.loads(d[20:20 + n]), 28 + n
        out = []
        for im in j["images"][:2]:
            bv = j["bufferViews"][im["bufferView"]]
            o = base + bv.get("byteOffset", 0)
            out.append(np.asarray(Image.open(io.BytesIO(d[o:o + bv["byteLength"]])).convert("RGB")).copy())
        _tex[name] = out
    return _tex[name]


def camera(eye, look, fov, W, H):
    eye, look = np.asarray(eye, float), np.asarray(look, float)
    f = look - eye
    f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return np.concatenate([eye, r, u, f, [H / 2 / np.tan(np.radians(fov) / 2), W / 2, H / 2]]).astype(np.float32)


def view(kind, at, W, H, size=2.35):
    """The cameras: behind (what a player of the game sees), side (his right side), front, high (from above and behind)."""
    x, z = at
    fov = 24.0
    d = size / 2 / np.tan(np.radians(fov) / 2)
    mid = np.array([x, 0.86, z])
    eye = {"behind": mid + [0, d * 0.20, -d * 0.98], "side": mid + [-d, d * 0.09, 0], "left": mid + [d, d * 0.09, 0], "front": mid + [0, d * 0.12, d], "high": mid + [0, d * 0.72, -d * 0.70], "quarter": mid + [-d * 0.62, d * 0.22, -d * 0.76]}[kind]
    return camera(eye, mid, fov, W, H)


def picture(bd, local, hips, frame, cam, W, H, ball=None, turn=None, kit="work", ss=2, grid=True, match=False):
    """One picture: the man at a frame of a baked move, with the ball."""
    L = lib()
    w, h = W * ss, H * ss
    c = cam.copy()
    c[12:15] *= ss
    zb = np.full(w * h, 1e9, np.float32)
    rgb = np.zeros(w * h * 3, np.float32)
    L.draw_ground(c, w, h, zb, rgb, 1 if grid else 0)
    V, N = bd.skin(local, hips, frame, match)
    V, N = V.astype(np.float32).copy(), N.astype(np.float32).copy()
    tri = bd.g["I"].astype(np.int32).copy()
    sh = np.zeros(w * h, np.float32)
    L.draw_shadow(V, tri, len(tri), c, LIGHT, w, h, sh)
    if ball is not None:
        # the ball's shadow: a flat disc of points round it
        a = np.linspace(0, 2 * np.pi, 33)[:-1]
        b = np.asarray(ball, float)
        ring = np.stack([b[0] + BR * np.cos(a), np.full_like(a, b[1]), b[2] + BR * np.sin(a)], 1)
        pts = np.vstack([b[None], ring]).astype(np.float32).copy()
        fan = np.array([[0, 1 + k, 1 + (k + 1) % 32] for k in range(32)], np.int32)
        L.draw_shadow(pts, fan, 32, c, LIGHT, w, h, sh)
    img = rgb.reshape(h, w, 3)
    m = sh.reshape(h, w)
    k = np.ones(5) / 5
    for ax in (0, 1):
        m = np.apply_along_axis(lambda v: np.convolve(v, k, "same"), ax, m) if ss > 1 else m
    img *= (1 - 0.42 * m)[..., None]
    rgb = img.reshape(-1).astype(np.float32).copy()
    tex, mask = textures(bd.name)
    leg = np.where(np.char.startswith(bd.dom.astype(str), "Left"), 1.0, -1.0) * np.isin(np.char.replace(np.char.replace(bd.dom.astype(str), "Left", ""), "Right", ""), ["UpLeg", "Leg", "Foot", "ToeBase"])
    kl = bd.meta["kit"]
    lines = np.array([kl["hemY"], kl["shortsLoY"], kl["sockY"], kl["bootY"]], np.float32)
    L.draw_body(V, N, bd.g["UV"].astype(np.float32).copy(), bd.g["P"].astype(np.float32).copy(), leg.astype(np.float32).copy(), tri, len(tri), c, LIGHT, w, h, zb, rgb,
                tex, tex.shape[1], tex.shape[0], mask, mask.shape[1], mask.shape[0], np.array(KIT[kit], np.float32).reshape(-1).copy(), lines)
    if ball is not None:
        R = np.eye(3) if turn is None else qmat(turn)
        L.draw_ball(np.asarray(ball, np.float32).copy(), BR, R.astype(np.float32).reshape(-1).copy(), c, LIGHT, w, h, zb, rgb)
    out = rgb.reshape(h, w, 3)
    if ss > 1:
        out = out.reshape(H, ss, W, ss, 3).mean((1, 3))
    return (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)


def sheet(cells, cols, path, title=None, labels=None, quality=82):
    """Pictures side by side with a line of words over each."""
    from PIL import Image, ImageDraw, ImageFont
    H, W = cells[0].shape[:2]
    rows = (len(cells) + cols - 1) // cols
    top = 34 if title else 0
    img = Image.new("RGB", (cols * W, rows * H + top), (245, 246, 248))
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
        big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 19)
    except OSError:
        font = big = ImageFont.load_default()
    if title:
        d.text((10, 6), title, fill=(20, 24, 32), font=big)
    for i, c in enumerate(cells):
        x, y = (i % cols) * W, (i // cols) * H + top
        img.paste(Image.fromarray(c), (x, y))
        if labels and labels[i]:
            w = d.textlength(labels[i], font=font)
            d.rectangle([x + 4, y + 4, x + 12 + w, y + 25], fill=(20, 24, 32))
            d.text((x + 8, y + 6), labels[i], fill=(255, 255, 255), font=font)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, quality=quality)
    return img.size
