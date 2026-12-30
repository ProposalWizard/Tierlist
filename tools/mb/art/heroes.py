"""Mo and Barry, and everything they can wear. python heroes.py ../../../public/mb/art/heroes"""
import sys; from body import *; FINE[0] = 0.5
def on(a, e, r, k=1.0, c=(0, 0, 0)): return (c[0] + r[0] * k * math.cos(e) * math.cos(a), c[1] + r[1] * k * math.sin(e), c[2] + r[2] * k * math.cos(e) * math.sin(a))
def shade(lo, hi, y0, y1): return lambda p, n: mix(lo, hi, smooth(y0, y1, p[:, 1] + 0.05 * n[:, 1]))
def lock(root, tip, rs, bend=0.0, k=1.0, c=(0, 0, 0), w=(0.05, 0.075, 0.05, 0.006), puff=0.05):
    """A lock of hair lying on a round head, from one direction to another."""
    P = []
    for i, t in enumerate((0, 0.36, 0.72, 1.0)): a, e = root[0] + (tip[0] - root[0]) * t + bend * math.sin(PI * t), root[1] + (tip[1] - root[1]) * t; P.append(on(a, e, rs, k + puff * math.sin(PI * (0.25 + 0.75 * t)) + 0.02 + (0.07 * t ** 3), c))
    return path(P, w, 3)
def leafy(name, L, W, lo, hi, rib="#e6f7b0", **o):
    P, c = kit.leaf(L, W, 0.35, o.pop("curl", 0.35), 0.03, 4, o.pop("seed", 1), lo, hi, rib, 13, 17, o.pop("shape", 0.8)); G = np.stack([P[..., 0] * 0, P[..., 2], -P[..., 0]], -1); G[..., 0] = -P[..., 1]; grid(name, G, c)
def face(n, iris, skin_, skin2, brow, er, mouth_=1.0, grin=False):
    eye(f"{n}.eye", (0, 0, 0), er, iris, look=(0.0, -0.04), size=0.66)
    rx, ry, rz = er; sculpt(f"{n}.lid", cut(egg((0, 0, 0), (rx + 0.012, ry + 0.012, rz + 0.012)), box((-0.55, 0, 0), (0.55, 1, 1), 0.001)), (-0.03, -ry - 0.05, -rz - 0.05), (rx + 0.05, ry + 0.05, rz + 0.05), lambda p, q: np.where((p[:, 1] < -ry * 0.72)[:, None], rgb(brow), mix(skin_, skin2, smooth(-ry, ry, p[:, 1]))), 500, 48, 0)
    sculpt(f"{n}.brow", path([(0, -0.012, -0.095), (0.012, 0.014, -0.04), (0.012, 0.016, 0.03), (0, -0.008, 0.095)], (0.014, 0.027, 0.03, 0.012)), (-0.06, -0.07, -0.14), (0.07, 0.08, 0.14), brow, 360, 48, 0)
    m = mouth_; sculpt(f"{n}.smile", join(path([(-0.012, 0.03 * m, -0.09 * m), (0.008, -0.012 * m, -0.055 * m), (0.014, -0.028 * m, 0), (0.008, -0.012 * m, 0.055 * m), (-0.012, 0.03 * m, 0.09 * m)], (0.011, 0.014, 0.015, 0.014, 0.011)), egg((-0.012, 0.034 * m, 0.094 * m), 0.018), egg((-0.012, 0.034 * m, -0.094 * m), 0.018), k=0.02), (-0.05, -0.07, -0.14), (0.06, 0.09, 0.14), "#3a1630", 500, 60, 0)
    if grin: # half a circle, flat side up, so it is a laugh from any side and never a frown under a big nose
        half = lambda r: cut(egg((-0.012, 0.03, 0), r), box((0, 0.26, 0), (0.3, 0.23, 0.3), 0.004), 0.008); M_ = half((0.032, 0.115, 0.112)); g = lambda p: 0.12 * p[:, 2] ** 2 / 0.0125
        lift = lambda f: (lambda p: f(p - np.stack([p[:, 0] * 0, g(p) * 0.3, p[:, 0] * 0], 1))); lo, hi = (-0.06, -0.13, -0.14), (0.06, 0.13, 0.14)
        sculpt(f"{n}.open", lift(M_), lo, hi, "#4a0f2c", 320, 48, 0); sculpt(f"{n}.open", lift(cut(egg((0.0, -0.075, 0), (0.026, 0.05, 0.06)), box((0, -0.2, 0), (0.2, 0.09, 0.2), 0.001))), lo, hi, shade("#e8506e", "#ff93a4", -0.1, -0.02), 260, 40, 0); return sculpt(f"{n}.open", lift(box((0.006, 0.014, 0), (0.016, 0.016, 0.082), 0.01)), lo, hi, "#ffffff", 220, 44, 0)
    # The open mouth: a dark hollow with a lip, a tongue and one row of teeth.
    sculpt(f"{n}.open", egg((-0.012, -0.01, 0), (0.03, 0.095, 0.1)), (-0.06, -0.13, -0.13), (0.06, 0.12, 0.13), "#4a0f2c", 260, 40, 0); sculpt(f"{n}.open", cut(egg((0.0, -0.062, 0), (0.026, 0.05, 0.066)), box((0, -0.2, 0), (0.2, 0.09, 0.2), 0.001)), (-0.05, -0.13, -0.1), (0.05, 0.02, 0.1), shade("#e8506e", "#ff93a4", -0.1, -0.02), 260, 40, 0); sculpt(f"{n}.open", box((0.006, 0.062, 0), (0.014, 0.016, 0.062), 0.011), (-0.04, 0.02, -0.1), (0.05, 0.1, 0.1), "#ffffff", 200, 40, 0)
