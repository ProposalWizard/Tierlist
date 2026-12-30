"""v86: How Pochettino Fixed Man United (At Half-Time). Every scene, on the v55 film renderer (film55.py, anim6.py, scenes6 helpers)."""
import math
import numpy as np
from PIL import Image, ImageDraw
import scenes6_real as S6
from scenes6_real import *
F = S6.F; A = S6.A; S5 = S6.S5; KT = S6.S5.KT
def bind(b): S5.bind(b)
def fast(T): return False
_oh_ball = S6._oh_ball
def _pen(t): return None
RED_ = (206, 26, 40); BLU = (36, 74, 176)
def _p(shirt, shorts, socks, skin, num, back, **k): return dict(shirt=shirt, shorts=shorts, socks=socks, skin=skin, hair=k.pop("hair", (34, 26, 20)), boots=(236, 236, 236), num=num, back=back, ink=(255, 255, 255), **k)
def _mu(skin, num, back, **k): return _p(RED_, (242, 242, 242), (24, 24, 28), skin, num, back, **k)
def _aw(skin, num, back, **k): return _p(BLU, (242, 242, 242), BLU, skin, num, back, **k)
LT, MD, DK = (226, 184, 152), (176, 126, 94), (112, 76, 56)
F.KITS.update(
    br=_mu(LT, "8", "BRUNO", beard=(50, 36, 26)), rash=_mu(MD, "10", "RASHFORD"), tiel=_mu(MD, "18", "TIELEMANS"), mount=_mu(LT, "7", "MOUNT", hair=(90, 64, 40)), dorgu=_mu(DK, "13", "DORGU"), mbeu=_mu(DK, "19", "MBEUMO"), lam=dict(_mu(LT, "31", "LAMMENS", hair=(120, 86, 50)), shirt=(222, 176, 50), shorts=(222, 176, 50), socks=(222, 176, 50), gloves=(244, 244, 244)),
    u0=_mu(LT, "6", "UNITED"), u1=_mu(MD, "5", "UNITED"), u2=_mu(DK, "4", "UNITED"),
    abr=_aw(LT, "8", "BRUNO", beard=(50, 36, 26)), adorgu=_aw(DK, "13", "DORGU"), adalot=_aw(LT, "2", "DALOT"), amount=_aw(LT, "7", "MOUNT", hair=(90, 64, 40)), a0=_aw(LT, "6", "UNITED"), a1=_aw(MD, "5", "UNITED"), a2=_aw(DK, "4", "UNITED"),
    ars=_p((214, 24, 36), (244, 244, 246), (244, 244, 246), MD, "9", "ARSENAL", sleeve=(244, 244, 246)), ars2=_p((214, 24, 36), (244, 244, 246), (244, 244, 246), LT, "4", "ARSENAL", sleeve=(244, 244, 246)),
    liv=_p((190, 20, 36), (190, 20, 36), (190, 20, 36), MD, "9", "LIVERPOOL"), bre=_p((30, 60, 120), (30, 60, 120), (30, 60, 120), LT, "9", "BRENTFORD"), newc=_p((34, 34, 38), (34, 34, 38), (34, 34, 38), LT, "9", "NEWCASTLE"),
    forw=_p((244, 244, 246), (244, 244, 246), (244, 244, 246), LT, "5", "FOREST", ), sund=_p((40, 150, 160), (40, 150, 160), (40, 150, 160), MD, "5", "SUNDERLAND"),
    poch=dict(shirt=(26, 30, 46), shorts=(24, 26, 36), socks=(24, 26, 36), skin=(208, 162, 128), hair=(58, 44, 36), beard=(150, 132, 116), boots=(20, 20, 22), gloves=(208, 162, 128), suit=1), old=dict(shirt=(70, 60, 50), shorts=(50, 44, 40), socks=(50, 44, 40), skin=(214, 180, 154), hair=(120, 110, 100), boots=(30, 24, 20), gloves=(214, 180, 154), suit=1))
F.KITS["forw"]["ink"] = (200, 20, 40)
_mp = F.man_parts
def man_parts(J, kit, mi):
    """A manager wears trousers and long sleeves: the bare knees and elbows take the cloth's colour."""
    P, b, l = _mp(J, kit, mi)
    if kit.get("suit"):
        so, sl = F._c(kit["shorts"]), F._c(kit["shirt"]); n = len(P)
        for q in range(26):
            i = n - 26 + q; r = q % 13
            if r in (1, 2): P[i, 8:11] = so; P[i, 6] = max(P[i, 6], .076); P[i, 7] = max(P[i, 7], .070)
            if r == 10: P[i, 8:11] = sl; P[i, 6] = P[i, 7] = .056
    return P, b, l
F.man_parts = man_parts
OT = "red"; EM = "bernabeu"
def idle(x, z, yaw=0, t=0.0, i=0): return A.pose_at(A.ps(A.STAND, pitch=4 + 2 * math.sin(t * 1.4 + i), Lk=12, Rk=12, Lf=9, Rf=5), x, z, yaw)
def ln(im, C, pts, col=YEL, w=7, upto=1.0, head=True, dash=False):
    """An arrow lying on the grass, drawn up to a share of its length."""
    if upto <= 0: return
    P = [C.p((x, 0.05, z)) for x, z in pts]
    if min(p[2] for p in P) < 0.4: return
    n = max(2, int(len(P) * min(1, upto))); P = [(p[0], p[1]) for p in P[:n]]; d = ImageDraw.Draw(im); d.line([(x + 3, y + 4) for x, y in P], fill=(14, 17, 22), width=w + 2, joint="curve")
    if dash:
        for a, b in list(zip(P, P[1:]))[::2]: d.line([a, b], fill=col, width=w)
    else: d.line(P, fill=col, width=w, joint="curve")
    if head and len(P) > 2:
        (x0, y0), (x1, y1) = P[-3], P[-1]; a = math.atan2(y1 - y0, x1 - x0); r = w * 3.4; q = [(x1 + r * math.cos(a), y1 + r * math.sin(a)), (x1 + r * math.cos(a + 2.4), y1 + r * math.sin(a + 2.4)), (x1 + r * math.cos(a - 2.4), y1 + r * math.sin(a - 2.4))]; d.polygon(q, fill=col)
