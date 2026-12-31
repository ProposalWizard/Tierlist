"""v87 version 2: the scenes changed on Harry's nine notes. On top of scenes87.py (its 3D goals stay)."""
import os, re
_D = os.path.dirname(os.path.abspath(__file__)); exec(compile(open(_D + "/scenes87.py").read(), "scenes87.py", "exec"))
import look2 as Q
from look2 import ground2, man, quote, wave, tag2, fine, cred
_b0 = bind
def bind(b): globals()["_B"] = b; _b0(b)
def LN(k): return _B.L[k]
def NOW(): return KT.NOW[0]
_real = lambda: F.shot is _SHOT0
def base(kind, u, c, dx=1, z=(1.0, 1.06)): return ground2(kind, u, c.D, dx, z) if _real() else Image.new("RGBA", (W, H))
def cut(im, *a, **k): _real() and man(im, *a, **k)
SKYB, SKYR = "rays|0a1030|2350b8", "rays|1c0508|b3121f"; OTR = "duo|rf3.jpg|1b0407|d9202e"; NAVY = "duo|r_ars0.jpg|060a1c|3f6fd6"; CREAM_ = (243, 236, 220); SKYBL = (90, 170, 255)
def say(key, who, bgk, n, x, h, name, sub, qx, qy, wide, size, bold, side=1, col=YEL, dx=1, credit="", **k):
    """A pundit says his own words: him cut out one side, the words landing the other."""
    def f(u, c):
        im = base(bgk, u, c, dx); cut(im, n, u, x, int(h * (1 + .035 * min(1, u / max(c.D, .1)))), -1 if k.get("still") else 0, side=side, flip=k.get("flip", False)); T = NOW(); y = tag2(im, name, sub, qx, qy, col); y = quote(im, T, LN(key), qx, y + 34, wide, size, bold=set(bold.split()), hot=col, fg=(20, 24, 32) if bgk == "paper" else (255, 255, 255)); fx_ = qx + (110 if qx > 500 else 0); _real() and wave(im, T, _B.RUN, fx_, 965, col=col); fine(im, x=fx_, y=1036)
        if credit: cred(im, credit)
        return im
    f.__name__ = "s_" + who; return f
s_n1 = say("qN1", "n1", SKYB, "neville", 1440, 900, "GARY NEVILLE", "SKY SPORTS · 27 DECEMBER", 100, 190, 900, 104, "get him out", col=SKYBL, credit="Sky Sports", still=1)
s_k1 = say("qK1", "k1", SKYR, "keaneA", 480, 900, "ROY KEANE", "SKY SPORTS · 20 DECEMBER", 960, 190, 880, 86, "lost hunger desire", side=-1, dx=-1, credit="Mike Egerton/PA", still=1)
s_k2 = say("qK2", "k2", "duo|r_ars0.jpg|12060a|c41a28", "keaneA", 1440, 940, "ROY KEANE", "SKY SPORTS · 20 DECEMBER", 100, 190, 900, 88, "not trouble", flip=True, credit="Mike Egerton/PA", still=1)
s_mq = say("qM", "mq", "paper", "mou", 1430, 900, "JOSE MOURINHO", "TO SKY SPORTS", 100, 190, 900, 80, "not target man goals striker", col=(196, 26, 40), credit="ESPN", still=1)
s_n2 = say("qN2", "n2", "duo|t_rash.jpg|0b1238|5d8dff", "neville", 470, 900, "GARY NEVILLE", "SKY SPORTS · AFTER THE GAME", 960, 190, 880, 88, "anybody ball like that", side=-1, dx=-1, col=SKYBL, credit="Sky Sports")
s_k5 = say("qK5", "k5", OTR, "keaneB", 1430, 900, "ROY KEANE", "SKY SPORTS · 27 DECEMBER", 100, 190, 900, 98, "hero great chance", credit="ESPN", still=1)
s_k6 = say("qK6", "k6", OTR, "keaneB", 1430, 960, "ROY KEANE", "SAME INTERVIEW", 100, 190, 860, 104, "work hard enough", credit="ESPN", still=1)
s_n3 = say("qN3", "n3", SKYB, "neville", 470, 940, "GARY NEVILLE", "AFTER FOREST", 960, 190, 880, 112, "far too big risk", side=-1, dx=-1, col=SKYBL, credit="Sky Sports", still=1)
s_f1 = say("qF", "f1", "rays|140a30|7a35d8", "rio", 1440, 900, "RIO FERDINAND", "28 DECEMBER, VIA METRO", 100, 190, 900, 86, "no way stupid", col=(214, 160, 255), credit="GOAL")
def s_onrash(u, c):
    """Neville on Rashford: the two of them, one each side."""
    im = base(OTR, u, c); cut(im, "neville", u, 420, 800, -1, side=-1, grey=1); cut(im, "rgoal", u, 1430, 900, c.w("marcus") - .15, side=1); at(im, u, c.w("before") - .1, "JUST BEFORE FOREST", 960, 250, 66, KT.CREAM, name="jb"); cred(im, "Sky Sports, " + JK) ; return im