def boot(n, hip, tr, c1, c2, sole, cuff, K=1.2):
    """A trouser leg and a big boot. Long enough, thick enough and dark enough to be read in a run from across the room (Mikey, 29 Dec 2026)."""
    y = -hip; q = lambda f: (lambda p: K * f((p - A(0, y, 0)) / K)); up = lambda *a: join(*a, k=0.07)
    f = q(up(egg((0.075, 0.098, 0), (0.135, 0.085, 0.09)), egg((-0.035, 0.105, 0), (0.09, 0.09, 0.08)), rod((-0.01, 0.09, 0), (-0.005, 0.15, 0), 0.08, 0.076))); s = q(join(box((0.045, 0.018, 0), (0.168, 0.03, 0.096), 0.03), box((-0.06, 0.012, 0), (0.06, 0.035, 0.084), 0.025), k=0.02)); c = q(ring((-0.005, 0.155, 0), 0.068, 0.03, wave=lambda a, r: 0.12 * np.sin(a * 5))); st = q(path([(0.1, 0.15, -0.045), (0.12, 0.155, 0), (0.1, 0.15, 0.045)], (0.013, 0.016, 0.013)))
    leg = rod((0, 0.05, 0), (0, y + 0.2 * K, 0), 0.118, 0.092); allf = lambda p: np.minimum(np.minimum(f(p), s(p)), np.minimum(c(p), leg(p))); lo, hi = (-0.24, y - 0.05, -0.18), (0.34, 0.2, 0.18)
    sculpt(f"{n}.leg", leg, lo, hi, lambda p, m: mix(tr[0], tr[1], np.clip(0.45 + 0.5 * m[:, 2] + 0.3 * m[:, 1] + 0.25 * m[:, 0], 0, 1)), 420, 72, 0.9, around=allf); sculpt(f"{n}.leg", f, lo, hi, shade(c1, c2, y + 0.02, y + 0.2 * K), 900, 72, 1, around=allf); sculpt(f"{n}.leg", s, lo, hi, sole, 500, 72, 1, around=allf); sculpt(f"{n}.leg", c, lo, hi, cuff, 500, 72, 1, around=allf); sculpt(f"{n}.leg", st, lo, hi, cuff, 200, 84, 0)
