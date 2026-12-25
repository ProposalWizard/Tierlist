"""Street, the things that move: bus, van, covered car, skip, awning, ladder, gate, crate.

   python street_toys.py PACKS WORK [quality]     soft shading for each, writes WORK/out/street_toys_raw.glb

Each stands at 0,0,0 facing -z (the way it drives). Sizes come from lib/toss/toys/street.json, the file the ball bounces off.
"""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np
from kit import *
Z = json.load(open(f"{ROOT}/lib/toss/toys/street.json"))
RED, CREAM, BLACK, STEEL, RUBBER, DARK = (.42, .022, .016, 0), (.72, .66, .52, 0), (.02, .02, .022, 0), (.42, .43, .44, 0), (.028, .028, .03, 0), (.05, .05, .055, 0)
WHITEP, YELL, GREEN, NAVY = (.66, .66, .63, 0), (.62, .33, .015, 0), (.03, .12, .07, 0), (.03, .05, .12, 0)
AMBER, TAIL, HEAD, WARM = (1.0, .42, .04, 0), (1.0, .05, .02, 0), (1.0, .86, .62, 0), (1.0, .72, .38, 0)

def wheel(b, M, r=.46, w=.24, hub=STEEL):
    lathe(b, [(0, -w / 2), (r * .62, -w / 2), (r - .03, -w / 2), (r, -w / 2 + .03), (r, w / 2 - .03), (r - .03, w / 2), (r * .62, w / 2), (r * .56, w / 2 - .05), (0, w / 2 - .05)], 26, M, tint=RUBBER)
    lathe(b, [(r * .58, w / 2 - .02), (r * .52, w / 2 - .07), (r * .24, w / 2 - .03), (r * .2, w / 2 + .015), (0, w / 2 + .02)], 20, M, tint=hub)
    for i in range(8): a = i * math.pi / 4; lathe(b, [(.02, 0), (.02, .02), (0, .022)], 6, M @ T(math.cos(a) * r * .33, w / 2 - .02, math.sin(a) * r * .33), tint=STEEL)

