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
KP.arms[0].rotation_euler = (0.9, 0.5, 0); KP.arms[1].rotation_euler = (0.9, -0.5, 0)
KP.head.rotation_euler = (0.12, 0, 0)
GD, TH, SI = W["grandad"], W["theo"], W["sister"]
GD.root.location = (PICK[0], PICK[1], 0); GD.root.rotation_euler = (0, 0, math.pi + 0.2)
TH.root.location = (PICK[0] - 1.0, PICK[1] - 0.15, 0); TH.root.rotation_euler = (0, 0, math.pi + 0.05)
SI.root.location = (PICK[0] + 0.95, PICK[1] - 0.2, 0); SI.root.rotation_euler = (0, 0, math.pi - 0.2)
TH.head.rotation_euler = (-0.18, 0, 0.1); GD.head.rotation_euler = (-0.12, 0, 0)
TH.arms[1].rotation_euler = (0.25, 0, -0.35)          # hand reaching to Grandad
GD.arms[0].rotation_euler = (0.25, 0, 0.3)

SHOTS = {
    "a_square": dict(loc=(6, 2, 31), at=(-5, 20.5, 0.0), lens=24, fstop=11.0),
    "b_hero": dict(loc=(1.3, 21.6, 2.0), at=(0, 29.2, 5.0), lens=18, fstop=4.0, focus=7.8),
    "c_crowd": dict(loc=(3.9, 10.6, 1.25), at=(5.0, 5.8, 1.3), lens=34, fstop=2.4),
}
# clear the sight line for the crowd close-up (the extras already leave it open)
for c in W["crowd"]:
    x, y = c.root.location.x, c.root.location.y
    if PICK[0] - 2.4 < x < PICK[0] + 2.0 and PICK[1] + 0.7 < y < PICK[1] + 5.5: c.root.location.z = -50
# townspeople right behind the family (shows the new hair, glasses, necklaces and cloth)
import random as _r
rq = _r.Random(8); ST = ["curly", "bun", "cap", "long", "messy", "curly", "bun", "short"]
for i in range(16):
    x = PICK[0] + rq.uniform(-3.2, 3.2); y = PICK[1] - 1.3 - rq.uniform(0, 4.5)
    if abs(x - PICK[0]) < 1.6 and y > PICK[1] - 2.2: continue
    st = ST[i % len(ST)]; old = i % 4 == 1
    hair = "#E0E0E0" if old else rq.choice(HAIRS); shirt = rq.choice(look.EXTRA_SHIRTS); pants = rq.choice(["#1D3557", "#3A3A3A", "#5C4033", "#A68A64"])
    n0 = len(town.ACTORS)
    pr = Person("bg", (x, y, 0), math.pi + rq.uniform(-0.3, 0.3), shirt=shirt, pants=pants, skin=rq.choice(SKINS), hair=hair,
                style=st if st in ("short", "long", "cap", "messy") else "none")
    del town.ACTORS[n0:]
    look.dress(pr, st, hair, shirt, pants, old=old, rnd=rq)
    pr.head.rotation_euler = (-0.15, 0, rq.uniform(-0.3, 0.3))
for c in (GD, TH, SI):
    for part in c.arms + [c.torso]: part.material_slots[0].material = look.cloth({GD: "#8E2B4A", TH: "#FF7F11", SI: "#F9D342"}[c])
times = {}
for name, s in SHOTS.items():
    if only and name not in only: continue
    aim(s["loc"], s["at"], s["lens"], s.get("focus"), s["fstop"])
    SC.render.filepath = f"{out}/{name}.jpg"
    t = time.time(); bpy.ops.render.render(write_still=True); times[name] = round(time.time() - t, 1)
    print("RENDER", name, times[name], "s")
print("TIMES", times)
