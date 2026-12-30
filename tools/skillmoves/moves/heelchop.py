"""Heel chop: at a run he steps past the ball with his left, and the right boot, coming through in front of it, chops it
with the heel behind that standing leg; he is already turning, and goes after it to his left. (SM1 #50, 8:22 to 8:32.)"""
from engine import P, V, T, run, feet, roll
NAME, LABEL, ORDER = "heelchop", "Heel chop", 13
GO, EXIT = 0.40, 98
DUR = 1.10
V_IN, V_OUT = (0.0, 3.4), (4.0, -0.5)
FACE = [(0.24, 0), (0.42, 26), (0.64, 82), (0.84, 98)]
FEET = feet(
    R=[P(-0.36, -0.12, -0.11, -0.40, off=60),
       V(-0.02, -0.33, 0.38, -0.18, yaw=-6, pitch=66),
       V(0.10, -0.44, 0.30, 0.26, yaw=-4, pitch=34),
       V(0.20, -0.46, 0.20, 0.66, yaw=14, pitch=8),
       V(0.2667, -0.36, 0.12, 0.80, yaw=44, pitch=0),       # past the ball and round its front
       V(0.3333, -0.21, 0.09, 0.76, yaw=66, pitch=-4),      # the inside of the heel meets it from the front
       V(0.3667, -0.17, 0.09, 0.72, yaw=70, pitch=-3),      # stays on it
       V(0.40, -0.10, 0.09, 0.68, yaw=74, pitch=-2),       # and chops it back behind him
       V(0.4333, 0.05, 0.10, 0.61, yaw=77, pitch=0),       # following it through
       V(0.50, 0.12, 0.18, 0.90, yaw=78, pitch=8),
       P(0.58, 0.74, 0.38, 1.05, yaw=80, land=3, off=56, offt=0.14, ball_first=True)],
    L=[P(-0.10, 0.05, 0.13, 0.12, yaw=8, off=50, offt=0.09),
       P(0.18, 0.54, 0.29, 0.66, yaw=12, land=-6, off=54, offt=0.13, turn=(40, 0.38, 0.54))],
    runs=[run(0.73, "L", 0.88, 0.74, heading=98, speed=4.3)])
BALL = [(-0.3, -0.17, -0.36), (0.0, -0.17, 0.15), (0.20, -0.18, 0.35), (0.3333, -0.19, 0.44)] + roll(0.40, -0.09, 0.32, 100, 3.7)
HIPS = [(0.20, 0.02, 0.52, 10), (0.36, 0.06, 0.66, 16), (0.50, 0.20, 0.74, 8)]
TOUCHES = [T(0.3333, "R", "heel"), T(0.40, "R", "heel")]
HOLD = [(0.3333, 0.40, "R", "boot")]
CROUCH = [(-0.1, -0.03), (0.12, -0.08), (0.34, -0.17), (0.54, -0.22), (0.74, -0.12), (1.0, -0.02)]
CHEST = [(-0.05, None), (0.12, (16, -22, 6)), (0.28, (24, -14, 6)), (0.42, (30, 40, -14)), (0.62, (32, 98, -16)), (0.88, None)]
PELVIS_ADD = [(0.0, (0, 0, 0)), (0.2, (0, 6, 0)), (0.36, (3, 20, 0)), (0.54, (5, -6, -4)), (0.80, (0, 0, 0))]
LOOK = [(0, 36), (0.36, 42), (0.52, 14), (0.70, -4)]
ARM_L = [(-0.05, None), (0.12, (24, 74, -18, 36)), (0.32, (4, 88, -14, 30)), (0.48, (-24, 54, 0, 96)), (0.62, (4, 40, 0, 108)), (0.84, None)]
ARM_R = [(-0.05, None), (0.12, (-34, 44, -4, 82)), (0.32, (-6, 70, -10, 50)), (0.48, (6, 84, -8, 36)), (0.62, (-20, 78, -6, 42)), (0.84, None)]
KNEE_R = [(0.20, 0), (0.33, 12), (0.42, 22), (0.60, 0)]
