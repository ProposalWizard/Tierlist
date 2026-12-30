"""The Hall's own cut-out pictures: the real Golden Ball and Knowitball's own trophies (the shapes and numbers of
lib/star/home3d/trophyGeo.ts, made round and smooth), in real gold and silver. See-through round them."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

OUT, ONLY = args()
BOOT_TURN = -18


def lights(h):
    k = h / 0.5
    area((-1.1 * k, -1.0 * k, 1.3 * k), (0, 0, h * .55), (0.9 * k, 0.5 * k), 26 * k * k, (1.0, 0.93, 0.82))
    area((1.25 * k, -0.5 * k, 0.7 * k), (0, 0, h * .5), (0.28 * k, 1.3 * k), 20 * k * k, (1.0, 0.80, 0.55))
    area((-0.9 * k, 0.9 * k, 0.6 * k), (0, 0, h * .5), (0.3 * k, 1.3 * k), 22 * k * k, (0.72, 0.84, 1.0))
    area((0.9 * k, 1.0 * k, 1.1 * k), (0, 0, h * .6), (0.5 * k, 0.8 * k), 22 * k * k, (1.0, 0.86, 0.62))
    area((0, 0.05, 1.9 * k), (0, 0, 0), (0.7 * k, 0.7 * k), 16 * k * k, (1, 0.96, 0.9))
    area((0, -1.2 * k, -0.15 * k), (0, 0, h * .4), (1.6 * k, 0.12 * k), 5 * k * k, (1, 0.72, 0.42))


def foot(m, r=0.065, black=True):
    b = mat("foot", (0.008, 0.008, 0.010), 0.14, 0.0, 1.0)
    lathe([(0, 0), (r, 0), (r, 0.024), (r * .92, 0.03), (0, 0.03)], b if black else m, bevel=0.003)
    lathe([(0, 0.03), (r * .80, 0.03), (r * .80, 0.036), (r * .7, 0.045), (0, 0.05)], m, bevel=0.002)


def handles(m, x, y, r, t, out=1.0):
    for s in (-1, 1):
        tube([(s * (x - 0.012), 0, y + r, .8), (s * (x + r * .55 * out), 0, y + r * 1.12, 1), (s * (x + r * 1.15 * out), 0, y + r * .5, 1.05), (s * (x + r * .95 * out), 0, y - r * .35, 1), (s * (x + r * .25), 0, y - r * .85, .9), (s * (x - r * .55), 0, y - r * 1.05, .7)], t, m)


def cup(m):
    foot(m)
    lathe(smoothline([(0.040, 0.045), (0.018, 0.062), (0.012, 0.092), (0.020, 0.118), (0.045, 0.140), (0.064, 0.178), (0.071, 0.225), (0.0765, 0.246), (0.0775, 0.250), (0.0745, 0.250), (0.068, 0.228), (0.056, 0.180), (0.0, 0.150)], 90), m)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.0155, minor_radius=0.0055, major_segments=48, minor_segments=16, location=(0, 0, 0.103)); put(bpy.context.object, m)
    handles(m, 0.066, 0.196, 0.034, 0.0048)
    return 0.25


def jug(m):
    foot(m, 0.06)
    lathe(smoothline([(0.040, 0.045), (0.021, 0.060), (0.017, 0.080), (0.030, 0.105), (0.056, 0.150), (0.071, 0.205), (0.070, 0.245), (0.058, 0.272), (0.054, 0.285), (0.064, 0.303), (0.0655, 0.306), (0.062, 0.306), (0.05, 0.285), (0.0, 0.26)], 100), m)
    lathe([(0.0715, 0.198), (0.0735, 0.200), (0.0735, 0.208), (0.0715, 0.210)], m)
    handles(m, 0.062, 0.235, 0.058, 0.0056, 1.05)
    return 0.31


def globe(m):
    foot(m)
    lathe(smoothline([(0.034, 0.045), (0.018, 0.07), (0.015, 0.11), (0.026, 0.15), (0.043, 0.176), (0.040, 0.178), (0, 0.17)], 60), m)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=0.056, location=(0, 0, 0.226)); put(bpy.context.object, gold(0.24))
    for rx, ry in ((0.5, 0.2), (-0.62, 0.9), (1.35, 0.3)):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.0605, minor_radius=0.0038, major_segments=96, minor_segments=14, location=(0, 0, 0.226), rotation=(rx, ry, 0)); put(bpy.context.object, m)
    return 0.288


def boot(m):
    """The shop's own classic boot (public/star/shop3d/items/boot-classic-hf.glb, unpacked: see README), dipped in gold."""
    b = mat("foot", (0.008, 0.008, 0.010), 0.14, 0.0, 1.0)
    bpy.ops.import_scene.gltf(filepath=os.environ["HALL_BOOT"])
    obs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.context.view_layer.update()
    P = np.array([o.matrix_world @ v.co for o in obs for v in o.data.vertices]); lo, hi = P.min(0), P.max(0); size = hi - lo
    print("BOOT", size)
    k = 0.205 / max(size[0], size[1]); along = 0 if size[0] > size[1] else 1
    fix = Matrix.Translation((0, 0, 0.044)) @ Matrix.Rotation(math.radians(BOOT_TURN - (90 if along else 0)), 4, "Z") @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o in obs:
        mw = fix @ o.matrix_world; o.parent = None; o.matrix_world = mw
        o.data.materials.clear(); o.data.materials.append(gold(0.2))
        for p in o.data.polygons: p.use_smooth = True
    box((0.235, 0.105, 0.036), (0, 0, 0.018), b, 0.005, rot=(0, 0, math.radians(-18))); box((0.212, 0.090, 0.008), (0, 0, 0.040), m, 0.002, rot=(0, 0, math.radians(-18)))
    return 0.175


