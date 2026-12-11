"""T7: Dele v Bellingham side by side, two REAL photo cut-outs standing in a 3D night stadium.
Harry (thumb lab, R8 option B): "using blender to create real depth between them and the stadium, more realistic".
Three steps, one file:
  python3 vs_scene.py prep              grade + rim-light the two cut-outs (PIL), write them to WORK
  blender -b -P vs_scene.py -- [w h s]  the v49/v50 night stadium (copied from scene.py), two alpha image
                                        planes, a 50 mm f/1.4 camera so the stands blur behind them
  python3 vs_scene.py finish            "AT 20" pill + the yellow "?", saves T7_blender_vs.jpg + a 320x180 check
The photos are never 3D people: each is an unlit image plane, so it keeps its real photo look."""
import sys, os, math
REC = "/home/user/Tierlist/.recordings/v50-dele"
SRC = REC + "/src"; WORK = REC + "/thumb3d/vs"; OUTD = REC + "/final_thumbs"
FONT = "/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf"
DELE = dict(src="dele_jump.png", up=2.5, warm=(0.92, 0.96, 1.06), dark=0.86, rim_side=-1)   # fist up, Spurs kit
BELL = dict(src="bell_cele_cut.png", up=1.0, warm=(0.94, 0.97, 1.05), dark=0.84, rim_side=1)  # arms wide, Real kit
try:
    import bpy
except ImportError:
    bpy = None


def prep():
    """Night grade + a cool floodlight rim on the outer top edge of each cut-out."""
    import numpy as np
    from PIL import Image, ImageFilter
    os.makedirs(WORK, exist_ok=True)
    for name, d in (("dele", DELE), ("bell", BELL)):
        im = Image.open(f"{SRC}/{d['src']}").convert("RGBA")
        if d["up"] != 1.0:
            im = im.resize((round(im.width * d["up"]), round(im.height * d["up"])), Image.LANCZOS)
            rgb = im.convert("RGB").filter(ImageFilter.UnsharpMask(2.2, 90, 2)); rgb.putalpha(im.getchannel("A")); im = rgb
        a = np.asarray(im).astype(np.float32) / 255.0
        rgb, al = a[..., :3], a[..., 3]
        rgb = np.clip(rgb * np.array(d["warm"]) * d["dark"], 0, 1)
        # rim: the alpha's edge band, kept on the side the floodlight bank is (outer side + top)
        A = Image.fromarray((al * 255).astype(np.uint8))
        r = max(2, round(im.height / 260))
        er = np.asarray(A.filter(ImageFilter.MinFilter(2 * r + 1))).astype(np.float32) / 255
        band = np.clip(al - er, 0, 1)
        band = np.asarray(Image.fromarray((band * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r * 0.8))).astype(np.float32) / 255 * al
        H, W = al.shape
        xs = np.linspace(-1, 1, W)[None, :] * d["rim_side"]; ys = np.linspace(1, -1, H)[:, None]
        side = np.clip(0.35 + 0.65 * xs + 0.5 * ys, 0, 1)
        rgb = np.clip(rgb + (band * side * 0.85)[..., None] * np.array([0.82, 0.9, 1.0]), 0, 1)
        out = np.dstack([rgb, al])
        Image.fromarray((out * 255).astype(np.uint8)).save(f"{WORK}/{name}.png")
        print("PREP", name, im.size)


