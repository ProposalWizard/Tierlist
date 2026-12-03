# Builds the low-poly stadium, crowd, goals, players and ball in Blender (no files needed but tex/).
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix
D = os.path.dirname(os.path.abspath(__file__))
T = D + "/tex/"
rnd = random.Random(7)

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

_mats = {}
def mat(name, col, rough=0.75, emit=0.0, alpha=1.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = emit
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha; m.blend_method = 'BLEND'; m.shadow_method = 'NONE'
    _mats[name] = m; return m

def img_mat(name, path, alpha=False, rough=0.8, repeat=None, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(path)
    tx.interpolation = 'Linear'
    nt.links.new(tx.outputs["Color"], b.inputs["Base Color"])
    if emit:
        nt.links.new(tx.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = emit
    if alpha:
        nt.links.new(tx.outputs["Alpha"], b.inputs["Alpha"]); m.blend_method = 'CLIP'; m.shadow_method = 'CLIP'
    b.inputs["Roughness"].default_value = rough
    if repeat:
        mp = nt.nodes.new("ShaderNodeMapping"); tc = nt.nodes.new("ShaderNodeTexCoord")
        mp.inputs["Scale"].default_value = (repeat[0], repeat[1], 1)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], tx.inputs["Vector"])
    return m

def vcol_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"
    nt.links.new(a.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.9
    return m

def obj_from(name, verts, faces, m=None, parent=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o

def box(name, c, s, m, parent=None, bevel=0.0, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c)
    o = bpy.context.object; o.name = name; o.scale = s
    if rot: o.rotation_euler = rot
    if bevel:
        bpy.ops.object.transform_apply(scale=True)
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 3
    o.data.materials.append(m)
    if parent: o.parent = parent
    return o

def cyl(name, c, r, depth, m, parent=None, verts=10, rot=None, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=c)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=c)
    o = bpy.context.object; o.name = name
    if rot: o.rotation_euler = rot
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o

def sph(name, c, r, m, parent=None, scale=(1, 1, 1), seg=14, ring=9):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r, location=c)
    o = bpy.context.object; o.name = name; o.scale = scale
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return o

def plane(name, c, w, h, m, rot=(math.pi / 2, 0, 0), parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=c, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = (w, h, 1)
    o.data.materials.append(m)
    if parent: o.parent = parent
    return o

# ---------------------------------------------------------------- world
def world():
    sc = bpy.context.scene
    w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.62, 0.74, 0.86, 1); bg.inputs[1].default_value = 0.9
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 3.2; sun.angle = math.radians(8)
    so = bpy.data.objects.new("sun", sun); bpy.context.collection.objects.link(so)
    so.rotation_euler = (math.radians(38), math.radians(-18), math.radians(35))
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.eevee.use_soft_shadows = True; sc.eevee.shadow_cascade_size = '2048'
    sc.eevee.use_gtao = True; sc.eevee.gtao_distance = 1.0
    sun.shadow_cascade_max_distance = 120

def pitch():
    m = img_mat("pitch", T + "pitch.png", rough=0.95)
    o = plane("pitch", (0, 0, 0), 120, 80, m, rot=(0, 0, 0))
    outer = mat("grass_out", (0.2, 0.55, 0.22))
    plane("apron", (0, 0, -0.02), 220, 220, outer, rot=(0, 0, 0))

def stand_side(name, x0, x1, ybase, sign, rows=24, depth_per=1.0, rise=0.72, z0=1.2, crowd=None):
    """Seating bowl along x from ybase outward (sign=+1 -> +y)."""
    red = mat("seat", (0.62, 0.04, 0.06)); dark = mat("standdark", (0.32, 0.02, 0.04))
    L = x1 - x0; ytop = ybase + sign * rows * depth_per; ztop = z0 + rows * rise
    # stepped profile as one mesh
    vs = []; fs = []
    prof = [(0, 0), (0, z0)]
    for r in range(rows):
        prof.append(((r + 1) * depth_per * 0.25 + r * depth_per * 0.75, z0 + (r + 1) * rise))
        prof.append(((r + 1) * depth_per, z0 + (r + 1) * rise))
    prof.append((rows * depth_per, 0))
    n = len(prof)
    for xx in (x0, x1):
        for (dd, zz) in prof: vs.append((xx, ybase + sign * dd, zz))
    for i in range(n - 1):
        f = (i, i + 1, n + i + 1, n + i)
        fs.append(f if sign > 0 else f[::-1])
    o = obj_from(name, vs, fs, red)
    # back wall
    box(name + "_back", ((x0 + x1) / 2, ytop + sign * 0.5, ztop / 2 + 2), (L, 1, ztop + 4), dark)
    # front wall (dark red) under first row
    box(name + "_front", ((x0 + x1) / 2, ybase - sign * 0.1, z0 / 2), (L, 0.2, z0), dark)
    if crowd is not None:
        for r in range(rows):
            yy = ybase + sign * (r * depth_per + depth_per * 0.55); zz = z0 + (r + 1) * rise
            x = x0 + 0.5
            while x < x1 - 0.5:
                if rnd.random() < 0.93: crowd.append(((x + rnd.uniform(-0.12, 0.12), yy, zz), 'y', sign))
                x += 0.86
    return ztop, ytop

def stand_end(name, y0, y1, xbase, sign, rows=24, depth_per=1.0, rise=0.72, z0=1.2, crowd=None):
    red = mat("seat", (0.62, 0.04, 0.06)); dark = mat("standdark", (0.32, 0.02, 0.04))
    prof = [(0, 0), (0, z0)]
    for r in range(rows):
        prof.append(((r + 1) * depth_per * 0.25 + r * depth_per * 0.75, z0 + (r + 1) * rise))
        prof.append(((r + 1) * depth_per, z0 + (r + 1) * rise))
    prof.append((rows * depth_per, 0)); n = len(prof)
    vs = []; fs = []
    for yy in (y0, y1):
        for (dd, zz) in prof: vs.append((xbase + sign * dd, yy, zz))
    for i in range(n - 1):
        f = (i, i + 1, n + i + 1, n + i)
        fs.append(f[::-1] if sign > 0 else f)
    obj_from(name, vs, fs, red)
    ztop = z0 + rows * rise; xtop = xbase + sign * rows * depth_per
    box(name + "_back", (xtop + sign * 0.5, (y0 + y1) / 2, ztop / 2 + 2), (1, y1 - y0, ztop + 4), dark)
    box(name + "_front", (xbase - sign * 0.1, (y0 + y1) / 2, z0 / 2), (0.2, y1 - y0, z0), dark)
    if crowd is not None:
        for r in range(rows):
            xx = xbase + sign * (r * depth_per + depth_per * 0.55); zz = z0 + (r + 1) * rise
            y = y0 + 0.5
            while y < y1 - 0.5:
                if rnd.random() < 0.93: crowd.append(((xx, y + rnd.uniform(-0.12, 0.12), zz), 'x', sign))
                y += 0.86
    return ztop, xtop

def roof(name, c, size, tilt_axis, tilt):
    g = mat("roof", (0.55, 0.57, 0.6), rough=0.6); beam = mat("beam", (0.12, 0.12, 0.14)); wht = mat("truss", (0.92, 0.92, 0.92))
    o = box(name, c, size, g)
    if tilt_axis == 'x': o.rotation_euler = (tilt, 0, 0)
    else: o.rotation_euler = (0, tilt, 0)
    # beams under roof
    n = 14
    for i in range(n):
        if tilt_axis == 'x':
            x = c[0] - size[0] / 2 + (i + 0.5) * size[0] / n
            b = box(name + f"_b{i}", (x, c[1], c[2] - 0.5), (0.35, size[1], 0.5), beam); b.rotation_euler = (tilt, 0, 0)
        else:
            y = c[1] - size[1] / 2 + (i + 0.5) * size[1] / n
            b = box(name + f"_b{i}", (c[0], y, c[2] - 0.5), (size[0], 0.35, 0.5), beam); b.rotation_euler = (0, tilt, 0)
    # front truss edge
    if tilt_axis == 'x':
        s = 1 if c[1] > 0 else -1
        e = c[1] - s * size[1] / 2 * math.cos(tilt)
        box(name + "_truss", (c[0], e, c[2] - s * size[1] / 2 * math.sin(tilt) - 0.4), (size[0], 0.6, 0.8), wht)
    else:
        s = 1 if c[0] > 0 else -1
        e = c[0] - s * size[0] / 2 * math.cos(tilt)
        box(name + "_truss", (e, c[1], c[2] + s * size[0] / 2 * math.sin(tilt) - 0.4), (0.6, size[1], 0.8), wht)

def crowd_mesh(spots):
    vs = []; fs = []; cols = []
    shirt = [(0.78, 0.05, 0.07)] * 9 + [(0.93, 0.93, 0.92)] * 2 + [(0.05, 0.05, 0.06)] * 1
    skins = [(0.95, 0.8, 0.68), (0.88, 0.7, 0.55), (0.55, 0.38, 0.27), (0.36, 0.25, 0.18)]
    for (p, axis, sign) in spots:
        x, y, z = p; s = rnd.choice(shirt); k = rnd.choice(skins)
        hgt = rnd.uniform(0.85, 1.0)
        base = len(vs)
        # body: 6-sided prism, wider at bottom
        n = 6; rb = 0.27; rt = 0.2; zb = z; zt = z + 0.75 * hgt
        for j in range(n):
            a = 2 * math.pi * j / n; vs.append((x + rb * math.cos(a), y + rb * math.sin(a), zb)); cols.append(s)
        for j in range(n):
            a = 2 * math.pi * j / n; vs.append((x + rt * math.cos(a), y + rt * math.sin(a), zt)); cols.append(s)
        for j in range(n):
            fs.append((base + j, base + (j + 1) % n, base + n + (j + 1) % n, base + n + j))
        fs.append(tuple(base + n + j for j in range(n)))
        # head: octahedron-ish (8 verts ring + top + bottom)
        hb = len(vs); hr = 0.16; hz = zt + 0.17
        vs.append((x, y, hz + hr)); cols.append(k)
        for j in range(6):
            a = 2 * math.pi * j / 6; vs.append((x + hr * math.cos(a), y + hr * math.sin(a), hz)); cols.append(k)
        vs.append((x, y, hz - hr)); cols.append(k)
        for j in range(6):
            fs.append((hb, hb + 1 + j, hb + 1 + (j + 1) % 6))
            fs.append((hb + 7, hb + 1 + (j + 1) % 6, hb + 1 + j))
    me = bpy.data.meshes.new("crowd"); me.from_pydata(vs, [], fs); me.update()
    ca = me.color_attributes.new("Col", 'FLOAT_COLOR', 'POINT')
    flat = []
    for c in cols: flat += [c[0], c[1], c[2], 1.0]
    ca.data.foreach_set("color", flat)
    o = bpy.data.objects.new("crowd", me); bpy.context.collection.objects.link(o)
    o.data.materials.append(vcol_mat("crowdm"))
    return o

def adboards():
    m = img_mat("ads", T + "ads.png", repeat=(8, 1), emit=0.25)
    for s in (-1, 1):
        o = box(f"ad_y{s}", (0, s * 37.5, 0.5), (110, 0.15, 1.0), m)
        # uv: map along x
        o.data.materials.clear(); o.data.materials.append(m)
        o2 = box(f"ad_x{s}", (s * 56.5, 0, 0.5), (0.15, 74, 1.0), m)
    # simple uv projection: use cube project defaults (fine for a repeating strip)

def goal(xs):
    w = mat("post", (0.97, 0.97, 0.97), rough=0.4); netm = mat("net", (0.95, 0.95, 0.95), rough=0.6)
    s = 1 if xs > 0 else -1; X = 52.5 * s
    for yy in (-3.66, 3.66):
        cyl(f"post{s}{yy}", (X, yy, 1.22), 0.07, 2.44, w)
    cyl(f"bar{s}", (X, 0, 2.44), 0.07, 7.46, w, rot=(math.pi / 2, 0, 0))
    # net: grid mesh back + sides + roof, then wireframe
    dpt = 2.2; step = 0.22
    vs = []; fs = []
    def grid(p0, u, v, nu, nv):
        b = len(vs)
        for i in range(nu + 1):
            for j in range(nv + 1):
                vs.append(tuple(p0[k] + u[k] * i / nu + v[k] * j / nv for k in range(3)))
        for i in range(nu):
            for j in range(nv):
                a = b + i * (nv + 1) + j
                fs.append((a, a + nv + 1, a + nv + 2, a + 1))
    Xb = X + s * dpt
    grid((Xb, -3.66, 0), (0, 7.32, 0), (0, 0, 2.0), 34, 9)            # back
    grid((X, -3.66, 2.44), (s * dpt, 0, -0.44), (0, 7.32, 0), 10, 34)   # roof
    for yy in (-3.66, 3.66):
        grid((X, yy, 0), (s * dpt, 0, 0), (0, 0, 2.44), 10, 11)
    o = obj_from(f"net{s}", vs, fs, netm)
    md = o.modifiers.new("w", "WIREFRAME"); md.thickness = 0.025
    for yy in (-3.66, 3.66):
        cyl(f"np{s}{yy}", (Xb, yy, 1.0), 0.03, 2.0, w)

def tunnel(name, x, y=40.0):
    blk = mat("tunnel", (0.01, 0.01, 0.01), rough=1.0); red = mat("tframe", (0.7, 0.03, 0.05))
    box(name + "_hole", (x, y + 1.6, 1.6), (4.2, 3.2, 3.2), blk)
    box(name + "_top", (x, y - 0.1, 3.5), (5.4, 0.5, 0.8), red)
    box(name + "_l", (x - 2.5, y - 0.1, 1.6), (0.5, 0.5, 3.2), red)
    box(name + "_r", (x + 2.5, y - 0.1, 1.6), (0.5, 0.5, 3.2), red)

def dugout(name, x, y=38.6):
    red = mat("seatred", (0.78, 0.05, 0.07)); dark = mat("dugdark", (0.25, 0.03, 0.04))
    glass = mat("perspex", (0.85, 0.88, 0.92), rough=0.1, alpha=0.35)
    box(name + "_floor", (x, y, 0.05), (7, 2.0, 0.1), dark)
    for i in range(8):
        xx = x - 3.1 + i * 0.88
        box(name + f"_s{i}", (xx, y + 0.3, 0.55), (0.7, 0.6, 0.12), red, bevel=0.03)
        box(name + f"_sb{i}", (xx, y + 0.62, 0.95), (0.7, 0.1, 0.7), red, bevel=0.03)
    box(name + "_roof", (x, y - 0.1, 2.1), (7.2, 2.4, 0.06), glass)
    box(name + "_back", (x, y + 1.0, 1.05), (7.2, 0.08, 2.1), glass)
    box(name + "_sideL", (x - 3.6, y, 1.05), (0.06, 2.2, 2.1), glass)
    box(name + "_sideR", (x + 3.6, y, 1.05), (0.06, 2.2, 2.1), glass)

def scoreboard():
    blk = mat("sb", (0.02, 0.02, 0.03), rough=0.5)
    root = bpy.data.objects.new("scoreboard", None); bpy.context.collection.objects.link(root)
    root.location = (-57.5, 17.0, 16.5); root.rotation_euler = (0, 0, math.radians(62))
    b = box("sb_panel", (0, 0.05, 0), (8, 0.3, 3.2), blk, parent=root, bevel=0.1)
    box("sb_frame", (0, 0.1, 0), (8.4, 0.2, 3.6), mat("sbf", (0.3, 0.3, 0.32)), parent=root)
    def txt(name, s, x, z, size, col, align='LEFT'):
        cu = bpy.data.curves.new(name, "FONT"); cu.body = s; cu.size = size; cu.align_x = align
        cu.extrude = 0.01
        try:
            cu.font = bpy.data.fonts.load(D + "/assets/Anton.ttf")
        except Exception: pass
        o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
        o.parent = root; o.location = (x, -0.12, z); o.rotation_euler = (math.pi / 2, 0, 0)
        o.data.materials.append(mat("sbt_" + name, col, emit=1.5))
        return o
    txt("sb_home", "MAN UTD", -3.4, 0.25, 1.05, (1, 1, 1))
    txt("sb_h0", "0", 3.2, 0.25, 1.05, (1, 1, 1), 'RIGHT')
    txt("sb_h1", "1", 3.2, 0.25, 1.05, (1.0, 0.45, 0.05), 'RIGHT')
    a = txt("sb_away", "NOBODY", -3.4, -1.1, 1.05, (1, 1, 1))
    b0 = txt("sb_a0", "0", 3.2, -1.1, 1.05, (1, 1, 1), 'RIGHT')
    b1 = txt("sb_a1", "1", 3.2, -1.1, 1.05, (1.0, 0.45, 0.05), 'RIGHT')
    return root

def stadium():
    crowd = []
    stand_side("stand_n", -80, 80, 41, 1, crowd=crowd)
    stand_side("stand_s", -80, 80, -41, -1, crowd=crowd)
    stand_end("stand_w", -40.8, 40.8, -59, -1, crowd=crowd)
    stand_end("stand_e", -40.8, 40.8, 59, 1, crowd=crowd)
    # remove crowd in front of tunnels and dugouts
    crowd = [c for c in crowd if not (c[0][1] > 40 and c[0][2] < 5.5 and abs(c[0][0]) < 10)]
    crowd_mesh(crowd)
    zt = 1.2 + 24 * 0.72
    roof("roof_n", (0, 56, zt + 6), (162, 22, 0.4), 'x', math.radians(-10))
    roof("roof_s", (0, -56, zt + 6), (162, 22, 0.4), 'x', math.radians(10))
    roof("roof_w", (-74, 0, zt + 6), (22, 84, 0.4), 'y', math.radians(-10))
    roof("roof_e", (74, 0, zt + 6), (22, 84, 0.4), 'y', math.radians(10))
    # dark band (upper tier gap) looks like ref's navy strip
    navy = mat("navy", (0.08, 0.1, 0.22))
    for s in (-1, 1):
        box(f"band_y{s}", (0, s * (41 + 12), 1.2 + 12 * 0.72 + 0.6), (160, 0.3, 0.5), navy)
    adboards()
    goal(-1); goal(1)
    tunnel("tun_home", -6); tunnel("tun_away", 6)
    # tunnels cut through the front rows: a red block above hides seating overlap
    dugout("dug_home", -16); dugout("dug_away", 16)
    scoreboard()

# ---------------------------------------------------------------- players
KIT = {
    "home": dict(shirt=(0.80, 0.03, 0.06), shorts=(0.96, 0.96, 0.96), socks=(0.05, 0.05, 0.05), sleeve=(0.80, 0.03, 0.06)),
    "gk": dict(shirt=(0.12, 0.75, 0.28), shorts=(0.05, 0.35, 0.12), socks=(0.12, 0.75, 0.28), sleeve=(0.12, 0.75, 0.28)),
    "ref": dict(shirt=(0.06, 0.06, 0.07), shorts=(0.06, 0.06, 0.07), socks=(0.06, 0.06, 0.07), sleeve=(0.06, 0.06, 0.07)),
}

def player(p):
    pid = p["id"]; k = KIT[p.get("kit", "home")]; H = p.get("h", 1.0)
    skin = mat("skin_" + pid, tuple(p["skin"]), rough=0.6)
    shirt = mat("shirt_" + p.get("kit", "home"), k["shirt"], rough=0.7)
    shorts = mat("shorts_" + p.get("kit", "home"), k["shorts"])
    socks = mat("socks_" + p.get("kit", "home"), k["socks"])
    boot = mat("boot", (0.04, 0.04, 0.04), rough=0.4)
    hairm = mat("hair_" + pid, tuple(p["hairc"]), rough=0.9)
    eye = mat("eye", (0.02, 0.02, 0.02), rough=0.3)
    root = bpy.data.objects.new(pid, None); bpy.context.collection.objects.link(root)
    root.rotation_mode = 'XYZ'
    body = bpy.data.objects.new(pid + "_body", None); bpy.context.collection.objects.link(body)
    body.parent = root; body.scale = (H, H, H)
    # torso (rounded box) forward = +Y
    box(pid + "_torso", (0, 0, 1.22), (0.5, 0.3, 0.6), shirt, parent=body, bevel=0.1)
    cyl(pid + "_shorts", (0, 0, 0.86), 0.21, 0.24, shorts, parent=body, verts=12)
    # back name + number
    if p.get("num") != "":
        bm = img_mat("back_" + pid, T + f"back_{pid}.png", alpha=True)
        plane(pid + "_num", (0, -0.152, 1.24), 0.42, 0.49, bm, rot=(math.pi / 2, 0, math.pi), parent=body)
    legs = {}
    for side, sx in (("L", -0.1), ("R", 0.1)):
        piv = bpy.data.objects.new(f"{pid}_leg{side}", None); bpy.context.collection.objects.link(piv)
        piv.parent = body; piv.location = (sx, 0, 0.86); piv.rotation_mode = 'XYZ'
        cyl(f"{pid}_thigh{side}", (0, 0, -0.2), 0.075, 0.28, skin, parent=piv)
        cyl(f"{pid}_sock{side}", (0, 0, -0.55), 0.072, 0.48, socks, parent=piv)
        box(f"{pid}_boot{side}", (0, 0.05, -0.8), (0.13, 0.26, 0.1), boot, parent=piv, bevel=0.03)
        legs[side] = piv
    arms = {}
    for side, sx in (("L", -0.3), ("R", 0.3)):
        piv = bpy.data.objects.new(f"{pid}_arm{side}", None); bpy.context.collection.objects.link(piv)
        piv.parent = body; piv.location = (sx, 0, 1.44); piv.rotation_mode = 'XYZ'
        sph(f"{pid}_shoulder{side}", (0, 0, -0.02), 0.1, shirt, parent=piv)
        cyl(f"{pid}_sleeve{side}", (0, 0, -0.1), 0.085, 0.16, shirt, parent=piv)
        gl = skin if p.get("kit") != "gk" else mat("glove", (0.95, 0.95, 0.95))
        cyl(f"{pid}_forearm{side}", (0, 0, -0.3), 0.06, 0.32, skin, parent=piv)
        sph(f"{pid}_hand{side}", (0, 0, -0.5), 0.075 if p.get("kit") != "gk" else 0.095, gl, parent=piv)
        if p.get("capt") and side == "L":
            cyl(f"{pid}_armband", (0, 0, -0.13), 0.095, 0.08, mat("armband", (1.0, 0.82, 0.05), emit=0.2), parent=piv, verts=14)
        arms[side] = piv
    # head
    hp = bpy.data.objects.new(pid + "_headp", None); bpy.context.collection.objects.link(hp)
    hp.parent = body; hp.location = (0, 0, 1.55); hp.rotation_mode = 'XYZ'
    cyl(pid + "_neck", (0, 0, 0.04), 0.07, 0.12, skin, parent=hp)
    sph(pid + "_head", (0, 0, 0.3), 0.22, skin, parent=hp, scale=(1, 0.95, 1.12))
    sph(pid + "_earL", (-0.215, 0, 0.29), 0.05, skin, parent=hp, scale=(0.6, 1, 1.2))
    sph(pid + "_earR", (0.215, 0, 0.29), 0.05, skin, parent=hp, scale=(0.6, 1, 1.2))
    for sx in (-0.075, 0.075):
        sph(pid + f"_eye{sx}", (sx, 0.195, 0.33), 0.03, eye, parent=hp, scale=(1, 0.6, 1.3), seg=8, ring=6)
        box(pid + f"_brow{sx}", (sx, 0.19, 0.41), (0.08, 0.03, 0.022), hairm, parent=hp)
    hs = p.get("hair")
    if hs == "short":
        sph(pid + "_hair", (0, -0.02, 0.36), 0.235, hairm, parent=hp, scale=(1, 1, 0.85))
        box(pid + "_fringe", (0, 0.1, 0.5), (0.36, 0.2, 0.08), hairm, parent=hp, bevel=0.03)
    elif hs == "swept":   # Bruno: fuller swept-back hair, a bit of volume on top
        sph(pid + "_hair", (0, -0.04, 0.4), 0.245, hairm, parent=hp, scale=(1.0, 1.05, 0.85))
        sph(pid + "_quiff", (0, 0.05, 0.55), 0.17, hairm, parent=hp, scale=(1.1, 1.2, 0.6))
    elif hs == "buzz":
        sph(pid + "_hair", (0, -0.01, 0.34), 0.226, hairm, parent=hp, scale=(1, 0.97, 0.95))
    elif hs == "curly":   # Zirkzee: tight dark curls on top
        sph(pid + "_hair", (0, -0.02, 0.4), 0.235, hairm, parent=hp, scale=(1, 1, 0.8))
        for i in range(10):
            a = 2 * math.pi * i / 10
            sph(pid + f"_curl{i}", (0.15 * math.cos(a), 0.15 * math.sin(a) - 0.02, 0.53), 0.07, hairm, parent=hp, seg=8, ring=6)
    if hs not in ("bald",):
        # hide hair from covering the face: shift caps back handled by placement
        pass
    if p.get("beard"):
        sph(pid + "_beard", (0, 0.04, 0.2), 0.215, hairm, parent=hp, scale=(1.02, 0.95, 0.72))
        # face cut-out: a skin patch over the beard where mouth/cheeks are
        sph(pid + "_cheek", (0, 0.07, 0.27), 0.19, skin, parent=hp, scale=(0.9, 0.85, 0.5))
    sph(pid + "_nose", (0, 0.22, 0.28), 0.035, skin, parent=hp, seg=8, ring=6)
    return dict(root=root, legL=legs["L"], legR=legs["R"], armL=arms["L"], armR=arms["R"], head=hp, body=body)

def ball():
    wm = mat("ballw", (0.97, 0.97, 0.97), rough=0.35); bm = mat("ballb", (0.03, 0.03, 0.03), rough=0.35)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.17)
    o = bpy.context.object; o.name = "ball"; o.rotation_mode = 'XYZ'
    o.data.materials.append(wm); o.data.materials.append(bm)
    # black patches around the 12 icosahedron vertices
    ico = [v.co.copy().normalized() for v in o.data.vertices][:12]
    bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data
    for poly in me.polygons:
        c = poly.center.normalized()
        poly.material_index = 1 if any((c - v).length < 0.36 for v in ico) else 0
        poly.use_smooth = False
    md = o.modifiers.new("s", "SUBSURF"); md.levels = 1; md.render_levels = 1
    return o

def build_all():
    clear(); world(); pitch(); stadium()
    P = json.load(open(D + "/players.json"))
    actors = {p["id"]: player(p) for p in P}
    b = ball()
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("camdata")); bpy.context.collection.objects.link(cam)
    cam.rotation_mode = 'QUATERNION'; cam.data.clip_end = 600; cam.data.sensor_fit = 'VERTICAL'
    bpy.context.scene.camera = cam
    return actors, b, cam
