# v47 "We live on the offside line" - the world (Blender 4.0, run inside film.py)
# Soft pastel low-poly: a pitch the size of a country, a town along one white line,
# chunky blocky people (our own design: box body, rounded head, dot eyes), a giant yellow flag.
import bpy, bmesh, math, random
from mathutils import Matrix, Vector

R = random.Random(47)
X_START, X_END = -3200.0, 0.6
HOME, BAKER_X, DOCTOR_X, WED_X = -1500.0, -1540.0, -1580.0, -1620.0
MARKET = (-1110.0, -1000.0)
FARMS = (-700.0, -200.0)

# ---------------------------------------------------------------- materials + haze
def haze_group():
    ng = bpy.data.node_groups.new('Haze', 'ShaderNodeTree')
    ng.interface.new_socket(name='Color', in_out='INPUT', socket_type='NodeSocketColor')
    ng.interface.new_socket(name='Color', in_out='OUTPUT', socket_type='NodeSocketColor')
    n = ng.nodes; l = ng.links
    gi = n.new('NodeGroupInput'); go = n.new('NodeGroupOutput')
    cam = n.new('ShaderNodeCameraData')
    dist = n.new('ShaderNodeValue'); dist.name = 'HazeDist'; dist.outputs[0].default_value = 900.0
    mx = n.new('ShaderNodeValue'); mx.name = 'HazeMax'; mx.outputs[0].default_value = 0.85
    col = n.new('ShaderNodeRGB'); col.name = 'HazeCol'; col.outputs[0].default_value = (0.82, 0.88, 0.96, 1)
    d1 = n.new('ShaderNodeMath'); d1.operation = 'DIVIDE'
    l.new(cam.outputs['View Z Depth'], d1.inputs[0]); l.new(dist.outputs[0], d1.inputs[1])
    m1 = n.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; m1.inputs[1].default_value = -1.0
    l.new(d1.outputs[0], m1.inputs[0])
    ex = n.new('ShaderNodeMath'); ex.operation = 'EXPONENT'; l.new(m1.outputs[0], ex.inputs[0])
    sb = n.new('ShaderNodeMath'); sb.operation = 'SUBTRACT'; sb.inputs[0].default_value = 1.0
    l.new(ex.outputs[0], sb.inputs[1])
    mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; l.new(sb.outputs[0], mm.inputs[0]); l.new(mx.outputs[0], mm.inputs[1])
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    l.new(mm.outputs[0], mix.inputs['Factor']); l.new(gi.outputs[0], mix.inputs[6]); l.new(col.outputs[0], mix.inputs[7])
    l.new(mix.outputs[2], go.inputs[0])
    return ng

HAZE = None
MATS = {}
SAT = 1.0          # v2 look: pastel colours pushed richer (set by film2 before build)
NOSAT = ('skin', 'eye', 'white', 'cloud', 'chalk', 'led', 'amber', 'moon', 'snow', 'post', 'net', 'numwhite', 'lamp', 'window', 'steel', 'rail', 'concrete', 'mountain', 'screen', 'boardframe', 'veil', 'pillow', 'lid', 'bag', 'hl')
def rich(col, k=None):
    import colorsys
    k = SAT if k is None else k
    if k == 1.0: return col
    h, s, v = colorsys.rgb_to_hsv(*col)
    if s < 0.08: return col
    s = min(1.0, s * k); v = v * (1.0 - 0.12 * (k - 1.0))
    return colorsys.hsv_to_rgb(h, s, v)
FAC = None         # v2 look: callback(name) -> textured wall material, or None
def mat(name, col, emit=0.0, rough=0.85, haze=True):
    if name in MATS: return MATS[name]
    if not name.startswith(NOSAT): col = rich(col, 1.12 if name.startswith('skin') else None)
    elif name.startswith('skin'): col = rich(col, 1.1)
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = 0.2
    rgb = nt.nodes.new('ShaderNodeRGB'); rgb.outputs[0].default_value = (*col, 1)
    if haze:
        g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = HAZE
        nt.links.new(rgb.outputs[0], g.inputs[0]); nt.links.new(g.outputs[0], b.inputs['Base Color'])
    else:
        nt.links.new(rgb.outputs[0], b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value = (*col, 1)
        b.inputs['Emission Strength'].default_value = emit
    m.diffuse_color = (*col, 1)
    MATS[name] = m
    return m

def ground_mat():
    m = bpy.data.materials.new('ground'); m.use_nodes = True
    nt = m.node_tree; n = nt.nodes; l = nt.links; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.95
    b.inputs['Specular IOR Level'].default_value = 0.1
    tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs[0])
    dv = n.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = 24.0; l.new(sep.outputs[1], dv.inputs[0])
    fl = n.new('ShaderNodeMath'); fl.operation = 'FLOOR'; l.new(dv.outputs[0], fl.inputs[0])
    md = n.new('ShaderNodeMath'); md.operation = 'FLOORED_MODULO'; md.inputs[1].default_value = 2.0; l.new(fl.outputs[0], md.inputs[0])
    mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs[6].default_value = (0.36, 0.62, 0.30, 1); mix.inputs[7].default_value = (0.43, 0.70, 0.35, 1)
    l.new(md.outputs[0], mix.inputs['Factor'])
    g = n.new('ShaderNodeGroup'); g.node_tree = HAZE
    l.new(mix.outputs[2], g.inputs[0]); l.new(g.outputs[0], b.inputs['Base Color'])
    return m

