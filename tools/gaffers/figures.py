"""The Gaffers squad: who each figure is and what he is made of (see sculpt.py)."""
import numpy as np
from sculpt import *

BLACK, WHITE, DARK = "#17151c", "#f6f3ec", "#2b2733"
SKINS = dict(pale="#f3c9a8", fair="#eab58e", tan="#cf9264", brown="#9a6040", deep="#6b412c")
v = lambda *a: np.array(a, float)

def body(name, skin="fair", boots="#ff6a1f", bw=1.0, belly=1.0, head=1.0, hw=1.0, jaw=1.0, limb=1.0, foot=1.0, hand=1.0, sock=1.0, shirt=True, shorts=True, stripe=True, rfoot=None, neckw=1.0, kitK=KIT, trimK=TRIM, kitC=WHITE, trimC=WHITE, **p):
    g = Fig(name, **p); A = g.a; sk = SKINS[skin]; at = g.at
    sp, hips, chest = at("Spine"), at("Hips"), at("Spine01")
    g.sk = sk; g.H = at("Head") + v(0, 0, .012) * A; g.hs = head * 1.14 * A; g.hw = hw
    # shirt: a pear, with sleeves flowing out of it
    ch = ball(sp + v(0, -.02, .012) * A, v(.168 * bw, .125, .128) * A); bl = ball(hips + v(0, .10, .02) * A, v(.158 * bw * (.6 + .4 * belly), .125, .128 * (.45 + .55 * belly)) * A); hem = cone(hips + v(-.055 * bw, .005, .005) * A, hips + v(.055 * bw, .005, .005) * A, .152 * A, .152 * A)
    slv = []
    for S in ("Left", "Right"):
        a, b = at(S + "Arm"), at(S + "ForeArm"); slv.append(cone(a, a + (b - a) * .62, .074 * limb * A, .083 * limb * A))
    trunk = join(.07 * A, ch, bl, hem); shirtF = join(.045 * A, trunk, *slv)
    # flat hem and cuffs, so it reads as cloth
    shirtF = cut(shirtF, half((0, 1, 0), hips[1] - .04 * A), k=.012)
    TB = ["Hips", "Spine02", "Spine01", "Spine", "LeftShoulder", "LeftArm", "RightShoulder", "RightArm"]
    g.trunk, g.shirtF, g.TB = trunk, shirtF, TB
    if shirt:
        g.add(shirtF, kitC, kitK, TB, keep=.9)
        if stripe:
            g.stripe = [round(float(sp[1] - .035 * A), 4), .031 * A, round(.150 * bw * A, 4)]  # painted by the shader: always crisp
        for S, f in zip(("Left", "Right"), slv):
            a, b = at(S + "Arm"), at(S + "ForeArm"); ax = (b - a) / np.linalg.norm(b - a); g.add(ring(a + (b - a) * .66 + ax * .055 * A, .068 * limb * A, .017 * A, ax), trimC, trimK, [S + "Arm"], vox=.01)
        g.add(ring(at("neck") + v(0, -.018, .012) * A, .073 * neckw * A, .02 * A), trimC, trimK, ["Spine", "neck"], vox=.01)
    # neck and arms
    g.add(cone(at("neck") - v(0, .05, 0) * A, at("Head") + v(0, .06, 0) * A, .062 * neckw * A, .066 * neckw * A), sk, SKIN, ["neck", "Head", "Spine"])
    for S in ("Left", "Right"):
        a, b, c = at(S + "Arm"), at(S + "ForeArm"), at(S + "Hand"); d = (c - b) / np.linalg.norm(c - b); side = 1 if S == "Left" else -1
        g.add(join(.03 * A, cone(a, b, .05 * limb * A, .047 * limb * A), cone(b, c, .049 * limb * A, .042 * limb * A)), sk, SKIN, [S + "Arm", S + "ForeArm", S + "Hand"])
        h = c + d * .048 * A
        g.add(join(.022 * A, ball(h, v(.058, .068, .064) * hand * A), cone(h + v(-side * .012, .0, .035) * hand * A, h + v(-side * .03, -.028, .062) * hand * A, .021 * hand * A, .019 * hand * A)), sk, SKIN, [S + "Hand"], vox=.011)
    # shorts, legs, socks, boots
    lg = [cone(at(S + "UpLeg") + v(0, .02, 0) * A, at(S + "UpLeg") * .22 + at(S + "Leg") * .78 + v(0, .0, .0), .092 * limb * A, .101 * limb * A) for S in ("Left", "Right")]
    if shorts:
        sF = join(.03 * A, ball(hips + v(0, -.02, .005) * A, v(.128 * bw, .09, .108 * (.5 + .5 * belly)) * A), *lg); y0 = (at("LeftUpLeg") * .16 + at("LeftLeg") * .84)[1]
        g.add(cut(sF, half((0, 1, 0), y0), k=.012), trimC, trimK, ["Hips", "LeftUpLeg", "RightUpLeg"], keep=.9)
    for S in ("Left", "Right"):
        a, b, c = at(S + "UpLeg"), at(S + "Leg"), at(S + "Foot"); side = 1 if S == "Left" else -1; F = foot * 1.14 * (rfoot or 1 if S == "Right" else 1)
        g.add(join(.03 * A, cone(a, b, .066 * limb * A, .058 * limb * A), cone(b, c, .058 * limb * A, .05 * limb * A)), sk, SKIN, [S + "UpLeg", S + "Leg", S + "Foot"])
        t = b + (c - b) * (1 - .82 * sock)
        g.add(join(.02 * A, cone(t, c, .07 * limb * A, .06 * limb * A)), kitC, kitK, [S + "Leg", S + "Foot"])
        g.add(ring(t + v(0, .004, 0) * A, .058 * limb * A, .025 * A), trimC, trimK, [S + "Leg"], vox=.011)
        d = v(side * .30, 0, .955); d /= np.linalg.norm(d); base = v(c[0], 0, c[2])
        heel, toe = base + v(0, .062, 0) * F * A - d * .018 * A, base + v(0, .052, 0) * F * A + d * .125 * F * A
        up = join(.05 * F * A, ball(heel, .068 * F * A), ball(toe, v(.068, .056, .082) * F * A), cone(base + v(0, .07, 0) * A, c + v(0, .03, 0) * A, .062 * limb * A, .064 * limb * A))
        B = [S + "Foot"]
        g.add(cut(up, half((0, 1, 0), .022 * A)), boots, FIX, B, vox=.011, gloss=.75)
        g.add(both(shift(up, .009 * A), both(half((0, 1, 0), .024 * A), half((0, -1, 0), -.002))), WHITE, FIX, B, vox=.011, gloss=.5)
    # head
    H, h = g.H, g.hs; g.P = lambda x, y, z: H + v(x * hw, y, z) * h
    P = g.P
    g.skull = join(.06 * h, ball(P(0, .245, 0), v(.232 * hw, .235, .222) * h), ball(P(0, .125, .035), v(.172 * hw * jaw, .115 * (.6 + .4 * jaw), .165) * h))
    g.add(g.skull, sk, SKIN, ["Head"], keep=1.0)
    return g

