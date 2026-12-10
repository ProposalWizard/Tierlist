# v47 "The match never ends" - the stadium that is also a town (Blender 4.0).
# Reuses the pastel kit in world.py (mesh builder, haze, blocky people, houses, trees, clouds).
import bpy, math, random
from mathutils import Matrix, Vector
import world as K
import look2 as LK
from world import MB, mat, RX90

R = random.Random(7)
ROWS, DEP, RISE = 42, 1.6, 0.9
SIDES = {  # name: (location, rotz, length) - local -Y faces the pitch
    'N': ((0, 44, 0), 0.0, 150), 'S': ((0, -44, 0), math.pi, 150),
    'E': ((64, 0, 0), -math.pi / 2, 104), 'Wst': ((-64, 0, 0), math.pi / 2, 104)}
BAND = [(0.98, 0.72, 0.74), (0.62, 0.82, 0.98), (0.99, 0.88, 0.60), (0.70, 0.90, 0.78), (0.82, 0.74, 0.96)]

def tier_top(k):
    return 1.0 + k * RISE

def tier_y(k):  # centre of tier k (local y)
    return k * DEP + DEP / 2

def add_text_obj(name, body, size, loc, rot, m, parent, align='CENTER'):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body; cu.size = size; cu.extrude = 0.02 * size
    cu.align_x = align; cu.align_y = 'CENTER'
    ob = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(m); ob.location = loc; ob.rotation_euler = rot; ob.parent = parent
    return ob

