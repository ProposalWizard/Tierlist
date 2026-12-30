"""The four heroes with real bodies (30 Dec 2026). python heroes_c.py ../../../public/mb/art/heroes_c
Mikey asked whether our characters can have the detail of the best platform heroes. What makes a hero read from across a room: a head, a neck,
a chest, arms and long legs that are each their own plain colour, a face with a nose you can see from the side, and big pale hands. All four have the
same bones (hip, knee, ankle, neck, shoulder, elbow), so everything one can wear fits the others; what differs is the face, the colours and above all what is on the head."""
import os; os.environ.setdefault("NEAT", "1")
import heroes as H; from heroes import *; FINE[0] = 0.62
Y0 = 0.2; C0 = (0.0, Y0, 0); LEG = 0.52; KNEE = 0.215; ANKLE = 0.385; near = lambda p, c: np.linalg.norm(p - A(*c), axis=1)
def human(n, sk, coat, trim, legs, boots, iris, brow, gloves=("#f4dcc0", "#fffaf0"), nose=(0.08, 0.07, 0.073), freckles=False, blush="#ff9078", hair=None, knob="#fff2d0", trimk=None):
    SK, SK2, NO = sk; R = (0.285, 0.265, 0.268); nx = 0.318; ny = Y0 - 0.035
    head = join(egg(C0, R), egg((0.045, Y0 - 0.11, 0), (0.235, 0.16, 0.22)), mirror(egg((0.16, Y0 - 0.07, 0.12), (0.095, 0.08, 0.095))), k=0.1); head = join(join(head, egg((nx, ny, 0), nose), k=0.03), mirror(cut(egg((-0.03, Y0 - 0.02, 0.273), (0.058, 0.078, 0.042)), egg((-0.017, Y0 - 0.02, 0.317), (0.032, 0.047, 0.026)), 0.02)), k=0.03)
    def hc(p, m):
        c = mix(SK, SK2, smooth(-0.2, 0.3, p[:, 1] - 0.05 + 0.3 * p[:, 0])); c = mix(c, NO, 0.6 * smooth(0.10, 0.05, near(p, (nx + 0.015, ny, 0))))
        for s in (-1, 1):
            c = mix(c, blush, 0.5 * smooth(0.1, 0.02, near(p, (0.22, Y0 - 0.075, s * 0.18)))); c = mix(c, NO, 0.6 * smooth(0.05, 0.02, near(p, (-0.02, Y0 - 0.02, s * 0.295))))
            if freckles: c = mix(c, "#b8623c", 0.8 * spots(p, [(0.232, Y0 - 0.052, s * 0.15, 0.016), (0.208, Y0 - 0.075, s * 0.185, 0.016), (0.236, Y0 - 0.096, s * 0.142, 0.015)]))
        return c
    prof = [(0, -0.30), (0.18, -0.298), (0.232, -0.262), (0.243, -0.2), (0.228, -0.12), (0.185, -0.035), (0.12, 0.03), (0, 0.04)]; sq = lambda f: (lambda p: f(p * A(1, 1, 0.94))); jac = join(sq(turned(prof)), egg((0.04, -0.19, 0), (0.215, 0.115, 0.215)), k=0.08); hem = sq(ring((0, -0.272, 0), 0.218, 0.034)); pock = mirror(box((0.19, -0.195, 0.125), (0.035, 0.042, 0.054), 0.018, turn(0, -0.55, 0))); trs = join(egg((0, -0.325, 0), (0.2, 0.115, 0.225)), k=0.01); allb = lambda p: np.minimum(np.minimum(jac(p), hem(p)), np.minimum(np.minimum(pock(p), trs(p)), head(p)))
    lo, hi = (-0.34, -0.5, -0.34), (0.34, 0.12, 0.34); a, b, line = coat; jc = lambda p, m: np.where(((np.abs(p[:, 2]) < 0.012) & (p[:, 0] > 0.1))[:, None], rgb(line), mix(a, b, np.clip(0.5 + 0.35 * m[:, 1] + 0.9 * (p[:, 1] + 0.14), 0, 1)))
    sculpt(f"{n}.head", head, (-0.4, -0.2, -0.4), (0.46, 0.56, 0.4), hc, 4600, 120, 0.7, 0.07, lambda p: np.minimum(hair(p), jac(p)), "#7a3040"); sculpt(f"{n}.body", jac, lo, hi, jc, 2400, 100, 0.8, 0.08, allb); sculpt(f"{n}.body", hem, lo, hi, shade(line, a, -0.3, -0.24), 800, 100, 0.7, around=allb); sculpt(f"{n}.body", pock, lo, hi, shade(a, b, -0.26, -0.14), 600, 110, 0.9, 0.05, allb); sculpt(f"{n}.body", trs, lo, hi, shade(*legs, -0.44, -0.27), 700, 80, 1, around=allb)
    for y, x in ((-0.09, 0.222), (-0.16, 0.262), (-0.23, 0.256)): sculpt(f"{n}.body", egg((x, y, 0), (0.02, 0.027, 0.027)), (x - 0.05, y - 0.05, -0.05), (x + 0.05, y + 0.05, 0.05), knob, 160, 30, 0)
    ta, tb = trim; scarf(n, -0.012, 0.172, 0.056, ta, tb, (-0.11, -0.02, 0.175)); tails(n, ta, tb); face(n, iris, SK, SK2, brow, (0.042, 0.112, 0.078), 0.9, True); leg(n, legs, *boots)
    sl = shade(a, b, -0.2, 0.06); sculpt(f"{n}.arm", join(egg((0, 0.0, 0), 0.08), rod((0, 0, 0), (0, -0.14, 0), 0.073, 0.062), k=0.05), (-0.13, -0.26, -0.13), (0.13, 0.13, 0.13), sl, 600, 60, 0.6)
    for w, s in (("L", 1), ("R", -1)):
        y = -0.185; palm = join(egg((0.0, y, 0), (0.096, 0.088, 0.077)), *[path([(0.045 - 0.044 * i, y - 0.05, 0), (0.056 - 0.052 * i, y - 0.10, 0.002), (0.05 - 0.044 * i, y - 0.128 + 0.01 * abs(i - 1), 0.0)], (0.041, 0.042, 0.035)) for i in range(3)], path([(0.06, y + 0.035, -s * 0.035), (0.112, y + 0.01, -s * 0.055), (0.128, y - 0.035, -s * 0.055)], (0.04, 0.039, 0.032)), k=0.026); cu = ring((0, -0.098, 0), 0.062, 0.032); arm = rod((0, 0, 0), (0, -0.1, 0), 0.063, 0.058); allf = lambda p: np.minimum(np.minimum(palm(p), cu(p)), arm(p)); lo, hi = (-0.17, -0.4, -0.15), (0.2, 0.1, 0.15)
        sculpt(f"{n}.fore{w}", arm, lo, hi, sl, 360, 64, 0.6, around=allf); sculpt(f"{n}.fore{w}", palm, lo, hi, shade(*gloves, y - 0.13, y + 0.02), 1500, 110, 0.9, reach=0.045, around=allf, tint="#a08070"); sculpt(f"{n}.fore{w}", cu, lo, hi, shade(ta, tb, -0.13, -0.07), 600, 80, 0.8, around=allf)
