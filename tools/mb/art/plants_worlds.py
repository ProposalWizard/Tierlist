"""What grows and stands in the other clean places. python plants_worlds.py <art folder> <place> <name> [size]"""
import sys; ART, PLACE = sys.argv[1:3]; NAME = sys.argv[3]; import clean_plants as Q; from clean_plants import *
def disc(p, r, h, c, rx=0, ry=0, **k): bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=h, location=p, rotation=(rx, ry, 0)); o = bpy.context.object; o.data.materials.append(mat(c, **k)); m = o.modifiers.new("b", "BEVEL"); m.width = min(r, h) * 0.22; m.segments = 4; bpy.ops.object.shade_smooth(); return o
def cube(p, s, c, ry=0, b=0.04, **k): bpy.ops.mesh.primitive_cube_add(size=2, location=p, rotation=(0, ry, 0)); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(mat(c, **k)); m = o.modifiers.new("b", "BEVEL"); m.width = b; m.segments = 4; bpy.ops.object.shade_smooth(); return o
def ringt(p, R, r, c, rx=PI / 2, ry=0, **k): bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=20, location=p, rotation=(rx, ry, 0)); o = bpy.context.object; o.data.materials.append(mat(c, **k)); bpy.ops.object.shade_smooth(); return o
def turn(prof, c, x=0, y=0, s=1.0): lathe(prof, c, "fruit", 64, None, (x, y, 0), s, sub=8)
def glow(c):
    if ("g", c) not in Q.M: m = mat(c, 0.35); m = m.copy(); b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Emission Color"].default_value = (*rgb(c), 1); b.inputs["Emission Strength"].default_value = 0.55; Q.M[("g", c)] = m
    return Q.M[("g", c)]
def lightup(o, c): o.data.materials.clear(); o.data.materials.append(glow(c))
def gem(x, z, s, a, c, y=0.0):
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.17 * s, radius2=0.2 * s, depth=0.9 * s, location=(x + math.sin(a) * 0.45 * s, y, z + math.cos(a) * 0.45 * s), rotation=(0, a, 0)); o = bpy.context.object; o.data.materials.append(glow(c)); bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.2 * s, radius2=0.0, depth=0.42 * s, location=(x + math.sin(a) * 1.11 * s, y, z + math.cos(a) * 1.11 * s), rotation=(0, a, 0)); o = bpy.context.object; o.data.materials.append(glow(c))
def cluster(cs, s=1.0):
    for i, (x, a, k, y) in enumerate(((0, 0.05, 1.25, 0.1), (-0.3, -0.5, 0.9, 0), (0.32, 0.45, 0.95, 0), (-0.5, -0.95, 0.6, -0.1), (0.55, 0.95, 0.6, -0.1), (0.12, 0.2, 0.7, -0.25))): gem(x * s, -0.1, k * s, a, cs[i % len(cs)], y)
def capm(x, y, s, c, stem="#fff0d2", spot="#ffffff", tall_=1.0):
    turn([(0, 0), (0.16, 0.02), (0.17, 0.12), (0.12, 0.35 * tall_), (0.12, 0.62 * tall_), (0, 0.66 * tall_)], stem, x, y, s); z = 0.6 * tall_ * s; o = egg((x, y, z), (0.46 * s, 0.46 * s, 0.36 * s), c); lightup(o, c); bpy.ops.mesh.primitive_cube_add(size=2, location=(x, y, z - 0.44 * s)); k = bpy.context.object; k.scale = (1, 1, 0.42 * s); m = o.modifiers.new("c", "BOOLEAN"); m.object = k; m.operation = "DIFFERENCE"; k.hide_render = True; k.hide_viewport = True; o.modifiers.move(len(o.modifiers) - 1, 0)
    for a, e, q in ((-0.4, 0.6, 0.075), (0.5, 0.5, 0.09), (0.05, 1.0, 0.07), (-1.1, 0.35, 0.06)): egg((x + math.sin(a) * math.cos(e) * 0.45 * s, y - math.cos(a) * math.cos(e) * 0.45 * s, z + math.sin(e) * 0.35 * s), (q * s, q * s * 0.6, q * s), spot)
