# v47 "We live on the offside line" - shots + render.
# blender -b -P film.py -- --mode stills|frames --shots 0-42 --res 720
import bpy, math, sys, os, json, subprocess, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world as WD
from world import HOME, BAKER_X, DOCTOR_X, WED_X
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d):
    return ARGS[ARGS.index(k) + 1] if k in ARGS else d
MODE = arg('--mode', 'stills'); RES = int(arg('--res', '720')); SHOTS = arg('--shots', 'all')
SAMPLES = int(arg('--samples', '12'))
WORK = '/home/user/Tierlist/.recordings/v47-match-never-ends/'
FPS = 30
F = lambda t: int(round(t * FPS))

sc = bpy.context.scene
W = WD.build()
rig = W['rig']

# crowd offset (shuffles) under the line rig; heroes on the line ride it too
coff = bpy.data.objects.new('CrowdOff', None); sc.collection.objects.link(coff); coff.parent = rig
for o in bpy.data.objects:
    if o.name.startswith('crowd') and o.name.endswith('_host'): o.parent = coff
for k in ('narr', 'stepper', 'baker', 'doctor', 'bride', 'groom'):
    W[k][0].parent = coff
W['def'][0].parent = rig
for k in ('cart', 'clinic'): W[k].parent = coff

# narrator's smiling head (toggled at the end)
sm = WD.MB()
WD.person_geo(lambda p: (sm if p == 'head' else WD.MB(), WD.Matrix()), dict(shirt_n='coral', shirt=(0.95, 0.45, 0.38), pants_n='navy', pants=(0.24, 0.3, 0.52), hair_n='brown', hair=(0.42, 0.27, 0.16), mouth='smile'))
smile_head = sm.obj('narr_head_smile', loc=(0, 0, 0)); smile_head.parent = W['narr'][1]['head']; smile_head.hide_render = True
W['smile_head'] = smile_head

# hero placements
def _pl(k, x, y=0.0, rz=0.0):
    W[k][0].location = (x, y, 0); W[k][0].rotation_euler = (0, 0, rz)
_pl('narr', HOME); _pl('stepper', HOME + 0.75); _pl('baker', BAKER_X); _pl('doctor', DOCTOR_X)
_pl('bride', WED_X); _pl('groom', WED_X + 0.8); _pl('def', 0.3, 0.0, math.pi); _pl('keeper', 0.0, -41.0, math.pi)
W['poof'].scale = (0, 0, 0); W['poof'].location = (0, 0, -50)
W['ring'].location = (0, 0, -50)
W['flag'].location = (-90, -95, 0); W['flag'].rotation_euler = (1.25, 0, 0)

# ---------------------------------------------------------------- render setup
sc.render.engine = 'BLENDER_EEVEE'
ee = sc.eevee
ee.taa_render_samples = SAMPLES
ee.use_gtao = True; ee.gtao_distance = 1.2
ee.use_soft_shadows = True
ee.shadow_cascade_size = '2048'
ee.use_bloom = True; ee.bloom_intensity = 0.03; ee.bloom_threshold = 1.2
sc.render.resolution_x = RES; sc.render.resolution_y = RES * 16 // 9
sc.render.fps = FPS
sc.view_settings.view_transform = 'Standard'
sc.view_settings.look = 'AgX - Punchy' if 'AgX - Punchy' in [l.identifier for l in bpy.types.ColorManagedViewSettings.bl_rna.properties['look'].enum_items] else 'None'
sc.render.image_settings.file_format = 'PNG'

