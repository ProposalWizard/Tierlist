"""v50 Dele: the moving scenes (3D men, top-down tactics boards, animated stats) for render.py.
Reuses the Cunha long video's 3D kit (v31-cunha-slip/long: core_long, men3d, fig3d_snap, poses_snap). No new 3D system.
Every scene is f(t, u, dur): t = seconds into the voice, u = seconds into the shot, dur = shot length. Returns a 1920x1080 RGB.
Key times come from the voice through AT(phrase) (render.py sets it). Content stays above the captions (y < 900).
All 3D is marked ILLUSTRATION; our men wear KNOWITBALL / FOLLOW + number, no badges or sponsors."""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, '../../v31-cunha-slip/long')))
sys.path.insert(0, HERE)
import core_long as C
from core_long import (W, H, SAFE, WHITE, DARK, GREEN, RED, YEL, INK, PX, cam16, scene3d, label, stamp, illus, source, arrow,
                       dotted, drawn_line, zoom, dark_bg, sstep, eout, pop, reg)
import men3d
from men3d import skeleton7, mix7, run_pose, keeper_at, draw_men7
from fig3d_snap import pose, ease
from poses_snap import C_PLANT, C_STRIKE, K_SET, M_FOLD, RUN1, RUN2
import visuals as V

AT = None            # render.py sets this: AT(phrase) -> seconds into the voice
NAVY = (19, 34, 74); GOLD = (206, 166, 66)

# ------------------------------------------------------------------ kits (plain: no badges, no sponsors)
KIT = {
    'dele': dict(look='dele', shirt=(246, 246, 248), shorts=NAVY, socks=(246, 246, 248), skin=(178, 126, 94), hair=(34, 24, 18), boots=(30, 30, 34)),
    'mate': dict(look='mate', shirt=(246, 246, 248), shorts=NAVY, socks=(246, 246, 248), skin=(226, 184, 152), hair=(120, 86, 52), boots=(30, 30, 34)),
    'red': dict(shirt=(196, 38, 50), shorts=(196, 38, 50), socks=(196, 38, 50), skin=(150, 104, 80), hair=(22, 16, 14), boots=(24, 24, 28)),
    'blue': dict(shirt=(36, 78, 176), shorts=(36, 78, 176), socks=(236, 236, 240), skin=(214, 170, 140), hair=(60, 40, 26), boots=(24, 24, 28)),
    'keeper': dict(C.KITS['keeper']),
    'bell': dict(look='bell', shirt=(250, 250, 252), shorts=(250, 250, 252), socks=(250, 250, 252), skin=(196, 146, 112), hair=(30, 22, 18), boots=GOLD),
}
men3d.SHIRT_TXT.update({'dele': (NAVY, '20'), 'mate': (NAVY, '23'), 'bell': (GOLD, '5')})