HB = ["Head"]
def ears(g, s=1.0):
    for e in (-1, 1): g.add(join(.02 * g.hs, ball(g.P(e * .232, .205, -.005), v(.032, .055, .045) * s * g.hs)), g.sk, SKIN, HB, vox=.011)
def nose(g, r=(.038, .034, .04), y=.185, z=.232): g.add(ball(g.P(0, y, z), v(*r) * g.hs), g.sk, SKIN, HB, vox=.01)
def eyes(g, y=.25, gap=.082, r=(.054, .068, .032), pup=.03, look=(0, 0), lid=0, iris=None, z=.198):
    h = g.hs
    for e in (-1, 1):
        c = g.P(e * gap, y, z - abs(gap - .08) * .5); g.add(ball(c, v(*r) * h), WHITE, FIX, HB, vox=.009, gloss=.8)
        pc = c + v(-e * .010 + look[0], look[1], .0265) * h
        if iris: g.add(ball(pc - v(0, 0, .003) * h, v(pup * 1.4, pup * 1.6, .014) * h), iris, FIX, HB, vox=.007, gloss=.9)
        g.add(ball(pc, v(pup, pup * 1.25, .0145) * h), BLACK, FIX, HB, vox=.007, gloss=.95)
        g.add(ball(pc + v(.011, .017, .0125) * h, .0095 * h), WHITE, FIX, HB, vox=.005, gloss=1)
        if lid: g.add(both(shift(ball(c, v(*r) * h), .009 * h), half((e * -.25 * np.sign(lid), -1, 0), -(c[1] + (.030 - abs(lid) * .03) * h) + e * .25 * np.sign(lid) * -c[0])), g.sk, SKIN, HB, vox=.009)
def brows(g, col, y=.345, tilt=.02, w=.055, r=.017, gap=.085, z=.203):
    for e in (-1, 1): g.add(cone(g.P(e * (gap - w), y + tilt, z + .012), g.P(e * (gap + w), y - tilt, z - .02), r * g.hs, r * .8 * g.hs), col, FIX, HB, vox=.009)
def smile(g, y=.108, w=.062, up=.018, open_=0.0, z=.192, teeth=True):
    h = g.hs
    if open_:
        m = ball(g.P(0, y, z - .004), v(w, open_, .034) * h); g.add(both(m, half((0, 1, 0), g.P(0, y + open_ * .55, 0)[1])), "#5a1620", FIX, HB, vox=.008)
        if teeth: g.add(both(shift(m, .004 * h), both(half((0, 1, 0), g.P(0, y + open_ * .55, 0)[1]), half((0, -1, 0), -g.P(0, y + open_ * .15, 0)[1]))), WHITE, FIX, HB, vox=.007, gloss=.8)
        return
    pts = [g.P(t * w, y + up * t * t, z - .035 * t * t) for t in np.linspace(-1, 1, 7)]
    g.add(join(.004, *[cone(a, b, .0105 * h, .0105 * h) for a, b in zip(pts, pts[1:])]), "#7a2f2a", FIX, HB, vox=.007)
