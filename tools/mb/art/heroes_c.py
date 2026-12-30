"""The four heroes with real bodies (30 Dec 2026). python heroes_c.py ../../../public/mb/art/heroes_c
Mikey asked whether our characters can have the detail of the best platform heroes. What makes a hero read from across a room: a head, a neck,
a chest, arms and long legs that are each their own plain colour, a face with a nose you can see from the side, and big pale hands. All four have the
same bones (hip, knee, ankle, neck, shoulder, elbow), so everything one can wear fits the others; what differs is the face, the colours and above all what is on the head."""
import os; os.environ.setdefault("NEAT", "1")
import heroes as H; from heroes import *; FINE[0] = 0.62
Y0 = 0.2; C0 = (0.0, Y0, 0); LEG = 0.52; KNEE = 0.215; ANKLE = 0.385; near = lambda p, c: np.linalg.norm(p - A(*c), axis=1)
def tone(c, k=0.66, y=None):
    """One plain colour and one darker shade of the same colour underneath. Never a fade to a pale one (Mikey, 30 Dec 2026: "the coloring, the shades … it just looks great, and it's consistent")."""
    c = c if isinstance(c, np.ndarray) else rgb(c); return lambda p, n: mix(c * k, c, smooth(-0.85, 0.15, n[:, 1]))
def creased(f, L):
    """Folds in cloth: each a soft groove where a tilted plane cuts the shape: (a point on it, which way it faces, how wide, how deep)."""
    L = [(A(*q), A(*d) / np.linalg.norm(A(*d)), w, h) for q, d, w, h in L]
    return lambda p: f(p) + sum(h * np.exp(-(((p - q) @ d) / w) ** 2) for q, d, w, h in L)
