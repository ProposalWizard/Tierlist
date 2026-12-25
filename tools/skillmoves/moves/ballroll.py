"""Ball roll: he plants beside the ball, the sole of the right boot goes on top and drags it across in front of him;
the hips half open, arms wide; the left foot takes it on. Two touches. (SM1 #3, 0:24 to 0:27.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "ballroll", "Ball roll", 6
GO, EXIT = 0.62, 24
DUR = 1.16
V_IN, V_OUT = (0.0, 1.9), (1.5, 3.9)
FACE = [(0.50, 0), (0.72, 8), (0.95, 22)]
FEET = feet(
    R=[P(-0.42, -0.10, -0.10, -0.30, off=52),
       V(-0.02, -0.16, 0.20, -0.02, yaw=-2, pitch=30),
       V(0.10, -0.24, 0.27, 0.36, yaw=2, pitch=6),
       V(0.17, -0.25, 0.222, 0.51, yaw=6, pitch=2),       # the sole is on top of the ball
       V(0.34, 0.10, 0.222, 0.66, yaw=14, pitch=2),       # and has dragged it across him; it rolls on
       V(0.42, 0.055, 0.235, 0.80, yaw=12, pitch=4),
       V(0.48, 0.005, 0.12, 0.91, yaw=10, pitch=6),
       P(0.545, 0.80, 0.02, 0.97, yaw=8, land=5, off=54, ball_first=True)],
    L=[P(-0.10, 0.41, 0.14, 0.24, yaw=8, off=48, offt=0.17),
       V(0.49, 0.31, 0.11, 0.40, yaw=6, pitch=40),
       V(0.555, 0.42, 0.075, 0.60, yaw=10, pitch=22),
       V(0.62, 0.42, 0.06, 0.80, yaw=14, pitch=12),       # the left takes it on
       V(0.69, 0.45, 0.09, 1.10, yaw=18, pitch=2)],
    runs=[run(0.79, "L", 0.52, 1.42, heading=22, speed=4.1)])
BALL = [(-0.3, -0.21, 0.30), (0.17, -0.21, 0.52), (0.34, 0.02, 0.66)] + roll(0.62, 0.42, 1.05, 20, 5.4)
TOUCHES = [T(0.17, "R", "sole"), T(0.62, "L", "laces")]
HIPS = [(0.42, 0.10, 0.52, 8)]
CROUCH = [(-0.1, -0.03), (0.16, -0.06), (0.34, -0.10), (0.52, -0.09), (0.72, -0.05), (1.0, -0.02)]
CHEST = [(-0.05, None), (0.14, (15, -10, 5)), (0.30, (17, 4, -4)), (0.46, (18, 16, -8)), (0.62, (20, 2, -6)), (0.84, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.16, (-3, -12, 0)), (0.36, (0, 10, -3)), (0.56, (0, 2, -2)), (0.8, (0, 0, 0))]
LOOK = [(0, 26), (0.36, 27), (0.64, 22), (0.92, -5)]
ARM_L = [(-0.05, None), (0.16, (12, 66, -12, 50)), (0.34, (-4, 74, -14, 44)), (0.52, (-14, 52, -6, 60)), (0.76, None)]
ARM_R = [(-0.05, None), (0.16, (-14, 58, -10, 58)), (0.34, (4, 70, -18, 46)), (0.52, (10, 50, -8, 62)), (0.76, None)]