def finish():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    im = Image.open(f"{WORK}/render.png").convert("RGB")
    W, H = im.size; dr = ImageDraw.Draw(im)
    # "AT 20": small green pill, top centre
    f = ImageFont.truetype(FONT, 46); t = "AT 20"
    bb = dr.textbbox((0, 0), t, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    px, py = 26, 12; x0 = (W - tw) // 2 - px; y0 = 22
    dr.rounded_rectangle((x0, y0, x0 + tw + 2 * px, y0 + th + 2 * py), radius=(th + 2 * py) // 2, fill=(22, 190, 90), outline=(0, 0, 0), width=4)
    dr.text((x0 + px - bb[0], y0 + py - bb[1]), t, font=f, fill=(255, 255, 255))
    # the big yellow "?", outlined, with a soft drop shadow, between them
    q = Image.new("RGBA", im.size, (0, 0, 0, 0)); dq = ImageDraw.Draw(q)
    fq = ImageFont.truetype(FONT, 330); cx, cy = QX, QY
    bb = dq.textbbox((0, 0), "?", font=fq); qx = cx - (bb[0] + bb[2]) // 2; qy = cy - (bb[1] + bb[3]) // 2
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).text((qx + 8, qy + 12), "?", font=fq, fill=(0, 0, 0, 200), stroke_width=14, stroke_fill=(0, 0, 0, 200))
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    dq.text((qx, qy), "?", font=fq, fill=(255, 214, 0), stroke_width=14, stroke_fill=(0, 0, 0))
    im = Image.alpha_composite(Image.alpha_composite(im.convert("RGBA"), sh), q).convert("RGB")
    os.makedirs(OUTD, exist_ok=True)
    im.save(f"{OUTD}/T7_blender_vs.jpg", quality=92)
    im.resize((320, 180), Image.LANCZOS).save(f"{OUTD}/T7_blender_vs_320.jpg", quality=92)
    print("SAVED", f"{OUTD}/T7_blender_vs.jpg")


QX, QY = 650, 440   # where the "?" sits (the gap between them)
if bpy is None:
    {"prep": prep, "finish": finish}[sys.argv[1]](); sys.exit(0)

# ───────────────────────── Blender part ─────────────────────────
import numpy as np, random
from mathutils import Vector
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RW, RH, SAMPLES = (int(argv[0]), int(argv[1]), int(argv[2])) if len(argv) >= 3 else (1280, 720, 64)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.threads_mode = "FIXED"; sc.render.threads = 4
random.seed(7)
EXPOSURE = -1.6; PHOTO_GAIN = 2 ** 1.6   # night stadium darker, photos lifted back so they read as shot
def lin(c):
    c = [x / 255.0 if max(c) > 1.0 else x for x in c]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)


def mat(name, color, rough=0.5, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color; b.inputs["Roughness"].default_value = rough
    for k, v in kw.items(): b.inputs[k].default_value = v
    return m, b


def setmat(obj, m):
    obj.data.materials.clear(); obj.data.materials.append(m)


def emit_mat(name, col, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == "BSDF_PRINCIPLED": nt.nodes.remove(n)
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = col; em.inputs[1].default_value = strength
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0]); return m
# the v50 shot B stadium settings, banks lowered so they sit in the top corners of this camera
ST = {"flood": 70000, "crowd_glow": 0.05, "crowd_val": 0.16, "lamp_power": 40, "lamp_size": 1.0, "centre": [0, -5],
      "ry": 0.72, "rx": 1.3, "crowd_scale": 1.8, "crowd_sat": 0.3,
      "banks": [[-19, 44, 11.5, 6, 3, 0.9, 60], [19, 46, 11.5, 6, 3, 0.9, 60], [-40, 38, 10, 5, 3, 0.9, 50], [36, 40, 10, 6, 3, 0.9, 50]]}
pitch_y0 = ST.get("pitch_y", 40)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, pitch_y0, 0)); pitch = bpy.context.object; pitch.scale = (130, 150, 1)
pm = bpy.data.materials.new("Pitch"); pm.use_nodes = True; nt = pm.node_tree; N = nt.nodes; Lk = nt.links.new
b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.85
tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Object"], sp.inputs[0])
mm_ = N.new("ShaderNodeMath"); mm_.operation = "MULTIPLY"; mm_.inputs[1].default_value = 150 / 10.0; Lk(sp.outputs[1], mm_.inputs[0])
fr_ = N.new("ShaderNodeMath"); fr_.operation = "PINGPONG"; fr_.inputs[1].default_value = 1.0; Lk(mm_.outputs[0], fr_.inputs[0])
gt = N.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 0.5; Lk(fr_.outputs[0], gt.inputs[0])
mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; Lk(gt.outputs[0], mx.inputs[0])
mx.inputs[6].default_value = lin((36, 88, 38)); mx.inputs[7].default_value = lin((50, 108, 48))
gn = N.new("ShaderNodeTexNoise"); gn.inputs["Scale"].default_value = 400
mx2 = N.new("ShaderNodeMix"); mx2.data_type = "RGBA"; mx2.blend_type = "MULTIPLY"; mx2.inputs[0].default_value = 0.25
Lk(mx.outputs[2], mx2.inputs[6]); Lk(gn.outputs["Color"], mx2.inputs[7]); Lk(mx2.outputs[2], b.inputs["Base Color"])
setmat(pitch, pm)
PC = np.array(ST.get("centre", [0.0, 46.0]))
ORI = math.radians(ST.get("orient", 0))
RX, RY = ST.get("rx", 1.25), ST.get("ry", 1.0)   # turn the whole stadium about its centre


