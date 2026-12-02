"""Build the trend's dance clips (CMU 93_03 + 93_08, Charleston; 141_12 the Twist; 143_35 the Macarena; free for any use) on our people's skeleton,
in a SCRATCH folder (never in public/star/anims3d: the game's files are not touched), then write dance.json
(three.js AnimationClip JSON) that film.mjs hands to the actors.

    python3 tools/mocap3d/fetch.py-style: put 93.asf, 93_03.amc, 93_08.amc in <cmu dir> (mocap.cs.cmu.edu/subjects/93/)
    python3 dance_build.py --cmu <cmu dir> --scratch <dir>
"""
import sys, os, runpy, json, struct, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, *[".."] * 6))
T = os.path.join(ROOT, "tools", "mocap3d")
cmu = sys.argv[sys.argv.index("--cmu") + 1]
scratch = sys.argv[sys.argv.index("--scratch") + 1]
if "--json-only" not in sys.argv:
    code = ("import sys, runpy\n"
            f"sys.path[:0] = [{T!r}, {os.path.join(ROOT, 'tools', 'anims3d')!r}, {os.path.join(ROOT, 'scripts', 'people3d')!r}]\n"
            "import clipdefs\n"
            "clipdefs.CLIPS['dance_a'] = dict(trial='93_03', cut=(0.0, 3.68), inplace=True)\n"
            "clipdefs.CLIPS['dance_b'] = dict(trial='93_08', cut=(0.0, 4.6), inplace=True)\n"
            "clipdefs.CLIPS['dance_twist'] = dict(trial='141_12', cut=(0.0, 4.7), inplace=True)\n"
            "clipdefs.CLIPS['dance_macarena'] = dict(trial='143_35', cut=(0.0, 10.6), inplace=True)\n"
            f"sys.argv = [{os.path.join(T, 'build.py')!r}, '--cmu', {cmu!r}, '--only', 'dance_a,dance_b,dance_twist,dance_macarena', '--out', {scratch!r}, '--no-shrink']\n"
            f"runpy.run_path({os.path.join(T, 'build.py')!r}, run_name='__main__')\n")
    subprocess.run([sys.executable, "-c", code], check=True, cwd=ROOT)
b = open(os.path.join(scratch, "mocap.glb"), "rb").read()
jl = struct.unpack("<I", b[12:16])[0]
j = json.loads(b[20:20 + jl])
o = 20 + jl
bl = struct.unpack("<I", b[o:o + 4])[0]
bin_ = b[o + 8:o + 8 + bl]
N = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}
def acc(i):
    a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0); n = a["count"] * N[a["type"]]
    return list(struct.unpack_from(f"<{n}f", bin_, off))
clips = []
for an in [a for a in j["animations"] if a["name"] == "dance_twist"]:  # the one the film uses
    tracks = []
    for ch in an["channels"]:
        s = an["samplers"][ch["sampler"]]; node = j["nodes"][ch["target"]["node"]]["name"]; path = ch["target"]["path"]
        typ, prop = {"rotation": ("quaternion", "quaternion"), "translation": ("vector", "position"), "scale": ("vector", "scale")}[path]
        tracks.append({"name": f"{node}.{prop}", "type": typ, "times": [round(v, 5) for v in acc(s["input"])], "values": [round(v, 6) for v in acc(s["output"])]})
    clips.append({"name": an["name"], "duration": -1, "tracks": tracks, "blendMode": 2500})
out = {"hipsY": j["scenes"][0]["extras"]["hipsY"], "clips": clips}
json.dump(out, open(os.path.join(HERE, "dance.json"), "w"))
print("dance.json:", [c["name"] for c in clips], os.path.getsize(os.path.join(HERE, "dance.json")), "bytes")
