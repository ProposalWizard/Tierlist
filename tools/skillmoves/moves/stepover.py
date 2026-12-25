"""Step-over: the right boot goes round the front of the ball from the inside to the outside and lands wide, the whole
body sells right, and the outside of the left boot takes it away to the left. (Read off SM1 #7, 1:04 to 1:14.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "stepover", "Step-over", 1
GO, EXIT = 0.655, 34        # the moment he leaves, and which way (degrees to his left)
DUR = 1.20
V_IN, V_OUT = (0.0, 2.2), (2.35, 3.5)
FACE = [(0.40, 0), (0.70, 10), (0.96, 33)]
FEET = feet(
    R=[P(-0.40, -0.06, -0.10, -0.42, off=55),
       V(0.06, -0.09, 0.18, 0.02, yaw=2, pitch=40),
       V(0.16, -0.02, 0.265, 0.45, yaw=8, pitch=14),        # up and in over the back of the ball
       V(0.24, 0.05, 0.22, 0.84, yaw=0, pitch=2),         # round the front of it
       V(0.325, -0.22, 0.13, 0.98, yaw=-24, pitch=-2),
       P(0.42, 0.71, -0.50, 0.86, yaw=-26, land=-4, off=50, offt=0.17)],
    L=[P(-0.05, 0.40, 0.14, 0.24, yaw=9, off=44, offt=0.17),
       V(0.48, 0.12, 0.09, 0.50, yaw=-6, pitch=30),
       V(0.57, -0.12, 0.07, 0.80, yaw=-34, pitch=8),
       V(0.655, -0.08, 0.035, 0.94, yaw=-38, pitch=2)],    # the outside of the boot meets it
    runs=[run(0.80, "L", 0.17, 1.30, heading=34, speed=4.2)])
BALL = [(-0.3, -0.02, 0.10), (0.0, -0.02, 0.40), (0.40, -0.02, 0.80)] + roll(0.655, -0.02, 1.06, 37, 5.3)
TOUCHES = [T(0.655, "L", "out")]
HIPS = [(0.47, -0.10, 0.62, 14)]
CROUCH = [(-0.1, -0.03), (0.22, -0.05), (0.47, -0.14), (0.62, -0.12), (0.82, -0.05), (1.15, -0.02)]
CHEST = [(0.10, None), (0.30, (24, -10, 10)), (0.47, (29, -22, 22)), (0.61, (27, 2, 6)), (0.78, (25, 28, -15)), (1.0, None)]
PELVIS_ADD = [(0.20, (0, 0, 0)), (0.42, (2, -9, 4)), (0.62, (2, 6, 0)), (0.85, (2, 6, -2)), (1.05, (0, 0, 0))]
LOOK = [(0, 26), (0.28, 27), (0.44, 9), (0.61, 25), (0.76, 12), (0.98, -5)]
ARM_L = [(0.06, None), (0.28, (8, 60, -14, 58)), (0.44, (4, 80, -22, 40)), (0.57, (-10, 58, -8, 58)), (0.78, None)]
ARM_R = [(0.06, None), (0.26, (-24, 30, 0, 82)), (0.46, (-46, 46, -10, 90)), (0.61, (-12, 34, 4, 86)), (0.84, None)]