cam_d = bpy.data.cameras.new('Cam'); cam_d.clip_start = 0.05; cam_d.clip_end = 12000
cam = bpy.data.objects.new('Cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
tgt = bpy.data.objects.new('Tgt', None); sc.collection.objects.link(tgt)
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'

sun_d = bpy.data.lights.new('Sun', 'SUN'); sun = bpy.data.objects.new('Sun', sun_d); sc.collection.objects.link(sun)
sun_d.angle = math.radians(3); sun_d.shadow_cascade_count = 4

wo = bpy.data.worlds.new('W'); sc.world = wo; wo.use_nodes = True
nt = wo.node_tree; bg = nt.nodes['Background']
tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ')
nt.links.new(tc.outputs['Generated'], sp.inputs[0])
mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.02; mr.inputs['From Max'].default_value = 0.55
nt.links.new(sp.outputs[2], mr.inputs['Value'])
mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
nt.links.new(mr.outputs[0], mx.inputs['Factor']); nt.links.new(mx.outputs[2], bg.inputs['Color'])

PRESETS = {
    'day':   dict(hor=(0.86, 0.91, 0.97), zen=(0.45, 0.66, 0.93), sky=1.0, sun=(1.0, 0.95, 0.88), sunE=3.6, rot=(42, 22),
                  haze=(0.84, 0.89, 0.96), win=0.0, cloud=0.35, moon=False),
    'dawn':  dict(hor=(1.0, 0.80, 0.66), zen=(0.62, 0.62, 0.86), sky=1.0, sun=(1.0, 0.74, 0.55), sunE=3.4, rot=(72, -55),
                  haze=(0.98, 0.83, 0.76), win=0.6, cloud=0.25, moon=False),
    'night': dict(hor=(0.20, 0.24, 0.45), zen=(0.05, 0.07, 0.18), sky=1.0, sun=(0.62, 0.72, 1.0), sunE=1.5, rot=(48, 18),
                  haze=(0.14, 0.17, 0.33), win=7.0, cloud=0.04, moon=True),
}
def light(p, haze_dist=1400.0, shadow_dist=80.0, haze_max=0.55, wide=False):
    P = PRESETS[p]
    W['line_far'].hide_render = not wide; W['line'].hide_render = wide
    mx.inputs[6].default_value = (*P['hor'], 1); mx.inputs[7].default_value = (*P['zen'], 1)
    bg.inputs['Strength'].default_value = P['sky']
    sun_d.color = P['sun']; sun_d.energy = P['sunE']
    sun.rotation_euler = (math.radians(P['rot'][0]), 0, math.radians(P['rot'][1]))
    sun_d.shadow_cascade_max_distance = shadow_dist
    g = bpy.data.node_groups['Haze']
    g.nodes['HazeDist'].outputs[0].default_value = haze_dist
    g.nodes['HazeMax'].outputs[0].default_value = haze_max
    g.nodes['HazeCol'].outputs[0].default_value = (*P['haze'], 1)
    wm = WD.MATS['window'].node_tree.nodes['Principled BSDF']
    wm.inputs['Emission Strength'].default_value = P['win']
    WD.MATS['window'].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1.0, 0.8, 0.45, 1)
    WD.MATS['cloud'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = P['cloud']
    W['moon'].hide_render = not P['moon']
    ee.bloom_intensity = 0.06 if p == 'night' else 0.02
    crowd_eyes(p == 'night')

def crowd_eyes(closed):
    for i, ch in enumerate(W['crowd']):
        ch.data = W['crowd_closed'][i] if closed else W['crowd_open'][i]

# ---------------------------------------------------------------- state reset
BASE = {}
for o in bpy.data.objects:
    BASE[o.name] = (o.location.copy(), o.rotation_euler.copy(), o.scale.copy(), o.hide_render)
def reset():
    for o in bpy.data.objects:
        if o.animation_data: o.animation_data_clear()
        if o.name in BASE:
            l, r, s, h = BASE[o.name]
            o.location = l; o.rotation_euler = r; o.scale = s; o.hide_render = h

def key(o, path, f, val, interp='BEZIER'):
    setattr(o, path, val) if not isinstance(val, (list, tuple)) else None
    if isinstance(val, (list, tuple)):
        getattr(o, path)[:] = val
    o.keyframe_insert(path, frame=f)
    if o.animation_data and o.animation_data.action:
        for fc in o.animation_data.action.fcurves:
            if fc.data_path == path:
                for kp in fc.keyframe_points:
                    if kp.co[0] == f: kp.interpolation = interp

def keyi(o, path, idx, f, val, interp='BEZIER'):
    getattr(o, path)[idx] = val
    o.keyframe_insert(path, index=idx, frame=f)
    for fc in o.animation_data.action.fcurves:
        if fc.data_path == path and fc.array_index == idx:
            for kp in fc.keyframe_points:
                if kp.co[0] == f: kp.interpolation = interp

def camera(f0, f1, p0, p1, t0, t1, lens=35):
    cam_d.lens = lens
    key(cam, 'location', f0, list(p0), 'LINEAR'); key(cam, 'location', f1, list(p1), 'LINEAR')
    key(tgt, 'location', f0, list(t0), 'LINEAR'); key(tgt, 'location', f1, list(t1), 'LINEAR')

def place(name, x, y=0.0, rotz=0.0):
    r = W[name][0]; r.location = (x, y, 0); r.rotation_euler = (0, 0, rotz)

def step(name, f, dy, dur=10, fwd=True):
    """one step: root moves dy (world) over dur frames, legs and arms swing."""
    r, P = W[name]
    l0 = r.location.copy()
    key(r, 'location', f, list(l0)); key(r, 'location', f + dur, [l0.x, l0.y + dy, l0.z])
    a = -0.45 if fwd else 0.45
    for p, k in (('legR', 1.0), ('legL', -0.5), ('armL', 0.6), ('armR', -0.6)):
        keyi(P[p], 'rotation_euler', 0, f, 0.0); keyi(P[p], 'rotation_euler', 0, f + dur // 2, a * k); keyi(P[p], 'rotation_euler', 0, f + dur, 0.0)

def walk(name, f0, f1, p0, p1, cycle=16):
    r, P = W[name]
    key(r, 'location', f0, list(p0), 'LINEAR'); key(r, 'location', f1, list(p1), 'LINEAR')
    f = f0; ph = 0
    while f <= f1:
        a = 0.5 * math.sin(ph)
        for p, s in (('legL', 1), ('legR', -1), ('armL', -0.7), ('armR', 0.7)):
            keyi(P[p], 'rotation_euler', 0, f, a * s)
        key(P['torso'], 'location', f, [0, 0, 0.04 * abs(math.sin(ph))])
        f += 2; ph += 2 * math.pi * 2 / cycle

def head_turn(name, f, z, dur=8, x=0.0):
    h = W[name][1]['head']
    keyi(h, 'rotation_euler', 2, f, h.rotation_euler.z); keyi(h, 'rotation_euler', 2, f + dur, z)
    if x: keyi(h, 'rotation_euler', 0, f, h.rotation_euler.x); keyi(h, 'rotation_euler', 0, f + dur, x)

def flag(x, y, f_up0=None, f_up1=None, down=1.25):
    p = W['flag']; p.location = (x, y, 0); p.rotation_euler = (down, 0, 0)
    if f_up0 is not None:
        keyi(p, 'rotation_euler', 0, f_up0, down); keyi(p, 'rotation_euler', 0, f_up1, -0.04)

def hold_crowd(dy_list):
    for f, y in dy_list: keyi(coff, 'location', 1, f, y)

def hold_rig(lst, interp='BEZIER'):
    for f, y in lst: keyi(rig, 'location', 1, f, y, interp)

# ---------------------------------------------------------------- shots
H = HOME
SH = []
def shot(t0):
    def d(fn): SH.append((t0, fn.__name__, fn)); return fn
    return d

@shot(0.0)
def s01_feet(f0, f1):
    light('day', shadow_dist=30)
    camera(f0, f1, (H - 3.4, -1.25, 0.32), (H - 2.4, -1.25, 0.34), (H + 0.6, 0.05, 0.42), (H + 1.6, 0.05, 0.42), 28)

@shot(1.93)
def s02_world(f0, f1):
    light('day', haze_dist=5000, shadow_dist=1200, haze_max=0.5, wide=True)
    camera(f0, f1, (H + 260, -620, 330), (H + 180, -560, 300), (H - 260, 160, 0), (H - 260, 160, 0), 22)

@shot(3.05)
def s03_stripe(f0, f1):
    light('day', haze_dist=5000, shadow_dist=1200, haze_max=0.45, wide=True)
    camera(f0, f1, (H - 120, -110, 230), (H + 10, -110, 225), (H - 120, 20, 0), (H + 10, 20, 0), 24)

@shot(4.1)
def s04_grass(f0, f1):
    light('day', haze_dist=1500, shadow_dist=120)
    camera(f0, f1, (H + 14, -3.2, 1.5), (H + 11, -3.0, 1.5), (H - 300, 0.5, 1.6), (H - 300, 0.5, 1.6), 30)

@shot(5.86)
def s05_step(f0, f1):
    light('day', shadow_dist=30)
    step('stepper', F(5.98), -0.95, dur=12)
    camera(f0, f1, (H + 3.4, -2.6, 0.7), (H + 3.1, -2.4, 0.7), (H + 0.6, -0.4, 0.75), (H + 0.6, -0.5, 0.75), 28)

@shot(6.7)
def s06_flag(f0, f1):
    light('day', haze_dist=1500, shadow_dist=200)
    W['stepper'][0].location.y = -0.95
    flag(H + 30, -75, F(6.85), F(7.55))
    camera(f0, f1, (H - 6, -5, 1.4), (H - 6, -5.3, 1.3), (H + 40, -75, 60), (H + 40, -75, 66), 18)

@shot(7.9)
def s07_gone(f0, f1):
    light('day', shadow_dist=40)
    st = W['stepper'][0]; st.location.y = -0.95
    fg = F(8.2)
    key(st, 'scale', fg, [1, 1, 1]); key(st, 'scale', fg + 4, [0.01, 0.01, 0.01])
    pf = W['poof']; pf.location = (H + 0.75, -0.95 + 0, 0)
    key(pf, 'scale', fg - 1, [0, 0, 0]); key(pf, 'scale', fg + 3, [1.4, 1.4, 1.4]); key(pf, 'scale', fg + 14, [0, 0, 0])
    flag(H + 30, -75); W['flag'].rotation_euler.x = -0.04
    camera(f0, f1, (H + 0.2, -5.4, 1.75), (H + 0.3, -5.0, 1.72), (H + 0.6, -0.4, 1.25), (H + 0.6, -0.4, 1.25), 32)

@shot(9.0)
def s08_nobody(f0, f1):
    light('day', shadow_dist=40)
    W['stepper'][0].scale = (0.01, 0.01, 0.01)
    hold_crowd([(F(9.4), 0.0), (F(9.8), 0.45)])
    camera(f0, f1, (H - 3.6, -3.4, 1.72), (H - 3.0, -3.2, 1.72), (H + 1.2, 0, 1.5), (H + 1.6, 0, 1.5), 32)

@shot(10.2)
def s09_steps_back(f0, f1):
    light('day', shadow_dist=80)
    W['stepper'][0].scale = (0.01, 0.01, 0.01)
    coff.location.y = 0.45
    hold_crowd([(F(10.2), 0.45), (F(10.6), 0.75)])
    camera(f0, f1, (H - 14, -15, 5), (H - 13, -14, 4.6), (H + 6, 0, 1.0), (H + 6, 0, 1.0), 28)

@shot(11.4)
def s10_baker(f0, f1):
    light('day', shadow_dist=40)
    b = W['baker'][1]
    keyi(b['armR'], 'rotation_euler', 0, F(11.6), 0.0); keyi(b['armR'], 'rotation_euler', 0, F(12.0), 1.3)
    head_turn('baker', F(11.6), 0.3)
    camera(f0, f1, (BAKER_X - 0.6, -4.2, 1.9), (BAKER_X + 0.0, -3.8, 1.85), (BAKER_X + 0.7, 0, 1.25), (BAKER_X + 0.7, 0, 1.25), 30)

@shot(12.8)
def s11_doctor(f0, f1):
    light('day', shadow_dist=40)
    head_turn('doctor', F(12.9), -0.25)
    camera(f0, f1, (DOCTOR_X + 2.4, -3.9, 1.8), (DOCTOR_X + 1.9, -3.6, 1.8), (DOCTOR_X + 0.6, 0, 1.3), (DOCTOR_X + 0.6, 0, 1.3), 30)

@shot(14.25)
def s12_sleep(f0, f1):
    light('night', shadow_dist=30)
    W['stepper'][0].scale = (0.01, 0.01, 0.01)
    camera(f0, f1, (H - 6.5, -2.4, 1.72), (H - 5.0, -2.4, 1.72), (H - 4.5, 0, 1.62), (H - 3.0, 0, 1.62), 38)

@shot(15.45)
def s13_shoulder(f0, f1):
    light('night', shadow_dist=60)
    camera(f0, f1, (H + 8, -4.5, 1.1), (H + 7, -4.2, 1.15), (H - 25, 0, 1.6), (H - 25, 0, 1.6), 28)

@shot(16.9)
def s14_up(f0, f1):
    light('day', haze_dist=3000, shadow_dist=300, haze_max=0.45)
    hold_rig([(F(17.55), 0.0), (F(18.4), -7.0)])
    camera(f0, f1, (H + 30, -70, 50), (H + 24, -66, 48), (H - 40, 4, 0), (H - 40, 4, 0), 26)

@shot(19.1)
def s15_back(f0, f1):
    light('day', shadow_dist=60)
    hold_rig([(F(19.35), -7.0), (F(20.6), 0.0)])
    camera(f0, f1, (H + 5, -12.5, 1.6), (H + 4.5, -12.2, 1.6), (H - 8, -4, 1.2), (H - 8, -3, 1.2), 26)

@shot(20.0)
def s16_dropback(f0, f1):
    light('day', haze_dist=3000, shadow_dist=300, haze_max=0.45)
    hold_rig([(F(19.35), -7.0), (F(20.6), 0.0)])
    camera(f0, f1, (H - 70, -55, 38), (H - 64, -52, 36), (H, 4, 0), (H, 4, 0), 26)

@shot(21.6)
def s17_wedding(f0, f1):
    light('day', shadow_dist=40)
    step('bride', F(22.85), -0.9, dur=12); step('groom', F(22.85), -0.9, dur=12)
    camera(f0, f1, (WED_X + 0.4, -4.8, 1.7), (WED_X + 0.4, -4.3, 1.68), (WED_X + 0.4, 0, 1.3), (WED_X + 0.4, -0.3, 1.3), 32)

@shot(23.65)
def s18_vows(f0, f1):
    light('day', shadow_dist=30)
    W['bride'][0].location.y = -0.9; W['groom'][0].location.y = -0.9
    W['bride'][0].rotation_euler.z = 1.35; W['groom'][0].rotation_euler.z = -1.35
    g = W['groom'][1]; g['armR'].rotation_euler.x = -1.2
    b = W['bride'][1]; b['armL'].rotation_euler.x = -1.0
    r = W['ring']; r.location = (WED_X + 0.4, -1.35, 1.3)
    key(r, 'rotation_euler', F(23.65), [1.57, 0, 0], 'LINEAR'); key(r, 'rotation_euler', F(24.85), [1.57, 0, 3.0], 'LINEAR')
    camera(f0, f1, (WED_X + 0.4, -4.2, 1.7), (WED_X + 0.4, -3.7, 1.68), (WED_X + 0.4, -0.9, 1.45), (WED_X + 0.4, -0.9, 1.45), 32)

@shot(24.85)
def s19_backinline(f0, f1):
    light('day', shadow_dist=40)
    W['bride'][0].location.y = -0.9; W['groom'][0].location.y = -0.9
    step('bride', F(25.15), 0.9, dur=12, fwd=False); step('groom', F(25.15), 0.9, dur=12, fwd=False)
    camera(f0, f1, (WED_X - 1.5, -4.6, 1.8), (WED_X - 2.4, -5.6, 2.0), (WED_X + 0.4, -0.3, 1.2), (WED_X + 0.4, -0.3, 1.2), 30)

@shot(26.6)
def s20_question(f0, f1):
    light('day', shadow_dist=30)
    W['stepper'][0].scale = (0.01, 0.01, 0.01)
    head_turn('narr', F(26.9), 0.95, dur=14)
    camera(f0, f1, (H + 1.7, -2.7, 1.72), (H + 1.3, -2.1, 1.74), (H + 0.1, 0, 1.6), (H + 0.1, 0, 1.62), 35)

@shot(29.0)
def s21_moves(f0, f1):
    light('day', haze_dist=1500, shadow_dist=80)
    W['stepper'][0].scale = (0.01, 0.01, 0.01)
    W['narr'][1]['head'].rotation_euler.z = 0.95
    camera(f0, f1, (H - 1.3, 0.9, 1.95), (H - 0.7, 0.85, 1.95), (H + 200, -2, 0.9), (H + 200, -2, 0.9), 32)

NX0 = H + 3
@shot(31.4)
def s22_night_walk(f0, f1):
    light('night', shadow_dist=40)
    W['stepper'][0].scale = (0.01, 0.01, 0.01)
    walk('narr', f0, f1, (NX0, 1.7, 0), (NX0 + 2.8, 1.7, 0))
    W['narr'][0].rotation_euler.z = math.pi / 2  # face +x
    camera(f0, f1, (NX0 - 1.0, 6.0, 1.9), (NX0 + 1.8, 6.0, 1.9), (NX0 + 0.6, 1.4, 1.3), (NX0 + 3.4, 1.4, 1.3), 32)

@shot(33.45)
def s23_market(f0, f1):
    light('night', shadow_dist=40)
    x0 = -1062
    W['narr'][0].rotation_euler.z = math.pi / 2
    walk('narr', f0, f1, (x0, 1.7, 0), (x0 + 1.5, 1.7, 0))
    camera(f0, f1, (x0 - 4.2, 7.6, 2.0), (x0 - 3.0, 7.6, 2.0), (x0 + 0.5, 1.6, 1.2), (x0 + 2.0, 1.6, 1.2), 28)

@shot(34.47)
def s24_farms(f0, f1):
    light('night', shadow_dist=60)
    x0 = -452
    W['narr'][0].rotation_euler.z = math.pi / 2
    walk('narr', f0, f1, (x0, 1.7, 0), (x0 + 1.6, 1.7, 0))
    camera(f0, f1, (x0 - 5.0, 14.0, 2.3), (x0 - 3.6, 14.0, 2.3), (x0 + 1, 1.6, 1.0), (x0 + 2.4, 1.6, 1.0), 26)

@shot(35.6)
def s25_end(f0, f1):
    light('night', haze_dist=1500, shadow_dist=200)
    W['narr'][0].rotation_euler.z = math.pi / 2
    walk('narr', f0, f1, (-44, 1.7, 0), (-41.6, 1.7, 0))
    camera(f0, f1, (-110, 70, 52), (-100, 66, 48), (-10, -6, 0), (-10, -6, 0), 26)

@shot(37.5)
def s26_atend(f0, f1):
    light('dawn', shadow_dist=60)
    W['narr'][0].rotation_euler.z = math.pi / 2
    walk('narr', f0, f1, (-11.5, 1.7, 0), (-9.6, 1.7, 0))
    camera(f0, f1, (-15.5, 2.6, 1.9), (-13.8, 2.5, 1.9), (2, 0, 1.3), (2, 0, 1.3), 30)

@shot(38.7)
def s27_oneman(f0, f1):
    light('dawn', shadow_dist=40)
    camera(f0, f1, (0.3, 4.8, 1.7), (0.3, 3.7, 1.74), (0.3, 0, 1.5), (0.3, 0, 1.55), 35)

@shot(40.7)
def s28_stepsup(f0, f1):
    light('dawn', haze_dist=2500, shadow_dist=150, haze_max=0.45)
    hold_rig([(F(41.15), 0.0), (F(41.75), -4.0)])
    d = W['def'][1]
    for p, a in (('legR', 0.5), ('legL', -0.3)):
        keyi(d[p], 'rotation_euler', 0, F(41.15), 0); keyi(d[p], 'rotation_euler', 0, F(41.45), -a); keyi(d[p], 'rotation_euler', 0, F(41.75), 0)
    camera(f0, f1, (9, -15, 8), (8, -14, 7.6), (-55, 4, 0), (-55, 2, 0), 26)

@shot(42.95)
def s29_drops(f0, f1):
    light('dawn', haze_dist=2500, shadow_dist=250, haze_max=0.45)
    hold_rig([(F(42.95), -4.0), (F(43.45), -4.0), (F(44.2), 0.0)])
    camera(f0, f1, (28, -48, 26), (26, -46, 25), (-110, 2, 0), (-110, 2, 0), 28)

@shot(45.25)
def s30_never_rule(f0, f1):
    light('dawn', haze_dist=1800, shadow_dist=120)
    camera(f0, f1, (2.4, -1.5, 0.35), (1.8, -1.3, 0.38), (-80, 0.4, 0.6), (-80, 0.4, 0.6), 24)

@shot(47.0)
def s31_him(f0, f1):
    light('dawn', shadow_dist=20)
    camera(f0, f1, (1.4, -1.55, 0.5), (1.15, -1.35, 0.45), (0.25, 0.1, 0.3), (0.25, 0.1, 0.3), 30)

@shot(48.33)
def s32_keeper(f0, f1):
    light('dawn', haze_dist=2500, shadow_dist=200, haze_max=0.45)
    camera(f0, f1, (5, -62, 17), (4, -58, 15.5), (-14, 4, 0), (-14, 4, 0), 26)

@shot(50.9)
def s33_world(f0, f1):
    light('dawn', haze_dist=600, shadow_dist=60)
    camera(f0, f1, (1.8, -4.4, 1.25), (1.6, -4.0, 1.25), (-3, 3, 1.55), (-3, 3, 1.55), 28)

@shot(52.0)
def s34_tired(f0, f1):
    light('dawn', shadow_dist=20)
    head_turn('def', F(52.3), 0.0, x=0.12, dur=20)
    camera(f0, f1, (0.42, 1.75, 1.92), (0.38, 1.35, 1.9), (0.3, 0, 1.58), (0.3, 0, 1.6), 45)

@shot(54.5)
def s35_asked(f0, f1):
    light('dawn', shadow_dist=30)
    place('narr', -0.95, 0.0, 0.0)
    W['narr'][1]['head'].rotation_euler.z = 1.0
    head_turn('def', F(55.0), 0.6)
    camera(f0, f1, (-0.3, 4.3, 1.62), (-0.3, 3.8, 1.62), (-0.3, 0, 1.45), (-0.3, 0, 1.45), 35)

@shot(56.65)
def s36_onside(f0, f1):
    light('dawn', haze_dist=400, shadow_dist=40)
    place('narr', -0.95, 0.0, 0.0)
    W['def'][1]['head'].rotation_euler.z = 0.5
    W['narr'][1]['head'].rotation_euler.z = 0.9
    camera(f0, f1, (2.6, 2.0, 1.74), (2.3, 1.8, 1.74), (-0.2, 0.0, 1.62), (-0.2, 0.0, 1.62), 40)

@shot(59.4)
def s37_through(f0, f1):
    light('dawn', haze_dist=3000, shadow_dist=400, haze_max=0.45)
    place('narr', -0.95, 0.0, 0.0)
    camera(f0, f1, (2, -78, 22), (3, -96, 32), (-40, 10, 0), (-40, 10, 0), 22)

@shot(62.0)
def s38_everynight(f0, f1):
    light('night', shadow_dist=60)
    place('narr', -0.95, 0.0, 0.0)
    camera(f0, f1, (-0.4, 10, 3.0), (-0.4, 9.0, 2.7), (-0.3, 0, 1.2), (-0.3, 0, 1.2), 30)

@shot(63.2)
def s39_nexttohim(f0, f1):
    light('night', shadow_dist=30)
    place('narr', -0.95, 0.0, 0.0)
    W['narr'][1]['head'].rotation_euler.z = 0.35
    camera(f0, f1, (-0.35, 3.6, 1.35), (-0.35, 3.1, 1.4), (-0.35, 0, 1.45), (-0.35, 0, 1.45), 35)

@shot(64.95)
def s40_feet(f0, f1):
    light('night', shadow_dist=20)
    place('narr', -0.95, 0.0, 0.0)
    camera(f0, f1, (-0.3, -2.4, 0.35), (-0.3, -2.1, 0.35), (-0.3, 0.0, 0.3), (-0.3, 0.0, 0.3), 32)

@shot(66.6)
def s41_didntmove(f0, f1):
    light('night', shadow_dist=20)
    place('narr', -0.95, 0.0, 0.0)
    step('narr', F(66.85), -0.9, dur=14)
    camera(f0, f1, (-2.2, -2.3, 0.42), (-2.0, -2.1, 0.42), (-0.4, -0.3, 0.32), (-0.4, -0.3, 0.32), 30)

@shot(68.35)
def s42_noflag(f0, f1):
    light('night', haze_dist=1500, shadow_dist=200)
    place('narr', -0.95, -0.9, 0.0)
    p = W['flag']; p.location = (-60, -60, 0); p.rotation_euler = (1.25, 0, 0)
    for f, v in ((F(68.45), 1.25), (F(68.85), 1.17), (F(69.25), 1.25), (F(69.9), 1.25)):
        keyi(p, 'rotation_euler', 0, f, v)
    camera(f0, f1, (-1.0, -1.6, 0.55), (-1.0, -1.9, 0.6), (-25, -100, 14), (-25, -100, 15), 20)

@shot(69.9)
def s43_smile(f0, f1):
    light('night', shadow_dist=20)
    place('narr', -0.95, -0.9, 0.0)
    W['flag'].location = (-60, -60, 0); W['flag'].rotation_euler = (1.25, 0, 0)
    W['narr'][1]['head'].rotation_euler.z = 0.0
    # he looks back over his shoulder towards the defender, then smiles
    head_turn('narr', F(70.15), 1.1, dur=12)
    sh = W['smile_head']; nh = W['narr'][1]['head']
    key(sh, 'hide_render', F(70.5), True, 'CONSTANT'); key(sh, 'hide_render', F(70.55), False, 'CONSTANT')
    key(nh, 'hide_render', F(70.5), False, 'CONSTANT'); key(nh, 'hide_render', F(70.55), True, 'CONSTANT')
    camera(f0, f1, (-0.1, -3.6, 1.62), (-0.15, -3.3, 1.62), (-0.6, -0.6, 1.5), (-0.6, -0.6, 1.5), 38)

END = 72.6
SH.sort(key=lambda s: s[0])

def shot_list():
    out = []
    for i, (t0, name, fn) in enumerate(SH):
        t1 = SH[i + 1][0] if i + 1 < len(SH) else END
        out.append((i, name, fn, F(t0), F(t1) - 1))
    return out

def hide_narr_head_for_smile():
    # when smile head shows, hide the plain head mesh: use material trick -> simply scale base head geometry? keep both; smile head sits on top
    pass

def sel(spec, n):
    if spec == 'all': return list(range(n))
    out = []
    for part in spec.split(','):
        if '-' in part:
            a, b = part.split('-'); out += list(range(int(a), int(b) + 1))
        else: out.append(int(part))
    return out

L = shot_list()
os.makedirs(WORK + 'previs', exist_ok=True); os.makedirs(WORK + 'shots', exist_ok=True); os.makedirs(WORK + 'frames', exist_ok=True)
for i in sel(SHOTS, len(L)):
    _, name, fn, f0, f1 = L[i]
    reset(); fn(f0, f1)
    t = time.time()
    if MODE == 'stills':
        sc.frame_set((f0 + f1) // 2)
        sc.render.filepath = WORK + 'previs/%02d_%s.png' % (i, name)
        bpy.ops.render.render(write_still=True)
    else:
        d = WORK + 'frames/%02d/' % i; os.makedirs(d, exist_ok=True)
        sc.frame_start = f0; sc.frame_end = f1
        sc.render.filepath = d + 'f_'
        bpy.ops.render.render(animation=True)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', '30', '-start_number', str(f0), '-i', d + 'f_%04d.png',
                        '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', '-pix_fmt', 'yuv420p', WORK + 'shots/%02d.mp4' % i], check=True)
        for fn_ in os.listdir(d): os.remove(d + fn_)
        os.rmdir(d)
    print('SHOT', i, name, f0, f1, 'took %.1fs' % (time.time() - t), flush=True)
json.dump([(i, n, a, b) for i, n, _, a, b in L], open(WORK + 'shots.json', 'w'))
