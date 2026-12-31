"""One attacker, one defender, one ball: can a defender who only ever trained on ordinary football stop Claude's five moves?

The defender is a small network. It sees everything 0.20 s late (a person's reaction time) and is trained ONLY on ordinary dribbling.
Nothing in here says "this move fools him": he decides from what he sees. Units: metres, seconds. x = attacker's right, z = the way he runs.
The body numbers (acceleration, reach, leg gap) are our own round choices for a fit adult, the same for every move. Not measured on real players."""
import numpy as np
DT = 1 / 30; T = 105; NPRE = 19; DELAY = 6                       # 3.2 s, sees 0.20 s late
F = 13                                               # attacker frame: ball x z y | hip x z h lean | footL x z h | footR x z h
ORD = ["push", "feint", "stepover", "croqueta", "elastico", "pullback", "stopgo", "nutmeg", "passside", "loose", "trip", "hold"]
NEW = ["bank", "coin", "banana", "kneecap", "yoyo"]
MOVES = ORD + NEW; ID = {m: i for i, m in enumerate(MOVES)}
A_MAX, V_MAX, REACH, FOOT_V, WIND, DOWN = 6.0, 5.0, 0.95, 7.0, 0.12, 0.42   # defender: acceleration, speed, lunge reach, foot speed, wind-up before a lunge, seconds stuck after it
AA, AV = 6.0, 7.0                                    # attacker: acceleration, top speed
R_FOOT, STANCE = 0.20, 0.27                          # boot + ball; half the gap between his feet

