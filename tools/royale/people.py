"""
The footballers: hard, big-jawed, 1970s, each a shape you know from across the map. `python people.py <out> [kind ...]` draws them; `--mesh <file>` writes their parts for the 3D match.
A man faces +X. Joints: hips > body > head, arms (upper, lower); hips > legs (upper, lower).
"""
import sys, json, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
# hip height, body (wide, deep, tall), belly, head size, leg and arm thickness, skin, shirt, sleeves, shorts, socks, boots
K = dict(
    leaguer=dict(hip=0.62, w=0.62, d=0.46, t=0.58, belly=0.34, head=0.27, leg=0.13, arm=0.105, skin="skin", shirt="tomato", sleeve="cream", shorts="white", sock="tomato", boot="mud", mud=True),
    half=dict(hip=0.92, w=1.02, d=0.6, t=0.92, belly=0, head=0.3, leg=0.2, arm=0.185, skin="skin", shirt="tomato", sleeve="tomato", shorts="white", sock="tomato", boot="navy"),
    header=dict(hip=0.66, w=0.78, d=0.5, t=0.6, belly=0, head=0.33, leg=0.155, arm=0.14, skin="skin2", shirt="tomato", sleeve="cream", shorts="navy", sock="cream", boot="navy"),
    kicker=dict(hip=0.84, w=0.52, d=0.36, t=0.66, belly=0, head=0.26, leg=0.11, arm=0.09, skin="skin", shirt="tomato", sleeve="tomato", shorts="white", sock="cream", boot="white"),
    winger=dict(hip=0.78, w=0.46, d=0.34, t=0.56, belly=0, head=0.25, leg=0.1, arm=0.08, skin="skin3", shirt="tomato", sleeve="cream", shorts="white", sock="tomato", boot="pink"),
    keeper=dict(hip=0.86, w=0.72, d=0.42, t=0.74, belly=0, head=0.28, leg=0.13, arm=0.12, skin="skin", shirt="mustard", sleeve="mustard", shorts="navy", sock="mustard", boot="navy", glove=True),
    stopper=dict(hip=0.82, w=0.74, d=0.44, t=0.74, belly=0, head=0.28, leg=0.14, arm=0.12, skin="skin", shirt="blue", sleeve="cream", shorts="cream", sock="blue", boot="navy"),
    stopper2=dict(hip=0.8, w=0.66, d=0.42, t=0.7, belly=0, head=0.28, leg=0.13, arm=0.11, skin="skin3", shirt="blue", sleeve="cream", shorts="cream", sock="blue", boot="navy"),
    builder=dict(hip=0.62, w=0.64, d=0.46, t=0.56, belly=0.3, head=0.27, leg=0.14, arm=0.11, skin="skin", shirt="mustard", sleeve="cream", shorts="blue", sock="blue", boot="mud", long=True),
)
def head(kind, k):
    """Built round the top of the neck."""
    r, s = k["head"], k["skin"]; rod((0, 0, -0.06), (0, 0, r * 0.5), r * 0.5, s, 10); ball(0.02, 0, r * 1.05, r, s, (0.96, 0.9, 1.05), 16); ball(r * 0.3, 0, r * 0.52, r * 0.66, s, (0.95, 1.05, 0.62), 12)   # skull, jaw
    for y in (-1, 1): ball(0, y * r * 0.92, r * 0.98, r * 0.22, s, n=8); ball(r * 0.84, y * r * 0.34, r * 1.14, r * 0.22, "white", (0.6, 1, 1.15), 10); ball(r * 0.95, y * r * 0.32, r * 1.12, r * 0.11, "navy", n=6)
    ball(r * 1.05, 0, r * 0.9, r * (0.3 if kind == "half" else 0.24), s, n=8)
    def brow(c, tilt=0.28): [rod((r * 0.9, y * r * 0.12, r * 1.34), (r * 0.82, y * r * 0.62, r * (1.34 + tilt * 0.6)), r * 0.095, c, 6) for y in (-1, 1)]
    def cap(c, back=1.0, top=1.0): ball(-r * 0.12, 0, r * 1.25, r * 1.03, c, (1.0, 0.98, 0.95 * top), 16)
    def burns(c): [box(r * 0.3, y * r * 0.88, r * 0.5, r * 0.34, r * 0.16, r * 0.75, c) for y in (-1, 1)]
    if kind == "leaguer":
        cap("ginger", top=0.98); brow("ginger", -0.15); burns("ginger"); [ball(-r * 0.2 + x * r, y * r, r * 2.1, r * 0.26, "ginger", (1, 1, 1.3), 7) for x, y in ((0.2, 0.3), (-0.3, -0.4), (-0.1, 0.5), (0.4, -0.15))]
    elif kind == "half":
        ball(-r * 0.1, 0, r * 1.42, r * 0.95, "hair", (1, 0.96, 0.8), 14); brow("hair"); cyl(0, 0, r * 1.38, r * 1.06, r * 0.3, "white", n=16); burns("hair"); box(r * 0.88, 0, r * 0.3, r * 0.14, r * 0.62, r * 0.1, "navy")
    elif kind == "header":
        brow("navy", 0.4); ball(r * 0.1, 0, r * 1.6, r * 0.75, "skin2", (1.1, 0.95, 0.6), 14); box(r * 0.9, 0, r * 0.26, r * 0.14, r * 0.55, r * 0.11, "white")
        for y in (-1, 1): box(r * 0.42, y * r * 0.5, r * 0.02, r * 0.5, r * 0.2, r * 0.2, "navy")
    elif kind == "kicker":
        cap("fair"); brow("fair", 0.1); ball(-r * 0.55, 0, r * 0.35, r * 0.95, "fair", (0.75, 1.15, 1.25), 14); [ball(-r * 0.1, y * r * 0.95, r * 0.45, r * 0.42, "fair", (0.8, 0.7, 1.8), 10) for y in (-1, 1)]; cyl(0.0, 0, r * 1.3, r * 1.07, r * 0.2, "tomato", n=16)
    elif kind == "winger":
        ball(-r * 0.2, 0, r * 1.75, r * 1.2, "hair", (1, 1.05, 0.95), 14); brow("hair", 0.3); cyl(0.02, 0, r * 1.34, r * 1.04, r * 0.16, "gold", n=16); box(r * 0.9, 0, r * 0.32, r * 0.12, r * 0.6, r * 0.17, "white")
    elif kind == "keeper":
        ball(-r * 0.1, 0, r * 1.5, r * 1.0, "bottle", (1, 1, 0.72), 16); box(r * 0.95, 0, r * 1.45, r * 0.7, r * 1.3, r * 0.14, "bottle", taper=0.8); brow("hair", 0.3); rod((r * 0.98, -r * 0.42, r * 0.66), (r * 0.98, r * 0.42, r * 0.66), r * 0.15, "hair", 6)
    elif kind == "stopper": cap("hair", top=0.95); brow("hair"); burns("hair"); rod((r * 0.98, -r * 0.45, r * 0.64), (r * 0.98, r * 0.45, r * 0.64), r * 0.17, "hair", 6)
    elif kind == "stopper2": ball(-r * 0.1, 0, r * 1.5, r * 1.02, "hair", (1, 1, 0.85), 14); brow("hair"); ball(r * 0.35, 0, r * 0.36, r * 0.66, "hair", (1, 1, 0.6), 10)
    elif kind == "builder": brow("hair", 0.05); ball(0, 0, r * 1.5, r * 1.1, "gold", (1, 1, 0.8), 16); cyl(0.04, 0, r * 1.36, r * 1.35, r * 0.13, "gold", n=16); rod((r * 1.0, -r * 0.5, r * 0.62), (r * 1.0, r * 0.5, r * 0.62), r * 0.2, "hair", 6)
