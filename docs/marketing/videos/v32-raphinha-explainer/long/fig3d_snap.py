"""Tiny 3D for the Cunha slip explainer: a pitch, a goal and mannequin footballers, projected and drawn with PIL.
World: x = towards the goal, y = up, z = the player's RIGHT (right-handed axes; a man facing +x has his left at -z). Metres. All of it is an ILLUSTRATION, not real footage."""
import math, numpy as np
from PIL import Image, ImageDraw

def rz(v, a):  # about the lateral (z) axis: + tips "down" towards +x (forward)
    c, s = math.cos(a), math.sin(a); x, y, z = v; return np.array([x*c - y*s, x*s + y*c, z])
def rx(v, a):  # about the forward (x) axis: + tips "up" towards +z (left)
    c, s = math.cos(a), math.sin(a); x, y, z = v; return np.array([x, y*c - z*s, y*s + z*c])
def ry(v, a):  # heading
    c, s = math.cos(a), math.sin(a); x, y, z = v; return np.array([x*c + z*s, y, -x*s + z*c])
D = math.radians

POSE_KEYS = ["pitch", "roll", "Lf", "Lab", "Lk", "Rf", "Rab", "Rk", "aLf", "aLab", "aLe", "aRf", "aRab", "aRe", "air", "yawT"]
def pose(**k): return {key: float(k.get(key, 0)) for key in POSE_KEYS}
def mix(a, b, t): return {k: a[k] + (b[k] - a[k]) * t for k in POSE_KEYS}
def ease(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)

def skeleton(p, root, yaw=0.0):
    """Joints of one man. root = (x, z) on the pitch; the body is grounded so its lowest point touches y=0 (+ p.air)."""
    J = {}
    def legs(side, f, ab, k):
        hip = np.array([0, 0, 0.1 * side]); hip = rx(hip, D(p["roll"]) * 0.4)
        th = rx(rz(np.array([0, -0.46, 0]), D(f)), -side * D(ab) + D(p["roll"]) * 0.4)
        sh = rx(rz(np.array([0, -0.46, 0]), D(f - k)), -side * D(ab) + D(p["roll"]) * 0.4)
        ft = rx(rz(np.array([0.2, 0, 0]), D(f - k) * 0.5), -side * D(ab) * 0.5)
        n = "L" if side > 0 else "R"; J["hip" + n] = hip; J["knee" + n] = hip + th; J["ank" + n] = hip + th + sh; J["toe" + n] = hip + th + sh + ft
    legs(1, p["Lf"], p["Lab"], p["Lk"]); legs(-1, p["Rf"], p["Rab"], p["Rk"])
    up = rx(rz(np.array([0, 1, 0]), -D(p["pitch"])), D(p["roll"]))
    J["pelvis"] = np.zeros(3); J["chest"] = up * 0.42; J["neck"] = up * 0.56; J["head"] = up * 0.7
    def tor(v): return ry(rx(rz(v, -D(p["pitch"])), D(p["roll"])), D(p["yawT"]))
    for side, n in ((1, "L"), (-1, "R")):
        sho = tor(np.array([0, 0.5, 0.19 * side]))
        ua = tor(rx(rz(np.array([0, -0.3, 0]), D(p["a%sf" % n])), -side * D(p["a%sab" % n])))
        fa = tor(rx(rz(np.array([0, -0.28, 0]), D(p["a%sf" % n] + p["a%se" % n])), -side * D(p["a%sab" % n])))
        J["sho" + n] = sho; J["elb" + n] = sho + ua; J["hand" + n] = sho + ua + fa
    low = min(min(v[1] for k, v in J.items() if k != "head"), J["head"][1] - 0.11)
    out = {}
    for k, v in J.items():
        w = ry(v, yaw); out[k] = np.array([w[0] + root[0], v[1] - low + p["air"], root[1] - w[2]])   # facing +x, a man's left is -z
    return out

