"""Fake-shot flick: the right leg goes right back with the head over the ball, the swing is pulled short and the outside of
the same boot flicks the ball out to the right; he leans in and runs. One touch, quick. (SM2 #42, 20:59 to 21:02.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "fakeflick", "Fake-shot flick", 8
GO, EXIT = 0.49, -44
DUR = 1.06
V_IN, V_OUT = (0.0, 2.6), (-3.0, 3.1)
FACE = [(0.36, 0), (0.62, -20), (0.88, -44)]
FEET = feet(
    R=[P(-0.34, 0.025, -0.10, -0.30, off=66),
       V(0.13, -0.17, 0.42, -0.38, yaw=-8, pitch=96),
       V(0.235, -0.20, 0.56, -0.38, yaw=-10, pitch=106),
       V(0.33, -0.12, 0.34, -0.06, yaw=-10, pitch=68),
       V(0.42, 0.00, 0.10, 0.43, yaw=-24, pitch=22),       # pulled short, inside the ball
       V(0.49, -0.06, 0.045, 0.60, yaw=-40, pitch=6, roll=3),   # the outside flicks it away
       V(0.56, -0.24, 0.08, 0.80, yaw=-42, pitch=2),
       P(0.645, 0.83, -0.46, 1.04, yaw=-38, land=-4, off=54)],
    L=[P(-0.03, 0.58, 0.18, 0.22, yaw=6, land=-11, off=52, offt=0.17, wide=0.13)],
    runs=[run(0.86, "L", -0.84, 1.72, heading=-42, speed=4.3)])
BALL = [(-0.3, -0.18, -0.20), (0.0, -0.18, 0.32)] + roll(0.49, -0.20, 0.69, -48, 5.3)
TOUCHES = [T(0.49, "R", "out")]
HIPS = [(0.24, 0.05, 0.17, 8), (0.48, 0.02, 0.42, 8)]
CROUCH = [(-0.1, -0.03), (0.08, -0.05), (0.26, -0.07), (0.46, -0.13), (0.62, -0.10), (0.92, -0.02)]
CHEST = [(-0.05, None), (0.10, (12, -10, 4)), (0.24, (14, -26, 8)), (0.36, (26, -8, 4)), (0.48, (30, -10, 8)), (0.62, (28, -30, 18)), (0.86, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.24, (6, -18, 2)), (0.40, (0, 4, 0)), (0.52, (0, -8, 2)), (0.86, (0, 0, 0))]
LOOK = [(-0.05, 26), (0.24, 26), (0.46, 32), (0.66, 14), (0.92, -5)]
ARM_L = [(-0.05, None), (0.10, (22, 58, -16, 44)), (0.24, (34, 84, -20, 32)), (0.38, (18, 70, -14, 46)), (0.52, (20, 50, -10, 66)), (0.72, None)]
ARM_R = [(-0.05, None), (0.12, (-26, 38, 0, 66)), (0.24, (-42, 42, 2, 56)), (0.40, (-10, 46, -8, 62)), (0.54, (-26, 40, 0, 76)), (0.74, None)]
