"""La Croqueta: the inside of the right boot sweeps the ball straight across to the inside of the left, which carries it
on past him; a quick wide skip from leg to leg, the body going with it. (SM1 #38, 6:21 to 6:24.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "croqueta", "La Croqueta", 3
GO, EXIT = 0.20, 20
DUR = 1.04
V_IN, V_OUT = (0.0, 2.8), (0.5, 4.2)
FACE = [(0.32, 0), (0.62, 8)]
FEET = feet(
    R=[P(-0.38, -0.10, -0.11, -0.46, off=58),
       V(-0.02, -0.18, 0.24, -0.16, yaw=-4, pitch=60),
       V(0.0667, -0.40, 0.13, 0.26, yaw=-8, pitch=20),
       V(0.1333, -0.42, 0.07, 0.48, yaw=-6, pitch=2),       # the inside meets it, out on his right,
       V(0.20, -0.21, 0.07, 0.60, yaw=0, pitch=2),          # and sweeps it across
       V(0.2667, -0.09, 0.08, 0.72, yaw=6, pitch=4),
       P(0.3333, 0.52, 0.02, 0.86, yaw=8, land=4, off=50, ball_first=True)],
    L=[P(-0.06, 0.24, 0.10, 0.22, yaw=6, off=50, offt=0.14),
       V(0.3333, 0.44, 0.13, 0.60, yaw=8, pitch=22),
       V(0.40, 0.80, 0.08, 0.98, yaw=14, pitch=4),
       V(0.4667, 0.80, 0.07, 1.20, yaw=14, pitch=0),        # the other inside catches it
       V(0.5333, 0.78, 0.07, 1.48, yaw=14, pitch=0)],       # and takes it on
    runs=[run(0.65, "L", 0.80, 1.88, heading=8, speed=4.6)])
BALL = [(-0.3, -0.21, -0.22), (0.1333, -0.20, 0.58), (0.20, 0.02, 0.72), (0.4667, 0.56, 1.24)] + roll(0.5333, 0.55, 1.52, 8, 6.0)
TOUCHES = [T(0.1333, "R", "in"), T(0.20, "R", "in"), T(0.4667, "L", "in"), T(0.5333, "L", "in")]
HOLD = [(0.1333, 0.20, "R", "boot"), (0.4667, 0.5333, "L", "boot")]
HIPS = [(0.13, 0.03, None, 14), (0.46, 0.47, None, 14)]
CROUCH = [(-0.1, -0.05), (0.13, -0.14), (0.32, -0.18), (0.48, -0.16), (0.78, -0.03)]
CHEST = [(-0.05, None), (0.12, (24, -16, 14)), (0.27, (24, -20, -4)), (0.45, (27, 24, -18)), (0.60, (26, 26, -12)), (0.80, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.14, (0, 16, 2)), (0.30, (2, 8, -4)), (0.46, (3, -14, -4)), (0.62, (2, -8, 0)), (0.78, (0, 0, 0))]
LOOK = [(0, 36), (0.46, 34), (0.62, 6), (0.80, -6)]
ARM_L = [(-0.05, None), (0.13, (16, 80, -12, 40)), (0.28, (6, 84, -16, 40)), (0.45, (-44, 56, -4, 70)), (0.64, None)]
ARM_R = [(-0.05, None), (0.13, (-28, 46, -6, 78)), (0.28, (4, 66, -14, 56)), (0.45, (16, 66, -10, 56)), (0.62, None)]
KNEE_L = [(0.33, 0), (0.45, 40), (0.54, 22), (0.66, 0)]