def curve(a, b, bow=0.0, n=24):
    a, b = np.array(a, float), np.array(b, float); m = (a + b) / 2 + np.array([-(b - a)[1], (b - a)[0]]) * bow; return [tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * b) for t in np.linspace(0, 1, n)]
def rings(spots, col=(255, 214, 60), r=1.0):
    """under(): a flat ring on the grass round the men who matter."""
    def u(img, C):
        import cv2; L = np.zeros(img.shape[:2], np.uint8)
        for x, z in spots:
            q = [C.p((x + r * math.cos(a), 0, z + r * math.sin(a))) for a in np.linspace(0, 2 * math.pi, 40)]
            if min(p[2] for p in q) > .4: cv2.polylines(L, [np.array([[p[0] * 8, p[1] * 8] for p in q], np.int32)], True, 255, max(3, int(.12 * C.foc / q[0][2])), cv2.LINE_AA, 3)
        a = (L.astype(np.float32) / 255 * .95)[..., None]; img[:] = img * (1 - a) + np.array(col, np.float32) / 255 * a
    return u
def discs(pos, hot=(), col=(235, 238, 244)):
    a = rings([p for n, p in pos.items() if n not in hot and n != "gk"], col, 1.6); b = rings([pos[n] for n in hot], r=2.0)
    def u(img, C): a(img, C); b(img, C)
    return u
def big(im, t, x, y, size, col=YEL, name=None): big_text(im, t, x, y, size, fg=col, name=name or "b" + t)
def row(im, u, pos, pts, y, hot=True, name="MAN UNITED", w=1180):
    """One row of the real table."""
    if u <= 0: return
    k = eout(min(1, u / .3)); x = W / 2 - w / 2 - (1 - k) * 260; d = ImageDraw.Draw(im); h = 104; d.rectangle([x + 9, y + 9, x + w + 9, y + h + 9], fill=(14, 17, 22)); d.rectangle([x, y, x + w, y + h], fill=KT.CREAM if hot else (206, 200, 188)); d.rectangle([x, y, x + 130, y + h], fill=RED if hot else (90, 94, 104))
    d.text((x + 65, y + h / 2), str(pos), font=AN(76), fill=WHITE, anchor="mm"); d.text((x + 170, y + h / 2), name, font=PX(54), fill=INK, anchor="lm"); d.text((x + w - 40, y + h / 2), f"{pts} PTS", font=AN(66), fill=INK, anchor="rm"); reg("label:row" + name, (x, y, x + w, y + h))
def src(im, t): srcline(im, "Source: " + t)

# ---- THE MESS
def s_open(u, c):
    """Heads down in the tunnel end, the bottom row drops in."""
    men = [(A.pose_at(A.ps(A.HEADINH), -30 + 2.6 * i, .5 * (i % 2), -84 + 8 * i), k, k) for i, k in enumerate(("u0", "br", "u1", "mbeu"))]
    C = cm(u, c.D, ((-27.5, 1.9, 11), (-26.2, 1.25, .3), 1150), ((-26.0, 1.5, 9.6), (-26.2, 1.15, .3), 1190), cy=560, z=1.1); im = pic(OT, C, men, t=u); row(im, u - c.w("bottom") + .2, 20, 11, 190); at(im, u, c.w("christmas") - .1, "CHRISTMAS DAY", W / 2, 370, 56, YEL, name="xm"); return im
def s_openup(u, c):
    """Not any more: Rashford wheels away."""
    t = u; J = A.run(t, -24, 3, -8, v=6.2); J2 = A.pose_at(A.CELEB, -17.4 + .3 * u, .6, 0); C = cm(u, c.D, ((-7.0, 1.0, 5.6), (-17.6, 1.15, 1.0), 1330), ((-8.4, .9, 4.6), (-17.0, 1.15, .8), 1420), cy=600); im = pic(OT, C, [(J2, "rash", "r")], t=u, cheer=1, far=[(A.run(t, -36, 5.5, 0, v=4), "br"), (A.run(t + .3, -37, -4, 0, v=4), "tiel")])
    at(im, u, c.w("half-time") - .1, "HALF-TIME", 460, 260, 96, YEL, name="ht"); illus16(im); return im
def _loss(place, a, sa, b, sb, foe, wd, when, seed):
    def f(u, c):
        t = .5 + u * .8; x0 = -20.0; J = A.shotup(t, x0, seed * 1.4, 0); tg = (.7, .7 + .4 * seed, 2.6 * (-1) ** seed); (bl, sp), tr = ball_kick(t, A.TC, ST + [x0, 0, seed * 1.4], tg, .6, .3, .6); C = cm(u, c.D, ((-7.4, 1.6, 8.8 * (-1) ** seed), (-14.0, .9, .6), 1200), ((-6.8, 1.3, 8.0 * (-1) ** seed), (-11.5, .8, .4), 1240), cy=560)
        im = pic(place, C, [(J, foe, "s")], balls=[(bl, sp)], trail=tr, t=u, cheer=sstep(1.5, 2.1, t), far=[(A.keeper(t, A.TC + .1, 1.9 * (-1) ** (seed + 1)), "lam")]); score(im, u + .1, a, sa, b, sb, x=SAFE[0] + 20, y=190, big=1.75); kicker(im, when, u, y=330); illus16(im); return im
    f.__name__ = "s_loss%d" % seed; return f
s_loss1 = _loss("dayaway", "LIVERPOOL", 4, "MAN UNITED", 0, "liv", "", "22 NOVEMBER", 1); s_loss2 = _loss(OT, "MAN UNITED", 0, "BRENTFORD", 4, "bre", "", "28 NOVEMBER", 2); s_loss3 = _loss("moscow", "NEWCASTLE", 2, "MAN UNITED", 1, "newc", "", "2 DECEMBER", 3)
def gaffer(u, arms=0): return A.pose_at(A.ps(A.STAND, pitch=2, nod=6 + 3 * math.sin(u * 1.3), aLf=30, aLe=100, aLab=18, aRf=30 + 60 * arms, aRe=100 - 70 * arms, aRab=18), 0, 0, 0)
def s_1921(u, c):
    J = A.put(gaffer(u), -40, 0, -70); O = A.put(gaffer(u + 1), -40.2, -1.7, -80); C = cm(u, c.D, ((-41.4, 1.45, 5.8), (-41.5, 1.2, -.8), 1300), ((-41.4, 1.4, 5.0), (-41.4, 1.22, -.8), 1340), cy=560, z=1.0); im = pic(OT, C, [(J, "poch", "p")], t=u, far=[])
    big(im, "3 GAMES", 440, 280, 120, WHITE, "g3"); big(im, "3 DEFEATS", 440, 420, 120, RED, "d3"); at(im, u, c.w("1921") - .1, "FIRST SINCE 1921", 440, 590, 60, YEL, name="n21"); return im
