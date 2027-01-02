# ---------- who they are (read by guests.py) ----------
def rest_arms(s, L=(.13, -.36, TOP + .040), R=(-.15, -.34, TOP + .040), cl=14, cr=14):
    """forearms on the table"""
    s.hand("Left", L, (-.45, -.9, 0), (0, 0, -1), (.9, .25, -.5), cl); s.hand("Right", R, (.45, -.9, 0), (0, 0, -1), (-.9, .25, -.5), cr)
def glad(s, lift=.56):
    s.turn("Spine01", (1, 0, 0), -8); s.turn("Head", (1, 0, 0), -8)
    for a, k in (("Left", 1), ("Right", -1)): s.hand(a, (k * .27, -.26, lift), (k * .1, -.1, 1), (0, -1, 0), (k * .7, .1, -.8), 78, 50)
def sorry(s):
    s.turn("Spine01", (1, 0, 0), 12); s.turn("neck", (1, 0, 0), 14); s.turn("Head", (1, 0, 0), 12); rest_arms(s, (.10, -.30, TOP + .042), (-.10, -.30, TOP + .042), 40, 40)
def flat_cap(g, colour, band="#2c2620"):
    c, r, top = g.skull(); cz = g.brow + .040; w, d = r[0] + .010, r[1] + .014; n, k = 40, 12; vs, fs = [], []
    for i in range(k + 1):
        t = i / k; a = t * math.pi / 2
        for j in range(n): b = 2 * math.pi * j / n; f = -math.cos(b); fw = max(0, f); R = math.cos(a) ** .55; out = 1 + .10 * math.sin(a * 2) ; x = math.sin(b) * w * R * out; y = math.cos(b) * (d * out + fw * .034 * (1 - t) ** .5) * R; z = cz + math.sin(a) ** 1.2 * (.066 - .018 * fw) + -.016 * (1 - f) * (1 - t); vs.append((c[0] + x, c[1] + y - .004 * 0, z + .004 * math.sin(b * 5) * math.sin(a * 2)))
    vs.append((c[0], c[1], cz + .071)); fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k) for j in range(n)]; cap = obj("cap", vs, fs, "man"); setpts(cap, pts(cap) + normals(cap) * (nz(pts(cap), 26, 3) * .0022)[:, None]); g.prop(cap, colour, "Head")
    br = []; m = 14
    for s_ in (1, -1):
        for i in range(5):
            for j in range(m + 1): b = (j / m - .5) * 2.1; q = i / 4; R = 1 + q * .30 * math.cos(b * .80); br.append((c[0] + math.sin(b) * w * (1.01 + q * .06), c[1] - math.cos(b) * (d + .030) * R * 1.0 + .010, cz + .004 - q * .016 * math.cos(b) + s_ * .0035))
    q = 5 * (m + 1); fb = [(a := i * (m + 1) + j, a + 1, a + m + 2, a + m + 1) for i in range(4) for j in range(m)]; fb = fb + [tuple(q + x for x in f[::-1]) for f in fb] + [(4 * (m + 1) + j, 4 * (m + 1) + j + 1, q + 4 * (m + 1) + j + 1, q + 4 * (m + 1) + j) for j in range(m)]; g.prop(obj("peak", br, fb, "man", .86), colour, "Head"); g.prop(tube("button", [(c[0], c[1], cz + .070), (c[0], c[1], cz + .078)], .007, 10, "man"), colour, "Head")
    def inside(P):
        q = P.copy(); up = P[:, 2] > cz - .002; R = np.hypot((P[:, 0] - c[0]) / (w * .95), (P[:, 1] - c[1]) / (d * .95)); k_ = np.where(up & (R > 1), 1 / np.maximum(R, 1e-3), 1); q[:, 0] = c[0] + (P[:, 0] - c[0]) * k_; q[:, 1] = c[1] + (P[:, 1] - c[1]) * k_; lid = cz + .034 * np.sqrt(np.clip(1 - np.minimum(R, 1) ** 2, 0, 1)); q[:, 2] = np.where(up, np.minimum(P[:, 2], np.maximum(lid, cz)), P[:, 2]); return q
    g.tuck(inside)