def ped(J, kit, name): return (J, KIT[kit], name)
def yaw_to(a, b): return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))   # facing (cos, sin) in (x, z)
def lerp(a, b, k): return (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
def bez(a, m, b, k): return (lerp(lerp(a, m, k), lerp(m, b, k), k))
def lin(x, x0, x1, y0, y1):
    if x <= x0: return y0
    if x >= x1: return y1
    return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
GV = np.array([0, -9.81, 0])
def para(p0, p1, T, s):
    """Ballistic flight from p0 to p1 in T seconds, position at s."""
    p0, p1 = np.array(p0, float), np.array(p1, float); v = (p1 - p0 - 0.5 * GV * T * T) / T; s = min(max(s, 0), T)
    return p0 + v * s + 0.5 * GV * s * s
def with_arms(p, ab=80, f=10):
    q = dict(p); q.update(aLab=ab, aRab=ab, aLf=f, aRf=f, aLe=-10, aRe=-10); return q
def tag(im, t, x=SAFE[0], y=150, col=NAVY):
    d = ImageDraw.Draw(im); f = PX(34); tw = d.textlength(t, font=f)
    d.rounded_rectangle([x, y, x + tw + 56, y + 62], radius=12, fill=(8, 12, 18)); d.rectangle([x, y, x + 12, y + 62], fill=col)
    d.text((x + 34, y + 10), t, font=f, fill=WHITE)
def rgb(im): return im.convert('RGB')

# ------------------------------------------------------------------ poses for this video
READY = pose(pitch=10, Lf=12, Lk=24, Rf=12, Rk=24, Lab=6, Rab=6, aLf=15, aLab=25, aLe=-30, aRf=15, aRab=25, aRe=-30)
FLICK_PREP = pose(pitch=6, Lf=10, Lk=20, Rf=-30, Rk=70, aLf=10, aLab=45, aLe=-20, aRf=10, aRab=45, aRe=-20)
FLICK = pose(pitch=-14, Lf=6, Lk=18, Rf=70, Rk=8, aLab=70, aLe=-10, aRab=70, aRe=-10)
DEF_JUMP = pose(pitch=-8, Lf=22, Lk=55, Rf=22, Rk=55, aLf=30, aLab=50, aLe=-30, aRf=30, aRab=50, aRe=-30)
VPREP = pose(pitch=-2, roll=-8, Lf=14, Lk=20, Rf=-40, Rk=90, aLf=10, aLab=60, aLe=-20, aRf=20, aRab=40, aRe=-30)
VOLLEY = pose(pitch=-16, roll=-14, Lf=8, Lk=14, Rf=78, Rk=6, aLf=-10, aLab=75, aLe=-10, aRf=-20, aRab=55, aRe=-20)
VFOLLOW = pose(pitch=-20, roll=-12, Lf=4, Lk=10, Rf=100, Rk=12, aLf=-10, aLab=80, aLe=-10, aRf=-20, aRab=60, aRe=-20, air=0.06)
JUMP_UP = pose(pitch=-10, Lf=24, Lk=70, Rf=6, Rk=36, aLf=40, aLab=40, aLe=-30, aRf=40, aRab=40, aRe=-30)
JUMP_NOD = pose(pitch=20, Lf=18, Lk=60, Rf=4, Rk=30, aLf=30, aLab=50, aLe=-30, aRf=30, aRab=50, aRe=-30)
STAND = pose(pitch=2, Lf=2, Lab=6, Rf=2, Rab=6, aLf=4, aLab=10, aLe=-8, aRf=4, aRab=10, aRe=-8)
ARMS_WIDE = pose(pitch=-4, Lf=2, Lab=9, Rf=2, Rab=9, aLf=0, aLab=82, aLe=-4, aRf=0, aRab=82, aRe=-4)

def run_at(s, f=1.55, arms=None):
    p = run_pose(s, f)
    if arms: p = with_arms(p, arms)
    return p

# ================================================================== 1. THE PALACE VOLLEY
# World: goal line x = 0, goal centre z = 0. Dele starts 25 yards out (x = -23.4) with his back to goal.
S_FLICK, S_VOL = 3.1, 4.66
D0 = (-23.4, -2.0); DF0 = (-22.1, -2.3); PASSER = (-37.0, -6.6)
_VT = skeleton7(VOLLEY, (0, 0), 0)['toeR']
CONTACT = np.array([-19.9, _VT[1], -2.6]); R_VOL = (CONTACT[0] - _VT[0], CONTACT[2] - _VT[2])
TOP = np.array([0.25, 2.12, -3.15])           # a top corner (generic, the far one from our main camera)
_FT = None
def flick_point():
    global _FT
    if _FT is None:
        J = skeleton7(mix7(FLICK_PREP, FLICK, 0.4), D0, 180); _FT = np.array([J['toeR'][0], 0.11, J['toeR'][2]])
    return _FT
def dele_palace(s):
    if s < 2.6: p = mix7(READY, READY, 0); p['pitch'] += 2 * math.sin(s * 3); return skeleton7(p, D0, 180)
    if s < S_FLICK: return skeleton7(mix7(READY, FLICK_PREP, ease((s - 2.6) / 0.5)), D0, 180)
    if s < S_FLICK + 0.25: return skeleton7(mix7(FLICK_PREP, FLICK, ease((s - S_FLICK + 0.1) / 0.3)), D0, 180)
    if s < 4.4:                                       # spins round the defender
        k = ease((s - S_FLICK - 0.25) / (4.4 - S_FLICK - 0.25)); root = bez(D0, (-22.5, -0.4), R_VOL, k)
        p = mix7(FLICK, run_at(s), min(1, (s - S_FLICK - 0.25) / 0.25))
        return skeleton7(p, root, 180 - 180 * ease((s - S_FLICK - 0.15) / 0.9))
    if s < 4.52: return skeleton7(mix7(run_at(4.4), VPREP, ease((s - 4.4) / 0.12)), R_VOL, 0)
    if s < S_VOL: return skeleton7(mix7(VPREP, VOLLEY, ease((s - 4.52) / (S_VOL - 4.52))), R_VOL, 0)
    if s < S_VOL + 0.25: return skeleton7(mix7(VOLLEY, VFOLLOW, ease((s - S_VOL) / 0.25)), R_VOL, 0)
    # lands and runs off to celebrate, arms out
    u = s - S_VOL - 0.25; hd = lin(u, 0, 0.8, 0, 55); sp = 4.5 * min(1, u / 0.5)
    dist = sum(4.5 * min(1, x / 0.5) * 0.02 for x in np.arange(0, u, 0.02))
    a = math.radians(hd * 0.6); root = (R_VOL[0] + dist * math.cos(a) + 0.4, R_VOL[1] + dist * math.sin(a))
    p = mix7(VFOLLOW, run_at(s, arms=78 if u > 0.6 else None), min(1, u / 0.3))
    return skeleton7(p, root, hd)
def defender_palace(s):
    if s < S_FLICK + 0.05: return skeleton7(READY, DF0, 180)
    if s < S_FLICK + 0.65:
        k = (s - S_FLICK - 0.05) / 0.6; p = mix7(READY, DEF_JUMP, math.sin(math.pi * k)); p['air'] = 0.32 * math.sin(math.pi * k)
        return skeleton7(p, DF0, 180)
    k = ease((s - S_FLICK - 0.65) / 1.0); root = lerp(DF0, (-21.8, -4.1), k)
    return skeleton7(mix7(READY, run_at(s, 1.2), min(1, k * 2)), root, 180 + 150 * k)
def passer_palace(s):
    y = yaw_to(PASSER, D0)
    if s < 0.75: return skeleton7(READY, PASSER, y)
    if s < 1.0: return skeleton7(mix7(READY, C_PLANT, ease((s - 0.75) / 0.25)), PASSER, y)
    if s < 1.2: return skeleton7(mix7(C_PLANT, C_STRIKE, ease((s - 1.0) / 0.2)), PASSER, y)
    return skeleton7(mix7(C_STRIKE, READY, ease((s - 1.2) / 0.5)), PASSER, y)
def ball_palace(s):
    J = passer_palace(1.1); start = np.array([J['toeR'][0] + 0.15, 0.11, J['toeR'][2]]); fp = flick_point()
    if s < 1.1: return start
    if s < S_FLICK: k = (s - 1.1) / (S_FLICK - 1.1); return start + (fp - start) * (1 - (1 - k) ** 1.5)
    if s < S_VOL: return para(fp, CONTACT, S_VOL - S_FLICK, s - S_FLICK)
    fly = 0.6
    if s < S_VOL + fly:
        k = (s - S_VOL) / fly; mid = (CONTACT + TOP) / 2 + np.array([0, 0.9, 0.4])
        return (1 - k) ** 2 * CONTACT + 2 * (1 - k) * k * mid + k * k * TOP
    v = s - S_VOL - fly; return TOP + np.array([min(1.1, v * 3.2), -min(TOP[1] - 0.11, v * 5 + 4 * v * v), 0])
def palace_world(s):
    men = [ped(passer_palace(s), 'mate', 'mate'), ped(defender_palace(s), 'red', 'red'), ped(dele_palace(s), 'dele', 'dele'),
           ped(keeper_at(s, TOP[2], S_VOL + 0.32), 'keeper', 'keeper'),
           ped(skeleton7(mix7(READY, run_at(s, 1.0), 0.5), (-12.0 + 0.6 * s, -6.5), 180), 'red', 'red2')]
    b = ball_palace(s); tr = [ball_palace(s - i * 0.03) for i in range(12, -1, -1)] if S_VOL < s < S_VOL + 1.0 else None
    if S_FLICK < s < S_VOL: tr = [ball_palace(max(S_FLICK, s - i * 0.04)) for i in range(10, -1, -1)]
    return men, (b, tr)
def warp_palace(t):
    """Voice time -> move time: 1:1 up to the flick (on "flicks"), a little slower while the ball is up, the volley on "volleys"."""
    tf, tv = AT('flicks') + 0.3, AT('volleys') + 0.02
    if t < tf: return S_FLICK - (tf - t)
    if t < tv: return S_FLICK + (t - tf) * (S_VOL - S_FLICK) / (tv - tf)
    return S_VOL + (t - tv)

def palace_main(t, u, dur):
    s = warp_palace(t); men, b = palace_world(s)
    k = sstep(0, 1, (s - 1.0) / 5.0)
    eye = [-32.0 + 4.0 * k, 3.4, 5.0 - 0.6 * k]; look = [-13.5 + 2.5 * k, 1.0, -2.4]
    cam = cam16(eye, look, foc=1300 + 120 * k, cy=520)
    im = scene3d(cam, men, [b]); d = ImageDraw.Draw(im)
    if u < 3.2: tag(im, 'PALACE 1-3 SPURS · SELHURST PARK · 23 JAN 2016')
    if 0.3 < s < S_FLICK + 0.1:
        h = cam.p(dele_palace(s)['head']); label(im, 'DELE · 19', h[0], h[1] - 70, size=34, bg=NAVY, name='dele')
    if S_FLICK < s < S_VOL + 0.3: stamp(im, 'FLICK', s - S_FLICK, 470, 300, size=50, bg=YEL, fg=INK, rot=-3, name='flick')
    if s > S_VOL - 0.02:
        stamp(im, 'VOLLEY', s - S_VOL, 470, 300, size=58, bg=GREEN, fg=INK, rot=3, name='vol')
        a, g = cam.p(CONTACT), cam.p([0, 0.05, CONTACT[2]]); k2 = sstep(0.2, 0.9, s - S_VOL)
        if k2 > 0:
            c0 = cam.p([CONTACT[0], 0.05, CONTACT[2]]); e = lerp(c0[:2], g[:2], k2); dotted(d, c0[:2], e, col=WHITE, w=6)
            if k2 >= 1: label(im, '25 YARDS', (c0[0] + g[0]) / 2, (c0[1] + g[1]) / 2 + 44, size=38, bg=DARK, name='25y')
    if s > S_VOL + 0.62: stamp(im, 'GOAL', s - S_VOL - 0.62, 1500, 300, size=64, bg=RED, rot=-4, name='goal')
    illus(im); return rgb(im)

def palace_replay(t, u, dur):
    """The same move again, slower, from behind the goal (through the net), with Garth Crooks's line."""
    s = 2.7 + u * 0.58; men, b = palace_world(s)
    J = dele_palace(min(s, S_VOL)); bx = b[0][0]
    k = sstep(S_VOL + 0.05, S_VOL + 0.6, s); cx = J['pelvis'][0] + 1.0 + (min(bx, -1.5) - J['pelvis'][0] - 1.0) * k
    cx = cx + (-3.0 - cx) * sstep(S_VOL + 0.6, S_VOL + 1.0, s)
    cam = cam16([cx - 0.5, 1.5, 8.6 + 3.0 * k], [cx, 1.3, -2.4], foc=1500, cy=500)
    im = scene3d(cam, men, [b]); d = ImageDraw.Draw(im)
    tag(im, 'REPLAY', col=YEL)
    if t > AT('Garth Crooks') - 0.1:
        a = eout((t - AT('Garth Crooks') + 0.1) / 0.35)
        lines = ['"I doubt whether I will see a goal scored with such individual flair,',
                 "and by a 19-year-old, as Dele Alli's goal at Selhurst Park\""]
        f = PX(36); y0 = 712 + (1 - a) * 60; wmax = max(d.textlength(l, font=f) for l in lines)
        x0 = (W - wmax) / 2
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
        od.rounded_rectangle([x0 - 34, y0 - 24, x0 + wmax + 34, y0 + 160], radius=18, fill=(8, 12, 18, int(225 * a)))
        im.alpha_composite(ov); d = ImageDraw.Draw(im)
        for i, l in enumerate(lines): d.text((x0, y0 + i * 52), l, font=f, fill=WHITE if i == 0 else YEL)
        d.text((x0, y0 + 112), 'GARTH CROOKS · BBC SPORT', font=PX(24), fill=(190, 198, 210))
    illus(im); return rgb(im)

# ================================================================== top-down board (used by 2, 3, 7)
class Board:
    """A top-down half pitch, attacking to the right. P(dep, lat): dep = metres out from the goal line, lat = across
    (+ = the attacker's right, lower on screen)."""
    def __init__(s, gx=1660, cy=520, S=19, x0=200, top=150, bot=892):
        s.gx, s.cy, s.S, s.x0, s.top, s.bot = gx, cy, S, x0, top, bot; s._bg = None
    def P(s, dep, lat): return (s.gx - dep * s.S, s.cy + lat * s.S)
    def bg(s):
        if s._bg is None:
            im = C.blank().convert('RGBA'); d = ImageDraw.Draw(im); n = int((s.gx + 60 - s.x0) / 70) + 1
            for i in range(n): d.rectangle([s.gx + 60 - (i + 1) * 70, s.top, s.gx + 60 - i * 70, s.bot], fill=(44, 132, 62) if i % 2 else (50, 144, 68))
            Lc = (236, 244, 236); P = s.P; lat = (s.bot - s.cy) / s.S
            d.line([P(0, -lat), P(0, lat)], fill=Lc, width=5)
            for hw, dp in ((20.16, 16.5), (9.16, 5.5)): d.line([P(0, -hw), P(dp, -hw), P(dp, hw), P(0, hw)], fill=Lc, width=5)
            sp = P(11, 0); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=Lc)
            r = 9.15 * s.S; d.arc([sp[0] - r, sp[1] - r, sp[0] + r, sp[1] + r], 127, 233, fill=Lc, width=5)
            hl = (s.gx - s.x0) / s.S
            if hl > 52.5: c = P(52.5, 0); d.line([P(52.5, -lat), P(52.5, lat)], fill=Lc, width=5); d.arc([c[0] - r, c[1] - r, c[0] + r, c[1] + r], -90, 90, fill=Lc, width=5)
            g0, g1 = P(0, -3.66), P(-1.6, 3.66); d.rectangle([g0[0], g0[1], g1[0], g1[1]], outline=WHITE, width=7)
            box = (int(s.x0), int(s.top), int(s.gx + 60), int(s.bot)); out = C.blank().convert('RGBA'); out.paste(im.crop(box), box[:2])
            ImageDraw.Draw(out).rectangle(box, outline=DARK, width=6); s._bg = out
        return s._bg.copy()
    def man(s, im, dep, lat, col, num, name=None, numcol=NAVY, below=True, r=27):
        d = ImageDraw.Draw(im); x, y = s.P(dep, lat)
        d.ellipse([x - r, y - r, x + r, y + r], fill=col, outline=DARK, width=5)
        if num: d.text((x, y + 1), num, font=PX(24), fill=numcol, anchor='mm')
        if name:
            f = PX(30); dy = r + 26 if below else -(r + 26)
            d.text((x, y + dy), name, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK, anchor='mm')
    def ball(s, im, dep, lat, r=11):
        d = ImageDraw.Draw(im); x, y = s.P(dep, lat); d.ellipse([x - r, y - r, x + r, y + r], fill=WHITE, outline=DARK, width=4)
    def curve(s, im, a, m, b, k, col=WHITE, w=9, head=True, dash=False):
        d = ImageDraw.Draw(im); pts = [s.P(*bez(a, m, b, q)) for q in np.linspace(0, 1, 40)]
        if k <= 0: return
        if dash:
            n = max(2, int(40 * k)); sub = pts[:n]
            for i in range(0, len(sub) - 1, 2): d.line([sub[i], sub[i + 1]], fill=DARK, width=w + 6); d.line([sub[i], sub[i + 1]], fill=col, width=w)
        else: drawn_line(d, pts, k, col=col, w=w)
        if head and k >= 0.999: arrow(d, pts[-4], pts[-1], col=col, w=w, head=30)

