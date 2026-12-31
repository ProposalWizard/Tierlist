"""THE LOSE-LOSE (Claude's second set, move 3), exit RIGHT: the defender goes with the fake pass. Steps: ../claude-answer-2.md.
Looks and points left, left foot planted, right leg swings back to pass, but the sole chops down on the upper-right side of the ball and it squirts left with the
spin against it. Right foot down, he looks at the man's front foot, and only then picks the side. lose_left.py is the same attack, frame for frame, up to SPLIT."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leash_win import Rake, F, G, bite

NAME, LABEL, DUR = "lose_right", "", 3.10
ON, RAKE, OFF, LR, PUSH = 1.21, 1.21, 1.24, 1.39, 1.66              # the chop, ball away, right foot down, the exit touch
SPLIT = 1.44                                                        # he has seen the front foot: until here both clips are the same (exact to 1.33, within 2 cm to here)
Z = Rake.ZB
def body(end, yaw, pit, rol, head):
    """The shared keys, then each exit's own last ones (all after SPLIT + one key)."""
    return dict(hips=[(0, (0.0, 0.32)), (0.22, (0.02, 0.60)), (0.40, (-0.02, 0.80)), (0.62, (0.04, 1.02)), (0.82, (0.17, 1.17)), (1.00, (0.23, 1.22)), (1.12, (0.21, 1.24)), (1.27, (0.12, 1.25)), (LR, (0.01, 1.255)), (1.48, (-0.045, 1.27))] + end,
        hy=[(0, -0.04), (0.20, -0.03), (0.38, -0.07), (0.60, -0.08), (0.82, -0.10), (1.00, -0.09), (1.12, -0.11), (1.27, -0.14), (LR, -0.17), (1.50, -0.20), (PUSH, -0.17)],
        yaw=[(0, 0.10), (0.22, 0.12), (0.55, -0.06), (0.82, -0.02), (1.00, -0.22), (1.12, 0.08), (1.27, -0.04), (LR, -0.06), (1.48, 0.0), (PUSH, yaw)], pit=[(0, 0.08), (0.8, 0.12), (1.00, 0.10), (1.12, 0.16), (LR, 0.24), (1.50, 0.26), (PUSH, pit)],
        rol=[(0, 0), (0.7, 0), (1.00, -0.08), (1.12, -0.05), (1.27, 0.03), (LR, 0.05), (1.48, 0.03), (PUSH, rol)], spn=[(0, 0.10), (1.0, 0.10), (1.15, 0.18), (LR, 0.20), (PUSH, 0.16)],
        hd=[(0, 0.32), (0.45, 0.38), (0.66, 0.05), (0.92, 0.10), (1.06, 0.36), (1.27, 0.34), (LR, 0.16), (1.50, 0.18), (PUSH, 0.34)], look=[(0, 0), (0.55, 0.0), (0.72, 0.75), (0.95, 0.70), (1.08, 0.25), (1.27, 0.15), (LR, 0.05), (1.50, 0.08), (PUSH, head)],
        sw=[(0, -0.35), (0.22, -0.45), (0.60, 0.4), (0.85, 0.1), (1.0, -0.5), (1.15, 0.1), (LR, 0.1), (PUSH, -0.1)], wd=[(0, 0.05), (0.6, 0.1), (0.95, 0.75), (1.27, 0.9), (1.45, 0.75), (PUSH, 0.6)], up=[(0, -0.25), (0.95, -0.12), (1.3, -0.14), (1.6, -0.20)],
        pt=[(0, 0), (0.55, 0), (0.76, 1), (1.02, 1), (1.24, 0)])
BACK = [F(0.94, -0.24, 0.30, Z - 0.68, 1.05), F(1.01, -0.26, 0.42, Z - 0.70, 1.15), F(1.09, -0.30, 0.45, Z - 0.25, 0.20), F(1.15, -0.32, 0.39, Z + 0.03, -0.28)]
def make(deg, out, b, L1=1.87, T2=2.78, w0=1.5):
    return Rake(T1=0.22, vin=1.30, LIFTL=0.42, TL=0.80, LIFTR=0.80, ON=ON, RAKE=RAKE, OFF=OFF, LR=LR, LL=1.46, PUSH=PUSH, L1=L1, steps=[L1 + d for d in (0.27, 0.52, 0.76, 1.00, 1.24)], deg=deg, out=out, back=BACK, T2=T2, v2=6.0, body=b,
                V=[(PUSH, w0), (L1, 2.4), (L1 + 0.27, 3.5), (L1 + 0.52, 4.3), (L1 + 0.76, 4.8), (L1 + 1.0, 5.1), (L1 + 1.6, 5.4)])
A = make(-35, False, body([(1.57, (-0.14, 1.32)), (PUSH, (-0.25, 1.42))], 0.12, 0.24, 0.08, 0.28))
def ball(t): return A.ball(t)
def OMEGA(t): return A.omega(t)
TOUCHES = A.touches()
def attacker(rig, t): return A.pose(t)

DEF_AT = (0.04, 2.80, 3.141592653589793)
def defender(rig, t): return bite(t, -0.05)                         # his hips go at 1.15: 0.25 s after the leg swings back, with the ball already set off left as he lands (1.48)

SHOTS = [(0.0, DUR, 1.0, [(0.0, (-5.2, 1.05, 0.9), (0.0, 0.80, 1.6), 1800), (1.6, (-5.0, 1.0, 1.4), (0.0, 0.78, 2.0), 1800), (2.2, (-6.2, 1.1, 2.6), (-0.5, 0.80, 2.8), 1700), (3.1, (-8.8, 1.5, 4.2), (-1.5, 0.8, 4.2), 1650)]),
         (0.7, 2.3, 0.4, [(0.7, (0.9, 2.1, -2.6), (0.0, 0.70, 2.0), 1650), (1.65, (0.8, 2.1, -2.4), (0.0, 0.66, 2.1), 1650), (2.3, (0.5, 2.1, -2.3), (-0.4, 0.75, 2.7), 1500)])]
