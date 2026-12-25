"""The little men, seen from the high camera: our own 3D footballer in plain grey cloth, every move from every side.
python men.py <mocap-plain.glb> <outdir> [part/parts] [only]   ->  outdir/<move>_<turn>_<frame>.png (light) and _m.png (which cloth is which)
The game paints the shirts, shorts and skin, so one set of pictures makes every man."""
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../.."); sys.path[:0] = [HERE, REPO + "/tools/unsaveable/look", REPO + "/tools/blender-footballer/scripts"]
import numpy as np, bpy
from mathutils import Matrix
import kit
from glb import Glb
src, out = sys.argv[1], sys.argv[2]; part, parts = (int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else "0/1").split("/")); only = sys.argv[4].split(",") if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True)
TILT, PXM, W, H = 40, 92, 2.9, 2.5          # looking down 40 degrees; 92 dots a metre (halved when packed); the picture is 2.9 x 2.5 m
LIFT = {"head": .36, "joy": .30}             # the camera looks this much higher for moves that leave the ground (pack.py takes it off again)
# move: clip, start, end (None = one whole loop), frames, turns (of 9: 0 faces us, 8 faces the goal), keeper kit?
MOVES = {"stand": ("idle", .2, 1.4, 2, 9, 0), "walk": ("walk", 0, None, 8, 9, 0), "jog": ("jog", 0, None, 8, 9, 0), "run": ("sprint", 0, None, 8, 9, 0),
         "kick": ("kick_r", None, None, 6, 9, 0), "head": ("header_stand", None, None, 4, 9, 0), "slide": ("sliding_tackle", None, None, 5, 9, 0), "joy": ("celebrate_fist", .2, 1.9, 4, 3, 0),
         "gset": ("shuffle_l", 0, None, 6, 5, 1), "gdivel": ("dive_left_low", None, None, 7, 1, 1), "gdiveh": ("dive_left_high", None, None, 7, 1, 1), "gclaim": ("catch_chest", None, None, 4, 1, 1)}
g = Glb(src); X = g.extra["clips"]
bpy.ops.wm.open_mainfile(filepath=REPO + "/tools/blender-footballer/footballer.blend"); D = bpy.data; arm = D.objects["Rig"]; body = D.objects["SuperHero_Male"]; arm.animation_data_clear()
for n in ("Ball", "Cam", "Cam.001", "Cam.002", "Crest", "Number", "Fill", "Key", "RimL", "RimR", "Top", "Ground"):
    if n in D.objects: D.objects.remove(D.objects[n])
for b in arm.pose.bones:
    for c in list(b.constraints): b.constraints.remove(c)
s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"; s.render.film_transparent = True; s.render.use_compositing = False
s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("TH", 1)); s.render.resolution_x = round(W * PXM); s.render.resolution_y = round(H * PXM); s.render.resolution_percentage = 100; s.render.use_persistent_data = True
s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"; s.render.image_settings.color_depth = "8"; s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"; s.view_settings.exposure = 0; s.cycles.max_bounces = 3
if not s.world: s.world = D.worlds.new("w")
s.world.use_nodes = True; bg = [n for n in s.world.node_tree.nodes if n.type == "BACKGROUND"][0]
for l in list(bg.inputs[0].links): s.world.node_tree.links.remove(l)
# plain cloth, and flat colours that say which part is which: shirt red, shorts and socks green, skin blue, hair (a keeper's gloves) white
cloth, skin, hair, boot = kit.mat("rCloth", (.8, .8, .8), .7, .25, sheen=.3), kit.mat("rSkin", (.72, .72, .72), .45, .5), kit.mat("rHair", (.6, .6, .6), .6, .4), kit.mat("rBoot", (.05, .05, .06), .35, .5)
flat = {k: kit.mat("f" + k, (0, 0, 0), 1, 0, emit=c, power=1) for k, c in {"shirt": (1, 0, 0), "low": (0, 1, 0), "skin": (0, 0, 1), "hair": (1, 1, 1), "none": (0, 0, 0)}.items()}
WEAR = {"Shirt": (cloth, "shirt"), "Shorts": (cloth, "low"), "Socks": (cloth, "low"), "Boots": (boot, "none"), "Eyes": (boot, "none"), "Eyebrows": (hair, "hair"), "Hair_SimpleParted": (hair, "hair")}
me = body.data; co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); wx = abs(arm.data.bones["hand_l"].head_local.x); ex = abs(arm.data.bones["upperarm_l"].head_local.x)
hand = (np.abs(co[:, 0]) > wx - .012) & (co[:, 2] > 1.0); sleeve = (np.abs(co[:, 0]) > ex + .02) & (co[:, 2] > 1.0) & ~hand; part_of = np.array([2 if hand[list(p.vertices)].mean() > .5 else 1 if sleeve[list(p.vertices)].mean() > .5 else 0 for p in me.polygons], np.int32)
def dress(o, mats, idx=None):
    o.data.materials.clear(); [o.data.materials.append(m) for m in mats]; o.data.polygons.foreach_set("material_index", idx if idx is not None else np.zeros(len(o.data.polygons), np.int32)); o.data.update()