SPURS_W = (246, 246, 248); OPP_B = (36, 78, 176); OPP_G = (120, 132, 150)

# ================================================================== 2. CHELSEA: two headers from Eriksen crosses
B2 = Board(gx=1700, cy=440, S=30, x0=200, top=150, bot=892)
def chelsea_board(t, u, dur):
    im = B2.bg(); t1 = AT('Lane, two headers') + 0.1; t2 = AT('both from Eriksen') - 0.1
    def move(t0):
        """One cross: k1 = the cross, k2 = Dele's late run, k3 = the header into the net."""
        return sstep(0, 1, (t - t0 - 0.35) / 0.9), sstep(0, 1, (t - t0) / 1.2), sstep(0, 1, (t - t0 - 1.25) / 0.35)
    first = t < t2 - 0.05
    if first: e, mc, dl, hd = (24, 13.5), (13, 13), [(27, -3), (15, -6), (7.0, -1.5)], (0.2, -2.4)
    else: e, mc, dl, hd = (15, 14), (8, 11), [(24, 2), (16, 3), (6.5, 2.0)], (0.2, 2.6)
    k1, k2, k3 = move(t1 if first else t2)
    defs = [(7.8, 1.6), (6.0, -5.0), (8.5, 6.0), (13, -8)] if first else [(7.0, 5.4), (6.0, -1.6), (10, 8.5), (13, -6)]
    for i, (dp, lt) in enumerate(defs): B2.man(im, dp, lt, OPP_B, '', below=False)
    B2.man(im, 1.0, 0.0 if k3 < 0.3 else hd[1] * 0.35, (40, 200, 120), '')
    B2.man(im, 12, 6.5 if first else -9.5, SPURS_W, '10', 'Kane', below=False)
    B2.curve(im, dl[0], dl[1], dl[2], k2, col=YEL, dash=True, head=False)
    dp_ = bez(dl[0], dl[1], dl[2], k2)
    B2.curve(im, e, mc, dl[2], k1, col=WHITE)
    B2.man(im, e[0], e[1], SPURS_W, '23', 'Eriksen', below=False)
    B2.man(im, dp_[0], dp_[1], SPURS_W, '20', 'Dele', below=first)
    if k1 <= 0: B2.ball(im, e[0] - 0.8, e[1] - 0.8)
    elif k3 <= 0: q = bez(e, mc, dl[2], k1); B2.ball(im, *q)
    else:
        B2.curve(im, dl[2], lerp(dl[2], hd, 0.5), hd, k3, col=GREEN, w=7); q = lerp(dl[2], hd, k3); B2.ball(im, *q)
    if k3 > 0.95: stamp(im, 'HEADER', (t - (t1 if first else t2) - 1.55), *B2.P(12, -7 if first else 7.5), size=46, bg=GREEN, fg=INK, rot=-3, name='hdr')
    label(im, 'SPURS 2-0 CHELSEA', 520, 230, size=54, name='title'); label(im, 'White Hart Lane · 4 Jan 2017', 520, 292, size=30, fg=(220, 226, 236), name='sub')
    n = (1 if (first and k3 > 0.9) else 0) + (0 if first else 1) + (1 if (not first and k3 > 0.9) else 0)
    label(im, f'HEADERS: {n}', 520, 380, size=44, bg=DARK, name='count')
    if not first: label(im, 'BOTH FROM ERIKSEN CROSSES', 520, 460, size=34, bg=YEL, fg=INK, name='both')
    illus(im); source(im, 'positions are an illustration', x=SAFE[0], y=846); return rgb(im)