def build():
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    K.HAZE = K.haze_group()
    mat('window', (1.0, 0.86, 0.55), emit=0.0)
    W = {}; coll = sc.collection
    # ground + pitch
    mb = MB(); mb.box((9000, 9000, 1), (0, 0, -0.5), LK.grass_mat()); W['ground'] = mb.obj('ground')
    mb = MB(); g1 = LK.grass_mat('pitchA', '#3F8F2E', '#4E9E36', 0.5); g2 = LK.grass_mat('pitchB', '#58AA3C', '#66B845', 0.5)
    for k in range(12):
        mb.box((10.0, 76, 0.02), (-55 + 10 * k + 5, 0, 0.01), g1 if k % 2 else g2)
    chalk = mat('chalk', (1, 1, 1), emit=0.2)
    L = lambda sx, sy, cx, cy: mb.box((sx, sy, 0.03), (cx, cy, 0.03), chalk)
    L(105.4, 0.2, 0, 34); L(105.4, 0.2, 0, -34); L(0.2, 68.2, 52.5, 0); L(0.2, 68.2, -52.5, 0); L(0.2, 68, 0, 0)
    for s in (1, -1):
        L(0.2, 40.3, s * 36.0, 0); L(16.5, 0.2, s * 44.25, 20.15); L(16.5, 0.2, s * 44.25, -20.15)
        L(0.2, 18.3, s * 47.0, 0); L(5.5, 0.2, s * 49.75, 9.15); L(5.5, 0.2, s * 49.75, -9.15)
    for k in range(48):
        a = 2 * math.pi * k / 48
        mb.box((1.3, 0.2, 0.03), (9.15 * math.cos(a), 9.15 * math.sin(a), 0.03), chalk, rot=Matrix.Rotation(a + math.pi / 2, 3, 'Z'))
    post = mat('post', (0.98, 0.98, 0.98), rough=0.4); net = mat('net', (0.92, 0.94, 0.96))
    for s in (1, -1):
        gx = s * 52.5
        for gy in (-3.66, 3.66): mb.box((0.14, 0.14, 2.44), (gx, gy, 1.22), post)
        mb.box((0.14, 7.46, 0.14), (gx, 0, 2.44), post)
        for k in range(13): mb.box((2.0, 0.03, 0.03), (gx + s * 1.0, -3.6 + k * 0.6, 2.3), net)
        for k in range(13): mb.box((0.03, 0.03, 2.4), (gx + s * 2.0, -3.6 + k * 0.6, 1.2), net)
    for cx in (52.5, -52.5):
        for cy in (34, -34):
            mb.box((0.06, 0.06, 1.5), (cx, cy, 0.75), post); mb.box((0.02, 0.4, 0.3), (cx, cy + 0.2 * (1 if cy < 0 else -1), 1.35), mat('cflag', (1.0, 0.85, 0.1), emit=0.2))
    W['pitch'] = mb.obj('pitch')
    # stands per side
    looks = K.crowd_looks(12); NC = 24
    PZ = ['stand', 'cheer', 'sit', 'hips', 'wave', 'chat', 'sitcheer', 'lookup']
    W['crowd_open'] = [K.make_joined('cA%d' % i, dict(looks[i % 12], eyes='open', low=True), PZ[(i * 5) % len(PZ)]) for i in range(NC)]
    W['crowd_closed'] = [K.make_joined('cC%d' % i, dict(lk, eyes='closed', low=True)) for i, lk in enumerate(looks[:10])]
    W['crowd'] = []
    hmeshes = [K.house_mesh(i) for i in range(9)]
    concrete = mat('concrete', (0.70, 0.67, 0.63)); LK.noise_bump(concrete, 8.0, 0.15); rail = mat('rail', (0.85, 0.87, 0.92))
    W['side'] = {}
    for sname, (loc, rz, length) in SIDES.items():
        se = bpy.data.objects.new('side_' + sname, None); coll.objects.link(se)
        se.location = loc; se.rotation_euler = (0, 0, rz); W['side'][sname] = se
        mb = MB()
        for k in range(ROWS):
            mb.box((length, DEP, tier_top(k)), (0, tier_y(k), tier_top(k) / 2), concrete)
            mb.box((length, 0.5, 0.42), (0, tier_y(k) - 0.35, tier_top(k) + 0.21), mat('band%d' % ((k // 6) % 5), BAND[(k // 6) % 5]))
        mb.box((length, 0.1, 0.1), (0, -0.05, 1.95), rail)  # front rail
        for px in range(int(-length / 2), int(length / 2), 3): mb.box((0.08, 0.08, 1.0), (px, -0.05, 1.5), rail)
        mb.box((length, 2, 4), (0, ROWS * DEP + 1, tier_top(ROWS) + 2), concrete)
        so = mb.obj('stand_' + sname); so.parent = se
        bw = MB(); hb = tier_top(ROWS) + 4   # the back of the stand is a tall block of flats
        x = -length / 2; j = 0; base = {'N': 2, 'S': 5, 'E': 1, 'Wst': 3}[sname]
        while x < length / 2 - 0.1:   # the back is a row of separate blocks of flats: own colour, depth and height
            seg = min(R.uniform(14, 24), length / 2 - x); cx = x + seg / 2; dy = R.uniform(0, 2.2); hh = hb + R.uniform(-3, 7)
            yb = ROWS * DEP + 2.2 + dy
            bw.box((seg, 0.4 + 2 * dy, hh), (cx, ROWS * DEP + 2.2 + dy / 2, hh / 2), LK.flats(base + j))
            bw.box((seg + 0.6, 1.0 + 2 * dy, 0.6), (cx, ROWS * DEP + 2.2 + dy / 2, hh + 0.3), mat('htrim', (0.97, 0.96, 0.93)))
            for z in range(10, int(hh) - 2, 10): bw.box((seg + 0.2, 0.5, 0.25), (cx, yb + dy + 0.2, z), mat('htrim', (0.97, 0.96, 0.93)))
            if R.random() < 0.6: bw.box((2.5, 2.5, 2.5), (cx + R.uniform(-seg / 3, seg / 3), ROWS * DEP + 2.2 + dy / 2, hh + 1.5), mat('chimney', (0.72, 0.42, 0.34)))
            x += seg; j += 1
        for sx in (-1, 1):   # stepped ends faced with flats too
            for k0 in range(0, ROWS, 6):
                k1 = min(ROWS, k0 + 6); hz = tier_top(k1 - 1)
                bw.box((0.4, (k1 - k0) * DEP, hz), (sx * (length / 2 + 0.2), (k0 + k1) / 2 * DEP, hz / 2), LK.flats({'N': 4, 'S': 0, 'E': 7, 'Wst': 6}[sname] + (sx > 0)))
        bwo = bw.obj('back_' + sname); bwo.parent = se
        # crowd standing on the tiers
        pts = [[] for _ in range(NC)]
        HROWS = set(range(8, ROWS - 3, 6))
        for k in range(1, ROWS - 2):
            if k in HROWS or k - 1 in HROWS or k + 1 in HROWS: continue
            x = -length / 2 + 2 + R.uniform(0, 1)
            while x < length / 2 - 2:
                if R.random() < 0.55 and not (sname == 'N' and -24 < x < 24 and k < 9) and not (sname == 'Wst' and -14 < x < 14 and k < 7):
                    pts[R.randrange(NC)].append((x + R.uniform(-0.15, 0.15), tier_y(k) + 0.25, tier_top(k)))
                x += R.uniform(0.75, 1.3)
        for i in range(NC):
            host, ch = K.dupli('cr_%s%d' % (sname, i), W['crowd_open'][i], pts[i], coll, parent=se)
            W['crowd'].append(ch)
        # houses built into the stands (every 7th tier, plus the rim)
        hp = [[] for _ in range(9)]
        dm = MB()
        cl = [mat('clA', (0.98, 0.45, 0.5)), mat('clB', (0.35, 0.65, 0.98)), mat('clC', (0.99, 0.9, 0.5)), mat('clD', (0.45, 0.85, 0.6)), mat('clE', (1, 1, 1)), mat('clF', (0.7, 0.45, 0.9))]
        rope = mat('rope', (0.55, 0.5, 0.48)); leaf = mat('leafB', (0.30, 0.62, 0.28)); pot = mat('pot', (0.78, 0.45, 0.3))
        for k in sorted(HROWS) + [ROWS]:
            x = -length / 2 + R.uniform(2, 5); xs = []
            while x < length / 2 - 4:
                if R.random() < 0.85:
                    hp[R.randrange(9)].append((x / 0.5, (tier_y(k) + 0.3) / 0.5, tier_top(k) / 0.5)); xs.append(x)
                x += R.uniform(5.2, 7.5)
            z0 = tier_top(k); yf = tier_y(k) - 1.6
            for a, b in zip(xs, xs[1:]):   # washing line between neighbours
                if b - a > 9 or R.random() < 0.25: continue
                x0, x1 = a + 2.4, b - 2.4; hz = z0 + 2.6; n = 8
                for j in range(n):
                    t0, t1 = j / n, (j + 1) / n
                    p0 = Vector((x0 + (x1 - x0) * t0, yf, hz - 0.5 * 4 * t0 * (1 - t0)))
                    p1 = Vector((x0 + (x1 - x0) * t1, yf, hz - 0.5 * 4 * t1 * (1 - t1)))
                    d = p1 - p0; c = (p0 + p1) / 2
                    dm.box((d.length, 0.04, 0.04), c, rope, rot=d.to_track_quat('X', 'Z').to_matrix())
                    if R.random() < 0.8:
                        w = R.uniform(0.35, 0.7); h = R.uniform(0.4, 0.8)
                        dm.box((w, 0.03, h), (c.x, c.y, c.z - h / 2 - 0.03), cl[R.randrange(6)])
            for x in range(int(-length / 2) + 2, int(length / 2) - 2, 3):   # bunting under each house row
                c = cl[(x // 3 + k) % 6]
                dm.cone(0.28, 0.0, 0.45, (x + 0.5, tier_y(k - 2) - 0.6, tier_top(k - 2) + 1.55), c, seg=3, rot=Matrix.Rotation(math.pi, 3, 'X'))
            dm.box((length - 4, 0.03, 0.03), (0, tier_y(k - 2) - 0.6, tier_top(k - 2) + 1.8), rope)
            for x in xs:   # plants by the doors
                for sx in (-2.0, 2.0):
                    if R.random() < 0.6:
                        dm.box((0.45, 0.45, 0.4), (x + sx, tier_y(k) - 1.7 + 0.3, z0 + 0.2), pot)
                        dm.ico(0.35, (x + sx, tier_y(k) - 1.7 + 0.3, z0 + 0.65), leaf, sub=1)
        for k in range(2, ROWS, 6):    # flags on poles at the stand front of some rows
            for x in range(int(-length / 2) + 9, int(length / 2) - 4, 23):
                dm.box((0.06, 0.06, 3.0), (x, tier_y(k) - 0.6, tier_top(k) + 1.5), rail)
                dm.box((1.3, 0.04, 0.8), (x + 0.65, tier_y(k) - 0.6, tier_top(k) + 2.6), cl[(x + k) % 6])
        do = dm.obj('dress_' + sname); do.parent = se
        for i in range(9):
            host, ch = K.dupli('h_%s%d' % (sname, i), hmeshes[i], hp[i], coll, parent=se)
            host.scale = (0.5, 0.5, 0.5)
    # corner towns: houses stacked on stepped blocks
    mb = MB(); cm = LK.flats(6)
    for cx in (1, -1):
        for cy in (1, -1):
            for k in range(6):
                s = 28 - 3 * k
                mb.box((s, s, 6), (cx * (70 + 6), cy * (52 + 6), 3 + 6 * k), cm)
    W['corners'] = mb.obj('corners')
    hp = [[] for _ in range(9)]
    for cx in (1, -1):
        for cy in (1, -1):
            for k in range(6):
                s = 28 - 3 * k
                for j in range(3):
                    hp[R.randrange(9)].append(((cx * (70 + 6) + (j - 1) * s / 3.2) / 0.5, (cy * (52 + 6) - cy * s / 2.6) / 0.5, (6 * (k + 1)) / 0.5))
    for i in range(9):
        host, ch = K.dupli('hc%d' % i, hmeshes[i], hp[i], coll); host.scale = (0.5, 0.5, 0.5)
    # floodlights + washing lines
    mb = MB(); steel = mat('steel', (0.75, 0.78, 0.84)); lamp = mat('lamp', (1, 1, 0.95), emit=0.5)
    tst = mat('towersteel', (0.32, 0.35, 0.42), rough=0.5); trd = mat('towerred', (0.85, 0.25, 0.25))
    towers = [(cx * 84, cy * 66) for cx in (1, -1) for cy in (1, -1)]
    TH = 82.0
    for (tx, ty) in towers:
        mb.cone(1.6, 0.9, TH, (tx, ty, TH / 2), tst, seg=8)
        for z in range(8, int(TH) - 4, 8): mb.cone(1.9, 1.9, 0.5, (tx, ty, z), trd if (z // 8) % 2 else tst, seg=8)
        face = math.atan2(-ty, -tx)                          # the lamp head looks at the pitch centre
        Rz = Matrix.Rotation(face - math.pi / 2, 3, 'Z'); Tl = Matrix.Translation((tx, ty, TH + 6)) @ Rz.to_4x4() @ Matrix.Rotation(-0.35, 4, 'X')
        mb.box((16, 1.2, 10), (0, 0.6, 0), tst, Tl)            # frame
        for r in range(4):
            mb.box((16, 0.3, 0.3), (0, -0.1, -5 + 2.5 * r + 1.25), tst, Tl)
            for c in range(6):
                mb.cone(0.95, 0.95, 0.5, (-6.7 + 2.68 * c, -0.25, -3.75 + 2.5 * r), lamp, Tl, seg=10, rot=Matrix.Rotation(math.pi / 2, 3, 'X'))
        mb.box((1.2, 1.2, 6), (tx, ty, TH + 2), tst)
    W['towers'] = mb.obj('towers')
    W['lampmat'] = lamp
    mb = MB(); rope = mat('rope', (0.55, 0.5, 0.48))
    cloth = [mat('clA', (0.98, 0.6, 0.65)), mat('clB', (0.55, 0.78, 0.98)), mat('clC', (0.99, 0.95, 0.7)), mat('clD', (0.6, 0.9, 0.7)), mat('clE', (1, 1, 1))]
    pairs = [(0, 1), (2, 3), (0, 2), (1, 3)]
    for (a, b) in pairs:
        for hz, sag in ((TH - 10, 16), (TH - 22, 12)):
            p0 = Vector((*towers[a], hz)); p1 = Vector((*towers[b], hz))
            N = 40; prev = None
            for i in range(N + 1):
                t = i / N; p = p0.lerp(p1, t); p.z -= sag * 4 * t * (1 - t)
                if prev is not None:
                    d = p - prev; c = (p + prev) / 2
                    rot = d.to_track_quat('X', 'Z').to_matrix()
                    mb.box((d.length, 0.12, 0.12), c, rope, rot=rot)
                    if 0 < i < N and i % 2 == 0:
                        rr = random.Random(i * 13 + a)
                        w = rr.uniform(1.2, 2.6); h = rr.uniform(1.4, 3.2)
                        rot2 = Matrix.Rotation(math.atan2(d.y, d.x), 3, 'Z')
                        mb.box((w, 0.08, h), (c.x, c.y, c.z - h / 2 - 0.1), cloth[rr.randrange(5)], rot=rot2)
                prev = p
    W['washing'] = mb.obj('washing')
    # trees + clouds + mountains outside
    tm = [K.tree_mesh(i) for i in range(2)]; tp = [[], []]
    for k in range(900):
        a = R.uniform(0, 2 * math.pi); r = R.uniform(150, 900)
        tp[k % 2].append((r * math.cos(a), r * math.sin(a) * 0.9, 0))
    for i in range(2): K.dupli('tree%d' % i, tm[i], tp[i], coll)
    hp = [[] for _ in range(9)]
    for k in range(700):
        a = R.uniform(0, 2 * math.pi); r = R.uniform(150, 700)
        hp[k % 9].append((r * math.cos(a) / 0.6, r * math.sin(a) * 0.9 / 0.6, 0))
    for i in range(9):
        host, ch = K.dupli('town%d' % i, hmeshes[i], hp[i], coll); host.scale = (0.6, 0.6, 0.6)
    cm_ = [K.cloud_mesh(i) for i in range(4)]; cp = [[] for _ in range(4)]
    for k in range(60): cp[k % 4].append((R.uniform(-2500, 2500), R.uniform(-2500, 2500), R.uniform(160, 380)))
    for i in range(4): K.dupli('cloud%d' % i, cm_[i], cp[i], coll)
    mb = MB(); mt = mat('mountain', (0.46, 0.58, 0.80)); snow = mat('snow', (1, 1, 1))
    for k in range(36):
        a = R.uniform(0, 2 * math.pi); r = R.uniform(3000, 3800); h = R.uniform(400, 1000)
        cx, cy = r * math.cos(a), r * math.sin(a)
        mb.cone(h * 0.9, 0, h, (cx, cy, h / 2), mt, seg=5); mb.cone(h * 0.27, 0, h * 0.3, (cx, cy, h * 0.85), snow, seg=5)
    W['mountains'] = mb.obj('mountains')
    # giant fourth-official board on a mast by the halfway line (near touchline, S side)
    mast = bpy.data.objects.new('BoardRig', None); coll.objects.link(mast); mast.location = (0, -39, 0); W['board'] = mast
    mb = MB(); dark = mat('boardframe', (0.12, 0.13, 0.18), rough=0.5)
    mb.box((1.2, 1.2, 70), (0, 2.0, -35 + 2), steel)
    mb.box((26, 1.6, 15), (0, 0, 0), dark, bevel=0.6)
    mb.box((23.5, 0.3, 12.5), (0, -0.75, 0), mat('screen', (0.03, 0.04, 0.06)))
    for hx in (-6, 6): mb.box((2.0, 1.0, 3.5), (hx, 0, 9.2), dark)
    bo = mb.obj('board'); bo.parent = mast
    led = mat('led', (0.45, 1.0, 0.55), emit=6.0, haze=False)
    W['board_nums'] = {}
    for t in ('+1', '+3', '+7', '+8', '0'):
        ob = add_text_obj('num' + t, t, 10.5, (0, -1.0, -0.2), (math.radians(90), 0, 0), led, mast)
        ob.hide_render = True; W['board_nums'][t] = ob
    mast.location.z = 30.0; mast.rotation_euler.z = math.pi
    # stadium clock screen on top of the E end
    clk = bpy.data.objects.new('Clock', None); coll.objects.link(clk); clk.location = (64 + ROWS * DEP - 6, 0, tier_top(ROWS) + 14)
    clk.rotation_euler = (0, 0, -math.pi / 2)
    mb = MB(); mb.box((34, 1.5, 12), (0, 0, 0), dark, bevel=0.4); mb.box((32, 0.3, 10), (0, -0.7, 0), mat('screen', (0.03, 0.04, 0.06)))
    mb.box((1.5, 1.5, 14), (-10, 1, -12), steel); mb.box((1.5, 1.5, 14), (10, 1, -12), steel)
    co = mb.obj('clockscreen'); co.parent = clk
    amber = mat('amber', (1.0, 0.82, 0.4), emit=6.0, haze=False)
    W['clock_nums'] = {}
    for t in ('90:00', '9000:00'):
        ob = add_text_obj('clk' + t, t, 8.0 if len(t) < 6 else 6.6, (0, -0.9, -0.1), (math.radians(90), 0, 0), amber, clk)
        ob.hide_render = True; W['clock_nums'][t] = ob
    W['clock'] = clk
    # dugouts on the N touchline
    mb = MB(); dg = mat('dugout', (0.55, 0.7, 0.9)); bench = mat('bench', (0.3, 0.32, 0.4))
    for dx in (-12, 12):
        mb.box((8, 0.2, 2.4), (dx, 39.6, 1.2), dg); mb.box((8, 2.2, 0.2), (dx, 38.6, 2.45), dg)
        for sx in (-4, 4): mb.box((0.2, 2.2, 2.4), (dx + sx, 38.6, 1.2), dg)
        mb.box((7.6, 0.6, 0.45), (dx, 39.1, 0.45), bench)
    W['dugouts'] = mb.obj('dugouts')
    # moon
    mb = MB(); mb.sphere(50, (0, 0, 0), mat('moon', (1, 0.97, 0.88), emit=4.0, haze=False), seg=16)
    W['moon'] = mb.obj('moon', loc=(-1400, -2600, 800))
    return W


def realize_all():
    """Turn every vertex-instanced crowd/house/tree host into one plain mesh per source mesh (far fewer draw calls)."""
    import numpy as np
    bpy.context.view_layer.update()
    groups = {}
    for host in [o for o in bpy.data.objects if o.instance_type == 'VERTS']:
        ch = [c for c in host.children]
        if not ch: continue
        me = ch[0].data
        mw = np.array(host.matrix_world)
        pts = np.array([v.co[:] for v in host.data.vertices])
        if len(pts):
            P = np.c_[pts, np.ones(len(pts))] @ mw.T  # instance origins
            lin = mw[:3, :3]
            groups.setdefault(me.name, []).append((P[:, :3], lin))
        for c in ch: bpy.data.objects.remove(c)
        bpy.data.objects.remove(host)
    out = []
    for name, lst in groups.items():
        src = bpy.data.meshes[name]
        nv = len(src.vertices); co = np.zeros(nv * 3); src.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        nl = len(src.loops); vi = np.zeros(nl, int); src.loops.foreach_get('vertex_index', vi)
        npoly = len(src.polygons)
        ls = np.zeros(npoly, int); lt = np.zeros(npoly, int); mi = np.zeros(npoly, int); sm = np.zeros(npoly, bool)
        src.polygons.foreach_get('loop_start', ls); src.polygons.foreach_get('loop_total', lt)
        src.polygons.foreach_get('material_index', mi); src.polygons.foreach_get('use_smooth', sm)
        V = []; n = 0
        for P, lin in lst:
            loc = co @ lin.T
            V.append((loc[None, :, :] + P[:, None, :]).reshape(-1, 3)); n += len(P)
        V = np.concatenate(V)
        me = bpy.data.meshes.new(name + '_real')
        me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
        me.loops.add(nl * n); me.loops.foreach_set('vertex_index', (vi[None, :] + (np.arange(n) * nv)[:, None]).ravel())
        me.polygons.add(npoly * n)
        me.polygons.foreach_set('loop_start', (ls[None, :] + (np.arange(n) * nl)[:, None]).ravel())
        me.polygons.foreach_set('loop_total', np.tile(lt, n)); me.polygons.foreach_set('material_index', np.tile(mi, n))
        me.polygons.foreach_set('use_smooth', np.tile(sm, n))
        me.update(calc_edges=True)
        for m in src.materials: me.materials.append(m)
        ob = bpy.data.objects.new(name + '_real', me); bpy.context.scene.collection.objects.link(ob); out.append(ob)
    return out
