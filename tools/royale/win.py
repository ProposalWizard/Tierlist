"""The place the win screen happens in: a pitch somebody has just broken into, late sun through the hole. Drawn once with real light from one spot; the game lays that picture over the same shapes, so the camera can move.
   python tools/royale/win.py <out folder> [small]   ->  win-set.webp, win-sky.webp (what metal reflects), win.glb (the shapes), win.json"""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, bmesh; from mathutils import Vector, Matrix; import clay; from clay import *; from PIL import Image
out = sys.argv[1]; SMALL = "small" in sys.argv; os.makedirs(out, exist_ok=True); reset(); R = random.Random(5); SET = []; s = bpy.context.scene; HOLE = 0.6
RED, CREAM, BLUE = "#b3261e", "#e9dcc0", "#2b5c9a"
def put(bm, mat, col, keep=True, jit=0.1, bev=0.02):
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect="EDGES")
    me = bpy.data.meshes.new("w"); bm.to_mesh(me); bm.free(); c = hexa(col) * (1 + R.uniform(-jit, jit)); a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.tile([*c, 1], len(me.vertices)).astype(F32)); me.materials.append(material(mat)); o = bpy.data.objects.new("w", me); s.collection.objects.link(o)
    if keep: SET.append(o)
    return o
def box(x, y, z, w, d, h, mat, col, rx=0, ry=0, rz=0, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, z)) @ Matrix([[*map(float, r), 0] for r in rot(rx, ry, rz)] + [[0, 0, 0, 1]]) @ Matrix.Diagonal((w, d, h, 1)), verts=bm.verts); k.setdefault("bev", min(0.02, min(w, d, h) * 0.18)); return put(bm, mat, col, **k)
def pole(a, b, r, mat, col, n=10):
    a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=(b - a).length); bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4(), verts=bm.verts); return put(bm, mat, col, bev=0)