def rot2(x, y):
    dx, dy = x - PC[0], y - PC[1]
    return PC[0] + dx * math.cos(ORI) - dy * math.sin(ORI), PC[1] + dx * math.sin(ORI) + dy * math.cos(ORI)


def ring(r0, r1, z0, z1, n=200):
    vs = []; fs = []
    for i in range(n + 1):
        a = 2 * math.pi * i / n
        for r, z in ((r0, z0), (r1, z1)):
            vs.append((*rot2(PC[0] + r * math.cos(a) * RX, PC[1] + r * math.sin(a) * RY), z))
    for i in range(n):
        a, b_, c, d = 2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2; fs.append((a, d, c, b_))
    me = bpy.data.meshes.new("ring"); me.from_pydata(vs, [], fs); o = bpy.data.objects.new("Stand", me); sc.collection.objects.link(o); return o


lower = ring(60, 78, 1.0, 13.0); upper = ring(80, 100, 15.0, 35.0)
crowd = bpy.data.materials.new("Crowd"); crowd.use_nodes = True; nt = crowd.node_tree; N = nt.nodes; Lk = nt.links.new
b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.9
tc = N.new("ShaderNodeTexCoord")
vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = ST.get("crowd_scale", 3.2); Lk(tc.outputs["Object"], vo.inputs[0])
hsv = N.new("ShaderNodeHueSaturation"); hsv.inputs["Saturation"].default_value = ST.get("crowd_sat", 0.3); hsv.inputs["Value"].default_value = ST.get("crowd_val", 0.4)
Lk(vo.outputs["Color"], hsv.inputs["Color"])
# a few seats lit up (phones, flashes): the small bright specks that turn to bokeh
vo2 = N.new("ShaderNodeTexVoronoi"); vo2.inputs["Scale"].default_value = ST.get("spark_scale", 2.0); Lk(tc.outputs["Object"], vo2.inputs[0])
sp2 = N.new("ShaderNodeMath"); sp2.operation = "LESS_THAN"; sp2.inputs[1].default_value = ST.get("spark_size", 0.12); Lk(vo2.outputs["Distance"], sp2.inputs[0])
sp3 = N.new("ShaderNodeMath"); sp3.operation = "GREATER_THAN"; sp3.inputs[1].default_value = ST.get("spark_cut", 0.8); Lk(vo2.outputs["Color"], sp3.inputs[0])
spk = N.new("ShaderNodeMath"); spk.operation = "MULTIPLY"; Lk(sp2.outputs[0], spk.inputs[0]); Lk(sp3.outputs[0], spk.inputs[1])
emi = N.new("ShaderNodeMath"); emi.operation = "MULTIPLY_ADD"; emi.inputs[1].default_value = ST.get("spark_glow", 25.0); emi.inputs[2].default_value = ST.get("crowd_glow", 0.12)
Lk(spk.outputs[0], emi.inputs[0])
ecol = N.new("ShaderNodeMix"); ecol.data_type = "RGBA"; Lk(spk.outputs[0], ecol.inputs[0]); Lk(hsv.outputs[0], ecol.inputs[6]); ecol.inputs[7].default_value = (1.0, 0.93, 0.8, 1)
Lk(hsv.outputs[0], b.inputs["Base Color"]); Lk(ecol.outputs[2], b.inputs["Emission Color"]); Lk(emi.outputs[0], b.inputs["Emission Strength"])
for o in (lower, upper): setmat(o, crowd)
roof = ring(76, 104, 38.0, 40.0); setmat(roof, mat("Roof", lin((14, 15, 18)), 0.8)[0])
adv = ring(59.5, 59.6, 0.0, 1.0); setmat(adv, emit_mat("Boards", lin((40, 70, 160)), 1.5))   # the lit advert boards
for i in range(ST.get("lamps", 140)):
    a = 2 * math.pi * i / ST.get("lamps", 140)
    x, y = rot2(PC[0] + 77 * math.cos(a) * RX, PC[1] + 77 * math.sin(a) * RY)
    side_w = np.interp(math.degrees(a) % 360, ST.get("lamp_a", [0, 360]), ST.get("lamp_w", [1, 1]))
    if side_w <= 0.01: continue
    bpy.ops.mesh.primitive_plane_add(size=ST.get("lamp_size", 1.2), location=(x, y, 37.2)); lp = bpy.context.object
    lp.rotation_euler = (math.radians(70), 0, a + ORI + math.pi / 2)
    setmat(lp, emit_mat("Lamp", (1.0, 0.97, 0.92, 1), ST.get("lamp_power", 40) * side_w))
