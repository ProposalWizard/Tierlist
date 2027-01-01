"""The six men, carved. Run: python pieces.py OUT.json [name]   (about a minute). pack.mjs turns OUT into the game's file.
Each man is one block of wood on a turned foot, and a trim (gold leaf in the game). What he does shows in his outline:
keeper: arms up, huge gloves · stopper: square, arms folded · winger: leaning, swept wings · playmaker: tall, points the pass
trickster: a jester's cap · striker: fist in the air, crown of hair."""
import sys, json, base64, numpy as np
from carve import *
FOOT = [(.36, 0), (.375, .02), (.375, .075), (.345, .095), (.325, .10), (.33, .125), (.30, .155), (.255, .172), (.262, .19), (.225, .212), (.18, .235)]
def foot(k=1, waist=.15, top=.36): return turned([(r * k, y) for r, y in FOOT] + [(waist * 1.02, .28), (waist, top)], .008)
def band(k=1): return ring(.098, .345 * k, .021)
def head(y, z=.0, r=.15, jaw=.9): return join(egg((0, y, z), (r * .94, r * 1.06, r)), egg((0, y - r * .5, z + r * .22), (r * .62 * jaw, r * .6, r * .66)), k=.05)
def face(y, z, r=.15):  # nose, brow, ears
    return join(egg((0, y - .012, z + r * 1.0), (.021, .036, .03)), limb((-.066, y + .035, z + r * .86), (.066, y + .035, z + r * .86), .015), mirror(egg((r * .95, y - .008, z), (.02, .034, .026))), k=.012)
def eyes(y, z, r=.15): return mirror(ball((.047, y + .006, z + r * .985), .0175))
DIGIT = {"1": [(-.018, .05, .014, .075), (.014, .075, .014, -.075)], "5": [(.04, .075, -.036, .075), (-.036, .075, -.04, .008), (-.04, .008, .02, .018), (.02, .018, .042, -.03), (.042, -.03, .012, -.074), (.012, -.074, -.042, -.066)], "7": [(-.042, .075, .042, .075), (.042, .075, -.012, -.075)],
         "8": [(-.03, .045, 0, .075), (0, .075, .03, .045), (.03, .045, 0, .008), (0, .008, -.03, .045), (0, .008, .038, -.035), (.038, -.035, 0, -.075), (0, -.075, -.038, -.035), (-.038, -.035, 0, .008)], "9": [(.036, .03, .01, .075), (.01, .075, -.036, .045), (-.036, .045, -.012, .002), (-.012, .002, .036, .03), (.036, .03, .01, -.075)], "0": [(-.034, .03, 0, .075), (0, .075, .034, .03), (.034, .03, .034, -.03), (.034, -.03, 0, -.075), (0, -.075, -.034, -.03), (-.034, -.03, -.034, .03)]}
def number(body, n, y, k=1., x0=0, sides=(1, -1)):
    """his shirt number, standing a hair proud of his chest and his back"""
    seg = [(x + (i - (len(n) - 1) / 2) * .095, a, X + (i - (len(n) - 1) / 2) * .095, b) for i, c in enumerate(n) for x, a, X, b in DIGIT[c]]
    def f(p):
        d = np.full(p.shape[:-1], 9.)
        for s in sides:
            q = np.stack([(p[..., 0] - x0) * s, p[..., 1] - y], -1)
            for x, a, X, b in seg: A, B = V(x, a) * k, V(X, b) * k; e = B - A; h = np.clip(((q - A) @ e) / (e @ e), 0, 1); d = np.minimum(d, np.maximum(np.linalg.norm(q - A - h[..., None] * e, axis=-1) - .0155 * k, -p[..., 2] * s))
        return np.maximum(d, body(p) - .011)
    return f
