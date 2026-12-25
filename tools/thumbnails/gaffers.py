"""Gaffers: a player kicks his way out of his own sticker card, up on the rooftop. Leo's own figures and ground (dump.mjs)."""
from stage import *
F_ = os.environ["DUMP"] + "/gaffers.json"; s = start(.05); world((.55, .45, 1), .55); r = np.random.default_rng(3)
dumped(F_, "arena", (0, 6.5, 0), 0, .92, keep=lambda i, p, F: len(F) > 6 * 1 and p["alpha"] > .9 and not (abs(F[:, 1]).max() < .1) and not (F[:, 1].max() < -40), sheen=.1)
g = mat("turf", (1, 1, 1), .85, .2); N, L = g.node_tree.nodes, g.node_tree.links; tc = N.new("ShaderNodeNewGeometry"); sx = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Position"], sx.inputs[0]); w = N.new("ShaderNodeMath"); w.operation = "PINGPONG"; w.inputs[1].default_value = 1.4; L.new(sx.outputs[1], w.inputs[0]); q = N.new("ShaderNodeMath"); q.operation = "GREATER_THAN"; q.inputs[1].default_value = .7; L.new(w.outputs[0], q.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(q.outputs[0], x.inputs[0]); x.inputs[6].default_value = (.045, .30, .035, 1); x.inputs[7].default_value = (.075, .42, .05, 1); L.new(x.outputs[2], N["Principled BSDF"].inputs["Base Color"])
obj("pitch", mesh("p", [(-7.5, -9, .01), (7.5, -9, .01), (7.5, 21, .01), (-7.5, 21, .01)], [(0, 1, 2, 3)], False), g); wl = mat("line", (.95, .95, .92), .7); box(-7.4, 7.4, 4.3, 4.42, .012, .016, wl)
tube("circle", [(math.cos(a) * 2.6, 4.36 + math.sin(a) * 2.6, .012) for a in np.linspace(0, 6.283, 80)], .045, wl, res=1)
# the card
R = bpy.data.objects.new("card", None); s.collection.objects.link(R); R.location = (.05, .34, .98); R.rotation_euler = (math.radians(-9), math.radians(7), math.radians(9)); cw, ch = .84, 1.10
def rr(w, h, c, n=8): return [(sx_ * (w - c) + c * math.cos(a), sz * (h - c) + c * math.sin(a)) for (sx_, sz, a0) in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, n))]
def put(o): o.parent = R; o.matrix_parent_inverse.identity(); return o
def slab(P, y0, y1, m): n = len(P); return put(obj("slab", mesh("slab", [(a, y0, b) for a, b in P] + [(a, y1, b) for a, b in P], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], False), m))
gold = mat("gold", (1, .56, .06), .20, .5, coat=.6, metal=.85, emit=(1, .45, .02), power=.12); slab(rr(cw + .10, ch + .10, .20), .0, .09, gold); put(tube("rim", [(a, 0, b) for a, b in rr(cw + .05, ch + .05, .17)], .058, gold, res=8, cyclic=True))
bl = bpy.data.materials.new("burst"); bl.use_nodes = True; N, L = bl.node_tree.nodes, bl.node_tree.links; b = N["Principled BSDF"]; tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sp.inputs[0]); at = N.new("ShaderNodeMath"); at.operation = "ARCTAN2"; L.new(sp.outputs[2], at.inputs[0]); L.new(sp.outputs[0], at.inputs[1]); m1 = N.new("ShaderNodeMath"); m1.operation = "MULTIPLY"; m1.inputs[1].default_value = 9; L.new(at.outputs[0], m1.inputs[0]); m2 = N.new("ShaderNodeMath"); m2.operation = "SINE"; L.new(m1.outputs[0], m2.inputs[0]); m3 = N.new("ShaderNodeMath"); m3.operation = "GREATER_THAN"; m3.inputs[1].default_value = 0; L.new(m2.outputs[0], m3.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(m3.outputs[0], x.inputs[0]); x.inputs[6].default_value = (.95, .10, .24, 1); x.inputs[7].default_value = (1, .30, .05, 1); L.new(x.outputs[2], b.inputs["Base Color"]); L.new(x.outputs[2], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .22
slab(rr(cw, ch, .13), -.012, .0, bl)
# him, coming out of it, boot first
dumped(F_, "hero2", (-.10, -.18, .20), -16, 1.18); B = np.array([.47, -1.25, 1.50]) if not WIDE else np.array([.52, -1.25, 1.52])
ball(B, .185, rot=(.5, .2, .9), sub=6); streaks(B, (-.05, -.70, .75), 22, .13, (1, .70, .20), 1.5, .006, 3)
if WIDE: dumped(F_, "big", (2.05, 1.05, 0), -24, 1.25); dumped(F_, "hatchet", (3.15, 2.3, 0), -30, 1.2); dumped(F_, "magician", (-1.75, 1.2, 0), 22, 1.2); dumped(F_, "whippet", (-2.75, 2.2, 0), 26, 1.2); dumped(F_, "invader", (1.55, 3.4, 0), -12, 1.2)
else: dumped(F_, "big", (1.50, 1.35, 0), -18, 1.2); dumped(F_, "magician", (-1.35, 1.35, 0), 18, 1.15)
bits(46, ((-1.2, -1.1, .2), (1.3, .2, 2.5)), (.018, .048), gold, 5, "shard"); bits(80, ((-1.4, -1.2, .1), (1.6, .8, 2.6)), (.002, .006), glow("sp", (1, .70, .25), 8), 6)
sky = np.zeros((256, 4, 3), np.float32); t = np.linspace(1, 0, 256); sky[:] = np.stack([np.interp(t, [.09, .24, .42, .8], c) for c in ((1.0, .95, .30, .07), (.52, .30, .13, .10), (.26, .42, .58, .55))], 1)[:, None]; picture("sky", sky, 700, 200, (0, 150, 75), power=1.0)
area((-2.4, -3.2, 3.2), (0, 0, 1), 1.1, 120, (1, .94, .85)); area((2.6, 1.6, 3.0), (0, 0, 1.1), .9, 230, (1, .55, .28)); area((-2.8, 1.6, 2.6), (0, 0, 1.1), .9, 200, (.45, .55, 1)); area((0, -.9, .1), (0, -.2, 1), .6, 7, (1, .85, .7))
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 1.5; sun.angle = .03; sun.color = (1, .66, .42); so = bpy.data.objects.new("sun", sun); s.collection.objects.link(so); so.rotation_euler = Vector((.7, .55, -.5)).to_track_quat("-Z", "Y").to_euler()
if WIDE:
    c = cam((.15, -3.25, .72), (.10, 0, 1.17), 27, roll=-3, focus=2.7, f=5)
    text("GAFFERS", fixed(c, .5, .955, 1.8), .44, (0, 0, 0), depth=.30, face=(1, .97, .90), side=(.75, .10, .01), glow_=.12, font="titan-one", align="CENTER", parent=c)
else: cam((.12, -2.75, .72), (.08, 0, 1.04), 33, roll=-5, focus=2.4, f=5)
done()