def scarf(g, colour, second=None):
    """wound twice round the neck, one end down the front"""
    N = g.J["neck"]; t = g.tree()
    for k, (dz, lift) in enumerate(((-.016, .030), (.010, .028))):
        q = []
        for a in np.linspace(0, 2 * math.pi, 41): e = V(math.sin(a), -math.cos(a), 0); c = V(N[0], N[1] - .004, N[2] + dz - .012 * max(0, math.cos(a))); h = t.ray_cast(c, e, .25); q.append((h[0] if h[0] else c + e * .07) + e * lift + V(0, 0, .004 * math.sin(3 * a + k)))
        o = tube("scarf", q, .024, 14, "man", 1. if k else .88, .8); P = pts(o); setpts(o, P + normals(o) * (np.sin(P[:, 0] * 90 + P[:, 2] * 210) * .0016 + nz(P, 30) * .002)[:, None]); g.prop(o, colour)
    q = []
    for i in range(12): u = i / 11; x, z = .035 + .035 * u, N[2] - .03 - .25 * u; h = t.ray_cast(V(x, -.6, z), V(0, 1, 0), 1.); q.append((h[0] if h[0] else V(x, -.12, z)) + V(0, -.014, 0))
    o = tube("scarf-end", q, [.030 + .006 * i / 11 for i in range(12)], 12, "man", 1., .36); g.prop(o, colour)
    for i in range(6): e = q[-1] + V((i - 2.5) * .011, 0, 0); g.prop(tube("fringe", [e, e + V(0, .002, -.026)], .0035, 5, "man", .9), colour)

def walter():
    """over seventy, flat cap, white beard, a scarf in his colours; he has all day. Strokes his beard."""
    g = Guest("toon-mgr", skin="#d99a78", hair="#e9e6de", keep=True, bulk=.010); g.suit("#6b5236", "#e6dcc6"); g.creases(); g.age(1.15); g.rosy(a=.26); g.brows("#f1eee6", .0074, .004); g.beard("#efebe2", .050); flat_cap(g, "#5d6250"); scarf(g, "#a3241f")
    def calm(s): rest_arms(s, (.11, -.33, TOP + .042), (-.13, -.32, TOP + .042)); s.turn("Head", (1, 0, 0), 6)
    def stroke(s, z, y): s.turn("Head", (1, 0, 0), 2); s.turn("Head", (0, 1, 0), 4); rest_arms(s, (-.05, -.28, TOP + .042)); s.hand("Right", (-.07, y, z), (.42, .25, .87), (.15, 1, -.1), (-.55, -.3, -.8), 40, 20)
    z = g.chin - g.hip
    for i, p in enumerate((calm, lambda s: stroke(s, z - .125, -.315), lambda s: stroke(s, z - .185, -.300), glad, sorry, lambda s: stroke(s, z - .14, -.310))): g.shot(i, p)
    return g

# ---------- cloth
def jacket(g, colour, shirt="#eee8da", deep=.20, wide=.055, lapel=True, edge=None, high=0., flat=.5):
    """an open jacket or cardigan over a shirt: a V down the front with a rolled edge"""
    P = pts(g.hi); N = g.J["neck"][2] - .012 + high; body = step(.5, .3, g.head) * np.clip(g.K[:, 0] * 1.2 + (abs(P[:, 0]) < .2) * (P[:, 2] < N + .01), 0, 1); g.put(colour, body); g.K[:, 0] = np.maximum(g.K[:, 0], body); t = (P[:, 2] - (N - deep)) / deep; g.put(shirt, body * step(.004, -.004, abs(P[:, 0]) - wide * np.clip(t, 0, 1.6)) * (P[:, 1] < 0) * (t > 0)); tr = g.tree(); q = []
    for i in range(41):
        u = i / 40; 
        if u < .36 or u > .64: k = u / .36 if u < .36 else (1 - u) / .36; sg = -1 if u < .5 else 1; x = sg * wide * k; z = N - deep + deep * k; h = tr.ray_cast(V(x, -.6, z), V(0, 1, 0), 1.); q.append((h[0] if h[0] else V(x, -.08, z)) + V(0, -.004, 0))
        else: a = (u - .36) / .28 * math.pi; c = V(0, g.J["neck"][1], N + .030 * math.sin(a) ** .5); e = V(-wide * 1.15 * math.cos(a), .06 * math.sin(a) - .02 * abs(math.cos(a)), 0).normalized(); h = tr.ray_cast(c, e, .3); q.append((h[0] if h[0] else c + e * .07) + e * .006)
    g.prop(tube("edge", curve(q, 90), .0125 if lapel else .008, 10, "man", 1., flat), edge or colour); return N, deep