HL, HH = (-0.52, -0.2, -0.52), (0.52, 0.78, 0.52)
def spots(p, L): return np.max([smooth(r, r * 0.8, near(p, c)) for *c, r in L], 0)
def cap(up=0.0, cut_=0.0): return cut(egg((-0.03, Y0 + 0.06, 0), (0.295, 0.25, 0.285)), join(box((0.43, Y0 - 0.115 + cut_, 0), (0.40, 0.28, 0.56), 0.08), box((0.02, Y0 - 0.40, 0), (1, 0.32, 1), 0.04), k=0.06), 0.04)
def locks(m, k, seed=5, E=0.60, th=1.0): # a fringe swept to one side, and hair down to the neck behind
    r = np.random.RandomState(seed); H_ = (0.282, 0.266, 0.268); cc = (-0.015, Y0 + 0.028, 0); L = []
    for i in range(m): a = -PI + (i + 0.5) * 2 * PI / m; f = smooth(1.5, 0.5, abs(a)); e = E * f + (0.10 - 0.42 * smooth(1.6, 2.7, abs(a))) * (1 - f); L.append(lock((a * 0.9, 1.2), (a + 0.25, e), H_, 0.094, 1.02, w=(0.056 * th, 0.098 * th, 0.09 * th, 0.02), c=cc))
    for i in range(k): a = -PI + i * 2 * PI / k; L.append(lock((a, 1.35), (a + 0.32, 0.66 + 0.2 * smooth(1.6, 0.3, abs(a)) + 0.05 * r.rand()), H_, 0.112, 1.1, w=(0.052, 0.098, 0.083, 0.018), c=cc))
    return L
