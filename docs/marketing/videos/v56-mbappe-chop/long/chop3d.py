"""v56: the chop as a little simulation, for our own 3D men (v32 long's men3d, Tifo sky). ILLUSTRATION, not real footage.

World (fig3d): x = towards the goal (goal line at x = 0), y = up, z = sideways; a man facing +x has his LEFT at -z.
Every chop is worked out in its own frame: the attacker sprints along +x, at tau = 0 he plants his LEFT foot past the
ball and slices it back behind that leg with the inside of his RIGHT foot, so the ball (and then he) goes off about 60
degrees to his left. The defender runs on his left, matching his speed, reacts late, brakes, tries to turn while still
going forward, and his feet go (stay=True: he gave a yard, is slower, stops and turns in time).
mirror=True flips the whole chop left-right (z -> -z, left and right swapped): the same move from the other wing, the
other way (Ronaldo from the left in Rome; Gvardiol). tau is seconds of match time; tau < 0 is the run-up.

v3 (Harry, Frame.io on v2): the Konsa chop happens where it really did, at the right edge of the penalty area going
into the box ("let's make this look more like the arsenal one ... right side of penalty box"), and each chop can end
in a shot (shot=(tau, target, flight time, curl)). Positions are our reading of the broadcast, not tracking data."""
import math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../v32-raphinha-explainer/long"))
import men3d
from men3d import skeleton7, mix7, run_pose, mirror as mirror_pose
from fig3d_snap import pose
from poses_snap import C_SLIDE, C_DOWN, G_BRAKE, K_SET, M_PLANT, M_STRIKE, M_LAND

# v5 (Frame.io note on v2/v3: "exaggerate the chop", "looks like he moved it left"): the ball now leaves at 78 degrees, almost
# square across behind the standing heel, and he turns 70 degrees after it (v4: 62 / 60). A bigger angle reads as a chop, not a nudge.
CUT = math.radians(-70)              # his new direction (to his left); the ball goes sharper still (CUT_B)
CUT_B = math.radians(-78)
# v4 (Harry on v3, 14 Dec: "his foot never visibly slices the ball back behind his standing leg ... Konsa drops in a stiff,
# fast pose"). The real mechanics, in match seconds (tau), checked against his clips (mb-ref2 0:03-0:05 / 0:15-0:17, mb-ref3):
T_PUSH = -0.294                      # shoulder to shoulder, the right foot pushes the ball a little ahead (a running stride)
T_PLANT = -0.04                      # the LEFT (standing) foot lands PAST the ball and stays pinned to the grass
T_CONTACT = 0.0                      # the RIGHT foot, wrapping behind the standing leg, meets the ball with its inside
T_RELEASE = 0.035                    # ... carries it across behind the standing heel and lets it go at full swing: new direction
T_SKID, T_LAND = 0.50, 0.80          # the defender: his planted foot starts to slide / he hits the grass (then slides)
CHOP_PLANT = pose(pitch=-6, roll=4, Lf=30, Lab=9, Lk=20, Rf=-30, Rab=6, Rk=74, aLf=-22, aLab=42, aLe=-40, aRf=26, aRab=46, aRe=-40)
CHOP_WRAP = pose(pitch=2, roll=7, Lf=18, Lab=10, Lk=36, Rf=-16, Rab=2, Rk=46, aLf=-26, aLab=62, aLe=-30, aRf=16, aRab=56, aRe=-36)
CHOP_SLICE = pose(pitch=6, roll=10, Lf=12, Lab=12, Lk=40, Rf=-26, Rab=-38, Rk=38, aLf=-30, aLab=62, aLe=-30, aRf=18, aRab=56, aRe=-36)
TURN_STEP = pose(pitch=12, roll=-10, Lf=30, Lab=4, Lk=22, Rf=-20, Rab=-8, Rk=56, aLf=40, aLab=24, aLe=-70, aRf=-30, aRab=22, aRe=-70)
# the defender (a sprinter whose plant foot goes): look back, plant the outside foot, it slides, legs go, land, slide
D_PLANT = pose(pitch=-10, roll=-8, Lf=-22, Lk=72, Rf=44, Rab=16, Rk=8, aLf=-10, aLab=70, aLe=-30, aRf=20, aRab=62, aRe=-30, yawT=-30)
D_GO = pose(pitch=-36, roll=-18, Lf=46, Lab=10, Lk=54, Rf=74, Rab=24, Rk=6, aLf=-40, aLab=80, aLe=-20, aRf=10, aRab=86, aRe=-20, yawT=-24, air=0.12)
D_LAND = pose(pitch=-62, roll=-30, Lf=64, Lab=14, Lk=40, Rf=80, Rab=20, Rk=10, aLf=-60, aLab=70, aLe=-20, aRf=-20, aRab=80, aRe=-30, yawT=-16)
D_REST = pose(pitch=-70, roll=-26, Lf=70, Lab=12, Lk=48, Rf=78, Rab=16, Rk=18, aLf=-70, aLab=50, aLe=-30, aRf=-40, aRab=60, aRe=-40, yawT=-10)
D_SPLAY = D_GO                       # (old name)
# the finish after the chop: struck with the LEFT foot in the chop's own frame (he has cut inside onto it)
S_PLANT, S_STRIKE, S_LAND = mirror_pose(M_PLANT), mirror_pose(M_STRIKE), mirror_pose(M_LAND)