def arms(n, sk1, sk2, g1, g2):
    sculpt(f"{n}.arm", join(egg((0, -0.005, 0), 0.077), rod((0, 0, 0), (0, -0.19, 0), 0.07, 0.056), k=0.05), (-0.13, -0.29, -0.13), (0.13, 0.13, 0.13), sk2, 500, 60, 0.7)
    for w, s in (("L", 1), ("R", -1)):
        palm = join(egg((0.004, -0.225, 0), (0.088, 0.085, 0.07)), *[path([(0.036 - 0.036 * i, -0.265, 0), (0.044 - 0.044 * i, -0.318, 0.002), (0.05 - 0.046 * i, -0.352 + 0.008 * abs(i - 1), 0.0)], (0.036, 0.037, 0.03)) for i in range(3)], path([(0.05, -0.19, -s * 0.03), (0.1, -0.21, -s * 0.05), (0.118, -0.252, -s * 0.05)], (0.036, 0.035, 0.027)), k=0.026); cuff = ring((0, -0.145, 0), 0.05, 0.031, wave=lambda a, q: 0.1 * np.sin(a * 6)); arm = rod((0, 0, 0), (0, -0.15, 0), 0.057, 0.05); allf = lambda p: np.minimum(np.minimum(palm(p), cuff(p)), arm(p)); lo, hi = (-0.15, -0.42, -0.14), (0.17, 0.1, 0.14)
        sculpt(f"{n}.fore{w}", arm, lo, hi, sk2, 300, 64, 0.6, around=allf); sculpt(f"{n}.fore{w}", palm, lo, hi, shade(g1, g2, -0.36, -0.2), 1500, 110, 1.1, reach=0.05, around=allf, tint="#8a5a40"); sculpt(f"{n}.fore{w}", cuff, lo, hi, g1, 500, 80, 0.8, around=allf)
def scarf(n, y, R, r, lo_, hi_, knot, z=0.0, sqx=1.0):
    """Cloth wound round, with folds, tied at the side; the tails are a part of their own."""
    f = ring((0, y, 0), R, r, turn(0, 0, 0.05), 1.35, lambda a, q: 0.1 * np.sin(a * 4 + 1)); kn = join(egg(knot, (0.08, 0.075, 0.075)), k=0.01); lo, hi = (-R - 0.2, y - 0.2, -R - 0.2), (R + 0.2, y + 0.2, R + 0.2); w = lambda p: np.minimum(f(p), kn(p)); c = lambda p, q: mix(lo_, hi_, np.clip(smooth(-0.1, 0.08, p[:, 1] - y) * 0.7 + 0.3 * smooth(-0.2, 0.8, q[:, 1]), 0, 1)); sculpt(f"{n}.scarf", f, lo, hi, c, 3000, 130, 1, 0.07, w); sculpt(f"{n}.scarf", kn, lo, hi, hi_, 400, 110, 1, 0.07, w)
def tails(n, lo_, hi_):
    for i, (a, L, W) in enumerate(((1.75, 0.44, 0.1), (2.25, 0.36, 0.085))):
        u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 15)); w = W * (0.35 + 0.75 * v) * (1 - 0.35 * smooth(0.88, 1, v) * (1 - np.abs(u))); x = u * w; y = v * L; z = 0.03 * np.sin(v * 7 + i) + 0.022 * np.sin(u * 5 + i) * v + (0.03 * i); c = mix(lo_, hi_, np.clip(0.35 + 0.5 * v + 0.35 * np.sin(u * 5 + i + 0.6) * v, 0, 1)); st = (np.abs(v - 0.86) < 0.045)[..., None]; c = np.where(st, rgb("#fff4d8"), c); ca, sa = math.cos(a), math.sin(a); P = np.stack([x * ca - y * sa, x * sa + y * ca, z], -1); grid(f"{n}.tail", P, c)

