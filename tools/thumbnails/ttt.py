"""Tic Tac Toe: he slams the winning X into the board, straight at you."""
from stage import *
s = start(.05); world((.10, .02, .35), .35); PINK, GOLD, VIO = (.90, .0, .13), (1, .50, .01), (.35, .10, 1)
G = np.array([0, -.66, 1.50]); S = .46; D = .075                      # the board: centre, one square, thickness
fr = mat("frame", (.30, .16, .95), .12, .6, coat=1, emit=(.30, .08, 1), power=.55); edge = glow("edge", (.62, .36, 1), 1.5)
R = bpy.data.objects.new("board", None); s.collection.objects.link(R); R.location = G; R.rotation_euler = (math.radians(-4), 0, math.radians(-13 if not WIDE else -16))
def put(o, x=0, z=0, y=0): o.parent = R; o.matrix_parent_inverse.identity(); o.location = (x, y, z); return o
def bar(w, h, x, z): o = put(box(-w / 2, w / 2, -D / 2, D / 2, -h / 2, h / 2, fr, .016), x, z); q = put(box(-w / 2 + .012, w / 2 - .012, -.004, .004, -h / 2 + .012, h / 2 - .012, edge), x, z, -D / 2 - .001)
for k in (-1.5, 1.5): bar(.046, S * 3 + .046, k * S, 0); bar(S * 3 + .046, .046, 0, k * S)
for k in (-.5, .5):                                                   # the inside lines; the ones round his shoulders are smashed, only stubs left
    for j in (-1, 0, 1):
        if j == 0: bar(.046, .13, k * S, S / 2 - .07); bar(.046, .06, k * S, -S / 2 + .02)
        else: bar(.046, S - .046, k * S, j * S)
        if j == 0 and k < 0: bar(.09, .046, -S / 2 + .02, k * S); bar(.09, .046, S / 2 - .02, k * S)
        else: bar(S, .046, j * S, k * S)
gl = mat("pane", (.5, .3, 1), .05, .6); N, L = gl.node_tree.nodes, gl.node_tree.links; t = N.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (.62, .48, .95, 1); m = N.new("ShaderNodeMixShader"); m.inputs[0].default_value = .16; L.new(t.outputs[0], m.inputs[1]); L.new(N["Principled BSDF"].outputs[0], m.inputs[2]); L.new(m.outputs[0], N["Material Output"].inputs[0])
def x_(cx, cz, y=0, k=1.0, hot=.12, turn=0, tilt=(0, 0)):
    m = mat("X", PINK, .15, .5, coat=1, emit=PINK, power=hot); o = [put(box(-.205, .205, -.05, .05, -.05, .05, m, .028), cx, cz, y) for _ in (0, 1)]
    for q, a in zip(o, (45, -45)): q.rotation_euler = (tilt[0], math.radians(a + turn), tilt[1]); q.scale = (k,) * 3; [setattr(p, "use_smooth", True) for p in q.data.polygons]
def o_(cx, cz, y=0, k=1.0):
    bpy.ops.mesh.primitive_torus_add(major_radius=.128, minor_radius=.047, major_segments=64, minor_segments=24); q = bpy.context.object; q.data.materials.append(mat("O", GOLD, .15, .5, coat=1, emit=GOLD, power=.10)); q.data.polygons.foreach_set("use_smooth", [True] * len(q.data.polygons)); put(q, cx, cz, y); q.rotation_euler = (math.pi / 2, 0, 0); q.scale = (k,) * 3
