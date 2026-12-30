#!/usr/bin/env python3
"""NEW WOMEN (RUL-3D-034, Dec 2026). Uses sculpt.py's tools, changes nothing in them.

One woman = a FACE we already own (one of the first men's heads, or one of the three women's), made a face of her own (`face`), her
hair modelled on her own scalp from a hairline painted in the skin (`Hair`), all in the size those tools were written for; then the
finished head is set on the woman's body she wears (`onto`), which is not touched below the neck, and everything is laid out again in
one small picture (`repack`: the head at full size, the clothes small, they are always under modelled clothes).

  python3 tools/heads3d/women.py LOOK DUMPS OUT      DUMPS/toon-p1 … toon-w2 (dump_head.mjs); then pack_woman.mjs.  women.sh does it all
"""
from PIL import ImageDraw, ImageFilter
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *

HERE = os.path.dirname(os.path.abspath(__file__))
def women_landmarks():
    t = open(HERE + '/../../lib/star/people/womenLandmarks.ts').read(); return {k: json.loads(v) for k, v in re.findall(r'"toon-(w[123])": (\{.*\}),\n', t)}
WLM = women_landmarks()
# where each face comes from: its dump, how far back its ear is
FACES = dict(h1=('toon-p1', .05), h2=('toon-p2', .048), h4=('toon-p4', .05), h5=('toon-p5', .046), h6=('toon-p6', .06), w1=('toon-w1', .045), w2=('toon-w2', .05), w3=('toon-w3', .045))
EYE = 1.6422; CHIN = .1375     # the size the tools were written for (the Curls head: its eye height, eye to chin)

def head(face, dumps):
    """a face at the men's size, whoever's it is"""
    dump, ear = FACES[face]; lm = json.loads(json.dumps(WLM[face] if face in WLM else LM[face])); d = f'{dumps}/{dump}'; D = load(d)
    ey = (lm['eyes'][0][1] + lm['eyes'][1][1]) / 2; k = CHIN / (ey - lm['chinY']) if face in WLM else 1.; o = np.array([0, EYE - ey * k, (.152 - lm['eyeZ'] * k)]) if face in WLM else np.zeros(3)
    if face in WLM:
        D['P'] = D['P'] * k + o
        for q in ('eyes', 'iris'): lm[q] = [[e[0] * k, e[1] * k + o[1], *[v * k for v in e[2:]]] for e in lm[q]]
        lm['eyeZ'] = lm['eyeZ'] * k + o[2]; lm['browY'] = lm['browY'] * k + o[1]; lm['chinY'] = lm['chinY'] * k + o[1]
        lm['nose'] = [lm['nose'][0] * k, lm['nose'][1] * k + o[1], lm['nose'][2] * k + o[2]]; m = lm['mouth']; lm['mouth'] = [m[0] * k, m[1] * k + o[1], m[2] * k, m[3] * k + o[2]]
        x = D['meta']['extras']
        for q in ('chinY', 'eyeY', 'browY'): x['face'][q] = x['face'][q] * k + o[1]
        x['face']['frontZ'] = x['face']['frontZ'] * k + o[2]
        for q in ('hemY', 'sockY', 'bootY', 'collarY', 'shortsLoY'): x['kit'][q] = x['kit'][q] * k + o[1]
        for q, v in x['joints'].items(): x['joints'][q] = (np.array(v) * k + o).tolist()
    # (Head() reads a folder: hand it these instead)
    import sculpt; was = sculpt.load; sculpt.load = lambda _: D
    try: h = Head(d, lm)
    finally: sculpt.load = was
    h.ear = ear; h.face0 = face; h.c0 = np.array([0, h.eyeY + .045, .037]); return h

def radius(surf, c0, V, soft=.0035):
    """how far her skin is from the middle of her head, looking along each direction (a smooth answer)"""
    d = surf - c0; r = np.linalg.norm(d, axis=1); d = d / r[:, None]; out = np.empty(len(V))
    for a in range(0, len(V), 600): k = np.exp((np.clip(V[a:a + 600] @ d.T, -1, 1) - 1) / soft); s = k.sum(1); out[a:a + 600] = np.where(s > 1e-12, (k @ r) / np.maximum(s, 1e-15), .1)
    return out

# ── her hairline ──
def line(h, z, high=0., nape=0.):
    """how high the edge of her hair is, at each distance back: over the forehead, down in front of the ear, over it, down to the nape"""
    e = h.ear; return h.eyeY + np.interp(z, [e - .085, e - .060, e - .046, e + .004, e + .010, e + .022, .090, .112, .135, .16], [-.105 + nape, -.085 + nape, .012, .036, .006, .014, .050 + high * .6, .068 + high, .080 + high, .083 + high])
def inside(h, p, off=0., swept=0, **k):
    """above her hairline: over 0 (in metres, near enough). In front of the ear it never comes lower than just over the brow"""
    # (swept: one long curve, high over the forehead and down through the temple to the front of her ear; hair combed back shows all of it)
    # (off: how far behind the line the modelled hair starts, over the forehead. At the temple it comes over the line: the game clears paint that near a brow)
    if swept: z = p[..., 2]; e = h.ear; off = off - 2.6 * off * sm(.136, .118, z) * sm(e - .01, e + .01, z); return p[..., 1] - np.where(z < e + .006, line(h, z, **k) - .009 * sm(e - .050, e - .040, z), h.eyeY + k.get("high", 0) * sm(.07, .12, z) + np.interp(z, [e + .006, e + .018, .082, .100, .120, .135, .145, .153], [-.012, .004, .020, .038, .054, .066, .080, .095])) - off
    return np.minimum(_in(h, p, **k), p[..., 1] - (h.lm['browY'] + .017) + 3 * np.maximum(0, h.ear + .030 - p[..., 2])) - off
def _in(h, p, **k): return p[..., 1] - line(h, p[..., 2], **k) + sm(.075, .10, p[..., 2]) * (.020 * np.clip(np.abs(p[..., 0]) / .062, 0, 1.2) ** 2.4 - .008)

def bare(h, high=0., nape=0., full=1., burn=1, swept=0):
    h.burn = burn; h.lkw = dict(high=high, nape=nape, swept=swept); _bare(h, high, nape, full, swept)