def hairc(a, b, hi): return lambda p, n: mix(mix(a, b, np.clip(0.42 + 0.5 * n[:, 1] + 0.5 * (p[:, 1] - Y0 - 0.1), 0, 1)), hi, 0.45 * smooth(0.55, 1.0, n[:, 1] * 0.9 + 0.12))
def leaf(name, L, W, lo, hi, up): sculpt(name, blade((0, -0.03, 0), (0, 1, 0), L, W, 0.042, up, 0.22, 0.35), (-0.24, -0.06, -0.2), (0.24, L + 0.07, 0.2), lambda p, n: mix(lo, hi, smooth(0, L, p[:, 1])), 600, 90, 0.4)
def mo():
    """The sprout: green leafy hair, a yellow jacket."""
    hair = join(cap(), *locks(9, 7), k=0.035); human("mo", ("#f2b184", "#ffdcb8", "#f58d6c"), ("#f0a01e", "#ffd84e", "#c9791a"), ("#d42a24", "#ff6448"), ("#1c44a8", "#3f78ec"), ("#8a3c18", "#cc6c34", "#fff0d8", "#e08a48"), ("#0a5b78", "#4fc8f0"), "#1a6a30", hair=hair)
    sculpt("mo.hair", hair, HL, HH, hairc("#23902f", "#6fd03a", "#c8f466"), 5600, 150, 0.8, 0.06, H_head, "#14522a")
    for i, l in enumerate((0.22, 0.32, 0.25)): leaf(f"mo.tuft{i}", l, 0.095, "#3fae34", "#b8f050", (1, 0, 0.35 * (i - 1)))
