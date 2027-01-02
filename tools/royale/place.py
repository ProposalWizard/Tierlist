"""The ground's buildings as real, used places: brick, painted boards, tin, mud and people, under one late sun. `python place.py <out folder> [name] [samples]` -> <name>.png at the map's angle, the same size and footing as things.py prints."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, bmesh, clay; from clay import *; from worn import *; from mathutils import Vector, Matrix
YEL, CREAM, BRK = "#e39a1e", "#e8dcc0", ("#9c4a30", "#8a3f2a", "#ad5a3c", "#7f3a28")
def bricks(x0, x1, y0, y1, z0, z1, bw=0.19, bh=0.075, d=0.06):
    """a skin of bricks round a box"""
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0 - 0.03, y1 - y0 - 0.03, z1 - z0, "brick", "#a89c88", bev=0)
    for k in range(int(round((z1 - z0) / bh))):
        z = z0 + (k + 0.5) * bh
        for side in range(4):
            L = (y1 - y0) if side % 2 == 0 else (x1 - x0); n = max(1, round(L / bw))
            for i in range(n):
                t = ((i + 0.5 + (0.5 if k % 2 else 0)) % n) / n * L; p = (x1, y0 + t) if side == 0 else (x0 + t, y1) if side == 1 else (x0, y0 + t) if side == 2 else (x0 + t, y0)
                box(p[0], p[1], z, d if side % 2 == 0 else bw * 0.94, bw * 0.94 if side % 2 == 0 else d, bh * 0.84, "brick", R.choice(BRK), rz=R.uniform(-0.02, 0.02), bev=0.009)
def boards(a, b, z0, z1, n, col, out=(1, 0), gaps=()):
    """overlapping painted boards along a wall from a to b"""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); ang = math.atan2(*(b - a)[::-1]); h = (z1 - z0) / n
    for k in range(n):
        z = z0 + (k + 0.5) * h; cuts = [0, *sorted(R.uniform(0.2, 0.8) * L for _ in range(1)), L]
        for u, v in zip(cuts, cuts[1:]):
            for g0, g1, gz0, gz1 in [*gaps, (9, 9, 9, 9)]:
                if gz0 < z < gz1: segs = [(u, min(v, g0)), (max(u, g1), v)]; break
            else: segs = [(u, v)]
            for p, q in segs:
                if q - p < 0.03: continue
                m = a + (b - a) / L * (p + q) / 2; c = hexa(col) * R.uniform(0.82, 1.08); box(m[0] + out[0] * 0.02, m[1] + out[1] * 0.02, z, q - p - 0.006, 0.03, h * 1.06, "leather", col, rz=ang, jit=0.14, bev=0.006)
def sheet(f, nx, ny, mat, paint, thick=0.012):
    """a soft sheet: f(u, v) -> place"""
    bm = bmesh.new(); V = [[bm.verts.new(f(i / nx, j / ny)) for j in range(ny + 1)] for i in range(nx + 1)]; [bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1])) for i in range(nx) for j in range(ny)]; me = bpy.data.meshes.new("s"); bm.to_mesh(me); bm.free(); a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); c = np.array([[*paint(i / nx, j / ny), 1] for i in range(nx + 1) for j in range(ny + 1)], F32); a.data.foreach_set("color", c.ravel()); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); me.materials.append(material(mat)); o = bpy.data.objects.new("s", me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new("t", "SOLIDIFY"); m.thickness = thick; return o
def coin(x, y, z, r, rx=0, ry=0, rz=0, h=0.025):
    F = Frame((x, y, z), rot(rx, ry, rz)); q = lambda P: F.inv(P); skin(S(lambda P: (lambda q: np.maximum(np.hypot(q[..., 0], q[..., 1]) - r, np.abs(q[..., 2]) - h + 0.3 * h * ((np.hypot(q[..., 0], q[..., 1]) < r * 0.8) & (np.hypot(q[..., 0], q[..., 1]) > r * 0.45))))(q(P)), F.o - r * 1.1, F.o + r * 1.1), "brass", "#f6c04c", max(0.006, r * 0.06))
def glow_pane(x, y, z, w, d, h): o = box(x, y, z, w, d, h, "glow", "#ffd890", bev=0); return o
def man(x, y, rz, coat, cap, scarf="#b3261e", tall=1.0, walk=0.0, skin_="#e0a383"):
    """a small supporter: big head, big coat, no two alike"""
    G = Frame((x, y, 0.03), rot(rz=rz) * tall); G.R = rot(rz=rz); k = tall; P = lambda a, b, c: G(a * k, b * k, c * k)
    for m in (1, -1): skin(limb(P(0, m * 0.08, 0.32), P(m * walk, m * 0.09, 0.07), 0.07 * k, 0.055 * k), "cloth", "#2f3440", 0.012); skin(egg(Frame(P(m * walk + 0.04, m * 0.09, 0.04), G.R), 0, 0, 0, 0.11 * k, 0.065 * k, 0.05 * k), "leather", "#2a1d16", 0.011)
    skin(limb(P(0, 0, 0.36), P(0.02, 0, 0.6), 0.17 * k, 0.15 * k).melt(ball(P(0.05, 0, 0.42), 0.17 * k), 0.06).rough(lambda q: 0.006 * noise(q, 12), 0.01), "wool", coat, 0.011)
    for m, s in ((1, 0.2), (-1, -0.1)): skin(limb(P(0, m * 0.16, 0.63), P(0.06 + s * 0.4, m * 0.24, 0.42), 0.065 * k, 0.06 * k).melt(limb(P(0.06 + s * 0.4, m * 0.24, 0.42), P(0.2 + s * 0.2, m * 0.16, 0.42 + s * 0.3), 0.06 * k, 0.05 * k), 0.03), "wool", coat, 0.011); skin(ball(P(0.23 + s * 0.2, m * 0.15, 0.43 + s * 0.35), 0.05 * k), "skin", skin_, 0.01)
    H = Frame(P(0.05, 0, 0.84), G.R); skin(egg(H, 0, 0, 0, 0.155 * k, 0.145 * k, 0.165 * k).melt(ball(H(0.16 * k, 0, -0.01 * k), 0.035 * k), 0.03), "skin", skin_, 0.009); [skin(ball(H(0.13 * k, m * 0.055 * k, 0.035 * k), 0.022 * k), "eye", "#14110f", 0.006) for m in (1, -1)]
    skin(egg(H, 0, 0, 0.09 * k, 0.175 * k, 0.165 * k, 0.1 * k).cut(half(H, 0, 0, 0.055 * k), 0.01).melt(egg(H, 0.16 * k, 0, 0.07 * k, 0.09 * k, 0.1 * k, 0.02 * k), 0.02), "felt", cap, 0.01); S0 = Frame(P(0.03, 0, 0.67), G.R); skin(ring(S0, 0, 0, 0, 0.12 * k, 0.045 * k), "wool", scarf, 0.01, lambda q, c: np.where((np.sin(np.arctan2(q[..., 1] - S0.o[1], q[..., 0] - S0.o[0]) * 6) > 0)[..., None], hexa(CREAM), c))
def yard(r=1.5, seed=1, tufts=1700):
    """trodden mud and cinders under it, grass coming through at the edge; it fades into the map's own grass"""
    g = lambda P: np.maximum(np.maximum(np.abs(P[..., 0]), np.abs(P[..., 1])) * 0.5 + np.hypot(P[..., 0], P[..., 1]) * 0.42 - r + 0.34 * noise(P * np.array([1, 1, 0], F32), 1.9, seed), np.abs(P[..., 2]) - 0.035 - 0.012 * noise(P, 9, 2))
    skin(S(g, (-2, -2, -0.06), (2, 2, 0.07)), "felt", "#6b4a30", 0.022, lambda P, c: mixc(mixc(c, hexa("#8d7458"), step(0.1, 0.6, noise(P, 5, 3))), hexa("#4a3220"), step(0.2, 0.7, noise(P, 2.4, 8)))); rr = np.random.default_rng(seed); n = tufts; a = rr.uniform(0, 6.283, n); q = r * (1.0 + rr.normal(0, 0.16, n)); q = q / np.maximum(0.5 * np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a))) + 0.42, 0.1) ; X = np.stack([np.cos(a) * q, np.sin(a) * q], 1); fuzz_at(X, rr)