def tufts(g, col, pts, k=.05, clip=None, **kw):
    f = join(k * g.hs, *[ball(g.P(*q[:3]), (v(*q[3]) if hasattr(q[3], "__len__") else q[3]) * g.hs) for q in pts]); g.add(cut(f, clip) if clip else f, col, FIX, HB, gloss=.3, keep=1.35, **kw)
def cap_hair(g, col, front=.36, back=.12, side=.26, thick=.02, k=.02):
    """Close-cropped hair: the skull, a touch bigger, with a hairline."""
    h = g.hs; H = g.H
    f = shift(g.skull, thick * h)
    def line(P):
        z = (P[:, 2] - H[2]) / h; y = (P[:, 1] - H[1]) / h; x = np.abs(P[:, 0] - H[0]) / h
        t = np.clip((z + .12) / .3, 0, 1); t = t * t * (3 - 2 * t); lim = back + (side - back) * np.clip((z + .2) / .16, 0, 1) + (front - side) * t
        return (lim + .03 * np.clip(x / .2, 0, 1) * t - y) * h
    g.add(lambda P: -smin(-f(P), -line(P), k * h), col, FIX, HB, gloss=.25)
def band(g, col, y=.325, kind=FIX, r=.026, tail=True):
    h = g.hs; f = both(shift(g.skull, .026 * h), lambda P: np.abs(P[:, 1] - g.P(0, y, 0)[1] - (P[:, 2] - g.H[2]) * .12) - r * h); g.add(f, col, kind, HB, vox=.012)
    if tail:
        for e in (-1, 1): g.add(cone(g.P(e * .02, y - .02, -.25), g.P(e * .075, y - .12, -.32), .02 * h, .03 * h), col, kind, HB, vox=.011)
def wrist(g, S, col=WHITE, kind=FIX, r=.022):
    b, c = g.at(S + "ForeArm"), g.at(S + "Hand"); ax = (c - b) / np.linalg.norm(c - b); g.add(join(.01, *[ring(b + (c - b) * t, .037 * g.a, r * g.a, ax) for t in (.72, .86)]), col, kind, [S + "ForeArm"], vox=.011)

def whippet():
    g = body("whippet", "pale", "#19d3c5", bw=.86, belly=.75, limb=.86, leg=1.12, head=.98, foot=1.02); ears(g, 1.15); nose(g, (.03, .032, .05)); eyes(g, lid=0, look=(0, .004)); brows(g, "#b4461b", tilt=.022); smile(g, open_=.034)
    cap_hair(g, "#dd5a1e", front=.4, back=.1, side=.24, thick=.014)
    tufts(g, "#f06a22", [(0, .47, .13, .075), (.03, .52, .04, .078), (-.03, .535, -.06, .08), (.01, .52, -.17, .075), (0, .47, -.27, .06), (0, .43, -.35, .04), (.09, .46, .06, .06), (-.09, .46, .04, .06), (.08, .46, -.12, .06), (-.08, .45, -.14, .06), (.05, .4, -.28, .045), (-.06, .38, -.27, .045)], k=.06)
    band(g, "#19d3c5", y=.34); return g
def engine():
    g = body("engine", "brown", "#ffd23e", bw=.94, belly=.85, limb=1.0, head=1.0); ears(g, .85); nose(g, (.034, .03, .034)); eyes(g, iris="#5c3518"); brows(g, "#1d1310", tilt=.012); smile(g, up=.026)
    h = "#1d1310"; cap_hair(g, h, front=.385, back=.1, side=.2, thick=.022)
    tufts(g, h, [(0, .44, -.17, .085), (0, .5, -.23, .07)], k=.04)
    # one long braid that swings with the head
    pts = [(0, .50, -.30), (0, .42, -.36), (0, .33, -.375), (0, .24, -.37), (0, .16, -.355), (0, .09, -.335)]
    g.add(join(.012 * g.hs, *[ball(g.P(*q), v(.05, .052, .048) * g.hs * (1 - i * .07)) for i, q in enumerate(pts)]), h, FIX, HB, vox=.011); g.add(ring(g.P(0, .485, -.265), .045 * g.hs, .018 * g.hs, (0, .5, -1)), "#ffd23e", FIX, HB, vox=.01); g.add(ring(g.P(0, .065, -.33), .02 * g.hs, .015 * g.hs), "#ffd23e", FIX, HB, vox=.009)
    wrist(g, "Left"); wrist(g, "Right"); return g