def rock(x, z, r, c, y=0.0): egg((x, y, z), (r, r * 0.8, r * 0.82), c, ro=0.55, coat=0.1)
def frond(x, a, L, c, n=8):
    """A fern leaf: a bent rib with pebbles either side."""
    P = [(x + math.sin(a) * L * t, -0.02, math.cos(a) * L * t * (1 - 0.35 * t * abs(a)) - 0.25 * abs(a) * t * t) for t in np.linspace(0, 1, n + 2)]; stalk([P[0], P[n // 2], P[-1]], 0.025, c)
    for i in range(1, n + 2):
        k = (1 - (i / (n + 2)) ** 1.5) * 0.17 + 0.03; dx, dz = P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]; b = math.atan2(dx, dz)
        for s in (-1, 1): egg((P[i][0] + math.cos(b) * k * s, -0.02, P[i][2] - math.sin(b) * k * s), (0.05, 0.03, k), c, 0, b + s * 1.15, 0)
def petals(x, z, s, n, c, m, L=0.24, W=0.13, tilt=0.0, r=0.22):
    for i in range(n): a = i / n * 2 * PI + tilt; egg((x + math.sin(a) * r * s, -0.02 - 0.02 * (i % 2), z + math.cos(a) * r * s), (W * s, 0.06 * s, L * s * 0.72), c, 0, a, 0, 0.3)
    egg((x, -0.08, z), (0.11 * s, 0.09 * s, 0.11 * s), m)
def stand(x, h, s, c, m, n=6, g="#35a82c", L=0.24, W=0.13): stalk([(x, 0, -0.1), (x + 0.04, 0, h * 0.5), (x, 0, h)], 0.045 * s, g); leaf2(x, h * 0.15, 0.4 * s, 0.95 if x >= 0 else -0.95, g); petals(x, h, s, n, c, m, L, W)
def pot(x, y, s, c, rim): turn([(0, 0), (0.3, 0), (0.42, 0.55), (0.42, 0.56), (0, 0.56)], c, x, y, s); turn([(0, 0.52), (0.46, 0.52), (0.48, 0.6), (0.46, 0.7), (0.36, 0.7), (0.34, 0.6), (0, 0.6)], rim, x, y, s)
def candle(x, y, h, r): disc((x, y, h / 2), r, h, "#fff1d6"); egg((x + r * 0.6, y - r * 0.6, h * 0.78), (r * 0.22, r * 0.22, h * 0.16), "#fff1d6"); o = egg((x, y, h + 0.14), (0.055, 0.055, 0.13), "#ffb52a", pinch=-0.5); lightup(o, "#ffc040")
def star3(x, y, z, r, c, n=5):
    for i in range(n): a = i / n * 2 * PI; egg((x + math.sin(a) * r * 0.5, y, z + math.cos(a) * r * 0.5), (r * 0.27, r * 0.2, r * 0.58), c, 0, a, 0, -0.3)
    egg((x, y - 0.02, z), (r * 0.42, r * 0.26, r * 0.42), c)
def cone(p, r1, r2, h, c, ry=0): bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r1, radius2=r2, depth=h, location=p, rotation=(0, ry, 0)); o = bpy.context.object; o.data.materials.append(mat(c)); m = o.modifiers.new("b", "BEVEL"); m.width = 0.03; m.segments = 3; bpy.ops.object.shade_smooth(); return o
D = {}
def d(f): D[f.__name__] = f; return f
@d
def glowcaps(): capm(0.05, 0.1, 1.5, "#2fc4f0", "#c8ecff", "#eafcff"); capm(-0.62, -0.1, 0.8, "#4ad8f8", "#c8ecff", "#eafcff"); capm(0.68, -0.05, 0.62, "#4ad8f8", "#c8ecff", "#eafcff")
@d
def goldcaps(): capm(-0.1, 0.1, 1.35, "#ff9a24"); capm(0.6, -0.1, 0.85, "#ffb938"); tuft(-0.7, 0.9, 1)
@d
def fern():
    for a, L in ((-1.15, 0.95), (1.15, 0.95), (-0.65, 1.3), (0.65, 1.3), (0.02, 1.5)): frond(0, a, L, "#2fb87c" if abs(a) > 0.7 else "#4ad890")
@d
def rocks(): c = ("#7c64b8", "#957cd0") if PLACE == "flue" else ("#8a6a9a", "#a684b4"); rock(-0.35, 0.3, 0.52, c[0]); rock(0.45, 0.22, 0.4, c[1]); rock(0.05, 0.12, 0.24, c[1], -0.4)
@d
def pots(): pot(-0.2, 0.1, 1.35, "#e06a30", "#f28a4a"); [egg((-0.2 + a * 1.2, 0.1 + b, 1.15 + z), (0.34, 0.3, 0.32), c, ro=0.45) for a, b, z, c in ((-0.25, 0, 0, "#3cb832"), (0.25, 0, 0, "#3cb832"), (0, -0.05, 0.22, "#58d63a"))]; pot(0.68, -0.15, 0.75, "#2f9ac8", "#62c4e8")
@d
def candles(): candle(-0.42, 0.05, 0.75, 0.2); candle(0.1, 0.1, 1.2, 0.23); candle(0.58, -0.05, 0.5, 0.2)
@d
def crop():
    pot(0, 0, 1.3, "#f0a82a", "#ffc85a")
    for x, z, k in ((-0.4, 1.3, 1), (0.4, 1.25, 1), (0, 1.6, 1.15)): stalk([(0, 0, 0.8), (x * 0.7, 0, 1.0), (x, 0, z)], 0.04, "#35a82c"); petals(x, z, 0.9 * k, 6, "#ff6f91" if x else "#fffaf0", "#ffc21f")
@d
def yarn():
    for x, z, r, c in ((-0.35, 0.42, 0.44, "#e8406a"), (0.45, 0.34, 0.36, "#2fa8d8"), (0.08, 0.98, 0.34, "#ffb82a")):
        egg((x, 0, z), (r,) * 3, c, ro=0.6)
        for i in range(6): ringt((x, 0, z), r * 0.985 * math.cos(0.0), 0.035, c, 0.5 + i * 0.5, 0.4 + i * 0.7, ro=0.6)
@d
def flowers(): stand(-0.5, 0.8, 1.15, "#ff7a1a", "#ffe06a", 6, "#7a3a9a"); stand(0.1, 1.25, 1.4, "#ff4a3a", "#ffe06a", 7, "#7a3a9a"); stand(0.65, 0.7, 1.0, "#ff9a2a", "#ffe06a", 6, "#7a3a9a")
@d
def crystal(): cluster(("#8a4af8", "#a874ff", "#7034e8"), 1.05)
@d
def columns(): c = ("#5a3a94", "#7250b0", "#8866c8"); [disc((x, y, h / 2), r, h, c[i % 3], ro=0.5) for i, (x, y, h, r) in enumerate(((-0.5, 0.1, 0.8, 0.27), (0.02, 0.2, 1.4, 0.3), (0.52, 0.08, 1.0, 0.27), (0.28, -0.3, 0.5, 0.24), (-0.22, -0.3, 0.42, 0.22)))]
@d
def bush(): [egg(p, (r, r * 0.8, r), c, ro=0.45) for p, r, c in (((-0.5, 0.15, 0.34), 0.45, "#e8501e"), ((0.52, 0.12, 0.32), 0.43, "#e8501e"), ((0, 0.05, 0.6), 0.62, "#ff7a2a"))]; [egg((x, -0.5, z), (0.08,) * 3, "#ffe06a") for x, z in ((-0.2, 0.8), (0.27, 0.5), (-0.5, 0.42))]
@d
def pinks(): cluster(("#ff4ab8", "#ff7ad0", "#e8309c"), 1.05)
@d
def blues(): cluster(("#2ab4ff", "#64d0ff", "#1a94e8"), 0.95)
@d
def palm():
    stalk([(0.1, 0, -0.1), (0.05, 0, 0.7), (-0.1, 0, 1.45)], 0.115, "#c8843a"); [ringt((0.1 - 0.02 * i - 0.004 * i * i, 0, 0.15 + i * 0.22), 0.115, 0.03, "#a8682a", 0, 0) for i in range(6)]
    for a in (-2.0, -1.35, -0.65, 0.65, 1.35, 2.0, 0.05):
        P = [(-0.1 + math.sin(a) * 0.85 * t, -0.05 + 0.2 * math.cos(a * 3) * t, 1.5 + (0.42 * math.cos(a * 0.7) * t - 0.62 * t * t * abs(math.sin(a * 0.6)))) for t in np.linspace(0, 1, 9)]
        for i in range(1, 9): b = math.atan2(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); w = 0.15 * math.sin(PI * (0.2 + 0.76 * i / 9)); egg(P[i], (w, 0.05, 0.12), "#2fae3c" if abs(a) > 1 else "#58d63a", 0, b, 0)
    [egg((-0.1 + x, -0.14, 1.36), (0.1,) * 3, "#8a4a1c") for x in (-0.1, 0.1)]
@d
def shells():
    for x, s, c, c2 in ((-0.28, 1.25, "#ff9ab0", "#ffd0dc"), (0.62, 0.7, "#ffc25a", "#ffe6b0")):
        for i in range(7): a = (i - 3) * 0.33; egg((x + math.sin(a) * 0.3 * s, 0.03 * abs(i - 3), 0.1 * s + math.cos(a) * 0.36 * s), (0.105 * s, 0.1 * s, 0.36 * s), c if i % 2 else c2, 0, a, 0, 0.6)
        egg((x, -0.06, 0.08 * s), (0.2 * s, 0.1 * s, 0.1 * s), c)
@d
def hibiscus(): [leaf2(x, 0.1, 0.8, a, "#2fae3c") for x, a in ((-0.2, -1.1), (0.2, 1.1), (0, -0.4), (0, 0.5))]; [petals(x, z, s, 5, c, "#ffe06a", 0.3, 0.2) for x, z, s, c in ((-0.36, 0.72, 1.35, "#ff4a7a"), (0.42, 0.98, 1.3, "#ff8a2a"), (0.5, 0.4, 0.9, "#ff4a7a"))]
@d
def starfish(): star3(-0.15, 0, 0.62, 0.66, "#ff7a3a"); [egg((-0.15 + math.sin(a) * r, -0.17, 0.62 + math.cos(a) * r), (0.045, 0.03, 0.045), "#ffd0a0") for a in np.arange(5) * 2 * PI / 5 for r in (0.18, 0.4)]; star3(0.68, -0.05, 0.3, 0.32, "#ffc23a")
def branchy(c, c2, s=1.0):
    for x, a, L in ((0, 0, 1.3), (-0.12, -0.5, 1.1), (0.12, 0.5, 1.1), (-0.2, -1.0, 0.8), (0.2, 1.0, 0.8)):
        e = (x + math.sin(a) * L * s, 0, math.cos(a) * L * s); stalk([(x, 0, -0.1), (x + math.sin(a) * L * 0.4 * s, 0, L * 0.5 * s), e], 0.1 * s, c); egg(e, (0.15 * s,) * 3, c2); m = (x + math.sin(a) * L * 0.55 * s, 0, L * 0.6 * math.cos(a * 0.8) * s); q = (m[0] + (0.2 if a >= 0 else -0.2) * s, -0.02, m[2] + 0.22 * s); stalk([m, q], 0.075 * s, c); egg(q, (0.11 * s,) * 3, c2)
@d
def coral(): branchy("#ff5a78", "#ff94a4")
@d
def tubes(): [(disc((x, y, h / 2), r, h, "#ffb02a"), ringt((x, y, h), r * 0.86, 0.055, "#ffd878", 0)) for x, y, h, r in ((-0.45, 0.1, 0.85, 0.2), (0.0, 0.15, 1.35, 0.23), (0.45, 0.05, 1.0, 0.2), (0.22, -0.25, 0.5, 0.17))]
@d
def weed():
    for x, h, c in ((-0.42, 1.2, "#28b87a"), (-0.05, 1.7, "#4ade92"), (0.36, 1.35, "#28b87a")):
        for i in range(9): z = i / 9 * h; egg((x + 0.13 * math.sin(i * 1.1 + x * 5), 0.05 * (i % 2), z + 0.1), (0.15 * (1 - i / 14), 0.06, 0.17), c, 0, 0.5 * math.cos(i * 1.1 + x * 5), 0)
@d
def clam():
    for up, c in ((0, "#c45af0"), (1, "#d88aff")):
        for i in range(7): a = (i - 3) * 0.32; egg((math.sin(a) * 0.42, 0.12 if up else -0.05, (0.62 if up else 0.18) + (math.cos(a) * 0.3 if up else 0)), (0.16, 0.24 if not up else 0.12, 0.2 if not up else 0.42), c, 0.0, a * (1 if up else 0.3), 0)
    egg((0, -0.25, 0.46), (0.2,) * 3, "#ffffff", ro=0.1)
@d
def pine():
    disc((0, 0, 0.15), 0.12, 0.4, "#a8662f")
    for z, r, h, c in ((0.55, 0.62, 0.7, "#1f9a7a"), (0.95, 0.5, 0.65, "#2cb48c"), (1.35, 0.37, 0.62, "#3cc89a")):
        cone((0, 0, z), r, 0.03, h, c); [egg((math.sin(a) * r * 0.93, math.cos(a) * r * 0.93, z - h / 2 + 0.03), (0.13, 0.13, 0.08), "#ffffff") for a in np.arange(12) * PI / 6]
    egg((0, 0, 1.68), (0.13, 0.13, 0.1), "#ffffff")
@d
def snowman():
    egg((0, 0, 0.42), (0.52, 0.5, 0.48), "#ffffff", ro=0.5); egg((0, 0, 1.12), (0.38, 0.37, 0.37), "#ffffff", ro=0.5); ringt((0, 0, 0.86), 0.33, 0.085, "#e83a4a", 0); egg((0.2, -0.3, 0.66), (0.08, 0.05, 0.22), "#e83a4a", 0, -0.2); [egg((x, -0.34, 1.2), (0.045, 0.03, 0.06), "#2a2440") for x in (-0.13, 0.13)]; bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.07, radius2=0.01, depth=0.34, location=(0, -0.5, 1.08), rotation=(PI / 2, 0, 0)); bpy.context.object.data.materials.append(mat("#ff8a1e")); [egg((0, -0.5 + 0.02 * i, 0.56 - i * 0.18), (0.045, 0.03, 0.045), "#2a2440") for i in range(2)]; disc((0, 0, 1.45), 0.36, 0.06, "#3a56b8"); disc((0, 0, 1.63), 0.24, 0.34, "#3a56b8"); ringt((0, 0, 1.5), 0.24, 0.035, "#ffd24a", 0)