DEEP = "#5a4650"
def human(n, sk, coat, trim, legs, boots, iris, brow, nose=(0.098, 0.084, 0.09), freckles=False, blush="#f07858", hair=None, knob="#ffd23c", sole="#3a2018", bw=1.0):
    """sk = skin and the redder nose. coat, trim, legs, boots = one colour each: bright, bright, dark, dark; the gloves are always white. Those five steps are what makes them read from across the room."""
    SK, NO = sk; R = (0.275, 0.265, 0.262); nx = 0.325; ny = Y0 - 0.03
    skull = join(egg(C0, R), egg((0.06, Y0 - 0.12, 0), (0.225, 0.15, 0.205)), mirror(egg((0.165, Y0 - 0.085, 0.115), (0.1, 0.082, 0.095))), k=0.1); head = join(join(skull, egg((nx, ny, 0), nose), k=0.022), mirror(cut(egg((-0.03, Y0 - 0.02, 0.27), (0.062, 0.084, 0.044)), egg((-0.014, Y0 - 0.02, 0.316), (0.034, 0.05, 0.026)), 0.02)), k=0.03); base = tone(SK, 0.74)
    def hc(p, m):
        c = base(p, m); c = mix(c, NO, 0.5 * smooth(0.12, 0.07, near(p, (nx + 0.02, ny, 0))))
        for s in (-1, 1):
            c = mix(c, blush, 0.3 * smooth(0.11, 0.02, near(p, (0.21, Y0 - 0.095, s * 0.185)))); c = mix(c, NO, 0.6 * smooth(0.05, 0.02, near(p, (-0.02, Y0 - 0.02, s * 0.295))))
            if freckles: c = mix(c, "#a85028", 0.85 * spots(p, [(0.232, Y0 - 0.062, s * 0.155, 0.015), (0.205, Y0 - 0.085, s * 0.19, 0.015), (0.232, Y0 - 0.106, s * 0.15, 0.014)]))
        return c
    prof = [(0, -0.30), (0.165, -0.298), (0.212, -0.265), (0.222, -0.2), (0.212, -0.12), (0.18, -0.04), (0.115, 0.03), (0, 0.04)]; sq = lambda f: (lambda p: f(p * A(1.04, 1, 0.93)))
    jac = creased(join(sq(turned(prof)), egg((0.035, -0.17, 0), (0.2, 0.12, 0.205)), mirror(egg((-0.02, -0.068, 0.2), (0.088, 0.076, 0.082))), k=0.08), [((0.0, -0.225, 0.2), (0.25, 1, 0.5), 0.016, 0.009), ((0.0, -0.225, -0.2), (0.25, 1, -0.5), 0.016, 0.009), ((0.1, -0.12, 0.2), (0.75, 1, 0.1), 0.014, 0.006), ((0.1, -0.12, -0.2), (0.75, 1, -0.1), 0.014, 0.006)])
    hem = sq(ring((0, -0.275, 0), 0.203, 0.036)); trs = join(egg((-0.005, -0.335, 0), (0.2, 0.115, 0.232)), k=0.01); zipp = path([(0.205, -0.02, 0), (0.246, -0.1, 0), (0.25, -0.18, 0), (0.24, -0.245, 0)], (0.012,) * 4); allb = lambda p: np.minimum(np.minimum(jac(p), hem(p)), np.minimum(trs(p), head(p)))
    lo, hi = (-0.34, -0.5, -0.34), (0.34, 0.12, 0.34)
    sculpt(f"{n}.head", head, (-0.4, -0.2, -0.4), (0.48, 0.56, 0.4), hc, 5200, 130, 0.9, 0.06, lambda p: np.minimum(hair(p), jac(p)), "#8a4438"); sculpt(f"{n}.body", jac, lo, hi, tone(coat), 2800, 110, 1.3, 0.09, allb, DEEP); sculpt(f"{n}.body", hem, lo, hi, tone(coat, 0.6), 800, 100, 1.2, around=allb, tint=DEEP); sculpt(f"{n}.body", trs, lo, hi, tone(legs, 0.88), 700, 80, 0.8, around=allb, tint=DEEP)
    sculpt(f"{n}.body", zipp, (0.1, -0.3, -0.06), (0.32, 0.05, 0.06), tone(rgb(coat) * 0.5), 260, 60, 0); sculpt(f"{n}.body", egg((0.25, -0.085, 0), (0.018, 0.034, 0.022)), (0.2, -0.14, -0.06), (0.32, 0, 0.06), knob, 140, 30, 0)
    cloth(n, trim); face(n, iris, SK, SK, brow, (0.046, 0.118, 0.082), 1.15, True); q_ = PARTS[f"{n}.smile"]; q_["c"] = [np.ones_like(c_) * rgb("#5e1c16") for c_ in q_["c"]]; PARTS.pop(f"{n}.brow"); sculpt(f"{n}.brow", path([(-0.004, -0.018, -0.1), (0.014, 0.012, -0.045), (0.016, 0.016, 0.03), (0, -0.014, 0.1)], tuple(q * bw for q in (0.02, 0.036, 0.038, 0.018))), (-0.07, -0.09, -0.16), (0.08, 0.1, 0.16), brow, 420, 50, 0); leg(n, legs, boots, sole)
    sl = tone(coat); sculpt(f"{n}.arm", creased(join(egg((0, 0.0, 0), 0.08), rod((0, 0, 0), (0, -0.14, 0), 0.075, 0.07), k=0.05), [((0.05, -0.07, 0), (0.5, 1, 0), 0.012, 0.005)]), (-0.13, -0.26, -0.13), (0.13, 0.13, 0.13), sl, 700, 64, 1.0, tint=DEEP)
    for w, s in (("L", 1), ("R", -1)): # a white glove with a thick rolled edge, big enough to be read in a run
        y = -0.2; palm = join(egg((0.0, y, 0), (0.108, 0.1, 0.086)), *[path([(0.052 - 0.05 * i, y - 0.05, 0), (0.066 - 0.059 * i, y - 0.105, 0.002), (0.058 - 0.05 * i, y - 0.138 + 0.01 * abs(i - 1), 0.0)], (0.046, 0.047, 0.04)) for i in range(3)], path([(0.066, y + 0.04, -s * 0.035), (0.125, y + 0.012, -s * 0.06), (0.143, y - 0.036, -s * 0.06)], (0.045, 0.044, 0.037)), k=0.02); cu = ring((0, -0.098, 0), 0.066, 0.036); arm = rod((0, 0.0, 0), (0, -0.1, 0), 0.062, 0.062); allf = lambda p: np.minimum(np.minimum(palm(p), cu(p)), arm(p)); lo, hi = (-0.18, -0.42, -0.16), (0.22, 0.1, 0.16)
        sculpt(f"{n}.fore{w}", arm, lo, hi, sl, 360, 64, 0.9, around=allf, tint=DEEP); sculpt(f"{n}.fore{w}", palm, lo, hi, tone("#fbfaf6", 0.8), 1700, 116, 1.2, reach=0.05, around=allf, tint="#8c8ca4"); sculpt(f"{n}.fore{w}", cu, lo, hi, tone(trim), 600, 80, 1.1, around=allf, tint=DEEP)
