"""v55 v6: the film renderer. The praised v56 cold-open look (knowitball-explainer rules 13b and 15: a stand full of people, boards,
soft background, the dark warm grade) as a real little 3D renderer, so every shot can be somewhere else, at another time of day, from
another height: a full bowl of two tiers, a roof with floodlights, a pitch with every line, or a training ground at dusk.

Our own men stay our own men: the same skeletons (men3d.skeleton7: joint for joint, one size for everybody, RUL-3D-006), but every limb
is a lit, solid shape in one depth buffer (so a hand in front of a shirt is in front of it), with a thin ink edge, their name and number
on the back, and a real shadow on the grass. Plain drawn heads: never a real face. Everything is an ILLUSTRATION.

  P = place("bernabeu")            # one of PLACES
  im = shot(P, cam(eye, look, foc), [(J, "bellrm"), ...], balls=[(xyz, spin)], t=seconds)      # an RGBA frame, graded
  python3 film55.py                # a sheet of every place + the men, into the scratchpad
World (fig3d): x towards the goal (goal line x = 0, the other one x = -105), y up, z to the right of a man facing +x. Metres."""
import math, os, sys
import numpy as np, cv2
from numba import njit
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); V32 = HERE + "/../../v32-raphinha-explainer/long"
sys.path.insert(0, HERE); sys.path.insert(0, V32)
import men3d as M
cv2.setNumThreads(1)
W, H = 1920, 1080
FONT = M.PF

# ================================================================== the camera (z = depth along the view, like fig3d.Cam)
class Cam:
    def __init__(s, eye, look, foc=1500, cy=520, roll=0.0, w=W, h=H):
        s.e = np.array(eye, float); f = np.array(look, float) - s.e; s.dist = float(np.linalg.norm(f)); s.f = f / s.dist
        r = np.cross(s.f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, s.f)
        a = math.radians(roll); s.r = r * math.cos(a) + u * math.sin(a); s.u = u * math.cos(a) - r * math.sin(a)
        s.foc, s.cy, s.W, s.H = float(foc), float(cy), w, h
    def p(s, P):
        d = np.asarray(P, float) - s.e; z = float(d @ s.f); zz = max(z, 0.05)
        return (s.W / 2 + s.foc * float(d @ s.r) / zz, s.cy - s.foc * float(d @ s.u) / zz, z)
def cam(eye, look, foc=1500, cy=520, roll=0.0, hand=0.0, t=0.0, w=W, h=H):
    """hand: a little handheld drift of the aim (metres at the subject), so no shot is ever dead still."""
    look = np.array(look, float); eye = np.array(eye, float)
    if hand:
        look = look + hand * np.array([0.6 * math.sin(1.1 * t + 2), 0.7 * math.sin(1.7 * t) + 0.3 * math.sin(3.1 * t + 1), 0.6 * math.sin(1.3 * t + 4)])
        eye = eye + hand * 0.6 * np.array([math.sin(0.9 * t), 0.4 * math.sin(1.2 * t + 1), math.sin(0.8 * t + 2)])
    return Cam(eye, look, foc, cy, roll, w, h)
def path(keys, t):
    """[(time, eye, look, foc)] -> eased (eye, look, foc) at t."""
    if t <= keys[0][0]: return [np.array(keys[0][1], float), np.array(keys[0][2], float), keys[0][3]]
    for a, b in zip(keys, keys[1:]):
        if t < b[0]:
            q = (t - a[0]) / (b[0] - a[0]); q = q * q * (3 - 2 * q)
            return [np.array(a[1], float) * (1 - q) + np.array(b[1], float) * q, np.array(a[2], float) * (1 - q) + np.array(b[2], float) * q, a[3] * (1 - q) + b[3] * q]
    k = keys[-1]; return [np.array(k[1], float), np.array(k[2], float), k[3]]

# ================================================================== baked textures: the crowd, the LED boards, noise
_T = {}
def _noise():
    if "n" not in _T:
        r = np.random.default_rng(3); n = r.random((512, 512)).astype(np.float32); n = cv2.GaussianBlur(np.tile(n, (3, 3)), (0, 0), 0.9)[512:1024, 512:1024]
        _T["n"] = (n - n.mean()) / n.std() * 0.5
    return _T["n"]