# ---------------------------------------------------------------- mesh builder
class MB:
    def __init__(s):
        s.bm = bmesh.new(); s.mats = []
    def _mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def _merge(s, tb, m, smooth, M):
        bmesh.ops.transform(tb, matrix=M, verts=tb.verts)
        i = s._mi(m)
        for f in tb.faces:
            f.material_index = i; f.smooth = smooth
        me = bpy.data.meshes.new('tmp'); tb.to_mesh(me); tb.free()
        s.bm.from_mesh(me); bpy.data.meshes.remove(me)
    def box(s, size, c, m, M=Matrix(), bevel=0.0, smooth=False, rot=None, seg=3):
        tb = bmesh.new(); bmesh.ops.create_cube(tb, size=1.0)
        bmesh.ops.scale(tb, vec=Vector(size), verts=tb.verts)
        if bevel:
            bmesh.ops.bevel(tb, geom=list(tb.edges) + list(tb.verts), offset=bevel, segments=seg, profile=0.5, affect='EDGES')
        if rot: bmesh.ops.rotate(tb, cent=(0, 0, 0), matrix=rot, verts=tb.verts)
        bmesh.ops.translate(tb, vec=Vector(c), verts=tb.verts)
        s._merge(tb, m, smooth, M)
    def sphere(s, r, c, m, M=Matrix(), scale=(1, 1, 1), seg=10, smooth=True):
        tb = bmesh.new(); bmesh.ops.create_uvsphere(tb, u_segments=seg, v_segments=max(4, seg // 2 + 1), radius=r)
        bmesh.ops.scale(tb, vec=Vector(scale), verts=tb.verts)
        bmesh.ops.translate(tb, vec=Vector(c), verts=tb.verts)
        s._merge(tb, m, smooth, M)
    def ico(s, r, c, m, M=Matrix(), scale=(1, 1, 1), sub=1):
        tb = bmesh.new(); bmesh.ops.create_icosphere(tb, subdivisions=sub, radius=r)
        bmesh.ops.scale(tb, vec=Vector(scale), verts=tb.verts)
        bmesh.ops.translate(tb, vec=Vector(c), verts=tb.verts)
        s._merge(tb, m, False, M)
    def cone(s, r1, r2, h, c, m, M=Matrix(), seg=8, rot=None, smooth=False):
        tb = bmesh.new(); bmesh.ops.create_cone(tb, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h)
        if rot: bmesh.ops.rotate(tb, cent=(0, 0, 0), matrix=rot, verts=tb.verts)
        bmesh.ops.translate(tb, vec=Vector(c), verts=tb.verts)
        s._merge(tb, m, smooth, M)
    def prism(s, w, d, h, c, m, M=Matrix()):
        # roof: ridge along x
        tb = bmesh.new()
        x, y = w / 2, d / 2
        v = [tb.verts.new(p) for p in [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x, 0, h), (x, 0, h)]]
        for f in [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]:
            tb.faces.new([v[i] for i in f])
        bmesh.ops.recalc_face_normals(tb, faces=tb.faces)
        bmesh.ops.translate(tb, vec=Vector(c), verts=tb.verts)
        s._merge(tb, m, False, M)
    def text(s, body, size, c, m, M=Matrix(), rot=None, extrude=0.01):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = body; cu.size = size; cu.extrude = extrude
        cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
        ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
        tb = bmesh.new(); tb.from_mesh(me); bpy.data.meshes.remove(me)
        if rot: bmesh.ops.rotate(tb, cent=(0, 0, 0), matrix=rot, verts=tb.verts)
        bmesh.ops.translate(tb, vec=Vector(c), verts=tb.verts)
        s._merge(tb, m, False, M)
    def obj(s, name, coll=None, loc=(0, 0, 0)):
        me = bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        ob = bpy.data.objects.new(name, me); ob.location = loc
        (coll or bpy.context.scene.collection).objects.link(ob)
        return ob
    def mesh(s, name):
        me = bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        return me

RX90 = Matrix.Rotation(math.radians(90), 3, 'X')

# ---------------------------------------------------------------- people
PIV = {'legL': (-0.15, 0, 0.82), 'legR': (0.15, 0, 0.82), 'armL': (-0.43, 0, 1.46),
       'armR': (0.43, 0, 1.46), 'head': (0, 0, 1.5), 'torso': (0, 0, 0)}

def person_geo(get, look):
    """get(part) -> (MB, Matrix). look: dict of colours/options. Front faces -Y."""
    M = lambda p: get(p)
    shirt = mat('shirt_' + look['shirt_n'], look['shirt']); pants = mat('pants_' + look['pants_n'], look['pants'])
    skin = mat('skin_' + look.get('skin_n', 'a'), look.get('skin', (0.96, 0.80, 0.66)))
    shoe = mat('shoe', (0.22, 0.22, 0.25)); eye = mat('eye', (0.03, 0.03, 0.04), rough=0.3)
    hair = mat('hair_' + look['hair_n'], look['hair'])
    # legs
    for p in ('legL', 'legR'):
        mb, Mx = get(p)
        if look.get('dress'):
            continue
        mb.box((0.27, 0.30, 0.62), (0, 0, -0.31), pants, Mx)
        sock = look.get('socks')
        if sock: mb.box((0.275, 0.305, 0.28), (0, 0, -0.52), mat('sock_' + look['shirt_n'], sock), Mx)
        mb.box((0.29, 0.38, 0.2), (0, -0.04, -0.72), shoe, Mx)
        if not look.get('low'): mb.box((0.3, 0.39, 0.05), (0, -0.04, -0.8), mat('sole', (0.95, 0.95, 0.93)), Mx)
        if look.get('mud'):
            mb.box((0.18, 0.02, 0.12), (0.02, -0.155, -0.25), mat('mud', (0.42, 0.30, 0.20)), Mx)
            mb.box((0.12, 0.02, 0.1), (-0.04, -0.155, -0.45), mat('mud', (0.42, 0.30, 0.20)), Mx)
    # torso
    mb, Mx = get('torso')
    if look.get('dress'):
        mb.cone(0.55, 0.3, 1.0, (0, 0, 0.5), shirt, Mx, seg=10)
        mb.box((0.62, 0.36, 0.7), (0, 0, 1.15), shirt, Mx)
    elif look.get('coat'):
        mb.box((0.7, 0.4, 1.05), (0, 0, 1.0), shirt, Mx)
        red = mat('cross', (0.9, 0.2, 0.22))
        mb.box((0.06, 0.02, 0.2), (0.17, -0.205, 1.25), red, Mx); mb.box((0.2, 0.02, 0.06), (0.17, -0.205, 1.25), red, Mx)
    else:
        mb.box((0.66, 0.36, 0.7), (0, 0, 1.16), shirt, Mx, bevel=0 if look.get('low') else 0.03, seg=2)
        if not look.get('low') and not look.get('scarf'):
            cc = look.get('trim', tuple(max(0, x * 0.55) for x in look['shirt']))
            mb.box((0.3, 0.37, 0.05), (0, 0, 1.49), mat('trim_' + look['shirt_n'], cc), Mx)
    if look.get('number'):
        wht = mat('numwhite', (0.97, 0.97, 0.95))
        mb.text(look['number'], 0.42, (0, 0.185, 1.18), wht, Mx, rot=Matrix.Rotation(math.pi, 3, 'Z') @ RX90)
        mb.text(look['number'], 0.16, (0.16, -0.185, 1.33), wht, Mx, rot=RX90)
    if look.get('mud'):
        mb.box((0.2, 0.02, 0.14), (-0.14, -0.185, 0.98), mat('mud', (0.42, 0.30, 0.20)), Mx)
    if look.get('scarf'):
        sa = mat('scarfA', look['scarf']); sb = mat('scarfB', (1, 1, 1))
        mb.box((0.7, 0.42, 0.13), (0, 0, 1.47), sa, Mx, bevel=0.03)
        for k in range(4): mb.box((0.16, 0.05, 0.12), (0.14, -0.21, 1.33 - 0.13 * k), sa if k % 2 else sb, Mx)
    if look.get('bowtie'):
        mb.box((0.14, 0.03, 0.06), (0, -0.19, 1.44), mat('black', (0.05, 0.05, 0.06)), Mx)
    # arms
    for p in ('armL', 'armR'):
        mb, Mx = get(p)
        mb.box((0.2, 0.24, 0.52), (0, 0, -0.22), shirt, Mx)
        if not look.get('low'):
            cc = look.get('trim', tuple(max(0, x * 0.55) for x in look['shirt']))
            mb.box((0.21, 0.25, 0.07), (0, 0, -0.43), mat('trim_' + look['shirt_n'], cc), Mx)
        mb.box((0.18, 0.2, 0.18), (0, 0, -0.55), skin, Mx)
        if look.get('watch') and p == 'armL':
            mb.box((0.22, 0.24, 0.08), (0, 0, -0.44), mat('watch', (0.1, 0.1, 0.12)), Mx)
            mb.box((0.02, 0.12, 0.1), (-0.115, 0, -0.44), mat('watchface', (0.9, 0.95, 1.0), emit=0.6), Mx)
            mb.box((0.17, 0.02, 0.15), (0, -0.13, -0.44), mat('watchface', (0.9, 0.95, 1.0), emit=0.6), Mx)    # big dial on the front of the wrist
            mb.box((0.012, 0.01, 0.06), (0, -0.142, -0.43), mat('eye', (0.03, 0.03, 0.04)), Mx); mb.box((0.05, 0.01, 0.012), (0.02, -0.142, -0.44), mat('eye', (0.03, 0.03, 0.04)), Mx)
    # head
    mb, Mx = get('head')
    LP = look.get('low')
    mb.box((0.5, 0.46, 0.46), (0, 0, 0.25), skin, Mx, bevel=0 if LP else 0.1, smooth=not LP)
    e = look.get('eyes', 'open')
    for sx in (-0.105, 0.105):
        if e == 'open' and LP:
            mb.box((0.07, 0.02, 0.1), (sx, -0.232, 0.29), eye, Mx)
        elif e == 'open':
            mb.sphere(0.042, (sx, -0.225, 0.29), eye, Mx, scale=(1, 0.45, 1.3), seg=8)
        elif e == 'closed':
            mb.box((0.09, 0.02, 0.018), (sx, -0.232, 0.27), eye, Mx)
        elif e == 'tired':
            mb.sphere(0.04, (sx, -0.225, 0.27), eye, Mx, scale=(1, 0.45, 0.75), seg=8)
            mb.box((0.11, 0.03, 0.03), (sx, -0.226, 0.305), mat('lid', (0.88, 0.70, 0.58)), Mx)
            mb.box((0.08, 0.02, 0.012), (sx, -0.232, 0.215), mat('bag', (0.72, 0.55, 0.50)), Mx)
    if not LP:
        hairc = mat('brow_' + look['hair_n'], tuple(x * 0.7 for x in look['hair']))
        for sx in (-0.105, 0.105):
            if e == 'open':
                mb.sphere(0.013, (sx + 0.014, -0.243, 0.305), mat('hl', (1, 1, 1), emit=0.4), Mx, seg=6)
            tilt = Matrix.Rotation((0.25 if e == 'tired' else -0.12) * (1 if sx > 0 else -1), 3, 'Y')
            mb.box((0.11, 0.025, 0.028), (sx, -0.232, 0.375 if e != 'tired' else 0.36), hairc, Mx, rot=tilt)
            mb.box((0.075, 0.01, 0.04), (sx * 1.55, -0.229, 0.205), mat('blush', (0.98, 0.62, 0.6)), Mx)
        mb.box((0.06, 0.04, 0.06), (0, -0.245, 0.235), skin, Mx, bevel=0.015, smooth=True)
    if look.get('glasses'):
        gl = mat('glasses', (0.1, 0.1, 0.12))
        for sx in (-0.105, 0.105):
            mb.box((0.13, 0.02, 0.02), (sx, -0.245, 0.35), gl, Mx); mb.box((0.13, 0.02, 0.02), (sx, -0.245, 0.23), gl, Mx)
            mb.box((0.02, 0.02, 0.12), (sx - 0.065, -0.245, 0.29), gl, Mx); mb.box((0.02, 0.02, 0.12), (sx + 0.065, -0.245, 0.29), gl, Mx)
        mb.box((0.08, 0.02, 0.02), (0, -0.245, 0.32), gl, Mx)
    mo = look.get('mouth', 'neutral')
    if mo == 'smile':
        for k in range(5):
            a = math.radians(-60 + 30 * k)
            mb.box((0.035, 0.02, 0.026), (0.085 * math.sin(a), -0.232, 0.205 - 0.045 * math.cos(a) + 0.045), eye, Mx)
    elif mo == 'open':
        mb.box((0.11, 0.02, 0.09), (0, -0.232, 0.16), eye, Mx)
    elif mo == 'flat':
        mb.box((0.11, 0.02, 0.022), (0, -0.232, 0.17), eye, Mx)
    else:
        mb.box((0.1, 0.02, 0.02), (0, -0.232, 0.17), eye, Mx)
    h = look.get('hairstyle', 'flat')
    if h == 'flat':
        mb.box((0.53, 0.49, 0.13), (0, 0.01, 0.47), hair, Mx, bevel=0 if LP else 0.04)
        mb.box((0.53, 0.14, 0.3), (0, 0.18, 0.36), hair, Mx, bevel=0 if LP else 0.04)
    elif h == 'cap':
        mb.box((0.54, 0.5, 0.14), (0, 0.0, 0.5), hair, Mx, bevel=0.05)
        mb.box((0.4, 0.22, 0.04), (0, -0.3, 0.44), hair, Mx)
    elif h == 'long':
        mb.box((0.54, 0.5, 0.13), (0, 0.01, 0.47), hair, Mx, bevel=0.04)
        mb.box((0.56, 0.18, 0.55), (0, 0.17, 0.2), hair, Mx, bevel=0.04)
    elif h == 'spiky':
        mb.box((0.53, 0.49, 0.1), (0, 0.01, 0.46), hair, Mx, bevel=0.03)
        for k in range(7):
            a = -0.22 + 0.075 * k
            mb.cone(0.07, 0.0, 0.13, (a, 0.02 + 0.05 * (k % 2), 0.55), hair, Mx, seg=4, rot=Matrix.Rotation(-0.25 * a / 0.22, 3, 'Y'))
        mb.box((0.53, 0.14, 0.28), (0, 0.18, 0.36), hair, Mx, bevel=0.03)
    elif h == 'bun':
        mb.box((0.54, 0.5, 0.13), (0, 0.01, 0.47), hair, Mx, bevel=0.04)
        mb.box((0.56, 0.16, 0.34), (0, 0.18, 0.33), hair, Mx, bevel=0.04)
        mb.sphere(0.15, (0, 0.12, 0.62), hair, Mx, seg=10)
    elif h == 'curly':
        rr = random.Random(len(look['hair_n']) + int(look['shirt'][0] * 100))
        for k in range(16):
            a = 2 * math.pi * k / 16
            mb.ico(0.11, (0.24 * math.cos(a), 0.03 + 0.2 * math.sin(a), 0.46 + rr.uniform(-0.03, 0.05)), hair, Mx, sub=1)
        mb.ico(0.2, (0, 0.05, 0.53), hair, Mx, sub=1); mb.box((0.52, 0.16, 0.3), (0, 0.18, 0.33), hair, Mx, bevel=0.05)
    elif h == 'beanie':
        bc = mat('beanie_' + look['hair_n'], look.get('hatcol', (0.95, 0.5, 0.45)))
        mb.sphere(0.29, (0, 0.0, 0.46), bc, Mx, scale=(0.95, 0.88, 0.7), seg=12)
        mb.box((0.56, 0.52, 0.1), (0, 0.0, 0.43), mat('beanieRim', (0.98, 0.96, 0.92)), Mx, bevel=0.04)
        mb.sphere(0.1, (0, 0.0, 0.68), mat('beanieRim', (0.98, 0.96, 0.92)), Mx, seg=8)
    elif h == 'chef':
        mb.cone(0.22, 0.26, 0.32, (0, 0, 0.62), mat('white', (0.98, 0.98, 0.97)), Mx, seg=10, smooth=True)
        mb.sphere(0.27, (0, 0, 0.8), mat('white', (0.98, 0.98, 0.97)), Mx, scale=(1, 1, 0.6), seg=10)
    elif h == 'veil':
        mb.box((0.53, 0.49, 0.13), (0, 0.01, 0.47), hair, Mx, bevel=0.04)
        mb.box((0.6, 0.06, 0.9), (0, 0.27, 0.05), mat('veil', (0.99, 0.99, 1.0)), Mx)
        for k in range(5):
            mb.sphere(0.04, (-0.16 + 0.08 * k, -0.05, 0.56), mat('flower', (1.0, 0.7, 0.8)), Mx, seg=6)
    if look.get('whistle'):
        mb.box((0.05, 0.12, 0.05), (0.04, -0.28, 0.17), mat('steel', (0.75, 0.78, 0.84)), Mx, bevel=0.015)
        mb.box((0.006, 0.12, 0.006), (0.0, -0.2, 0.12), eye, Mx)
    if look.get('sweat'):
        mb.sphere(0.035, (0.17, -0.23, 0.36), mat('sweat', (0.7, 0.88, 1.0), rough=0.1), Mx, scale=(1, 0.6, 1.4), seg=6)

def make_rig(name, look, coll):
    """Hero person: root empty + one object per part, pivots at joints."""
    root = bpy.data.objects.new(name, None); coll.objects.link(root)
    parts = {}
    mbs = {p: MB() for p in PIV}
    person_geo(lambda p: (mbs[p], Matrix()), look)
    for p, mb in mbs.items():
        ob = mb.obj(name + '_' + p, coll, loc=PIV[p]); ob.parent = root
        parts[p] = ob
    root['parts'] = list(parts.keys())
    return root, parts

def _eul(r):
    from mathutils import Euler
    return Euler(r, 'XYZ').to_matrix().to_4x4()

POSES = {  # part -> euler (rad); 'body' -> 4x4 extra transform
    'stand': {},
    'cheer': {'armL': (0, 2.6, 0), 'armR': (0, -2.6, 0), 'head': (-0.15, 0, 0)},
    'wave': {'armR': (0, -2.7, 0.3), 'armL': (0, 0.15, 0), 'head': (0, 0, 0.2)},
    'hips': {'armL': (0, 0.5, 0), 'armR': (0, -0.5, 0), 'head': (0, 0, -0.2)},
    'point': {'armR': (-1.5, 0, 0), 'head': (0.1, 0, 0)},
    'sit': {'legL': (-1.57, 0, 0.05), 'legR': (-1.57, 0, -0.05), 'armL': (-0.5, 0.1, 0), 'armR': (-0.5, -0.1, 0), 'body': Matrix.Translation((0, 0, -0.52))},
    'sitcheer': {'legL': (-1.57, 0, 0.05), 'legR': (-1.57, 0, -0.05), 'armL': (0, 2.5, 0), 'armR': (0, -2.5, 0), 'body': Matrix.Translation((0, 0, -0.52))},
    'chat': {'armR': (-0.6, -0.3, 0), 'head': (0, 0, 0.6)},
    'lookup': {'head': (-0.35, 0, 0), 'armL': (-0.3, 0.2, 0), 'armR': (-0.3, -0.2, 0)},
}

def make_joined(name, look, pose=None, body=None):
    mb = MB(); P = POSES.get(pose, pose or {}) if not isinstance(pose, dict) else pose
    B = (body or Matrix()) @ P.get('body', Matrix())
    person_geo(lambda p: (mb, B @ Matrix.Translation(PIV[p]) @ _eul(P.get(p, (0, 0, 0)))), look)
    return mb.mesh(name)

def baby_geo(mb, M, blanket=(0.62, 0.78, 0.98), hat=(0.98, 0.62, 0.66)):
    """A swaddled baby, lying along +X, face toward -Y: big round head, knit hat, dummy, closed eyes."""
    sk = mat('skin_baby', (0.99, 0.84, 0.74)); bl = mat('swaddle', blanket); bl2 = mat('swaddleB', (0.99, 0.97, 0.92))
    mb.sphere(0.34, (0, 0, 0), bl, M, scale=(1.45, 0.75, 0.72), seg=14)          # swaddle bundle
    mb.box((0.62, 0.02, 0.1), (0.05, -0.255, 0.08), bl2, M, rot=Matrix.Rotation(0.2, 3, 'Y'))  # blanket fold
    mb.box((0.5, 0.02, 0.08), (-0.05, -0.255, -0.1), bl2, M, rot=Matrix.Rotation(-0.15, 3, 'Y'))
    hx = 0.52
    mb.sphere(0.24, (hx, 0, 0.04), sk, M, seg=16)                             # big round head
    mb.sphere(0.25, (hx + 0.06, 0.02, 0.08), mat('beanie_baby', hat), M, scale=(0.9, 1.0, 1.0), seg=14)  # knit hat (back/top)
    mb.sphere(0.07, (hx + 0.3, 0.02, 0.1), mat('beanieRim', (0.98, 0.96, 0.92)), M, seg=8)  # pompom
    eye = mat('eye', (0.03, 0.03, 0.04), rough=0.3)
    for dz in (-0.07, 0.07):  # closed eyes, curved
        mb.box((0.012, 0.02, 0.07), (hx - 0.04, -0.228, 0.04 + dz), eye, M)
    mb.sphere(0.045, (hx - 0.13, -0.215, 0.04), mat('dummy', (0.55, 0.85, 0.98), rough=0.3), M, scale=(0.6, 0.5, 1.4), seg=8)
    mb.sphere(0.022, (hx - 0.13, -0.245, 0.04), mat('dummyR', (0.98, 0.98, 0.98)), M, seg=6)
    for dz in (-0.12, 0.12): mb.box((0.03, 0.01, 0.05), (hx - 0.1, -0.235, 0.04 + dz * 1.1), mat('blush', (0.98, 0.62, 0.6)), M)

PAL_SHIRT = [('pink', (0.98, 0.66, 0.72)), ('mint', (0.58, 0.88, 0.74)), ('sky', (0.55, 0.74, 0.98)),
             ('lilac', (0.78, 0.66, 0.95)), ('peach', (1.0, 0.76, 0.56)), ('lemon', (0.98, 0.92, 0.55)),
             ('teal', (0.36, 0.72, 0.74)), ('white', (0.94, 0.94, 0.92)), ('rose', (0.92, 0.45, 0.5)),
             ('grey', (0.65, 0.66, 0.7))]
PAL_PANTS = [('navy', (0.24, 0.3, 0.52)), ('denim', (0.35, 0.45, 0.7)), ('khaki', (0.72, 0.64, 0.48)),
             ('char', (0.3, 0.3, 0.34))]
PAL_HAIR = [('brown', (0.42, 0.27, 0.16)), ('black', (0.12, 0.1, 0.1)), ('blond', (0.9, 0.76, 0.42)),
            ('ginger', (0.8, 0.42, 0.2)), ('greyh', (0.75, 0.75, 0.75))]
PAL_SKIN = [('a', (0.96, 0.80, 0.66)), ('b', (0.82, 0.62, 0.45)), ('c', (0.55, 0.38, 0.26)), ('d', (0.98, 0.86, 0.74))]

CROWD_SHIRTS = [('c_red', (0.90, 0.25, 0.27)), ('c_cobalt', (0.22, 0.45, 0.85)), ('c_teal', (0.16, 0.62, 0.58)),
    ('c_orange', (0.96, 0.55, 0.22)), ('c_yellow', (0.98, 0.82, 0.30)), ('c_purple', (0.56, 0.34, 0.76)),
    ('c_pink', (0.95, 0.50, 0.62)), ('c_mint', (0.40, 0.82, 0.62)), ('c_sky', (0.45, 0.72, 0.95)),
    ('c_white', (0.95, 0.95, 0.93)), ('c_green', (0.36, 0.62, 0.30)), ('c_navy', (0.18, 0.24, 0.42))]
def crowd_looks(n):
    out = []
    for i in range(n):
        s = CROWD_SHIRTS[i % len(CROWD_SHIRTS)]; p = PAL_PANTS[(i * 3) % len(PAL_PANTS)]
        h = PAL_HAIR[(i * 7) % len(PAL_HAIR)]; k = PAL_SKIN[(i * 5) % len(PAL_SKIN)]
        out.append(dict(shirt_n=s[0], shirt=s[1], pants_n=p[0], pants=p[1], hair_n=h[0], hair=h[1],
                        skin_n=k[0], skin=k[1], hairstyle=['flat', 'cap', 'long', 'spiky', 'bun', 'flat'][i % 6]))
    return out

# ---------------------------------------------------------------- props
def house_mesh(i):
    rr = random.Random(100 + i)
    walls = [(0.98, 0.93, 0.86), (0.96, 0.84, 0.80), (0.86, 0.92, 0.96), (0.98, 0.95, 0.75), (0.88, 0.95, 0.86), (0.95, 0.88, 0.95)]
    roofs = [(0.86, 0.36, 0.30), (0.33, 0.45, 0.72), (0.58, 0.38, 0.28), (0.92, 0.55, 0.30), (0.40, 0.62, 0.45)]
    w = rr.uniform(7, 10); d = rr.uniform(6, 8); h = rr.uniform(5.5, 7.5)
    mb = MB()
    wm = (FAC('wall', i) if FAC else None) or mat('wall%d' % (i % 6), walls[i % 6])
    rm = (FAC('roof', i % 5, roofs[i % 5]) if FAC else None) or mat('roof%d' % (i % 5), roofs[i % 5])
    trim = mat('htrim', (0.97, 0.96, 0.93))
    mb.box((w, d, h), (0, 0, h / 2), wm)
    mb.box((w + 0.3, d + 0.3, 0.35), (0, 0, 0.17), mat('plinth', (0.62, 0.58, 0.55)))
    mb.box((w + 0.25, d + 0.25, 0.25), (0, 0, h - 0.1), trim)
    mb.prism(w + 1.0, d + 1.2, rr.uniform(2.6, 3.6), (0, 0, h + 0.05), rm)
    dx = rr.uniform(-1, 1)
    mb.box((1.3, 0.25, 2.4), (dx, -d / 2 - 0.05, 1.2), mat('door%d' % (i % 3), [(0.30, 0.45, 0.70), (0.75, 0.25, 0.25), (0.25, 0.5, 0.35)][i % 3]))
    mb.box((1.6, 0.3, 0.15), (dx, -d / 2 - 0.08, 2.5), trim)
    if FAC is None:
        win = MATS['window']
        for wx in (-w / 3, w / 3):
            mb.box((1.2, 0.15, 1.1), (wx, -d / 2 - 0.05, h * 0.62), win)
    if i % 2 == 0:   # striped awning over the door
        aw = mat('awning%d' % (i % 4), [(0.92, 0.28, 0.3), (0.2, 0.5, 0.85), (0.98, 0.78, 0.2), (0.25, 0.65, 0.45)][i % 4])
        mb.box((2.4, 1.1, 0.12), (dx, -d / 2 - 0.55, 2.85), aw, rot=Matrix.Rotation(-0.35, 3, 'X'))
    else:            # balcony with plants
        mb.box((3.0, 1.0, 0.15), (-dx, -d / 2 - 0.5, h * 0.55), trim)
        mb.box((3.0, 0.06, 0.6), (-dx, -d / 2 - 0.98, h * 0.55 + 0.35), mat('railw', (0.25, 0.27, 0.3)))
        for k in range(3): mb.ico(0.32, (-dx - 1.0 + k, -d / 2 - 0.5, h * 0.55 + 0.4), mat('leafB', (0.30, 0.62, 0.28)), sub=1)
    for k in range(rr.randint(1, 3)):   # flower pots by the wall
        px = rr.uniform(-w / 2 + 0.6, w / 2 - 0.6)
        if abs(px - dx) < 1.2: continue
        mb.box((0.6, 0.6, 0.5), (px, -d / 2 - 0.45, 0.25), mat('pot', (0.78, 0.45, 0.3)))
        mb.ico(0.42, (px, -d / 2 - 0.45, 0.75), mat('leafB', (0.30, 0.62, 0.28)), sub=1)
        mb.ico(0.12, (px + 0.15, -d / 2 - 0.8, 0.95), mat('flower%d' % (k % 3), [(0.98, 0.3, 0.45), (1.0, 0.85, 0.2), (0.95, 0.95, 0.98)][k % 3]), sub=1)
    mb.box((0.8, 0.8, 2.2), (w / 4, d / 5, h + 2.0), mat('chimney', (0.72, 0.42, 0.34)))
    mb.box((1.0, 1.0, 0.2), (w / 4, d / 5, h + 3.15), trim)
    return mb.mesh('house%d' % i)

def tree_mesh(i):
    mb = MB(); trunk = mat('trunk', (0.55, 0.4, 0.3))
    greens = [(0.30, 0.62, 0.26), (0.42, 0.70, 0.30), (0.26, 0.52, 0.30)]
    g = mat('leaf%d' % i, greens[i % 3])
    mb.cone(0.35, 0.3, 2.5, (0, 0, 1.25), trunk, seg=6)
    if i % 2:
        mb.ico(2.4, (0, 0, 4.2), g, sub=1); mb.ico(1.7, (1.0, 0.4, 5.3), g, sub=1)
    else:
        mb.cone(2.4, 0.0, 6.0, (0, 0, 5.0), g, seg=7)
    return mb.mesh('tree%d' % i)

def cloud_mesh(i):
    rr = random.Random(300 + i); mb = MB(); w = mat('cloud', (1, 1, 1), emit=0.35)
    for k in range(6):
        mb.ico(rr.uniform(14, 26), (rr.uniform(-40, 40), rr.uniform(-15, 15), rr.uniform(-4, 8)), w, scale=(1.2, 1, 0.75), sub=1)
    return mb.mesh('cloud%d' % i)

def dupli(name, child_mesh, pts, coll, parent=None):
    me = bpy.data.meshes.new(name + '_pts'); me.from_pydata(pts, [], []); me.update()
    host = bpy.data.objects.new(name + '_host', me); coll.objects.link(host)
    host.instance_type = 'VERTS'
    ch = bpy.data.objects.new(name, child_mesh); coll.objects.link(ch); ch.parent = host
    if parent: host.parent = parent
    return host, ch

# ---------------------------------------------------------------- build
def build():
    global HAZE
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    HAZE = haze_group()
    mat('window', (1.0, 0.86, 0.55), emit=0.0)
    W = {}
    coll = sc.collection
    # ground
    mb = MB(); mb.box((16000, 16000, 1), (0, 0, -0.5), ground_mat()); W['ground'] = mb.obj('ground')
    # line rig (everything that lives on the line moves with it)
    rig = bpy.data.objects.new('LineRig', None); coll.objects.link(rig); W['rig'] = rig
    mb = MB(); chalk = mat('chalk', (1, 1, 1), emit=0.25, rough=0.9)
    mb.box((X_END - X_START, 1.0, 0.04), ((X_START + X_END) / 2, 0, 0.02), chalk)
    W['line'] = mb.obj('chalkline'); W['line'].parent = rig
    mb = MB(); mb.box((X_END - X_START + 4000, 9.0, 0.03), ((X_START + X_END) / 2 - 2000, -3.0, 0.015), chalk)
    W['line_far'] = mb.obj('chalkline_far'); W['line_far'].parent = rig; W['line_far'].hide_render = True
    # crowd on the line
    heroes = [HOME, HOME + 0.75, BAKER_X, DOCTOR_X, WED_X, WED_X + 0.8, -1.3]
    xs = []; x = X_START + 1
    while x < -5.0:
        if all(abs(x - h) > 0.5 for h in heroes) and abs(x - BAKER_X - 1.4) > 1.0 and abs(x - DOCTOR_X - 1.4) > 1.0:
            xs.append(x)
        x += 0.76
    looks = crowd_looks(10)
    W['crowd'] = []
    W['crowd_open'] = []; W['crowd_closed'] = []
    for i, lk in enumerate(looks):
        me_o = make_joined('crowdA%d' % i, dict(lk, eyes='open'))
        me_c = make_joined('crowdC%d' % i, dict(lk, eyes='closed'))
        pts = [(xx + R.uniform(-0.04, 0.04), R.uniform(-0.03, 0.06), 0) for k, xx in enumerate(xs) if k % 10 == i]
        host, ch = dupli('crowd%d' % i, me_o, pts, coll, parent=rig)
        W['crowd'].append(ch); W['crowd_open'].append(me_o); W['crowd_closed'].append(me_c)
    # houses (rows behind the line, gap for farms; market stalls between)
    hmeshes = [house_mesh(i) for i in range(8)]
    hp = [[] for _ in range(8)]
    for row, y in enumerate([16, 30, 44, 58, 74, 92, 112]):
        x = X_START + R.uniform(0, 6)
        while x < -40:
            if not (FARMS[0] < x < FARMS[1]) and R.random() > 0.08:
                hp[R.randrange(8)].append((x, y + R.uniform(-2, 2), 0))
            x += R.uniform(12, 16)
    for i in range(8): dupli('house%d' % i, hmeshes[i], hp[i], coll)
    # trees
    tp = [[], []]
    for k in range(1600):
        x = R.uniform(X_START, 60); y = R.choice([R.uniform(8, 12), R.uniform(20, 140), R.uniform(140, 600)])
        if FARMS[0] < x < FARMS[1] and y < 140: continue
        tp[k % 2].append((x, y, 0))
    for k in range(700):
        tp[k % 2].append((R.uniform(-3200, 500), R.uniform(-1500, -120), 0))
    for i in range(2): dupli('tree%d' % i, tree_mesh(i), tp[i], coll)
    # market stalls
    mb = MB()
    aw = [mat('awnA', (0.95, 0.5, 0.5)), mat('awnB', (0.5, 0.7, 0.95)), mat('awnC', (0.95, 0.8, 0.4))]
    wood = mat('wood', (0.7, 0.55, 0.4)); white = mat('white', (0.98, 0.98, 0.97))
    fruit = [mat('fruitR', (0.95, 0.3, 0.3)), mat('fruitO', (1.0, 0.6, 0.2)), mat('fruitG', (0.5, 0.85, 0.3))]
    x = MARKET[0]; k = 0
    while x < MARKET[1]:
        y = 4.5
        mb.box((3.2, 1.6, 1.0), (x, y, 0.5), wood)
        for dx in (-1.5, 1.5):
            for dy in (-0.7, 0.7): mb.box((0.1, 0.1, 2.6), (x + dx, y + dy, 1.3), wood)
        for s in range(6):
            mb.box((0.55, 2.0, 0.12), (x - 1.375 + 0.55 * s, y, 2.65), aw[k % 3] if s % 2 == 0 else white)
        for f in range(6):
            mb.sphere(0.18, (x - 1.2 + 0.48 * f, y - 0.3, 1.15), fruit[(f + k) % 3], seg=6)
        x += 5.0; k += 1
    W['market'] = mb.obj('market')
    # farms: crop rows + barns + hay
    mb = MB()
    crops = [mat('cropA', (0.98, 0.85, 0.40)), mat('cropB', (0.70, 0.90, 0.40)), mat('soil', (0.6, 0.45, 0.32))]
    for fx in range(int(FARMS[0]) + 10, int(FARMS[1]) - 10, 60):
        for r in range(14):
            mb.box((50, 1.4, 1.1), (fx + 25, 8 + r * 3.2, 0.55), crops[(fx // 60 + r // 7) % 2])
        mb.box((50, 44, 0.05), (fx + 25, 30, 0.02), crops[2])
    for bx in range(int(FARMS[0]) + 40, int(FARMS[1]), 120):
        red = mat('barn', (0.85, 0.35, 0.32))
        mb.box((14, 10, 7), (bx, 62, 3.5), red); mb.prism(15, 11, 4, (bx, 62, 7), mat('roof1', (0.45, 0.55, 0.78)))
        for h in range(4): mb.cone(1.3, 1.3, 1.6, (bx + 12 + h * 3, 52, 0.8), mat('hay', (0.95, 0.82, 0.45)), seg=10, smooth=True)
    W['farms'] = mb.obj('farms')
    # clouds and mountains
    cm = [cloud_mesh(i) for i in range(4)]; cp = [[] for _ in range(4)]
    for k in range(90):
        cp[k % 4].append((R.uniform(-4500, 1500), R.uniform(-2500, 3500), R.uniform(140, 420)))
    for i in range(4): dupli('cloud%d' % i, cm[i], cp[i], coll)
    mb = MB(); mt = mat('mountain', (0.84, 0.88, 0.96)); snow = mat('snow', (1, 1, 1))
    for k in range(40):
        a = R.uniform(0, 2 * math.pi); r = R.uniform(4200, 5200); h = R.uniform(500, 1300)
        cx, cy = -1500 + r * math.cos(a), r * math.sin(a)
        mb.cone(h * 0.9, 0, h, (cx, cy, h / 2), mt, seg=5)
        mb.cone(h * 0.27, 0, h * 0.3, (cx, cy, h * 0.85 + 0.0), snow, seg=5)
    W['mountains'] = mb.obj('mountains')
    # goal + keeper
    mb = MB(); post = mat('post', (0.98, 0.98, 0.98), rough=0.4); net = mat('net', (0.92, 0.94, 0.96))
    gy = -42.0
    for gx in (-3.66, 3.66): mb.box((0.14, 0.14, 2.44), (gx, gy, 1.22), post)
    mb.box((7.46, 0.14, 0.14), (0, gy, 2.44), post)
    for k in range(13): mb.box((0.03, 2.0, 0.03), (-3.6 + k * 0.6, gy - 1.0, 2.3 - 0.0), net)
    for k in range(13): mb.box((0.03, 0.03, 2.4), (-3.6 + k * 0.6, gy - 2.0, 1.2), net)
    for k in range(5): mb.box((7.3, 0.03, 0.03), (0, gy - 2.0, 0.3 + k * 0.5), net)
    W['goal'] = mb.obj('goal')
    # big pitch markings near the defender: box lines
    mb = MB()
    for seg in [((40.3, 0.5, 0.04), (0, -42 + 16.5, 0.02)), ((0.5, 16.5, 0.04), (-20.15, -42 + 8.25, 0.02)),
                ((0.5, 16.5, 0.04), (20.15, -42 + 8.25, 0.02)), ((400, 0.5, 0.04), (0, -42, 0.02))]:
        mb.box(seg[0], seg[1], chalk)
    W['box'] = mb.obj('boxlines')
    # giant flag (pivot at the base)
    piv = bpy.data.objects.new('FlagPivot', None); coll.objects.link(piv); W['flag'] = piv
    mb = MB(); pole = mat('pole', (0.25, 0.22, 0.25))
    L = 130.0
    mb.cone(1.6, 1.4, L, (0, 0, L / 2), pole, seg=10, smooth=True)
    yel = mat('flagyellow', (1.0, 0.84, 0.05), emit=0.15)
    mb.box((56, 1.2, 40), (28, 0, L - 22), yel)
    mb.sphere(3.0, (0, 0, L + 1), pole, seg=10)
    fo = mb.obj('giantflag'); fo.parent = piv
    W['flagobj'] = fo
    # heroes
    W['narr'] = make_rig('narr', dict(shirt_n='coral', shirt=(0.95, 0.45, 0.38), pants_n='navy', pants=(0.24, 0.3, 0.52),
                                     hair_n='brown', hair=(0.42, 0.27, 0.16), hairstyle='flat'), coll)
    W['narr_smile'] = make_joined('narrsmile_head', dict(shirt_n='coral', shirt=(0.95, 0.45, 0.38), pants_n='navy', pants=(0.24, 0.3, 0.52), hair_n='brown', hair=(0.42, 0.27, 0.16), mouth='smile'))
    W['stepper'] = make_rig('stepper', dict(shirt_n='mint', shirt=(0.58, 0.88, 0.74), pants_n='denim', pants=(0.35, 0.45, 0.7),
                                           hair_n='blond', hair=(0.9, 0.76, 0.42), hairstyle='cap'), coll)
    W['def'] = make_rig('def', dict(shirt_n='defnavy', shirt=(0.16, 0.22, 0.42), pants_n='defwhite', pants=(0.95, 0.95, 0.93),
                                   socks=(0.16, 0.22, 0.42), hair_n='black', hair=(0.12, 0.1, 0.1), skin_n='b', skin=(0.82, 0.62, 0.45),
                                   number='5', mud=True, eyes='tired', mouth='flat', sweat=True), coll)
    W['keeper'] = make_rig('keeper', dict(shirt_n='kgreen', shirt=(0.45, 0.85, 0.45), pants_n='char', pants=(0.3, 0.3, 0.34),
                                         hair_n='ginger', hair=(0.8, 0.42, 0.2)), coll)
    W['baker'] = make_rig('baker', dict(shirt_n='white', shirt=(0.94, 0.94, 0.92), pants_n='char', pants=(0.3, 0.3, 0.34),
                                       hair_n='brown', hair=(0.42, 0.27, 0.16), hairstyle='chef', mouth='smile'), coll)
    W['doctor'] = make_rig('doctor', dict(shirt_n='coat', shirt=(0.97, 0.98, 1.0), pants_n='navy', pants=(0.24, 0.3, 0.52),
                                         hair_n='greyh', hair=(0.75, 0.75, 0.75), skin_n='c', skin=(0.55, 0.38, 0.26), coat=True), coll)
    W['bride'] = make_rig('bride', dict(shirt_n='bride', shirt=(0.99, 0.98, 0.97), pants_n='bride', pants=(0.99, 0.98, 0.97),
                                       hair_n='brown', hair=(0.42, 0.27, 0.16), hairstyle='veil', dress=True, mouth='smile', skin_n='d', skin=(0.98, 0.86, 0.74)), coll)
    W['groom'] = make_rig('groom', dict(shirt_n='suit', shirt=(0.22, 0.22, 0.26), pants_n='suit', pants=(0.22, 0.22, 0.26),
                                       hair_n='black', hair=(0.12, 0.1, 0.1), bowtie=True, mouth='smile', skin_n='b', skin=(0.82, 0.62, 0.45)), coll)
    # baker's bread cart / doctor's sign, on the line
    mb = MB(); bread = mat('bread', (0.85, 0.6, 0.32))
    mb.box((1.4, 0.9, 1.0), (0, 0, 0.5), wood)
    for k in range(4): mb.box((0.36, 0.22, 0.18), (-0.45 + k * 0.3, -0.1 + (k % 2) * 0.2, 1.09), bread, bevel=0.06, smooth=True)
    mb.box((0.08, 0.08, 2.2), (0.6, 0.3, 1.1), wood); mb.box((1.4, 0.08, 0.5), (0, 0.3, 2.25), mat('signblue', (0.5, 0.7, 0.95)))
    mb.text('BREAD', 0.32, (0, 0.24, 2.25), white, rot=RX90)
    W['cart'] = mb.obj('breadcart', loc=(BAKER_X + 1.4, 0.0, 0))
    mb = MB()
    mb.box((1.2, 0.8, 0.9), (0, 0, 0.45), white)
    mb.box((0.08, 0.08, 2.2), (0.0, 0.3, 1.1), post); mb.box((0.9, 0.08, 0.9), (0, 0.3, 2.3), white)
    red = mat('cross', (0.9, 0.2, 0.22))
    mb.box((0.22, 0.1, 0.7), (0, 0.24, 2.3), red); mb.box((0.7, 0.1, 0.22), (0, 0.24, 2.3), red)
    W['clinic'] = mb.obj('clinic', loc=(DOCTOR_X + 1.4, 0.0, 0))
    # ring
    mb = MB(); gold = mat('gold', (1.0, 0.8, 0.3), rough=0.25)
    tb = None
    mb.cone(0.05, 0.05, 0.02, (0, 0, 0), gold, seg=12, rot=RX90)
    W['ring'] = mb.obj('ring')
    # poof
    mb = MB(); pw = mat('poof', (1, 1, 1), emit=0.6)
    for k in range(9):
        a = k * 2 * math.pi / 9
        mb.ico(0.35, (0.5 * math.cos(a), 0.3 * math.sin(a), 0.9 + 0.5 * math.sin(2 * a)), pw, sub=1)
    W['poof'] = mb.obj('poof')
    # moon
    mb = MB(); mb.sphere(60, (0, 0, 0), mat('moon', (1, 0.97, 0.88), emit=4.0, haze=False), seg=16)
    W['moon'] = mb.obj('moon', loc=(-800, -4000, 900))
    return W