def wear(n, R, by, capY, moss):
    """What they can put on: same places as before, properly made."""
    # pebble armour: plates of river stone laid like shingles
    r = np.random.RandomState(4); L = [];
    for j in range(2):
        for i in range(9): a = (i + 0.5 * j) * 2 * PI / 9; L.append((a, by - 0.09 + j * 0.13, r.rand()))
    for a, y, q in L: sculpt(f"{n}.coat", bump(egg((math.cos(a) * (R + 0.02), y, math.sin(a) * (R + 0.02)), (0.075, 0.095, 0.155), turn(0, -a, 0)), lambda p: 0.012 * fuzz(p, 9, 2, q)), (math.cos(a) * R - 0.19, y - 0.15, math.sin(a) * R - 0.19), (math.cos(a) * R + 0.19, y + 0.15, math.sin(a) * R + 0.19), lambda p, m: mix(["#5f7488", "#8a9aa8", "#73706e"][int(q * 2.99)], "#e4eef2", np.clip(0.3 + 0.6 * m[:, 1] + fuzz(p, 8, 2) * 0.5, 0, 1)), 200, 40, 0.6)
    # chilli jacket with a collar and gold buttons, and a pepper for a cap
    prof = [(R - 0.05, by - 0.22), (R + 0.045, by - 0.12), (R + 0.08, by + 0.03), (R + 0.05, by + 0.15), (R - 0.0, by + 0.19)]; q = np.array(prof); pr = q; jac = shell(pr, 0.03, lambda p: 0.007 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 14)); lo, hi = (-R - 0.18, by - 0.3, -R - 0.18), (R + 0.18, by + 0.3, R + 0.18); seam = lambda p: np.abs(np.arctan2(p[:, 2], p[:, 0])) < 0.045
    sculpt(f"{n}.jacket", jac, lo, hi, lambda p, m: np.where(seam(p)[:, None], rgb("#8a0f1a"), mix("#b3121c", "#ff5030", smooth(by - 0.2, by + 0.2, p[:, 1]))), 3200, 130, 0.8); sculpt(f"{n}.jacket", ring((0, by + 0.2, 0), R + 0.005, 0.045), lo, hi, shade("#2f8a2f", "#8fdc48", by + 0.14, by + 0.24), 900, 100, 0.7, around=jac)
    for i in (0, 1): sculpt(f"{n}.gold", egg((R + 0.105, by + 0.07 - i * 0.12, 0), (0.026, 0.04, 0.04)), (R + 0.04, by - i * 0.12, -0.07), (R + 0.16, by + 0.14 - i * 0.12, 0.07), "#ffcf3a", 160, 30, 0)
    pep = bump(path([(0, 0.0, 0), (0.0, 0.13, 0), (-0.03, 0.33, 0), (-0.13, 0.52, 0), (-0.27, 0.6, 0)], (0.285, 0.27, 0.19, 0.1, 0.02), 6), lambda p: 0.012 * np.cos(np.arctan2(p[:, 2], p[:, 0]) * 5)); pep = cut(pep, box((0, -0.4, 0), (1, 0.4, 1), 0.001), 0.03); sculpt(f"{n}.hat", pep, (-0.4, -0.05, -0.34), (0.34, 0.68, 0.34), lambda p, m: mix("#c4121c", "#ff6a34", np.clip(smooth(0, 0.6, p[:, 1]) * 0.8 + 0.25 * m[:, 1], 0, 1)), 1800, 84, 0.5)
    sculpt(f"{n}.hat", join(ring((0, 0, 0), 0.275, 0.05), *[blade((math.cos(a) * 0.2, 0.05, math.sin(a) * 0.2), (math.cos(a), -0.1, math.sin(a)), 0.2, 0.085, 0.02, curl=0.5) for a in np.arange(7) * 2 * PI / 7], k=0.04), (-0.46, -0.16, -0.46), (0.46, 0.12, 0.46), shade("#2a7a2c", "#8fe04a", -0.12, 0.08), 2200, 110, 0.7, around=pep)
    # the wing coat: a cream scarf, a seed for a back pack, a flying cap with goggles
    scarf(f"{n}.wing", by + 0.0, R + 0.03, 0.082, "#e0a43a", "#fff0bc", (-0.05, by + 0.0, R + 0.08)); sculpt(f"{n}.wing.scarf", egg((-R + 0.02, 0.14, 0), (0.13, 0.16, 0.16)), (-R - 0.2, -0.06, -0.2), (-R + 0.2, 0.34, 0.2), shade("#8a4a1a", "#e8a850", 0, 0.28), 500, 50, 0.5)
    k, cy, ey = (1.68, 0.08, 0.36) if moss else (1.0, 0.38, 0.4); c0 = (-0.03 if moss else -0.04, cy, 0); rr = (0.335 * k, (0.54 if moss else 0.27), 0.335 * k); lo, hi = (-0.68, ey - 0.12, -0.68), (0.68, cy + 0.6, 0.68); f = join(cut(egg(c0, rr), box((0, ey - 1.0, 0), (1, 1.0, 1), 0.001), 0.03), *[path([(c0[0] - 0.02, ey + 0.03, s * rr[2] * 0.97), (c0[0], ey - 0.05, s * rr[2] * 1.02), (c0[0] + 0.02, ey - 0.12, s * rr[2] * 1.0)], (0.07, 0.075, 0.03), flat=(2, 0.5)) for s in (-1, 1)], k=0.03)
    sculpt(f"{n}.wing.scarf", f, lo, hi, lambda p, m: mix("#a85c1e", "#ffd98a", np.clip(smooth(ey - 0.1, ey + 0.25, p[:, 1]) - 0.5 * (np.abs(p[:, 2]) < 0.014), 0, 1)), 1500, 84, 0.5); w = math.sqrt(max(0.05, 1 - ((ey + 0.02 - cy) / rr[1]) ** 2)); sculpt(f"{n}.wing.scarf", ring((c0[0], ey + 0.02, 0), rr[0] * w, 0.034), lo, hi, "#7a4218", 800, 110, 0.5)
    for s in (-1, 1): h = ey + 0.12; w = math.sqrt(1 - ((h - cy) / rr[1]) ** 2); a = s * (0.32 if moss else 0.42); g = turn(0, -a, 0) @ turn(0, 0, -PI / 2 + (0.6 if moss else 0.4)); c = (c0[0] + rr[0] * w * math.cos(a) + 0.01, h, rr[0] * w * math.sin(a)); lo, hi = tuple(q - 0.15 for q in c), tuple(q + 0.15 for q in c); q = 1.2 if moss else 1; sculpt(f"{n}.wing.scarf", ring(c, 0.075 * q, 0.025 * q, g), lo, hi, "#6a3a18", 400, 50, 0); sculpt(f"{n}.gold2", egg(c, (0.075 * q, 0.022, 0.075 * q), g), lo, hi, lambda p, m: mix("#3fb0e0", "#eafcff", smooth(-0.06, 0.06, p[:, 1] - h)), 160, 40, 0)
    # grasshopper legs
    for s in (-1, 1): sculpt(f"{n}.legs", join(path([(-0.2, -0.08, s * 0.26), (-0.36, 0.12, s * 0.29), (-0.47, 0.32, s * 0.3)], (0.06, 0.088, 0.045)), egg((-0.48, 0.33, s * 0.3), 0.052), path([(-0.48, 0.33, s * 0.3), (-0.55, 0.05, s * 0.31), (-0.6, -0.24, s * 0.31)], (0.04, 0.034, 0.028)), path([(-0.6, -0.24, s * 0.31), (-0.52, -0.28, s * 0.31), (-0.44, -0.27, s * 0.31)], (0.032, 0.03, 0.016)), k=0.04), (-0.7, -0.36, s * 0.3 - 0.14), (-0.1, 0.42, s * 0.3 + 0.14), lambda p, m: mix("#4f9a24", "#dff860", np.clip(0.45 + 0.5 * m[:, 1] + 0.2 * np.sin(p[:, 1] * 40), 0, 1)), 1000, 90, 0.7)