@d
def holly(): [egg(p, (r, r * 0.8, r), c, ro=0.45) for p, r, c in (((-0.48, 0.15, 0.3), 0.42, "#1f9a5a"), ((0.5, 0.12, 0.3), 0.4, "#1f9a5a"), ((0, 0.05, 0.52), 0.58, "#2fb86a"))]; [egg(p, (r, r * 0.8, r * 0.45), "#ffffff", ro=0.5) for p, r in (((0, 0.03, 0.97), 0.42), ((-0.52, 0.12, 0.62), 0.28), ((0.52, 0.1, 0.6), 0.27))]; [egg((x, -0.46, z), (0.085,) * 3, "#ff3a4a") for x, z in ((-0.12, 0.62), (0.04, 0.52), (0.36, 0.34), (-0.46, 0.28))]
@d
def snowdrops(): [stand(x, h, s, c, "#ffe06a", 5, "#2fa86a", 0.3, 0.15) for x, h, s, c in ((-0.5, 0.75, 1.0, "#a8d4ff"), (0.05, 1.15, 1.25, "#ffffff"), (0.6, 0.7, 1.0, "#c8b4ff"))]
@d
def icicles(): cluster(("#7adcff", "#b8f0ff", "#4ac0f4"), 1.05)
@d
def violets(): cluster(("#a48aff", "#c8b4ff", "#8a6af4"), 0.9)
@d
def frostcaps(): capm(0.05, 0.1, 1.4, "#6a8af8", "#eaf4ff"); capm(-0.6, -0.1, 0.8, "#8aa4ff", "#eaf4ff"); capm(0.66, 0, 0.62, "#8aa4ff", "#eaf4ff")
@d
def iceballs(): [egg((x, y, z), (r,) * 3, c, ro=0.12, coat=1.0) for x, y, z, r, c in ((-0.4, 0.1, 0.36, 0.4, "#a8e4ff"), (0.4, 0.1, 0.34, 0.38, "#8ad4fc"), (0, 0.08, 0.92, 0.36, "#d4f6ff"))]
@d
def balloons(): [(stalk([(0, 0, -0.05), (x * 0.4, 0, 0.6), (x, 0, z - 0.35)], 0.014, "#ffffff"), egg((x, y, z), (0.3, 0.3, 0.36), c, ro=0.12, coat=1.0), egg((x, y, z - 0.37), (0.05, 0.05, 0.04), c)) for x, y, z, c in ((-0.45, 0, 1.3, "#ff4a6a"), (0.42, 0, 1.42, "#2ab8f0"), (0.0, 0.1, 1.85, "#ffc82a"))]; cube((0, 0, 0.05), (0.16, 0.12, 0.09), "#a04af0")
@d
def popcorn():
    turn([(0, 0), (0.32, 0), (0.46, 0.95), (0, 0.95)], "#ffffff"); 
    for i in range(8): a = i / 8 * 2 * PI + 0.2; P = [(math.sin(a) * (0.325 + 0.14 * t), -math.cos(a) * (0.325 + 0.14 * t), 0.03 + 0.9 * t) for t in (0, 0.5, 1)]; stalk(P, 0.055, "#f03a50")
    r = np.random.RandomState(2); [egg((math.cos(i * 2.4) * 0.38 * math.sqrt((i % 15) / 15), math.sin(i * 2.4) * 0.38 * math.sqrt((i % 15) / 15), 1.0 + 0.3 * (1 - (i % 15) / 15) + 0.06 * r.rand()), (0.12, 0.12, 0.11), ("#fff2b8", "#ffe07a")[i % 2], ro=0.6) for i in range(30)]
