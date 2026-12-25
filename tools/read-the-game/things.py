#!/usr/bin/env python3
"""The van, the wheelie bin and the skip come from Mind the Window (made in Blender for that game): this
lifts just those out of its two files into public/read-the-game/things.glb, still packed (meshopt).
    python3 tools/read-the-game/things.py"""
import json, struct, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; P = R / "public/mind-the-window"
out = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "materials": [], "accessors": [], "bufferViews": [], "buffers": []}; blob = b""; spare = 0; ext = set()
for f, want in [(P / "toys.glb", ["bin.body", "bin.lid"]), (P / "street/toys.glb", ["van.body", "van.trim", "van.glass", "van.lamp", "van.door", "skip.body"])]:
    b = f.read_bytes(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]; av, vv = {}, {}; ext |= set(j["extensionsUsed"])
    def view(i):
        global blob, spare
        if i not in vv:
            v = json.loads(json.dumps(j["bufferViews"][i])); e = v.get("extensions", {}).get("EXT_meshopt_compression"); src = e or v; o = src.get("byteOffset", 0); blob += b"\0" * (-len(blob) % 4); src["byteOffset"] = len(blob); src["buffer"] = 0; blob += data[o:o + src["byteLength"]]
            if e: spare += -spare % 4; v["buffer"] = 1; v["byteOffset"] = spare; spare += v["byteLength"]
            out["bufferViews"].append(v); vv[i] = len(out["bufferViews"]) - 1
        return vv[i]
    def acc(i):
        if i not in av: a = dict(j["accessors"][i]); a["bufferView"] = view(a["bufferView"]); out["accessors"].append(a); av[i] = len(out["accessors"]) - 1
        return av[i]
    for nd in j["nodes"]:
        if nd["name"] not in want: continue
        m = {"primitives": []}
        for p in j["meshes"][nd["mesh"]]["primitives"]:
            out["materials"].append({"name": j["materials"][p["material"]]["name"]}); m["primitives"].append({"attributes": {k: acc(v) for k, v in p["attributes"].items() if k in ("POSITION", "NORMAL", "COLOR_1")}, "indices": acc(p["indices"]), "material": len(out["materials"]) - 1})
        out["meshes"].append(m); out["nodes"].append({**nd, "mesh": len(out["meshes"]) - 1}); out["scenes"][0]["nodes"].append(len(out["nodes"]) - 1)
out["buffers"] = [{"byteLength": len(blob)}, {"byteLength": spare, "extensions": {"EXT_meshopt_compression": {"fallback": True}}}]; out["extensionsUsed"] = out["extensionsRequired"] = sorted(ext)
J = json.dumps(out, separators=(",", ":")).encode(); J += b" " * (-len(J) % 4); blob += b"\0" * (-len(blob) % 4)
g = struct.pack("<III", 0x46546C67, 2, 28 + len(J) + len(blob)) + struct.pack("<II", len(J), 0x4E4F534A) + J + struct.pack("<II", len(blob), 0x004E4942) + blob
(R / "public/read-the-game/things.glb").write_bytes(g); print(len(g) // 1024, "KB")
