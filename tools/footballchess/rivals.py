"""The eight regulars, carved from the waist up, each leaning on the table with both hands. Run: python rivals.py OUT.json [name]
Then: node pack.mjs OUT.json --tools=<tools> --to=rivals.glb. One mesh for each colour of each man; the colours are in components/footballchess/rivals.ts."""
import sys, json
from carve import *
from pieces import pack
def flat(f): return lambda p: np.maximum(f(p), -p[..., 1])   # he stops at the table
def body(w=1., d=1., h=.56):
    t = join(egg((0, .20, -.02), (.37 * w, .42, .26 * d)), egg((0, h - .03, -.02), (.42 * w, .15, .21 * d)), k=.1)
    return flat(join(t, mirror(bend([(.38 * w, h - .03, -.01), (.50 * w, .25, .10), (.27 * w, .09, .38)], [.125 * d, .11 * d, .085])), k=.05))
def hands(w=1.): return flat(mirror(join(egg((.235 * w, .085, .435), (.088, .07, .10)), *[limb((.19 * w + i * .042, .085, .47), (.165 * w + i * .046, .05, .565), .03, .025) for i in range(3)], k=.02)))
def skull(y, r=.25, z=.03, jaw=1.): return join(egg((0, y, z), (r * .92, r * 1.04, r * .96)), egg((0, y - r * .52, z + r * .16), (r * .66 * jaw, r * .55, r * .72)), limb((0, y - r * .8, z - .03), (0, .55, -.01), r * .42), mirror(egg((r * .92, y - .02, z), (r * .15, r * .25, r * .2))), k=.05)
def nose(y, r, z, k=1.): return egg((0, y - r * .1, z + r * 1.0), (r * .17 * k, r * .22 * k, r * .22 * k))
def eye(y, r=.25, z=.03, dx=.36, s=1.): return mirror(egg((r * dx, y + r * .10, z + r * .87), (r * .105 * s, r * .15 * s, r * .07)))
def brow(y, r, z, t=.1, up=.0, k=.055): return mirror(limb((r * .2, y + r * .36 - up, z + r * .93), (r * .58, y + r * .36 + up, z + r * .78), r * k * 1.6, r * k))
def smile(y, r, z, w=.34, drop=.08, x=0): return bend([(x + r * w * a, y - r * (.48 + drop * (1 - a * a)), z + r * (.93 - .16 * a * a)) for a in np.linspace(-1, 1, 7)], [r * .045] * 7)
def specs(y, r, z, R=.27):
    def rim(s): return lambda p: np.hypot(np.hypot(p[..., 0] - s * r * .37, p[..., 1] - y - r * .1) - r * R, p[..., 2] - z - r * 1.02) - r * .042
    return join(rim(1), rim(-1), limb((-r * .1, y + r * .12, z + r * 1.03), (r * .1, y + r * .12, z + r * 1.03), r * .04), mirror(limb((r * .64, y + r * .1, z + r * 1.0), (r * .95, y + r * .1, z + r * .1), r * .036)), k=.006)
def cap(y, r, z, over=1.06, line=.2): a = egg((0, y, z), (r * .98 * over, r * 1.1 * over, r * 1.02 * over)); return lambda p: np.maximum(a(p), y + r * line - p[..., 1])
at = lambda f, x, y=0, z=0: (lambda p: f(p - V(x, y, z)))
def less(a, b): return lambda p: np.maximum(a(p), -b(p))

def ned():
    y, r, z = .93, .27, .04; peak = lambda p: np.maximum(egg((.0, y + .10, z + .30), (.21, .045, .24))(p), -p[..., 1] + y + .08)
    hat = turn(join(cap(y, r, z, 1.09, .34), peak, ball((0, y + .32, z), .03), k=.02), "y", 34)
    return dict(skin=join(skull(y, r, z, .95), nose(y, r, z, .8), hands(.85), mirror(egg((r * 1.0, y - .01, z), (.05, .075, .045))), k=.015), cloth=body(.82, .85, .52), hat=hat, hair=join(*[limb((dx, y + .11, z + .22), (dx * 1.5, y + .05, z + .275), .035, .012) for dx in (-.15, -.10, -.05)], mirror(egg((.22, y + .03, z - .06), (.05, .10, .12))), k=.02), ink=join(eye(y, r, z, .36, 1.15), smile(y, r, z, .42, .16), k=.002))
