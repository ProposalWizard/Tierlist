# v47 "The match never ends" - heroes, shots, render.
# blender -b -P film2.py -- --mode stills|frames --shots all --res 720 --samples 12
import bpy, math, sys, os, json, subprocess, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world as K
import look2 as LK
LK.install()
import stadium as S
from world import MB, mat
from mathutils import Vector, Matrix

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d): return ARGS[ARGS.index(k) + 1] if k in ARGS else d
MODE = arg('--mode', 'stills'); RES = int(arg('--res', '720')); SHOTS = arg('--shots', 'all'); SAMPLES = int(arg('--samples', '12'))
WORK = '/home/user/Tierlist/.recordings/v47-match-never-ends/'
FPS = 30
import timing as TM   # shot times are v1 seconds; TM.warp maps them onto the vo2 voice
F = lambda t: int(round(TM.warp(t) * FPS))
END = TM.DUR

sc = bpy.context.scene
W = S.build()
S.realize_all()
W['crowd'] = []
coll = sc.collection
def NP(x, k, dy=0.25):  # a spot on tier k of the main (N) stand
    return Vector((x, 44 + S.tier_y(k) + dy, S.tier_top(k)))

# ---------------------------------------------------------------- heroes
def rig(name, scale=1.0, **look):
    base = dict(shirt_n='w', shirt=(0.94, 0.94, 0.92), pants_n='navy', pants=(0.24, 0.3, 0.52), hair_n='brown', hair=(0.42, 0.27, 0.16))
    base.update(look)
    r, P = K.make_rig(name, base, coll); r.scale = (scale,) * 3
    W[name] = (r, P); return r
PARK = Vector((0, 0, -200))
BLUE = dict(shirt_n='blue', shirt=(0.50, 0.72, 0.98), pants_n='white', pants=(0.96, 0.96, 0.95), socks=(0.50, 0.72, 0.98))
WHITE = dict(shirt_n='wkit', shirt=(0.97, 0.97, 0.96), pants_n='navy', pants=(0.24, 0.3, 0.52), socks=(0.97, 0.97, 0.96))
rig('kid', 0.72, shirt_n='coral', shirt=(0.95, 0.45, 0.38), hair_n='brown', hair=(0.42, 0.27, 0.16), hairstyle='curly')
rig('kid_shout', 0.72, shirt_n='coral', shirt=(0.95, 0.45, 0.38), hair_n='brown', hair=(0.42, 0.27, 0.16), mouth='open', hairstyle='curly')
rig('mum', 1.0, shirt_n='lilac', shirt=(0.78, 0.66, 0.95), hairstyle='bun', mouth='smile', hair_n='ginger', hair=(0.8, 0.42, 0.2), scarf=(0.55, 0.72, 0.98))
rig('ref', 1.0, shirt_n='refblack', shirt=(0.13, 0.13, 0.16), pants_n='refblack', pants=(0.13, 0.13, 0.16), socks=(0.13, 0.13, 0.16), whistle=True, watch=True, hair_n='black', hair=(0.12, 0.1, 0.1), skin_n='b', skin=(0.82, 0.62, 0.45), hairstyle='flat', trim=(0.95, 0.82, 0.2))
rig('fourth', 1.0, shirt_n='refblack', shirt=(0.13, 0.13, 0.16), pants_n='refblack', pants=(0.13, 0.13, 0.16), eyes='tired', mouth='flat', hair_n='greyh', hair=(0.75, 0.75, 0.75), glasses=True, trim=(0.95, 0.82, 0.2))
rig('roller', 1.0, **BLUE, hair_n='blond', hair=(0.9, 0.76, 0.42), eyes='closed', mouth='open')
rig('drier', 1.0, **WHITE, hair_n='black', hair=(0.12, 0.1, 0.1), skin_n='c', skin=(0.55, 0.38, 0.26))
rig('fan', 1.0, shirt_n='mint', shirt=(0.58, 0.88, 0.74), hairstyle='beanie', hatcol=(0.3, 0.5, 0.9), hair_n='brown', hair=(0.42, 0.27, 0.16))
rig('corner', 1.0, **WHITE, hair_n='brown', hair=(0.42, 0.27, 0.16))
rig('thrower', 1.0, shirt_n='peach', shirt=(1.0, 0.76, 0.56), hairstyle='cap', hair_n='black', hair=(0.12, 0.1, 0.1))
for i, (kit, hn) in enumerate([(BLUE, 'black'), (WHITE, 'blond'), (BLUE, 'ginger')]):
    rig('run%d' % i, 1.0, **kit, hair_n=hn, hair=dict(K.PAL_HAIR)[hn])
for i, c in enumerate([('pink', (0.98, 0.66, 0.72)), ('sky', (0.55, 0.74, 0.98)), ('lemon', (0.98, 0.92, 0.55))]):
    rig('shrug%d' % i, 1.0, shirt_n=c[0], shirt=c[1], hairstyle=['bun', 'cap', 'curly'][i], hair_n='brown', hair=(0.42, 0.27, 0.16))
kids = []
for i in range(6):
    c = K.PAL_SHIRT[i]
    rig('pupil%d' % i, 0.68, shirt_n=c[0], shirt=c[1], hairstyle=['spiky', 'bun', 'curly'][i % 3], hair_n=K.PAL_HAIR[i % 5][0], hair=K.PAL_HAIR[i % 5][1])

# static players on the pitch
pl_meshes = {'b': K.make_joined('plB', dict(BLUE, hair_n='brown', hair=(0.42, 0.27, 0.16))),
             'w': K.make_joined('plW', dict(WHITE, hair_n='black', hair=(0.12, 0.1, 0.1))),
             'k': K.make_joined('plK', dict(shirt_n='kgreen', shirt=(0.45, 0.85, 0.45), pants_n='char', pants=(0.3, 0.3, 0.34), hair_n='ginger', hair=(0.8, 0.42, 0.2)))}
form = [(-48, 0, 'k', 1.57), (48, 0, 'k', -1.57)]
for x, y in [(-35, -18), (-36, -5), (-36, 7), (-34, 19), (-18, -20), (-16, -2), (-15, 12), (-4, 24), (-2, -10), (2, 6)]:
    form.append((x, y, 'b', 1.57))
for x, y in [(33, -16), (34, -4), (35, 8), (33, 18), (16, -14), (14, 3), (12, 16), (6, -22), (4, 12), (8, -4)]:
    form.append((x, y, 'w', -1.57))
W['players'] = []
for i, (x, y, t, rz) in enumerate(form):
    o = bpy.data.objects.new('pl%d' % i, pl_meshes[t]); coll.objects.link(o); o.location = (x, y, 0); o.rotation_euler = (0, 0, rz)
    W['players'].append(o)

