"""v56: the chop as a little simulation, for our own 3D men (v32 long's men3d, Tifo sky). ILLUSTRATION, not real footage.

World (fig3d): x = towards the goal (goal line at x = 0), y = up, z = sideways; a man facing +x has his LEFT at -z.
The attacker sprints along +x with the ball. At tau = 0 he plants his LEFT foot past the ball and slices it back behind
that leg with the inside of his RIGHT foot, so the ball (and then he) goes off about 60 degrees to his left (-z).
The defender runs on his left, matching his speed. He reacts late, brakes, tries to turn while still going forward, and
his feet go (STAY = True: he gave a yard, is slower, so he stops and turns in time).
tau is seconds of match time; tau < 0 is the run-up (any length)."""
import math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../v32-raphinha-explainer/long"))
import men3d
from men3d import skeleton7, mix7, run_pose
from fig3d_snap import pose
from poses_snap import C_SLIDE, C_DOWN, G_BRAKE, K_SET

X0, Z0 = -21.0, 6.0                  # where the chop happens: the left side of the pitch, 21 m out
CUT = math.radians(-58)              # the new direction (to his left)
# the chop: plant the left foot past the ball (upright, braking), then the right leg swings behind the left one
CHOP_PLANT = pose(pitch=-4, roll=4, Lf=26, Lab=4, Lk=16, Rf=-30, Rk=70, aLf=-20, aLab=30, aLe=-50, aRf=30, aRab=35, aRe=-50)
CHOP_SLICE = pose(pitch=2, roll=-12, Lf=10, Lab=2, Lk=24, Rf=6, Rab=-34, Rk=56, aLf=-30, aLab=55, aLe=-40, aRf=20, aRab=50, aRe=-40)
TURN_STEP = pose(pitch=12, roll=-14, Lf=-20, Lk=60, Rf=34, Rab=-10, Rk=24, aLf=40, aLab=20, aLe=-70, aRf=-30, aRab=20, aRe=-70)
D_SPLAY = pose(pitch=-14, roll=28, Lf=40, Lab=30, Lk=10, Rf=-20, Rab=20, Rk=30, aLf=-30, aLab=85, aLe=-10, aRf=-20, aRab=70, aRe=-20)

def sstep(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)

DT = 1 / 240.0
def _path(speed, heading, t0=-8.0, t1=4.0):
    """Integrate a speed(tau) and heading(tau) into positions, with tau = 0 at (X0, Z0)."""
    ts = np.arange(t0, t1 + DT, DT); x = np.zeros(len(ts)); z = np.zeros(len(ts))
    for i in range(1, len(ts)):
        v = speed(ts[i]); h = heading(ts[i]); x[i] = x[i - 1] + v * math.cos(h) * DT; z[i] = z[i - 1] + v * math.sin(h) * DT
    i0 = int(round((0 - t0) / DT)); x += X0 - x[i0]; z += Z0 - z[i0]
    return ts, x, z

class Chop:
    def __init__(s, stay=False, v=8.0, gap=1.05, lag=0.15, defend_v=None):
        s.stay = stay; s.v = v
        # attacker: full speed, a hard brake into the plant, the cut, then away
        def a_speed(t):
            if t < -0.18: return v
            if t < 0.10: return v + (2.4 - v) * sstep(-0.18, 0.10, t)
            return 2.4 + (7.2 - 2.4) * sstep(0.12, 0.9, t)
        def a_head(t): return CUT * sstep(0.10, 0.36, t)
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
        # the ball: pushed ahead, slows so his standing foot gets past it, then sliced off to his left
        def b_speed(t):
            if t < -0.18: return v
            if t < 0.12: return v + (1.2 - v) * sstep(-0.18, 0.08, t)
            return 6.0 * math.exp(-(t - 0.12) * 1.1) + 0.6
        def b_head(t): return CUT * 1.08 * sstep(0.115, 0.135, t)
        s.bt, s.bx, s.bz = _path(b_speed, b_head)
        s.boff = np.array([0.62, 0.12])            # the ball sits in front of his right foot at the plant
    def _at(s, ts, xs, zs, tau):
        i = min(len(ts) - 1, max(0, int(round((tau - ts[0]) / DT)))); return np.array([xs[i], zs[i]])
    def att_xz(s, tau): return s._at(s.at, s.ax, s.az, tau)
    def def_xz(s, tau): return s._at(s.dt_, s.dx, s.dz, tau) + s.doff
    def ball(s, tau):
        p = s._at(s.bt, s.bx, s.bz, tau) + s.boff
        return np.array([p[0], 0.11, p[1]])
    def att(s, tau):
        if tau < -0.22: p = run_pose(tau, 1.7)
        elif tau < 0.02: p = mix7(run_pose(-0.22, 1.7), CHOP_PLANT, sstep(-0.22, 0.02, tau))
        elif tau < 0.16: p = mix7(CHOP_PLANT, CHOP_SLICE, sstep(0.02, 0.14, tau))
        elif tau < 0.40: p = mix7(CHOP_SLICE, TURN_STEP, sstep(0.16, 0.38, tau))
        else: p = mix7(TURN_STEP, run_pose(tau, 1.6), sstep(0.40, 0.65, tau))
        yaw = math.degrees(CUT) * sstep(0.12, 0.42, tau); xz = s.att_xz(tau)
        return skeleton7(p, (xz[0], xz[1]), yaw=yaw)
    def dfd(s, tau):
        xz = s.def_xz(tau)
        if s.stay:
            if tau < 0.05: p = run_pose(tau + 0.3, 1.5)
            elif tau < 0.55: p = mix7(run_pose(0.35, 1.5), G_BRAKE, sstep(0.05, 0.4, tau))
            elif tau < 0.8: p = mix7(G_BRAKE, K_SET, sstep(0.55, 0.8, tau))
            else: p = mix7(K_SET, run_pose(tau, 1.4), sstep(0.8, 1.1, tau))
            return skeleton7(p, (xz[0], xz[1]), yaw=math.degrees(CUT) * 0.9 * sstep(0.45, 0.85, tau))
        if tau < 0.22: p = run_pose(tau + 0.3, 1.7)
        elif tau < 0.45: p = mix7(run_pose(0.52, 1.7), G_BRAKE, sstep(0.22, 0.42, tau))
        elif tau < 0.62: p = mix7(G_BRAKE, D_SPLAY, sstep(0.45, 0.62, tau))
        elif tau < 0.95: p = mix7(D_SPLAY, C_SLIDE, sstep(0.62, 0.9, tau))
        else: p = mix7(C_SLIDE, C_DOWN, sstep(0.95, 1.35, tau))
        return skeleton7(p, (xz[0], xz[1]), yaw=math.degrees(CUT) * 0.35 * sstep(0.35, 0.65, tau))
    def speeds(s, tau):
        """(attacker, defender) speed in m/s at tau, from the paths."""
        def sp(fn):
            a, b = fn(tau - 0.02), fn(tau + 0.02); return float(np.linalg.norm(b - a) / 0.04)
        return sp(s.att_xz), sp(s.def_xz)