def shared():
    for i in range(5): m = turn(0, i * 2 * PI / 5, 0); P, c = kit.leaf(0.98, 0.33, 0.3, 0.9, 0.006, 5, i, "#ff5a36", ["#ffd24a", "#fff0b0"][i % 2], "#fff6d8", 15, 19, 0.75); G = np.stack([P[..., 2] * 1.0, -P[..., 1] * -0.55 + 0.0, P[..., 0]], -1); G[..., 1] = 0.1 - np.abs(P[..., 1]) * 0.6; grid("kite", G @ m.T, c)
    sculpt("kite", join(path([(0, 0.12, 0), (0.02, -0.2, 0), (0, -0.62, 0)], (0.05, 0.022, 0.02)), egg((0, 0.1, 0), (0.09, 0.07, 0.09)), k=0.05), (-0.14, -0.7, -0.14), (0.14, 0.24, 0.14), shade("#5f9a34", "#a4dc50", -0.6, 0.1), 500, 90, 0.5)
    for i in range(3): P, c = kit.leaf(0.46, 0.13, 0.4, 0.5, 0.04, 5, i + 3, "#2f8f34", "#c4f060", "#f0ffc0", 11, 15); m = turn(0, 0.4, 0.5 + i * 0.35); grid("sling", np.stack([P[..., 1] * 0 - P[..., 1] * 0.3, P[..., 2] - 0.1, P[..., 0]], -1) @ turn(0, PI / 2, 0).T @ m.T, c)
    P, c = kit.leaf(1.2, 0.28, 0.12, 0.22, 0.003, 9, 5, "#d08a28", "#fff0ac", "#a4601c", 15, 25, 1.35); grid("blade", np.stack([-P[..., 1], P[..., 2], P[..., 0]], -1) @ turn(0, PI / 2, 0).T, c); sculpt("blade", join(path([(0.02, 0, 0), (0.05, 0.4, 0), (0.02, 1.0, 0)], (0.045, 0.026, 0.01)), k=0.01), (-0.06, -0.06, -0.08), (0.12, 1.05, 0.08), "#b06a24", 200, 80, 0)

