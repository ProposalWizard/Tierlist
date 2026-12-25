"""Drag-back: the sole of the right boot goes on top and pulls the ball back towards him with the weight low on the left
leg; then the outside of the same boot knocks it off to the right and the hips turn after it. (SM1 #13, 2:07 to 2:11.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "dragback", "Drag-back", 9
GO, EXIT = 0.54, -88
DUR = 1.22
V_IN, V_OUT = (0.0, 1.7), (-4.1, 0.15)
FACE = [(0.40, 0), (0.60, -22), (0.86, -84)]
FEET = feet(
    R=[P(-0.42, -0.12, -0.10, -0.24, off=50),
       V(-0.03, -0.13, 0.20, 0.06, yaw=-2, pitch=26),
       V(0.07, -0.14, 0.28, 0.46, yaw=-2, pitch=4),
       V(0.13, -0.14, 0.223, 0.58, yaw=-2, pitch=2),      # the sole is on top of the ball
       V(0.32, -0.17, 0.223, 0.19, yaw=-4, pitch=5),      # and has pulled it back
       V(0.40, -0.10, 0.20, 0.00, yaw=-8, pitch=14),
       V(0.47, -0.04, 0.09, -0.01, yaw=-14, pitch=8),
       V(0.54, -0.05, 0.045, 0.09, yaw=-18, pitch=2),     # the outside of it knocks the ball off to the right
       V(0.60, -0.22, 0.08, 0.10, yaw=-40, pitch=2),
       P(0.70, 0.89, -0.56, -0.01, yaw=-78, land=-4, off=54, offt=0.15)],
    L=[P(-0.12, 0.79, 0.15, 0.22, yaw=10, off=54, offt=0.20, turn=-34, wide=0.10)],
    runs=[run(0.94, "L", -1.10, 0.19, heading=-88, speed=4.2)])
BALL = [(-0.3, -0.14, 0.24), (0.13, -0.14, 0.53), (0.32, -0.17, 0.34)] + roll(0.54, -0.22, 0.09, -92, 5.0)
TOUCHES = [T(0.13, "R", "sole"), T(0.54, "R", "out")]
HIPS = [(0.28, 0.08, 0.10, 8), (0.52, 0.04, 0.10, 8)]
CROUCH = [(-0.1, -0.04), (0.13, -0.08), (0.34, -0.17), (0.54, -0.17), (0.76, -0.11), (1.06, -0.02)]
CHEST = [(-0.05, None), (0.13, (17, -6, 3)), (0.32, (30, -6, -4)), (0.52, (26, -16, 8)), (0.68, (26, -48, 18)), (0.88, (27, -84, 10)), (1.05, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.14, (-4, -6, 0)), (0.34, (4, 0, 0)), (0.56, (2, -10, 3)), (0.9, (0, 0, 0))]
LOOK = [(0, 26), (0.52, 32), (0.74, 16), (1.0, -5)]
ARM_L = [(-0.05, None), (0.14, (14, 58, -10, 52)), (0.33, (16, 76, -10, 40)), (0.54, (22, 60, -14, 50)), (0.76, None)]
ARM_R = [(-0.05, None), (0.14, (-10, 48, -6, 66)), (0.33, (4, 58, -14, 58)), (0.54, (-20, 56, -6, 66)), (0.76, None)]