def s_harsher(u, c):
    im = base(SKYR, u, c, -1, (1.0, 1.12)); cut(im, "keaneA", u, 960, int(800 + 130 * min(1, u / c.D)), 0, side=-1); at(im, u, .1, "A WEEK BEFORE", 330, 300, 60, KT.CREAM, name="wb"); at(im, u, c.w("harsher") - .15, "EVEN HARSHER", 1620, 300, 66, RED, name="eh"); cred(im, "Mike Egerton/PA"); return im
def s_sun(u, c):
    im = photo("rf2.jpg", u, c.D, .5, .2, 1.0, 1.14, JK); at(im, u, c.w("scores") - .1, "SUNDAY: GOAL", 480, 720, 84, YEL, name="g2"); return im
def s_wed(u, c):
    im = photo("t_rash.jpg", u, c.D, .55, .02, 1.12, 1.0, TON); at(im, u, c.w("again") - .1, "WEDNESDAY: GOAL", 470, 660, 76, YEL, name="as"); at(im, u, c.w("sets") - .1, "+ ASSIST", 470, 780, 76, KT.CREAM, name="as2"); return im
def s_wrong(u, c):
    im = base("rays|101318|5a6270", u, c); cut(im, "neville", u, 330, 760, 0, side=-1, grey=2); cut(im, "keaneB", u, 1600, 760, .06, side=1, grey=2); cut(im, "rgoal", u, 960, 900, .12, side=1); at(im, u, c.w("wrong") - .12, "WRONG?", 960, 760, 120, RED, name="wr"); return im
def s_fair(u, c):
    im = base("duo|r_new0.jpg|07090f|7f8ea8", u, c); cut(im, "rblue", u, 1330, 900, 0); at(im, u, .1, "TO BE FAIR", 520, 420, 104, KT.CREAM, name="tb"); cred(im, "PA"); return im
def s_last(u, c):
    im = base(OTR, u, c, -1); cut(im, "rclap", u, 560, 900, 0, side=-1); at(im, u, c.w("last") - .1, "LAST UNITED GOAL", 1370, 290, 78, KT.CREAM, name="lg"); at(im, u, c.w("everton") - .1, "v EVERTON", 1370, 430, 96, YEL, name="ve"); at(im, u, c.w("december") - .1, "DECEMBER 2024", 1370, 570, 78, KT.CREAM, name="dd"); cred(im, "ESPN"); return im
def s_amo(u, c):
    im = base("duo|29.bin|0a0d12|8a97a8", u, c); cut(im, "amorim", u, 1370, 920, max(0, c.w("ruben") - .35)); at(im, u, .1, "TWO WEEKS LATER", 470, 290, 66, KT.CREAM, name="tw"); at(im, u, c.w("leaves") - .1, "LEFT OUT", 470, 430, 116, RED, name="lo"); at(im, u, c.w("derby") - .1, "OF THE DERBY", 470, 570, 76, KT.CREAM, name="md"); cred(im, "ESPN"); return im
def s_gone(u, c):
    """He walks out of the picture."""
    im = base("rays|15171c|4a4f5a", u, c); cut(im, "rclap", u, 960, 900, -1, side=1, grey=1, go=c.w("again") - .5); at(im, u, c.w("never") - .1, "NEVER PLAYS FOR AMORIM AGAIN", 960, 270, 78, RED, name="nv"); return im
def s_vil(u, c):
    im = base("stripes|670e36|95bfe5|2.5", u, c); cut(im, "rvilla", u, 1330, 900, 0); at(im, u, c.w("villa") - .1, "ASTON VILLA", 480, 400, 96, KT.CREAM, name="av"); at(im, u, c.w("villa") + .25, "ON LOAN", 480, 530, 66, YEL, name="ol"); cred(im, "ESPN"); return im
def s_bar(u, c):
    im = base("stripes|a50044|004d98|5", u, c, -1); cut(im, "rbarca2", u, 560, 920, 0, side=-1); at(im, u, 0.05, "BARCELONA", 1370, 260, 100, KT.CREAM, name="bc"); at(im, u, c.w("fourteen") - .1, "14 GOALS", 1370, 410, 100, YEL, name="g14"); at(im, u, c.w("league") - .1, "LEAGUE WINNERS", 1370, 560, 80, YEL, name="lw"); cred(im, "ESPN"); return im
def s_no(u, c):
    im = base("stripes|a50044|004d98|5", u, c, 1, (1.1, 1.0)); cut(im, "rbarca", u, 1420, 940, 0); at(im, u, c.w("twenty-six") - .1, "£26 MILLION?", 520, 330, 104, KT.CREAM, name="m26"); at(im, u, c.w("no") - .1, "NO", 520, 560, 210, RED, name="no"); cred(im, "Steve Welsh/PA"); return im
def s_hip(u, c):
    im = base("duo|p2.jpg|0a0d14|5f7ea8", u, c, -1); cut(im, "rblue", u, 600, 900, 0, side=-1); at(im, u, .08, "BACK AT UNITED", 1380, 330, 84, KT.CREAM, name="bu"); at(im, u, c.w("hip") - .1, "HIP INJURY", 1380, 480, 96, RED, name="hp"); at(im, u, c.w("two") - .1, "2 MONTHS OUT", 1380, 620, 84, YEL, name="tm"); cred(im, "PA"); return im
