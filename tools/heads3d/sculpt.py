#!/usr/bin/env python3
"""NEW LOOKS SCULPTED LIKE THE FIRST SIX (RUL-3D-026, Dec 2026). numpy + PIL only.

What makes the Curls head good: its hair is real chunky geometry over a softly painted fade. Each look here starts from one of
the first heads (tools/hair3d/dump_head.mjs) and gets the same: facets in the hair itself, and under it a clean skin picture with
a SOFT hair mask, recovered from the artist's own paint (how dark a spot is between skin and hair), so hair fades into skin in any
colour, grey too. The file says `softHair` and the shader (toon/shader.ts uSoftHair) mixes hair over skin by that mask.

  python3 tools/heads3d/sculpt.py LOOK DUMPDIR OUTDIR      then write_head.mjs
"""
import sys, os, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raster import *
from grow import Grow, plug

def sm(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
lin = lambda v: np.where(v / 255 <= .04045, v / 255 / 12.92, ((v / 255 + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - .055) * 255
LUM = np.array([.2126, .7152, .0722])

def noise(p, s, seed=0):
    """smooth value noise in space, 0..1, cell s metres"""
    q = np.asarray(p, float) / s + 100 + seed * 17.3; i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = (i[..., 0] + dx) * 374761393 + (i[..., 1] + dy) * 668265263 + (i[..., 2] + dz) * 2147483647 + seed * 97
                h = (h ^ (h >> 13)) * 1274126177; h = ((h ^ (h >> 16)) & 0xffff) / 65535.
                r = r + h * np.where(dx, f[..., 0], 1 - f[..., 0]) * np.where(dy, f[..., 1], 1 - f[..., 1]) * np.where(dz, f[..., 2], 1 - f[..., 2])
    return r

def fill(col, known):
    """every unknown texel from the known ones round it (near first: a pyramid down and up)"""
    lv = [(np.where(known[..., None], col, 0.), known.astype(float))]
    while lv[-1][0].shape[0] > 1:
        c, k = lv[-1]; h = c.shape[0] // 2
        ck = (c * k[..., None]).reshape(h, 2, h, 2, 3).sum((1, 3)); kk = k.reshape(h, 2, h, 2).sum((1, 3))
        lv.append((ck / np.maximum(kk, 1e-6)[..., None], np.minimum(kk, 1)))
    for l in range(len(lv) - 2, -1, -1):
        c, k = lv[l]; n = c.shape[0]; b = np.array([np.asarray(Image.fromarray(lv[l + 1][0][..., q].astype('f4')).resize((n, n), Image.BILINEAR)) for q in range(3)]).transpose(1, 2, 0)
        lv[l] = (c * k[..., None] + b * (1 - k[..., None]), np.ones_like(k))
    return lv[0][0]

def weld(P):
    """points that share a place (a UV seam splits them): one id each"""
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); return inv.reshape(-1)

def normals(P, I, ids):
    n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); A = np.zeros((ids.max() + 1, 3))
    for k in range(3): np.add.at(A, ids[I[:, k]], n)
    A /= np.linalg.norm(A, axis=1)[:, None] + 1e-12; return A[ids]

class Head:
    def __init__(s, d, landmarks):
        s.D = load(d); s.P, s.N, s.UV, s.I = s.D['P'], s.D['N'], s.D['UV'], s.D['I']; s.J, s.W = s.D['J'], s.D['W']; s.lm = landmarks
        s.col = lin(np.array(Image.open(d + '/color.png').convert('RGB')).astype(float)); s.S = s.col.shape[0]
        s.mask = np.array(Image.open(d + '/mask.png').convert('RGB').resize((s.S, s.S), Image.BILINEAR)).astype(float) / 255
        s.pos, s.nor, s.tri = texmap(s.D, s.S); s.on = s.tri >= 0
        s.ex = s.D['meta']['extras'] if 'extras' in s.D['meta'] else s.D['meta']; s.skin = np.array(s.ex['skinAvg']); s.ls = s.skin @ LUM; s.lh = np.array(s.ex['hairAvg']) @ LUM
        s.top0 = float(s.P[:, 1].max()); s.eyeY = (landmarks['eyes'][0][1] + landmarks['eyes'][1][1]) / 2
    def at(s, img, uv=None):
        uv = s.UV if uv is None else uv; return img[np.clip((uv[:, 1] * s.S).astype(int), 0, s.S - 1), np.clip((uv[:, 0] * s.S).astype(int), 0, s.S - 1)]
    def smooth(s, img, r):
        """blur a value over the HEAD (in space, r metres), not over the picture, so it runs across seams"""
        g = np.argwhere(s.on); p = s.pos[s.on]; v = img[s.on]; c = r / 1.5; key = np.floor(p / c).astype(int); key -= key.min(0) - 2; dim = key.max(0) + 3
        acc = np.zeros(dim); w = np.zeros(dim); np.add.at(acc, tuple(key.T), v); np.add.at(w, tuple(key.T), 1.)
        for ax in range(3):
            for A in (acc, w): A[...] = .25 * np.roll(A, 1, ax) + .5 * A + .25 * np.roll(A, -1, ax)
        q = p / c; q = q - np.floor(p / c).min(0) + 2 - .5; i = np.floor(q).astype(int); f = q - i; num = 0; den = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    k = np.where(dx, f[:, 0], 1 - f[:, 0]) * np.where(dy, f[:, 1], 1 - f[:, 1]) * np.where(dz, f[:, 2], 1 - f[:, 2]); t = (i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz); num = num + k * acc[t]; den = den + k * w[t]
        o = img.copy(); o[s.on] = num / np.maximum(den, 1e-6); return o
    def split(s, tris, push):
        """a facet's middle pushed out along its normal: one triangle becomes a little three-sided bump (the Curls' own trick)"""
        n0 = len(s.P); a = s.I[tris]; c = s.P[a].mean(1); n = np.cross(s.P[a[:, 1]] - s.P[a[:, 0]], s.P[a[:, 2]] - s.P[a[:, 0]]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12
        new = np.arange(n0, n0 + len(tris)); s.P = np.vstack([s.P, c + n * np.asarray(push)[:, None]]); s.N = np.vstack([s.N, n]); s.UV = np.vstack([s.UV, s.UV[a].mean(1)])
        s.J = np.vstack([s.J, s.J[a[:, 0]]]); s.W = np.vstack([s.W, s.W[a[:, 0]]])
        keep = np.ones(len(s.I), bool); keep[tris] = False
        s.I = np.vstack([s.I[keep], np.stack([a[:, 0], a[:, 1], new], 1), np.stack([a[:, 1], a[:, 2], new], 1), np.stack([a[:, 2], a[:, 0], new], 1)])
    def paint_patch(s):
        """grow.py's hair colours: from a crevice (bottom) to a tip (top), as light on his skin's scale, like the hair painted on the scalp"""
        q, r = s.patchpx; t = np.clip((np.arange(-4, 44) - 2) / 36, 0, 1)[:, None, None]
        s.col[r - 4:r + 44, q - 4:q + 44] = s.skin * (.52 + .75 * t); s.mask[r - 4:r + 44, q - 4:q + 44] = [0, 0, 1]
    def tame(s, far):
        """loose hair held back wherever its swing (toon/hairMove.ts, at most `far` metres) would carry it deeper into him than it hangs: each way it can go is
        tried against his head, neck and shirt; a point that would go in moves less, and so do the ones beside it (no kink)"""
        x, y, w = s.patch; i = np.arange(s.grown, len(s.P)); a = (s.UV[i, 0] - x) / w; i, a = i[a > .02], a[a > .02]; P = s.P[i]; cz = s.ex['joints']['Head'][2] - .015
        near = np.where((s.P[:s.grown, 1] > P[:, 1].min() - .05))[0]; Q, N = s.P[near], s.N[near]
        def deep(V):
            out = np.zeros(len(V))
            for b in range(0, len(V), 400):
                d = ((V[b:b + 400, None] - Q[None]) ** 2).sum(2); k = np.argpartition(d, 6, 1)[:, :6]; e = np.take_along_axis(d, k, 1); g = 1 / (e + 1e-5); hgt = (((V[b:b + 400, None] - Q[k]) * N[k]).sum(2) * g).sum(1) / g.sum(1); out[b:b + 400] = np.where(e.min(1) < .0016, np.maximum(0, -hgt), 0)
            return out
        was = deep(P); room = np.ones(len(P)); r = P[:, [0, 2]] - [0, cz]; r /= np.linalg.norm(r, axis=1)[:, None] + 1e-9
        for t, fl in [(t, fl) for t in np.arange(12) / 12 * 2 * np.pi for fl in (0., .7)]:   # (fl: opened outwards as well, as each step of a run does)
            o = np.tile([np.sin(t), np.cos(t)], (len(P), 1)) * far * np.sqrt(1 - fl * fl); q = (o * r).sum(1); o -= r * np.minimum(q, 0)[:, None]; o += r * fl * far; left = np.ones(len(P), bool)
            for m in (1., .75, .5, .35, .2, .1):
                V = P.copy(); V[:, [0, 2]] += o * (a * m)[:, None]; V[:, 1] += np.minimum(((o * (a * m)[:, None]) ** 2).sum(1) / .32, .012); bad = left & (deep(V) > was + .0008); left = bad; room[bad] = np.minimum(room[bad], {1.: .75, .75: .5, .5: .35, .35: .2, .2: .1, .1: 0.}[m])
        D = np.sqrt(((P[:, None] - P[None]) ** 2).sum(2)); room = (room[None] + D * 16).min(1).clip(0, 1); s.UV[i, 0] = x + a * room * w; print('loose hair', len(i), 'points, held back', int((room < .95).sum()), 'mean share', round(float((a * room).mean()), 2))
    def save(s, out, **ex):
        os.makedirs(out, exist_ok=True)
        # the empty parts of the picture take the colour of what is beside them: seen small, a dark gap bled into the skin (his nape)
        used = texmap(s.D, s.S, ymin=-9)[2] >= 0; s.col[~used] = fill(s.col, used)[~used]; s.mask[~used] = fill(s.mask, used)[~used]
        if hasattr(s, 'patchpx'): s.paint_patch(); ex['hairPatch'] = s.patch
        ids = weld(s.P); N = normals(s.P, s.I, ids); head = s.P[:, 1] > s.ex['kit']['collarY'] + .02; s.N = np.where(head[:, None], N, s.N)
        for a, D, k in getattr(s, 'balls', []): N = s.N[a:a + len(D)] * (1 - k) + D * k; s.N[a:a + len(D)] = N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9)
        if hasattr(s, 'round'): k, G = s.round; N = s.N * (1 - k[:, None]) + G * k[:, None]; s.N = N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9)   # (a shaved crown is lit as the round thing it is)
        if getattr(s, 'far', 0): s.tame(s.far)
        for n, a, t in (('pos.f32', s.P, 'f4'), ('nor.f32', s.N, 'f4'), ('uv.f32', s.UV, 'f4'), ('idx.u32', s.I, 'u4'), ('joints.u16', s.J, 'u2'), ('weights.f32', s.W, 'f4')): np.ascontiguousarray(a).astype(t).tofile(f'{out}/{n}')
        Image.fromarray(np.clip(srgb(s.col), 0, 255).round().astype('u1')).save(out + '/color.png')
        Image.fromarray(np.clip(s.mask * 255, 0, 255).round().astype('u1')).resize((512, 512), Image.BOX).save(out + '/mask.png')
        json.dump(dict(softHair=getattr(s, 'soft', 2 if hasattr(s, 'round') else 1), **ex), open(out + '/extras.json', 'w')); print(out, len(s.I), 'triangles')