def hatchet():
    g = body("hatchet", "fair", "#c22d2d", bw=1.22, belly=1.1, limb=1.2, head=1.0, hw=1.06, jaw=1.12, shoulder=1.35, hand=1.2, arm=1.05, hip=1.1, neckw=1.35, foot=1.12); ears(g, 1.1); eyes(g, y=.245, lid=1.0, r=(.05, .058, .03)); brows(g, "#3a2016", y=.318, tilt=-.026, r=.024, w=.066)
    g.add(join(.02, ball(g.P(.008, .2, .235), v(.042, .035, .04) * g.hs), ball(g.P(-.012, .232, .222), v(.026, .03, .026) * g.hs)), g.sk, SKIN, HB, vox=.01)
    b = "#4a2817"; h = g.hs
    beard = cut(shift(g.skull, .032 * h), half((0, -1, .22), -g.P(0, .165, 0)[1] + .22 * g.H[2] + .02 * h), k=.03 * h)
    g.add(cut(both(shift(g.skull, .036 * h), lambda P: P[:, 1] - g.P(0, .165, 0)[1] - np.maximum(0, .05 * h - (P[:, 2] - g.H[2])) * .55), half((0, 0, 1), g.P(0, 0, -.05)[2]), k=.03 * h), b, FIX, HB, gloss=.25)
    tufts(g, b, [(0, .02, .1, (.11, .07, .09)), (.06, .035, .12, .06), (-.06, .035, .12, .06), (0, -.03, .11, .05)], k=.05)
    g.add(join(.012, cone(g.P(-.012, .152, .222), g.P(-.085, .128, .192), .026 * h, .017 * h), cone(g.P(.012, .152, .222), g.P(.085, .128, .192), .026 * h, .017 * h)), b, FIX, HB, vox=.01)
    g.add(cone(g.P(-.035, .108, .222), g.P(.035, .108, .222), .012 * h, .012 * h), "#5a1620", FIX, HB, vox=.008)
    band(g, WHITE, y=.372, r=.036, tail=False); g.add(ball(g.P(.13, .385, .19), v(.03, .022, .02) * h), "#d23b3b", FIX, HB, vox=.009); return g
def bigunit():
    g = body("bigunit", "pale", "#2e2a35", bw=1.52, belly=1.15, limb=1.42, head=.86, hw=1.0, jaw=1.3, shoulder=1.95, hand=1.35, arm=1.16, leg=1.08, spine=1.22, hip=1.45, neckw=1.7, foot=1.32, all=1.34); ears(g, .9); nose(g, (.05, .042, .046)); eyes(g, y=.26, r=(.044, .052, .028), pup=.024, lid=.7); brows(g, "#c98a2b", y=.332, tilt=-.012, r=.026, w=.06)
    c = "#f0b83e"; h = g.hs; cap_hair(g, c, front=.38, back=.02, side=.18, thick=.026)
    tufts(g, c, [(0, .1, -.2, (.2, .16, .075)), (.13, .05, -.16, .08), (-.13, .05, -.16, .08), (0, .0, -.2, (.16, .08, .07)), (.19, .2, -.1, .07), (-.19, .2, -.1, .07)], k=.07)
    g.add(cut(both(shift(g.skull, .034 * h), lambda P: P[:, 1] - g.P(0, .15, 0)[1] - np.maximum(0, .05 * h - (P[:, 2] - g.H[2])) * .6), half((0, 0, 1), g.P(0, 0, -.04)[2]), k=.03 * h), c, FIX, HB, gloss=.25)
    for e in (-1, 1): g.add(join(.012 * h, *[ball(g.P(e * (.05 + i * .006), .045 - i * .058, .185 - i * .004), (.052 - i * .006) * h) for i in range(4)]), c, FIX, HB, vox=.011)
    g.add(join(.012, cone(g.P(-.01, .15, .215), g.P(-.09, .12, .185), .028 * h, .018 * h), cone(g.P(.01, .15, .215), g.P(.09, .12, .185), .028 * h, .018 * h)), c, FIX, HB, vox=.01); return g
def nippers():
    g = body("nippers", "tan", "#ff4f8b", bw=.9, belly=1.0, limb=.92, head=1.2, leg=.8, arm=.86, spine=.86, foot=1.05, all=.78); ears(g, 1.2); nose(g, (.026, .024, .028), y=.18); eyes(g, y=.235, r=(.062, .078, .034), pup=.038, iris="#3d6b2e"); brows(g, "#3a2417", y=.352, r=.014, w=.045); smile(g, open_=.04, w=.058, y=.1)
    c = "#3a2417"; cap_hair(g, c, front=.35, back=.08, side=.2, thick=.03)
    h = g.hs; # a cap worn backwards
    capF = both(shift(g.skull, .045 * h), lambda P: (g.P(0, .33, 0)[1] - P[:, 1]) + (P[:, 2] - g.H[2]) * -.12)
    g.add(capF, WHITE, KIT, HB); g.add(both(ball(g.P(0, .335, -.27), v(.17, .035, .17) * h), half((0, -1, 0), -g.P(0, .315, 0)[1])), WHITE, TRIM, HB, vox=.012); g.add(ball(g.P(0, .515, 0), .022 * h), WHITE, TRIM, HB, vox=.009)
    tufts(g, c, [(.05, .345, .225, .035), (-.02, .35, .235, .04), (-.08, .345, .215, .032)], k=.03, vox=.01); return g
