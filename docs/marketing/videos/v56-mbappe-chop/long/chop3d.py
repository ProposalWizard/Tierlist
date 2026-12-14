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

CUT = math.radians(-58)              # the new direction (to his left)
CHOP_PLANT = pose(pitch=-4, roll=4, Lf=26, Lab=4, Lk=16, Rf=-30, Rk=70, aLf=-20, aLab=30, aLe=-50, aRf=30, aRab=35, aRe=-50)
CHOP_SLICE = pose(pitch=2, roll=-12, Lf=10, Lab=2, Lk=24, Rf=6, Rab=-34, Rk=56, aLf=-30, aLab=55, aLe=-40, aRf=20, aRab=50, aRe=-40)
TURN_STEP = pose(pitch=12, roll=-14, Lf=-20, Lk=60, Rf=34, Rab=-10, Rk=24, aLf=40, aLab=20, aLe=-70, aRf=-30, aRab=20, aRe=-70)
D_SPLAY = pose(pitch=-14, roll=28, Lf=40, Lab=30, Lk=10, Rf=-20, Rab=20, Rk=30, aLf=-30, aLab=85, aLe=-10, aRf=-20, aRab=70, aRe=-20)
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
    def __init__(s, x0=-15.5, z0=17.5, mirror=False, stay=False, v=8.0, gap=1.05, lag=0.15, defend_v=None, shot=None):
        s.x0, s.z0, s.mir, s.stay, s.v, s.shot = x0, z0, mirror, stay, v, shot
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
        else:        # glued to him: brakes late, can't get rid of the speed, turns while still going forward
            def d_speed(t):
                if t < 0.22: return dv
                return max(0.0, dv - 5.2 * (t - 0.22))
            def d_head(t): return CUT * 0.35 * sstep(0.35, 0.65, t)
        s.dt_, s.dx, s.dz = _path(d_speed, d_head)
        s.doff = np.array([-lag, -gap]) if not stay else np.array([-2.2, -1.6])
        def b_speed(t):
            if t < -0.18: return v
            if t < 0.12: return v + (1.2 - v) * sstep(-0.18, 0.08, t)
            return 6.0 * math.exp(-(t - 0.12) * 1.1) + 0.6
        def b_head(t): return CUT * 1.08 * sstep(0.115, 0.135, t)
        s.bt, s.bx, s.bz = _path(b_speed, b_head)
        s.boff = np.array([0.62, 0.12])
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
    def _ball_l(s, tau):
        if s.shot and tau > s.shot[0] - 0.3:          # he runs onto it: the ball sits in front of his left foot for the shot
            i = s.att_l(min(tau, s.shot[0])); h = s._shot_head(); k = sstep(s.shot[0] - 0.3, s.shot[0] - 0.05, tau)
            b0 = s._at(s.bt, s.bx, s.bz, tau) + s.boff; b1 = i + np.array([math.cos(h), math.sin(h)]) * 0.55 + np.array([-math.sin(h), math.cos(h)]) * -0.12
            return b0 + (b1 - b0) * k
        return s._at(s.bt, s.bx, s.bz, tau) + s.boff
    def att(s, tau):
        if tau < -0.22: p = run_pose(tau, 1.7)
        elif tau < 0.02: p = mix7(run_pose(-0.22, 1.7), CHOP_PLANT, sstep(-0.22, 0.02, tau))
        elif tau < 0.16: p = mix7(CHOP_PLANT, CHOP_SLICE, sstep(0.02, 0.14, tau))
        elif tau < 0.40: p = mix7(CHOP_SLICE, TURN_STEP, sstep(0.16, 0.38, tau))
        else: p = mix7(TURN_STEP, run_pose(tau, 1.6), sstep(0.40, 0.65, tau))
        yaw = math.degrees(CUT) * sstep(0.12, 0.42, tau)
        if s.shot:
            ts = s.shot[0]
            if tau > ts - 0.2:
                if tau < ts: p = mix7(p, S_PLANT, sstep(ts - 0.2, ts - 0.05, tau))
                elif tau < ts + 0.12: p = mix7(S_PLANT, S_STRIKE, sstep(ts, ts + 0.1, tau))
                else: p = mix7(S_STRIKE, S_LAND, sstep(ts + 0.12, ts + 0.4, tau))
            yaw = yaw + (math.degrees(s._shot_head()) - math.degrees(CUT)) * sstep(ts - 0.35, ts - 0.05, tau)
        xz = s.att_l(tau)
        return s._flip(s._place(skeleton7(p, (xz[0], xz[1]), yaw=yaw)))
    def _place(s, J):
        return {k: np.array([v[0] + s.x0, v[1], v[2] + s.z0]) for k, v in J.items()}
    def dfd(s, tau):
        xz = s.def_l(tau)
        if s.stay:
            if tau < 0.05: p = run_pose(tau + 0.3, 1.5)
            elif tau < 0.55: p = mix7(run_pose(0.35, 1.5), G_BRAKE, sstep(0.05, 0.4, tau))
            elif tau < 0.8: p = mix7(G_BRAKE, K_SET, sstep(0.55, 0.8, tau))
            else: p = mix7(K_SET, run_pose(tau, 1.4), sstep(0.8, 1.1, tau))
            return s._flip(s._place(skeleton7(p, (xz[0], xz[1]), yaw=math.degrees(CUT) * 0.9 * sstep(0.45, 0.85, tau))))
        if tau < 0.22: p = run_pose(tau + 0.3, 1.7)
        elif tau < 0.45: p = mix7(run_pose(0.52, 1.7), G_BRAKE, sstep(0.22, 0.42, tau))
        elif tau < 0.62: p = mix7(G_BRAKE, D_SPLAY, sstep(0.45, 0.62, tau))
        elif tau < 0.95: p = mix7(D_SPLAY, C_SLIDE, sstep(0.62, 0.9, tau))
        else: p = mix7(C_SLIDE, C_DOWN, sstep(0.95, 1.35, tau))
        return s._flip(s._place(skeleton7(p, (xz[0], xz[1]), yaw=math.degrees(CUT) * 0.35 * sstep(0.35, 0.65, tau))))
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
def rome(): return Chop(x0=-19.5, z0=11.5, mirror=True, shot=(0.95, (0.0, 2.15, -3.25), 0.75, -1.6))
