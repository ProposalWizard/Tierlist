"""The ground at night from the high camera: a full stand with glowing boards, and the goal. python pitch.py out.png width samples stand|goal|all
The grass, the mowing and the white lines are NOT here: the game draws those itself, so they stay sharp at any size.
Men are drawn about 1.6 times life size (so a phone can show them), so the crowd, the boards and the goal's height are grown to match."""
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../.."); sys.path[:0] = [HERE, REPO + "/tools/unsaveable/look"]
import numpy as np, bpy
from mathutils import Vector
from kit import *; import view as V
out, WPX, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); part = sys.argv[4] if len(sys.argv) > 4 else "all"
s = reset(WPX, round(WPX * (V.TOP + V.BOTTOM) / V.WIDE), spp, threads=int(os.environ.get("TH", 2)), exposure=.35, transparent=part == "goal"); world((.05, .10, .28), .06); r = np.random.default_rng(7); random.seed(7)
P = lambda x, y, z=0: (x - 34, -y, z)                        # pitch -> Blender
a = math.radians(V.TILT); look = Vector(P(V.MIDX, V.MIDY)); cam = camera(tuple(look + Vector((0, -math.cos(a) * V.FAR, math.sin(a) * V.FAR))), tuple(look), V.WIDE, V.FAR); cam.data.sensor_fit = "HORIZONTAL"; cam.data.clip_end = 600
# four floodlight towers, two of them behind the stand: light from every corner, a pool in front of the goal
for x, y, z, p, sz in ((-26, 78, 44, 30000, 9), (94, 78, 44, 30000, 9)): area(P(x, y, z), P(34, 18, 0), sz, p, (.90, .95, 1.0))
area(P(34, -20, 60), P(34, -24, 0), 40, 9000, (.80, .88, 1.0))
# grass: soft patches only, two greens
g = bpy.data.materials.new("pitch"); g.use_nodes = True; N, L = g.node_tree.nodes, g.node_tree.links; b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = .62; b.inputs["Specular IOR Level"].default_value = .25; pass
geo = N.new("ShaderNodeNewGeometry"); n1 = N.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = .11; n1.inputs["Detail"].default_value = 4; L.new(geo.outputs["Position"], n1.inputs["Vector"]); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; L.new(n1.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], mx.inputs[0])
mx.inputs[6].default_value = (.026, .120, .018, 1); mx.inputs[7].default_value = (.040, .155, .024, 1); L.new(mx.outputs[2], b.inputs["Base Color"])
obj("pitch", mesh("pitch", [P(-60, -7.5), P(128, -7.5), P(128, 130), P(-60, 130)], [(3, 2, 1, 0)]), g)
if part != "goal":
    dark = mat("dark", (.020, .026, .040), .8, .2); track = mat("track", (.030, .036, .050), .7, .3); obj("track", mesh("track", [P(-60, -7.5, .01), P(128, -7.5, .01), P(128, -11.6, .01), P(-60, -11.6, .01)], [(0, 1, 2, 3)]), track)
    # the boards: our own words in light, one long strip with a whole KNOWITBALL behind the goal
    from PIL import Image, ImageDraw, ImageFont
    F = os.environ["FONT"]; UN, bw, bh = 40, 120, 1.9; im = Image.new("RGB", (bw * UN, int(bh * UN))); d = ImageDraw.Draw(im); f = ImageFont.truetype(F, 74); kinds = [("KNOWITBALL", (9, 40, 190), (255, 255, 255)), ("READ THE GAME", (176, 235, 36), (6, 18, 10)), ("UNSAVEABLE", (4, 20, 96), (150, 200, 255)), ("READ THE GAME", (232, 240, 255), (10, 30, 120))]
    wid = [int(d.textlength(t, font=f)) + 170 for t, _, _ in kinds]; x, k = im.width // 2 - wid[0] // 2, 0
    while x > 0: k = (k - 1) % 4; x -= wid[k]
    while x < im.width: t, bg_, fg = kinds[k]; d.rectangle([x, 0, x + wid[k], im.height], fill=bg_); d.text((x + 85, -6), t, font=f, fill=fg); x += wid[k]; k = (k + 1) % 4
    picture("led", (np.asarray(im, np.float32) / 255) ** 2.2, bw, bh, P(34, -7.2, bh / 2 + .1), power=1.05)
    obj("back", mesh("back", [P(-60, -7.35, 0), P(128, -7.35, 0), P(128, -7.35, bh + .2), P(-60, -7.35, bh + .2)], [(0, 1, 2, 3)]), dark)
    # the stand: concrete steps, and a full house (shoulders and heads) in it
    ROWS, Y0, DY, DZ, Z0 = 42, -11.5, 1.15, .66, 2.6; vs, fs = [], []
    for i in range(ROWS + 1):
        y, z = Y0 - i * DY, Z0 + i * DZ + (2.4 if i > 18 else 0); k = len(vs); vs += [P(-60, y, z - DZ), P(128, y, z - DZ), P(128, y, z), P(-60, y, z), P(128, y - DY, z), P(-60, y - DY, z)]; fs += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4, k + 5)]
    obj("stand", mesh("stand", vs, fs, False), mat("step", (.030, .040, .065), .85, .2)); obj("front", mesh("front", [P(-60, Y0, 0), P(128, Y0, 0), P(128, Y0, Z0), P(-60, Y0, Z0)], [(0, 1, 2, 3)]), mat("front", (.02, .05, .16), .5, .4))
    def man(name, m, up):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=1); t = bpy.context.object; t.scale = (.21, .15, .33); t.location = (0, 0, .55); bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=.115); h = bpy.context.object; h.location = (0, -.03, 1.0); parts = [t, h]
        t.data.materials.append(m); h.data.materials.append(SK[r.integers(len(SK))])
        if up:
            for sx in (-1, 1): bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=.045, depth=.55); q = bpy.context.object; q.location = (sx * .23, -.05, 1.05); q.rotation_euler = (.25, sx * .25, 0); q.data.materials.append(m); parts.append(q)
        for q in parts: q.select_set(True)
        bpy.context.view_layer.objects.active = t; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me = t.data; bpy.data.objects.remove(t); return me
    SK = [mat(f"sk{i}", c, .6, .3) for i, c in enumerate(((.42, .24, .15), (.55, .35, .24), (.20, .10, .06), (.32, .18, .11)))]
    wear = [((.62, .64, .68), 5), ((.02, .03, .05), 7), ((.03, .08, .32), 5), ((.10, .11, .13), 6), ((.30, .02, .03), 2), ((.05, .20, .09), 2), ((.36, .30, .20), 2), ((.45, .33, .05), 1)]; crowd = [man(f"m{i}{u}", mat(f"w{i}{u}", c, .8, .2), u) for i, (c, _) in enumerate(wear) for u in (0, 1)]; pw = np.repeat([w for _, w in wear], 2).astype(float); pw[1::2] *= .22; pw /= pw.sum(); col = bpy.context.scene.collection
    for i in range(ROWS):
        if i in (17, 18): continue
        y, z = Y0 - i * DY - .62, Z0 + i * DZ + (2.4 if i > 18 else 0)
        for x in np.arange(-26, 94, .80):
            if r.random() < .05 or abs((x + 4) % 19.2 - .6) < .7: continue
            o = bpy.data.objects.new("p", crowd[r.choice(len(crowd), p=pw)]); o.location = P(x + r.uniform(-.1, .1), y + r.uniform(-.08, .08), z); o.rotation_euler = (0, 0, r.uniform(-.3, .3)); q = r.uniform(1.42, 1.66); o.scale = (q, q, q); col.objects.link(o)
    ph = mat("phone", (1, 1, 1), 1, 0, emit=(.85, .93, 1), power=26)
    vp, fp = [], []
    for _ in range(150):
        i = r.integers(2, ROWS - 1); c0 = np.array(P(r.uniform(-24, 92), Y0 - i * DY - .15, Z0 + i * DZ + (2.4 if i > 18 else 0) + 1.5)); k = len(vp); h = .07
        vp += [tuple(c0 + (dx * h, 0, dz * h * 1.6)) for dx, dz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; fp.append((k, k + 1, k + 2, k + 3))
    obj("phones", mesh("phones", vp, fp, False), ph)
    for x, w, c, t in ((3, 9, (.02, .10, .55), None), (47, 12, (.62, .64, .68), None), (66, 8, (.02, .10, .55), None)):   # flags over the front wall
        obj("cloth", mesh("cloth", [P(x, Y0 + .06, .25), P(x + w, Y0 + .06, .25), P(x + w, Y0 + .06, 1.55), P(x, Y0 + .06, 1.55)], [(0, 1, 2, 3)]), mat("cl" + str(x), c, .8, .2))
# the goal
if part != "grass":
    white = mat("post", (.88, .89, .90), .28, .5, coat=.5, emit=(1, 1, 1), power=.12); R = .085; x0, x1, HH, D1, D2 = 30.34 - R, 37.66 + R, 2.44 * 1.32 + R, 1.2, 2.5
    tube("frame", [P(x0, 0, 0), P(x0, 0, HH), P(x1, 0, HH), P(x1, 0, 0)], R, white, res=6); thin = mat("stay", (.75, .77, .8), .4, .5)
    for x in (x0, x1): tube("stay", [P(x, 0, HH), P(x, -D1, HH - .02), P(x, -D2, .03), P(x, 0, .03)], .022, thin, res=3)
    tube("rail", [P(x0, -D2, .03), P(x1, -D2, .03)], .03, thin, res=3); tube("rail2", [P(x0, -D1, HH - .02), P(x1, -D1, HH - .02)], .02, thin, res=3)
    cord = mat("cord", (.9, .92, .95), .5, .4, emit=(1, 1, 1), power=.10); lines = []; back = lambda t: ((-D1 * t / .35, HH - .02) if t < .35 else (-D1 - (D2 - D1) * (t - .35) / .65 - .10 * math.sin(math.pi * (t - .35) / .65), (HH - .02) * (1 - (t - .35) / .65)))
    for x in np.arange(x0, x1 + .01, .244): lines.append([P(x, *back(t)) for t in np.linspace(0, 1, 22)])
    for t in np.linspace(0, 1, 17): y, z = back(t); lines.append([P(x, y, max(z, .03)) for x in np.linspace(x0, x1, 20)])
    for x in (x0, x1):
        for z in np.arange(0, HH, .244): e = D1 + (D2 - D1) * (1 - z / HH); lines.append([P(x, -q, z) for q in np.linspace(0, e, 6)])
        for y in np.arange(.244, D2, .244): lines.append([P(x, -y, 0), P(x, -y, HH if y < D1 else HH * (1 - (y - D1) / (D2 - D1)))])
    tube("net", lines, .0085, cord, res=0)
PX = s.render.resolution_x, s.render.resolution_y; s.render.use_border = part != "all"; s.render.use_crop_to_border = True
if part == "goal":
    bpy.data.objects["pitch"].hide_render = True; u0, v0, _ = V.project(29.4, 0, 3.7); u1, v1, _ = V.project(38.6, .5, 0); area(P(34, 40, 40), P(34, 0, 1), 16, 26000, (.95, .98, 1))
elif part == "stand": u0, v0, u1, v1 = 0, 0, 1, V.project(34, -7.45)[1]
if part != "all": s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = u0, u1, 1 - v1, 1 - v0; import json; json.dump([u0, v0, u1, v1], open(out[:-4] + ".json", "w"))
print("objects", len(bpy.data.objects), flush=True); render(out)