# 3D header (Chelsea), shot on "Chelsea had won thirteen..."
H_T = 1.8                                       # contact
def dele_header(s):
    a0, a1 = (-14.5, -2.4), (-7.4, -0.9)
    if s < 1.45: k = s / 1.45; root = lerp(a0, a1, k * 0.95); return skeleton7(run_at(s, 1.6), root, yaw_to(a0, a1))
    if s < 2.2:
        k = (s - 1.45) / 0.75; p = mix7(JUMP_UP, JUMP_NOD, ease((s - 1.65) / 0.25)) if s > 1.65 else mix7(run_at(1.45, 1.6), JUMP_UP, ease(k * 3))
        p['air'] = 0.5 * math.sin(math.pi * k); return skeleton7(p, lerp(a0, a1, 0.95 + 0.05 * k), yaw_to(a0, a1) - 20 * ease(k))
    u = s - 2.2; uc = min(u, 2.4); root = (a1[0] - 0.8 * uc, a1[1] + 1.3 * uc)
    return skeleton7(mix7(JUMP_NOD, run_at(s, 1.2, arms=80 if u > 0.5 else None) if u < 2.4 else ARMS_WIDE, min(1, u / 0.3)), root, 128)
def head_point():
    J = dele_header(H_T); return J['head'] + np.array([0.12, 0.05, 0])
