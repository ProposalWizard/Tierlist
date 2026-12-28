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
    def save(s, out, **ex):
        os.makedirs(out, exist_ok=True)
        # the empty parts of the picture take the colour of what is beside them: seen small, a dark gap bled into the skin (his nape)
        used = texmap(s.D, s.S, ymin=-9)[2] >= 0; s.col[~used] = fill(s.col, used)[~used]; s.mask[~used] = fill(s.mask, used)[~used]
        if hasattr(s, 'patchpx'): s.paint_patch(); ex['hairPatch'] = s.patch
        ids = weld(s.P); N = normals(s.P, s.I, ids); head = s.P[:, 1] > s.ex['kit']['collarY'] + .02; s.N = np.where(head[:, None], N, s.N)
        for n, a, t in (('pos.f32', s.P, 'f4'), ('nor.f32', s.N, 'f4'), ('uv.f32', s.UV, 'f4'), ('idx.u32', s.I, 'u4'), ('joints.u16', s.J, 'u2'), ('weights.f32', s.W, 'f4')): np.ascontiguousarray(a).astype(t).tofile(f'{out}/{n}')
        Image.fromarray(np.clip(srgb(s.col), 0, 255).round().astype('u1')).save(out + '/color.png')
        Image.fromarray(np.clip(s.mask * 255, 0, 255).round().astype('u1')).resize((512, 512), Image.BOX).save(out + '/mask.png')
        json.dump(dict(softHair=1, **ex), open(out + '/extras.json', 'w')); print(out, len(s.I), 'triangles')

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
    a, keep, brows = matte(h); x, y, z = (h.pos[..., k] for k in range(3)); on = h.on; p = np.nan_to_num(h.pos)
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
    even = h.skin * np.clip(L, .7, 1.1)[..., None]; h.col = np.where(odd[..., None], even, h.col); skin = np.where(odd[..., None], even, skin)
    cl = on & (y > h.lm['chinY'] - .022) & (z > .05) & ((m[..., 0] > .1) | (skin.min(-1) > .72 * skin.max(-1))) & (y < h.lm['mouth'][1] - .02)   # (a scrap of shirt painted under the chin)
    m[..., 0] = np.where(cl, 0, m[..., 0]); m[..., 1] = np.where(cl, 1 - m[..., 2], m[..., 1]); h.mask = m; h.col = np.where(cl[..., None], h.skin * .85, h.col); skin = np.where(cl[..., None], h.skin * .85, skin)
    ch = noise(p, .006, 5); h.col = np.where((on & ~keep)[..., None], skin * (1 + (.74 + .5 * ch - 1) * sm(.5, .9, al))[..., None], h.col)
    va = np.maximum(h.at(al), h.at(h.smooth(al, .008))); ids = weld(h.P); q = np.zeros(ids.max() + 1); np.maximum.at(q, ids, va * (h.P[:, 1] > h.eyeY)); return al, q[ids]

def broken(h, v, up=.0075, r=.0085):
    """the front edge of the hair broken into soft lumps: a smooth edge caught the light all along, like the rim of a cap"""
    f = v * sm(h.eyeY + .045, h.eyeY + .065, h.P[:, 1]) * sm(h.eyeY + .125, h.eyeY + .095, h.P[:, 1]) * sm(.055, .09, h.P[:, 2]); h.P = h.P + h.N * (f * up * 2 * (noise(h.P, r, 21) - .45))[:, None] + np.array([0, 1, 0]) * (f * up * 1.4 * (noise(h.P, r * .8, 22) - .5))[:, None]

def scalp(h, al, v, r_to=1.0, rough=.004):
    """his old hair pressed down to the skull: only the paint is left, and what grow.py adds stands on it"""
    c, d, r = skull(h); up = v * sm(h.eyeY + .045, h.eyeY + .075, h.P[:, 1]); h.P = c + d * np.where(r > r_to, 1 + up * (r_to / r - 1), 1)[:, None]; broken(h, v, rough)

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