def star(m):
    foot(m)
    lathe(smoothline([(0.036, 0.045), (0.016, 0.065), (0.011, 0.105), (0.013, 0.150), (0.018, 0.172), (0.012, 0.200), (0, 0.206)], 50), m)
    R, r, th, z = 0.086, 0.037, 0.018, 0.236
    rim = [(math.cos(i * math.pi / 5 + math.pi / 2) * (r if i % 2 else R), math.sin(i * math.pi / 5 + math.pi / 2) * (r if i % 2 else R)) for i in range(10)]
    vs = [(x, 0, z + y) for x, y in rim] + [(0, -th, z), (0, th, z)]
    fs = [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)]
    me = bpy.data.meshes.new("s"); me.from_pydata(vs, [], fs); me.update(); o = put(bpy.data.objects.new("star", me), m, False)
    b = o.modifiers.new("b", "BEVEL"); b.width = 0.0022; b.segments = 3
    return 0.322


def plaque(m):
    b = mat("foot", (0.008, 0.008, 0.010), 0.14, 0.0, 1.0)
    box((0.17, 0.08, 0.03), (0, 0, 0.015), b, 0.004)
    t = -0.12
    box((0.150, 0.018, 0.20), (0, 0.006, 0.128), b, 0.006, rot=(t, 0, 0)); box((0.132, 0.008, 0.182), (0, -0.0055, 0.128), m, 0.003, rot=(t, 0, 0))
    o = football(0.040, gold(.12), gold(.2), 6); o.scale = (1, 0.5, 1); o.location = (0, -0.012, 0.155); o.rotation_euler = (0.1, 0.1, 0)
    for i, w in enumerate((0.09, 0.06)): box((w, 0.006, 0.006), (0, -0.0065 + 0.002 * i, 0.088 - i * 0.016), gold(.3), 0.002, rot=(t, 0, 0))
    return 0.235


JOBS = {
    "ball": (lambda: golden_ball(), None, 700, 1050), "cup-gold": (cup, gold, 340, 400), "cup-silver": (cup, silver, 340, 400), "jug-silver": (jug, silver, 360, 440), "jug-gold": (jug, gold, 360, 440),
    "globe-gold": (globe, gold, 300, 420), "boot-gold": (boot, gold, 420, 320), "star-gold": (star, gold, 300, 440), "plaque-gold": (plaque, gold, 300, 380),
}
DRAFT = "draft" in ONLY
SM = 16 if DRAFT else 64
for name, (make, metal, w, h) in JOBS.items():
    if [x for x in ONLY if x != "draft"] and name not in ONLY: continue
    s = fresh(w * (1 if DRAFT else 2), h * (1 if DRAFT else 2), SM, True); studio(0.5)
    if name == "ball": make(); tall = 0.63
    else: tall = make(metal())
    if name == "boot-gold": tall = 0.17
    lights(tall)
    dist = tall * 4.6; fov = 2 * math.degrees(math.atan(tall * 0.545 / dist))
    if w / h > 1.0: fov *= 1.0
    camera((0, -dist, tall * 0.5 + dist * 0.13), (0, 0, tall * 0.497), fov=fov)
    shoot(f"{OUT}/{name}.png")
