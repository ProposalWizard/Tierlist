"""The plants of the clean garden: smooth, glossy and toy-like. python clean_plants.py <folder for the .webp> <name> [size]"""
import sys, os, math, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from PIL import Image; from scipy.ndimage import gaussian_filter
M = {}
def mat(c, ro=0.34, coat=0.35, ss=0.12):
    k = (c, ro)
    if k not in M:
        m = bpy.data.materials.new(c)
        if not m.node_tree: m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value = (*rgb(c), 1); b.inputs["Roughness"].default_value = ro; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.2; b.inputs["Subsurface Weight"].default_value = ss; b.inputs["Subsurface Scale"].default_value = 0.15; M[k] = m
    return M[k]
def egg(p, r, c, rx=0, ry=0, rz=0, pinch=0.0, **k):
    """A smooth pebble; pinch narrows one end like a petal."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=1, location=p, rotation=(rx, ry, rz)); o = bpy.context.object
    if pinch:
        for v in o.data.vertices: f = 1 - pinch * max(0.0, 0.5 - 0.5 * v.co.z) ** 1.5; v.co.x *= f; v.co.y *= f
    o.scale = r; o.data.materials.append(mat(c, **k)); bpy.ops.object.shade_smooth(); return o
def stalk(pts, r, c):
    cu = bpy.data.curves.new("s", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 8; s = cu.splines.new("NURBS"); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new("s", cu); cu.materials.append(mat(c)); bpy.context.collection.objects.link(o)
def leaf2(x, z, s, a, c): egg((x + math.sin(a) * s * 0.8, -0.05, z + math.cos(a) * s * 0.8), (0.30 * s, 0.09 * s, 0.62 * s), c, 0.25, a, 0, 0.45)
def tuft(x, s=1.0, seed=0):
    r = np.random.RandomState(seed)
    for i, a in enumerate((-0.9, -0.42, 0.05, 0.5, 0.95)): egg((x + a * 0.13 * s, 0.1 + 0.04 * (i % 2), 0.08 * s), (0.06 * s, 0.04, (0.2 + 0.07 * r.rand()) * s), ("#3fbb2e", "#5bd534")[i % 2], 0, a * 0.6, 0, -0.5)
def sunny():
    stalk([(0, 0, -0.1), (0.05, 0, 0.5), (-0.03, 0, 1.0), (0, 0, 1.5)], 0.075, "#35a82c"); leaf2(0.02, 0.18, 0.62, 1.1, "#3fbb2e"); leaf2(0, 0.3, 0.6, -1.05, "#35ab2c"); z = 1.62
    for ring, (n, L, c, y) in enumerate(((13, 0.44, "#f7a60c", 0.05), (13, 0.42, "#ffc91a", -0.04))):
        for i in range(n): a = (i + 0.5 * ring) / n * 2 * PI; egg((math.sin(a) * 0.45, y, z + math.cos(a) * 0.45), (0.125, 0.07, 0.24), c, 0, a, 0, 0.35)
    egg((0, -0.06, z), (0.32, 0.15, 0.32), "#6e3714", ro=0.5)
    for i in range(70): a, q = i * 2.39996, 0.28 * math.sqrt((i + 0.5) / 70); egg((math.cos(a) * q, -0.06 - 0.15 * math.sqrt(max(0, 1 - (q / 0.32) ** 2)), z + math.sin(a) * q), (0.021,) * 3, "#8d4d1d" if i % 3 else "#a9642a", ro=0.5)
    tuft(-0.3, 0.9, 1); tuft(0.32, 0.8, 2)
def shroom(x, y, s, c="#e5281e"):
    prof = [(0.0, 0.0), (0.2, 0.02), (0.22, 0.12), (0.17, 0.3), (0.16, 0.5), (0, 0.55)]; lathe(prof, "#fff0d2", "fruit", 40, None, (x, y, 0), s, sub=8)
    lathe([(0, 0.44), (0.34, 0.42), (0.47, 0.46), (0.5, 0.55), (0.44, 0.74), (0.27, 0.91), (0, 0.97)], c, "fruit", 64, None, (x, y, 0), s, sub=8)
    for a, e, q in ((-0.25, 0.6, 0.12), (0.55, 0.35, 0.09), (-0.95, 0.22, 0.08), (0.25, 1.05, 0.08), (1.15, 0.7, 0.06), (0.1, 0.12, 0.06)):
        d = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); p = np.array([x, y, 0.53 * s]) + d * np.array([0.485, 0.485, 0.43]) * s; o = egg(p, (q * s, q * s, 0.025 * s), "#fff8ea"); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(d / np.array([0.485, 0.485, 0.43])).to_track_quat("Z", "Y")
def toadstools(): shroom(0.08, 0.12, 1.55); shroom(-0.62, -0.1, 0.85); tuft(0.62, 1, 3); tuft(-0.18, 0.8, 5)
def daisy(x, h, s, c, m="#ffc21f"):
    stalk([(x, 0, -0.1), (x + 0.03, 0, h * 0.5), (x, 0, h)], 0.045 * s, "#35a82c"); leaf2(x, h * 0.15, 0.38 * s, 0.95 if x > 0 else -0.95, "#3fbb2e")
    for i in range(7): a = i / 7 * 2 * PI; egg((x + math.sin(a) * 0.2 * s, -0.02, h + math.cos(a) * 0.2 * s), (0.105 * s, 0.06 * s, 0.15 * s), c, 0, a, 0, 0.3)
    egg((x, -0.07, h), (0.11 * s, 0.08 * s, 0.11 * s), m)
def daisies(): daisy(-0.52, 0.78, 1.0, "#fffaf0"); daisy(0.06, 1.18, 1.2, "#ff6f91"); daisy(0.6, 0.66, 0.95, "#fffaf0"); tuft(-0.2, 0.9, 1); tuft(0.32, 0.8, 7)
def bush():
    for x, y, z, r, c in ((-0.5, 0.15, 0.3, 0.42, "#3cb832"), (0.52, 0.12, 0.28, 0.4, "#3cb832"), (0, 0.05, 0.5, 0.58, "#55d236")): egg((x, y, z), (r, r * 0.8, r), c, ro=0.45)
    for x, z in ((-0.2, 0.72), (0.27, 0.45), (-0.55, 0.36)): egg((x, -0.42, z), (0.075,) * 3, "#ff4f45")
if __name__ == "__main__":
    out, n = sys.argv[1:3]; px = int(sys.argv[3]) if len(sys.argv) > 3 else 400; stage(power=3.0, fill=1.05, sky="#bfe4ff", soft=0.35); globals()[{"sunflower": "sunny"}.get(n, n)](); build(); t = f"{out}/_{n}.png"; shoot(t, -1.25, 1.25, -0.12, 2.38, px, 32, 0.06); a = np.asarray(Image.open(t).convert("RGBA")).astype(float) / 255; os.remove(t); c, k = a[..., :3].copy(), a[..., 3]; w = (k > 0.5).astype(float)
    for s in (2, 6, 20): b = gaussian_filter(w, s) + 1e-6; g = np.stack([gaussian_filter(c[..., i] * w, s) / b for i in range(3)], -1); m = (w < 0.5) & (b > 1e-3); c[m] = g[m]; w[m] = 1
    Image.fromarray((np.dstack([np.clip(c, 0, 1), k]) * 255).round().astype("uint8")).save(f"{out}/{n}.webp", quality=90, alpha_quality=95, method=6, exact=True)