def s_board(u, c):
    """Pochettino at the tactics board: the 9 slides from the left to the middle."""
    im = base("board", u, c, 0, (1.0, 1.0)); t = c.w("starts") - .1; k = sstep(t, t + .8, u); d = ImageDraw.Draw(im); a, b = np.array([700., 330.]), np.array([1130., 600.]); p = a + (b - a) * k
    if k > .02:
        for i in range(0, 20, 2):
            q0, q1 = a + (p - a) * i / 20, a + (p - a) * (i + 1) / 20; d.line([tuple(q0), tuple(q1)], fill=YEL, width=9)
    for x, y in ((880, 480), (880, 740), (700, 870)): d.ellipse([x - 34, y - 34, x + 34, y + 34], fill=(206, 26, 40), outline=WHITE, width=5)
    d.ellipse([p[0] - 58, p[1] - 58, p[0] + 58, p[1] + 58], fill=YEL, outline=(14, 17, 22), width=7); d.text((p[0], p[1]), "9", font=AN(76), fill=(14, 17, 22), anchor="mm"); cut(im, "poch3_t", u, 1530, 880, 0); at(im, u, c.w("front") - .1, "RASHFORD UP FRONT", 420, 700, 66, YEL, name="ru"); at(im, u, c.w("arsenal") - .1, "ARSENAL AWAY", 420, 810, 54, KT.CREAM, name="aa"); return im
def s_mint(u, c):
    im = base("paper", u, c, -1); cut(im, "rgoal", u, 480, 760, .1, side=-1, grey=1); cut(im, "mou", u, 1400, 900, 0); at(im, u, c.w("never") - .1, "NEVER BEEN SURE", 770, 250, 72, (196, 26, 40), WHITE, name="ns"); cred(im, "ESPN, " + JK); return im
def s_miss(u, c):
    im = photo("r_ars0.jpg", u, c.D, .5, .4, 1.0, 1.1, "Getty Images"); at(im, u, c.w("misses") - .1 if u > 0 else 0, "MISSES A BIG CHANCE", 960, 600, 88, RED, name="mb"); at(im, u, c.w("three-two") - .1, "ARSENAL 3-2 UNITED", 960, 760, 84, KT.CREAM, name="s32"); return im
def s_goes(u, c):
    im = base(SKYR, u, c, 1, (1.0, 1.16)); cut(im, "keaneA", u, 960, int(790 + 145 * min(1, u / c.D) ** 1.4), 0); at(im, u, c.w("roy") - .1, "ROY KEANE", 330, 300, 84, KT.CREAM, name="rk"); at(im, u, c.w("absolutely") - .1, "GOES FOR HIM", 1580, 300, 80, RED, name="gf"); cred(im, "Mike Egerton/PA"); return im
def _duel(im, u, c, on, t0=-1):
    """Keane one side, Richards the other; whoever is talking is lit."""
    if _real():
        a = base(SKYR, u, c, 1); b = base("rays|06121c|2f86b0", u, c, -1); m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon([(0, 0), (1010, 0), (910, H), (0, H)], fill=255); im.paste(b, (0, 0)); im.paste(a, (0, 0), m); L_ = Image.new("RGBA", (W, H), (0, 0, 0, 0)); 
        man(im, "keaneA", u, 440, (880 if on == "" else 690 if on == "k" else 600), t0, side=-1, grey=0 if on in ("k", "") else 2); man(im, "richards", u, 1490, (860 if on == "" else 700 if on == "r" else 610), t0 if t0 < 0 else t0 + .1, side=1, grey=0 if on in ("r", "") else 2); ImageDraw.Draw(im).line([(1010, 0), (910, H)], fill=WHITE, width=10); im.alpha_composite(Image.new("RGBA", (W, 130), (8, 10, 16, 150)), (0, 0))
def s_duel(u, c):
    im = Image.new("RGBA", (W, H)); _duel(im, u, c, "", 0); at(im, u, c.w("micah") - .1, "MICAH RICHARDS", 1440, 250, 64, KT.CREAM, name="mr"); at(im, u, .3, "ROY KEANE", 420, 250, 64, KT.CREAM, name="rk2"); at(im, u, c.w("worse") - .15, "MAKES IT WORSE", 985, 420, 54, RED, name="mw"); cred(im, "PA"); return im
def _line(key, on):
    def f(u, c):
        im = Image.new("RGBA", (W, H)); _duel(im, u, c, on); T = NOW()
        for k, x, y, wd in (("qK3", 80, 165, 860), ("qR", 1060, 165, 800), ("qK4", 80, 165, 860)):
            if k == key: quote(im, T, LN(k), x, y, wd, 92 if k != "qK4" else 140, bold={"big", "wages", "good", "was"}, hot=YEL)
        fine(im, x=90, y=1036); _real() and wave(im, T, _B.RUN, 90 if on == "k" else 1070, 985); return im
    f.__name__ = "s_" + key; return f
s_q3, s_qr, s_q4 = _line("qK3", "k"), _line("qR", "r"), _line("qK4", "k")
def s_out(u, c):
    im = base("duo|rf7.jpg|10141c|9fb0c8", u, c); at(im, u, .05, "FOREST AT HOME", 960, 230, 76, KT.CREAM, name="fh"); cut(im, "neville", u, 440, 800, max(0, c.w("neville") - .3), side=-1); at(im, u, c.w("says") - .1, "“GET HIM OUT”", 1330, 480, 116, RED, name="gh"); return im
