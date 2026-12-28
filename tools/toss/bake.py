"""Step 2b. The light. Three passes in Cycles, kept per point (no light-map seams, no extra pictures):
   soft    sky + the kitchen lamp + the sun's light after it has bounced
   sun     how much of the sun gets to each point (0..1), penumbra and all
and two pictures for the big flat things:
   ground.webp   soft light on the ground, seen from above
   sun.webp      one sheet holding the sun on the ground, on the right-hand fence and on the house. The
                 game follows the sun's rays from anything that moves down to this sheet, so a ball in
                 the shed's shadow is dark and a blade of grass knows when it is lit.
"""
import math, os, time, json
import numpy as np
import bpy
from PIL import Image
from kit import b3, g3, unit, Glb

LMAX = 6.0        # the brightest soft light a point can hold
DAPPLE = 0.62     # how much of the sun the moving leaves let through, on average
RES = 150         # sun sheet, points to a metre
NOBAKE = ("lawn", "glass", "glow")

def enc(l): return np.sqrt(np.clip(l / LMAX, 0, 1))

def bake_all(g):
    SC, OBJ, BAGS, G, WORK, SUN, sl, KL, BG = (g[k] for k in ("SC", "OBJ", "BAGS", "G", "WORK", "SUN", "sl", "KL", "BG")); SUNWARD, SUN_E, HZ, F = g["SUNWARD"], g["SUN_E"], g["HZ"], g["F"]
    q = float(g["sys"].argv[4]) if len(g["sys"].argv) > 4 else 1.0; vl = bpy.context.view_layer; gain = g["SKY_GAIN"]
    names = [n for n, o in OBJ.items() if o and n.split("@")[0] not in NOBAKE]
    def lights(sky, sun, lamp): BG.inputs[1].default_value = gain if sky else 0; sl.energy = SUN_E * sun; KL.data.energy = 34 if lamp else 0
    def pick(objs):
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs: o.select_set(True)
        vl.objects.active = objs[0]
    def attr(me, name):
        a = me.color_attributes.get(name) or me.color_attributes.new(name, "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = a; me.color_attributes.render_color_index = list(me.color_attributes).index(a); return a
    def grab(me, name): a = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes[name].data.foreach_get("color", a); return a.reshape(-1, 4)[:, :3]
    glow = OBJ.get("glow@k"); 
    if glow: glow.hide_render = True
    out = {}
    def points(label, samples, passes):
        SC.cycles.samples = max(8, int(samples * q)); t = time.time()
        for n in names: attr(OBJ[n].data, "bake")
        pick([OBJ[n] for n in names]); bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, target="VERTEX_COLORS")
        r = {n: grab(OBJ[n].data, "bake") for n in names}; print(label, f"{time.time() - t:.0f}s", flush=True); return r
    lights(1, 0, 1); sky = points("sky", 700, {"DIRECT", "INDIRECT"})
    lights(0, DAPPLE, 0); bounce = points("bounce", 700, {"INDIRECT"})

    # flat pictures: soft light on the ground
    def plane(name, corners, w, h, uvs=None):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(b3(c)) for c in corners], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="uv")
        for i, c in enumerate(uvs or [(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
        o = bpy.data.objects.new(name, me); SC.collection.objects.link(o); im = bpy.data.images.new(name, w, h, float_buffer=True); im.colorspace_settings.name = "Non-Color"; m = bpy.data.materials.new(name); m.use_nodes = True; nd = m.node_tree.nodes.new("ShaderNodeTexImage"); nd.image = im; m.node_tree.nodes.active = nd; m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0; me.materials.append(m)
        for k in ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_camera"): setattr(o, k, False)
        return o, im
    def flat(o, im, samples, passes, label):
        t = time.time(); SC.cycles.samples = max(4, int(samples * q)); pick([o]); bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, target="IMAGE_TEXTURES", margin=2, use_clear=True); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); print(label, im.size[:], f"{time.time() - t:.0f}s", flush=True); return a.reshape(im.size[1], im.size[0], 4)[::-1, :, :3].copy()
    (x0, x1), z0, z1 = G["lawn"]["x"], G["lawn"]["z"][0], HZ; W, D = x1 - x0, z1 - z0; y = .012; gw = 384; gh = round(gw * D / W)
    corners = [(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)] # picture: left = x0, top = back fence
    small = [OBJ[n] for n in ("leaf@n", "leaf@s") if n in OBJ]
    o, im = plane("ground", corners, gw, gh); lights(1, 0, 0); a = flat(o, im, 260, {"DIRECT", "INDIRECT"}, "ground sky"); lights(0, DAPPLE, 0); b = flat(o, im, 260, {"INDIRECT"}, "ground bounce"); ground = soft(a + b, 1.2)
    Image.fromarray((enc(ground) * 255).round().astype(np.uint8)).save(f"{WORK}/out/ground.png")

    # the sun, everywhere: turn every face to look at the sun first, so what is measured is only "can it see it"
    white = bpy.data.materials.new("white"); white.use_nodes = True; white.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0; clear = OBJ["glass@s"].data.materials[0]
    for n in names:
        P, N, U, Fc, C = BAGS[n].arrays(); fn = np.cross(P[Fc[:, 1]] - P[Fc[:, 0]], P[Fc[:, 2]] - P[Fc[:, 0]]) @ SUNWARD; Fc = Fc.copy(); Fc[fn < 0] = Fc[fn < 0][:, ::-1]
        me = bpy.data.meshes.new(n + "_s"); k, f = len(P), len(Fc); me.vertices.add(k); me.vertices.foreach_set("co", b3(P).astype(np.float32).ravel()); me.loops.add(f * 3); me.loops.foreach_set("vertex_index", Fc.astype(np.int32).ravel()); me.polygons.add(f); me.polygons.foreach_set("loop_start", np.arange(0, f * 3, 3, dtype=np.int32)); me.update(calc_edges=True)
        me.normals_split_custom_set_from_vertices(np.tile(b3(SUNWARD), (k, 1)).astype(np.float32).tolist()); me.materials.append(white); OBJ[n].data = me
    lights(0, 1, 0); seen = points("sun", 96, {"DIRECT"}); full = SUN_E / math.pi * sl.color[1] # green, against the sun's own colour
    sun = {n: np.clip(seen[n][:, 1] / full, 0, 1) for n in names}
    rects = json.loads(json.dumps({"ground": [x0, x1, z0, z1], "fence": [z0, z1, 0, 1.9], "house": [x0, x1, 0, 3.2]})); gw, gh = round(W * RES), round(D * RES); fw, fh = round(1.9 * RES), round(D * RES); hw, hh = round(3.2 * RES), round(W * RES); SW, SH_ = gw + fw + hw, gh
    sheet = np.ones((SH_, SW), np.float32); cosg = SUNWARD[1]
    o, im = plane("sun_ground", corners, gw, gh); sheet[:, :gw] = np.clip(flat(o, im, 40, {"DIRECT"}, "sun on the ground")[..., 1] / (full * cosg), 0, 1)
    xf = F["right"] - .07; o, im = plane("sun_fence", [(xf, 0, z1), (xf, 1.9, z1), (xf, 1.9, z0), (xf, 0, z0)], fw, fh); sheet[:fh, gw:gw + fw] = np.clip(flat(o, im, 40, {"DIRECT"}, "sun on the fence")[..., 1] / (full * abs(SUNWARD[0])), 0, 1) # across = height, down = towards the house
    zh = HZ - .02; o, im = plane("sun_house", [(x0, 0, zh), (x0, 3.2, zh), (x1, 3.2, zh), (x1, 0, zh)], hw, hh, [(0, 1), (1, 1), (1, 0), (0, 0)]); sheet[:hh, gw + fw:] = np.clip(flat(o, im, 40, {"DIRECT"}, "sun on the house")[..., 1] / (full * abs(SUNWARD[2])), 0, 1) # across = height, down = x0..x1
    sheet = soft(sheet[..., None], .8)[..., 0]; Image.fromarray((sheet * 255).round().astype(np.uint8)).save(f"{WORK}/out/sun.png")

    np.savez_compressed(f"{WORK}/out/points.npz", **{f"{n}|{k}": v for n in sky for k, v in (("sky", sky[n]), ("bounce", bounce[n]), ("sun", sun[n]))}); write(g)
    # what shiny things see: the garden from the middle of the lawn
    lights(1, DAPPLE, 1)
    for n in names:
        o = OBJ[n]; bpy.data.objects.remove(o, do_unlink=True); from kit import to_blender; OBJ[n] = to_blender(BAGS[n], g["MATS"][n.split("@")[0]], SC)
    if glow: glow.hide_render = False
    cam = bpy.data.cameras.new("pano"); cam.type = "PANO"
    try: cam.panorama_type = "EQUIRECTANGULAR"
    except AttributeError: cam.cycles.panorama_type = "EQUIRECTANGULAR"
    co = bpy.data.objects.new("pano", cam); SC.collection.objects.link(co); co.location = b3([.3, 1.0, .6]); co.rotation_euler = (math.pi / 2, 0, 0); SC.camera = co # looks at -z, right is +x
    SC.render.resolution_x, SC.render.resolution_y = 256, 128; SC.cycles.samples = max(16, int(400 * q)); SC.cycles.use_denoising = True; SC.render.image_settings.file_format = "OPEN_EXR"; SC.render.image_settings.color_depth = "32"; SC.render.filepath = f"{WORK}/out/pano.exr"
    t = time.time()
    with g["quiet"](): bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f"{WORK}/out/pano.exr"); a = np.empty(256 * 128 * 4, np.float32); im.pixels.foreach_get(a); pano = a.reshape(128, 256, 4)[::-1, :, :3].copy(); print("panorama", f"{time.time() - t:.0f}s", pano.mean((0, 1)), pano.max(), flush=True)
    sh = harmonics(pano); Image.fromarray((np.sqrt(np.clip(pano / 16, 0, 1)) * 255).round().astype(np.uint8)).save(f"{WORK}/out/pano.png")
    json.dump({"lmax": LMAX, "sunE": SUN_E, "sunCol": list(sl.color), "sunward": SUNWARD.tolist(), "sheet": {"w": SW, "h": SH_, "gw": gw, "fw": fw, "hw": hw, "hh": hh}, "rects": rects, "tints": 1.6, "sh": sh.round(4).tolist(), "panoMax": 16}, open(f"{WORK}/out/light.json", "w"), indent=1)
    print("baked", flush=True)