def fuzz_at(X, r):
    n = len(X); h = r.uniform(0.05, 0.13, n); D = r.normal(0, 0.035, (n, 2)); P = np.zeros((n, 3, 3)); P[:, :, :2] = X[:, None]; P[:, 1, :2] += D * 0.4; P[:, 2, :2] += D; P[:, 1, 2] = h * 0.6; P[:, 2, 2] = h; hc = bpy.data.hair_curves.new("h"); hc.add_curves([3] * n); hc.points.foreach_set("position", P.astype(F32).ravel()); hc.points.foreach_set("radius", np.tile([0.011, 0.009, 0.002], n).astype(F32)); a = hc.attributes.new("Col", "FLOAT_COLOR", "CURVE"); c = np.ones((n, 4)); c[:, :3] = np.array([0.16, 0.3, 0.045]) * r.uniform(0.6, 1.4, (n, 1)) + r.uniform(0, 0.05, (n, 1)) * np.array([1, 0.6, 0]); a.data.foreach_set("color", c.astype(F32).ravel()); hc.materials.append(material("hair")); bpy.context.scene.collection.objects.link(bpy.data.objects.new("h", hc))
def office():
    """the ticket office: a brick and board kiosk older than the club, tin roof, one great brass coin, a clerk who has seen it all"""
    yard(); x0, x1, y0, y1 = -1.1, 0.5, -1.15, 1.0; bricks(x0, x1, y0, y1, 0.02, 0.5); box(-0.3, -0.07, 0.53, x1 - x0 + 0.14, y1 - y0 + 0.14, 0.05, "brick", "#b9ab90")
    dark = box(-0.35, -0.07, 1.0, x1 - x0 - 0.35, y1 - y0 - 0.3, 0.9, "plain", "#2a1a10", bev=0); win = (0.35, 1.8, 0.72, 1.22)
    boards((x1, y0), (x1, y1), 0.55, 1.5, 9, YEL, (1, 0), [win]); boards((x1, y1), (x0, y1), 0.55, 1.5, 9, YEL, (0, 1), [(0.45, 1.15, 0.5, 1.3)]); [box(x, y, 1.03, 0.09, 0.09, 1.0, "leather", CREAM) for x in (x0, x1 + 0.02) for y in (y0, y1 + 0.02)]
    # the hatch: lit inside, a bar across, the clerk behind it
    glow_pane(x1 - 0.3, -0.07, 1.0, 0.02, 1.6, 0.55); cy = -0.07; [box(x1 + 0.045, cy + d, 0.97, 0.05, 0.06, 0.56, "leather", CREAM) for d in (-0.75, 0.75)]; box(x1 + 0.045, cy, 1.26, 0.06, 1.62, 0.07, "leather", CREAM); box(x1 + 0.16, cy, 0.69, 0.4, 1.66, 0.055, "leather", "#8a5a30"); [pole((x1 + 0.03, cy + d, 0.71), (x1 + 0.03, cy + d, 1.24), 0.011, "metal", "#3a3f46", 6) for d in (-0.55, -0.37, 0.37, 0.55)]
    H = Frame((x1 - 0.06, cy, 0.98), np.eye(3, dtype=F32)); skin(egg(H, 0, 0, 0, 0.13, 0.13, 0.15).melt(ball(H(0.14, 0, -0.02), 0.04), 0.03), "skin", "#e2a07c", 0.009); skin(egg(H, 0, 0, 0.09, 0.15, 0.15, 0.08).cut(half(H, 0, 0, 0.05), 0.01).melt(egg(H, 0.13, 0, 0.06, 0.08, 0.1, 0.02), 0.02), "felt", "#3a4a3c", 0.009); skin(egg(H, 0.12, 0, -0.07, 0.04, 0.09, 0.03), "hair", "#d8d4cc", 0.009); skin(egg(H, -0.04, 0, -0.26, 0.15, 0.2, 0.16), "wool", "#4a5a78", 0.012); [skin(ball(H(0.12, m * 0.05, 0.03), 0.018), "eye", "#120f0d", 0.006) for m in (1, -1)]
    # a door round the side, boot-scraped
    dx = -0.24; box(dx, y1 + 0.02, 0.9, 0.62, 0.05, 0.76, "leather", "#3f6a5c"); [box(dx + i * 0.15, y1 + 0.05, 0.9, 0.135, 0.02, 0.74, "leather", "#4b7a69") for i in (-1.5, -0.5, 0.5, 1.5)]; skin(ball((dx + 0.22, y1 + 0.09, 0.86), 0.03), "brass", "#e3a93a", 0.007); box(dx, y1 + 0.2, 0.2, 0.66, 0.34, 0.1, "brick", "#a89c88"); box(dx, y1 + 0.3, 0.1, 0.72, 0.4, 0.1, "brick", "#9a8e7a"); box(-0.85, y1 + 0.045, 1.05, 0.28, 0.01, 0.38, "cloth", CREAM, ry=0.05); box(-0.85, y1 + 0.055, 1.12, 0.22, 0.01, 0.1, "cloth", "#b3261e", ry=0.05)
    # the tin roof: ribs, rust, a patch, and it sags
    def rf(side):
        def f(u, v): y = y0 - 0.2 + (y1 - y0 + 0.4) * u; x = -0.3 + side * 1.06 * v; return (x, y, 2.02 - 0.52 * v - 0.05 * math.sin(u * 3.14) * (1 - v * 0.5) + 0.02 * math.sin(u * 2.4 / 0.1 * 6.283))
        def c(u, v): n = float(noise(np.array([[u * 3 + side, v * 2, side]], F32), 2.3, 4)[0]); r_ = np.clip((n - 0.1) * 2.4 + v * 0.35, 0, 1); b = hexa("#7f8f94") if int(u * 5) != 2 or side < 0 else hexa("#9fb0a8"); return b * (1 - r_) + hexa("#8a4a22") * r_
        return sheet(f, 240, 14, "metal_old", c)
    rf(1); rf(-1); pole((-0.3, y0 - 0.22, 2.03), (-0.3, y1 + 0.22, 2.03), 0.045, "metal", "#6d7a80"); [sheet(lambda u, v, y=y: (-0.3 + (u - 0.5) * 1.6 * (1 - v), y, 1.5 + 0.45 * v), 2, 8, "leather", lambda u, v: hexa(YEL)) for y in (y0 - 0.02, y1 + 0.02)]; [box(-0.3 + m * 0.5, y1 + 0.2, 1.77, 1.16, 0.035, 0.1, "leather", CREAM, ry=m * 0.455) for m in (1, -1)]
    box(-0.75, -0.75, 2.05, 0.3, 0.3, 0.7, "brick", BRK[0]); box(-0.75, -0.75, 2.42, 0.38, 0.38, 0.07, "brick", "#b9ab90"); pole((-0.75, -0.75, 2.4), (-0.75, -0.75, 2.66), 0.075, "brick", "#a5502f", 12)
    # the awning: canvas, faded, held out on iron arms
    st = lambda u, v: (hexa("#c98a2a") if int(u * 11) % 2 == 0 else hexa(CREAM)) * (0.75 + 0.3 * v)
    sheet(lambda u, v: (x1 + 0.03 + 0.5 * v, y0 - 0.02 + (y1 - y0 + 0.04) * u, 1.46 - 0.15 * v - 0.03 * math.sin(v * 3.14) - 0.02 * math.sin(u * 22) * v), 88, 12, "cloth", st); sheet(lambda u, v: (x1 + 0.53 + 0.015 * math.sin(u * 30), y0 - 0.02 + (y1 - y0 + 0.04) * u, 1.31 - 0.14 * v * (0.72 + 0.28 * abs(math.sin(u * 11 * math.pi)))), 132, 4, "cloth", st); [pole((x1 + 0.03, y, 0.98), (x1 + 0.5, y, 1.31), 0.016, "metal", "#3a3f46", 6) for y in (y0 + 0.05, y1 - 0.05)]
    # the coin over the door, on an iron bracket
    F = Frame((-0.02, 0.62, 2.28), rot(rz=0.5)); skin(S(lambda P: (lambda q: (lambda r_: np.maximum(r_ - 0.46, np.abs(q[..., 0]) - 0.06 + 0.022 * ((r_ > 0.1) & (r_ < 0.36))))(np.hypot(q[..., 1], q[..., 2])))(F.inv(P)), F.o - 0.52, F.o + 0.52), "brass", "#dba136", 0.012); skin(ball(F(0.03, 0, 0), 0.2).keep(block(F, 0.03, 0, 0, 0.07, 0.3, 0.3, 0.01), 0.02), "brass", "#efbf55", 0.01); pole((-0.02, 0.62, 1.6), (-0.02, 0.62, 1.85), 0.03, "metal", "#3a3f46", 8)
    # takings: sacks, a crate, coins where somebody dropped them
    for x, y, r_, t in ((0.78, 1.25, 0.24, 0.1), (1.12, 1.3, 0.2, -0.3), (0.72, 0.8, 0.2, 0.2)): B = Frame((x, y, r_ * 0.95), rot(ry=t)); skin(egg(B, 0, 0, 0, r_, r_, r_ * 0.95).melt(limb(B(0, 0, r_ * 0.8), B(0, 0, r_ * 1.35), 0.06, 0.09), 0.05).rough(lambda P: 0.01 * noise(P, 8), 0.02), "cloth", "#b79a6a", 0.012); skin(ring(B, 0, 0, r_ * 1.02, 0.065, 0.014), "leather", "#6b4526", 0.008)
    rr = np.random.default_rng(3)
    for i in range(85): a = rr.uniform(0, 6.28); d = 0.5 * rr.uniform(0, 1) ** 0.8; coin(1.05 + math.cos(a) * d * 0.8, 0.62 + 0.0 + math.sin(a) * d, 0.055 + max(0, 0.34 - d * 0.75) * rr.uniform(0.6, 1), 0.1, rr.normal(0, 0.35), rr.normal(0, 0.35))
    for i in range(7): coin(x1 + 0.16 + rr.uniform(-0.08, 0.1), -0.55 + rr.uniform(-0.12, 0.12), 0.725 + i * 0.016, 0.055, h=0.012)
    man(1.28, -0.35, math.pi + 0.15, "#3d4f3a", "#4a3a2c", tall=0.92, walk=0.03); man(1.3, -0.95, math.pi - 0.5, "#6a3340", "#23324a", "#b3261e", 0.84, 0.06, "#8a5638")
PLACES = dict(office=office)
def old_metal():   # paint and rust are not mirrors
    m = material("metal").copy(); m.name = "metal_old"; b = m.node_tree.nodes["Principled BSDF"].inputs; b["Metallic"].default_value = 0.25; b["Roughness"].default_value = 0.62
if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "office"; N_ = int(sys.argv[3]) if len(sys.argv) > 3 else 24; reset(); clay.MAT["metal_old"] = clay.MAT["metal"]; old_metal(); PLACES[name](); from win_light import light; light(); s = bpy.context.scene
    bpy.data.objects["sun"].rotation_euler = Vector((0.62, -0.68, 0.74)).to_track_quat("Z", "Y").to_euler(); s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.7; s.view_settings.exposure = 0.55; l = bpy.data.lights.new("in", "POINT"); l.energy = 9; l.color = (1, 0.72, 0.35); l.shadow_soft_size = 0.1; o = bpy.data.objects.new("in", l); o.location = (0.42, 0.45, 1.12); s.collection.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=12); bpy.context.object.is_shadow_catcher = True; SS = 2; W, H = 460, 460; camera(W * SS, H * SS, W / 72, (0, 0, 0.9)); snap(f"{out}/{name}.png", N_); print("drawn")