def s_1936(u, c):
    C = cm(u, c.D, ((-60, 3.4, 20), (-46, 4.0, -20), 1100), ((-58, 3.0, 17), (-46, 4.0, -20), 1130), cy=560, z=1); im = pic(OT, C, [], t=u, ap=0.0); row(im, u, 20, 11, 420); at(im, u, .1, "PLAYED 6 · WON 1", W / 2, 250, 64, KT.CREAM, name="p6"); at(im, u, c.w("1936") - .1, "BOTTOM AT CHRISTMAS: FIRST TIME SINCE 1936", W / 2, 640, 50, YEL, name="n36"); return im

# ---- THE SWITCH (United in blue away from home, attacking the goal at x = 0, camera behind and above)
def s_em(u, c):
    men = [(A.walk(u + .2 * i, -34 + .3 * (i % 2), -5 + 2.1 * i, 0, v=1.3), k, "w%d" % i) for i, k in enumerate(("a0", "abr", "amount", "a1", "adalot"))]; C = cm(u, c.D, ((-20.5, 1.0, -1.0), (-34, 1.2, -.8), 1200), ((-20.0, 1.2, -1.0), (-34, 1.2, -.8), 1200), cy=690, z=1.1); im = pic("dusk", C, men, t=u)
    kicker(im, "20 DECEMBER", u); at(im, u, c.w("arsenal") - .1, "ARSENAL AWAY", W / 2, 240, 80, YEL, name="aa"); at(im, u, c.w("top") - .1, "TOP OF THE LEAGUE", W / 2, 350, 46, KT.CREAM, name="tl"); illus16(im); return im
def s_pen(u, c):
    tk = c.w("spot") - .1; t = max(.2, A.TC + (u - tk) * .95); x0 = -12.6; J = A.shotup(t, x0, 0, 0); (b, sp), tr = ball_kick(t, A.TC, ST + [x0, 0, 0], (.7, .5, 2.7), .5, .1, .2, lead=0.0) if t >= A.TC else ((ST + [x0, 0, 0], None), None)
    C = cm(u, c.D, ((-19.5, 2.2, -4.6), (-6, .9, .3), 1250), ((-17.4, 1.8, -4.4), (-5.6, .9, .4), 1320), cy=560); im = pic("dusk", C, [(J, "abr", "b")], balls=[(b, sp)], trail=tr, t=u, far=[(A.keeper(t, A.TC, -2.0), "kgreen")]); two = u > tk + .4; score(im, u, "ARSENAL", 2, "MAN UNITED", 1 if two else 0, x=SAFE[0] + 20, y=190, big=1.6)
    if two: at(im, u, tk + .4, "45+4", 330, 380, 60, YEL, name="m45")
    illus16(im); return im
F4 = dict(gk=(-92, 0), rb=(-74, 23), cb1=(-77, 8), cb2=(-77, -8), lb=(-74, -23), dm1=(-62, 7), dm2=(-62, -7), rw=(-46, 22), br=(-50, 0), lw=(-46, -22), st=(-34, 0))
F3 = dict(gk=(-92, 0), rb=(-52, 29), cb1=(-77, 15), cb2=(-79, 0), lb=(-77, -15), dm1=(-62, 7), dm2=(-62, -7), rw=(-37, 13), br=(-37, -11), lw=(-52, -29), st=(-31, 1))
def team(k, u, home=False, names=None, face=0):
    kt = dict(gk="lam", rb="u0" if home else "adalot", cb1="u1" if home else "a1", cb2="u0" if home else "a0", lb="u2" if home else "a2", dm1="u1" if home else "a1", dm2="u2" if home else "a2", rw="mbeu" if home else "a2", br="br" if home else "abr", lw="dorgu" if home else "adorgu", st="rash" if home else "a1"); kt.update(names or {}); out = []; pos = {}
    for i, n in enumerate(F4):
        a, b = np.array(F4[n], float), np.array(F3[n], float); p = a + (b - a) * k; pos[n] = tuple(p); mv = np.linalg.norm(b - a)
        out.append((A.pose_at(A.mix(A.STAND, A.run_p(u, 1.3, .8), .8), p[0], p[1], 0) if 0.02 < k < .98 and mv > 2 else idle(p[0], p[1], 0, u, i), kt[n], n))
    return out, pos
TC_ = (((-109, 32, 0), (-60, 0, 0), 1240), ((-108, 31, 0), (-60, 0, 0), 1260))
def s_change(u, c):
    k = sstep(c.w("four") - .1, c.w("three") + .2, u); men, pos = team(k, u, names=dict(lw="amount" if u < c.w("patrick") else "adorgu")); C = cm(u, c.D, *TC_, cy=470, z=1.2); im = pic("grey", C, men, t=u, ap=0.0, under=discs(pos, ["lw"] if u > c.w("mason") else []))
    if u > c.w("mason") and k < .02: tag(im, C, "lw", "MOUNT OFF" if u < c.w("patrick") else "DORGU ON", bg=RED if u < c.w("patrick") else GREEN, fg=WHITE)
    at(im, u, .05, "HALF-TIME", 210, 440, 46, KT.CREAM, name="ht"); at(im, u, c.w("four") - .1, "4 AT THE BACK" if k < .5 else "3 AT THE BACK", 1660, 190, 56, KT.CREAM if k < .5 else YEL, name="bk")
    if k > .5:
        for a, b in (("lb", "cb2"), ("cb2", "cb1")): ln(im, C, [pos[a], tuple((np.array(pos[a]) + pos[b]) / 2), pos[b]], WHITE, 6, head=False)
    return im
