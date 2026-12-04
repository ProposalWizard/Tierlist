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


# ── THE REBUILD (3 Dec 2026, docs/plans/WOMEN_REBUILD.md; Harry: "that is not a WOMAN … the hair"). The first styles sat
# flat on the scalp like a man's crop: from the front every one read as a boy. A woman's hair at phone size is VOLUME
# (lifted off the head at the crown and sides, over the tops of the ears) and a FRAME round the face (a fringe, a parting,
# strands by the cheeks). Three styles made that way:
#   longTied   long straight hair tied back low: a full, side-parted top over the ears, two loose strands by the face,
#              a low tie and a long tail between the shoulder blades
#   locsLongW  shoulder locs: a centre parting, more and longer locs falling past the shoulders, framing the face
#   bobW       a full bob to the jaw with a side-swept fringe (one sheet, not strands: strands read as locs)

def sheet(H, M, azs, stop, thick=0.011, flare=0.04, tuck=0.0, start=RAD(6), lift=0.004, fwd=0.0):
    """Hair falling as ONE sheet from the hairline at each azimuth in `azs` (a list, in order) down to stop(az): held off
    the head, flared out by `flare`, its ends curled under by `tuck`, pushed forward by `fwd` (a fringe over the brow).
    The same build as skirt() above, with the stop height per column and any run of azimuths."""
    S = H.S
    rows = []
    for az in azs:
        el0 = H.hl(az) - RAD(2) + start
        loc, nor, fi = H.ray(az, el0)
        w = H.weights(loc)
        out = Vector((loc.x - H.C.x, 0, loc.z - H.C.z)).normalized()
        top = loc + nor * (RIM + lift * S)
        sy = stop(az)
        pts = [top]
        y = top.y
        while y > sy:
            y = max(sy, y - 0.014 * S)
            t = (top.y - y) / max(1e-3, top.y - sy)
            q = Vector((top.x, y, top.z)) + out * (flare * S * smooth(0.0, 0.6, t) + fwd * S * smooth(0.0, 1.0, t))
            if tuck and t > 0.8:
                q -= out * tuck * S * smooth(0.8, 1.0, t)
            q = H.push_out(q, (thick * 0.5 + 0.003) * S)
            pts.append(q)
        rows.append((pts, out, w))
    n = max(3, min(len(r[0]) for r in rows))
    V, SH, AL, SW, F, W = [], [], [], [], [], []
    def vid(i, j, side):
        return (i * n + j) * 2 + side
    def at(pts, f):
        x = f * (len(pts) - 1); k = min(int(x), len(pts) - 2); u = x - k
        return pts[k].lerp(pts[k + 1], u) if len(pts) > 1 else pts[0]
    for i, (pts, out, w) in enumerate(rows):
        for j in range(n):
            f = j / (n - 1)
            p = at(pts, f)
            th = thick * S * (0.6 + 0.4 * smooth(0.0, 0.25, f)) * (1 - 0.5 * smooth(0.85, 1.0, f))
            stripe = 0.94 + 0.06 * math.sin(i * 1.3)
            for side in (0, 1):
                V.append(p + out * (th * 0.5 if side else -th * 0.5))
                SH.append((0.97 if side else 0.78) * stripe * lerp(1.0, 0.86, f))
                AL.append(f); SW.append(0.5 * smooth(0.3, 1.0, f)); W.append(w)
    for i in range(len(rows) - 1):
        for j in range(n - 1):
            a, b, c, d = vid(i, j, 1), vid(i + 1, j, 1), vid(i + 1, j + 1, 1), vid(i, j + 1, 1)
            F.append((a, d, c, b))
            a, b, c, d = vid(i, j, 0), vid(i + 1, j, 0), vid(i + 1, j + 1, 0), vid(i, j + 1, 0)
            F.append((a, b, c, d))
        F.append((vid(i, n - 1, 0), vid(i + 1, n - 1, 0), vid(i + 1, n - 1, 1), vid(i, n - 1, 1)))
    for i in (0, len(rows) - 1):
        for j in range(n - 1):
            q = (vid(i, j, 0), vid(i, j, 1), vid(i, j + 1, 1), vid(i, j + 1, 0))
            F.append(q if i == 0 else tuple(reversed(q)))
    o = len(M.V)
    M.SW += SW; M.V += V; M.F += [tuple(o + k for k in f) for f in F]; M.SH += SH; M.AL += AL; M.W += W


def full_top(H, M, part=RAD(30), crown=0.026, side=0.012, ears=RAD(4)):
    """A woman's top: lifted off the scalp (fullest at the crown and the front), a side parting cut in at `part`, the
    sides coming down over the tops of the ears (`ears` lower than the hairline there)."""
    S = H.S
    def lo(az):
        e = H.hl(az) - RAD(2)
        return e - ears * smooth(RAD(40), RAD(75), abs(az)) * smooth(RAD(150), RAD(110), abs(az))
    def parting(az, el):
        return (1 - smooth(RAD(0), RAD(6), abs(az - part))) * smooth(RAD(20), RAD(32), el) * (1 - smooth(RAD(72), RAD(84), el))
    def thick(az, el, f, loc):
        t = lerp(side, crown, smooth(RAD(5), RAD(60), el)) * lerp(1.0, 0.8, smooth(RAD(100), RAD(170), abs(az)))
        t *= 1 - 0.8 * parting(az, el)
        return (t + 0.0018 * (comb(loc, 14.0) - 0.5) * smooth(0.03, 0.2, f)) * S
    cap(M, lo, thick, naz=96, rings=(0, 0.05, 0.14, 0.26, 0.4, 0.55, 0.7, 0.85), blend=0.55, wall=0.95,
        shade=lambda az, el, f, p: (0.6 + 0.4 * comb(p, 14.0)) * (1 - 0.5 * parting(az, el)))