def collar(g, colour, r=.010, drop=.030, gap=.014):
    """a folded shirt collar: two points at the throat"""
    N = g.J["neck"]; t = g.tree()
    for sg in (-1, 1):
        rows = []
        for i in range(13):
            a = math.pi * i / 12; e = V(sg * math.sin(a), -math.cos(a), 0); c = V(N[0], N[1] - .004, N[2] + .010 + .010 * (1 - math.cos(a)) / 2); h = t.ray_cast(c, e, .25); p = (h[0] if h[0] else c + e * .06) + e * .004; w = drop * (1 - .35 * math.sin(a * .5)) ; p2 = p + e * .012 + V(sg * (gap * max(0, math.cos(a)) + .004), 0, -w); rows.append((p + V(0, 0, .010), p + e * .006 + V(0, 0, .014), p2, p2 - e * .004))
        vs = [v for r_ in rows for v in r_]; fs = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(12) for j in range(4)] + [(0, 1, 2, 3), (51, 50, 49, 48)]; o = obj("collar", vs, fs, "man"); use(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode="OBJECT"); g.prop(o, colour)
def on(g, x, z, out=.0, back=False): h = g.tree().ray_cast(V(x, .6 if back else -.6, z), V(0, -1 if back else 1, 0), 1.2); return (h[0] if h[0] else V(x, -.1, z)) + V(0, out if back else -out, 0)
def tie(g, colour, long=.20):
    z = g.J["neck"][2] - .004; q = [on(g, 0, z - .014 - long * i / 9, .010) for i in range(10)]; g.prop(tube("tie", q, [.010 + .014 * i / 9 for i in range(10)], 10, "man", 1., .30), colour); k = ball(on(g, 0, z - .006, .012), .0135, 12, 8); g.prop(obj("knot", *k, "man"), colour)
def bow(g, colour):
    c = on(g, 0, g.J["neck"][2] - .002, .016)
    for sg in (-1, 1): g.prop(tube("bow", [c + V(sg * x, y, 0) for x, y in ((0, 0), (.010, -.002), (.026, -.004), (.040, 0))], [.006, .009, .018, .019], 12, "man", 1., .45), colour)
    g.prop(obj("knot", *ball(c + V(0, -.004, 0), .0095, 12, 8), "man"), colour, )
def buttons(g, colour, zs, x=0., r=.0065):
    for z in zs: g.prop(obj("button", *ball(on(g, x, z, .002), r, 10, 6), "man"), colour)
def stripes(g, a, b, wide=.034, lo=0.):
    """a striped jumper, sleeves too"""
    P = pts(g.hi); c = step(.5, .3, g.head) * np.clip(g.K[:, 0] + (abs(P[:, 0]) < .2), 0, 1) * (P[:, 2] < g.J["neck"][2] + .012); g.put(a, c); g.K[:, 0] = np.maximum(g.K[:, 0], c); t = P[:, 2] - g.hip
    for side in ("Left", "Right"): u, o = g.along(side); L = np.linalg.norm(g.J[side + "Hand"] - g.J[side + "Arm"]); t = np.where((o > .5) & (u > .15), u * L / 2 + 3, t)
    f = np.sin(t / wide * math.pi) ; hands = sum(g.w.get(f"{q}Hand", 0) for q in ("Left", "Right")); g.put(b, np.clip(c + (g.dye[:, 3] > .5), 0, 1) * step(-.12, .12, f) * step(.5, .3, g.head) * step(.5, .2, hands) * (g.dye[:, 3] > .3)); g.push(c * .0008 * np.sin(t * 520))
