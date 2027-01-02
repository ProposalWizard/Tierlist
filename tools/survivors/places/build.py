"""Tackle Storm: makes the pictures of one place.

  python -I build.py PACKS[,PACKS2] WORK place floor [samples]    the light on the ground           -> WORK/place_floor.npy
  python -I build.py PACKS[,PACKS2] WORK place things [samples]   every solid thing, lit            -> OUT/place.bin, place-things.webp
  python -I build.py PACKS[,PACKS2] WORK place paint              the ground, painted and lit       -> OUT/place.webp, place-map.webp (light, shine, grain)
  python -I build.py PACKS[,PACKS2] WORK place look  [x,y]        a quick picture through the game's own camera
  python -I build.py PACKS[,PACKS2] WORK stuff things             the bags, tables and tunnels every place shares
  python -I build.py PACKS[,PACKS2] WORK leaf                     the leaf picture every place shares -> OUT/leaf.webp
OUT is public/last-man-on/places. PACKS are folders of Poly Haven downloads (CC0), named tex_<id> and model_<id>.
What stands where comes from lib/survivors/places.json, the same numbers the rules use.
"""
import importlib, json, math, os, struct, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image
import kit as K
ROOT = os.path.abspath(f"{HERE}/../../.."); OUT = f"{ROOT}/public/last-man-on/places"; os.makedirs(OUT, exist_ok=True)
K.PACKS[:] = sys.argv[1].split(","); WORK = sys.argv[2]; os.makedirs(WORK, exist_ok=True); NAME = sys.argv[3]; LEAFP = f"{WORK}/leaf.png"; T0 = time.time()
def say(*a): print(f"{time.time() - T0:5.1f}s", *a, flush=True)
def webp(a, path, q): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(path, quality=q, method=6); say(os.path.basename(path), os.path.getsize(path) // 1024, "KB")
if NAME == "leaf": K.leaf_picture(LEAFP); Image.open(LEAFP).save(f"{OUT}/leaf.webp", quality=88, method=6, exact=True); say("leaf"); sys.exit()
if not os.path.exists(LEAFP): K.leaf_picture(LEAFP)
STEP = sys.argv[4]; P = json.load(open(f"{ROOT}/lib/survivors/places.json")).get(NAME, {"win": [-10, -10, 140, 10], "sun": [-.45, -.55, .8]}); M = importlib.import_module(NAME); M.WIN, M.SUN = P["win"], P["sun"]
def scene():
    sc = K.start(int(os.environ.get("THREADS", "3"))); K.RND.seed(11); M.build(K, P); K.leaf_mat(LEAFP); M.light(K, P); say(len(K.THINGS), "things", len(K.LEAVES), "leafy"); return sc
if STEP == "floor":
    scene(); ppm = getattr(M, "LIGHT_PPM", 6); a, _ = K.floor_light(f"{WORK}/{NAME}_floor", M.WIN, ppm, int(sys.argv[5]) if len(sys.argv) > 5 else 20); np.save(f"{WORK}/{NAME}_floor.npy", a.astype(np.float16)); say("floor light", a.shape, "middle", np.median(a, (0, 1)).round(2))
elif STEP == "paint":
    g = K.Ground(M.WIN, getattr(M, "PPM", 20)); g.X.flags.writeable = False; say(g.X.shape); M.paint(K, g, P); say("painted"); q = np.clip(g.c, 0, 1); q = np.where(q <= .0031308, q * 12.92, 1.055 * q ** (1 / 2.4) - .055); Image.fromarray((q * 255).astype(np.uint8)).save(f"{WORK}/{NAME}_albedo.png"); L = np.load(f"{WORK}/{NAME}_floor.npy").astype(np.float32); im = g.finish(L, M.SUN[:2], *M.FILM); im = np.clip(im + K.film(g.glow, 1, 1), 0, 1) if hasattr(g, "glow") else im; webp(im, f"{OUT}/{NAME}.webp", getattr(M, "Q", 82)); sz = (g.X.shape[1] // 5, g.X.shape[0] // 5); lum = L @ np.array([.3, .5, .2], np.float32); lum = lum / np.percentile(lum, 97); small = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize(sz, Image.BOX)); Image.fromarray(np.dstack([small(lum), small(getattr(g, "shine", np.zeros_like(g.X))), small(getattr(g, "grain", np.ones_like(g.X)))])).save(f"{OUT}/{NAME}-map.webp", quality=90, method=6); Image.fromarray((im * 255).astype(np.uint8)).resize((g.X.shape[1] // 2, g.X.shape[0] // 2), Image.LANCZOS).save(f"{WORK}/{NAME}_ground.png")
elif STEP == "count":
    import bpy, collections
    scene(); dg = bpy.context.evaluated_depsgraph_get(); C = collections.Counter(); N = collections.Counter()
    for o in K.THINGS: e = o.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); key = o.name.split(".")[0] + ":" + (o.data.materials[0].name if o.data.materials else ""); C[key] += len(m.loop_triangles); N[key] += 1; e.to_mesh_clear()
    say(sum(C.values())); [print(f"  0.0s {k} {v} in {N[k]}") for k, v in C.most_common(9)]
elif STEP == "things":
    import bpy
    sc = scene(); size = getattr(M, "SIZE", 2048); bpy.ops.mesh.primitive_plane_add(size=400); f = bpy.context.object; f.data.materials.append(K.mat("under", None, tint=M.BOUNCE, dirt=0)); o, im = K.bake_things(size, int(sys.argv[5]) if len(sys.argv) > 5 else 24, getattr(M, "LIGHT", 768)); say("things lit"); a = K.film(im, *M.FILM); webp(a, f"{OUT}/{NAME}-things.webp", 84)
    me = o.data; me.calc_loop_triangles(); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", V); V = V.reshape(-1, 3); W = np.array(o.matrix_world); V = V @ W[:3, :3].T + W[:3, 3]; n = len(me.loop_triangles); L = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get("loops", L); I = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get("vertices", I); U = np.empty(len(me.loops) * 2, np.float32); me.uv_layers["bake"].data.foreach_get("uv", U); U = U.reshape(-1, 2)[L]; seen = np.repeat(U.reshape(-1, 3, 2).min((1, 2)) > -.5, 3); I, U = I[seen], U[seen]; rows = np.column_stack([np.round(V[I] * 100).astype(np.int16), np.round(U * 65535).astype(np.uint16).view(np.int16)]); q, inv = np.unique(rows, axis=0, return_inverse=True); inv = inv.ravel().astype(np.uint32); say(len(q), "points", len(inv) // 3, "triangles of", n)
    lo = K.bake_leaves(12); lq = np.zeros((0, 10), np.uint8); ln = 0
    if lo:
        lo, c = lo; say("leaves lit", c.mean((0)).round(2)); me = lo.data; n = len(me.vertices); V = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", V); V = V.reshape(-1, 3); t = np.empty(n * 4, np.float32); me.color_attributes["tint"].data.foreach_get("color", t); U = np.zeros((n, 2), np.float32); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers["uv"].data.foreach_get("uv", uv); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", li); U[li] = uv.reshape(-1, 2); m = c.reshape(-1, 4, 3).mean(1, keepdims=True); c = (c.reshape(-1, 4, 3) * .5 + m * .5).reshape(-1, 3); rgb = np.sqrt(np.clip(c * t.reshape(-1, 4)[:, :3] * M.FILM[0], 0, 4) / 4)
        ln = n; lq = np.concatenate([np.round(V * 100).astype(np.int16).tobytes() and np.round(V * 100).astype(np.int16).view(np.uint8).reshape(n, 6), np.round(U * 255).astype(np.uint8), np.zeros((n, 0), np.uint8)], 1); lc = np.column_stack([np.round(rgb * 255).astype(np.uint8), np.full(n, 255, np.uint8)])
    with open(f"{OUT}/{NAME}.bin", "wb") as fh:
        fh.write(struct.pack("<4I", 1, len(q), len(inv), ln)); fh.write(q[:, :3].tobytes() + (b"\0\0" if len(q) % 2 else b"")); fh.write(q[:, 3:].tobytes()); fh.write(inv.tobytes())
        if ln: fh.write(lq[:, :6].tobytes() + (b"\0\0" if ln % 2 else b"")); fh.write(lc.tobytes()); fh.write(lq[:, 6:8].tobytes())
    say(f"{NAME}.bin", os.path.getsize(f"{OUT}/{NAME}.bin") // 1024, "KB", ln // 4, "cards")
elif STEP == "look":
    import bpy, mathutils
    sc = scene(); x, y = [float(v) for v in (sys.argv[5] if len(sys.argv) > 5 else "0,0").split(",")]; d = float(os.environ.get("FAR", "29")); bpy.ops.mesh.primitive_plane_add(size=2); f = bpy.context.object; x0, y0, x1, y1 = M.WIN; f.scale = ((x1 - x0) / 2, (y1 - y0) / 2, 1); f.location = ((x0 + x1) / 2, (y0 + y1) / 2, 0); m = bpy.data.materials.new("g"); m.use_nodes = True; p = f"{WORK}/{NAME}_albedo.png"
    if os.path.exists(p): i = m.node_tree.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(p); m.node_tree.links.new(i.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    else: m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*K.lin(M.BOUNCE), 1)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1; f.data.materials.append(m); c = bpy.data.cameras.new("c"); c.sensor_fit = "VERTICAL"; c.angle = math.radians(46); co = bpy.data.objects.new("c", c); sc.collection.objects.link(co); tilt = 1.02; co.location = (x, y - math.cos(tilt) * d, math.sin(tilt) * d + .6); co.rotation_euler = (math.pi / 2 - tilt, 0, 0); sc.camera = co; w, h = [int(v) for v in os.environ.get("SIZE", "1000x640").split("x")]; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.cycles.samples = int(os.environ.get("SPP", "20")); sc.cycles.use_denoising = True; sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.filepath = f"{WORK}/look.exr"; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f"{WORK}/look.exr"); im.colorspace_settings.name = "Non-Color"; a = K.film(K.pixels(im)[..., :3], *M.FILM); Image.fromarray((a * 255).astype(np.uint8)).save(f"{WORK}/{NAME}_look.png"); say("looked")
