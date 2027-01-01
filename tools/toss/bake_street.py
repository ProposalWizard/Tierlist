"""The street's light, in Cycles. Four things per point: soft light from the sky (with the sun's bounce), how much sun, and
the light of the lamps on its own, so the game can turn the evening down and the lamps up.
Flat pictures of the ground hold the same three. bake.py has the parts it shares with the garden."""
import json, math, os, time
import numpy as np
import bpy
from PIL import Image
from kit import b3, unit, Glb, to_blender
from bake import enc, harmonics, soft, smooth_points
NOBAKE = ("glass", "glow", "room", "lantern", "lampshade", "flood", "sign"); LMAX = 6.0; RECT = (-9.0, 9.0, -46.0, 19.2)   # a world may say NAME, PANO (where shiny things look from) and RECT (None: no flat pictures of the ground)

def bake_all(g):
    SC, OBJ, BAGS, WORK, SUN, sl, BG, LAMPS = (g[k] for k in ("SC", "OBJ", "BAGS", "WORK", "SUN", "sl", "BG", "LAMPS")); SUNWARD, SUN_E = g["SUNWARD"], g["SUN_E"]; W = g.get("NAME", "street"); RECT = g.get("RECT", globals()["RECT"]); q = float(g["sys"].argv[4]) if len(g["sys"].argv) > 4 else .4; vl = bpy.context.view_layer; gain = g["SKY_GAIN"]
    names = [n for n, o in OBJ.items() if o and n.split("@")[0] not in NOBAKE]
    for n, o in OBJ.items():
        if n.split("@")[0] in NOBAKE: o.hide_render = True
    def lights(sky, sun, lamps):
        BG.inputs[1].default_value = gain if sky else 0; sl.energy = SUN_E * sun
        for l, w in LAMPS: l.energy = w if lamps else 0
    def pick(objs): bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; vl.objects.active = objs[0]
    def attr(me): a = me.color_attributes.get("bake") or me.color_attributes.new("bake", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = a; me.color_attributes.render_color_index = list(me.color_attributes).index(a)
    def points(label, samples, passes):
        SC.cycles.samples = max(8, int(samples * q)); t = time.time(); [attr(OBJ[n].data) for n in names]; pick([OBJ[n] for n in names]); bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, target="VERTEX_COLORS"); r = {}
        for n in names: me = OBJ[n].data; a = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes["bake"].data.foreach_get("color", a); r[n] = a.reshape(-1, 4)[:, :3].copy()
        print(label, f"{time.time() - t:.0f}s", flush=True); return r
    ALL = {"DIRECT", "INDIRECT"}; lights(1, 0, 0); sky = points("sky", 420, ALL); lights(0, 1, 0); bounce = points("bounce", 420, {"INDIRECT"}); lights(0, 0, 1); lamps = points("lamps", 420, ALL)
    save = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(f"{WORK}/out/{W}_{n}.png"); full = SUN_E / math.pi * sl.color[1]
    if RECT: flat_ground(g, RECT, save, lights, pick, full, q)
    lights(0, 1, 0)
    # the sun everywhere: turn every face to it first, so what is measured is only "can it see it"
    white = bpy.data.materials.new("white"); white.use_nodes = True; white.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    for n in names:
        P, N, U, Fc, C = BAGS[n].arrays(); fn = np.cross(P[Fc[:, 1]] - P[Fc[:, 0]], P[Fc[:, 2]] - P[Fc[:, 0]]) @ SUNWARD; Fc = Fc.copy(); Fc[fn < 0] = Fc[fn < 0][:, ::-1]
        me = bpy.data.meshes.new(n + "_s"); k, f = len(P), len(Fc); me.vertices.add(k); me.vertices.foreach_set("co", b3(P).astype(np.float32).ravel()); me.loops.add(f * 3); me.loops.foreach_set("vertex_index", Fc.astype(np.int32).ravel()); me.polygons.add(f); me.polygons.foreach_set("loop_start", np.arange(0, f * 3, 3, dtype=np.int32)); me.update(calc_edges=True); me.normals_split_custom_set_from_vertices(np.tile(b3(SUNWARD), (k, 1)).astype(np.float32).tolist()); me.materials.append(white); OBJ[n].data = me
    seen = points("sun", 96, {"DIRECT"}); sun = {n: np.clip(seen[n][:, 1] / full, 0, 1) for n in names}
    np.savez_compressed(f"{WORK}/out/{W}_points.npz", **{f"{n}|{k}": v for n in names for k, v in (("sky", sky[n] + bounce[n]), ("lamp", lamps[n]), ("sun", sun[n]))}); write(g)
    # what shiny things see, from the middle of the road
    lights(1, 1, 0)
    for n in names: bpy.data.objects.remove(OBJ[n], do_unlink=True); OBJ[n] = to_blender(BAGS[n], g["MATS"][n.split("@")[0]], SC)
    cam = bpy.data.cameras.new("pano"); cam.type = "PANO"
    try: cam.panorama_type = "EQUIRECTANGULAR"
    except AttributeError: cam.cycles.panorama_type = "EQUIRECTANGULAR"
    co = bpy.data.objects.new("pano", cam); SC.collection.objects.link(co); co.location = b3(g.get("PANO", (0, 1.7, .5))); co.rotation_euler = (math.pi / 2, 0, 0); SC.camera = co; SC.render.resolution_x, SC.render.resolution_y = 512, 256; SC.cycles.samples = max(16, int(300 * q)); SC.cycles.use_denoising = True; SC.render.image_settings.file_format = "OPEN_EXR"; SC.render.image_settings.color_depth = "32"; SC.render.filepath = f"{WORK}/out/{W}_pano.exr"
    with g["quiet"](): bpy.ops.render.render(write_still=True)
    im2 = bpy.data.images.load(f"{WORK}/out/{W}_pano.exr"); a = np.empty(512 * 256 * 4, np.float32); im2.pixels.foreach_get(a); pano = a.reshape(256, 512, 4)[::-1, :, :3].copy(); save(np.sqrt(np.clip(pano / 16, 0, 1)), "pano"); sh = harmonics(pano)
    json.dump({"lmax": LMAX, "panoMax": 16, "sunE": SUN_E, "sunCol": list(sl.color), "sunward": SUNWARD.tolist(), "rect": list(RECT or []), "sh": sh.round(4).tolist()}, open(f"{WORK}/out/{W}_light.json", "w"), indent=1); print("baked", pano.mean((0, 1)), flush=True)

