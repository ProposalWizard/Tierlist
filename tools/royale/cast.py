"""The matchday mob. `python cast.py <out> <name> [portrait|map]`. Each is a function of a pose, sculpted in clay.py."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clay import *
RED, CREAM, NAVY, FLESH = "#c8281e", "#efe3c8", "#1d2538", "#e2a07c"
def face_paint(H, r, lips=None, stubble=0.0, nose=1.0, blush=1.0):
    """red where blood is near: nose, cheeks, ears; a blue jaw; lips"""
    def f(P, c):
        q = H.inv(P) / r; g = lambda x, y, z, s: np.exp(-(((q - v3(x, y, z)) ** 2).sum(-1)) / s); red = 0.95 * nose * g(1.15, 0, -0.02, 0.11) + 0.75 * blush * (g(0.72, 0.58, -0.18, 0.1) + g(0.72, -0.58, -0.18, 0.1)) + 0.7 * (g(0, 1.05, 0.05, 0.08) + g(0, -1.05, 0.05, 0.08)); c = c * (1 - np.clip(red, 0, 1)[..., None] * v3(0.12, 0.62, 0.62))
        if stubble: k = step(0.1, -0.35, q[..., 2]) * step(0.0, 0.3, q[..., 0]) * stubble; c = mixc(c, c * v3(0.5, 0.52, 0.56), k)
        if lips: k = g(0.98, 0, lips[1], 0.018) * 1.6; c = mixc(c, hexa(lips[0]), k)
        return c
    return f
def eyes(H, r, x=0.8, y=0.36, z=0.18, s=0.24, look=(0, 0), iris="#5a86a8", lid=0.45, low=0.25, tone=FLESH, tilt=0.0):
    """two big wet eyes under heavy lids. lid: how far the top one has come down"""
    for m in (1, -1):
        E = H.sub(x * r, m * y * r, z * r, rz=m * 0.12); R = s * r; g = E.sub(rz=look[0], ry=-look[1])
        def pt(P, c, g=g, R=R): q = g.inv(P) / R; a = np.sqrt(q[..., 1] ** 2 + q[..., 2] ** 2); f = q[..., 0] > 0; c = mixc(c, c * v3(0.9, 0.62, 0.58), step(0.55, 1, a)); c = np.where((f & (a < 0.5))[..., None], hexa(iris) * (0.35 + 1.0 * step(0.5, 0.2, a)[..., None]), c); return np.where((f & (a < 0.25))[..., None], hexa("#0a0808"), c).astype(F32)
        skin(ball(E.o, R * H.k), "eye", "#f3ece0", 0.0042, pt); bulb = ball(E.o, R * 1.17 * H.k)
        for top, k in ((1, lid), (-1, low)):
            if k > 0: skin(bulb.keep(half(E, 0, 0, 0, rx=m * tilt * top, ry=(math.pi if top > 0 else 0) + top * (0.95 - k * 1.5)), 0.01).cut(half(E, -R * 0.3, 0, 0, ry=math.pi / 2), 0.01), "skin", tone, 0.005, lambda P, c: c * v3(0.86, 0.66, 0.6))
def hand(F, r, grip=1.0, side=1, tone=FLESH, mat="skin", thumb=True):
    """a big meaty hand. F: x out of the palm's front, -z along the fingers. grip 0 open .. 1 fist"""
    s = egg(F, 0, 0, -0.55 * r, 0.52 * r, 0.8 * r, 0.78 * r)
    for i in range(4):
        y = (i - 1.5) * 0.42 * r; k = 1 - 0.08 * abs(i - 1.3); a = F(0.02 * r, y, -1.05 * r); c = 0.15 + 1.45 * grip; L = 0.58 * r * k; b = F(0.02 * r + math.sin(c) * L, y * 0.96, -1.05 * r - math.cos(c) * L); d = F(0.02 * r + math.sin(c) * L + math.sin(c * 2.1) * L * 0.85, y * 0.92, -1.05 * r - math.cos(c) * L - math.cos(c * 2.1) * L * 0.85); s = s.melt(limb(a, b, 0.27 * r, 0.25 * r).melt(limb(b, d, 0.25 * r, 0.21 * r), 0.05 * r), 0.12 * r)
    if thumb: a = F(0.2 * r, side * 0.62 * r, -0.35 * r); b = F(0.62 * r, side * (0.8 - 0.5 * grip) * r, -0.75 * r); c = F(0.85 * r, side * (0.75 - 0.85 * grip) * r, -1.1 * r); s = s.melt(limb(a, b, 0.3 * r, 0.27 * r).melt(limb(b, c, 0.26 * r, 0.22 * r), 0.05 * r), 0.14 * r)
    return s
