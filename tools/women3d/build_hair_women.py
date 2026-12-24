"""WOMEN'S TOON HAIR (job M, 28 Nov 2026), built in Blender on each woman's OWN scalp.

The modelled toon styles (tools/hair3d/build_hair.py) are reused as they are: that file is read and
run here (its last line, main(), left out), so every helper (cap, drape, tube, blob, the scalp's mask,
the hairline, the check that nothing goes into the head) is the same code. Only two things differ:
  - the head's collision surface reaches down to her shoulders (HEAD_CUT below her collar, not the
    men's fixed 1.36 m: her head sits lower), so hair that falls to the shoulder rests on them;
  - four styles of her own: a bob, shoulder-length hair, a high ponytail, short set curls.

    blender -b --python tools/women3d/build_hair_women.py -- <head dump dir> <out dir> <base name> [style ...]

Out: <out dir>/hair-<base>-<style>.raw.glb (the same file shape as the men's hair: hair.ts addToonHair reads it).
"""
import os, sys, math, json, random

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "hair3d", "build_hair.py")
code = open(SRC).read()
code = code[: code.rstrip().rfind("main()")]
# her head sits lower than a man's: the surface the hair rests on is cut below her own collar
code = code.replace("keep = (self.P[self.I][:, :, 1] > 1.36).any(axis=1)",
                    "keep = (self.P[self.I][:, :, 1] > self.meta['extras']['kit']['collarY'] - float(os.environ.get('HEAD_CUT_BELOW', '0.10'))).any(axis=1)")
assert "HEAD_CUT_BELOW" in code, "build_hair.py changed: the head's cut line was not found"
G = {"__name__": "build_hair", "__file__": SRC}
exec(compile(code, SRC, "exec"), G)
globals().update({k: v for k, v in G.items() if not k.startswith("__")})