def body(kind, k):
    w, d, t = k["w"], k["d"], k["t"]; box(0, 0, -0.1, d * 0.84, w * 0.8, 0.2, k["shorts"], taper=1.0); a = [(d * 0.38, w * 0.38, 0), (d * 0.46, w * 0.46, t * 0.5), (d * 0.42, w * 0.5, t * 0.82), (d * 0.24, w * 0.28, t)]; n = 14; vs = []
    for dx, dy, z in a: vs += [(math.copysign(abs(math.cos(i / n * math.tau)) ** 0.7, math.cos(i / n * math.tau)) * dx, math.copysign(abs(math.sin(i / n * math.tau)) ** 0.7, math.sin(i / n * math.tau)) * dy, z) for i in range(n)]
    mesh(vs, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(3 * n, 4 * n))], k["shirt"], True)
    if k["belly"]: ball(d * 0.2, 0, t * 0.34, k["belly"], k["shirt"], (1, 1.05, 0.95), 16)
    cyl(0.01, 0, t - 0.03, w * 0.24, 0.09, "cream", n=12)
    mesh([(-d * 0.48, -w * 0.13, t * 0.3), (-d * 0.48, w * 0.13, t * 0.3), (-d * 0.46, w * 0.13, t * 0.72), (-d * 0.46, -w * 0.13, t * 0.72)], [(0, 1, 2, 3), (3, 2, 1, 0)], "cream")   # his number
