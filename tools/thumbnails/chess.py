"""Pawnalty (Football Chess): the boxwood striker knocks the red keeper flying, on the marble board in the clubhouse's back room at night.
The men are the game's own carvings (chessmen.py → CHESS); the room and the table are the game's own (tools/footballchess/room.py, ROOMPACKS and ROOMCARDS are its PACKS and CARDS).
Metres; one square of the board = .2; the board's top is at 0."""
from stage import *
import tempfile
CH = os.environ["CHESS"]; F = REPO + "/tools/footballchess/room.py"; argv, sys.argv = sys.argv, ["room.py", os.environ["ROOMPACKS"], os.environ["ROOMCARDS"], tempfile.mkdtemp(), "thumb"]
g = {"__name__": "room", "__file__": F}; exec(compile(open(F).read(), F, "exec"), g); sys.argv = argv; SC = bpy.context.scene
c_ = SC.cycles; c_.samples = SPP; c_.use_denoising = True; c_.denoiser = "OPENIMAGEDENOISE"; c_.adaptive_threshold = .03; c_.max_bounces = 5; c_.sample_clamp_indirect = 4; SC.render.threads = int(os.environ.get("TH", 2)); SC.render.resolution_x, SC.render.resolution_y, SC.render.resolution_percentage = W, H, 100; SC.render.image_settings.file_format = "PNG"; SC.render.image_settings.color_mode = "RGB"; SC.view_settings.view_transform = "AgX"; SC.view_settings.look = "AgX - Medium High Contrast"; SC.view_settings.exposure = -.1
for l in [o for o in SC.objects if o.type == "LIGHT"]: l.data.energy *= .42          # the room is lit for a bright game; here only the table is
r = np.random.default_rng(4); from mathutils import Matrix; R_ = lambda ax, d: Matrix.Rotation(math.radians(d), 4, ax); T_ = lambda *a: Matrix.Translation(a); Q = .2
# ---------- the board: the game's own picture
im = bpy.data.images.load(REPO + "/public/footballchess/board.webp"); bm = mat("board", (1, 1, 1), .30, .3, coat=.15); N, L = bm.node_tree.nodes, bm.node_tree.links; t = N.new("ShaderNodeTexImage"); t.image = im; hs = N.new("ShaderNodeBrightContrast"); hs.inputs[1].default_value = .035; hs.inputs[2].default_value = .10; L.new(t.outputs[0], hs.inputs["Color"]); L.new(hs.outputs[0], N["Principled BSDF"].inputs["Base Color"])
me = mesh("top", [(-.764, -1.14, .0005), (.764, -1.14, .0005), (.764, 1.14, .0005), (-.764, 1.14, .0005)], [(0, 1, 2, 3)], False); uv = me.uv_layers.new(); uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1]); obj("boardtop", me, bm)
old = set(bpy.data.objects); goal(W_=3.0, H_=1.45, deep=.7, R=.045, pitch=.13, cord=.006, y=4.55)
for o in set(bpy.data.objects) - old: o.matrix_world = Matrix.Scale(Q, 4) @ o.matrix_world
# ---------- the men
WOOD_ = {"box": ((.050, .016, .008), (.17, .060, .022), (.66, .33, .115), (.97, .80, .52)), "red": ((.010, .002, .002), (.060, .003, .004), (.42, .010, .012), (.80, .16, .09))}
def man(n, side, M):
    with bpy.data.libraries.load(f"{CH}/{n}.blend") as (a, b): b.objects = list(a.objects)
    for o in b.objects:
        SC.collection.objects.link(o); o.matrix_world = M @ Matrix.Scale(Q, 4)
        for m in o.data.materials:
            b_ = [q for q in m.node_tree.nodes if q.type == "BSDF_PRINCIPLED"][0]; b_.inputs["Coat Weight"].default_value = .7; b_.inputs["Coat Roughness"].default_value = .12
            if m.name.startswith("leaf"): b_.inputs["Base Color"].default_value = (1, .58, .14, 1); b_.inputs["Roughness"].default_value = .24; continue
            e = [q for q in m.node_tree.nodes if q.type == "VALTORGB" and q.outputs[0].links and q.outputs[0].links[0].to_node == b_][0].color_ramp.elements
            for q, k in zip(e, WOOD_[side]): q.color = (*k, 1)
    return b.objects
SX = .085; man("striker", "box", T_(SX, -.02, .004) @ T_(-.07, 0, 0) @ R_("Y", -14) @ T_(.07, 0, 0) @ R_("Z", -24))
man("keeper", "red", T_(-.13, .03, .075) @ R_("Y", -34) @ R_("X", -6) @ R_("Z", 22))
for n, x, y, a in (("stopper", -2, 2.6, 12), ("winger", 2.05, 2.7, -14), ("playmaker", 1, 3.5, -8), ("trickster", -1, 3.4, 10)): man(n, "red", T_(x * Q, y * Q, 0) @ R_("Z", a))
o = ball((0, 0, 0), .029); o.location = (-.055, -.115, .050)
# splinters where they met
HIT = np.array([-.045, .0, .13]); raw = mat("raw", (.80, .46, .20), .6, .3); red = mat("redbit", (.42, .010, .012), .25, .5, coat=.7); gl = glow("dust", (1, .74, .36), 7)
for i in range(120):
    k = abs(r.normal(0, .006)) + .003; v = np.array([(x * k * .35, y * k * .25, z * k * r.uniform(.9, 2)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) + r.normal(0, k * .12, (8, 3)); d = r.normal(size=3); d /= np.linalg.norm(d); p = HIT + d * np.array((.24, .14, .17)) * r.uniform(.25, 1); p[2] = max(p[2], .006); o = obj("sp", mesh("sp", v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], False), [red, red, raw][i % 3], tuple(p)); o.rotation_euler = r.uniform(0, 6.28, 3)
bits(110, ((-.5, -.3, .02), (.5, .7, .5)), (.0003, .0009), gl, 6)
# ---------- light: a lamp close over them, the cold night on their backs, a warm face light
spot((.15, -.35, .85), (-.02, 0, .15), 6.5, (1, .84, .62), 50, .04); area((-.75, .55, .45), (0, 0, .18), .3, 5, (.35, .62, 1)); area((.75, .6, .5), (.05, 0, .2), .3, 5, (1, .62, .28)); area((-.1, -.9, .12), (0, 0, .15), .4, .45, (1, .80, .60))
if WIDE:
    c = cam((-.03, -.64, .165), (-.03, 0, .165), 26.5, roll=-4, focus=.59, f=8, shift=(-.243, .01)); title(c, ("PAWNALTY", "FOOTBALL CHESS"), .06, .225, .345, .5, gap=.24, face=(1, .74, .20), glow_=.85, side=(.30, .012, .012))
else: cam((-.02, -.62, .165), (-.035, 0, .160), 42, roll=-5, focus=.57, f=8)
done()