def s_wide(u, c):
    men, pos = team(1, u); men = [(A.pose_at(A.run_p(u, 1.3, .7), *pos[n], 0) if n in ("lw", "rb", "br") else J, k, n) for J, k, n in men]; tl, tr, tb = c.w("dorgu") - .1, c.w("dalot") - .1, c.w("bruno") - .1
    on = [n for n, t in (("lw", tl), ("rb", tr), ("br", tb)) if u > t]; C = cm(u, c.D, ((-100, 25, 0), (-53, 0, 0), 1290), ((-95, 21, 0), (-46, 0, 0), 1240), cy=540, z=1.2); im = pic("grey", C, men, t=u, ap=0.0, under=discs(pos, on))
    for n, t, w, e in (("lw", tl, "DORGU", (-22, -30)), ("rb", tr, "DALOT", (-22, 30)), ("br", tb, "BRUNO", (-20, -8))):
        if u > t: ln(im, C, curve((pos[n][0] + 3, pos[n][1]), e, 0), YEL, 9, (u - t) / .7)
    for n, t, w in (("lw", tl, "DORGU"), ("rb", tr, "DALOT"), ("br", tb, "BRUNO")):
        if u > t: tag(im, C, n, w)
    if u > c.w("front"):
        ln(im, C, [pos["br"], (-34, -5), pos["st"]], WHITE, 6, head=False); ln(im, C, [pos["st"], (-34, 7), pos["rw"]], WHITE, 6, head=False)
    return im
def s_ten(u, c):
    """Dorgu to Bruno, again and again, and the counter climbs to ten."""
    t0 = c.w("dorgu") - .1; t1 = c.w("half") + .1; per = (t1 - t0) / 5; q = (u - t0) / per; n = int(np.clip((u - t0) / (t1 - t0) * 10 + 1, 0, 10)) if u > t0 else 0; a, b = np.array([-32.0, -14.0]), np.array([-24.0, -3.0]); fr = q % 1 if 0 < q < 5 else 0
    p = a + (b - a) * (min(1, fr / .5) if fr < .5 else 1 - (fr - .5) / .5); men = [(idle(*a, -50, u), "adorgu", "d"), (idle(*b, 140, u, 2), "abr", "b"), (idle(-20.0, -7.5, 150, u, 3), "ars", "x")]
    C = cm(u, c.D, ((-38, 6.2, 3.6), (-27.5, .4, -8.4), 1180), ((-37, 5.4, 2.8), (-27.5, .5, -8.4), 1220), cy=560, z=1.2); im = pic("dusk", C, men, balls=[((p[0], .11, p[1]), (0, 0, -30 * u))], t=u, ap=0.8, under=rings([a, b])); ln(im, C, curve(a + (b - a) * .12, a + (b - a) * .88), YEL, 7, 1); tag(im, C, "d", "DORGU"); tag(im, C, "b", "BRUNO")
    if n: big(im, str(n), W / 2, 270, 190, YEL, "n"); label(im, "PASSES, DORGU TO BRUNO", W / 2, 405, size=30, bg=(14, 17, 22), fg=WHITE, name="pl")
    at(im, u, c.w("no"), "MOST OF ANY PAIR", W / 2, 480, 42, KT.CREAM, name="mp"); src(im, "Opta, second half, 20 Dec 2026"); return im
def s_nine(u, c):
    """Nine shots rain in, Arsenal get two."""
    r = np.random.default_rng(4); t0 = c.w("united") - .1; balls = []; land = 0
    for i in range(9):
        s = t0 + i * .13; q = (u - s) / .55
        if q <= 0: continue
        land += 1; a = (-20 - 4 * r.random(), .11, -9 + 2.2 * i); b = (.5, .4 + 1.6 * ((i * .37) % 1), -3.2 + .8 * i); balls.append((fly(a, b, min(1, q), .5), (0, 0, -20 * u)))
    C = cm(u, c.D, ((-25.5, 3.4, 0), (0, 1.5, 0), 1080), ((-23.5, 3.0, 0), (0, 1.5, 0), 1120), cy=600, z=1.05); im = pic("dusk", C, [(A.keeper(u, 9, 0), "kgreen", "k")], balls=balls, t=u, ap=0.0)
    if land: big(im, str(land), 380, 360, 240, YEL, "n9"); label(im, "UNITED SHOTS", 380, 520, size=36, bg=BLU, fg=WHITE, name="us")
    if u > c.w("arsenal") - .1: big(im, "2", 1540, 360, 240, WHITE, "n2"); label(im, "ARSENAL SHOTS", 1540, 520, size=36, bg=RED, fg=WHITE, name="as")
    kicker(im, "SECOND HALF ONLY", u); src(im, "Opta, 20 Dec 2026"); return im
def s_lost(u, c):
    """Bruno's second goal."""
    tk = c.w("bruno") + .15; t = max(.15, A.TC + (u - tk) * .8); x0, z0 = -20.0, -3.5; J = A.shotfall(t, x0, z0) if t < A.TC + .3 else A.shotup(t, x0, z0); J = A.shotup(min(t, A.TC + .6), x0, z0); (b, sp), tr = ball_kick(t, A.TC, ST + [x0, 0, z0], (.7, .6, 2.8), .65, .3, .5)
    C = cm(u, c.D, ((-26, 2.4, -7.0), (-10, .9, -.6), 1230), ((-22.5, 1.8, -6.2), (-8.5, .9, -.2), 1300), cy=560); im = pic("dusk", C, [(J, "abr", "b")], balls=[(b, sp)], trail=tr, t=u, cheer=sstep(1.8, 2.3, t), far=[(A.keeper(t, A.TC + .1, -2.0), "kgreen"), (idle(-9, 5.5, 180, u), "ars"), (idle(-12, -9.5, 180, u), "ars2")])
    score(im, u, "ARSENAL", 3, "MAN UNITED", 2 if u > tk + .6 else 1, x=SAFE[0] + 20, y=190, big=1.6); at(im, u, c.w("eight") - .1, "53 MINUTES", 370, 380, 60, YEL, name="m53"); illus16(im); return im