def metronome():
    g = body("metronome", "fair", "#5a3cff", bw=.95, belly=.85, limb=.94, head=1.02, leg=1.06); ears(g); nose(g, (.03, .036, .046)); eyes(g, y=.245, lid=-.5, r=(.05, .056, .03)); brows(g, "#8d8f9c", y=.338, tilt=.004, r=.015); smile(g, up=.012, w=.045)
    c = "#c9ccd8"; h = g.hs; cap_hair(g, c, front=.385, back=.05, side=.23, thick=.022)
    tufts(g, c, [(.07, .46, .14, (.12, .06, .07)), (-.06, .475, .1, (.12, .065, .08)), (.02, .49, 0, (.17, .055, .13)), (0, .44, -.14, (.17, .1, .1)), (-.17, .4, .08, .05)], k=.06)
    tufts(g, c, [(0, .06, .165, (.035, .045, .03)), (0, .025, .16, .02)], k=.03, vox=.009)
    # tied back
    tufts(g, c, [(0, .32, -.25, .055), (0, .25, -.3, .05), (0, .17, -.3, .035)], k=.03); band(g, "#5a3cff", y=.35, r=.018, tail=False)
    # his bag of balls
    A = g.a; s = g.at("Spine"); bag = s + v(-.0, -.09, -.235) * A
    g.add(join(.03, ball(bag, v(.14, .15, .11) * A)), "#6b5cff", FIX, ["Spine", "Spine01"]); 
    for d in ((-.05, .13, 0), (.055, .125, .01), (0, .155, -.03)): g.add(ball(bag + v(*d) * A, .058 * A), WHITE, FIX, ["Spine", "Spine01"], vox=.011, gloss=.6)
    g.add(both(shift(g.trunk, .022 * A), lambda P: np.abs((P[:, 0] - s[0]) * .75 - (P[:, 1] - s[1]) * .66 - .0) - .016 * A), "#4a3cd0", FIX, g.TB, vox=.011); return g
def screamer():
    g = body("screamer", "pale", "#ff3b30", bw=1.0, belly=.9, limb=1.02, head=1.02, jaw=1.12, rfoot=1.72, foot=1.0); ears(g); nose(g, (.04, .034, .04), y=.205); eyes(g, y=.268, r=(.056, .066, .032), pup=.021, lid=.45); brows(g, "#7c1420", y=.352, tilt=-.03, r=.02)
    smile(g, y=.098, w=.092, open_=.075); c = "#e0243a"; cap_hair(g, "#8e1a28", front=.38, back=.08, side=.22, thick=.008)
    g.add(join(.03 * g.hs, *[cone(g.P(0, .4 - abs(t) * .06, .2 - i * .078), g.P(0, .62 - (i - 2.4) ** 2 * .012, .2 - i * .095), .056 * g.hs, .03 * g.hs) for i, t in enumerate(np.linspace(-.3, 1, 6))]), c, FIX, HB)
    wrist(g, "Right", "#17151c"); return g
def poacher():
    g = body("poacher", "tan", "#f4f1ea", bw=.86, belly=.8, limb=.88, head=1.0, hw=.95, jaw=.86, sock=.45); ears(g, .95); nose(g, (.032, .034, .058), z=.24); eyes(g, y=.245, r=(.052, .05, .03), lid=-1.0, look=(.012, 0)); brows(g, "#141016", y=.33, tilt=.03, r=.014)
    c = "#141016"; h = g.hs; smile(g, up=.03, w=.05, y=.1); cap_hair(g, c, front=.41, back=.04, side=.24, thick=.018)
    tufts(g, c, [(0, .455, .1, (.14, .05, .1)), (0, .485, -.04, (.16, .05, .14)), (0, .43, -.18, (.15, .1, .08)), (0, .28, -.23, (.13, .12, .05))], k=.06)
    for e in (-1, 1): g.add(join(.008, cone(g.P(e * .008, .143, .222), g.P(e * .05, .14, .205), .012 * h, .011 * h), cone(g.P(e * .05, .14, .205), g.P(e * .082, .158, .186), .011 * h, .005 * h)), c, FIX, HB, vox=.007)
    g.add(ring(g.at("neck") + v(0, -.045, .045), .085, .008, (0, .85, .5)), "#ffc93c", FIX, ["Spine", "neck"], vox=.008, gloss=1); return g
def magician():
    g = body("magician", "deep", "#ffc21a", bw=.9, belly=.8, limb=.92, leg=1.05, head=.98); ears(g, .8); nose(g, (.038, .03, .034)); eyes(g, iris="#4a2a14", look=(0, .004)); brows(g, "#120c0b", tilt=.02, r=.015); smile(g, open_=.036, w=.066)
    c = "#1b1214"; h = g.hs; cap_hair(g, c, front=.37, back=.08, side=.2, thick=.02)
    rs = np.random.RandomState(4); pts = [(0, .42, -.05, (.29, .25, .26))]
    for i in range(46):
        d = rs.normal(size=3); d /= np.linalg.norm(d)
        if d[1] < -.35 or (d[2] > .55 and d[1] < .35): continue
        pts.append((d[0] * .27, .42 + d[1] * .235, -.05 + d[2] * .245, .06))
    face = ball(g.P(0, .2, .26), v(.2, .2, .14) * h); tufts(g, c, pts, k=.035, clip=face); band(g, "#ff4fa0", y=.36, r=.022)
    for e in (-1, 1): g.add(ball(g.P(e * .245, .155, .01), .018 * h), "#ffc93c", FIX, HB, vox=.007, gloss=1)
    return g