def write(g):
    """The shapes with their light, as one file. Run alone (garden.py ... write) after a change that moved no points."""
    d = np.load(f"{g['WORK']}/out/points.npz"); glb = Glb()
    for n, b in g["BAGS"].items():
        a = b.arrays()
        if a is None: continue
        P, N, U, Fc, C = a; light = None; C = C.copy(); C[:, :3] = C[:, :3] / 1.6
        if f"{n}|sky" in d: assert len(d[f"{n}|sun"]) == len(P), f"{n} has changed: bake again"; light = np.hstack([enc(smooth_points(P, N, d[f"{n}|sky"] + d[f"{n}|bounce"])), d[f"{n}|sun"][:, None]])
        glb.mesh(n, n.split("@")[0], P, N, U, Fc, C, light)
    glb.save(f"{g['WORK']}/out/garden_raw.glb"); print("written", flush=True)

def harmonics(pano):
    """The soft light from every side, as nine numbers a colour: what a white thing facing n sends back = sum(c * Y(n))."""
    H, W = pano.shape[:2]; el = np.pi / 2 - (np.arange(H) + .5) / H * np.pi; az = ((np.arange(W) + .5) / W - .5) * 2 * np.pi; A, E = np.meshgrid(az, el); x, y, z = np.sin(A) * np.cos(E), np.sin(E), -np.cos(A) * np.cos(E); dw = (np.cos(E) * (np.pi / H) * (2 * np.pi / W))[..., None]
    Y = [.282095 + 0 * x, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; k = [np.pi] + [2 * np.pi / 3] * 3 + [np.pi / 4] * 5
    return np.array([(pano * Yi[..., None] * dw).sum((0, 1)) * ki / np.pi for Yi, ki in zip(Y, k)])

def soft(a, s):
    """A small blur that takes the grain out."""
    r = int(math.ceil(s * 2.5)); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); a = np.pad(a, ((r, r), (r, r), (0, 0)), mode="edge"); a = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, a); return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 1, a)

def smooth_points(P, N, L):
    """Points in one place that face the same way share their light (kills speckle and seams)."""
    key = np.round(np.hstack([P * 200, N * 3])).astype(np.int64); _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); s = np.zeros((len(cnt), 3)); np.add.at(s, inv, L); return s[inv] / cnt[inv][:, None]