# ---- THE CORNERS (home, red)
def s_binned(u, c):
    k = 1 - sstep(c.w("binned") + .1, c.w("four") + .3, u); men, pos = team(k, u, home=True, names=dict(rb="u0", st="rash", br="br", lw="mount" if k < .5 else "dorgu")); C = cm(u, c.D, *TC_, cy=470, z=1.2); im = pic(OT, C, men, t=u, ap=0.0, under=discs(pos))
    kicker(im, "27 DECEMBER · FOREST AT HOME", u); at(im, u if u < c.w("binned") - .05 else 0, .15, "3 AT THE BACK", 1660, 190, 56, KT.CREAM, name="b3"); at(im, u, c.w("binned") - .05, "BINNED", 1660, 190, 76, RED, name="bn"); at(im, u, c.w("back", 1) - .05, "BACK TO A 4", 290, 440, 54, YEL, name="b4"); return im
def s_nil(u, c):
    b = (-52 + .3 * u, .11, 0); men = [(A.walk(u, -50, 3, 200, v=1.1), "br", "b"), (A.walk(u, -47, -4, 160, v=1.1), "forw", "f"), (A.walk(u + .4, -54, -3, 190, v=1.1), "u1", "u")]; C = cm(u, c.D, ((-58, 1.6, 10), (-50, 1.2, -1), 1150), ((-57, 1.5, 9), (-50, 1.2, -1), 1180), cy=580, z=1.05); im = pic(OT, C, men, balls=[(b, None)], t=u); score(im, u, "MAN UNITED", 0, "FOREST", 0, x=SAFE[0] + 20, y=190, big=1.75); at(im, u, .3, "HALF-TIME", 330, 380, 64, YEL, name="ht"); illus16(im); return im
BOXF = [(-3.4, -1.4), (-5.4, 1.8), (-7.0, -3.2), (-9.4, .6), (-4.0, 3.9), (-11.6, 4.6)]; BOXU = [(-5.0, -.2), (-6.4, 3.0), (-8.2, -1.6)]
CNR = np.array([-.6, .11, -33.4])
def box(u, extra=(), skip=()):
    m = [(idle(x, z, 200 + 14 * i, u, i), "forw", "f%d" % i) for i, (x, z) in enumerate(BOXF) if ("f%d" % i) not in skip] + [(idle(x, z, -20 + 20 * i, u, i + 3), ("u1", "u2", "mbeu")[i], "u%d" % i) for i, (x, z) in enumerate(BOXU)]; return m + [(A.keeper(u, 99, 0), "kgreen", "k")] + list(extra)
def s_c1(u, c):
    """47': corner to the edge, Mount first time, deflection, Tielemans at the near post."""
    t1, t2, t3, t4 = c.w("play") - .1, c.w("mount") + .2, c.w("deflection") - .05, c.w("puts") + .1; E = np.array([-18.6, .11, -5.0]); X = np.array([-7.2, .5, -3.4]); T_ = np.array([-3.4, .11, -6.2]); G = np.array([.5, 1.0, -3.0])
    seg = [(t1, CNR, CNR), (t2, CNR, E), (t3, E, X), (t3 + .55, X, T_), (t4, T_, T_), (t4 + .4, T_, G)]
    if u <= t1: b = CNR
    else:
        b = G
        for (ta, _, _), (tb, p, q) in zip(seg, seg[1:]):
            if ta <= u < tb: b = fly(p, q, (u - ta) / max(.05, tb - ta), 1.6 if q is E else .2); break
    a = A.TC + (u - t2); J = A.shotup(min(max(.6, a), A.TC + .75), E[0] - ST[0], E[2] - ST[2], 0) if u > t2 - .6 else idle(E[0] - 2.4, E[2], 0, u); at_ = A.TC + (u - t4); _t = A.shotup(A.TC, 0, 0, 20)["toeR"]; TJ = A.shotup(min(max(.75, at_), A.TC + .45), T_[0] - _t[0], T_[2] - _t[2], 20) if u > t4 - .4 else idle(T_[0] - 1.5, T_[2] - .5, 10, u)
    k = sstep(t2 - .1, t3 + .5, u); C = cm(k, 1.0, ((-33, 10.5, 4), (-9, .3, -9), 1080), ((-15.5, 4.2, -9.5), (-2.6, .5, -4.2), 1130), cy=520, z=1.16); im = pic(OT, C, box(u, [(J, "mount", "m"), (TJ, "tiel", "t"), (idle(CNR[0] - .7, CNR[2] - .3, 0, u), "br", "b")]), balls=[(b, (0, 0, -30 * u))], t=u, ap=0.6, cheer=sstep(t4 + .3, t4 + .7, u), under=rings([(E[0] - .5, E[2]), (T_[0] - .5, T_[2])]))
    ln(im, C, curve(CNR[[0, 2]], E[[0, 2]], .06), YEL, 6, (u - t1 + .3) / .8); ln(im, C, curve(E[[0, 2]], X[[0, 2]]), YEL, 6, (u - t2) / .3); ln(im, C, curve(X[[0, 2]], T_[[0, 2]]), RED, 6, (u - t3) / .5, dash=True)
    if u > c.w("mount") - .3: tag(im, C, "m", "MOUNT")
    if u > c.w("tielemans") - .4: tag(im, C, "t", "TIELEMANS")
    score(im, u, "MAN UNITED", int(u > t4 + .4), "FOREST", 0, x=SAFE[0] + 20, y=170, big=1.0); at(im, u, .1, "47 MINUTES", 1590, 250, 50, YEL, name="m47"); illus16(im); return im