def matte(h, brow=True):
    """how much hair the artist painted at each spot (0 skin .. 1 hair), from how dark it is; and the clean skin under it"""
    lm = h.lm; p = h.pos; x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); k = (h.col @ LUM) / h.ls
    a = np.where(h.on, 1 - sm(.22, .8, k), 0.)
    mx, my, mw, mz = lm['mouth']; nz = lm['nose'][2]
    eyes = np.zeros_like(a, bool)
    for e in lm['eyes']: eyes |= (np.hypot((x - e[0]) / (e[2] * 1.7), (y - e[1]) / (e[3] * 2.6)) < 1) & (z > nz - .11)
    brows = (y > lm['browY'] - .022) & (y < lm['browY'] + np.where(ax > .071, .011, .02)) & (ax < .086) & (z > nz - .098)
    h.lipmask = lambda: h.on & lips & ~nose
    h.fleshy = lambda: h.on & (y > h.ex['face']['chinY'] - .01) & ~eyes & ~lips & ~brows & ~cloth(h)   # (called after the hair is painted: everything on the head that is not hair)
    lips = (np.hypot((x - mx) / (mw + .004), (y - my) / np.where(y > my, .0062, .0115)) < 1) & (z > nz - .08)
    nose = (y > lm['nose'][1] - .0145) & (y < h.eyeY) & (ax < .034) & (z > nz - .07)
    ear = (np.hypot((z - (h.ear - .022)) / .0285, (y - (h.eyeY - .013)) / .0395) < 1) & (ax > .066)
    mid = (y > h.eyeY - .02) & (y < lm['browY'] + .03) & (ax < .075) & (z > nz - .12)
    h_ = (h.mask[..., 2] > .3) & (k < .55); lips &= ~h_; ear &= ~(h_ | (y > h.eyeY + .008) & (k < .6) | (h.smooth(h_.astype(float), .004) > .25) & (k < .6))
    keep = eyes | brows | lips | nose | ear | mid | (y < h.ex['kit']['collarY'] + .004)
    keep |= cloth(h) | ((z < .03) & (y < h.ex['face']['chinY'] + .02))                       # (his clothes are never hair)
    a[keep & h.on] = 0
    return np.nan_to_num(a), keep & h.on, brows & h.on

def cloth(h):
    """his clothes: marked as cloth, or (a suit) as nothing at all, below the chin"""
    m = h.mask; c = (m[..., 0] > .25) & (np.nan_to_num(h.pos[..., 1]) < h.ex['kit']['collarY'] + .03) | ((m[..., 1] + m[..., 2] < .45) & (np.nan_to_num(h.pos[..., 1]) < h.ex['face']['chinY'] + np.where(np.nan_to_num(h.pos[..., 2]) < .03, .02, -.014))); return h.smooth(c.astype(float), .003) > .12

def clean(h, a, keep, near=.012):
    """the skin picture with no hair in it: anything within `near` of hair is filled from the skin beyond"""
    big = h.smooth((a > .12).astype(float), near) > .06
    known = h.on & ((~big) | keep) & (((h.col @ LUM) / h.ls > .5) | keep)
    skinny = ~cloth(h)
    src = known & ~keep & skinny | (known & keep & skinny & ((h.col @ LUM) / h.ls > .62) & ((h.col @ LUM) / h.ls < 1.25))
    f = fill(h.col, src); o = h.col.copy(); hole = h.on & ~known; o[hole] = f[hole]; return o

def m2(h):
    """SHORT NATURAL CROP & BEARD (in the place of Fade & beard): facets in the hair, faded sides, a beard that thins at the cheek"""
    h.ear = .06; lm = h.lm; a, keep, brows = matte(h); x, y, z = (h.pos[..., k] for k in range(3)); ax = np.abs(x)
    skin = clean(h, a, keep); on = h.on; beard = (y < h.eyeY - .004) & (z > h.ear - .03)
    n1 = noise(np.nan_to_num(h.pos), .0045, 1); n2 = noise(np.nan_to_num(h.pos), .0022, 2)
    soft = h.smooth(a, .006)
    # the hairline: soft over about 8 mm, and never a ruler's line
    hair = sm(.3, .82, soft + .22 * (n1 - .5) + .12 * (n2 - .5))
    # the sides: from full above the temple down to skin at the ear and the nape
    side = np.maximum(sm(.03, .062, ax), sm(.0, -.05, z)); up = h.eyeY + .014 - .05 * sm(.03, -.075, z)
    fade = sm(up - .012, up + .062, y + .008 * (n1 - .5)); hair = hair * (1 - side + side * (.16 + .84 * fade))
    hair = hair * np.where(z < .03, sm(h.ex['face']['chinY'] + .085, h.ex['face']['chinY'] + .125, y), 1)   # (a clean nape)
    # the beard: full on the chin and along the jaw, thinner up the cheek and into the sideburn
    mx, my, mw, mz = lm['mouth']; jaw = sm(my + .034, my - .02, y); chin = sm(.045, .02, ax)
    b = sm(.22, .8, soft + .26 * (n1 - .5) + .16 * (n2 - .5)) * (.56 + .3 * jaw + .06 * chin) * (.88 + .24 * n1)
    b = b * (1 - .72 * sm(h.eyeY - .04, h.eyeY + .002, y))   # (the sideburn thins as it climbs into the fade)
    b = b * sm(.03, .045, z); al = np.where(beard, b, hair); al[~on] = 0; al[keep & ~brows] = 0
    m = h.mask.copy(); was = m[..., 2].copy(); bh = np.where(brows, was, 0)
    m[..., 2] = np.where(on, np.where(brows, bh, al), m[..., 2]); head = on & ((al > .02) | (z < .03) & (y > h.ex['face']['chinY'] + .02)) & ~keep
    m[..., 1] = np.where(head, 1 - al, m[..., 1]); m[..., 0] = np.where(head, 0, m[..., 0]); h.mask = m
    # the picture: skin, and in the hair its own light and dark (chunks about 6 mm)
    ch = noise(np.nan_to_num(h.pos), .006, 5); sh = np.where(beard, .9 + .9 * ch * n1, .74 + .5 * ch)
    h.col = np.where((on & ~keep)[..., None], skin * (1 + (sh - 1) * sm(.35, .8, al))[..., None], h.col)
    # the shape
    va = h.at(al); vb = h.at(np.where(beard, al, 0.)); ids = weld(h.P); q = np.zeros(ids.max() + 1); np.maximum.at(q, ids, va * (h.P[:, 1] > 1.45)); va = q[ids]
    r = noise(h.P, .0031, 9)[:, None] - .5; top = (va * (1 - (h.at(beard.astype(float)) > .5)))[:, None] * sm(h.eyeY + .02, h.eyeY + .06, h.P[:, 1])[:, None]
    h.P = h.P + h.N * (top * (.0035 + .0095 * r) + vb[:, None] * (.0022 + .004 * r))
    f = va[h.I].min(1); c = h.P[h.I].mean(1); A = np.linalg.norm(np.cross(h.P[h.I[:, 1]] - h.P[h.I[:, 0]], h.P[h.I[:, 2]] - h.P[h.I[:, 0]]), axis=1)
    ok = np.where((f > .7) & (c[:, 1] > h.eyeY + .055))[0]; ok = ok[np.argsort(-A[ok])][:250]
    h.split(ok, .003 + .0035 * noise(c[ok], .002, 4))

