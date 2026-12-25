"""The home picture: the ball on wet grass, a floodlit goal at the far end. python hero.py out.png scale spp"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kit import *; from stands import stands
from mathutils import Vector
out, scale, spp = sys.argv[1], float(sys.argv[2]), int(sys.argv[3])
PW, PH = 860, 1900; Z = 1.25; WA = 0.632                    # 430 x 950 points; the ball is 150 points wide
s = reset(int(PW * scale), int(PH * scale), spp, threads=int(os.environ.get("TH", 2)), exposure=.5)
cz = .30; horizon = .545                                    # the horizon sits this far up from the bottom
camera((0, -Z, cz), (0, 0, cz), WA, Z, shift=(0, (0.5 - horizon) * PH / PW), dof=Z - .06, f=11.0)
world((.08, .16, .42), .09)
W, H, G, R = 7.32, 2.44, 19.5, .075
for x in (-1, 1): area((x * 7.5, 27, 13), (0, 0, 0), 1.6, 15000, (.90, .95, 1))                # the floodlights that light it
area((-2.2, -2.6, 2.6), (0, 0, .1), 1.3, 60, (.86, .93, 1)); area((2.8, -1.2, 1.8), (0, 0, .1), 1.0, 26, (.65, .8, 1))
area((-6, 8, 9), (0, G, 1), 2, 2600, (.93, .97, 1)); area((6, 8, 9), (0, G, 1), 2, 2600, (.93, .97, 1))
white = mat("post", (.86, .87, .88), .28, .5, coat=.5)
tube("frame", [(-W / 2 - R, G, 0), (-W / 2 - R, G, H + R), (W / 2 + R, G, H + R), (W / 2 + R, G, 0)], R, white, res=8)
cord = mat("cord", (.9, .92, .95), .5, .4); p = .16; nx, nz = int(W / p), int(H / p)
tube("net", [[(x, G + 1.5, z) for z in np.linspace(0, H, 12)] for x in np.linspace(-W / 2, W / 2, nx)] + [[(x, G + 1.5, z) for x in np.linspace(-W / 2, W / 2, 30)] for z in np.linspace(0, H, nz)] + [[(x, y, H) for y in np.linspace(G, G + 1.5, 4)] for x in np.linspace(-W / 2, W / 2, nx)], .0045, cord, res=1)
pal = ((.022, .088, .012), (.052, .158, .022))
def paint(N, K, x, y): return both(N, K, band(N, K, y, G - .06, G + .06), band(N, K, y, G - 5.56, G - 5.44), "ADD")
grass(-1.05, 1.05, -1.02, 2.4, step=.1, blades=int(os.environ.get("BL", 260)), high=.030, stripe=None, green=pal, rough=.17, seed=5)
grass(-5.2, 5.2, 2.4, 23, step=.4, blades=300, high=.05, stripe=2.4, paint=paint, green=pal, rough=.24, seed=9)
BW = 30; img = stands(mood="night"); BH = BW * img.shape[0] / img.shape[1]; picture("stands", img, BW, BH, (0, 30, BH / 2 - .2), power=.8)
far = mesh("far", [(-30, 22.5, .012), (30, 22.5, .012), (30, 31, .012), (-30, 31, .012)], [(0, 1, 2, 3)]); obj("far", far, mat("far", (.02, .07, .012), .6, .3))
lamp = mat("lamp", (1, 1, 1), .5, .5, emit=(.93, .97, 1), power=60)
for sx in (-1, 1):
    for i in range(4):
        for j in range(3):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.15, segments=16, ring_count=8, location=(sx * (4.15 + i * .5), 29, 12.3 + j * .5)); o = bpy.context.object; o.data.materials.append(lamp); o.visible_diffuse = o.visible_glossy = False
b = ball((0, 0, .118), .11, rot=(1.05, .32, .55))
bead = mat('bead', (.80, .83, .88), .03, .8, coat=1)
drop = mat("drop", (1, 1, 1), .02, .5); n = drop.node_tree.nodes["Principled BSDF"]; n.inputs["Transmission Weight"].default_value = 1; n.inputs["IOR"].default_value = 1.33
rnd = np.random.default_rng(4); me = None
def sph(loc, r):
    global me
    if me is None: bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=14, ring_count=9); o = bpy.context.object; o.data.materials.append(drop); [setattr(f, "use_smooth", True) for f in o.data.polygons]; me = o.data
    else: o = bpy.data.objects.new("d", me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.scale = (r, r, r * .9)
for _ in range(520): sph((rnd.uniform(-.36, .36), rnd.uniform(-.62, .34), rnd.uniform(.018, .034)), rnd.uniform(.0007, .0019))
for _ in range(150):                                         # beads of rain on the ball
    a, t = rnd.uniform(0, 6.283), rnd.uniform(-.2, 1.35); d = Vector((math.cos(t) * math.cos(a), math.cos(t) * math.sin(a), math.sin(t)))
    if d.y < .3:
        sph(tuple(Vector((0, 0, .118)) + d * .1100), rnd.uniform(.0006, .0017)); o = bpy.context.scene.collection.objects[-1]; o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = bead
from PIL import Image
k = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "k2/k_rd.png")).convert("RGBA"), np.float32) / 255; S = 2.9
im = bpy.data.images.new("gk", k.shape[1], k.shape[0], alpha=True, float_buffer=True); im.colorspace_settings.name = "Linear Rec.709"; q = k.copy(); q[..., :3] = np.where(q[..., :3] > .04045, ((q[..., :3] + .055) / 1.055) ** 2.4, q[..., :3] / 12.92); im.pixels.foreach_set(q[::-1].ravel()); im.update(); im.pack()
rows = np.where(k[..., 3].max(1) > .5)[0]; foot = S * (1 - rows[-1] / k.shape[0])          # his feet stand on the line
m = bpy.data.materials.new("gk"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(N["Principled BSDF"]); t = N.new("ShaderNodeTexImage"); t.image = im; e = N.new("ShaderNodeEmission"); e.inputs[1].default_value = 1.05; tr = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader")
L.new(t.outputs[0], e.inputs[0]); L.new(t.outputs[1], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0])
me = mesh("gk", [(-S / 2, 0, -foot), (S / 2, 0, -foot), (S / 2, 0, S - foot), (-S / 2, 0, S - foot)], [(0, 1, 2, 3)], False); uv = me.uv_layers.new(); uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1]); obj("gk", me, m, (0, G - .5, .03))
render(out)