def keys(ts, vs, t): return np.interp(t, ts, vs)
def script(m, r):
    """The attacker's body and ball up to the release, in a frame that moves with him. Returns frames, release step, and what the last touch is."""
    s = 1 if r.random() < .5 else -1; k = r.uniform(.88, 1.14); v = r.uniform(1.2, 2.2); pre = NPRE * DT; t = np.arange(T) * DT
    q = np.maximum(0, t - pre) / k; Z = lambda: np.zeros(T); bx, bz, by = Z(), Z() + .45, Z(); hx, hz, hh, ln = Z(), Z(), Z() + .95, Z()
    lx, lz, lh, rx, rz, rh = Z() - .13, Z() + .2, Z(), Z() + .13, Z() + .1, Z()
    run = np.minimum(t, pre); ph = 2 * np.pi * run * 1.6; lz = lz + .3 * np.sin(ph); rz = rz - .3 * np.sin(ph); lh = np.maximum(0, .12 * np.cos(ph)); rh = np.maximum(0, -.12 * np.cos(ph))
    vz = np.where(t < pre, v, v * .55); kind = "side"; side = s; ang = r.uniform(.36, .56); sp = r.uniform(4.2, 5.4); rel = .3
    if m == "push": rel = .22; ln = keys([0, .22], [0, .3 * s], q); hx = keys([0, .22], [0, .10 * s], q)
    elif m == "feint": rel = .52; ln = keys([0, .24, .36, .52], [0, -.4 * s, -.35 * s, .3 * s], q); hx = keys([0, .26, .52], [0, -.28 * s, .05 * s], q)
    elif m == "stepover":
        rel = .60; ln = keys([0, .3, .42, .6], [0, -.32 * s, -.32 * s, .3 * s], q); hx = keys([0, .3, .6], [0, -.2 * s, .05 * s], q); g = keys([0, .1, .2, .3], [0, 0, -.25 * s, -.42 * s], q); h = keys([0, .12, .24, .3], [0, .2, .1, 0], q)
        if s > 0: lx = lx + g; lh = lh + h; lz = lz + keys([0, .15, .3], [0, .5, .2], q)
        else: rx = rx + g; rh = rh + h; rz = rz + keys([0, .15, .3], [0, .5, .2], q)
    elif m == "croqueta": rel = .30; bx = keys([0, .06, .26], [-.22 * s, -.22 * s, .30 * s], q); ln = keys([0, .26], [-.1 * s, .3 * s], q); hx = keys([0, .28], [0, .2 * s], q); ang = r.uniform(.05, .25)
    elif m == "elastico": rel = .34; bx = keys([0, .16, .24, .34], [0, -.34 * s, -.36 * s, -.05 * s], q); ln = keys([0, .16, .34], [0, -.35 * s, .25 * s], q); hx = keys([0, .18, .34], [0, -.16 * s, 0], q)
    elif m == "pullback": rel = .75; bz = keys([0, .15, .5, .75], [.45, .45, .02, .1], q); vz = np.where(q > 0, .2, v); ln = keys([0, .5, .75], [0, 0, .3 * s], q); rz = keys([0, .15, .5], [.1, .45, .05], q) if s > 0 else rz; lz = keys([0, .15, .5], [.1, .45, .05], q) if s < 0 else lz
    elif m == "stopgo": rel = r.uniform(.5, .9); vz = np.where(q > 0, .05, v); ln = keys([0, rel - .12, rel], [0, 0, .25 * s], q)
    elif m == "nutmeg": rel = .25; kind = "legs"; sp = r.uniform(4.2, 5.8)
    elif m == "passside": rel = .28; kind = "pass"; ln = keys([0, .28], [0, .1 * s], q); sp = r.uniform(7, 10)
    elif m == "loose": rel = .16; kind = "loose"; sp = r.uniform(2.2, 3.6); ang = r.uniform(-.25, .25)
    elif m == "trip": rel = .12; kind = "trip"; sp = r.uniform(1.6, 2.8); ang = r.uniform(-.25, .25); hh = keys([0, .12, .4, .9], [.95, .85, .5, .45], q); ln = keys([0, .4], [0, r.uniform(-.3, .3)], q)
    elif m == "hold": rel = r.uniform(.9, 1.5); vz = np.where(q > 0, .5, v); bx = .06 * np.sin(q * 6); ln = keys([0, rel - .2, rel], [0, 0, .3 * s], q)
    # ---- Claude's five, from its own steps ----
    elif m == "bank":        # look away, plant the foot, firm side pass INTO it; it comes off at about 90 degrees
        rel = .34; kind = "legs"; sp = r.uniform(4.2, 5.8); ln = keys([0, .28], [0, -.1], q); bx = keys([0, .28, .34], [0, 0, -.22], q); lx = keys([0, .18], [-.13, -.36], q); lz = keys([0, .18], [.2, .55], q); rx = keys([0, .16, .28], [.13, .2, .08], q); rz = keys([0, .16, .28], [.1, .1, .45], q); rh = keys([0, .16, .28], [0, .15, .02], q)
        if s < 0: bx, lx, rx, ln, lz, rz, lh, rh = -bx, -rx, -lx, -ln, rz.copy(), lz.copy(), rh.copy(), lh.copy()
    elif m == "coin":        # small hop off both feet, land astride the ball, then go where he isn't
        rel = .50; kind = "coin"; h = keys([0, .06, .2, .34], [0, 0, .16, 0], q); lh = lh * (q <= 0) + h; rh = rh * (q <= 0) + h; hh = .95 + h - keys([0, .34, .44], [0, 0, .12], q); w = keys([0, .06, .34], [.13, .13, .33], q); lx, rx = -w, w; lz = keys([0, .06, .34], [.1, .1, .45], q); rz = lz.copy(); bz = keys([0, .08, .34], [.45, .55, .5], q)
    elif m == "banana":      # a trip that isn't one: chest drops, fingertips on the grass, wait for his foot
        rel = .62; kind = "react"; hh = keys([0, .12, .42], [.95, .85, .55], q); ln = keys([0, .42], [0, r.uniform(-.25, .25)], q); bz = keys([0, .12, .7], [.6, .75, 1.05], q); bx = Z() + .1; lz = keys([0, .12, .42], [.2, .1, .75], q); vz = np.where(q > .42, .1, vz)
    elif m == "kneecap":     # sole back, scoop to knee height, knee it past his hip
        rel = .62; kind = "knee"; bz = keys([0, .1, .3, .4, .62], [.45, .45, .15, .22, .32], q); by = keys([0, .36, .5, .62], [0, 0, .42, .45], q); vz = np.where(q > 0, .3, v); rz = keys([0, .1, .3, .4, .5], [.1, .45, .12, .2, 0], q); rh = keys([0, .1, .3, .42, .52], [0, .22, .2, .3, 0], q); lh = keys([0, .5, .62], [0, 0, .4], q); sp = r.uniform(4.2, 5.4)
        if s < 0: lz, rz, lh, rh = rz.copy(), lz.copy(), rh.copy(), lh.copy()
    elif m == "yoyo":        # looks like a bad touch, brakes on its own backspin
        rel = .60; kind = "react"; bz = keys([0, .1, .3, .45, .9], [.45, .45, 1.02, 1.16, 1.24], q); vz = np.where(q > 0, .25, v); rz = keys([0, .1, .22], [.1, .4, .0], q); rh = keys([0, .1, .25], [0, .2, 0], q); hh = keys([0, .4], [.95, .8], q); lz = keys([0, .3, .5], [.2, .2, .65], q); hz = keys([0, .5], [0, .35], q)
    fr = np.stack([bx, bz, by, hx, hz, hh, ln, lx + hx, lz, lh, rx + hx, rz, rh, vz], 1).astype(np.float32)
    return fr, int(round((pre + rel * k) / DT)), dict(side=(lambda s: 0), legs=lambda s: 1, coin=lambda s: 2, react=lambda s: 3, knee=lambda s: 4, loose=lambda s: 5, trip=lambda s: 6)[kind](s) if kind != "pass" else 7, side, ang, sp, r.uniform(1.6, 2.1), r.normal(0, .06), r.normal(0, .05)