# props
def ball_obj(name, r=0.16):
    mb = MB(); mb.sphere(r, (0, 0, 0), mat('ballw', (0.98, 0.98, 0.98), rough=0.4), seg=12)
    for v in [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]:
        mb.sphere(r * 0.3, tuple(r * 0.92 * c for c in v), mat('balld', (0.15, 0.15, 0.2)), scale=(1, 1, 1), seg=6)
    o = mb.obj(name); o.location = PARK; return o
W['ball'] = ball_obj('ball'); W['ball2'] = ball_obj('ball2', 0.4)
mb = MB(); mb.box((0.3, 0.3, 0.12), (0, 0, 0.06), mat('cap', (0.36, 0.30, 0.28)), bevel=0.04); mb.box((0.25, 0.14, 0.03), (0, -0.18, 0.02), mat('cap', (0.36, 0.30, 0.28)))
mb.box((0.05, 0.05, 0.9), (0.35, 0.1, 0.0), mat('cane', (0.4, 0.28, 0.2)), rot=Matrix.Rotation(0.35, 3, 'Y'))
W['cap'] = mb.obj('capcane')
mb = MB(); st = mat('stove', (0.85, 0.86, 0.9)); pot = mat('pot', (0.85, 0.45, 0.35))
mb.box((0.7, 0.5, 0.6), (0, 0, 0.3), st); mb.cone(0.22, 0.22, 0.3, (0, 0, 0.75), pot, seg=12, smooth=True)
mb.box((0.06, 0.4, 0.05), (0.18, -0.1, 0.85), mat('spoon', (0.7, 0.55, 0.4)), rot=Matrix.Rotation(0.6, 3, 'X'))
for k in range(4): mb.ico(0.1 + 0.04 * k, (0.02 * k, 0, 1.0 + 0.22 * k), mat('steam', (0.95, 0.95, 0.97), emit=0.05), sub=1)
W['stove'] = mb.obj('stove')
mb = MB(); wood = mat('wood', (0.7, 0.55, 0.4)); chalkb = mat('chalkboard', (0.18, 0.28, 0.24))
mb.box((4.6, 0.12, 2.4), (0, 0, 2.3), chalkb); mb.box((4.9, 0.18, 0.15), (0, 0, 1.05), wood)
for sx in (-2.3, 2.3): mb.box((0.12, 0.12, 3.6), (sx, 0.05, 1.8), wood)
mb.text('+1  +3  +7', 0.75, (0, -0.08, 2.35), mat('chalkw', (0.97, 0.97, 0.95), emit=0.3), rot=K.RX90)
W['chalkboard'] = mb.obj('chalkboard')
mb = MB()
for i in range(6):
    x = (i % 3 - 1) * 1.5; k = i // 3
    mb.box((0.9, 0.55, 0.06), (x, -0.45 + 1.6 * k, 0.72 + 0.9 * k), wood)
    mb.box((0.06, 0.06, 0.7), (x, -0.45 + 1.6 * k, 0.37 + 0.9 * k), wood)
W['desks'] = mb.obj('desks')
mb = MB(); mb.box((0.9, 0.08, 0.6), (0, 0, 0), mat('boardframe', (0.12, 0.13, 0.18)))
mb.text('+3', 0.38, (0, -0.05, 0), mat('led', (0.45, 1.0, 0.55)), rot=K.RX90)
W['handboard'] = mb.obj('handboard')
mb = MB(); mb.box((0.25, 0.04, 0.32), (0, 0, 0), mat('pad', (0.98, 0.96, 0.86)))
W['pad'] = mb.obj('pad')

# default placements
def put(name, loc, rz=0.0):
    o = W[name][0] if isinstance(W[name], tuple) else W[name]
    o.location = loc; o.rotation_euler = (0, 0, rz)
for n in W:
    if isinstance(W[n], tuple): W[n][0].location = PARK
put('kid', NP(0, 0)); put('mum', NP(8.6, 3))
put('fourth', Vector((0, 37.6, 0)), math.pi); put('ref', Vector((4, 18, 0)))
put('corner', Vector((-52.3, 33.2, 0)), -2.3)
W['cap'].location = NP(12, 3, dy=-0.35) + Vector((0, 0, 0.42))
W['stove'].location = NP(-20, 1, dy=0.0)
SW = S.SIDES['Wst']
def WP(x, k, dy=0.25):  # a spot on tier k of the W end (school)
    return Vector((-64 - (S.tier_y(k) + dy), x, S.tier_top(k)))
W['desks'].location = (-64 - 0.8 - 0.25, 0, 1.0 - 0.05); W['desks'].rotation_euler = (0, 0, math.pi / 2)
W['chalkboard'].location = (-62.0, 0, 0); W['chalkboard'].rotation_euler = (0, 0, -math.pi / 2)
for i in range(6):
    x = (i % 3 - 1) * 1.5; k = i // 3
    put('pupil%d' % i, WP(x, k, dy=0.45), math.pi / 2)
for i in range(3): put('shrug%d' % i, NP([-1.2, 1.3, 2.4][i], [0, 0, 1][i]))
# the baby: a swaddled bundle held in mum's arms
mb = MB(); K.baby_geo(mb, Matrix()); bo_ = mb.obj('baby'); bo_.scale = (0.5,) * 3
br = bpy.data.objects.new('baby_root', None); coll.objects.link(br); bo_.parent = br
W['baby'] = (br, {})
br.location = NP(8.6, 3) + Vector((0.05, -0.5, 1.12)); br.rotation_euler = (0, -0.45, 0)
Pm = P_mum = W['mum'][1]
Pm['armL'].rotation_euler = (-1.25, 0, 0.55); Pm['armR'].rotation_euler = (-1.25, 0, -0.55); Pm['head'].rotation_euler = (0.35, 0, 0.15)
# sleepers: lying across the seats on pillows, under blankets; others slumped sitting, heads on shoulders
W['sleepers'] = []
from mathutils import Euler
def sleeper(name, look, pose, body, blanket, pillow=None):
    mb = MB(); P_ = dict(pose); B = body
    K.person_geo(lambda p: (mb, B @ Matrix.Translation(K.PIV[p]) @ Euler(P_.get(p, (0, 0, 0)), 'XYZ').to_matrix().to_4x4()), look)
    bl = LK.checker_mat('blanket_' + name, blanket, (0.97, 0.95, 0.9), 12.0); bl2 = mat('blanketS_' + name, tuple(min(1, x * 1.25 + 0.15) for x in blanket))
    for (sz, c) in blanket_boxes(pose):
        mb.box(sz, c, bl, B, bevel=0.14, smooth=True, seg=4)
        for f in (-0.3, 0.05, 0.35):   # soft folds across the blanket
            mb.box((sz[0] * 0.55, 0.16, 0.12) if pose is LIE else (sz[0] * 1.02, 0.16, 0.12), (c[0], c[1] + f * sz[1], c[2] + (0 if pose is LIE else sz[2] / 2)), bl, B, bevel=0.06, smooth=True, seg=3)
    if pillow: mb.box((0.22, 0.5, 0.62), pillow, mat('pillow', (0.97, 0.96, 0.93)), B, bevel=0.08, smooth=True)
    o = mb.obj(name); W['sleepers'].append(o); return o