def _bare(h, high, nape, full, swept=0):
    """the old haircut off: its paint cleaned to skin, its shape pressed to the skull; then her own hairline painted, soft and uneven, on the skin"""
    a, keep, brows = matte(h); on = h.on; p = np.nan_to_num(h.pos); x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x)
    # (a fringe over the forehead is hair too)
    fore = on & (y > h.lm['browY'] + .017) & (h.mask[..., 2] > .25); a[fore] = np.maximum(a[fore], 1); keep = keep & ~fore
    if swept: keep = keep & (y < h.lm['browY'] + .014) & (inside(h, p, high=high, nape=nape, swept=1) < -.004); brows = brows & keep   # (hair at her temple is not a brow)
    skin = clean(h, a, keep); L = (skin @ LUM) / h.ls
    up = on & ~keep & (y > h.eyeY - .02); skin = np.where((up & ((L < .72) | (L > 1.2)))[..., None], h.skin * .97, skin)
    fh = on & ~keep & (y > h.lm['browY'] + .016) & (z > .05); sf = np.stack([h.smooth(np.where(fh, skin[..., c], h.skin[c]), .006) for c in range(3)], -1); k_ = sm(h.lm['browY'] + .016, h.lm['browY'] + .026, y)[..., None] * fh[..., None]; skin = skin * (1 - k_) + k_ * (h.skin * .55 + .45 * np.clip(sf, h.skin * .85, h.skin * 1.12))
    sd = on & (y > h.lm['browY'] - .012) & (z > .0) & (z < .115) & (ax > .040) & (L < .8) & (ax < .085) & ~h.fleshy() & (y > h.lm['browY'] + .004 + 0 * y); skin = np.where(sd[..., None], h.skin * .97, skin)
    side = on & (ax > .048) & (z > h.ear + .008) & (z < .082) & (y > h.eyeY - .045) & (y < h.lm['browY'] + .02) & (L < .93) & ~h.fleshy(); wd = h.smooth(side.astype(float), .003)[..., None] * on[..., None]; skin = skin * (1 - np.minimum(1, wd * 1.6)) + h.skin * .98 * np.minimum(1, wd * 1.6)
    low = on & ~keep & (y <= h.eyeY - .02) & (y > h.ex['kit']['collarY'] + .004) & ~cloth(h) & (L < .62); skin = np.where(low[..., None], h.skin * .9, skin)
    va = h.at(np.where(on, a, 0)); ids = weld(h.P); q = np.zeros(ids.max() + 1); np.maximum.at(q, ids, va); va = q[ids]
    c, d, r = skull(h); pr = np.maximum(va, sm(h.eyeY + .085, h.eyeY + .105, h.P[:, 1])) * sm(h.lm['browY'] + .012, h.lm['browY'] + .035, h.P[:, 1]) * (h.P[:, 1] > h.eyeY - .0)
    pr = np.maximum(pr, sm(h.lm['browY'] + .016, h.lm['browY'] + .032, h.P[:, 1]) * sm(.02, .05, h.P[:, 2])); pr = np.maximum(pr, (h.P[:, 1] > h.eyeY + .02) * sm(1.0, 1.03, r) * sm(h.ear - .0, h.ear - .02, h.P[:, 2]) * sm(.5, 1, va)); ed_ = np.hypot((h.P[:, 2] - (h.ear - .022)) / .034, (h.P[:, 1] - (h.eyeY - .013)) / .046); pr = pr * np.maximum(sm(1.0, 1.22, ed_), sm(.076, .068, np.abs(h.P[:, 0]))); by = h.lm['browY']; fr = h.P[:, 2] > .05; bd = fr & (np.abs(h.P[:, 1] - by - .001) < .006) & (va < .5) & (np.abs(h.P[:, 0]) < .075) & (r > .9) & (r < 1.12)
    gx = np.exp(-((h.P[:, 0][:, None] - h.P[bd, 0][None]) / .010) ** 2) + 1e-6; rb = (gx * np.minimum(r[bd], np.percentile(r[bd], 85))).sum(1) / gx.sum(1); t = sm(by + .006, by + .050, h.P[:, 1]); fz = sm(by + .004, by + .010, h.P[:, 1]) * sm(.04, .065, h.P[:, 2]); want = rb * (1 - t) + t
    R1 = np.where(r > 1, 1 + pr * (1 / r - 1), 1) * r; R1 = R1 * (1 - fz) + want * fz; h.P = c + d * (R1 / r)[:, None]
    # a bun or long hair at the nape: in to the neck
    P0 = h.P.copy(); low = sm(h.eyeY + .030, h.eyeY + .0, P0[:, 1]) * sm(h.ear - .01, h.ear - .03, P0[:, 2]); low = low * (1 - sm(.070, .080, np.abs(P0[:, 0])) * sm(1.35, 1.1, np.hypot((P0[:, 2] - (h.ear - .022)) / .036, (P0[:, 1] - (h.eyeY - .013)) / .050)));   # (not her ears)
    ax_ = np.array([0, h.ear + .005]); q = P0[:, [0, 2]] - ax_; rr = np.hypot(*q.T); cap = np.interp(P0[:, 1] - h.eyeY, [-.14, -.09, -.055, -.015, .02], [.060, .064, .076, .096, .110]); f_ = 1 + low * (np.minimum(1, cap / np.maximum(rr, 1e-6)) - 1); h.P[:, 0] = q[:, 0] * f_; h.P[:, 2] = ax_[1] + q[:, 1] * f_
    F = inside(h, p, high=high, nape=nape, swept=swept); n1, n2 = noise(p, .0035, 1), noise(p * [1, .22, 1], .0013, 2)
    al = sm(-.008, .008, F + .006 * (n1 - .5) + .018 * (n2 - .5)) * on * full; al[keep] = 0
    if not swept: al[(z > h.ear + .03) & (y < h.lm['browY'] + .02)] = 0
    if not h.burn: al = al * np.maximum(sm(h.eyeY + .040, h.eyeY + .056, y), sm(h.ear + .002, h.ear - .012, z))   # (nothing painted in front of her ears: strands fall there)
    L_ = (h.col @ LUM) / h.ls; m = h.mask.copy(); hd = on & ~keep & ~cloth(h) & (y > h.ex['kit']['collarY'] + .002); m[..., 2] = np.where(hd, al, m[..., 2]); m[..., 1] = np.where(hd, 1 - al, m[..., 1]); m[..., 0] = np.where(hd, 0, m[..., 0])
    ear = on & (np.hypot((z - (h.ear - .022)) / .0285, (y - (h.eyeY - .013)) / .0395) < 1) & (ax > .066) | on & (np.hypot((z - (h.ear - .022)) / .037, (y - (h.eyeY - .013)) / (.040 if swept else .050)) < 1) & (ax > .079); m[..., 2] = np.where(ear, 0, m[..., 2]); m[..., 1] = np.where(ear, 1, m[..., 1])
    low_ = on & (z < h.ear - .01) & (F < -.007) & ~cloth(h) & ((m[..., 2] > .02) | (L_ < .75)); m[low_] = [0, 1, 0]; skin = np.where(low_[..., None], h.skin * .95, skin); al[low_] = 0
    lp = h.lipmask() & (m[..., 2] < .5); m[..., 1] = np.where(lp, .80, m[..., 1]); fl = h.fleshy() & (m[..., 2] < .5); m[..., 1] = np.where(fl, 1 - m[..., 2], m[..., 1]); h.mask = m
    L = (h.col @ LUM) / h.ls; red = (h.col[..., 0] + 1e-4) / (h.col[..., 1] + 1e-4) > 1.25 * h.skin[0] / h.skin[1]; odd = fl & (red | (L < .5) & ~((ax < .034) & (z > .1)))
    h.col = np.where((on & ~keep)[..., None], skin * (1 - (h.roots + .45 * (n2[..., None] - .5)) * al[..., None]), h.col); h.col = np.where(odd[..., None], h.skin * np.clip(L, .7, 1.1)[..., None], h.col); h.al = al; h.brows = brows
    # the ring of shade where her old collar met her neck, all round the back of it
    nk = on & (y < h.lm['chinY'] + .030) & (z < h.ear + .02) & (al < .12) & (y > h.ex['kit']['collarY'] - .03) | on & (y < h.lm['chinY'] - .004) & (y > h.ex['kit']['collarY'] - .02) & (h.mask[..., 1] < .8) & (al < .12); h.col[nk] = h.skin * .97; h.mask[nk] = [0, 1, 0]
def flat_ears(h, k):
    """ears under the hair lie close"""
    a = np.abs(h.P[:, 0]); w = np.exp(-(((h.P[:, 2] - (h.ear - .022)) / .036) ** 4 + ((h.P[:, 1] - (h.eyeY - .013)) / .055) ** 4)); h.P[:, 0] = np.sign(h.P[:, 0]) * (a + w * (np.minimum(a, k) - a))

def soften(h, k):
    """even skin from the cheekbones down: what is left of a beard's shade goes, a little of the painting stays"""
    p = np.nan_to_num(h.pos); x, y, z = p[..., 0], p[..., 1], p[..., 2]; on = h.on & ~cloth(h) & (h.mask[..., 2] < .3); L = (h.col @ LUM) / h.ls; ok = on & (L > .5); Ls = np.maximum(h.smooth(np.where(ok, L, 1.), .010), .3); mx, my, mw, mz = h.lm['mouth']
    # no light lines round the brows or in the ear: nowhere on the skin much lighter than the skin round it
    eye_ = np.zeros(on.shape, bool)
    for e in h.lm['eyes']: eye_ |= np.hypot((x - e[0]) / (e[2] * 1.4), (y - e[1]) / (e[3] * 2.1)) < 1
    hot = on & ~eye_ & (h.mask[..., 1] > .5) & (y > h.ex['kit']['collarY']) & (L > Ls * 1.04); h.col = np.where(hot[..., None], h.col * (np.minimum(1, Ls * 1.04 / np.maximum(L, 1e-4)))[..., None], h.col); L = np.where(hot, Ls * 1.04, L)
    lips = np.hypot((x - mx) / (mw + .006), (y - my) / .015) < 1; nose = (np.abs(x - h.lm['nose'][0]) < .024) & (np.abs(y - h.lm['nose'][1]) < .012) & (z > h.lm['nose'][2] - .035); w = k * sm(h.eyeY - .022, h.eyeY - .034, y) * (y > h.ex['kit']['collarY']) * on * ~lips * ~nose
    w = np.minimum(w, h.smooth(w, .0035)); t = h.skin * (1 + .5 * np.clip(L / Ls - 1, -.10, .10))[..., None] * (1 - .05 * sm(h.lm['chinY'] + .01, h.lm['chinY'] - .02, y))[..., None]; h.col = h.col * (1 - w[..., None]) + w[..., None] * t; h.mask[..., 1] = np.where(w > .3, 1, h.mask[..., 1]); h.mask[..., 2] = np.where(w > .3, 0, h.mask[..., 2])