@d
def lamppost(): disc((0, 0, 0.06), 0.26, 0.14, "#e8b03a"); stalk([(0, 0, 0), (0, 0, 0.8), (0, 0, 1.5)], 0.06, "#e8b03a"); o = egg((0, 0, 1.75), (0.28,) * 3, "#fff0a8"); lightup(o, "#ffe88a"); disc((0, 0, 1.5), 0.16, 0.09, "#e8b03a"); disc((0, 0, 2.03), 0.15, 0.09, "#e8b03a"); egg((0, 0, 2.12), (0.06,) * 3, "#e8b03a")
@d
def tulips():
    for x, h, s, c in ((-0.5, 0.8, 1, "#ff5ab0"), (0.05, 1.25, 1.2, "#ffb82a"), (0.58, 0.75, 1, "#8a6aff")): stalk([(x, 0, -0.1), (x + 0.03, 0, h * 0.5), (x, 0, h)], 0.045, "#28b088"); leaf2(x, 0.05, 0.5, 0.7 if x >= 0 else -0.7, "#28b088"); [egg((x + math.sin(a) * 0.11 * s, -math.cos(a) * 0.11 * s, h + 0.13 * s), (0.12 * s, 0.09 * s, 0.25 * s), c, math.cos(a) * 0.15, math.sin(a) * 0.2, 0) for a in np.arange(5) * 2 * PI / 5]