HGOAL = np.array([0.3, 0.45, -2.7])
def ball_header(s):
    hp = head_point(); st = np.array([-21.0, 0.11, 17.0])
    if s < 0.55: return st
    if s < H_T: return para(st, hp, H_T - 0.55, s - 0.55)
    if s < H_T + 0.42: k = (s - H_T) / 0.42; return hp + (HGOAL - hp) * k + np.array([0, -0.3 * math.sin(math.pi * k), 0])
    v = s - H_T - 0.42; return HGOAL + np.array([min(1.1, v * 3), -min(HGOAL[1] - 0.11, v * 3), 0])
def chelsea_3d(t, u, dur):
    s = u - 0.1; hs = max(0.0, s)
    men = [ped(skeleton7(mix7(READY, DEF_JUMP, sstep(1.5, 1.9, hs)) if hs < 2.2 else READY, (-6.6, 0.4), 160), 'blue', 'b1'),
           ped(skeleton7(mix7(READY, run_at(hs, 1.2), 0.6), (-8.4 + 0.5 * min(hs, 2), -2.9), 20), 'blue', 'b2'),
           ped(dele_header(hs), 'dele', 'dele'), ped(keeper_at(hs, HGOAL[2], H_T + 0.12), 'keeper', 'keeper')]
    b = ball_header(hs); tr = [ball_header(max(0, hs - i * 0.03)) for i in range(10, -1, -1)] if hs > 0.6 else None
    k = sstep(0, 1, u / dur)
    cam = cam16([-15.5 + 2.5 * k, 3.0, 8.5 - 1.0 * k], [-4.5, 1.1, -1.0], foc=1250 + 250 * k, cy=520)
    im = scene3d(cam, men, [(b, tr)])
    tag(im, 'CHELSEA · 13 LEAGUE WINS IN A ROW', col=OPP_B)
    if hs > H_T + 0.4: stamp(im, 'HEADER', hs - H_T - 0.4, 1480, 300, size=56, bg=GREEN, fg=INK, rot=-3, name='hdr3d')
    tf = AT('finished that run') - 0.05
    if t > tf: stamp(im, 'RUN OVER', t - tf, 470, 320, size=62, bg=RED, rot=4, name='over')
    illus(im); return rgb(im)

# ================================================================== 3. HOW HE PLAYED: the late run (analysis, no match claimed)
B3 = Board(gx=1760, cy=480, S=26, x0=520, top=140, bot=880)
def late_run(t, u, dur):
    im = B3.bg(); d = ImageDraw.Draw(im)
    kK = sstep(0.25, 1.3, u); kD = sstep(0.8, 2.3, u); kX = sstep(1.9, 2.5, u)
    kane = lerp((17, 1.5), (22, 8), kK); cb = lerp((11, 2.5), (17, 7.0), kK)
    for dp, lt in ((11, -3.5), (10, -10), (10, 11), (24, -1.5), (25, 4)): B3.man(im, dp, lt, OPP_G, '', below=False)
    B3.man(im, cb[0], cb[1], OPP_G, '', 'centre-back', below=False)
    B3.man(im, 1.0, 0.0, (40, 200, 120), '', below=True)
    B3.curve(im, (17, 1.5), (19.5, 4.5), (22, 8), kK, col=WHITE)
    B3.curve(im, (11, 2.5), (13, 5.5), (17, 7.0), kK, col=(200, 206, 220), head=False, dash=True)
    B3.curve(im, (29, -4), (17, -4.5), (8, 0.8), kD, col=YEL, dash=True, head=False)
    dl = bez((29, -4), (17, -4.5), (8, 0.8), kD)
    B3.man(im, 16, 12.5, SPURS_W, '23', 'Eriksen', below=False); B3.man(im, 27, -11, SPURS_W, '', below=False)
    B3.curve(im, (16, 13), (9, 9), (8.3, 1.6), kX, col=WHITE, w=7)
    B3.man(im, kane[0], kane[1], SPURS_W, '10', 'Kane', below=True)
    B3.man(im, dl[0], dl[1], SPURS_W, '20', 'Dele', below=False, r=31)
    if kD > 0.95:
        x, y = B3.P(8, 0.8); d.ellipse([x - 70, y - 70, x + 70, y + 70], outline=YEL, width=6)
    label(im, 'HOW HE SCORED SO MANY', 1110, 196, size=50, bg=YEL, fg=INK, name='how')
    if u > 1.2: label(im, 'Kane drags the centre-back', 1110, 268, size=34, bg=DARK, name='l1')
    if u > 2.3: label(im, 'Dele arrives late', 1110, 328, size=34, bg=GREEN, fg=INK, name='l2')
    # Harry's facecam goes in the corner here (placeholder)
    d.rounded_rectangle([60, 560, 470, 880], radius=18, fill=(34, 36, 42), outline=GREEN, width=4)
    d.text((265, 690), 'FACECAM', font=PX(46), fill=GREEN, anchor='mm'); d.text((265, 750), '"Eight in six, from midfield"', font=PX(20), fill=WHITE, anchor='mm')
    illus(im); return rgb(im)