def bus(B):
    q = Z["bus"]; w, L, floor, top, sk = q["w"] / 2, q["l"], q["floor"], q["top"], .30; p = B("bus.body@paint"); d = B("bus.trim@plain"); g = B("bus.glass@pane"); s = B("bus.seat@plain"); l = B("bus.lamp@glow"); z0, z1 = -L / 2, L / 2; r = .28
    # the shell: a rounded box skin with a belt of windows let into it
    def ring(y, o=0., rr=r): return [(x, y, z) for x, _, z in rounded(w + o, L / 2 + o, rr, 6, y)]
    ys = [(sk, -.01), (sk + .06, 0), (.92, 0), (.95, .012), (1.0, .012), (1.03, 0)]
    loft(p, [ring(y, o) for y, o in ys], tint=RED, crease=(1, 2, 3, 4, 5)); loft(p, [ring(sk, -.01), ring(sk - .1, -.06)], tint=DARK, flip=True)
    loft(p, [ring(1.99, 0), ring(2.02, .012), ring(2.20, .012), ring(2.23, 0), ring(top - .10, 0), ring(top - .06, .02), ring(top, .02), ring(top + .012, .0), ring(top + .012, -.05), ring(top - .02, -.055), ring(floor, -.055)],
         tints=[RED, CREAM, CREAM, RED, RED, CREAM, CREAM, CREAM, CREAM, RED, shade(RED, .7)], crease=(1, 2, 3, 4, 5, 7, 8, 9))
    # window belt: posts, glass, dark inside with lamps
    loft(g, [ring(1.03, -.035), ring(1.99, -.035)], tint=(.1, .11, .12, .55))
    for sx in (-1, 1):
        for i in range(8): z = z0 + .36 + i * (L - .72) / 7; box(p, (.05, .98, .09), T(sx * (w - .012), 1.51, z), .012, (0, 3, 0), tint=RED)
        box(p, (.05, .05, L - .6), T(sx * (w - .014), 1.76, 0), .01, (0, 0, 8), tint=RED); box(d, (.03, .03, L - .8), T(sx * (w + .005), .62, 0), .01, (0, 0, 8), tint=CREAM)
    for x in (-w + .3, -w * .33, w * .33, w - .3): 
        for zz in (z0, z1): box(p, (.07, .98, .05), T(x, 1.51, zz * (1 - .012 / (L / 2))), .012, (0, 3, 0), tint=RED)
    for y, t in ((1.04, shade(CREAM, .5)), (1.97, shade(CREAM, .9))): box(d, (2 * w - .14, .02, L - .14), T(0, y, 0), .004, (3, 0, 10), tint=t)
    for i in range(7): # lower seats and lamps, seen through the glass
        z = z0 + 1.2 + i * 1.0
        for sx in (-1, 1): box(s, (.84, .62, .1), T(sx * .72, 1.30, z), .04, (2, 1, 0), tint=shade(NAVY, 1.5)); 
        box(l, (.9, .02, .10), T(0, 1.93, z), .004, tint=WARM)
    # top deck: boards, two rows of seats with a gap for the ball to sit, rails, a little windscreen
    box(d, (2 * w - .1, .04, L - .1), T(0, floor - .02, 0), .004, (4, 0, 14), tint=(.12, .115, .11, 0))
    for i in range(20): box(d, (.012, .006, L - .4), T(-w + .12 + i * (2 * w - .24) / 19, floor + .002, 0), .002, (0, 0, 6), tint=(.2, .19, .18, 0))
    for i in range(6):
        z = q["seats"][0] + i * q["seats"][1]
        for sx in (-1, 1):
            box(s, (.80, .09, .40), T(sx * .72, floor + .40, z), .035, (3, 0, 1), tint=NAVY); box(s, (.80, .44, .08), T(sx * .72, floor + .62, z + .2) @ RX(-8), .035, (3, 2, 0), tint=NAVY); tube(d, curve([(sx * .34, floor + .55, z + .23), (sx * .34, floor + .9, z + .27), (sx * .42, floor + .92, z + .27), (sx * 1.02, floor + .92, z + .27), (sx * 1.1, floor + .9, z + .27), (sx * 1.1, floor + .55, z + .23)], 16), .014, 7, tint=CREAM)
            for k in (.4, 1.04): tube(d, [(sx * k, floor, z), (sx * k, floor + .38, z)], .016, 7, tint=STEEL)
    for sx in (-1, 1): tube(d, curve([(sx * (w - .06), top, z0 + .5), (sx * (w - .06), top + .16, z0 + .65), (sx * (w - .06), top + .16, 0), (sx * (w - .06), top + .16, z1 - .5), (sx * (w - .06), top, z1 - .35)], 30), .018, 8, tint=CREAM); [tube(d, [(sx * (w - .06), top, z), (sx * (w - .06), top + .16, z)], .012, 6, tint=CREAM) for z in np.linspace(z0 + 1.4, z1 - 1.4, 5)]
    sheet(g, (-w + .1, top + .01, z0 + .09), (2 * w - .2, 0, 0), (0, .34, .07), 4, 1, tint=(.1, .11, .12, .2)); tube(d, [(-w + .1, top + .36, z0 + .16), (w - .1, top + .36, z0 + .16)], .014, 7, tint=CREAM)
    # inside the front and sides of the top deck: panels with seams, a rail to lean on, screws, a kick strip
    zi, xi, H0 = z0 + .062, w - .062, top - floor
    for i in range(1, 5): box(p, (.026, H0 - .20, .012), T(-w + .2 + i * (2 * w - .4) / 5, floor + H0 / 2 - .02, zi), .005, (0, 3, 0), tint=shade(RED, .8))
    for y, h, c in ((floor + .07, .12, DARK), (top - .10, .045, CREAM), (floor + .56, .022, shade(RED, .85))): box(d, (2 * w - .42, h, .018), T(0, y, zi), .006, (6, 1, 0), tint=c); [box(d, (.018, h, L - .8), T(sx * xi, y, 0), .006, (0, 1, 10), tint=c) for sx in (-1, 1)]
    for i in range(1, 9): z = z0 + .3 + i * (L - .6) / 9; [box(p, (.012, H0 - .20, .026), T(sx * xi, floor + H0 / 2 - .02, z), .005, (0, 3, 0), tint=shade(RED, .8)) for sx in (-1, 1)]
    for i in range(5):
        for y in (floor + .20, top - .17):
            for k in (-.17, .17): lathe(d, [(.011, 0), (.009, .005), (0, .007)], 8, T(-w + .2 + (i + .5) * (2 * w - .4) / 5 + k, y, zi) @ RX(90), tint=STEEL)
    # front (-z) and back
    box(p, (1.3, .26, .05), T(0, 2.62, z0 - .01), .02, (4, 0, 0), tint=DARK); box(l, (1.14, .15, .02), T(0, 2.62, z0 - .04), .004, (3, 0, 0), tint=shade(HEAD, .28)) # blind: lit, no words
    box(d, (1.2, .34, .05), T(0, .62, z0 - .01), .02, (6, 0, 0), tint=DARK); [box(d, (1.12, .012, .02), T(0, .5 + i * .04, z0 - .04), .003, (3, 0, 0), tint=STEEL) for i in range(7)]
    for sx in (-1, 1):
        lathe(d, [(.13, 0), (.14, .02), (.12, .045), (.105, .03)], 22, T(sx * .86, .66, z0 - .0) @ RX(-90), tint=STEEL); lathe(l, [(.105, .025), (.07, .04), (0, .045)], 18, T(sx * .86, .66, z0) @ RX(-90), tint=shade(HEAD, .8))
        box(l, (.09, .20, .03), T(sx * (w - .16), .74, z1 + .01), .012, tint=shade(TAIL, .5)); box(l, (.09, .09, .03), T(sx * (w - .16), .92, z1 + .01), .012, tint=shade(AMBER, .25))
        tube(d, curve([(sx * (w - .05), 1.95, z0 + .1), (sx * (w + .16), 1.92, z0 - .12), (sx * (w + .18), 1.7, z0 - .16)], 8), .014, 6, tint=BLACK); box(d, (.15, .3, .05), T(sx * (w + .18), 1.62, z0 - .17), .03, (1, 2, 0), tint=BLACK)
    box(d, (2 * w - .1, .12, .1), T(0, .36, z0 - .04), .03, (6, 0, 0), tint=DARK); box(d, (2 * w - .1, .12, .1), T(0, .36, z1 + .04), .03, (6, 0, 0), tint=DARK)
    box(d, (.5, .13, .015), T(0, .46, z1 + .015), .004, tint=(.62, .5, .05, 0)); box(p, (.74, .95, .03), T(-.4, 1.5, z1 + .004), .02, (2, 3, 0), tint=RED)
    for z in (z0 + 1.55, z1 - 1.75):
        for sx in (-1, 1):
            wheel(d, T(sx * (w - .10), .46, z) @ RZ(-90 * sx) @ S(1, 1, 1)); lathe(d, [(.50, 0), (.56, .0), (.58, .02), (.56, .04), (.50, .03)], 20, T(sx * (w - .012), .46, z) @ RZ(-90 * sx) @ RY(0), tint=DARK, turn=(-180 if sx > 0 else 0, 0 if sx > 0 else 180))