def upper_arm(k): L = k["t"] * 0.5; ball(0, 0, 0, k["arm"] * 1.35, k["sleeve"], n=10); rod((0, 0, 0), (0, 0, -L), k["arm"] * 1.25, k["sleeve"], 10, k["arm"] * 1.2)
def lower_arm(k): L = k["t"] * 0.42; a = k["arm"]; s = k["sleeve"] if k.get("glove") else k["skin"]; rod((0, 0, 0.02), (0, 0, -L), a * 0.95, s, 10, a * 0.85); ball(0.0, 0, -L - a * 0.5, a * (2.0 if k.get("glove") else 1.25), "cream" if k.get("glove") else k["skin"], (1, 0.8, 1.1), 10)
def upper_leg(k): L = k["hip"] * 0.47; rod((0, 0, 0.06), (0, 0, -L * (1.0 if k.get("long") else 0.78)), k["leg"] * 1.35, k["shorts"], 10, k["leg"] * 1.5); rod((0, 0, -L * 0.6), (0, 0, -L), k["leg"], k["skin"], 10); ball(0, 0, -L, k["leg"] * 1.02, k["shorts"] if k.get("long") else "mud" if k.get("mud") else k["skin"], n=10)
def lower_leg(k): L = k["hip"] * 0.53; l = k["leg"]; rod((0, 0, 0), (0, 0, -L + 0.1), l * 1.02, k["sock"], 10, l * 0.82); cyl(0, 0, -L * 0.3, l * 1.14, 0.07, "cream" if k["sock"] != "cream" else "tomato", n=10); box(l * 0.55, 0, -L, l * 2.9, l * 1.8, l * 1.1, k["boot"], taper=0.72, lean=(-l * 0.25, 0)); box(l * 0.55, 0, -L - 0.01, l * 3.0, l * 1.9, 0.05, "white" if k["boot"] in ("pink", "mud") else "slate")
def joints(k): return dict(body=(0, 0, k["hip"]), head=(0.02, 0, k["t"]), arm=(0, k["w"] * 0.52, k["t"] * 0.8), fore=(0, 0, -k["t"] * 0.5), leg=(0, k["w"] * 0.22, k["hip"]), shin=(0, 0, -k["hip"] * 0.47))
def pose(kind, act, t):
    """Angles about Y (forward is negative for legs and arms going up in front): body lean, lift, head, arm L/R (swing, out), elbow L/R, leg L/R, knee L/R. Same numbers as components/royale/match/pose.ts."""
    s, c = math.sin(t * math.tau), math.cos(t * math.tau); big = kind in ("half",); q = dict(lean=0.0, lift=0.0, turn=0.0, head=-0.28, armL=0.15, armR=0.15, outL=0.28, outR=0.28, elL=-0.5, elR=-0.5, legL=0.0, legR=0.0, kneeL=0.0, kneeR=0.0)
    if act == "run":
        a = 0.75 if big else 1.0; q.update(lean=0.24 if kind != "header" else 0.62, lift=0.07 * abs(c), turn=0.16 * s, head=-0.4 if kind != "header" else -0.75, armL=0.95 * s * a, armR=-0.95 * s * a, elL=-1.35, elR=-1.35, legL=-0.95 * s * a - 0.1, legR=0.95 * s * a - 0.1, kneeL=0.55 + 0.75 * max(0, c) + 0.2 * s, kneeR=0.55 + 0.75 * max(0, -c) - 0.2 * s)
    elif act == "kick":   # 0 wind up, .35 strike, 1 follow through
        u = min(1, t / 0.4); v = max(0, (t - 0.4) / 0.6); sw = 1.15 * (1 - u) - 1.35 * u * (1 - v * 0.55); q.update(lean=0.1 - 0.3 * u, lift=0.04 * u, turn=0.35 - 0.7 * u, armL=-1.2 * u, armR=1.0 * u, outL=0.9, outR=0.7, legR=sw, kneeR=1.4 * (1 - u), legL=0.12, kneeL=0.25, head=-0.2)
    elif act == "stand": q.update(lift=-0.02, armL=0.05 + 0.05 * s, armR=0.05 - 0.05 * s, elL=-0.75, elR=-0.75, outL=0.4, outR=0.4, legL=-0.08, legR=0.1)
    elif act == "cheer": q.update(lift=0.16 * abs(s), armL=-2.7, armR=-2.7, outL=0.5 + 0.2 * s, outR=0.5 - 0.2 * s, elL=-0.3, elR=-0.3, legL=-0.25, legR=0.25, kneeL=0.5, kneeR=0.5, head=-0.55)
    elif act == "throw": u = math.sin(min(1, t) * math.pi); q.update(lean=-0.2 + 0.5 * t, turn=0.5 - t, armR=-2.9 + 2.2 * t, elR=-1.1 * (1 - t), armL=-0.9, outL=0.6, legL=-0.3, legR=0.3)
    elif act == "down": q.update(lean=0, lift=0, flat=1, armL=-2.4, armR=-2.0, outL=0.9, outR=0.7, legL=-0.2, legR=0.15, kneeL=0.6, kneeR=0.3)
    return q