def bank(names, n, seed):
    r = np.random.default_rng(seed); L = [script(names[i % len(names)], r) for i in range(n)]
    return dict(fr=np.stack([l[0][:, :F] for l in L]), vz=np.stack([l[0][:, F] for l in L]), start=r.uniform(1.4, 2.4, n), ph=r.integers(0, NPRE, n), rel=np.array([l[1] for l in L]), kind=np.array([l[2] for l in L]), side=np.array([l[3] for l in L], float), ang=np.array([l[4] for l in L]), sp=np.array([l[5] for l in L]), gap=np.array([l[6] for l in L]), ea=np.array([l[7] for l in L]), es=np.array([l[8] for l in L]), m=np.array([ID[names[i % len(names)]] for i in range(n)]))

NIN = 3 * F + 7; NH = 28; NOUT = 5; NP = NIN * NH + NH + NH * NOUT + NOUT
def net(W, x):                                       # W: (P, NP), x: (P, N, NIN)
    a = NIN * NH; P = W.shape[0]; h = np.tanh(x @ W[:, :a].reshape(P, NIN, NH) + W[:, a:a + NH][:, None]); b = a + NH
    return h @ W[:, b:b + NH * NOUT].reshape(P, NH, NOUT) + W[:, b + NH * NOUT:][:, None]