def van(B):
    q = Z["van"]; w, L, h, fl = q["w"] / 2, q["l"], q["h"], q["floor"]; p = B("van.body@paint"); d = B("van.trim@plain"); g = B("van.glass@pane"); l = B("van.lamp@glow"); z1 = L / 2; zc = -L / 2 + 1.55 # cab ends here
    prof = lambda z, k=1.0, t=h, b=.32: [(-w * k, b, z), (-w * k, 1.1, z), (-w * k * .985, t - .28, z), (-w * k * .93, t - .08, z), (-w * k * .8, t, z), (0, t + .02, z), (w * k * .8, t, z), (w * k * .93, t - .08, z), (w * k * .985, t - .28, z), (w * k, 1.1, z), (w * k, b, z)]
    rows = [(z1, 1, h), (z1 - .06, 1, h), (zc + .8, 1, h), (zc, 1, h), (zc - .38, .985, h - .06), (zc - .86, .965, h - .55), (zc - 1.02, .96, 1.24), (zc - 1.35, .94, 1.08), (zc - 1.52, .88, .92), (zc - 1.58, .82, .74)]
    loft(p, [prof(z, k, t) for z, k, t in rows], tint=WHITEP, closed=False, crease=(6,), flip=False)
    fr = prof(rows[-1][0], .82, .74); P = np.array([(0, .34, rows[-1][0])] + [(x, min(y, .74), z) for x, y, z in fr]); p.add(P, np.tile([0, 0, -1.0], (len(P), 1)), P[:, :2], [(0, i + 2, i + 1) for i in range(len(fr) - 1)], WHITEP)
    # windscreen and side windows lie just off the skin
    a, b_ = (zc - .40, h - .10), (zc - .985, 1.29); sheet(g, (-w * .80, b_[1], b_[0] - .012), (2 * w * .80, 0, 0), (0, a[1] - b_[1], a[0] - b_[0]), 6, 3, tint=(.02, .025, .03, .9), flip=True)
    for sx in (-1, 1): 
        P = [(sx * (w * .985 + .008), y, z) for z, y in ((zc + .02, 1.22), (zc + .02, h - .36), (zc - .42, h - .42), (zc - .74, 1.22))]; g.add(P, np.tile([sx, 0.05, 0], (4, 1)), np.zeros((4, 2)), [(0, 1, 2), (0, 2, 3)] if sx < 0 else [(0, 2, 1), (0, 3, 2)], (.02, .025, .03, .85))
        tube(d, [(sx * (w + .005), .55, zc + .12), (sx * (w + .005), h - .3, zc + .12)], .006, 5, tint=DARK); tube(d, [(sx * (w + .005), 1.12, zc + .2), (sx * (w + .005), 1.12, z1 - .1)], .006, 5, tint=(.3, .3, .3, 0)); box(d, (.03, .035, .16), T(sx * (w + .012), 1.05, zc - .02), .01, tint=DARK); box(d, (.09, .22, .13), T(sx * (w + .13), 1.38, zc - .62), .03, (0, 1, 0), tint=BLACK)
        box(d, (.02, .16, L - 1.9), T(sx * w, .46, .2), .008, (0, 0, 6), tint=DARK); box(l, (.05, .13, .16), T(sx * w * .74, .86, zc - 1.52), .03, tint=shade(HEAD, .16)); box(l, (.04, .3, .05), T(sx * (w - .035), 1.0, z1 + .01), .01, tint=shade(TAIL, .4)); box(l, (.04, .1, .05), T(sx * (w - .035), 1.24, z1 + .01), .01, tint=shade(AMBER, .2))
        for z in (zc - .82, z1 - .95): wheel(d, T(sx * (w - .10), .34, z) @ RZ(-90 * sx), .34, .2)
        lathe(d, [(.37, 0), (.41, .01), (.37, .02)], 18, T(sx * (w - .005), .34, z1 - .95) @ RZ(-90 * sx), tint=DARK, turn=(-180 if sx > 0 else 0, 0 if sx > 0 else 180))
    box(d, (2 * w * .9, .16, .12), T(0, .42, zc - 1.58), .04, (4, 0, 0), tint=DARK); box(d, (2 * w - .06, .14, .12), T(0, .40, z1 + .05), .04, (4, 0, 0), tint=DARK); box(d, (1.0, .10, .03), T(0, .66, zc - 1.6), .01, (3, 0, 0), tint=DARK)
    # inside: ply lining, a lamp
    PLY = (.36, .25, .14, 0); hh = h - .12
    for a_ in ((( .02, hh - fl, L - 1.75), T(-w + .06, (hh + fl) / 2, .82)), ((.02, hh - fl, L - 1.75), T(w - .06, (hh + fl) / 2, .82)), ((2 * w - .1, .03, L - 1.75), T(0, fl - .015, .82)), ((2 * w - .1, .02, L - 1.75), T(0, hh, .82)), ((2 * w - .1, hh - fl, .02), T(0, (hh + fl) / 2, zc + .12))): box(d, a_[0], a_[1], .003, (4, 4, 4), tint=PLY)
    box(l, (.3, .02, .1), T(0, hh - .03, .6), .005, tint=shade(WARM, .5))
    for M in (((.05, hh - fl + .1, .04), T(-w + .03, (hh + fl) / 2, z1 - .02)), ((.05, hh - fl + .1, .04), T(w - .03, (hh + fl) / 2, z1 - .02)), ((2 * w, .06, .04), T(0, hh + .03, z1 - .02))): box(p, M[0], M[1], .01, (1, 4, 0), tint=shade(WHITEP, .8))
    D = B("van.door@paint"); dg = B("van.door@pane"); dw = w - .03; box(D, (dw, hh - fl + .08, .05), T(dw / 2, (hh + fl) / 2, 0), .016, (5, 8, 0), tint=WHITEP); sheet(dg, (.14, 1.32, .027), (dw - .24, 0, 0), (0, .42, 0), 2, 2, tint=(.02, .025, .03, .9)); box(D, (dw - .12, .02, .014), T(dw / 2, 1.1, .026), .004, (3, 0, 0), tint=shade(WHITEP, .8)); box(B("van.door@plain"), (.16, .05, .03), T(dw - .13, 1.0, .035), .01, tint=DARK)