def collar(y, R=.082, z=0, x=0): return ring(y, R, .024, x, z, .8)
def keeper():
    b = join(foot(1.04, .17), egg((0, .52, 0), (.205, .22, .15)), egg((0, .60, .0), (.25, .11, .135)), k=.07)
    b = join(b, mirror(bend([(.21, .625, 0), (.345, .66, .02), (.375, .86, .035)], [.078, .066, .055])), k=.045)
    b = join(b, limb((0, .66, 0), (0, .74, .0), .07), k=.04); b = join(b, collar(.70), mirror(limb((.318, .652, .015), (.340, .659, .02), .083)), k=.012); b = join(b, head(.845), k=.02)
    b = join(b, egg((0, .905, -.022), (.142, .10, .142)), k=.012); b = join(b, face(.835, 0), k=.02); b = cut(b, eyes(.835, 0), k=.008)
    glove = join(egg((.385, .985, .04), (.092, .10, .05)), *[limb((.385 + dx, 1.02, .04), (.385 + dx * 1.55, 1.125 - abs(dx) * .35, .045), .031, .028) for dx in (-.055, 0, .055)], limb((.33, .975, .045), (.265, 1.02, .055), .032, .028), k=.022)
    return b, join(number(b, '1', .555, 1.25), mirror(glove), mirror(ring(.895, .058, .018, .379, .037, 1.3)), band(1.04), k=.004)
def stopper():
    b = join(foot(1.1, .22, .34), box((0, .515, 0), (.27, .205, .165), .085), k=.07)
    b = join(b, box((0, .645, -.01), (.315, .10, .155), .09), k=.05)
    b = join(b, mirror(limb((.30, .64, .0), (.305, .47, .07), .092, .082)), limb((-.30, .46, .08), (.16, .525, .205), .075, .062), limb((.30, .46, .08), (-.16, .445, .20), .075, .062), k=.022)
    b = join(b, limb((0, .70, 0), (0, .77, 0), .10), k=.05); b = join(b, collar(.745, .115), k=.012); b = join(b, box((0, .865, .005), (.128, .125, .144), .062), egg((0, .80, .05), (.10, .075, .10)), k=.03)
    b = join(b, box((0, .975, -.008), (.135, .035, .135), .02), k=.008); b = join(b, face(.86, -.005), k=.02); b = cut(b, eyes(.86, -.004), k=.008)
    arm = both(ring(.565, .094, .026, .303, .032, 1.8), lambda p: -p[..., 0] - .0)
    return b, join(number(b, '5', .555, 1.35, sides=(-1,)), band(1.1), arm, k=.004)
def winger():
    lean = lambda f: turn(f, "x", 17, (0, .30, 0))
    t = join(egg((0, .54, .0), (.165, .22, .125)), egg((0, .645, 0), (.20, .09, .12)), k=.07)
    t = join(t, limb((.19, .65, 0), (.285, .53, -.13), .062, .05), limb((.285, .53, -.13), (.27, .60, -.27), .05, .042), limb((-.19, .65, 0), (-.25, .50, .06), .062, .05), limb((-.25, .50, .06), (-.17, .56, .215), .05, .044), k=.03)
    t = join(t, limb((0, .70, 0), (0, .77, .01), .062), k=.04); t = join(t, collar(.735, .075), k=.012); t = join(t, head(.865, .02, .144), k=.02)
    hair = join(egg((0, .925, .0), (.132, .085, .135)), *[limb((dx, .955 - abs(dx) * .4, -.05), (dx * 1.35, .985 - abs(dx) * .7, -.27), .05, .012) for dx in (-.085, 0, .085)], k=.022)
    t = join(t, hair, k=.01); t = join(t, face(.855, .02, .144), k=.02); t = cut(t, eyes(.855, .02, .144), k=.008)
    b = join(foot(1, .145), lean(t), k=.07)
    # the wings: three long feathers a side, swept back and up off his shoulder blades
    w = mirror(join(*[egg((.155 + i * .035, .80 - i * .105, -.265 + i * .012), (.028, .062, .235 - i * .035), spin("x", 30 - i * 11) @ spin("y", 16 + i * 6)) for i in range(3)], k=.016))
    return b, join(lean(number(t, '7', .53, 1.1)), lean(w), band(), k=.004)
