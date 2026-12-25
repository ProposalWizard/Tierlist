"""Elastico: the outside of the right boot pushes the ball out to the right with the hips and shoulders selling it; the
same boot wraps round it and snaps it back left with the inside. Two touches, one foot. (SM1 #61, 10:14 to 10:16.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "elastico", "Elastico", 4
GO, EXIT = 0.44, 48
DUR = 1.13
V_IN, V_OUT = (0.0, 2.0), (2.9, 3.0)
FACE = [(0.43, 0), (0.69, 16), (0.93, 44)]
FEET = feet(
    R=[P(-0.44, -0.12, -0.10, -0.36, off=52),
       V(-0.03, -0.09, 0.16, 0.00, yaw=-4, pitch=36),
       V(0.08, -0.02, 0.09, 0.31, yaw=-16, pitch=12),
       V(0.16, -0.05, 0.045, 0.47, yaw=-22, pitch=2, roll=3),   # the outside of the boot, from the ball's left
       V(0.21, -0.025, 0.13, 0.475, yaw=-20, pitch=8, roll=3),    # the ball runs off it, going out
       V(0.26, -0.11, 0.255, 0.53, yaw=-12, pitch=14),          # up,
       V(0.325, -0.36, 0.285, 0.62, yaw=2, pitch=10),           # over it
       V(0.38, -0.55, 0.17, 0.67, yaw=14, pitch=3),             # and down the far side
       V(0.44, -0.58, 0.05, 0.69, yaw=22, pitch=0),             # the inside, from the ball's right: back it comes
       V(0.50, -0.42, 0.08, 0.81, yaw=26, pitch=3),
       P(0.63, 0.81, -0.12, 0.98, yaw=26, land=4, off=52, ball_first=True)],
    L=[P(-0.10, 0.54, 0.165, 0.24, yaw=8, off=50, offt=0.17)],
    runs=[run(0.89, "L", 0.56, 1.50, heading=44, speed=4.3)])
BALL = [(-0.3, -0.17, 0.22), (0.0, -0.17, 0.44), (0.16, -0.17, 0.54)] + roll(0.44, -0.43, 0.73, 58, 5.2)
TOUCHES = [T(0.16, "R", "out"), T(0.44, "R", "in")]
HIPS = [(0.34, -0.12, 0.38, 14)]
CROUCH = [(-0.1, -0.03), (0.14, -0.07), (0.32, -0.13), (0.47, -0.13), (0.65, -0.09), (0.98, -0.02)]
CHEST = [(-0.05, None), (0.12, (20, -8, 6)), (0.29, (25, -20, 20)), (0.43, (25, -2, 4)), (0.57, (25, 28, -18)), (0.75, (25, 40, -14)), (0.95, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.25, (0, -14, 4)), (0.43, (0, 6, 0)), (0.58, (2, 16, -4)), (0.88, (0, 0, 0))]
LOOK = [(0, 28), (0.45, 28), (0.65, 14), (0.93, -5)]
ARM_L = [(-0.05, None), (0.12, (6, 52, -8, 62)), (0.30, (10, 78, -18, 42)), (0.47, (-14, 56, -4, 60)), (0.73, None)]
ARM_R = [(-0.05, None), (0.12, (-12, 42, -4, 72)), (0.30, (-22, 60, -14, 62)), (0.47, (16, 54, -12, 58)), (0.73, None)]
