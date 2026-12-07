from fig3d_snap import pose
RUN1 = pose(pitch=14, Lf=38, Lk=22, Rf=-28, Rk=75, aLf=-35, aLe=-70, aRf=40, aRe=-80, aLab=8, aRab=8)
RUN2 = pose(pitch=14, Rf=38, Rk=22, Lf=-28, Lk=75, aRf=-35, aRe=-70, aLf=40, aLe=-80, aLab=8, aRab=8)
# Cunha: plant wide, lean away, strike, standing foot slides out, down
C_PLANT = pose(pitch=6, roll=18, Lf=18, Lab=14, Lk=18, Rf=-42, Rk=95, aLf=10, aLab=60, aLe=-20, aRf=35, aRab=20, aRe=-40)
C_STRIKE = pose(pitch=-2, roll=26, Lf=8, Lab=18, Lk=22, Rf=58, Rab=-8, Rk=8, aLf=-10, aLab=75, aLe=-10, aRf=-25, aRab=35, aRe=-30)
C_SLIDE = pose(pitch=-10, roll=36, Lf=22, Lab=40, Lk=12, Rf=70, Rab=-4, Rk=25, aLf=-20, aLab=80, aLe=-10, aRf=-10, aRab=40, aRe=-40)
C_DOWN = pose(pitch=-38, roll=30, Lf=78, Lab=20, Lk=10, Rf=70, Rab=-6, Rk=45, aLf=-50, aLab=40, aLe=-20, aRf=-30, aRab=30, aRe=-50)
# Mbappe: same strike, but he goes up and over the ball, lands on his shooting foot and runs on
M_PLANT = pose(pitch=12, roll=8, Lf=14, Lab=6, Lk=20, Rf=-45, Rk=100, aLf=20, aLab=45, aLe=-30, aRf=30, aRab=15, aRe=-50)
M_STRIKE = pose(pitch=10, roll=10, Lf=-14, Lab=6, Lk=35, Rf=55, Rk=10, aLf=-10, aLab=55, aLe=-20, aRf=-30, aRab=25, aRe=-40, air=0.12)
M_LAND = pose(pitch=16, roll=4, Rf=18, Rk=28, Lf=-48, Lk=85, aRf=-35, aRe=-70, aLf=40, aLe=-80, aLab=20, aRab=10)
# keeper
K_SET = pose(pitch=18, Lf=8, Lab=16, Lk=40, Rf=8, Rab=16, Rk=40, aLf=30, aLab=35, aLe=-40, aRf=30, aRab=35, aRe=-40)
K_DIVE_L = pose(pitch=0, roll=72, Lf=10, Lab=10, Rf=0, Rab=25, Rk=20, aLf=10, aLab=170, aRf=10, aRab=150, air=0.35)
# ---- v7 (build7.py only; build.py does not use these). Extra keys aLy / aRy turn a forearm across the body (build7.skeleton7).
# Cunha's strike for v7: body leans further over to his left, standing foot under him, so the line down from his centre lands
# OUTSIDE the standing foot (measured in build7: centre about 0.17 m outside the foot).
C_STRIKE_W = pose(pitch=-2, roll=38, Lf=8, Lab=6, Lk=22, Rf=58, Rab=-8, Rk=8, aLf=-10, aLab=75, aLe=-10, aRf=-25, aRab=35, aRe=-30)
# keeper side-shuffle: feet off the grass on the hop (build7 adds the hop height and the side step)
K_SHUF_A = pose(pitch=16, Lf=6, Lab=24, Lk=34, Rf=10, Rab=8, Rk=44, aLf=30, aLab=40, aLe=-40, aRf=30, aRab=35, aRe=-40)
K_SHUF_B = pose(pitch=16, Lf=10, Lab=8, Lk=44, Rf=6, Rab=24, Rk=34, aLf=30, aLab=35, aLe=-40, aRf=30, aRab=40, aRe=-40)
# grey striker putting the brakes on (one big braking step)
G_BRAKE = pose(pitch=-6, Lf=24, Lk=8, Rf=-14, Rk=40, aLf=-15, aRf=20, aLe=-40, aRe=-40, aLab=14, aRab=14)
# Mbappe's celebration: arms folded over the chest, standing tall (aLy/aRy fold the forearms across)
M_FOLD = dict(pose(pitch=-4, Lf=2, Lab=7, Rf=2, Rab=7, aLf=38, aLab=10, aLe=52, aRf=44, aRab=10, aRe=46), aLy=78.0, aRy=78.0)
# Cunha's surf: knees bent, feet wide, arms out wide for balance, a little tilt like riding a board
C_SURF = pose(pitch=12, roll=8, Lf=32, Lab=26, Lk=62, Rf=32, Rab=26, Rk=62, aLf=4, aLab=88, aLe=-8, aRf=4, aRab=80, aRe=-14)
C_CROUCH = pose(pitch=40, Lf=70, Lab=12, Lk=110, Rf=40, Rab=10, Rk=90, aLf=30, aLab=30, aLe=-40, aRf=30, aRab=30, aRe=-40)
