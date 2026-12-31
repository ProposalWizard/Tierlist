"""Real things, made small enough for a phone.   python tools/club/objects.py <folder of models>   ->  tools/club/objects.npz, public/club/things.webp, things-bump.webp
The folder holds m/<name>/<name>.gltf (Poly Haven, CC0, the 1k files) and gb/<name>.glb (Golden Ball's own boots, cars and can, from public/star/shop3d/items).
Each thing is turned to face +z, stood on the ground, made 1 unit across its longest side, thinned to TRIS triangles, and given a square on the picture sheet (COLS wide, SIDE pixels each)."""
import sys, os, math, io, json
import numpy as np, bpy, mathutils as mu
from mathutils.bvhtree import BVHTree
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(HERE + "/../../public/club"); SIDE, COLS = 384, 8
# name: (file, triangles, turn, which parts by their place along x (0 to 1), tip forward)
T = dict(
    croissant=("croissant", 900), cake=("carrot_cake", 2200), gateau=("strawberry_chocolate_cake", 3600), kettle=("vintage_electric_kettle", 2600), can=("gb-can-kib-hf", 900),
    clock=("alarm_clock_01", 2600), tallclock=("vintage_grandfather_clock_01", 2600), mantel=("mantel_clock_01", 1800), watch=("pocket_watch", 2000),
    boot1=("gb-boot-starter-hf", 2600, -60), boot2=("gb-boot-classic-hf", 2800, -60), boot3=("gb-boot-speed-hf", 2800, -60), boot4=("gb-boot-elite-hf", 2800, -60),
    till=("CashRegister_01", 4200), oiltin=("oil_tin", 700), bucket=("wooden_bucket_01", 1500), box=("cardboard_box_01", 1500), crate=("wooden_crate_01", 1600), basket=("wicker_basket_01", 3000), case=("vintage_suitcase", 2200, 0, (0, .5)),
    field=("binoculars", 3000), glasses=("vintage_binocular", 3400), camera=("Camera_01", 3600), cine=("vintage_video_camera", 3200), radio=("vintage_radio_transceiver", 3600),
    chair=("SchoolChair_01", 1400), desk=("SchoolDesk_01", 1200), books=("book_encyclopedia_set_01", 2600), chalk=("standing_chalkboard_01", 700), note=("binder_notebook", 1500, 0, (.5, 1)),
    toolbox=("metal_toolbox", 2600), chest=("treasure_chest", 3600), goblet=("brass_goblets", 1500, 0, (.33, .66)), vase=("brass_vase_01", 1500), tools=("metal_tool_chest", 3200), hammer=("wooden_hammer_01", 900),
    ball=("dirty_football", 1100), worn=("football", 1000, 0, (.55, 1)), tyre=("old_tyre", 1000), spray=("spray_paint_bottles", 900, 0, (.5, 1)), pens=("stationery_supplies", 1500), wellies=("rubber_boots", 2200, 0, (0, .5)), shelf=("wooden_bookshelf_worn", 2200),
    cannon=("cannon_01", 5200, 90, (.5, 1)), can2=("watering_can_metal_01", 1800, 90), spinner=("garden_sprinkler_01", 1800), hose=("garden_hose_wall_mounted_01", 2600), lamp=("desk_lamp_arm_01", 3000), bulb=("lightbulb_01", 1200), oil=("vintage_oil_lamp", 1800),
    gloves=("garden_gloves_01", 1900), gnome=("garden_gnome", 3800), duck=("rubber_duck_toy", 1200), cat=("concrete_cat_statue", 1700), bust=("marble_bust_01", 2400), horse=("horse_statue_01", 3000), bull=("bull_head", 2400), lion=("lion_head", 3600),
    horn=("Megaphone_01", 2400), stereo=("boombox", 2600), tv=("Television_01", 1100), darts=("dartboard", 900), firstaid=("medical_box", 900), barrel=("wine_barrel_01", 1500), chess=("chess_set", 5000), garden=("plastic_monobloc_chair_01", 1200), car=("gb-car-classic-hf", 3000), fast=("gb-car-super-hf", 3000), jet=("gb-jet-hf", 3400), tape=("measuring_tape_01", 900), mirror=("ornate_mirror_01", 1500), trap=("mousetrap", 1100), vice=("bench_vice_01", 900), gate=("large_iron_gate", 4500), bike=("gb-bike-hf", 3400))