def ba():
    """The bramble: a big ripe raspberry pulled down like a hat, a plum fringe, a magenta jacket."""
    fr = join(cut(egg((-0.03, Y0 + 0.03, 0), (0.288, 0.225, 0.28)), box((0.43, Y0 - 0.15, 0), (0.40, 0.28, 0.56), 0.08), 0.04), *[lock((-0.75 + i * 0.36, 0.86), (-0.62 + i * 0.36, 0.42 + 0.05 * (i % 2)), (0.282, 0.266, 0.268), 0.07, 1.02, w=(0.05, 0.085, 0.07, 0.018), c=(-0.015, Y0 + 0.028, 0)) for i in range(5)], k=0.03); fr = cut(fr, box((0, Y0 - 0.42, 0), (1, 0.32, 1), 0.02), 0.03)
    c0 = A(-0.05, Y0 + 0.19, 0); RR = A(0.325, 0.27, 0.315); B = []; rows = ((0.02, 13), (0.42, 12), (0.8, 9), (1.17, 5), (1.5, 1))
    for j, (e, m) in enumerate(rows):
        for i in range(m): a = (i + 0.5 * (j % 2)) * 2 * PI / m; d = A(math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)); B.append(egg(tuple(c0 + d * RR), (0.088, 0.085, 0.088)))
    tilt = lambda f: (lambda p: f((p - c0) @ turn(0, 0, 0.16) + c0)); berry = tilt(join(cut(egg(tuple(c0), tuple(RR)), box((0, c0[1] - 0.36, 0), (1, 0.32, 1), 0.02), 0.03), *B, k=0.02)); hair = lambda p: np.minimum(fr(p), berry(p))
    human("ba", ("#c07848", "#eeb080", "#d87858"), ("#c81c74", "#ff5aa4", "#8c1258"), ("#0f8f88", "#4fe4cc"), ("#5424a8", "#9054f0"), ("#e8e0f0", "#ffffff", "#ffb0d8", "#ff6aac"), ("#4a1a7a", "#c07aff"), "#4a1c50", hair=hair, blush="#f0705c", knob="#ffe070")
    sculpt("ba.hair", fr, HL, HH, hairc("#4c1c68", "#8c40ac", "#c88ae0"), 2600, 140, 0.7, 0.06, berry); sculpt("ba.hair", berry, HL, HH, lambda p, n: mix(mix("#c0143c", "#ff4a68", np.clip(0.4 + 0.55 * n[:, 1] + 0.4 * (p[:, 1] - c0[1]), 0, 1)), "#ffa0a8", 0.5 * smooth(0.72, 1.0, n[:, 1] * 0.8 + 0.25 * n[:, 0])), 7000, 150, 1.0, 0.05, fr, "#8a0a30")
    for i, l in enumerate((0.27, 0.2, 0.27)): leaf(f"ba.tuft{i}", l, 0.1, "#2f9a34", "#a8ec50", (1, 0, 0.35 * (i - 1)))
def pip():
    """The acorn: a scaly brown cup for a cap, ginger hair under it, a teal jacket."""
    fr = join(cap(cut_=-0.02), *locks(9, 0, 3, 0.5, 0.95), k=0.035); c0 = (-0.04, Y0 + 0.13, 0); base = cut(egg(c0, (0.36, 0.265, 0.35)), box((0.0, Y0 - 0.32, 0), (1, 0.42, 1), 0.02), 0.04); L = [base, ring((-0.04, Y0 + 0.125, 0), 0.325, 0.056)]
    for j, (e, w, m) in enumerate(((0.36, 0.135, 11), (0.72, 0.13, 9), (1.08, 0.115, 6))):
        for i in range(m): a = (i + 0.5 * (j % 2)) * 2 * PI / m; L.append(egg((c0[0] + 0.36 * math.cos(e) * math.cos(a), c0[1] + 0.265 * math.sin(e), 0.35 * math.cos(e) * math.sin(a)), (0.05, w * 0.72, w * 0.8), turn(0, -a, 0) @ turn(0, 0, e - 0.3)))
    tilt = lambda f: (lambda p: f((p - A(*c0)) @ turn(0, 0, 0.14) + A(*c0))); cup = tilt(join(*L, k=0.018)); hair = lambda p: np.minimum(fr(p), cup(p))
    human("pi", ("#f4b890", "#ffe4c8", "#f88c70"), ("#12908c", "#3cd4c0", "#0c6470"), ("#e8602c", "#ffa050"), ("#7a4428", "#b87444"), ("#d08c14", "#ffd048", "#fff6e0", "#fff0b0"), ("#3c7a1a", "#a0e040"), "#a84c1c", hair=hair, freckles=True, nose=(0.074, 0.062, 0.064))
    sculpt("pi.hair", fr, HL, HH, hairc("#d05c18", "#ff9434", "#ffd070"), 3000, 140, 0.7, 0.06, cup); sculpt("pi.hair", cup, HL, HH, lambda p, n: mix(mix("#844618", "#c8803c", np.clip(0.4 + 0.5 * n[:, 1] + 0.5 * (p[:, 1] - c0[1]), 0, 1)), "#f0b870", 0.5 * smooth(0.7, 1.0, n[:, 1])), 5200, 150, 1.0, 0.05, fr, "#5a2a10")
    sculpt("pi.tuft1", path([(0, -0.06, 0), (0.0, 0.07, 0), (-0.04, 0.16, 0), (-0.11, 0.2, 0)], (0.055, 0.042, 0.038, 0.05)), (-0.25, -0.12, -0.12), (0.12, 0.3, 0.12), shade("#6a3614", "#b87840", -0.05, 0.2), 500, 80, 0.4)
    for i in (0, 2): leaf(f"pi.tuft{i}", 0.26, 0.1, "#3fa234", "#b8f25a", (1, 0, 0.3 * (i - 1)))