def s_only(u, c):
    im = base(OTR, u, c, -1); cut(im, "rgoal", u, 1390, 900, c.w("rashford's") - .2); at(im, u, 0.02, "SESKO INJURED", 480, 330, 76, RED, name="si"); at(im, u, c.w("cunha's") - .1, "CUNHA INJURED", 480, 460, 76, RED, name="ci"); at(im, u, c.w("up") - .1, "RASHFORD UP FRONT", 520, 610, 78, YEL, name="uf"); cred(im, JK); return im
def s_listen(u, c):
    im = photo("rf1w.jpg", u, c.D, .5, .3, 1.0, 1.12, JK); return im
def s_onew(u, c):
    im = base(OTR, u, c, -1); cut(im, "keaneA", u, 420, 800, 0, side=-1, grey=2); cut(im, "keaneB", u, 1430, 830, max(.1, c.w("week") - .3)); at(im, u, .1, "20 DECEMBER", 440, 260, 58, KT.CREAM, name="d20"); at(im, u, c.w("week") - .1, "27 DECEMBER", 1430, 200, 58, YEL, name="d27"); cred(im, "PA, ESPN"); return im
def s_still(u, c):
    im = base(OTR, u, c, 1, (1.05, 1.15)); cut(im, "keaneB", u, 1430, int(900 + 150 * min(1, u / c.D)), -1); at(im, u, c.w("roy") - .1, "STILL ROY KEANE", 520, 430, 92, KT.CREAM, name="sr"); cred(im, "ESPN"); return im
def s_bay(u, c):
    im = base("lozenge|dfe8f4|2f7fd0", u, c); cut(im, "poch3_t", u, 1400, 900, max(0, c.w("pochettino") - .3)); at(im, u, .1, "BAYERN MUNICH", 480, 300, 92, RED, name="bm"); at(im, u, c.w("january") - .1, "IN JANUARY?", 480, 430, 70, KT.CREAM, name="ij"); at(im, u, c.w("not") - .1, "“NOT ON THE TABLE”", 500, 620, 84, YEL, name="nt"); return im
def s_come(u, c):
    im = base(SKYB, u, c, -1); cut(im, "neville", u, 470, 880, 0, side=-1); at(im, u, .1, "BEFORE: “GET HIM OUT”", 1330, 380, 72, RED, name="k1"); at(im, u, c.w("now") - .1, "AND NOW?", 1330, 530, 110, YEL, name="k2"); cred(im, "Sky Sports"); return im
def s_even(u, c):
    im = base("rays|140a30|7a35d8", u, c); cut(im, "rio", u, 1440, 880, 0); at(im, u, c.w("rio") - .1, "RIO FERDINAND", 480, 400, 86, KT.CREAM, name="rf"); at(im, u, c.w("not") - .1, "NOT EVEN A QUESTION", 520, 540, 72, YEL, name="ne"); cred(im, "GOAL"); return im
def s_who2(u, c):
    im = base("rays|101318|6a7486", u, c); cut(im, "neville", u, 330, 760, 0, side=-1, grey=1); cut(im, "keaneB", u, 1600, 760, .06, side=1, grey=1); cut(im, "rgoal", u, 960, 900, .12); at(im, u, c.w("wrong") - .1, "WRONG?", 330, 250, 84, RED, name="w1"); at(im, u, c.w("four") - .1, "4 GOOD GAMES?", 1560, 250, 78, YEL, name="w2"); return im
def s_foll(u, c):
    im = photo("t_rash.jpg", u, c.D, .55, .02, 1.0, 1.08, TON); at(im, u, c.w("comments") - .1, "TELL US IN THE COMMENTS", 960, 640, 76, KT.CREAM, name="cm"); at(im, u, c.w("follow") - .1, "FOLLOW KNOWITBALL", 960, 770, 92, GREEN, name="fk"); return im