class Cam:
    def __init__(s, eye, look, fov=40, W=1080, H=1920, cy=None):
        s.e = np.array(eye, float); f = np.array(look, float) - s.e; s.f = f / np.linalg.norm(f)
        r = np.cross(s.f, [0, 1, 0]); s.r = r / np.linalg.norm(r); s.u = np.cross(s.r, s.f)
        s.W, s.H = W, H; s.foc = (W / 2) / math.tan(D(fov) / 2); s.cy = H / 2 if cy is None else cy
    def p(s, P):
        d = np.array(P, float) - s.e; z = d @ s.f; z = max(z, 0.05)
        return (s.W / 2 + s.foc * (d @ s.r) / z, s.cy - s.foc * (d @ s.u) / z, z)

def lerp3(a, b, t): return [a[i] + (b[i] - a[i]) * t for i in range(3)]

def clip_poly(cam, P, near=0.3):
    """Clip a 3D polygon to the camera's near plane, then project it."""
    pts = [np.array(q, float) for q in P]; dep = [(q - cam.e) @ cam.f for q in pts]; out = []
    for i in range(len(pts)):
        a, b, da, db = pts[i], pts[(i + 1) % len(pts)], dep[i], dep[(i + 1) % len(pts)]
        if da >= near: out.append(a)
        if (da >= near) != (db >= near):
            t = (near - da) / (db - da); out.append(a + (b - a) * t)
    return [cam.p(q)[:2] for q in out]

def pitch(im, cam, gx=0.0, sky=((10, 16, 30), (34, 48, 74)), lines=True, stand=(22, 26, 36)):
    W, H = im.size; d = ImageDraw.Draw(im)
    a = np.array(sky[0]); b = np.array(sky[1])
    for y in range(H):
        t = y / H; d.line([(0, y), (W, y)], fill=tuple(int(v) for v in a + (b - a) * t))
    # the stand behind the goal: a dark block with a strip of lights
    st = clip_poly(cam, [[gx + 9, 0, -70], [gx + 9, 0, 70], [gx + 24, 14, 70], [gx + 24, 14, -70]])
    if len(st) > 2: d.polygon(st, fill=stand)
    for i in range(-70, 74):
        x0, x1 = gx + i * 5, gx + (i + 1) * 5
        col = (44, 132, 62) if i % 2 else (50, 144, 68)
        q = clip_poly(cam, [[x0, 0, -45], [x1, 0, -45], [x1, 0, 45], [x0, 0, 45]])
        if len(q) > 2: d.polygon(q, fill=col)
    if not lines: return
    def line3(a, b, w=5, col=(236, 244, 236)):
        q = clip_poly(cam, [a, b, b])
        if len(q) >= 2: d.line(q[:2], fill=col, width=w)
    gl = gx
    line3([gl, 0, -45], [gl, 0, 45])
    for (dx, hz) in ((16.5, 20.16), (5.5, 9.16)):
        line3([gl, 0, -hz], [gl - dx, 0, -hz]); line3([gl - dx, 0, -hz], [gl - dx, 0, hz]); line3([gl - dx, 0, hz], [gl, 0, hz])
    angs = np.linspace(-0.6435, 0.6435, 24)
    for i in range(len(angs) - 1):
        a0, a1 = angs[i], angs[i + 1]
        line3([gl - 11 - 9.15 * math.cos(a0), 0, 9.15 * math.sin(a0)], [gl - 11 - 9.15 * math.cos(a1), 0, 9.15 * math.sin(a1)])
    sp = cam.p([gl - 11, 0, 0])
    if sp[2] > 0.3: d.ellipse([sp[0] - 5, sp[1] - 4, sp[0] + 5, sp[1] + 4], fill=(236, 244, 236))