def skull(h, w=.104, d=.119, t=.112, zc=.037, up=.045):
    """how far along the ray from the middle of his head a point is, against the skull under the hair (1 = on it)"""
    c = np.array([0, h.eyeY + up, zc]); v = h.P - c; q = np.abs(v) / np.array([w, t, d]); return c, v, (q ** 2.3).sum(1) ** (1 / 2.3)

def facey(h, f):
    """HIS OWN FACE: small moves of jaw, nose, cheek and brow by a smooth rule; the measured spots move with it"""
    lm = h.lm; h.P = f(h.P, lm); one = lambda p: f(np.array([p], float), lm)[0]
    z = lm['eyeZ']; new = json.loads(json.dumps(lm))
    for k in ('eyes', 'iris'): new[k] = [[*one([e[0], e[1], z])[:2].tolist(), *e[2:]] for e in lm[k]]
    new['nose'] = one(lm['nose']).tolist(); m = one([lm['mouth'][0], lm['mouth'][1], lm['mouth'][3]]); e = one([lm['mouth'][0] + lm['mouth'][2], lm['mouth'][1], lm['mouth'][3] - .015])
    new['mouth'] = [m[0], m[1], e[0] - m[0], m[2]]; new['chinY'] = one([0, lm['chinY'], lm['mouth'][3] - .02])[1]; new['browY'] = one([.045, lm['browY'], z + .01])[1]; h.newlm = new

def g(P, c, r): return np.exp(-((np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1) - np.array(c)) ** 2 / (2 * np.array(r) ** 2)).sum(1))

def close(h, fadeLow, fadeHigh, grown=False, beard=False):
    """the skin cleaned, and a hair mask for a cut that fades out between two heights above the eyes (the nape lower); returns the mask, and it per point"""
    stump(h, .985); a, keep, brows = matte(h); x, y, z = (h.pos[..., k] for k in range(3)); on = h.on; p = np.nan_to_num(h.pos)
    skin = clean(h, a, keep); low = (y < h.eyeY - .004) & (z > .0); under = low & (h.smooth((a > .3).astype(float), .008) > .03) & (y < h.lm['nose'][1] - .004)
    if beard: chin = np.where(low, sm(.3, .8, h.smooth(a, .005) + .2 * (noise(p, .0045, 1) - .5)) * sm(h.eyeY + .012, h.eyeY - .02, y) * sm(h.ear - .024, h.ear - .012, z), 0)   # (his own beard kept, thin at the cheek)
    elif under.any(): f_ = np.where(under, .5, 0); skin = skin * (1 - (.10 * h.smooth(under.astype(float), .010)))[..., None]   # (shaved: a breath of shade with no edge)
    a[low] = 0
    n1, n2 = noise(p, .0045, 1), noise(p, .0022, 2); soft = h.smooth(a, .005); hair = sm(.25, .8, soft + .2 * (n1 - .5) + .12 * (n2 - .5))
    drop = .06 * sm(.03, -.07, z); fade = sm(h.eyeY + fadeLow - drop, h.eyeY + fadeHigh - drop, y + .008 * (n1 - .5)); front = sm(.09, .12, z)
    if grown: hair = np.maximum(hair, sm(.006, -.004, z - np.interp(y - h.eyeY, [-.01, .02, .06], [.058, .068, .100]) + .006 * (n1 - .5)))   # (sides grown in: full to the sideburn, whatever was painted)
    al = hair * (front + (1 - front) * fade); al[~on] = 0; al = np.maximum(al, sm(.55, .8, h.smooth(al, .006)) * (y > h.eyeY + .05))   # (no pinholes)
    al[~on] = 0; al[keep & ~brows] = 0
    if beard: al = np.maximum(al, np.where(keep, 0, chin))
    al = np.where(on & ~brows & (z < h.ear - .03) & (y > h.eyeY + fadeHigh - drop), np.maximum(al, sm(.6, .85, h.smooth(al, .009))), al)
    m = h.mask.copy(); was = m[..., 2].copy(); m[..., 2] = np.where(on, np.where(brows, was, al), m[..., 2]); head = on & ~keep & ~cloth(h)
    m[..., 1] = np.where(head, 1 - al, m[..., 1]); m[..., 0] = np.where(head, 0, m[..., 0]); h.mask = m
    lip = h.lipmask() & (m[..., 2] < .5); m[..., 1] = np.where(lip, .86, m[..., 1])   # (lips darken with his skin, and stay lips)
    fl = h.fleshy() & (m[..., 2] < .5); m[..., 1] = np.where(fl, 1 - m[..., 2], m[..., 1]); h.mask = m   # (ears and nostrils take his skin: painted pink, they stayed pink on every tone)
    L = (h.col @ LUM) / h.ls; odd = fl & ((h.col[..., 0] + 1e-4) / (h.col[..., 1] + 1e-4) > 1.22 * h.skin[0] / h.skin[1]) | fl & (L < .55) & (al < .3) & ~((np.abs(x) < .034) & (z > .1))
    # (in the tone of the skin just beside it: the file's average made an orange strip down the front of the ear)
    ok = (on & ~odd & ~keep & (al < .1) & (L > .75) & ~cloth(h)).astype(float); den = np.maximum(h.smooth(ok, .014), 1e-3); even = np.stack([h.smooth(ok * skin[..., q], .014) for q in range(3)], -1) / den[..., None]; even = np.where((den > .02)[..., None], even, h.skin) * np.clip(L / np.maximum(h.smooth(np.where(on, L, 0), .02) / np.maximum(h.smooth(on.astype(float), .02), 1e-3), .2), .62, 1.1)[..., None]; h.col = np.where(odd[..., None], even, h.col); skin = np.where(odd[..., None], even, skin)
    cl = on & (y > h.lm['chinY'] - .022) & (z > .05) & ((m[..., 0] > .1) | (skin.min(-1) > .72 * skin.max(-1))) & (y < h.lm['mouth'][1] - .02)   # (a scrap of shirt painted under the chin)
    m[..., 0] = np.where(cl, 0, m[..., 0]); m[..., 1] = np.where(cl, 1 - m[..., 2], m[..., 1]); h.mask = m; h.col = np.where(cl[..., None], h.skin * .85, h.col); skin = np.where(cl[..., None], h.skin * .85, skin)
    ch = noise(p, .006, 5); h.col = np.where((on & ~keep)[..., None], skin * (1 + (.74 + .5 * ch - 1) * sm(.5, .9, al))[..., None], h.col)
    va = np.maximum(h.at(al), h.at(h.smooth(al, .008))); ids = weld(h.P); q = np.zeros(ids.max() + 1); np.maximum.at(q, ids, va * (h.P[:, 1] > h.eyeY)); return al, q[ids]

def broken(h, v, up=.0075, r=.0085):
    """the front edge of the hair broken into soft lumps: a smooth edge caught the light all along, like the rim of a cap"""
    f = v * sm(h.eyeY + .045, h.eyeY + .065, h.P[:, 1]) * sm(h.eyeY + .125, h.eyeY + .095, h.P[:, 1]) * sm(.055, .09, h.P[:, 2]); h.P = h.P + h.N * (f * up * 2 * (noise(h.P, r, 21) - .45))[:, None] + np.array([0, 1, 0]) * (f * up * 1.4 * (noise(h.P, r * .8, 22) - .5))[:, None]

