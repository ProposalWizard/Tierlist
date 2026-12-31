"""The man who bites on a step-over from a few metres off: he lunges on to the foot you sold him, an arm out after it, the
front knee takes his whole weight and the back leg trails; his head comes back to you first, then he has to push himself
all the way back. He is not beaten: he has lost a step. (Made going to his own left.)"""
from engine import P, V, run, feet
NAME, LABEL, ORDER = "bites", "Defender bites", 24
GO, EXIT = 0.74, 0
LOUD = True
DUR = 1.24
V_IN, V_OUT = (0.0, 0.5), (-0.3, 1.0)
FACE = [(0.04, 0), (0.30, 16), (0.52, 14), (0.82, 0)]
FEET = feet(
    R=[P(-0.30, 0.42, -0.21, -0.02, yaw=-6, off=40, offt=0.18, turn=(10, 0.10, 0.40)),
       V(0.50, -0.08, 0.10, 0.02, yaw=4, pitch=44),
       P(0.62, 1.02, 0.06, 0.10, yaw=0, land=4, ball_first=True, off=40, offt=0.14)],
    L=[P(-0.40, 0.04, 0.19, 0.02, yaw=10, off=30, offt=0.10),
       V(0.14, 0.42, 0.12, 0.10, yaw=16, pitch=14),
       P(0.25, 0.74, 0.76, 0.20, yaw=26, land=-6, off=48, offt=0.16, turn=(8, 0.50, 0.72)),
       V(0.83, 0.52, 0.10, 0.24, yaw=8, pitch=30),
       P(0.93, 1.40, 0.24, 0.36, yaw=4, land=-4, off=40)],
    runs=[])
BALL = [(-0.3, 0.1, 5.4), (0.34, 0.4, 4.6), (1.4, -0.4, 3.6)]
HIPS = [(0.0, 0.0, 0.04, 8), (0.36, 0.42, 0.16, 10), (0.56, 0.46, 0.17, 6), (0.84, 0.16, 0.18, 6)]
CROUCH = [(-0.1, -0.10), (0.12, -0.12), (0.28, -0.20), (0.44, -0.30), (0.60, -0.24), (0.86, -0.11), (1.2, -0.05)]
CHEST = [(-0.02, None), (0.14, (22, 10, -10)), (0.34, (32, 30, -24)), (0.48, (36, 10, -26)), (0.66, (28, -20, -8)), (0.90, (22, -6, 2)), (1.10, None)]
HEAD = [(-0.02, None), (0.14, (18, 12, -4)), (0.34, (24, 30, -10)), (0.48, (18, -20, -6)), (0.70, (14, -26, 0)), (0.95, (14, -6, 0)), (1.12, None)]
ARM_L = [(-0.02, None), (0.14, (16, 60, -8, 46)), (0.34, (34, 88, -14, 24)), (0.48, (20, 84, -10, 34)), (0.70, (-8, 72, -6, 54)), (0.95, None)]
ARM_R = [(-0.02, None), (0.14, (-6, 50, 0, 70)), (0.34, (-32, 66, -6, 62)), (0.50, (-6, 84, -10, 44)), (0.72, (18, 66, -8, 58)), (0.95, None)]