def dilly():
    """The flower: a ring of coral petals round the face, a golden bob, a green jacket."""
    fr = join(cap(), *locks(11, 7, 9, 0.56, 1.0), mirror(egg((-0.03, Y0 - 0.13, 0.245), (0.12, 0.13, 0.075))), k=0.035); P_ = []
    for i in range(11): # they lean back, so they show from the side, which is how he is seen
        a = -PI / 2 + i * 2 * PI / 11
        if math.sin(a) < -0.72: continue
        d = A(-0.62, math.sin(a), math.cos(a)); d /= np.linalg.norm(d); w = A(0, -math.cos(a), math.sin(a)); th = np.cross(d, w); P_.append(egg(tuple(A(-0.03, Y0 + 0.06, 0) + d * 0.385), (0.045, 0.19, 0.122), np.stack([th, d, w], 1)))
    pet = join(*P_, ring((-0.10, Y0 + 0.05, 0), 0.27, 0.05, turn(0, 0, PI / 2)), k=0.012); r_ = lambda p: np.linalg.norm(p - A(-0.03, Y0 + 0.06, 0), axis=1) - 0.03; hair = lambda p: np.minimum(fr(p), pet(p))
    human("di", ("#f0b088", "#ffe0c4", "#f88470"), ("#2f9c3c", "#74dc50", "#1c6c34"), ("#1c5cd8", "#64b8ff"), ("#e8e4d0", "#fffdf0"), ("#d02c5c", "#ff6c90", "#fff6e8", "#ffd0dc"), ("#0a5a8a", "#5ad0ff"), "#b06a14", hair=hair, blush="#ff7c80", nose=(0.066, 0.056, 0.058), knob="#ffe070")
    sculpt("di.hair", fr, HL, HH, hairc("#e09418", "#ffd040", "#fff0a0"), 4800, 150, 0.7, 0.06, pet); sculpt("di.hair", pet, (-0.56, -0.36, -0.66), (0.2, 0.88, 0.66), lambda p, n: mix(mix("#e83c30", "#ff7c50", smooth(0.24, 0.42, r_(p))), "#ffb480", smooth(0.42, 0.56, r_(p))), 3600, 150, 0.8, 0.05, fr, "#a02040")
    for i, l in enumerate((0.2, 0.26, 0.2)): leaf(f"di.tuft{i}", l, 0.07, "#ffb42c", "#fff080", (1, 0, 0.35 * (i - 1)))
