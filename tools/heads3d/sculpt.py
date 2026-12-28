#!/usr/bin/env python3
"""NEW LOOKS SCULPTED LIKE THE FIRST SIX (RUL-3D-026, Dec 2026). numpy + PIL only.

What makes the Curls head good: its hair is real chunky geometry over a softly painted fade. Each look here starts from one of
the first heads (tools/hair3d/dump_head.mjs) and gets the same: facets in the hair itself, and under it a clean skin picture with
a SOFT hair mask, recovered from the artist's own paint (how dark a spot is between skin and hair), so hair fades into skin in any
colour, grey too. The file says `softHair` and the shader (toon/shader.ts uSoftHair) mixes hair over skin by that mask.

  python3 tools/heads3d/sculpt.py LOOK DUMPDIR OUTDIR      then write_head.mjs
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raster import *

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
        s.eyeY = (landmarks['eyes'][0][1] + landmarks['eyes'][1][1]) / 2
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
    def save(s, out, **ex):
        os.makedirs(out, exist_ok=True)
        # the empty parts of the picture take the colour of what is beside them: seen small, a dark gap bled into the skin (his nape)
        used = texmap(s.D, s.S, ymin=-9)[2] >= 0; s.col[~used] = fill(s.col, used)[~used]; s.mask[~used] = fill(s.mask, used)[~used]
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
    brows = (y > lm['browY'] - .022) & (y < lm['browY'] + .02) & (ax < .088) & (z > nz - .12)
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
    m = h.mask; c = (m[..., 0] > .25) | ((m[..., 1] + m[..., 2] < .45) & (np.nan_to_num(h.pos[..., 1]) < h.ex['face']['chinY'] + np.where(np.nan_to_num(h.pos[..., 2]) < .03, .02, -.014))); return h.smooth(c.astype(float), .003) > .12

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

LOOKS = dict(m2=m2)
LM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'landmarks.json')))
if __name__ == '__main__':
    look, d, out = sys.argv[1:4]; h = Head(d, LM[look]); LOOKS[look](h); h.save(out)