@d
def drum(): disc((0, 0, 0.45), 0.56, 0.8, "#e83a5a"); ringt((0, 0, 0.84), 0.56, 0.07, "#ffd24a", 0); ringt((0, 0, 0.07), 0.56, 0.07, "#ffd24a", 0); disc((0, 0, 0.86), 0.5, 0.06, "#fff6e6"); [stalk([(math.sin(a) * 0.6, -math.cos(a) * 0.6, 0.8), (math.sin(a + 0.3) * 0.6, -math.cos(a + 0.3) * 0.6, 0.1)], 0.025, "#fff6e6") for a in np.arange(12) * PI / 6]; [(stalk([(s * 0.5, -0.1, 1.0), (-s * 0.35, 0.05, 1.42)], 0.035, "#ffd9a0"), egg((s * 0.5, -0.1, 1.0), (0.08,) * 3, "#ffffff")) for s in (-1, 1)]
@d
def juggle(): [egg((x, y, z), (0.33,) * 3, c, ro=0.15, coat=1.0) for x, y, z, c in ((-0.36, 0, 0.32, "#ff4a6a"), (0.36, 0, 0.32, "#2ab8f0"), (0, 0, 0.88, "#ffc82a"))]; [star3(x, -0.33, z, 0.15, "#fff6e6") for x, z in ((-0.36, 0.34), (0.36, 0.34), (0, 0.9))]
@d
def floss(): cone((0, 0, 0.45), 0.03, 0.17, 0.95, "#fff0d8"); r = np.random.RandomState(4); [egg((math.cos(i * 2.4) * 0.34 * q, math.sin(i * 2.4) * 0.3 * q, 1.35 + 0.42 * u), (0.27, 0.27, 0.25), ("#ff9ad0", "#ffb8de")[i % 2], ro=0.7) for i, (q, u) in enumerate((math.sqrt(max(0, 1 - v * v)), v) for v in np.linspace(-0.95, 0.95, 22))]
@d
def startop(): disc((0, 0, 0.1), 0.42, 0.2, "#8a3ae0"); disc((0, 0, 0.26), 0.3, 0.16, "#ffd24a"); stalk([(0, 0, 0.3), (0, 0, 0.8)], 0.07, "#ffd24a"); star3(0, 0, 1.25, 0.55, "#ffcf2a")
@d
def valve(): stalk([(0, 0, -0.1), (0, 0, 0.95)], 0.17, "#d87a40"); disc((0, 0, 0.12), 0.29, 0.2, "#7a4a4a"); disc((0, 0, 0.78), 0.26, 0.14, "#7a4a4a"); egg((0, 0, 0.98), (0.22,) * 3, "#d87a40"); ringt((0, -0.28, 1.35), 0.38, 0.065, "#f03a3a"); [stalk([(math.sin(a) * 0.38, -0.28, 1.35 + math.cos(a) * 0.38), (-math.sin(a) * 0.38, -0.28, 1.35 - math.cos(a) * 0.38)], 0.04, "#f03a3a") for a in (0.4, 0.4 + PI / 3, 0.4 + 2 * PI / 3)]; egg((0, -0.32, 1.35), (0.1,) * 3, "#ffd24a"); stalk([(0, 0, 0.98), (0, -0.28, 1.35)], 0.06, "#7a4a4a")
@d
def gauge(): stalk([(0, 0, -0.1), (0, 0, 0.8)], 0.12, "#e8a83a"); disc((0, 0, 0.1), 0.26, 0.18, "#7a4a4a"); disc((0, 0, 1.2), 0.52, 0.3, "#e8a83a", PI / 2); disc((0, -0.13, 1.2), 0.43, 0.1, "#fff8e6", PI / 2); [egg((math.sin(a) * 0.33, -0.2, 1.2 + math.cos(a) * 0.33), (0.035, 0.02, 0.035), "#7a3a3a") for a in np.linspace(-2.1, 2.1, 7)]; stalk([(0, -0.21, 1.2), (0.2, -0.21, 1.4)], 0.03, "#f03a3a"); egg((0, -0.21, 1.2), (0.06, 0.03, 0.06), "#7a3a3a")
@d
def cogs():
    for x, z, R, c, n in ((-0.28, 0.62, 0.52, "#f0b83a", 10), (0.55, 0.35, 0.32, "#d87a40", 8)): disc((x, 0, z), R, 0.2, c, PI / 2); [cube((x + math.sin(a) * R, 0, z + math.cos(a) * R), (0.075, 0.09, 0.1), c, a) for a in np.arange(n) * 2 * PI / n]; disc((x, -0.06, z), R * 0.55, 0.16, "#fff0c0", PI / 2); disc((x, -0.1, z), R * 0.24, 0.16, c, PI / 2)