def cloth(n, c):
    """The neckerchief: one plain colour, a few folds, a knot at the side and two short ends that fly."""
    f = ring((0, -0.008, 0), 0.165, 0.058, turn(0, 0, 0.05), 1.3, lambda a, q: 0.12 * np.sin(a * 3 + 1)); kn = egg((-0.12, -0.02, 0.17), (0.062, 0.058, 0.056)); lo, hi = (-0.36, -0.2, -0.36), (0.36, 0.19, 0.36); w = lambda p: np.minimum(f(p), kn(p)); sculpt(f"{n}.scarf", f, lo, hi, tone(c), 2600, 130, 1.3, 0.07, w, DEEP); sculpt(f"{n}.scarf", kn, lo, hi, tone(c), 360, 110, 1.3, 0.07, w, DEEP)
    for i, (a, L, W) in enumerate(((1.8, 0.34, 0.088), (2.3, 0.27, 0.075))):
        u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 13)); k = W * (0.4 + 0.75 * v ** 0.8) * np.sqrt(np.clip(1 - np.clip((v - 0.72) / 0.29, 0, 1) ** 2.4, 0.02, 1)); x = u * k; y = v * L; z = 0.028 * np.sin(v * 6 + i) + 0.02 * np.sin(u * 4 + i) * v + 0.03 * i; q = np.clip(0.8 + 0.25 * np.sin(u * 4 + i + 0.8) * v, 0.55, 1)[..., None]; ca, sa = math.cos(a), math.sin(a); grid(f"{n}.tail", np.stack([x * ca - y * sa, x * sa + y * ca, z], -1), rgb(c) * q)
HL, HH = (-0.52, -0.2, -0.52), (0.52, 0.78, 0.52)
def spots(p, L): return np.max([smooth(r, r * 0.8, near(p, c)) for *c, r in L], 0)
def nape(k=7, seed=3, low=0.0, side=0.08):
    """Hair under a hat: a full back of the head that ends in a few thick locks, and a side piece in front of each ear."""
    r = np.random.RandomState(seed); back = cut(egg((-0.05, Y0 + 0.01, 0), (0.27, 0.262, 0.28)), join(box((0.34, Y0 - 0.1, 0), (0.33, 0.5, 0.6), 0.06), box((0, Y0 - 0.47 + low, 0), (1, 0.32, 1), 0.04), k=0.05), 0.03)
    L = [lock((PI + (i - (k - 1) / 2) * 0.38, 0.1), (PI + (i - (k - 1) / 2) * 0.40, -0.72 + 0.1 * r.rand()), (0.27, 0.262, 0.275), 0.03, 1.0, w=(0.06, 0.082, 0.07, 0.024), c=(-0.045, Y0 + 0.02, 0)) for i in range(k)]
    return join(back, *L, mirror(path([(0.05, Y0 + 0.15, 0.25), (0.075, Y0 + 0.05, 0.262), (0.07, Y0 - side, 0.245)], (0.05, 0.05, 0.018))), k=0.03)
