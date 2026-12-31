"""For any world's toys: how open each point is to the sky (toys move, so that is all they can carry), then one file."""
import contextlib, io, json, math, os, time
import numpy as np
import bpy
from kit import *

quiet = lambda: contextlib.redirect_stdout(io.StringIO())
def free_model(packs, folder, cell, want=None, ratio=1.0):
    """A free model as arrays, standing at 0,0,0, its picture moved to its cell on a shared sheet."""
    before = set(bpy.data.objects)
    with quiet(): bpy.ops.import_scene.gltf(filepath=f"{packs}/model_{folder}/{folder}.gltf")
    objs = [o for o in bpy.data.objects if o not in before]; ms = sorted([o for o in objs if o.type == "MESH" and (want is None or any(w in o.name for w in want.split("|")))], key=lambda o: o.name)
    for o in ms:
        if ratio < 1: v = o.modifiers.new("d", "DECIMATE"); v.ratio = ratio
    bpy.context.view_layer.update(); c = cell
    P, N, U, F = from_objects(ms, uvmap=lambda U, o: np.stack([c[0] + np.clip(U[:, 0] % 1.0001, 0, 1) * c[2], c[1] + np.clip(U[:, 1] % 1.0001, 0, 1) * c[2]], -1))
    for o in objs: bpy.data.objects.remove(o, do_unlink=True)
    lo, hi = P.min(0), P.max(0); return P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], N, U, F
def covered_car(packs, work, BAGS):
    c = json.load(open(f"{work}/tex/street.json"))["street"]["car"]; m = free_model(packs, "covered_car", c, ratio=.55); P, N, U, F = m; s = P.max(0); print("car", (2 * s).round(2), len(F))
    b = BAGS.setdefault("car.body@street", Bag("car.body@street")); b.add(P, N, U, F, (1.5, 1.55, 1.75, 0))

def shade(BAGS, SC, q, out):
    """Groups are the part of the name before the dot: they darken each other. Glass and lamps throw no shade."""
    SC.render.engine = "CYCLES"; SC.render.threads_mode = "FIXED"; SC.render.threads = int(os.environ.get("THREADS", "2")); SC.cycles.samples = int(200 * q); t0 = time.time(); OBJ = {}; AO = {}
    mat = bpy.data.materials.new("w"); mat.use_nodes = True; mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.4, .4, .4, 1)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True) # a new file has a cube in the middle, which throws shade
    for n, b in BAGS.items(): OBJ[n] = to_blender(b, mat, SC); OBJ[n].hide_render = True
    bpy.ops.mesh.primitive_plane_add(size=16); FL = bpy.context.object; fm = bpy.data.materials.new("floor"); fm.use_nodes = True; fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.3, .3, .3, 1); FL.data.materials.append(fm)
    w = bpy.data.worlds.new("w"); SC.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1); clear = lambda n: n.split("@")[1] in ("pane", "glow")
    for toy in sorted({n.split("@")[0].split(".")[0] for n in BAGS}):
        group = [n for n in BAGS if n.split("@")[0].split(".")[0] == toy]
        for n in group: OBJ[n].hide_render = clear(n)
        for n in group:
            ny = BAGS[n].arrays()[1][:, 1]
            if clear(n): AO[n] = np.ones(len(ny)); continue
            me = OBJ[n].data; a = me.color_attributes.new("bake", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = a; me.color_attributes.render_color_index = list(me.color_attributes).index(me.color_attributes["bake"])
            bpy.ops.object.select_all(action="DESELECT"); OBJ[n].select_set(True); bpy.context.view_layer.objects.active = OBJ[n]; bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS")
            c = np.zeros(len(me.vertices) * 4, np.float32); me.color_attributes["bake"].data.foreach_get("color", c); up = .5 * (1 + ny); AO[n] = np.clip(c.reshape(-1, 4)[:, 0] / (up + (1 - up) * .35), 0, 1)
        for n in group: OBJ[n].hide_render = True
    g = Glb()
    for n, b in BAGS.items():
        P, N, U, F_, C = b.arrays(); C = C.copy(); C[:, :3] /= 1.6; name, kind = n.split("@"); a = AO[n]; g.mesh(name, kind, P, N, U, F_, C, np.stack([a, a, a, np.ones_like(a)], -1))
    g.save(out); print("shaded", f"{time.time() - t0:.0f}s", {n: b.tris() for n, b in BAGS.items()}, flush=True)
