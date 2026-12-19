"""v55 poses (fig3d convention: pitch + tips forward, roll + tips to his left, Lf/Rf hip flex forward, Lab/Rab abduct,
Lk/Rk knee bend, aXf arm forward, aXab arm out, aXe elbow, air = lift off the grass)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/../../v32-raphinha-explainer/long")
from fig3d_snap import pose
STAND = pose(Lk=6, Rk=6, Lf=3, Rf=3, Lab=6, Rab=6, aLab=10, aRab=10, aLe=-12, aRe=-12)
# the centre outside the feet: both legs swung to his left, body leaning right, about to step
TIP = pose(roll=-24, Lab=4, Rab=-26, Lf=4, Rf=4, Lk=8, Rk=4, aLab=60, aRab=30, aLe=-20, aRe=-20)
TIP_FALL = pose(roll=-58, Lab=-6, Rab=-34, Lf=10, Rf=6, Lk=20, Rk=10, aLab=95, aRab=70, aLe=-10, aRe=-10)
# a lunge to reach a ball (block / stretch pass): front leg straight out, body low and forward
LUNGE = pose(pitch=34, Lf=78, Lk=6, Rf=-38, Rk=48, aLf=-30, aLab=40, aLe=-20, aRf=50, aRab=30, aRe=-30)
LUNGE_SAFE = pose(pitch=20, Lf=52, Lk=24, Rf=-20, Rk=40, aLf=-20, aLab=30, aLe=-30, aRf=30, aRab=25, aRe=-40)
LUNGE_DOWN = pose(pitch=12, roll=20, Lf=88, Lk=4, Rf=60, Rk=80, aLf=10, aLab=60, aLe=-10, aRf=60, aRab=50, aRe=-30)
# leaning into a sharp cut at speed (turning to his left): low, body tilted in, outside (right) leg wide
CUT_LEAN = pose(pitch=18, roll=30, Lf=30, Lk=58, Lab=4, Rf=-6, Rk=40, Rab=30, aLf=10, aLab=30, aLe=-40, aRf=20, aRab=70, aRe=-30)
CUT_SLIP = pose(pitch=-2, roll=52, Lf=40, Lk=40, Lab=10, Rf=10, Rk=6, Rab=52, aLf=-10, aLab=60, aLe=-20, aRf=10, aRab=100, aRe=-20)
CUT_DOWN = pose(pitch=-18, roll=76, Lf=50, Lk=60, Lab=10, Rf=30, Rk=30, Rab=30, aLf=-20, aLab=40, aLe=-40, aRf=30, aRab=110, aRe=-20)
# overhead kick: jump back, upside down, land flat
OH_JUMP = pose(pitch=-55, Lf=45, Lk=70, Rf=100, Rk=30, aLf=-20, aLab=70, aRf=-20, aRab=70, air=0.55)
OH_KICK = pose(pitch=-105, Lf=50, Lk=50, Rf=170, Rk=4, aLf=-30, aLab=85, aLe=-10, aRf=-30, aRab=85, aRe=-10, air=0.95)
OH_LAND = pose(pitch=-92, Lf=70, Lk=60, Rf=60, Rk=40, aLf=-10, aLab=80, aRf=-10, aRab=80)
# penalty: slow run-up, plant (left foot), the standing foot slides forward, he sits down
P_PLANT = pose(pitch=6, roll=10, Lf=14, Lk=18, Lab=6, Rf=-45, Rk=95, aLf=15, aLab=50, aLe=-30, aRf=30, aRab=20, aRe=-50)
P_SLIP = pose(pitch=-30, roll=6, Lf=58, Lk=2, Lab=6, Rf=35, Rk=30, aLf=40, aLab=60, aLe=-20, aRf=40, aRab=50, aRe=-20)
P_SIT = pose(pitch=-48, Lf=80, Lk=20, Lab=10, Rf=70, Rk=60, Rab=10, aLf=-40, aLab=30, aLe=-20, aRf=-40, aRab=30, aRe=-20)
P_HEAD = pose(pitch=40, Lf=90, Lk=110, Rf=90, Rk=110, Lab=14, Rab=14, aLf=80, aLab=20, aLe=-120, aRf=80, aRab=20, aRe=-120)   # sitting, head in hands
# lying on his side after a pass, pointing for it back
LIE_POINT = pose(pitch=-88, Lf=86, Lk=24, Rf=80, Rk=40, aLf=-10, aLab=70, aLe=-10, aRf=-150, aRab=10, aRe=0)
# stretched out face-down on the grass after reaching for a ball (the v55 hook, 17 Dec)
LUNGE_FLAT = pose(pitch=84, Lf=-72, Lk=10, Lab=8, Rf=-82, Rk=30, Rab=10, aLf=170, aLab=20, aLe=-8, aRf=150, aRab=35, aRe=-25)   # legs measured from upright, so they swing back with the body
# v5 opening (18 Dec 2026): a slide tackle: sat on his hip, leading (left) leg straight out along the grass, the other bent with the
# knee a little bent, body leaning back; then flat on his back. Legs are measured from upright (pitch turns only the body), as LUNGE_FLAT
SLIDE = pose(pitch=-50, roll=8, Lf=86, Lk=2, Lab=6, Rf=80, Rk=26, Rab=14, aLf=-30, aLab=40, aLe=-6, aRf=30, aRab=36, aRe=-40)
SLIDE_END = pose(pitch=-84, roll=10, Lf=88, Lk=4, Lab=8, Rf=84, Rk=22, Rab=12, aLf=-20, aLab=80, aLe=-10, aRf=-10, aRab=70, aRe=-20)
