"""The keeper: our own 3D footballer in a keeper's kit and gloves, six saves. python keeper.py outdir px spp pose[,pose] [noball]"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../..")); sys.path.insert(0, REPO + "/tools/blender-footballer/scripts")
import numpy as np, bpy
from mathutils import Vector, Quaternion, Matrix
import fb, kit
out, px, spp, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(","); noball = "noball" in sys.argv
bpy.ops.wm.open_mainfile(filepath=REPO + "/tools/blender-footballer/footballer.blend")
D = bpy.data; arm = D.objects["Rig"]; body = D.objects["SuperHero_Male"]; arm.animation_data_clear()
for n in ("Ball", "Cam", "Cam.001", "Cam.002", "Crest", "Number", "Fill", "Key", "RimL", "RimR", "Top", "Ground"):
    if n in D.objects: D.objects.remove(D.objects[n])
s = bpy.context.scene; s.use_nodes = False if hasattr(s, "use_nodes") else None
for vl in s.view_layers: vl.use = True
s.render.engine = "CYCLES"; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"; s.render.film_transparent = True
s.render.use_compositing = False; s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("TH", 2)); s.render.resolution_x = s.render.resolution_y = px; s.render.resolution_percentage = 100
s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"; s.render.image_settings.color_depth = "8"
s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .55
if not s.world: s.world = D.worlds.new("w")
s.world.use_nodes = True; bg = [n for n in s.world.node_tree.nodes if n.type == "BACKGROUND"][0]
for l in list(bg.inputs[0].links): s.world.node_tree.links.remove(l)
bg.inputs[0].default_value = (.10, .20, .5, 1); bg.inputs[1].default_value = .35
SH, TR = (.95, .105, .012), (.015, .018, .028)
# the kit: orange top with long sleeves, black shorts, orange socks
cloth = kit.mat("kCloth", SH, .55, .35, sheen=.4); dark = kit.mat("kDark", TR, .5, .4, sheen=.3); latex = kit.mat("kLatex", (.86, .88, .90), .45, .4); back = kit.mat("kBack", (.03, .04, .06), .4, .5)
def paint(o, m):
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))
paint(D.objects["Shirt"], cloth); paint(D.objects["Shorts"], dark); paint(D.objects["Socks"], cloth); paint(D.objects["Boots"], kit.mat("kBoot", (.78, 1.0, .06), .3, .5, coat=.4))
# sleeves and gloves are cut out of the body itself: the arm as tight cloth, the hand puffed up
me = body.data; print("MODS", [(m.type, m.name) for m in body.modifiers], "MATS", len(me.materials), "ATTR", [(a.name, a.domain, a.data_type) for a in me.attributes][:12]); gn = {g.index: g.name for g in body.vertex_groups}; top = []
for v in me.vertices:
    g = max(v.groups, key=lambda q: q.weight, default=None); top.append(gn[g.group] if g else "")
wx = abs(arm.data.bones["hand_l"].head_local.x); ex = abs(arm.data.bones["upperarm_l"].head_local.x); zz = arm.data.bones["hand_l"].head_local.z; print("WRIST", wx, "SHOULDER", ex, zz)
co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); hand = (np.abs(co[:, 0]) > wx - .012) & (co[:, 2] > 1.0); sleeve = (np.abs(co[:, 0]) > ex + .02) & (co[:, 2] > 1.0) & ~hand; no = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("normal", no); no = no.reshape(-1, 3)
co[hand] += no[hand] * .0105; co[sleeve] += no[sleeve] * .006; me.vertices.foreach_set("co", co.ravel())
k0 = len(me.materials); [me.materials.append(m) for m in (cloth, latex, back)]
for p in me.polygons:
    vs = list(p.vertices); h, a = hand[vs].mean(), sleeve[vs].mean()
    if h > .5: p.material_index = k0 + (1 if p.normal.z < .1 else 2)      # palm down in the rest pose
    elif a > .5: p.material_index = k0
me.update(); print("HAND", hand.sum(), "SLEEVE", sleeve.sum(), "of", len(top), sorted(set(top))[:6], "K0", k0, np.bincount([p.material_index for p in me.polygons]), [m.name if m else None for m in me.materials])
def round_neck():
    """The shirt has a wide scoop: carry its edge up over the chest and shoulders to the bottom of the neck."""
    import bmesh
    from mathutils.kdtree import KDTree
    sh = D.objects["Shirt"]; bm = bmesh.new(); bm.from_mesh(sh.data); dl = bm.verts.layers.deform.verify()
    left = {e for e in bm.edges if e.is_boundary}; loops = []
    while left:
        e = left.pop(); v0, v = e.verts; loop = [v0, v]
        while v is not v0:
            n = next((x for x in v.link_edges if x in left), None)
            if not n: break
            left.discard(n); v = n.other_vert(v); loop.append(v)
        loops.append(loop[:-1] if loop[0] is loop[-1] else loop)
    M = sh.matrix_world; Mi = M.inverted(); loop = max((l for l in loops if len(l) > 12), key=lambda l: sum((M @ v.co).z for v in l) / len(l)); print("NECK LOOP", len(loop), [len(l) for l in loops])
    kd = KDTree(len(me.vertices)); [kd.insert(body.matrix_world @ v.co, v.index) for v in me.vertices]; kd.balance(); names = {g.name: g.index for g in sh.vertex_groups}
    Bi = body.matrix_world.inverted(); rings = [loop]; N = 7; c0 = Vector((0, .035, 0))
    def skin(q, lift):
        ok, p, no_, _ = body.closest_point_on_mesh(Bi @ q); return body.matrix_world @ (p + no_ * lift)
    ends = []
    for v in loop:
        w = M @ v.co; d = Vector((w.x, w.y - c0.y, 0)).normalized(); ends.append(skin(Vector((d.x * .066, c0.y + d.y * .066, 1.538 + d.y * .030)), .008))
    for k in range(1, N + 1):
        ring = []
        for v, end in zip(loop, ends):
            t = k / N; p = skin((M @ v.co).lerp(end, t), .0085 + (.004 if k >= N - 1 else 0)); n = bm.verts.new(Mi @ p); _, i, _ = kd.find(p)
            for g in me.vertices[i].groups:
                nm = gn[g.group]
                if nm not in names: names[nm] = sh.vertex_groups.new(name=nm).index
                n[dl][names[nm]] = g.weight
            ring.append(n)
        rings.append(ring)
    for k in range(N):
        for i in range(len(loop)):
            j = (i + 1) % len(loop); f = bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i])); f.smooth = True; f.material_index = 1 if k == N - 1 else 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(sh.data); bm.free(); sh.data.materials.append(back); sh.data.update()
round_neck()
F = lambda c, t=8: {**fb.fingers("l", c, thumb=t), **fb.fingers("r", c, thumb=t)}
def P(fk, ik, tilt, ball, loc=None): return dict(fk=fk, ik=ik, tilt=tilt, ball=ball, loc=loc)
LEGS = dict(high={"thigh_l": [("x", 14), ("y", 4)], "calf_l": [("x", 40)], "thigh_r": [("x", -62), ("y", 14)], "calf_r": [("x", 96)], "foot_l": [("x", 38)], "foot_r": [("x", 26)]},
            mid={"thigh_l": [("x", 14), ("y", -2)], "calf_l": [("x", 44)], "thigh_r": [("x", -58), ("y", 26)], "calf_r": [("x", 92)], "foot_l": [("x", 40)], "foot_r": [("x", 30)]},
            up={"thigh_l": [("x", 12), ("y", -5)], "calf_l": [("x", 34)], "thigh_r": [("x", -40), ("y", 6)], "calf_r": [("x", 74)], "foot_l": [("x", 40)], "foot_r": [("x", 30)]},
            stand={"thigh_l": [("x", -30), ("y", -14)], "calf_l": [("x", 48)], "thigh_r": [("x", -30), ("y", 14)], "calf_r": [("x", 48)], "foot_l": [("x", -14)], "foot_r": [("x", -14)]},
            kneel={"thigh_l": [("x", -88), ("y", -30)], "calf_l": [("x", 104)], "thigh_r": [("x", -30), ("y", 30)], "calf_r": [("x", 118)], "foot_l": [("x", -8)], "foot_r": [("x", 44)]})
over = lambda bx, by, bz, g=.125: [("lowerarm_l", (bx + g, by + .03, bz - .115), (bx + .7, .55, 1.75), -90), ("lowerarm_r", (bx - g, by + .03, bz - .115), (bx - .7, .55, 1.75), -90)]
HU = {"hand_l": [("x", -8), ("y", -10)], "hand_r": [("x", -8), ("y", 10)]}
POSES = {
  "rd": P({"thigh_l": [("x", -44), ("y", -20)], "calf_l": [("x", 66)], "thigh_r": [("x", -44), ("y", 20)], "calf_r": [("x", 66)], "foot_l": [("x", -20), ("z", -14)], "foot_r": [("x", -20), ("z", 14)], "spine_01": [("x", 16)], "spine_02": [("x", 10)], "spine_03": [("x", 8)], "Head": [("x", -26)], "hand_l": [("x", -60)], "hand_r": [("x", -60)], **F(14)}, [("lowerarm_l", (.56, -.34, .98), (.62, .5, 1.3), -90), ("lowerarm_r", (-.56, -.34, .98), (-.62, .5, 1.3), -90)], 0, (0, 0, .95), (0, .04, -.17)),
  "rt": P({**LEGS["high"], **HU, "spine_02": [("y", 8)], "spine_03": [("y", 8), ("x", -5)], "Head": [("y", 10), ("x", -16)], "clavicle_l": [("y", -22)], "clavicle_r": [("y", 22)], **F(20)}, over(.12, -.12, 2.09), 44, (.12, -.12, 2.09)),
  "rm": P({**LEGS["mid"], **HU, "spine_02": [("y", 5)], "spine_03": [("y", 6), ("x", -4)], "Head": [("y", 6), ("x", -16)], "clavicle_l": [("y", -22)], "clavicle_r": [("y", 22)], **F(20)}, over(.08, -.12, 2.10), 80, (.08, -.12, 2.10)),
  "rb": P({**LEGS["mid"], **HU, "spine_02": [("y", 4)], "spine_03": [("y", 4), ("x", 2)], "Head": [("y", 2), ("x", -10)], "clavicle_l": [("y", -18)], "clavicle_r": [("y", 20)], **F(20)}, over(.02, -.18, 2.06), 97, (.02, -.18, 2.06)),
  "ct": P({**LEGS["up"], **HU, "spine_03": [("x", -5)], "Head": [("x", -20)], "clavicle_l": [("y", -24)], "clavicle_r": [("y", 24)], **F(20)}, over(0, -.13, 2.10), 4, (0, -.13, 2.10)),
  "cm": P({**LEGS["stand"], "spine_01": [("x", 10)], "spine_02": [("x", 8)], "spine_03": [("x", 8)], "Head": [("x", -6)], "hand_l": [("z", 20), ("x", -50)], "hand_r": [("z", -20), ("x", -50)], **F(30)}, [("lowerarm_l", (.15, -.44, 1.24), (.75, .1, .9), -90), ("lowerarm_r", (-.15, -.44, 1.24), (-.75, .1, .9), -90)], 0, (0, -.50, 1.33)),
  "cb": P({**LEGS["kneel"], "spine_01": [("x", 26)], "spine_02": [("x", 18)], "spine_03": [("x", 14)], "Head": [("x", -40)], "hand_l": [("x", 30), ("z", 16)], "hand_r": [("x", 30), ("z", -16)], **F(24)}, [("lowerarm_l", (.135, -.60, .40), (.8, .1, .7), -90), ("lowerarm_r", (-.135, -.60, .40), (-.8, .1, .7), -90)], 0, (0, -.70, .36), (0, .06, -.44)),
}
kit.area((-3.2, 3.0, 4.2), (0, 0, 1), 1.0, 620, (.93, .97, 1)); kit.area((3.2, 3.0, 4.2), (0, 0, 1), 1.0, 620, (.93, .97, 1)); kit.area((-1.6, -5, 4), (0, 0, 1), 2.0, 330, (.95, .98, 1)); kit.area((0, -2.5, -2.2), (0, 0, 1), 3, 30, (.3, .85, .3))
b = kit.ball((0, 0, 0), .11, rot=(1.15, .35, .5), sub=6); cam = None
for n in names:
    p = POSES[n]; arm.rotation_mode = "XYZ"; arm.rotation_euler = (0, 0, 0); fb.set_pose(arm, dict(fk=p["fk"], ik=p["ik"], loc=p["loc"])); arm.rotation_euler = (0, math.radians(p["tilt"]), 0); bpy.context.view_layer.update()
    w = arm.matrix_world @ Vector(p["ball"]); b.location = w; b.hide_render = noball or n == "rd"
    # the picture is 2.9 m wide; the ball always sits at the same place in it
    ax, az = {"rd": (.5, .52), "rt": (.78, .20), "rm": (.80, .42), "rb": (.80, .62), "ct": (.5, .16), "cm": (.5, .42), "cb": (.5, .74)}[n]; S = 2.9
    c = Vector((w.x + (.5 - ax) * S, -14, w.z + (az - .5) * S))
    if os.environ.get("ZOOM"): S = .62; c = arm.matrix_world @ arm.pose.bones["neck_01"].head + Vector((0, -14, .06))
    if cam: D.objects.remove(cam)
    cam = kit.camera(c, c + Vector((0, 1, 0)), S, 14 + w.y); s.camera = cam; s.render.filepath = f"{out}/k_{n}{'_no' if noball else ''}.png"; bpy.ops.render.render(write_still=True)
