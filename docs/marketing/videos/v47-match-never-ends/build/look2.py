# v47 v2 look - ported from v46 keeper-town look.py (AgX Punchy, warm low sun, GTAO, bloom,
# contact shadows, gradient sky, depth of field) + textures2.py facades on the stand houses.
import bpy, math
import world as K

TEX = '/home/user/Tierlist/.recordings/v47-match-never-ends/tex/'
FACADES = ['fac_cream', 'fac_blue', 'fac_pink', 'fac_mint', 'fac_lilac', 'fac_peach', 'fac_sand', 'fac_brick', 'fac_stone']
GLOW = []   # materials whose window glass glows at night

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)

def _haze(nt, sock_out, b_in):
    g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = K.HAZE
    nt.links.new(sock_out, g.inputs[0]); nt.links.new(g.outputs[0], b_in)

def noise_bump(m, scale=40.0, strength=0.12, dist=0.02):
    nt = m.node_tree; N = nt.nodes; b = N['Principled BSDF']
    if b.inputs['Normal'].is_linked: return
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 6
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])

def tex_mat(name, img, tile, tint=None, glow=False, rough=0.8):
    if name in K.MATS: return K.MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = 0.25
    t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(TEX + img + '.png', check_existing=True)
    t.projection = 'BOX'; t.projection_blend = 0.15; t.interpolation = 'Linear'
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / tile,) * 3
    L.new(tc.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs[0], t.inputs['Vector'])
    col = t.outputs['Color']
    if tint:
        mx = N.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs['Fac'].default_value = 1.0
        mx.inputs[2].default_value = (*tint, 1); L.new(col, mx.inputs[1]); col = mx.outputs[0]
    _haze(nt, col, b.inputs['Base Color'])
    if glow:  # glass = blue-dominant pixels -> warm light at night
        sp = N.new('ShaderNodeSeparateColor'); L.new(t.outputs['Color'], sp.inputs[0])
        d = N.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; L.new(sp.outputs[2], d.inputs[0]); L.new(sp.outputs[0], d.inputs[1])
        g = N.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = 6.0; g.use_clamp = True; L.new(d.outputs[0], g.inputs[0])
        e = N.new('ShaderNodeMixRGB'); e.inputs[1].default_value = (0, 0, 0, 1); e.inputs[2].default_value = (1.0, 0.72, 0.38, 1)
        L.new(g.outputs[0], e.inputs['Fac']); L.new(e.outputs[0], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = 0.0; GLOW.append(m)
    m.diffuse_color = (0.8, 0.8, 0.8, 1); K.MATS[name] = m
    return m

def fac(kind, i, col=None):
    if kind == 'wall':
        return tex_mat('facade%d' % i, FACADES[i % len(FACADES)], 3.0, glow=True)   # stand houses are built at 2x, scaled 0.5 -> 6 m tile in world
    return tex_mat('shingle%d' % i, 'shingle', 2.0, tint=K.rich(col), rough=0.7)

def flats(i):   # big calm blocks of flats: larger windows (one 2x2 tile = 10 m)
    return tex_mat('flats%d' % i, FACADES[i % len(FACADES)], 10.0, glow=True)

def checker_mat(name, col, col2, scale=6.0):   # blanket with a check pattern
    if name in K.MATS: return K.MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); ck = N.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = scale
    ck.inputs['Color1'].default_value = (*K.rich(col), 1); ck.inputs['Color2'].default_value = (*col2, 1)
    L.new(tc.outputs['Object'], ck.inputs['Vector']); _haze(nt, ck.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.95; noise_bump(m, 90, 0.2)
    K.MATS[name] = m; return m

def set_glow(v):
    for m in GLOW: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = v

def grass_mat(name='grass2', a='#5FA83F', b_='#8FCB55', scale=0.08):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 4
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = lin(a); cr.color_ramp.elements[1].color = lin(b_)
    L.new(nz.outputs['Fac'], cr.inputs['Fac'])
    fn = N.new('ShaderNodeTexNoise'); fn.inputs['Scale'].default_value = 3.0; L.new(tc.outputs['Object'], fn.inputs['Vector'])
    mx = N.new('ShaderNodeMixRGB'); mx.blend_type = 'OVERLAY'; mx.inputs['Fac'].default_value = 0.25
    L.new(cr.outputs['Color'], mx.inputs[1]); L.new(fn.outputs['Fac'], mx.inputs[2])
    _haze(nt, mx.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.95; b.inputs['Specular IOR Level'].default_value = 0.1
    noise_bump(m, 60, 0.25)
    return m

def install():
    """Call before world/stadium build."""
    K.SAT = 1.38
    K.FAC = fac

SKY = {   # horizon, low, zenith (sRGB hex), strength
    'day':   ('#F3E7D6', '#BFDDF3', '#3F8EE0', 0.85),
    'gold':  ('#FFD2A0', '#F4B88E', '#5A7BD0', 0.8),
    'night': ('#4A4386', '#232A66', '#070B26', 0.7),
}

def setup(samples=16):
    sc = bpy.context.scene; ee = sc.eevee
    ee.taa_render_samples = samples
    ee.use_gtao = True; ee.gtao_distance = 2.5; ee.gtao_factor = 1.3; ee.use_gtao_bent_normals = True
    ee.use_soft_shadows = True; ee.shadow_cascade_size = '2048'; ee.shadow_cube_size = '1024'; ee.use_shadow_high_bitdepth = True
    ee.use_bloom = True; ee.bloom_threshold = 0.9; ee.bloom_intensity = 0.04; ee.bloom_radius = 5.0
    sc.view_settings.view_transform = 'AgX'
    for lk in ('AgX - Punchy', 'AgX - Medium High Contrast', 'None'):
        try: sc.view_settings.look = lk; break
        except TypeError: pass
    sc.view_settings.exposure = 0.0
    # sky ramp
    w = sc.world; nt = w.node_tree; N = nt.nodes; bg = N['Background']
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = N.new('ShaderNodeValToRGB'); ramp.name = 'SkyRamp'; el = ramp.color_ramp.elements
    el[0].position = 0.0; el[1].position = 0.55; el.new(0.12)
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    return ramp

def set_sky(ramp, p):
    h, lo, z, st = SKY[p]; el = ramp.color_ramp.elements
    el[0].color = lin(h); el[1].color = lin(lo); el[2].color = lin(z)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = st