def doreen():
    y, r, z = .96, .25, .03; rows = [(y + .30, .0, 1), (y + .25, .15, 6), (y + .14, .235, 9), (y + .0, .255, 9)]
    curl = join(cap(y, r, z, 1.07, .25), *[egg((R * np.cos(a), Y, z - .03 + R * np.sin(a)), (.068, .06, .068)) for Y, R, n in rows for a in (np.linspace(0, 2 * np.pi, n + 1)[:-1] + Y * 3) if not (Y < y + .05 and np.sin(a) > -.05) and not (Y < y + .2 and np.sin(a) > .72)], k=.012)
    cup = both(turned([(.045, .02), (.05, .035), (.085, .07), (.105, .17), (.112, .19)], .008, .02, .50), lambda p: -egg((.02, .20, .50), (.09, .10, .09))(p)); cup = join(cup, lambda p: np.hypot(np.hypot(p[..., 0] - .145, p[..., 1] - .11) - .042, p[..., 2] - .50) - .014, turned([(.15, .0), (.16, .018)], .006, .02, .50), k=.006)
    return dict(skin=join(skull(y, r, z, .9), nose(y, r, z, .9), hands(1.1), k=.015), cloth=body(.98, 1, .54), hair=curl, cup=cup, ink=join(specs(y, r, z, .29), eye(y, r, z, .37, .8), smile(y, r, z, .32, .12), k=.002), pearl=join(*[ball((.155 * np.cos(a), .635 - .04 * np.sin(a), .0 + .17 * np.sin(a) + .02), .026) for a in np.linspace(.15, 3, 9)], k=.002))
def postman():
    y, r, z = .98, .245, .03; top = lambda p: np.maximum(egg((0, y + .24, z + .01), (.33, .115, .33))(p), -p[..., 1] + y + .17)
    hat = join(ring(y + .135, .243, .03, 0, z, 2.2), top, k=.03); peak = turn(lambda p: np.maximum(egg((0, y + .11, z + .22), (.215, .03, .19))(p), z + .12 - p[..., 2]), "x", 14, (0, y + .11, z + .2))
    return dict(skin=join(skull(y, r, z, .95), nose(y, r, z, 1.25), hands(), k=.015), cloth=body(.95, .95), hat=hat, gold=join(egg((0, y + .175, z + .31), (.05, .055, .02)), ring(y + .115, .262, .014, 0, z), *[ball((.0, h, .245 + (.3 - h) * .05), .024) for h in (.5, .38, .26)], k=.003), ink=join(peak, eye(y, r, z), k=.002), hair=join(mirror(bend([(.015, y - .085, z + .255), (.10, y - .115, z + .235), (.19, y - .075, z + .17), (.215, y - .025, z + .15)], [.042, .046, .03, .014])), brow(y, r, z, .1, .01, .07), mirror(egg((.225, y + .02, z - .03), (.03, .09, .08))), k=.02), strap=both(fat(body(.95, .95), .016), lambda p: np.abs((p[..., 0] * .78 + (p[..., 1] - .42) * .62)) - .045))
def clive():
    y, r, z = 1.04, .265, .06
    beard = less(join(egg((0, y - .13, z + .05), (.245, .17, .235)), egg((0, y - .25, z + .12), (.16, .15, .15)), k=.05), join(egg((0, y + .06, z + .14), (.19, .135, .2)), egg((0, y - .125, z + .30), (.085, .022, .08)), k=.01))
    return dict(skin=join(skull(y, r, z, 1.2), nose(y, r, z, 1.35), limb((0, .9, 0), (0, .6, -.02), .18), mirror(join(bend([(.55, .55, -.01), (.66, .27, .10), (.33, .10, .40)], [.165, .135, .10]), k=.02)), hands(1.25), brow(y, r, z, .1, -.02, .09), k=.03), cloth=flat(join(egg((0, .22, -.02), (.46, .44, .31)), egg((0, .55, -.02), (.47, .18, .25)), k=.1)), hair=beard, ink=eye(y, r, z, .34, .85), gold=ball((r * .95, y - .09, z + .02), .03))
def abara():
    y, r, z = .98, .235, .03
    wrap = join(cap(y, r, z, 1.10, .22), turn(join(ring(y + .20, .175, .085, 0, z - .03, 1.1), ring(y + .33, .135, .085, .01, z - .05, 1.1), egg((0, y + .44, z - .06), (.14, .09, .14)), k=.012), "x", -14, (0, y + .2, z)), k=.02)
    hoop = mirror(lambda p: np.hypot(np.hypot(p[..., 2] - z, p[..., 1] - y + .155) - .066, p[..., 0] - .245) - .016)
    return dict(skin=join(skull(y, r, z, .86), nose(y, r, z, .95), hands(.95), egg((0, y - .125, z + .21), (.07, .032, .035)), k=.012), cloth=body(.88, .9, .55), hat=wrap, gold=join(hoop, ring(.645, .135, .028, 0, .0, .9), ring(.685, .118, .024, 0, .0, .9), turn(ball((0, y + .24, z + .235), .035), "y", 0), k=.004), ink=join(eye(y, r, z, .38, 1.1), brow(y, r, z, .1, .015, .05), k=.002))
