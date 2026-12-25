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
from body import body, BONES, CANON, BR, ROOT, qmul, qinv, qrot  # noqa: E402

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


def on_heads(clip, b):
    """The same keys on every head the match can draw, at the match's own build. No two bodies have quite the same legs, so
    the ball is moved a little to meet that man's boot at each touch: → {head: [[across, along] for each touch]}, and the
    furthest any boot is from the ball once that is done (cm)."""
    nudge, far, most = {}, 0.0, 0.0
    loc, hip, ball, t = play(b)
    rel = ball - stand(clip.bd, hip)
    for h in HEADS:
        bd = body(h)
        hh = hip * (bd.hipsY / clip.bd.hipsY)
        O = stand(bd, hh)
        got = []
        for q in getattr(clip.m, "TOUCHES", []):
            f = min(len(t) - 1, int(round(q["t"] * 60)))
            V = (bd.skin(loc, hh, f, match=True)[0]) - O[f] * bd.build
            side = {"L": "Left", "R": "Right"}[q["foot"]]
            tri = bd.g["I"]
            tri = tri[np.isin(bd.dom[tri[:, 0]], [side + "Foot", side + "ToeBase"])]
            A, B, D = (V[tri[:, i]] for i in range(3))
            mid = (A + B + D) / 3
            n = np.zeros(2)
            for _ in range(6):
                c = (rel[f] + [n[0], 0, n[1]]) * bd.build         # the ball goes out with his build (style3d/skillPlay.ts)
                c[1] = rel[f, 1]
                d = C.tri_dist(c, A, B, D)
                g = d.min() - BR
                if abs(g) < 0.001 or q["part"] == "sole":
                    break
                v = (c - mid[int(d.argmin())])[[0, 2]]
                n = n - v / max(1e-6, np.linalg.norm(v)) * g * 1.05 / bd.build[[0, 2]]
            c = (rel[f] + [n[0], 0, n[1]]) * bd.build
            c[1] = rel[f, 1]
            # a sole rides on the ball, so nothing sideways closes that gap: it gets a centimetre more
            far = max(far, abs(C.tri_dist(c, A, B, D).min() - BR) * 100 - (1.0 if q["part"] == "sole" else 0))
            most = max(most, float(np.linalg.norm(n)) * 100)
            got.append([round(float(n[0]), 3), round(float(n[1]), 3)])
        nudge[h] = got
    return nudge, far, most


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
             nudge=clip.nudge, go=round(float(m.GO), 3), exit=round(float(m.EXIT), 1),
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
    W.j["scenes"] = [{"nodes": [0], "extras": {"hipsY": float(bd.T[bd.b["hips"]][1]), "clips": {c.m.NAME: info(c, b) for c, b in done}}}]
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
    for v in ("behind", "side"):
        for f in fr:
            cam = D.view(v, (hip[f, 0] * clip.bd.unit, hip[f, 2] * clip.bd.unit), *size)
            cells.append(D.picture(clip.bd, loc, hip, f, cam, *size, ball=ball[f], turn=sp[f], kit="red", grid=False))
            lab.append(f"{t[f]:.2f} s" + ("  touch" if any(abs(t[f] - q) < 0.02 for q in tt) else ""))
    return D.sheet(cells, len(fr), path, title=clip.m.LABEL, labels=lab, quality=72)


def main():
    a = sys.argv[1:]
    only = [x for x in a if not x.startswith("--")]
    todo = [m for m in moves() if not only or m.NAME in only]
    done, bad = [], 0
    print(f"{'move':<20}{'secs':>5}{'touches: cm off the ball':>30}{'8 heads':>9}{'moved':>6}{'ball in':>8}{'inside':>7}{'slide':>6}{'grass':>10}{'turn':>5}")
    for m in todo:
        c = E.Clip(m)
        b = bake(c)
        loc, hip, ball, t = play(b)
        o, f = C.check(c, loc, hip, ball, t)
        c.nudge, far, most = on_heads(c, b)
        if far > C.LIMIT["touch"]:
            f.append(f"on another head a touch is {far:.1f} cm from the ball")
        if most > 8:
            f.append(f"on another head the ball has to move {most:.1f} cm to meet the boot")
        print(f"{m.LABEL:<20}{b['t'][-1]:>5.2f}{', '.join(f'{x:+.1f}' for x in o['touch']) or 'none':>30}{far:>9.1f}{most:>6.1f}{o['ball']:>8.1f}{o['inside']:>7.1f}{o['slide']:>6.1f}{o['over']:>5.1f}/{o['under']:<4.1f}{o['turn']:>5.0f}  {'ok' if not f else 'FAILED'}")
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