def h10(h):
    """SHORT FADE: tight curls about 8 mm high on top, faded to skin above the ear; the Bun's face: long, level brows, a straight mouth"""
    h.ear = .05; al, v = close(h, .035, .085); v = np.maximum(v, sm(h.eyeY + .085, h.eyeY + .10, h.P[:, 1])); al = np.where(h.pos[..., 1] > h.eyeY + .095, np.where(h.on, 1, al), al); h.mask[..., 2] = np.maximum(h.mask[..., 2], np.where(h.pos[..., 1] > h.eyeY + .095, h.on, 0)); scalp(h, al, v, rough=0)
    w = Grow(h, 23); v = np.concatenate([v, np.ones(plug(h, al, w))]); hv = v[:w.n0][h.P[:w.n0, 1] > h.eyeY - .13]
    c0 = np.array([0, h.eyeY + .045, .037])
    def outer(V):
        # (on his own skull, not on a round one: thinner and thinner down to the fade, so it has no brim)
        d = w.surf - c0; rad = np.linalg.norm(d, axis=1); c = V @ (d / rad[:, None]).T; k = np.exp((c - 1) / .0035); R0 = (k @ rad) / np.maximum(k.sum(1), 1e-12); y = V[:, 1] * R0 + .045
        return c0 + V * (R0 + .0015 + .0085 * sm(.058, .098, y))[:, None]
    w.shell(12, outer, lambda p, s: sm(.35, .85, hv[s]) * sm(.050, .070, p[:, 1] - h.eyeY + .010 * sm(.03, -.05, p[:, 2])), rough=.0026, light=(.05, .95)); w.done()
    jaw(h, nose=.0042, noseLen=-.0035, noseUp=.001, lips=.0032, lipH=1.35, wide=.001, cheek=.002, eyeH=1.12)

def h11(h):
    """SHORT AFRO: a round shell of tight curls down to the top of the ear; a broad jaw and nose, narrower eyes under a low brow, a straight mouth"""
    h.ear = .05; al, v = close(h, -.012, .022, True); scalp(h, al, v); w = Grow(h, 3); v = np.concatenate([v, np.ones(plug(h, al, w))]); hv = v[:w.n0][h.P[:w.n0, 1] > h.eyeY - .13]
    def outer(V):
        O = np.array([0, h.eyeY + .068, .026]) + V * [.133, .137, .138]; O[:, 2] -= .016 * sm(.10, .16, O[:, 2]) * sm(.10, .05, O[:, 1] - h.eyeY); return O
    w.shell(12, outer, lambda p, s: sm(.25, .8, hv[s]) * sm(-.01, .05, p[:, 1] - h.eyeY + .035 * sm(.03, -.05, p[:, 2])), rough=.0066, light=(0, 1)); w.done()
    jaw(h, wide=.0085, nose=.0055, noseLen=-.004, lips=.003, lipH=1.3, smile=-.0032, eyeH=.70, eyeW=.93, tilt=.0025, browY=-.0045, brow=.003, chin=.002, face=1.02)

def h12(h):
    """SHORT LOCS: solid locs to the jaw, parted off the face, the sides faded; a square jaw and a strong brow"""
    h.ear = .05; al, v = close(h, .02, .07); scalp(h, al, v); w = Grow(h, 5); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng
    ok = (v > .6) & (h.P[:, 1] > h.eyeY + .07); roots = np.vstack([w.roots(ok & (h.P[:, 2] > .095), .0225), w.roots(ok & (h.P[:, 2] < .09), .0305)])
    for p in roots:
        x, y, z = p; side = np.sign(x) if abs(x) > .012 else R.choice([-1, 1]); f = sm(.06, .13, z)
        way = np.array([side * (.12 + .75 * f), .05, -.12 - .25 * f]) + R.normal(size=3) * .10; L = (.090 + .03 * R.random()) * (1 - .1 * f); r = .0098 + .0016 * R.random()
        path = w.fall(p, way, L, r, steps=5, drop=.55 - .2 * f)
        if ((path[1:, 2] > .10) & (path[1:, 1] < h.eyeY + .062) & (np.abs(path[1:, 0]) < .075)).any(): continue   # (none alone on his forehead)
        w.tube(path, r * np.array([.9, 1.1, 1.05, 1., .9, .5]), 5, light=.45 + .3 * R.random(), rib=.07, sway=np.linspace(0, 1, 6) ** 1.5)
    w.done(); jaw(h, wide=.0062, nose=.0034, brow=.0022, lips=.0014, chin=.002)

