"""Step-over: the right boot goes up on the inside of the ball, over it and round the front, and lands wide; the whole
body sells right; then the outside of the left boot takes the ball away to the left. (Read off SM1 #7, 1:04 to 1:14.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "stepover", "Step-over", 1
GO, EXIT = 0.60, 34         # the moment he leaves, and which way (degrees to his left)
DUR = 1.14
V_IN, V_OUT = (0.0, 2.2), (2.35, 3.5)
FACE = [(0.34, 0), (0.64, 10), (0.90, 33)]
FEET = feet(
    R=[P(-0.40, -0.10, -0.11, -0.40, off=56),
       V(0.0, -0.09, 0.22, -0.02, yaw=2, pitch=44),
       V(0.0667, -0.06, 0.34, 0.26, yaw=8, pitch=26),       # up on the inside of the ball
       V(0.1333, -0.07, 0.43, 0.54, yaw=8, pitch=10),       # over it
       V(0.20, -0.26, 0.42, 0.76, yaw=-6, pitch=4),         # round the front of it
       V(0.2667, -0.52, 0.27, 0.86, yaw=-22, pitch=-2),
       P(0.3333, 0.63, -0.60, 0.84, yaw=-28, land=-4, off=50, offt=0.17)],
    L=[P(-0.05, 0.3333, 0.18, 0.24, yaw=9, off=44, offt=0.15),
       V(0.40, 0.14, 0.12, 0.34, yaw=-6, pitch=34),
       V(0.4667, -0.13, 0.09, 0.51, yaw=-30, pitch=16),
       V(0.5333, -0.23, 0.06, 0.68, yaw=-38, pitch=6),     # the outside of the boot meets it
       V(0.60, -0.13, 0.06, 0.80, yaw=-38, pitch=4)],      # and takes it away
    runs=[run(0.74, "L", 0.16, 1.30, heading=34, speed=4.2)])
BALL = [(-0.3, -0.20, 0.02), (0.0, -0.17, 0.42), (0.3333, -0.14, 0.76), (0.5333, -0.10, 0.94)] + roll(0.60, 0.00, 1.06, 37, 5.3)
TOUCHES = [T(0.5333, "L", "out"), T(0.60, "L", "out")]
HOLD = [(0.5333, 0.60, "L", "boot")]
HIPS = [(0.13, 0.07, None, 8), (0.40, -0.13, 0.49, 18)]
CROUCH = [(-0.1, -0.05), (0.14, -0.05), (0.36, -0.19), (0.54, -0.17), (0.76, -0.08), (1.08, -0.02)]
CHEST = [(0.0, None), (0.18, (24, -22, 12)), (0.36, (29, -36, 24)), (0.52, (28, -4, 4)), (0.68, (30, 40, -20)), (0.94, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.20, (2, 8, 2)), (0.36, (2, 6, 5)), (0.55, (3, 14, -2)), (0.70, (3, -8, -3)), (0.95, (0, 0, 0))]
LOOK = [(0, 36), (0.34, 34), (0.54, 32), (0.68, 6), (0.86, -5)]
ARM_L = [(-0.02, None), (0.18, (18, 74, -14, 44)), (0.35, (18, 84, -22, 38)), (0.5, (-14, 56, -8, 62)), (0.66, (-16, 46, 0, 100)), (0.78, (16, 34, 0, 112)), (0.92, None)]
ARM_R = [(-0.02, None), (0.18, (-28, 34, 0, 86)), (0.36, (-50, 68, -10, 78)), (0.52, (4, 56, -4, 74)), (0.68, (36, 42, 0, 92)), (0.9, None)]
KNEE_L = [(0.33, 0), (0.42, -22), (0.48, -14), (0.58, -10), (0.70, 0)]
