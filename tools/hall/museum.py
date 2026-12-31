"""THE MUSEUM (look A): one bay of the hall, made once and repeated for every legend.
  still     the bay from the front, full picture (phone and computer), nobody on the plinth: what opens first
  bake      the bay's light painted on its own surface (hall-bay.png), the club-coloured light on its own (hall-glow.png),
            and the shape itself (bay.glb): the live 3D is then one flat-shaded mesh a bay, with no lights at all
  blender -b -noaudio --python tools/hall/museum.py -- <out> still|bake|glb [draft]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import bmesh

OUT, DO = args()
DRAFT = "draft" in DO
PITCH, WALL, TOP = 2.9, 1.25, 4.6         # metres: bay to bay; where the wall stands behind him; how high it goes
NW, NH, ND = 0.74, 2.42, 0.56             # the niche: half width, spring of its arch, depth
PL = 0.72                                 # the plinth's top


EYES = [Vector((x, y, 1.68)) for x in (-2.2, 0, 2.2) for y in (-7.6, -5.4)]


def mesh(vs, fs, m, name, smooth=False):
    # (every face looks at the visitor: a face that looks away comes out black in the bake)
    def way(f):
        a, b, c = (Vector(map(float, vs[i])) for i in f[:3]); return f if (b - a).cross(c - a).dot(EYES[0] * .5 + EYES[4] * .5 - a) > 0 else tuple(reversed(f))
    fs = [way(f) for f in fs]; me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in vs], [], fs); me.update()
    return put(bpy.data.objects.new(name, me), m, smooth)


def arch(n=28):
    """The niche's outline from the floor up one side, over, and down the other."""
    pts = [(-NW, 0)] + [(-NW, NH * i / 6) for i in range(1, 6)]
    pts += [(-NW * math.cos(math.pi * i / n), NH + NW * math.sin(math.pi * i / n)) for i in range(n + 1)]
    return pts + [(NW, NH * (5 - i) / 6) for i in range(5)] + [(NW, 0)]


