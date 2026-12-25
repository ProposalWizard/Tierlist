"""Chop: a small hop, the right boot reaches round the outside of the ball and its inside chops it hard across the body;
he lands low and lunges after it. One touch, a right-angled cut. (SM1 #22, 3:37 to 3:41.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "chop", "Chop", 5
GO, EXIT = 0.27, 80
DUR = 1.02
V_IN, V_OUT = (0.0, 3.0), (4.0, 0.9)
FACE = [(0.16, 0), (0.34, 24), (0.56, 62), (0.80, 78)]
FEET = feet(
    R=[P(-0.36, -0.12, -0.09, -0.40, off=60),
       V(-0.02, -0.22, 0.32, -0.12, yaw=-6, pitch=62),
       V(0.10, -0.31, 0.24, 0.30, yaw=0, pitch=26),
       V(0.19, -0.28, 0.11, 0.60, yaw=26, pitch=6),        # round the outside, ahead of it
       V(0.27, -0.17, 0.045, 0.72, yaw=56, pitch=0),       # the inside chops it back across
       V(0.335, -0.08, 0.06, 0.74, yaw=64, pitch=2),
       P(0.41, 0.585, -0.02, 0.76, yaw=70, land=-3, off=56, offt=0.15)],
    L=[P(-0.04, 0.145, 0.115, 0.26, yaw=10, off=46, offt=0.12),
       V(0.215, 0.13, 0.10, 0.31, yaw=26, pitch=20),       # the little hop
       P(0.30, 0.52, 0.20, 0.39, yaw=52, land=3, off=52, ball_first=True)],
    runs=[run(0.63, "L", 0.86, 0.74, heading=78, speed=4.3)])
BALL = [(-0.3, -0.135, -0.52)] + roll(0.27, -0.05, 0.62, 80, 4.7)
TOUCHES = [T(0.27, "R", "in")]
HIPS = [(0.27, 0.08, None, 10), (0.40, 0.16, 0.54, 6)]
CROUCH = [(-0.1, -0.02), (0.12, -0.03), (0.26, -0.12), (0.40, -0.19), (0.56, -0.13), (0.86, -0.03)]
CHEST = [(-0.05, None), (0.12, (14, -10, 4)), (0.24, (18, 16, -6)), (0.40, (30, 52, -14)), (0.58, (32, 72, -10)), (0.84, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.12, (-4, -10, 0)), (0.27, (0, 18, 0)), (0.44, (4, 14, -4)), (0.75, (0, 0, 0))]
LOOK = [(0, 24), (0.30, 30), (0.50, 22), (0.80, -4)]
ARM_L = [(-0.05, None), (0.12, (24, 58, -20, 56)), (0.26, (-6, 74, -12, 46)), (0.42, (-34, 52, 0, 66)), (0.66, None)]
ARM_R = [(-0.05, None), (0.12, (-26, 48, -6, 72)), (0.26, (6, 50, -10, 70)), (0.42, (26, 40, 0, 76)), (0.66, None)]