# ---- the goals, on the full-time kit's builder (_shared/fulltime/scenes_ft.py): foot, zone and corner straight from the match report
_ft = open(_D + "/../../_shared/fulltime/scenes_ft.py").read(); _cutp = lambda a, b: _ft[_ft.index(a):_ft.index(b)]
exec(compile(_cutp("TEXTS = set()", "def P(i, *L") + _cutp("ZONE = dict(", "def brk(").replace("if goal: q[", "if goal and side < 2: q[").replace("goal = u > tk + T;", "goal = u > tk + T; b = fly(np.array([-.5, .6, gz]), np.array([-4.5, .11, 6.0]), min(1, (u - tk - T) / .9)) if side == 2 and goal else b; tr = None if side == 2 and goal else tr;").replace("if abs(gz) > 1 else 1.2)", "if abs(gz) > 1 else .55)"), "goal kit", "exec"))
ZONE.update(CORNERBOX=(-18.2, -18.6), LBOX=(-13.0, -8.2)); CORNER.update(NPOST=(.45, -3.5))
F.KITS.update(rash1=F.KITS["rash"], rash0=F.KITS["u0"], rash2=F.KITS["u2"], forw0=F.KITS["forw"], forw1=F.KITS["forw"], forw2=F.KITS["forw"])
s_early2 = nm(G(OT, "rash1", "kgreen", ("MAN UNITED", 0, "FOREST", 0), 2, "low", "L LBOX C", ("SAVED", ("saves", .0), 1560, 330, 96, RED), minute="21 MINUTES", foe="forw"), "early2")
s_low2 = nm(G(OT, "rash1", "kgreen", ("MAN UNITED", 1, "FOREST", 0), 0, ("hits", .1), "R CORNERBOX NPOST", ("OFF THE POST", ("near", .0), 1500, 330, 72, KT.CREAM), minute="51 MINUTES", foe="forw", view="behind"), "low2")
_re("s_mbeumo", "s_smash", ('c.w("rashford") - .2', 'c.w("finds") - .2'), ("s_mbeumo", "s_smash"), ("G = (.7, .5, 2.7)", "G = (.6, 2.1, -2.9)"), ("J = A.shotup(min(max(.3, a), A.TC + .5), E[0] - s[0], E[2] - s[2])", "J = _strike(min(max(.3, a), A.TC + .5), True, E[0], E[2], 6)"), ("A.keeper(u, t2 + .1, -1.8)", "A.keeper(u, t2 + .16, -1.5)"), ("((-27, 3.4, -6), (-10, .7, 3.0), 1330), ((-24, 2.6, -7), (-8, .8, 1.0), 1480)", "((-25, 3.0, -5.5), (-10, .8, 3.0), 1400), ((-20.5, 2.2, 2.6), (-6, 1.1, -1.2), 1500)"))
_re("s_b67", "s_assist", ('c.w("finds") - .05', 'c.w("inside") + .35'), ('c.w("miss") + .05', 'c.w("bruno") + .35'), ("E = np.array([-19.0, .11, 2.5]); P1 = np.array([-22.5, .11, -8.5]); P0 = P1 + np.array([-4.5, 0, -.8])", "E = np.array([-14.5, .11, -8.0]); P1 = np.array([-12.6, .11, -.8]); P0 = P1 + np.array([-9.5, 0, 2.6])"), ('J = A.shotup(min(max(.3, a), A.TC + .6), E[0] - s[0], E[2] - s[2])', 'J = _strike(min(max(.3, a), A.TC + .6), False, E[0], E[2], -30)'), ("(.7, .9, 3.0), .75, .5, -.7)", "(.6, .5, 2.9), .75, .4, .8)"), ("((-41, 4.2, -3.6), (-20, .8, -3.4), 1500), ((-32, 2.8, -2.4), (-14, 1.0, .4), 1500)", "((-31, 3.6, -5.5), (-13, .8, -1.6), 1400), ((-25.5, 2.7, -10.6), (-7, 1.0, -1.6), 1500)"), ("idle(-13.5, -1.5, 180, u)", "idle(-8.0, -3.2, 180, u)"), ("idle(-14.5, 4.6, 190, u, 2)", "idle(-7.4, 2.2, 190, u, 2)"))
def _lit(fn):
    def f(u, c):
        im = fn(u, c)
        if not _real(): return im
        a = np.asarray(im.convert("RGB"), np.float32) / 255; return Image.fromarray((255 * (1 - (1 - a) ** 1.32)).clip(0, 255).astype(np.uint8)).convert("RGBA")
    f.__name__ = fn.__name__; return f
