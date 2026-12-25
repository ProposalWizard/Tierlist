"""Build and check every skill move. One command:

    python3 tools/skillmoves/build.py                 all of them: solve, check, write and pack the clip file
    python3 tools/skillmoves/build.py stepover chop   only these (checks and pictures; the file is not written)
      --sheets    one picture sheet per move into docs/research/pictures/2026-12-25-moves/
      --dry       check only, write nothing

A move is one small file of numbers in moves/ (README.md says how to write one). The checks run on what the game will
play: the keys as they are stored, read back 60 times a second the way three.js reads them. Any failure stops the write.
Packing needs the tools scripts/perf3d/shrink-models.mjs names (or SHRINK_TOOLS=<their folder>).
"""
import json, os, struct, sys, time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import engine as E  # noqa: E402
import check as C  # noqa: E402
from body import body, BONES, CANON, MIRROR, OTHER, BR, ROOT, qmul, qinv  # noqa: E402

OUT = os.path.join(ROOT, "public", "star", "anims3d", "skills.glb")
SHEETS = os.path.join(ROOT, "docs", "research", "pictures", "2026-12-25-moves")
FPS = 30
HEADS = [f"toon-p{i}" for i in range(1, 9)]


def moves():
    got = [E.load(n) for n in E.names()]
    return sorted(got, key=lambda m: m.ORDER)


def bake(clip, fps=FPS):
    """The keys the file holds: every bone's turn and the hips' place, `fps` a second, plus the ball."""
    n = int(np.ceil(clip.dur * fps - 1e-6))
    ts = np.arange(n + 1) / fps
    ix = np.array([clip.at(t) for t in ts])
    return dict(t=ts, loc={k: v[ix] for k, v in clip.loc.items()}, hips=clip.hipsT[ix], ball=clip.ball[ix])


def play(b, fps=60):
    """What the game shows between the keys (turns the short way round, everything else straight)."""
    t = np.arange(0, b["t"][-1] + 1e-9, 1 / fps)
    i = np.clip(np.searchsorted(b["t"], t + 1e-9, "right") - 1, 0, len(b["t"]) - 2)
    u = (t - b["t"][i]) / (b["t"][i + 1] - b["t"][i])
    loc = {}
    for k, q in b["loc"].items():
        a, c = q[i], q[i + 1]
        d = np.sum(a * c, -1)
        c = np.where((d < 0)[:, None], -c, c)
        d = np.clip(np.abs(d), 0, 1)
        th = np.arccos(d)
        s = np.sin(th)
        ok = s > 1e-5
        w0 = np.where(ok, np.sin((1 - u) * th) / np.where(ok, s, 1), 1 - u)
        w1 = np.where(ok, np.sin(u * th) / np.where(ok, s, 1), u)
        loc[k] = E.qmul(np.array([0, 0, 0, 1.0]), a * w0[:, None] + c * w1[:, None])
    mix = lambda x: x[i] * (1 - u)[:, None] + x[i + 1] * u[:, None]
    return loc, mix(b["hips"]), mix(b["ball"]), t


def stand(bd, hips):
    """Where he stands on the grass under a clip's hips: the spot the game pins to his place in the match (his hip bone
    is not in the same spot in every body, so it is taken off)."""
    o = hips * bd.unit
    o = o - bd.rP["hips"]
    o[:, 1] = 0
    return o


def other_foot(bd, loc, hips, ball):
    """The same move off the other foot, the way the game makes it (lib/star/style3d/skillClips.ts mirrorClip): every
    bone's turn from rest reflected on to the other side's bone."""
    F = len(hips)
    order = sorted(BONES, key=lambda k: bd.b[k])
    up = {k: next((q for q in BONES if bd.b[q] == bd.par[bd.b[k]]), None) for k in order}
    arm = bd.R[bd.par[bd.b["hips"]]]
    W, rest = {}, {}
    for k in order:
        W[k] = qmul(W[up[k]] if up[k] else np.broadcast_to(arm, (F, 4)), loc[k])
        rest[k] = qmul(rest[up[k]] if up[k] else arm, bd.R[bd.b[k]])
    M = {k: qmul(qmul(W[MIRROR[k]], qinv(rest[MIRROR[k]])) * np.array([1, -1, -1, 1.0]), rest[k]) for k in order}
    out = {k: qmul(qinv(M[up[k]] if up[k] else np.broadcast_to(arm, (F, 4))), M[k]) for k in order}
    h = hips.copy()
    h[:, 0] = 2 * bd.T[bd.b["hips"]][0] - h[:, 0]
    return out, h, ball * np.array([-1, 1, 1.0])