LIE = {'legL': (-1.3, 0, 0), 'legR': (-1.1, 0, 0), 'armL': (-0.9, 0.3, 0), 'armR': (-1.6, 0, 0.2), 'head': (0, 0.25, 0)}
SLUMP = {'legL': (-1.57, 0, 0.1), 'legR': (-1.57, 0, -0.1), 'armL': (-0.9, 0, 0.9), 'armR': (-0.9, 0, -0.9), 'head': (0.35, 0.45, 0), 'torso': (0.1, 0.12, 0)}
def blanket_boxes(pose):
    if pose is LIE: return [((0.85, 1.0, 1.35), (-0.05, -0.32, 0.68))]          # over hips and bent legs (body frame)
    return [((0.95, 1.12, 0.44), (0, -0.48, 0.88))]                       # over the lap
looks = K.crowd_looks(12)
SL = [(-11.6, 2, 'lie', 0), (-9.0, 2, 'slump', 3), (-8.1, 2, 'slump', 7), (-6.2, 2, 'lie', 4), (-10.5, 3, 'slump', 9), (-9.6, 3, 'slump', 2),
      (-7.0, 3, 'lie', 6), (-12.2, 4, 'slump', 5), (-11.3, 4, 'slump', 10), (-8.6, 4, 'lie', 1), (-5.2, 3, 'slump', 11), (-4.3, 3, 'slump', 8)]
BLK = [(0.85, 0.3, 0.35), (0.3, 0.45, 0.8), (0.95, 0.7, 0.25), (0.35, 0.65, 0.5), (0.6, 0.4, 0.75), (0.9, 0.5, 0.55)]
for j, (x, k, kind, li) in enumerate(SL):
    lk = dict(looks[li], eyes='closed', mouth='flat' if j % 3 else 'open', hairstyle=['flat', 'bun', 'curly', 'spiky', 'beanie', 'long'][j % 6])
    base = NP(x, k, dy=0.1)
    if kind == 'lie':   # lying on the side along the step, face to the camera (-Y), head on a pillow
        B = Matrix.Translation(base + Vector((0.9, 0, 0.52))) @ Matrix.Rotation(-math.pi / 2, 4, 'Y')
        sleeper('sleeper%d' % j, lk, LIE, B, BLK[j % 6], pillow=(-0.36, 0.0, 1.78))
    else:
        tilt = 0.45 if j % 2 else -0.45
        pz = dict(SLUMP); pz['head'] = (0.35, tilt, 0); pz['torso'] = (0.1, tilt * 0.25, 0)
        B = Matrix.Translation(base + Vector((0, 0, -0.52)))
        sleeper('sleeper%d' % j, lk, pz, B, BLK[(j + 2) % 6])
# the old man in his seat (s09): asleep, cap, cane, tartan blanket, neighbours sitting round him
W['oldpos'] = op = NP(12, 3, dy=0.1)
OLD = {'legL': (-1.57, 0, 0.1), 'legR': (-1.57, 0, -0.1), 'armL': (-0.75, 0, 0.6), 'armR': (-0.75, 0, -0.6), 'head': (0.45, 0.2, 0), 'torso': (0.08, 0.05, 0)}
oldlook = dict(shirt_n='tweed', shirt=(0.55, 0.45, 0.35), pants_n='char', pants=(0.3, 0.3, 0.34), hair_n='oldcap', hair=(0.38, 0.33, 0.28),
               hairstyle='cap', eyes='closed', mouth='open', glasses=True, skin_n='old', skin=(0.92, 0.76, 0.64), scarf=(0.75, 0.25, 0.28))
om = sleeper('oldman', oldlook, OLD, Matrix.Translation(op + Vector((0, 0, -0.52))), (0.62, 0.22, 0.25)); W['sleepers'].remove(om)
mb = MB(); mb.box((0.05, 0.05, 1.0), (0, 0, 0.5), mat('cane', (0.4, 0.28, 0.2)), rot=Matrix.Rotation(0.25, 3, 'Y'))
mb.box((0.22, 0.05, 0.05), (0.18, 0, 0.98), mat('cane', (0.4, 0.28, 0.2)))
cane = mb.obj('cane'); cane.location = op + Vector((0.5, -0.55, 0))
W['oldscene'] = [om, cane]
for j, (dx, k) in enumerate([(-1.15, 3), (1.15, 3), (-0.6, 4), (0.6, 4), (1.7, 4), (2.4, 3), (-1.7, 4), (-2.3, 3)]):
    o = bpy.data.objects.new('oldnb%d' % j, W['crowd_open'][[2, 10, 18, 6, 14, 22, 2, 10][j]]); coll.objects.link(o)
    o.location = NP(12 + dx, k, dy=0.1) + Vector((0, 0, 0)); W['oldscene'].append(o)
for o in W['oldscene']: o.hide_render = True
# lanterns by the sleepers (warm light at night)
W['lanterns'] = []
for j, (x, k) in enumerate([(-10.2, 2), (-8.85, 3), (-4.6, 2)]):
    mb = MB(); mb.box((0.22, 0.22, 0.32), (0, 0, 0.16), mat('lanternglass', (1.0, 0.75, 0.4), emit=8.0, haze=False), bevel=0.02)
    mb.box((0.28, 0.28, 0.05), (0, 0, 0.34), mat('steel', (0.75, 0.78, 0.84))); mb.box((0.28, 0.28, 0.04), (0, 0, 0.0), mat('steel', (0.75, 0.78, 0.84)))
    o = mb.obj('lantern%d' % j); o.location = NP(x, k, dy=-0.45)
    ld = bpy.data.lights.new('lanternL%d' % j, 'POINT'); ld.energy = 0.0; ld.color = (1.0, 0.7, 0.38); ld.shadow_soft_size = 0.15
    lo = bpy.data.objects.new('lanternL%d' % j, ld); coll.objects.link(lo); lo.location = o.location + Vector((0, 0, 0.3))
    W['lanterns'].append(ld)

