"""THE GOLD CARDS (look C): the collector's desk they stand on, and the card itself.
  blender -b -noaudio --python tools/hall/cards.py -- <out> desk|front|back|blank [draft]
desk: a dark walnut cabinet and a leather desk under one lamp, empty (tall for a phone, wide for a computer).
front: a thick gold frame with a window (see-through) over a dark name plate; back: dark enamel in the same frame;
blank: a card nobody has earned yet, the Golden Ball pressed into plain gold. All 5 x 7, straight on, on nothing."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

OUT, DO = args(); DRAFT = "draft" in DO
CW, CH, RC = 1.0, 1.4, 0.075


def ring(inset, r, n=10, ch=None, cz=0.0, h=None):
    """A rounded card outline, `inset` in from the edge."""
    hx, hz = CW / 2 - inset, (h if h is not None else CH) / 2 - (inset if h is None else 0); r = max(.004, min(r, hx, hz)); out = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); out.append((sx * (hx - r) + r * math.cos(a), cz + sz * (hz - r) + r * math.sin(a)))
    return out


def skin(rings, m, name, cap=False):
    """rings: [(outline, how far towards us)], outside in."""
    vs, fs = [], []; n = len(rings[0][0])
    for pts, y in rings: vs += [(x, -y, z) for x, z in pts]
    for k in range(len(rings) - 1):
        for i in range(n): a, b = k * n + i, k * n + (i + 1) % n; fs.append((a, b, b + n, a + n))
    if cap: fs.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update(); o = put(bpy.data.objects.new(name, me), m)
    me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(34)
    return o


def rim(g, dark):
    """The frame: a rolled outer edge, a groove, a flat brushed band, a bead."""
    prof = [(0, 0), (.002, .010), (.008, .018), (.016, .020), (.024, .017), (.028, .010), (.034, .010), (.037, .016), (.062, .016), (.066, .009), (.071, .009)]
    skin([(ring(i, RC - i * .75), y) for i, y in prof], g, "rim")
    pts = ring(.075, RC - .055, 14); m = 128
    # the bead: small gold pearls all the way round
    P = np.array(pts + pts[:1]); seg = np.linalg.norm(np.diff(P, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); t = np.linspace(0, cum[-1], 190, endpoint=False)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.0062, segments=12, ring_count=8); base = put(bpy.context.object, g); me = base.data; bpy.data.objects.remove(base)
    for q in t:
        x, z = np.interp(q, cum, P[:, 0]), np.interp(q, cum, P[:, 1]); o = bpy.data.objects.new("p", me); o.location = (x, -.008, z); bpy.context.scene.collection.objects.link(o)


def press(o, k, at):
    """Pressed into the card: turned first, then flattened towards us."""
    o.data.transform(Matrix.Diagonal((1, k, 1, 1)) @ o.rotation_euler.to_matrix().to_4x4()); o.rotation_euler = (0, 0, 0); o.location = at


def brushed(name="plate", rough=.30):
    m = mat(name, GOLD, rough, 1.0); nt = m.node_tree; N, L = nt.nodes, nt.links
    c = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (2, 1, 260); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3; n.inputs["Detail"].default_value = 3
    b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .16; b.inputs["Distance"].default_value = .002
    L.new(c.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], n.inputs["Vector"]); L.new(n.outputs["Fac"], b.inputs["Height"]); L.new(b.outputs[0], N["Principled BSDF"].inputs["Normal"])
    return m


def card(kind):
    s = fresh(1000 if not DRAFT else 420, 1400 if not DRAFT else 588, 12 if DRAFT else 64, True); studio(.75, side=(.42, .31, .18))
    g = gold(.17); dark = mat("dark", (.010, .008, .007), .42, 0, .22)
    rim(g, dark)
    if kind == "front":
        # the name plate: dark enamel under a gold rule, the foot of the card
        z0, z1 = -CH / 2 + .072, -CH / 2 + .425
        pts = ring(.072, RC - .055, 10); low = [(x, min(z, z1)) for x, z in pts]
        skin([(low, .003)], dark, "plate", True)
        box((CW - .148, .012, .011), (0, -.008, z1), g, .003); box((CW - .148, .008, .004), (0, -.006, z1 - .020), g, .001)
        o = football(.050, g, gold(.24), 6); press(o, .35, (0, -.008, z1))
        skin([([(x * .066, z1 + z * .066) for x, z in [(math.cos(a), math.sin(a)) for a in np.linspace(0, 2 * math.pi, 48, endpoint=False)]], .006)], g, "seat", True)
    elif kind == "back":
        e = mat("enamel", (.012, .010, .009), .45, 0, .22); nt = e.node_tree; N, L = nt.nodes, nt.links
        # a fine engraved net, so the plain dark is never dead
        c = N.new("ShaderNodeTexCoord"); a = N.new("ShaderNodeTexVoronoi"); a.feature = "DISTANCE_TO_EDGE"; a.inputs["Scale"].default_value = 17; a.inputs["Randomness"].default_value = 0
        r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = (.036, .026, .014, 1); r.color_ramp.elements[1].position = .045; r.color_ramp.elements[1].color = (.011, .009, .008, 1)
        L.new(c.outputs["Object"], a.inputs["Vector"]); L.new(a.outputs["Distance"], r.inputs[0]); L.new(r.outputs[0], N["Principled BSDF"].inputs["Base Color"])
        skin([(ring(.07, RC - .05), .003)], e, "enamel", True)
        skin([(ring(.105 + d, .03), y) for d, y in ((0, .003), (.002, .006), (.005, .006), (.007, .003))], g, "line")
    else:
        p = brushed(); skin([(ring(.07, RC - .05), .004)], p, "plate", True)
        skin([(ring(.105 + d, .03), y) for d, y in ((0, .004), (.003, .010), (.009, .010), (.012, .004))], g, "line")
        o = football(.27, gold(.16), gold(.24), 7, groove=.05, wide=.06); press(o, .22, (0, -.012, .11))
        ang = np.linspace(0, 2 * math.pi, 96, endpoint=False)
        skin([([(math.cos(a) * r, .11 + math.sin(a) * r) for a in ang], y) for r, y in ((.318, .004), (.314, .012), (.302, .012), (.298, .004))], g, "round")
    area((-1.4, -2.4, 2.2), (0, 0, .2), (1.6, .7), 70, (1, .92, .78)); area((1.9, -1.6, .5), (0, 0, 0), (.4, 2.0), 26, (1, .84, .62)); area((-.5, -4.6, .75), (0, 0, .1), (1.6, .8), 34, (1, .82, .52)); area((0, -2.4, -1.8), (0, 0, -.4), (1.6, .3), 14, (1, .8, .55))
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = CH; o = bpy.data.objects.new("c", c); s.collection.objects.link(o); o.location = (0, -5, 0); o.rotation_euler = (math.radians(90), 0, 0); s.camera = o
    shoot(f"{OUT}/card-{kind}.png")


def desk(wide):
    w, h = (1920, 1080) if wide else (900, 1950)
    s = fresh(w // (2 if DRAFT else 1), h // (2 if DRAFT else 1), 12 if DRAFT else 36, False); s.world.node_tree.nodes["Background"].inputs[0].default_value = (.012, .009, .007, 1)
    wood = mat("walnut", (.075, .036, .017), .34, 0, .45); nt = wood.node_tree; N, L = nt.nodes, nt.links
    c = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (7, 7, .55); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3; n.inputs["Detail"].default_value = 9; n.inputs["Distortion"].default_value = 1.2
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[0].color = (.026, .012, .006, 1); r.color_ramp.elements[1].position = .68; r.color_ramp.elements[1].color = (.115, .056, .025, 1)
    L.new(c.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], n.inputs["Vector"]); L.new(n.outputs["Fac"], r.inputs[0]); L.new(r.outputs[0], N["Principled BSDF"].inputs["Base Color"])
    leather = bumpy(mat("leather", (.020, .034, .026), .50, 0, .1), 120, .35, .0012, 6); g = gold(.22); velvet = mat("velvet", (.010, .018, .014), .95)
    # the desk: a leather top with a tooled gold line, a walnut edge
    box((9, 3.0, .10), (0, -.35, -.05), wood, .02); box((8.6, 2.5, .012), (0, -.42, .002), leather, .004)
    for y in (-1.52, .70): box((8.4, .010, .004), (0, y, .009), g); box((8.4, .004, .004), (0, y + (.03 if y < 0 else -.03), .009), g)
    # the cabinet behind: panels with a moulding, pilasters, a shelf edge high up with a brass gallery
    box((9, .06, 5), (0, 1.22, 2.3), wood)
    pw = 1.22
    for i in range(-3, 4):
        x = i * pw
        box((pw - .22, .03, 2.30), (x, 1.18, 1.32), velvet, .004)
        for sx, sz, dx, dz in ((pw - .16, .05, 0, 1.16), (pw - .16, .05, 0, -1.16), (.05, 2.36, -(pw - .2) / 2, 0), (.05, 2.36, (pw - .2) / 2, 0)): box((sx, .07, sz), (x + dx, 1.165, 1.32 + dz), wood, .012)
        for sx, sz, dx, dz in ((pw - .24, .008, 0, 1.125), (pw - .24, .008, 0, -1.125), (.008, 2.25, -(pw - .25) / 2, 0), (.008, 2.25, (pw - .25) / 2, 0)): box((sx, .02, sz), (x + dx, 1.145, 1.32 + dz), g)
        box((.10, .11, 2.72), (x + pw / 2, 1.15, 1.36), wood, .016)
    box((9, .30, .07), (0, 1.08, 2.76), wood, .016); box((9, .012, .012), (0, .925, 2.80), g)
    area((0, -.5, 3.4), (0, -.25, 0), (.5, .3), 30, (1, .80, .54), spread=50); area((0, .55, 2.68), (0, 1.2, 1.3), (3.0, .05), 26, (1, .74, .44), spread=130); area((-3, -3, 2.4), (0, .3, .7), (1, 1), 14, (.80, .88, 1.0), spread=80)
    if wide: camera((0, -5.4, 1.42), (0, 0, .98), fov=25)
    else: camera((0, -5.0, 1.50), (0, 0, .98), fov=34)
    shoot(f"{OUT}/desk-{'wide' if wide else 'tall'}.png")


for k in ("front", "back", "blank"):
    if k in DO: card(k)
if "desk" in DO:
    desk(False)
    if not DRAFT: desk(True)
