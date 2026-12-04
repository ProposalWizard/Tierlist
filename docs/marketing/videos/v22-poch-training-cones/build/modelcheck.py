# Model check stills: coach front/back with a cone, and the wide ground. blender -b -P modelcheck.py -- <out_prefix>
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scene
from mathutils import Vector
out = sys.argv[sys.argv.index("--") + 1]
actors, ball, cam, cones, bibs = scene.build_all()
sc = bpy.context.scene
sc.render.resolution_x = 540; sc.render.resolution_y = 960
sc.eevee.taa_render_samples = 4
for pid, a in actors.items(): a["root"].location = (0, 0, -100)
for i, c in enumerate(cones): c.location = (20 + 2.6 * i, 2.4 * (1 if i % 2 == 0 else -1), 0)
for i, (b, h) in enumerate(bibs): b.location = (24 + i * 3, -4, 0); b.rotation_euler = (0, 0, i)
def place(pid, pos, face):
    r = actors[pid]["root"]; r.location = (*pos, 0); r.rotation_euler = (0, 0, face - math.pi / 2)
    actors[pid]["armL"].rotation_euler = (0.1, 0.12, 0); actors[pid]["armR"].rotation_euler = (-0.1, -0.12, 0)
ball.location = (17, -0.3, 0.17)
views = [("coach", 0.0, (17.4, -0.6, 1.75), (14, 0, 1.2)), ("coach", math.pi, (17.4, -0.6, 1.75), (14, 0, 1.2)),
         ("maguire", math.pi, (17.4, -0.6, 1.75), (14, 0, 1.2)), (None, 0, (16, -1.5, 0.7), (40, 0, 0.8))]
for i, (pid, face, c, look) in enumerate(views):
    for p in actors: actors[p]["root"].location = (0, 0, -100)
    if pid: place(pid, (14, 0), face)
    c = Vector(c); look = Vector(look)
    cam.location = c; cam.rotation_quaternion = (look - c).to_track_quat('-Z', 'Y'); cam.data.lens = 30 if pid else 22
    sc.render.filepath = f"{out}_{i}.png"; bpy.ops.render.render(write_still=True)