@d
def copperfern():
    for a, L in ((-1.05, 0.95), (1.05, 0.95), (-0.5, 1.3), (0.5, 1.3)): frond(0, a, L, "#3ab89a")
    disc((0, 0, 0.08), 0.3, 0.22, "#d87a40")
@d
def kettle(): egg((0, 0, 0.55), (0.55, 0.52, 0.48), "#e08a4a", ro=0.2, coat=1.0); disc((0, 0, 0.07), 0.42, 0.12, "#7a4a4a"); disc((0, 0, 1.02), 0.26, 0.08, "#ffd24a"); egg((0, 0, 1.13), (0.09,) * 3, "#ffd24a"); stalk([(0.42, 0, 0.5), (0.72, 0, 0.65), (0.86, 0, 1.0)], 0.09, "#e08a4a"); stalk([(-0.36, 0, 0.9), (-0.2, 0, 1.55), (0.2, 0, 1.55), (0.36, 0, 0.9)], 0.05, "#7a4a4a")
@d
def barrel(): turn([(0, 0), (0.4, 0), (0.5, 0.3), (0.52, 0.5), (0.5, 0.75), (0.4, 1.05), (0, 1.05)], "#d88a40", 0, 0, 1.1); [ringt((0, 0, z), r, 0.045, "#7a4a5a", 0) for z, r in ((0.2, 0.5), (0.95, 0.5))]; [stalk([(math.sin(a) * 0.46, -math.cos(a) * 0.46, 0.06), (math.sin(a) * 0.58, -math.cos(a) * 0.58, 0.56), (math.sin(a) * 0.46, -math.cos(a) * 0.46, 1.1)], 0.014, "#a85c28") for a in np.arange(16) * PI / 8]
@d
def lollipop():
    stalk([(0, 0, -0.1), (0, 0, 1.0)], 0.055, "#ffffff"); disc((0, 0, 1.4), 0.52, 0.2, "#fff4fa", PI / 2); P = [(math.cos(t) * 0.46 * t / 14, -0.1, 1.4 + math.sin(t) * 0.46 * t / 14) for t in np.linspace(0.6, 14, 60)]; stalk(P, 0.06, "#ff4a8a"); [egg((s * 0.17, -0.05, 0.85), (0.18, 0.07, 0.11), "#5ac8f0", 0, s * 0.4) for s in (-1, 1)]; egg((0, -0.09, 0.85), (0.07,) * 3, "#5ac8f0")