def s_c2(u, c):
    """51': short to Rashford at the corner of the box, bent in off the near post."""
    t1, t2 = c.w("short") - .15, c.w("bends") + .1; E = np.array([-16.4, .11, -19.6]); G = np.array([.1, .9, -3.62]); b = CNR if u < t1 else fly(CNR, E, min(1, (u - t1) / .9)) if u < t2 else fly(E, G, min(1, (u - t2) / .75), .7, -1.1) if u < t2 + .75 else np.array([min(1.0, .1 + 3 * (u - t2 - .75)), max(.11, .9 - 4 * (u - t2 - .75) ** 2), -3.1])
    a = A.TC + (u - t2); yaw = -44; s = A.shotup(A.TC, 0, 0, yaw)["toeR"]; J = A.shotup(min(max(.62, a), A.TC + .5), E[0] - s[0], E[2] - s[2], yaw) if u > t2 - .55 else idle(E[0] - 1.6, E[2] - .8, -30, u)
    k = sstep(t1 + .3, t2 + .5, u); C = cm(k, 1.0, ((-33, 9.0, -20), (-10, .3, -14), 1050), ((-26, 4.0, -23.5), (-8, .3, -10.5), 1130), cy=440, z=1.16); im = pic(OT, C, box(u, [(J, "rash", "r"), (idle(CNR[0] - .7, CNR[2] - .3, 0, u), "br", "b")]), balls=[(b, (0, 0, -30 * u))], t=u, ap=0.6, cheer=sstep(t2 + .7, t2 + 1.1, u), under=rings([(E[0] - .6, E[2] - .3)]))
    ln(im, C, curve(CNR[[0, 2]], E[[0, 2]]), YEL, 6, (u - t1 + .2) / .8); ln(im, C, curve(E[[0, 2]], G[[0, 2]], -.07), YEL, 6, (u - t2) / .6)
    if u > c.w("rashford") - .2: tag(im, C, "r", "RASHFORD")
    score(im, u, "MAN UNITED", 2 if u > t2 + .8 else 1, "FOREST", 0, x=SAFE[0] + 20, y=176, big=1.3); at(im, u, .1, "51 MINUTES", 330, 330, 50, YEL, name="m51"); illus16(im); return im
def s_first(u, c):
    J = A.pose_at(A.ps(A.CELEB, nod=-16), -22 + .5 * u, 2, -20); C = cm(u, c.D, ((-14.6, .9, 5.6), (-20.6, 1.15, 2.0), 1250), ((-15.4, .9, 5.0), (-20.6, 1.2, 1.9), 1330), cy=600); im = pic(OT, C, [(J, "rash", "r")], t=u, cheer=1, far=[(A.run(u, -30, -2, 0, v=5), "br"), (A.run(u + .3, -31, 6, 0, v=5), "mbeu")]); at(im, u, c.w("first") - .1, "FIRST UNITED GOAL IN 2 YEARS", 520, 230, 50, YEL, name="f2"); illus16(im); return im
def s_clean(u, c):
    J = A.pose_at(A.ps(A.STAND, aLf=150, aRf=150, aLab=24, aRab=24, aLe=10, aRe=10, nod=-10), -3.2, .4, 180); C = cm(u, c.D, ((-9.6, 1.0, 2.6), (-2.6, 1.35, .2), 1150), ((-8.8, 1.0, 2.2), (-2.6, 1.35, .2), 1150), cy=560); im = pic(OT, C, [(J, "lam", "l")], t=u, cheer=.6); tag(im, C, "l", "LAMMENS"); at(im, u, .05, "FIRST CLEAN SHEET", 420, 250, 56, GREEN, name="cs"); at(im, u, .3, "OF THE LEAGUE SEASON", 420, 345, 40, KT.CREAM, name="cs2"); illus16(im); return im
def s_clock(u, c):
    """45 to 55 minutes, three goals pinned on it."""
    C = cm(u, c.D, ((-50, 9, 34), (-46, 6, -10), 1050), ((-47, 7, 30), (-46, 6, -10), 1080), cy=560, z=1); im = pic(OT, C, [], t=u, ap=0.0); d = ImageDraw.Draw(im); x0, x1, y = 240, 1680, 600; d.rectangle([x0 + 8, y + 8, x1 + 8, y + 36], fill=(14, 17, 22)); d.rectangle([x0, y, x1, y + 28], fill=KT.CREAM); k = min(1, u / 1.2); d.rectangle([x0, y, x0 + (x1 - x0) * k * .8, y + 28], fill=YEL)
    for m in range(45, 56): x = x0 + (x1 - x0) * (m - 45) / 10; d.line([x, y - 8, x, y + 36], fill=(14, 17, 22), width=4); d.text((x, y + 72), f"{m}'", font=PX(34), fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=(14, 17, 22))
    reg("label:clock", (x0, y - 8, x1, y + 90)); at(im, u, .1, "MINUTES AFTER HALF-TIME", W / 2, 220, 56, KT.CREAM, name="mh")
    for m, w, n, yy in ((47, "tielemans", "TIELEMANS", 470), (51, "rashford", "RASHFORD", 470), (53, "bruno", "BRUNO", 360)):
        t = c.w(w) - .1; x = x0 + (x1 - x0) * (m - 45) / 10
        if u > t: d.line([x, yy, x, y], fill=YEL, width=6); at(im, u, t, n, x, yy, 50, RED if m != 53 else BLU, fg=WHITE, name=n)
    at(im, u, c.w("three") - .1, "3 GOALS", 420, 360, 80, YEL, name="g3"); return im