def aim(a, b, twist=0.0):
    """a frame at b whose -z runs on from a to b"""
    d = np.array(b, F32) - np.array(a, F32); d /= L2(d); z = -d; x = np.array([1, 0, 0], F32) - z * z[0]; x = x / L2(x) if L2(x) > 0.1 else np.cross(v3(0, 1, 0), z); y = np.cross(z, x); R = np.stack([x, y, z], 1).astype(F32); return Frame(b, R @ rot(rz=twist))
folds = lambda f, amp, n=9, seed=3: (lambda P: amp * (np.sin(f.inv(P)[..., 2] * n * 6.283 + 3 * noise(P, 5, seed)) * 0.5 + noise(P, 11, seed)))

def doris():
    """DORIS CLOUT. Eighty-one, season ticket since 1958, a handbag full of bricks. Walks straight through hoardings."""
    G = Frame(); hip = G.sub(0, 0, 0.5); B = hip.sub(ry=0.22, rz=0.25); W = B.sub(0, 0, 0)
    coat = "#2f6b58"
    # the coat: a bell, with a hunch and a bosom like a shelf
    c = egg(B, 0, 0, 0.1, 0.36, 0.41, 0.44).melt(egg(B, 0.02, 0, -0.17, 0.4, 0.45, 0.26), 0.12).melt(egg(B, 0.16, 0, 0.3, 0.25, 0.34, 0.2), 0.1).melt(egg(B, -0.14, 0, 0.42, 0.28, 0.33, 0.24), 0.12).cut(half(B, 0, 0, -0.3), 0.03).rough(folds(B, 0.006, 5), 0.02); flap = block(B, 0.38, 0.02, 0.0, 0.1, 0.03, 0.34, 0.02)
    def cp(P, k): q = B.inv(P); a = np.arctan2(q[..., 1], q[..., 0]); ck = (np.abs(np.sin(a * 11)) > 0.93) | (np.abs(np.sin(q[..., 2] * 21)) > 0.95); k = np.where(ck[..., None], mixc(k, hexa("#e0b24a"), np.full(len(k), 0.55)), k); return np.where((np.abs(q[..., 1] - 0.01) < 0.008)[..., None] & (q[..., 0] > 0)[..., None], k * 0.3, k)
    skin(c, "wool", coat, 0.009, cp)
    for i, z in enumerate((-0.16, 0.0, 0.16)): x = (0.43, 0.395, 0.405)[i]; skin(egg(B, x, 0.06, z, 0.025, 0.05, 0.05).cut(egg(B, x + 0.03, 0.06, z, 0.02, 0.028, 0.028), 0.01), "brass", "#d9a441", 0.005)
    for m in (1, -1): skin(block(B, 0.3, m * 0.26, -0.06, 0.03, 0.1, 0.03, 0.015, rz=m * 0.72, rx=m * 0.15), "wool", "#265a4a", 0.006)
    # bandy legs, stockings that gave up, fur-topped boots
    for m, fx, fz, kn in ((1, 0.2, 0.0, 0.14), (-1, -0.2, 0.03, -0.02)):
        h = G(0.02, m * 0.17, 0.34); k = G(kn, m * 0.235, 0.27); a = G(fx, m * 0.19, 0.12 + fz); skin(limb(h, k, 0.1, 0.088).melt(limb(k, a, 0.088, 0.066), 0.05).rough(lambda P: 0.011 * np.sin(P[..., 2] * 150 + 2 * noise(P, 8, 2)), 0.02), "cloth", "#c79672", 0.006)
        f = G.sub(fx, m * 0.19, 0.075 + fz, rz=m * 0.28, ry=-0.02 if m > 0 else 0.3); skin(egg(f, 0.075, 0, -0.01, 0.17, 0.1, 0.085).melt(limb(f(0, 0, 0), f(0, 0, 0.11), 0.088, 0.085), 0.06).cut(half(f, 0, 0, -0.065), 0.01), "leather", "#5b2f2b", 0.007); skin(block(f, 0.06, 0, -0.075, 0.18, 0.1, 0.018, 0.016), "rubber", "#2a2320", 0.007)
        fuzz(ring(f, 0, 0, 0.125, 0.083, 0.03), 1500, 0.05, 0.0022, "#e8dcc4", h=0.012, comb=(0, 0, -0.2), curl=0.6)
    # the head: pushed forward off the hump, chin first
    H = B.sub(0.29, 0, 0.66, ry=-0.24, rz=-0.12); r = 0.235; f = egg(H, 0, 0, 0.06, r, 0.215, r).melt(egg(H, 0.1, 0, -0.1, 0.15, 0.16, 0.13), 0.08).melt(egg(H, 0.2, 0, -0.17, 0.06, 0.07, 0.05), 0.06)
    for m in (1, -1): f = f.melt(egg(H, 0.13, m * 0.115, -0.05, 0.085, 0.075, 0.07), 0.04).melt(egg(H, 0.1, m * 0.13, -0.15, 0.06, 0.05, 0.08), 0.05).melt(limb(H(0.19, m * 0.02, 0.1), H(0.15, m * 0.13, 0.15), 0.032, 0.026), 0.03).melt(egg(H, 0.0, m * 0.215, 0.0, 0.035, 0.03, 0.06), 0.02)
    f = f.melt(limb(H(0.2, 0, 0.08), H(0.305, 0, -0.01), 0.03, 0.048), 0.03).melt(egg(H, 0.285, 0, -0.035, 0.05, 0.05, 0.035), 0.02).melt(limb(H(0.0, 0, -0.1), B(0.02, 0, 0.48), 0.12, 0.15), 0.06)
    for m in (1, -1): f = f.cut(egg(H, 0.225, m * 0.088, 0.045, 0.055, 0.06, 0.05), 0.03).cut(limb(H(0.245, m * 0.065, -0.03), H(0.2, m * 0.115, -0.125), 0.006, 0.005), 0.025)
    mouth = limb(H(0.262, 0.065, -0.118), H(0.262, -0.065, -0.118), 0.011, 0.011); f = f.melt(limb(H(0.235, 0.05, -0.1), H(0.235, -0.05, -0.1), 0.026, 0.026), 0.02).melt(limb(H(0.232, 0.045, -0.135), H(0.232, -0.045, -0.135), 0.026, 0.026), 0.02).cut(mouth, 0.012)
    for i in range(3): f = f.cut(limb(H(0.19, -0.09, 0.19 + i * 0.022), H(0.19, 0.09, 0.19 + i * 0.022), 0.004, 0.004), 0.014)
    skin(f, "skin", "#e9ae90", 0.0058, face_paint(H, r, ("#b3202c", -0.5), blush=1.1)); eyes(H, r, 0.84, 0.375, 0.2, 0.235, (-0.1, 0.05), "#4f7fa6", 0.62, 0.3, "#e9ae90", tilt=0.35)
    for m in (1, -1): skin(limb(H(0.262, m * 0.03, 0.105), H(0.21, m * 0.15, 0.165), 0.013, 0.007), "felt", "#8d7f86", 0.004)
    # specs as thick as bottle ends, on a chain
    for m in (1, -1):
        e = H.sub(0.29, m * 0.093, 0.035, rz=m * 0.2, ry=math.pi / 2); skin(ring(e, 0, 0, 0, 0.077, 0.0125), "rubber", "#7a1f3a", 0.0045); skin(egg(e, 0, 0, 0, 0.074, 0.074, 0.014), "glass", "#ffffff", 0.007); skin(limb(H(0.27, m * 0.165, 0.045), H(0.0, m * 0.235, 0.05), 0.0085, 0.008), "rubber", "#7a1f3a", 0.005)
        skin(tube([H(0.02 - 0.1 * t, m * (0.24 + 0.03 * math.sin(t * 3)), 0.04 - 0.3 * math.sin(t * 1.57)) for t in np.linspace(0, 1, 9)], 0.006), "brass", "#e3b34d", 0.0035)
    skin(tube([H(0.292, 0.02, 0.05), H(0.3, 0, 0.06), H(0.292, -0.02, 0.05)], 0.01), "rubber", "#7a1f3a", 0.004)
    for m in (1, -1): skin(ball(H(0.01, m * 0.25, -0.075), 0.022), "eye", "#f4ead6", 0.005)
    # the perm: curls on curls, a blue rinse
    R = np.random.default_rng(4); core = egg(H, -0.05, 0, 0.17, 0.25, 0.27, 0.23).cut(egg(H, 0.25, 0, -0.02, 0.19, 0.2, 0.235), 0.04); p = None
    for i in range(150):
        z = 1 - 2 * (i + 0.5) / 150; a = i * 2.39996; q = np.array([math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z]); w = (-0.05 + q[0] * 0.25, q[1] * 0.27, 0.17 + q[2] * 0.23)
        if (w[0] > 0.1 and w[2] < 0.19) or w[2] < -0.05: continue
        t = H.sub(*w, rx=R.uniform(-1.5, 1.5), ry=R.uniform(-1.5, 1.5)); c = ring(t, 0, 0, 0, R.uniform(0.027, 0.04), 0.022); p = c if p is None else p | c
    def rinse(P, c): q = H.inv(P); return mixc(c, hexa("#8c86b8"), 0.5 + 0.6 * noise(P, 9, 2)) * (0.8 + 0.3 * step(-0.1, 0.4, q[..., 2]))[..., None]
    skin(core.melt(p, 0.02), "felt", "#d9d3e6", 0.0075, rinse)
    # the scarf she has had since the cup run
    S0 = B.sub(0.06, 0, 0.5, ry=0.3); sc = ring(S0, 0, 0, 0, 0.21, 0.068, 1.0, 1.0).rough(folds(S0, 0.008, 7), 0.02); bars = lambda P, c: np.where((np.sin(np.arctan2(S0.inv(P)[..., 1], S0.inv(P)[..., 0]) * 7) > 0)[..., None], hexa(CREAM), c); skin(sc, "wool", RED, 0.008, bars)
    T = B.sub(0.33, -0.1, 0.44); tail = tube([T(0, 0, 0), T(0.075, -0.02, -0.14), T(0.08, -0.045, -0.3), T(0.1, -0.1, -0.43)], [0.062, 0.066, 0.064, 0.058], 0.02); skin(tail.rough(folds(T, 0.006, 7), 0.02), "wool", RED, 0.008, lambda P, c: np.where((np.sin((P[..., 2]) * 42) > 0)[..., None], hexa(CREAM), c))
    # the swing: both hands on the strap, the bag coming round from behind
    sh = [B(0.0, m * 0.33, 0.42) for m in (1, -1)]; el = [B(0.24, 0.52, 0.26), B(-0.1, -0.62, 0.42)]; ha = [B(0.5, 0.36, 0.34), B(-0.3, -0.86, 0.62)]
    for i, m in enumerate((1, -1)):
        skin(limb(sh[i], el[i], 0.135, 0.115).melt(limb(el[i], ha[i], 0.115, 0.1), 0.05).rough(lambda P: 0.008 * noise(P, 12, 5), 0.02), "wool", coat, 0.008, lambda P, k: np.where(((np.abs(np.sin(P[..., 0] * 24)) > 0.94) | (np.abs(np.sin(P[..., 2] * 24)) > 0.94))[..., None], mixc(k, hexa("#e0b24a"), np.full(len(k), 0.5)), k))
        q = aim(el[i], ha[i], -0.3 * m); skin(ring(q, 0, 0, 0.0, 0.082, 0.036), "wool", "#265a4a", 0.007); skin(hand(q.sub(0, 0, -0.03), 0.098, 1.0 if i else 0.55, m, "#e9ae90"), "skin", "#e9ae90", 0.006, lambda P, c: c * (1 - 0.25 * step(0.2, 0.7, noise(P, 26, 3)))[..., None] * v3(1, 0.9, 0.88))
    K = Frame(B(-0.52, -1.1, 0.86), B.R @ rot(rx=-0.95, ry=-0.35, rz=0.5)); bag = block(K, 0, 0, 0, 0.17, 0.33, 0.25, 0.075, 0.28).melt(egg(K, 0, 0.16, -0.1, 0.19, 0.12, 0.11), 0.06).melt(egg(K, 0, -0.15, -0.08, 0.2, 0.13, 0.12), 0.06).rough(lambda P: 0.008 * noise(P, 9, 8), 0.02); hole = block(K, 0, 0, 0.26, 0.1, 0.27, 0.12, 0.03)
    skin(bag.cut(hole, 0.02), "leather", "#8e2733", 0.008)
    for x, y, z, a, b in ((0.0, -0.13, 0.23, 0.3, 0.25), (0.0, 0.08, 0.25, -0.35, -0.2), (0.02, 0.19, 0.2, 0.9, 0.2), (0.19, -0.02, -0.12, 0.2, 1.3)): skin(block(K, x, y, z, 0.055, 0.1, 0.055, 0.008, rx=a, ry=b).rough(lambda P: 0.004 * noise(P, 40, 2), 0.01), "brick", "#b5512f", 0.006)
    for x in (0.085, -0.085): skin(tube([K(x, -0.2, 0.22), K(x * 0.8, -0.17, 0.42), K(x * 0.3, 0.0, 0.55), K(x * 0.8, 0.17, 0.42), K(x, 0.2, 0.22)], 0.018, 0.03), "leather", "#6d1c28", 0.006)
    for m in (1, -1): skin(block(K, 0.1, m * 0.22, 0.2, 0.05, 0.03, 0.04, 0.01) | ring(K, 0.1, m * 0.2, 0.235, 0.03, 0.009, rx=1.57), "brass", "#dba945", 0.005)
    skin(limb(K(0.12, -0.27, 0.21), K(0.12, 0.27, 0.21), 0.013, 0.013) | ball(K(0.15, 0.03, 0.23), 0.03) | ball(K(0.15, -0.03, 0.23), 0.03), "brass", "#dba945", 0.005)

CAST = dict(doris=doris)
if __name__ == "__main__":
    out, name = sys.argv[1:3]; how = sys.argv[3] if len(sys.argv) > 3 else "portrait"; import time; t = time.time(); reset(); CAST[name](); print("sculpted", round(time.time() - t, 1), sum(len(o.data.vertices) for o in DONE if o.type == "MESH"), flush=True)
    if how == "portrait": ground(); camera(760, 760, 2.6, (0.05, -0.05, 0.72), 14, float(sys.argv[4]) if len(sys.argv) > 4 else 20, 70); snap(f"{out}/{name}.png", 40)
    elif how == "face": camera(700, 700, 1.0, (0.35, 0, 1.15), 6, 20, 80); snap(f"{out}/{name}-face.png", 40)
    else: camera(360, 360, 2.9, (0, 0, 0.8)); snap(f"{out}/{name}-map.png", 40)
    print("drawn", round(time.time() - t, 1))