def even(h, k, times=12, amt=.6):
    """the ledges of his old haircut smoothed away where k is 1"""
    ids = weld(h.P); E = ids[np.vstack([h.I[:, [0, 1]], h.I[:, [1, 2]], h.I[:, [2, 0]]])]; E = np.vstack([E, E[:, ::-1]]); n = ids.max() + 1
    Q = np.zeros((n, 3)); Q[ids] = h.P; w = np.zeros(n); np.maximum.at(w, ids, k); cnt = np.bincount(E[:, 0], minlength=n)[:, None]
    for _ in range(times): A = np.stack([np.bincount(E[:, 0], Q[E[:, 1], q], n) for q in range(3)], 1) / np.maximum(cnt, 1); Q += (A - Q) * (amt * w)[:, None]
    h.P = Q[ids]

def dome(h, k, to=1., times=60, back=.131):
    """A REAL CROWN: where k is 1 his skin lies exactly on a skull (the size of the first Buzz head's: 154 mm over the eyes, 205 wide), and is
    only ever smoothed ALONG it. (Smoothed freely, a crown of few triangles is pulled up into a point.)"""
    ids = weld(h.P); n = ids.max() + 1; E = ids[np.vstack([h.I[:, [0, 1]], h.I[:, [1, 2]], h.I[:, [2, 0]]])]; E = np.unique(np.vstack([E, E[:, ::-1]]), axis=0); E = E[E[:, 0] != E[:, 1]]
    Q = np.zeros((n, 3)); Q[ids] = h.P; w = np.zeros(n); np.maximum.at(w, ids, k); cnt = np.maximum(np.bincount(E[:, 0], minlength=n), 1)[:, None]; c = np.array([0, h.eyeY + .045, .037])
    for i in range(times + 1):
        if i: Q += (np.stack([np.bincount(E[:, 0], Q[E[:, 1], q], n) for q in range(3)], 1) / cnt - Q) * (.6 * w)[:, None]
        v = Q - c; r = ((np.abs(v) / np.stack([np.full(n, .1035), np.full(n, .110), np.where(v[:, 2] < 0, back, .119)], 1)) ** 2.25).sum(1) ** (1 / 2.25); Q = c + v * (1 + w * (to / np.maximum(r, .2) - 1))[:, None]
    h.P = Q[ids]; f = np.cross(h.P[h.I[:, 1]] - h.P[h.I[:, 0]], h.P[h.I[:, 2]] - h.P[h.I[:, 0]]); m = h.P[h.I].mean(1) - c; on = w[ids][h.I].min(1) > .9
    print('dome: %d faces, %d turned inside out, %.1f%% of its area' % (on.sum(), ((f * m).sum(1)[on] < 0).sum(), 100 * np.linalg.norm(f[on & ((f * m).sum(1) < 0)], axis=1).sum() / np.linalg.norm(f[on], axis=1).sum()))

def stump(h, to=1.):
    """the Bun's foot: the hole his knot stood on is filled out to the skull"""
    if h.base != 'h4': return
    c, d, r = skull(h); k = sm(h.eyeY + .05, h.eyeY + .075, h.P[:, 1]) * sm(.05, .02, h.P[:, 2]); h.P = c + d * (1 + k * (to / np.maximum(r, .3) - 1))[:, None]; even(h, k, 3)

def scalp(h, al, v, r_to=1.0, rough=.004):
    """his old hair pressed down to the skull: only the paint is left, and what grow.py adds stands on it"""
    v = np.maximum(v, sm(h.eyeY + .085, h.eyeY + .10, h.P[:, 1]))   # (whatever stands on the crown, a bun's foot too)
    c, d, r = skull(h); up = v * sm(h.eyeY + .045, h.eyeY + .075, h.P[:, 1]); h.P = c + d * np.where(r > r_to, 1 + up * (r_to / r - 1), 1)[:, None]; broken(h, v, rough)

def roots_dark(h, al, k=.62, edge=.6, low=.03):
    """the scalp the strands stand on, in the hair's own shade: as light as the hair itself it was a flat grey plate at the front, where they start. Soft at the hairline"""
    d = sm(.06 * edge / .6, edge, h.smooth(al, .005)) * sm(h.eyeY + low, h.eyeY + low + .03, h.pos[..., 1]); h.col = np.where(h.on[..., None], h.col * (1 - k * np.nan_to_num(d))[..., None], h.col)

def jaw(h, wide=0., nose=0., cheek=0., chin=0., lips=0., brow=0., noseLen=0., noseUp=0., lipH=1., mouthW=1., smile=0., eyeW=1., eyeH=1., eyeX=0., tilt=0., browY=0., long=0., face=1., crown=0.):
    """HIS OWN FACE (metres, or a scale round 1). The skin and its paint move together with the shape, and the measured spots with them.
    wide jaw width, chin down, long the whole lower face down, face its width, crown the skull behind up; nose nostrils out, noseLen its tip out,
    noseUp its tip up; cheek bones out; lips out, lipH their height, mouthW their width, smile the corners up; eyeW eyeH the eyes' size, eyeX apart;
    tilt the brow's outer end up, browY the brow up, brow its ridge out"""
    L0 = h.lm; mx, my, mw, mz = L0['mouth']; nx, ny, nz = L0['nose']; ez = L0['eyeZ']
    def f(P, lm):
        P = P.copy(); s = np.sign(P[:, 0]); x0, y0 = P[:, 0].copy(), P[:, 1].copy(); front = sm(.02, .09, P[:, 2])
        for e in L0['eyes']:
            w = np.exp(-(((x0 - e[0]) / (e[2] * 1.9)) ** 4 + ((y0 - e[1]) / (e[3] * 2.3)) ** 4)) * front
            P[:, 0] += w * ((x0 - e[0]) * (eyeW - 1) + np.sign(e[0]) * eyeX); P[:, 1] += w * (y0 - e[1]) * (eyeH - 1)
        b = np.exp(-((y0 - L0['browY'] - .002) / .013) ** 4) * front * sm(.10, .085, np.abs(x0)); P[:, 1] += b * (browY + tilt * ((np.abs(x0) - .042) / .035).clip(-1, 1))
        m = np.exp(-(((x0 - mx) / (mw * 1.7)) ** 4 + ((y0 - my) / .017) ** 4)) * sm(mz - .075, mz - .045, P[:, 2]); P[:, 1] += m * ((y0 - my) * (lipH - 1) + smile * (((x0 - mx) / mw) ** 2).clip(0, 1.6)); P[:, 0] += m * (x0 - mx) * (mouthW - 1)
        P[:, 0] += s * (wide * g(P, [.060, my - .010, mz - .085], [.03, .022, .05]) + nose * g(P, [.016, ny - .004, nz - .012], [.011, .011, .02]) + cheek * g(P, [.07, h.eyeY - .03, .11], [.022, .014, .035]))
        P[:, 1] -= chin * g(P, [0, L0['chinY'], mz - .03], [.04, .016, .05]) + long * sm(h.eyeY - .01, L0['chinY'] + .01, y0) * sm(L0['chinY'] - .03, L0['chinY'] - .004, y0) * sm(-.01, .05, P[:, 2]); P[:, 1] += noseUp * g(P, [0, ny, nz], [.016, .014, .02])
        P[:, 2] += lips * g(P, [0, my, mz], [.024, .010, .02]) + brow * g(P, [.03, L0['browY'], ez + .01], [.035, .010, .03]) + noseLen * g(P, [0, ny, nz], [.014, .016, .018])
        P[:, 0] *= 1 + (face - 1) * sm(L0['chinY'] - .02, L0['chinY'] + .015, y0); return P
    facey(h, f)
    for k in ('eyes', 'iris'):
        for e in h.newlm[k]:
            if k == 'eyes': e[2] *= eyeW; e[3] *= eyeH
            else: e[2] *= min(1, (eyeW + eyeH) / 2 + .06)

def fit(name, low=0., high=.04, grown=True, beard=False, **kw):
    """a look made of one of our own hairstyles sunk in (graft); his face is moulded in the game (style3d/toon/mould.ts), not here"""
    def f(h): h.ear = .06 if h.base in ('h6', 'm2') else .05; al, v = close(h, low, high, grown, beard); dome(h, np.maximum(v, sm(h.eyeY + .08, h.eyeY + .1, h.P[:, 1])) * sm(h.eyeY + .045, h.eyeY + .072, h.P[:, 1]), .985 if kw.get('only') else 1.); graft(h, al, v, name, **kw); roots_dark(h, h.mask[..., 2] if name in ('manBun', 'locsBun', 'receding') else al, *((.72, .3, .045) if name in ('manBun', 'locsBun') else (.4, .6, .03) if kw.get('only') else ()))
    return f