s_early2, s_low2, s_smash, s_assist, s_short, s_move, s_inbehind = map(_lit, (s_early2, s_low2, s_smash, s_assist, s_short, s_move, s_inbehind))
# ---- version 3 (Harry, 31 Dec: "the rashy one was missing 3d animations like the tactics and goals more so"). Every one from ESPN's match reports 401879207 (Palace), 401879204 (Arsenal), 704407 (Everton, 1 Dec 2024).
K("palace", (242, 242, 246), (242, 242, 246), (242, 242, 246), (30, 60, 170)); F.KITS.update(arash=_aw(MD, "9", "RASHFORD"), arash1=_aw(MD, "9", "RASHFORD"), arash0=F.KITS["a0"], arash2=F.KITS["a2"], sund0=F.KITS["sund"], sund1=F.KITS["sund"], sund2=F.KITS["sund"])
s_h1 = nm(G(OT, "rash1", "kgreen", ("MAN UNITED", 1, "FOREST", 0), 0, .42, "R CORNERBOX NPOST", ("SUNDAY", .1, 1560, 330, 84, YEL), foe="forw", view="behind"), "h1")
s_h2 = nm(G(OT, "rash1", "kgreen", ("MAN UNITED", 0, "SUNDERLAND", 0), 0, "scores", "L BOX TL", ("WEDNESDAY", .1, 1560, 330, 84, YEL), ("+ ASSIST", "one", 1560, 450, 72, KT.CREAM), foe="sund"), "h2")
s_ev = nm(G(OT, "rash1", "kgreen", ("MAN UNITED", 2, "EVERTON", 0), 0, ("goal", .15), "R RIGHT BR", ("LAST UNITED GOAL", "last", 1480, 330, 66, KT.CREAM), ("1 DECEMBER 2024", "december", 1480, 440, 62, YEL), minute="46 MINUTES", foe="everton"), "ev")
def feed(place, n1, n2, t1n, t2n, gk, foe, bug, side, P1, E, end, w1, dt, how, eyes, minute, *L, head=False, T=.42):
    """One man makes it, the other finishes it: n1 plays it from P1 at w1, n2 meets it at E dt later (left foot, right foot or his head), it goes in at end."""
    P1, E, end = (np.array(x, float) for x in (P1, E, end))
    def f(u, c):
        t1 = max(.45, _t(c, w1)); t2 = t1 + dt; y1 = -math.degrees(math.atan2(E[2] - P1[2], E[0] - P1[0])); y2 = -math.degrees(math.atan2(end[2] - E[2], end[0] - E[0])) * .8; a, b_ = A.TC + (u - t1), A.TC + (u - t2)
        J1 = _strike(_go(max(.2, a), P1[0]), False, P1[0], P1[2], y1)
        if head:
            q = min(1, max(0, (u - t1) / dt)); hop = .42 * math.sin(math.pi * min(1, max(0, (u - t2 + .28) / .56))); x = E[0] - .32 - 3.2 * (1 - q); J2 = A.pose_at(A.run_p(u, 1.5, .8), x, E[2] - .05, 0) if u < t2 - .28 else A.pose_at(A.ps(A.STAND, pitch=10 + 22 * min(1, max(0, (u - t2 + .1) / .2)), nod=10, aLf=40, aLab=50, aRf=40, aRab=50, Lk=30, Rk=45), E[0] - .32, E[2] - .05, 0); J2 = {k: v + np.array([0, hop, 0]) for k, v in J2.items()}
        else: J2 = _strike(_go(max(.2, b_), E[0]), how == "L", E[0], E[2], y2)
        if u < t1: d = 5. * (t1 - u) * .55; yr = math.radians(y1); b, tr = P1 - d * np.array([math.cos(yr), 0, -math.sin(yr)]), None
        elif u < t2: b, tr = fly(P1, E, (u - t1) / dt, 1.6 if head else .05), None
        else: (b, _), tr = ball_kick(b_, A.TC, E, end, T, .05, 0)
        goal = u > t2 + T; C = cm(u, t2 + T + .3, *eyes, cy=570); im = pic(place, C, [(J1, n1, "p"), (J2, n2, "s"), (idle(E[0] - .6, E[2] + 1.9, 180, u), foe + "0", "d0"), (idle((P1[0] + E[0]) / 2 + 1.6, (P1[2] + E[2]) / 2 + 1.2, 190, u, 2), foe + "1", "d1"), (A.run(max(.1, min(u, t2 + .5)), P1[0] - 9, P1[2] + 3.2, 0, v=5.0), foe + "2", "d2")], balls=[(b, (0, 0, -20 * u))], trail=tr, t=u, cheer=sstep(t2 + T, t2 + T + .5, u), far=[(A.keeper(u, t2 + .08, -.9 if end[2] < 0 else .9), gk)])
        if u < t2: tag(im, C, "p", t1n)
        if u > t1 - .1: tag(im, C, "s", t2n)
        q = list(bug); q[1 + 2 * side] += int(goal); score(im, u + 1, *q, x=SAFE[0] + 20, y=190, big=1.6); at(im, u + 1, .1, minute, SAFE[0] + 60 + 14 * len(minute), 330, 54, YEL, name="mn"); labels(im, u, c, L); illus16(im); return im
    return f
s_pal3 = nm(feed("paris", "rash", "mbeu", "RASHFORD", "MBEUMO", "kgreen", "palace", ("PALACE", 2, "MAN UNITED", 0), 1, (-7.5, .11, -11.0), (-3.2, .11, -.6), (.5, .45, -2.8), ("sets", .3), .62, "R", (((-19, 3.0, -15.5), (-6, .8, -4.5), 1300), ((-15.5, 2.3, -12.0), (-3, .9, -2.6), 1400)), "81 MINUTES", ("OFF THE BENCH", .1, 1560, 330, 62, KT.CREAM)), "pal3")
s_ars3 = nm(feed("red", "arash", "abr", "RASHFORD", "BRUNO", "kgreen", "arsenal", ("ARSENAL", 3, "MAN UNITED", 1), 1, (-8.0, .11, -17.5), (-3.4, 2.05, .5), (.5, 1.1, .5), ("rashford", -.35), 1.0, "H", (((-20, 3.0, -28), (-5.5, 1.0, -18.5), 1050), ((-15, 2.6, -13), (-3, 1.3, -1.6), 1380)), "52 MINUTES", head=True, T=.3), "ars3")
s_miss3 = nm(G("red", "arash1", "kgreen", ("ARSENAL", 3, "MAN UNITED", 2), 2, ("misses", .2), "R BOX C", ("SAVED", ("misses", 1.0), 1560, 330, 96, RED), ("IT ENDS 3-2", ("three-two", -.1), 1560, 460, 66, KT.CREAM), minute="69 MINUTES", foe="arsenal"), "miss3")
def _shape(names, foe, place, p, u, k, C, away):
    """United's front men and the back four they face."""
    nm_ = dict(rw="a2", br="abr", dm1="a1", dm2="a2") if away else dict(rw="mbeu", br="br", dm1="u1", dm2="u2"); S = dict(rw=(-25, 19), br=(-30, 4), dm1=(-41, -7), dm2=(-41, 8)); men = [(idle(x, z, 0, u, i), nm_[n], n) for i, (n, (x, z)) in enumerate(S.items())] + [(idle(x, z, 180, u, i + 5), foe + str(i % 3), "f%d" % i) for i, (x, z) in enumerate([(-17.5, -17), (-15.5, -5), (-15.5, 5), (-17.5, 17)])]
    J = A.pose_at(A.run_p(u, 1.4, .85), p[0], p[1], 55) if .02 < k < .98 else idle(p[0], p[1], 0, u); return pic(place, C, men + [(J, "arash" if away else "rash", "r")], t=u, ap=0.0, under=rings([tuple(p)], r=1.7))