# ---------------------------------------------------------------- render setup
sc.render.engine = 'BLENDER_EEVEE'
ee = sc.eevee
sc.render.resolution_x = RES; sc.render.resolution_y = RES * 16 // 9; sc.render.fps = FPS
sc.render.image_settings.file_format = 'PNG'
cam_d = bpy.data.cameras.new('Cam'); cam_d.clip_start = 0.05; cam_d.clip_end = 9000
cam = bpy.data.objects.new('Cam', cam_d); coll.objects.link(cam); sc.camera = cam
tgt = bpy.data.objects.new('Tgt', None); coll.objects.link(tgt)
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
cam_d.dof.use_dof = True; cam_d.dof.focus_object = tgt; cam_d.dof.aperture_fstop = 4.0
sun_d = bpy.data.lights.new('Sun', 'SUN'); sun = bpy.data.objects.new('Sun', sun_d); coll.objects.link(sun)
sun_d.angle = math.radians(3); sun_d.shadow_cascade_count = 4; sun_d.shadow_cascade_exponent = 0.8
sun_d.use_contact_shadow = True; sun_d.contact_shadow_distance = 0.4
wo = bpy.data.worlds.new('W'); sc.world = wo; wo.use_nodes = True
SKYRAMP = LK.setup(SAMPLES)
if arg('--soft', '1') == '0': ee.use_soft_shadows = False
PRESETS = {   # warm low sun (long shadows), rich sky; night = deep blue with warm windows and lanterns
    'day':   dict(sun=(1.0, 0.88, 0.72), sunE=4.2, rot=(62, -45), haze=(0.86, 0.88, 0.95), win=0.0, cloud=0.25, moon=False, lamp=0.5, lant=0.0),
    'gold':  dict(sun=(1.0, 0.76, 0.52), sunE=4.5, rot=(66, -45), haze=(0.98, 0.84, 0.72), win=1.2, cloud=0.2, moon=False, lamp=1.5, lant=6.0),
    'match': dict(sun=(0.80, 0.86, 1.0), sunE=1.6, rot=(25, 160), haze=(0.16, 0.22, 0.45), win=9.0, cloud=0.08, moon=True, lamp=18.0, lant=25.0),
    'night': dict(sun=(0.62, 0.72, 1.0), sunE=0.9, rot=(55, 160), haze=(0.12, 0.14, 0.32), win=9.0, cloud=0.02, moon=True, lamp=14.0, lant=25.0),
}
FLOODS = []
for (tx, ty) in [(cx * 84, cy * 66) for cx in (1, -1) for cy in (1, -1)]:
    ld = bpy.data.lights.new('flood', 'SPOT'); ld.energy = 0.0; ld.spot_size = math.radians(75); ld.spot_blend = 0.6
    ld.color = (0.95, 0.97, 1.0); ld.shadow_soft_size = 3.0; ld.use_contact_shadow = True
    lo = bpy.data.objects.new('flood', ld); coll.objects.link(lo); lo.location = (tx * 0.92, ty * 0.92, 80)
    d = Vector((0, 0, 0)) - Vector(lo.location); lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    FLOODS.append(ld)