def pane(cx, cz, m=None): put(box(-S / 2 + .03, S / 2 - .03, -.004, .004, -S / 2 + .03, S / 2 - .03, m or gl), cx, cz, .01)
x_(S, S); x_(S, 0, -.12, 1.12, .22); x_(S, -S); o_(-S, S); o_(-S, -S)
for a, b in ((-S, 0), (0, S), (-S, S), (-S, -S)): pane(a, b)
bpy.context.view_layer.update(); W_ = lambda x, z, y=0: np.array(R.matrix_world @ Vector((x, y, z)))
k = Man("p1", dict(shirt=(.0, .50, .56), trim=(.95, .95, .97), shorts=(.12, .03, .4), num=8, num_at="front", num_col=(.95, .95, .97)), long_sleeves=False); k.clip("idle", .4); k.all((1, 0, 0), 34)
hd = k.at("Head"); hp = W_(0, .0, -.20); k.shift(hp - np.array([0, 0, .06]) - hd)            # head and neck out through the middle square
p = W_(S * .74, -.12, -.44); k.reach("Left", p, k.at("LeftArm") + np.array([.45, .1, -.35])); k.palm("Left", (-.1, -1, .1), (.35, -.25, 1)); k.fingers("Left", 10, spread=17)
q = W_(-S * .92, -.03, -.46); k.reach("Right", q, k.at("RightArm") + np.array([-.45, .1, -.35])); k.palm("Right", (.75, .1, -.2), (.22, -1, .06)); k.fingers("Right", 78, only=("middle", "ring", "little")); k.fingers("Right", 3, only=("index",))
k.look((.0, -3.2, 1.42), 1, .9); k.face(open=.62, smile=.9, wide=.75, brow=-.3, eyes=.35); k.build()
r = np.random.default_rng(5)
for i in range(9): a = r.uniform(3.4, 6.0); q = .30 + .16 * r.random(); o = box(-.02, .02, -.02, .02, -.05 - .05 * r.random(), .06, fr, .008); o.location = W_(math.cos(a) * q, math.sin(a) * q, -.12 - .3 * r.random()); o.rotation_euler = r.uniform(-2, 2, 3)
sh = mat("shard", (.75, .65, 1), .05, .7, coat=1, emit=(.5, .3, 1), power=.25); bits(46, ((-.75, -1.45, .85), (.75, -.72, 1.75)), (.008, .026), sh, 9, "shard", away=W_(0, .12, -.30), near=.40)
bits(90, ((-1.2, -1.7, .8), (1.3, .2, 2.4)), (.0015, .0045), glow("sp", (1, .12, .4), 9), 6, away=W_(0, .12, -.3), near=.42); bits(60, ((-1.2, -1.7, .8), (1.3, .2, 2.4)), (.0015, .004), glow("sg", (1, .6, .1), 9), 8, away=W_(0, .12, -.3), near=.42)
mist((.2, 3.2, 1.9), 8, 6, (.42, .06, 1), 1.6, 3, 1.3, 1.6); mist((1.3, 2.4, 1.7), 4, 4, (1, .05, .45), 1.1, 5, 1.1, 1.8); mist((-1.6, 2.6, 1.3), 4, 4, (.10, .10, 1), .9, 7, 1.0, 1.8)
for a, b in ((-1.6, -.4), (.0, .2), (1.7, .7)): beam((a, 3, 4.6), (b, 2, -.3), .15, 1.4, (.6, .35, 1), 1.4, .6)
for l in (area((-1.5, -2.7, 2.7), (0, -.8, 1.5), .9, 62, (1, .92, .95)), area((2.0, .6, 2.4), (0, -.6, 1.4), .7, 120, (1, .12, .5)), area((-1.9, .6, 2.5), (0, -.6, 1.4), .7, 120, (.30, .25, 1)), area((1.1, -1.7, .9), (0, -.8, 1.5), .4, 9, (1, .15, .5))): l.visible_glossy = False
if WIDE:
    c = cam((-.06, -2.45, 1.40), (-.06, 0, 1.52), 30, roll=3, focus=1.6, f=5.6, shift=(-.175, 0))
    for t, y in (("TIC", .335), ("TAC", .605), ("TOE", .875)): text(t, fixed(c, .04, y, 1.9), .47, (0, 14, 0), depth=.22, face=(1, .97, 1), side=(.75, .01, .25), glow_=.12, parent=c)
else: cam((.03, -2.25, 1.40), (.05, 0, 1.53), 43, roll=5, focus=1.27, f=5.6)
done()