def mo():
    R = (0.455, 0.415, 0.435); body = join(egg((0, 0.02, 0), R), egg((0.0, -0.13, 0), (0.45, 0.3, 0.44)), mirror(egg((0.3, -0.12, 0.2), (0.13, 0.1, 0.13))), k=0.12); body = bump(join(body, egg((0.472, 0.0, 0), (0.052, 0.042, 0.056)), k=0.05), lambda p: 0.006 * fuzz(p, 2.2, 3)); vein = lambda p: np.abs(p[:, 1] * 0.94 + p[:, 0] * 0.24 + 0.035 * np.sin(p[:, 2] * 9 + 1) + 0.02 * fuzz(p, 5, 2) + 0.06)
    def col(p, n):
        c = mix("#f7bd8c", "#fff0d8", smooth(-0.3, 0.2, p[:, 1] + 0.12 * p[:, 0])); c = mix(c, mix("#143a9c", "#3f7cf0", smooth(-0.46, -0.24, p[:, 1])), smooth(-0.2, -0.212, p[:, 1]))
        for s in (-1, 1): c = mix(c, "#ff9c8a", 0.72 * smooth(0.115, 0.03, np.hypot(p[:, 1] + 0.065, (np.arctan2(p[:, 2], p[:, 0]) - s * 0.79) * 0.42)))
        return mix(c, "#ffb09a", 0.55 * smooth(0.065, 0.03, np.linalg.norm(p - A(0.48, 0.0, 0), axis=1)))
    r = np.random.RandomState(2); H = (0.445, 0.41, 0.425); L = [egg((-0.02, 0.1, 0), (0.45, 0.345, 0.44))]
    L = [cut(L[0], join(box((0.62, -0.02, 0), (0.5, 0.33, 0.8), 0.1), box((0, -0.5, 0), (1, 0.52, 1), 0.05), k=0.1), 0.05)]
    for i in range(9): a = -PI + (i + 0.5) * 2 * PI / 9; f = smooth(1.5, 0.4, abs(a)); e = 0.62 * f + (-0.02 - 0.12 * smooth(1.6, 2.8, abs(a))) * (1 - f) + 0.05 * r.rand(); L.append(lock((a * 0.9, 1.15), (a + 0.22, e), H, 0.1, w=(0.08, 0.15, 0.135, 0.03), c=(-0.01, 0.02, 0)))
    for i in range(7): a = -PI + i * 2 * PI / 7; L.append(lock((a, 1.35), (a + 0.3, 0.55 + 0.32 * smooth(1.6, 0.3, abs(a)) + 0.06 * r.rand()), H, 0.12, 1.06, w=(0.08, 0.145, 0.12, 0.028), c=(-0.01, 0.02, 0)))
    for i in range(5): a = -PI + (i + 0.3) * 2 * PI / 5; L.append(lock((a, 1.5), (a + 0.3, 1.02), H, 0.1, 1.13, w=(0.07, 0.125, 0.1, 0.025), c=(-0.01, 0.02, 0)))
    hair = join(*L, k=0.03); sculpt("mo.body", body, (-0.56, -0.5, -0.56), (0.6, 0.52, 0.56), col, 6000, 96, 0.9, 0.1, hair)
    sculpt("mo.hair", hair, (-0.66, -0.2, -0.64), (0.62, 0.62, 0.64), lambda p, n: mix(mix("#2a9a2c", "#86e03c", np.clip(0.42 + 0.5 * n[:, 1] + 0.35 * smooth(0.0, 0.5, p[:, 1]) - 0.1, 0, 1)), "#e2ff7a", 0.55 * smooth(0.5, 1.0, n[:, 1] * 0.8 + 0.3 * smooth(0.42, 0.55, np.linalg.norm(p, axis=1)))), 7000, 150, 1.15, 0.07, body, "#1a5a2a")
    for i, l in enumerate((0.3, 0.44, 0.34)): sculpt(f"mo.tuft{i}", blade((0, -0.03, 0), (0, 1, 0), l, 0.12, 0.05, (1, 0, 0.35 * (i - 1)), 0.22, 0.35), (-0.18, -0.06, -0.16), (0.18, l + 0.05, 0.16), lambda p, n: mix("#4ab836", "#c2f556", smooth(0, l, p[:, 1])), 700, 90, 0.5)
    scarf("mo", -0.27, 0.43, 0.05, "#e2560e", "#ffa53a", (-0.17, -0.26, 0.45)); tails("mo", "#e2560e", "#ffa53a")
    face("mo", ("#0a6b5c", "#5ff0b0"), "#ffd9b4", "#ffeed6", "#1f7a34", (0.062, 0.182, 0.137)); boot("mo", 0.44, ("#143a9c", "#3f7cf0"), "#8a3a14", "#e07a30", "#fff0d8", "#ffd27a"); arms("mo", "#f2bd90", "#ffe0bc", "#ffd0a0", "#fff0dc"); wear("mo", 0.44, -0.25, 0.36, True)