fill_d = bpy.data.lights.new('Fill', 'AREA'); fill_d.shape = 'DISK'; fill_d.size = 1.5; fill_d.color = (1.0, 0.82, 0.62); fill_d.energy = 0.0
fill = bpy.data.objects.new('Fill', fill_d); coll.objects.link(fill)
fc_ = fill.constraints.new('TRACK_TO'); fc_.target = tgt; fc_.track_axis = 'TRACK_NEGATIVE_Z'; fc_.up_axis = 'UP_Y'
fill.parent = cam; fill.location = (0.9, 0.6, 0.0)   # just right of and above the lens
SKY_MATCH = ('#2C4AA0', '#1B3380', '#08143F', 1.6)
LK.SKY['match'] = SKY_MATCH
def light(p, haze_dist=1600.0, shadow_dist=80.0, haze_max=0.4):
    P = PRESETS[p]
    for ld in FLOODS: ld.energy = 1.0e5 if p == 'match' else 0.0
    fill_d.energy = 0.0
    W['fillon'] = (p == 'match')
    LK.set_sky(SKYRAMP, p)
    sun_d.color = P['sun']; sun_d.energy = P['sunE']
    sun.rotation_euler = (math.radians(P['rot'][0]), 0, math.radians(P['rot'][1]))
    sun_d.shadow_cascade_max_distance = shadow_dist
    g = bpy.data.node_groups['Haze']
    g.nodes['HazeDist'].outputs[0].default_value = haze_dist * 1.6; g.nodes['HazeMax'].outputs[0].default_value = haze_max * (0.35 if p == 'day' else 0.6)
    g.nodes['HazeCol'].outputs[0].default_value = (*P['haze'], 1)
    b = K.MATS['window'].node_tree.nodes['Principled BSDF']; b.inputs['Emission Strength'].default_value = P['win']; b.inputs['Emission Color'].default_value = (1.0, 0.72, 0.38, 1)
    LK.set_glow(P['win'])
    K.MATS['cloud'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = P['cloud']
    K.MATS['lamp'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = P['lamp']
    for ld in W['lanterns']: ld.energy = P['lant']
    W['moon'].hide_render = not P['moon']
    ee.bloom_intensity = 0.06 if p == 'night' else 0.04

BASE = {o.name: (o.location.copy(), o.rotation_euler.copy(), o.scale.copy(), o.hide_render) for o in bpy.data.objects}
def reset():
    for o in bpy.data.objects:
        if o.animation_data: o.animation_data_clear()
        if o.name in BASE:
            l, r, s, h = BASE[o.name]; o.location = l; o.rotation_euler = r; o.scale = s; o.hide_render = h
    for i, ch in enumerate(W['crowd']):
        pass

def key(o, path, f, val, interp='BEZIER'):
    if isinstance(val, (list, tuple, Vector)): getattr(o, path)[:] = list(val)
    else: setattr(o, path, val)
    o.keyframe_insert(path, frame=f)
    for fc in o.animation_data.action.fcurves:
        if fc.data_path == path:
            for kp in fc.keyframe_points:
                if kp.co[0] == f: kp.interpolation = interp
def keyi(o, path, idx, f, val, interp='BEZIER'):
    getattr(o, path)[idx] = val; o.keyframe_insert(path, index=idx, frame=f)
    for fc in o.animation_data.action.fcurves:
        if fc.data_path == path and fc.array_index == idx:
            for kp in fc.keyframe_points:
                if kp.co[0] == f: kp.interpolation = interp
def camera(f0, f1, p0, p1, t0, t1, lens=35, fstop=None):
    cam_d.lens = lens
    dist = (Vector(p0) - Vector(t0)).length
    if W.get('fillon'): fill_d.energy = min(2500.0, 22.0 * dist * dist + 15.0)   # warm key on the hero, scaled to distance
    cam_d.dof.aperture_fstop = fstop or (2.2 if dist < 4 else 4.0 if dist < 15 else 11.0 if dist < 80 else 32.0)
    key(cam, 'location', f0, list(p0), 'LINEAR'); key(cam, 'location', f1, list(p1), 'LINEAR')
    key(tgt, 'location', f0, list(t0), 'LINEAR'); key(tgt, 'location', f1, list(t1), 'LINEAR')
def P(name): return W[name][1]
def R(name): return W[name][0]
def walk(name, f0, f1, p0, p1, cycle=16, amp=0.5):
    r, Pp = W[name]
    key(r, 'location', f0, list(p0), 'LINEAR'); key(r, 'location', f1, list(p1), 'LINEAR')
    f = f0; ph = 0
    while f <= f1:
        a = amp * math.sin(ph)
        for p, s in (('legL', 1), ('legR', -1), ('armL', -0.7), ('armR', 0.7)):
            keyi(Pp[p], 'rotation_euler', 0, f, a * s)
        key(Pp['torso'], 'location', f, [0, 0, 0.04 * abs(math.sin(ph))])
        f += 2; ph += 2 * math.pi * 2 / cycle
def arm(name, side, f, x, y=0.0, dur=6):
    a = P(name)[side]
    keyi(a, 'rotation_euler', 0, f, a.rotation_euler.x); keyi(a, 'rotation_euler', 0, f + dur, x)
    keyi(a, 'rotation_euler', 1, f, a.rotation_euler.y); keyi(a, 'rotation_euler', 1, f + dur, y)
def head(name, f, z=0.0, x=0.0, dur=8):
    h = P(name)['head']
    keyi(h, 'rotation_euler', 2, f, h.rotation_euler.z); keyi(h, 'rotation_euler', 2, f + dur, z)
    keyi(h, 'rotation_euler', 0, f, h.rotation_euler.x); keyi(h, 'rotation_euler', 0, f + dur, x)
def board(num, f=None, off=None):
    for t, o in W['board_nums'].items():
        o.hide_render = (t != num)
def board_switch(a, b, f):
    for t, o in W['board_nums'].items():
        if t in (a, b):
            key(o, 'hide_render', f - 1, t != a, 'CONSTANT'); key(o, 'hide_render', f, t != b, 'CONSTANT')
def clock(t):
    for k, o in W['clock_nums'].items(): o.hide_render = (k != t)
def arc(o, f0, f1, p0, p1, h, steps=8):
    p0 = Vector(p0); p1 = Vector(p1)
    for i in range(steps + 1):
        t = i / steps; p = p0.lerp(p1, t); p.z += 4 * h * t * (1 - t)
        key(o, 'location', f0 + (f1 - f0) * t, list(p), 'LINEAR')

# ---------------------------------------------------------------- shots
SH = []
def shot(t0):
    def d(fn): SH.append((t0, fn.__name__, fn)); return fn
    return d
KID = NP(0, 0)

@shot(0.0)
def s00_town(f0, f1):
    light('day', haze_dist=3000, shadow_dist=600)
    board('+3')
    camera(f0, f1, (-150, -175, 95), (-132, -186, 90), (2, 8, 6), (2, 8, 8), 26)
@shot(1.25)
def s01_never(f0, f1):
    light('day', haze_dist=3000, shadow_dist=300)
    board('+3')
    camera(f0, f1, (40, -10, 60), (20, -14, 58), (-84, 66, 50), (-84, 66, 52), 24)
@shot(3.7)
def s02_photo(f0, f1):  # rendered still for the framed photo (sepia + circle made in post)
    light('day', shadow_dist=60)
    camera(f0, f1, (0, 28, 6), (0, 28, 6), (0, 52, 5), (0, 52, 5), 30)
@shot(6.0)
def s03_board(f0, f1):
    light('day', shadow_dist=120)
    board('+3'); bo = W['board']
    keyi(bo, 'location', 2, F(6.3), 18.0); keyi(bo, 'location', 2, F(7.6), 30.0)
    camera(f0, f1, (-14, 30, 3.0), (-12, 29, 3.2), (0, -39, 24), (0, -39, 27), 24)
@shot(8.0)
def s04_plus1(f0, f1):
    light('day', shadow_dist=120); board('+1')
    camera(f0, f1, (-6, -10, 26), (-5, -12, 27), (0, -39, 30), (0, -39, 30), 32)
@shot(8.72)
def s05_plus3(f0, f1):
    light('day', shadow_dist=120); board('+3')
    camera(f0, f1, (8, -14, 22), (7, -15, 23), (0, -39, 30), (0, -39, 30), 30)
@shot(9.4)
def s06_plus7(f0, f1):
    light('day', shadow_dist=120); board('+7')
    camera(f0, f1, (0, 2, 28), (0, -4, 29), (0, -39, 30), (0, -39, 30), 28)
@shot(11.0)
def s07_baby(f0, f1):
    light('day', shadow_dist=30)
    b = R('baby').location
    camera(f0, f1, (b.x + 0.3, b.y - 2.1, b.z + 0.62), (b.x + 0.25, b.y - 1.85, b.z + 0.6), (b.x + 0.05, b.y + 0.3, b.z + 0.48), (b.x + 0.05, b.y + 0.3, b.z + 0.48), 40, fstop=2.8)
@shot(12.1)
def s08_clock90(f0, f1):
    light('day', haze_dist=3000, shadow_dist=100); clock('90:00')
    camera(f0, f1, (40, 6, 46), (44, 5, 46.5), (131, 0, 53), (131, 0, 53), 40)
@shot(13.55)
def s09_seat(f0, f1):
    light('gold', shadow_dist=30)
    W['cap'].location = PARK
    for o in W['oldscene']: o.hide_render = False
    c = W['oldpos']
    camera(f0, f1, (c.x - 1.7, c.y - 2.7, c.z + 1.45), (c.x - 1.4, c.y - 2.45, c.z + 1.4), (c.x - 0.1, c.y, c.z + 0.95), (c.x - 0.1, c.y, c.z + 0.95), 32)
@shot(14.65)
def s10_clock9000(f0, f1):
    light('gold', haze_dist=3000, shadow_dist=100); clock('9000:00')
    camera(f0, f1, (44, -5, 47), (40, -4, 46.5), (131, 0, 53), (131, 0, 53), 40)
@shot(16.2)
def s11_sleep(f0, f1):
    light('gold', shadow_dist=30)
    p = NP(-8, 2)
    camera(f0, f1, (p.x - 2.0, p.y - 4.1, p.z + 0.75), (p.x - 1.0, p.y - 4.1, p.z + 0.75), (p.x - 1.4, p.y + 0.9, p.z + 0.95), (p.x - 0.4, p.y + 0.9, p.z + 0.95), 30)
@shot(18.05)
def s12_cook(f0, f1):
    light('day', shadow_dist=60)
    s = W['stove'].location
    co = R('corner'); Pp = P('corner')
    keyi(Pp['legR'], 'rotation_euler', 0, F(18.6), 0.0); keyi(Pp['legR'], 'rotation_euler', 0, F(19.0), 0.6); keyi(Pp['legR'], 'rotation_euler', 0, F(19.25), -0.9)
    b = W['ball']; arc(b, F(19.2), F(20.2), (-52.0, 33.0, 0.16), (-44, 22, 2.0), 7)
    camera(f0, f1, (s.x + 1.4, s.y + 1.4, s.z + 1.7), (s.x + 1.1, s.y + 1.2, s.z + 1.7), (-50, 31, 0), (-50, 31, 0), 24)
@shot(20.25)
def s13_school(f0, f1):
    light('day', shadow_dist=60)
    camera(f0, f1, (-70.5, 2.5, 7.5), (-70.0, 2.0, 7.2), (-58, 0, 1.5), (-58, 0, 1.5), 26)
@shot(22.0)
def s14_count(f0, f1):
    light('day', shadow_dist=40)
    camera(f0, f1, (-67.6, 1.0, 4.0), (-67.2, 0.8, 3.9), (-62.0, 0, 2.3), (-62.0, 0, 2.3), 26)
@shot(24.6)
def s15_nobody(f0, f1):
    light('day', shadow_dist=60)
    camera(f0, f1, (14, 36, 6), (15, 36.5, 6.2), (30, 52, 9), (31, 52, 9), 30)
@shot(25.8)
def s16_whistle(f0, f1):
    light('day', shadow_dist=20)
    r = R('ref').location
    camera(f0, f1, (r.x + 0.6, r.y - 1.9, 1.85), (r.x + 0.5, r.y - 1.6, 1.82), (r.x + 0.02, r.y, 1.68), (r.x + 0.02, r.y, 1.68), 45)
@shot(27.85)
def s17_kid(f0, f1):
    light('day', shadow_dist=30)
    head('kid', F(28.0), z=-0.2, x=0.35, dur=12)
    k = KID
    camera(f0, f1, (k.x + 0.9, k.y - 2.4, k.z + 1.0), (k.x + 0.7, k.y - 2.0, k.z + 1.05), (k.x, k.y, k.z + 1.25), (k.x, k.y, k.z + 1.25), 35)
@shot(30.2)
def s18_whodecides(f0, f1):
    light('day', haze_dist=1500, shadow_dist=100); board('+7')
    R('kid').rotation_euler.z = -0.5
    k = KID
    camera(f0, f1, (k.x - 0.9, k.y + 1.4, k.z + 1.7), (k.x - 0.7, k.y + 0.9, k.z + 1.6), (0, -39, 18), (0, -39, 20), 26)
@shot(32.45)
def s19_climb(f0, f1):
    light('match', shadow_dist=30)
    r = R('kid'); k = KID
    key(r, 'location', F(32.6), list(k)); key(r, 'location', F(33.3), [k.x, k.y - 0.9, k.z + 1.25]); key(r, 'location', F(34.0), [k.x, k.y - 1.6, 0.0])
    arm('kid', 'armL', F(32.6), -2.6, dur=6); arm('kid', 'armR', F(32.6), -2.6, dur=6); arm('kid', 'armL', F(33.6), 0.0); arm('kid', 'armR', F(33.6), 0.0)
    camera(f0, f1, (k.x + 3.4, k.y - 5.2, 1.5), (k.x + 3.1, k.y - 5.0, 1.45), (k.x, k.y - 0.6, 1.5), (k.x, k.y - 0.8, 1.3), 28)
@shot(34.45)
def s20_stands(f0, f1):
    light('match', shadow_dist=60)
    R('kid').rotation_euler.z = math.pi / 2
    walk('kid', f0, f1, (-30, 42.6, 0), (-27.8, 42.6, 0), cycle=12)
    camera(f0, f1, (-29.5, 36, 1.4), (-27.0, 36, 1.4), (-28.5, 44, 3.5), (-26.0, 44, 3.5), 26)
@shot(35.5)
def s21_dugouts(f0, f1):
    light('match', shadow_dist=40)
    R('kid').rotation_euler.z = math.pi / 2
    walk('kid', f0, f1, (-16.5, 37.2, 0), (-14.8, 37.2, 0), cycle=12, amp=0.35)
    camera(f0, f1, (-19.0, 33.0, 1.3), (-17.3, 33.0, 1.3), (-15.5, 38.5, 1.1), (-13.8, 38.5, 1.1), 28)
@shot(36.75)
def s22_toboard(f0, f1):
    light('match', shadow_dist=40)
    R('kid').rotation_euler.z = math.pi / 2
    walk('kid', f0, f1, (-4.2, 37.4, 0), (-1.8, 37.4, 0), cycle=12)
    camera(f0, f1, (-7.0, 38.8, 1.4), (-5.2, 38.6, 1.4), (1, 37.4, 1.3), (1, 37.4, 1.3), 30)
@shot(39.2)
def s23_fourth(f0, f1):
    light('match', shadow_dist=30)
    f = R('fourth').location
    hb = W['handboard']; hb.location = (f.x, f.y + 0.5, 1.35); hb.rotation_euler = (0, 0, math.pi)
    arm('fourth', 'armL', F(39.2), -1.3, dur=1); arm('fourth', 'armR', F(39.2), -1.3, dur=1)
    put('kid', Vector((-1.2, 38.6, 0)), math.pi / 2)
    head('fourth', F(39.6), z=0.0, x=0.15, dur=20)
    camera(f0, f1, (f.x + 0.6, f.y + 3.2, 1.75), (f.x + 0.5, f.y + 2.7, 1.72), (f.x, f.y, 1.5), (f.x, f.y, 1.52), 35)
@shot(40.55)
def s24_wrote(f0, f1):
    light('match', shadow_dist=60)
    f = R('fourth').location
    W['pad'].location = (f.x, f.y + 0.48, 1.2); W['pad'].rotation_euler = (-0.6, 0, 0)
    arm('fourth', 'armL', F(40.55), -1.0, dur=1); arm('fourth', 'armR', F(40.55), -1.1, dur=1)
    head('fourth', F(40.55), x=0.45, dur=1)
    put('ref', Vector((2.5, 30, 0)), math.pi)
    arm('ref', 'armR', F(41.0), -2.9, dur=8)
    camera(f0, f1, (f.x + 0.7, f.y + 2.4, 1.8), (f.x + 0.6, f.y + 2.0, 1.78), (f.x, f.y, 1.4), (f.x, f.y, 1.4), 35)
@shot(43.25)
def s25_referee(f0, f1):
    light('match', shadow_dist=60)
    r = R('ref').location
    camera(f0, f1, (r.x + 3.5, r.y - 5.5, 1.5), (r.x + 3.0, r.y - 4.8, 1.55), (r.x, r.y, 1.2), (r.x, r.y, 1.2), 30)
@shot(44.35)
def s26_counting(f0, f1):
    light('match', shadow_dist=20)
    arm('ref', 'armL', F(44.35), -1.3, y=0.0, dur=1); keyi(P('ref')['armL'], 'rotation_euler', 2, F(44.35), 0.0); keyi(P('ref')['armL'], 'rotation_euler', 2, F(44.35) + 1, 0.8)
    head('ref', F(44.35), z=0.0, x=0.6, dur=1)
    r = R('ref').location
    K.MATS['watchface'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 4.0
    camera(f0, f1, (r.x + 0.25, r.y - 2.2, 1.95), (r.x + 0.2, r.y - 1.95, 1.92), (r.x - 0.05, r.y - 0.3, 1.5), (r.x - 0.05, r.y - 0.3, 1.5), 35)
@shot(46.05)
def s27_fake(f0, f1):
    light('match', shadow_dist=30)
    r = R('roller'); r.rotation_mode = 'ZYX'; r.location = (-6, 12, 0.32)
    keyi(r, 'rotation_euler', 1, f0, math.pi / 2)
    for i, f in enumerate(range(f0, f1 + 1, 6)):
        keyi(r, 'rotation_euler', 2, f, 0.9 * math.sin(i * 1.4))
    camera(f0, f1, (-3.2, 13.6, 1.1), (-3.5, 13.4, 1.0), (-5.6, 12, 0.35), (-5.6, 12, 0.35), 30)
@shot(47.5)
def s28_throwin(f0, f1):
    light('match', shadow_dist=30)
    put('drier', Vector((10, 34.6, 0)), math.pi)
    b = W['ball']; b.location = (10, 34.15, 1.25)
    arm('drier', 'armL', f0, -0.9, dur=1); arm('drier', 'armR', f0, -0.9, dur=1)
    for i, f in enumerate(range(f0, f1 + 1, 8)):
        keyi(b, 'rotation_euler', 2, f, i * 0.5)
        keyi(P('drier')['armR'], 'rotation_euler', 0, f, -0.9 - 0.25 * (i % 2))
    camera(f0, f1, (11.6, 31.6, 1.5), (11.3, 32.0, 1.5), (10, 34.5, 1.3), (10, 34.5, 1.3), 32)
@shot(49.05)
def s29_hide(f0, f1):
    light('match', shadow_dist=30)
    p = NP(6, 2); put('fan', p)
    b = W['ball']
    key(b, 'location', F(49.3), [p.x + 0.0, p.y - 0.5, p.z + 1.1]); key(b, 'location', F(49.9), [p.x + 0.45, p.y - 0.25, p.z + 0.16])
    arm('fan', 'armL', F(49.1), -1.0, dur=2); arm('fan', 'armR', F(49.1), -1.0, dur=2)
    arm('fan', 'armL', F(49.4), -0.4, dur=14); arm('fan', 'armR', F(49.4), -0.4, dur=14)
    head('fan', F(50.0), z=0.7, dur=10)
    camera(f0, f1, (p.x + 1.8, p.y - 2.8, p.z + 0.9), (p.x + 1.6, p.y - 2.5, p.z + 0.85), (p.x + 0.2, p.y, p.z + 0.8), (p.x + 0.2, p.y, p.z + 0.7), 30)
@shot(50.95)
def s30_adds(f0, f1):
    light('match', shadow_dist=120)
    board_switch('+7', '+8', F(51.9))
    camera(f0, f1, (-4, -8, 27), (-4, -10, 28), (0, -39, 30), (0, -39, 30), 32)
@shot(53.35)
def s31_wide(f0, f1):
    light('day', haze_dist=3000, shadow_dist=600); board('+8')
    camera(f0, f1, (210, -250, 140), (190, -270, 130), (0, 0, 10), (0, 0, 10), 24)
@shot(54.45)
def s32_secondball(f0, f1):
    light('day', shadow_dist=120); board('+8')
    p = NP(-14, 3); put('thrower', p)
    arm('thrower', 'armR', F(54.5), 0.8, dur=6); arm('thrower', 'armR', F(54.75), -2.8, dur=5)
    b2 = W['ball2']; arc(b2, F(54.9), F(56.1), (p.x + 0.4, p.y - 0.5, p.z + 2.3), (-12, 24, 0.22), 9)
    b = W['ball']; b.location = (-8, 21, 0.16)
    camera(f0, f1, (-6, 22, 2.0), (-6.5, 22.5, 2.2), (-13, 38, 5), (-12.5, 32, 3), 26)
@shot(56.65)
def s33_told(f0, f1):
    light('day', shadow_dist=30)
    put('kid', PARK); put('kid_shout', KID)
    arm('kid_shout', 'armL', F(56.7), -2.4, y=0.3, dur=6); arm('kid_shout', 'armR', F(56.7), -2.4, y=-0.3, dur=6)
    k = KID
    camera(f0, f1, (k.x + 0.6, k.y - 2.3, k.z + 0.9), (k.x + 0.5, k.y - 1.9, k.z + 0.95), (k.x, k.y, k.z + 1.25), (k.x, k.y, k.z + 1.25), 35)
@shot(58.2)
def s34_stopwasting(f0, f1):
    light('day', shadow_dist=30)
    put('kid', PARK); put('kid_shout', KID)
    arm('kid_shout', 'armL', F(58.2), -2.4, y=0.3, dur=1); arm('kid_shout', 'armR', F(58.2), -2.4, y=-0.3, dur=1)
    k = KID
    camera(f0, f1, (k.x - 2.5, k.y - 3.4, k.z + 1.6), (k.x - 2.0, k.y - 3.2, k.z + 1.55), (k.x + 0.6, k.y + 0.4, k.z + 1.2), (k.x + 0.6, k.y + 0.4, k.z + 1.2), 30)
@shot(59.5)
def s35_youfirst(f0, f1):
    light('day', shadow_dist=30)
    for i in range(3):
        n = 'shrug%d' % i
        arm(n, 'armL', F(59.7) + i * 2, -0.5, y=0.75, dur=6); arm(n, 'armR', F(59.7) + i * 2, -0.5, y=-0.75, dur=6)
        head(n, F(59.7) + i * 2, z=0.0, x=0.0, dur=6)
        keyi(P(n)['head'], 'rotation_euler', 1, F(59.8) + i * 2, 0.0); keyi(P(n)['head'], 'rotation_euler', 1, F(60.1) + i * 2, 0.22 * (1 if i % 2 else -1))
    k = KID
    camera(f0, f1, (k.x + 0.6, k.y - 4.4, k.z + 1.6), (k.x + 0.6, k.y - 4.0, k.z + 1.6), (k.x + 0.6, k.y + 0.5, k.z + 1.4), (k.x + 0.6, k.y + 0.5, k.z + 1.4), 30)
@shot(61.75)
def s36_catch(f0, f1):
    light('gold', shadow_dist=30)
    k = KID; b = W['ball']
    arc(b, F(61.8), F(62.9), (2, 30, 0.6), (k.x, k.y - 0.45, k.z + 1.45), 5)
    key(b, 'location', F(63.55), [k.x, k.y - 0.45, k.z + 1.45])
    arm('kid', 'armL', F(62.3), -2.0, dur=6); arm('kid', 'armR', F(62.3), -2.0, dur=6)
    camera(f0, f1, (k.x + 1.2, k.y - 4.2, k.z + 0.6), (k.x + 1.0, k.y - 3.7, k.z + 0.7), (k.x, k.y, k.z + 1.3), (k.x, k.y, k.z + 1.3), 30)
@shot(63.6)
def s37_throwback(f0, f1):
    light('gold', shadow_dist=60)
    k = KID; b = W['ball']
    arm('kid', 'armL', F(63.6), -2.9, dur=4); arm('kid', 'armR', F(63.6), -2.9, dur=4)
    arm('kid', 'armL', F(63.8), -1.0, dur=4); arm('kid', 'armR', F(63.8), -1.0, dur=4)
    arc(b, F(63.8), F(64.9), (k.x, k.y - 0.4, k.z + 2.0), (2, 28, 0.16), 4)
    camera(f0, f1, (k.x - 0.7, k.y + 1.6, k.z + 1.9), (k.x - 0.6, k.y + 1.2, k.z + 1.85), (1.5, 30, 0.5), (1.5, 29, 0.3), 30)
@shot(65.15)
def s38_still(f0, f1):
    light('gold', haze_dist=2000, shadow_dist=200)
    camera(f0, f1, (0, 12, 3.5), (0, 13.5, 3.8), (0, 60, 14), (0, 60, 14), 22)
@shot(66.95)
def s39_playon(f0, f1):
    light('gold', shadow_dist=80)
    walk('run0', f0, f1, (-14, 6, 0), (-8, 4, 0), cycle=10, amp=0.7); R('run0').rotation_euler.z = math.atan2(2, 6) + math.pi / 2 - math.pi
    walk('run1', f0, f1, (-11, 2, 0), (-5.5, 1.5, 0), cycle=10, amp=0.7); R('run1').rotation_euler.z = -math.pi / 2 + 0.1
    walk('run2', f0, f1, (-16, 0, 0), (-10.5, -1, 0), cycle=10, amp=0.7); R('run2').rotation_euler.z = -math.pi / 2
    b = W['ball']; key(b, 'location', f0, [-12.6, 5.0, 0.16], 'LINEAR'); key(b, 'location', f1, [-6.4, 3.2, 0.16], 'LINEAR')
    key(b, 'rotation_euler', f0, [0, 0, 0], 'LINEAR'); key(b, 'rotation_euler', f1, [0, 25, 0], 'LINEAR')
    camera(f0, f1, (-9, -3.5, 1.0), (-4.5, -3.2, 1.0), (-11, 4, 1.0), (-6.5, 3, 1.0), 28)
@shot(69.3)
def s40_rises(f0, f1):
    light('night', shadow_dist=200); board('0')
    bo = W['board']; keyi(bo, 'location', 2, F(69.3), 12.0, 'LINEAR'); keyi(bo, 'location', 2, F(70.95), 26.0, 'LINEAR')
    W['board_nums']['0'].hide_render = False
    camera(f0, f1, (-10, 34, 1.6), (-9, 33.5, 1.6), (0, -39, 18), (0, -39, 22), 24)
@shot(70.95)
def s41_zero(f0, f1):
    light('night', shadow_dist=120); board('0')
    bo = W['board']; bo.location.z = 26.0
    keyi(bo, 'location', 2, F(70.95), 26.0); keyi(bo, 'location', 2, F(71.6), 27.0)
    camera(f0, f1, (0, -6, 26.5), (0, -9, 26.8), (0, -39, 27), (0, -39, 27), 32)

SH.sort(key=lambda s: s[0])
def shot_list():
    return [(i, n, fn, F(t0), (F(SH[i + 1][0]) if i + 1 < len(SH) else int(round(END * FPS))) - 1) for i, (t0, n, fn) in enumerate(SH)]
def sel(spec, n):
    if spec == 'all': return list(range(n))
    out = []
    for part in spec.split(','):
        if '-' in part: a, b = part.split('-'); out += list(range(int(a), int(b) + 1))
        else: out.append(int(part))
    return out
L = shot_list()
for d in ('previs', 'shots', 'frames'): os.makedirs(WORK + d, exist_ok=True)
json.dump([(i, n, a, b) for i, n, _, a, b in L], open(WORK + 'shots.json', 'w'))
for i in sel(SHOTS, len(L)):
    _, name, fn, f0, f1 = L[i]
    reset(); fn(f0, f1); t = time.time()
    if MODE == 'stills':
        sc.frame_set((f0 + f1) // 2); sc.render.filepath = WORK + 'previs/%02d_%s.png' % (i, name)
        bpy.ops.render.render(write_still=True)
    else:
        if name == 's02_photo':
            sc.frame_set(f0); sc.render.filepath = WORK + 'photo_src.png'; bpy.ops.render.render(write_still=True)
            continue
        d = WORK + 'frames/%02d/' % i; os.makedirs(d, exist_ok=True)
        sc.frame_start = f0; sc.frame_end = f1; sc.frame_step = 2; sc.render.filepath = d + 'f_'
        bpy.ops.render.render(animation=True)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', '15', '-pattern_type', 'glob', '-i', d + 'f_*.png',
                        '-vf', 'minterpolate=fps=30:mi_mode=blend',
                        '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-pix_fmt', 'yuv420p', WORK + 'shots/%02d.mp4' % i], check=True)
        for x in os.listdir(d): os.remove(d + x)
        os.rmdir(d)
    print('SHOT', i, name, f0, f1, 'took %.1fs' % (time.time() - t), flush=True)
