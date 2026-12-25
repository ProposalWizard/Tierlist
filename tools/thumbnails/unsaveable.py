"""Unsaveable: the ball into the top corner, the keeper a fingertip short."""
from stage import *; from stands import stands
start(.1); world((.05, .12, .5), .12); LIME = (.42, 1, .02)
goal(tape=LIME, power=.9, deep=.85, cord=.0032, pitch=.14)
z0 = 2.67 * 2 / 3; hot = glow("hot", LIME, .55); o = obj("cell", mesh("c", [(.62, .80, z0 + .05), (1.76, .80, z0 + .05), (1.76, .80, 2.62), (.62, .80, 2.62)], [(0, 1, 2, 3)]), hot); n = hot.node_tree; mx, tr = n.nodes.new("ShaderNodeMixShader"), n.nodes.new("ShaderNodeBsdfTransparent"); mx.inputs[0].default_value = .30; n.links.new(tr.outputs[0], mx.inputs[1]); n.links.new(n.nodes["Principled BSDF"].outputs[0], mx.inputs[2]); n.links.new(mx.outputs[0], n.nodes["Material Output"].inputs[0])     # the one square he cannot get to
B = np.array([1.37, -1.02, 2.27]); aim = np.array([.80, -.42, .42]); aim /= np.linalg.norm(aim)
k = Man("p1", dict(shirt=(1, .085, .003), shorts=(.012, .014, .022), trim=(.012, .014, .022), socks=(1, .085, .003), boots=(.55, 1, .02), num=1, num_at="front"), long_sleeves=True, gloves=(.80, .86, .92)); k.clip("dive_left_high", .46)
k.all((0, 1, 0), -26); k.all((0, 0, 1), -24)
wrist = B - aim * .345 + np.array([-.02, .03, -.05]); k.shift(wrist - aim * .505 - k.at("LeftArm"))
k.reach("Left", wrist, k.at("LeftArm") + np.array([0, .8, .3])); k.palm("Left", (.35, -1, .35), aim); k.fingers("Left", 4, spread=17, thumb=-14)
k.reach("Right", k.at("RightArm") + np.array([.22, -.30, .30]), k.at("RightArm") + np.array([-.2, .1, -.9])); k.palm("Right", (.5, -.8, .3), (.6, -.3, .75)); k.fingers("Right", 18, spread=16)
k.look(B + np.array([-.05, -.65, .0]), .85); k.face(open=.85, wide=.4, brow=.9, eyes=1.0); k.build()
ball(B, .14, rot=(.5, .9, .3), sub=6); streaks(B, B + np.array([1.0, -.55, -1.25]), 30, .13, LIME, 2.6, .0045)
crowd(power=1.1, R=22, H_=17, reps=4, base=-.8, turn=0)
g = mat("ground", (.006, .045, .006), .7, .2); obj("ground", mesh("gr", [(-22, -8, 0), (22, -8, 0), (22, 24, 0), (-22, 24, 0)], [(0, 1, 2, 3)]), g)
area((-5, 7, 7), (.6, 0, 1.8), 1.0, 4200, (.50, .74, 1)); area((6, 6, 6.5), (.6, 0, 1.8), 1.0, 3800, (.55, .78, 1))      # floodlights behind him
area((-1.2, -4.2, 3.9), (.8, 0, 1.9), .9, 250, (1, .93, .84)); area((3.4, -2.6, .6), (1, -.5, 2), .8, 70, (.4, 1, .1))    # one from the front, lime bounce
bits(300, ((-1, -2.0, .8), (3, .4, 3.2)), (.002, .006), water(), 3, away=(B[0] - .1, B[1] - .8, B[2] - .5), near=.45)
if WIDE:
    c = cam((.80, -2.60, 1.62), (.36, 0, 2.12), 23.5, roll=-5, focus=1.45, f=7)
    text("UNSAVEABLE", fixed(c, .03, .955, 1.12), .352, (0, 5, 3), depth=.30, face=(.42, 1, .02), side=(.004, .030, .012), glow_=.35, parent=c)
else: cam((1.02, -2.42, 1.62), (.86, 0, 2.23), 39, roll=-6, focus=1.4, f=7)
done()