def s_front3(u, c):
    """Pochettino's gamble: off the left wing, up front, between Arsenal's centre-backs."""
    t = c.w("starts") - .1; k = sstep(t, t + 1.3, u); a, b = np.array([-29., -15.]), np.array([-19.0, 0.]); p = a + (b - a) * k; C = cm(u, c.D, ((-53, 13.5, -15), (-23, 0, -5), 1240), ((-46, 10.5, -11), (-20, 0, -2.5), 1330), cy=560); im = _shape(None, "arsenal", "red", p, u, k, C, True)
    if k > .02: ln(im, C, curve(a, p, .12), YEL, 9)
    tag(im, C, "r", "RASHFORD"); at(im, u, .15, "HIS USUAL SPOT: THE LEFT", 1480, 250, 54, KT.CREAM, name="us") if k < .5 else None; at(im, u, c.w("front") - .1, "RASHFORD UP FRONT", 1480, 250, 70, YEL, name="ru"); at(im, u, c.w("arsenal") - .1, "ARSENAL AWAY", 1480, 360, 54, KT.CREAM, name="aa"); illus16(im); return im
def s_between(u, c):
    """Right up against the centre-backs: low, just behind him."""
    p = np.array([-17.2, .3]); C = cm(u, c.D, ((-29, 3.6, -7.5), (-15, 1.0, .4), 1250), ((-25, 2.6, -4.5), (-14, 1.1, .3), 1330), cy=560); men = [(idle(p[0], p[1], 0, u), "rash", "r"), (idle(-15.4, -2.0, 178, u, 1), "sund0", "x"), (idle(-15.4, 2.7, 184, u, 2), "sund2", "y"), (idle(-17, -14, 180, u, 3), "sund1", "z"), (idle(-26, 9, 0, u, 4), "br", "b")]
    im = pic(OT, C, men, t=u, far=[(A.keeper(u, 99, 1), "kgreen")], under=rings([tuple(p)], r=1.5)); tag(im, C, "r", "RASHFORD"); t = c.w("against") - .1
    if u > t: k = sstep(t, t + .5, u); ln(im, C, [(-15.4, -2.0), (-15.4, -2.0 + 4.7 * k)], RED, 8, head=False)
    at(im, u, t, "UP AGAINST THE CENTRE-BACKS", 1400, 250, 58, YEL, name="ua"); illus16(im); return im
def s_space(u, c):
    """They have dropped off with Rashford; Bruno gets it in the gap and turns."""
    t = c.w("space") - .55; B0, B1 = np.array([-27.5, 6.5]), np.array([-22.0, 2.5]); k = sstep(.0, t + .5, u); p = B0 + (B1 - B0) * k; C = cm(u, c.D, ((-37, 3.4, -3.5), (-18, .8, 1.5), 1230), ((-32.5, 2.6, -2.0), (-15, 1.0, .8), 1330), cy=560); q = min(1, max(0, (u - .1) / max(.4, t + .4))); b = fly((-38, .11, -9), (B1[0] + .4, .11, B1[1] - .1), q)
    J = A.pose_at(A.run_p(u, 1.5, .85), p[0], p[1], 30 - 30 * k) if k < .98 else idle(p[0], p[1], 0, u); im = pic(OT, C, [(J, "br", "b"), (A.run(min(u, 1.6), -14.5, -3.5, 0, v=4.5), "rash", "r"), (A.run(min(u, 1.6), -12.8, -5.4, 0, v=4.2), "sund0", "x"), (A.run(min(u, 1.6), -12.6, 1.2, 0, v=3.6), "sund2", "y")], balls=[(b, (0, 0, -20 * u))], t=u, far=[(A.keeper(u, 99, 1), "kgreen")], under=rings([(-20.5, 1.5)], (80, 220, 130), 4.2) if u > t else None)
    tag(im, C, "b", "BRUNO"); tag(im, C, "r", "RASHFORD"); at(im, u, t, "SPACE", 1560, 280, 96, GREEN, name="spc"); illus16(im); return im
