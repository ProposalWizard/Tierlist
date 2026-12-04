import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scene
from mathutils import Vector
out = sys.argv[sys.argv.index("--") + 1]
actors, ball, cam = scene.build_all()
sc = bpy.context.scene
sc.render.resolution_x = 540; sc.render.resolution_y = 960
sc.eevee.taa_render_samples = 4; sc.eevee.use_soft_shadows = True; sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 0.6
sun = bpy.data.lights["sun"]; sun.use_contact_shadow = True; sun.contact_shadow_distance = 0.3
for pid, a in actors.items(): a["root"].location = (0, 0, -100)
def place(pid, pos, face):
    r = actors[pid]["root"]; r.location = (*pos, 0); r.rotation_euler = (0, 0, face - math.pi / 2)
    actors[pid]["armL"].rotation_euler = (0.1, 0.12, 0); actors[pid]["armR"].rotation_euler = (-0.1, -0.12, 0)
ball.location = (0, 0, -100)
shots = [("bruno", "front"), ("bruno", "back"), ("gk", "front")]
for i, (pid, side) in enumerate(shots):
    for p in actors: actors[p]["root"].location = (0, 0, -100)
    place(pid, (-30, 0), 0.0 if side == "front" else math.pi)
    c = Vector((-26.6, -0.6, 1.75)); look = Vector((-30, 0, 1.45))
    cam.location = c; cam.rotation_quaternion = (look - c).to_track_quat('-Z', 'Y'); cam.data.lens = 30
    sc.render.filepath = f"{out}_{i}.png"; bpy.ops.render.render(write_still=True)