def goal(im, cam, gx=0.0, net=True):
    d = ImageDraw.Draw(im); w, h, dp = 3.66, 2.44, 1.6
    def L(a, b, wd, col):
        pa, pb = cam.p(a), cam.p(b)
        if pa[2] > 0.1 and pb[2] > 0.1: d.line([pa[:2], pb[:2]], fill=col, width=max(1, int(wd)))
    if net:
        nc = (205, 214, 222)
        for zz in np.linspace(-w, w, 23): L([gx + dp, 0, zz], [gx + dp, h * 0.8, zz], 1, nc); L([gx + dp, h * 0.8, zz], [gx, h, zz], 1, nc)
        for yy in np.linspace(0, h * 0.8, 8): L([gx + dp, yy, -w], [gx + dp, yy, w], 1, nc)
        for zz in (-w, w):
            for yy in np.linspace(0, h, 7): L([gx, yy, zz], [gx + dp, min(yy, h * 0.8), zz], 1, nc)
    zf = cam.p([gx, h, 0])[2]; pw = max(3, 2400 / zf * 0.06)
    for zz in (-w, w): L([gx, 0, zz], [gx, h, zz], pw, (250, 250, 250))
    L([gx, h, -w], [gx, h, w], pw, (250, 250, 250))

KITS = {
    "cunha": dict(look="cunha", shirt=(214, 32, 44), shorts=(250, 250, 250), socks=(24, 24, 28), skin=(156, 104, 74), hair=(30, 22, 18), boots=(250, 250, 250)),
    "mbappe": dict(look="mbappe", shirt=(246, 246, 248), shorts=(246, 246, 248), socks=(246, 246, 248), skin=(120, 80, 58), hair=(24, 18, 14), boots=(255, 120, 40)),
    "keeper": dict(shirt=(40, 200, 120), shorts=(30, 30, 36), socks=(40, 200, 120), skin=(222, 180, 150), hair=(90, 60, 30), boots=(30, 30, 30)),
    "def": dict(shirt=(235, 235, 240), shorts=(200, 30, 40), socks=(235, 235, 240), skin=(180, 130, 100), hair=(30, 20, 15), boots=(20, 20, 20)),
    "ghost": dict(shirt=(130, 150, 170), shorts=(110, 125, 140), socks=(130, 150, 170), skin=(150, 160, 170), hair=(110, 120, 130), boots=(110, 120, 130)),
}
SEGS = [("pelvis", "chest", "shirt", 0.36), ("chest", "neck", "shirt", 0.38), ("shoL", "shoR", "shirt", 0.2),
        ("hipL", "kneeL", "shorts", 0.2), ("hipR", "kneeR", "shorts", 0.2), ("kneeL", "ankL", "socks", 0.14), ("kneeR", "ankR", "socks", 0.14),
        ("ankL", "toeL", "boots", 0.11), ("ankR", "toeR", "boots", 0.11), ("shoL", "elbL", "shirt", 0.13), ("shoR", "elbR", "shirt", 0.13),
        ("elbL", "handL", "skin", 0.1), ("elbR", "handR", "skin", 0.1), ("hipL", "hipR", "shorts", 0.24)]

def shade(c, k): return tuple(max(0, min(255, int(v * k))) for v in c)

