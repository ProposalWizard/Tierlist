"""Read the Game: everyone is stopped, and he has seen the pass."""
from stage import *
s = start(.05); world((.05, .35, .45), .30); GOLD = (1, .50, .04); r = np.random.default_rng(5)
crowd(power=.42, R=24, H_=16, reps=4, base=-.5, tint=(.35, 1.0, 1.05)); g = mat("ground", (.004, .040, .032), .75, .2); ground(g)
grass(-2.6, 2.8, -2.6, 2.4, step=.2, high=.030, green=((.006, .070, .050), (.012, .125, .080)), under=(.003, .02, .016))
ice = lambda v: dict(shirt=(.05 * v, .17 * v, .21 * v), trim=(.12, .3, .34), shorts=(.04 * v, .13 * v, .16 * v), socks=(.05 * v, .17 * v, .21 * v), boots=(.02, .05, .06), num_col=(.3, .6, .65))
def stopped(m, at, yaw, k=1): m.build(at, yaw, k, 0); f = mat("frost", (.10, .30, .36), .42, .5, coat=.35, emit=(.02, .32, .42), power=.10); [(o.data.materials.clear(), o.data.materials.append(f)) for o in m.obj]       # frozen solid, one colour
k = Man("p5", dict(shirt=(1, .38, .01), trim=(.02, .06, .08), shorts=(.02, .06, .08), socks=(1, .38, .01), boots=(.93, .93, .95), num=8, num_at="front", num_col=(.02, .06, .08)))
k.clip("kick_r", 1.13); X = -.38 if not WIDE else -.10; foot = k.at("RightFoot"); 
for sd in ("Left", "Right"): k.fingers(sd, 22, spread=8)
aim = np.array([.95, -2.0, .0]); k.look(np.array([1.5, -2.4, 1.25]), .9, .5); k.face(brow=-.55, smile=.55, eyes=.35, open=.0); k.build((X, 0, 0), 0, 1.0)
B = np.array([X + .16, -.42, .115]); ball(B, .115, rot=(.4, .7, .2), sub=6)
# the pass: a lit lane along the grass, through the gap, out of the picture
gm = bpy.data.materials.new("lane"); gm.use_nodes = True; N, L = gm.node_tree.nodes, gm.node_tree.links; N.remove(N["Principled BSDF"]); at = N.new("ShaderNodeAttribute"); at.attribute_name = "ln"; sx = N.new("ShaderNodeSeparateXYZ"); L.new(at.outputs["Vector"], sx.inputs[0])
def M(op, p, q=0., c=True): n = N.new("ShaderNodeMath"); n.operation = op; n.use_clamp = c; [L.new(v, n.inputs[i]) if hasattr(v, "is_output") else setattr(n.inputs[i], "default_value", v) for i, v in enumerate((p, q))]; return n.outputs[0]
ab = M("ABSOLUTE", sx.outputs[0]); side = M("MULTIPLY", M("SUBTRACT", ab, .80, True), 9.); chev = M("GREATER_THAN", M("FRACT", M("ADD", M("MULTIPLY", sx.outputs[1], 5.2, False), M("MULTIPLY", ab, .42, False), False), 0, False), .52); al = M("MULTIPLY", M("ADD", M("MULTIPLY", side, 1.0), M("ADD", M("MULTIPLY", chev, .85), .16)), M("MULTIPLY", sx.outputs[1], 7.0)); e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (*GOLD, 1); e.inputs[1].default_value = 1.35; t = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); L.new(al, mx.inputs[0]); L.new(t.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0])
K_ = 1.0 if not WIDE else 1.12; P = [B + np.array(q_) * K_ for q_ in ((.06, -.03, .06), (.34, -.12, 1.25), (.86, -.30, 1.78), (1.62, -.72, 1.05))]; n = 70; v, q = [], []; ez = lambda u: (1 - u) ** 3 * P[0] + 3 * (1 - u) ** 2 * u * P[1] + 3 * (1 - u) * u * u * P[2] + u ** 3 * P[3]
for i in range(n + 1):                                              # the pass he has seen: a lit ribbon over the slide and out of the picture
    u = i / n; p = ez(u); d = ez(min(1, u + .01)) - ez(max(0, u - .01)); up = np.cross(np.array([-.12, 1, .12]), d); up /= np.linalg.norm(up); w = .055 + .085 * u
    for j in range(5): a = j / 2 - 1; v.append(tuple(p - up * a * w)); q.append((a, u, 0))
f = [(i * 5 + j, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j + 5) for i in range(n) for j in range(4)]; me = mesh("lane", v, f); a_ = me.attributes.new("ln", "FLOAT_VECTOR", "POINT"); a_.data.foreach_set("vector", np.array(q, np.float32).ravel()); obj("lane", me, gm).visible_shadow = False
# the others, stopped dead
stopped(Man("p3", {}).clip("sliding_tackle", .75), (X + 1.02, .15, 0), -70); stopped(Man("p6", {}).clip("sprint", .32), (X - 1.05, .75, 0), 40); stopped(Man("p2", {}).clip("sprint", .10), (X + .75, 1.9, 0), -20); stopped(Man("p4", {}).clip("jog" if False else "sprint", .5), (X - .75, 2.9, 0), 25); stopped(Man("p8", {}).clip("point", .8), (X + 2.0, 3.2, 0), -30)
if WIDE: stopped(Man("p7", {}).clip("sprint", .2), (X + 2.35, 1.0, 0), -55); stopped(Man("p9", {}).clip("sprint", .42), (X - 2.7, 2.3, 0), 50)
bits(110, ((X - .3, -.75, .06), (X + .7, .1, .55)), (.006, .016), mat("turf", (.02, .16, .09), .8, .2), 3, "blade"); bits(200, ((-2.5, .35, .1), (2.5, 2.2, 2.6)), (.002, .005), glow("dust", (.45, .95, 1), 3.5), 9)
area((-3.2, 3.6, 4.2), (X, 0, 1.2), 1.1, 900, (.35, .95, 1)); area((3.4, 3.2, 4.0), (X, 0, 1.2), 1.1, 800, (.40, .9, 1)); area((-1.9, -2.9, 2.7), (X, 0, 1.3), 1.0, 130, (1, .93, .85)); area((X + .55, -1.15, .10), (X, 0, 1.2), .5, 13, (1, .55, .12))
mist((0, 5, 1.6), 16, 6, (.05, .55, .65), .55, 2, .9, 2.6); mist((0, 1.4, .3), 8, 1.6, (.08, .6, .7), .22, 6, .8, 3.4)
if WIDE:
    c = cam((.52, -2.55, .66), (.18, 0, .90), 26, roll=4, focus=2.35, f=5, shift=(-.10, 0))
    for t, y in (("READ", .30), ("THE", .47), ("GAME", .745)): text(t, fixed(c, .04, y, 1.7), .37 if t != "THE" else .21, (0, 12, 0), depth=.30, face=(1, .96, .86), side=(.75, .22, .0), glow_=.12, parent=c)
else: cam((.42, -2.15, .62), (.06, 0, .98), 31, roll=5, focus=2.1, f=5)
done()