def ba():
    pr = [(0, -0.375), (0.13, -0.37), (0.25, -0.31), (0.335, -0.16), (0.352, 0.02), (0.325, 0.2), (0.25, 0.38), (0.15, 0.5), (0.06, 0.555), (0, 0.56)]; ang = lambda p: np.arctan2(p[:, 2], p[:, 0]); rib = lambda p: np.abs(np.cos(ang(p) * 4 + PI / 2)) ** 7 * smooth(0.2, 0.75, np.abs(ang(p))) * smooth(0.02, 0.15, np.hypot(p[:, 0], p[:, 2]))
    body = join(bump(turned(pr), lambda p: -0.008 * rib(p)), mirror(egg((0.24, 0.06, 0.15), (0.09, 0.08, 0.09))), egg((0.356, 0.15, 0), (0.042, 0.036, 0.046)), k=0.07)
    def col(p, n):
        c = mix("#ee6fb4", "#ffd0ea", smooth(-0.3, 0.42, p[:, 1])); c = mix(c, "#e05aa4", 0.4 * rib(p)); c = mix(c, "#fff0fa", 0.6 * smooth(0.06, 0.26, p[:, 0]) * smooth(0.27, 0.12, np.abs(p[:, 2])) * smooth(-0.12, 0.1, p[:, 1]) * smooth(0.48, 0.34, p[:, 1])); c = mix(c, mix("#3f1490", "#8a44ec", smooth(-0.38, -0.1, p[:, 1])), smooth(-0.108, -0.12, p[:, 1]))
        for s in (-1, 1): c = mix(c, "#ff6fa4", 0.75 * smooth(0.09, 0.025, np.hypot(p[:, 1] - 0.09, (ang(p) - s * 0.98) * 0.3)))
        return mix(c, "#ff8ac0", 0.5 * smooth(0.055, 0.025, np.linalg.norm(p - A(0.366, 0.15, 0), axis=1)))
    sculpt("ba.body", body, (-0.42, -0.45, -0.42), (0.46, 0.62, 0.42), col, 6000, 110, 0.9)
    def berry(c, R):
        B = [];
        for i in range(18): u = 1 - 2 * (i + 0.5) / 18; a = i * 2.39996; q = math.sqrt(1 - u * u); B.append(egg((c[0] + q * math.cos(a) * R * 0.78, c[1] + u * R * 0.9, c[2] + q * math.sin(a) * R * 0.78), R * 0.42))
        return join(egg(c, R * 0.8), *B, k=0.012)
    for j, (c, R) in enumerate((((0, 0.16, 0), 0.19), ((0.14, 0.05, 0.07), 0.1), ((-0.13, 0.055, 0.06), 0.1), ((0.0, 0.05, -0.14), 0.095))): f = berry(c, R); sculpt("ba.berry", f, tuple(q - R * 1.35 for q in c), tuple(q + R * 1.35 for q in c), lambda p, n: mix("#e01a3c", "#ff6a70", np.clip(0.12 + 0.45 * n[:, 1] + 0.35 * (p[:, 1] - c[1]) / R, 0, 1)), 1900 if j == 0 else 1000, 70, 1.2, 0.04, None, "#8a0a30")
    for i in range(6): a = i * PI / 3 + 0.3; sculpt("ba.berry", blade((0, 0.0, 0), (math.cos(a), 0.12, math.sin(a)), 0.25, 0.06, 0.018, curl=0.45), (-0.28, -0.16, -0.28), (0.28, 0.1, 0.28), shade("#2f8a34", "#a4e84f", -0.1, 0.06), 260, 80, 0.4)
    sculpt("ba.leaf", blade((0, -0.02, 0), (0, 1, 0), 0.4, 0.125, 0.026, (1, 0, 0), 0.45, 0.3), (-0.25, -0.06, -0.2), (0.12, 0.44, 0.2), lambda p, n: mix("#23893a", "#b8f25a", smooth(0, 0.4, p[:, 1])), 900, 90, 0.5)
    scarf("ba", -0.125, 0.34, 0.052, "#0f8f88", "#6af0d0", (-0.12, -0.115, 0.355)); tails("ba", "#0f8f88", "#6af0d0")
    face("ba", ("#7a1f6a", "#ff8ad0"), "#ffb4dc", "#ffd6ee", "#8a2a8a", (0.055, 0.17, 0.122), 0.9); boot("ba", 0.52, ("#3f1490", "#8a44ec"), "#c8145a", "#ff5a94", "#fff0f8", "#ffd0ea", 1.12); arms("ba", "#f088c4", "#ffc2e4", "#ffa6d4", "#ffe2f4"); wear("ba", 0.34, -0.15, 0.44, False)
if __name__ == "__main__": together(sys.argv[1], [mo, ba, shared])