def h13(h):
    """BRAIDS: tight rows straight back over the head, hanging to the nape; a longer, leaner face"""
    h.ear = .05; al, v = close(h, .0, .035, True); scalp(h, al, v, rough=0); w = Grow(h, 7); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng; c0 = np.array([0, h.eyeY + .045, .037])
    hv = v[:w.n0][h.P[:w.n0, 1] > h.eyeY - .13]
    rows = np.linspace(-1.22, 1.22, 9)
    # the partings: a line of skin between two rows
    p = np.nan_to_num(h.pos) - c0; ang = np.arctan2(p[..., 0], np.maximum(p[..., 1], .004)); gap = np.abs((ang - rows[0]) / (rows[1] - rows[0]) % 1 - .5) * (rows[1] - rows[0]) * np.hypot(p[..., 0], p[..., 1])
    line = sm(.0024, .0010, gap) * (np.abs(ang) < 1.25) * h.on * (p[..., 1] > .012); h.mask[..., 2] *= 1 - .8 * line; h.mask[..., 1] = np.where(line > .02, 1 - h.mask[..., 2], h.mask[..., 1])
    for a in rows:
        # one row: from the hairline over the skull to the nape in a plane that leans out with a, then hanging free
        q, was = [], None
        for t in np.linspace(.35, 2.72 - .25 * abs(a), 26):
            d = np.array([np.sin(a) * np.sin(t), np.cos(a) * np.sin(t), np.cos(t)]); O = c0 + d * .15; i = ((w.surf - O) ** 2).sum(1).argmin()
            if hv[i] > .85: q.append(w.surf[i] + w.sn[i] * (.002 + .005 * min(1, len(q) / 4)))
        q = np.array(q)
        for _ in range(3): q[1:-1] = .25 * q[:-2] + .5 * q[1:-1] + .25 * q[2:]
        s_ = np.concatenate([[0], np.linalg.norm(np.diff(q, axis=0), axis=1).cumsum()]); m = max(5, int(round(s_[-1] / .0195))); q = np.stack([np.interp(np.linspace(0, s_[-1], m), s_, q[:, c]) for c in range(3)], 1)
        e = q[-1]; n = 4; L = .064 + .014 * R.random(); back = -.006 * np.cos(a); tail = np.array([e + [np.sign(a) * .002 * j * (abs(a) > .1), -L * j / n, back] for j in range(1, n + 1)]); path = np.vstack([q, tail])
        r = np.full(len(path), .0130); r[:2] = [.004, .0085]; r[len(q):] = [.0105, .010, .009, .004]; w.tube(path, r, 5, light=.45 + .25 * R.random(), rib=.13, sway=np.concatenate([np.zeros(len(q)), np.linspace(.25, 1, n)]))
    w.done(); jaw(h, wide=-.004, nose=.0045, noseLen=-.005, noseUp=.002, cheek=.004, long=.004, lips=.0038, lipH=1.5, mouthW=.9, smile=-.002, eyeH=.85, tilt=.002)