def bald(beard):
    """SHAVED HEAD: his hair pressed right down to a real skull and painted as skin, with the shadow of the hair that would grow there"""
    def f(h):
        h.ear = .06; al, v = close(h, .0, .04, True, beard); c, d, r = skull(h); lo = np.interp(h.P[:, 2], [-.05, -.01, .02, .075, .11], [-.055, -.03, .022, .030, .055]); up = sm(h.eyeY + lo, h.eyeY + lo + .03, h.P[:, 1])   # (by height alone: where his old hair's ragged edge was the skull was ragged)
        dome(h, np.maximum(up, sm(h.eyeY + .055, h.eyeY + .08, h.P[:, 1])), .985); even(h, np.where(up > .01, 1 - up, 0) * .8, 10, .5)
        # (its folded slivers, where the old haircut's ledge was pressed flat, caught the light in thin pale lines: the crown takes the skull's own normals)
        w = h.P - np.array([0, h.eyeY + .045, .037]); ax3 = np.stack([np.full(len(w), .1035), np.full(len(w), .110), np.where(w[:, 2] < 0, .131, .119)], 1); G = np.sign(w) * np.abs(w / ax3) ** 1.25 / ax3; G /= np.linalg.norm(G, axis=1)[:, None] + 1e-9
        h.round = (np.maximum(up, sm(h.eyeY + .04, h.eyeY + .06, h.P[:, 1])) * sm(h.lm['browY'] + .008, h.lm['browY'] + .03, h.P[:, 1] + .05 * sm(.06, .0, h.P[:, 2])), G)
        y, z = h.pos[..., 1], h.pos[..., 2]; top = h.on & ((y > h.eyeY + .012) & ~((y < h.lm['browY'] + .02) & (z > .08) & (np.abs(h.pos[..., 0]) < .079)) | (z < h.ear - .03) & (y > h.eyeY - .08))
        was = sm(.15, .8, h.smooth(h.mask[..., 2] * top, .014)); a = 0 * top; h.mask[..., 2] = np.where(top, a, h.mask[..., 2]); h.mask[..., 1] = np.where(top, 1 - a, h.mask[..., 1])
        ax_ = np.abs(np.nan_to_num(h.pos[..., 0])); top |= h.on & (ax_ > .083) & (z > h.ear - .012) & (y > h.eyeY - .035) & (y < h.eyeY + .05); h.mask[..., 2] = np.where(top & (y < h.eyeY + .05) & (z > h.ear - .012), 0, h.mask[..., 2]); h.mask[..., 1] = np.where(top, 1 - h.mask[..., 2], h.mask[..., 1])   # (no stump of a sideburn, no end of a painted brow)
        # (ONE SKIN from brow to crown: the colour of his own forehead carried over the skull. A trace of hair colour in the mask was a pale cap on a dark man gone
        # grey. The shadow of what would grow is only a slightly deeper skin, running out over three centimetres)
        brow = h.on & ~top & (y > h.lm['browY'] + .014) & (z > .08); near = h.on & (np.abs(y - h.lm['browY'] - .04) < .012) & (z > .1); own = np.median(h.col[near if near.any() else brow], 0)
        k = h.smooth(top.astype(float), .010); k = np.where(top, np.maximum(k, sm(h.lm['browY'] + .03, h.lm['browY'] + .06, y)), k * (y > h.lm['browY'] + .014)); base = own * (.98 + .04 * noise(np.nan_to_num(h.pos), .02, 4))[..., None] * (1 - .10 * was)[..., None]
        h.col = np.where((h.on & (k > 0))[..., None], h.col + (base - h.col) * k[..., None], h.col)
    return f

def raise_(h, t):
    """his skin pushed straight out from the middle of the skull by t metres (one amount for points that share a place)"""
    ids = weld(h.P); q = np.zeros(ids.max() + 1); np.maximum.at(q, ids, t); v = h.P - np.array([0, h.eyeY + .045, .037]); h.P = h.P + v / np.linalg.norm(v, axis=1)[:, None] * q[ids][:, None]

def crown(h, low, high):
    """the skin cleaned, a hair mask that runs out down the sides, and his own old hair pressed flat onto a real skull: nothing is laid on top"""
    al, v = close(h, low, high, False); up = np.maximum(v, sm(h.eyeY + .075, h.eyeY + .095, h.P[:, 1])) * sm(h.eyeY + .04, h.eyeY + .068, h.P[:, 1]); dome(h, up, .985); even(h, np.where(up > .01, 1 - up, 0) * .8, 10, .5); return al, up

def fade(h):
    """SHORT FADE: hair 9 mm deep on top, running down to nothing at the temple and over the ear, and a front edge that starts in the skin"""
    h.ear = .06; al, up = crown(h, .012, .098); a = h.at(al); y = h.P[:, 1] - h.eyeY; f = sm(.06, .09, h.P[:, 2])
    deep = f * sm(.054, .112, y) + (1 - f) * sm(.055, .115, y); raise_(h, up * a * deep * (.0088 + .0075 * (noise(h.P, .0085, 31) - .5)))
    paint(h, al, .0042, .55)

def slick(h):
    """SLICK BACK: combed straight back in four strands, the front lifted in one round roll, the sides short"""
    h.ear = .05; al, up = crown(h, .006, .062); a = h.at(al); x, y, z = h.P[:, 0], h.P[:, 1] - h.eyeY, h.P[:, 2]; s = lambda x, z: (x + .008) / (.046 - .06 * (.12 - z).clip(0, .16))
    groove = lambda x, z: np.exp(-((s(x, z) - np.round(s(x, z) - .5) - .5) / .2) ** 2); f = sm(.05, .12, z); top = sm(.048, .104, y) * f + sm(.06, .10, y) * (1 - f)
    raise_(h, up * a * top * (.0095 + .0125 * f) * (1 - .55 * groove(x, z) * sm(.08, .066, np.abs(x))))
    p = np.nan_to_num(h.pos); paint(h, al, .0045, .6, .55 * groove(p[..., 0], p[..., 2]) * sm(.055, .075, p[..., 1] - h.eyeY) * sm(.08, .066, np.abs(p[..., 0])), np.array([1, .3, .12]))

def paint(h, al, r, amt, dark=None, way=1.):
    """light and dark in the hair, so it is hair and not a cap: clumps of r metres (drawn out along `way`), and `dark` where a parting runs"""
    n = noise(np.nan_to_num(h.pos) * way, r, 41); k = 1 + amt * (n - .5); k = k * (1 - .5 * dark) if dark is not None else k; h.col = np.where(h.on[..., None], h.col * (1 + (k - 1) * sm(.4, .85, al))[..., None], h.col)

def h12(h):
    """SHORT LOCS: solid locs to the jaw, parted off the face, the sides faded; a square jaw and a strong brow"""
    h.ear = .05; al, v = close(h, .02, .07); scalp(h, al, v); v0 = v; w = Grow(h, 5); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng
    ok = (v > .6) & (h.P[:, 1] > h.eyeY + .07); roots = np.vstack([w.roots(ok & (h.P[:, 2] > .095), .0225), w.roots(ok & (h.P[:, 2] < .09), .0305)])
    for p in roots:
        x, y, z = p; side = np.sign(x) if abs(x) > .012 else R.choice([-1, 1]); f = sm(.06, .13, z)
        way = np.array([side * (.12 + .75 * f), .05 - .10 * sm(.03, .01, abs(x)), -.12 - .25 * f]) + R.normal(size=3) * .10; L = (.090 + .03 * R.random()) * (1 - .1 * f); r = .0098 + .0016 * R.random()
        path = w.fall(p, way, L, r, steps=5, drop=.55 - .2 * f)
        if ((path[1:, 2] > .10) & (path[1:, 1] < h.eyeY + .062) & (np.abs(path[1:, 0]) < .075)).any(): continue   # (none alone on his forehead)
        w.tube(path, r * np.array([.9, 1.1, 1.05, 1., .9, .5]), 5, light=.45 + .3 * R.random(), rib=.07, sway=np.linspace(0, 1, 6) ** 1.5)
    n0 = len(h.P); w.done(); c0 = np.array([0, h.eyeY + .045, .037]); q = h.P[:n0]; d = q - c0; d /= np.linalg.norm(d, axis=1)[:, None]
    h.P[:n0] = q + d * (.011 * v0 * np.exp(-(q[:, 0] / .026) ** 2) * sm(h.eyeY + .085, h.eyeY + .105, q[:, 1]) * sm(.145, .115, q[:, 2]))[:, None]   # (the scalp rises under the parting: between the two front locs the sky showed through)
    roots_dark(h, al); jaw(h, nose=.002)