def round_hat(g, colour, high=.085, band=None, peak=None, flatten=0., tilt=0., bobble=None, wide=1.06):
    """a hat with a band: a woolly one, or (flatten) a stiff peaked cap"""
    c, r, top = g.skull(); cz = g.brow + .030; w, d = r[0] * wide + .004, r[1] * wide + .006; prof = [(1, 0), (1.02, .012), (1.0, .026)] + ([(1.03, .034), (1.16, .060), (1.17, .068), (1.02, .076), (.5, .079), (0, .080)] if flatten else [(.99, .034), (.94, high * .62), (.78, high * .86), (.5, high * .98), (.2, high * 1.02), (0, high * 1.02)]); n = 48; vs = []
    R = curve([(a, 0, b) for a, b in prof], 30)
    for p in R:
        for j in range(n): b = 2 * math.pi * j / n; rib = 1 + (.010 * math.cos(b * 24) if not flatten and p.z < high * .8 else 0); vs.append((c[0] + math.sin(b) * w * max(p.x, .001) * rib, c[1] - math.cos(b) * d * max(p.x, .001) * rib + flatten * .010, cz + p.z + .012 * flatten * math.cos(b) * (p.z > .04) + .008 * math.cos(b) * (1 - flatten) ))
    fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(30) for j in range(n)] + [tuple(30 * n + j for j in range(n))]; g.prop(obj("hat", vs, fs, "man"), colour, "Head")
    if band: g.prop(tube("band", [(c[0] + math.sin(b) * w * 1.03, c[1] - math.cos(b) * d * 1.03, cz + .013 + .008 * math.cos(b) * (1 - flatten)) for b in np.linspace(0, 2 * math.pi, 49)], .014, 8, "man", 1., .55), band, "Head")
    if bobble: o = obj("bobble", *ball((c[0], c[1], cz + high * 1.02 + .022), .032, 20, 14), "man"); P = pts(o); setpts(o, P + normals(o) * (nz(P, 120) * .006)[:, None]); g.prop(o, bobble, "Head")
    if peak:
        v = []; m = 14
        for s_ in (1, -1):
            for i in range(5):
                for j in range(m + 1): b = (j / m - .5) * 2.0; q = i / 4; v.append((c[0] + math.sin(b) * w * (1.02 + q * .05), c[1] - math.cos(b) * d * (1.03 + q * .36 * math.cos(b * .8)), cz + .004 - q * .026 * math.cos(b) + s_ * .003))
        q = 5 * (m + 1); f = [(a := i * (m + 1) + j, a + 1, a + m + 2, a + m + 1) for i in range(4) for j in range(m)]; f = f + [tuple(q + x for x in y[::-1]) for y in f] + [(4 * (m + 1) + j, 4 * (m + 1) + j + 1, q + 4 * (m + 1) + j + 1, q + 4 * (m + 1) + j) for j in range(m)]; g.prop(obj("peak", v, f, "man"), peak, "Head")
    def inside(P):
        q = P.copy(); up = P[:, 2] > cz + .002; R_ = np.hypot((P[:, 0] - c[0]) / (w * .94), (P[:, 1] - c[1]) / (d * .94)); k = np.where(up & (R_ > .97), .97 / np.maximum(R_, 1e-3), 1); q[:, 0] = c[0] + (P[:, 0] - c[0]) * k; q[:, 1] = c[1] + (P[:, 1] - c[1]) * k; lid = cz + (.045 if flatten else high * .78) * np.sqrt(np.clip(1 - np.minimum(R_, 1) ** 2, 0, 1)); q[:, 2] = np.where(up, np.minimum(P[:, 2], np.maximum(lid, cz)), P[:, 2]); return q
    g.tuck(inside); return V(c[0], c[1] - d * 1.05, cz + .035)
def each(g, poses):
    for i, p in enumerate(poses): g.shot(i, p)
    return g

def ned():
    """ten, ginger, a jumper his gran knitted and a bobble hat. Chin in his hands, looks everywhere but the board."""
    g = Guest("toon-k1", hair="#b4501c", cloth="#e0a21f", big=1.14); g.sleeves("#e3a11e", 1.9, .007); stripes(g, "#e8a81f", "#b93a22", .030); g.creases(); g.put("#a8481a", g.K[:, 2] * g.head * .85); g.rosy("#d9482f", .34); g.brows("#b4501c", .0036); P, x, z, f = g.front(); rng = np.random.default_rng(4)
    for i in range(26): a, b = rng.normal(0, .034), g.nose[1] + .006 + rng.normal(0, .010); g.put("#a8512a", f * .62 * G(np.hypot(x - a, z - b), 0, .0021))
    N = g.J["neck"]; g.ring((N[0], N[1] - .004, N[2] + .012), (0, .25, 1), .012, "#b93a22", lift=.006); round_hat(g, "#2460a8", .100, "#f0e6d0", bobble="#f0e6d0", wide=1.0); ch = g.chin - g.hip
    def cheeks(s, roll, yaw):
        s.turn("Spine01", (1, 0, 0), 12); s.turn("Head", (0, 1, 0), roll); s.turn("Head", (0, 0, 1), yaw); s.turn("Head", (1, 0, 0), -12)
        for a, k in (("Left", 1), ("Right", -1)): s.hand(a, (k * .135, -.34, ch - .075), (-k * .10, .30, 1), (-k, .25, .1), (k * .5, -.5, -.8), 52, 20)
    return each(g, (rest_arms, lambda s: cheeks(s, 5, 14), lambda s: cheeks(s, -5, -14), glad, sorry, lambda s: cheeks(s, 0, 0)))