# ================================================================== 4. THE CELEBRATION
def cel_man(u):
    p = mix7(ARMS_WIDE, STAND, ease((u - 0.2) / 0.5)); p['pitch'] += 1.5 * math.sin(u * 2.2)
    return skeleton7(p, (-20.0, 0.0), 180)
def celebration(t, u, dur):
    J = cel_man(u); kh = ease((u - 0.45) / 0.45)            # the hand comes up to the face
    up = np.array([0, 1, 0]); right = J['shoR'] - J['shoL']; right = right / np.linalg.norm(right)
    fw = np.cross(up, right); fw = fw / np.linalg.norm(fw)
    eye = J['head'] + fw * 0.13 + right * 0.045 + up * 0.01
    hand_rest = J['handR']; elb_rest = J['elbR']
    J['elbR'] = elb_rest + (J['shoR'] + right * 0.16 - up * 0.12 + fw * 0.2 - elb_rest) * kh
    J['handR'] = hand_rest + (eye + right * 0.06 - hand_rest) * kh
    k = sstep(0, 1, u / dur) ** 0.8
    hd = J['head']; foc = 1250 + 1100 * k
    cam = cam16([hd[0] - 4.2, hd[1] + 0.05, hd[2] + 0.4], [hd[0], hd[1] - 0.8 + 0.65 * k, hd[2]], foc=foc, cy=500)
    im = scene3d(cam, [ped(J, 'dele', 'dele')], [])
    if kh > 0.6:                                   # the hand: the circle of finger and thumb round one eye, the other fingers spread
        d = ImageDraw.Draw(im); e = cam.p(eye); r = cam.foc * 0.13 / e[2]; sk = KIT['dele']['skin']; lw = max(4, int(r * 0.16))
        el = cam.p(J['elbR']); palm = (e[0] + (el[0] - e[0]) * 0.18, e[1] + r * 0.45)
        for col, wd in ((DARK, lw + 8), (sk, lw + 2)):
            d.line([el[:2], palm], fill=col, width=int(r * 0.34) + (8 if col == DARK else 0))
        pr = r * 0.3; d.ellipse([palm[0] - pr - 4, palm[1] - pr - 4, palm[0] + pr + 4, palm[1] + pr + 4], fill=DARK)
        d.ellipse([palm[0] - pr, palm[1] - pr, palm[0] + pr, palm[1] + pr], fill=sk)
        for ang in (60, 90, 120):                    # three fingers spread down the cheek
            a = math.radians(ang); q = (palm[0] + math.cos(a) * r * 0.75, palm[1] + math.sin(a) * r * 0.62)
            d.line([palm, q], fill=DARK, width=lw + 6); d.line([palm, q], fill=sk, width=lw)
        rr = r * 0.38
        d.ellipse([e[0] - rr - 4, e[1] - rr - 4, e[0] + rr + 4, e[1] + rr + 4], outline=DARK, width=lw + 6)
        d.ellipse([e[0] - rr, e[1] - rr, e[0] + rr, e[1] + rr], outline=sk, width=lw)
    if t > AT('imitating') - 0.1: stamp(im, 'HALF THE PLAYGROUND', t - AT('imitating') + 0.1, 1440, 640, size=50, bg=YEL, fg=INK, rot=-4, name='pg')
    elif u > 0.9: stamp(im, 'THE CELEBRATION', u - 0.9, 1440, 640, size=50, bg=GREEN, fg=INK, rot=3, name='cel')
    illus(im); return rgb(im)

# ================================================================== 5. DELE vs BELLINGHAM AT 20
def bell_vs(t, u, dur):
    br = 1.2 * math.sin(u * 1.8)
    pd = dict(M_FOLD); pd['pitch'] = pd['pitch'] + br; pb = dict(ARMS_WIDE); pb['pitch'] += br
    JD = skeleton7(pd, (-30.0, -1.65), 180); JB = skeleton7(pb, (-30.0, 1.65), 180)
    k = sstep(0, 1, u / dur)
    cam = cam16([-35.35 + 0.4 * k, 1.0, 0.0], [-30.0, 1.0, 0.0], foc=1300 + 40 * k, cy=605)
    im = scene3d(cam, [ped(JD, 'dele', 'dele'), ped(JB, 'bell', 'bell')], [])
    d = ImageDraw.Draw(im)
    xd, xb = cam.p(JD['head'])[0], cam.p(JB['head'])[0]
    def rising(x, n, tot, t0, col):
        q = sstep(0, 1, (t - t0) / 1.4)
        if q <= 0: return
        y = 290 + 120 * (1 - eout(min(1, (t - t0) / 0.6)))
        label(im, f'{int(round(n * q))}', x, y, size=130, fg=col, name=f'n{n}')
        ImageDraw.Draw(im).text((x, y + 82), f'GOALS IN {tot} GAMES', font=PX(30), fill=WHITE, anchor='mm', stroke_width=4, stroke_fill=DARK)
    rising(xb, 19, 28, AT('nineteen league goals') - 0.1, WHITE)
    rising(xd, 18, 37, AT('eighteen in thirty') - 0.1, YEL)
    label(im, 'DELE · 2016/17', xd, 172, size=38, bg=NAVY, name='dn'); label(im, 'BELLINGHAM · 2023/24', xb, 172, size=38, bg=(70, 60, 30), name='bn')
    tg = AT("I'll give him") - 0.2
    if t > tg: stamp(im, 'SCORED MORE OFTEN', t - tg, xb + 300, 250, size=30, bg=WHITE, fg=INK, rot=4, name='often')
    t3, t1 = AT('three Bundesliga') - 0.1, AT('one season of top') - 0.1
    if t > t3: stamp(im, '3 BUNDESLIGA SEASONS BEFORE', t - t3, xb, 740, size=34, bg=(70, 60, 30), rot=-2, name='b3')
    if t > t1: stamp(im, '1 TOP-FLIGHT SEASON BEFORE', t - t1, xd, 740, size=34, bg=GREEN, fg=INK, rot=2, name='d1')
    label(im, 'AT 20', W / 2, 300, size=60, bg=GREEN, fg=INK, name='at20')
    illus(im); return rgb(im)

