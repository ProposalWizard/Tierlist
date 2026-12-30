"""What stands beside each stop of the world maps 3 to 8: built from the same toy shapes as the plants of those places,
then turned into one light file a world. python mapbits.py <art folder> <world 3..8> [name …]"""
import sys; _a = sys.argv[:]; sys.argv = [_a[0], _a[1], "x", "x"]; import plants_worlds as W; from plants_worlds import *; import body, fast_simplification as fs
from mathutils import Matrix; from scipy.spatial import cKDTree
def turn(prof, c, x=0, y=0, s=1.0, **k):
    """Turned on a wheel, made at once (the plants' own one waits until the end)."""
    n = 40; me = bpy.data.meshes.new("l"); q = [(max(r, 0.0), z) for r, z in prof]; f = []; v = []
    if len(q) > 2: # rounded between the points
        a = np.array([q[0], *q, q[-1]], float); q = []
        for i in range(1, len(a) - 2):
            for u in (0, 0.34, 0.67): m = a[i:i + 2]; q.append(tuple(np.maximum(0.5 * (2 * a[i] + (a[i + 1] - a[i - 1]) * u + (2 * a[i - 1] - 5 * a[i] + 4 * a[i + 1] - a[i + 2]) * u * u + (3 * a[i] - a[i - 1] - 3 * a[i + 1] + a[i + 2]) * u ** 3), [0, -9])))
        q.append(tuple(a[-1]))
    for r, z in q: v += [(math.sin(t) * r, -math.cos(t) * r, z) for t in np.arange(n) / n * 2 * PI]
    for j in range(len(q) - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    me.from_pydata(v, [], f); [setattr(p, "use_smooth", True) for p in me.polygons]; me.materials.append(mat(c, **k)); o = bpy.data.objects.new("l", me); o.location = (x, y, 0); o.scale = (s, s, s); bpy.context.collection.objects.link(o)
W.turn = turn
B = {}
def b(f): B[f.__name__] = f; return f
def at(f, x=0.0, y=0.0, s=1.0, z=0.0, r=0.0):
    """Builds something, then puts it where it belongs."""
    was = set(bpy.data.objects); f(); m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(r, 4, "Z") @ Matrix.Scale(s, 4)
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o not in was: o.matrix_world = m @ o.matrix_world
def P(n, x=0.0, y=0.0, s=1.0, z=0.0, r=0.0): at(W.D[n], x, y, s, z, r)
def dome(x, y, z, r, c, tip="#ffd04a", tall_=1.15): turn([(0, 0), (r * 0.94, 0), (r * 1.06, r * 0.3), (r * 0.8, r * 0.8 * tall_), (r * 0.22, r * 1.12 * tall_), (r * 0.06, r * 1.4 * tall_), (0, r * 1.45 * tall_)], c, x, y); lift(z); egg((x, y, z + r * 1.52 * tall_), (r * 0.13,) * 3, tip)
def lift(z): bpy.context.view_layer.update(); o = bpy.context.object or bpy.context.collection.objects[-1]; o = bpy.context.collection.objects[-1]; o.location.z += z
def tower(x, y, r, h, c, roof, tip="#ffd04a", kind="cone", z=0.0, band=None, win="#3a2a50"):
    disc((x, y, z + h / 2), r, h, c); disc((x, y, z + h), r * 1.16, 0.22, band or roof); 
    if kind == "cone": cone((x, y, z + h + r * 1.15), r * 1.25, 0.02, r * 2.3, roof); egg((x, y, z + h + r * 2.36), (r * 0.14,) * 3, tip)
    elif kind == "dome": dome(x, y, z + h + 0.08, r, roof, tip)
    elif kind == "flat": [cube((x + math.sin(a) * r * 1.0, y + math.cos(a) * r * 1.0, z + h + 0.22), (r * 0.2, r * 0.2, 0.16), band or roof) for a in np.arange(8) / 8 * 2 * PI]
    if win: egg((x, y - r * 0.97, z + h * 0.68), (r * 0.24, 0.07, r * 0.42), win)
def gate(x, y, z, w, h, c, dark="#2a1a3a"): egg((x, y, z + h * 0.45), (w * 1.28, 0.16, h * 0.64), c); egg((x, y - 0.13, z + h * 0.42), (w, 0.1, h * 0.52), dark)
def banner(x, y, z, h, c, s=1): stalk([(x, y, z), (x, y, z + h * 0.5), (x, y, z + h)], 0.05, "#fff0d2"); cone((x + s * 0.42, y, z + h - 0.24), 0.26, 0.01, 0.85, c, s * PI / 2)
def slab(x, y, r, h, c, top=None): turn([(0, 0), (r * 1.02, 0), (r, h * 0.8), (r * 0.94, h), (0, h)], c, x, y); top and disc((x, y, h), r * 0.93, 0.1, top)
def tent(x, y, r, h, a, c, z=0.0):
    """Stripes of two colours, meeting at the top."""
    for i in range(12):
        t0, t1 = i / 12 * 2 * PI, (i + 1) / 12 * 2 * PI; prof = [(1.0, 0.0), (0.98, h * 0.42), (1.08, h * 0.44), (0.62, h * 0.66), (0.28, h * 0.86), (0.03, h)]; V, F = [], []
        for q, zz in prof:
            for k in range(5): t = t0 + (t1 - t0) * k / 4; g = 1 + 0.04 * math.sin(k / 4 * PI); V.append((x + math.sin(t) * q * r * g, y - math.cos(t) * q * r * g, z + zz))
        for j in range(5):
            for k in range(4): F.append((j * 5 + k, j * 5 + k + 1, j * 5 + k + 6, j * 5 + k + 5))
        me = bpy.data.meshes.new("t"); me.from_pydata(V, [], F); me.materials.append(mat(a if i % 2 else c)); o = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(o); [setattr(p, "use_smooth", True) for p in me.polygons]
def wheel(z, R, c, c2, n=8, cup=None, y=0.0): ringt((0, y - 0.2, z), R, 0.09, c); ringt((0, y + 0.2, z), R, 0.09, c); disc((0, y, z), R * 0.14, 0.62, c2, PI / 2); [(stalk([(0, y + q, z), (math.sin(a) * R * 0.5, y + q, z + math.cos(a) * R * 0.5), (math.sin(a) * R, y + q, z + math.cos(a) * R)], 0.05, c2)) for a in np.arange(n) / n * 2 * PI for q in (-0.2, 0.2)]; cup and [cup(math.sin(a) * R, y, z + math.cos(a) * R, i) for i, a in enumerate(np.arange(n) / n * 2 * PI)]
PALE, SAND, SEA = "#fff6e4", "#f0c070", "#28b8d8"
# ── 3 the Sunny Isles ──
@b
def m3_0(): P("palm", -0.7, 0.4, 2.0); P("shells", 1.1, -0.3, 0.9); stalk([(1.0, 0.3, 0), (1.15, 0.3, 1.2), (1.3, 0.3, 2.3)], 0.06, PALE); [cone((1.3, 0.3, 2.35 + 0.02 * i), 1.15 - 0.36 * i, 0.02, 0.5 + 0.12 * i, c, 0.12) for i, c in enumerate(("#f0483a", "#fff6e4", "#f0483a"))]
@b
def m3_1(): [disc((0, -0.8 + i * 0.4, 0.22), 0.21, 3.4, ("#c8843a", "#e0a050")[i % 2], 0, PI / 2) for i in range(5)]; stalk([(0, 0, 0.2), (0, 0, 2.0), (0, 0, 3.7)], 0.09, "#a8682a"); [egg((0.12, 0.05, 2.35), (1.05, 0.2, 1.05), "#fff6e4"), egg((0.12, -0.1, 2.35), (0.42, 0.1, 0.42), "#f0683a")]; banner(0, 0, 3.4, 0.7, "#f0483a"); P("palm", -1.9, 0.5, 1.1)
@b
def m3_2():
    for i in range(9): t = i / 8 * PI; rock(-math.cos(t) * 1.6, math.sin(t) * 2.3 + 0.2, 0.62 + 0.12 * (i % 3), ("#2c78c0", "#3a90d8")[i % 2], 0.1 * (i % 2))
    egg((0, 0.35, 1.1), (1.4, 0.1, 1.5), "#0c3a78"); P("coral", -1.5, -0.6, 1.0); P("coral", 1.7, -0.5, 0.75); P("tubes", 0.45, -0.1, 0.7)
@b
def m3_3(): [disc((x, y, h / 2), r, h, c) for x, y, r, h, c in ((-0.8, 0.2, 1.1, 1.5, "#e8b058"), (0.9, 0.3, 0.9, 2.3, "#f0c070"), (0.2, -0.5, 0.7, 0.8, "#d89a48"))]; [egg((x, y, h), (r * 1.02, r * 1.02, 0.18), "#58c83c") for x, y, r, h in ((-0.8, 0.2, 1.1, 1.5), (0.9, 0.3, 0.9, 2.3), (0.2, -0.5, 0.7, 0.8))]; stalk([(-0.9, 0.2, 1.5), (-0.9, 0.2, 2.6), (-0.9, 0.2, 3.7)], 0.06, PALE); [cone((-0.55 + i * 0.36, 0.2, 3.5 - i * 0.05), 0.3 - 0.05 * i, 0.25 - 0.05 * i, 0.36, ("#f0483a", "#fff6e4")[i % 2], PI / 2 + 0.12) for i in range(5)]; P("palm", 1.0, 0.3, 0.75, 2.3)
@b
def m3_4():
    turn([(0, 0), (0.62, 0.1), (1.0, 0.8), (1.12, 1.9), (0.95, 1.95), (0, 1.7)], "#b0683a"); o = bpy.context.collection.objects[-1]; o.scale.y = 0.62; o.rotation_euler = (0, 0.42, 0); [ringt((0.32 + 0.22 * k, 0, 0.55 + 0.45 * k), 0.92 + 0.08 * k, 0.05, "#7c4424", 0, 0.42) for k in range(3)]
    stalk([(0.35, 0, 0.9), (1.0, 0, 2.4), (1.6, 0, 3.8)], 0.09, "#8a5228"); egg((0.75, -0.1, 2.7), (0.75, 0.14, 0.8), PALE, 0, 0.42); banner(1.6, 0, 3.6, 0.7, "#2a3050"); P("weed", -1.4, -0.4, 0.8); P("clam", 1.5, -0.7, 0.8); rock(-1.0, 0.1, 0.4, "#e8b058", 0.3)
@b
def m3_5(): cube((1.2, 0.5, 1.0), (0.85, 0.8, 1.0), PALE); [cube((1.2 + s * 0.5, 0.5, 2.35), (0.75, 1.0, 0.09), "#f0683a", s * 0.72) for s in (-1, 1)]; egg((1.25, -0.33, 0.7), (0.3, 0.07, 0.6), "#7c4424"); egg((1.2, -0.32, 1.75), (0.2, 0.06, 0.2), "#2a88c0"); [disc((-0.75, 0.5, 1.6), 0.09, 1.6, "#8a5228", PI / 2)]
@b
def m3_5_spin(): wheel(0, 1.35, "#c8843a", "#8a5228", 8, lambda x, y, z, i: cube((x, y, z), (0.2, 0.3, 0.12), "#e0a050", math.atan2(x, z)))
@b
def m3_6(): slab(0, 0, 1.7, 0.5, "#c8a070"); [cone((0, 0, 0.9 + i * 0.7), 0.98 - 0.11 * i, 0.87 - 0.11 * i, 0.72, ("#f0483a", "#fff6e4")[i % 2]) for i in range(5)]; disc((0, 0, 4.1), 0.72, 0.16, "#2a3050"); lightup(disc((0, 0, 4.45), 0.36, 0.6, "#ffe06a"), "#ffe06a"); dome(0, 0, 4.75, 0.48, "#f0483a"); egg((0, -0.95, 0.95), (0.26, 0.1, 0.5), "#7c4424"); [egg((0, -0.78 + 0.1 * k, 2.2 + 1.2 * k), (0.15, 0.08, 0.22), "#2a3050") for k in range(2)]
@b
def m3_7():
    slab(0, 0, 3.0, 0.9, SAND, "#58c83c"); at(lambda: (cube((0, 0, 1.0), (1.7, 1.2, 1.2), PALE), gate(0, -1.25, 0, 0.55, 1.5, "#ff9a3a")), z=0.9)
    for x, y, r, h in ((-1.75, -0.9, 0.55, 2.7), (1.75, -0.9, 0.55, 2.7), (-1.5, 1.0, 0.55, 3.6), (1.5, 1.0, 0.55, 3.6)): tower(x, y, r, h, PALE, "#ff8a2a", kind="dome", z=0.9, band="#28b8d8", win="#2a88c0")
    tower(0, 0.2, 0.85, 4.4, PALE, "#ff8a2a", kind="dome", z=0.9, band="#28b8d8", win="#2a88c0"); [banner(x, -0.9, 4.6, 0.95, "#28b8d8", 1) for x in (-1.75, 1.75)]; P("palm", -2.5, -0.9, 0.7, 0.8); P("palm", 2.55, -0.6, 0.62, 0.8)
# ── 4 the Snow Peaks ──
SN, ICE, DEEP = "#f4faff", "#9adcff", "#3a7ad0"
@b
def m4_0(): P("pine", -1.0, 0.4, 1.7); P("pine", 1.2, 0.6, 1.25); P("snowman", 0.35, -0.6, 1.0); egg((0, 0, 0), (2.1, 1.5, 0.25), SN)
@b
def m4_1(): disc((0, 0, 0.12), 2.0, 0.24, ICE); ringt((0, 0, 0.14), 2.0, 0.24, SN, 0); [egg((x, y, 0.27), (0.5, 0.05, 0.02), SN, 0, 0, a) for x, y, a in ((-0.6, -0.5, 0.4), (0.4, 0.2, -0.5), (0.1, -0.9, 0.1))]; [disc((x, y, 0.55), 0.09, 1.1, "#f05048") for x, y in ((-1.7, 0.9), (1.7, 0.9), (0, 1.75))]; [egg((x, y, 1.15), (0.17,) * 3, SN) for x, y in ((-1.7, 0.9), (1.7, 0.9), (0, 1.75))]; P("pine", 0.9, 1.4, 1.0); [egg((-0.55, -0.1, 0.72), (0.34, 0.3, 0.5), "#2a3a68"), egg((-0.55, -0.24, 0.66), (0.25, 0.22, 0.38), SN), cone((-0.55, -0.46, 0.98), 0.09, 0.01, 0.22, "#ff9a2a"), egg((-0.55, -0.1, 1.2), (0.26, 0.05, 0.05), "#f05048")]
@b
def m4_2():
    for i in range(9): t = i / 8 * PI; rock(-math.cos(t) * 1.55, math.sin(t) * 2.4 + 0.2, 0.6 + 0.1 * (i % 3), ("#5ab4ec", "#7ccaf8")[i % 2], 0.1 * (i % 2)); 
    egg((0, 0.35, 1.1), (1.35, 0.1, 1.5), "#1c4a9c"); [cone((x, -0.25, 2.15 - h / 2), 0.02, 0.17, h, "#d4f2ff") for x, h in ((-0.75, 0.9), (-0.25, 1.3), (0.25, 0.8), (0.75, 1.1))]; [egg((x, 0, z), (0.7, 0.5, 0.2), SN) for x, z in ((-1.0, 2.65), (0.2, 3.1), (1.1, 2.6))]
@b
def m4_3(): [(cube((s * 1.6, 0.2, 1.7), (0.13, 0.13, 1.7), "#c85a48"), cube((s * 1.6, 0.2, 3.35), (0.5, 0.2, 0.12), "#8a3a38"), egg((s * 1.6, 0.2, 0.1), (0.6, 0.5, 0.22), SN)) for s in (-1, 1)]; stalk([(-2.4, 0.2, 3.5), (0, 0.2, 3.1), (2.4, 0.2, 3.5)], 0.045, "#3a4468"); P("pine", 0.5, 0.9, 0.8)
@b
def m4_3_car(): stalk([(0, 0, 0), (0, 0, -0.4), (0, 0, -0.8)], 0.05, "#3a4468"); cube((0, 0, -1.3), (0.62, 0.42, 0.5), "#f05048", b=0.16); [cube((x, -0.42, -1.16), (0.22, 0.04, 0.2), "#bfeaff") for x in (-0.3, 0.3)]; cube((0, 0, -0.78), (0.68, 0.48, 0.07), SN)
@b
def m4_4(): cone((0.2, 0, 0.6), 2.0, 1.1, 1.2, SN); egg((-0.1, 0, 2.3), (1.3, 1.25, 1.3), "#e4f4ff", ro=0.6); egg((0.5, -0.5, 2.7), (0.75, 0.7, 0.75), SN, ro=0.6); [stalk([(-0.7, -0.9, 1.9), (-1.2, -1.1, 2.1), (-1.6, -1.1, 2.6)], 0.05, "#7a5238")]; P("pine", 1.8, 0.5, 0.75)
@b
def m4_5(): cluster_(((0, 0, 2.6, 0.0), (-0.9, 0.2, 1.7, -0.45), (0.95, 0.1, 1.9, 0.4), (-0.4, -0.5, 1.1, -0.2), (0.6, -0.6, 1.0, 0.35)), ("#58c0ff", "#a48aff", "#7ad8ff")); egg((0, 0, 0), (1.9, 1.3, 0.3), SN)
def cluster_(l, cs): [gem(x, 0, s, a, cs[i % len(cs)], y) for i, (x, y, s, a) in enumerate(l)]
@b
def m4_6(): cube((0, 0.2, 0.75), (1.25, 0.9, 0.75), "#b8683c"); [cube((s * 0.68, 0.2, 1.95), (1.0, 1.15, 0.13), SN, s * 0.7) for s in (-1, 1)]; [cube((0, -0.72, z), (1.27, 0.05, 0.04), "#8a4628") for z in (0.4, 0.8, 1.2)]; egg((0.1, -0.74, 0.62), (0.32, 0.07, 0.6), "#6a3420"); lightup(cube((-0.75, -0.75, 0.9), (0.22, 0.05, 0.22), "#ffd860"), "#ffd860"); cube((0.7, 0.5, 2.5), (0.2, 0.2, 0.5), "#8a90a8"); [egg((0.7 + 0.2 * i, 0.5, 3.15 + 0.4 * i), (0.22 + 0.1 * i,) * 3, SN) for i in range(3)]; P("pine", -1.8, 0.5, 1.2); P("holly", 1.6, -0.5, 0.7)
@b
def m4_7():
    slab(0, 0, 3.0, 0.9, "#c4e6ff", SN); at(lambda: (cube((0, 0, 1.0), (1.7, 1.2, 1.2), ICE), gate(0, -1.25, 0, 0.55, 1.5, SN, "#1c4a9c")), z=0.9)
    for x, y, r, h in ((-1.75, -0.9, 0.55, 2.6), (1.75, -0.9, 0.55, 2.6), (-1.4, 1.0, 0.5, 3.8), (1.4, 1.0, 0.5, 3.8)): tower(x, y, r, h, "#b4e4ff", DEEP, tip=SN, z=0.9, band=SN, win="#1c4a9c")
    tower(0, 0.2, 0.8, 4.4, "#cdeeff", DEEP, tip="#ffd04a", z=0.9, band=SN, win="#1c4a9c"); [gem(x, 0.9, 1.3, a, "#7ad8ff", -1.6) for x, a in ((-2.4, -0.3), (2.4, 0.3))]
# ── 5 the Night Carnival ──
RED, CRM, NVY, GLD = "#e83a58", "#fff2dc", "#2c3a9c", "#ffc83a"
@b
def m5_0(): P("lamppost", -0.2, 0, 1.5); P("balloons", 1.3, 0.1, 1.2); P("popcorn", -1.4, -0.2, 0.9)
@b
def m5_1(): [stalk([(s * 1.3, q, 0), (s * 0.65, q, 1.3), (0, q, 2.6)], 0.11, CRM) for s in (-1, 1) for q in (-0.5, 0.5)]; slab(0, 0, 1.5, 0.3, RED)
@b
def m5_1_spin(): wheel(0, 1.75, GLD, CRM, 8, lambda x, y, z, i: egg((x, y, z), (0.3, 0.3, 0.26), (RED, "#2ab8f0", "#58d63a", "#b45af0")[i % 4]))
@b
def m5_2(): tent(0, 0, 1.85, 3.6, RED, CRM); banner(0, 0, 3.4, 0.9, GLD); gate(0, -1.85, 0, 0.5, 1.3, GLD, "#4a1a50"); [lightup(egg((math.sin(a) * 1.95, -math.cos(a) * 1.95, 1.58), (0.11,) * 3, "#ffe06a"), "#ffe06a") for a in np.arange(12) / 12 * 2 * PI]
@b
def m5_3(): disc((0, 0, 0.12), 1.8, 0.24, NVY); turn([(0, 0.2), (1.1, 0.2), (1.2, 0.42), (1.05, 0.62), (0, 0.62)], "#2a2444"); at(lambda: (egg((0, 0, 0.95), (1.05, 0.72, 0.5), "#2ab8f0", coat=1), egg((-0.1, 0, 1.25), (0.5, 0.5, 0.4), "#1a2050"), egg((0.8, 0, 0.95), (0.35, 0.5, 0.25), GLD), stalk([(-0.8, 0, 1.1), (-0.85, 0, 2.0), (-0.8, 0, 3.0)], 0.04, CRM), star3(-0.8, 0, 3.1, 0.4, GLD))); [lightup(egg((math.sin(a) * 1.75, -math.cos(a) * 1.75, 0.3), (0.12,) * 3, c), c) for a, c in zip(np.arange(10) / 10 * 2 * PI, ["#ffe06a", "#ff6a8a"] * 5)]
@b
def m5_4(): cube((0, 0.3, 1.2), (1.6, 0.5, 1.2), "#7a3ac0"); [disc((x, -0.22, 1.1), 0.42, 0.12, c, PI / 2) for x, c in ((-1.0, "#8ae0ff"), (1.0, "#8ae0ff"))]; gate(0, -0.22, 0, 0.45, 1.4, GLD, "#2a1050"); star3(0, -0.2, 2.9, 0.75, GLD); [lightup(egg((-1.5 + i * 0.5, -0.25, 2.35), (0.11,) * 3, "#ffe06a"), "#ffe06a") for i in range(7)]; [cone((s * 1.4, 0.3, 2.9), 0.4, 0.02, 1.0, RED) for s in (-1, 1)]
@b
def m5_5(): [disc((s * 0.0 + 0.0, s * 0.62, 0.75), 0.75, 0.2, RED, PI / 2) for s in (-1, 1)]; [disc((0, s * 0.72, 0.75), 0.24, 0.12, GLD, PI / 2) for s in (-1, 1)]; at(lambda: (cone((0, 0, 0.9), 0.62, 0.45, 2.3, NVY), ringt((0, 0, 2.05), 0.47, 0.13, GLD, 0), ringt((0, 0, 0.3), 0.6, 0.1, GLD, 0), egg((0, 0, -0.25), (0.62, 0.62, 0.45), NVY), egg((0, 0, 2.05), (0.4, 0.4, 0.05), "#14102a"))); o = [q for q in bpy.context.collection.objects][-5:]; m = Matrix.Translation((-0.2, 0, 0.9)) @ Matrix.Rotation(0.85, 4, "Y"); [setattr(q, "matrix_world", m @ q.matrix_world) for q in o]; [egg((-1.3 + 0.55 * i, -0.9, 0.27 + (0.4 if i == 3 else 0)), (0.27,) * 3, "#2a2444") for i in range(3)]; P("startop", 1.6, -0.5, 0.7)
@b
def m5_6():
    p = [(-2.2, 0.3, 0.4), (-1.3, 0.3, 2.6), (-0.4, 0.2, 0.8), (0.5, 0.1, 0.5), (1.3, 0, 1.7), (0.5, -0.1, 3.0), (-0.3, -0.2, 1.8), (0.5, -0.3, 0.5), (1.5, -0.3, 0.8), (2.3, -0.3, 1.7)]
    for q in (-0.2, 0.2): stalk([(x, y + q, z) for x, y, z in p], 0.075, RED)
    [cube((x, 0.3 if x < 0 else -0.1, h / 2), (0.07, 0.07, h / 2), CRM) for x, h in ((-1.9, 1.2), (-1.35, 2.1), (-0.8, 1.4), (1.9, 1.1))]; at(lambda: (cube((0, 0, 0), (0.42, 0.3, 0.2), GLD, b=0.1), egg((0.3, 0, 0.2), (0.2, 0.28, 0.2), "#2ab8f0")), -1.2, 0.3, 1.0, 2.35)
@b
def m5_7():
    slab(0, 0, 3.0, 0.9, "#3c2c84", "#5a44b4"); at(lambda: (cube((0, 0, 1.0), (1.7, 1.2, 1.2), "#3448b4"), gate(0, -1.25, 0, 0.55, 1.5, GLD, "#1a1040")), z=0.9)
    for x, y, r, h in ((-1.75, -0.9, 0.55, 2.5), (1.75, -0.9, 0.55, 2.5), (-1.45, 1.0, 0.55, 3.6), (1.45, 1.0, 0.55, 3.6)): tower(x, y, r, h, NVY, RED, z=0.9, band=GLD, win="#ffe06a", kind="none"); tent(x, y, r * 1.25, 1.7, RED, CRM, 0.9 + h)
    tower(0, 0.2, 0.85, 3.9, "#3448b4", RED, z=0.9, band=GLD, win="#ffe06a", kind="none"); tent(0, 0.2, 1.1, 2.3, GLD, RED, 4.8); star3(0, 0.2, 7.3, 0.4, GLD); [banner(x, -0.9, 5.0, 0.8, "#2ab8f0") for x in (-1.75, 1.75)]
# ── 6 the Steam Works ──
COP, BRS, IRN, TEA = "#d8743c", "#ffc24a", "#5a4660", "#2ab8a8"
@b
def m6_0(): turn([(0, 0), (1.1, 0), (1.2, 0.3), (1.15, 1.7), (0.7, 2.3), (0, 2.45)], COP); [ringt((0, 0, z), 1.18, 0.07, BRS, 0) for z in (0.4, 1.6)]; stalk([(0.6, 0, 2.0), (0.7, 0, 2.8), (0.7, 0, 3.4)], 0.2, IRN); turn([(0.2, 0), (0.42, 0.25), (0.42, 0.4), (0, 0.4)], IRN, 0.7, 0); lift(3.4); disc((0, -1.18, 1.0), 0.4, 0.12, CRM, PI / 2); ringt((0, -1.24, 1.0), 0.4, 0.07, BRS); cube((0.08, -1.27, 1.1), (0.03, 0.02, 0.2), RED, 0.6); P("cogs", -1.7, -0.3, 0.9); P("valve", 1.75, -0.2, 0.9)
@b
def m6_1(): cube((0, 0, 0.75), (2.0, 0.55, 0.14), IRN, b=0.1); [disc((x, 0, 0.75), 0.26, 1.2, BRS, PI / 2) for x in (-1.7, -0.6, 0.6, 1.7)]; [cube((x, 0, 0.3), (0.12, 0.45, 0.3), COP) for x in (-1.3, 1.3)]; [(cube((x, 0, 1.32), (0.4, 0.38, 0.4), c, 0.03), cube((x, -0.39, 1.32), (0.42, 0.03, 0.07), "#7a4a28")) for x, c in ((-1.2, "#e8a050"), (0.0, "#f0b060"), (1.2, "#e8a050"))]; cube((0, 0.7, 1.5), (0.14, 0.14, 1.5), COP); cube((0, 0.35, 3.0), (0.6, 0.5, 0.16), COP); cone((0, 0, 2.7), 0.3, 0.18, 0.5, BRS)
@b
def m6_2():
    for k, (c, p) in enumerate((("#d8743c", [(-1.6, 0, 0), (-1.6, 0, 2.4), (-0.2, 0, 2.6), (0.2, 0, 1.4), (1.6, 0, 1.4), (1.6, 0, 3.0)]), (TEA, [(-0.7, -0.5, 0), (-0.7, -0.5, 1.5), (0.8, -0.5, 1.7), (0.9, -0.5, 0)]), (BRS, [(-2.0, 0.5, 1.2), (0, 0.5, 1.0), (0.6, 0.5, 3.2), (0.6, 0.5, 3.6)]))): stalk(p, 0.3 - 0.05 * k, c); 
    [ringt((x, y, z), 0.3, 0.11, IRN, 0) for x, y, z in ((-1.6, 0, 0.7), (1.6, 0, 2.9), (0.6, 0.5, 3.5), (-0.7, -0.5, 0.5))]; P("gauge", 0.3, -1.0, 0.8)
@b
def m6_3(): cube((0, 0, 1.6), (0.8, 0.8, 1.6), "#a8503c"); [cube((0, 0, z), (0.9, 0.9, 0.1), BRS) for z in (0.1, 1.9, 3.25)]; disc((0, -0.82, 2.6), 0.6, 0.12, CRM, PI / 2); ringt((0, -0.88, 2.6), 0.6, 0.08, BRS); cube((0.0, -0.92, 2.78), (0.04, 0.03, 0.2), IRN); cube((0.14, -0.92, 2.6), (0.18, 0.03, 0.04), IRN); cone((0, 0, 3.95), 1.05, 0.03, 1.3, TEA); egg((0, 0, 4.65), (0.14,) * 3, BRS); egg((0, -0.8, 0.6), (0.34, 0.07, 0.6), IRN); P("cogs", 1.45, -0.3, 0.9)
@b
def m6_4(): slab(0, 0, 1.6, 0.35, IRN); cube((0, 0, 0.75), (0.75, 0.6, 0.4), "#8a90a8"); [cube((s * 1.3, 0, 1.9), (0.17, 0.3, 1.6), COP) for s in (-1, 1)]; cube((0, 0, 3.5), (1.6, 0.42, 0.24), COP)
@b
def m6_4_drop(): disc((0, 0, 1.0), 0.2, 1.5, BRS); cube((0, 0, 0.1), (0.72, 0.55, 0.45), IRN, b=0.1); [cube((0, 0, z), (0.76, 0.59, 0.06), BRS) for z in (-0.1, 0.35)]
@b
def m6_5(): disc((0, 0, 1.7), 0.95, 3.4, COP); egg((0, 0, 3.4), (0.95, 0.95, 0.6), COP); [ringt((0, 0, z), 0.97, 0.07, BRS, 0) for z in (0.3, 1.3, 2.3, 3.3)]; lightup(cube((0, -0.95, 0.75), (0.36, 0.08, 0.3), "#ff9a2a"), "#ff9a2a"); [lightup(egg((0, -0.95, 1.65 + 0.3 * i), (0.12, 0.08, 0.12), c), c) for i, c in enumerate(("#58e06a", "#ffd23a", "#ff5a3a"))]; stalk([(0.9, 0, 0.5), (1.6, 0, 0.6), (1.6, 0, 3.0), (1.6, 0, 3.9)], 0.17, TEA); P("barrel", -1.6, -0.3, 0.9)
@b
def m6_6(): [cube((s * 0.4, 0, 1.8), (0.08, 0.08, 1.8), BRS) for s in (-1, 1)]; [cube((0, 0, 0.5 + i * 0.7), (0.5, 0.05, 0.05), BRS, 0.7 * (-1) ** i) for i in range(5)]; cube((0.6, 0, 3.7), (1.9, 0.14, 0.13), COP, 0.0); cube((0, 0, 4.0), (0.4, 0.35, 0.35), TEA); stalk([(0, 0, 4.4), (1.2, 0, 4.1), (2.3, 0, 3.8)], 0.03, IRN); cube((-1.1, 0, 3.5), (0.4, 0.35, 0.4), IRN); slab(0, 0, 1.1, 0.3, IRN)
@b
def m6_6_swing(): stalk([(0, 0, 0), (0, 0, -0.7), (0, 0, -1.4)], 0.035, IRN); cube((0, 0, -1.8), (0.45, 0.42, 0.4), "#e8a050"); [cube((0, s * 0.43, -1.8), (0.47, 0.03, 0.07), "#7a4a28") for s in (-1, 1)]
@b
def m6_7():
    slab(0, 0, 3.0, 0.9, "#6a4a58", "#a4685a"); at(lambda: (cube((0, 0, 1.0), (1.8, 1.2, 1.1), "#b05a40"), gate(0, -1.25, 0, 0.55, 1.5, BRS, "#3a1c30")), z=0.9)
    turn([(0, 0), (1.2, 0), (1.35, 0.5), (1.3, 1.7), (0.8, 2.5), (0, 2.7)], COP, 0, 0.2); lift(2.9); [ringt((0, 0.2, z), 1.34, 0.08, BRS, 0) for z in (3.4, 4.5)]; disc((0, -1.12, 4.0), 0.5, 0.14, CRM, PI / 2); ringt((0, -1.2, 4.0), 0.5, 0.08, BRS); cube((0.1, -1.24, 4.12), (0.04, 0.03, 0.26), RED, 0.6)
    for x, y, r, h in ((-1.9, -0.8, 0.5, 2.5), (1.9, -0.8, 0.5, 2.5)): tower(x, y, r, h, "#a8503c", TEA, z=0.9, band=BRS, win="#ffb03a")
    for x, h in ((-1.8, 5.2), (1.8, 5.6), (-1.0, 6.0)): disc((x, 1.0, h / 2 + 0.5), 0.33, h, "#8a4236"); disc((x, 1.0, h + 0.45), 0.42, 0.3, BRS)
# ── 7 Cake Mountain ──
PNK, CHO, ICI, MNT = "#ff8ac0", "#7a4030", "#fff4ec", "#7ae0c0"
def drip(x, y, z, r, c, n=14):
    disc((x, y, z), r * 1.03, 0.2, c); [egg((x + math.sin(a) * r, y - math.cos(a) * r, z - 0.12 - 0.16 * (i * 7 % 3)), (0.17 * r ** 0.5, 0.12, 0.26 + 0.07 * (i % 2)), c) for i, a in enumerate(np.arange(n) / n * 2 * PI)]
@b
def m7_0(): P("lollipop", -0.7, 0.2, 1.7); P("lollipop", 1.1, 0.5, 1.2); P("gumdrops", 0.5, -0.7, 1.0); P("cane", -1.9, -0.1, 0.9)
@b
def m7_1(): [cube((-1.7 + i * 0.68, 0, 0.9 + 0.55 * math.sin(i / 5 * PI)), (0.3, 0.75, 0.11), ("#f0b060", "#ffcf8a")[i % 2], -0.35 * math.cos(i / 5 * PI)) for i in range(6)]; [disc((s * 2.0, 0, 0.45), 0.55, 0.9, PNK) for s in (-1, 1)]; [drip(s * 2.0, 0, 0.92, 0.55, ICI, 9) for s in (-1, 1)]; P("cherries", 2.0, 0, 0.55, 0.95); P("cane", -2.0, 0, 0.7, 0.95)
@b
def m7_2(): egg((0, 0.2, 0.9), (1.9, 1.4, 1.7), CHO, ro=0.3, coat=1); egg((0, 0.2, 1.75), (1.35, 1.05, 0.95), ICI); gate(0, -1.15, 0, 0.5, 1.4, PNK, "#3a1a1c"); P("cherries", 0, 0.1, 0.8, 2.5); [egg((x, -0.75, z), (0.16, 0.05, 0.05), c, 0, a) for x, z, a, c in ((-0.6, 2.0, 0.5, PNK), (0.55, 2.1, -0.4, MNT), (-0.1, 2.35, 0.1, "#ffd23a"))]; P("macarons", 1.8, -0.7, 0.7)
@b
def m7_3(): [turn([(0, 0), (r, 0), (r * 1.08, 0.18), (r * 0.9, 0.24), (0, 0.16)], ICI, 0, 0) or lift(z) for r, z in ((1.7, 0.2), (1.15, 1.35), (0.65, 2.4))]; [disc((0, 0, z), r, 0.1, CHO, coat=1) for r, z in ((1.55, 0.42), (1.02, 1.57), (0.55, 2.62))]; [disc((0, 0, z), 0.24, 1.2, ICI) for z in (0.8, 1.9)]; [egg((math.sin(a) * r, -math.cos(a) * r, z), (0.13, 0.1, 0.55), CHO, coat=1) for r, z in ((1.12, 1.0), (0.62, 2.05)) for a in np.arange(8) / 8 * 2 * PI]; egg((0, 0, 2.95), (0.24, 0.24, 0.35), CHO)
@b
def m7_4(): [ringt((0.7 + x, y, 0.32 + i * 0.6), 0.62, 0.32, "#e8a858", 0) for i, (x, y) in enumerate(((0, 0), (0.1, 0.05), (-0.05, 0)))]; [ringt((0.7 + x, y, 0.45 + i * 0.6), 0.62, 0.27, c, 0) for i, (x, y, c) in enumerate(((0, 0, PNK), (0.1, 0.05, CHO), (-0.05, 0, MNT)))]; disc((-1.0, -0.4, 0.55), 0.52, 1.7, "#f0c080", PI / 2); disc((-1.0, -0.4, 0.55), 0.17, 2.7, "#e8608a", PI / 2); [egg((-1.0, -0.4 + s * 1.35, 0.55), (0.22, 0.26, 0.22), "#e8608a") for s in (-1, 1)]
@b
def m7_5(): [(ringt((0, 0, 0.3 + i * 0.46), 1.25 - i * 0.24, 0.36 - 0.03 * i, (ICI, "#ffe4ee")[i % 2], 0), egg((0, 0, 0.3 + i * 0.46), (1.2 - i * 0.24, 1.2 - i * 0.24, 0.3), ICI)) for i in range(5)]; cone((0, 0, 2.75), 0.4, 0.02, 0.8, ICI); P("wafer", 1.5, -0.2, 1.0); P("cherries", -1.5, -0.5, 0.8)
@b
def m7_6(): [(disc((0, 0, z + h / 2), r, h, c), drip(0, 0, z + h, r, d, n)) for z, h, r, c, d, n in ((0, 0.95, 1.6, "#ffcf8a", PNK, 16), (0.95, 0.85, 1.1, "#ffcf8a", ICI, 12))]; [at(lambda q=q: candle(0, 0, q, 0.15), x, y, 1.0, 1.95) for x, y, q in ((-0.5, 0.1, 0.8), (0.1, 0.25, 1.25), (0.55, -0.1, 0.7), (-0.05, -0.5, 0.55))]
@b
def m7_7():
    [(disc((0, 0, z + h / 2), r, h, c), drip(0, 0, z + h, r, d, n)) for z, h, r, c, d, n in ((0, 0.95, 3.0, "#ffcf8a", PNK, 26), (0.95, 0.8, 2.2, "#c8785a", ICI, 20))]; gate(0, -2.1, 0.95, 0.5, 1.2, GLD, "#5a2030")
    for x, y, r, h in ((-1.35, -0.75, 0.46, 1.7), (1.35, -0.75, 0.46, 1.7), (-1.05, 0.85, 0.46, 2.6), (1.05, 0.85, 0.46, 2.6)): tower(x, y, r, h, GLD, RED, z=1.75, band=ICI, kind="none", win="#8a3050"); tent(x, y, r * 1.2, 1.5, RED, ICI, 1.75 + h); 
    tower(0, 0.1, 0.75, 3.3, GLD, RED, z=1.75, band=ICI, kind="none", win="#8a3050"); tent(0, 0.1, 0.95, 2.0, RED, ICI, 5.05); P("cherries", 0, 0.1, 0.55, 6.9); [P("lollipop", x, -1.6, 0.8, 0.95) for x in (-2.35, 2.35)]
# ── 8 the Dragon's Back ──
DRK, PUR, FIR, BON = "#4a2a5c", "#7a4a98", "#ff7a2a", "#ffeac4"
@b
def m8_0(): [cone((-1.7 + i * 0.85, 0.15 * math.sin(i), h / 2), 0.5, 0.02, h, ("#ff7a2a", "#ffa83a")[i % 2], -0.12) for i, h in enumerate((1.1, 1.9, 2.8, 2.0, 1.2))]; [egg((-1.9 + i * 0.75, 0, 0.15), (0.65, 0.7, 0.4), ("#b8344a", "#a02c44")[i % 2]) for i in range(6)]
@b
def m8_1(): [stalk([(s * 0.3, y, 0.0), (s * 1.6, y, 0.8), (s * 1.5, y, 2.4), (s * 0.15, y, 3.1)], 0.16, BON) for s in (-1, 1) for y in (-0.7, 0.05, 0.8)]; stalk([(0, -1.1, 3.05), (0, 0, 3.2), (0, 1.2, 3.05)], 0.2, BON); P("emberflowers", 1.9, -0.6, 0.7); rock(-1.9, 0.1, 0.4, DRK, -0.3)
@b
def m8_2(): slab(0, 0, 1.5, 0.3, DRK); cube((0, -0.2, 0.75), (0.45, 0.4, 0.5), "#5a5470"); cube((0, -0.2, 1.4), (0.95, 0.45, 0.2), "#7a7698", b=0.1); cone((1.2, -0.2, 1.42), 0.22, 0.02, 0.6, "#7a7698", PI / 2); at(lambda: (stalk([(0, 0, 0), (0, 0, 0.7), (0, 0, 1.4)], 0.09, "#a86a3a"), cube((0, 0, 1.45), (0.5, 0.26, 0.26), "#c4d0f0")), 0.3, -0.2, 1.0, 1.6); P("torch", -1.6, 0.2, 1.4); P("torch", 1.7, 0.4, 1.2)
@b
def m8_3():
    egg((0, 0.3, 1.5), (1.2, 1.1, 1.05), "#c03a50"); egg((0.0, -0.75, 1.05), (0.9, 0.95, 0.6), "#d04a58"); egg((0, -0.6, 0.5), (0.8, 0.9, 0.35), "#8a2440"); [cone((s * 0.85, 0.7, 2.7), 0.26, 0.02, 1.5, BON, s * 0.45) for s in (-1, 1)]; [egg((s * 0.6, -0.55, 1.95), (0.3, 0.26, 0.3), "#ffd23a") for s in (-1, 1)]; [egg((s * 0.62, -0.79, 1.95), (0.09, 0.05, 0.22), "#2a1030") for s in (-1, 1)]; [egg((s * 0.32, -1.6, 1.3), (0.15, 0.1, 0.13), "#5a1830") for s in (-1, 1)]; [cone((-0.6 + 0.3 * i, -1.45 + 0.1 * abs(i - 2), 0.7), 0.02, 0.1, 0.32, BON) for i in range(5)]
@b
def m8_4(): P("knight", 0, 0.1, 1.9); [at(lambda s=s: (cube((0, 0, 1.5), (0.1, 0.04, 1.2), "#dfe8ff"), cube((0, 0, 0.35), (0.36, 0.08, 0.07), GLD), disc((0, 0, 0.1), 0.07, 0.5, "#8a3050")), s * 1.35, 0.1) for s in (-1, 1)]; disc((1.4, -0.5, 0.75), 0.6, 0.14, RED, PI / 2); ringt((1.4, -0.58, 0.75), 0.6, 0.07, GLD); egg((1.4, -0.62, 0.75), (0.16, 0.08, 0.16), GLD)
@b
def m8_5():
    for s in (-1, 1): [stalk([(s * 0.2, 0, 0.5), (s * (0.5 + 0.5 * k), 0, 2.2 + 0.4 * k), (s * (0.9 + 0.85 * k), 0, 2.6 - 0.75 * k)], 0.1, "#b8344a") for k in range(3)]; [egg((s * (0.6 + 0.55 * k), 0.06, 1.7 + 0.12 * k), (0.5, 0.05, 1.0 - 0.18 * k), "#ff8a5a", 0, s * (0.35 + 0.3 * k)) for k in range(3)]
    egg((0, 0, 0.7), (0.55, 0.5, 0.8), "#a02c44"); [cone((0, 0.3 - 0.3 * k, 1.6 - 0.3 * k), 0.15, 0.01, 0.5, FIR) for k in range(3)]; rock(0.9, 0.15, 0.4, DRK, -0.2); rock(-0.8, 0.12, 0.35, PUR, -0.3)
@b
def m8_6(): tower(0, 0, 1.0, 3.3, PUR, "#c03a50", kind="flat", band="#5a3478", win="#ffb03a"); [lightup(egg((0, -0.98, z), (0.16, 0.08, 0.26), "#ffb03a"), "#ffb03a") for z in (0.9, 1.6)]; [cone((s * 1.25, 0, 3.4), 0.2, 0.01, 1.3, BON, s * 0.5) for s in (-1, 1)]; [lightup(egg((x, y, z), (r, r, h), c, 0, a, 0, -0.6), c) for x, y, z, r, h, c, a in ((0, 0, 4.1, 0.5, 0.75, "#ff7a1e", 0), (0.1, -0.3, 3.95, 0.28, 0.5, "#ffe05a", 0.15))]
@b
def m8_7():
    slab(0, 0, 3.0, 0.9, DRK, "#6a3a70"); at(lambda: (cube((0, 0, 1.1), (1.8, 1.2, 1.3), "#8a2440"), gate(0, -1.25, 0, 0.6, 1.6, FIR, "#1c0c24"), [cone((-0.4 + 0.27 * i, -1.42, 1.32), 0.01, 0.1, 0.4, BON) for i in range(4)]), z=0.9)
    for x, y, r, h in ((-1.85, -0.9, 0.6, 2.8), (1.85, -0.9, 0.6, 2.8), (-1.5, 1.0, 0.55, 4.0), (1.5, 1.0, 0.55, 4.0)): tower(x, y, r, h, "#a02c44", DRK, tip=FIR, z=0.9, band="#5a1830", win="#ffb03a")
    tower(0, 0.2, 0.9, 4.6, "#b8344a", DRK, tip=FIR, z=0.9, band="#5a1830", win="#ffb03a"); [stalk([(s * 0.8, 0.2, 5.3), (s * 1.7, 0.2, 5.6), (s * 2.0, 0.2, 6.7)], 0.16, BON) for s in (-1, 1)]; [banner(x, -0.9, 5.4, 1.0, FIR) for x in (-1.85, 1.85)]; [P("torch", x, -2.2, 0.9, 0.5) for x in (-1.0, 1.0)]

# ── what stands at the back of the map ──
def peak_(c, top, h=6.0, r=3.4, z=0.42): turn([(0, 0), (r, 0), (r * 0.72, h * 0.3), (r * 0.36, h * 0.7), (r * 0.1, h * 0.97), (0, h)], c); turn([(0, h * z), (r * (1 - z) * 0.92, h * (z - 0.05)), (r * 0.42, h * 0.68), (r * 0.13, h * 0.985), (0, h * 1.02)], top)
@b
def m3_back(): egg((0, 0, 0), (4.0, 2.4, 1.1), SAND); egg((0.4, 0.3, 0.6), (3.0, 1.8, 1.5), "#58c83c"); P("palm", -1.2, 0, 1.8, 1.7); P("palm", 1.5, 0.3, 1.4, 1.8)
@b
def m4_back(): peak_("#6a9ae0", SN); at(lambda: peak_("#7cacec", SN, 4.2, 2.6), 2.9, -0.6); at(lambda: peak_("#5f8ed8", SN, 3.4, 2.3), -2.8, -0.7)
@b
def m5_back(): tent(0, 0, 2.6, 5.4, "#7a3ac0", GLD); banner(0, 0, 5.2, 1.2, RED); at(lambda: tent(0, 0, 1.7, 3.4, RED, CRM), 3.4, -0.5)
@b
def m6_back(): [(disc((x, y, h / 2), r, h, c), ringt((x, y, h), r, 0.14, BRS, 0), ringt((x, y, h * 0.6), r, 0.09, BRS, 0)) for x, y, r, h, c in ((-1.6, 0, 0.8, 5.6, "#a8503c"), (0.2, 0.3, 1.0, 7.0, "#8a4236"), (2.2, 0, 0.7, 4.6, "#a8503c"))]; cube((0.3, -0.6, 1.2), (3.2, 1.2, 1.2), "#b05a40"); [lightup(cube((x, -1.8, 1.3), (0.3, 0.05, 0.35), "#ffb03a"), "#ffb03a") for x in (-2, -0.7, 0.7, 2.1)]
@b
def m7_back(): [(disc((0, 0, z + h / 2), r, h, c), drip(0, 0, z + h, r, d, n)) for z, h, r, c, d, n in ((0, 1.7, 3.6, "#ffcf8a", ICI, 24), (1.7, 1.5, 2.6, "#c8785a", PNK, 18), (3.2, 1.3, 1.6, "#ffcf8a", ICI, 12))]; P("cherries", 0, 0, 1.4, 4.5)
@b
def m8_back(): peak_(DRK, "#a02c44", 6.4, 3.0, 0.55); at(lambda: peak_("#5a3478", FIR, 4.4, 2.3, 0.7), 2.7, -0.5); [cone((x, -0.4, 1.4), 0.7, 0.02, 2.8, "#3a2048", -0.15) for x in (-3.0, -2.1)]
# ── small things that grow all over ──
GROW = {"3": "palm hibiscus shells starfish", "4": "pine holly snowdrops snowman", "5": "lamppost tulips balloons popcorn", "6": "cogs copperfern valve barrel", "7": "lollipop gumdrops cane cupcake", "8": "spikes emberflowers horns torch"}

def lin(m): n = next(q for q in m.node_tree.nodes if q.type == "BSDF_PRINCIPLED"); return np.array(n.inputs["Base Color"].default_value[:3]), n.inputs["Emission Strength"].default_value > 0.1
def carve(name, budget):
    """Everything that was built, as one light shape: corners shared, thinned, coloured, with the soft shade where things meet."""
    for o in bpy.context.collection.objects:
        if o.type == 'CURVE': o.data.bevel_resolution, o.data.resolution_u = 2, 4
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); parts, line = [], []
    for o in list(bpy.context.collection.objects):
        if o.hide_render or o.type not in ("MESH", "CURVE"): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n = len(me.vertices)
        if not n: continue
        v = np.empty(n * 3); me.vertices.foreach_get("co", v); M = np.array(e.matrix_world); v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get("vertices", t); t = t.reshape(-1, 3); t = t[:, ::-1] if np.linalg.det(M[:3, :3]) < 0 else t; c, g = lin(o.material_slots[0].material); parts.append((v[:, [0, 2, 1]] * [1, 1, -1], t, c, g)); e.to_mesh_clear(); line.append(o.type == 'CURVE')
    size = np.array([math.sqrt(max(1e-6, np.prod(np.sort(np.ptp(v, 0))[1:]))) for v, *_ in parts]); want = np.maximum([min(120, 0.02 * len(t)) + 14 if not cu else min(700, 0.12 * len(t)) for (_, t, *_), cu in zip(parts, line)], budget * size / size.sum()); out = []
    for (v, t, c, g), w, cu in zip(parts, want, line):
        k, i = np.unique(np.round(v, 5), axis=0, return_inverse=True); t = i.reshape(-1)[t]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; v = k
        if len(t) > w and not cu: v, t = fs.simplify(v.astype("f4"), t.astype("i4"), target_count=int(w), agg=8, lossless=False)
        f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); sharp = f / (np.linalg.norm(f, axis=1)[:, None] + 1e-12); n = np.zeros_like(v, float); [np.add.at(n, t[:, j], f) for j in range(3)]; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12
        # A corner between flat faces must stay a corner: those points are split.
        C = np.array([[0.0]]); d = (n[t] * sharp[:, None]).sum(-1); hard = d < 0.72; V, N, T = [v], [n], t.copy(); K = len(v); q = np.argwhere(hard)
        if len(q): V.append(v[t[q[:, 0], q[:, 1]]]); N.append(sharp[q[:, 0]]); T[q[:, 0], q[:, 1]] = K + np.arange(len(q))
        out.append((np.concatenate(V), np.concatenate(N), T, c, g))
    al = np.concatenate([o[0] for o in out]); nr = np.concatenate([o[1] for o in out]); tree = cKDTree(al); up = al.min(0)[1]; at_ = 0
    for v, n, t, c, g in out:
        k = len(v); s = np.zeros(k)
        for r in (0.18, 0.45):  # what stands in front of the skin shades it
            for j, l in enumerate(tree.query_ball_point(v + n * r, r * 0.62)): s[j] += min(1, len(l) / 6) * 0.5
        s = np.clip(s, 0, 1) * 0.42 + 0.25 * np.clip(1 - (v[:, 1] - up) / 0.7, 0, 1) * (n[:, 1] < 0.9); col = np.tile(c, (k, 1)) * (0.9 + 0.16 * n[:, 1:2]); col = col if not g else np.tile(c * 1.15, (k, 1)); s = s[:, None] * (0 if g else 1); col = col * (1 - s) + col * np.array([0.5, 0.35, 0.7]) * s * 0.8; body.add(name, v, n, np.clip(col, 0, 1) ** (1.0), t); at_ += k
def clear(): [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
if __name__ == "__main__":
    w = _a[2]; only = _a[3:]
    for n, f in B.items():
        if n[1] != w or (only and n not in only): continue
        clear(); W.PLACE = "ice" if w == "4" else "x"; f(); carve(n, 7000 if n.endswith("_7") else 3800)
    for n in GROW[w].split():
        if not only: clear(); W.PLACE = "ice" if w == "4" else "x"; W.D[n](); carve("p_" + n, 800)
    body.save(f"{_a[1]}/map{w}")