def bay(M):
    A = arch(); obs = []; half = PITCH / 2 - 0.36
    # the wall, with the arch cut out of it
    vs, fs = [], []
    def up(x, z):
        """from the arch out to the wall's edge, along the same ray"""
        if z <= 0: return (math.copysign(half, x), 0)
        c = (0, NH * .55); dx, dz = x - c[0], z - c[1]
        k = min(half / abs(dx) if abs(dx) > 1e-6 else 1e9, (TOP - c[1]) / dz if dz > 0 else 1e9, c[1] / -dz if dz < 0 else 1e9)
        return (c[0] + dx * k, c[1] + dz * k)
    steps = 5
    for i in range(steps + 1):
        for x, z in A:
            u, w = up(x, z); t = i / steps; vs.append((x + (u - x) * t, WALL, z + (w - z) * t))
    n = len(A)
    for i in range(steps):
        for j in range(n - 1): a = i * n + j; fs.append((a, a + n, a + n + 1, a + 1))
    # the corners the rays miss
    for s in (-1, 1): vs += [(s * half, WALL, TOP)]
    obs.append(mesh(vs, fs, M["wall"], "wall"))
    obs.append(mesh([(-half, WALL + .004, 0), (half, WALL + .004, 0), (half, WALL + .004, TOP), (-half, WALL + .004, TOP)], [(0, 1, 2, 3)], M["wall"], "wallback"))
    bpy.data.objects.remove(obs.pop())
    # inside the niche: the sides, the back
    vs = [(x, WALL, z) for x, z in A] + [(x, WALL + ND, z) for x, z in A]
    obs.append(mesh(vs, [(j, j + 1, j + 1 + n, j + n) for j in range(n - 1)], M["niche"], "side", True))
    vs = [(x, WALL + ND, z) for x, z in A] + [(0, WALL + ND, NH * .5)]
    obs.append(mesh(vs, [(j, j + 1, n) for j in range(n - 1)] + [(n - 1, 0, n)], M["niche"], "back"))
    # the gold edge round the arch, and the strip of light hidden just inside it
    obs.append(tube([(x, WALL - 0.012, z) for x, z in A], 0.024, M["gold"], "rim"))
    # fluted pilasters between the bays, gold at the foot and the head
    for s in (-1, 1):
        x0, wide, fl = s * (PITCH / 2 - 0.18), 0.36, 6
        vs, fs = [], []; cols = []
        for i in range(fl):
            for k in range(7):
                t = k / 6; cols.append((x0 - wide / 2 + (i + .08 + .84 * t) * wide / fl, WALL - 0.13 + 0.026 * math.sin(math.pi * t)))
        for z in (0.34, TOP): vs += [(x, y, z) for x, y in cols]
        c = len(cols); fs = [(i, i + 1, i + 1 + c, i + c) for i in range(c - 1)]
        obs.append(mesh(vs, fs, M["wood"], "flutes", True))
        obs.append(mesh([(x0 - s * wide / 2, WALL - .13, 0.34), (x0 - s * wide / 2, WALL, 0.34), (x0 - s * wide / 2, WALL, TOP), (x0 - s * wide / 2, WALL - .13, TOP)], [(0, 1, 2, 3)], M["wood"], "return"))
        obs.append(box((wide + .02, 0.17, 0.34), (x0, WALL - 0.075, 0.17), M["marble"], 0.01))
        obs.append(box((wide + .03, 0.18, 0.022), (x0, WALL - 0.075, 0.35), M["gold"], 0.004))
    # the floor: big black slabs, a thin gold line down the middle of the walk and at every bay
    obs.append(mesh([(-PITCH / 2, -3.4, 0), (PITCH / 2, -3.4, 0), (PITCH / 2, WALL + ND, 0), (-PITCH / 2, WALL + ND, 0)], [(0, 1, 2, 3)], M["floor"], "floor"))
    obs.append(box((PITCH, 0.018, 0.003), (0, -1.55, 0.001), M["gold"])); obs.append(box((0.018, 1.85, 0.003), (PITCH / 2 - .009, -2.48, 0.001), M["gold"]))
    # the plinth he stands on: two drums and a gold ring
    for prof, m in (([(0, 0), (0.58, 0), (0.58, 0.10), (0.52, 0.13), (0, 0.13)], M["marble"]), ([(0, 0.13), (0.495, 0.13), (0.495, PL - 0.07), (0, PL - 0.07)], M["marble"]), ([(0.50, PL - 0.07), (0.535, PL - 0.062), (0.535, PL - 0.042), (0.50, PL - 0.034)], M["gold"]), ([(0, PL - 0.05), (0.515, PL - 0.05), (0.515, PL), (0, PL)], M["marble"])):
        obs.append(lathe(prof, m, 64, 0.008))
    # the case in front: a black table with a gold edge, dark velvet inside; the glass is drawn live
    obs.append(box((1.42, 0.46, 0.30), (0, -1.02, 0.15), M["marble"], 0.012)); obs.append(box((1.46, 0.50, 0.024), (0, -1.02, 0.312), M["gold"], 0.005)); obs.append(box((1.36, 0.40, 0.012), (0, -1.02, 0.330), M["velvet"], 0.003))
    return obs


def glowstrip(m, y):
    A = arch(); return tube([(x * .955, y, z if z <= NH else NH + (z - NH) * .96) for x, z in A], 0.012, m, "strip")