def h14(h):
    """CURLY TOP: loose clumps of curls falling forward and out, the sides short; the Quiff's face, longer, with a stronger nose"""
    h.ear = .048; al, v = close(h, .012, .06); scalp(h, al, v); w = Grow(h, 11); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng
    for p in w.roots((v > .6) & (h.P[:, 1] > h.eyeY + .068), .0232):
        f = sm(.05, .14, p[2]); d = p - [0, h.eyeY + .05, .037]; d /= np.linalg.norm(d); a = R.random() * 6.28; t1 = np.cross(d, [0, .3, 1]); t1 /= np.linalg.norm(t1) + 1e-9; t2 = np.cross(d, t1); n = 5; turn_ = R.choice([-1, 1]) * 4.6; r = .0088 + .002 * R.random()
        path = [p - d * .006] + [p + d * (.004 + .034 * k / n * (1 - .12 * k / n)) + (t1 * np.cos(a + turn_ * k / n) + t2 * np.sin(a + turn_ * k / n)) * .0125 * min(1, k / 2) + np.array([0, -.004, .012 * f]) * (k / n) ** 2 for k in range(1, n)]
        path = [path[0], path[1], path[2] * .4 + path[3] * .6, path[4]]; w.tube(path, r * np.array([.95, 1.32, 1.12, .5]), 5, light=.4 + .35 * R.random(), sway=np.linspace(0, .35, 4), ball=.75, grain=.1)
    w.done(); roots_dark(h, al)

def h15(h):
    """LONG HAIR: swept back off the face, to the collar; the Crop's face, clean, a leaner jaw"""
    h.ear = .06; al, v = close(h, -.012, .02, True); scalp(h, al, v); w = Grow(h, 13); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng
    rt = np.vstack([w.roots((v > .5) & (h.P[:, 1] > h.eyeY + .05) & (h.P[:, 2] > .08), .024), w.roots((v > .55) & (h.P[:, 1] > h.eyeY + .012) & (h.P[:, 2] < .075), .049)])
    for p in rt:
        f = sm(.04, .13, p[2]); side = np.sign(p[0]) if abs(p[0]) > .012 else R.choice([-1, 1]); top = sm(.05, .13, p[1] - h.eyeY); r = .0165 + .003 * R.random()
        path = w.comb(p, np.array([side * .16 * min(1, abs(p[0]) / .035), .05, -1.]) + R.normal(size=3) * .03, .085 + .13 * top + .06 * f + .02 * R.random(), h.eyeY - .125 - .02 * R.random(), lift=.004 + .009 * top + .003 * R.random())
        if ((path[1:, 2] > .085) & (path[1:, 1] < h.eyeY + .04)).any(): continue   # (never over his face)
        n = len(path); w.tube(path, r * np.concatenate([[.5], np.full(n - 4, 1.1), [1., .8, .25]]), 5, flat=.42, light=.35 + .5 * R.random(), sway=sm(h.eyeY + .02, h.eyeY - .13, path[:, 1]))
    w.done(); roots_dark(h, al)

def h11(h, ear=.05, low=0., high=.04, seed=17, gap=.0192, big=1., tall=1.):
    """SHORT AFRO: small tight curls all over, close at the sides, rounder on top (one smooth cap with a shine read as a plastic helmet, worst in grey)"""
    h.ear = ear; al, v = close(h, low, high, True); p = np.nan_to_num(h.pos); ear = sm(1.25, 1., np.hypot((p[..., 2] - .028) / .031, (p[..., 1] - h.eyeY + .010) / .046)) * sm(.076, .084, np.abs(p[..., 0])) * h.on
    al = al * (1 - ear); h.mask[..., 1] += h.mask[..., 2] * ear; h.mask[..., 2] *= 1 - ear   # (no hair painted on the top of the ear)
    scalp(h, al, v); w = Grow(h, seed); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng; c0 = np.array([0, h.eyeY + .045, .037])
    ok = (v > .55) & (h.P[:, 1] > h.eyeY + .016 - .012 * sm(.03, -.05, h.P[:, 2])) & ~((np.abs(h.P[:, 0]) > .06) & (h.P[:, 1] < h.eyeY + .045) & (h.P[:, 2] > -.02))   # (none on the ear)
    for p in w.roots(ok, gap):
        d = p - c0; d /= np.linalg.norm(d); top = sm(.0, .09, p[1] - h.eyeY); q = R.random(); H = (.0045 + .0145 * top * tall) * (.75 + .5 * q); r = (.0088 + .0050 * top) * (.80 + .36 * R.random()) * big; t = R.normal(size=3); t -= d * (t @ d); t *= .0075 * top ** .5 / np.linalg.norm(t)
        w.tube(np.array([p - d * .004, p + d * H * .55 + t * .5, p + d * H + t]), r * np.array([1.0, 1.0, .5]), 6, light=.40 + .22 * R.random(), ball=1., grain=.05)
    w.done(); roots_dark(h, al, .5, .12, -.09)

PIECES = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pieces.npz'))   # (hair_pieces.mjs; 'skull' is the h3 head they were modelled on)
def radius(surf, c0, V, soft=.004):
    """how far his skin is from the middle of his head, looking along each direction (a smooth answer)"""
    d = surf - c0; r = np.linalg.norm(d, axis=1); d = d / r[:, None]; out = np.empty(len(V))
    for a in range(0, len(V), 800): k = np.exp((np.clip(V[a:a + 800] @ d.T, -1, 1) - 1) / soft); s = k.sum(1); out[a:a + 800] = np.where(s > 1e-9, (k @ r) / np.maximum(s, 1e-12), .1)
    return out

def graft(h, al, v, name, sink=.0035, k=1., light=(.25, .95), edge=.012, seed=31, keep=None, cut=None, only=False, fray=0.):
    """A HAIRSTYLE WE ALREADY OWN SUNK INTO HIS HEAD: bent from the skull it was modelled on to his, let into the scalp so that no edge of it
    stands off, joined to his mesh, and the skin round it painted from hair to skin over about a centimetre (his real hairline)."""
    w = Grow(h, seed); w.v = np.concatenate([v, np.ones(plug(h, al, w))]); P, I, S = PIECES[name + '_P'].astype(float), PIECES[name + '_I'].astype(int), PIECES[name + '_S'] / 255.
    a3 = np.array([0, 1.6776 + .045, .037]); a = np.array([0, h.eyeY + .045, .037]); old = PIECES['skull'].astype(float)
    d = P - a3; r = np.linalg.norm(d, axis=1); V = d / r[:, None]; U = V.copy(); U[:, 1] = np.maximum(U[:, 1], -.35); U /= np.linalg.norm(U, axis=1)[:, None]
    r3, rh = radius(old, a3, U), radius(w.surf, a, U); up = r - r3; Q = a + V * (rh + up * k - sink * sm(.012, .004, up) - .0012)[:, None]
    if cut is not None: Q = cut(Q)
    if keep is not None: ok = keep(Q); I = I[ok[I].all(1)]
    wid = weld(Q); lab = np.arange(wid.max() + 1)
    for _ in range(60):   # (pieces that touch nothing: a curl hanging in the air beside the ear goes)
        b = lab.copy(); q_ = lab[wid[I]].min(1); [np.minimum.at(b, wid[I[:, k]], q_) for k in range(3)]
        if (b == lab).all(): break
        lab = b
    lb = lab[wid]; low_ = np.full(len(lab), 9.); np.minimum.at(low_, lb, up); cx_ = np.full(len(lab), 9.); np.minimum.at(cx_, lb, np.abs(Q[:, 0])); cy_ = np.full(len(lab), -9.); np.maximum.at(cy_, lb, Q[:, 1]); l_ = lb[I[:, 0]]; I = I[(low_[l_] < .003) | (cx_[l_] < .088) | (cy_[l_] > h.eyeY + .10)]
    if fray: f_ = sm(.055, .09, Q[:, 2]) * sm(h.eyeY + .125, h.eyeY + .075, Q[:, 1]); Q = Q + np.stack([0 * f_, f_ * fray * (noise(Q * [1, .3, .3], .017, 41) - .62) , f_ * fray * .55 * (noise(Q * [1, .3, .3], .011, 42) - .5)], 1)
    used = np.unique(I); m = np.zeros(len(Q), int); m[used] = np.arange(len(used)); Q, up, S, I = Q[used], up[used], S[used], m[I]
    n = noise(Q, .007, seed); lo, hi = np.percentile(up, [5, 95]); L = light[0] + (light[1] - light[0]) * (.55 * ((up - lo) / (hi - lo + 1e-6)).clip(0, 1) + .45 * n)
    w.add(Q, w.uv(S, L), I); w.done()
    # the hairline: every bit of skin near the foot of the piece shades into it, unevenly
    tri = I[(up[I] < .011).all(1)]; bc = np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.34, .33, .33], [.7, .15, .15], [.15, .7, .15], [.15, .15, .7]]); foot = np.unique(np.round(np.einsum('kc,fcd->fkd', bc, Q[tri]).reshape(-1, 3), 3), axis=0); t = np.argwhere(h.on & (h.pos[..., 1] > h.eyeY - .10)); p = h.pos[t[:, 0], t[:, 1]]; D = np.full(len(p), 9.)
    for b in range(0, len(p), 4000): D[b:b + 4000] = np.sqrt(((p[b:b + 4000, None] - foot[None]) ** 2).sum(2).min(1)) if len(foot) else 9.
    q = sm(edge, .003, D + .006 * (noise(p, .004, 3) - .5)); face = (p[:, 1] < h.lm['browY'] + .016) & (p[:, 2] > .085); q[face] = 0
    n1 = noise(p, .004, 3); q = np.maximum(sm(edge * 1.25, .002, D), sm(edge, .003, D + .004 * (n1 - .5))) if not only else sm(edge, .003, D + .004 * (n1 - .5)); q[face] = 0
    i = (t[:, 0], t[:, 1]); up_ = (p[:, 1] > h.eyeY + .05) & ~face & (p[:, 2] > np.where(p[:, 1] < h.eyeY + .09, .082, .035)); was = np.where(up_ & only, 0, h.mask[..., 2][i]); al2 = np.maximum(was, q); h.mask[..., 2][i] = al2; h.mask[..., 1][i] = np.where((q > .01) | (up_ & only), 1 - al2, h.mask[..., 1][i])
    c_ = h.col[i]; h.col[i] = c_ * (1 - ((.62 - .34 * n1) if not only else .34 - .08 * n1) * sm(.25, .8, q))[:, None]   # (under the edge it is hair, as dark as the piece: as bright as skin it was a grey band)
    if only: k = up_ & (al2 < .4); h.col[t[k, 0], t[k, 1]] = h.skin * (.97 + .05 * noise(p[k], .02, 4))[:, None]
    return w