def doreen():
    """seventy, grey, pearls and a mauve cardigan. Sips her tea between moves."""
    g = Guest("toon-w2", hair="#cfcbd6", cloth="#efe6d6"); g.sleeves("#9a5578", 1.9, .012); jacket(g, "#9a5578", "#f0e7d8", .22, .060, False, "#83456a"); g.creases(); g.age(.8); g.rosy("#d4506a", .26); g.brows("#9c93a0", .0034); g.glasses("#7a2f45", .025, .0022); N = g.J["neck"]; buttons(g, "#f2e6cf", [g.hip + .22, g.hip + .15, g.hip + .08])
    for i in range(25): a = 2 * math.pi * i / 25; c = V(N[0], N[1] - .004, N[2] + .016 - .030 * max(0, math.cos(a))); e = V(math.sin(a), -math.cos(a), 0); h = g.tree().ray_cast(c, e, .25); g.prop(obj("pearl", *ball((h[0] if h[0] else c + e * .07) + e * .005, .0072, 10, 7), "man"), "#fbf4e6")
    HD = ((.42, -.90, .10), (.92, .40, 0), (-.9, .1, -.5))
    def cup(s, to, tip=0): rest_arms(s, (.14, -.34, TOP + .042)); s.hand("Right", to, *HD, 38, 8); s.turn("Head", (1, 0, 0), tip)
    def calm(s): cup(s, (-.20, -.36, TOP + .075))
    m = g.mouth[1] - g.hip; sip = lambda s, dz: (cup(s, (-.085, -.235, m - .045 + dz), -2 if dz == 0 else 4)); each(g, (calm, lambda s: sip(s, 0), lambda s: sip(s, -.085), glad, sorry, lambda s: (calm(s), s.turn("Head", (1, 0, 0), 10), s.turn("Head", (0, 1, 0), 7))))
    SC.frame_set(1); bpy.context.view_layer.update(); w = (g.bone("RightHandMiddle2")[0] + g.bone("RightHandThumb3")[0]) / 2; c = V(w.x + .012, w.y, g.hip + TOP + .004); pr = [(.016, 0), (.026, .002), (.030, .012), (.037, .040), (.041, .066), (.043, .070), (.040, .069), (.036, .045), (.028, .020), (.0, .018)]; n = 28; vs = [(c.x + r * math.cos(2 * math.pi * j / n), c.y + r * math.sin(2 * math.pi * j / n), c.z + z) for r, z in pr for j in range(n)]; fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(pr) - 1) for j in range(n)]; g.hold(obj("cup", vs, fs, "man"), "#eef0ea", "RightHand", 0); g.hold(obj("tea", [(c.x + .0385 * math.cos(2 * math.pi * j / 24), c.y + .0385 * math.sin(2 * math.pi * j / 24), c.z + .060) for j in range(24)], [tuple(range(24))], "man"), "#7a3c14", "RightHand", 0); g.hold(tube("line", [(c.x + .0418 * math.cos(a), c.y + .0418 * math.sin(a), c.z + .058) for a in np.linspace(0, 2 * math.pi, 29)], .0022, 6, "man"), "#b93350", "RightHand", 0); return g