def room(club):
    """All three bays and the light. club: only the light that takes the club's colour."""
    M = {"wall": bumpy(mat("wall", (0.040, 0.027, 0.019), 0.55), 60, 0.12, 0.002), "niche": bumpy(mat("niche", (0.095, 0.083, 0.074), 0.6), 40, 0.10, 0.002),
         "gold": mat("goldm", (0.86, 0.56, 0.20), 0.24, 1.0), "wood": bumpy(mat("wood", (0.050, 0.026, 0.014), 0.36, 0, .3), 30, .06), "marble": marble((0.010, 0.010, 0.011), rough=.16),
         "floor": marble((0.012, 0.011, 0.011), scale=0.9, rough=.13, amount=.32), "velvet": mat("velvet", (0.012, 0.007, 0.007), 0.95)}
    centre = bay(M)
    copies = []
    for s in (-1, 1):
        for o in centre:
            c = o.copy(); c.location.x += s * PITCH; bpy.context.scene.collection.objects.link(c); copies.append(c)
    for i in (-1, 0, 1):
        x = i * PITCH
        if club:
            a = area((x, WALL + 0.10, 0.10), (x, WALL + ND, 1.9), (1.5, 0.10), 42, (1, 1, 1)); b = area((x, WALL + .10, NH + NW * .8), (x, WALL + ND, 1.6), (0.9, 0.1), 16)
            e = mat("strip", (0, 0, 0), emit=(1, 1, 1), power=16)
            s = glowstrip(e, WALL + 0.05); s.location.x = x
        else:
            area((x - 0.45, -1.15, 4.5), (x, -0.02, 0.9), (0.35, 0.35), 105, (1.0, 0.86, 0.66), spread=34)      # on him
            area((x + 0.7, -0.7, 4.5), (x, 0.0, 0.8), (0.3, 0.3), 44, (1.0, 0.80, 0.56), spread=30)
            area((x, -1.7, 3.6), (x, -1.02, 0.4), (0.9, 0.12), 16, (1.0, 0.90, 0.76), spread=50)           # on the case
            area((x, WALL - 0.45, 4.55), (x, WALL, 2.6), (2.0, 0.06), 20, (1.0, 0.72, 0.42), spread=110)    # down the wall
            area((x, WALL + 0.12, NH + NW * .85), (x, WALL + ND, 1.4), (0.8, 0.08), 9, (1.0, 0.82, 0.58))
            for s in (-1, 1): area((x + s * (PITCH / 2 - .18), WALL - .55, 0.36), (x + s * (PITCH / 2 - .18), WALL - .13, 2.6), (0.2, 0.04), 6, (1.0, 0.66, 0.34), spread=100)
            s = glowstrip(mat("strip", (0, 0, 0), emit=(1.0, 0.66, 0.32), power=3), WALL + 0.05); s.location.x = x
    return centre


def cam(wide):
    # (the same camera as the live hall: lib/star/hall/museum.ts)
    if wide: return camera((0, -7.6, 1.62), (0, 0, 1.36), fov=28)
    return camera((0, -6.6, 1.72), (0, 0, 1.06), fov=33)


if "still" in DO:
    for name, w, h in (("still-tall", 1240, 1950), ("still-wide", 1920, 1080)):
        if DRAFT and "wide" in name: continue
        for club in (False, True):
            k = 2 if DRAFT or club else 1; s = fresh(w // k, h // k, 12 if DRAFT else 34, False); s.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1) if club else (0.010, 0.008, 0.007, 1)
            room(club); cam(name.endswith("wide")); shoot(f"{OUT}/{name}{'-glow' if club else ''}.png")

if "bake" in DO or "glb" in DO:
    for club in (False, True):
        size = 1024 if DRAFT or club else 2048
        s = fresh(64, 64, 4 if DRAFT else 16, False); s.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1) if club else (0.010, 0.008, 0.007, 1)
        obs = room(club); cam(False)
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.join()
        o = bpy.context.object; o.name = "bay"
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data)          # what nobody can ever see goes
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(f.normal.dot(e - f.calc_center_median()) <= 0 for e in EYES)], context="FACES"); bm.to_mesh(o.data); bm.free()
        if not o.data.uv_layers: o.data.uv_layers.new(name="UVMap")
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0025, area_weight=0.0, correct_aspect=True); bpy.ops.object.mode_set(mode="OBJECT")
        if not club:
            bpy.ops.export_scene.gltf(filepath=f"{OUT}/bay.glb", use_selection=True, export_materials="NONE", export_normals=False, export_apply=True)
            print("BAY tris", sum(len(p.vertices) - 2 for p in o.data.polygons), "verts", len(o.data.vertices))
        if "bake" not in DO: break
        im = bpy.data.images.new("b", size, size, float_buffer=True)
        for m in o.data.materials:
            n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = im; m.node_tree.nodes.active = n
        s.render.bake.view_from = "ACTIVE_CAMERA"; s.render.bake.margin = 6
        bpy.ops.object.bake(type="COMBINED")
        a = pixels(im); print("BAKED", a[..., :3].max(), a[..., :3].mean(), o.data.uv_layers.keys(), o.data.uv_layers.active.name, [l.name for l in o.data.uv_layers if l.active_render]); a[..., :3] = clean(a); a[..., 3] = 1; write(a, f"{OUT}/hall-{'glow' if club else 'bay'}.png")