def s_four3(u, c):
    """The same chance four times: one goes in."""
    t = c.w("one") - .1; E = np.array([-12.0, .11, .8]); J = _strike(min(max(.3, A.TC + (u - .75) * .6), A.TC + .5), True, E[0], E[2], 12); C = cm(u, c.D, ((-24.5, 3.6, 5.5), (-5, 1.5, -.4), 1180), ((-22.0, 3.0, 4.6), (-4, 1.6, -.4), 1250), cy=600); im = pic(OT, C, [(J, "rash", "r"), (idle(-7.5, 4.6, 180, u), "sund0", "x"), (idle(-7.8, -4.8, 170, u, 2), "sund2", "y")], t=u, far=[(A.keeper(u, 1.0, .3), "kgreen")]); d = ImageDraw.Draw(im)
    for i, (e, col, w0) in enumerate((((-.6, .9, .5), (150, 156, 168), .8), ((0, 3.6, 1.6), (150, 156, 168), 1.1), ((0, 1.0, 5.4), (150, 156, 168), 1.4), ((.3, 2.1, -2.9), YEL, max(1.7, t)))):
        k = sstep(w0, w0 + .35, u)
        if k <= 0: continue
        P = [C.p(tuple(fly(E, e, q, .25))) for q in np.linspace(0, k, 20)]; P = [(p[0], p[1]) for p in P]; d.line([(x + 3, y + 4) for x, y in P], fill=(14, 17, 22), width=13, joint="curve"); d.line(P, fill=col, width=11 if col == YEL else 8, joint="curve"); x, y = P[-1]; r = 17 if col == YEL else 13; d.ellipse([x - r, y - r, x + r, y + r], fill=col, outline=(14, 17, 22), width=3)
    at(im, u, .05, "A CHANCE LIKE THAT", 430, 250, 60, KT.CREAM, name="ch"); at(im, u, c.w("four") - .1, "1 IN 4 GOES IN", 1500, 250, 84, YEL, name="f4"); src(im, "ESPN, 0.24 expected goals"); illus16(im); return im
s_h1, s_h2, s_ev, s_pal3, s_ars3, s_miss3 = map(_lit, (s_h1, s_h2, s_ev, s_pal3, s_ars3, s_miss3)); s_front3, s_between, s_space, s_four3 = map(_lit, (s_front3, s_between, s_space, s_four3))
SHOTS = [("qN1", s_n1, None, 0, 0), ("H1", s_onrash, None, 0, 0), ("H1", s_harsher, "and", -.05, .3), ("qK1", s_k1, None, 0, 0), ("H2", s_h1, None, 0, .3), ("H2", s_h2, "three", -.1, .3), ("H2", s_wrong, "so", -.1, .3),
    ("W0", s_fair, None, 0, .3), ("W1", s_ev, None, 0, .3), ("W2", s_amo, None, 0, .3), ("W2", s_gone, "rashford", -.25, 0), ("W4", s_vil, None, 0, .3), ("W4", s_bar, "then", -.05, .3), ("W4", s_no, "and", 0, .3), ("W5", s_hip, None, 0, .3),
    ("R1", s_pal, None, 0, 0), ("R1", s_pal3, "united", -.1, .3), ("M1", s_front3, None, 0, .3), ("M2", s_mint, None, 0, .3), ("qM", s_mq, None, 0, 0), ("R2", s_ars3, None, 0, .3), ("R2", s_miss3, "but", -.1, .3), ("K1", s_goes, None, 0, .3), ("qK2", s_k2, None, 0, 0), ("K2", s_duel, None, 0, .3), ("qK3", s_q3, None, 0, 0), ("qR", s_qr, None, 0, 0), ("qK4", s_q4, None, 0, 0),
    ("F0", s_out, None, 0, 0), ("F0", s_only, "sesko's", -.15, .3), ("F1", s_early2, None, 0, .3), ("F2", s_short, None, 0, .3), ("F3", s_low2, None, 0, 0), ("F4", s_done, None, 0, .3), ("F5", s_listen, None, 0, .3), ("qN2", s_n2, None, 0, .3), ("K3", s_onew, None, 0, .3), ("qK5", s_k5, None, 0, 0), ("K4", s_still, None, 0, 0), ("qK6", s_k6, None, 0, 0),
    ("S1", s_tonight2, None, 0, 0), ("S2", s_smash, None, 0, .3), ("S3", s_four3, None, 0, .3), ("S4", s_assist, None, 0, .3), ("S5", s_count, None, 0, .3),
    ("Y1", s_move, None, 0, 0), ("Y1", s_between, "right", -.15, 0), ("Y2", s_inbehind, None, 0, .3), ("Y2", s_space, "and", -.1, 0), ("Y3", s_bay, None, 0, .3), ("V0", s_come, None, 0, .3), ("qN3", s_n3, None, 0, 0), ("V1", s_even, None, 0, .3), ("qF", s_f1, None, 0, 0), ("N10", s_isback, None, 0, .3), ("L42", s_who2, None, 0, .3), ("L42", s_foll, "tell", -.1, .3)]
def build_list():
    out = [dict(start=0.0 if i == 0 else S5.B.S(k) - .12 if wd is None else S5.B.wt(k, wd) + off, fn=fn, name=fn.__name__[2:], key=k, whip=wh) for i, (k, fn, wd, off, wh) in enumerate(SHOTS)]
    out.sort(key=lambda s: s["start"]); return out

def _fl(fn):
    def f(u, c): im = fn(u, c); return Q.floor(im) if _real() else im
    f.__name__ = fn.__name__; return f
_src = open(_D + "/scenes87b.py").read(); _new = {n for n in re.findall(r"^def (s_\w+)", _src, re.M) if n not in ("s_sun", "s_wed", "s_miss", "s_listen", "s_foll")}
SHOTS = [(k, _fl(fn) if fn.__name__ in _new else fn, w, o, h) for k, fn, w, o, h in SHOTS]

# 31 Dec, checked against ESPN's match report (Harry: "double check on the goals/3d recreations"): the 21' chance was from the LEFT SIDE OF THE BOX, saved in the middle; the goal was from OUTSIDE the box.
E_ = np.array([-18.2, .11, -18.6])
