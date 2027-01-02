"""Cup Run's hand of cards: six little pictures of made-up players, each rendered on its own for the face of a foil card.
python cupcards.py FOLDER   writes FOLDER/card0.png ... once; cuprun.py reads them from CARDS=FOLDER."""
import sys, os
OUT_ = sys.argv[1]; os.makedirs(OUT_, exist_ok=True); sys.argv = ["x", "square", "", "420", os.environ.get("SPP", "32")]
from stage import *
W1, N1 = (.90, .88, .84), (.03, .025, .05)
CARDS = [  # head, clip, moment, turn, kit, face
    ("p3", "celebrate_roar", .45, 18, dict(shirt=W1, trim=(.65, .01, .03), shorts=N1, num=9, num_at="front", num_col=(.65, .01, .03)), dict(brow=-.9, open=.9, wide=1)),
    ("p6", "celebrate_fist", .50, -20, dict(shirt=(.02, .30, .15), trim=W1, shorts=N1, num=8, num_at="front"), dict(brow=-.6, smile=.9)),
    ("p4", "walk_confident", .30, 22, dict(shirt=(.02, .05, .30), trim=W1, shorts=N1, num=7, num_at="front"), dict(brow=-.7, smile=.7)),
    ("p5", "point", .55, -14, dict(shirt=(.70, .02, .25), trim=W1, shorts=N1, num=11, num_at="front"), dict(brow=.5, open=.6, wide=1)),
    ("p1", "celebrate_pump", .45, 14, dict(shirt=W1, trim=(.02, .10, .6), shorts=(.02, .10, .6), num=10, num_at="front", num_col=(.02, .10, .6)), dict(brow=-.5, open=.7, wide=1)),
    ("p2", "walk_confident", .55, -20, dict(shirt=(.20, .03, .55), trim=(1, .6, .05), shorts=N1, num=4, num_at="front", num_col=(1, .6, .05)), dict(brow=-.8, smile=.6)),
]
for i, (h, c, t, yaw, k, f) in enumerate(CARDS):
    s = start(.25, clear=True); s.render.resolution_y = 560; world((.5, .55, .7), .5); m = Man(h, k); m.clip(c, t); m.look((-math.sin(math.radians(yaw)) * 3, -4, 1.5), .9, .7); m.face(**f); [m.fingers(sd, 35) for sd in ("Left", "Right")]; m.build((0, 0, 0), yaw)
    area((-1.6, -2.6, 2.6), (0, 0, 1.4), .8, 130, (1, .95, .88)); area((2.2, 1.6, 2.2), (0, 0, 1.4), .8, 260, (.7, .85, 1)); area((-2.2, 1.6, 1.8), (0, 0, 1.4), .8, 180, (1, .8, .5))
    cam((0, -2.9, 1.3), (0, 0, 1.40), 92); kit.render(f"{OUT_}/card{i}.png"); print("card", i, flush=True)
