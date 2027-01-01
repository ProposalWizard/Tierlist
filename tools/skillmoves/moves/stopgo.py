"""Stop and go: the sole of the right boot comes down on the ball and kills it, his chest up, arms out, the whole of him
stopped; whoever ran with him runs on; then he lets it roll, steps up to it and the left foot pushes it on and he is away."""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "stopgo", "Stop and go", 18
GO, EXIT = 0.60, 0
DUR = 1.16
V_IN, V_OUT = (0.0, 2.1), (0.0, 4.3)
FEET = feet(
    R=[P(-0.42, -0.12, -0.10, -0.24, off=50),
       V(-0.02, -0.17, 0.20, 0.06, yaw=-2, pitch=26),
       V(0.0667, -0.18, 0.30, 0.42, yaw=-2, pitch=6),
       V(0.1333, -0.17, 0.225, 0.58, yaw=-2, pitch=-2),     # the sole is on top of the ball
       V(0.2333, -0.17, 0.222, 0.575, yaw=-3, pitch=0),
       V(0.3333, -0.17, 0.225, 0.59, yaw=-4, pitch=2),      # and stays there: it is dead
       V(0.40, -0.27, 0.28, 0.68, yaw=-4, pitch=8),
       P(0.51, 0.77, -0.24, 0.93, yaw=-6, land=5, off=54, ball_first=True)],
    L=[P(-0.12, 0.41, 0.17, 0.24, yaw=8, off=48, offt=0.17),
       V(0.4667, 0.16, 0.11, 0.30, yaw=2, pitch=40),
       V(0.5333, 0.11, 0.09, 0.48, yaw=0, pitch=28),
       V(0.60, 0.08, 0.06, 0.70, yaw=0, pitch=18),          # the front of the left pushes it on
       V(0.6667, 0.09, 0.10, 0.98, yaw=2, pitch=8)],
    runs=[run(0.76, "L", 0.09, 1.42, heading=0, speed=(3.9, 4.8))])
BALL = [(-0.3, -0.17, 0.26), (0.1333, -0.17, 0.54), (0.3333, -0.17, 0.55), (0.53, 0.05, 0.86)] + roll(0.60, 0.07, 0.97, 0, 6.2)
TOUCHES = [T(0.1333, "R", "sole"), T(0.3333, "R", "sole"), T(0.60, "L", "laces")]
CROUCH = [(-0.1, -0.04), (0.13, -0.07), (0.34, -0.07), (0.56, -0.15), (0.78, -0.12), (1.06, -0.02)]
CHEST = [(-0.05, None), (0.13, (2, -14, 8)), (0.34, (-2, -4, 2)), (0.52, (18, 14, 0)), (0.70, (28, -10, 0)), (0.90, (26, 0, 0)), (1.05, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.14, (-4, 8, 2)), (0.34, (-4, 2, 0)), (0.56, (4, -8, 0)), (0.74, (4, 6, 0)), (0.95, (0, 0, 0))]
LOOK = [(0, 38), (0.36, 30), (0.56, 34), (0.74, 6), (0.94, -5)]
ARM_L = [(-0.05, None), (0.14, (12, 80, -12, 40)), (0.34, (6, 78, -12, 40)), (0.56, (30, 50, -8, 80)), (0.74, (-34, 36, 0, 96)), (0.92, None)]
ARM_R = [(-0.05, None), (0.14, (-16, 72, -8, 50)), (0.34, (-10, 76, -10, 46)), (0.56, (-34, 44, 0, 90)), (0.74, (34, 34, 0, 104)), (0.92, None)]