# the grass: mown stripes, mud where they ran in, lumps
bpy.ops.mesh.primitive_grid_add(x_subdivisions=90, y_subdivisions=70, size=1); g = bpy.context.object; g.scale = (34, 24, 1); g.location = (0, 2, 0); bpy.ops.object.transform_apply(location=True, scale=True)
for v in g.data.vertices: x, y = v.co.x, v.co.y; path = math.exp(-((x - HOLE * (1 if y > 2 else 0.5)) / 1.5) ** 2); v.co.z = 0.05 * (math.sin(x * 2.1 + y) * math.sin(y * 1.7 - x * 0.6)) * (0.35 + path) - 0.05 * path
m = bpy.data.materials.new("turf"); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.9; co = N("ShaderNodeTexCoord"); sep = N("ShaderNodeSeparateXYZ"); L(co.outputs["Object"], sep.inputs[0])
def noise_(sc, det=8, rough=0.6): n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = sc; n.inputs["Detail"].default_value = det; n.inputs["Roughness"].default_value = rough; L(co.outputs["Object"], n.inputs["Vector"]); return n.outputs[0]
def math_(op, a, b_, c=None): n = N("ShaderNodeMath"); n.operation = op; [L(v, n.inputs[i]) if not isinstance(v, (int, float)) else setattr(n.inputs[i], "default_value", v) for i, v in enumerate((a, b_) + ((c,) if c is not None else ()))]; return n.outputs[0]
def mix_(f, a, b_): n = N("ShaderNodeMix"); n.data_type = "RGBA"; [L(v, n.inputs[i]) if not isinstance(v, (tuple, float)) else setattr(n.inputs[i], "default_value", v) for i, v in ((0, f), (6, a), (7, b_))]; return n.outputs[2]
stripe = math_("GREATER_THAN", math_("SINE", math_("MULTIPLY", sep.outputs[0], 1.9), 0.0), 0.0); fine = noise_(40, 6); grass = mix_(stripe, (0.075, 0.15, 0.022, 1), (0.125, 0.225, 0.035, 1)); grass = mix_(math_("MULTIPLY", fine, 0.8), grass, (0.16, 0.24, 0.05, 1))
d = math_("DIVIDE", math_("SUBTRACT", sep.outputs[0], HOLE * 0.8), 1.7); path = math_("SUBTRACT", 1.0, math_("MULTIPLY", d, d)); mud = math_("SMOOTH_MIN", math_("MULTIPLY_ADD", noise_(1.3), 2.6, math_("MULTIPLY_ADD", path, 0.55, -1.25)), 1.0, 0.1); L(mix_(mud, grass, mix_(noise_(6), (0.05, 0.028, 0.014, 1), (0.13, 0.078, 0.042, 1))), b.inputs["Base Color"]); q = N("ShaderNodeBump"); q.inputs["Strength"].default_value = 1; q.inputs["Distance"].default_value = 0.05; L(math_("ADD", noise_(9), math_("MULTIPLY", fine, 0.6)), q.inputs["Height"]); L(q.outputs[0], b.inputs["Normal"]); g.data.materials.append(m); SET.append(g)
if not SMALL:   # blades, for the picture only
    bm = bmesh.new(); bm.from_mesh(g.data); bm.free(); n = 70000; X = np.random.default_rng(2).random((n, 2)) * (22, 13) + (-11, -7.5); k = np.exp(-((X[:, 0] - HOLE * 0.8) / 1.25) ** 2); X = X[np.random.default_rng(3).random(len(X)) > k * 0.92]; n = len(X); r = np.random.default_rng(4); h = r.uniform(0.05, 0.13, n); D = r.normal(0, 0.04, (n, 2)); P = np.zeros((n, 3, 3)); P[:, :, :2] = X[:, None]; P[:, 1, :2] += D * 0.4; P[:, 2, :2] += D; P[:, 1, 2] = h * 0.6; P[:, 2, 2] = h; P[:, 0, 2] = -0.05; hc = bpy.data.hair_curves.new("h"); hc.add_curves([3] * n); hc.points.foreach_set("position", P.astype(F32).ravel()); hc.points.foreach_set("radius", np.tile([0.009, 0.007, 0.001], n).astype(F32)); a = hc.attributes.new("Col", "FLOAT_COLOR", "CURVE"); c = np.ones((n, 4)); c[:, :3] = np.array([0.1, 0.19, 0.035]) * r.uniform(0.6, 1.5, (n, 1)) * np.array([1, 1, 1]) + r.uniform(0, 0.05, (n, 1)) * np.array([1, 0.6, 0]); a.data.foreach_set("color", c.astype(F32).ravel()); hc.materials.append(material("hair")); s.collection.objects.link(bpy.data.objects.new("h", hc))
# painted line across the front, and the back wall of boards with a hole knocked through it
for i in range(-9, 10):
    x = i * 1.7; gone = abs(x - HOLE) < 1.9; col = (RED, CREAM, BLUE, "#d79a2c")[i % 4]
    if not gone: box(x, 3.6, 0.5, 1.66, 0.09, 0.95, "cloth" if 0 else "leather", col); pole((x - 0.83, 3.72, 0), (x - 0.83, 3.72, 1.08), 0.05, "metal", "#8b979b")
