"""Build the goal celebrations' performances.

    python3 tools/celebrations3d/build.py --cmu <folder of CMU .bvh or .asf/.amc> [--only long-slide] [--skin <file>]
    node scripts/perf3d/shrink-models.mjs public/star/anims3d/celeb-<id>.glb        (packs the file small)

For each celebration (slide.py, landing.py) it writes
  public/star/anims3d/celeb-<id>.glb                  one clip per man (you, mate1, mate2 ...), 60 keys a second for
                                                      you and 30 for the others, on the average player's skeleton
  lib/star/cutscene/celebrations/<id>.json            where each man goes (his path, 10 places a second) and the
                                                      moments the script hangs its sounds, camera and grass on
The game puts them on each man's own body (lib/star/three3d/performanceFit.ts).

The captures are CMU's (free to use; tools/mocap3d/fetch.py --bvh gets them): 127_08 the sprint, and the ones
each file names. Everything else is made by hand in these files.
"""
import argparse
import importlib
import importlib.util
import json
import os

import numpy as np

import body as B
from body import CANON, FPS, PARENT, RAD, Body, qi, qm, qr, qx, soften
from capture import Captures

_spec = importlib.util.spec_from_file_location("anims3d_build", os.path.join(B.ROOT, "tools", "anims3d", "build.py"))
anims3d = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(anims3d)

MOVES = {"long-slide": "slide", "big-landing": "landing"}
PATH_FPS = 10


def travel_at(p, u):
    """The same curve as lib/star/cutscene/timeline.ts travelAt: where he is at place number u (n,)."""
    p = np.asarray(p, float)
    n = len(p) - 1
    k = np.clip(u, 0, n)
    i = np.minimum(max(0, n - 1), np.floor(k)).astype(int)
    f = (k - i)[:, None]
    at = lambda j: p[np.clip(j, 0, n)]
    a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))


def path_of(take):
    """His path: the hips' way over the grass and the way he faces, smoothed; the clip keeps the rest."""
    step = FPS // PATH_FPS
    fw = qr(take.r["hips"], np.array([0, 0, 1.0]))
    yaw = np.unwrap(np.arctan2(fw[:, 0], fw[:, 2]))
    k = np.stack([take.h[:, 0], take.h[:, 2], yaw / RAD], -1)
    k = soften(k, 40)
    p = np.round(k[::step], 3)
    return p


def clip_of(take, p, fps):
    """The performance measured from its path -> times, local turns per bone, hips' place (the file's own units)."""
    b = take.b
    rig, idx = b.rig, b.rig.b
    t = np.arange(take.n) / FPS
    q = travel_at(p, t * PATH_FPS)
    un = qx([0, 1, 0], -q[:, 2] * RAD)
    h = take.h.copy()
    h[:, 0] -= q[:, 0]
    h[:, 2] -= q[:, 1]
    h = qr(un, h)
    rots = {}
    for k in CANON:
        r = take.r[k]
        if k == "hips":
            r = qm(un, r)
            pq = rig.restQ[rig.parent[idx[k]]]
            loc = qm(qi(pq), qm(r, b.restQ[k]))
            hips = qr(qi(pq), h - rig.restP[rig.parent[idx[k]]]) / rig.restS[rig.parent[idx[k]]]
        else:
            loc = qm(qi(b.restQ[PARENT[k]]), qm(r, b.restQ[k]))
        loc = loc / np.linalg.norm(loc, axis=-1, keepdims=True)
        for i in range(1, len(loc)):
            if np.dot(loc[i - 1], loc[i]) < 0:
                loc[i] = -loc[i]
        rots[k] = loc
    step = FPS // fps
    keep = np.arange(0, take.n, step)
    return t[keep], {k: list(v[keep]) for k, v in rots.items()}, list(hips[keep])


def write(b, name, show):
    """show: dict(men={id: Take}, moments={name: seconds}, source=str)"""
    baked, meta, data = [], {}, {"id": name, "dur": round((next(iter(show["men"].values())).n - 1) / FPS, 3), "moments": show["moments"], "men": {}}
    for who, take in show["men"].items():
        start = show.get("from", {}).get(who, 0)
        cut = take.cut(start, take.n)
        p = path_of(cut)
        times, rots, hips = clip_of(cut, p, 60 if who == "you" else 30)
        clip = f"{name}:{who}"
        baked.append((clip, times, rots, hips))
        meta[clip] = dict(duration=round(float(times[-1]), 4), loop=False, source=show["source"])
        data["men"][who] = dict(at=round(start / FPS, 3), clip=clip, fps=PATH_FPS, p=p.tolist())
    glb = os.path.join(B.ROOT, "public", "star", "anims3d", f"celeb-{name}.glb")
    size = anims3d.write(b.rig, b.rig.json, baked, meta, glb, b.rig.hipsY)
    out = os.path.join(B.ROOT, "lib", "star", "cutscene", "celebrations")
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, f"{name}.json"), "w") as f:
        json.dump(data, f, separators=(",", ":"))
        f.write("\n")
    print(f"{name}: {len(baked)} men, {data['dur']} s, clip file {size // 1024} KB before packing")


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--cmu", required=True)
    a.add_argument("--skin", default="/tmp/celebrations3d-skin.json")
    a.add_argument("--only", default="")
    o = a.parse_args()
    b = Body(o.skin)
    caps = Captures(b, o.cmu)
    for name, mod in MOVES.items():
        if o.only and name not in o.only.split(","):
            continue
        if not os.path.exists(os.path.join(B.HERE, mod + ".py")):
            continue
        write(b, name, importlib.import_module(mod).make(b, caps))


if __name__ == "__main__":
    main()
