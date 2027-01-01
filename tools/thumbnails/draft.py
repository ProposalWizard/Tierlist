"""Draft: eleven players, eleven shirts, walking out of the dark at you."""
from stage import *
s = start(.1); world((.10, .05, .02), .10); GOLD = (1, .56, .14); r = np.random.default_rng(3)
fl = mat("floor", (.018, .015, .014), .16, .6); N, L = fl.node_tree.nodes, fl.node_tree.links; nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.3; nz.inputs["Detail"].default_value = 6; mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .4; mr.inputs[2].default_value = .65; mr.inputs[3].default_value = .06; mr.inputs[4].default_value = .42; L.new(nz.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], N["Principled BSDF"].inputs["Roughness"]); ground(fl)
K = dict
def man(head, x, y, kit, t, yaw=0, face=None, sub=1, k=1.0, hips=False, **o):
    m = Man(head, {**K(shorts=(.03, .03, .035), trim=(.9, .9, .9), boots=(.015, .015, .02)), **kit}, **o); m.clip("walk_confident", t); 
    if face: m.look((-x * .9, -4, 1.30), .95, .85); m.face(**face)
    for sd in ("Left", "Right"): m.fingers(sd, 42)
    if hips:                                                    # the captain, hands on hips
        for sd, sg in (("Left", 1), ("Right", -1)): m.reach(sd, m.at("Hips") + np.array([sg * .225, -.03, .10]), m.at(sd + "Arm") + np.array([sg * .6, .25, -.3])); m.palm(sd, (-sg, -.1, 0), (-sg * .25, -.75, -.62)); m.fingers(sd, 12, thumb=-20)
    m.build((x, y, 0), yaw, k, sub); return m
W_ = 1.12 if WIDE else .80
man("p3", 0, 0, K(shirt=(.72, .008, .016), trim=(1, .56, .05), shorts=(.045, .012, .12), socks=(.72, .008, .016), num=10, num_at="front", num_col=(1, .56, .05)), .10, 0, K(brow=-.75, smile=.45), hips=True)
man("p6", -1.02 * W_, .95, K(shirt=(.0, .34, .40), trim=(1, .30, .02), num=6, num_at="front", num_col=(1, .36, .04), shorts=(.02, .05, .07), socks=(.0, .34, .40)), .52, 7, K(brow=-.8))
man("p4", 1.02 * W_, .95, K(shirt=(.90, .90, .92), trim=(.62, .01, .25), shorts=(.0, .20, .24), socks=(.9, .9, .92), num=9, num_at="front", num_col=(.62, .01, .25)), .30, -7, K(brow=-.7))
man("p1", -2.0 * W_, 2.0, K(shirt=(.95, .62, .01), shorts=(.10, .02, .30), num=7, num_at="front", num_col=(.10, .02, .30)), .20, 8, K(brow=-.5), sub=0); man("p8", 2.0 * W_, 2.0, K(shirt=(.90, .25, .02), hoops=(.03, .03, .16)), .66, -8, K(brow=-.6), sub=0, hair=None)
for i, (h, x, y, c) in enumerate((("p5", -3.0, 3.1, (.35, .03, .5)), ("p7", 3.0, 3.1, (.95, .30, .01)), ("p2", -1.05, 3.1, (.02, .06, .35)), ("p3", 1.05, 3.1, (.45, .75, .92)), ("p1", -4.1, 4.3, (.5, .02, .05)), ("p6", 4.1, 4.3, (.7, .7, .7)))): man(h, x * W_, y, K(shirt=c), .13 * i, -x * 2.5, sub=0)
# gold light behind them, haze, and a hard key on the front three
for x in (-5.2, 5.2): spot((x, 9, 5.2), (0, -.4, .9), 9000, GOLD, 60, .5)
for x in (-1.6, 1.6): spot((x, 10, 6.5), (x * .2, 0, 1.2), 5500, (1, .70, .32), 50, .4)
spot((-2.6, -4.6, 3.8), (0, .3, 1.35), 1000 if WIDE else 620, (1, .93, .82), 34, .5, .8); area((3.2, -2.4, 1.2), (0, .3, 1.2), 1.2, 55, (.35, .5, 1))
for sg in (-1, 1): area((sg * 1.9, -.9, 2.3), (sg * 1.02 * W_, .95, 1.35), 1.0 * .8, 26, (1, .93, .84))
lamp = glow("lamp", (1, .78, .42), 26)
for i in range(-5, 6):
    for j in range(2): bpy.ops.mesh.primitive_uv_sphere_add(radius=.13, segments=16, ring_count=8, location=(i * .95, 12, 4.5 + j * .42 + .035 * i * i)); o = bpy.context.object; o.data.materials.append(lamp); o.visible_diffuse = False
mist((0, 11.5, 3.6), 22, 12, (1, .34, .04), .7, 1, 1.0, 2.0); mist((0, 5.2, 1.6), 15, 6, (1, .40, .07), .42, 4, .9, 3.0); mist((-1.5, 2.6, .35), 9, 2.2, (1, .50, .16), .55, 7, 1.1, 4.0); mist((2.2, 1.5, .25), 8, 1.5, (1, .5, .16), .35, 9, 1.0, 4.0)
sp = glow("spark", (1, .55, .12), 14); bits(150, ((-3, .3, 0), (3, 3, 3.2)), (.002, .0045), sp, 5)
for x0, x1, p in ((-5.5, -1.2, 1.5), (5.5, 1.2, 1.5), (-2.4, -3.4, 1.0), (2.4, 3.4, 1.0), (0, 0, 1.3)): beam((x0, 8.5, 7.5), (x1, 6.5, 0), .35, 3.2, (1, .50, .12), p, .55)
if WIDE: text("DRAFT", (0, 3.6, 2.12), 2.7, depth=.12, face=(1, .46, .06), side=(.20, .05, .005), glow_=.75, align="CENTER", spacing=1.05); cam((0, -2.45, .86), (0, 0, 1.50), 28, focus=2.45, f=6.3)
else: cam((.0, -1.36, 1.20), (0, 0, 1.43), 36, focus=1.36, f=5)
done()