for i, a in enumerate((0.35, 1.2, 1.95, 2.8, 3.6, 4.4, 5.3, 6.0)):
    x, y = rot2(PC[0] + 74 * math.cos(a) * RX, PC[1] + 74 * math.sin(a) * RY)
    ld = bpy.data.lights.new(f"flood{i}", "SPOT"); ld.energy = ST.get("flood", 2e5); ld.spot_size = math.radians(70); ld.color = (0.95, 0.97, 1.0)
    ld.shadow_soft_size = 2.0
    lo = bpy.data.objects.new(f"flood{i}", ld); sc.collection.objects.link(lo); lo.location = (x, y, 37)
    lo.rotation_euler = (Vector((PC[0], PC[1], 0)) - lo.location).to_track_quat("-Z", "Y").to_euler()

# floodlight banks: grids of bright lamps on a dark frame, placed to sit in the top corners
for bi, bk in enumerate(ST.get("banks", [])):
    cx, cy, cz, nx, ny, gap, pw = bk
    look = Vector((0, -3, 1.5)) - Vector((cx, cy, cz)); look.z = 0
    q = look.to_track_quat("-Z", "Y") if False else None
    for ix in range(nx):
        for iy in range(ny):
            u = (ix - (nx - 1) / 2) * gap; w_ = (iy - (ny - 1) / 2) * gap
            side = Vector((-look.y, look.x, 0)).normalized()
            p = Vector((cx, cy, cz)) + side * u + Vector((0, 0, w_))
            bpy.ops.mesh.primitive_circle_add(vertices=16, radius=gap * 0.36, fill_type="NGON", location=p); lp = bpy.context.object
            lp.rotation_euler = (look.normalized()).to_track_quat("Z", "Y").to_euler()
            setmat(lp, emit_mat("Bank", (1.0, 0.96, 0.9, 1), pw * (0.7 + 0.3 * random.random())))
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy + 0.3, cz)); fr = bpy.context.object
    fr.scale = (nx * gap + 0.6, 1, ny * gap + 0.6); fr.rotation_euler = (math.pi / 2, 0, math.atan2(look.y, look.x) + math.pi / 2)
    setmat(fr, mat("BankFrame", lin((12, 12, 14)), 0.8)[0])