def sstep(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)

DT = 1 / 240.0
def _path(speed, heading, t0=-8.0, t1=4.0):
    """Integrate a speed(tau) and heading(tau) into positions, with tau = 0 at (0, 0)."""
    ts = np.arange(t0, t1 + DT, DT); x = np.zeros(len(ts)); z = np.zeros(len(ts))
    for i in range(1, len(ts)):
        v = speed(ts[i]); h = heading(ts[i]); x[i] = x[i - 1] + v * math.cos(h) * DT; z[i] = z[i - 1] + v * math.sin(h) * DT
    i0 = int(round((0 - t0) / DT)); x -= x[i0]; z -= z[i0]
    return ts, x, z

class Chop:
    def __init__(s, x0=-15.5, z0=17.5, mirror=False, stay=False, v=8.0, gap=1.05, lag=0.15, defend_v=None, shot=None, flair=1.0):
        s.x0, s.z0, s.mir, s.stay, s.v, s.shot, s.flair = x0, z0, mirror, stay, v, shot, flair
        def a_speed(t):
            if t < -0.18: return v
            if t < 0.10: return v + (2.4 - v) * sstep(-0.18, 0.10, t)
            if shot and t > shot[0] - 0.25: return 7.2 - 4.0 * sstep(shot[0] - 0.25, shot[0], t)      # settles for the shot
            return 2.4 + (7.2 - 2.4) * sstep(0.12, 0.9, t)
        def a_head(t):
            h = CUT * sstep(0.10, 0.36, t)
            if shot: h = h + (s._shot_head() - CUT) * sstep(shot[0] - 0.35, shot[0] - 0.05, t)
            return h
        s._a_head = a_head
        s.at, s.ax, s.az = _path(a_speed, lambda t: CUT * sstep(0.10, 0.36, t))      # first pass: where he shoots from
        s.at, s.ax, s.az = _path(a_speed, a_head)
        dv = defend_v or v
        if stay:     # a yard off and a little slower: he sees it, stops in time, turns
            def d_speed(t):
                if t < 0.05: return dv
                if t < 0.55: return dv * (1 - sstep(0.05, 0.55, t))
                return 4.5 * sstep(0.6, 1.2, t)
            def d_head(t): return CUT * 0.9 * sstep(0.45, 0.8, t)
        else:        # glued to him: carries on the old way for a stride or two, can't get rid of the speed, feet go, slides
            def d_speed(t):
                if t < 0.30: return dv
                if t < T_LAND: return dv - 3.0 * (t - 0.30)
                v1 = dv - 3.0 * (T_LAND - 0.30); return max(0.0, v1 - 6.5 * (t - T_LAND))     # sliding on the grass
            def d_head(t): return CUT * 0.12 * sstep(0.35, 0.8, t)
        s.dt_, s.dx, s.dz = _path(d_speed, d_head)
        s.doff = np.array([-lag, -gap]) if not stay else np.array([-2.2, -1.6])
        s._bcache = {}
        s._pin = None
        J0 = s._att_raw(T_PLANT); s._pin = (J0["ankL"][[0, 2]] + J0["toeL"][[0, 2]]) / 2          # where the standing foot lands
        s._bp = s._foot_ball(T_PUSH, push=True); s._bc = s._foot_ball(T_CONTACT); s._br = s._foot_ball(T_RELEASE)
        def b_speed(t): return 6.4 * math.exp(-(t - T_RELEASE) * 1.1) + 0.5
        ts = np.arange(T_RELEASE, 4.0 + DT, DT); bx = np.zeros(len(ts)); bz = np.zeros(len(ts))
        for i in range(1, len(ts)):
            sp = b_speed(ts[i]); bx[i] = bx[i - 1] + sp * math.cos(CUT_B) * DT; bz[i] = bz[i - 1] + sp * math.sin(CUT_B) * DT
        s.bt, s.bx, s.bz = ts, bx + s._br[0], bz + s._br[1]
    # ------------------------------------------------------------------ the attacker in the chop's own frame
    def _pose(s, tau):
        if tau < -0.22: p = run_pose(tau, 1.7)
        elif tau < T_PLANT - 0.02: p = mix7(run_pose(-0.22, 1.7), CHOP_PLANT, sstep(-0.22, T_PLANT - 0.02, tau))
        elif tau < T_CONTACT: q = (tau - T_PLANT + 0.02) / (T_CONTACT - T_PLANT + 0.02); p = mix7(CHOP_PLANT, CHOP_WRAP, q * q)       # the swing speeds up into the ball
        elif tau < 0.12: q = (tau - T_CONTACT) / (0.12 - T_CONTACT); p = mix7(CHOP_WRAP, CHOP_SLICE, 1 - (1 - q) ** 2)   # and slows after it
        elif tau < 0.40: p = mix7(CHOP_SLICE, TURN_STEP, sstep(0.12, 0.38, tau))
        else: p = mix7(TURN_STEP, run_pose(tau, 1.6), sstep(0.40, 0.65, tau))
        yaw = math.degrees(CUT) * sstep(0.10, 0.42, tau)
        if s.flair != 1.0:              # v5 "exaggerate Ronaldo's movement": bigger arms through the chop and the turn, a deeper dip
            w = sstep(-0.35, -0.1, tau) * (1 - sstep(0.5, 0.8, tau)); p = dict(p)
            for k_ in ("aLab", "aRab"): p[k_] = p.get(k_, 0.0) * (1 + (s.flair - 1) * w)
            for k_ in ("Lk", "Rk"): p[k_] = p.get(k_, 0.0) * (1 + 0.35 * (s.flair - 1) * w)
            p["roll"] = p.get("roll", 0.0) * (1 + (s.flair - 1) * w)
        if s.shot:
            ts = s.shot[0]
            if tau > ts - 0.2:
                if tau < ts: p = mix7(p, S_PLANT, sstep(ts - 0.2, ts - 0.05, tau))
                elif tau < ts + 0.12: p = mix7(S_PLANT, S_STRIKE, sstep(ts, ts + 0.1, tau))
                else: p = mix7(S_STRIKE, S_LAND, sstep(ts + 0.12, ts + 0.4, tau))
            yaw = yaw + (math.degrees(s._shot_head()) - math.degrees(CUT)) * sstep(ts - 0.35, ts - 0.05, tau)
        return p, yaw
    def _att_raw(s, tau):
        """Joints in the chop frame (x forward, z: his LEFT is -z), the standing foot pinned to the grass through the chop."""
        p, yaw = s._pose(tau); xz = s.att_l(tau); J = skeleton7(p, (xz[0], xz[1]), yaw=yaw)
        if s._pin is not None:
            w = sstep(T_PLANT - 0.08, T_PLANT, tau) * (1 - sstep(0.17, 0.32, tau))
            if w > 0:
                f = (J["ankL"][[0, 2]] + J["toeL"][[0, 2]]) / 2; o = (s._pin - f) * w
                J = {k: v + np.array([o[0], 0, o[1]]) for k, v in J.items()}
        return J
    def _foot_ball(s, tau, push=False):
        """Where the ball sits when this foot touches it: in front of the right toe (the push), or against the INSIDE of the
        right foot (the chop: the inside faces his left, so the ball is on the left of the foot)."""
        J = s._att_raw(tau); a, t = J["ankR"][[0, 2]], J["toeR"][[0, 2]]
        fwd = t - a; fwd = fwd / (np.linalg.norm(fwd) + 1e-9)
        if push: return t + fwd * 0.12
        left = np.array([fwd[1], -fwd[0]])            # his left (the -z side when he faces +x)
        return a * 0.35 + t * 0.65 + left * 0.16
    def _ball_l(s, tau):
        if s.shot and tau > s.shot[0] - 0.3:          # he runs onto it: the ball sits in front of his left foot for the shot
            i = s.att_l(min(tau, s.shot[0])); h = s._shot_head(); k = sstep(s.shot[0] - 0.3, s.shot[0] - 0.05, tau)
            b0 = s._ball_free(tau); b1 = i + np.array([math.cos(h), math.sin(h)]) * 0.55 + np.array([-math.sin(h), math.cos(h)]) * -0.12
            return b0 + (b1 - b0) * k
        return s._ball_free(tau)
    def _ball_free(s, tau):
        if tau < T_PUSH: return s._bp + np.array([(tau - T_PUSH) * (s.v - 1.3), 0.0])            # rolling just ahead; he catches it up
        if tau < T_CONTACT:                                                                         # pushed ahead, slowing; he plants past it
            T = T_CONTACT - T_PUSH; u = (tau - T_PUSH) / T; P0, P1 = s._bp, s._bc; d = P1 - P0
            v0, v1 = d * 1.45, d * 0.55                                                           # (fast off the boot, slow at the chop)
            h00, h10, h01, h11 = 2 * u**3 - 3 * u**2 + 1, u**3 - 2 * u**2 + u, -2 * u**3 + 3 * u**2, u**3 - u**2
            return h00 * P0 + h10 * v0 + h01 * P1 + h11 * v1
        if tau < T_RELEASE: return s._foot_ball(tau)                                               # ON the foot: the slice
        i = min(len(s.bt) - 1, int(round((tau - T_RELEASE) / DT))); return np.array([s.bx[i], s.bz[i]])
    # ------------------------------------------------------------------ frames
    def _shot_head(s):
        """Heading from where he is just before the shot to the target (chop frame)."""
        i = min(len(s.at) - 1, int(round((s.shot[0] - 0.3 - s.at[0]) / DT)))
        tx, tz = s.local_target()
        return math.atan2(tz - s.az[i], tx - s.ax[i])
    def local_target(s):
        tg = s.shot[1]; return tg[0] - s.x0, tg[2] - s.z0
    def W(s, xz):
        """chop frame (x, z) -> world (x, z)"""
        x, z = s.x0 + xz[0], s.z0 + xz[1]
        return np.array([x, -z if s.mir else z])
    def W3(s, p):
        p = np.array(p, float); x, y, z = s.x0 + p[0], p[1], s.z0 + p[2]
        return np.array([x, y, -z if s.mir else z])
    def _flip(s, J):
        if not s.mir: return J
        out = {}
        for k, v in J.items():
            k2 = k[:-1] + ("R" if k[-1] == "L" else "L") if k[-1] in "LR" and k not in ("pelvis",) else k
            out[k2] = np.array([v[0], v[1], -v[2]])
        return out
    def _at(s, ts, xs, zs, tau):
        i = min(len(ts) - 1, max(0, int(round((tau - ts[0]) / DT)))); return np.array([xs[i], zs[i]])
    def att_l(s, tau): return s._at(s.at, s.ax, s.az, tau)
    def def_l(s, tau): return s._at(s.dt_, s.dx, s.dz, tau) + s.doff
    def att_xz(s, tau): return s.W(s.att_l(tau))
    def def_xz(s, tau): return s.W(s.def_l(tau))
    def ball(s, tau):
        if s.shot and tau > s.shot[0]:
            t0, tg, fly, curl = s.shot; c = s._ball_l(t0); u = (tau - t0) / fly; tgl = np.array([tg[0] - s.x0, tg[1], tg[2] - s.z0])
            c3 = np.array([c[0], 0.11, c[1]])
            if u >= 1: return s.W3(tgl + np.array([min(0.8, (u - 1) * fly * 3), -min(tgl[1] - 0.11, (u - 1) * fly * 5), 0]))
            mid = (c3 + tgl) / 2; d = tgl - c3; nrm = np.array([-d[2], 0, d[0]]) / (np.hypot(d[0], d[2]) + 1e-9)
            mid = mid + nrm * curl; mid[1] = max(c3[1], tgl[1]) * 0.6 + 0.25
            p = (1 - u) ** 2 * c3 + 2 * (1 - u) * u * mid + u * u * tgl
            return s.W3(p)
        b = s._ball_l(tau); return s.W3([b[0], 0.11, b[1]])
    def att(s, tau): return s._flip(s._place(s._att_raw(tau)))
    def _place(s, J):
        return {k: np.array([v[0] + s.x0, v[1], v[2] + s.z0]) for k, v in J.items()}
    def _dfd_pose(s, tau):
        if s.stay:
            if tau < 0.05: p = run_pose(tau + 0.3, 1.5)
            elif tau < 0.55: p = mix7(run_pose(0.35, 1.5), G_BRAKE, sstep(0.05, 0.4, tau))
            elif tau < 0.8: p = mix7(G_BRAKE, K_SET, sstep(0.55, 0.8, tau))
            else: p = mix7(K_SET, run_pose(tau, 1.4), sstep(0.8, 1.1, tau))
            return p, math.degrees(CUT) * 0.9 * sstep(0.45, 0.85, tau)
        # he keeps running the old way (two more strides), twisting to look back at the ball as it goes behind him
        if tau < 0.30: p = dict(run_pose(tau + 0.3, 1.7)); p["yawT"] = -28 * sstep(0.08, 0.30, tau); p["pitch"] = p["pitch"] - 8 * sstep(0.1, 0.3, tau)
        elif tau < T_SKID: p = mix7(dict(run_pose(0.6, 1.7), yawT=-28, pitch=6), D_PLANT, sstep(0.30, T_SKID, tau))       # reaches out to plant and turn
        elif tau < T_LAND - 0.06: p = mix7(D_PLANT, D_GO, sstep(T_SKID, T_LAND - 0.06, tau))                             # the foot slides on: legs go
        elif tau < T_LAND + 0.12: p = mix7(D_GO, D_LAND, sstep(T_LAND - 0.06, T_LAND + 0.08, tau))                        # lands on his hip
        else: p = mix7(D_LAND, D_REST, sstep(T_LAND + 0.12, T_LAND + 0.7, tau))                                          # slides on
        return p, math.degrees(CUT) * 0.12 * sstep(0.35, 0.8, tau)
    def dfd(s, tau):
        xz = s.def_l(tau); p, yaw = s._dfd_pose(tau)
        return s._flip(s._place(skeleton7(p, (xz[0], xz[1]), yaw=yaw)))
    def speeds(s, tau):
        """(attacker, defender) speed in m/s at tau, from the paths."""
        def sp(fn):
            a, b = fn(tau - 0.02), fn(tau + 0.02); return float(np.linalg.norm(b - a) / 0.04)
        return sp(s.att_l), sp(s.def_l)

# ------------------------------------------------------------------ the three real chops (positions: our reading, see script.md)
# Konsa, Arsenal 2-4 Real Madrid, 9 Dec 2026, 19': down the RIGHT channel, the chop at the right edge of the box going in,
# Konsa on his left; finished low at the near post past Raya.
def konsa(**k): return Chop(x0=-15.8, z0=17.4, shot=(0.95, (0.0, 0.25, 2.9), 0.42, 0.3), **k)
# Gvardiol, Real Madrid 3-1 Man City, 19 Feb 2025, 33': ASSUMED inside the box on the left (no tracking or still checked),
# chopped inside him, near post past Ederson. Mirrored, so the defender is on his right.
def gvardiol(): return Chop(x0=-12.8, z0=8.6, mirror=True, shot=(0.85, (0.0, 0.3, 2.9), 0.36, 0.2))
# Ronaldo, Roma 0-2 Real Madrid, 17 Feb 2016, 57': from the LEFT (Marcelo's pass), chopped inside Florenzi at the edge of
# the box, curled into the far top corner. Mirrored.
def rome(): return Chop(x0=-19.5, z0=11.5, mirror=True, shot=(0.95, (0.0, 2.15, -3.25), 0.75, -1.6), flair=1.45)