def h1(h, ear=.05, low=.012, high=.074, thin=.9, beard=False):
    """CURLS (and the Quiff and the Fringe, the same way): his own curls, not a point of them moved. Only the paint under them: a real fade at the temple, over the ear and down the nape, where a hard-edged block and a dark band with a line round it were"""
    h.ear = ear; b_ = h.base; h.base = ''; al, v = close(h, low, high, False, beard); h.base = b_; p = np.nan_to_num(h.pos); y, z = p[..., 1] - h.eyeY + .06 * sm(.03, -.07, p[..., 2]) + .010 * (noise(p, .004, 7) - .5), p[..., 2]
    side = sm(.115, .085, z); cut = side * (1 - sm(low - .014, high + .024, y)) * thin; corner = sm(.066, .098, z) * sm(.078, .056, p[..., 1] - h.eyeY)   # (thin over 10 cm of side, not 3; the square corner at the temple runs out too)
    k = np.where(h.on & (h.mask[..., 1] + h.mask[..., 2] > .6) & (p[..., 1] > h.eyeY - .09) & ~((z > .09) & (p[..., 1] < h.lm['browY'] + .016)), (1 - cut) * (1 - .9 * corner), 1); al = al * k; b = h.mask[..., 2] * (1 - k); h.mask[..., 2] -= b; h.mask[..., 1] += b
    paint(h, al, .0042, .5)

def behind(ear, low, high, beard=False):
    """THE OTHER FIRST HEADS: in front of the ear his own haircut stays as the artist drew it; behind it the square patch of skin and the line round it go, and it fades out like the Curls'"""
    def f(h):
        h.ear = ear; B0, C0 = h.mask[..., 2].copy(), h.col.copy(); brows = matte(h)[2]; h1(h, ear, low, high, .55, beard); p = np.nan_to_num(h.pos); y, z = p[..., 1], p[..., 2]
        was = h.on & (B0 > .5) & ~brows & (y > (h.eyeY - .002 if beard else h.eyeY - .03)) & ~((y < h.lm['browY'] + .008) & (z > .10) & (np.abs(p[..., 0]) < .082) & ((C0 @ LUM) / h.ls > .5))
        al = sm(.3, .7, h.smooth(was.astype(float), .0022)) * was * sm(ear - .036, ear - .012, z); L = C0 @ LUM; rel = np.clip(L / max(np.median(L[was]), 1e-4), .75, 1.35); b = np.maximum(h.mask[..., 2], al)
        k = (al > h.mask[..., 2])[..., None]; h.col = np.where(k & (al > .02)[..., None], h.skin * (.62 + .36 * noise(p, .006, 5))[..., None] * rel[..., None], h.col); up = np.where((al > .02) & h.on, b, h.mask[..., 2]); h.mask[..., 1] = np.where((al > .02) & h.on, 1 - up, h.mask[..., 1]); h.mask[..., 0] = np.where((al > .02) & h.on, 0, h.mask[..., 0]); h.mask[..., 2] = up
        # (the painted hair's own patches of colour are smoothed over the back and sides, then combed: locks that run down from the crown
        #  and part from each other lower down, lighter along the top of each. Smooth paint there read as a helmet)
        g = sm(.4, .8, h.mask[..., 2]) * (y > h.eyeY - .06) * h.on; q = (g * .7)[..., None]; h.col = h.col + (np.stack([h.smooth(h.col[..., c], .007) for c in range(3)], -1) - h.col) * q
        a = np.arctan2(p[..., 0], -(z - .037)); far_ = np.hypot(p[..., 0], z - .037); lean = a + .5 * (noise(p, .03, 51) - .5) * .4 + (h.eyeY + .12 - y) * .9 * np.sign(p[..., 0]) * sm(.0, .03, np.abs(p[..., 0]))
        # (the game draws hair no brighter than one and a half times its middle tone, so the back starts from that and only the partings are darker)
        L = np.maximum(h.col @ LUM, 1e-5); mid = np.median(L[h.on & (g > .6)]); h.col = h.col * (1 + (np.minimum(1.5 * mid / L, 1.) - 1) * g)[..., None]
        # (locks about 2 cm wide with a thin dark parting between them, each parting of its own strength, and fine hairs inside)
        ph = lean * .095 / .021 + 1.3 * noise(p, .035, 52); fr = np.abs(ph - np.round(ph)) * 2; ph2 = lean * .095 / .0068 + 1.2 * noise(p, .02, 53); fr2 = np.abs(ph2 - np.round(ph2)) * 2
        own_ = .35 + .65 * noise(np.stack([np.floor(ph) * 7.3, y / .05, np.zeros_like(y)], -1), 1., 54)
        comb = 1 - .46 * sm(.60, 1., fr) * own_ - .13 * sm(.35, 1., fr2)
        w_ = g * sm(.030, .055, far_) * sm(ear + .03, ear - .01, z) * sm(h.eyeY + .135, h.eyeY + .10, y); h.col = h.col * (1 + (comb - 1) * w_)[..., None]
        if beard:   # (his cheeks: the painted beard comes off there and left a blotch; skin, well clear of the mouth)
            m_ = np.array(h.lm['mouth'][:2]); off = np.hypot(p[..., 0] - m_[0], (y - m_[1]) * 1.1); c_ = h.on & (y < h.eyeY - .022) & (y > h.ex['face']['chinY'] - .03) & (z > ear - .03) & (off > .042) & (np.abs(p[..., 0]) > .035)
            k = h.smooth(c_.astype(float), .004) * c_ * sm(.042, .056, off); h.col = h.col + (h.skin * (.98 + .04 * noise(p, .02, 4))[..., None] - h.col) * k[..., None]; b = h.mask[..., 2] * k; h.mask[..., 2] -= b; h.mask[..., 1] += b
    return f

def twists(h):
    """SHORT TWISTS: two-strand twists the length of a finger, standing up and out and only just starting to fall, the sides faded"""
    h.ear = .05; al, v = close(h, .012, .066); scalp(h, al, v); w = Grow(h, 41); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng; c0 = np.array([0, h.eyeY + .03, .037])
    for p in w.roots((v > .55) & (h.P[:, 1] > h.eyeY + .066), .0208):
        d = p - c0; d /= np.linalg.norm(d); f = sm(.05, .13, p[2]); way = np.array([.18 * np.sign(p[0]) * sm(.01, .05, abs(p[0])), .05, .55 * f - .12]) + R.normal(size=3) * .22; L = .036 + .014 * R.random(); r = .0082 + .0012 * R.random()
        path = w.fall(p, way, L, r * .6, steps=5, drop=.16 + .16 * R.random())
        if ((path[1:, 2] > .10) & (path[1:, 1] < h.eyeY + .064)).any(): continue   # (none down over his brow)
        w.tube(path, r * np.array([.95, 1.1, 1.05, 1.05, .95, .5]), 4, light=.42 + .3 * R.random(), rib=.13)
    w.done(); roots_dark(h, al)