def frame_strands(H, M, stop_y, r=0.008, n=3):
    """Loose strands by the face: from each temple, in front of the ear, down to stop_y."""
    S = H.S
    for s in (-1, 1):
        for k in range(n):
            az = s * RAD(62 + 9 * k)
            loc, nor, fi = H.ray(az, H.hl(az) + RAD(4))
            d0 = Vector((s * 0.05, -1.0, 0.1)).normalized()
            pts = drape(H, loc, nor, 0.3 * S, r * S, d0, seg=0.012 * S, grav=0.9, base=0.004 * S, clear=0.003, stop_y=stop_y - 0.006 * k, keep_face=False)
            if len(pts) < 3:
                continue
            pts = [loc + nor * RIM] + simplify(pts, 0.0008)
            tube(M, pts, loc_radii(len(pts), r * S, r * 0.55 * S), sides=6, shade=(0.78, 1.0), w=H.weights(loc), tip=0.7, hint=nor, flat=1.15, root_shade=0.7, swing=0.6, swing_from=2)


def s_long_tied(H, M, rnd):
    """Long straight hair tied back low: a full side-parted top over the ears, two loose strands by each cheek, a low
    tie at the nape and a long, wide tail to between the shoulder blades."""
    S = H.S
    full_top(H, M)
    frame_strands(H, M, H.chinY + 0.01, n=2)
    loc, nor, fi = H.ray(math.pi, RAD(4))
    w = H.weights(loc)
    back = Vector((nor.x, 0, nor.z)).normalized()
    base = loc + nor * 0.012 * S
    d0 = (back * 0.5 + Vector((0, -0.85, 0))).normalized()
    tube(M, [base - back * 0.006 * S, base + d0 * 0.012 * S, base + d0 * 0.024 * S], [0.022 * S, 0.026 * S, 0.023 * S], sides=10, shade=(0.8, 0.95), w=w, tip=0.0, hint=Vector((1, 0, 0)))
    pts = [base + d0 * 0.02 * S]
    p = pts[-1]; d = d0.copy()
    for k in range(30):
        d = (d + Vector((0, -0.9, -0.05))).normalized()
        p = H.push_out(p + d * 0.02 * S, 0.03 * S)
        pts.append(p)
        if p.y < H.collarY - 0.15:
            break
    n = len(pts)
    rad = [lerp(0.022, 0.03, smooth(0, 0.2, k / (n - 1))) * lerp(1.0, 0.4, smooth(0.5, 1.0, k / (n - 1))) * S for k in range(n)]
    tube(M, pts, rad, sides=10, shade=(0.8, 1.0), w=w, tip=1.3, hint=Vector((1, 0, 0)), flat=1.5, swing=1.0, swing_from=1)
    tube(M, [base + d0 * 0.008 * S, base + d0 * 0.016 * S, base + d0 * 0.024 * S], [0.0245 * S, 0.0255 * S, 0.0245 * S], sides=10, shade=(0.3, 0.3), w=w, tip=0.0, hint=Vector((1, 0, 0)))


def s_locs_long_w(H, M, rnd):
    """Shoulder locs worn by a woman: a centre parting, 52 locs falling past the shoulders, the front ones framing the face."""
    S = H.S
    full = lambda az: H.hl(az) - RAD(2)
    cap(M, full, lambda az, el, f, loc: (0.008 + 0.004 * cell(loc, 50)) * S * (1 - 0.7 * (1 - smooth(RAD(0), RAD(5), abs(az))) * smooth(RAD(25), RAD(40), el)), naz=48, rings=(0, 0.06, 0.25, 0.5, 0.75),
        shade=lambda az, el, f, p: 0.66 + 0.1 * cell(p, 50))
    stop = H.collarY - 0.06
    roots = fib_roots(H, 52, lambda a: full(a) + RAD(6), rnd)
    for n_, (az, el) in enumerate(roots):
        if abs(az) < RAD(6) and el > RAD(25):
            continue
        loc, nor, fi = H.ray(az, el)
        r0 = rnd.uniform(0.0078, 0.009) * S
        side = 1.0 if az >= 0 else -1.0
        radial = Vector((loc.x - H.C.x, 0, loc.z - H.C.z))
        if radial.length < 0.02:
            radial = Vector((side, 0, 0))
        radial.normalize()
        # from the parting each loc falls out to its own side: the front ones down past the cheeks
        front = smooth(RAD(80), RAD(20), abs(az))
        d0 = nor * 0.35 + radial * 0.35 + Vector((side * 0.6 * front, -0.4, 0))
        layer = (n_ % 3) * 0.004 * S
        pts = drape(H, loc, nor, 0.55 * S, r0, d0, seg=0.014 * S, grav=0.45, base=0.004 * S + layer, clear=0.0022,
                    stop_y=stop + rnd.uniform(0.0, 0.04) + 0.03 * front, keep_face=front < 0.5)
        if len(pts) < 4:
            continue
        pts = [loc + nor * (RIM + r0 * 0.4)] + simplify(pts, 0.0011)
        k = rnd.uniform(0.88, 1.06)
        tube(M, pts, loc_radii(len(pts), r0, r0 * 0.74), sides=5, shade=(0.72 * k, 1.0 * k), w=H.weights(loc), tip=0.5, hint=nor, root_shade=0.6, swing=1.0, swing_from=2)