def play(W, B, trace=False):
    """Every defender in W against every go in B. Result per go: 1 = the attacker is past him with the ball, 0 = he isn't."""
    P, N = W.shape[0], len(B["rel"]); sh = (P, N); br = lambda a: np.broadcast_to(a, sh).astype(np.float32)
    hist = np.broadcast_to(B["fr"][np.arange(N), B["ph"]][None], (P, N, F)).copy(); H = [hist] * (DELAY + 5)
    dx = np.zeros(sh, np.float32); dz = br(.45 + B["gap"] + B["start"]).copy(); J = np.broadcast_to(B["ph"], sh).copy(); on_ = np.zeros(sh, bool); adv = np.zeros(sh, np.float32); ix = np.arange(N)[None]; gp = B["gap"][None]; bail = np.zeros(sh, bool); dvx = np.zeros(sh, np.float32); dvz = np.zeros(sh, np.float32)
    lt = np.full(sh, -1., np.float32); tx = np.zeros(sh, np.float32); tz = np.zeros(sh, np.float32); fx, fz = dx.copy(), dz.copy()
    free = np.zeros(sh, bool); b = np.zeros(sh + (3,), np.float32); bv = np.zeros(sh + (3,), np.float32); a = np.zeros(sh + (2,), np.float32); av = np.zeros(sh, np.float32); lag = np.zeros(sh, np.float32)
    done = np.zeros(sh, bool); won = np.zeros(sh, np.float32); took = np.zeros(sh, np.float32); shape = np.zeros(sh, np.float32); rel = br(B["rel"]); kind = br(B["kind"]); side, ang, sp = br(B["side"]), br(B["ang"] + B["ea"]), br(B["sp"] * (1 + B["es"])); off = np.zeros(sh + (2,), np.float32); seen_x = [dx] * 7; seen_l = [lt > 9] * 7; TR = []
    for i in range(T):
        on_ |= dz - adv - .45 <= gp; J = np.where(on_, np.maximum(J, NPRE - 1) + 1, (J + 1) % NPRE); J = np.minimum(J, T - 1); f = B["fr"][ix, J].copy(); adv = adv + B["vz"][ix, J] * DT * ~free
        for c in (1, 4, 8, 11): f[..., c] += adv
        if free.any():
            f[..., 0:3] = np.where(free[..., None], b, f[..., 0:3])
            for c, o in ((3, 0), (7, 0), (10, 0)): f[..., c] = np.where(free, a[..., 0] + (f[..., c] - f[..., 3] if c != 3 else 0), f[..., c])
            for c in (4, 8, 11): f[..., c] = np.where(free, a[..., 1], f[..., c])
        H.append(f); o1, o2, o3 = H[-1 - DELAY], H[-3 - DELAY], H[-5 - DELAY]; ref = np.stack([dx, dz], -1)
        def rl(o): o = o.copy(); o[..., [0, 3, 7, 10]] -= ref[..., :1]; o[..., [1, 4, 8, 11]] -= ref[..., 1:]; return o
        r1 = rl(o1); x = np.concatenate([r1, (o1 - o2) * 6, (o2 - o3) * 6, np.stack([dvx / 3, dvz / 3, np.maximum(lt, 0), (lt >= 0) * 1., fx - dx, fz - dz, np.ones(sh)], -1)], -1).astype(np.float32); u = net(W, x)
        stuck = lt >= 0; go = (~stuck) & (u[..., 2] > 0) & (i > 6); acc = np.where(stuck, 0.0, A_MAX)
        # where he aims the lunge: the ball as he sees it, plus what he chooses to add
        ax_, az_ = r1[..., 0] + np.tanh(u[..., 3]), r1[..., 1] + np.tanh(u[..., 4]); d = np.maximum(1e-6, np.hypot(ax_, az_)); m = np.minimum(1, REACH / d); tx = np.where(go, ax_ * m, tx); tz = np.where(go, az_ * m, tz); lt = np.where(go, 0, lt)
        dvx = np.where(stuck, dvx * .86, dvx + np.tanh(u[..., 0]) * acc * DT); dvz = np.where(stuck, dvz * .86, dvz + np.tanh(u[..., 1]) * acc * DT); s = np.maximum(1, np.hypot(dvx, dvz) / V_MAX); dvx, dvz = dvx / s, dvz / s
        dx, dz = dx + dvx * DT, dz + dvz * DT; L = np.maximum(1e-6, np.hypot(tx, tz)); out = L / FOOT_V + WIND; on = lt >= 0; e = np.where(on, np.clip((lt - WIND) / (out - WIND), 0, 1) * np.clip((out + .16 + .15 - lt) / .15, 0, 1), 0); fx, fz = dx + tx * e, dz + tz * e; lt = np.where(on, lt + DT, lt); lt = np.where(lt > out + DOWN, -1, lt)
        # the last touch
        seen_x.append(dvx + (fx - dx) * 3); seen_l.append((lt >= 0)); vis = seen_x[-1 - DELAY]; lun = seen_l[-1 - DELAY]
        bn = (~free) & (kind < 5) & ~((kind == 3) & on_ & (J > NPRE + 3)) & lun; bail |= bn; r_now = (~free) & (~done) & (bn | (((J >= rel) | ((kind == 3) & lun & (J >= rel - 9))) & ~((kind == 3) & ~lun & (J < rel + 12))))
        if r_now.any():
            sd = np.where((kind == 2) | (kind == 3) | bail, np.where(np.abs(vis) > .25, -np.sign(vis), side), side); legs = ((kind == 1) | ((kind == 2) & (np.abs(vis) <= .25))) & ~bail
            th = np.where(legs, np.arctan2(dx - f[..., 0], np.maximum(.3, dz - f[..., 1])) + (ang - .46) * .25, sd * ang); th = np.where(kind == 7, side * 1.5, th); th = np.where(kind >= 5, np.where(kind == 7, th, ang), th)
            b = np.where(r_now[..., None], f[..., 0:3], b); vy = np.where((kind == 4) & ~bail, 1.6, 0); bv = np.where(r_now[..., None], np.stack([sp * np.sin(th), sp * np.cos(th), vy], -1), bv); a = np.where(r_now[..., None], f[..., 3:5], a); lag = np.where(r_now, np.select([kind == 6, kind == 5, kind == 7], [1.1, .25, 9.], np.where(B["m"][None] == ID["banana"], .16, .10)), lag); av = np.where(r_now, 1.2, av); free |= r_now
        if free.any():
            g = free & ~r_now; old = b.copy(); b = b + bv * DT * g[..., None]; bv[..., 2] = np.where(g & (b[..., 2] > 0), bv[..., 2] - 9.81 * DT, bv[..., 2]); hit = g & (b[..., 2] < 0); b[..., 2] = np.where(hit, 0, b[..., 2]); bv[..., 2] = np.where(hit, np.where(bv[..., 2] < -1, -bv[..., 2] * .5, 0), bv[..., 2]); v = np.maximum(1e-6, np.hypot(bv[..., 0], bv[..., 1])); sl = np.where(g & (b[..., 2] < .02), np.maximum(0, v - .9 * DT) / v, 1); bv[..., 0] *= sl; bv[..., 1] *= sl
            lag = np.where(g, lag - DT, lag); look = .35; px, pz = b[..., 0] + bv[..., 0] * look - a[..., 0], b[..., 1] + bv[..., 1] * look - a[..., 1]; pd = np.maximum(1e-6, np.hypot(px, pz)); mv = g & (lag <= 0); av = np.where(mv, np.minimum(AV, av + AA * DT), av); near = np.hypot(a[..., 0] - dx, a[..., 1] - dz) < .55; step = np.where(mv, np.minimum(pd, av * DT * np.where(near, .45, 1)), 0); a[..., 0] += px / pd * step; a[..., 1] += pz / pd * step
        bb = np.where(free[..., None], b, f[..., 0:3]); low = bb[..., 2] < .35
        # he wins it with the lunging foot, a standing foot, or his body
        half = STANCE + .22 * e; cx = bb[..., 0] - dx; cz = np.abs(bb[..., 1] - dz); st = low & (cz < .16) & (np.abs(np.abs(cx) - half) < R_FOOT - .02); lung = low & (e > .05) & (np.hypot(bb[..., 0] - fx, bb[..., 1] - fz) < R_FOOT); body = (bb[..., 2] > .3) & (cz < .22) & (np.abs(cx) < .30)
        got = (st | lung | body) & ~done; past = free & (b[..., 1] > dz + .25) & (np.hypot(a[..., 0] - b[..., 0], a[..., 1] - b[..., 1]) < .5) & ~done & (kind < 7) & ~got
        first = past & (np.hypot(dx - b[..., 0], dz - b[..., 1]) > .35); took = np.where(got, 1, took); won = np.where(first, 1, won); done |= got | first
        shape -= np.where(done, 0, .0025 * np.hypot(bb[..., 0] - dx, np.maximum(0, np.abs(bb[..., 1] - dz) - .8)))
        if trace: TR.append(np.concatenate([bb, f[..., 3:], np.stack([dx, dz, fx, fz, e, done, won, free, bail, J >= rel], -1)], -1).copy())
    return (won, took, shape) if not trace else (won, took, np.stack(TR, 2))