def hairc(c, hi): c, hi = rgb(c), rgb(hi); return lambda p, n: mix(mix(c * 0.7, c, smooth(-0.8, 0.2, n[:, 1])), hi, 0.5 * smooth(0.45, 0.95, n[:, 1]))
def brim(x): return Y0 + 0.125 + x * 0.36 # how high the edge of a hat sits: down at the neck, up over the brows
def leaf(name, L, W, lo, hi, up): sculpt(name, blade((0, -0.03, 0), (0, 1, 0), L, W, 0.042, up, 0.22, 0.35), (-0.24, -0.06, -0.2), (0.24, L + 0.07, 0.2), lambda p, n: mix(lo, hi, smooth(0, L, p[:, 1])), 600, 90, 0.4)
TILT = turn(0, 0, math.atan(0.36))
def mo():
    """The sprout: a soft leaf-green beanie with two leaves growing out of it, thick brown hair, a golden jacket, dark blue trousers."""
    c0 = (-0.035, Y0 + 0.075, 0); dome = join(egg(c0, (0.305, 0.265, 0.292)), egg((-0.13, Y0 + 0.24, 0), (0.17, 0.13, 0.18)), k=0.12); under = box((0, -0.4, 0), (1, 0.4, 1), 0.001); under_ = lambda p: under((p - A(0, brim(0), 0)) @ TILT)
    knit = creased(cut(dome, under_, 0.02), [((-0.16, Y0 + 0.2, 0), (0.75, 1, 0), 0.02, 0.012), ((-0.2, Y0 + 0.29, 0), (1.0, 0.8, 0), 0.018, 0.008)]); cuff = lambda p: ring((0, 0, 0), 0.272, 0.05, None, 1.35, lambda a, q: 0.035 * np.cos(a * 34))((p - A(-0.022, brim(-0.022) + 0.028, 0)) @ TILT); hat = lambda p: np.minimum(knit(p), cuff(p))
    r_ = np.random.RandomState(2); curls = [egg((x + 0.012 * r_.rand(), y, z), (0.066, 0.062, 0.058)) for x, y, z in ((0.075, Y0 + 0.11, 0.235), (0.015, Y0 + 0.075, 0.262), (-0.085, Y0 + 0.04, 0.262), (-0.1, Y0 - 0.05, 0.245), (-0.17, Y0 + 0.02, 0.215), (-0.18, Y0 - 0.075, 0.19), (-0.25, Y0 + 0.0, 0.12), (-0.24, Y0 - 0.095, 0.1), (-0.275, Y0 + 0.0, 0.0), (-0.255, Y0 - 0.11, 0.0))]; fr = join(cut(egg((-0.06, Y0 + 0.02, 0), (0.25, 0.25, 0.265)), join(box((0.34, Y0 - 0.1, 0), (0.32, 0.5, 0.6), 0.06), box((0, Y0 - 0.45, 0), (1, 0.32, 1), 0.04), k=0.05), 0.03), mirror(join(*curls, k=0.018)), k=0.02); hair = lambda p: np.minimum(fr(p), hat(p))
    human("mo", ("#fdbb8c", "#f58a5c"), "#f2a30f", "#d8261c", "#25407e", "#7a421a", ("#1f6e1c", "#7ed032"), "#5a2f10", hair=hair, nose=(0.082, 0.072, 0.076), freckles=True)
    sculpt("mo.hair", fr, HL, HH, hairc("#7a4218", "#a8622a"), 4200, 150, 1.0, 0.06, lambda p: np.minimum(hat(p), H_head(p)), DEEP); sculpt("mo.hair", knit, HL, HH, tone("#2f9c2a", 0.6), 2600, 130, 1.2, 0.07, hair, DEEP); sculpt("mo.hair", cuff, HL, HH, tone("#257f22", 0.62), 3000, 170, 1.0, 0.04, hair, DEEP)
    for i, l in enumerate((0.29, 0.05, 0.32)): leaf(f"mo.tuft{i}", l, 0.115 if i != 1 else 0.03, "#2f9c2a", "#74cf34", (1, 0, 0.35 * (i - 1)))
def ba():
    """The bramble: a big raspberry pulled down like a hat, a short black beard round the jaw, a raspberry jacket, dark plum trousers."""
    c0 = A(-0.045, Y0 + 0.15, 0); RR = A(0.3, 0.25, 0.292); B = []; rows = ((0.05, 11), (0.5, 9), (0.95, 6), (1.4, 2))
    for j, (e, m) in enumerate(rows):
        for i in range(m): a = (i + 0.5 * (j % 2)) * 2 * PI / m; d = A(math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)); B.append(egg(tuple(c0 + d * RR), (0.108, 0.1, 0.108)))
    tilt = lambda f: (lambda p: f((p - c0) @ turn(0, 0, 0.3) + c0)); berry = tilt(join(cut(egg(tuple(c0), tuple(RR)), box((0, c0[1] - 0.36, 0), (1, 0.32, 1), 0.02), 0.03), *B, k=0.03))
    beard = cut(join(egg((0.05, Y0 - 0.115, 0), (0.25, 0.178, 0.236)), egg((0.2, Y0 - 0.235, 0), (0.1, 0.07, 0.12)), mirror(path([(0.02, Y0 + 0.1, 0.268), (0.05, Y0 - 0.03, 0.262), (0.09, Y0 - 0.13, 0.225)], (0.035, 0.045, 0.05))), k=0.05), join(egg((0.33, Y0 - 0.1, 0), (0.2, 0.128, 0.172)), box((0.3, Y0 + 0.17, 0), (0.24, 0.19, 0.225), 0.02), k=0.04), 0.03); fr = join(nape(7, 5, 0.03, 0.03), beard, k=0.02); hair = lambda p: np.minimum(fr(p), berry(p))
    human("ba", ("#b06c40", "#a04e34"), "#cc1650", "#17a596", "#3c2468", "#4a2618", ("#5a2a08", "#b8701c"), "#1c100e", hair=hair, blush="#b84c34", bw=0.95, nose=(0.105, 0.078, 0.098), sole="#24140e")
    sculpt("ba.hair", fr, HL, HH, hairc("#241411", "#46302a"), 5000, 150, 1.0, 0.06, lambda p: np.minimum(berry(p), H_head(p)), DEEP); sculpt("ba.hair", berry, HL, HH, tone("#d01c4c", 0.55), 6000, 140, 1.7, 0.06, fr, "#7a2040")
    for i, l in enumerate((0.23, 0.2, 0.23)): leaf(f"ba.tuft{i}", l, 0.105, "#23842a", "#5cc034", (1, 0, 0.35 * (i - 1)))
