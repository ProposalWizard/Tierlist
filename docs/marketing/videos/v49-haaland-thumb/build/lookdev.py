"""Quick look tests of the hero alone. blender -b -P lookdev.py -- <tag> [views]"""
import bpy, sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import hero
from mathutils import Vector
argv = sys.argv[sys.argv.index("--") + 1:]
tag = argv[0]; views = argv[1].split(",") if len(argv) > 1 else ["full", "face", "side"]
bpy.ops.wm.read_factory_settings(use_empty=True)
H = hero.build()
sc = bpy.context.scene
ENG = os.environ.get("ENG", "EEVEE")
if ENG == "CYCLES":
    sc.render.engine = "CYCLES"; sc.cycles.samples = int(os.environ.get("SPP", 64)); sc.cycles.use_denoising = False
else:
    sc.render.engine = "BLENDER_EEVEE"; ee = sc.eevee; ee.taa_render_samples = 48; ee.use_gtao = True; ee.gtao_distance = 0.3
    ee.use_soft_shadows = True; ee.shadow_cube_size = "2048"; ee.shadow_cascade_size = "2048"; ee.sss_samples = 16; ee.use_ssr = True
sc.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.06, 0.08, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.0
def light(name, loc, energy, col, size=2.0):
    l = bpy.data.lights.new(name, "AREA"); l.energy = energy; l.color = col; l.size = size
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    d = Vector((0, 0, 1.6)) - Vector(loc); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); return o
light("key", (1.5, -3, 2.6), 500, (1, 0.97, 0.92)); light("fill", (-2.5, -2, 1.5), 120, (0.7, 0.8, 1)); light("rim", (-1.5, 3, 3), 600, (1, 0.9, 0.8))
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
hy = H["head_z"]
V = {"full": ((0.9, -5.2, 1.1), (0, 0, 1.0), 50, (360, 640)), "back": ((-0.9, 5.2, 1.3), (0, 0, 1.0), 50, (360, 640)),
     "face": ((0.33, -0.95, hy - 0.02), (0, 0, hy), 70, (560, 560)), "front": ((0, -1.0, hy), (0, 0, hy), 70, (560, 560)),
     "side": ((1.0, 0.0, hy), (0, 0, hy), 70, (560, 560)), "low": ((0.45, -0.9, hy - 0.35), (0, 0, hy), 70, (560, 560)),
     "hairback": ((-0.6, 0.8, hy + 0.2), (0, 0, hy), 70, (560, 560)), "hands": ((0.5, -1.6, 1.15), (0, 0, 1.12), 60, (640, 480)),
     "hl": ((1.3, -0.5, 1.15), (0.2, 0, 1.12), 80, (480, 480)), "hr": ((-1.3, -0.5, 1.15), (-0.2, 0, 1.12), 80, (480, 480)),
     "hb": ((0.0, 1.6, 1.3), (0, 0, 1.12), 60, (640, 480)),
     "top": ((0.2, -0.5, hy + 0.9), (0, 0, hy), 70, (560, 560))}
for v in views:
    loc, tgt, lens, res = V[v]
    cam.location = loc; cam.data.lens = lens
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = f"{hero.REC}/t_{tag}_{v}.jpg"; sc.render.image_settings.file_format = "JPEG"
    bpy.ops.render.render(write_still=True)