# ================================================================== 7. REAL MADRID AT WEMBLEY
B7 = Board(gx=1760, cy=530, S=24, x0=900, top=150, bot=880)
def real_madrid(t, u, dur):
    im = B7.bg(); d = ImageDraw.Draw(im)
    label(im, 'SPURS 3-1 REAL MADRID', 470, 250, size=56, name='rm'); label(im, 'Wembley · 1 Nov 2017', 470, 316, size=30, fg=(220, 226, 236), name='rmsub')
    x0, x1, y = 130, 810, 470; d.rounded_rectangle([x0, y - 12, x1, y + 12], radius=12, fill=(60, 66, 80))
    k = sstep(0, 1, (t - AT('two goals against') + 0.4) / 2.2); d.rounded_rectangle([x0, y - 12, x0 + (x1 - x0) * k, y + 12], radius=12, fill=WHITE)
    for m, tx in (("0'", x0), ("90'", x1)): d.text((tx, y + 40), m, font=PX(26), fill=(200, 206, 220), anchor='mm')
    for i, (mn, dp, lt) in enumerate(((27, 8, -2.5), (56, 11, 3.5))):
        if k * 90 >= mn:
            q = (k * 90 - mn) / 12; px = x0 + (x1 - x0) * mn / 90
            stamp(im, f"DELE {mn}'", q, px, y - 70, size=34, bg=GREEN, fg=INK, name=f'm{mn}')
            bx, by = B7.P(dp, lt); s_ = pop(q)
            if s_ > 0: r = 22 * s_; d.ellipse([bx - r, by - r, bx + r, by + r], fill=WHITE, outline=DARK, width=5)
            if q > 0.3: d.text((bx, by - 46), f"{mn}'", font=PX(34), fill=YEL, anchor='mm', stroke_width=5, stroke_fill=DARK)
            gl, gm = B7.P(0, lt * 0.4), B7.P(dp, lt)
            if q > 0.2: d.line([gm, gl], fill=YEL, width=6)
    ta = AT('against the team') - 0.1
    if t > ta: stamp(im, 'THE CHAMPIONS LEAGUE HOLDERS', t - ta, 470, 640, size=38, bg=YEL, fg=INK, rot=-2, name='holders')
    illus(im); source(im, 'goal spots are an illustration', x=B7.x0 + 10, y=846); return rgb(im)