def skipper():
    g = body("skipper", "brown", "#f4f1ea", bw=1.12, belly=.95, limb=1.1, head=1.0, hw=1.02, jaw=1.2, shoulder=1.25, hand=1.08, hip=1.05, neckw=1.2); ears(g); nose(g, (.042, .036, .042)); eyes(g, y=.255, r=(.05, .058, .03), iris="#4d331c"); brows(g, "#1d1512", y=.335, tilt=-.004, r=.022); smile(g, up=.016, w=.06)
    c = "#2a1d18"; h = g.hs; cap_hair(g, c, front=.37, back=.07, side=.2, thick=.02); tufts(g, c, [(0, .455, .02, (.19, .05, .18)), (0, .47, .12, (.15, .045, .07))], k=.04)
    g.add(cut(both(shift(g.skull, .012 * h), lambda P: P[:, 1] - g.P(0, .13, 0)[1] - np.maximum(0, .06 * h - (P[:, 2] - g.H[2])) * .6), ball(g.P(0, .11, .22), v(.075, .035, .08) * h), half((0, 0, 1), g.P(0, 0, -.02)[2]), k=.02 * h), "#43291d", FIX, HB, gloss=.2)
    a, b = g.at("LeftArm"), g.at("LeftForeArm"); ax = (b - a) / np.linalg.norm(b - a); A = g.a
    g.add(both(shift(cone(a, a + (b - a) * .62, .0815 * 1.0, .0915 * 1.0), .012 * A), lambda P: np.abs((P - a) @ ax - .062 * A) - .034 * A), "#ffc21a", FIX, ["LeftArm"], vox=.011, gloss=.6); return g
def physio():
    g = body("physio", "fair", "#2b2733", bw=.92, belly=.9, limb=.94, head=1.0, jaw=.9, kitC="#ffffff", stripe=False); ears(g, .8); nose(g, (.026, .024, .03)); eyes(g, y=.24, r=(.058, .072, .032), pup=.034, iris="#2f6fb0"); brows(g, "#6b3a1c", y=.35, r=.012, w=.045, tilt=.008); smile(g, open_=.032, w=.056)
    c = "#a5552a"; h = g.hs; cap_hair(g, c, front=.375, back=.03, side=.16, thick=.03); tufts(g, c, [(.1, .44, .13, (.11, .05, .07)), (-.09, .45, .12, (.11, .05, .07)), (.0, .47, 0, (.18, .05, .15)), (.215, .24, .05, (.03, .09, .035)), (-.215, .24, .05, (.03, .09, .035))], k=.05)
    tufts(g, c, [(0, .5, -.17, .095), (.03, .53, -.2, .07)], k=.03); g.add(ring(g.P(0, .455, -.145), .07 * h, .02 * h, (0, 1, -.7)), WHITE, FIX, HB, vox=.01)
    A = g.a; s = g.at("Spine"); hi = g.at("Hips")
    g.add(both(shift(g.trunk, .016 * A), both(slab(s + v(0, -.045, .13) * A, v(.022, .075, .09) * A), lambda P: -P[:, 2])), "#e0283c", FIX, g.TB, vox=.01); g.add(both(shift(g.trunk, .0165 * A), both(slab(s + v(0, -.045, .13) * A, v(.066, .023, .09) * A), lambda P: -P[:, 2])), "#e0283c", FIX, g.TB, vox=.01)
    g.add(join(.03, slab(hi + v(.0, .06, .175) * A, v(.085, .05, .035) * A, .03)), "#e0283c", FIX, ["Hips", "Spine02"], vox=.012); g.add(both(shift(g.trunk, .02 * A), lambda P: np.abs(P[:, 1] - hi[1] - .062 * A) - .016 * A), "#a81c2d", FIX, g.TB, vox=.011)
    d = g.at("RightHand"); g.add(slab(d + v(-.03, -.09, .03) * A, v(.06, .04, .045) * A, .018), "#ffd94a", FIX, ["RightHand"], vox=.011, gloss=.1); return g
def twins():
    g = body("twins", "tan", "#8bff5a", bw=.9, belly=.85, limb=.93, leg=1.02, head=1.0, jaw=.92); ears(g, .8); nose(g, (.026, .024, .03)); eyes(g, y=.245, r=(.056, .07, .032), pup=.032, iris="#5b3a1c"); brows(g, "#22141b", y=.35, r=.013, w=.046, tilt=.012); smile(g, up=.026)
    c = "#2c1a24"; h = g.hs; cap_hair(g, c, front=.375, back=.06, side=.2, thick=.026); tufts(g, c, [(.09, .43, .14, (.11, .045, .06)), (-.09, .43, .14, (.11, .045, .06))], k=.02)
    for e in (-1, 1):
        g.add(join(.03 * h, ball(g.P(e * .155, .515, -.06), .092 * h), ball(g.P(e * .17, .545, -.03), .05 * h)), c, FIX, HB); g.add(ring(g.P(e * .135, .45, -.045), .055 * h, .018 * h, (e * .45, 1, -.1)), "#8bff5a", FIX, HB, vox=.01)
        g.add(cone(g.P(e * .2, .37, .1), g.P(e * .23, .2, .09), .02 * h, .012 * h), c, FIX, HB, vox=.01)
    return g