def playmaker():
    b = join(foot(.97, .125, .42), egg((0, .62, 0), (.145, .27, .11)), egg((0, .765, 0), (.185, .085, .11)), k=.07)
    b = join(b, bend([(.17, .775, 0), (.30, .80, .16), (.415, .845, .30)], [.06, .05, .038]), bend([(-.17, .775, 0), (-.265, .64, .0), (-.155, .54, .055)], [.06, .05, .045]), k=.035)
    b = join(b, egg((.45, .858, .335), (.052, .032, .052), None), limb((.45, .862, .335), (.52, .895, .405), .019, .015), limb((.43, .875, .335), (.425, .925, .33), .016, .014), k=.018)
    b = join(b, limb((0, .82, 0), (0, .925, 0), .056), k=.04); b = join(b, collar(.85, .07), limb((.262, .792, .115), (.285, .797, .143), .068), k=.012); b = join(b, turn(head(1.02, .0, .14), "y", -38), k=.02)
    hair = join(egg((0, 1.075, -.02), (.128, .085, .13)), egg((0, 1.03, -.075), (.115, .10, .07)), ball((0, 1.165, -.075), .062), k=.02)
    b = join(b, turn(hair, "y", -38), k=.012); b = join(b, turn(face(1.01, 0, .14), "y", -38), k=.02); b = cut(b, turn(eyes(1.01, 0, .14), "y", -38), k=.008)
    arm = turn(ring(.70, .062, .021, -.226, .0, 2.0), "z", 0)
    return b, join(number(b, '10', .635, 1.05), band(.97), arm, turn(ring(1.115, .05, .017, 0, -.06), "y", -38), k=.004)
def trickster():
    b = join(foot(1, .14), egg((-.02, .50, 0), (.165, .19, .13)), egg((.025, .63, 0), (.195, .10, .14)), k=.08)
    b = join(b, bend([(.20, .65, 0), (.335, .575, .07), (.375, .70, .15)], [.06, .05, .042]), bend([(-.15, .625, 0), (-.29, .54, .05), (-.37, .43, .11)], [.06, .05, .042]), k=.035)
    b = join(b, egg((.385, .735, .165), (.05, .05, .035)), egg((-.392, .405, .125), (.05, .05, .035)), k=.02)
    b = join(b, limb((.03, .70, 0), (.03, .78, .0), .06), k=.04); T = lambda f: turn(f, "z", -7, (.03, .75, 0))
    mv = lambda f: (lambda p: f(p - V(.03, 0, 0))); hd = mv(head(.86, .0, .144)); b = join(b, T(hd), k=.02); b = join(b, T(mv(face(.85, 0, .144))), k=.02); b = cut(b, T(mv(eyes(.85, 0, .144))), k=.008)
    cap = join(egg((.03, .925, -.012), (.146, .098, .146)), bend([(.10, .97, 0), (.215, 1.12, 0), (.345, 1.085, .0), (.375, .985, .0)], [.085, .066, .042, .022]), bend([(-.04, .97, 0), (-.155, 1.12, 0), (-.285, 1.085, 0), (-.315, .985, 0)], [.085, .066, .042, .022]), bend([(.03, 1.0, -.04), (.03, 1.13, -.13), (.03, 1.08, -.26), (.03, .97, -.285)], [.085, .064, .042, .022]), k=.035)
    b = join(b, T(cap), k=.008); bells = join(ball((.38, .945, 0), .046), ball((-.32, .945, 0), .046), ball((.03, .93, -.29), .046), k=.003)
    ruff = join(*[ball((.03 + .125 * np.cos(a), .725, .105 * np.sin(a)), .04) for a in np.linspace(0, 2 * np.pi, 10)[:-1]], k=.02)
    return b, join(T(bells), T(ring(.885, .136, .017, .03, .0, 1.2)), ruff, number(b, '8', .535, 1.05), band(), k=.004)