def mullet(h):
    """MULLET: short and broken up on top with a choppy fringe, tight at the sides, long over the collar behind"""
    h.ear = .05; al, v = close(h, .0, .045); p = np.nan_to_num(h.pos); back = h.on & (p[..., 2] < h.ear - .045) & (p[..., 1] > h.eyeY - .06) & ~cloth(h); al = np.maximum(al, back * sm(h.ear - .045, h.ear - .062, p[..., 2]) * sm(h.eyeY - .06, h.eyeY - .03, p[..., 1])); h.mask[..., 1] = np.where(back, 1 - al, h.mask[..., 1]); h.mask[..., 2] = np.where(back, al, h.mask[..., 2])
    scalp(h, al, v); w = Grow(h, 43); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng; P = h.P
    for p in w.roots((v > .5) & (P[:, 1] > h.eyeY + .05) & (P[:, 2] > -.035), .0235):   # the top: short locks thrown forward and aside
        f = sm(.03, .12, p[2]); r = .0125 + .003 * R.random(); path = w.comb(p, np.array([.35 + R.normal() * .35, .15, .35 + .5 * f]) + R.normal(size=3) * .12, .034 + .016 * R.random(), h.eyeY + .058, lift=.010 + .006 * R.random(), step=.011)
        if ((path[1:, 2] > .08) & (path[1:, 1] < h.eyeY + .058)).any(): continue
        n = len(path); w.tube(path, r * np.concatenate([[.7], np.full(n - 3, 1.1), [.8, .3]]), 4, flat=.6, light=.35 + .5 * R.random())
    for p in w.roots((h.at(h.mask[..., 2]) > .5)[:len(h.P)] & (P[:, 1] > h.eyeY + .0) & (P[:, 1] < h.eyeY + .10) & (P[:, 2] < .0), .030):   # behind: long, straight down to the collar
        r = .0155 + .003 * R.random(); path = w.comb(p, np.array([p[0] * 1.2, -.25, -1.]) + R.normal(size=3) * .05, .10 + (p[1] - h.eyeY) * .9 + .02 * R.random(), h.eyeY - .125 - .022 * R.random(), lift=.005 + .004 * R.random())
        n = len(path); w.tube(path, r * np.concatenate([[.5], np.full(n - 4, 1.1), [1., .8, .25]]), 5, flat=.45, light=.35 + .5 * R.random(), sway=sm(h.eyeY + .0, h.eyeY - .14, path[:, 1]))
    w.done(); roots_dark(h, al)

def buzz(h):
    """BUZZ CUT: clippers all over, a few millimetres of hair with the skin just showing through, a clean line round it"""
    h.ear = .06; al, up = crown(h, -.004, .05); a = h.at(al); raise_(h, up * a * .0030); k = np.where(h.on & (np.nan_to_num(h.pos[..., 1]) > h.eyeY - .06) & (al > .02) & (h.mask[..., 2] <= al + .01), .80 + .16 * noise(np.nan_to_num(h.pos), .0022, 3), 1); b = h.mask[..., 2] * (1 - k); h.mask[..., 2] -= b; h.mask[..., 1] += b; paint(h, al, .0024, .5)
    w = h.P - np.array([0, h.eyeY + .045, .037]); ax3 = np.stack([np.full(len(w), .1035), np.full(len(w), .110), np.where(w[:, 2] < 0, .131, .119)], 1); G = np.sign(w) * np.abs(w / ax3) ** 1.25 / ax3; G /= np.linalg.norm(G, axis=1)[:, None] + 1e-9   # (lit as the round thing it is, like the shaved head: pressed flat, its slivers caught the light round the hairline)
    h.round = (np.maximum(up, sm(h.eyeY + .035, h.eyeY + .055, h.P[:, 1])) * sm(h.lm['browY'] + .008, h.lm['browY'] + .03, h.P[:, 1] + .05 * sm(.06, .0, h.P[:, 2])), G); h.soft = 1

def one_skin(h):
    """the skin behind his ears and down his nape in one tone: the first pictures were painted with the old haircut's shade there, a darker band with a line for its lower edge. And no speck left at the temple"""
    p = np.nan_to_num(h.pos); y, z, al = p[..., 1], p[..., 2], h.mask[..., 2]; bare = h.on & (al < .5) & (h.mask[..., 1] > .4) & ~cloth(h) & (y > h.ex['kit']['collarY'] + .012)
    back = sm(h.ear - .036, h.ear - .056, z) * sm(h.eyeY + .06, h.eyeY + .03, y) * (np.abs(p[..., 0]) < .092); low = bare & (z < .03) & (y < h.ex['face']['chinY'] - .005) & ((h.col @ LUM) / h.ls > .6); own = np.median(h.col[low], 0) if low.sum() > 200 else h.skin
    side = h.on & (al < .3) & (np.abs(p[..., 0]) > .045) & (z > .035) & (z < .135) & (y > h.lm['browY'] + np.where(np.abs(p[..., 0]) > .07, .012, .03)) & (y < h.eyeY + .10); tone = np.median(h.col[side], 0) if side.sum() > 60 else own
    for k, c in ((back * bare, own), (side * sm(.03, .12, np.abs((h.col @ LUM) / (tone @ LUM) - 1)), tone)): k = np.where(bare, k, 0)[..., None]; h.col = h.col + (c * (.98 + .04 * noise(p, .02, 4))[..., None] - h.col) * k

LOOKS = dict(h1=h1, h2=behind(.05, -.004, .05), h5=behind(.05, -.004, .05), h4=behind(.05, -.004, .05), h6=behind(.06, -.004, .05, True), h24=twists, h25=mullet, h26=buzz, m2=m2, h12=h12, h14=h14, h15=h15, h10=fade, h11=h11, h13=fit('braids'), h16=fit('highTop', .02, .06, fray=.012), h17=slick, h18=fit('manBun', -.01, .03, sink=.0055), h19=fit('locsBun', .02, .06),
    h21=fit('receding', .0, .04, only=True, edge=.016), h22=bald(False), h23=lambda h: h11(h, .06, .012, .066, 23, .0212, 1.12, 1.25))
BASE = dict(h1='h1', h2='h2', h5='h5', h4='h4', h6='h6', m2='m2', h10='h6', h11='h1', h12='h6', h13='h2', h14='h2', h15='h6', h16='h6', h17='h2', h18='h6', h19='h4', h21='h2', h22='h6', h23='h6', h24='h1', h25='h2', h26='h6')
SWINGS = dict(h12=.052, h13=.05, h15=.016, h25=.012)   # (toon/hairMove.ts MOVING_HAIR: how far a tip may move)
LM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'landmarks.json')))
# (matchBody.ts STAND of each first head: how tall he stands, his head joint, from there to the crown)
STAND = dict(h1=(1.9329, 1.6424, .2385, 1.83), h4=(1.9024, 1.6391, .2192, None), h2=(1.9094, 1.6338, .221, None), h5=(1.9199, 1.6531, .2171, None), h6=(1.901, 1.6467, .2062, None))
# (and what the real clip showed the sum above to be out by, standing: tests/star/matchBody.mts holds it to 4 mm)
MEASURED = dict(h25=-.0025, h11=-.0044, h10=.0046, h17=-.0067, h13=-.005, h16=.0058, h18=-.004, h22=-.002, h23=.004, h12=.0045, h14=-.0028, h15=.0069)
def table(look, h):
    """toon/newHeads.ts: what the game must know about a new head (its measured face, its ear and chin, how high its hair stands), one line each"""
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../lib/star/style3d/toon/newHeads.ts'); old = dict(re.findall(r'^  (h\d+): (\{.*\}),$', open(f).read(), re.M)) if os.path.exists(f) else {}
    r = lambda v: [r(q) for q in v] if isinstance(v, (list, tuple)) else round(float(v), 4) if not isinstance(v, str) else v
    lm = {k: (v if k == 'colors' else r(v)) for k, v in h.newlm.items()}; t, j, c, _ = STAND[BASE[look]]; k = t / (j + c); c2 = c + float(h.P[:, 1].max()) - h.top0
    old[look] = json.dumps(dict(base=BASE[look], stand=[round(k * (j + c2) + MEASURED.get(look, 0), 4), j, round(c2, 4)], fit=dict(ear=h.ear, chin=lm['chinY']), face=lm), separators=(',', ':'))
    open(f, 'w').write("""/** GENERATED by tools/heads3d/sculpt.py, do not edit: the heads sculpted from one of the first six (`base`): how he stands (matchBody.ts), his ear and chin (beardFit.ts), his measured face (faceLandmarks.ts). */
import type { ToonFaceLandmarks } from "./faceLandmarks";
export interface NewHead { base: string; stand: [number, number, number]; fit: { ear: number; chin: number }; face: ToonFaceLandmarks }
export const NEW_HEADS: Record<string, NewHead> = {
""" + ''.join(f'  {k}: {v},\n' for k, v in sorted(old.items(), key=lambda q: int(q[0][1:]))) + "};\n")

if __name__ == '__main__':
    look, d, out = sys.argv[1:4]; h = Head(d, LM[BASE[look]]); h.base = BASE[look]; LOOKS[look](h); one_skin(h) if not hasattr(h, 'round') or hasattr(h, 'soft') else None; h.far = SWINGS.get(look, 0); h.save(out)
    if not hasattr(h, 'newlm'): h.newlm = h.lm
    if look[0] == 'h' and look not in STAND: table(look, h)