# ── her face ──
def paint(h, brow=(.0026, .006, .0), browX=(.017, .073), lash=.0011, wing=.35, lip=(1.0, .78, .80), lipK=.5, shadow=0., blush=.10, freckles=0.):
    """brows redrawn (thickness, arch, how high), the lash line, colour in the lips and cheeks. At the places of h.newlm, after `shape`"""
    lm = h.newlm if hasattr(h, 'newlm') else h.lm; p = pos_now(h); on = h.on; x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); front = z > lm['nose'][2] - .115
    old = h.brows & front & (y > lm['browY'] - .02); stray = on & (h.mask[..., 2] > .05) & (inside(h, p, **h.lkw) < -.006) & (z > .02) & (y > lm['browY'] - .03); wide = (h.smooth(old.astype(float), .003) > .12) | (h.smooth(stray.astype(float), .003) > .10); wide &= y > h.eyeY + .012
    if h.lkw.get('swept'): wide &= ~(h.al > .2)   # (her temple hair is not an old brow)
    known = on & ~wide & (h.mask[..., 1] > .6) & (h.mask[..., 2] < .1) & front & (y > h.eyeY - .06); f = fill(h.col, known); h.col = np.where((wide & on & front)[..., None], f, h.col)
    m = h.mask; m[..., 2] = np.where(wide & front, 0, m[..., 2]); m[..., 1] = np.where(wide & front, 1, m[..., 1])
    th, arch, hi = brow; x0, x1 = browX; t = (ax - x0) / (x1 - x0); yc = lm['browY'] + hi + arch * (np.sin(np.clip(t, 0, 1) ** .85 * np.pi * .82) - .45) - .003 * np.clip(t, 0, 1); w = th * np.interp(t, [-.06, 0.02, .3, .65, 1, 1.03], [0, .8, 1, .85, .22, 0])
    n = noise(p * [1, .5, 1], .0016, 8); b = sm(.0014, -.0012, np.abs(y - yc) - w + .0008 * (n - .5)) * (t > -.06) * (t < 1.04) * front * on; b *= .75 + .25 * sm(-.02, .22, t)
    m[..., 2] = np.maximum(m[..., 2] * ~((b > 0) & (y < lm['browY'] + .02)), b); m[..., 1] = np.where(b > 0, 1 - b, m[..., 1]); dark = h.lh / h.ls * .9
    h.col = h.col * (1 - b[..., None]) + b[..., None] * h.skin * max(dark, .05)
    for e in lm['eyes']:
        s = np.sign(e[0]); u = (x - e[0]) * s / e[2]; v = (y - e[1]) / e[3]; top = np.sqrt(np.clip(1 - np.clip(u, -1, 1) ** 2, 0, 1)); d = (v - top * 1.02) * e[3]
        L = sm(lash * 1.5, lash * .5, np.abs(d - lash * .3)) * sm(-1.05, -.7, u) * sm(1.12, 1.0, u); q = (u - 1) * e[2]; W = sm(lash * 1.3, lash * .4, np.abs(y - e[1] - .5 * np.maximum(q, 0) - .001)) * (u > .93) * sm(e[2] * wing, 0, q)
        k = np.maximum(L, W * .9) * on * front; h.col = h.col * (1 - k[..., None] * .9) + k[..., None] * .9 * np.array([.028, .016, .011]); m *= 1 - k[..., None]
        if shadow: k = shadow * sm(0, .15, v - top) * sm(2.4, 1.1, v) * sm(1.35, .9, np.abs(u)) * on * front * (m[..., 1]); h.col = h.col * (1 - .35 * k[..., None])
    mx, my, mw, mz = lm['mouth']; k = sm(1.12, .88, np.hypot((x - mx) / (mw + .001), (y - my) / np.where(y > my, .0060 * h.lipUp, .0100 * h.lipUp))) * (z > mz - .045) * on; k *= (h.col @ LUM) / h.ls > .16
    tint = h.skin * np.array(lip); Lc = ((h.col @ LUM) / h.ls)[..., None]; h.col = h.col * (1 - lipK * k[..., None]) + lipK * k[..., None] * tint * np.clip(Lc * 1.12, .35, 1.1); m[..., 1] = np.where(k > .3, .93, m[..., 1])
    ck = blush * np.exp(-((ax - .056) / .019) ** 2 - ((y - (lm['nose'][1] + .010)) / .014) ** 2) * on * front; h.col = h.col * (1 - ck[..., None] * np.array([0, .55, .45]))
    if freckles: n = noise(p, .0019, 14); k = freckles * sm(.80, .88, n) * np.exp(-((ax - .03) / .035) ** 2 - ((y - (lm['nose'][1] + .014)) / .012) ** 2) * on * front; h.col = h.col * (1 - .3 * k[..., None])
    h.mask = m

def pos_now(h):
    """each texel's place on the head as it is now shaped"""
    D = dict(h.D); D['P'], D['N'], D['UV'], D['I'] = h.P[:h.nskin], h.N[:h.nskin], h.UV[:h.nskin], h.I0; p, _, _ = texmap(D, h.S); return np.nan_to_num(p)

def shape(h, slim=0., tilt=0., eyeDown=0., bridge=0., forehead=0., cheekFat=0., neck=0., earOut=0., noseDown=0., jawUp=0., **k):
    """HER OWN FACE: sculpt.py's `jaw`, and: slim the whole lower face to the chin, the eyes' outer corners up, the bridge of the nose, a rounder forehead, fuller cheeks, the ears"""
    jaw(h, **k); a = h.newlm; L = h.lm; h.lm = a; ey = h.eyeY
    def f(P, lm):
        P = P.copy(); x0, y0, z0 = P[:, 0].copy(), P[:, 1].copy(), P[:, 2].copy(); s = np.sign(x0); ax = np.abs(x0); front = sm(.03, .09, z0)
        P[:, 0] *= 1 - slim * sm(ey - .03, a['chinY'] + .01, y0) * sm(-.03, .03, z0)
        for e in a['eyes']:
            w = np.exp(-(((x0 - e[0]) / (e[2] * 1.7)) ** 4 + ((y0 - e[1]) / (e[3] * 2.4)) ** 4)) * front; P[:, 1] += w * (tilt * (x0 - e[0]) * np.sign(e[0]) / e[2] - eyeDown)
        P[:, 2] += bridge * g(P, [0, ey - .002, a['eyeZ'] + .012], [.011, .018, .03]) + forehead * g(P, [0, ey + .062, .15], [.05, .022, .04])
        P[:, 0] += s * cheekFat * g(P, [.055, a['mouth'][1] + .012, .105], [.03, .02, .04]); P[:, 1] -= noseDown * g(P, [0, a['nose'][1], a['nose'][2]], [.012, .012, .015]); P[:, 1] += jawUp * g(P, [.055, a['chinY'] + .012, .06], [.03, .016, .04])
        er = np.exp(-(((z0 - (h.ear - .022)) / .034) ** 4 + ((y0 - (ey - .013)) / .05) ** 4)) * sm(.078, .092, ax); P[:, 0] += s * er * earOut * (ax - .08) / .02; return P
    facey(h, f); h.lm = L; h.lipUp = k.get('lipH', 1.)
    for q in ('eyes', 'iris'):
        for i, e in enumerate(h.newlm[q]): e[2:] = a[q][i][2:]