def striker():
    b = join(foot(1.02, .15, .40), egg((0, .60, 0), (.175, .27, .13)), egg((0, .745, .01), (.225, .10, .13)), k=.07)
    b = join(b, bend([(.205, .765, 0), (.275, .92, .01), (.262, 1.13, .02)], [.068, .058, .05]), bend([(-.205, .755, 0), (-.335, .63, -.02), (-.195, .535, .03)], [.068, .056, .05]), k=.035)
    fist = join(box((.262, 1.215, .025), (.062, .06, .058), .034), limb((.215, 1.19, .06), (.29, 1.2, .085), .024), k=.015); b = join(b, fist, k=.02)
    b = join(b, limb((0, .81, 0), (0, .90, 0), .068), k=.04); b = join(b, collar(.845, .08), limb((.268, .90, .008), (.274, .925, .01), .074), limb((-.285, .68, -.012), (-.305, .66, -.015), .073), k=.012); b = join(b, head(.995, .01, .135), k=.02)
    hair = join(ring(1.055, .098, .045, 0, -.005, 1.2), *[limb((.098 * np.cos(a), 1.07, -.005 + .098 * np.sin(a)), (.142 * np.cos(a), 1.205, -.005 + .142 * np.sin(a)), .046, .008) for a in np.linspace(0, 2 * np.pi, 8)[:-1] + .22], egg((0, 1.06, -.02), (.12, .06, .12)), k=.014)
    b = join(b, face(.985, .01), k=.02); b = cut(b, eyes(.985, .01), k=.008)
    return b, join(number(b, '9', .625, 1.2), hair, band(1.02), ring(1.12, .058, .02, .264, .018, 1.4), k=.004)
MEN = dict(keeper=keeper, stopper=stopper, winger=winger, playmaker=playmaker, trickster=trickster, striker=striker)
def pack(P, N, A, F): b = lambda a: base64.b64encode(a.tobytes()).decode(); return dict(p=b(P.astype("<f4")), n=b(N.astype("<f4")), a=b(A.astype("<f4")), f=b(F.astype("<u4")))
def seams():
    """the ball: twelve five-sided patches cut into it"""
    g = (1 + 5 ** .5) / 2; I = np.array([(0, a, b * g) for a in (1, -1) for b in (1, -1)] + [(a, b * g, 0) for a in (1, -1) for b in (1, -1)] + [(b * g, 0, a) for a in (1, -1) for b in (1, -1)], float); I /= np.linalg.norm(I[0]); R = .15
    def f(p):
        r = np.linalg.norm(p, axis=-1); u = p / np.maximum(r, 1e-6)[..., None]; c = np.sort(u @ I.T, -1); pent = np.arccos(np.clip(c[..., -1], -1, 1)); a = np.abs(pent - .36); e = np.where(pent > .36, np.arccos(np.clip(c[..., -2], -1, 1)) - pent, 9); return r - R + .012 * np.exp(-(np.minimum(a, e * .55) / .045) ** 2)
    return f
if __name__ == "__main__":
    out = {}; only = sys.argv[2:]
    for n, f in MEN.items():
        if only and n not in only: continue
        b, t = f(); whole = lambda p: np.minimum(b(p), t(p)); lo, hi = (-.6, -.03, -.55), (.62, 1.36, .56); out[n] = dict(body=pack(*mesh(b, lo, hi, sky=whole)), trim=pack(*mesh(t, lo, hi, .01, sky=whole))); print(n, flush=True)
    if not only or "ball" in only: out["ball"] = dict(trim=pack(*mesh(seams(), (-.18,) * 3, (.18,) * 3, .006, sky=lambda p: np.linalg.norm(p, axis=-1) - .15)))
    json.dump(out, open(sys.argv[1], "w"))
