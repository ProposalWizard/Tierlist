"""La Croqueta: the inside of the right boot passes the ball straight across to the inside of the left, which carries it
on; a quick skip from leg to leg with the body upright. (SM1 #38, 6:21 to 6:24.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "croqueta", "La Croqueta", 3
GO, EXIT = 0.17, 20
DUR = 0.96
V_IN, V_OUT = (0.0, 2.8), (0.5, 4.2)
FACE = [(0.30, 0), (0.60, 8)]
FEET = feet(
    R=[P(-0.38, -0.10, -0.09, -0.46, off=58),
       V(-0.02, -0.14, 0.24, -0.16, yaw=-4, pitch=60),
       V(0.08, -0.30, 0.10, 0.30, yaw=-6, pitch=14),
       V(0.17, -0.30, 0.045, 0.56, yaw=-4, pitch=0),       # the inside pushes it across
       V(0.225, -0.18, 0.06, 0.68, yaw=4, pitch=3),
       P(0.29, 0.475, -0.01, 0.86, yaw=6, land=4, off=50, ball_first=True)],
    L=[P(-0.06, 0.205, 0.02, 0.22, yaw=6, off=50, offt=0.14),
       V(0.285, 0.30, 0.10, 0.60, yaw=8, pitch=22),
       V(0.37, 0.66, 0.06, 1.00, yaw=14, pitch=2),
       V(0.43, 0.68, 0.045, 1.22, yaw=16, pitch=0)],       # the other inside takes it on
    runs=[run(0.55, "L", 0.74, 1.62, heading=8, speed=4.6)])
BALL = [(-0.3, -0.12, -0.30), (0.17, -0.12, 0.66)] + roll(0.43, 0.50, 1.34, 8, 6.0)
TOUCHES = [T(0.17, "R", "in"), T(0.43, "L", "in")]
HIPS = [(0.42, 0.34, None, 8)]
CROUCH = [(-0.1, -0.03), (0.15, -0.05), (0.30, -0.08), (0.45, -0.06), (0.70, -0.02)]
CHEST = [(-0.05, None), (0.15, (15, 6, -4)), (0.30, (15, -2, -12)), (0.43, (17, -8, -10)), (0.64, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.16, (-2, 8, 0)), (0.30, (0, 0, -5)), (0.42, (0, -8, -4)), (0.6, (0, 0, 0))]
LOOK = [(0, 26), (0.30, 27), (0.46, 24), (0.66, 0), (0.9, -6)]
ARM_L = [(-0.05, None), (0.14, (4, 48, -6, 66)), (0.30, (-6, 62, -14, 60)), (0.44, (-16, 44, -4, 74)), (0.62, None)]
ARM_R = [(-0.05, None), (0.14, (-22, 44, -4, 70)), (0.30, (2, 56, -16, 62)), (0.44, (14, 44, -8, 70)), (0.62, None)]