class Other:
    """A clip seen as its mirror, for the same checks."""

    def __init__(self, c):
        self.bd, self.a, self.b, self.t = c.bd, c.a, c.b, c.t
        self.m = type("M", (), dict(LABEL=c.m.LABEL, TOUCHES=[dict(q, foot=OTHER[q["foot"]]) for q in getattr(c.m, "TOUCHES", [])]))
        self.foot = {OTHER[s]: v for s, v in c.foot.items()}
        self.ps = {"foot" + OTHER[s]: c.ps["foot" + s] for s in "LR"}
        self.Pw = {"foot" + OTHER[s]: c.Pw["foot" + s] for s in "LR"}


def ease(u):
    return u * u * (3 - 2 * u)


def nudged(touch, n, t):
    """This man's own shift of the ball at `t` (the game does the same: skillClips.ts nudgeAt)."""
    n = np.asarray(n, float)
    if t <= touch[0]:
        return n[0]
    for k in range(1, len(touch)):
        if t <= touch[k]:
            return n[k - 1] + (n[k] - n[k - 1]) * ease((t - touch[k - 1]) / max(1e-6, touch[k] - touch[k - 1]))
    return n[-1] * (1 - ease(min(1.0, (t - touch[-1]) / 0.3)))


def on_heads(touches, clip_bd, loc, hip, ball, t):
    """The same keys on every head the match can draw, at the match's own build. No two bodies have quite the same legs, so
    the ball is moved a little to meet that man's boot at each touch: → {head: [[across, along] for each touch]}, the
    furthest any boot is from the ball once that is done, the furthest it had to move, the deepest any boot is in the
    ball at any moment (cm) and when, and for each touch the way from the boot to the ball (a screen that draws its
    ball another size than the clips were made with moves it that way until the skins meet; [0, 0] under a sole)."""
    nudge, far, most, deep, where, away = {}, 0.0, 0.0, 0.0, "", []
    rel = ball - stand(clip_bd, hip)
    tt = [q["t"] for q in touches]
    for h in HEADS:
        bd = body(h)
        hh = hip * (bd.hipsY / clip_bd.hipsY)
        O = stand(bd, hh)
        vs = np.where(np.isin(bd.dom, ["LeftFoot", "LeftToeBase", "RightFoot", "RightToeBase"]))[0]
        new = np.full(len(bd.dom), -1)
        new[vs] = np.arange(len(vs))
        tri = new[bd.g["I"]]
        tri = tri[(tri >= 0).all(1)]
        left = np.char.startswith(bd.dom[vs][tri[:, 0]].astype(str), "Left")
        skin = lambda f: bd.skin(loc, hh, f, match=True, verts=vs)[0] - O[f] * bd.build
        at = lambda f, n: np.array([(rel[f, 0] + n[0]) * bd.build[0], rel[f, 1], (rel[f, 2] + n[1]) * bd.build[2]])   # the ball goes out with his build (style3d/skillPlay.ts)
        got = []
        for q in touches:
            f = min(len(t) - 1, int(round(q["t"] * 60)))
            V = skin(f)
            T = tri[left == (q["foot"] == "L")]
            A, B, D = (V[T[:, i]] for i in range(3))
            mid = (A + B + D) / 3
            n = np.zeros(2)
            for _ in range(6):
                c = at(f, n)
                d = C.tri_dist(c, A, B, D)
                g = d.min() - BR
                if abs(g) < 0.001 or q["part"] == "sole":
                    break
                v = (c - mid[int(d.argmin())])[[0, 2]]
                n = n - v / max(1e-6, np.linalg.norm(v)) * g * 1.05 / bd.build[[0, 2]]
            # a sole rides on the ball, so nothing sideways closes that gap: it gets a centimetre more
            far = max(far, abs(C.tri_dist(at(f, n), A, B, D).min() - BR) * 100 - (1.0 if q["part"] == "sole" else 0))
            most = max(most, float(np.linalg.norm(n)) * 100)
            got.append([round(float(n[0]), 3), round(float(n[1]), 3)])
            if h == HEADS[0]:
                c = at(f, n)
                v = (c - mid[int(C.tri_dist(c, A, B, D).argmin())])[[0, 2]]
                away.append([0, 0] if q["part"] == "sole" else [round(float(x), 2) for x in v / max(1e-6, np.linalg.norm(v))])
        nudge[h] = got
        for f in range(0, len(t), 2):
            c = at(f, nudged(tt, got, t[f]) if got else (0, 0))
            V = skin(f)
            near = tri[np.linalg.norm(V[tri[:, 0]] - c, axis=1) < 0.2]
            if len(near):
                into = (BR - C.tri_dist(c, V[near[:, 0]], V[near[:, 1]], V[near[:, 2]]).min()) * 100
                if into > deep:
                    deep, where = float(into), f"{h} at {t[f]:.2f}"
    return nudge, far, most, deep, where, away


