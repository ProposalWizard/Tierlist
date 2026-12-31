"""Rainbow flick: the sole of the right boot stops the ball; he steps past it with the left and rolls it up the back of
that calf with the front of the right boot; then he hops and the left heel throws it up, past his right shoulder and over
whoever is in front of him. (How it is done: every coaching page tells it the same way. Written by hand like the rest.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "rainbow", "Rainbow flick", 17
GO, EXIT = 0.70, -6
PEEL = False
DUR = 1.40
V_IN, V_OUT = (0.0, 2.2), (0.0, 4.4)
FEET = feet(
    R=[P(-0.42, -0.12, -0.10, -0.24, off=50),
       V(-0.02, -0.16, 0.20, 0.06, yaw=-2, pitch=26),
       V(0.0667, -0.15, 0.30, 0.38, yaw=-2, pitch=6),
       V(0.1333, -0.13, 0.225, 0.54, yaw=-2, pitch=-2),     # the sole stops it
       V(0.20, -0.15, 0.27, 0.44, yaw=-2, pitch=4),
       V(0.28, -0.14, 0.26, 0.18, yaw=-2, pitch=26),
       V(0.36, -0.10, 0.10, 0.10, yaw=0, pitch=34),
       V(0.4333, -0.09, 0.10, 0.17, yaw=0, pitch=34),       # the front of the boot, from behind it
       V(0.5333, -0.15, 0.21, 0.24, yaw=0, pitch=40),       # and up the back of the other calf
       V(0.60, -0.27, 0.17, 0.26, yaw=-4, pitch=44),        # then out of the way
       V(0.68, -0.24, 0.16, 0.72, yaw=-6, pitch=24),
       P(0.75, 0.90, -0.20, 1.18, yaw=-6, land=4, off=54, ball_first=True)],
    L=[P(-0.12, 0.17, 0.16, 0.22, yaw=8, off=50, offt=0.13),
       V(0.25, 0.16, 0.20, 0.55, yaw=4, pitch=10),
       P(0.33, 0.60, 0.07, 0.82, yaw=2, land=-4, off=40, offt=0.10),
       V(0.6333, 0.08, 0.20, 0.82, yaw=2, pitch=60),
       V(0.70, 0.05, 0.42, 0.74, yaw=2, pitch=88),          # the heel throws it up
       V(0.80, 0.09, 0.34, 1.02, yaw=2, pitch=60)],
    runs=[run(0.91, "L", 0.06, 1.78, heading=0, speed=4.4)])
BALL = [(-0.3, -0.13, 0.22), (0.1333, -0.13, 0.50), (0.4333, -0.05, 0.497), (0.5333, 0.0, 0.50, 0.37), (0.62, 0.0, 0.48, 0.54), (0.70, -0.06, 0.45, 0.66), (2.06, -1.15, 7.7, 0.175)]
TOUCHES = [T(0.1333, "R", "sole"), T(0.4333, "R", "laces"), T(0.70, "L", "heel")]
CROUCH = [(-0.1, -0.05), (0.14, -0.08), (0.34, -0.10), (0.50, -0.12), (0.66, 0.0), (0.84, -0.08), (1.1, -0.02)]
CHEST = [(-0.05, None), (0.14, (14, -10, 6)), (0.40, (24, 4, 0)), (0.58, (28, 8, -8)), (0.72, (16, 10, -12)), (0.92, (14, 0, -4)), (1.1, None)]
LOOK = [(0, 38), (0.55, 40), (0.72, 0), (0.95, -26), (1.2, -10)]
ARM_L = [(-0.05, None), (0.16, (10, 60, -10, 50)), (0.45, (-6, 76, -10, 40)), (0.66, (24, 88, -14, 36)), (0.86, (6, 52, 0, 80)), (1.02, None)]
ARM_R = [(-0.05, None), (0.16, (-16, 50, -6, 70)), (0.45, (-16, 74, -10, 44)), (0.66, (-30, 86, -14, 40)), (0.86, (4, 50, 0, 84)), (1.02, None)]