def pip():
    """The acorn: a scaly brown cup for a cap, ginger hair under it, freckles, a teal jacket, dark brown trousers."""
    c0 = (-0.035, Y0 + 0.12, 0); base = cut(egg(c0, (0.325, 0.25, 0.315)), box((0.0, c0[1] - 0.42, 0), (1, 0.42, 1), 0.02), 0.04); L = [base, ring((-0.035, c0[1] + 0.012, 0), 0.3, 0.05)]
    for j, (e, w, m) in enumerate(((0.42, 0.14, 10), (0.82, 0.13, 8), (1.2, 0.11, 5))):
        for i in range(m): a = (i + 0.5 * (j % 2)) * 2 * PI / m; L.append(egg((c0[0] + 0.325 * math.cos(e) * math.cos(a), c0[1] + 0.25 * math.sin(e), 0.315 * math.cos(e) * math.sin(a)), (0.05, w * 0.76, w * 0.84), turn(0, -a, 0) @ turn(0, 0, e - 0.3)))
    tilt = lambda f: (lambda p: f((p - A(*c0)) @ turn(0, 0, 0.3) + A(*c0))); cup = tilt(join(*L, k=0.022)); fr = nape(7, 8); hair = lambda p: np.minimum(fr(p), cup(p))
    human("pi", ("#fcbd94", "#f28c64"), "#0f9088", "#e8641a", "#4c2e20", "#8a5212", ("#2c6e14", "#7cc82c"), "#8c3a0c", hair=hair, nose=(0.086, 0.074, 0.078), bw=0.75)
    sculpt("pi.hair", fr, HL, HH, hairc("#c8500e", "#ee8428"), 4200, 150, 1.0, 0.06, lambda p: np.minimum(cup(p), H_head(p)), DEEP); sculpt("pi.hair", cup, HL, HH, tone("#8c5020", 0.55), 5400, 150, 1.6, 0.05, fr, DEEP)
    sculpt("pi.tuft1", path([(0, -0.06, 0), (0.0, 0.07, 0), (-0.04, 0.15, 0), (-0.1, 0.18, 0)], (0.055, 0.042, 0.038, 0.05)), (-0.25, -0.12, -0.12), (0.12, 0.3, 0.12), tone("#6a3a18"), 500, 80, 0.4)
    for i in (0, 2): leaf(f"pi.tuft{i}", 0.24, 0.105, "#2f8c2a", "#74c834", (1, 0, 0.3 * (i - 1)))