class Writer:
    def __init__(self):
        self.j = {"asset": {"version": "2.0", "generator": "knowitball tools/skillmoves/build.py"}, "bufferViews": [], "accessors": []}
        self.blob = bytearray()

    def acc(self, arr, typ):
        arr = np.asarray(arr, np.float32)
        while len(self.blob) % 4:
            self.blob.append(0)
        self.j["bufferViews"].append({"buffer": 0, "byteOffset": len(self.blob), "byteLength": arr.nbytes})
        self.blob += arr.tobytes()
        a = {"bufferView": len(self.j["bufferViews"]) - 1, "componentType": 5126, "count": int(arr.shape[0]), "type": typ}
        if typ == "SCALAR":
            a["min"], a["max"] = [float(arr.min())], [float(arr.max())]
        self.j["accessors"].append(a)
        return len(self.j["accessors"]) - 1

    def save(self, path):
        while len(self.blob) % 4:
            self.blob.append(0)
        self.j["buffers"] = [{"byteLength": len(self.blob)}]
        js = json.dumps(self.j, separators=(",", ":")).encode()
        while len(js) % 4:
            js += b" "
        out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(self.blob))
        out += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(self.blob), 0x004E4942) + bytes(self.blob)
        open(path, "wb").write(out)
        return len(out)


def info(clip, b):
    """What the game reads about a move: its touches, when each boot is down, the ball's path seen from him, his own way."""
    m, bd = clip.m, clip.bd
    r = lambda v, n=3: [round(float(x), n) for x in v]
    H = stand(bd, b["hips"])
    a, z = clip.at(0), clip.at(clip.dur)
    first = clip.foot
    d = dict(duration=round(float(b["t"][-1]), 4), loop=False, label=m.LABEL, foot="R",
             touches=[[round(q["t"], 3), q["foot"], q["part"]] for q in getattr(m, "TOUCHES", [])],
             plants={s: [[round(max(0, q["t0"]), 3), round(min(clip.dur, q["t1"]), 3)] for q in first[s]["plants"] if q["t1"] > 0 and q["t0"] < clip.dur] for s in "LR"},
             nudge=clip.nudge, nudgeM=clip.nudgeM, away=clip.away, go=round(float(m.GO), 3), exit=round(float(m.EXIT), 1),
             speed=[round(float(np.linalg.norm(clip.vel[a])), 2), round(float(np.linalg.norm(clip.vel[z])), 2)],
             # the ball seen from where he stands (x = his left, up, z = ahead) at every key
             ball=[r([p[0] - h[0], p[1], p[2] - h[2]]) for p, h in zip(b["ball"], H)])
    return d


def write(done, path):
    """The clip file: the match man's own bones, one clip per move."""
    W = Writer()
    bd = body()
    keep = ["Armature"] + [CANON[k] for k in BONES]
    at = {n: i for i, n in enumerate(keep)}
    nodes = []
    for n in keep:
        i = bd.idx[n]
        nodes.append({"name": n, "translation": [float(x) for x in bd.T[i]], "rotation": [float(x) for x in bd.R[i]], "scale": [float(x) for x in bd.S[i]]})
    for n in keep:
        p = bd.par[bd.idx[n]]
        if p >= 0:
            nodes[at[bd.names[p]]].setdefault("children", []).append(at[n])
    W.j["nodes"] = nodes
    W.j["scenes"] = [{"nodes": [0], "extras": {"hipsY": float(bd.T[bd.b["hips"]][1]), "ballR": BR, "clips": {c.m.NAME: info(c, b) for c, b in done}}}]
    W.j["scene"] = 0
    anims = []
    for c, b in done:
        tin = W.acc(b["t"], "SCALAR")
        sm, ch = [], []
        for k in BONES:
            sm.append({"input": tin, "output": W.acc(b["loc"][k], "VEC4"), "interpolation": "LINEAR"})
            ch.append({"sampler": len(sm) - 1, "target": {"node": at[CANON[k]], "path": "rotation"}})
        sm.append({"input": tin, "output": W.acc(b["hips"], "VEC3"), "interpolation": "LINEAR"})
        ch.append({"sampler": len(sm) - 1, "target": {"node": at["Hips"], "path": "translation"}})
        anims.append({"name": c.m.NAME, "samplers": sm, "channels": ch})
    W.j["animations"] = anims
    return W.save(path)