# ================================================================== 6. ANIMATED STATS (Tifo: paper, tilted white title, outlined bars)
_BG = {}
def stat_bg(title, src, u):
    import fx
    if (title, src) not in _BG:
        im = fx.tifo_bg().convert('RGBA'); d = ImageDraw.Draw(im)
        d.text((W // 2, 880), src, font=PX(24), fill=(170, 178, 190), anchor='ms'); _BG[(title, src)] = im
    im = _BG[(title, src)].copy(); sz = 58
    while ImageDraw.Draw(im).textlength(title, font=PX(sz)) > W - 360: sz -= 2
    stamp(im, title, u + 0.05, W // 2, 205, size=sz, bg=WHITE, fg=INK, rot=-1.5, name='st')
    return im
def tbar(d, box, col, r=14):
    x0, y0, x1, y1 = box
    if x1 - x0 < 4: return
    d.rounded_rectangle((x0 + 8, y0 + 10, x1 + 8, y1 + 10), r, fill=(0, 0, 0))
    d.rounded_rectangle(box, r, fill=col, outline=DARK, width=6)
def big(d, xy, txt, size, col, anchor='mm'):
    d.text(xy, txt, font=PX(size), fill=col, anchor=anchor, stroke_width=max(4, size // 14), stroke_fill=DARK)

def legends(keys):
    """keys() -> (t_dele, t_l, t_g, t_b, t_eq). Dele's bar grows to 40, then the three stack up to the same length."""
    def f(t, u, dur):
        im = stat_bg('PREMIER LEAGUE GOALS + ASSISTS BEFORE 21', 'Source: Opta', u); d = ImageDraw.Draw(im)
        td, tl, tg, tb, te = keys()
        u_ = 26; x0 = 560; q = sstep(0, 1, (t - td) / 1.3); w = 40 * u_ * q
        big(d, (x0 - 30, 420), 'DELE', 56, WHITE, 'rm'); tbar(d, (x0, 345, x0 + w, 495), V.YEL)
        big(d, (x0 + w + 30, 420), str(int(round(40 * q))), 96, WHITE, 'lm')
        xs = x0; big(d, (x0 - 30, 690), 'ALL 3', 56, WHITE, 'rm')
        for (n, nm, c), t0 in zip([(15, 'LAMPARD', (90, 140, 230)), (13, 'GERRARD', (220, 60, 60)), (12, 'BECKHAM', (150, 150, 160))], (tl, tg, tb)):
            g = back(min(1, (t - t0) / 0.45)) if t > t0 else 0
            if g > 0:
                ww = (n * u_ - 8) * g; tbar(d, (xs, 615, xs + max(ww, 10), 765), c)
                if g > 0.6: big(d, (xs + ww / 2, 690), f'{n}', 72, WHITE); big(d, (xs + (n * u_ - 8) / 2, 812), nm, 40, WHITE, 'mt')
            xs += n * u_
        if t > te:
            stamp(im, '= 40', t - te, xs + 130, 690, size=80, bg=V.YEL, fg=INK, rot=-3, name='eq')
            if t > te + 0.4: d.line((x0 + 40 * u_, 330, x0 + 40 * u_, 780), fill=V.YEL, width=6)
        return im.convert('RGB')
    return f
def back(x):
    x = min(1, max(0, x)) - 1; return 1 + x * x * (2.9 * x + 1.9)

def season(t, u, dur):
    im = stat_bg('DELE ALLI · PREMIER LEAGUE 2016/17 · AGE 20', 'Source: Premier League, Wikipedia', u); d = ImageDraw.Draw(im)
    for i, (n, l, ph, rot) in enumerate([(37, 'GAMES', 'thirty-seven league', -3), (18, 'GOALS', 'scored eighteen', 2), (7, 'ASSISTS', 'set up seven', -2)]):
        t0 = AT(ph) - 0.1; q = sstep(0, 1, (t - t0) / 0.8); cx = 420 + i * 540
        if q <= 0: big(d, (cx, 470), '?', 220, (60, 66, 82)); continue
        stamp(im, str(int(round(n * q))), (t - t0), cx, 470, size=200, bg=V.YEL if l == 'GOALS' else WHITE, fg=INK, rot=rot, name='n' + l)
        d = ImageDraw.Draw(im); big(d, (cx, 640), l, 54, WHITE)
    tm = AT('he was a midfielder') - 0.1
    if t > tm: stamp(im, 'FROM MIDFIELD', t - tm, W // 2, 790, size=60, bg=GREEN, fg=INK, rot=2, name='mid')
    return im.convert('RGB')

_B8 = None
def eight_in_six(t, u, dur):
    global _B8
    import scenes_long as SL
    if _B8 is None: _B8 = SL.real_ball(40)
    im = stat_bg('8 GOALS IN 6 LEAGUE GAMES · DEC 2016 TO JAN 2017', 'Source: Premier League, Wikipedia', u); d = ImageDraw.Draw(im)
    t0 = AT('eight goals in six') - 0.2; beat = 0.26
    balls = [(1.0, (t - (t0 + i * beat)) / 0.22) for i in range(8) if t >= t0 + i * beat]
    SL._net(im, 300, 380, 520, 360, balls, 'GOALS', str(len(balls)), V.YEL, _B8)
    gx, gy = 1190, 400; d = ImageDraw.Draw(im); big(d, (gx + 285, gy - 50), 'LEAGUE GAMES', 40, WHITE)
    for i in range(6):
        q = (t - (t0 + i * 0.3)) / 0.3; x = gx + (i % 3) * 200; y = gy + (i // 3) * 190
        d.rounded_rectangle((x, y, x + 170, y + 160), 18, outline=(90, 98, 116), width=4, fill=(30, 36, 50))
        if q > 0: stamp(im, str(i + 1), q, x + 85, y + 80, size=74, bg=WHITE, fg=INK, rot=(-3, 2, -2, 3, -1, 2)[i], name=f'g{i}')
    tp = AT('Player of the Month') - 0.1
    if t > tp: stamp(im, 'PLAYER OF THE MONTH · JAN 2017', t - tp, W // 2, 830, size=52, bg=GREEN, fg=INK, rot=-2, name='potm')
    return im.convert('RGB')

def games_24(t, u, dur):
    im = stat_bg('CLUB GAMES BEFORE TURNING 24 (ABOUT)', 'Counted from Wikipedia career tables', u); d = ImageDraw.Draw(im)
    uu = 3.4; x0 = 520
    qd = sstep(0, 1, (t - AT('Dele played about') - 0.2) / 1.6); w = 300 * uu * qd
    big(d, (x0 - 30, 420), 'DELE', 56, WHITE, 'rm'); tbar(d, (x0, 345, x0 + w, 495), V.YEL)
    big(d, (x0 + w + 30, 420), f'~{int(round(300 * qd))}', 70, WHITE, 'lm')
    tm = AT('MK Dons') - 0.3
    if t > tm:
        g = sstep(0, 1, (t - tm) / 0.5); tbar(d, (x0, 345, x0 + 88 * uu * g, 495), (255, 160, 40))
        if g > 0.5: big(d, (x0 + 44 * uu, 420), '88', 56, WHITE); stamp(im, 'MK DONS · LEAGUE ONE · AGE 17', t - tm - 0.2, x0 + 150, 300, size=30, bg=(255, 160, 40), fg=INK, rot=-2, name='mk')
        d = ImageDraw.Draw(im)
    qk = sstep(0, 1, (t - AT('Kane played about') - 0.2) / 1.4); ql = sstep(0, 1, (t - AT('with sixty-five') + 0.1) / 0.8)
    big(d, (x0 - 30, 680), 'KANE', 56, WHITE, 'rm')
    if qk > 0: tbar(d, (x0, 605, x0 + max(10, 165 * uu * qk), 755), WHITE)
    if ql > 0:
        tbar(d, (x0 + 165 * uu, 605, x0 + 165 * uu + 65 * uu * ql, 755), (120, 126, 138))
        if ql > 0.6: big(d, (x0 + 197 * uu, 790), '65 ON LOAN', 38, (200, 206, 220), 'mt')
    if qk > 0: big(d, (x0 + 165 * uu * qk + 65 * uu * ql + 30, 680), f'~{int(round(165 * qk + 65 * ql))}', 70, WHITE, 'lm')
    return im.convert('RGB')