def look(flat_, keeper):
    for n, (m, f) in WEAR.items(): dress(D.objects[n], [flat[("none" if keeper and f == "hair" else f)] if flat_ else (boot if keeper and f == "hair" else m)])
    dress(body, [flat["skin"], flat["shirt"], flat["hair"]] if flat_ else [skin, cloth, cloth], part_of if keeper else None)
    bg.inputs[0].default_value = (.42, .58, 1, 1); bg.inputs[1].default_value = 0 if flat_ else .20; s.cycles.samples = 5 if flat_ else 18; s.cycles.use_denoising = not flat_
    for l in LAMPS: l.hide_render = flat_
LAMPS = [kit.area((x, y, 9), (0, 0, .8), 2.2, p, c) for x, y, p, c in ((-8, 8, 1750, (.95, .98, 1)), (8, 8, 1750, (.95, .98, 1)), (-9, -7, 760, (1, .99, .96)), (9, -7, 760, (1, .99, .96)))]
a = math.radians(TILT); cam = bpy.data.cameras.new("c"); co_ = bpy.data.objects.new("c", cam); s.collection.objects.link(co_); s.camera = co_; cam.type = "ORTHO"; cam.ortho_scale = W; cam.clip_end = 200
aim = np.array([0, 0, .62]); co_.location = aim + np.array([0, -math.cos(a) * 30, math.sin(a) * 30]); co_.rotation_euler = (math.radians(90 - TILT), 0, 0)
C = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float); rest = g.world(); order = [b for b in arm.pose.bones]; RL = {b.name: np.array(arm.data.bones[b.name].matrix_local) for b in order}
def pose(clip, t, turn, hold=True):
    """The clip at time t, standing on the spot (what he moved sideways comes back)."""
    A = g.world(clip, t); P = {}; h = C @ A["pelvis"][:3, 3]; r0 = C @ rest["pelvis"][:3, 3]; off = np.array([h[0] - r0[0], h[1] - r0[1], 0]) if hold else np.zeros(3)
    for b in order:
        n = b.name
        if n not in A: P[n] = (P[b.parent.name] @ np.linalg.inv(RL[b.parent.name]) @ RL[n]) if b.parent else RL[n].copy(); continue
        Ra = A[n][:3, :3] / np.linalg.norm(A[n][:3, :3], axis=0); Rr = rest[n][:3, :3] / np.linalg.norm(rest[n][:3, :3], axis=0); m = np.eye(4); m[:3, :3] = C @ Ra @ Rr.T @ C.T @ RL[n][:3, :3]; m[:3, 3] = C @ A[n][:3, 3] - off; P[n] = m
        if n == "root": P[n] = RL[n].copy()
    for b in order:
        p = b.parent; base = np.linalg.inv(RL[p.name]) @ RL[b.name] if p else RL[b.name]; up = P[p.name] if p else np.eye(4); b.matrix_basis = Matrix(np.linalg.inv(up @ base) @ P[b.name])
    arm.rotation_mode = "XYZ"; arm.rotation_euler = (0, 0, math.radians(turn)); bpy.context.view_layer.update(); return off
def times(move):
    clip, t0, t1, n, _, _ = MOVES[move]; c = X.get(clip, {}); d = g.dur(clip); hit = c.get("contact") or c.get("ball") or d * .45
    if move in ("walk", "jog", "run", "gset"): return [d * i / n for i in range(n)], hit
    if move == "kick": return [hit + x for x in (-.30, -.18, -.07, 0, .12, .30)], hit
    if move == "head": return [hit + x for x in (-.22, -.09, 0, .16)], hit
    if move == "slide": return [hit + x for x in (-.30, -.12, 0, .22, .5)], hit
    if move in ("gdivel", "gdiveh"): return [hit + x for x in (-.42, -.28, -.16, -.06, .04, .2, .5)], hit
    if move == "gclaim": return [max(0, hit + x) for x in (-.3, -.1, 0, .25)], hit
    return [t0 + (t1 - t0) * i / n for i in range(n)], hit
if __name__ == "__main__":
    todo = [(m, k, i, t) for m, v in MOVES.items() for k in range(v[4]) for i, t in enumerate(times(m)[0])]; todo = [x for x in todo if not only or x[0] in only]; print(len(todo), {m: round(times(m)[1], 2) for m in MOVES if m[0] in "khsg"}, flush=True); import json
    if part == 0: json.dump({m: [[round(float(x), 3) for x in pose(MOVES[m][0], t, 0)] for t in times(m)[0]] for m in ("gdivel", "gdiveh", "slide")}, open(out + "/travel.json", "w"))
    for flat_ in (False, True):
        for keep in (0, 1):
            job = [x for q, x in enumerate(todo) if MOVES[x[0]][5] == keep and q % parts == part]
            if job: look(flat_, keep)
            for m, k, i, t in job:
                f = f"{out}/{m}_{k}_{i}{'_m' if flat_ else ''}.png"
                if os.path.exists(f): continue
                co_.location = aim + np.array([0, -math.cos(a) * 30, math.sin(a) * 30 + LIFT.get(m, 0)]); pose(MOVES[m][0], t, k * 22.5); s.render.filepath = f; bpy.ops.render.render(write_still=True)
    print("done", flush=True)