def sheet(clip, b, path, n=10, size=(220, 290)):
    """The proof: the move from behind and from his right side, evenly spaced, touches starred."""
    import draw as D
    loc, hip, ball, t = play(b)
    sp = clip.spin(ball)
    want = list(getattr(clip.m, "SHOW", [])) or list(np.linspace(0, t[-1], n))
    fr = [min(len(t) - 1, int(round(x * 60))) for x in want]
    cells, lab = [], []
    tt = [q["t"] for q in getattr(clip.m, "TOUCHES", [])]
    for v in ("behind" if tt else "front", "side"):     # a defender is seen from where you come
        for f in fr:
            cam = D.view(v, (hip[f, 0] * clip.bd.unit, hip[f, 2] * clip.bd.unit), *size)
            cells.append(D.picture(clip.bd, loc, hip, f, cam, *size, ball=ball[f], turn=sp[f], kit="red", grid=False))
            lab.append(f"{t[f]:.2f} s" + ("  touch" if any(abs(t[f] - q) < 0.02 for q in tt) else ""))
    return D.sheet(cells, len(fr), path, title=clip.m.LABEL, labels=lab, quality=72)


# The other foot is the same move on legs that are not quite each other's mirror (a hip may sit 8 cm further out on one
# side), so a boot that stands may give a little more. Nobody sees 3 cm on a phone; more than that is a different move.
LOOSE = dict(touch=2.6, moved=11.0, deep=3.0, slide=3.6, grass=2.6)


def main():
    a = sys.argv[1:]
    only = [x for x in a if not x.startswith("--")]
    todo = [m for m in moves() if not only or m.NAME in only]
    done, bad = [], 0
    print(f"{'':<20}{'':>5}{'':>30}{'every head':>21}{'':>8}{'':>7}{'':>6}{'':>10}{'':>5}   the other foot")
    print(f"{'move':<20}{'secs':>5}{'touches: cm off the ball':>30}{'touch':>9}{'moved':>6}{'in':>6}{'ball in':>8}{'inside':>7}{'slide':>6}{'grass':>10}{'turn':>5}{'touch':>9}{'moved':>6}{'in':>6}{'slide':>6}{'grass':>10}")
    for m in todo:
        c = E.Clip(m)
        b = bake(c)
        loc, hip, ball, t = play(b)
        o, f = C.check(c, loc, hip, ball, t)
        tl = getattr(m, "TOUCHES", [])
        c.nudge, far, most, deep, at, c.away = on_heads(tl, c.bd, loc, hip, ball, t)
        if far > C.LIMIT["touch"]:
            f.append(f"on another head a touch is {far:.1f} cm from the ball")
        if most > 8:
            f.append(f"on another head the ball has to move {most:.1f} cm to meet the boot")
        if deep > LOOSE["deep"]:
            f.append(f"on another head the ball is {deep:.1f} cm inside a boot ({at})")
        x = Other(c)
        L, H, B = other_foot(c.bd, loc, hip, ball)
        o2, f2 = C.check(x, L, H, B, t)
        pair = next((q for q in f2 if "inside each other" in q), "")
        c.nudgeM, far2, most2, deep2, at2, _ = on_heads(x.m.TOUCHES, c.bd, L, H, B, t)
        for v, lim, what in ((far2, LOOSE["touch"], "a touch is {:.1f} cm from the ball"), (most2, LOOSE["moved"], "the ball has to move {:.1f} cm to meet the boot"),
                             (deep2, LOOSE["deep"], "the ball is {:.1f} cm inside a boot (" + at2 + ")"), (o2["slide"], LOOSE["slide"], "a foot slides {:.1f} cm while it stands"),
                             (max(o2["over"], o2["under"]), LOOSE["grass"], "a boot is {:.1f} cm off the grass"), (o2["inside"], C.TOL, "a body part is {:.1f} cm inside another (" + pair + ")")):
            if v > lim:
                f.append("off the other foot " + what.format(v))
        print(f"{m.LABEL:<20}{b['t'][-1]:>5.2f}{', '.join(f'{v:+.1f}' for v in o['touch']) or 'none':>30}{far:>9.1f}{most:>6.1f}{deep:>6.1f}{o['ball']:>8.1f}{o['inside']:>7.1f}{o['slide']:>6.1f}{o['over']:>5.1f}/{o['under']:<4.1f}{o['turn']:>5.0f}"
              f"{far2:>9.1f}{most2:>6.1f}{deep2:>6.1f}{o2['slide']:>6.1f}{o2['over']:>5.1f}/{o2['under']:<4.1f}  {'ok' if not f else 'FAILED'}", flush=True)
        for x in f:
            print("     -", x)
        bad += bool(f)
        done.append((c, b))
        if "--sheets" in a:
            sheet(c, b, os.path.join(SHEETS, f"{m.NAME}.webp"))
    print(f"{len(done)} moves, {bad} with something wrong")
    if bad:
        return 1
    if not only and "--dry" not in a:
        n = write(done, OUT)
        sys.path.insert(0, os.path.join(ROOT, "scripts", "perf3d"))
        from shrink_after_build import shrink
        shrink([OUT])
        print(f"{os.path.relpath(OUT, ROOT)}: {n / 1024:.0f} KB made, {os.path.getsize(OUT) / 1024:.0f} KB packed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