# sky
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; Lk = nt.links.new
bg = N["Background"]
tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); Lk(tc.outputs["Generated"], sp.inputs[0])
cr = N.new("ShaderNodeValToRGB"); Lk(sp.outputs[2], cr.inputs[0])
cr.color_ramp.elements[0].position = 0.5; cr.color_ramp.elements[0].color = lin(ST.get("sky_low", (30, 36, 52)))
cr.color_ramp.elements[1].position = 0.75; cr.color_ramp.elements[1].color = lin(ST.get("sky_high", (5, 7, 14)))
Lk(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = ST.get("sky_power", 1.0)


# ───────────────────────── the two photo planes ─────────────────────────
def photo_plane(name, path, px_per_m, anchor_px, anchor_xyz, ydepth):
    """An unlit, alpha-cut image plane facing the camera. anchor_px (u, v from the top-left) lands on anchor_xyz."""
    img = bpy.data.images.load(path); w, h = img.size
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.name = name
    o.scale = (w / px_per_m, h / px_per_m, 1); o.rotation_euler = (math.pi / 2, 0, 0)
    u, v = anchor_px
    o.location = (anchor_xyz[0] + (w / 2 - u) / px_per_m, ydepth, anchor_xyz[2] - (h / 2 - v) / px_per_m)
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links.new
    for n in list(N):
        if n.type == "BSDF_PRINCIPLED": N.remove(n)
    tx = N.new("ShaderNodeTexImage"); tx.image = img; tx.interpolation = "Cubic"; tx.extension = "CLIP"
    em = N.new("ShaderNodeEmission"); Lk(tx.outputs["Color"], em.inputs[0]); em.inputs[1].default_value = PHOTO_GAIN
    tr = N.new("ShaderNodeBsdfTransparent"); mix = N.new("ShaderNodeMixShader")
    Lk(tx.outputs["Alpha"], mix.inputs[0]); Lk(tr.outputs[0], mix.inputs[1]); Lk(em.outputs[0], mix.inputs[2])
    Lk(mix.outputs[0], N["Material Output"].inputs[0])
    m.blend_method = "HASHED"; m.shadow_method = "HASHED"
    o.data.materials.append(m); return o


# Dele: whole jump figure is 396 px for ~2.2 m (fist to boots) -> 180 px/m at source, x2.5 after prep
DPM = 180 * DELE["up"]
dele = photo_plane("Dele", f"{WORK}/dele.png", DPM, (240 * DELE["up"], 135 * DELE["up"]), (-0.78, 0, 2.46), 0.0)
# Bellingham: waist-up cut; his waist sits on the bottom edge of the frame
bell = photo_plane("Bell", f"{WORK}/bell.png", 475, (570, 0), (0.62, 0, 2.43), -0.1)   # scaled to frame waist-up, heads level

# soft contact shadows: a dark blurred blob on the grass under each (feet are below frame, kept for honesty of light)
# a low key light from the camera side so the shadows of the planes fall back onto the grass
sun = bpy.data.lights.new("moon", "SUN"); sun.energy = 0.6; sun.angle = math.radians(8)
so = bpy.data.objects.new("moon", sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(55), 0, math.radians(15))

# ───────────────────────── render ─────────────────────────
sc.render.engine = "BLENDER_EEVEE"; ee = sc.eevee
ee.taa_render_samples = SAMPLES; ee.use_gtao = True; ee.use_soft_shadows = True
ee.use_bloom = True; ee.bloom_threshold = 1.0; ee.bloom_intensity = 0.06; ee.bloom_radius = 7.0
ee.bokeh_max_size = 300; ee.bokeh_threshold = 0.8
sc.view_settings.view_transform = "Standard"; sc.view_settings.exposure = EXPOSURE
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
c = cam.data; c.sensor_width = 36; c.lens = 50
loc = Vector((0, -3.3, 1.8)); tgt = Vector((0, 0, 1.9))
cam.location = loc; cam.rotation_euler = (tgt - loc).to_track_quat("-Z", "Y").to_euler()
c.dof.use_dof = True; c.dof.aperture_fstop = 1.4; c.dof.focus_distance = 3.4
sc.render.resolution_x, sc.render.resolution_y = RW, RH; sc.render.resolution_percentage = 100
sc.render.film_transparent = False
sc.render.filepath = f"{WORK}/render.png"; sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True); print("RENDERED", RW, RH, SAMPLES)