def twins():
    y, r, z = .95, .205, .04; L = lambda f, s: turn(at(f, s * .245), "z", -s * 9, (s * .245, .6, 0))
    one = join(skull(y, r, z, .9), nose(y, r, z, .9), k=.012); bob = less(join(egg((0, y + .03, z - .02), (.232, .245, .225)), mirror(egg((.165, y - .09, z - .02), (.085, .15, .14))), k=.03), join(box((0, y - .10, z + .20), (.145, .185, .20), .03), limb((0, y - .3, z), (0, y - .1, z), .12), k=.02))
    face1 = join(eye(y, r, z, .38, 1.2), smile(y, r, z, .36, .14), k=.002); face2 = join(eye(y, r, z, .38, 1.2), smile(y, r, z, .3, -.10), k=.002)
    bow = lambda s: join(ball((s * .13, y + .235, z + .08), .032), egg((s * .13 - .062, y + .25, z + .08), (.055, .045, .03)), egg((s * .13 + .062, y + .25, z + .08), (.055, .045, .03)), k=.01)
    return dict(skin=join(L(one, 1), L(one, -1), hands(1.25), k=.008), cloth=body(1.2, .95, .54), hair=join(L(bob, 1), L(bob, -1), k=.004), ink=join(L(face1, 1), L(face2, -1), k=.002), hat=join(L(bow(1), 1), L(bow(-1), -1), k=.002))
def professor():
    y, r, z = .98, .245, .03
    hair = join(mirror(join(egg((.235, y + .06, z - .05), (.085, .12, .13)), egg((.29, y + .0, z - .07), (.06, .08, .09)), egg((.27, y + .13, z - .09), (.06, .07, .08)), k=.02)), egg((0, y - .02, z - .15), (.24, .19, .13)), bend([(0, y - .18, z + .19), (0, y - .33, z + .20), (.01, y - .46, z + .19)], [.085, .06, .016]), mirror(bend([(.01, y - .085, z + .25), (.10, y - .12, z + .215)], [.03, .018])), brow(y, r, z, .1, .02, .085), k=.02)
    hat = turn(join(ring(y + .17, .18, .065, 0, z - .01, 1.2), egg((0, y + .19, z), (.215, .10, .215)), box((0, y + .285, z), (.335, .02, .335), .012, spin("y", 45)), k=.01), "z", -6, (0, y, z))
    tas = turn(join(ball((0, y + .31, z), .03), limb((0, y + .312, z), (.235, y + .305, z + .12), .012), limb((.235, y + .305, z + .12), (.245, y + .13, z + .135), .012), egg((.245, y + .10, z + .135), (.032, .06, .032)), k=.006), "z", -6, (0, y, z))
    return dict(skin=join(skull(y, r, z, .86), nose(y, r, z, 1.15), hands(.9), k=.015), cloth=body(.95, .95), hat=hat, gold=tas, hair=hair, ink=join(specs(y, r, z, .27), eye(y, r, z, .37, .75), k=.002))
def walter():
    y, r, z = .95, .255, .05
    beard = less(join(egg((0, y - .15, z + .08), (.245, .17, .21)), egg((0, y - .30, z + .13), (.20, .20, .15)), bend([(0, y - .36, z + .15), (.02, y - .55, z + .17)], [.13, .05]), mirror(egg((.215, y - .02, z - .01), (.05, .13, .10))), k=.05), egg((0, y + .05, z + .20), (.165, .125, .2)))
    tache = mirror(bend([(.02, y - .10, z + .285), (.12, y - .145, z + .26), (.22, y - .125, z + .20)], [.055, .05, .018]))
    hat = join(lambda p: np.maximum(turn(egg((0, y + .175, z + .03), (.315, .125, .345)), "x", 9, (0, y + .17, z))(p), y + .115 - p[..., 1] + (p[..., 2] - z) * -.05), egg((0, y + .125, z + .305), (.19, .035, .12)), ball((0, y + .315, z + .0), .03), k=.02)
    return dict(skin=join(skull(y, r, z, 1.), nose(y, r, z, 1.5), hands(), k=.015), cloth=body(1., 1., .54), hair=join(beard, tache, brow(y, r, z, .1, .0, .10), k=.012), hat=hat, ink=eye(y, r, z, .36, .8), scarf=join(ring(.655, .165, .07, 0, .01, .9), ring(.60, .20, .065, 0, .0, .9), flat(bend([(.16, .58, .20), (.20, .36, .31), (.19, .18, .33)], [.07, .062, .065])), k=.02))
ALL = dict(ned=ned, doreen=doreen, postman=postman, clive=clive, abara=abara, twins=twins, professor=professor, walter=walter)
if __name__ == "__main__":
    out = {}; only = sys.argv[2:]
    for n, f in ALL.items():
        if only and n not in only: continue
        parts = f(); whole = lambda p: np.min([q(p) for q in parts.values()], 0); lo, hi = (-.86, -.02, -.46), (.86, 1.62, .74)
        out[n] = {k: pack(*mesh(q, lo, hi, .0155 if k in ("cloth", "skin") else .012, sky=whole)) for k, q in parts.items()}; print(n, flush=True)
    json.dump(out, open(sys.argv[1], "w"))
