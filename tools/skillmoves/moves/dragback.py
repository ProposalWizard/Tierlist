"""Drag-back: the sole of the right boot goes on top and pulls the ball back towards him with the weight low on the left
leg; then the outside of the same boot knocks it off to the right and the hips turn after it. (SM1 #13, 2:07 to 2:11.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "dragback", "Drag-back", 9
GO, EXIT = 0.60, -88
DUR = 1.22
V_IN, V_OUT = (0.0, 1.7), (-4.1, 0.15)
FACE = [(0.40, 0), (0.60, -22), (0.86, -84)]
FEET = feet(
    R=[P(-0.42, -0.12, -0.10, -0.24, off=50),
       V(-0.02, -0.17, 0.20, 0.06, yaw=-2, pitch=26),
       V(0.0667, -0.19, 0.299, 0.42, yaw=-2, pitch=6),
       V(0.1333, -0.19, 0.225, 0.58, yaw=-2, pitch=-2),     # the sole is on top of the ball
       V(0.2333, -0.205, 0.265, 0.38, yaw=-3, pitch=3),
       V(0.3333, -0.22, 0.235, 0.22, yaw=-4, pitch=5),     # and has pulled it back
       V(0.3667, -0.20, 0.304, 0.16, yaw=-6, pitch=6),
       V(0.41, -0.03, 0.219, 0.06, yaw=-10, pitch=14),
       V(0.4667, 0.00, 0.14, -0.06, yaw=-14, pitch=12),
       V(0.5333, 0.00, 0.06, 0.05, yaw=-16, pitch=4),      # the outside of it meets the ball
       V(0.60, -0.17, 0.06, 0.08, yaw=-30, pitch=2),       # and knocks it off to the right
       P(0.71, 0.89, -0.47, 0.00, yaw=-78, land=-4, off=54, offt=0.15)],
    L=[P(-0.12, 0.79, 0.19, 0.22, yaw=10, off=54, offt=0.20, turn=-34, wide=0.10)],
    runs=[run(0.94, "L", -1.05, 0.19, heading=-88, speed=4.2)])
BALL = [(-0.3, -0.19, 0.24), (0.1333, -0.19, 0.53), (0.3333, -0.22, 0.32), (0.5333, -0.24, 0.10)] + roll(0.60, -0.40, 0.09, -91, 5.2)
TOUCHES = [T(0.1333, "R", "sole"), T(0.3333, "R", "sole"), T(0.5333, "R", "out"), T(0.60, "R", "out")]
HOLD = [(0.5333, 0.60, "R", "boot")]
HIPS = [(0.28, 0.08, 0.10, 8), (0.52, 0.04, 0.10, 8)]
CROUCH = [(-0.1, -0.04), (0.13, -0.08), (0.36, -0.10), (0.56, -0.17), (0.76, -0.11), (1.06, -0.02)]
CHEST = [(-0.05, None), (0.13, (24, -20, 10)), (0.33, (15, 8, -2)), (0.52, (30, 14, 2)), (0.68, (32, -62, 22)), (0.88, (30, -92, 10)), (1.05, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.14, (0, 8, 2)), (0.34, (4, -8, 0)), (0.56, (4, -20, 2)), (0.74, (4, 10, 2)), (0.95, (0, 0, 0))]
LOOK = [(0, 38), (0.56, 40), (0.74, 10), (0.94, -5)]
ARM_L = [(-0.05, None), (0.14, (18, 78, -12, 38)), (0.33, (12, 84, -12, 36)), (0.54, (14, 62, -14, 54)), (0.7, (6, 80, -8, 38)), (0.92, None)]
ARM_R = [(-0.05, None), (0.14, (-26, 40, -6, 82)), (0.33, (-20, 46, -10, 80)), (0.66, (-14, 48, 0, 98)), (0.8, (16, 34, 0, 110)), (0.9400000000000001, None)]