def place(kind, act, t, rz):
    """The whole man, posed."""
    k = K[kind]; J = joints(k); q = pose(kind, act, t); flat = q.get("flat")
    with at(0, 0, (0.28 if flat else 0) + q["lift"], rz=rz):
        with at(k["hip"] * 0.7 if flat else 0, 0, 0, ry=-math.pi / 2 * 0.96 if flat else 0):
            hx = math.sin(q["lean"]) * k["hip"] * 0.0
            with at(*J["body"], rz=q["turn"], ry=q["lean"]):
                body(kind, k)
                with at(*J["head"], ry=q["head"], rz=-q["turn"]): head(kind, k)
                for s, a in ((1, "L"), (-1, "R")):
                    with at(J["arm"][0], J["arm"][1] * s, J["arm"][2], ry=q["arm" + a], rx=q["out" + a] * s):
                        upper_arm(k)
                        with at(*J["fore"], ry=q["el" + a]): lower_arm(k)
            for s, a in ((1, "L"), (-1, "R")):
                with at(0, J["leg"][1] * s, J["leg"][2], ry=q["leg" + a]):
                    upper_leg(k)
                    with at(*J["shin"], ry=q["knee" + a]): lower_leg(k)
DIRS = [math.pi / 4, 0, -math.pi / 4, -math.pi / 2, -math.pi * 3 / 4]  # down the screen, down-left, left, up-left, up; the rest are these mirrored
FRAMES = [("run", i / 6) for i in range(6)] + [("kick", 0.0), ("kick", 0.4), ("kick", 1.0), ("stand", 0.0), ("cheer", 0.25), ("down", 0.0)]
CELL = 160; TALL = 184; UP = 56   # a cell of the sheet, and how far below its middle his feet are
def sheet(kind, out):
    frames = FRAMES if kind not in ("keeper", "builder", "stopper", "stopper2") else [("stand", 0), ("throw", 0.05), ("throw", 0.9), ("cheer", 0.25)] + ([("run", i / 6) for i in range(6)] if kind == "builder" else []); im = Image.new("RGBA", (CELL * len(frames), TALL * 5)); ppu = PPU * 0.8 if kind == "half" else PPU
    for j, rz in enumerate(DIRS):
        for i, (act, t) in enumerate(frames): reset(); place(kind, act, t, rz); p = shoot(out, CELL, TALL, UP, ppu=ppu, men=True); im.paste(ink(p, line=1.25, dots=4.2), (i * CELL, j * TALL))
    im.save(f"{out}/man-{kind}.png")