def skirt(H, M, rnd, stop_y, face_az=RAD(58), thick=0.011, flare=0.05, tuck=0.0, fringe=True):
    """Hair worn down as ONE hanging sheet (a toon bob or shoulder-length hair): a cap on the scalp, then from its
    edge round the sides and back a thick shell that falls straight down, held off the head, neck and shoulders,
    to stop_y; open at the face. Its ends curl under by `tuck`. Each column moves with the scalp it hangs from."""
    S = H.S
    lo = lambda az: H.hl(az) - RAD(2)
    cap(M, lo, lambda az, el, f, loc: (0.009 + 0.003 * smooth(RAD(20), RAD(70), el) + 0.0015 * comb(loc)) * S, naz=64,
        rings=(0, 0.05, 0.14, 0.28, 0.45, 0.62, 0.8, 0.92), blend=0.55, shade=lambda az, el, f, p: 0.74 + 0.2 * comb(p))
    # the columns: from the face's edge on his left, round the back, to the face's edge on his right
    ncol = 56
    cols = [lerp(face_az, 2 * math.pi - face_az, i / (ncol - 1)) for i in range(ncol)]
    cols = [((a + math.pi) % (2 * math.pi)) - math.pi for a in cols]
    rows = []
    for az in cols:
        el0 = lo(az) + RAD(6)
        loc, nor, fi = H.ray(az, el0)
        w = H.weights(loc)
        out = Vector((loc.x - H.C.x, 0, loc.z - H.C.z)).normalized()
        top = loc + nor * (RIM + 0.004 * S)
        pts = [top]
        y = top.y
        k = 0
        while y > stop_y:
            y = max(stop_y, y - 0.016 * S)
            t = (top.y - y) / max(1e-3, top.y - stop_y)
            q = Vector((top.x, y, top.z)) + out * (flare * S * smooth(0.0, 0.6, t))
            if tuck and t > 0.82:
                q -= out * tuck * S * smooth(0.82, 1.0, t)
            q = H.push_out(q, (thick * 0.5 + 0.003) * S)
            pts.append(q)
            k += 1
        rows.append((pts, out, w))
    n = min(len(r[0]) for r in rows)
    V, SH, AL, SW, F, W = [], [], [], [], [], []
    def vid(i, j, side):
        return (i * n + j) * 2 + side
    for i, (pts, out, w) in enumerate(rows):
        for j in range(n):
            p = pts[min(j, len(pts) - 1)] if j < n - 1 else pts[-1]
            f = j / (n - 1)
            th = thick * S * (0.55 + 0.45 * smooth(0.0, 0.25, f)) * (1 - 0.5 * smooth(0.85, 1.0, f))
            stripe = 0.95 + 0.05 * math.sin(i * 0.9)
            for side in (0, 1):
                V.append(p + out * (th * 0.5 if side else -th * 0.5))
                SH.append((0.95 if side else 0.8) * stripe * lerp(1.0, 0.88, f))
                AL.append(f)
                SW.append(0.55 * smooth(0.3, 1.0, f))
                W.append(w)
    for i in range(len(rows) - 1):
        for j in range(n - 1):
            a, b, c, d = vid(i, j, 1), vid(i + 1, j, 1), vid(i + 1, j + 1, 1), vid(i, j + 1, 1)
            F.append((a, d, c, b))                        # outside
            a, b, c, d = vid(i, j, 0), vid(i + 1, j, 0), vid(i + 1, j + 1, 0), vid(i, j + 1, 0)
            F.append((a, b, c, d))                        # inside
        F.append((vid(i, n - 1, 0), vid(i + 1, n - 1, 0), vid(i + 1, n - 1, 1), vid(i, n - 1, 1)))   # the ends
    for i in (0, len(rows) - 1):                          # the edges by the face
        for j in range(n - 1):
            q = (vid(i, j, 0), vid(i, j, 1), vid(i, j + 1, 1), vid(i, j + 1, 0))
            F.append(q if i == 0 else tuple(reversed(q)))
    o = len(M.V)
    M.SW += SW; M.V += V; M.F += [tuple(o + k for k in f) for f in F]; M.SH += SH; M.AL += AL; M.W += W
    if fringe:
        # a side-swept fringe across the forehead, above the brows (the eyes stay clear)
        for i in range(10):
            t = i / 9
            az = lerp(RAD(-46), RAD(40), t)
            loc, nor, fi = H.ray(az, H.hl(az) + RAD(12))
            d0 = Vector((0.9, -0.5, 0.25)).normalized()
            pts = drape(H, loc, nor, 0.1 * S, 0.008 * S, d0, seg=0.01 * S, grav=0.35, base=0.006 * S, clear=0.0024, stop_y=H.browY + 0.014, keep_face=False)
            if len(pts) < 3:
                continue
            pts = [loc + nor * RIM] + simplify(pts, 0.0008)
            tube(M, pts, loc_radii(len(pts), 0.014 * S, 0.007 * S), sides=6, shade=(0.8, 1.0), w=H.weights(loc), tip=0.4, hint=nor, flat=0.4, root_shade=0.7)


def s_bob(H, M, rnd):
    """A bob: one sheet to the jaw, the ends curving under (a fringe of strands read as locs over the eyes: none)."""
    skirt(H, M, rnd, stop_y=H.chinY + 0.004, face_az=RAD(78), thick=0.012, flare=0.03, tuck=0.012, fringe=False)


def s_shoulder(H, M, rnd):
    """Hair worn down to the top of the shoulders, open at the face, no fringe."""
    skirt(H, M, rnd, stop_y=H.collarY + 0.025, face_az=RAD(80), thick=0.011, flare=0.045, tuck=0.004, fringe=False)