# ---- THE WORK
def s_train(u, c):
    men = [(A.run(u + .13 * i, -44 + 1.9 * (i // 2), -2.0 + 1.5 * (i % 2), 0, v=4.6), k, "r%d" % i) for i, k in enumerate(("u0", "br", "u1", "rash", "u2", "mount"))]; x = 4.6 * u; C = cm(u, c.D, ((-34 + x * 0, 1.2, 4.6), (-40.5, 1.0, -1.2), 1150), ((-24, 1.1, 5.0), (-33, 1.0, -1.2), 1180), cy=580, z=1.05); C = F.cam((-33 + x, 1.15, 4.4), (-40.4 + x, 1.0, -1.2), 1250, 580, hand=.03, t=u); im = pic("morning", C, men, t=u)
    at(im, u, c.w("lammens") - .1, "SENNE LAMMENS, UNITED KEEPER", 520, 230, 44, KT.CREAM, name="sl"); at(im, u, c.w("double") - .1, "DOUBLE SESSIONS", 520, 330, 72, YEL, name="ds"); src(im, "Senne Lammens to Sky Sports, December 2026"); return im
def s_gym(u, c):
    q = .5 - .5 * math.cos(u * 3.2); P_ = A.mix(A.STAND, A.ps(A.CROUCH, pitch=26, Lf=84, Rf=84, Lk=96, Rk=96, aLf=80, aRf=80, aLab=8, aRab=8, aLe=6, aRe=6), q); men = [(A.pose_at(P_, -40 + 1.7 * i, -1 + 1.1 * (i % 2), -90), k, "g%d" % i) for i, k in enumerate(("u0", "mbeu", "tiel", "br", "u2"))]
    C = cm(u, c.D, ((-36, 1.5, 7.6), (-36.6, .9, -.4), 1180), ((-37, 1.4, 6.8), (-36.6, .9, -.4), 1220), cy=580, z=1.05); im = pic("morning", C, men, t=u); at(im, u, .05, "GYM WORK: TOGETHER NOW", W / 2, 230, 60, YEL, name="gw"); src(im, "Senne Lammens to Sky Sports, December 2026"); return im
def s_press(u, c):
    """They lose it, three men close in at once; the counter goes ten to sixteen."""
    V = np.array([-34.0, 0.0]); k = min(1, u / 1.7); st = [(-42, 5.5), (-41, -6), (-26, -6.5), (-27, 6)]; men = []
    for i, (x, z) in enumerate(st):
        p = np.array([x, z], float); d = V - p; dd = np.linalg.norm(d); q = p + d * (1 - 1.7 / dd) * k; yaw = math.degrees(math.atan2(-d[1], d[0])); men.append((A.pose_at(A.run_p(u, 1.6) if k < 1 else A.ps(A.STAND, pitch=14, Lk=30, Rk=24, Lf=26), q[0], q[1], yaw), ("br", "u2", "mbeu", "tiel")[i], "p%d" % i))
    men.append((idle(*V, 180, u), "sund", "v")); C = cm(u, c.D, ((-47, 6.4, 9), (-34, .5, 0), 1200), ((-43.5, 4.6, 8), (-34, .6, 0), 1260), cy=580, z=1.15); im = pic(OT, C, men, balls=[((V[0] - .5, .11, .25), None)], t=u, ap=.8, under=rings([V], (240, 60, 60), 2.0))
    t1, t2 = c.w("ten") - .1, c.w("sixteen") - .1
    if u > t1: big(im, "10", 300, 345, 190, WHITE, "t10"); label(im, "UNDER CARRICK", 300, 480, size=34, bg=(14, 17, 22), fg=WHITE, name="uc")
    if u > t2: big(im, "16", 1600, 330, 240, YEL, "t16"); label(im, "UNDER POCHETTINO", 1600, 490, size=34, bg=RED, fg=WHITE, name="up")
    kicker(im, "BALL WON STRAIGHT BACK, PER GAME", u); src(im, "SportsView, first six league games against Carrick's ten"); return im
def s_catch(u, c):
    """One pass through the press and there is only grass."""
    t = max(0, u - (c.w("through") - .3)); b = np.array([-60 + 24 * min(1, t / 1.4), .11, 2 - 5 * min(1, t / 1.4)]); men = [(idle(-62, 2.4, 0, u), "sund", "v"), (A.run(u, -46, -3, 0, v=6.0), "sund", "r")] + [(A.run(max(0, t - .2), x, z, 0 if t > .2 else 180, v=4.4), k, n) for x, z, k, n in ((-57, 5, "br", "a"), (-56, -1.5, "u2", "b"), (-53, 8.5, "mbeu", "d"))] + [(idle(-22, 5, 180, u), "u1", "e")]
    C = cm(u, c.D, ((-82, 10, 6), (-52, .5, 0), 1080), ((-70, 8, 5), (-38, .5, -1), 1200), cy=430, z=1.12); im = pic(OT, C, men, balls=[(b, (0, 0, -40 * u))], t=u, ap=.4); ln(im, C, curve((-60, 2), (-36, -3)), RED, 8, t / .7); at(im, u, .1, "THE CATCH", 320, 230, 76, RED, name="tc"); at(im, u, c.w("grass") - .1, "NOBODY HOME", 1500, 230, 56, YEL, name="nh"); illus16(im); return im
CONC = dict(carrick=1.9, poch=2.3)
def s_conc(u, c):
    J = A.pose_at(A.HEADINH, -2.6, 2.6, 170); C = cm(u, c.D, ((-9.5, 1.2, 5.6), (-2.2, 1.0, 0), 1080), ((-8.8, 1.1, 5.0), (-2.2, 1.0, 0), 1120), cy=600); im = pic(OT, C, [(J, "lam", "l")], balls=[((.6, .11, -1.2), None)], t=u); d = ImageDraw.Draw(im); at(im, u, .05, "GOALS LET IN PER LEAGUE GAME", 640, 220, 52, KT.CREAM, name="gl")
    for n, v, y, col, t in (("CARRICK", CONC["carrick"], 330, (150, 156, 168), .2), ("POCHETTINO", CONC["poch"], 460, RED, .5)):
        k = eout(min(1, max(0, (u - t) / .6))); x0 = SAFE[0] + 20
        if k > 0: d.rectangle([x0 + 7, y + 7, x0 + 7 + 330 * v * k, y + 97], fill=(14, 17, 22)); d.rectangle([x0, y, x0 + 330 * v * k, y + 90], fill=col); d.text((x0 + 20, y + 45), n, font=PX(40), fill=WHITE, anchor="lm"); d.text((x0 + 330 * v * k + 26, y + 45), f"{v:.1f}", font=AN(80), fill=WHITE, anchor="lm", stroke_width=5, stroke_fill=(14, 17, 22)); reg("label:c" + n, (x0, y, x0 + 330 * v * k + 150, y + 90))
    src(im, "Premier League results up to 27 December 2026"); return im

# ---- TONIGHT
FT = dict(score=None)                                        # the final score, filled after full time: lines.json's R1 says it
def s_tonight(u, c):
    men = [(A.walk(u + .2 * i, -34 + .3 * (i % 2), -5 + 2.1 * i, 0, v=1.3), k, "w%d" % i) for i, k in enumerate(("u0", "br", "rash", "tiel", "mbeu"))]; C = cm(u, c.D, ((-19.5, 1.0, -1.0), (-34, 1.2, -.8), 1200), ((-19.0, 1.2, -1.0), (-34, 1.2, -.8), 1200), cy=690, z=1.1); im = pic(OT, C, men, t=u); kicker(im, "30 DECEMBER", u); at(im, u, c.w("sunderland") - .1, "SUNDERLAND AT HOME", W / 2, 240, 76, YEL, name="sh"); illus16(im); return im
def s_mbeumo(u, c):
    """2': Mbeumo to Rashford, in."""
    t1, t2 = c.w("mbeumo") + .05, c.w("rashford") + .35; E = np.array([-13.5, .11, -2.0]); P0 = np.array([-9.0, .11, 11.5]); G = (.7, .5, 2.7); a = A.TC + (u - t2); s = A.shotup(A.TC, 0, 0, 0)["toeR"]; J = A.shotup(min(max(.3, a), A.TC + .5), E[0] - s[0], E[2] - s[2]); Jm = A.stretch(.5 + (u - t1), P0[0] - 2.9, P0[2] - .2, 40) if False else idle(P0[0] + .5, P0[2] + .5, 200, u)
    if u < t1: b = P0; tr = None; sp = None
    elif u < t2: b = fly(P0, E, (u - t1) / (t2 - t1)); tr = None; sp = (0, 0, -30 * u)
    else: (b, sp), tr = ball_kick(a, A.TC, E, G, .5, .1, .2)
    C = cm(u, c.D, ((-29, 4.2, -6), (-10, .7, 2.6), 1130), ((-24, 2.8, -7), (-7, .8, .8), 1230), cy=540, z=1.08); im = pic(OT, C, [(J, "rash", "r"), (Jm, "mbeu", "m"), (idle(-8.5, 1.6, 180, u), "sund", "x"), (idle(-9.5, -4.6, 170, u, 2), "sund", "y")], balls=[(b, sp)], trail=tr, t=u, cheer=sstep(t2 + .4, t2 + .8, u), far=[(A.keeper(u, t2 + .1, -1.8), "kgreen")])
    if u > t1 - .3: tag(im, C, "m", "MBEUMO")
    if u > c.w("rashford") - .2: tag(im, C, "r", "RASHFORD")
    score(im, u, "MAN UNITED", int(u > t2 + .5), "SUNDERLAND", 0, x=SAFE[0] + 20, y=176, big=1.4); at(im, u, .1, "2 MINUTES", 1590, 250, 54, YEL, name="m2"); illus16(im); return im
def s_poch(u, c):
    J = A.put(gaffer(u, sstep(.8, 1.3, u) * .8), -40, 0, -78); C = cm(u, c.D, ((-38.6, 1.5, 5.6), (-39.2, 1.25, 0), 1330), ((-39.0, 1.5, 4.4), (-39.4, 1.3, 0), 1400), cy=560, z=1.0); im = pic(OT, C, [(J, "poch", "p")], t=u, cheer=.4); at(im, u, .1, "FIXED?", 420, 280, 110, YEL, name="fx"); at(im, u, c.w("not") - .05, "NOT YET", 420, 430, 84, RED, name="ny"); illus16(im); return im
def s_climb(u, c):
    C = cm(u, c.D, ((-60, 3.4, 20), (-46, 4.0, -20), 1100), ((-56, 3.0, 16), (-46, 4.0, -20), 1130), cy=560, z=1); im = pic(OT, C, [], t=u, ap=0.0, cheer=.5); row(im, u, 20, 11, 280, hot=False); label(im, "CHRISTMAS DAY", W / 2, 222, size=34, bg=(14, 17, 22), fg=WHITE, name="cd"); row(im, u - .7, *NOW, 560); 
    if u > .7: label(im, NOWT, W / 2, 502, size=34, bg=RED, fg=WHITE, name="nw")
    return im
NOW = (17, 17); NOWT = "TONIGHT"
def s_end(u, c):
    men = [(A.walk(u * .5 + .2 * i, -36 + .3 * (i % 2), -5 + 2.1 * i, 180, v=1.1), k, "w%d" % i) for i, k in enumerate(("u0", "br", "rash", "tiel", "mbeu"))]; C = cm(u, c.D, ((-24.5, 2.6, -1.0), (-38, 2.4, -1.0), 1000), ((-22.0, 3.4, -1.0), (-38, 2.9, -1.0), 1000), cy=640, z=1.0); im = pic(OT, C, men, t=u, cheer=.4); at(im, u, .1, "DO UNITED STAY UP?", W / 2, 230, 80, YEL, name="su"); at(im, u, c.w("follow") - .1, "FOLLOW KNOWITBALL", W / 2, 350, 56, GREEN, name="fk"); return im

SHOTS = [("H1", s_open, None, 0, 0), ("H1", s_openup, "they're", -.1, .4), ("A1", s_loss1, "four", -.15, .4), ("A1", s_loss2, ("four", 1), -.15, .4), ("A1", s_loss3, "two", -.15, .4), ("A2", s_1921, None, 0, .4), ("A3", s_1936, None, 0, .4),
    ("B1", s_em, None, 0, 0), ("B2", s_pen, None, 0, .4), ("B3", s_change, None, 0, .4), ("B4", s_wide, None, 0, 0), ("B5", s_ten, None, 0, .4), ("B6", s_nine, None, 0, .4), ("B7", s_lost, None, 0, .4),
    ("C1", s_binned, None, 0, 0), ("C2", s_nil, None, 0, .4), ("C3", s_c1, None, 0, .4), ("C4", s_c2, None, 0, 0), ("C5", s_first, None, 0, 0), ("C5", s_clean, "and", -.1, .4), ("C6", s_clock, None, 0, .4),
    ("D1", s_train, None, 0, 0), ("D1", s_gym, "even", -.1, .4), ("D2", s_press, None, 0, .4), ("D3", s_catch, None, 0, .4), ("D3", s_conc, "united", -.3, .4),
    ("E1", s_tonight, None, 0, 0), ("E2", s_mbeumo, None, 0, .4), ("N10", s_poch, None, 0, .4), ("N10", s_climb, "but", -.1, .4), ("L42", s_end, None, 0, .4)]
def build_list():
    out = []; B = S5.B
    for key, fn, wd, off, wh in SHOTS:
        t = (0.0 if key == "H1" else B.S(key) - .12) if wd is None else (B.wt(key, wd[0], wd[1]) if isinstance(wd, tuple) else B.wt(key, wd)) + off
        out.append(dict(start=t, fn=fn, name=fn.__name__[2:], key=key, whip=wh))
    return sorted(out, key=lambda s: s["start"])