def postman():
    """forty, on his round, still in uniform. Keeps looking at his watch."""
    g = Guest("toon-p8", hair="#1b1512", cloth="#22407c"); g.sleeves("#213e78", 1.92, .012); jacket(g, "#213e78", "#cfe0f0", .13, .045, True); g.creases(); g.age(.35); collar(g, "#d5e4f2"); tie(g, "#a8262a", .11); buttons(g, "#d9a842", [g.hip + .30, g.hip + .22, g.hip + .14], .012); b = round_hat(g, "#1c3566", .08, "#a8262a", "#10161f", 1., wide=1.05); g.prop(obj("badge", *ball(b + V(0, -.006, .012), .013, 12, 8), "man"), "#e0b048", "Head"); q = [on(g, .15 - .30 * i / 14, g.J["neck"][2] - .045 - .30 * i / 14, .010) for i in range(15)]; g.prop(tube("strap", q, .020, 10, "man", 1., .3), "#7a4a24")
    for side in ("Left", "Right"): a, c = g.J[side + "ForeArm"], g.J[side + "Hand"]; g.ring(a + (c - a) * .84, c - a, .006, "#d9a842", side + "ForeArm", lift=.014)
    a, c = g.J["LeftForeArm"], g.J["LeftHand"]; p = a + (c - a) * .97; g.ring(p, c - a, .006, "#2b1c14", "LeftForeArm", lift=.004); d = V(*(c - a)).normalized(); e = V(0, 0, 1); e = (e - d * e.dot(d)).normalized(); h = g.tree().ray_cast(V(*p), e, .2); R = e.to_track_quat("Z", "Y").to_matrix()
    for pr, col in (([(0, 0), (.021, 0), (.021, .009, .002), (.017, .011), (0, .011)], "#e6c070"), ([(0, .011), (.0155, .011), (.0155, .0118), (0, .0118)], "#f6f1e4")): w = lathe("watch", pr, 22, "man"); setpts(w, pts(w) @ np.array(R).T + np.array((h[0] if h[0] else V(*p)) + e * .001)); g.prop(w, col, "LeftForeArm")
    def watch(s, tap): s.turn("neck", (1, 0, 0), 12); s.turn("Head", (1, 0, 0), 14); s.turn("Head", (0, 0, 1), 10); s.hand("Left", (-.03, -.34, .30), (-.95, -.15, .05), (0, .15, -1), (.75, -.1, -.6), 30); rest_arms_r(s) if not tap else s.hand("Right", (-.16, -.38, .36), (.85, .1, -.35), (0, .1, -1), (-.8, 0, -.5), 30, 10)
    return each(g, (rest_arms, lambda s: watch(s, 0), lambda s: watch(s, 1), glad, sorry, lambda s: (rest_arms(s), s.turn("Head", (1, 0, 0), 10))))
def rest_arms_r(s): s.hand("Right", (-.15, -.34, TOP + .042), (.45, -.9, 0), (0, 0, -1), (-.9, .25, -.5), 14)
def clive():
    """fifty, a big man, bald with a ginger beard, braces and a gold chain. Punches his palm."""
    g = Guest("toon-p22", skin="#d48a68", hair="#a8481a", cloth="#e9e2d2", bulk=.046); g.sleeves("#e9e2d2", 1.12, .012); P = pts(g.hi); g.put("#e9e2d2", step(.5, .3, g.head) * g.K[:, 0]); g.put("#b9c7d8", step(.5, .3, g.head) * np.clip(g.K[:, 0] + (g.dye[:, 3] > .9), 0, 1) * (np.sin(P[:, 0] * 260) > .55) * .8); g.creases(); g.age(.7); g.rosy("#c9402c", .34); g.brows("#8c3b14", .0066, .006); g.beard("#b04f1c", .050); buttons(g, "#8a7a62", [g.hip + .38, g.hip + .30, g.hip + .22, g.hip + .14])
    for sg in (-1, 1):
        q = [on(g, sg * (.085 + .025 * i / 16), g.hip + .02 + .55 * i / 16, .006) for i in range(17)]; g.prop(tube("brace", q, .016, 8, "man", 1., .25), "#a3241f"); g.prop(obj("clip", *ball(q[3] + V(0, -.004, 0), .012, 10, 7), "man"), "#d8a941")
    N = g.J["neck"]; q = []
    for a in np.linspace(-1.9, 1.9, 30): c = V(N[0], N[1] - .004, N[2] + .022 - .050 * max(0, math.cos(a))); e = V(math.sin(a), -math.cos(a), 0); h = g.tree().ray_cast(c, e, .3); q.append((h[0] if h[0] else c + e * .09) + e * .005)
    g.prop(tube("chain", q, .0052, 7, "man"), "#e3b347")
    def punch(s, hit): s.hand("Left", (.085, -.40, .31), (-.55, -.25, .75), (-.9, .2, -.1), (.8, -.1, -.5), 22, 10); s.hand("Right", (-.105 - .12 * (1 - hit), -.40, .32), (1, -.05, .05), (0, 0, -1), (-.8, -.1, -.5), 86, 50)
    return each(g, (lambda s: rest_arms(s, (.17, -.36, TOP + .045), (-.18, -.36, TOP + .045), 30, 30), lambda s: punch(s, 0), lambda s: punch(s, 1), glad, sorry, lambda s: (punch(s, 1), s.turn("Head", (1, 0, 0), 8))))
