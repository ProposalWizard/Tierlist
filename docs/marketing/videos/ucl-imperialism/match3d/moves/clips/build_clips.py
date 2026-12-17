"""Extra KEYED clips for the UCL imperialism moves (no free capture has them), made with the game's own clip
tools (tools/anims3d clips.py pose language, tools/mocap3d keyed.py steady(), tools/anims3d/build.py bake/write)
on the same skeleton as public/star/anims3d/mocap.glb (people3d anims.glb, "p3"). The clips themselves live in
tools/mocap3d/keyed_moves.py and are built into the game's mocap.glb / mocap-ual.glb by tools/mocap3d/build.py;
this script only checks them (overlap report) and writes a small file the moves page can add on its own.

    python3 build_clips.py [out.glb] [--sheet sheet.png]
    default out: /home/user/Tierlist/.recordings/ucl-imperialism/moves-cache/extra-clips.glb (git-ignored)

Clips:
  bicycle_kick  back to goal, a scissor jump off the left foot, the body laid out flat on its back in the air,
                the right foot whipped over the head through the ball (contact), landing on the hands and back
                (arms take the fall first, the hips last), lying a beat.
  show_card     the referee: hand to the back pocket, then the right arm straight up (the card held), down again.
Checked by the self-overlap measure below (RUL-3D-005: no body part inside another or inside the grass).
"""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = "/home/user/Tierlist"
sys.path[:0] = [os.path.join(ROOT, "tools", "anims3d"), os.path.join(ROOT, "tools", "mocap3d")]
from curves import K, lerp  # noqa: E402
from clips import chest, hang, arm, rest_ankle, leg, neutral, leg_dir, SX  # noqa: E402
from keyed import steady  # noqa: E402
from rig import Rig, solve  # noqa: E402
import importlib.util  # noqa: E402
_spec = importlib.util.spec_from_file_location("anims3d_build", os.path.join(ROOT, "tools", "anims3d", "build.py"))
_ab = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_ab)

from keyed_moves import MOVES_KEYED  # noqa: E402  (the clips live in the game's tools now)

EXTRA = {name: (dur, loop, steady(fn, **rates), meta) for name, (dur, loop, fn, meta, rates) in MOVES_KEYED.items()}
EXTRA["_neutral_check"] = (1.0, False, lambda rig, t: neutral(rig, t), {})


def overlap_report(rig, name, dur, fn):
    """RUL-3D-005 measure on the stick body: the closest any two non-neighbouring limbs come (cm) and the lowest
    joint below the grass (cm). Limb = segment between joints, radius ~5 cm (shins/forearms) to 9 cm (thighs)."""
    segs = [("thighLm", "shinL", 0.08), ("shinL", "footL", 0.055), ("thighRm", "shinR", 0.08), ("shinR", "footR", 0.055),
            ("armL", "foreL", 0.05), ("foreL", "handL", 0.045), ("armR", "foreR", 0.05), ("foreR", "handR", 0.045),
            ("hips", "spine3", 0.13), ("neck", "head", 0.09)]
    near = {("thighLm", "thighRm"), ("armL", "spine3"), ("armR", "spine3"), ("hips", "neck"), ("neck", "hips")}

    def segd(a, b, c, d):
        u, v, w = b - a, d - c, a - c
        A, B, C, D, E = u @ u, u @ v, v @ v, u @ w, v @ w
        den = A * C - B * B
        s = np.clip((B * E - C * D) / den, 0, 1) if den > 1e-9 else 0.0
        tt = np.clip((A * E - B * D) / den if den > 1e-9 else E / C, 0, 1)
        s = np.clip((B * tt - D) / A, 0, 1) if A > 1e-9 else 0.0
        return np.linalg.norm((a + u * s) - (c + v * tt))
    worst, worst_at, low, low_at = 9.0, None, 9.0, None
    for i in range(int(dur * 30) + 1):
        _, _, c = solve(rig, fn(rig, i / 30))
        P = {k: c.pos(k) for k in ("thighL", "shinL", "footL", "thighR", "shinR", "footR", "armL", "foreL", "handL", "armR", "foreR", "handR", "hips", "spine3", "neck", "head", "toeL", "toeR")}
        P["thighLm"] = P["thighL"] * 0.6 + P["shinL"] * 0.4
        P["thighRm"] = P["thighR"] * 0.6 + P["shinR"] * 0.4
        for k in ("footL", "footR", "toeL", "toeR", "handL", "handR", "head", "hips", "spine3"):
            if P[k][1] < low:
                low, low_at = P[k][1], (round(i / 30, 2), k)
        for x in range(len(segs)):
            for y in range(x + 1, len(segs)):
                a, b, ra = segs[x]
                cc, d, rb = segs[y]
                if len({a, b} & {cc, d}) or (a, cc) in near or (cc, a) in near:
                    continue
                if {a[-1], cc[-1]} == {"L", "R"} and a[:-1] in ("arm", "fore") and cc[:-1] in ("arm", "fore"):
                    pass
                g = segd(P[a], P[b], P[cc], P[d]) - ra - rb
                if g < worst:
                    worst, worst_at = g, (round(i / 30, 2), f"{a}-{b}", f"{cc}-{d}")
    print(f"{name}: closest limbs {worst * 100:.1f} cm at {worst_at}; lowest joint {low * 100:.1f} cm at {low_at} (ankle/hand joints sit ~5-9 cm up)")
    return worst


def main():
    args = sys.argv[1:]
    out = next((a for a in args if a.endswith(".glb")), "/home/user/Tierlist/.recordings/ucl-imperialism/moves-cache/extra-clips.glb")
    rig = Rig("p3", os.path.join(ROOT, "public", "star", "people3d", "anims.glb"))
    for name, (dur, loop, fn, m) in EXTRA.items():
        overlap_report(rig, name, dur, fn)
    keep = {k: v for k, v in EXTRA.items() if not k.startswith('_')}
    baked, meta = _ab.bake(rig, keep)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    size = _ab.write(rig, rig.json, baked, meta, out, float(rig.T[rig.b["hips"]][1]))
    print(out, size, "bytes", {k: {kk: v for kk, v in m.items() if kk in ("contact", "contactPoint")} for k, m in meta.items()})
    if "--sheet" in args:
        _ab.sheet(rig, keep, args[args.index("--sheet") + 1])


if __name__ == "__main__":
    main()
