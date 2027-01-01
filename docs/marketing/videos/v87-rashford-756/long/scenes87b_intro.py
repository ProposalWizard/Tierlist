"""The four pictures of the new opening, on the film's own helpers (scenes87b.py)."""
import os
_D = os.path.dirname(os.path.abspath(__file__)); exec(open(_D + "/scenes87b.py").read().replace("__file__", repr(_D + "/scenes87b.py")))
import look2 as L2
def s_i1(u, c):
    im = L2.ground2("rays|c8102e|3a0410", u, c.D); L2.man(im, "poch_t", u, 1290, 900, 0, side=1); at(im, u, c.w("fixing") - .1, "FIXING", 430, 340, 100, KT.CREAM, name="fi"); at(im, u, c.w("manchester") - .1, "MAN UNITED'S", 430, 480, 84, KT.CREAM, name="mu"); at(im, u, c.w("attack") - .1, "ATTACK", 430, 630, 150, YEL, name="at"); L2.cred(im, "Carl Recine/Getty Images"); return L2.floor(im)
def s_i2(u, c): im = photo("rf2.jpg", u, c.D, .5, .2, 1.0, 1.14, JK); at(im, u, c.w("marcus") - .1, "THE BIG CHANGE", 430, 700, 76, YEL, name="bc"); return L2.floor(im)
def s_i3(u, c):
    a, b = c.w("put") - .35, c.w("front") + .1; k = sstep(a, b, u); L_, M_ = np.array([-50.0, -25.0]), np.array([-40.0, 0.0]); p = L_ + (M_ - L_) * k; men, pos = team(0, u, home=True); men = [m for m in men if m[2] not in ("st", "lw")]; J = A.pose_at(A.run_p(u, 1.3, .8), p[0], p[1], 60) if .02 < k < .98 else idle(p[0], p[1], 0, u)
    C = cm(u, c.D, *TC_, cy=470, z=1.2); im = pic(OT, C, men + [(J, "rash", "r")], t=u, ap=0.0, under=rings([tuple(p)], r=1.6)); tag(im, C, "r", "RASHFORD")
    if k > .02: ln(im, C, [tuple(L_), tuple(p)], YEL, 8)
    at(im, u, c.w("left") - .1, "BEFORE: LEFT WING", 350, 790, 56, KT.CREAM, name="bl"); at(im, u, c.w("front") - .25, "NOW: UP FRONT", 1570, 790, 66, YEL, name="nm"); illus16(im); return L2.floor(im)
def s_i4(u, c): im = photo("rf4.jpg", u, c.D, .5, .1, 1.0, 1.08, "Darren Staples/AFP"); at(im, u, c.w("people") - .1, "WHAT THEY SAID", 330, 790, 70, KT.CREAM, name="wt"); return L2.floor(im)
SHOTS = [("O1", s_i1, None, 0, 0), ("O1", s_i2, "and", -.1, .3), ("O1", s_i3, "he's", -.1, .3), ("O2", s_i4, None, 0, .3)]