def abara():
    """thirty-five, a printed dress and a wrapped scarf, gold at the ears. Chin on her hand, fingers drumming."""
    g = Guest("toon-w1", skin="#8d5638", hair="#140d0b", cloth="#126b58"); P = pts(g.hi); g.sleeves("#136e5a", 1.0, .010); c = step(.5, .3, g.head) * np.clip(g.K[:, 0] + (g.dye[:, 3] > .5), 0, 1); g.put("#136e5a", c); u, v = P[:, 0] / .060, (P[:, 2] - g.hip) / .060; u = u + .5 * (np.floor(v) % 2); r = np.hypot(u % 1 - .5, v % 1 - .5); g.put("#e7a93a", c * step(.05, .03, abs(r - .34))); g.put("#d9551e", c * step(.17, .13, r)); g.creases(); g.brows("#120b09", .0030); N = g.J["neck"]
    P, x, z, f = g.front(); mx, mz, mw = g.mouth[0], g.mouth[1], g.mouth[2]; g.put("#9c2f33", f * .75 * G(np.hypot((x - mx) / (mw * .95), (z - mz) / .0062), 0, .9))
    for k in range(3): q = []; [q.append(((h := g.tree().ray_cast(V(N[0], N[1] - .004, N[2] - .004 - .016 * k - .020 * k * max(0, math.cos(a)) * .5), V(math.sin(a), -math.cos(a), 0), .25))[0] or V(0, 0, N[2])) + V(math.sin(a), -math.cos(a), 0) * .006) for a in np.linspace(0, 2 * math.pi, 40)]; g.prop(tube("torque", q, .0062, 8, "man"), "#e6b140")
    c, r_, top = g.skull(); cz = g.brow + .026; w, d = r_[0] * 1.07, r_[1] * 1.07
    for k in range(6): t = k / 5; rr = 1.04 + .10 * math.sin(t * 2.6) - .30 * t ** 3; tilt = .30 - .1 * (k % 2); q = [(c[0] + math.sin(a) * w * rr, c[1] - math.cos(a) * d * rr + .020 * t, cz + .008 + .025 * k + tilt * .034 * math.sin(a + k * 2.1) + .010 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 41)]; o = tube("wrap", q, .0215 - .002 * t, 12, "man", 1. if k % 2 else .86, .95); p = pts(o); setpts(o, p + normals(o) * (np.sin(p[:, 2] * 420 + p[:, 0] * 40) * .0011)[:, None]); g.prop(o, "#e0781c", "Head")
    o = obj("crown", *ball((c[0], c[1] + .016, cz + .105), .070, 26, 16), "man"); p = pts(o); m = np.array([c[0], c[1] + .016, cz + .105]); setpts(o, m + (p - m) * [1.0, 1.05, .78] * (1 + .03 * np.sin(np.arctan2(p[:, 1] - m[1], p[:, 0] - m[0]) * 9))[:, None]); g.prop(o, "#e0781c", "Head"); g.prop(obj("knot", *ball((c[0] + .02, c[1] - d * 1.06, cz + .070), .026, 16, 10), "man", .9), "#c25a16", "Head"); g.tuck(lambda P: np.stack([c[0] + (P[:, 0] - c[0]) * np.where(P[:, 2] > cz + .004, .90, 1), c[1] + (P[:, 1] - c[1]) * np.where(P[:, 2] > cz + .004, .92, 1), np.minimum(P[:, 2], cz + .10)], -1))
    for sg in (-1, 1): e = V(c[0] + sg * (r_[0] * .98), g.J["Head"][1] + .004, g.nose[1] - .018); g.prop(tube("hoop", [e + V(sg * .004, math.sin(a) * .020, math.cos(a) * .020 - .018) for a in np.linspace(0, 2 * math.pi, 25)], .0030, 7, "man"), "#e9b949", "Head")
    ch = g.chin - g.hip
    def rest(s, up): s.turn("Head", (0, 1, 0), 7); s.turn("Spine01", (1, 0, 0), 6); s.hand("Right", (-.050, -.345, ch - .125), (.35, .30, .9), (-.1, -.9, .4), (-.5, -.5, -.8), 58, 20); s.hand("Left", (.10, -.36, TOP + .040 + up), (-.55, -.84, .18 if up else -.02), (0, 0, -1), (.9, .25, -.5), 4 if up else 20)
    return each(g, (rest_arms, lambda s: rest(s, .0), lambda s: rest(s, .014), glad, sorry, lambda s: rest(s, 0)))
