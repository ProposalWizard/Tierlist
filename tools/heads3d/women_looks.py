"""THE NEW WOMEN: each one's face, hair and body (women.py builds them). One entry each; nothing here is shared with the men's looks."""
import numpy as np
def sm(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
nz = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
half = lambda p: (lambda a: p(np.abs(a) / np.pi))                       # locks leave a parting on both sides
pole = lambda *v: (lambda a: np.repeat(np.array([v], float), len(a), 0))  # locks leave one place (the crown, a tie)

def plaited(s, h, rows, r, L, pic, bows, sides=4, steps=12, behind=.06, spread=.05):
    """a head of braids or locs from a centre parting, each from its own square of scalp"""
    R = s.R; roots = []
    for side in (-1, 1):
        for row, (x, n) in enumerate(rows):
            for i in range(n):
                t = (i + .4 + (row % 2) * .4) / n; z = .124 - (.225 + .012 * row) * t; d = np.array([side * (x + .005 * R.random()), .112 - .042 * row - .012 * abs(z) / .1, z]); root = s.on(d[None], .003)[0]
                if root[1] - np.interp(root[2], [.0, .09, .135], [h.eyeY, h.eyeY + .052, h.eyeY + .078]) < .002: continue
                roots.append(root); bear = side * np.interp(z, [-.10, -.03, .05, .124], [3.02, 2.3, 1.6, 1.2]) + R.normal() * spread; q = r * (1 + .12 * R.random())
                path = s.fall(root, bear, L + .04 * R.random() - .015 * row, 1.5 * q - .004 * row + .002 * R.random(), steps=steps, behind=behind); k = np.linspace(0, 1, len(path)); s.tube(path, q * np.interp(k, [0, .08, .9, 1], bows), sides, pic, loose=sm(.35, 1, k))
    s.partings(roots)
def box_braids(s, h): plaited(s, h, ((.012, 11), (.040, 10), (.066, 8)), .0066, .36, 'braid', [.7, 1, .92, .7], steps=10)
def locs(s, h): plaited(s, h, ((.014, 8), (.046, 7), (.070, 5)), .0098, .27, 'loc', [.75, 1, 1, .8], sides=4, steps=9, behind=.03, spread=.09)

def long_loose(s, h):
    """long, straight, a parting just off the middle, down her back"""
    s.sheet(half(s.part(.010, .132, -.05)), m=76, n=15, inner=4, thick=.014, lift=lambda a, t: .3 + .7 * sm(0, .2, t), hem=lambda a: -np.interp(np.abs(a), [1.0, 1.3, 1.6, 2.0, 2.4, 3.2], [.165, .185, .19, .235, .29, .32]), open=1.2, groove=.0048, clumps=21, wide=.004, turnIn=.004, behind=.085, even=True)
def grey_bob(s, h):
    """a bob to the jaw, parted at the side, the ends turned under"""
    s.sheet(half(s.part(-.030, .124, -.05)), m=74, n=13, inner=4, thick=.018, lift=lambda a, t: .35 + .65 * sm(0, .22, t), hem=lambda a: -np.interp(np.abs(a), [.95, 1.3, 1.8, 3.2], [.118, .135, .138, .120]), open=1.1, groove=.0040, comb=.0020, clumps=17, wide=.004, turnIn=.036)
def wavy_bob(s, h):
    """a loose wavy bob, just past the chin"""
    w = lambda a, T, f, D: D * (.0055 * np.sin(T * 62 + 2.2 * np.sin(a * 4)) * sm(.05, .12, T))[:, None] + np.stack([np.cos(a) * np.ones(len(T)), 0 * T, -np.sin(a) * np.ones(len(T))], 1) * (.004 * np.sin(T * 62 + 1.3 + 2.2 * np.sin(a * 4)) * sm(.05, .12, T))[:, None]
    s.sheet(half(s.part(.026, .126, -.05)), m=74, n=19, inner=4, thick=.022, lift=lambda a, t: .35 + .65 * sm(0, .25, t), hem=lambda a: -np.interp(np.abs(a), [1.0, 1.4, 1.9, 3.2], [.145, .160, .158, .140]), open=1.15, groove=.0045, clumps=15, pic='wavy', wide=.016, turnIn=.012, wave=w)

def curls(s, h):
    """curly, to the shoulder, big at the sides"""
    s.sheet(half(s.part(-.012, .126, -.045)), m=66, n=18, inner=4, thick=.034, lift=lambda a, t: .30 + .70 * sm(0, .3, t), hem=lambda a: -np.interp(np.abs(a), [1.05, 1.5, 2.0, 3.2], [.125, .165, .175, .165]), open=1.2, groove=.011, clumps=17, pic='curl', rep=6, wide=.030, turnIn=.010, rough=.004, knob=.0085, skirt=1.6, wave=lambda a, T, f, D: D * (.0065 * np.sin(T * 105 + 17 * a * .5 * np.pi) * sm(.05, .12, T))[:, None])
def ponytail(s, h):
    """combed back tight, tied high at the crown, a full tail to her shoulder blades"""
    t = np.array([0, .098, -.075]); s.kw = dict(s.kw, off=.005)   # (the combed-back hair starts behind her hairline; the line itself is short hair, soft, on the skin)
    s.sheet(pole(*t), m=96, n=10, thick=.0072, lift=lambda a, t: 1 - (.62 - .42 * sm(1.6, 2.2, abs(a))) * sm(.35, .95, t), groove=.0012, comb=.0016, clumps=13, inner=1, edge=.016, tuck=.0012, grow=.15); s.wisps(((1.02, .105, .010), (1.22, .070, .006), (-1.04, .115, .011), (-1.26, .065, .006)), r=.0052)
    c = s.on(t[None], .004)[0]; o = nz(np.array([0, .55, -1.])); P = [c - o * .006, c + o * .018, c + o * .040 + [0, .004, 0]]; v = nz(np.array([0, .15, -1.])); p = P[-1]
    for i in range(9): v = nz(v * .52 + np.array([0, -1., -.02]) * .48); p = s.clear(p + v * .034, .030); P.append(p)
    P = np.array(P); k0 = np.linspace(0, 1, len(P))
    for q, (dx, dz, r, cut) in enumerate(((0, 0, 1., 1.), (.013, .006, .72, .94), (-.014, .003, .70, .97))):
        k = np.linspace(0, cut, 13); Q = np.stack([np.interp(k, k0, P[:, c_]) for c_ in range(3)], 1); g = sm(.15, .45, k); Q[:, 0] += dx * g + .005 * np.sin(k * 6 + q); Q[:, 2] += dz * g - .010 * np.sin(k * np.pi); s.tube(Q, r * np.interp(k / cut, [0, .12, .28, .6, .88, 1], [.014, .016, .031, .034, .022, .005]), 14, 'strand', loose=sm(.2, 1, k), rep=2, ridge=.16, phase=q * 2.)
    a = np.linspace(0, 2 * np.pi, 11); e1 = np.array([1., 0, 0]); e2 = np.cross(o, e1); s.tube(c + o * .012 + .0168 * (np.cos(a)[:, None] * e1 + np.sin(a)[:, None] * e2), .0042, 5, 'loc', loose=0 * a, down=0.)

def puff(s, h):
    """her own curls brushed up into one high puff"""
    t = np.array([0, .108, -.045]); s.sheet(pole(*t), m=96, n=9, thick=.0065, lift=lambda a, t: 1 - .45 * sm(.55, 1, t), groove=.0010, comb=.0028, clumps=13, inner=1, edge=.030, grow=.1)
    c = s.on(t[None], .038)[0]; s.ball(c, .084, axis=nz(np.array([0, 1., -.45])), squash=.80, pic='curl', m=32, n=16, swirl=0, groove=0, rough=.10, knob=.010, rep=8, grow=.5)
def rows(s, h):
    """cornrows straight back into a bun at the back of the crown"""
    from women import inside
    t = nz(np.array([0, .040, -.105])); lines = []; n = 19; hl = lambda a: nz(np.array([np.sin(a), np.interp(abs(a), [0, .7, 1.3, 1.7, 2.2, 3.1], [.55, .50, .12, -.25, -.95, -1.3]), np.cos(a)]))
    for i in range(n):
        q0 = (i - (n - 1) / 2) / ((n - 1) / 2); a = np.sign(q0) * 3.0 * abs(q0) ** 1.05; f = hl(a); m = nz(np.array([np.sin(min(1.45, abs(a) * .95)) * np.sign(q0), np.cos(min(1.45, abs(a) * .95)) + .05, -.12])); m = m if abs(a) < 1.7 else nz(f * .5 + t * .5 + np.array([np.sign(q0) * .25, 0, 0])); u = np.linspace(0, 1, 90)[:, None]; D = nz((1 - u) ** 2 * f + 2 * u * (1 - u) * m * 1.25 + u * u * t); Q = s.on(D, .0022); F = inside(h, Q, **s.kw); k = np.where(F > .003)[0]
        if not len(k): continue
        Q = Q[k[0]:]; sl = np.concatenate([[0], np.linalg.norm(np.diff(Q, axis=0), axis=1).cumsum()]); q = np.linspace(0, sl[-1], 13); Q = np.stack([np.interp(q, sl, Q[:, c]) for c in range(3)], 1); lines.append(Q); s.tube(Q, .0076 * np.interp(np.linspace(0, 1, 13), [0, .1, .7, 1], [.35, 1, .95, .55]), 6, 'braid', loose=np.zeros(13), down=0., flat=.9)
    s.partings(lines, w=.0019, k=.8); c = s.on(t[None], .024)[0]; s.ball(c, .040, axis=t, squash=.72, pic='braid', m=24, n=9, swirl=1.6, groove=.16, ring=6, grow=.2)

def low_bun(s, h):
    """a centre parting, smoothed down over the ears into a bun at the nape"""
    tie = (0, -.050, -.10); s.drawn([(-1, tie), (1, tie)], -38, m=46, thick=.0095, comb=.0030, groove=.0008, grow=.05); c = s.on(np.array([tie]), .022)[0]; s.ball(c, .042, axis=nz(np.array([0, -.15, -1.])), squash=.72, m=26, n=9, swirl=1.7, groove=.14, ring=5, grow=.3)

def plaits(s, h):
    """a centre parting and two plaits, forward over her shoulders"""
    s.drawn([(k, (k * .062, -.055, -.062)) for k in (-1, 1)], -124, m=48, thick=.0085, fat=.0, comb=.0030, groove=.0008, grow=.05)
    s.wisps(((1.06, .095, .008), (1.27, .060, .005), (-1.05, .085, .008), (-1.27, .062, .005)))
    for side in (-1, 1):
        root = s.on(np.array([[side * .062, -.055, -.062]]), .004)[0]; P = [root, root + [side * .012, -.016, .000]]; p = P[-1]
        for i in range(11): p = s.clear(p + np.array([side * (.005 if i < 3 else -.003), -.026, .013 if i < 5 else .003]), .034); P.append(p)
        o = nz(root - h.c0); P = np.array([root - o * .022, root - o * .006] + P[1:])   # (its top is inside the gathered hair, not a blunt end under it)
        k0 = np.linspace(0, 1, len(P)); k = np.linspace(0, 1, 22); P = np.stack([np.interp(k, k0, P[:, c]) for c in range(3)], 1); s.tube(P, .0205 * np.interp(k, [0, .1, .8, .88, .92, 1], [.75, 1, .78, .5, .7, .25]) * (.86 + .22 * np.abs(np.sin(np.arange(22) * np.pi / 3 + .5))), 7, 'braid', loose=sm(.1, 1, k), flat=.85)

def crop(s, h):
    """short, swept up and across from the front, soft at the sides, close at the nape"""
    fr = lambda a: np.exp(-((a - .1) / .75) ** 2); w = lambda a, T, f, D: np.stack([.016 * fr(a) * sm(.03, .13, T), .020 * fr(a) * np.sin(np.pi * np.clip(T / T[-1], 0, 1)) ** .8, .004 * fr(a) * sm(.3, .9, T / T[-1])], 1)
    s.sheet(pole(-.034, .112, -.030), m=88, n=14, thick=.021, lift=lambda a, t: (.45 + .55 * sm(0, .25, t)) * (1 - .72 * np.exp(-((abs(a) - 1.25) / .50) ** 2) * sm(.22, .7, t)) * (1 - .35 * np.exp(-(a / .8) ** 2) * sm(.8, 1, t)), groove=.0075, comb=.0016, clumps=19, inner=1, edge=.028, tuck=.0020, rough=.0014, wave=w, grow=1., fade=(-.085, .015))

def pixie(s, h):
    """a soft pixie: a swept fringe, longer pieces in front of the ears and down the nape"""
    w = lambda a, T, f, D: np.stack([.022 * np.exp(-(a / .9) ** 2) * sm(.05, .17, T), 0 * T, 0 * T], 1)
    hem = lambda a: np.where((a > -.75) & (a < 1.0), .044 + .008 * np.sin(a * 11) - .012 * a, np.where((np.abs(a) > .98) & (np.abs(a) < 1.42), -.040 + .014 * np.sin(a * 17), np.where(np.abs(a) > 2.25, -.092 + .008 * np.sin(a * 15), np.nan)))
    s.sheet(pole(-.040, .110, -.018), m=88, n=14, thick=.020, lift=lambda a, t: .35 + .65 * sm(0, .2, t), hem=hem, groove=.0050, comb=.0022, clumps=21, inner=1, edge=.036, rough=.0012, wave=w, grow=.12, fade=(-.05, .055), skirt=.5, turnIn=.014)

def natural(s, h):
    """a short natural afro, round, close at the sides"""
    s.sheet(pole(0, .115, -.02), m=58, n=21, thick=.036, groove=0, clumps=1, pic='curl', rep=9, inner=1, edge=.040, rough=.004, knob=.0075, grow=1., fade=(-.02, .105))

LOOKS = {
    # the players
    'w4': dict(face='h1', body='w1', size=1.06, seed=4, ears=.074, hair=box_braids, on=dict(res=.9), shape=dict(slim=.10, wide=-.004, chin=-.003, nose=.0015, noseLen=-.003, lips=.002, lipH=1.05, eyeH=.95, eyeW=1.04, brow=-.002, cheek=.002, tilt=.0016, smile=.0012, forehead=.003), paint=dict(brow=(.0028, .007, .0), lipK=.4, lip=(.92, .66, .68))),
    'w5': dict(face='h5', body='w1', size=1.03, seed=5, ears=.074, on=dict(px=.010, cover=1, low=.03), hair=long_loose, shape=dict(slim=.07, wide=-.002, nose=-.0015, noseLen=-.002, lips=.002, lipH=1.3, mouthW=.92, eyeW=1.05, eyeH=.98, brow=-.002, tilt=.0022, bridge=-.003, cheekFat=.003), paint=dict(brow=(.0024, .0045, .0005), lipK=.45)),
    'w6': dict(face='w1', body='w1', size=1.06, seed=6, hair=puff, on=dict(cover=1), shape=dict(wide=.003, nose=.0030, noseLen=-.003, lips=.003, lipH=1.25, eyeH=1.12, eyeW=1.08, cheekFat=.004, chin=-.003, jawUp=.002, forehead=.004), paint=dict(brow=(.0030, .006, .001), lipK=.45, lip=(.95, .68, .70))),
    'w7': dict(face='h2', body='w1', size=1.03, seed=7, line=dict(swept=1), hair=ponytail, on=dict(cover=1), shape=dict(slim=.12, wide=-.005, chin=.001, nose=-.003, noseLen=-.004, lips=.0015, lipH=1.25, eyeH=1.02, eyeW=1.03, brow=-.003, tilt=.0014, bridge=.001), paint=dict(brow=(.0023, .006, .001), lipK=.45, freckles=.8)),
    'w8': dict(face='h4', body='w1', size=1.05, seed=8, ears=.074, on=dict(px=-.012, cover=1, low=.03), hair=curls, shape=dict(slim=.10, wide=-.002, chin=-.004, nose=.001, noseLen=-.003, lips=.003, lipH=1.4, eyeH=1.15, eyeW=1.08, brow=-.003, cheek=.003, tilt=.0010), paint=dict(brow=(.0031, .006, .0015), lipK=.5, lip=(1., .72, .74))),
    'w9': dict(face='h6', body='w1', size=1.02, seed=9, line=dict(burn=0), hair=plaits, on=dict(res=.9), shape=dict(slim=.15, wide=-.002, chin=-.006, nose=-.0015, noseLen=-.004, lips=.002, lipH=1.35, eyeH=1.10, eyeW=1.08, brow=-.003, cheek=.002, cheekFat=.004, tilt=.0012), paint=dict(brow=(.0028, .005, .0005), lipK=.45)),
    # managers and coaches
    'w10': dict(face='h1', body='w1', size=1.05, seed=10, hair=rows, on=dict(res=.85), shape=dict(slim=.05, wide=.002, chin=.004, nose=.0005, noseLen=.003, lips=.001, lipH=1.0, eyeH=.84, eyeW=1.0, brow=-.001, cheek=.003, tilt=.0004, bridge=.003, cheekFat=-.003), paint=dict(brow=(.0024, .008, .002), lipK=.45, lip=(.95, .60, .64))),
    'w11': dict(face='w1', body='w1', size=1.07, seed=11, ears=.074, on=dict(px=.026, cover=1, low=.03), hair=wavy_bob, shape=dict(wide=-.002, chin=.004, nose=-.0005, noseLen=.004, lips=.001, lipH=1.1, eyeH=1.0, brow=.001, bridge=.004, cheekFat=-.002), paint=dict(brow=(.0034, .005, .0), lipK=.5, lip=(1., .66, .68))),
    'w12': dict(face='w2', body='w2', size=1.0, seed=12, hair=crop, on=dict(cover=1), shape=dict(slim=.03, chin=.002, nose=-.001, noseLen=.002, lipH=.85, eyeH=1.12, brow=-.001, cheekFat=-.003), paint=dict(brow=(.0022, .004, .001), lipK=.2, lash=.0008)),
    # staff
    'w13': dict(face='h6', body='w2', size=1.0, seed=13, ears=.074, on=dict(px=-.030, cover=1, low=.03), hair=grey_bob, shape=dict(slim=.08, wide=-.004, chin=.001, nose=.0020, noseLen=.003, bridge=.004, lips=.0015, lipH=1.25, eyeH=1.12, eyeW=1.04, brow=-.004, cheek=.002, cheekFat=.002), paint=dict(brow=(.0022, .006, .001), lipK=.45)),
    'w14': dict(face='h2', body='w1', size=1.06, seed=14, hair=low_bun, on=dict(atlas=(576, 640)), shape=dict(slim=.08, wide=.000, chin=-.004, nose=.0005, noseLen=.001, lips=.003, lipH=1.35, mouthW=.95, eyeH=.96, eyeW=1.10, brow=-.002, tilt=.0018, bridge=.004, cheekFat=.003), paint=dict(brow=(.0034, .006, -.001), lash=.0014, lipK=.5, lip=(.95, .66, .68))),
    'w15': dict(face='h4', body='w1', size=1.03, seed=15, hair=pixie, on=dict(cover=1), shape=dict(slim=.22, wide=-.006, chin=-.005, nose=-.0025, noseLen=-.001, lips=.002, lipH=1.45, cheek=.004, eyeH=1.0, eyeW=1.02, brow=-.002, tilt=.0022, bridge=.001, cheekFat=.002), paint=dict(brow=(.0024, .007, .002), lash=.0014, lipK=.65, lip=(1., .60, .62))),
    'w16': dict(face='h5', body='w1', size=1.04, seed=16, ears=.074, hair=locs, on=dict(res=.85), shape=dict(slim=.02, wide=.004, chin=.001, nose=.0050, noseLen=.001, lips=.004, lipH=1.45, mouthW=1.06, eyeW=1.02, eyeH=1.08, brow=-.001, cheek=.003, cheekFat=.001, tilt=.0004, bridge=.001), paint=dict(brow=(.0030, .008, .001), lipK=.45, lip=(.92, .60, .64))),
    'w17': dict(face='h2', body='w2', size=1.0, seed=17, hair=natural, on=dict(cover=1), shape=dict(slim=.05, wide=.002, chin=-.003, nose=.0045, noseLen=-.001, lips=.004, lipH=1.35, eyeH=.88, eyeW=1.02, brow=-.002, cheek=.003, cheekFat=.004), paint=dict(brow=(.0026, .006, .001), lipK=.4, lip=(.92, .66, .68))),
}