def skip(B):
    q = Z["skip"]; w, d, bd, h = q["w"] / 2, q["d"] / 2, q["bd"] / 2, q["h"]; b = B("skip.body@plain"); Y = YELL; t = .035
    R = lambda y, o=0.: [(x * (w + o), y, z * ((bd + (d - bd) * y / h) + o)) for x, z in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
    loft(b, [R(.10), R(.35), R(.7), R(h)], tint=Y, cap=(True, False)); loft(b, [R(h, -t), R(.7, -t), R(.35, -t), R(.14, -t)], tint=shade(Y, .7), cap=(False, True))
    for a, c in (((w, h, d), (w, h, -d)), ((-w, h, d), (-w, h, -d)), ((w, h, d), (-w, h, d)), ((w, h, -d), (-w, h, -d))): a, c = np.array(a), np.array(c); s = np.abs(c - a) + .07; s[1] = .08; box(b, s, T(*((a + c) / 2)), .015, (6, 0, 6), tint=shade(Y, 1.1))
    for sx in (-1, 1):
        for z in (-.55, 0, .55): box(b, (.05, h - .15, .09), T(sx * (w + .02), h / 2 + .02, z), .012, (0, 3, 0), tint=Y)
        for z in (-.75, .75): lathe(b, [(0, 0), (.05, 0), (.05, .09), (.07, .09), (.07, .12), (0, .12)], 14, T(sx * w, .55, z * .8) @ RZ(-90 * sx), tint=shade(Y, .8))
    R_ = np.random.default_rng(3) # rubble and an old plank or two in the bottom
    for i in range(46): s = R_.uniform(.08, .22, 3); k = R_.uniform(.6, 1.1); box(b, s, T(R_.uniform(-w + .15, w - .15), .16 + R_.uniform(0, .12), R_.uniform(-bd + .12, bd - .12)) @ RY(R_.uniform(0, 360)) @ RX(R_.uniform(-35, 35)), .02, tint=[(.30 * k, .13 * k, .08 * k, 0), (.32 * k, .3 * k, .27 * k, 0)][i % 2])
    for M in (T(.1, .33, .1) @ RY(28) @ RX(4), T(-.2, .36, -.1) @ RY(-14) @ RZ(5)): box(b, (.14, .025, 1.5), M, .004, (0, 0, 3), tint=(.34, .25, .15, 0))

def awning(B):
    q = Z["awning"]; L, out, y0, y1 = q["l"], q["out"], q["top"], q["low"]; b = B("awning.cloth@canvas"); f = B("awning.frame@plain"); n = 60; m = 8; P, N, U, C = [], [], [], []; sl = unit(np.array([0, out, y0 - y1]))
    for i in range(n + 1):
        x = -L / 2 + L * i / n
        for j in range(m + 1): k = j / m; P.append((x, y0 + (y1 - y0) * k - .025 * math.sin(math.pi * k), out * k)); N.append(sl); U.append((i / n, k)); C.append((.70, .66, .56, 0) if int(i * 15 / n - 1e-6) % 2 else (.030, .15, .085, 0))
    W = m + 1; F = [t for i in range(n) for j in range(m) for a in [i * W + j] for t in ((a, a + 1, a + W + 1), (a, a + W + 1, a + W))]; b.add(P, N, U, F, C)
    P2, U2, C2 = [], [], [] # scalloped edge
    for i in range(15 * 8 + 1):
        k = i / 8; x = -L / 2 + L * k / 15; dr = .13 + .055 * math.sqrt(max(0, 1 - (2 * (k % 1) - 1) ** 2)); c = (.70, .66, .56, 0) if int(min(k, 14.99)) % 2 else (.030, .15, .085, 0); P2 += [(x, y1, out + .002), (x, y1 - dr, out + .012)]; U2 += [(k / 15, 0), (k / 15, 1)]; C2 += [c, c]
    b.add(P2, np.tile([0, 0, 1.0], (len(P2), 1)), U2, [t for i in range(120) for a in [2 * i] for t in ((a, a + 1, a + 3), (a, a + 3, a + 2))], C2)
    for sx in (-1, 1): tube(f, [(sx * (L / 2 - .02), y1 - .02, out - .02), (sx * (L / 2 - .02), y0 - .75, .03)], .014, 7, tint=BLACK)
    tube(f, [(-L / 2, y1 - .012, out - .012), (L / 2, y1 - .012, out - .012)], .016, 8, tint=BLACK); box(f, (L + .06, .16, .14), T(0, y0 + .03, .05), .03, (12, 0, 0), tint=GREEN)

def ladder(B):
    q = Z["ladder"]; b = B("ladder.body@plain"); W, L = q["w"] / 2, q["l"]; ALU = (.50, .51, .52, 0)
    for sx in (-1, 1): box(b, (.028, L, .07), T(sx * W, L / 2, 0), .006, (0, 12, 0), tint=vary(ALU, .1)); box(b, (.04, .06, .09), T(sx * W, .03, 0), .012, tint=RUBBER); box(b, (.036, .04, .08), T(sx * W, L - .02, 0), .01, tint=RUBBER)
    for i in range(int(L / .28)): tube(b, [(-W, .22 + i * .28, 0), (W, .22 + i * .28, 0)], .016, 7, tint=ALU)
    for i in range(5): box(b, (.012 + rnd(0, .02), .05 + rnd(0, .1), .072), T((-1) ** i * W, rnd(.4, L - .4), 0), .002, tint=[(.6, .6, .56, 0), (.1, .2, .3, 0)][i % 2]) # paint drips

def gate(B):
    q = Z["gate"]; b = B("gate.leaf@wood"); m = B("gate.iron@plain"); w, h = q["w"], q["h"]; t = (.05, .09, .115, .95); n = round(w / .11)
    for i in range(n): box(b, (w / n - .008, h, .022), T((i + .5) * w / n, h / 2 + .05, 0), .005, (0, 6, 0), 1, (2, 2), None, vary(t, .16))
    for y in (.3, h - .2): box(b, (w - .02, .1, .03), T(w / 2, y, -.026), .006, (4, 0, 0), 0, (2, 2), None, t); box(m, (w * .62, .035, .008), T(w * .33, y, .016), .003, (3, 0, 0), tint=BLACK)
    box(b, (math.hypot(w, h - .5) - .1, .09, .028), T(w / 2, h / 2 + .05, -.026) @ RZ(math.degrees(math.atan2(h - .5, w))), .006, (6, 0, 0), 0, (2, 2), None, t); lathe(m, [(0, 0), (.035, 0), (.04, .02), (.02, .03), (.02, .045), (0, .05)], 14, T(w - .09, 1.02, .012) @ RX(90), tint=BLACK)

def crate(B):
    q = Z["crate"]; b = B("crate.body@plain"); w, d, h = q["w"] / 2, q["d"] / 2, q["h"]; t = (.03, .11, .26, 0)
    for y in (.05, .15, .25, h - .02):
        for sx in (-1, 1): box(b, (.014, .055, 2 * d), T(sx * w, y, 0), .004, (0, 0, 4), tint=t); box(b, (2 * w, .055, .014), T(0, y, sx * d), .004, (4, 0, 0), tint=t)
    for sx in (-1, 1):
        for sz in (-1, 1): box(b, (.045, h, .045), T(sx * w, h / 2, sz * d), .01, (0, 3, 0), tint=t)
        for k in (-.33, .33): box(b, (.012, h, .035), T(sx * w, h / 2, k * d), .003, (0, 3, 0), tint=t); box(b, (.035, h, .012), T(k * w, h / 2, sx * d), .003, (0, 3, 0), tint=t)
    for i in range(7): box(b, (2 * w, .012, .05), T(0, .012, -d + (i + .5) * 2 * d / 7), .003, (4, 0, 0), tint=shade(t, .8))

PARTS = (bus, van, skip, awning, ladder, gate, crate)
def build():
    BAGS = {}; mk = lambda n: BAGS.setdefault(n, Bag(n))
    for f in PARTS: f(mk)
    return BAGS

if __name__ == "__main__":
    import bpy, io, contextlib, time
    from shade_toys import shade as bake_ao, covered_car
    PACKS, WORK = sys.argv[1], sys.argv[2]; SC = bpy.context.scene; BAGS = build(); covered_car(PACKS, WORK, BAGS); bake_ao(BAGS, SC, float(sys.argv[3]) if len(sys.argv) > 3 else 1.0, f"{WORK}/out/street_toys_raw.glb")
