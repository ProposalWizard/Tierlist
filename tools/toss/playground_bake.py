"""School Playground, step 2b. The soft light, kept per point:
   light r, g, b   the blue sky, and the sun after it has bounced
   light a         the classroom globes and corridor tubes (their brightness only; the game knows their colour and can turn them up)
   tint a          1 = out of doors, where frost settles
and small pictures: ground.png (soft light on the yard from above), pano.png (what shiny things see). The sun itself is not here:
the game draws its own sun shadow of the whole set once, so it stays sharp close up.
"""
import json, math, time
import numpy as np
import bpy
from PIL import Image
from kit import b3, unit, Glb
from bake import soft, harmonics, smooth_points

LMAX, LAMPMAX = 6.0, 6.0
NOBAKE = ("glass", "glow", "ground")
INDOORS = ("i", "h")
enc = lambda l, m=LMAX: np.sqrt(np.clip(l / m, 0, 1))

def bake_all(g):
    SC, OBJ, WORK, sl, BG, LAMPS, SUN_E = (g[k] for k in ("SC", "OBJ", "WORK", "sl", "BG", "LAMPS", "SUN_E")); q = float(g["sys"].argv[4]) if len(g["sys"].argv) > 4 else 1.0; vl = bpy.context.view_layer
    names = [n for n, o in OBJ.items() if o and n.split("@")[0] not in NOBAKE]
    for n, o in OBJ.items():
        if n.startswith("glow"): o.hide_render = True
    def lights(sky, sun, lamp):
        BG.inputs[1].default_value = g["SKY_GAIN"] if sky else 0; sl.energy = SUN_E if sun else 0
        for l in LAMPS: l.data.energy = l.data["e"] if lamp else 0
    def pick(objs):
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs: o.select_set(True)
        vl.objects.active = objs[0]
    def points(label, samples, passes, ns):
        SC.cycles.samples = max(8, int(samples * q)); t = time.time()
        for n in ns:
            me = OBJ[n].data; a = me.color_attributes.get("bake") or me.color_attributes.new("bake", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = a; me.color_attributes.render_color_index = list(me.color_attributes).index(a)
        pick([OBJ[n] for n in ns]); bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, target="VERTEX_COLORS"); r = {}
        for n in ns: a = np.zeros(len(OBJ[n].data.vertices) * 4, np.float32); OBJ[n].data.color_attributes["bake"].data.foreach_get("color", a); r[n] = a.reshape(-1, 4)[:, :3]
        print(label, f"{time.time() - t:.0f}s", flush=True); return r
    lights(1, 0, 0); sky = points("sky", 420, {"DIRECT", "INDIRECT"}, names); lights(0, 1, 0); bounce = points("sun bounced", 420, {"INDIRECT"}, names)
    near = [n for n in names if n.split("@")[1] in INDOORS + ("s", "a", "n")]; lights(0, 0, 1); lamp = points("lamps", 260, {"DIRECT", "INDIRECT"}, near)
    np.savez_compressed(f"{WORK}/out/points.npz", **{f"{n}|soft": sky[n] + bounce[n] for n in names}, **{f"{n}|lamp": lamp[n] for n in near}); write(g)

    Y = g["Y_"]; (x0, x1), (z0, z1) = Y["x"], Y["z"]; gw = 380; gh = round(gw * (z1 - z0) / (x1 - x0)); OBJ["ground@g"].hide_render = True
    me = bpy.data.meshes.new("gp"); me.from_pydata([tuple(b3(c)) for c in ((x0, .012, z1), (x1, .012, z1), (x1, .012, z0), (x0, .012, z0))], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="uv")
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    o = bpy.data.objects.new("gp", me); SC.collection.objects.link(o); im = bpy.data.images.new("gp", gw, gh, float_buffer=True); im.colorspace_settings.name = "Non-Color"; m = bpy.data.materials.new("gp"); m.use_nodes = True; nd = m.node_tree.nodes.new("ShaderNodeTexImage"); nd.image = im; m.node_tree.nodes.active = nd; m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0; me.materials.append(m)
    for k in ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_camera"): setattr(o, k, False)
    def flat(label, samples, passes): t = time.time(); SC.cycles.samples = max(4, int(samples * q)); pick([o]); bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, target="IMAGE_TEXTURES", margin=2, use_clear=True); a = np.empty(gw * gh * 4, np.float32); im.pixels.foreach_get(a); print(label, f"{time.time() - t:.0f}s", flush=True); return a.reshape(gh, gw, 4)[::-1, :, :3].copy()
    lights(1, 0, 0); a = flat("ground sky", 200, {"DIRECT", "INDIRECT"}); lights(0, 1, 0); a += flat("ground bounce", 200, {"INDIRECT"}); a = soft(a, 1.2)
    S, A = g["S_"], g["A_"]; X = x0 + (np.arange(gw) + .5) / gw * (x1 - x0); Z = z0 + (np.arange(gh) + .5) / gh * (z1 - z0); XX, ZZ = np.meshgrid(X, Z); far = a[(ZZ > -2) & (ZZ < 6) & (abs(XX) < 6)].mean(0)
    a[(XX < S["x"][1]) & (ZZ < S["z"][1])] = far * .8; Image.fromarray((enc(a) * 255).round().astype(np.uint8)).save(f"{WORK}/out/ground.png") # under the buildings: what the roof gets

    bpy.data.objects.remove(o, do_unlink=True); OBJ["ground@g"].hide_render = False
    for n, ob in OBJ.items():
        if n.startswith("glow"): ob.hide_render = False
    def ball_view(name, at, samples):
        cam = bpy.data.cameras.new(name); cam.type = "PANO"
        try: cam.panorama_type = "EQUIRECTANGULAR"
        except AttributeError: cam.cycles.panorama_type = "EQUIRECTANGULAR"
        co = bpy.data.objects.new(name, cam); SC.collection.objects.link(co); co.location = b3(at); co.rotation_euler = (math.pi / 2, 0, 0); SC.camera = co; SC.render.resolution_x, SC.render.resolution_y = 256, 128; SC.cycles.samples = max(16, int(samples * q)); SC.cycles.use_denoising = True; SC.render.image_settings.file_format = "OPEN_EXR"; SC.render.image_settings.color_depth = "32"; SC.render.filepath = f"{WORK}/out/{name}.exr"
        with g["quiet"](): bpy.ops.render.render(write_still=True)
        i = bpy.data.images.load(f"{WORK}/out/{name}.exr"); p = np.empty(256 * 128 * 4, np.float32); i.pixels.foreach_get(p); print(name, flush=True); return p.reshape(128, 256, 4)[::-1, :, :3].copy()
    lights(1, 1, 1); pano = ball_view("pano", [.6, 1.1, 1.4], 260); room = ball_view("room", [-1.7, 2.5, -8.1], 260); hall = ball_view("hall", [-7.5, 1.2, -8.3], 260)
    Image.fromarray((np.sqrt(np.clip(pano / 16, 0, 1)) * 255).round().astype(np.uint8)).save(f"{WORK}/out/pano.png")
    num = lambda p: harmonics(np.minimum(p, 24)).round(4).tolist()
    json.dump({"lmax": LMAX, "sunE": SUN_E, "sunCol": list(sl.color), "sunward": g["SUNWARD"].tolist(), "tints": 1.6, "sh": num(pano), "room": num(room), "hall": num(hall), "panoMax": 16}, open(f"{WORK}/out/light.json", "w"), indent=1); print("baked", flush=True)

def write(g):
    """The shapes with their light, as one file. Run alone (playground.py ... write) after a change that moved no points."""
    d = np.load(f"{g['WORK']}/out/points.npz"); glb = Glb()
    for n, b in g["BAGS"].items():
        a = b.arrays(); kind, zone = n.split("@")
        if a is None: continue
        P, N, U, Fc, C = a; C = C.copy(); C[:, :3] = C[:, :3] / 1.6; C[:, 3] = 0 if zone in INDOORS else 1; light = np.zeros((len(P), 4))
        if f"{n}|soft" in d:
            assert len(d[f"{n}|soft"]) == len(P), f"{n} has changed: bake again"; light[:, :3] = enc(smooth_points(P, N, d[f"{n}|soft"]))
            if f"{n}|lamp" in d: light[:, 3] = enc(smooth_points(P, N, d[f"{n}|lamp"])[:, :1], LAMPMAX)[:, 0]
        glb.mesh(n, kind, P, N, U, Fc, C, light)
    glb.save(f"{g['WORK']}/out/playground_raw.glb"); print("written", flush=True)