def draw_men(im, cam, men, outline=True):
    """men = list of (joints, kit, alpha). Every limb of every man is sorted far-to-near."""
    d = ImageDraw.Draw(im); items = []
    for J, kit, _ in men:
        # shadow on the grass
        pc = J["pelvis"]; s0 = cam.p([pc[0], 0, pc[2]])
        rx_ = cam.foc * 0.45 / s0[2]
        d.ellipse([s0[0] - rx_, s0[1] - rx_ * 0.28, s0[0] + rx_, s0[1] + rx_ * 0.28], fill=(28, 90, 40))
        for a, b, part, w in SEGS:
            pa, pb = cam.p(J[a]), cam.p(J[b]); items.append(((pa[2] + pb[2]) / 2, "seg", pa, pb, kit[part], w))
        items.append((cam.p(J["head"])[2] - 0.05, "head", cam.p(J["head"]), kit, J))
    items.sort(key=lambda t: -t[0])
    for it in items:
        if it[1] == "seg":
            _, _, pa, pb, col, w = it; z = (pa[2] + pb[2]) / 2; px = max(2, cam.foc * w / z)
            if outline: d.line([pa[:2], pb[:2]], fill=(12, 16, 20), width=int(px + 6))
            d.line([pa[:2], pb[:2]], fill=col, width=int(px))
            for q in (pa, pb):
                r = px / 2; d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=col)
        else:
            _, _, ph, kit, J = it; r = cam.foc * (0.15 if kit.get("look") else 0.13) / ph[2]
            d.ellipse([ph[0] - r - 3, ph[1] - r - 3, ph[0] + r + 3, ph[1] + r + 3], fill=(12, 16, 20))
            if kit.get("look"): draw_head(im, cam, J, ph, r, kit); d = ImageDraw.Draw(im)
            else:
                d.ellipse([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], fill=kit["skin"])
                d.chord([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], 180, 360, fill=kit["hair"])