def flat_ground(g, RECT, save, lights, pick, full, q):
    """Flat pictures of the ground: soft light, lamps, sun."""
    SC, SUNWARD = g["SC"], g["SUNWARD"]; ALL = {"DIRECT", "INDIRECT"}; x0, x1, z0, z1 = RECT; gw = 400; gh = round(gw * (z1 - z0) / (x1 - x0)); y = .125; me = bpy.data.meshes.new("ground"); me.from_pydata([tuple(b3(c)) for c in ((x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0))], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="uv")
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    o = bpy.data.objects.new("ground", me); SC.collection.objects.link(o); im = bpy.data.images.new("ground", gw, gh, float_buffer=True); im.colorspace_settings.name = "Non-Color"; m = bpy.data.materials.new("ground"); m.use_nodes = True; nd = m.node_tree.nodes.new("ShaderNodeTexImage"); nd.image = im; m.node_tree.nodes.active = nd; m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0; me.materials.append(m)
    for k in ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_camera"): setattr(o, k, False)
    def flat(samples, passes, label):
        t = time.time(); SC.cycles.samples = max(4, int(samples * q)); pick([o]); bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, target="IMAGE_TEXTURES", margin=2, use_clear=True); a = np.empty(gw * gh * 4, np.float32); im.pixels.foreach_get(a); print(label, gw, gh, f"{time.time() - t:.0f}s", flush=True); return a.reshape(gh, gw, 4)[::-1, :, :3].copy()
    lights(1, 0, 0); a = flat(300, ALL, "ground sky"); lights(0, 1, 0); b = flat(300, {"INDIRECT"}, "ground bounce"); lights(0, 0, 1); c = flat(300, ALL, "ground lamps"); save(enc(soft(a + b, 1.1)), "ground"); save(enc(soft(c, 1.1)), "lamps")
    lights(0, 1, 0); s = np.clip(flat(120, {"DIRECT"}, "ground sun")[..., 1] / (full * SUNWARD[1]), 0, 1); save(soft(s[..., None], .8)[..., 0], "sun")
    bpy.data.objects.remove(o, do_unlink=True)

def write(g):
    """The shapes with their light. Run alone (street.py ... write) after a change of colours that moved no points."""
    W = g.get("NAME", "street"); d = np.load(f"{g['WORK']}/out/{W}_points.npz"); glb = Glb(); tri = 0
    for n, b in g["BAGS"].items():
        P, N, U, F, C = b.arrays(); C = C.copy(); C[:, :3] /= 1.6; light = lamp = None; tri += len(F)
        if f"{n}|sky" in d: assert len(d[f"{n}|sun"]) == len(P), f"{n} has changed: bake again"; light = np.hstack([enc(smooth_points(P, N, d[f"{n}|sky"])), d[f"{n}|sun"][:, None]]); lamp = np.hstack([enc(smooth_points(P, N, d[f"{n}|lamp"])), np.ones((len(P), 1))])
        glb.mesh(n, n.split("@")[0], P, N, U, F, C, light, lamp=lamp)
    glb.save(f"{g['WORK']}/out/{W}_raw.glb"); print("written", tri, flush=True)