@d
def cupcake():
    turn([(0, 0), (0.36, 0), (0.5, 0.55), (0, 0.55)], "#5ac8f0"); [stalk([(math.sin(a) * 0.37, -math.cos(a) * 0.37, 0.03), (math.sin(a) * 0.51, -math.cos(a) * 0.51, 0.54)], 0.03, "#a8e8ff") for a in np.arange(20) * PI / 10]; [egg((0, 0, z), (r, r, 0.17), "#ffd0e4", ro=0.4) for z, r in ((0.66, 0.56), (0.88, 0.45), (1.08, 0.32), (1.25, 0.18))]; egg((0, 0, 1.45), (0.14,) * 3, "#f0283c", ro=0.1, coat=1.0); r = np.random.RandomState(3); [egg((math.sin(a) * q, -math.cos(a) * q, z), (0.05, 0.03, 0.025), c, 0, a) for a, q, z, c in ((-0.7, 0.55, 0.72, "#ffc82a"), (0.1, 0.55, 0.72, "#5ad08a"), (0.8, 0.54, 0.7, "#a07af0"), (-0.25, 0.44, 0.94, "#ff5a8a"), (0.5, 0.43, 0.95, "#ffc82a"))]
@d
def cane():
    for x, h, s, y in ((-0.28, 1.35, 1, 0.1), (0.48, 0.85, -1, -0.1)):
        P = [(x, y, z) for z in np.linspace(-0.1, h, 12)] + [(x + s * 0.2 * (1 - math.cos(t)), y, h + 0.2 * math.sin(t)) for t in np.linspace(0.2, PI + 0.3, 12)]; stalk(P, 0.1, "#ffffff")
        for i in range(0, len(P) - 1, 2): stalk([P[i], P[i + 1]], 0.106, "#f03a5a")