def portrait(kind, out, act="stand", t=0.0, turn=0.1, name=None):
    reset(); place(kind, act, t, math.pi / 4 + turn); im = ink(shoot(out, 420, 500, 118, ppu=150 if kind == 'half' else 185, men=True), line=2.6, dots=6.5, thin=0.9); im.save(f"{out}/face-{name or kind}.png")
def dump(path):
    """Every part in its own joint's space, for components/royale/match: corner (3 x int16, thousandths), normal (3 x int8), ink (uint8): 10 bytes, padded to 12."""
    import struct
    kit.LOW[0] = 0.72; inks = list(INK); out = dict(inks=[INK[i] for i in inks], kinds={}); raw = bytearray(); n = 0
    for kind, k in K.items():
        o = dict(J=joints(k), head=k["head"], parts={})
        for name, f in (("body", lambda: body(kind, k)), ("head", lambda: head(kind, k)), ("arm", lambda: upper_arm(k)), ("fore", lambda: lower_arm(k)), ("leg", lambda: upper_leg(k)), ("shin", lambda: lower_leg(k))):
            reset(); f(); start = n
            for ob in kit.PARTS:
                me = ob.data; me.calc_loop_triangles()
                for tr in me.loop_triangles:
                    ik = inks.index(me.materials[tr.material_index].name.split(".")[0])
                    for vi in tr.vertices: v = ob.matrix_world @ me.vertices[vi].co; q = ob.matrix_world.to_3x3() @ (me.vertices[vi].normal if me.polygons[tr.polygon_index].use_smooth else tr.normal); raw += struct.pack("<3h3bB2x", *[round(c * 1000) for c in v], *[round(c * 127) for c in q.normalized()], ik); n += 1
            o["parts"][name] = [start, n - start]
        out["kinds"][kind] = o
    open(path + ".bin", "wb").write(raw); json.dump(out, open(path + ".json", "w"), separators=(",", ":"))
if __name__ == "__main__":
    so = os.dup(1); nul = os.open(os.devnull, os.O_WRONLY); args = sys.argv[1:]
    if args[0] == "--mesh": os.dup2(nul, 1); dump(args[1]); sys.exit()
    out = args[0]; os.makedirs(out, exist_ok=True); faces = "--faces" in args; kinds = [a for a in args[1:] if a in K] or list(K)
    for k in kinds: os.dup2(nul, 1); portrait(k, out) if faces else sheet(k, out); os.dup2(so, 1); print(k, flush=True)