def leg(n, tr, c1, c2, sole, cuff, K=1.06):
    """Three parts, each made round its own joint (Mikey, 30 Dec 2026: "Upgrade our heroes"): the thigh from the hip, the shin from the knee, the boot from the ankle. The knee is the same ball on both, so it stays whole however far it bends."""
    top, mid = KNEE, ANKLE - KNEE; y = ANKLE - LEG; q = lambda f: (lambda p: K * f((p - A(0, y, 0)) / K)); up = lambda *a: join(*a, k=0.07); tc = lambda p, m: mix(tr[0], tr[1], np.clip(0.45 + 0.5 * m[:, 2] + 0.3 * m[:, 1] + 0.25 * m[:, 0], 0, 1))
    thigh = rod((0, 0.05, 0), (0, -top, 0), 0.118, 0.103); shin = join(rod((0, 0, 0), (0, -mid, 0), 0.099, 0.088), egg((-0.022, -0.065, 0), (0.092, 0.09, 0.094)), k=0.03)
    f = q(up(egg((0.075, 0.098, 0), (0.135, 0.085, 0.09)), egg((-0.035, 0.105, 0), (0.09, 0.09, 0.08)), rod((-0.01, 0.09, 0), (-0.005, 0.15, 0), 0.08, 0.076))); s = q(join(box((0.045, 0.018, 0), (0.168, 0.03, 0.096), 0.03), box((-0.06, 0.012, 0), (0.06, 0.035, 0.084), 0.025), k=0.02)); c = q(ring((-0.005, 0.155, 0), 0.068, 0.03, wave=lambda a, r: 0.12 * np.sin(a * 5))); st = q(path([(0.1, 0.15, -0.045), (0.12, 0.155, 0), (0.1, 0.15, 0.045)], (0.013, 0.016, 0.013))); allf = lambda p: np.minimum(f(p), np.minimum(s(p), c(p)))
    sculpt(f"{n}.leg", thigh, (-0.2, -0.4, -0.2), (0.2, 0.24, 0.2), tc, 420, 72, 0.7); sculpt(f"{n}.shin", shin, (-0.2, -0.36, -0.2), (0.2, 0.2, 0.2), tc, 420, 72, 0.7); lo, hi = (-0.24, y - 0.05, -0.18), (0.34, y + 0.32, 0.18)
    sculpt(f"{n}.foot", f, lo, hi, shade(c1, c2, y + 0.02, y + 0.2 * K), 900, 72, 1, around=allf); sculpt(f"{n}.foot", s, lo, hi, sole, 500, 72, 1, around=allf); sculpt(f"{n}.foot", c, lo, hi, cuff, 500, 72, 1, around=allf); sculpt(f"{n}.foot", st, lo, hi, cuff, 200, 84, 0)
