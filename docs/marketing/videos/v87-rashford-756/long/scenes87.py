"""v87: Rashford, 756 days. The scenes, on top of v86's (same kit, same look)."""
import os
_S = open(os.path.dirname(os.path.abspath(__file__)) + "/../../v86-poch-turnaround/long/scenes86.py").read(); exec(compile(_S, "scenes86.py", "exec"))
def _re(name, new, *subs):
    """A v86 scene with this script's words."""
    i = _S.index(f"def {name}("); j = _S.index("\ndef ", i); s = _S[i:j].split("\nSHOTS")[0]
    for a, b in subs: assert a in s, (name, a); s = s.replace(a, b)
    exec(compile(s.replace(f"def {name}(", f"def {new}(", 1), new, "exec"), globals())
JK, TON = "Jan Kruger/Getty Images", "Oli Scarff/AFP via Getty Images"
def s_days(u, c):
    im = photo("rf1w.jpg", u, c.D, .5, .3, 1.0, 1.06, JK); t = c.w("days"); n = int(756 * min(1, max(0, u + .2) / (t + .25))); _count(im, u, n // 40); big(im, str(n), 430, 420, 300, YEL, name="n"); at(im, u, t - .1, "DAYS", 430, 640, 110, KT.CREAM, name="dy"); return im
def s_long(u, c):
    im = photo("rf2.jpg", u, c.D, .5, .2, 1.0, 1.08, JK); at(im, u, c.w("seven") - .1, "756 DAYS", 1500, 640, 84, YEL, name="d7"); at(im, u, c.w("goals") - .1, "BETWEEN UNITED GOALS", 1440, 745, 52, KT.CREAM, name="bg"); return im
def s_nev(u, c):
    im = photo("nevw.jpg", u, c.D, .5, .2, 1.0, 1.05, "Sky Sports"); at(im, u, .15, "“GET HIM OUT”", 500, 400, 116, RED, name="gh"); at(im, u, c.w("gary") - .1, "GARY NEVILLE", 500, 550, 60, KT.CREAM, name="gn"); at(im, u, c.w("forest") - .1, "BEFORE FOREST", 500, 650, 54, YEL, name="bf"); return im
def s_marr(u, c):
    im = photo("nevw.jpg", u, c.D, .5, .2, 1.05, 1.1, "Sky Sports"); at(im, u, c.w("marriage") - .1, "“A MARRIAGE", 480, 420, 104, KT.CREAM, name="mr0"); at(im, u, c.w("marriage") + .1, "THAT ENDED”", 480, 560, 104, KT.CREAM, name="mr"); return im
def s_mou(u, c):
    im = ground(OT, u, c.D); kicker(im, "JOSE MOURINHO ON RASHFORD", u + .1, y=250); at(im, u, c.w("doesn't") - .1, "“HE DOESN'T SCORE AS MANY GOALS", 960, 400, 76, KT.CREAM, name="q1"); at(im, u, c.w("many") + .2, "AS A STRIKER SHOULD DO”", 960, 520, 76, KT.CREAM, name="q2"); at(im, u, c.w("better") - .1, "“PROBABLY BETTER THAN AT NINE”", 960, 690, 72, YEL, name="q3"); return im
def s_gamble(u, c):
    im = ground(OT, u, c.D); stand(im, "poch3_t.png", u, 1370, 880, 0); at(im, u, c.w("up") - .1, "RASHFORD UP FRONT", 500, 420, 86, YEL, name="ru"); at(im, u, c.w("arsenal") - .1, "ARSENAL AWAY", 500, 560, 66, KT.CREAM, name="aa"); return im
def s_rio(u, c):
    im = photo("riow.jpg", u, c.D, .5, .2, 1.0, 1.05, "GOAL"); at(im, u, .1, "RIO FERDINAND", 480, 400, 60, KT.CREAM, name="rf"); at(im, u, c.w("stupid") - .1, "“THEY'D BE STUPID”", 480, 540, 96, YEL, name="st"); return im
def s_hit(u, c):
    im = photo("nevw.jpg", u, c.D, .5, .2, 1.0, 1.05, "Sky Sports"); at(im, u, .1, "NEVILLE, AFTER FOREST", 500, 330, 58, YEL, name="na"); at(im, u, c.w("anybody") - .1, "“I DON'T THINK", 500, 470, 84, KT.CREAM, name="h1"); at(im, u, c.w("anybody") + .3, "ANYBODY THAT", 500, 585, 84, KT.CREAM, name="h2"); at(im, u, c.w("played") - .1, "I PLAYED WITH...”", 500, 700, 84, KT.CREAM, name="h3"); return im
def s_risk(u, c):
    im = photo("nevw.jpg", u, c.D, .5, .2, 1.05, 1.1, "Sky Sports"); at(im, u, .1, "SUNDAY: “GET HIM OUT”", 500, 400, 70, RED, name="k1"); at(im, u, c.w("far") - .1, "NOW: “TOO BIG A RISK”", 500, 550, 74, YEL, name="k2"); return im
def s_who(u, c):
    a = photo("nev.jpg", u, c.D, .5, .1, 1.0, 1.05, "Sky Sports").copy(); b = photo("rf1w.jpg", u, c.D, .5, 0, 1.0, 1.03, JK); w, h = a.size; a = a.crop((int(w * .22), 0, int(w * .72), h)); b = b.crop((int(w * .25), 0, int(w * .75), h)); im = Image.new(a.mode, (w, h)); im.paste(a, (0, 0)); im.paste(b, (w // 2, 0)); ImageDraw.Draw(im).rectangle((w // 2 - 5, 0, w // 2 + 5, h), fill=(255, 255, 255, 255) if im.mode == "RGBA" else (255, 255, 255))
    at(im, u, c.w("neville") - .1, "“GET HIM OUT”", 480, 830, 90, RED, name="n1"); at(im, u, c.w("four") - .1, "5 IN 4 GAMES", 1440, 830, 90, YEL, name="r1"); return im
def s_two(u, c):
    im = photo("t_rash.jpg", u, c.D, .55, .02, 1.0, 1.08, TON); at(im, u, c.w("scores") - .1, "SUNDAY: GOAL", 420, 740, 76, YEL, name="g2"); at(im, u, c.w("again") - .1, "WEDNESDAY: GOAL + ASSIST", 1250, 740, 76, YEL, name="as"); at(im, u, c.w("wrong") - .1, "WRONG?", 330, 330, 120, RED, name="wr"); return im
TL = [("goal", 0.0, "EVERTON", "1 DEC 2024"), ("derby", .23, "DROPPED", "15 DEC 2024"), ("villa", .47, "ASTON VILLA", "LOAN"), ("barca", .74, "BARCELONA", "LOAN"), ("back", 1.0, "UNITED", "BACK")]
def _tl(im, u, upto, on, y=560):
    x0, x1 = 280, 1640; d = ImageDraw.Draw(im); d.rectangle([x0 + 6, y + 6, x1 + 6, y + 26], fill=(14, 17, 22)); d.rectangle([x0, y, x1, y + 20], fill=(150, 156, 168)); d.rectangle([x0, y, x0 + (x1 - x0) * upto, y + 20], fill=YEL)
    for i, (k, p, a, b) in enumerate(TL):
        if k not in on: continue
        x = x0 + (x1 - x0) * p; g = k in ("goal", "forest"); r = 26 if g else 18; d.ellipse([x - r - 5, y + 10 - r - 5, x + r + 5, y + 10 + r + 5], fill=(14, 17, 22)); d.ellipse([x - r, y + 10 - r, x + r, y + 10 + r], fill=YEL if g else WHITE); label(im, a, x, y - 72, size=46, bg=YEL if g else RED if k == "derby" else KT.CREAM, fg=WHITE if k == "derby" else (14, 17, 22), name="t" + k); label(im, b, x, y + 84, size=30, bg=(14, 17, 22), fg=WHITE, name="u" + k)
def s_ever(u, c):
    im = ground("dusk", u, c.D); at(im, u, .05, "HIS LAST UNITED GOAL", W / 2, 270, 80, KT.CREAM, name="lg"); _tl(im, u, 0, ("goal",) if u > c.w("everton") - .2 else ()); return im
def s_derby(u, c):
    t = c.w("leaves") - .1; im = ground("dusk", u, c.D, ((-55, 2.2, 12), (-40, 4.4, -20), 1040), ((-52, 2.0, 10), (-40, 4.4, -20), 1080)); _tl(im, u, .23 * sstep(t - .5, t, u), ["goal"] + ["derby"] * (u > t), y=440); at(im, u, c.w("derby") - .1, "MISSES THE DERBY", 640, 700, 72, KT.CREAM, name="md"); at(im, u, c.w("never") - .1, "NEVER PLAYS FOR AMORIM AGAIN", 1300, 800, 56, RED, name="nv"); return im
def s_villa(u, c):
    t = c.w("villa") - .3; im = ground("dusk", u, c.D, ((-52, 2.0, 10), (-40, 4.4, -20), 1080), ((-49, 1.9, 8), (-40, 4.4, -20), 1100)); _tl(im, u, .23 + .24 * sstep(t - .4, t, u), ["goal", "derby"] + ["villa"] * (u > t), y=440); at(im, u, c.w("four") - .1, "4 GOALS", 740, 700, 84, YEL, name="v4"); at(im, u, c.w("seventeen") - .1, "17 GAMES", 1160, 700, 84, KT.CREAM, name="v17"); return im
def s_loans(u, c):
    v, b = c.w("villa") - .2, c.w("barcelona") - .2; im = ground("dusk", u, c.D, ((-52, 2.0, 10), (-40, 4.4, -20), 1080), ((-46, 1.8, 6), (-40, 4.4, -20), 1130)); _tl(im, u, .23 + .24 * sstep(v - .3, v, u) + .27 * sstep(b - .4, b, u), ["goal", "derby"] + ["villa"] * (u > v) + ["barca"] * (u > b), y=440); at(im, u, c.w("fourteen") - .1, "14 GOALS", 330, 700, 74, YEL, name="g14"); at(im, u, c.w("league") - .1, "LEAGUE WINNERS", 830, 700, 74, YEL, name="lw"); at(im, u, c.w("twenty-six") - .1, "£26 MILLION?", 1400, 700, 74, KT.CREAM, name="m26"); at(im, u, c.w("no") - .1, "NO", 1735, 700, 84, RED, name="no"); return im
def s_back(u, c):
    im = photo("rf4.jpg", u, c.D, .5, .1, 1.0, 1.08, "Darren Staples/AFP"); at(im, u, .1, "BACK AT UNITED", 420, 640, 80, KT.CREAM, name="bu"); at(im, u, c.w("hip") - .1, "2 MONTHS OUT INJURED", 420, 755, 60, RED, name="hp"); return im
def _as(im, u, t, who): at(im, u, t, "RASHFORD TO " + who, 1480, 440, 66, YEL, name="ra")
def s_pal(u, c):
    v = photo("r_pal0.jpg", u, c.D, .5, .1, credit="Crystal Palace FC"); t = c.w("sets") - .1; kicker(v, "13 DECEMBER · LEAGUE", u + .3, y=515); score(v, u + .4, "PALACE", 2, "MAN UNITED", 1 if u > t + .5 else 0, x=SAFE[0] + 20, y=570, big=1.6); at(v, u, .3, "OFF THE BENCH", 1480, 612, 56, KT.CREAM, name="ob"); _as(v, u, t, "MBEUMO"); goalclock(v, u, [81] if u > t + .5 else [], [35, 59], .5 if u <= t + .5 else 0); return v
def s_ars(u, c):
    v = photo("r_arsN0.jpg", u, c.D, .5, 0, credit="Getty Images"); t = c.w("sets") - .1; kicker(v, "20 DECEMBER · LEAGUE", u + .3, y=515); score(v, u + .4, "ARSENAL", 3, "MAN UNITED", 2 if u > t + .5 else 1, x=SAFE[0] + 20, y=570, big=1.6); at(v, u, .4, "UP FRONT", 1480, 612, 64, KT.CREAM, name="up"); _as(v, u, t, "BRUNO"); goalclock(v, u, [45.5] + ([53] if u > t + .5 else []), [7, 32, 49], .5 if u <= t + .5 else 0); return v
def s_nobody(u, c):
    im = ground("dusk", u, c.D); stand(im, "k_r_livA0.png", u, 1450, 880, 0); at(im, u, c.w("two") - .1, "2 GAMES, 2 ASSISTS", 520, 300, 78, YEL, name="g22"); row(im, u - max(0, c.w("bottom") - .3), 20, 11, 470, hot=False, w=900, xc=600) if u > c.w("bottom") - .3 else None; return im
def s_home(u, c):
    im = photo("rf7.jpg", u, c.D, .7, .1, 1.0, 1.08, "Carl Recine/Getty Images"); kicker(im, "27 DECEMBER · FOREST AT HOME", u + .2, y=320); at(im, u, c.w("sesko's") - .1, "SESKO INJURED", 360, 430, 66, RED, name="si"); at(im, u, c.w("cunha's") - .1, "CUNHA INJURED", 360, 540, 66, RED, name="ci"); at(im, u, c.w("up") - .1, "RASHFORD UP FRONT", 420, 670, 78, YEL, name="uf"); return im
def s_early(u, c):
    """21': low with his left, saved."""
    tk = c.w("low") - .1; ts = tk + .65; P = np.array([-18.5, .11, -4.5]); G = np.array([-.6, .5, 1.6]); O = np.array([-3.5, .11, 8.5]); s = A.shotup(A.TC, 0, 0, 12)["toeR"]; a = A.TC + (u - tk); J = A.shotup(min(max(.3, a), A.TC + .6), P[0] - s[0], P[2] - s[2], 12)
    b = P if u < tk else fly(P, G, (u - tk) / .65, .1) if u < ts else fly(G, O, min(1, (u - ts) / .9)); C = cm(u, c.D, ((-28, 2.6, -8.5), (-10, .8, -1.2), 1350), ((-25.5, 2.2, -7.6), (-7, .8, .2), 1450), cy=590); im = pic(OT, C, [(J, "rash", "r"), (idle(-9.5, 3.8, 180, u), "forw", "x"), (idle(-10.5, -7.5, 170, u, 2), "forw", "y")], balls=[(b, (0, 0, -25 * min(u, ts + .9)))], t=u, far=[(A.keeper(u, tk + .2, 1.6), "kgreen")])
    if u < tk + .3: tag(im, C, "r", "RASHFORD")
    score(im, u + 1, "MAN UNITED", 0, "FOREST", 0, x=SAFE[0] + 20, y=190, big=1.5); at(im, u, .1, "21 MINUTES", 330, 370, 56, YEL, name="m21"); at(im, u, ts + .05, "SAVED", 1560, 330, 96, RED, name="sv"); illus16(im); return im
E_, G_ = np.array([-16.4, .11, -19.6]), np.array([.1, .9, -3.62])
def s_short(u, c):
    """51': the short corner to Rashford at the corner of the box."""
    t1 = c.w("rolls") - .05; b = CNR if u < t1 else fly(CNR, E_, min(1, (u - t1) / 1.0)); C = cm(u, c.D, ((-34, 9.0, -20), (-10, .3, -16), 1050), ((-30, 7.0, -24), (-10, .3, -16), 1130), cy=440, z=1.16)
    im = pic(OT, C, box(u, [(idle(E_[0] - 1.2, E_[2] - .6, -30, u), "rash", "r"), (idle(CNR[0] - .7, CNR[2] - .3, 0, u), "br", "b")]), balls=[(b, (0, 0, -30 * u) if u > t1 else None)], t=u, ap=.6, under=rings([(E_[0] - .9, E_[2] - .3)])); ln(im, C, curve(CNR[[0, 2]], E_[[0, 2]]), YEL, 6, (u - t1 + .2) / .8)
    if u > c.w("bruno") - .2: tag(im, C, "b", "BRUNO")
    if u > c.w("him") - .2: tag(im, C, "r", "RASHFORD")
    score(im, u + .5, "MAN UNITED", 1, "FOREST", 0, x=SAFE[0] + 20, y=190, big=1.5); at(im, u, .1, "51 MINUTES", 330, 370, 56, YEL, name="m51"); illus16(im); return im
def s_low(u, c):
    """One touch, then low, in off the near post."""
    t0, t2 = c.w("touch") - .15, c.w("hits") + .1; Q = E_ + np.array([-1.0, 0, -.5]); P = np.array([.0, .45, -3.62]); N = np.array([1.1, .3, -2.4]); yaw = -44; s = A.shotup(A.TC, 0, 0, yaw)["toeR"]; a = A.TC + (u - t2); J = A.shotup(min(max(.45, a), A.TC + .6), E_[0] - s[0], E_[2] - s[2], yaw)
    b = Q if u < t0 else fly(Q, E_, min(1, (u - t0) / .5), .25) if u < t2 else fly(E_, P, (u - t2) / .7, .25) if u < t2 + .7 else fly(P, N, min(1, (u - t2 - .7) / .2)); gl = u > t2 + .9
    C = cm(u, c.D, ((-27.5, 2.6, -24.5), (-11, .7, -13.5), 1250), ((-24.5, 2.2, -23.2), (-7, .7, -9.5), 1350), cy=580); im = pic(OT, C, box(u, [(J, "rash", "r")]), balls=[(b, (0, 0, -30 * u))], t=u, ap=.5, cheer=sstep(t2 + .8, t2 + 1.2, u), under=rings([(E_[0] - .5, E_[2] - .3)]))
    if u < t2: tag(im, C, "r", "RASHFORD")
    score(im, u + 1, "MAN UNITED", 2 if gl else 1, "FOREST", 0, x=SAFE[0] + 20, y=190, big=1.5); at(im, u + 1, .1, "51 MINUTES", 330, 370, 56, YEL, name="m51"); at(im, u, t2 + .72, "OFF THE POST", 1500, 330, 72, KT.CREAM, name="op"); illus16(im); return im
def s_done(u, c):
    im = photo("rf2.jpg", u, c.D, .5, .2, 1.0, 1.1, JK); at(im, u, c.w("seven") - .1, "756 DAYS", 1500, 640, 92, KT.CREAM, name="d7"); at(im, u, c.w("goal") - .1, "GOAL", 1500, 765, 92, YEL, name="fin"); return im
_re("s_rash0", "s_tonight2", ('c.w("puts") - .1', "c.w(\"takes\")"))
_re("s_mbeumo", "s_smash", ('c.w("rashford") - .2', 'c.w("finds") - .2'), ("s_mbeumo", "s_smash"))
def s_four(u, c):
    im = ground(OT, u, c.D); at(im, u, .05, "A CHANCE LIKE THAT", W / 2, 240, 70, KT.CREAM, name="ch"); d = ImageDraw.Draw(im); t = c.w("one") - .1
    for i in range(4):
        x = 540 + 280 * i; r = 100; on = i == 0 and u > t; d.ellipse([x - r + 8, 470 - r + 8, x + r + 8, 470 + r + 8], fill=(14, 17, 22)); d.ellipse([x - r, 470 - r, x + r, 470 + r], fill=YEL if on else (120, 126, 138)); d.text((x, 470), "GOAL" if on else "", font=AN(64), fill=(14, 17, 22), anchor="mm")
    at(im, u, c.w("four") - .1, "1 IN 4", W / 2, 690, 110, YEL, name="f4"); src(im, "ESPN, 0.24 expected goals"); return im
def s_count(u, c):
    im = photo("rf6.jpg", u, c.D, .5, .15, 1.0, 1.06, "Andrew Yates/Imago", low=False); d = 0
    for i, (w, o, t) in enumerate((("palace", "PALACE", "ASSIST"), ("arsenal", "ARSENAL", "ASSIST"), ("forest", "FOREST", "GOAL"), ("sunderland", "SUNDERLAND", "GOAL + ASSIST"))):
        q = c.w(w) - .1; y = 270 + 120 * i; at(im, u, q, o, 1170, y, 58, KT.CREAM, name="o%d" % i); at(im, u, q + .3, t, 1560, y, 58, YEL, name="r%d" % i)
    at(im, u, c.w("each") + .1, "5 IN 4 GAMES", 1400, 770, 84, RED, name="f54"); return im
_re("s_b67", "s_assist", ('c.w("finds") - .05', 'c.w("gets") + .1'), ('c.w("miss") + .05', 'c.w("bruno") + .1'), ('"67 MINUTES", 330', '"67 MINUTES", 330'))
def s_move(u, c):
    """Out on the left before, through the middle now."""
    a, b = c.w("now") - .1, c.w("middle") + .1; k = sstep(a, b, u); L_, M_ = np.array([-50.0, -25.0]), np.array([-40.0, 0.0]); p = L_ + (M_ - L_) * k; men, pos = team(0, u, home=True); men = [m for m in men if m[2] not in ("st", "lw")]; J = A.pose_at(A.run_p(u, 1.3, .8), p[0], p[1], 60) if .02 < k < .98 else idle(p[0], p[1], 0, u)
    C = cm(u, c.D, *TC_, cy=470, z=1.2); im = pic(OT, C, men + [(J, "rash", "r")], t=u, ap=0.0, under=rings([tuple(p)], r=1.6)); tag(im, C, "r", "RASHFORD")
    if k > .02: ln(im, C, [tuple(L_), tuple(L_ + (M_ - L_) * k)], YEL, 8)
    at(im, u, c.w("left") - .1, "BEFORE: LEFT WING", 350, 800, 56, KT.CREAM, name="bl"); at(im, u, c.w("middle") - .1, "NOW: UP FRONT", 1570, 800, 66, YEL, name="nm"); return im
def s_inbehind(u, c):
    """He runs in behind, the centre-backs drop, Bruno has the space."""
    t1, t2, t3 = c.w("running") - .2, c.w("drop") - .1, c.w("space") - .1; k, q = sstep(t1, t1 + 1.6, u), sstep(t2, t2 + 1.0, u); R0, R1 = np.array([-31.0, -1.0]), np.array([-13.0, -5.0]); p = R0 + (R1 - R0) * k; D0 = [np.array([-26.0, -5.5]), np.array([-26.0, 4.5])]; D1 = [np.array([-14.5, -8.0]), np.array([-15.5, 1.5])]; ds = [a + (b - a) * q for a, b in zip(D0, D1)]; Bz = np.array([-33.0, 8.0]) + (np.array([-25.5, 3.0]) - np.array([-33.0, 8.0])) * sstep(t3 - .4, t3 + .8, u)
    run = lambda P, yaw, on, i=0: A.pose_at(A.run_p(u + .3 * i, 1.5, .9), P[0], P[1], yaw) if on else idle(P[0], P[1], yaw, u, i)
    C = cm(u, c.D, ((-46, 13, -1), (-20, 0, 0), 1250), ((-43, 11.5, -1), (-18, 0, 0), 1300), cy=500); im = pic(OT, C, [(run(p, 12, .02 < k < .98), "rash", "r"), (run(ds[0], 170, .02 < q < .98, 1), "sund", "x"), (run(ds[1], 190, .02 < q < .98, 2), "sund", "y"), (run(Bz, 0, t3 - .4 < u < t3 + .8, 3), "br", "b")], t=u, far=[(A.keeper(u, 99, 1), "kgreen")], under=rings([tuple(Bz)], r=1.6) if u > t3 else [])
    if k > .02: ln(im, C, [tuple(R0), tuple(p)], YEL, 8)
    tag(im, C, "r", "RASHFORD"); tag(im, C, "b", "BRUNO") if u > t3 - .4 else None; at(im, u, t1, "IN BEHIND", 330, 600, 70, YEL, name="ibh"); at(im, u, t2, "THEY DROP OFF", 350, 715, 60, KT.CREAM, name="tdo"); at(im, u, t3, "SPACE", 1560, 250, 84, GREEN, name="spc"); illus16(im); return im
def s_bayern(u, c):
    im = ground(OT, u, c.D); stand(im, "poch3_t.png", u, 1370, 880, 0); at(im, u, .1, "BAYERN MUNICH LINKED", 480, 330, 66, KT.CREAM, name="bm"); at(im, u, c.w("not") - .1, "“NOT ON THE TABLE”", 500, 490, 84, YEL, name="nt"); return im
def s_special(u, c):
    im = photo("rf4.jpg", u, c.D, .75, .05, 1.1, 1.2, "Darren Staples/AFP"); at(im, u, c.w("special") - .1, "“A SPECIAL PLAYER”", 480, 620, 76, YEL, name="sp"); at(im, u, c.w("decisive") - .1, "“DECISIVE FOR US”", 480, 740, 76, YEL, name="dc"); return im
def s_isback(u, c):
    im = photo("rf5.jpg", u, c.D, .35, .3, 1.0, 1.08, "Simon Stacpoole/Offside"); at(im, u, .1, "IS HE BACK?", 1500, 300, 92, YEL, name="ib"); at(im, u, c.w("goals") - .1, "2 GOALS", 1500, 440, 76, KT.CREAM, name="g2"); at(im, u, c.w("assists") - .1, "3 ASSISTS", 1500, 555, 76, KT.CREAM, name="a1"); at(im, u, c.w("won") - .1, "2 WINS", 1500, 670, 76, GREEN, name="w2"); return im
_re("s_end", "s_keep", ("DO UNITED STAY UP?", "KEEP HIM UP FRONT?"))
SHOTS = [("H1", s_nev, None, 0, 0), ("H2", s_two, None, 0, .4), ("W0", s_marr, None, 0, .4), ("W1", s_ever, None, 0, .4), ("W2", s_derby, None, 0, 0), ("W4", s_loans, None, 0, 0), ("W5", s_back, None, 0, .4),
    ("R1", s_pal, None, 0, 0), ("M1", s_gamble, None, 0, .4), ("M2", s_mou, None, 0, .4), ("R2", s_ars, None, 0, .4),
    ("F0", s_home, None, 0, 0), ("F1", s_early, None, 0, .4), ("F2", s_short, None, 0, .4), ("F3", s_low, None, 0, 0), ("F4", s_done, None, 0, .4), ("F5", s_hit, None, 0, .4),
    ("S1", s_tonight2, None, 0, 0), ("S2", s_smash, None, 0, .4), ("S3", s_four, None, 0, .4), ("S4", s_assist, None, 0, .4), ("S5", s_count, None, 0, .4),
    ("Y1", s_move, None, 0, 0), ("Y2", s_inbehind, None, 0, .4), ("Y3", s_bayern, None, 0, .4), ("V0", s_risk, None, 0, .4), ("V1", s_rio, None, 0, .4), ("N10", s_isback, None, 0, .4), ("L42", s_who, None, 0, .4)]
