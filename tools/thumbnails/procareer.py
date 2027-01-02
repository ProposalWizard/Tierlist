"""Pro Career: your first walk out. One player from behind and low, the ball under his arm, a full ground under the lights in front of him."""
from stage import *
s = start(.1); world((.10, .16, .42), .30); r = np.random.default_rng(6); X = 0 if not WIDE else .95
# the pitch, mown in stripes
g1 = mat("g1", (.012, .10, .022), .8, .2); ground(g1, r=90, z=-.02); grass(-4.8, 4.8, -2.9, 6.5, step=.17, high=.04, green=((.015, .13, .022), (.045, .26, .04)), under=(.010, .05, .012))
m = bpy.data.materials.new("stripe"); stripe = mat("stripe", (.030, .19, .035), .8, .2)
for k in range(8): box(-40, 40, 7 + k * 5, 9.5 + k * 5, -.02, -.012, stripe)
white = mat("line", (.9, .92, .92), .6, .2); box(-40, 40, 6.9, 7.05, -.01, .004, white)
# the ground, full to the roof
crowd(power=1.15, R=44, H_=27, reps=6, base=-1.0, tint=(.75, .85, 1.25)); crowd(power=.9, R=40, H_=9, reps=7, base=-1.0, tint=(1.1, .9, .9))
for x, y, z in ((-24, 33, 23), (-9, 41, 25), (9, 41, 25), (24, 33, 23)):
    for a in range(5):
        for b in range(3): o = box(x + (a - 2) * 1.05 - .42, x + (a - 2) * 1.05 + .42, y, y + .1, z + b * 1.0 - .4, z + b * 1.0 + .4, glow("flood", (.88, .95, 1), 26)); o.visible_diffuse = False
    mist((x, y - 1, z + 1), 17, 15, (.70, .85, 1), .7, int(abs(x)), 1.0, 1.6); mist((x * .55, y * .55, z * .45), 5.5, 30, (.55, .75, 1), .35, int(abs(x)) + 3, .9, 1.2, rot=(math.pi / 2, 0, math.radians(0)))
mist((0, 24, 2.5), 60, 9, (.60, .75, 1), .55, 2, .9, 2.0); mist((-7, 16, 2.0), 12, 6, (1, .22, .08), .9, 5, 1.0, 2.6); mist((8, 18, 2.2), 12, 6, (1, .22, .08), .8, 7, 1.0, 2.6)
# him
k = Man("p1", dict(shirt=(.010, .07, .78), trim=(.95, .95, .97), shorts=(.93, .93, .95), socks=(.010, .07, .78), boots=(.95, .80, .10), num=10, num_at="back", num_col=(.96, .96, .98))); k.clip("walk_confident", .28)
A = k.at("RightArm"); HB = k.at("Hips"); BALL = np.array([-.335, -.02, HB[2] + .10]); k.reach("Right", BALL + np.array([-.085, -.075, -.055]), A + np.array([-.55, .5, -.3])); k.palm("Right", (.8, .35, .45), (.1, -1, -.15)); k.fingers("Right", 30, spread=10)
HB = k.at("Hips")      # mid stride, heel of the back foot coming up
k.reach("Left", HB + np.array([.10, -.34, -.80]), HB + np.array([.12, -1.2, -.3]), "leg"); k.reach("Right", HB + np.array([-.10, .36, -.74]), HB + np.array([-.12, -.8, -.5]), "leg"); k.rot("RightFoot", (1, 0, 0), 38); k.rot("LeftFoot", (1, 0, 0), -12)
A = k.at("LeftArm"); k.reach("Left", A + np.array([.20, .20, -.47]), A + np.array([.5, .7, -.3])); k.palm("Left", (-1, 0, 0), (.1, .1, -1)); k.fingers("Left", 30); k.look(k.at("Head") + np.array([.9, -3, .5]), .6, .5); lo = min(k.at("LeftToeBase")[2], k.at("RightToeBase")[2]); k.shift((0, 0, .035 - lo)); k.build((X, .35, 0), 180, 1.0)
b = np.array([X - BALL[0], .35 - BALL[1], BALL[2] + .035 - lo]); ball(b, .112, rot=(.4, .9, .2))
# the lights make his edge; a little light on his back
area((X - 2.6, 4.5, 3.6), (X, .3, 1.3), 1.0, 900, (.80, .92, 1)); area((X + 2.8, 4.2, 3.4), (X, .3, 1.3), 1.0, 900, (1, .88, .68)); area((X - 1.0, -3.4, 2.5), (X, .3, 1.2), 1.2, 62, (.80, .90, 1)); area((X + 1.3, -2.6, .7), (X, .3, 1.0), .8, 9, (1, .85, .7)); spot((X, 16, 13), (X, 0, 0), 9000, (.85, .94, 1), 30, .5)
pal = [glow("c%d" % i, c, 1.3) for i, c in enumerate(((1, .78, .15), (.95, .97, 1), (.10, .35, 1)))]
for i, q in enumerate(pal): bits(130, ((-7, .2, .3), (7, 13, 7)), (.022, .05), q, 9 + i, "shard", away=(X, .3, 1.4), near=.6)
bits(160, ((-2.5, -2, .1), (2.5, 3, 2.9)), (.002, .005), glow("dust", (.8, .9, 1), 5), 4)
if WIDE:
    c = cam((.45, -2.9, .30), (.10, 0, 1.17), 23, roll=-3, focus=3.2, f=3.2); title(c, ("PRO", "CAREER"), .06, .46, .37, 2.3, gap=.18, parts=(.56, 1), depth=.26, face=(1, 1, 1), glow_=.95, side=(.010, .07, .78))
else: cam((.30, -2.75, .30), (.03, 0, 1.17), 42, roll=-4, focus=3.1, f=3.2)
done()