def h14(h):
    """CURLY TOP: loose clumps of curls falling forward and out, the sides short; the Quiff's face, longer, with a stronger nose"""
    h.ear = .048; al, v = close(h, .012, .06); scalp(h, al, v); w = Grow(h, 11); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng
    for p in w.roots((v > .6) & (h.P[:, 1] > h.eyeY + .068), .0232):
        f = sm(.05, .14, p[2]); d = p - [0, h.eyeY + .05, .037]; d /= np.linalg.norm(d); a = R.random() * 6.28; t1 = np.cross(d, [0, .3, 1]); t1 /= np.linalg.norm(t1) + 1e-9; t2 = np.cross(d, t1); n = 5; turn_ = R.choice([-1, 1]) * 4.6; r = .0088 + .002 * R.random()
        path = [p - d * .006] + [p + d * (.004 + .034 * k / n * (1 - .12 * k / n)) + (t1 * np.cos(a + turn_ * k / n) + t2 * np.sin(a + turn_ * k / n)) * .0125 * min(1, k / 2) + np.array([0, -.004, .012 * f]) * (k / n) ** 2 for k in range(1, n)]
        w.tube(path, r * np.array([.85, 1.2, 1.25, 1.1, .5]), 4, light=.35 + .5 * R.random(), rib=.05, sway=np.linspace(0, .35, 5))
    w.done(); jaw(h, wide=-.002, noseLen=.0006, cheek=.0025, chin=.006, brow=.002, nose=.0012)

def h15(h):
    """LONG HAIR: swept back off the face, to the collar; the Crop's face, clean, a leaner jaw"""
    h.ear = .06; al, v = close(h, -.012, .02, True, beard=True); scalp(h, al, v); w = Grow(h, 13); v = np.concatenate([v, np.ones(plug(h, al, w))]); R = w.rng
    rt = np.vstack([w.roots((v > .5) & (h.P[:, 1] > h.eyeY + .05) & (h.P[:, 2] > .08), .024), w.roots((v > .55) & (h.P[:, 1] > h.eyeY + .012) & (h.P[:, 2] < .075), .049)])
    for p in rt:
        f = sm(.04, .13, p[2]); side = np.sign(p[0]) if abs(p[0]) > .012 else R.choice([-1, 1]); top = sm(.05, .13, p[1] - h.eyeY); r = .0165 + .003 * R.random()
        path = w.comb(p, np.array([side * .16, .05, -1.]) + R.normal(size=3) * .05, .085 + .13 * top + .06 * f + .02 * R.random(), h.eyeY - .125 - .02 * R.random(), lift=.004 + .012 * top + .006 * R.random())
        if ((path[1:, 2] > .085) & (path[1:, 1] < h.eyeY + .04)).any(): continue   # (never over his face)
        n = len(path); w.tube(path, r * np.concatenate([[.5], np.full(n - 4, 1.1), [1., .8, .25]]), 5, flat=.42, light=.35 + .5 * R.random(), sway=sm(h.eyeY + .02, h.eyeY - .13, path[:, 1]))
    w.done(); jaw(h, wide=-.0035, cheek=.002, noseLen=.002)

PIECES = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pieces.npz'))   # (hair_pieces.mjs; 'skull' is the h3 head they were modelled on)
def radius(surf, c0, V, soft=.004):
    """how far his skin is from the middle of his head, looking along each direction (a smooth answer)"""
    d = surf - c0; r = np.linalg.norm(d, axis=1); d = d / r[:, None]; out = np.empty(len(V))
    for a in range(0, len(V), 800): k = np.exp((np.clip(V[a:a + 800] @ d.T, -1, 1) - 1) / soft); s = k.sum(1); out[a:a + 800] = np.where(s > 1e-9, (k @ r) / np.maximum(s, 1e-12), .1)
    return out