PPM = 32                                           # crowd texture: pixels a metre
def _crowd(pal, seed, full=0.97):
    """A 64 m x 16 m block of people: 20 rows of seats, a head, shoulders in a colour of the palette, some arms up, aisles."""
    key = ("c", tuple(map(tuple, pal)), seed)
    if key in _T: return _T[key]
    r = np.random.default_rng(seed); im = np.zeros((16 * PPM, 64 * PPM, 3), np.uint8); im[:] = (16, 16, 21); S = 3
    skins = [(222, 180, 150), (196, 150, 118), (150, 104, 78), (110, 74, 54), (232, 196, 170)]; hairs = [(30, 24, 20), (70, 50, 32), (120, 90, 55), (20, 18, 18), (150, 150, 150)]
    for row in range(19, -1, -1):                 # the back rows first (v grows upwards)
        y = im.shape[0] - int((row + 0.35) * 0.8 * PPM)
        cv2.line(im, (0, y + 9), (im.shape[1], y + 9), (30, 30, 38), 2)
        for i in range(128):
            if r.random() > full: continue
            x = int((i + 0.5 + r.uniform(-0.18, 0.18)) * 0.5 * PPM); c = np.array(pal[r.integers(len(pal))]) * r.uniform(0.72, 1.12); c = tuple(int(min(255, v)) for v in c)
            yy = y - int(r.integers(0, 6)); sk = skins[r.integers(5)]
            if r.random() < 0.16:                  # arms up
                for s in (-1, 1): cv2.line(im, (x + s * 6, yy + 2), (x + s * 9, yy - 17), sk, 3, cv2.LINE_AA)
            cv2.ellipse(im, (x, yy + 8), (8, 11), 0, 0, 360, c, -1, cv2.LINE_AA)
            cv2.circle(im, (x, yy - 7), 5, sk, -1, cv2.LINE_AA); cv2.ellipse(im, (x, yy - 9), (5, 4), 0, 180, 360, hairs[r.integers(5)], -1, cv2.LINE_AA)
    for a in range(4):                             # the aisles
        x = int((a * 16 + 8) * PPM); im[:, x - 18:x + 18] = (34, 34, 40)
        for row in range(0, 40): cv2.line(im, (x - 18, row * 13), (x + 18, row * 13), (58, 58, 66), 1)
    mips = [im.astype(np.float32) / 255]
    while mips[-1].shape[0] > 2: a = mips[-1]; mips.append(cv2.resize(a, (a.shape[1] // 2, a.shape[0] // 2), interpolation=cv2.INTER_AREA))
    _T[key] = _pack(mips); return _T[key]
def _pack(mips):
    off = np.zeros((len(mips), 3), np.int64); flat = []; o = 0
    for i, m in enumerate(mips): off[i] = (o, m.shape[0], m.shape[1]); flat.append(m.reshape(-1, 3)); o += m.shape[0] * m.shape[1]
    return np.concatenate(flat).astype(np.float32), off
def _boards(cols):
    """The LED boards: 96 m x 0.95 m of our own words (KNOWITBALL), no sponsor."""
    key = ("b", tuple(map(tuple, cols)))
    if key in _T: return _T[key]
    im = Image.new("RGB", (96 * 40, 40)); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT + "Poppins-ExtraBold.ttf", 30); n = 8; w = im.width // n
    for i in range(n):
        c = cols[i % len(cols)]; d.rectangle([i * w, 0, (i + 1) * w, 40], fill=tuple(c)); fg = (18, 22, 34) if sum(c) > 420 else (250, 250, 250)
        for k, t in enumerate(("KNOWITBALL", "KNOWITBALL")): d.text((i * w + 20 + k * w // 2, -3), t, font=f, fill=fg)
    mips = [np.asarray(im).astype(np.float32) / 255]
    while mips[-1].shape[0] > 2: a = mips[-1]; mips.append(cv2.resize(a, (a.shape[1] // 2, a.shape[0] // 2), interpolation=cv2.INTER_AREA))
    _T[key] = _pack(mips); return _T[key]

# ================================================================== the places (light, sky, crowd, grass): the look of a shot
RW, WH, NV, GY, BK, YL, SK = (200, 34, 44), (232, 232, 236), (34, 44, 92), (110, 114, 124), (30, 30, 36), (240, 196, 50), (90, 150, 220)
def _pl(**k): return k
PLACES = {
    # bowl=1 a stadium; 0 a training ground with trees. sun: where the light comes from. key/amb: its colour, the sky's fill
    "bernabeu": _pl(bowl=1, pal=[WH, WH, WH, WH, (206, 200, 214), NV, BK, (90, 70, 140)], brd=[(24, 28, 60), (240, 240, 244), (24, 28, 60), (222, 176, 60)], sky=((8, 10, 24), (24, 26, 48)),
                    grass=(0.155, 0.40, 0.165), sun=(-0.35, 0.80, 0.48), key=(1.10, 1.06, 0.98), amb=(0.40, 0.43, 0.52), crowd=0.72, haze=(0.16, 0.17, 0.26), hz=0.0035, lamps=1.0, mow=0),
    "dayaway": _pl(bowl=1, pal=[SK, SK, WH, (40, 80, 160), YL, GY, (210, 90, 60)], brd=[(250, 250, 250), (20, 90, 180), (240, 200, 40)], sky=((70, 140, 220), (190, 220, 240)),
                   grass=(0.22, 0.42, 0.17), sun=(-0.55, 0.62, -0.56), key=(1.28, 1.20, 1.0), amb=(0.52, 0.60, 0.72), crowd=1.0, haze=(0.66, 0.76, 0.86), hz=0.0022, lamps=0.0, mow=1),
    "dusk": _pl(bowl=1, pal=[(70, 40, 60), (150, 60, 50), BK, NV, (190, 120, 70), GY], brd=[(230, 90, 40), (40, 24, 50), (250, 180, 70)], sky=((52, 40, 92), (250, 140, 70)),
                grass=(0.20, 0.36, 0.13), sun=(0.80, 0.30, -0.52), key=(1.30, 0.92, 0.60), amb=(0.42, 0.39, 0.54), crowd=0.70, haze=(0.60, 0.34, 0.28), hz=0.0045, lamps=0.35, mow=0),
    "red": _pl(bowl=1, pal=[RW, RW, RW, (150, 26, 34), WH, BK, BK], brd=[(200, 24, 36), (244, 244, 246), (18, 20, 28)], sky=((10, 10, 18), (34, 20, 26)),
               grass=(0.13, 0.37, 0.14), sun=(0.42, 0.78, 0.46), key=(1.12, 1.04, 0.96), amb=(0.42, 0.38, 0.44), crowd=0.85, haze=(0.22, 0.12, 0.14), hz=0.004, lamps=1.0, mow=1),
    "paris": _pl(bowl=1, pal=[(40, 60, 150), (40, 60, 150), WH, (200, 40, 50), NV, BK], brd=[(24, 44, 120), (244, 244, 246), (206, 34, 50)], sky=((14, 18, 60), (60, 60, 130)),
                 grass=(0.13, 0.38, 0.20), sun=(0.5, 0.74, -0.44), key=(1.18, 1.20, 1.34), amb=(0.46, 0.50, 0.70), crowd=0.85, haze=(0.16, 0.20, 0.42), hz=0.0045, lamps=1.0, mow=0),
    "usa": _pl(bowl=1, pal=[WH, (200, 40, 50), NV, (232, 232, 236), (230, 160, 60), SK], brd=[(200, 40, 50), (250, 250, 250), (30, 50, 120)], sky=((60, 130, 226), (206, 226, 240)),
               grass=(0.27, 0.45, 0.17), sun=(-0.30, 0.86, 0.42), key=(1.34, 1.24, 1.02), amb=(0.54, 0.60, 0.68), crowd=1.05, haze=(0.74, 0.80, 0.86), hz=0.0020, lamps=0.0, mow=0),
    "grey": _pl(bowl=1, pal=[(0, 87, 184), (0, 87, 184), WH, GY, BK, (60, 70, 90)], brd=[(0, 87, 184), (250, 250, 250), YL], sky=((120, 132, 148), (190, 198, 206)),
                grass=(0.20, 0.41, 0.19), sun=(-0.2, 0.93, -0.3), key=(0.82, 0.86, 0.92), amb=(0.66, 0.70, 0.76), crowd=0.85, haze=(0.62, 0.66, 0.72), hz=0.006, lamps=0.5, mow=1),
    "euro": _pl(bowl=1, pal=[WH, WH, WH, (200, 40, 50), (60, 90, 170), GY, BK], brd=[(20, 60, 160), (250, 250, 250), (0, 150, 120)], sky=((90, 110, 170), (238, 196, 150)),
                grass=(0.20, 0.45, 0.17), sun=(-0.62, 0.45, 0.64), key=(1.25, 1.06, 0.82), amb=(0.50, 0.52, 0.62), crowd=0.95, haze=(0.62, 0.56, 0.56), hz=0.003, lamps=0.5, mow=1),
    "moscow": _pl(bowl=1, pal=[(24, 60, 160), (24, 60, 160), RW, RW, WH, BK, BK], brd=[(16, 30, 90), (220, 226, 240), (150, 20, 34)], sky=((4, 6, 14), (12, 18, 34)),
                  grass=(0.115, 0.33, 0.20), sun=(0.30, 0.80, -0.52), key=(1.30, 1.28, 1.30), amb=(0.45, 0.47, 0.56), crowd=0.72, haze=(0.13, 0.19, 0.30), hz=0.005, lamps=1.25, mow=1),
    "training": _pl(bowl=0, pal=[GY], brd=[(40, 40, 50)], sky=((58, 62, 128), (255, 168, 92)), grass=(0.24, 0.37, 0.14), sun=(0.62, 0.34, -0.70), key=(1.55, 1.12, 0.76), amb=(0.60, 0.56, 0.72),
                    crowd=0, haze=(0.78, 0.48, 0.36), hz=0.004, lamps=0, mow=0),
    "morning": _pl(bowl=0, pal=[GY], brd=[(40, 40, 50)], sky=((120, 170, 214), (236, 232, 214)), grass=(0.25, 0.41, 0.20), sun=(-0.60, 0.42, 0.68), key=(1.26, 1.16, 0.96), amb=(0.56, 0.62, 0.72),
                   crowd=0, haze=(0.84, 0.86, 0.84), hz=0.008, lamps=0, mow=1),
}
def place(n): return dict(PLACES[n], name=n)

# ================================================================== the background: pitch + bowl + sky, one ray a pixel
@njit(cache=True, fastmath=True)
def _tex(flat, off, lv, x, y):
    if lv < 0: lv = 0
    if lv > off.shape[0] - 1: lv = off.shape[0] - 1
    o, h, w = off[lv, 0], off[lv, 1], off[lv, 2]; fx = x * w - 0.5; fy = y * h - 0.5; ix = int(math.floor(fx)); iy = int(math.floor(fy)); ax = fx - ix; ay = fy - iy
    x0 = ix % w; x1 = (ix + 1) % w; y0 = min(max(iy, 0), h - 1); y1 = min(max(iy + 1, 0), h - 1)
    a, b, c, d = o + y0 * w + x0, o + y0 * w + x1, o + y1 * w + x0, o + y1 * w + x1
    k0, k1, k2, k3 = (1 - ax) * (1 - ay), ax * (1 - ay), (1 - ax) * ay, ax * ay
    return (flat[a, 0] * k0 + flat[b, 0] * k1 + flat[c, 0] * k2 + flat[d, 0] * k3, flat[a, 1] * k0 + flat[b, 1] * k1 + flat[c, 1] * k2 + flat[d, 1] * k3, flat[a, 2] * k0 + flat[b, 2] * k1 + flat[c, 2] * k2 + flat[d, 2] * k3)
@njit(cache=True, fastmath=True)
def _ns(n, x, y):
    ix = int(math.floor(x)); iy = int(math.floor(y)); ax = x - ix; ay = y - iy; a = n[iy & 511, ix & 511]; b = n[iy & 511, (ix + 1) & 511]; c = n[(iy + 1) & 511, ix & 511]; d = n[(iy + 1) & 511, (ix + 1) & 511]
    return (a * (1 - ax) + b * ax) * (1 - ay) + (c * (1 - ax) + d * ax) * ay
@njit(cache=True, fastmath=True)
def _cov(d, aa, w=0.06):
    a = max(aa, 0.004); return min(1.0, max(0.0, (w - d) / a + 0.5)) * min(1.0, 2 * w / a)
# the bowl's cross-section behind the boards: (distance outwards, height) pairs, kind: 0 board, 1 wall, 2 crowd, 3 ribbon, 4 roof, 5 back wall, 6 lamps
PROF = np.array([[3.5, 0.0, 3.5, 0.95, 0], [6.0, 0.0, 6.0, 1.35, 1], [6.0, 1.35, 24.0, 11.5, 2], [23.0, 11.5, 23.0, 13.0, 3], [23.0, 13.0, 39.0, 25.0, 2],
                 [39.0, 25.0, 39.0, 30.0, 5], [39.0, 30.0, 17.0, 31.5, 4], [17.0, 30.6, 17.0, 32.2, 6]], np.float64)
@njit(cache=True, fastmath=True)
def _bg(w, h, E, F, R, U, foc, cy, prof, cf, co, bf, bo, ns, sk0, sk1, gr, sun, key, amb, crowd, haze, hz, lamps, mow, bowl, t, cheer, half, out, dep):
    seed = int(t * 7.0); stand = np.zeros((h // 2 + 2, w // 2 + 2), np.uint8)
    for jj in range(h * (2 if half else 1)):
        odd = half and jj >= h; j = jj % h                      # half: the stands are drawn on every second pixel, then filled in (they are out of focus)
        for i in range(w):
            even = (j & 1) == 0 and (i & 1) == 0
            if half and not odd and not even: dep[j, i] = -1.0; continue
            if odd:
                if even: continue
                j0, i0 = j - (j & 1), i - (i & 1); j1, i1 = min(j0 + 2, h - 2), min(i0 + 2, w - 2)
                if (j1 | i1) & 1: j1 -= j1 & 1; i1 -= i1 & 1
                if stand[j0 >> 1, i0 >> 1] and stand[j1 >> 1, i0 >> 1] and stand[j0 >> 1, i1 >> 1] and stand[j1 >> 1, i1 >> 1]:
                    ax = 0.5 if i & 1 else 0.0; ay = 0.5 if j & 1 else 0.0
                    for q in range(3): out[j, i, q] = (out[j0, i0, q] * (1 - ax) + out[j0, i1, q] * ax) * (1 - ay) + (out[j1, i0, q] * (1 - ax) + out[j1, i1, q] * ax) * ay
                    dep[j, i] = dep[j0, i0]; continue
            a = (i + 0.5 - w * 0.5) / foc; b = -(j + 0.5 - cy) / foc
            dx = F[0] + R[0] * a + U[0] * b; dy = F[1] + R[1] * a + U[1] * b; dz = F[2] + R[2] * a + U[2] * b
            best = 1e9; kind = -1; c0 = c1 = c2 = 0.0; hv = 0.0; ha = 0.0; hs = 0.0; side = 0; hh = 0.0
            if dy < -1e-6: best = -E[1] / dy; kind = 10
            gx, gz = E[0] + best * dx, E[2] + best * dz; inside = kind == 10 and gx < 5.9 and gx > -110.9 and abs(gz) < 37.4      # the grass in front of every board: nothing can hide it
            if inside: pass
            elif bowl:
                for s in range(4):
                    if s == 0: es, ds, ea, da = E[2] - 34.0, dz, E[0], dx
                    elif s == 1: es, ds, ea, da = -E[2] - 34.0, -dz, E[0], dx
                    elif s == 2: es, ds, ea, da = E[0] - 2.5, dx, E[2], dz
                    else: es, ds, ea, da = -E[0] - 105.0 - 2.5, -dx, E[2], dz
                    if ds <= 1e-6: continue
                    for q in range(prof.shape[0]):
                        s0, h0, s1, h1, kd = prof[q]; ex = s1 - s0; ey = h1 - h0
                        den = ds * ey - dy * ex
                        if abs(den) < 1e-9: continue
                        tt = ((s0 - es) * ey - (h0 - E[1]) * ex) / den
                        if tt <= 0.05 or tt >= best: continue
                        v = ((es + tt * ds - s0) * ex + (E[1] + tt * dy - h0) * ey) / (ex * ex + ey * ey)
                        if v < 0 or v > 1: continue
                        best = tt; kind = int(kd); hv = v * math.sqrt(ex * ex + ey * ey); ha = ea + tt * da; side = s; hs = v; hh = E[1] + tt * dy
            else:
                # a line of trees round the training ground
                for s in range(4):
                    if s == 0: es, ds, ea, da = E[2] - 58.0, dz, E[0], dx
                    elif s == 1: es, ds, ea, da = -E[2] - 58.0, -dz, E[0], dx
                    elif s == 2: es, ds, ea, da = E[0] - 34.0, dx, E[2], dz
                    else: es, ds, ea, da = -E[0] - 150.0, -dx, E[2], dz
                    if ds <= 1e-6: continue
                    tt = -es / ds
                    if tt <= 0 or tt >= best: continue
                    y = E[1] + tt * dy; al = ea + tt * da + s * 77.0
                    top = 8.5 + 2.6 * _ns(ns, al * 0.11, 3.5) + 1.5 * _ns(ns, al * 0.45, 9.5) + 0.7 * _ns(ns, al * 1.9, 21.5)
                    if y < top and y >= 0: best = tt; kind = 7; ha = al; hh = y; hs = y / max(1.0, top)
            fp = best / foc
            if kind == 10:
                x = E[0] + best * dx; z = E[2] + best * dz
                aax = abs(best * R[0]) / foc; aaz = abs(best * R[2]) / foc
                dt = E[1] / (dy * dy) * (-U[1] / foc); aax += abs(dt * dx - best * U[0] / foc); aaz += abs(dt * dz - best * U[2] / foc); fpg = aax + aaz
                st = 1.0
                k = math.floor(x / 5.5) + (math.floor((z + 34) / 8.5) if mow else 0); st = 1.075 if int(k) & 1 else 0.925
                n = 0.10 * _ns(ns, x * 0.13 + 7, z * 0.13) + 0.07 * _ns(ns, x * 0.8, z * 0.8 + 11)
                f1 = max(0.0, 1 - fpg / 0.12); f2 = max(0.0, 1 - fpg / 0.030); f3 = max(0.0, 1 - fpg / 0.011)
                n += 0.11 * f1 * _ns(ns, x * 9, z * 9) + 0.15 * f2 * _ns(ns, x * 34, z * 21) + 0.17 * f3 * _ns(ns, x * 120, z * 63)
                g = st * (1 + n); lit = 0.62 + 0.55 * max(0.0, sun[1])
                c0 = gr[0] * g * (amb[0] * 0.8 + key[0] * lit * 0.62); c1 = gr[1] * g * (amb[1] * 0.8 + key[1] * lit * 0.62); c2 = gr[2] * g * (amb[2] * 0.8 + key[2] * lit * 0.62)
                ug = min(-x, 105.0 + x); az = abs(z); ln = 0.0
                if az < 34.06:
                    ln = max(ln, _cov(abs(ug), aax)); ln = max(ln, _cov(abs(x + 52.5), aax))
                    if az < 20.22: ln = max(ln, _cov(abs(ug - 16.5), aax))
                    if az < 9.22: ln = max(ln, _cov(abs(ug - 5.5), aax))
                if ug > -0.06:
                    ln = max(ln, _cov(abs(az - 34.0), aaz))
                    if ug < 16.56: ln = max(ln, _cov(abs(az - 20.16), aaz))
                    if ug < 5.56: ln = max(ln, _cov(abs(az - 9.16), aaz))
                    ln = max(ln, _cov(abs(math.sqrt((x + 52.5) ** 2 + z * z) - 9.15), max(aax, aaz)))
                    dsp = math.sqrt((ug - 11) ** 2 + z * z); ln = max(ln, _cov(dsp, max(aax, aaz), 0.12))
                    if ug > 16.5: ln = max(ln, _cov(abs(dsp - 9.15), max(aax, aaz)))
                ln *= 0.86 + 0.25 * f1 * _ns(ns, x * 13, z * 13)
                if az > 34.4 or ug < -0.4:      # the apron round the pitch
                    c0 *= 0.80; c1 *= 0.80; c2 *= 0.80
                L0 = 0.93 * (amb[0] * 0.55 + key[0] * 0.55); L1 = 0.95 * (amb[1] * 0.55 + key[1] * 0.55); L2 = 0.93 * (amb[2] * 0.55 + key[2] * 0.55)
                c0 += (L0 - c0) * ln; c1 += (L1 - c1) * ln; c2 += (L2 - c2) * ln
            elif kind == 0 or kind == 3:
                lv = int(math.log(max(1.0, fp * 42)) / math.log(2.0) + 0.5); u_ = (ha + side * 17 + t * (1.4 if kind == 0 else 3.0)) / 96.0
                if side == 0 or side == 3: u_ = -u_
                c0, c1, c2 = _tex(bf, bo, lv, u_ - math.floor(u_), 1 - hs); g = 0.92 if kind == 0 else 0.55; c0 *= g; c1 *= g; c2 *= g
            elif kind == 1: c0, c1, c2 = 0.055, 0.06, 0.08
            elif kind == 2:
                sx = math.floor(ha * 2.0); jh = ((int(sx) * 7919 + int(hv * 1.25) * 104729) & 1023) / 1023.0
                vv = hv + cheer * 0.16 * abs(math.sin(t * 7.0 + jh * 6.28)); up = 1 if hh > 13 else 0
                lv = int(math.log(max(1.0, fp * 32 * 1.1)) / math.log(2.0) + 0.5); u_ = (ha + side * 23 + up * 31) / 64.0; v_ = vv / 16.0; v_ = v_ - math.floor(v_)
                c0, c1, c2 = _tex(cf, co, lv, u_ - math.floor(u_), 1 - v_)
                g = crowd * (1.12 - 0.028 * hh) * (0.93 + 0.12 * _ns(ns, ha * 0.09 + side * 40, hv * 0.12 + up * 60)); c0 *= g * key[0]; c1 *= g * key[1]; c2 *= g * key[2]
                if lamps > 0.3:                 # phones and camera flashes
                    hsh = (int(sx) * 73856093 ^ int(hv * 1.25) * 19349663 ^ seed * 83492791 ^ side * 4256249) & 16383
                    if hsh < 5: c0, c1, c2 = 2.2, 2.2, 2.4
            elif kind == 4:
                g = 0.035 + 0.05 * (1 - hs); c0, c1, c2 = g, g, g * 1.25
                if int(math.floor(ha / 7.0)) & 1: c0 *= 0.7; c1 *= 0.7; c2 *= 0.7
            elif kind == 5: c0, c1, c2 = 0.03, 0.03, 0.045
            elif kind == 6:
                r_ = ha / 7.5; r_ = r_ - math.floor(r_)
                if r_ > 0.18 and r_ < 0.82: c0, c1, c2 = 0.25 + 3.4 * lamps, 0.25 + 3.5 * lamps, 0.27 + 3.7 * lamps
                else: c0, c1, c2 = 0.05, 0.05, 0.06
            elif kind == 7:
                g = (0.35 + 0.65 * hs) * (1 + 0.35 * _ns(ns, ha * 1.6, hh * 1.6) + 0.25 * _ns(ns, ha * 5.0, hh * 5.0)); bk = max(0.0, sun[0] * dx + sun[2] * dz)
                c0 = 0.10 * g * (amb[0] + 0.6 * key[0]); c1 = 0.15 * g * (amb[1] + 0.6 * key[1]); c2 = 0.085 * g * (amb[2] + 0.5 * key[2])
            else:
                l = math.sqrt(dx * dx + dy * dy + dz * dz); e = max(0.0, dy / l); q = math.sqrt(min(1.0, e * 1.7)); sd = max(0.0, (dx * sun[0] + dy * sun[1] + dz * sun[2]) / l)
                cl = max(0.0, _ns(ns, (dx / max(0.06, dy)) * 1.3 + t * 0.02, (dz / max(0.06, dy)) * 0.8) * 0.5 + 0.1) * max(0.0, min(1.0, (e - 0.03) * 8)) * (1 - lamps if lamps < 1 else 0)
                gl = 0.55 * sd ** 6 + 1.5 * sd ** 160 if lamps < 0.9 else 0.0
                c0 = sk1[0] + (sk0[0] - sk1[0]) * q + cl * 0.35 + gl * key[0]; c1 = sk1[1] + (sk0[1] - sk1[1]) * q + cl * 0.33 + gl * key[1] * 0.8; c2 = sk1[2] + (sk0[2] - sk1[2]) * q + cl * 0.32 + gl * key[2] * 0.5
                best = 400.0
            if best < 390 and kind != 6:
                f_ = 1 - math.exp(-hz * max(0.0, best - 6.0)); c0 += (haze[0] - c0) * f_; c1 += (haze[1] - c1) * f_; c2 += (haze[2] - c2) * f_
            out[j, i, 0] = c0; out[j, i, 1] = c1; out[j, i, 2] = c2; dep[j, i] = best
            if half and even: stand[j >> 1, i >> 1] = kind != 10

# ================================================================== the solids: rounded cones in one depth buffer
# a part: pa(0:3) pb(3:6) ra rb (6,7) colour(8:11) axis(11:14) widen(14) decal(15: -1 none, else man index) gloss(16) emissive(17)
NP = 18
@njit(cache=True, fastmath=True)
def _hit(P, ox, oy, oz, dx, dy, dz):
    """Ray v rounded cone (after Quilez). d is a unit vector. Returns t (or 1e9) and the normal."""
    k = P[14]
    if k != 1.0:                                  # an oval body: squeeze the ray along the wide axis
        q = 1.0 / k - 1.0; mx, my, mz = (P[0] + P[3]) * 0.5, (P[1] + P[4]) * 0.5, (P[2] + P[5]) * 0.5
        s = ((ox - mx) * P[11] + (oy - my) * P[12] + (oz - mz) * P[13]) * q; ox += P[11] * s; oy += P[12] * s; oz += P[13] * s
        s = (dx * P[11] + dy * P[12] + dz * P[13]) * q; dx += P[11] * s; dy += P[12] * s; dz += P[13] * s
        ln = math.sqrt(dx * dx + dy * dy + dz * dz); dx /= ln; dy /= ln; dz /= ln
    else: ln = 1.0; q = 0.0
    bx, by, bz = P[3] - P[0], P[4] - P[1], P[5] - P[2]; ax, ay, az = ox - P[0], oy - P[1], oz - P[2]; cx, cy, cz = ox - P[3], oy - P[4], oz - P[5]; ra, rb = P[6], P[7]; rr = ra - rb
    m0 = bx * bx + by * by + bz * bz; m1 = bx * ax + by * ay + bz * az; m2 = bx * dx + by * dy + bz * dz; m3 = dx * ax + dy * ay + dz * az; m5 = ax * ax + ay * ay + az * az
    m6 = cx * dx + cy * dy + cz * dz; m7 = cx * cx + cy * cy + cz * cz; d2 = m0 - rr * rr; k2 = d2 - m2 * m2; k1 = d2 * m3 - m1 * m2 + m2 * rr * ra; k0 = d2 * m5 - m1 * m1 + m1 * rr * ra * 2 - m0 * ra * ra
    h = k1 * k1 - k0 * k2; t = 1e9; nx = ny = nz = 0.0
    if h < 0 or d2 <= 0:
        if d2 > 0: return 1e9, 0.0, 0.0, 0.0
    elif abs(k2) > 1e-12:
        t_ = (-math.sqrt(h) - k1) / k2; y = m1 - ra * rr + t_ * m2
        if y > 0 and y < d2 and t_ > 0: t = t_; nx = d2 * (ax + t * dx) - bx * y; ny = d2 * (ay + t * dy) - by * y; nz = d2 * (az + t * dz) - bz * y
    if t > 1e8:
        h1 = m3 * m3 - m5 + ra * ra; h2 = m6 * m6 - m7 + rb * rb
        if h1 > 0:
            t_ = -m3 - math.sqrt(h1)
            if t_ > 0: t = t_; nx = ax + t * dx; ny = ay + t * dy; nz = az + t * dz
        if h2 > 0:
            t_ = -m6 - math.sqrt(h2)
            if t_ > 0 and t_ < t: t = t_; nx = cx + t * dx; ny = cy + t * dy; nz = cz + t * dz
        if t > 1e8: return 1e9, 0.0, 0.0, 0.0
    if k != 1.0: s = (nx * P[11] + ny * P[12] + nz * P[13]) * q; nx += P[11] * s; ny += P[12] * s; nz += P[13] * s
    l = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12
    return t / ln, nx / l, ny / l, nz / l
@njit(cache=True, fastmath=True)
def _solids(parts, bb, E, F, R, U, foc, cx, cy, x0, y0, ss, zb, idb):
    """Depth + part id for a window of the frame at ss x ss samples a pixel. bb: each part's box in the window's samples."""
    h, w = zb.shape
    for n in range(parts.shape[0]):
        P = parts[n]
        for j in range(max(0, bb[n, 1]), min(h, bb[n, 3])):
            b = -((j + 0.5) / ss + y0 - cy) / foc
            for i in range(max(0, bb[n, 0]), min(w, bb[n, 2])):
                a = ((i + 0.5) / ss + x0 - cx) / foc
                dx = F[0] + R[0] * a + U[0] * b; dy = F[1] + R[1] * a + U[1] * b; dz = F[2] + R[2] * a + U[2] * b; l = math.sqrt(dx * dx + dy * dy + dz * dz)
                t, nx, ny, nz = _hit(P, E[0], E[1], E[2], dx / l, dy / l, dz / l)
                if t < 1e8:
                    z = t / l
                    if z < zb[j, i]: zb[j, i] = z; idb[j, i] = n
@njit(cache=True, fastmath=True)
def _shaded(parts, lo, hi, x, y, z, S):
    for n in range(lo, hi):
        P = parts[n]; mx, my, mz = (P[0] + P[3]) * 0.5 - x, (P[1] + P[4]) * 0.5 - y, (P[2] + P[5]) * 0.5 - z; q = mx * S[0] + my * S[1] + mz * S[2]
        if q < -0.3: continue
        d2 = mx * mx + my * my + mz * mz - q * q; r = 0.5 * math.sqrt((P[3] - P[0]) ** 2 + (P[4] - P[1]) ** 2 + (P[5] - P[2]) ** 2) + max(P[6], P[7]) * P[14]
        if d2 > r * r: continue
        if _hit(P, x, y, z, S[0], S[1], S[2])[0] < 1e8: return True
    return False
@njit(cache=True, fastmath=True)
def _light(parts, span, dec, decb, E, F, R, U, foc, cx, cy, x0, y0, ss, zb, idb, sun, key, amb, gr, rim, balls, out, selfsh):
    h, w = zb.shape
    for j in range(h):
        b = -((j + 0.5) / ss + y0 - cy) / foc
        for i in range(w):
            n = idb[j, i]
            if n < 0: continue
            a = ((i + 0.5) / ss + x0 - cx) / foc; P = parts[n]
            dx = F[0] + R[0] * a + U[0] * b; dy = F[1] + R[1] * a + U[1] * b; dz = F[2] + R[2] * a + U[2] * b; l = math.sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l
            t, nx, ny, nz = _hit(P, E[0], E[1], E[2], dx, dy, dz)
            px, py, pz = E[0] + t * dx, E[1] + t * dy, E[2] + t * dz; c0, c1, c2 = P[8], P[9], P[10]
            m = int(P[15])
            if m >= 0:                            # the shirt print: front (KNOWITBALL + number) or back (his name + number)
                D = decb[m]; rx, ry, rz = px - D[0], py - D[1], pz - D[2]; u = rx * D[3] + ry * D[4] + rz * D[5]; v = rx * D[6] + ry * D[7] + rz * D[8]; fr = nx * D[9] + ny * D[10] + nz * D[11]
                th = dec.shape[2]; tw = dec.shape[3]; f = 0 if fr > 0 else 1; uu = (u if f == 1 else -u) / 0.40 + 0.5; vv = 0.5 - (v - 0.27) / 0.52
                if 0 < uu < 1 and 0 < vv < 1 and abs(fr) > 0.12:
                    q = dec[int(D[12]), f, int(vv * th), int(uu * tw)]
                    if q[3] > 0: c0 += (q[0] - c0) * q[3]; c1 += (q[1] - c1) * q[3]; c2 += (q[2] - c2) * q[3]
            elif m <= -100:                       # a ball: twelve dark pentagons that roll with it
                D = balls[-m - 100]; best = 0.0
                for q in range(12):
                    s = nx * D[q, 0] + ny * D[q, 1] + nz * D[q, 2]
                    if s > best: best = s
                if best > 0.925: c0 = c1 = 0.07; c2 = 0.09
                elif best > 0.905: c0 *= 0.55; c1 *= 0.55; c2 *= 0.55
            nl = nx * sun[0] + ny * sun[1] + nz * sun[2]; sh = 1.0
            if nl > 0 and selfsh and m > -100:
                for g in range(span.shape[0]):
                    if n >= span[g, 0] and n < span[g, 1]:
                        if _shaded(parts, span[g, 0], span[g, 1], px + nx * 0.012 + sun[0] * 0.02, py + ny * 0.012 + sun[1] * 0.02, pz + nz * 0.012 + sun[2] * 0.02, sun): sh = 0.0
                        break
            nl = max(0.0, nl) * 0.78 * sh; hem = 0.5 + 0.5 * ny; fill = 0.16 * max(0.0, -(nx * dx + ny * dy + nz * dz))
            ao = min(1.0, 0.55 + py * 1.6) if ny < 0.3 else 1.0
            A0 = (amb[0] * (0.42 + 0.42 * hem) + gr[0] * 0.35 * (1 - hem)) * ao; A1 = (amb[1] * (0.42 + 0.42 * hem) + gr[1] * 0.35 * (1 - hem)) * ao; A2 = (amb[2] * (0.42 + 0.42 * hem) + gr[2] * 0.35 * (1 - hem)) * ao
            fz = 1 + (nx * dx + ny * dy + nz * dz); rm = rim * max(0.0, fz) ** 3 * (0.35 + 0.65 * max(0.0, ny + 0.4))
            hx, hy, hz_ = sun[0] - dx, sun[1] - dy, sun[2] - dz; hl = math.sqrt(hx * hx + hy * hy + hz_ * hz_); sp = P[16] * max(0.0, (nx * hx + ny * hy + nz * hz_) / hl) ** 40 * sh
            em = P[17]
            out[j, i, 0] = c0 * (A0 + key[0] * (nl + fill) + em) + rm * key[0] + sp; out[j, i, 1] = c1 * (A1 + key[1] * (nl + fill) + em) + rm * key[1] + sp; out[j, i, 2] = c2 * (A2 + key[2] * (nl + fill) + em) + rm * key[2] + sp
@njit(cache=True, fastmath=True)
def _gshadow(parts, reach, E, F, R, U, foc, w, h, cy, st, sun, x0, y0, x1, y1, dep, out):
    """The men's own shadows on the grass: from each grass pixel, look at the light."""
    for j in range(y0, y1):
        for i in range(x0, x1):
            a = ((i + 0.5) * st - w * 0.5) / foc; b = -((j + 0.5) * st - cy) / foc
            dy = F[1] + R[1] * a + U[1] * b
            if dy > -1e-5: continue
            t = -E[1] / dy; x = E[0] + t * (F[0] + R[0] * a + U[0] * b); z = E[2] + t * (F[2] + R[2] * a + U[2] * b)
            sh = 0.0; oc = 0.0
            for g in range(reach.shape[0]):
                g0 = reach[g]
                if x < g0[2] or x > g0[3] or z < g0[4] or z > g0[5]: continue
                if _shaded(parts, int(g0[0]), int(g0[1]), x, 0.004, z, sun): sh = 1.0
                for n in range(int(g0[0]), int(g0[1])):      # a soft dark patch where the body is close to the grass
                    P = parts[n]; vx, vz = P[3] - P[0], P[5] - P[2]; q = ((x - P[0]) * vx + (z - P[2]) * vz) / (vx * vx + vz * vz + 1e-9); q = min(1.0, max(0.0, q))
                    yy = P[1] + (P[4] - P[1]) * q; r = P[6] + (P[7] - P[6]) * q
                    if yy - r < 0.35: d = math.sqrt((x - P[0] - vx * q) ** 2 + (z - P[2] - vz * q) ** 2); oc = max(oc, (1 - (yy - r) / 0.35) * max(0.0, 1 - d / (r * 2.4)))
                if sh > 0 and oc > 0.9: break
            out[j, i] = min(1.0, 0.50 * sh + 0.42 * oc)

# ================================================================== a man: from the shared skeleton to solids
def U_(v): return v / (np.linalg.norm(v) + 1e-9)
def kit_of(k): return KITS[k] if isinstance(k, str) else k
KITS = {}                                         # filled by scenes55 (name -> dict: shirt shorts socks skin hair boots, sleeve?, trim?, num, back, beard?)
HEADK = 0.50                                      # how far the head sits up its neck (v56 rule 18: no bare neck)
def _c(c): a = np.array(c, float) / 255; return np.power(a, 1.0)
def man_parts(J, kit, mi):
    """(parts, decal basis). Lifted so that no part of him is under the grass."""
    k = kit; P = []; J = {a: np.array(b, float) for a, b in J.items()}
    right = U_(J["shoR"] - J["shoL"]); up = U_(J["chest"] - J["pelvis"]); fw = U_(np.cross(up, right)); up2 = np.cross(right, fw)
    sh, so, sk, bo, ha, sl = _c(k["shirt"]), _c(k["shorts"]), _c(k["skin"]), _c(k["boots"]), _c(k["hair"]), _c(k.get("sleeve", k["shirt"])); sc = _c(k["socks"]); tr = _c(k.get("trim", k["shirt"]))
    def add(a, b, ra, rb, col, ax=None, wd=1.0, dec=-1, gl=0.0): P.append([*a, *b, ra, rb, *col, *(ax if ax is not None else (0, 0, 0)), wd, dec, gl, 0.0])
    pe = J["pelvis"]
    add(pe - up * 0.05, pe + up * 0.06, 0.118, 0.112, so, right, 1.45)                         # hips
    add(pe + up * 0.045, pe + up * 0.40, 0.116, 0.130, sh, right, 1.58, mi)                    # the shirt body
    add(pe + up * 0.40, pe + up * 0.47, 0.130, 0.098, sh, right, 1.60, mi)
    for s in "LR": add(pe + up * 0.515, J["sho" + s], 0.066, 0.079, sh, None, 1.0, mi)
    add(pe + up * 0.43, pe + up * 0.545, 0.095, 0.058, sh, right, 1.35, mi); add(pe + up * 0.535, pe + up * 0.55, 0.056, 0.056, tr)
    add(pe + up * 0.50, pe + up * 0.60, 0.050, 0.050, sk)                                       # neck
    n0, h0 = J["neck"], J["head"]; hc = n0 + (h0 - n0) * HEADK + fw * 0.012; hup = U_(h0 - n0)
    add(hc + hup * 0.018, hc - hup * 0.028 + fw * 0.014, 0.108, 0.092, sk, None, 1.0, -1, 0.05)
    add(hc + hup * 0.036 - fw * 0.026, hc + hup * 0.058 - fw * 0.004, 0.104, 0.094, ha)
    add(hc + hup * 0.005 - fw * 0.040, hc - hup * 0.030 - fw * 0.038, 0.090, 0.078, ha)
    if k.get("beard"): add(hc - hup * 0.062 + fw * 0.022 - right * 0.03, hc - hup * 0.062 + fw * 0.022 + right * 0.03, 0.062, 0.062, _c(k["beard"]))
    if k.get("curly"):
        for a in range(7):
            q = math.radians(a * 51.4); add(*([hc + hup * 0.112 + (right * math.cos(q) + fw * math.sin(q)) * 0.056] * 2), 0.040, 0.040, ha * 1.25)
    for s in (-1, 1):
        add(*([hc + right * s * 0.107 - hup * 0.004 - fw * 0.008] * 2), 0.024, 0.024, sk * 0.86)
        e = hc + fw * 0.097 + right * s * 0.038 + hup * 0.012; add(e - fw * 0.006, e - fw * 0.006, 0.0150, 0.0150, (0.72, 0.70, 0.68)); add(*([e + fw * 0.0035] * 2), 0.0090, 0.0090, (0.05, 0.04, 0.04))
        add(e + hup * 0.028 - right * 0.018 + fw * 0.002, e + hup * 0.028 + right * 0.018 + fw * 0.002, 0.0050, 0.0050, ha * 0.6 + sk * 0.3)
    add(hc + fw * 0.108 + hup * 0.0, hc + fw * 0.118 - hup * 0.024, 0.012, 0.018, sk * 0.94)
    add(hc + fw * 0.090 - hup * 0.062 - right * 0.022, hc + fw * 0.090 - hup * 0.062 + right * 0.022, 0.0075, 0.0075, sk * 0.62)
    for s in "LR":
        hp, kn, an, to = J["hip" + s], J["knee" + s], J["ank" + s], J["toe" + s]
        add(hp, hp + (kn - hp) * 0.60, 0.108, 0.100, so); add(hp + (kn - hp) * 0.3, kn, 0.086, 0.061, sk, None, 1.0, -1, 0.04)
        add(kn + (an - kn) * 0.02, kn + (an - kn) * 0.10, 0.060, 0.060, sk); add(kn + (an - kn) * 0.10, kn + (an - kn) * 0.12, 0.066, 0.066, tr if "trim" in k else sc)
        add(kn + (an - kn) * 0.12, kn + (an - kn) * 0.40, 0.063, 0.066, sc); add(kn + (an - kn) * 0.40, an, 0.066, 0.043, sc)
        ft = U_(to - an); hl = an - ft * 0.045; add(hl, an + ft * 0.07, 0.044, 0.044, bo, None, 1.0, -1, 0.25); add(an + ft * 0.05, to, 0.044, 0.032, bo, None, 1.0, -1, 0.25)
        a0, a1, a2 = J["sho" + s], J["elb" + s], J["hand" + s]
        add(a0, a0 + (a1 - a0) * 0.62, 0.076, 0.069, sl); add(a0 + (a1 - a0) * 0.60, a0 + (a1 - a0) * 0.645, 0.071, 0.071, tr if "trim" in k else sl); add(a0 + (a1 - a0) * 0.4, a1, 0.050, 0.043, sk, None, 1.0, -1, 0.04)
        gl = k.get("gloves"); add(a1, a2, 0.043, 0.032, sl if gl else sk, None, 1.0, -1, 0.04); d_ = U_(a2 - a1)
        add(a2, a2 + d_ * 0.055, 0.052 if gl else 0.036, 0.050 if gl else 0.030, _c(gl) if gl else sk, None, 1.0, -1, 0.04)
    A = np.array(P, float); lo = float(np.min(np.minimum(A[:, 1] - A[:, 6], A[:, 4] - A[:, 7])))
    if lo < 0.004: A[:, 1] += 0.004 - lo; A[:, 4] += 0.004 - lo; pe = pe + np.array([0, 0.004 - lo, 0])
    return A, np.array([*pe, *right, *up2, *fw, 0], float), max(0.0, 0.004 - lo)
_DEC = {}
def _decal(kit):
    """[front, back] shirt prints, 256 x 192 RGBA float."""
    key = (kit.get("num"), kit.get("back"), tuple(kit.get("ink", (255, 255, 255))))
    if key not in _DEC:
        out = np.zeros((2, 256, 192, 4), np.float32); col = tuple(kit.get("ink", (255, 255, 255)))
        for f in (0, 1):
            L = Image.new("RGBA", (768, 1024), col + (0,)); d = ImageDraw.Draw(L)
            def put(t, y, size, wmax):
                fo = ImageFont.truetype(FONT + "Poppins-ExtraBold.ttf", size)
                while d.textlength(t, font=fo) > wmax: fo = ImageFont.truetype(FONT + "Poppins-ExtraBold.ttf", fo.size - 4)
                d.text((384, y), t, font=fo, fill=col + (255,), anchor="mm")
            if kit.get("num"):
                if f == 0: put("KNOWITBALL", 400, 120, 560)
                else: put(kit.get("back", "FOLLOW"), 235, 110, 560); put(kit["num"], 470, 360, 460)
            out[f] = np.asarray(L.resize((192, 256), Image.LANCZOS)).astype(np.float32) / 255
        _DEC[key] = out
    return _DEC[key]
_PH = (1 + 5 ** 0.5) / 2
ICO = np.array([U_(np.array(v, float)) for v in [(0, a, b * _PH) for a in (1, -1) for b in (1, -1)] + [(a, b * _PH, 0) for a in (1, -1) for b in (1, -1)] + [(b * _PH, 0, a) for a in (1, -1) for b in (1, -1)]])
def _rot(ax, a):
    ax = U_(np.array(ax, float)); c, s = math.cos(a), math.sin(a); x, y, z = ax
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s], [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])
def capsule(a, b, r, col, r2=None, em=0.0): return [*a, *b, r, r if r2 is None else r2, *(_c(col)), 0, 0, 0, 1.0, -1, 0.1, em]
def posts(x=0.0):
    w, h, r = 3.72, 2.50, 0.06; s = 1 if x > -50 else -1; c = (250, 250, 250)
    return [capsule((x, 0, -w), (x, h, -w), r, c), capsule((x, 0, w), (x, h, w), r, c), capsule((x, h, -w), (x, h, w), r, c)]
def net_lines(img, C, x=0.0, a=0.42, bulge=None, step=0.24, blur=0.0):
    """The netting, faint white lines. bulge=(y, z, metres): pushed out where the ball hits it."""
    s = 1 if x > -50 else -1; h, w = img.shape[:2]; L = np.zeros((h, w), np.uint8); D = 2.0
    def B(y, z):
        q = 0.0 if bulge is None else bulge[2] * math.exp(-((y - bulge[0]) ** 2 + (z - bulge[1]) ** 2) / 0.35); top = D if y < 1.9 else D - (y - 1.9) / 0.54 * 1.0
        return (x + s * (top + q), y, z)
    def seg(p, q):
        a_, b_ = C.p(p), C.p(q)
        if a_[2] < 0.25 or b_[2] < 0.25: return
        if max(abs(a_[0]), abs(b_[0]), abs(a_[1]), abs(b_[1])) > 9000: return
        cv2.line(L, (int(a_[0] * 16), int(a_[1] * 16)), (int(b_[0] * 16), int(b_[1] * 16)), 255, max(1, int(C.foc * 0.010 / a_[2])), cv2.LINE_AA, 4)
    ys = np.arange(0, 2.45, step); zs = np.arange(-3.66, 3.68, step)
    for z in zs:
        for y0, y1 in zip(ys, ys[1:]): seg(B(y0, z), B(y1, z))
        seg(B(ys[-1], z), (x, 2.44, z))
    for y in ys:
        for z0, z1 in zip(zs, zs[1:]): seg(B(y, z0), B(y, z1))
        for z in (-3.66, 3.66): seg((x, y, z), B(y, z))
    for z in (-3.66, 3.66):
        for d in np.arange(0, D, step): seg((x + s * d, 0, z), (x + s * d, 2.44 - max(0, d - 1) * 0.5, z))
    m = L.astype(np.float32) / 255 * a
    if blur: m = cv2.GaussianBlur(m, (0, 0), blur)
    img += (0.9 - img) * m[..., None]

# ================================================================== a shot
_BUF = {}
MASK = [None]                                     # the men's true shape in this frame (a quarter size), for the overlap check: set to "want" before shot()
def background(P, C, t, cheer=0.0, half=True):
    w, h = C.W, C.H; k = (w, h)
    if k not in _BUF: _BUF[k] = (np.empty((h, w, 3), np.float32), np.empty((h, w), np.float32))
    out, dep = _BUF[k]; pal = [tuple(c) for c in P["pal"]]; cf, co = _crowd(pal, len(P["name"])) if P["bowl"] else _crowd([GY], 1); bf, bo = _boards(P["brd"])
    _bg(w, h, C.e, C.f, C.r, C.u, C.foc, C.cy, PROF, cf, co, bf, bo, _noise(), _c(P["sky"][0]), _c(P["sky"][1]), np.array(P["grass"]), U_(np.array(P["sun"], float)), np.array(P["key"]), np.array(P["amb"]),
        P["crowd"], np.array(P["haze"]), P["hz"], P["lamps"], P["mow"], P["bowl"], t + 50.0, cheer, half, out, dep)
    return out, dep
@njit(cache=True, fastmath=True)
def _comp(out, zb, idb, r, ss, alpha, img, dep):
    """Samples -> pixels, with the ink edge: outside the body, and where one limb crosses in front of another."""
    h, w = zb.shape; q = 0.7071 * r; ox = np.array([r, -r, 0, 0, q, q, -q, -q]); oy = np.array([0, 0, r, -r, q, -q, q, -q])
    for j in range(h // ss):
        for i in range(w // ss):
            c0 = c1 = c2 = cv = 0.0; zm = 1e9
            for a in range(ss):
                for b in range(ss):
                    y, x = j * ss + a, i * ss + b
                    if idb[y, x] >= 0:
                        z = zb[y, x]; k = 1.0; zm = min(zm, z)
                        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                            y1, x1 = y + dy, x + dx
                            if r > 0 and y1 >= 0 and x1 >= 0 and y1 < h and x1 < w and idb[y1, x1] >= 0 and zb[y1, x1] - z > 0.09: k = 0.35
                        c0 += out[y, x, 0] * k; c1 += out[y, x, 1] * k; c2 += out[y, x, 2] * k; cv += 1
                    elif r > 0:
                        for n in range(8):
                            y1, x1 = int(y + oy[n]), int(x + ox[n])
                            if y1 >= 0 and x1 >= 0 and y1 < h and x1 < w and idb[y1, x1] >= 0: c0 += 0.035; c1 += 0.04; c2 += 0.055; cv += 1; break
            if cv == 0: continue
            n_ = alpha / (ss * ss); cv *= n_; img[j, i, 0] = img[j, i, 0] * (1 - cv) + c0 * n_; img[j, i, 1] = img[j, i, 1] * (1 - cv) + c1 * n_; img[j, i, 2] = img[j, i, 2] * (1 - cv) + c2 * n_
            if zm < dep[j, i]: dep[j, i] = zm
def _boxes(A, C, x0, y0, ss):
    def pr(p): d = p - C.e; z = d @ C.f; return d @ C.r, d @ C.u, z
    xa, ya, za = pr(A[:, 0:3]); xb, yb, zb = pr(A[:, 3:6]); r = np.maximum(A[:, 6], A[:, 7]) * np.maximum(1.0, A[:, 14]) * 1.03 + 0.003; zn = np.maximum(np.minimum(za, zb) - r, 0.08)
    # per end: the sphere's box, at its nearest depth
    def ends(c, s): a, b = c[0], c[1]; return np.minimum((a - r) / np.where(a - r < 0, np.maximum(za - r, 0.08), za + r), (b - r) / np.where(b - r < 0, np.maximum(zb - r, 0.08), zb + r)), np.maximum((a + r) / np.where(a + r > 0, np.maximum(za - r, 0.08), za + r), (b + r) / np.where(b + r > 0, np.maximum(zb - r, 0.08), zb + r))
    lx, hx = ends((xa, xb), 0); ly, hy = ends((ya, yb), 0)
    B = np.stack([C.W / 2 + C.foc * lx, C.cy - C.foc * hy, C.W / 2 + C.foc * hx, C.cy - C.foc * ly], 1); B[np.maximum(za, zb) < 0.12] = (0, 0, -1, -1)
    return B
def solids(img, dep, C, P, groups, balls=(), extra=(), ink=1.0, selfsh=True, shadow=True, names=None, rim=0.55, alpha=None, ss=2):
    """Draw men (J, kit), balls (xyz, spin vector) and loose capsules into img (float RGB, in place) in one depth sort."""
    parts, span, reach, basis, decs, dk = [], [], [], [], [], {}; n = 0; sun = U_(np.array(P["sun"], float))
    for mi, g in enumerate(groups):
        J, kit = g[0], kit_of(g[1]); A, D, lift = man_parts(J, kit, mi); q = id(_decal(kit))
        if q not in dk: dk[q] = len(decs); decs.append(_decal(kit))
        D[12] = dk[q]; parts.append(A); basis.append(D); span.append((n, n + len(A))); n += len(A)
        if names is not None:
            B = _boxes(A, C, 0, 0, 1); B = B[B[:, 2] > 0]; nm = g[2] if len(g) > 2 else str(mi)
            if len(B): names["body:" + nm] = (B[:, 0].min(), B[:, 1].min(), B[:, 2].max(), B[:, 3].max()); Hd = _boxes(A[5:9], C, 0, 0, 1); names["head:" + nm] = (Hd[:, 0].min(), Hd[:, 1].min(), Hd[:, 2].max(), Hd[:, 3].max())
    bl = []
    for i, b in enumerate(balls):
        p = np.array(b[0], float); p[1] = max(p[1], 0.11); s = np.array(b[1], float) if len(b) > 1 and b[1] is not None else np.zeros(3); a = float(np.linalg.norm(s)); bl.append(ICO @ _rot(s if a > 1e-6 else (0, 0, 1), a + 0.4).T)
        parts.append(np.array([[*p, *p, 0.11, 0.11, 0.96, 0.96, 0.96, 0, 0, 0, 1.0, -100 - i, 0.12, 0.05]])); span.append((n, n + 1)); n += 1
    if len(extra): parts.append(np.array(extra, float)); span.append((n, n + len(extra))); n += len(extra)
    if not n: return
    A = np.concatenate(parts); span = np.array(span, np.int64); B = _boxes(A, C, 0, 0, 1); ok = B[:, 2] > B[:, 0]
    if shadow:
        st = 2; h2, w2 = C.H // st, C.W // st; S = np.zeros((h2, w2), np.float32); rc = []; k = 1 / max(0.18, sun[1]); bx = [1e9, 1e9, -1e9, -1e9]
        for a, b in span[:len(groups) + len(balls)]:
            Q = A[a:b]; pts = np.concatenate([Q[:, 0:3], Q[:, 3:6]]); sx = pts[:, 0] - sun[0] * k * pts[:, 1]; sz = pts[:, 2] - sun[2] * k * pts[:, 1]; m = 0.35
            r = (a, b, min(sx.min(), pts[:, 0].min()) - m, max(sx.max(), pts[:, 0].max()) + m, min(sz.min(), pts[:, 2].min()) - m, max(sz.max(), pts[:, 2].max()) + m); rc.append(r)
            for x in (r[2], r[3]):
                for z in (r[4], r[5]):
                    q = C.p((x, 0, z))
                    if q[2] < 0.3: bx = [0, C.H * 0.0, C.W, C.H]; continue
                    bx = [min(bx[0], q[0]), min(bx[1], q[1]), max(bx[2], q[0]), max(bx[3], q[1])]
        if rc:
            x0, y0, x1, y1 = [int(v) for v in (max(0, bx[0]) // st, max(0, bx[1]) // st, min(C.W, bx[2] + 2) // st, min(C.H, bx[3] + 2) // st)]
            if x1 > x0 and y1 > y0:
                _gshadow(A, np.array(rc, float), C.e, C.f, C.r, C.u, C.foc, C.W, C.H, C.cy, float(st), sun, x0, y0, x1, y1, dep, S)
                S = cv2.resize(cv2.GaussianBlur(S, (0, 0), max(1.0, C.foc * 0.012 / max(1.0, C.dist))), (C.W, C.H), interpolation=cv2.INTER_LINEAR); S *= dep < 380
                img *= (1 - S * (0.86 if alpha is None else 0.86 * alpha))[..., None]
    if not ok.any(): return
    x0 = int(max(0, math.floor(B[ok, 0].min()) - 4)); y0 = int(max(0, math.floor(B[ok, 1].min()) - 4)); x1 = int(min(C.W, math.ceil(B[ok, 2].max()) + 4)); y1 = int(min(C.H, math.ceil(B[ok, 3].max()) + 4))
    if x1 <= x0 or y1 <= y0: return
    wd, hd = (x1 - x0) * ss, (y1 - y0) * ss; zb = np.full((hd, wd), 1e9, np.float32); idb = np.full((hd, wd), -1, np.int32)
    bb = np.stack([(np.clip(B[:, 0], -9e3, 9e3) - x0) * ss, (np.clip(B[:, 1], -9e3, 9e3) - y0) * ss, (np.clip(B[:, 2], -9e3, 9e3) - x0) * ss + 1, (np.clip(B[:, 3], -9e3, 9e3) - y0) * ss + 1], 1).astype(np.int64); bb[~ok] = 0
    _solids(A, bb, C.e, C.f, C.r, C.u, C.foc, C.W / 2, C.cy, float(x0), float(y0), float(ss), zb, idb)
    out = np.zeros((hd, wd, 3), np.float32); dc = np.stack(decs) if decs else np.zeros((1, 2, 4, 4, 4), np.float32); bs = np.array(basis) if basis else np.zeros((1, 13)); bl = np.array(bl) if bl else np.zeros((1, 12, 3))
    _light(A, span, dc, bs, C.e, C.f, C.r, C.u, C.foc, C.W / 2, C.cy, float(x0), float(y0), float(ss), zb, idb, sun, np.array(P["key"]), np.array(P["amb"]), np.array(P["grass"]), rim, bl, out, selfsh)
    _comp(out, zb, idb, float(ink * ss * 1.1), ss, 1.0 if alpha is None else float(alpha), img[y0:y1, x0:x1], dep[y0:y1, x0:x1])
def dof(img, dep, zf, ap):
    """Depth of field: blur grows with the distance from the focus. ap = px of blur at infinity."""
    if ap < 0.4: return img
    coc = np.abs(1 - zf / np.maximum(dep, 0.3)) * ap; h, w = coc.shape
    small = cv2.resize(img, (w // 2, h // 2), interpolation=cv2.INTER_AREA); b1 = cv2.GaussianBlur(small, (0, 0), max(0.5, ap * 0.22)); b2 = cv2.GaussianBlur(small, (0, 0), max(0.6, ap * 0.5))
    b1 = cv2.resize(b1, (w, h)); b2 = cv2.resize(b2, (w, h)); c = cv2.GaussianBlur(coc, (0, 0), 1.5); k1 = np.clip(c / max(0.8, ap * 0.45), 0, 1)[..., None]; k2 = np.clip((c - ap * 0.45) / (ap * 0.5), 0, 1)[..., None]
    o = img + (b1 - img) * k1; return o + (b2 - o) * k2
_VG = {}
@njit(cache=True, fastmath=True)
def _grade(img, vg, gn, k, sat, grain, o):
    for j in range(img.shape[0]):
        for i in range(img.shape[1]):
            r, g, b = img[j, i, 0], img[j, i, 1], img[j, i, 2]
            r /= 1 + max(0.0, r - 0.8) * 0.8; g /= 1 + max(0.0, g - 0.8) * 0.8; b /= 1 + max(0.0, b - 0.8) * 0.8
            m = (r + g + b) / 3; r = m + (r - m) * 0.98 * sat; g = m + (g - m) * 0.98 * sat; b = m + (b - m) * 0.98 * sat; q = 0.028 * k
            r = min(1.0, max(0.0, (r - q) / (1 - q))); g = min(1.0, max(0.0, (g - q) / (1 - q))); b = min(1.0, max(0.0, (b - q) / (1 - q)))
            r += (r - 0.5) * 0.24 * k * (1 - abs(r - 0.5) * 1.2); g += (g - 0.5) * 0.24 * k * (1 - abs(g - 0.5) * 1.2); b += (b - 0.5) * 0.24 * k * (1 - abs(b - 0.5) * 1.2)
            rd = min(1.0, max(0.0, r - (g + b) / 2)); r += rd * 0.10 * k; g -= rd * 0.03 * k; v = vg[j, i]; n = gn[j, i] * grain
            o[j, i, 0] = int(min(1.0, max(0.0, r * v + n)) * 255); o[j, i, 1] = int(min(1.0, max(0.0, g * v + n)) * 255); o[j, i, 2] = int(min(1.0, max(0.0, b * v + n)) * 255); o[j, i, 3] = 255
def grade(img, k=1.0, sat=1.0, bloom=1.0, t=0.0, grain=0.008):
    """The film grade (v56 film_grade): contrast, crushed blacks, warm reds, a vignette, a glow round the lamps, fine grain."""
    h, w = img.shape[:2]
    if bloom > 0:
        s = cv2.resize(img, (w // 8, h // 8), interpolation=cv2.INTER_AREA); s = np.clip(s - 0.92, 0, 3); g = cv2.GaussianBlur(s, (0, 0), 3) * 0.7 + cv2.GaussianBlur(s, (0, 0), 14) * 0.9; img = img + cv2.resize(g, (w, h)) * bloom
    if (h, w) not in _VG:
        yy, xx = np.ogrid[:h, :w]; _VG[(h, w)] = np.clip(1 - 0.30 * (((xx - w / 2) / (w * 0.62)) ** 2 + ((yy - h / 2) / (h * 0.62)) ** 2), 0.55, 1).astype(np.float32)
        r = np.random.default_rng(5); _VG[("g", h, w)] = [cv2.resize(r.normal(0, 1, (270, 480)).astype(np.float32), (w, h)) for _ in range(5)]
    o = np.empty((h, w, 4), np.uint8); _grade(img.astype(np.float32), _VG[(h, w)], _VG[("g", h, w)][int(t * 15) % 5], k, sat, grain, o); return Image.fromarray(o, "RGBA")
def shot(P, C, men=(), balls=(), t=0.0, focus=None, ap=None, extra=(), far=(), near=(), goals=(0.0,), net=0.42, bulge=None, net_front=False, cheer=0.0, trail=None, names=None, ink=1.0, k=1.0, sat=1.0,
         under=None, over=None, ghosts=(), selfsh=True, smear=0.0, flash=0.0):
    """One film frame. men: sharp. far: men who go soft with the background. near: (J, kit) right by the lens, out of focus. ghosts:
    [(J, kit, alpha)]. trail: ball path points. under(img, C): draws on the grass before the men; over(img, C) after."""
    if isinstance(P, str): P = place(P)
    img, dep = background(P, C, t, cheer); img = img.copy(); dep = dep.copy()
    gp = []
    for x in goals: gp += posts(x)
    if gp and not net_front:
        for x in goals: net_lines(img, C, x, net, bulge)
    zs = [((m[0]["pelvis"] - C.e) @ C.f) for m in men]; zf = focus if focus is not None else (min(zs) if zs else C.dist)
    if far or gp: solids(img, dep, C, P, far, extra=gp, names=names, ink=ink * 0.8, selfsh=False, ss=1 if (ap is None or ap > 1.5) else 2)
    if ap is None: ap = float(np.clip(C.foc / max(1.5, zf) / 62.0, 0, 7))
    if smear > 1: img = cv2.blur(img, (int(smear) | 1, 1))
    img = dof(img, dep, zf, ap)
    if under: under(img, C)
    if trail is not None and len(trail) > 1:
        pts = [C.p(q) for q in trail]; L = np.zeros(img.shape[:2], np.uint8)
        for i in range(1, len(pts)):
            if min(pts[i][2], pts[i - 1][2]) > 0.3: cv2.line(L, tuple(int(np.clip(v, -4000, 6000) * 8) for v in pts[i - 1][:2]), tuple(int(np.clip(v, -4000, 6000) * 8) for v in pts[i][:2]), int(150 * i / len(pts)), max(2, int(C.foc * 0.15 * i / len(pts) / pts[i][2])), cv2.LINE_AA, 3)
        L = cv2.GaussianBlur(L, (0, 0), 1.5); img += (0.95 - img) * (L.astype(np.float32) / 255)[..., None]
    for J, kit, a in ghosts: solids(img, dep, C, P, [(J, kit)], ink=ink, shadow=False, alpha=a)
    want = MASK[0] == "want"; d0 = dep[::4, ::4].copy() if want else None
    if men or balls or extra: solids(img, dep, C, P, men, balls, extra, ink=ink, names=names, selfsh=selfsh)
    if want: MASK[0] = dep[::4, ::4] < d0 - 1e-4
    if gp and net_front:
        for x in goals: net_lines(img, C, x, net, bulge, step=0.12, blur=1.4)
    if near:
        im2 = img.copy(); d2 = dep.copy(); solids(im2, d2, C, P, near, ink=ink, shadow=False, selfsh=False); m = cv2.GaussianBlur((np.abs(im2 - img).sum(2) > 0.001).astype(np.float32), (0, 0), 17)[..., None]; img = img * (1 - m) + cv2.GaussianBlur(im2, (0, 0), 15) * m
    if over: over(img, C)
    if flash > 0: img = img + flash
    return grade(img, k=k, sat=sat, t=t)

if __name__ == "__main__":
    import time, poses55 as Q, scenes55  # noqa: the kits
    out = os.environ.get("V55_SCRATCH", "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v55"); os.makedirs(out, exist_ok=True); ims = []
    for i, p in enumerate(PLACES):
        a = i * 0.7; J = M.skeleton7(Q.STAND, (-14, 0), 0); J2 = M.skeleton7(M.run_pose(0.2), (-12.6, 1.2), 30); t0 = time.time()
        C = cam((-14 + 6 * math.cos(a), 1.0 + 0.5 * (i % 3), 6 * math.sin(a)), (-13.4, 0.9, 0.4), 1500); im = shot(p, C, [(J, "bellrm"), (J2, "cunha")], [((-12, 0.11, -0.4),)], t=i); print(p, round(time.time() - t0, 2)); ims.append(im.convert("RGB").resize((960, 540)))
    S = Image.new("RGB", (1920, 540 * ((len(ims) + 1) // 2)))
    for i, im in enumerate(ims): S.paste(im, ((i % 2) * 960, (i // 2) * 540))
    S.save(out + "/places.jpg", quality=88); print(out + "/places.jpg")
