"""Football Chess's own carved men (tools/footballchess/men.py), kept at full detail for a close picture: one object a man, in FOLDER/<name>.blend.
  python chessmen.py FOLDER PLAIN WOOD [names...]     PLAIN: toon-p*.glb unpacked · WOOD: the fine_grained_wood colour picture"""
import sys, os, bpy, numpy as np
OUT_, PLAIN_, WOOD_ = sys.argv[1:4]; NAMES = sys.argv[4:] or ["striker", "keeper", "stopper", "winger", "playmaker", "trickster"]; os.makedirs(OUT_, exist_ok=True)
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "footballchess", "men.py"); sys.argv = ["men.py", PLAIN_, WOOD_, OUT_, "x"]; g = {"__name__": "men", "__file__": F}; exec(compile(open(F).read(), F, "exec"), g)
for n in NAMES:
    g["begin"](); g["MEN"][n](); g["dress"]("look"); obs = [o for o in bpy.data.objects if o.type == "MESH" and o.get("kind") in ("wood", "gold", "man")]
    for o in obs:
        for i, m in enumerate(o.data.materials): m.name = ("leaf" if o["kind"] == "gold" else "wood") + "_" + o.name
    for o in bpy.data.objects: o.select_set(o in obs)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in obs: o.data.name = f"{n}_{o.name}"; o.name = f"{n}_{o.name}"; o.parent = None
    bpy.ops.file.pack_all() if 0 else None; bpy.data.libraries.write(f"{OUT_}/{n}.blend", set(obs), compress=True); print(n, len(obs), sum(len(o.data.polygons) for o in obs), np.round(np.array([o.matrix_world @ v.co for o in obs for v in o.data.vertices]).max(0), 2), flush=True)
