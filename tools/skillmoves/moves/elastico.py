"""Elastico: the outside of the right boot takes the ball out to the right and stays on it, the hips and shoulders going
with it; the boot whips over the top and its inside snaps the ball back left. Out short, back hard, the ball on the boot
both times. (SM1 #61, 10:14 to 10:16.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "elastico", "Elastico", 4
GO, EXIT = 0.433, 48
PEEL = False
DUR = 1.13
V_IN, V_OUT = (0.0, 2.0), (3.0, 2.9)
FACE = [(0.40, 0), (0.66, 18), (0.92, 48)]
FEET = feet(
    R=[P(-0.46, -0.16, -0.10, -0.30, off=52),
       V(-0.06, -0.14, 0.18, 0.00, yaw=-6, pitch=34),
       V(0.03, -0.01, 0.10, 0.31, yaw=-16, pitch=14),
       V(0.10, 0.00, 0.06, 0.50, yaw=-26, pitch=3, roll=4),     # the outside of the boot, from the ball's left
       V(0.1667, -0.10, 0.065, 0.53, yaw=-27, pitch=3, roll=5),  # takes it out with him
       V(0.2333, -0.17, 0.075, 0.55, yaw=-25, pitch=5, roll=4),
       V(0.2667, -0.125, 0.27, 0.56, yaw=-14, pitch=18),
       V(0.30, -0.38, 0.345, 0.61, yaw=-4, pitch=14),            # over the top
       V(0.3333, -0.61, 0.22, 0.64, yaw=8, pitch=6),
       V(0.3667, -0.62, 0.075, 0.63, yaw=18, pitch=2),          # the inside, from the ball's right
       V(0.4333, -0.43, 0.07, 0.69, yaw=26, pitch=2),           # snaps it back
       V(0.49, -0.27, 0.10, 0.82, yaw=30, pitch=3),
       P(0.605, 0.79, -0.11, 0.98, yaw=28, land=4, off=52, ball_first=True, wide=0.11)],
    L=[P(-0.12, 0.52, 0.25, 0.24, yaw=8, off=50, offt=0.17)],
    runs=[run(0.87, "L", 0.55, 1.50, heading=46, speed=4.3)])
BALL = [(-0.3, -0.205, 0.24), (0.0, -0.205, 0.49), (0.10, -0.205, 0.57), (0.2333, -0.38, 0.60), (0.3667, -0.415, 0.645)] + roll(0.4333, -0.23, 0.72, 57, 6.2)
TOUCHES = [T(0.10, "R", "out"), T(0.2333, "R", "out"), T(0.3667, "R", "in"), T(0.4333, "R", "in")]
HOLD = [(0.10, 0.2333, "R", "boot"), (0.3667, 0.4333, "R", "boot")]
HIPS = [(0.35, -0.24, 0.38, 18), (0.60, 0.17, 0.82, 10)]
CROUCH = [(-0.1, -0.06), (0.10, -0.15), (0.28, -0.18), (0.44, -0.21), (0.62, -0.15), (0.98, -0.02)]
CHEST = [(-0.05, None), (0.08, (26, -14, 10)), (0.22, (25, -34, 24)), (0.34, (26, -26, 14)), (0.45, (28, 18, -10)), (0.57, (32, 44, -24)), (0.74, (28, 46, -16)), (0.95, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.20, (2, 8, 5)), (0.36, (2, 12, 2)), (0.52, (4, -8, -5)), (0.70, (2, -12, -2)), (0.90, (0, 0, 0))]
LOOK = [(0, 38), (0.36, 40), (0.50, 14), (0.66, -5)]
ARM_L = [(-0.05, None), (0.09, (16, 70, -10, 46)), (0.24, (20, 84, -20, 40)), (0.52, (-16, 44, 0, 104)), (0.66, (16, 34, 0, 112)), (0.8, None)]
ARM_R = [(-0.05, None), (0.09, (-24, 48, -4, 80)), (0.24, (-50, 82, -8, 59)), (0.4, (-10, 65, -12, 60)), (0.56, (4, 60, -8, 66)), (0.8, None)]
KNEE_R = [(0.30, 0), (0.37, 36), (0.43, 40), (0.56, 0)]