# ── her hair ──
class Hair:
    """Grown on her own scalp. `sheet`: a surface from a parting (or the place it is tied) out to her hairline, or on past it and down.
    Every point is stored with how loose it is (0 on the head, 1 a free end) and how it grows (0 out and round, 1 down)."""
    def __init__(s, h, seed=1, high=0., nape=0., swept=0):
        s.h = h; s.R = np.random.default_rng(seed); s.kw = h.kw = dict(high=high, nape=nape, swept=swept); s.P, s.uv, s.I, s.sw, s.n = [], [], [], [], 0; hd = (h.P[:, 1] > h.eyeY - .13) & ~((np.abs(h.P[:, 0]) > .073) & (np.hypot((h.P[:, 2] - (h.ear - .022)) / .038, (h.P[:, 1] - (h.eyeY - .013)) / .05) < 1)); s.surf, s.sn = h.P[hd], h.N[hd]; s.c0 = h.c0; s.pics = {}
        s.hit, s.hn = np.vstack([s.surf, h.bodyP]), np.vstack([s.sn, h.bodyN])   # (what hair may not go into: her head and neck, and her shoulders in their clothes)
    def clear(s, p, gap):
        for _ in range(4):
            e = ((s.hit - p) ** 2).sum(1); near = np.argpartition(e, 10)[:10]; g = np.exp(-(e[near] - e[near].min()) / .012 ** 2); g /= g.sum(); at_ = g @ s.hit[near]; hn = g @ s.hn[near]; hn /= np.linalg.norm(hn) + 1e-9; a = (p - at_) @ hn
            if a >= gap or a < -.06: break
            p = p + hn * (gap - a)
        return p
    def r(s, V): return radius(s.surf, s.c0, V)
    def on(s, V, up=0.): V = V / np.linalg.norm(V, axis=-1, keepdims=True); return s.c0 + V * (s.r(V.reshape(-1, 3)).reshape(V.shape[:-1]) + up)[..., None]
    def add(s, P, uv, I, loose, down, pic, nd=None):
        """nd: (a facing for each point, how much it counts): the rim takes the scalp's light, so no line shows where it ends"""
        P = np.asarray(P, float); s.nd = getattr(s, 'nd', []); s.nd.append(np.zeros((len(P), 4)) if nd is None else np.column_stack([nd[0], np.broadcast_to(nd[1], len(P))])); s.P.append(P); s.uv.append((pic, np.asarray(uv, float))); s.I.append(np.asarray(I) + s.n); s.sw.append(np.stack([np.broadcast_to(loose, len(P)), np.broadcast_to(down, len(P))], 1)); s.n += len(P); s.pics[pic] = 1
    @staticmethod
    def grid(m, n, wrap=True):
        F = []
        for j in range(m if wrap else m - 1):
            k = (j + 1) % m
            for i in range(n - 1): a, b, c, d = j * n + i, j * n + i + 1, k * n + i, k * n + i + 1; F += [(a, b, c), (c, b, d)]
        return np.array(F)
    def part(s, x, z0, z1):
        """the scalp from front to back along a parting: a function 0 (front) .. 1 (crown) of place, as directions"""
        h = s.h; zz = np.linspace(.16, .06, 60); v = np.stack([np.full(60, x), .06 + (.16 - zz) * 1.1, zz], 1); q = s.on(v); k = np.where(inside(h, q, **s.kw) > .001)[0][0]; v0 = v[k] / np.linalg.norm(v[k])
        def f(t):
            t = np.asarray(t, float); w = sm(0, .16, t)[..., None]; return norm_(v0 * (1 - w) + g_(t) * w)
        def g_(t): z = z0 + (z1 - z0) * np.asarray(t, float); y = .115 - .02 * np.abs(z) / .1; v = np.stack([np.broadcast_to(x, z.shape), y, z], -1); return v / np.linalg.norm(v, axis=-1, keepdims=True)
        return f
    def sheet(s, start, m=88, n=13, thick=.012, lift=None, hem=None, groove=.0016, clumps=17, wave=None, pic='strand', skirt=None, open=None, wide=0., tuck=.0035, turnIn=0., behind=0., grow=0., fade=None, roll=2.2, rough=0., knob=0., comb=0., edge=.018, loose0=.0, flat_top=0., rep=None, inner=6, puff=None, even=False):
        """start(a) the direction each lock starts from, a its bearing (0 forward, ±pi the back). hem(a) how far below her eyes it ends, or nan: at her hairline"""
        h = s.h; A = (np.arange(m) + .5) / m * 2 * np.pi - np.pi; e = h.eyeY; hemv = np.full(m, np.nan) if hem is None else hem(A); P = np.zeros((m, n + inner, 3)); ND = np.zeros((m, n + inner, 4)); Lo = np.zeros((m, n + inner)); V = np.zeros((m, n + inner)); R = s.R
        ph = R.random(6) * 6.28; cl = clumps; ga = np.ones(m); ga = (np.abs(np.sin(A * cl / 2 + .9 * np.sin(A * 3 + ph[0]) + .5 * np.sin(A * 7 + ph[1]))) ** .7)   # 0 in a groove, 1 on a lock
        hemm = hem is not None; so = start(A); so = so / np.linalg.norm(so, axis=1)[:, None]
        if open is not None: a0 = A.copy(); A = np.sign(a0) * (open + (np.pi - open) * (np.abs(a0) / np.pi) ** .85); hemv = np.full(m, np.nan) if hem is None else hem(A)
        for j, a in enumerate(A):
            # where it leaves her head: along the way from its start to this bearing, the first place past the hairline
            far = np.array([np.sin(a), -.55 - (.4 if hemm else 2.4) * sm(1.4, 2.4, abs(a)), np.cos(a)]); far /= np.linalg.norm(far); ts = np.linspace(0, 1, 60); om = np.arccos(np.clip(so[j] @ far, -1, 1)); W = (np.sin((1 - ts) * om)[:, None] * so[j] + np.sin(ts * om)[:, None] * far) / np.sin(om); Q = s.on(W); F = inside(h, Q, **s.kw)
            hang = not np.isnan(hemv[j]); ye = e + (hemv[j] if hang else 0)
            stop = np.where((F < 0) & (ts > .12))[0]; k = stop[0] if len(stop) else 59
            if hang: kk = np.where((Q[:, 1] < e + .030) & (ts > .1))[0]; k = max(k, 1) if False else (min(kk[0], 59) if len(kk) else 59); k = k if ye < Q[k, 1] else np.where(Q[:, 1] < ye)[0][0]
            Q = Q[:k + 1]; W = W[:k + 1]
            if hang:
                # past the widest of the head it falls: straight down from there, a little in or out at the ends
                top = Q[-1].copy(); o = np.array([W[-1][0], 0, W[-1][2]]); o /= np.linalg.norm(o); L = top[1] - ye; q = max(2, int(np.ceil(L / .012))); d = np.linspace(0, L, q + 1)[1:]; drop = top + np.outer(d, [0, -1., 0]) + np.outer(wide * np.sin(np.clip(d / max(L, 1e-6), 0, 1) * np.pi * .55) - turnIn * sm(.55, 1, d / max(L, 1e-6)), o); drop[:, 2] -= behind * sm(.05, .19, d) * sm(2.6, 1.6, abs(a)); cy = h.lm['chinY']; drop = np.array([s.clear(p_, .004 + (.017 * sm(cy - .015, cy - .060, p_[1]) if even else 0)) for p_ in drop]); Q = np.vstack([Q, drop]); W = np.vstack([W, np.repeat(W[-1:], len(drop), 0)])
            sl = np.concatenate([[0], np.linalg.norm(np.diff(Q, axis=0), axis=1).cumsum()]); T = np.linspace(0, 1, n) ** (.92) * sl[-1]; C = np.stack([np.interp(T, sl, Q[:, c]) for c in range(3)], 1); D = np.stack([np.interp(T, sl, W[:, c]) for c in range(3)], 1); D /= np.linalg.norm(D, axis=1)[:, None]
            fallen = np.clip((e + .030 - C[:, 1]) / .05, 0, 1) if hang else np.zeros(n); D = D * (1 - fallen[:, None]) + fallen[:, None] * np.array([D[-1][0], 0, D[-1][2]]); D /= np.linalg.norm(D, axis=1)[:, None]
            up = thick * (sm(0, .03, T) if lift is None else lift(a, T / sl[-1])); 
            if puff is not None: up = up * puff(a, T / sl[-1])
            if not hang: up = up * sm(0, edge, sl[-1] - T) - tuck * sm(edge * .6, 0, sl[-1] - T)
            if fade: up = up * (.12 + .88 * sm(e + fade[0], e + fade[1], C[:, 1]))
            dip = groove * (1 - ga[j]) * sm(.0, .25, T / sl[-1]) * (1 if hang else sm(0, edge * 1.2, sl[-1] - T)) * (1 + 1.6 * fallen); up = up - dip
            if rough: up = up + rough * (noise(C + D * up[:, None], .013, 5) - .5) * 2 * sm(0, .02, sl[-1] - T if not hang else sl[-1])
            if comb: up = up - comb * (j % 2) * sm(.02, .10, T / sl[-1]) * (1 if hang else sm(edge * .15, edge, sl[-1] - T)) * (.7 + .6 * R.random())
            if knob: gap = 2 * np.pi * np.hypot(C[:, 0], C[:, 2] - .0) / m; up = up + knob * (((j + np.arange(n)) % 2) * .9 + .7 * R.random(n) - .8) * np.clip(gap / .008, .15, 1) * (1 if hang else sm(0, edge * .8, sl[-1] - T))
            if open is not None: ed = sm(-.2, roll, min(abs(j - m // 2 + (1 if a < 0 else 0)), 9)); up = up * ed - (tuck * .4) * (1 - ed)
            if s.kw.get('swept'): up = np.maximum(up, .0040 * sm(.140, .126, C[:, 2]) * sm(h.ear - .05, h.ear - .035, C[:, 2]) * sm(h.eyeY - .01, h.eyeY + .01, C[:, 1]))   # (at her temple it lies on the skin, it does not thin out into it)
            q = C + D * up[:, None]
            if wave: q = q + wave(a, T, fallen, D)
            if hang:
                q[-1, 1] += (.007 * np.sin(a * 9 + ph[2]) + .004 * np.sin(a * 23 + ph[3])) * (1 if skirt is None else skirt) + .006 * (1 - ga[j]); lo = np.maximum(fallen * np.clip((e + .03 - C[:, 1]) / max(e + .03 - ye, .02), 0, 1), 0) ** 1.2
                it = np.linspace(1, 0, inner + 1)[1:]; st = .35 * max(0, 1) ; back = np.interp(it * (1 - st) + st, np.linspace(0, 1, n), np.arange(n)); ip = np.stack([np.interp(back, np.arange(n), (C + D * (up * .0 - .0015)[:, None])[:, c]) for c in range(3)], 1); ip[0] = q[-1] * .55 + ip[0] * .45; P[j, n:] = ip; Lo[j, n:] = np.interp(back, np.arange(n), lo); V[j, n:] = np.interp(back, np.arange(n), T / sl[-1])
            else: lo = np.zeros(n); P[j, n:] = q[-1] - D[-1] * .003; V[j, n:] = 1
            if not hang: ND[j, :n, :3] = D; ND[j, :n, 3] = .9 * sm(edge * 1.5, edge * .3, sl[-1] - T); ND[j, n:, :3] = D[-1]; ND[j, n:, 3] = 1
            P[j, :n] = q; Lo[j, :n] = lo; V[j, :n] = T / sl[-1]
        # locks that lie side by side go the same way round her shoulder: one pushed far from both its neighbours comes back between them
        if even:
            gap = np.array([open is not None and j == m // 2 - 1 for j in range(m)])
            for _ in range(24):
                av = (np.roll(P, 1, 0) + np.roll(P, -1, 0)) / 2; dv = np.linalg.norm(P - av, axis=2); k_ = sm(.006, .014, dv) * (Lo > .02); k_[gap] = 0; k_[np.roll(gap, 1)] = 0; P = P + (av - P) * (.6 * k_)[..., None]
        N = n + inner; rep = rep or max(2, m // 11); u = np.abs(((A + np.pi) / (2 * np.pi) * rep * 2) % 2 - 1); uv = np.stack([np.repeat(u[:, None], N, 1), V], -1)
        F = s.grid(m, N)
        if open is not None: jj = F // N; F = F[~((jj.min(1) == m // 2 - 1) & (jj.max(1) == m // 2))]
        X = P.reshape(-1, 3); ar = np.linalg.norm(np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]), axis=1); F = F[ar > 1e-9]
        s.add(X, uv.reshape(-1, 2), F, Lo.reshape(-1), (np.where(np.isnan(hemv)[:, None], grow * .5 * np.minimum(1, sm(1, .50, V)), 1.)).reshape(-1), pic, (ND[..., :3].reshape(-1, 3), ND[..., 3].reshape(-1))); return P, A
    def drawn(s, ties, end, x=0., m=34, n=12, thick=.009, groove=.0026, clumps=13, inner=.0, keep=.0015, grow=.2, pic='strand', fat=.7, start=None, comb=0.):
        """each lock from its place on the parting (front hairline … `end` degrees over the top), along her hairline if it must, to the tie"""
        h = s.h; ph = np.linspace(75, end, 160) if start is None else np.linspace(start, end, 160); V = np.stack([np.full(160, x), np.cos(np.radians(ph)), np.sin(np.radians(ph))], 1); F = inside(h, s.on(V), **s.kw); k0 = np.where(F > keep)[0][0]; V = V[k0:]
        for side, tie in ties:
            T_ = nz_(np.array(tie, float)); P = np.zeros((m, n, 3)); ND = np.zeros((m, n, 4)); u = np.linspace(0, 1, m); ph_ = s.R.random(3) * 6
            for j in range(m):
                v = nz_(V[int(round((len(V) - 1) * u[j] ** 1.1))]); mid = nz_(v + T_ + np.array([side * .55 * np.sin(np.pi * min(1, .25 + u[j])), .10, .0])); t = np.linspace(0, 1, 50)[:, None]; Q = nz_((1 - t) ** 2 * v + 2 * t * (1 - t) * mid * 1.15 + t * t * T_); w = Q.copy()
                for _ in range(60): bad = inside(h, s.on(w), **s.kw) < keep; bad[-8:] = 0; w[bad] = nz_(w[bad] + [0, .012, -.002]) if bad.any() else w[bad]
                w = nz_(np.stack([np.convolve(np.pad(w[:, c], 3, mode='edge'), np.ones(7) / 7, 'valid') for c in range(3)], 1)); C = s.on(w); sl = np.concatenate([[0], np.linalg.norm(np.diff(C, axis=0), axis=1).cumsum()]); q = np.linspace(0, sl[-1], n); C = np.stack([np.interp(q, sl, C[:, c]) for c in range(3)], 1); D = np.stack([np.interp(q, sl, w[:, c]) for c in range(3)], 1); D = nz_(D)
                g = np.abs(np.sin(u[j] * clumps * np.pi + .5 * np.sin(u[j] * 9 + ph_[0]))) ** .7; tt = q / sl[-1]; ed = min(sm(-.5, 4.5, j), (.45 + .55 * sm(-.5, 3, m - 1 - j)) if end > -90 else sm(-.5, 6, m - 1 - j)); up = (thick * (.25 + .75 * sm(0, .3, tt)) * (1 - (1 - fat) * sm(.7, 1, tt)) - groove * (1 - g) * sm(0, .2, tt)) * ed - .0028 * (1 - ed) * (j < m / 2 or end <= -90); up = up - comb * (j % 2) * sm(.05, .2, tt) * ed; P[j] = C + D * up[:, None]; ND[j, :, :3] = D; ND[j, :, 3] = .9 * max(0, 1 - j / 5)
            uu = np.abs((u * m / 11 * 2) % 2 - 1); G = s.grid(m, n, False); G = G if side > 0 else G[:, ::-1]; s.add(P.reshape(-1, 3), np.stack([np.repeat(uu, n), np.tile(np.linspace(0, 1, n), m)], 1), G, 0., np.repeat(np.minimum(1, np.arange(m) / 5), n) * grow * .5, pic, (ND[..., :3].reshape(-1, 3), ND[..., 3].reshape(-1)))
    def tube(s, path, rad, sides=6, pic='braid', loose=None, flat=1., rep=1., down=1., phase=None, v=None, ridge=0.):
        path = np.asarray(path, float); n = len(path); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; a = np.array([0, 0, 1.]); A = np.cross(T, a); bad = np.linalg.norm(A, axis=1) < .15; A[bad] = np.cross(T[bad], [1., 0, 0]); A /= np.linalg.norm(A, axis=1)[:, None]
        for i in range(1, n): A[i] = A[i - 1] - T[i] * (A[i - 1] @ T[i]); A[i] /= np.linalg.norm(A[i])
        B = np.cross(T, A); an = np.arange(sides) / sides * 2 * np.pi + (s.R.random() * 6 if phase is None else phase); rad = np.broadcast_to(rad, n); rd = (1 - ridge * (np.arange(sides) % 2))[:, None]; P = np.concatenate([path[i] + rad[i] * rd * (np.cos(an + ridge * 1.5 * i / n)[:, None] * A[i] + flat * np.sin(an + ridge * 1.5 * i / n)[:, None] * B[i]) for i in range(n)]); 
        sl = np.concatenate([[0], np.linalg.norm(np.diff(path, axis=0), axis=1).cumsum()]); vv = sl / sl[-1] if v is None else v; u = np.abs((np.arange(sides) / sides * 2 * rep) % 2 - 1); uv = np.stack([np.tile(u, n), np.repeat(vv, sides)], 1); F = []
        for i in range(n - 1):
            for k in range(sides): a0, a1 = i * sides + k, i * sides + (k + 1) % sides; F += [(a0, a1, a0 + sides), (a1, a1 + sides, a0 + sides)]   # (facing out: they were inside out until 30 Dec 2026)
        P = np.vstack([P, path[-1:] + T[-1:] * rad[-1] * .6]); uv = np.vstack([uv, [.5, 1]]); t = (n - 1) * sides; F += [(t + k, t + (k + 1) % sides, n * sides) for k in range(sides)]; lo = np.linspace(0, 1, n) if loose is None else np.asarray(loose, float)
        s.add(P, uv, np.array(F), np.append(np.repeat(lo, sides), lo[-1]), down, pic)
    def partings(s, roots, w=.0016, k=.8):
        """the scalp between one braid and the next: lines of skin, halfway between the roots"""
        h = s.h; p = pos_now(h); on = h.on & (h.al > .3) & (p[..., 1] > h.eyeY - .06); q = p[on]; d1 = np.full(len(q), 9.); d2 = d1.copy()
        for c in roots: d = ((q[:, None] - np.atleast_2d(c)[None]) ** 2).sum(-1).min(1) ** .5; d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
        l = k * sm(w * 1.7, w * .5, (d2 - d1) / 2); h.mask[..., 2][on] *= 1 - l; h.mask[..., 1][on] = np.maximum(h.mask[..., 1][on], l); c = h.col[on]; h.col[on] = c * (1 - l[:, None]) + h.skin * .8 * l[:, None]
    def ball(s, c, r, axis=(0, 0, -1), squash=.8, pic='strand', m=22, n=9, swirl=1.2, groove=.08, loose=.0, ring=5, rough=0., knob=0., grow=0., rep=6):
        """a bun: hair wound round itself"""
        ax = np.asarray(axis, float); ax /= np.linalg.norm(ax); a = np.cross(ax, [1., .02, 0]); a /= np.linalg.norm(a); b = np.cross(ax, a); A = np.arange(m) / m * 2 * np.pi; t = np.linspace(0, 1, n) * np.pi; P = np.zeros((m, n, 3)); uv = np.zeros((m, n, 2))
        for i, p in enumerate(t):
            th = A + swirl * np.cos(p) * 1.2; w = 1 - groove * (1 - np.abs(np.sin(A * ring / 2)) ** .6) * np.sin(p); P[:, i] = c + ax * np.cos(p) * r * squash * -1 + (np.cos(th)[:, None] * a + np.sin(th)[:, None] * b) * (np.sin(p) * r * w)[:, None]; uv[:, i, 0] = np.abs((np.arange(m) / m * rep) % 2 - 1); uv[:, i, 1] = .1 + .85 * i / (n - 1)
        P = P.reshape(-1, 3)
        if rough: P = c + (P - c) * (1 + rough * (noise(P, r * .40, 7) + .9 * noise(P, r * .19, 8) - .95))[:, None]
        if knob: i_, j_ = np.divmod(np.arange(m * n), n); P = P + norm_(P - c) * (knob * (((i_ + j_) % 2) * .9 + .7 * s.R.random(m * n) - .8) * np.clip(np.sin(j_ / (n - 1) * np.pi) * 1.6, .1, 1))[:, None]
        s.add(P, uv.reshape(-1, 2), s.grid(m, n)[:, ::-1], loose, grow, pic)
    def wisps(s, at, r=.0042):
        """a few loose strands from her hairline: (bearing, how long, how far out it bows)"""
        h = s.h
        for a, L, out in at:
            ph = np.linspace(.15, 1.5, 90); V = np.stack([np.sin(a) * np.sin(ph), np.cos(ph), np.cos(a) * np.sin(ph)], 1); F = inside(h, s.on(V), **s.kw); k = np.where(F > .006)[0][-1]; root = s.on(V[max(k - 9, 0)][None], .003)[0]; edge = s.on(V[k][None], .006)[0]; o = V[k] * [1, 0, 1]; o /= np.linalg.norm(o)
            t = np.linspace(0, 1, 10)[1:, None]; P = edge + np.array([0, -L, 0]) * t + o * out * np.sin(t * np.pi * .8) + np.array([0, 0, .012]) * np.sin(t * np.pi) * (1 if abs(a) > .9 else 0); P = np.array([s.clear(p, .0045) for p in P]); P = np.vstack([root, edge, P]); q = np.linspace(0, 1, len(P)); s.tube(P, r * np.interp(q, [0, .12, .5, 1], [.35, 1, .85, .15]), 5, 'strand', loose=sm(.15, 1, q), flat=.5, phase=0.)
    def fall(s, root, bear, length, up, steps=9, bow=.004, drop=.03, behind=0.):
        """a braid or a lock from its root: over her head towards a bearing, lying on it, then straight down"""
        hemm = True; v = (root - s.c0) / np.linalg.norm(root - s.c0); a = bear; far = np.array([np.sin(a), -.55 - (.4 if hemm else 2.4) * sm(1.4, 2.4, abs(a)), np.cos(a)]); far /= np.linalg.norm(far); ts = np.linspace(0, 1, 40); om = np.arccos(np.clip(v @ far, -1, 1)); W = (np.sin((1 - ts) * om)[:, None] * v + np.sin(ts * om)[:, None] * far) / np.sin(om); Q = s.on(W); k = np.where(Q[:, 1] < s.h.eyeY + drop)[0]; k = k[0] if len(k) else 39; k = max(k, 1)
        Q = Q[:k + 1] + W[:k + 1] * (up * np.clip(np.linspace(0, 1, k + 1) * 5, -.0, 1))[:, None]; o = np.array([W[k][0], 0, W[k][2]]); o /= np.linalg.norm(o); sl = np.concatenate([[0], np.linalg.norm(np.diff(Q, axis=0), axis=1).cumsum()]); L = max(length - sl[-1], .01); d = np.linspace(0, L, 14)[1:]; dn = Q[-1] + np.outer(d, [0, -1., 0]) + np.outer(bow * np.sin(d / L * np.pi), o); dn[:, 2] -= behind * sm(.04, .17, d) * sm(2.6, 1.6, abs(a)); d0 = dn; dn = np.array([s.clear(p, .004 + up * .6) for p in dn]); hitn = np.where(np.linalg.norm(dn - d0, axis=1) > .016)[0]; dn = dn[:max(3, hitn[0])] if len(hitn) else dn; Q = np.vstack([Q, dn]); sl = np.concatenate([[0], np.linalg.norm(np.diff(Q, axis=0), axis=1).cumsum()]); m_ = min(sl[k], sl[-1] * .9); n1 = max(4, int(round(steps * .6))); t = np.concatenate([np.linspace(0, m_, n1), np.linspace(m_, sl[-1], steps - n1 + 1)[1:]]); return np.stack([np.interp(t, sl, Q[:, c]) for c in range(3)], 1)
    def hang(s, root, way, length, r, steps=8, drop=.4, gap=.0015, floor=None):
        """a piece from its root on the scalp, over the head and down, never through it"""
        d = (root - s.c0) / np.linalg.norm(root - s.c0); p = root - d * .004; path = [p.copy()]; v = d * .35 + np.asarray(way, float); v /= np.linalg.norm(v); st = length / steps
        for i in range(steps):
            p = p + v * st; v = v * (1 - drop) + np.array([0, -1., 0]) * drop; v /= np.linalg.norm(v)
            p = s.clear(p, r + gap); path.append(p.copy())
        return np.array(path)
    def done(s):
        h = s.h; h.hair = dict(nd=np.vstack(s.nd), P=np.vstack(s.P), I=np.vstack(s.I), sw=np.vstack(s.sw), uv=s.uv); print('hair', len(h.hair['I']), 'triangles')

# ── the little pictures hair is drawn with (light only: 1 = as light as her hair's colour; it takes any colour) ──
def picture(kind, w=128, hh=128, seed=3):
    R = np.random.default_rng(seed); u, v = np.meshgrid((np.arange(w) + .5) / w, (np.arange(hh) + .5) / hh); L = np.zeros((hh, w))
    if kind in ('strand', 'wavy'):
        bend = (.03 * np.sin(v * 5 + 1) + (.05 * np.sin(v * 19) if kind == 'wavy' else 0)); x = u + bend
        for f, a in ((5, .16), (11, .13), (23, .10), (47, .06)): k = R.random(f * 2 + 4); q = np.clip(x * f + 1, 0, f + 2); i = q.astype(int); t = q - i; t = t * t * (3 - 2 * t); L += a * ((k[i] * (1 - t) + k[i + 1] * t) - .5) * 2
        L = np.clip(1.0 + 1.25 * L, .4, 1.8); L *= .72 + .28 * sm(0, .10, v); L *= 1 + .22 * np.exp(-((v - .30 - .03 * np.sin(u * 21)) / .09) ** 2) - .12 * sm(.75, 1, v)
    elif kind == 'braid':
        n = 9; t = v * n; c = np.abs(u - .5) * 2; ph = (t + c * .55) % 1; L = .50 + .55 * np.sin(np.clip(ph, 0, 1) * np.pi) ** .7; L -= .25 * sm(.10, .0, c) ; L *= 1 - .25 * sm(.75, 1, c); L = L * 1.35 + .10 * np.sin((u * 3 + v * 40) * 6.28)
    elif kind == 'loc':
        q = np.stack([u * .02, v * .16, 0 * u], -1); L = .62 + .42 * noise(q, .0062, 4) + .12 * noise(q, .0025, 9) - .1
    elif kind == 'curl':
        best = np.full((hh, w), 9.); c = R.random((74, 2)); r1 = np.zeros((hh, w)); an = np.zeros((hh, w)); sec = np.full((hh, w), 9.)
        for k, (cx, cy) in enumerate(c):
            for ox in (-1, 0, 1):
                for oy in (-1, 0, 1):
                    dx, dy = (u - cx - ox), (v - cy - oy); d = np.hypot(dx, dy); n = d < best; sec = np.where(n, best, np.minimum(sec, d)); an = np.where(n, np.arctan2(dy, dx) * (1 if k % 2 else -1) + k, an); best = np.where(n, d, best)
        gap = sm(.0, .035, sec - best); ring = .5 + .5 * np.sin(best * 95 - an); L = (.46 + .42 * gap) * (.84 + .34 * ring)
    return np.clip(L, .15, 2.2)

# ── her head on a woman's body ──
norm_ = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
nz_ = norm_
SLOPE = .62
def lift_back(P, zb): return SLOPE * (np.sqrt(np.maximum(zb + .012 - P[:, 2], 0) ** 2 + .008 ** 2) - .008)
def attr_clip(P, A, I, s, above):
    """a mesh cut flat at a height; A its other values, a list"""
    P = P.copy(); A = [a.copy() for a in A]; s = np.asarray(s) * (1 if above else -1); keep = I[(s[I] > 0).all(1)]; mix = I[(s[I] > 0).any(1) & ~(s[I] > 0).all(1)]; np_, na, F, had = [], [[] for _ in A], [], {}; n = len(P)
    def cut(i, j):
        k = (i, j) if i < j else (j, i)
        if k in had: return had[k]
        a, b = k; t = s[a] / (s[a] - s[b]); np_.append(P[a] + (P[b] - P[a]) * t)
        for q, X in enumerate(A): na[q].append(X[a] + (X[b] - X[a]) * t if X.dtype.kind == 'f' and X.shape[1] != 4 else X[a if s[a] > s[b] else b])
        had[k] = n + len(np_) - 1; return had[k]
    for t in mix:
        q = []
        for a in range(3):
            i, j = t[a], t[(a + 1) % 3]
            if s[i] > 0: q.append(i)
            if (s[i] > 0) != (s[j] > 0): q.append(cut(i, j))
        F += [(q[0], q[k], q[k + 1]) for k in range(1, len(q) - 1)]
    if np_: P = np.vstack([P, np_]); A = [np.vstack([X, np.array(x, X.dtype)]) for X, x in zip(A, na)]
    I = np.vstack([keep, np.array(F, int).reshape(-1, 3)]); u = np.unique(I); m = np.zeros(len(P), int); m[u] = np.arange(len(u)); return P[u], [X[u] for X in A], m[I]

def ring(P, I, y, n=72, zb=None):
    """how far out the neck is at a height, all round: from (0, zc); and zc"""
    s = P[:, 1] - y - (0 if zb is None else lift_back(P, zb)); seg = []
    for t in I[(s[I] > 0).any(1) & (s[I] <= 0).any(1)]:
        for a in range(3):
            i, j = t[a], t[(a + 1) % 3]
            if (s[i] > 0) != (s[j] > 0): k = s[i] / (s[i] - s[j]); seg.append(P[i] + (P[j] - P[i]) * k)
    q = np.array(seg); q = q[np.abs(q[:, 0]) < .12]; zc = (q[:, 2].min() + q[:, 2].max()) / 2; a = np.arctan2(q[:, 0], q[:, 2] - zc); r = np.hypot(q[:, 0], q[:, 2] - zc); T = np.arange(n) / n * 2 * np.pi - np.pi; out = np.zeros(n)
    for i, t in enumerate(T): w = np.exp(-((np.angle(np.exp(1j * (a - t)))) / .16) ** 2); out[i] = (w * r).sum() / w.sum() if w.sum() > .05 else np.nan
    ok = ~np.isnan(out); out = np.interp(T, T[ok], out[ok], period=2 * np.pi); return T, out, zc

def nape(P, L, collar, back=None):
    """the body's own low bun, in to the neck"""
    k = ((L['eyes'][0][1] + L['eyes'][1][1]) / 2 - L['chinY']) / CHIN; e = (L['eyes'][0][1] + L['eyes'][1][1]) / 2; P = P.copy(); ax = np.array([0, L['eyeZ'] - .125 * k / .8]); q = P[:, [0, 2]] - ax; r = np.hypot(*q.T); w = sm(collar - .022, collar - .006, P[:, 1]) * sm(0, -.02, q[:, 1]) * (np.abs(P[:, 0]) < .07); f = 1 + w * (np.minimum(1, .064 * k / .8 / np.maximum(r, 1e-6)) - 1); P[:, 0] = q[:, 0] * f; P[:, 2] = ax[1] + q[:, 1] * f
    if back is not None: b = back + np.maximum(0, np.abs(P[:, 0]) - .015) * .55; w = (P[:, 1] > collar - .008) * (np.abs(P[:, 0]) < .075); P[:, 2] = np.where(w > 0, np.maximum(P[:, 2], b), P[:, 2])
    return P
def onto(h, body, size, cut, dumps, out, name, fwd=0., **ex):
    """the finished head, scaled, set on the body's neck at the height `cut`; one mesh, one small picture"""
    B = load(f'{dumps}/toon-{body}'); bm = B['meta']['extras']; bcol = lin(np.array(Image.open(f'{dumps}/toon-{body}/color.png').convert('RGB')).astype(float)); bmask = np.array(Image.open(f'{dumps}/toon-{body}/mask.png').convert('RGB').resize(bcol.shape[:2], Image.BILINEAR)).astype(float) / 255
    P0 = B['P']; B['P'] = nape(P0, WLM[body], bm['kit']['collarY'], dict(w2=-.050).get(body)); lm, L0 = h.newlm, WLM[body]; k = size * (L0['eyes'][0][1] - L0['chinY']) / CHIN; hp = h.P[:h.nskin] * k; c0 = hp[:, 1]
    # her chin where the body's own was; the neck's middle on the neck's middle
    dy = L0['chinY'] - lm['chinY'] * k + ex.pop('up', 0.); hp = hp + [0, dy, 0]; ya = cut
    _, _, zb = ring(B['P'], B['I'], ya); _, _, zh = ring(hp, h.I0, ya); dz = zb - zh + fwd; hp[:, 2] += dz; off = np.array([0, dy, dz]); lv = lambda P: P[:, 1] - ya - lift_back(P, zb)
    T, rb, _ = ring(B['P'], B['I'], ya, zb=zb); z1 = _; T, rh, z2 = ring(hp, h.I0, ya, zb=zb)
    # the body stays in its own file, every triangle that is wholly hers below the neck (lib/star/people/womenJoin.ts joins them); only the ring at the cut is made here
    own = (lv(B['P'])[B['I']] < -.001).all(1) & (np.abs(B['P'] - P0).max(1)[B['I']] < 1e-6).all(1); fl = np.flatnonzero(np.diff(np.r_[False, own, False])); runs = np.diff(np.r_[0, fl, len(own)] if fl[-1] != len(own) else np.r_[0, fl]).tolist()
    # the skin: cut, its rim brought to the body's own neck and tucked a hair's breadth inside it
    hP, (hUV,), hI = attr_clip(hp, [h.UV[:h.nskin]], h.I0, lv(hp) + .012, True); bP, (bUV, bJ, bW, bN), bI = attr_clip(B['P'], [B['UV'], B['J'], B['W'], B['N']], B['I'][~own], lv(B['P']), False)
    l = lv(hP); a = np.arctan2(hP[:, 0], hP[:, 2] - z2); rat = np.interp(a, T, rb, period=2 * np.pi) / np.interp(a, T, rh, period=2 * np.pi); w = sm(.042, .004, l) * sm(1.4, 1.12, np.hypot(hP[:, 0], hP[:, 2] - z2) / np.interp(a, T, rh, period=2 * np.pi)); f = 1 + (rat - 1) * w + 0 * l; hP[:, 0] *= f; hP[:, 2] = z2 + (z1 - z2) * w + (hP[:, 2] - z2) * f
    # the last two centimetres lie on the body's own neck, tendons and all, not on its average roundness
    bz = np.hypot(B['P'][:, 0], B['P'][:, 2] - z1); nb_ = (np.abs(lv(B['P'])) < .040) & (np.abs(B['P'][:, 0]) < .11); bq = np.stack([np.arctan2(B['P'][nb_, 0], B['P'][nb_, 2] - z1) * .065, lv(B['P'])[nb_]], 1); br = bz[nb_]; l = lv(hP)
    for i in np.flatnonzero(l < .026):
        ai = np.arctan2(hP[i, 0], hP[i, 2] - z1); d = np.stack([(bq[:, 0] - ai * .065 + .065 * np.pi) % (.13 * np.pi) - .065 * np.pi, bq[:, 1] - l[i]], 1); e = (d ** 2).sum(1); g = np.exp(-e / (2 * .0032 ** 2)) + 1e-9 * np.exp(-e / (2 * .02 ** 2)); A_ = np.column_stack([np.ones(len(d)), d]); sw_ = A_ * g[:, None]; want = np.linalg.solve(A_.T @ sw_ + np.eye(3) * [0, 1e-7 * g.sum(), 1e-7 * g.sum()], sw_.T @ br)[0]; r0 = np.hypot(hP[i, 0], hP[i, 2] - z1)
        if r0 > want * 1.5: continue
        w_ = sm(.026, .006, l[i]); q_ = 1 + (want * (1 - .02 * sm(-.0005, -.005, l[i])) / r0 - 1) * w_; hP[i, 0] *= q_; hP[i, 2] = z1 + (hP[i, 2] - z1) * q_
    # weights: the head's own, and down the neck the body's
    j = B['meta']['joints'].index('Head'); near = np.array([((B['P'] - p) ** 2).sum(1).argmin() for p in hP]); hw = sm(.040, .008, l); hJ = B['J'][near].copy(); hWt = B['W'][near].astype(float).copy(); isH = hJ == j; hWt = hWt * hw[:, None]; got = isH.any(1)
    for i in range(len(hP)):
        s = 1 - hWt[i].sum(); q = np.where(hJ[i] == j)[0]; q = q[0] if len(q) else hWt[i].argmin(); hJ[i, q] = j; hWt[i, q] += s
    # the hair
    H = h.hair; HP = H['P'] * k + off; nH = len(HP); HJ = np.zeros((nH, 4), hJ.dtype); HJ[:, 0] = j; HW = np.zeros((nH, 4)); HW[:, 0] = 1
    if ex.pop('cover', 0): sc = (hP - off) / k; dd = sc - h.c0; th = inside(h, sc, **h.kw); lw = ex.pop('low', 0); px = ex.pop('px', None); dead = (th > .026) & (sc[:, 1] > h.eyeY + .03) | (lw > 0) & (sc[:, 2] < h.ear - .035) & (sc[:, 1] > h.eyeY - lw); dead &= True if px is None else np.abs(sc[:, 0] - px) > .016; hI = hI[~dead[hI].all(1)]; u = np.unique(hI); mm = np.zeros(len(hP), int); mm[u] = np.arange(len(u)); hI = mm[hI]; hP, hUV, hJ, hWt = hP[u], hUV[u], hJ[u], hWt[u]; print('under the hair:', int(dead.sum()), 'points left out')
    ex.pop('low', 0); ex.pop('px', 0)
    # one picture: the head's pieces at full size, the body's small, the hair's little pictures
    S = h.S; hc, hm = h.col, h.mask; gain = h.skin / np.array(bm['skinAvg']); bh = np.asarray(Image.fromarray(((bmask[..., 2] > .10) * 255).astype('u1')).filter(ImageFilter.MaxFilter(11))) > 0; bh &= bmask[..., 0] < .3; bmask[bh] = [0, 1, 0]; bc = np.where((bmask[..., 1] > .4)[..., None], bcol * gain, bcol); bc[bh] = h.skin
    # only the part of the body's picture that the kept body and its ring use: the old head's paint must not bleed into her neck
    uS = bc.shape[0]; du = Image.new('L', (uS, uS)); dr = ImageDraw.Draw(du)
    for q in (B['UV'][B['I'][own]], bUV[bI]):
        for t in q * uS: dr.polygon([tuple(p) for p in t], fill=255)
    du = np.asarray(du.filter(ImageFilter.MaxFilter(7))) > 0; bc[~du] = h.skin; bmask[~du] = [0, 1, 0]
    sq = np.array([[0, 0], [1, 0], [0, 1], [1, 1.]]); sI = np.vstack([[[0, 1, 2], [1, 3, 2]], np.stack([np.zeros(len(bP), int), np.ones(len(bP), int), 4 + np.arange(len(bP))], 1)])   # (the body's whole picture, one square of hers)
    col, mask, uvs = repack([(hP, hUV, hI, hc, hm, ex.pop('res', 1.)), (np.zeros((4 + len(bP), 3)), np.vstack([sq, bUV]), sI, bc, bmask, ex.pop('small', .25))], [picture(p) for p in dict.fromkeys(p for p, _ in H['uv'])], h.skin, ex.pop('atlas', (576, 576)))
    names = list(dict.fromkeys(p for p, _ in H['uv'])); huv = np.vstack([uvs[2][names.index(p)][0] + (.035 + .93 * np.clip(u, 0, 1)) * uvs[2][names.index(p)][1] for p, u in H['uv']])
    P = np.vstack([hP, bP, HP]); join = dict(body=body, tris=len(B['I']), runs=runs, uv=[round(float(v), 6) for v in (*uvs[1][0], *(uvs[1][3] - uvs[1][0]))]); UV = np.vstack([uvs[0], uvs[1][4:], huv]); J = np.vstack([hJ, bJ, HJ]); W = np.vstack([hWt, bW, HW]); W[W < .02] = 0; W /= W.sum(1)[:, None]; I = np.vstack([hI, bI + len(hP), H['I'] + len(hP) + len(bP)])
    ids = weld(P); N = normals(P, I, ids); hd_ = H['nd']; hi = slice(len(hP) + len(bP), None); N[hi] = norm_(N[hi] * (1 - hd_[:, 3:]) + hd_[:, :3] * hd_[:, 3:] + 1e-9); fq = (P[:len(hP)] - off) / k; by = h.newlm['browY']; fw = (sm(by + .008, by + .022, fq[:, 1]) * sm(.045, .07, fq[:, 2]) * (sm(.085, .07, np.abs(fq[:, 0]))))[:, None]; fd = norm_((fq - [0, h.eyeY + .02, .02]) / np.array([.085, .125, .125]) ** 2); N[:len(hP)] = norm_(N[:len(hP)] * (1 - fw) + fd * fw); nb = np.zeros((len(P), 3)); nb[len(hP):len(hP) + len(bP)] = bN; wb = np.zeros(len(P)); wb[len(hP):len(hP) + len(bP)] = 1; far = lv(P) < -.02; N = np.where(((wb > 0) & far)[:, None], nb, N)
    N[len(hP):len(hP) + len(bP)] = bN
    # across the join the two share one facing
    nr = np.where(np.abs(lv(P)) < .012)[0]; nr = nr[nr < len(hP) + len(bP)]; bn = B['N'][[((B['P'] - P[i]) ** 2).sum(1).argmin() for i in nr]]; t = sm(.012, .002, np.abs(lv(P)[nr]))[:, None]; N[nr] = N[nr] * (1 - t) + bn * t; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    os.makedirs(out, exist_ok=True); sw = np.zeros((len(P), 2)); sw[len(hP) + len(bP):] = np.stack([H['sw'][:, 0], .1 + .9 * H['sw'][:, 1]], 1)   # (the second: 0 not hair, .1 hair that stays where it is, .55 grows out, 1 grows down)
    for fn, A, ty in (('pos.f32', P, 'f4'), ('nor.f32', N, 'f4'), ('uv.f32', UV, 'f4'), ('idx.u32', I, 'u4'), ('joints.u16', J, 'u2'), ('weights.f32', W, 'f4'), ('swing.f32', sw, 'f4')): np.ascontiguousarray(A).astype(ty).tofile(f'{out}/{fn}')
    Image.fromarray(np.clip(srgb(col), 0, 255).round().astype('u1')).save(out + '/color.png'); Image.fromarray(np.clip(mask * 255, 0, 255).round().astype('u1')).save(out + '/mask.png')
    Y = lambda v: round(float(v * k + dy), 4); Z = lambda v: round(float(v * k + dz), 4); r4 = lambda v: round(float(v), 4)
    new = dict(eyes=[[r4(e[0] * k), Y(e[1]), r4(e[2] * k), r4(e[3] * k)] for e in lm['eyes']], iris=[[r4(e[0] * k), Y(e[1]), r4(e[2] * k)] for e in lm['iris']], eyeZ=Z(lm['eyeZ']), browY=Y(lm['browY']), nose=[r4(lm['nose'][0] * k), Y(lm['nose'][1]), Z(lm['nose'][2])], mouth=[r4(lm['mouth'][0] * k), Y(lm['mouth'][1]), r4(lm['mouth'][2] * k), Z(lm['mouth'][3])], chinY=Y(lm['chinY']), colors=lm['colors'])
    hf = h.ex['face']; face = dict(chinY=Y(hf['chinY']), eyeY=Y(hf['eyeY']), browY=Y(hf['browY']), frontZ=Z(hf['frontZ'])); top = float(P[:, 1].max())
    json.dump(dict(softHair=1, join=join, face=face, skinAvg=h.ex['skinAvg'], hairAvg=h.ex['hairAvg'], woman=dict(id=name, base=h.face0, body=body, height=round(top, 3)), **ex), open(out + '/extras.json', 'w'))
    json.dump(dict(id=name, face0=h.face0, body=body, height=round(top, 3), ear=Z(h.ear), lid=LID.get(name, 1), face=new), open(out + '/look.json', 'w')); print(name, len(I) + int(own.sum()), 'triangles, her own', len(I), len(P), 'points, stands', round(top, 3))

def islands(UV, I):
    f = np.arange(len(UV))
    while 1:
        m = f[I].min(1); q = f.copy()
        for k in range(3): np.minimum.at(q, I[:, k], m)
        q = q[q]
        if (q == f).all(): return f
        f = q

def repack(parts, pics, skin, size):
    """every piece of picture laid out again in a small one. parts: (P, UV, I, colour, mask, scale); pics: hair pictures (light only). Returns colour, mask, uvs"""
    W, H = size; boxes = []
    for pi, (P, UV, I, col, mask, sc) in enumerate(parts):
        f = islands(UV, I); S = col.shape[0]
        for r in np.unique(f[I[:, 0]]): v = np.where(f == r)[0]; lo, hi = UV[v].min(0) * S, UV[v].max(0) * S; boxes.append((pi, v, lo, (hi - lo) * sc, sc))
    for q, L in enumerate(pics): boxes.append((-1, q, None, np.array(L.shape[::-1], float), 1.))
    order = sorted(range(len(boxes)), key=lambda i: -max(boxes[i][3])); k = 1.
    G = 2; used = np.zeros((H, W), bool); at = {}
    for i in order:
        w, hh = np.ceil(boxes[i][3]).astype(int) + 2 * G + 1; rot = False
        for tr in ((w, hh, False), (hh, w, True)) if boxes[i][0] >= 0 else ((w, hh, False),):
            a, b, rot = tr
            if a > W or b > H: continue
            c = np.pad(used.astype(np.int32), ((1, 0), (1, 0))).cumsum(0).cumsum(1); free = np.argwhere(c[b:, a:] - c[:-b, a:] - c[b:, :-a] + c[:-b, :-a] == 0)
            if len(free): y, x = free[0]; at[i] = (x, y, a, b, rot); used[y:y + b, x:x + a] = 1; break
        else: raise SystemExit(f'the picture is full ({W}x{H}, {used.mean():.2f} used)')
    print(f'picture {W}x{H}: {used.mean():.0%} used, {len(boxes)} pieces')
    OC = np.zeros((H, W, 3)); OM = np.zeros((H, W, 3)); got = np.zeros((H, W), bool); uvs = [np.zeros((len(p[0]), 2)) for p in parts] + [[]]
    small = {}
    for i, (pi, v, lo, wh, sc) in enumerate(boxes):
        x, y, a, b, rot = at[i]
        if pi < 0:
            L = pics[v]; q = L[np.clip(np.arange(-G, L.shape[0] + G), 0, L.shape[0] - 1)][:, np.clip(np.arange(-G, L.shape[1] + G), 0, L.shape[1] - 1)]; OC[y:y + q.shape[0], x:x + q.shape[1]] = skin * q[..., None]; OM[y:y + q.shape[0], x:x + q.shape[1]] = [0, 0, 1]; got[y:y + q.shape[0], x:x + q.shape[1]] = 1
            uvs[2].append((np.array([(x + G + .5) / W, (y + G + .5) / H]), np.array([(L.shape[1] - 1) / W, (L.shape[0] - 1) / H]))); continue
        P, UV, I, col, mask, _ = parts[pi]; S = col.shape[0]; l = (UV[v] * S - lo) * sc; l = l[:, ::-1] if rot else l; uvs[pi][v] = (l + [x + G, y + G]) / [W, H]
        if pi not in small:
            n = int(round(S * sc)); rs = lambda im: np.stack([np.asarray(Image.fromarray(im[..., c].astype('f4')).resize((n, n), Image.BOX if n < S else Image.BILINEAR)) for c in range(3)], -1); small[pi] = (rs(col), rs(mask)) if n != S else (col, mask)
        sC, sM = small[pi]; n = sC.shape[0]; gy, gx = np.mgrid[0:b, 0:a]; px, py = gx + .5 - G, gy + .5 - G; px, py = (py, px) if rot else (px, py); sx = px + lo[0] * sc - .5; sy = py + lo[1] * sc - .5; x0 = np.floor(sx).astype(int); y0 = np.floor(sy).astype(int); fx, fy = (sx - x0)[..., None], (sy - y0)[..., None]; t = lambda im, yy, xx: im[np.clip(yy, 0, n - 1), np.clip(xx, 0, n - 1)]
        for O, im in ((OC, sC), (OM, sM)): O[y:y + b, x:x + a] = (t(im, y0, x0) * (1 - fx) + t(im, y0, x0 + 1) * fx) * (1 - fy) + (t(im, y0 + 1, x0) * (1 - fx) + t(im, y0 + 1, x0 + 1) * fx) * fy
        got[y:y + b, x:x + a] = 1
    OC[~got] = fill_any(OC, got)[~got]; OM[~got] = [1, 0, 0]; return OC, OM, uvs

def fill_any(c, k):
    n = 1024; q = np.zeros((n, n, 3)); m = np.zeros((n, n), bool); q[:c.shape[0], :c.shape[1]] = c; m[:c.shape[0], :c.shape[1]] = k; return fill(q, m)[:c.shape[0], :c.shape[1]]

from women_looks import LOOKS as WOMEN   # (who they are: her face, her hair, her body)
def shoulders(h, w, dumps):
    """her body's neck and shoulders where they will be under this head, clothes and all"""
    b = w['body']; B = load(f'{dumps}/toon-{b}'); lm, L0 = h.newlm, WLM[b]; k = w.get('size', 1.) * (L0['eyes'][0][1] - L0['chinY']) / CHIN; dy = L0['chinY'] - lm['chinY'] * k + w.get('on', {}).get('up', 0.); ya = w.get('cut', CUT[b])
    _, _, zb = ring(B['P'], B['I'], ya); _, _, zh = ring(h.P * k + [0, dy, 0], h.I0, ya); dz = zb - zh + w.get('on', {}).get('fwd', 0.); j = B['meta']['joints']; arm = np.array([bool(re.search('Arm|Hand|Finger|Thumb|Index|Middle|Ring|Pinky', n)) and not n.endswith('Arm') for n in j]); q = (B['P'][:, 1] < ya) & (B['P'][:, 1] > ya - .40) & ~arm[B['J'][:, 0]] & (np.abs(B['P'][:, 0]) < .22)
    h.bodyP = (B['P'][q] + B['N'][q] * .012 * sm(ya, ya - .03, B['P'][q][:, 1])[:, None] - [0, dy, dz]) / k; h.bodyN = B['N'][q]
ROOTS = dict(w7=.16)   # how light the fine hair at her hairline is painted (fair hair: nearly her hair's own shade)
LID = dict(w4=.82, w7=.93, w10=.82, w14=.88, w16=.88, w17=.80)   # how far down her upper lid sits at rest (1: as painted), so it meets the iris
CUT = dict(w1=1.418, w2=1.40)
def make(name, dumps, out):
    w = WOMEN[name]; h = head(w['face'], dumps); h.roots = ROOTS.get(name, .30); h.nskin = len(h.P); h.I0 = h.I.copy()
    bare(h, **w.get('line', {})); soften(h, w.get('soft', 1. if h.face0 in ('h4', 'h6') else .45)); h.N = normals(h.P, h.I, weld(h.P)); shape(h, **w['shape']); h.N = normals(h.P, h.I, weld(h.P)); paint(h, **w.get('paint', {}))
    if 'ears' in w: flat_ears(h, w['ears'])
    shoulders(h, w, dumps); s = Hair(h, w.get('seed', 1), **h.lkw); w['hair'](s, h); s.done(); onto(h, w['body'], w.get('size', 1.), w.get('cut', CUT[w['body']]), dumps, out, name, **w.get('on', {}))
if __name__ == '__main__': make(*sys.argv[1:4])