def pix(img, side):
    w, h = img.size; a = np.empty(w * h * img.channels, np.float32); img.pixels.foreach_get(a); a = (np.clip(a.reshape(h, w, img.channels)[::-1, :, :3], 0, 1) * 255).astype(np.uint8); return Image.fromarray(a).resize((side, side), Image.LANCZOS)
def source(node, sock):  # the picture behind an input, through whatever stands between
    s = node.inputs.get(sock); seen = [s.links[0].from_node] if s and s.links else []
    while seen:
        n = seen.pop(0)
        if n.type == "TEX_IMAGE": return n.image
        seen += [l.from_node for i in n.inputs for l in i.links]
def main(src, only=None):
    out, sheet, bump, slot, small = {}, [], [], 0, []; names = only or list(T)
    for name in names:
        f, tris, *r = T[name]; turn = r[0] if r else 0; keep = r[1] if len(r) > 1 else None; p = f"{src}/gb/{f[3:]}.glb" if f.startswith("gb-") else f"{src}/m/{f}/{f}.gltf"
        if not os.path.exists(p): print("missing", p); continue
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=p); obs = [o for o in bpy.data.objects if o.type == "MESH" and o.data.polygons]; bpy.context.view_layer.update()
        if keep:
            ends = [[(o.matrix_world @ mu.Vector(c)).x for c in o.bound_box] for o in obs]; a, b = min(map(min, ends)), max(map(max, ends)); obs = [o for o, e in zip(obs, ends) if keep[0] <= ((min(e) + max(e)) / 2 - a) / (b - a) <= keep[1]] or obs
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs: o.data = o.data.copy(); o.select_set(True)
        clear = set() if p.endswith('.glb') else {q['name'] for q in json.load(open(p)).get('materials', []) if q.get('alphaMode') == 'BLEND' or 'KHR_materials_transmission' in q.get('extensions', {})}  # glass would hide what is behind it
        bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM"); len(obs) > 1 and bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; n = sum(len(q.vertices) - 2 for q in o.data.polygons)
        if keep: # what is one mesh in the file is cut by place instead
            P = np.array([o.matrix_world @ v.co for v in o.data.vertices]); a, b = P[:, 0].min(), P[:, 0].max()
        if name == "ball": w = o.modifiers.new("w", "WELD"); w.merge_threshold = .0005
        d = o.modifiers.new("d", "DECIMATE"); d.ratio = min(1, tris / n); d.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); m = o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles(); W = o.matrix_world
        co = np.array([W @ v.co for v in m.vertices]); NW = np.array(W.inverted().transposed().to_3x3()); cn = np.array([c.vector for c in m.corner_normals]) @ NW.T; uv = np.array([u.uv for u in m.uv_layers[0].data]); tri = np.array([t.loops for t in m.loop_triangles]); mat = np.array([t.material_index for t in m.loop_triangles]); lv = np.array([l.vertex_index for l in m.loops])
        co = co[:, [0, 2, 1]] * [1, 1, -1]; cn = cn[:, [0, 2, 1]] * [1, 1, -1]; q = math.radians(turn); R = np.array([[math.cos(q), 0, math.sin(q)], [0, 1, 0], [-math.sin(q), 0, math.cos(q)]]); co, cn = co @ R.T, cn @ R.T
        used = np.unique(lv[tri]); lo, hi = co[used].min(0), co[used].max(0); co = (co - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) / (hi - lo).max(); size = (hi - lo) / (hi - lo).max()
        area = np.linalg.norm(np.cross(co[lv[tri[:, 1]]] - co[lv[tri[:, 0]]], co[lv[tri[:, 2]]] - co[lv[tri[:, 0]]]), axis=1); pane = np.isin(mat, [i for i, q in enumerate(o.data.materials) if q and q.name in clear])
        if area[pane].sum() < area.sum() * .5 and name != "bulb": tri, mat, area = tri[~pane], mat[~pane], area[~pane]
        order = sorted(set(mat), key=lambda k: -area[mat == k].sum()); L = np.zeros(len(tri), int); met = np.zeros(len(lv)); UV = uv.copy()
        for rank, k in enumerate(order):
            ms = o.data.materials[k] if len(o.data.materials) else None; bs = next((x for x in ms.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None); col, nor, rou, me = (source(bs, s) for s in ("Base Color", "Normal", "Roughness", "Metallic")); big = rank == 0; side = SIDE if big else SIDE // 2; lp = np.unique(tri[mat == k])
            c = pix(col, side) if col else Image.new("RGB", (side, side), tuple(int(255 * max(0, v) ** (1 / 2.2)) for v in bs.inputs["Base Color"].default_value[:3])); nn = np.array(pix(nor, side)) if nor else np.full((side, side, 3), 128, np.uint8); rr = np.array(pix(rou, side))[:, :, 1] if rou else np.full((side, side), int(255 * bs.inputs["Roughness"].default_value), np.uint8); nn = nn.copy(); nn[:, :, 2] = rr
            if me: a = np.array(pix(me, 128))[:, :, 2]; u = uv[lp] % 1; met[lp] = a[((1 - u[:, 1]) * 127).astype(int), (u[:, 0] * 127).astype(int)] / 255
            else: met[lp] = bs.inputs["Metallic"].default_value if bs else 0
            if big: L[mat == k] = len(sheet); sheet.append(c); bump.append(Image.fromarray(nn))
            else:  # the small parts share squares, four to one
                if not small or small[1] == 4: small = [len(sheet), 0]; sheet.append(Image.new("RGB", (SIDE, SIDE))); bump.append(Image.new("RGB", (SIDE, SIDE), (128, 128, 160)))
                i = small[1]; small[1] += 1; xy = (i % 2 * side, i // 2 * side); sheet[small[0]].paste(c, xy); bump[small[0]].paste(Image.fromarray(nn), xy); L[mat == k] = small[0]; u = np.clip(uv[lp] - np.floor(np.median(uv[lp], 0)), .01, .99); UV[lp] = u * .5 + [i % 2 * .5, .5 - i // 2 * .5]
        UV[np.unique(tri[mat == order[0]])] -= np.floor(uv[np.unique(tri[mat == order[0]])].min(0)); lay = np.zeros(len(lv), int); lay[tri] = L[:, None]
        key = np.concatenate([np.round(co[lv] * 4000), np.round(cn * 20), np.round(UV * 2048), lay[:, None]], 1).astype(np.int32); _, first, inv = np.unique(key[tri.ravel()], axis=0, return_index=True, return_inverse=True); pick = tri.ravel()[first]; F = inv.reshape(-1, 3)
        P, N, U = co[lv[pick]], cn[pick], UV[pick]; N = N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9); G = np.arange(40) + .5; ph = np.arccos(1 - 2 * G / 40); th = np.pi * (1 + 5 ** .5) * G; D = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1); tr = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(i) for i in f) for f in F]); ao = []
        for p, nr in zip(P, N):
            c = D @ nr; w = c > .05; ao.append(sum(c[i] * (tr.ray_cast(mu.Vector(p + nr * .006), mu.Vector(D[i]), .5)[0] is None) for i in np.nonzero(w)[0]) / max(c[w].sum(), 1e-6))
        for k, v in dict(P=P.astype(np.float32), N=np.round(N * 127).astype(np.int8), U=U.astype(np.float32), F=F.astype(np.uint16), L=lay[pick].astype(np.uint8), M=(met[pick] * 255).astype(np.uint8), A=(np.array(ao) * 255).astype(np.uint8), S=size).items(): out[f"{name}.{k}"] = v
        print(f"{name:10} {n:7} -> {len(F):5} tris {len(P):5} points, size {np.round(size, 2)}, squares {sorted(set(L))}, metal {met[pick].mean():.2f}", flush=True)
    rows = math.ceil(len(sheet) / COLS); A, B = Image.new("RGB", (COLS * SIDE, rows * SIDE)), Image.new("RGB", (COLS * SIDE // 2, rows * SIDE // 2), (128, 128, 160))
    for i, (a, b) in enumerate(zip(sheet, bump)): A.paste(a, (i % COLS * SIDE, i // COLS * SIDE)); B.paste(b.resize((SIDE // 2, SIDE // 2), Image.LANCZOS), (i % COLS * SIDE // 2, i // COLS * SIDE // 2))
    A.save(f"{OUT}/things.webp", quality=80, method=6); B.save(f"{OUT}/things-bump.webp", quality=80, method=6); out["count"] = len(sheet); np.savez_compressed(f"{HERE}/objects.npz", **out); print(len(sheet), "squares", os.path.getsize(f"{OUT}/things.webp") // 1024, "KB", os.path.getsize(f"{OUT}/things-bump.webp") // 1024, "KB", os.path.getsize(f"{HERE}/objects.npz") // 1024, "KB")
if __name__ == "__main__": main(sys.argv[1], sys.argv[2:])