def dilly():
    """The flower: a ring of coral petals round the face, golden hair, a coral jacket, dark green trousers."""
    fringe = [lock((-1.0 + i * 0.34, 1.0), (-0.72 + i * 0.36, 0.58 - 0.09 * abs(i - 2)), (0.28, 0.268, 0.268), 0.06, 1.0, w=(0.06, 0.092, 0.08, 0.02), c=(-0.01, Y0 + 0.02, 0)) for i in range(6)]; top = cut(egg((-0.025, Y0 + 0.05, 0), (0.285, 0.25, 0.28)), join(box((0.42, Y0 - 0.12, 0), (0.40, 0.30, 0.56), 0.08), box((0.02, Y0 - 0.40, 0), (1, 0.32, 1), 0.04), k=0.06), 0.04)
    fr = join(top, *fringe, nape(7, 9, 0.0, 0.1), mirror(egg((-0.02, Y0 - 0.12, 0.25), (0.105, 0.125, 0.07))), k=0.03); P_ = []
    for i in range(9): # they lean back, so they show from the side, which is how she is seen
        a = -PI / 2 + i * 2 * PI / 9
        if math.sin(a) < -0.72: continue
        d = A(-0.62, math.sin(a), math.cos(a)); d /= np.linalg.norm(d); w = A(0, -math.cos(a), math.sin(a)); th = np.cross(d, w); P_.append(egg(tuple(A(-0.03, Y0 + 0.06, 0) + d * 0.36), (0.05, 0.18, 0.14), np.stack([th, d, w], 1)))
    pet = join(*P_, ring((-0.10, Y0 + 0.05, 0), 0.25, 0.05, turn(0, 0, PI / 2)), k=0.012); hair = lambda p: np.minimum(fr(p), pet(p))
    human("di", ("#fdb890", "#f48468"), "#e84430", "#f4b41a", "#1f5a38", "#7a2430", ("#0a6a70", "#28bcc0"), "#8a4a0c", hair=hair, blush="#f4705c", nose=(0.078, 0.066, 0.07), knob="#ffffff", bw=0.55)
    sculpt("di.hair", fr, HL, HH, hairc("#e8960c", "#ffc832"), 5600, 150, 1.0, 0.06, pet, DEEP); sculpt("di.hair", pet, (-0.56, -0.36, -0.66), (0.2, 0.88, 0.66), tone("#ee4c30", 0.62), 3600, 150, 1.4, 0.06, fr, "#8a3040")
    for i, l in enumerate((0.17, 0.22, 0.17)): leaf(f"di.tuft{i}", l, 0.07, "#e8960c", "#ffc832", (1, 0, 0.35 * (i - 1)))
def leg(n, tr, bo, sole, K=1.08):
    """Three parts, each made round its own joint (Mikey, 30 Dec 2026: "Upgrade our heroes"): the thigh from the hip, the shin from the knee, the boot from the ankle. The knee is the same ball on both, so it stays whole however far it bends."""
    top, mid = KNEE, ANKLE - KNEE; y = ANKLE - LEG; q = lambda f: (lambda p: K * f((p - A(0, y, 0)) / K)); tc = tone(tr, 0.7)
    thigh = rod((0, 0.05, 0), (0, -top, 0), 0.122, 0.106); shin = creased(join(rod((0, 0, 0), (0, -mid, 0), 0.095, 0.09), egg((-0.015, -0.075, 0), (0.09, 0.08, 0.091)), k=0.03), [((0.05, -mid + 0.025, 0), (0.35, 1, 0.1), 0.012, 0.007), ((0.05, -mid + 0.06, 0), (-0.4, 1, -0.1), 0.013, 0.007)])
    shoe = join(egg((0.082, 0.088, 0), (0.135, 0.086, 0.096)), egg((-0.035, 0.1, 0), (0.092, 0.095, 0.084)), rod((-0.01, 0.09, 0), (-0.005, 0.15, 0), 0.084, 0.082), k=0.07); flat_ = cut(shoe, box((0, -0.4, 0), (1, 0.405, 1), 0.001), 0.012); up = q(flat_); s = q(cut(lambda p: shoe(p) - 0.013, join(box((0, -0.4, 0), (1, 0.392, 1), 0.001), box((0, 0.44, 0), (1, 0.4, 1), 0.001), k=0.001), 0.014)); c = q(ring((-0.005, 0.155, 0), 0.07, 0.036)); allf = lambda p: np.minimum(up(p), np.minimum(s(p), c(p)))
    sculpt(f"{n}.leg", thigh, (-0.2, -0.4, -0.2), (0.2, 0.24, 0.2), tc, 420, 72, 0.9, tint=DEEP); sculpt(f"{n}.shin", shin, (-0.2, -0.36, -0.2), (0.2, 0.2, 0.2), tc, 620, 80, 0.9, tint=DEEP); lo, hi = (-0.24, y - 0.05, -0.18), (0.34, y + 0.32, 0.18)
    sculpt(f"{n}.foot", up, lo, hi, tone(bo, 0.6), 1100, 80, 1.3, around=allf, tint=DEEP); sculpt(f"{n}.foot", s, lo, hi, sole, 420, 72, 0.6, around=allf, tint=DEEP); sculpt(f"{n}.foot", c, lo, hi, tone(rgb(bo) * 0.78, 0.6), 500, 72, 1.2, around=allf, tint=DEEP)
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
if __name__ == "__main__": together(sys.argv[1], [pip, dilly, clothes])  # Mo and Barry are in heroes_d.py