for a, b_, c, d in ((-1.5, 2.7, 0.5, 0.55), (1.9, 2.9, 1.1, -0.7), (0.4, 2.1, -0.35, 1.9)): box(HOLE + a, b_, 0.12 + abs(c) * 0.16, 1.6, 0.09, 0.9, "leather", R.choice((RED, CREAM)), rx=1.25, ry=c * 0.35, rz=d)
# the stand: steps, seats, a roof on posts
for r in range(8):
    y, z = 4.6 + r * 0.8, 0.6 + r * 0.5; w = 15.5
    for side in (-1, 1): x0 = HOLE + side * (1.15 + 0.2 * r + R.uniform(-0.25, 0.25)); x1 = side * w; box((x0 + x1) / 2, y, z / 2, abs(x1 - x0), 0.8, z, "brick", "#9a958a", jit=0.05)
    for i in range(-24, 25):
        x = i * 0.6
        if abs(x - HOLE) < 1.5 + 0.2 * r or R.random() < 0.05: continue
        q = R.random() < 0.08; col = BLUE if (i // 6) % 3 else CREAM; box(x, y + 0.08, z + 0.2, 0.46, 0.42, 0.05, "rubber", col, rx=0.9 if q else 0.08, bev=0.012); box(x, y + 0.29, z + 0.44, 0.46, 0.05, 0.42, "rubber", col, rx=-0.15, bev=0.012)
for x in (-7.6, -2.9, 4.0, 8.9): pole((x, 7.4, 0), (x, 7.4, 6.6), 0.11, "metal", "#5f6b70", 12)
for i in range(-22, 23):
    x = i * 0.75; near = abs(x - HOLE); drop = 0 if near > 2.6 else (2.6 - near)
    if near < 1.3: continue
    c = BLUE if (i // 2) % 2 else CREAM; box(x, 8.2, 6.75 + 0.06 * (i % 2) - drop * 0.5, 0.74, 7.4, 0.05, "metal", c, rx=0.1 - drop * 0.07, ry=(1 if x > HOLE else -1) * drop * 0.3, rz=drop * 0.1 * (1 if x > HOLE else -1)); near > 2.0 and box(x, 4.5, 6.3 - drop * 0.4, 0.74, 0.07, 0.62, "leather", c, ry=(1 if x > HOLE else -1) * drop * 0.35)
for a, b_ in (((-1.9, 5.0, 5.9), (-0.3, 6.2, 4.3)), ((3.1, 6.0, 5.9), (1.9, 6.6, 3.9)), ((3.2, 8.6, 6.0), (1.3, 9.0, 4.9))): pole(a, b_, 0.06, "metal", "#6d5a4c")
# behind it a brick wall, and the hole they came in by
for z in range(22):
    for i in range(-15, 16):
        x = i * 0.9 + (0.45 if z % 2 else 0); e = ((x - HOLE) / 1.75) ** 2 + ((z * 0.3 - 1.0) / 2.5) ** 2
        if e < 1 + 0.22 * R.random() or z * 0.3 > 6.3: continue
        box(x, 11.2, z * 0.3 + 0.15, 0.88, 0.45, 0.285, "brick", R.choice(("#a14a2e", "#8f4029", "#b25a38")), bev=0.015)
for i in range(190): a = R.uniform(0, 6.28); d = abs(R.gauss(0, 1)); y = 2.0 + R.random() * 9; x = HOLE + R.gauss(0, 0.62 + 0.08 * (12 - y)); k = R.uniform(0.5, 1.1); box(x, y, 0.06 * k + (0.12 if R.random() < 0.3 else 0), 0.3 * k, 0.17 * k, 0.13 * k, "brick", R.choice(("#a14a2e", "#8f4029", "#b25a38", "#9a958a")), rx=R.uniform(-0.6, 0.6), ry=R.uniform(-0.5, 0.5), rz=a, bev=0.012)
for i in range(14): x, y = R.uniform(-7.5, 7.5), R.uniform(-0.5, 4.4); (abs(x) > 2.4 or y > 2.6) and box(x, y, 0.05, R.uniform(0.5, 1.3), 0.13, 0.05, "leather", "#a77a48", rz=R.uniform(0, 3), ry=R.uniform(-0.12, 0.12))
# a bent goal to one side
G = lambda x, y, z: (-6.0 + x, 2.2 + y, z)
pole(G(0, 0, 0), G(0.25, 0, 2.35), 0.07, "metal", "#dfe2dc"); pole(G(0.25, 0, 2.35), G(2.1, 0.1, 1.95), 0.07, "metal", "#dfe2dc"); pole(G(2.1, 0.1, 1.95), G(3.7, 0.3, 2.2), 0.07, "metal", "#dfe2dc"); pole(G(3.75, 0.3, 0), G(3.7, 0.3, 2.2), 0.07, "metal", "#dfe2dc")
pole((6.4, 4.2, 0), (6.9, 4.1, 1.7), 0.035, "leather", "#d8c08c")
# beyond the hole: sky and far trees
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=22); bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"), verts=bm.verts); bmesh.ops.scale(bm, vec=(3, 1, 1), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 30, 12), verts=bm.verts); sky = put(bm, "plain", "#ffffff", bev=0, jit=0); mt = bpy.data.materials.new("sky"); mt.use_nodes = True; t = mt.node_tree; t.nodes.clear(); e = t.nodes.new("ShaderNodeEmission"); ge = t.nodes.new("ShaderNodeNewGeometry"); se = t.nodes.new("ShaderNodeSeparateXYZ"); ra = t.nodes.new("ShaderNodeValToRGB"); o_ = t.nodes.new("ShaderNodeOutputMaterial"); mr = t.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = 1; mr.inputs[2].default_value = 16; t.links.new(ge.outputs["Position"], se.inputs[0]); t.links.new(se.outputs[2], mr.inputs[0]); t.links.new(mr.outputs[0], ra.inputs[0]); el = ra.color_ramp.elements; el[0].color = (1.0, 0.42, 0.12, 1); el[1].color = (0.13, 0.27, 0.6, 1); t.links.new(ra.outputs[0], e.inputs[0]); e.inputs[1].default_value = 1.5; t.links.new(e.outputs[0], o_.inputs[0]); sky.data.materials[0] = mt
from win_light import SUN, light; light(); l = bpy.data.lights.new("h", "AREA"); l.energy = 2600; l.size = 3.2; l.color = (1, 0.62, 0.3); o = bpy.data.objects.new("h", l); o.location = (HOLE, 13.5, 3.4); o.rotation_euler = (Vector((0, 1, 0.3))).to_track_quat("Z", "Y").to_euler(); s.collection.objects.link(o)
s.view_settings.exposure = 0.55; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0.38; EYE, AT, FOV, AS = (0, -8.6, 2.1), (0, 3, 2.5), 62, 1.6
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(cam); s.camera = cam; cam.location = EYE; cam.rotation_euler = (Vector(EYE) - Vector(AT)).to_track_quat("Z", "Y").to_euler(); cam.data.sensor_fit = "VERTICAL"; cam.data.angle_y = math.radians(FOV); s.render.film_transparent = False
H = 400 if SMALL else 1440; s.render.resolution_x, s.render.resolution_y = int(H * AS), H; clay.snap(f"{out}/win-set.png", 12 if SMALL else 40); im = Image.open(f"{out}/win-set.png").convert("RGB"); a = np.array(im).astype(float)
from PIL import ImageFilter; k = H / 1440; hot = Image.fromarray(np.clip((a - 168) * 2.2, 0, 255).astype(np.uint8)); glow = sum(np.array(hot.filter(ImageFilter.GaussianBlur(r * k))).astype(float) * w for r, w in ((18, 0.18), (60, 0.2), (190, 0.28))); a = 255 - (255 - a) * (255 - np.clip(glow * np.array([1.0, 0.8, 0.5]), 0, 255)) / 255; a = np.clip((a / 255) ** 0.94 * 255, 0, 255); Image.fromarray(a.astype(np.uint8)).save(f"{out}/win-set.webp", quality=82, method=6)
c2 = bpy.data.objects.new("c2", bpy.data.cameras.new("c2")); s.collection.objects.link(c2); s.camera = c2; c2.location = (0, -1, 2); c2.rotation_euler = (math.pi / 2, 0, 0); c2.data.type = "PANO"; c2.data.panorama_type = "EQUIRECTANGULAR"; s.render.resolution_x, s.render.resolution_y = 512, 256; clay.snap(f"{out}/win-sky.png", 24); Image.open(f"{out}/win-sky.png").convert("RGB").save(f"{out}/win-sky.webp", quality=88)
# the shapes alone
json.dump(dict(eye=EYE, at=AT, fov=FOV, aspect=AS, sun=SUN), open(f"{out}/win.json", "w"))
for o in bpy.context.scene.objects: o.select_set(False)
def plain(o, name): o.data.materials.clear(); [o.data.color_attributes.remove(a) for a in list(o.data.color_attributes)]; o.name = name
bpy.context.view_layer.objects.active = SET[0]; [o.select_set(True) for o in SET + [sky]]; bpy.ops.object.join(); st = bpy.context.object; plain(st, "set"); d = st.modifiers.new("d", "DECIMATE"); d.decimate_type = "DISSOLVE"; d.angle_limit = 0.03; bpy.ops.object.modifier_apply(modifier="d")
bpy.ops.export_scene.gltf(filepath=f"{out}/win.glb", use_selection=True, export_normals=False, export_texcoords=False, export_materials="NONE"); print("win.glb", os.path.getsize(f"{out}/win.glb") // 1024, "KB", sum(len(p.vertices) - 2 for p in st.data.polygons), "triangles")
