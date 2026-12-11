"""Quick pose checks, grey studio. blender -b -P look.py -- <shot.json> <out_prefix> <views>
views: face, faceL (from his left), front, full, side, top"""
import bpy, sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from mathutils import Vector
argv = sys.argv[sys.argv.index("--") + 1:]
CFG = json.load(open(argv[0])); OUT = argv[1]; views = argv[2].split(",")
bpy.ops.wm.read_factory_settings(use_empty=True)
import rig
P = rig.build(CFG["shapes"], CFG.get("sculpt", []), CFG.get("jaw", 0.0))
getattr(rig, "pose_" + CFG["shot"])(P, CFG["pose"])
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 16
sc.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.3, 0.32, 0.35, 1)
for n, loc, e in (("key", (1.5, -3, 2.6), 500), ("fill", (-2.5, -2, 1.5), 200), ("rim", (-1.5, 3, 3), 300)):
    l = bpy.data.lights.new(n, "AREA"); l.energy = e; l.size = 2
    o = bpy.data.objects.new(n, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1.4)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
m = bpy.data.materials.new("shirt"); m.use_nodes = True
m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1)
for k in ("shirt", "shorts", "socks"):
    P[k].data.materials.clear(); P[k].data.materials.append(m)
ec, ef = rig.eye_centre(P, 1)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
hy = ec[2]
fx = ef - ec  # forward of the face, world
V = {"face": (Vector(ec) + Vector((fx[0], fx[1], 0)).normalized() * 0.9 + Vector((0.25, 0, 0)), Vector(ec), 60, (600, 600)),
     "mouth": (Vector(ec) + Vector((fx[0], fx[1], 0)).normalized() * 0.45 + Vector((0, 0, -0.05)), Vector(ec) + Vector((0, 0, -0.06)), 60, (500, 500)),
     "faceL": (Vector(ec) + Vector((0.7, -0.55, 0.05)), Vector(ec), 60, (600, 600)),
     "faceR": (Vector(ec) + Vector((-0.7, -0.55, 0.05)), Vector(ec), 60, (600, 600)),
     "front": (Vector((0.8, -3.2, 1.3)), Vector((0, 0, 1.35)), 50, (700, 700)),
     "full": (Vector((1.0, -5.5, 1.0)), Vector((0, 0, 1.0)), 50, (500, 700)),
     "side": (Vector((5.5, -0.3, 1.0)), Vector((0, 0, 1.0)), 50, (700, 700)),
     "sideR": (Vector((-5.5, -0.3, 1.0)), Vector((0, 0, 1.0)), 50, (700, 700)),
     "top": (Vector((0.3, -1.0, hy + 1.0)), Vector((0, 0, hy - 0.1)), 50, (600, 600))}
for v in views:
    loc, tgt, lens, res = V[v]
    cam.location = loc; cam.data.lens = lens
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = f"{OUT}_{v}.jpg"; sc.render.image_settings.file_format = "JPEG"
    bpy.ops.render.render(write_still=True)