def graft(h, al, v, name, sink=.0035, k=1., light=(.25, .95), edge=.012, seed=31, keep=None, cut=None):
    """A HAIRSTYLE WE ALREADY OWN SUNK INTO HIS HEAD: bent from the skull it was modelled on to his, let into the scalp so that no edge of it
    stands off, joined to his mesh, and the skin round it painted from hair to skin over about a centimetre (his real hairline)."""
    w = Grow(h, seed); w.v = np.concatenate([v, np.ones(plug(h, al, w))]); P, I, S = PIECES[name + '_P'].astype(float), PIECES[name + '_I'].astype(int), PIECES[name + '_S'] / 255.
    a3 = np.array([0, 1.6776 + .045, .037]); a = np.array([0, h.eyeY + .045, .037]); old = PIECES['skull'].astype(float)
    d = P - a3; r = np.linalg.norm(d, axis=1); V = d / r[:, None]; U = V.copy(); U[:, 1] = np.maximum(U[:, 1], -.35); U /= np.linalg.norm(U, axis=1)[:, None]
    r3, rh = radius(old, a3, U), radius(w.surf, a, U); up = r - r3; Q = a + V * (rh + up * k - sink * sm(.012, .004, up) - .0012)[:, None]
    if cut is not None: Q = cut(Q)
    if keep is not None: ok = keep(Q); I = I[ok[I].all(1)]
    used = np.unique(I); m = np.zeros(len(Q), int); m[used] = np.arange(len(used)); Q, up, S, I = Q[used], up[used], S[used], m[I]
    n = noise(Q, .007, seed); lo, hi = np.percentile(up, [5, 95]); L = light[0] + (light[1] - light[0]) * (.55 * ((up - lo) / (hi - lo + 1e-6)).clip(0, 1) + .45 * n)
    w.add(Q, w.uv(S, L), I); w.done()
    # the hairline: every bit of skin near the foot of the piece shades into it, unevenly
    foot = Q[up < .009]; t = np.argwhere(h.on & (h.pos[..., 1] > h.eyeY - .10)); p = h.pos[t[:, 0], t[:, 1]]; D = np.full(len(p), 9.)
    for b in range(0, len(p), 4000): D[b:b + 4000] = np.sqrt(((p[b:b + 4000, None] - foot[None]) ** 2).sum(2).min(1)) if len(foot) else 9.
    q = sm(edge, .003, D + .006 * (noise(p, .004, 3) - .5)); face = (p[:, 1] < h.lm['browY'] + .016) & (p[:, 2] > .085); q[face] = 0
    i = (t[:, 0], t[:, 1]); al2 = np.maximum(h.mask[..., 2][i], q); h.mask[..., 2][i] = al2; h.mask[..., 1][i] = np.where(q > .01, 1 - al2, h.mask[..., 1][i])
    return w

def _try(name, fl=(.0, .04), grown=True, **kw):
    def f(h): h.ear = .05; al, v = close(h, *fl, grown); scalp(h, al, v, rough=0); graft(h, al, v, name, **kw)
    return f

LOOKS = {'t_' + n: _try(n) for n in 'afro highTop twists locsLong locsBun locsShort braids slickBack manBun mullet receding thinning crew curlyTop ponytail'.split()}
LOOKS |= dict(m2=m2, h10=h10, h11=h11, h12=h12, h13=h13, h14=h14, h15=h15)
BASE = dict(m2='m2', h10='h4', h11='h1', h12='h6', h13='h2', h14='h2', h15='h6')
LM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'landmarks.json')))
# (matchBody.ts STAND of each first head: how tall he stands, his head joint, from there to the crown)
BASE |= {k: 'h6' for k in LOOKS if k[0] == 't'}
STAND = dict(h1=(1.9329, 1.6424, .2385, 1.83), h4=(1.9024, 1.6391, .2192, None), h2=(1.9094, 1.6338, .221, None), h5=(1.9199, 1.6531, .2171, None), h6=(1.901, 1.6467, .2062, None))
# (and what the real clip showed the sum above to be out by, standing: tests/star/matchBody.mts holds it to 4 mm)
MEASURED = dict(h10=-.0046, h11=.0037, h12=.0045, h14=-.0028, h15=.0069)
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
    look, d, out = sys.argv[1:4]; h = Head(d, LM[BASE[look]]); LOOKS[look](h); h.save(out)
    if hasattr(h, 'newlm'): table(look, h)
