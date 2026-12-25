"""Body feint: a jab step wide to the right with the shoulders, the head and both arms going that way, the ball left
rolling; then he pushes back off it and takes the ball left with the outside of the left boot. (SM1 #2, 0:15 to 0:19.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "bodyfeint", "Body feint", 2
GO, EXIT = 0.53, 40
DUR = 1.06
V_IN, V_OUT = (0.0, 2.3), (2.7, 3.2)
FACE = [(0.32, 0), (0.60, 14), (0.84, 40)]
FEET = feet(
    R=[P(-0.40, -0.07, -0.10, -0.44, off=52),
       V(0.05, -0.17, 0.15, -0.02, yaw=-4, pitch=34),
       V(0.15, -0.38, 0.12, 0.42, yaw=-20, pitch=6),
       P(0.245, 0.575, -0.56, 0.56, yaw=-34, land=5, off=50, offt=0.17, ball_first=True)],
    L=[P(-0.05, 0.235, 0.14, 0.20, yaw=8, off=42, offt=0.15),
       V(0.33, 0.13, 0.08, 0.40, yaw=2, pitch=30),
       V(0.44, -0.10, 0.07, 0.66, yaw=-30, pitch=10),
       V(0.53, -0.07, 0.035, 0.80, yaw=-34, pitch=2)],
    runs=[run(0.67, "L", 0.22, 1.07, heading=40, speed=4.2)])
BALL = [(-0.3, 0.0, 0.16), (0.0, 0.0, 0.42), (0.40, 0.0, 0.80)] + roll(0.53, 0.0, 0.91, 42, 5.4)
TOUCHES = [T(0.53, "L", "out")]
HIPS = [(0.34, -0.17, 0.42, 14)]
CROUCH = [(-0.1, -0.03), (0.16, -0.06), (0.35, -0.17), (0.48, -0.14), (0.68, -0.05), (1.0, -0.02)]
CHEST = [(0.0, None), (0.18, (22, -8, 14)), (0.35, (27, -16, 28)), (0.48, (27, 4, 8)), (0.66, (25, 30, -17)), (0.88, None)]
PELVIS_ADD = [(0.08, (0, 0, 0)), (0.32, (2, -12, 6)), (0.50, (2, 6, 0)), (0.70, (2, 6, -2)), (0.9, (0, 0, 0))]
HEAD = [(0.0, None), (0.16, (12, -10, 8)), (0.34, (4, -24, 15)), (0.47, (24, 2, 4)), (0.62, (16, 28, -4)), (0.86, None)]
LOOK = [(0, 26), (0.5, 20), (0.86, -5)]
ARM_L = [(0.0, None), (0.20, (16, 48, -14, 66)), (0.35, (22, 66, -30, 58)), (0.48, (0, 50, -10, 66)), (0.66, None)]
ARM_R = [(0.0, None), (0.20, (-6, 46, -10, 74)), (0.35, (-20, 58, -20, 84)), (0.48, (-14, 38, 0, 88)), (0.70, None)]