def invader():
    g = body("invader", "pale", "#ffd94a", bw=1.06, belly=1.3, limb=.98, head=1.02, shirt=False, shorts=False, sock=.45, kitK=FIX, trimK=FIX, kitC="#ff5fa2", trimC="#ffffff"); A = g.a; hi, sp = g.at("Hips"), g.at("Spine")
    g.add(g.trunk, g.sk, SKIN, g.TB); 
    for e in (-1, 1): g.add(ball(sp + v(e * .07, -.02, .128) * A, v(.012, .012, .008) * A), "#c9826a", FIX, g.TB, vox=.007)
    g.add(ball(hi + v(0, .1, .148) * A, .011 * A), "#b9795f", FIX, g.TB, vox=.007)
    trunks = join(.03 * A, ball(hi + v(0, -.005, .008) * A, v(.168, .095, .14) * A), *[cone(g.at(S + "UpLeg") + v(0, .02, 0) * A, g.at(S + "UpLeg") * .5 + g.at(S + "Leg") * .5, .097 * A, .104 * A) for S in ("Left", "Right")])
    g.add(cut(trunks, half((0, 1, 0), g.at("LeftLeg")[1] + .06 * A)), "#ff5fa2", FIX, ["Hips", "LeftUpLeg", "RightUpLeg"]); g.add(both(shift(trunks, .006 * A), lambda P: np.abs(((P[:, 0] + P[:, 1]) / A * 9) % 1 - .5) - .16), "#ffe25a", FIX, ["Hips", "LeftUpLeg", "RightUpLeg"], vox=.011)
    # the rubber ring: a duck
    c = hi + v(0, .085, .01) * A; g.add(ring(c, .235 * A, .078 * A, sq=(1, .93)), "#ffd23e", FIX, ["Hips", "Spine02"], gloss=.9)
    n = c + v(0, .07, .255) * A; g.add(join(.05 * A, cone(n - v(0, .04, 0) * A, n + v(0, .12, .01) * A, .058 * A, .05 * A), ball(n + v(0, .16, .02) * A, .078 * A)), "#ffd23e", FIX, ["Hips", "Spine02"], gloss=.9); g.add(ball(n + v(0, .15, .105) * A, v(.042, .02, .04) * A), "#ff7a1f", FIX, ["Hips", "Spine02"], vox=.01, gloss=.9)
    for e in (-1, 1): g.add(ball(n + v(e * .045, .185, .072) * A, .015 * A), BLACK, FIX, ["Hips", "Spine02"], vox=.007, gloss=1)
    ears(g); nose(g, (.045, .04, .045)); eyes(g, y=.26, r=(.058, .07, .033), pup=.02, look=(.004, .01)); brows(g, "#8a5a2a", y=.362, tilt=.02); smile(g, open_=.055, w=.08); cap_hair(g, "#b97a3a", front=.46, back=.08, side=.24, thick=.02); tufts(g, "#b97a3a", [(.02, .49, .02, .035), (-.01, .52, .0, .025), (.04, .51, -.03, .025)], k=.02, vox=.01)
    h = g.hs
    for e in (-1, 1): g.add(ring(g.P(e * .082, .375, .185), .05 * h, .017 * h, (e * .2, .45, 1)), "#23b5ff", FIX, HB, vox=.009, gloss=.9)
    band(g, "#1e2a44", y=.38, r=.012, tail=False); return g
def keeper():
    g = body("keeper", "tan", "#17151c", bw=1.02, belly=.9, limb=1.06, head=1.0, leg=1.12, arm=1.14, spine=1.08, hand=.8, all=1.08, stripe=False); ears(g); nose(g, (.036, .034, .042)); eyes(g, y=.248, r=(.054, .062, .031)); brows(g, "#4a2c18", y=.34, tilt=-.008, r=.018); smile(g, up=.008, w=.05)
    A = g.a; h = g.hs; c = "#4a2c18"; cap_hair(g, c, front=.36, back=.06, side=.2, thick=.024)
    capF = both(shift(g.skull, .042 * h), lambda P: (g.P(0, .345, 0)[1] - P[:, 1]) - (P[:, 2] - g.H[2]) * .1); g.add(capF, WHITE, TRIM, HB); g.add(both(ball(g.P(0, .36, .25), v(.17, .04, .17) * h), half((0, -1, 0), -g.P(0, .34, 0)[1])), WHITE, KIT, HB, vox=.012)
    for S in ("Left", "Right"):
        a, b, d = g.at(S + "Arm"), g.at(S + "ForeArm"), g.at(S + "Hand"); u = (d - b) / np.linalg.norm(d - b); side = 1 if S == "Left" else -1
        g.add(join(.02, cone(a, b, .066 * A, .063 * A), cone(b, b + (d - b) * .8, .064 * A, .06 * A)), WHITE, KIT, [S + "Arm", S + "ForeArm"])
        q = d + u * .06 * A; F = [cone(q + v(0, 0, z) * A + u * .03 * A, q + v(0, 0, z * 1.5) * A + u * .105 * A, .03 * A, .027 * A) for z in (-.05, -.017, .017, .05)]
        g.add(join(.014 * A, ball(q, v(.052, .075, .085) * A), cone(q + v(0, 0, .06) * A, q + v(-side * .02, -.02, .125) * A, .03 * A, .026 * A), *F), WHITE, FIX, [S + "Hand"], gloss=.2); g.add(ring(d + u * .0, .052 * A, .026 * A, u), "#17151c", FIX, [S + "Hand"], vox=.011)
        g.add(ball(q + v(side * .045, 0, 0) * A, v(.02, .05, .055) * A), "#ff8a1f", FIX, [S + "Hand"], vox=.011)
    return g