def draw_head(im, cam, J, ph, r, kit):
    """A drawn head that turns with the body (Harry 6 Dec: photo heads looked wrong at every angle). Hair, ear, eyes,
    brows, nose and (Cunha) a beard, placed from where the face points: s = sideways on screen, c = towards the camera."""
    right = J["shoR"] - J["shoL"]; fw = np.cross([0, 1, 0], right); fw = fw / (np.linalg.norm(fw) + 1e-9)
    H = J["head"]; pf = cam.p(H + fw * 0.12); s = max(-1, min(1, (pf[0] - ph[0]) / (cam.foc * 0.12 / ph[2])))
    c = max(-1, min(1, (ph[2] - pf[2]) / 0.12)); sg = 1 if s >= 0 else -1; look = kit["look"]
    R = int(r * 1.5) + 4; L = Image.new("RGBA", (2 * R, 2 * R), (0, 0, 0, 0)); g = ImageDraw.Draw(L); x0, y0 = R, R
    E = lambda cx, cy, rx, ry, col: g.ellipse([x0 + cx - rx, y0 + cy - ry, x0 + cx + rx, y0 + cy + ry], fill=col)
    skin, hair = kit["skin"], kit["hair"]; dk = tuple(int(v * 0.72) for v in skin)
    E(0, 0, r, r, skin)
    if abs(s) > 0.25 or c < -0.3:   # ear(s)
        for ex in ([-s * 0.18 * r] if c > -0.3 else [-0.92 * r, 0.92 * r]): E(ex, 0.08 * r, 0.17 * r, 0.22 * r, dk)
    back = c < -0.35
    if look == "cunha":   # curly top with lighter tips, faded sides
        hx = -s * 0.12 * r; top = -0.6 * r if not back else -0.25 * r
        if abs(s) > 0.3 and not back: E(-sg * 0.5 * r, -0.25 * r, 0.5 * r, 0.45 * r, hair)   # back of the head
        E(hx, top, 0.98 * r, (0.46 if not back else 0.9) * r, hair)
        for i in range(9):
            a = math.radians(190 + i * 20); cx = hx + 0.95 * r * math.cos(a); cy = top + 0.42 * r * math.sin(a)
            E(cx, cy, 0.22 * r, 0.22 * r, hair); E(cx + 0.06 * r, cy - 0.06 * r, 0.07 * r, 0.07 * r, (110, 84, 60))
    else:                 # short, tight
        hx = -s * 0.1 * r
        if abs(s) > 0.3 and not back: E(-sg * 0.5 * r, -0.3 * r, 0.5 * r, 0.42 * r, hair)
        E(hx, -0.62 * r if not back else -0.25 * r, 0.98 * r, (0.42 if not back else 0.9) * r, hair)
    if not back:
        if look == "cunha":   # a short beard along the jaw and a moustache, on the face side
            a0, a1 = (15, 165) if abs(s) < 0.4 else ((-10, 110) if s > 0 else (70, 190))
            g.chord([x0 - r, y0 - r, x0 + r, y0 + r], a0, a1, fill=(40, 28, 22))
            cx = s * 0.2 * r; E(cx, 0.2 * r, 0.72 * r, 0.42 * r, skin)
            mx = s * 0.5 * r; g.line([(x0 + mx - 0.2 * r, y0 + 0.4 * r), (x0 + mx + 0.18 * r, y0 + 0.38 * r)], fill=(40, 28, 22), width=max(2, int(r * 0.1)))
        ex = s * 0.55 * r; ey = 0.06 * r
        eyes = [ex] if abs(s) > 0.55 else [ex - 0.3 * r * (1 - abs(s) * 0.6), ex + 0.3 * r * (1 - abs(s) * 0.6)]
        for x in eyes:
            E(x, ey, 0.11 * r, 0.08 * r, (250, 250, 250)); E(x + s * 0.03 * r, ey, 0.065 * r, 0.065 * r, (20, 16, 14))
            g.line([(x0 + x - 0.15 * r, y0 + ey - 0.19 * r), (x0 + x + 0.15 * r, y0 + ey - 0.16 * r)], fill=hair, width=max(2, int(r * 0.08)))
        if abs(s) > 0.35:   # nose pokes past the outline when side-on
            nx = sg * 0.98 * r
            g.polygon([(x0 + nx, y0 + 0.02 * r), (x0 + nx + sg * 0.17 * r, y0 + 0.22 * r), (x0 + nx, y0 + 0.3 * r)], fill=skin)
        mx = s * 0.5 * r; g.line([(x0 + mx - 0.12 * r, y0 + 0.53 * r), (x0 + mx + 0.1 * r, y0 + 0.52 * r)], fill=(150, 70, 62), width=max(2, int(r * 0.07)))
    m = Image.new("L", L.size, 0); ImageDraw.Draw(m).ellipse([x0 - r, y0 - r * (1.25 if look == "cunha" else 1.0), x0 + r * 1.2, y0 + r], fill=255)
    if not back and abs(s) > 0.35: ImageDraw.Draw(m).polygon([(x0 + sg * 0.9 * r, y0), (x0 + sg * 1.25 * r, y0 + 0.25 * r), (x0 + sg * 0.9 * r, y0 + 0.35 * r)], fill=255)
    if look == "cunha":
        ImageDraw.Draw(m).ellipse([x0 - r * 1.25, y0 - r * 1.3, x0 + r * 1.25, y0 + 0.2 * r], fill=255)
    L.putalpha(Image.fromarray(np.minimum(np.array(L.getchannel("A")), np.array(m))))
    im.paste(L, (int(ph[0] - R), int(ph[1] - R)), L)

def ball(im, cam, P, trail=None):
    d = ImageDraw.Draw(im)
    if trail:
        pts = [cam.p(q) for q in trail]; pts = [(q[0], q[1]) for q in pts if q[2] > 0.1]
        for i in range(1, len(pts)):
            d.line([pts[i - 1], pts[i]], fill=(255, 255, 255), width=max(2, int(10 * i / len(pts))))
    s = cam.p([P[0], 0, P[2]]); r = cam.foc * 0.11 / s[2]
    d.ellipse([s[0] - r, s[1] - r * 0.3, s[0] + r, s[1] + r * 0.3], fill=(28, 90, 40))
    q = cam.p(P); r = max(4, cam.foc * 0.11 / q[2])
    d.ellipse([q[0] - r - 2, q[1] - r - 2, q[0] + r + 2, q[1] + r + 2], fill=(10, 12, 14))
    d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=(250, 250, 250))
    d.ellipse([q[0] - r * 0.35, q[1] - r * 0.35, q[0] + r * 0.35, q[1] + r * 0.35], fill=(40, 40, 46))