def s_bob_w(H, M, rnd):
    """A full bob to the jaw with a side-swept fringe: a lifted top, the sides and back one sheet curving under at the
    jaw, and a fringe sheet from the parting across the forehead, longer on the far side, the eyes clear."""
    full_top(H, M, part=RAD(-28), crown=0.02, side=0.012)
    back = [((lerp(RAD(70), RAD(290), i / 47) + math.pi) % (2 * math.pi)) - math.pi for i in range(48)]
    sheet(H, M, back, lambda az: H.chinY - 0.006, thick=0.013, flare=0.028, tuck=0.012, start=RAD(3), lift=0.012)
    fr = [lerp(RAD(-30), RAD(74), i / 19) for i in range(20)]
    sheet(H, M, fr, lambda az: H.browY + 0.018 - 0.016 * smooth(RAD(-30), RAD(70), az), thick=0.009, flare=0.004, start=RAD(2), lift=0.01, fwd=0.006)


# ── v2 (3 Dec 2026, Harry: "range of hairstyles"): two more of her own, on the v2 bodies' scalps ──
def s_long_loose(H, M, rnd):
    """Long hair worn loose: a full side-parted top, the sides and back one sheet falling onto and just past the
    shoulders, open at the face, two strands framing each cheek."""
    full_top(H, M, part=RAD(24), crown=0.024, side=0.012)
    back = [((lerp(RAD(68), RAD(292), i / 55) + math.pi) % (2 * math.pi)) - math.pi for i in range(56)]
    stop = lambda az: H.collarY - 0.05 - 0.03 * smooth(RAD(120), RAD(175), abs(az))
    sheet(H, M, back, stop, thick=0.012, flare=0.05, tuck=0.003, start=RAD(3), lift=0.012)
    frame_strands(H, M, H.collarY - 0.01, r=0.009, n=2)


def s_pixie(H, M, rnd):
    """A pixie cut: short and close at the back and sides (the ears clear), a little lift on top, a soft side-swept
    fringe to the brow."""
    S = H.S
    lo = lambda az: H.hl(az) - RAD(2)
    def thick(az, el, f, loc):
        t = lerp(0.006, 0.017, smooth(RAD(15), RAD(65), el)) * lerp(1.0, 0.75, smooth(RAD(110), RAD(170), abs(az)))
        return (t + 0.0016 * (comb(loc, 18.0) - 0.5)) * S
    cap(M, lo, thick, naz=72, rings=(0, 0.05, 0.14, 0.28, 0.45, 0.62, 0.8, 0.92), blend=0.5, wall=0.9,
        shade=lambda az, el, f, p: 0.62 + 0.36 * comb(p, 18.0))
    fr = [lerp(RAD(-40), RAD(60), i / 17) for i in range(18)]
    sheet(H, M, fr, lambda az: H.browY + 0.016 - 0.01 * smooth(RAD(-40), RAD(55), az), thick=0.008, flare=0.003, start=RAD(2), lift=0.008, fwd=0.005)


# bob and shoulder (job M) retired by the rebuild: bobW and longTied replace them (WOMEN_REBUILD.md); s_bob/s_shoulder kept for reference
OWN = {"highPony": s_high_pony, "setCurls": s_set_curls,
       "longTied": s_long_tied, "locsLongW": s_locs_long_w, "bobW": s_bob_w,
       "longLoose": s_long_loose, "pixie": s_pixie}
# the men's styles a woman also wears, rebuilt on her scalp
# ponytail and locsLong retired by the rebuild: longTied and locsLongW replace them
REUSED = ["manBun", "locsBun", "afro", "braids", "twists", "curlyTop"]
# the boy's and the teen lad's (tools/kids3d): what lads wear, every texture covered (RUL-3D-010)
KID_STYLES = ["crew", "curlyTop", "afro", "twists", "highTop", "slickBack", "locsShort", "braids"]


def run():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    head_dir, out_dir, base = argv[:3]
    every = {**{k: STYLES[k] for k in REUSED}, **OWN}
    # the kids (tools/kids3d/build.sh, KIDS=1): the men's short styles only, rebuilt on the boy's and the teen's own scalps
    if os.environ.get("KIDS") == "1":
        every = {k: STYLES[k] for k in KID_STYLES}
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