H_head = egg(C0, (0.285, 0.265, 0.268))
def clothes():
    """What they put on over it, cut for these bodies."""
    n = "c"; R = 0.27; by = -0.15; r = np.random.RandomState(4)
    for j in range(2):
        for i in range(8): a = (i + 0.5 * j) * 2 * PI / 8; y = by - 0.09 + j * 0.13; q = r.rand(); K = R - 0.03 * j; sculpt("c.coat", egg((math.cos(a) * K, y, math.sin(a) * K), (0.07, 0.088, 0.125), turn(0, -a, 0)), (math.cos(a) * K - 0.17, y - 0.13, math.sin(a) * K - 0.17), (math.cos(a) * K + 0.17, y + 0.13, math.sin(a) * K + 0.17), lambda p, m: mix(["#6c84b0", "#8ca4c8", "#7c90c4"][int(q * 2.99)], "#eef6ff", np.clip(0.4 + 0.55 * m[:, 1], 0, 1)), 170, 40, 0.6)
    prof = np.array([(R - 0.03, by - 0.19), (R + 0.035, by - 0.11), (R + 0.045, by + 0.0), (R - 0.0, by + 0.11), (R - 0.07, by + 0.16)]); jac = shell(prof, 0.026); lo, hi = (-R - 0.16, by - 0.3, -R - 0.16), (R + 0.16, by + 0.3, R + 0.16)
    sculpt("c.jacket", jac, lo, hi, lambda p, m: mix("#c4141c", "#ff5030", smooth(by - 0.2, by + 0.15, p[:, 1])), 2600, 120, 0.6); sculpt("c.jacket", ring((0, by + 0.165, 0), R - 0.075, 0.042), lo, hi, shade("#2f8a2f", "#8fdc48", by + 0.12, by + 0.21), 800, 90, 0.5)
    for i in (0, 1): y = by + 0.05 - i * 0.1; sculpt("c.gold", egg((R + 0.05 + 0.012 * i, y, 0), (0.024, 0.036, 0.036)), (R - 0.02, y - 0.08, -0.07), (R + 0.12, y + 0.08, 0.07), "#ffcf3a", 160, 30, 0)
    pep = path([(0, 0.0, 0), (0.0, 0.13, 0), (-0.03, 0.3, 0), (-0.13, 0.46, 0), (-0.26, 0.52, 0)], (0.23, 0.215, 0.155, 0.085, 0.02), 6); pep = cut(pep, box((0, -0.4, 0), (1, 0.4, 1), 0.001), 0.03); sculpt("c.hat", pep, (-0.4, -0.05, -0.3), (0.3, 0.62, 0.3), lambda p, m: mix("#d01420", "#ff6a34", np.clip(smooth(0, 0.5, p[:, 1]) * 0.8 + 0.25 * m[:, 1], 0, 1)), 1500, 84, 0.4)
    sculpt("c.hat", join(ring((0, 0, 0), 0.225, 0.045), *[blade((math.cos(a) * 0.17, 0.05, math.sin(a) * 0.17), (math.cos(a), -0.1, math.sin(a)), 0.17, 0.075, 0.02, curl=0.5) for a in np.arange(7) * 2 * PI / 7], k=0.04), (-0.42, -0.16, -0.42), (0.42, 0.12, 0.42), shade("#2a7a2c", "#8fe04a", -0.12, 0.08), 1700, 100, 0.5)
    # the wing coat: a cream scarf, a seed for a back pack, goggles pushed up on the brow
    H.scarf("c.wing", -0.02, 0.2, 0.074, "#e0a43a", "#fff0bc", (-0.05, -0.02, 0.24)); sculpt("c.wing.scarf", egg((-0.29, -0.1, 0), (0.11, 0.15, 0.145)), (-0.46, -0.3, -0.2), (-0.12, 0.1, 0.2), shade("#9c5420", "#f0b05c", -0.24, 0.04), 450, 50, 0.4)
    M = turn(0, 0, 0.32); o = A(-0.02, Y0 + 0.13, 0); sculpt("c.goggles", ring(tuple(o), 0.33, 0.03, M), (-0.5, Y0 - 0.12, -0.42), (0.42, Y0 + 0.38, 0.42), "#7a4218", 700, 110, 0.4)
    for s in (-1, 1): g = M @ turn(0, -s * 0.36, 0) @ turn(0, 0, -PI / 2); c = tuple(o + M @ A(0.35 * math.cos(0.36), 0, s * 0.35 * math.sin(0.36))); lo, hi = tuple(q - 0.14 for q in c), tuple(q + 0.14 for q in c); sculpt("c.goggles", ring(c, 0.072, 0.025, g), lo, hi, "#8a4c20", 400, 50, 0); sculpt("c.lens", egg(c, (0.072, 0.024, 0.072), g), lo, hi, lambda p, m: mix("#3fb0e0", "#eafcff", smooth(-0.06, 0.06, p[:, 1] - c[1])), 160, 40, 0)
    for s in (-1, 1): sculpt("c.legs", join(path([(-0.12, -0.24, s * 0.2), (-0.3, -0.04, s * 0.26), (-0.42, 0.16, s * 0.28)], (0.055, 0.082, 0.042)), egg((-0.43, 0.17, s * 0.28), 0.05), path([(-0.43, 0.17, s * 0.28), (-0.5, -0.12, s * 0.29), (-0.55, -0.4, s * 0.29)], (0.038, 0.032, 0.026)), path([(-0.55, -0.4, s * 0.29), (-0.47, -0.44, s * 0.29), (-0.39, -0.43, s * 0.29)], (0.03, 0.028, 0.015)), k=0.04), (-0.66, -0.52, s * 0.27 - 0.14), (-0.02, 0.28, s * 0.27 + 0.14), lambda p, m: mix("#5cae2c", "#dcf86c", np.clip(0.45 + 0.5 * m[:, 1], 0, 1)), 900, 90, 0.5)
if __name__ == "__main__": together(sys.argv[1], [mo, ba, pip, dilly, clothes])