@d
def gumdrops(): [turn([(0, 0), (r, 0.0), (r * 0.96, 0.25 * r), (r * 0.72, 0.95 * r), (r * 0.4, 1.3 * r), (0, 1.38 * r)], c, x, y) for x, y, r, c in ((-0.45, 0.05, 0.42, "#ff5a7a"), (0.42, 0.1, 0.46, "#5ad08a"), (0.0, -0.3, 0.32, "#ffc02a"))]
@d
def macarons(): [(egg((x, y, z - 0.12), (r, r, 0.17), c), disc((x, y, z), r * 0.93, 0.13, "#fff2e4"), egg((x, y, z + 0.12), (r, r, 0.17), c)) for x, y, z, r, c in ((-0.05, 0, 0.27, 0.56, "#ff8ab8"), (0.03, 0, 0.76, 0.52, "#8ae0c4"), (-0.02, 0, 1.23, 0.48, "#ffd45a"))]
@d
def cherries(): [(egg((x, 0, z), (0.34, 0.33, 0.32), "#e8203a", ro=0.08, coat=1.0), stalk([(x, 0, z + 0.28), (x * 0.5, 0, 1.1), (0.1, 0, 1.55)], 0.03, "#4aa83a")) for x, z in ((-0.38, 0.32), (0.4, 0.38))]; leaf2(0.1, 1.5, 0.5, 1.2, "#4ac83a")
@d
def wafer(): [cube((x, 0, z), (0.13, 0.12, 0.6), c, a) for x, z, c, a in ((-0.4, 0.55, "#f0b060", -0.2), (0.0, 0.65, "#ffcf8a", 0.05), (0.4, 0.55, "#f0b060", 0.25))]; [egg((x, y, 0.14), (0.3, 0.28, 0.22), c, ro=0.3) for x, y, c in ((-0.4, -0.15, "#7a4030"), (0.4, -0.15, "#7a4030"), (0, -0.3, "#94543c"))]
@d
def emberflowers(): [stand(x, h, s, c, "#ffe06a", 6, "#5a3a8a", 0.28, 0.13) for x, h, s, c in ((-0.5, 0.8, 1.1, "#ff5a2a"), (0.1, 1.3, 1.35, "#ffa02a"), (0.64, 0.75, 1.0, "#ff5a2a"))]
@d
def horns(): [(stalk([(x, 0, -0.1), (x + 0.08 * s, 0, 0.5 * h), (x + 0.45 * s * h, 0, h)], 0.13, "#ffe6b8"), egg((x, 0, 0.02), (0.24, 0.22, 0.12), "#6a4a9a")) for x, s, h in ((-0.35, -1, 1.0), (0.35, 1, 1.0))]; [egg((x, -0.2, 0.08), (0.2, 0.18, 0.14), "#7a58ac") for x in (-0.05, 0.3)]
@d
def spikes(): [(cone((x, y, h / 2), 0.24, 0.01, h, c, a)) for x, y, h, c, a in ((-0.5, 0.05, 0.8, "#ff7a2a", -0.2), (0.0, 0.1, 1.35, "#ffa83a", 0), (0.5, 0.05, 0.9, "#ff7a2a", 0.2), (0.22, -0.2, 0.55, "#ffc85a", 0.1))]
@d
def torch(): disc((0, 0, 0.08), 0.3, 0.18, "#8a5ac0"); stalk([(0, 0, 0), (0, 0, 0.9)], 0.09, "#8a5ac0"); turn([(0, 0.85), (0.12, 0.88), (0.36, 1.15), (0.36, 1.24), (0, 1.24)], "#ffd04a"); [lightup(egg((x, y, z), (r, r, h), c, 0, a, 0, -0.6), c) for x, y, z, r, h, c, a in ((0, 0, 1.55, 0.25, 0.42, "#ff7a1e", 0), (-0.13, -0.08, 1.42, 0.15, 0.28, "#ff9a2a", -0.2), (0.1, -0.16, 1.4, 0.13, 0.24, "#ffe05a", 0.15))]
@d
def knight(): turn([(0, 0), (0.34, 0), (0.42, 0.3), (0.3, 0.75), (0, 0.8)], "#a8b4d8"); egg((0, 0, 1.12), (0.36, 0.36, 0.4), "#c4d0f0", ro=0.15, coat=1.0); cube((0, -0.33, 1.12), (0.24, 0.06, 0.05), "#2a2040"); [egg((s * 0.46, 0, 0.62), (0.17, 0.17, 0.2), "#c4d0f0", ro=0.15) for s in (-1, 1)]; ringt((0, 0, 0.86), 0.26, 0.05, "#ffd04a", 0); [egg((0, 0.05 + 0.02 * i, 1.55 + 0.1 * i), (0.09, 0.2 - 0.02 * i, 0.12), "#f03a50") for i in range(3)]
@d
def urn(): turn([(0, 0), (0.26, 0), (0.28, 0.08), (0.14, 0.2), (0.42, 0.62), (0.44, 0.85), (0.28, 1.1), (0.34, 1.22), (0, 1.22)], "#ffc83a"); ringt((0, 0, 0.74), 0.44, 0.04, "#e83a50", 0); [ringt((s * 0.45, 0, 0.9), 0.17, 0.04, "#ffc83a") for s in (-1, 1)]; [egg((x, y, 1.26), (0.13,) * 3, c) for x, y, c in ((-0.12, 0, "#2ab8f0"), (0.12, 0.02, "#f03a6a"), (0, -0.12, "#5ad08a"))]
@d
def candelabra(): disc((0, 0, 0.06), 0.3, 0.14, "#ffc83a"); stalk([(0, 0, 0), (0, 0, 1.05)], 0.06, "#ffc83a"); [stalk([(0, 0, 0.6), (s * 0.45, 0, 0.62), (s * 0.5, 0, 1.0)], 0.045, "#ffc83a") for s in (-1, 1)]; [(disc((x, 0, z), 0.13, 0.05, "#ffc83a"), disc((x, 0, z + 0.2), 0.085, 0.38, "#fff4dc"), lightup(egg((x, 0, z + 0.5), (0.05, 0.05, 0.12), "#ffb52a", pinch=-0.5), "#ffc040")) for x, z in ((-0.5, 1.02), (0, 1.1), (0.5, 1.02))]
if __name__ == "__main__":
    out = f"{ART}/{PLACE}"; px = int(sys.argv[4]) if len(sys.argv) > 4 else 384; stage(power=3.0, fill=1.05, sky="#bfe4ff", soft=0.35); D[NAME](); build(); t = f"{out}/_{NAME}.png"; shoot(t, -1.25, 1.25, -0.12, 2.38, px, 24, 0.06); a = np.asarray(Image.open(t).convert("RGBA")).astype(float) / 255; os.remove(t); c, k = a[..., :3].copy(), a[..., 3]; w = (k > 0.5).astype(float)
    for s in (2, 6, 20): b = gaussian_filter(w, s) + 1e-6; g = np.stack([gaussian_filter(c[..., i] * w, s) / b for i in range(3)], -1); m = (w < 0.5) & (b > 1e-3); c[m] = g[m]; w[m] = 1
    Image.fromarray((np.dstack([np.clip(c, 0, 1), k]) * 255).round().astype("uint8")).save(f"{out}/{NAME}.webp", quality=90, alpha_quality=95, method=6, exact=True)
