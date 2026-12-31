"""Makes the whole set.   python tools/club/build.py [name ...]   ->  public/club/<pack>.bin + set.json
A pack is gzip: for each model, points (3 x int16, 1/900 unit), looks (3 x int8), uv (2 x int16, 1/512), colour (4 x u8),
extra (4 x u8: surface, sky, kit or part, gloss), corners (u16 or u32), the corners worth drawing from far away, ground shade (u8 grid). Sizes are in set.json."""
import sys, os, json, gzip, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUT = os.path.abspath(HERE + "/../../public/club")
import kit, things, ladder, stadium, life, lands, bench
def pack(name, models):
    blob, info = [], {}; at = 0
    def put(a):
        nonlocal at; b = a.tobytes(); b += b"\0" * (-len(b) % 4); blob.append(b); p = at; at += len(b); return p
    for k, o in models.items():
        F2 = o.get("F2", o["F"]); n = len(o["P"]); big = n > 65535; q = lambda a, s, t, lim: np.clip(np.round(a * s), -lim, lim - 1).astype(t); u = o["U"] - np.floor(o["U"].min(0) / 8) * 8 if n else o["U"]
        info[k] = dict(n=n, i=int(o["F"].size), big=big, pos=put(q(o["P"], o.get("scale", 900), np.int16, 32768)), nor=put(np.clip(np.round(o["N"] * 127), -127, 127).astype(np.int8)), uv=put(q(u, 512, np.int16, 32768)), col=put(np.clip(o["C"], 0, 255).astype(np.uint8)), ext=put(np.clip(o["X"], 0, 255).astype(np.uint8)), idx=put(o["F"].astype(np.uint32 if big else np.uint16)), far=int(F2.size), fi=put(F2.astype(np.uint32 if big else np.uint16)), shuts=[[round(float(v), 2) for v in f] for f in o.get("shuts", [])], sh=put((np.clip(o["shade"], 0, 1) * 255).astype(np.uint8)), sw=o["shade"].shape[1], sd=o["shade"].shape[0], box=[round(float(v), 2) for v in o["box"]], top=round(o["top"], 2), **({"refs": o["refs"]} if o.get("refs") else {}), **({"scale": o["scale"]} if "scale" in o else {}), fans=[[round(float(v), 2) for v in f] for f in o["fans"]], lamps=[[round(float(v), 2) for v in f] for f in o["lamps"]])
    raw = b"".join(blob); z = gzip.compress(raw, 9); open(f"{OUT}/{name}.bin", "wb").write(z); return dict(file=f"{name}.bin", kb=len(z) // 1024, models=info)
jobs = {f"stadium{k}": lambda k=k, f=f: {f"stadium.{k}": (f(), (12, 12))} for k, f in stadium.LEVELS.items()}
for L in range(1, 9): jobs[f"level{L}"] = lambda L=L: {f"{k}.{L}": f(L) for k, f in bench.KINDS.items() if L <= ladder.TOP.get(k, 8)} | {f"wall{a}.{L}": bench.wall(L, a) for a in "xz"}
jobs["land"] = lambda: {f"{k}.{s}": f(s) for k, f in (things.ALL | bench.LAND).items() for s in range(1, things.STAGES.get(k, 1) + 1)}
jobs["life"] = lambda: {"oak.1": life.tree("oak", 1), "birch.1": life.tree("birch", 2), "bush.1": life.tree("bush", 3), "person.1": life.person(), "fan.1": life.fan(), "sitter.1": life.sitter(), "tuft.1": life.tuft()}
for name, kinds in lands.PACKS.items(): jobs[f"land-{name}"] = lambda kinds=kinds: {f"{k}.1": f() for k, f in kinds.items()}
def thing(name):
    o = kit.things_box(); g = {a: o[f"{name}.{a}"] for a in "PNUFLMA"}; n = len(g["P"]); X = np.stack([32 + g["L"].astype(int), g["A"], np.zeros(n), g["M"]], 1); F = g["F"].astype(int)
    return dict(P=g["P"], N=g["N"] / 127, U=g["U"] * 8., C=np.tile([255, 255, 255, 0], (n, 1)), X=X, F=F, F2=F, scale=9000, shade=np.ones((2, 2)), box=(1, 1), top=1., fans=[], lamps=[], shuts=[])
for name in sorted({k.split(".")[0] for k in kit.things_box() if "." in k}): jobs[f"thing-{name}"] = lambda name=name: {f"thing.{name}": thing(name)}
def one(name):
    t = time.time(); M = {}
    for k, v in jobs[name]().items(): M[k] = v if isinstance(v, dict) else v[0].done(v[1])
    r = pack(name, M); print(name, r["kb"], "KB", {k: v["i"] // 3 for k, v in r["models"].items()}, round(time.time() - t), "s", flush=True); return name, r
if __name__ == "__main__":
    p = OUT + "/set.json"; S = json.load(open(p)) if os.path.exists(p) else {}; S = {k: v for k, v in S.items() if k in jobs}
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as ex:
        for name, r in ex.map(one, [j for j in jobs if not sys.argv[1:] or any(j == a or (a[-1] == "*" and j.startswith(a[:-1])) for a in sys.argv[1:])]): S[name] = r
    json.dump(S, open(p, "w"), separators=(",", ":"))
