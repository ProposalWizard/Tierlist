"""Read the game's human body (public/star/human3d/human.glb, unpacked by unpack_glb.mjs)
into Blender 4.0: the skinned meshes + armature through Blender's own importer, and the
custom per-vertex data (_PART, _ANCHOR, _ANCHORW) and the build shapes read by hand."""
import bpy, json, struct, os
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


class Glb:
    def __init__(self, path):
        f = open(path, "rb").read()
        l = struct.unpack("<I", f[12:16])[0]
        self.j = json.loads(f[20:20 + l])
        self.bin = f[20 + l + 8:]
        self.raw = f

    def acc(self, i):
        a = self.j["accessors"][i]; bv = self.j["bufferViews"][a["bufferView"]]
        dt = CT[a["componentType"]]; n = NC[a["type"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = bv.get("byteStride", 0); size = np.dtype(dt).itemsize * n
        if stride and stride != size:
            out = np.zeros((a["count"], n), dt)
            for k in range(a["count"]):
                out[k] = np.frombuffer(self.bin, dt, n, off + k * stride)
        else:
            out = np.frombuffer(self.bin, dt, a["count"] * n, off).reshape(a["count"], n)
        out = out.astype(np.float64)
        if a.get("normalized"):
            out /= {5120: 127.0, 5121: 255.0, 5122: 32767.0, 5123: 65535.0}[a["componentType"]]
        return out


def load(path, tmpdir):
    g = Glb(path)
    j = json.loads(json.dumps(g.j))
    custom = {}; shapes = {}
    keep = []
    for mi, m in enumerate(g.j["meshes"]):
        p = m["primitives"][0]
        if m["name"] == "Shapes":
            base = g.acc(p["attributes"]["POSITION"])
            names = m["extras"]["targetNames"]
            for n, t in zip(names, p["targets"]):
                shapes[n] = g.acc(t["POSITION"])
            shapes["_base"] = base
            continue
        custom[m["name"]] = {k: g.acc(v) for k, v in p["attributes"].items() if k.startswith("_")}
        custom[m["name"]]["POSITION"] = g.acc(p["attributes"]["POSITION"])
    # stripped copy for Blender's importer
    for m in j["meshes"]:
        for p in m["primitives"]:
            p["attributes"] = {k: v for k, v in p["attributes"].items() if not k.startswith("_")}
            p.pop("targets", None)
        m.pop("extras", None)
    js = json.dumps(j).encode(); js += b" " * ((4 - len(js) % 4) % 4)
    out = os.path.join(tmpdir, "human_strip.glb")
    with open(out, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(g.bin)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack("<II", len(g.bin), 0x004E4942)); f.write(g.bin)
    bpy.ops.import_scene.gltf(filepath=out, merge_vertices=False)
    os.remove(out)
    extras = g.j["scenes"][0].get("extras", {})
    return custom, shapes, extras