def twin(a, b, side):
    """one of two brothers of nine in each other's jumpers; they whisper behind a hand"""
    g = Guest("toon-k2", hair="#2a1a10", cloth=a, big=1.18); g.sleeves(a, 1.9, .007); stripes(g, a, b, .045); g.creases(); g.rosy("#cf4a35", .26); g.brows("#1f130c", .0042); N = g.J["neck"]; g.ring((N[0], N[1] - .004, N[2] + .012), (0, .25, 1), .011, b, lift=.006); m = g.mouth[1] - g.hip; near, far = ("Left", "Right") if side > 0 else ("Right", "Left")
    def lean(s, k, talk): s.turn("Spine02", (0, 1, 0), side * 7 * k); s.turn("Spine01", (0, 1, 0), side * 6 * k); s.turn("Head", (0, 1, 0), side * 6); s.turn("Head", (0, 0, 1), side * (26 if talk else 6))
    def whisper(s): rest_arms(s); lean(s, 1, True); h, _ = s.bone("Head"); s.hand(far, (((h.x - side * .085) / s.arms), (h.y - .20) / s.arms, h.z - s.hip - .165), (side * .25, .25, .95), (side, .5, 0), (-side * .6, -.4, -.7), 8, 0)
    def cheer(s): # only the outer arm: his brother is on the other side
        glad(s); rest_arms_r(s) if near == "Right" else s.hand("Left", (.13, -.36, TOP + .040), (-.45, -.9, 0), (0, 0, -1), (.9, .25, -.5), 14)
    return each(g, (rest_arms, whisper if side > 0 else lambda s: (rest_arms(s), lean(s, 1, False)), (lambda s: (rest_arms(s), lean(s, 1, False))) if side > 0 else whisper, cheer, sorry, lambda s: (rest_arms(s), lean(s, .6, False), s.turn("Head", (1, 0, 0), 8))))
def professor():
    """sixty-five, thinning hair, round glasses, a bow tie and a velvet jacket. Pushes his glasses up, then one finger: aha."""
    g = Guest("toon-p21", skin="#dba184", hair="#b9b6b0", cloth="#4b2a63"); g.sleeves("#4b2a63", 1.92, .012); jacket(g, "#4b2a63", "#efe9dc", .21, .060, True, "#331b47"); g.creases(); g.age(1.); g.rosy(a=.16); g.brows("#d8d4cc", .0058); g.beard("#d3cfc8", full=False); g.glasses("#caa044", .029, .0024); collar(g, "#f3eee2"); bow(g, "#c2902e"); buttons(g, "#caa044", [g.hip + .20, g.hip + .13], .010); z = g.eyes[0][1] - g.hip; q = on(g, .105, g.hip + .36, .004); g.prop(tube("hanky", [q + V(-.018, 0, 0), q + V(-.006, -.004, .012), q + V(.004, -.003, .003), q + V(.016, 0, .012)], .007, 8, "man", 1., .5), "#e9c46a")
    def push(s): rest_arms(s, (.03, -.33, TOP + .042)); s.hand("Right", (-.085, -.335, z - .145), (.28, .30, .92), (.35, .9, 0), (-.6, -.2, -.8), 60, 40); s.hand("Right", (-.085, -.335, z - .145), (.28, .30, .92), (.35, .9, 0), (-.6, -.2, -.8), 60, 40); s.turn("Head", (1, 0, 0), 6)
    def aha(s): rest_arms(s, (.03, -.33, TOP + .042)); s.reach("Right", (-.20, -.34, .46), (-.7, -.1, -.7)); s.aim("RightHand", (.05, -.15, 1)); s.face("Right", (.3, -1, 0)); s.curl("Right", 84, 50, but=("Index",)); s.turn("Head", (1, 0, 0), -4)
    return each(g, (rest_arms, push, aha, glad, sorry, push))
CAST = dict(ned=ned, doreen=doreen, postman=postman, clive=clive, abara=abara, twina=lambda: twin("#2f7d46", "#f0d9a0", 1), twinb=lambda: twin("#e2b22c", "#2b4f8f", -1), professor=professor, walter=walter)
