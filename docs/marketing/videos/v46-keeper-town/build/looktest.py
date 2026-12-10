# v46 look test: three stills with the look pass.
#   blender -b -P looktest.py -- <outdir> [scale] [samples] [names]
import bpy, sys, os, time, math
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import town
from town import *
import look
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
out = a[0]; scale = float(a[1]) if len(a) > 1 else 1.0; samples = int(a[2]) if len(a) > 2 else 16
only = a[3].split(",") if len(a) > 3 else None
os.makedirs(out, exist_ok=True)
t0 = time.time()
W = build(); look.enhance(W)
print("BUILD", round(time.time() - t0, 1), "s", len(bpy.data.objects), "objects")
look.setup_look(scale, samples)
SC = bpy.context.scene; CAM = W["cam"]

def aim(loc, at, lens, focus=None, fstop=8.0, shift=0.0):
    CAM.location = loc; d = Vector(at) - Vector(loc); CAM.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    CAM.data.lens = lens; CAM.data.shift_y = shift
    CAM.data.dof.focus_distance = focus if focus else d.length; CAM.data.dof.aperture_fstop = fstop

# poses
KP = W["keeper"]
KP.arms[0].rotation_euler = (0.25, 0.55, 0); KP.arms[1].rotation_euler = (0.25, -0.55, 0)
KP.head.rotation_euler = (0.12, 0, 0)
GD, TH, SI = W["grandad"], W["theo"], W["sister"]
GD.root.location = (PICK[0], PICK[1], 0); GD.root.rotation_euler = (0, 0, math.pi + 0.2)
TH.root.location = (PICK[0] - 1.0, PICK[1] - 0.15, 0); TH.root.rotation_euler = (0, 0, math.pi + 0.05)
SI.root.location = (PICK[0] + 0.95, PICK[1] - 0.2, 0); SI.root.rotation_euler = (0, 0, math.pi - 0.2)
TH.head.rotation_euler = (-0.18, 0, 0.1); GD.head.rotation_euler = (-0.12, 0, 0)
TH.arms[1].rotation_euler = (0.25, 0, -0.35)          # hand reaching to Grandad
GD.arms[0].rotation_euler = (0.25, 0, 0.3)

SHOTS = {
    "a_square": dict(loc=(14, -12, 40), at=(-2, 18, 0.0), lens=26, fstop=11.0),
    "b_hero": dict(loc=(3.6, 19.6, 0.55), at=(0, 29.2, 4.4), lens=22, fstop=4.0, focus=10.2),
    "c_crowd": dict(loc=(3.9, 10.6, 1.25), at=(5.0, 5.8, 1.3), lens=34, fstop=2.4),
}
# clear the sight line for the crowd close-up (the extras already leave it open)
for c in W["crowd"]:
    x, y = c.root.location.x, c.root.location.y
    if PICK[0] - 2.4 < x < PICK[0] + 2.0 and PICK[1] + 0.7 < y < PICK[1] + 5.5: c.root.location.z = -50
times = {}
for name, s in SHOTS.items():
    if only and name not in only: continue
    aim(s["loc"], s["at"], s["lens"], s.get("focus"), s["fstop"])
    SC.render.filepath = f"{out}/{name}.jpg"
    t = time.time(); bpy.ops.render.render(write_still=True); times[name] = round(time.time() - t, 1)
    print("RENDER", name, times[name], "s")
print("TIMES", times)
