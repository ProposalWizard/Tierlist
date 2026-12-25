"""Fake shot: the standing foot lands short, the right leg goes right back with the left arm flung up, he looks at the
goal; the swing comes down without striking and the same boot nudges the ball away to the left. (SM1 #4, 0:32 to 0:35.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "fakeshot", "Fake shot", 7
GO, EXIT = 0.66, 60
DUR = 1.24
V_IN, V_OUT = (0.0, 2.4), (3.5, 2.0)
FACE = [(0.44, 0), (0.70, 22), (0.98, 58)]
FEET = feet(
    R=[P(-0.32, 0.045, -0.10, -0.24, off=66),
       V(0.17, -0.18, 0.44, -0.36, yaw=-14, pitch=98),
       V(0.31, -0.24, 0.62, -0.42, yaw=-18, pitch=112),    # the top of the backlift
       V(0.43, -0.24, 0.42, -0.14, yaw=-10, pitch=82),
       V(0.55, -0.30, 0.15, 0.36, yaw=6, pitch=22),       # it comes through beside the ball, and checks
       V(0.605, -0.315, 0.09, 0.56, yaw=28, pitch=6),
       V(0.66, -0.235, 0.05, 0.68, yaw=54, pitch=0),       # the inside nudges it away instead
       V(0.73, -0.12, 0.07, 0.76, yaw=58, pitch=2),
       P(0.82, 0.985, -0.02, 0.83, yaw=56, land=-3, off=54, offt=0.15)],
    L=[P(0.00, 0.72, 0.15, 0.25, yaw=8, land=-12, off=50, offt=0.17)],
    runs=[run(1.03, "L", 0.74, 1.06, heading=58, speed=4.2)])
BALL = [(-0.3, -0.10, -0.04), (0.0, -0.10, 0.36)] + roll(0.66, -0.10, 0.57, 64, 5.0)
TOUCHES = [T(0.66, "R", "in")]
HIPS = [(0.30, 0.04, 0.20, 8), (0.62, 0.02, 0.36, 8)]
CROUCH = [(-0.1, -0.03), (0.10, -0.06), (0.32, -0.08), (0.56, -0.12), (0.76, -0.12), (1.08, -0.02)]
CHEST = [(-0.05, None), (0.12, (4, -14, 6)), (0.31, (-4, -34, 10)), (0.46, (12, -10, 4)), (0.60, (24, 16, -4)), (0.76, (28, 44, -14)), (1.02, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.31, (6, -22, 2)), (0.50, (0, 0, 0)), (0.66, (-4, 16, 0)), (0.85, (2, 8, -3)), (1.05, (0, 0, 0))]
HEAD = [(-0.1, (26, 0, 0)), (0.12, (10, 2, 2)), (0.30, (-2, 6, 3)), (0.46, (18, 0, 0)), (0.62, (30, 12, 0)), (0.80, (16, 44, 0)), (1.02, None)]
LOOK = [(0, 20), (0.9, -5)]
ARM_L = [(-0.05, None), (0.12, (20, 60, -18, 40)), (0.31, (26, 102, -20, 26)), (0.45, (18, 84, -14, 36)), (0.60, (-10, 56, -4, 56)), (0.80, None)]
ARM_R = [(-0.05, None), (0.14, (-28, 40, 0, 62)), (0.31, (-48, 46, 4, 50)), (0.46, (-22, 44, -6, 60)), (0.62, (18, 44, -10, 66)), (0.84, None)]