def s_high_pony(H, M, rnd):
    """A high ponytail: combed back to a tie on the crown, the tail falling to the back of the neck."""
    S = H.S
    s_slick(H, M, rnd, tight=True)
    loc, nor, fi = H.ray(math.pi, RAD(64))
    w = H.weights(loc)
    back = Vector((nor.x, 0, nor.z)).normalized()
    # up and back first, so the tail shows over the crown from the front
    d0 = (back * 0.6 + Vector((0, 0.7, 0))).normalized()
    base = loc + nor * 0.004 * S
    tube(M, [base, base + d0 * 0.014 * S, base + d0 * 0.028 * S], [0.018 * S, 0.021 * S, 0.019 * S], sides=9, shade=(0.8, 0.95), w=w, tip=0.0, hint=Vector((1, 0, 0)))
    pts = [base + d0 * 0.026 * S, base + d0 * 0.044 * S]
    p = pts[-1]; d = d0.copy()
    for k in range(18):
        d = (d + Vector((0, -0.42, -0.1))).normalized()
        p = H.push_out(p + d * 0.02 * S, 0.026 * S)
        pts.append(p)
        if p.y < H.collarY + 0.035:
            break
    n = len(pts)
    rad = [lerp(0.017, 0.026, smooth(0, 0.25, k / (n - 1))) * lerp(1.0, 0.3, smooth(0.4, 1.0, k / (n - 1))) * S for k in range(n)]
    tube(M, pts, rad, sides=9, shade=(0.82, 1.0), w=w, tip=1.3, hint=Vector((1, 0, 0)), flat=1.3, swing=1.0, swing_from=1)
    tube(M, [base + d0 * 0.018 * S, base + d0 * 0.026 * S, base + d0 * 0.034 * S], [0.022 * S, 0.023 * S, 0.022 * S], sides=10, shade=(0.3, 0.3), w=w, tip=0.0, hint=Vector((1, 0, 0)))


def s_set_curls(H, M, rnd):
    """Short set curls (an older woman's shampoo and set): soft round curls over the whole head, full at the crown."""
    S = H.S
    lo = lambda az: H.hl(az) - RAD(2)
    cap(M, lo, lambda az, el, f, loc: (0.012 + 0.006 * smooth(RAD(10), RAD(60), el) + 0.004 * cell(loc, 40)) * S, naz=40, rings=(0, 0.08, 0.25, 0.45, 0.65, 0.85), blend=0.45,
        shade=lambda az, el, f, p: 0.7 + 0.15 * cell(p, 40))
    for az, el in fib_roots(H, 58, lambda a: lo(a) + RAD(3), rnd, jitter=1.0):
        loc, nor, fi = H.ray(az, el)
        crown = smooth(RAD(15), RAD(70), el)
        r = rnd.uniform(0.0155, 0.02) * S * lerp(0.85, 1.12, crown)
        c = loc + nor * (0.012 * S + r * 0.5)
        rot = Matrix.Rotation(rnd.uniform(0, 6.28), 3, nor)
        blob(M, c, (r, r * rnd.uniform(0.8, 0.95), r * rnd.uniform(0.9, 1.05)), sub=1, bump=0.12, freq=80, shade=(0.76, 1.0), rot=rot, swirl=0.1, w=H.weights(loc))


OWN = {"bob": s_bob, "shoulder": s_shoulder, "highPony": s_high_pony, "setCurls": s_set_curls}
# the men's styles a woman also wears, rebuilt on her scalp
REUSED = ["ponytail", "manBun", "locsLong", "locsBun", "afro", "braids", "twists", "curlyTop"]


def run():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    head_dir, out_dir, base = argv[:3]
    every = {**{k: STYLES[k] for k in REUSED}, **OWN}
    want = argv[3:] or list(every)
    os.makedirs(out_dir, exist_ok=True)
    H = Head(head_dir)
    print(f"HEAD {base}: C {tuple(round(x, 3) for x in H.C)} S {H.S:.3f} top {H.top:.3f} earTop {H.earTop:.3f} collar {H.collarY:.3f} tris {len(H.tris)}")
    sf = os.path.join(out_dir, f"hair-{base}.json")
    stats = json.load(open(sf)) if os.path.exists(sf) else {}
    for style in want:
        noise.seed_set(7)
        rnd = random.Random(f"{style}")
        M = Hair(H)
        every[style](H, M, rnd)
        it = resolve(H, M)
        ob = to_object(M, f"hair-{style}")
        V, N, T = tri_arrays(M, ob)
        pairs, least = check(H, V, T)
        st = {"tris": int(len(T)), "verts": int(len(V)), "crossing": len(pairs), "leastMm": round(least * 1000, 2)}
        stats[style] = st
        size = write(os.path.join(out_dir, f"hair-{base}-{style}.raw.glb"), H, M, V, N, T, style, base, st)
        print(f"HAIR {base} {style:10s} {len(T):5d} tris {len(V):5d} verts, crossing {len(pairs)}, least {least * 1000:+.2f} mm, lifted in {it} passes, {size / 1024:.0f} KB")
    json.dump(stats, open(sf, "w"), indent=1)


run()