def dummies():
    g = Fig("dummies"); B = ["Hips"]
    f = join(.05, ball((0, 1.38, 0), v(.15, .19, .075)), cone((0, 1.24, 0), (0, 1.1, 0), .075, .09), slab((0, .9, 0), (.27, .3, .07), .068), slab((0, .52, 0), (.2, .26, .06), .058))
    f = cut(f, ball((0, .3, 0), v(.055, .24, .4)), k=.03); g.add(f, WHITE, KIT, B, vox=.02, gloss=.7)
    g.add(both(shift(f, .01), lambda P: np.abs(P[:, 1] - .93) - .05), WHITE, TRIM, B, vox=.016)
    g.add(join(.0, slab((-.1, .82, .075), (.028, .13, .02), .008, np.array([[.94, -.34, 0], [.34, .94, 0], [0, 0, 1.]])), slab((.1, .82, .075), (.028, .13, .02), .008, np.array([[.94, .34, 0], [-.34, .94, 0], [0, 0, 1.]]))), DARK, FIX, B, vox=.012)
    # a hand-drawn cross face
    for e in (-1, 1): g.add(join(.0, cone((e * .06 - .025, 1.445, .073), (e * .06 + .025, 1.395, .073), .011, .011), cone((e * .06 + .025, 1.445, .073), (e * .06 - .025, 1.395, .073), .011, .011)), DARK, FIX, B, vox=.008)
    g.add(cone((-.05, 1.315, .07), (.05, 1.325, .07), .011, .011), DARK, FIX, B, vox=.008)
    g.add(join(.03, slab((0, .05, 0), (.3, .045, .2), .04), cone((-.12, .06, 0), (-.12, .3, 0), .04, .035), cone((.12, .06, 0), (.12, .3, 0), .04, .035)), "#3b3745", FIX, B, vox=.018, gloss=.5); return g
def ballmachine():
    g = Fig("ballmachine"); B, H = ["Hips"], ["Head"]
    g.add(slab((0, .42, 0), (.42, .22, .36), .1), WHITE, KIT, B, vox=.022, gloss=.7); g.add(slab((0, .42, 0), (.435, .06, .375), .05), WHITE, TRIM, B, vox=.018, gloss=.7)
    for x in (-1, 1):
        for z in (-1, 1): g.add(ring((x * .4, .17, z * .24), .115, .062, (1, 0, 0)), "#2b2733", FIX, B, vox=.017, gloss=.3); g.add(ball((x * .41, .17, z * .24), v(.06, .075, .075)), "#d9d4c7", FIX, B, vox=.014, gloss=.8)
    # the barrel turns and kicks (hung on the Head joint)
    a, b = v(0, .82, -.12), v(0, 1.06, .52)
    tube = cut(join(.04, cone(a, b, .2, .19), ball(a, .24)), cone(a + (b - a) * .5, b + (b - a) * .4, .135, .135), k=.01); ax = (b - a) / np.linalg.norm(b - a)
    g.add(tube, "#4a4558", FIX, H, vox=.02, gloss=.75); g.add(ring(b + ax * .1, .165, .045, ax), "#ffc21a", FIX, H, vox=.016, gloss=.8); g.add(ring(a + (b - a) * .42, .2, .028, ax), "#ffc21a", FIX, H, vox=.015, gloss=.8)
    # hopper full of balls
    hop = cut(cone((0, .96, -.26), (0, 1.22, -.3), .14, .24), half((0, -1, 0), -1.25) if False else ball((0, 1.36, -.31), v(.21, .17, .21)), k=.01); g.add(both(hop, half((0, 1, 0), 1.26)), "#d9d4c7", FIX, B, vox=.02)
    for q in ((-.09, 1.27, -.36), (.09, 1.27, -.36), (0, 1.27, -.2), (0, 1.37, -.31)): g.add(ball(q, .1), WHITE, FIX, B, vox=.018, gloss=.6)
    for e in (-1, 1): g.add(ball((e * .16, .5, .36), v(.07, .08, .035)), WHITE, FIX, B, vox=.013, gloss=.9); g.add(ball((e * .15, .495, .392), v(.03, .04, .015)), BLACK, FIX, B, vox=.009, gloss=1)
    g.add(cone((-.09, .36, .365), (.09, .36, .365), .018, .018), DARK, FIX, B, vox=.011); return g

FIGURES = dict(whippet=whippet, engine=engine, hatchet=hatchet, bigunit=bigunit, nippers=nippers, metronome=metronome, screamer=screamer, poacher=poacher, magician=magician, skipper=skipper, physio=physio, twins=twins, invader=invader, keeper=keeper, dummies=dummies, ballmachine=ballmachine)
