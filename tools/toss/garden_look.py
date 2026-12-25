"""A quick picture of all the toys in a row, to judge the modelling by eye."""
import math, bpy, numpy as np
from mathutils import Vector
from kit import b3
def look_toys(TOYS, OBJ, FL, SC, WORK):
    mats = {}
    for n, o in OBJ.items():
        kind = n.split("@")[1]
        if kind not in mats:
            m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "tint"; L = nt.links; f = {"ball": "ball", "props": "props", "wood": "wood"}.get(kind); bs.inputs["Roughness"].default_value = .5
            if f:
                im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(f"{WORK}/tex/{f}_d.png"); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; L.new(im.outputs[0], mx.inputs[6]); L.new(at.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], bs.inputs["Base Color"])
                nr = nt.nodes.new("ShaderNodeTexImage"); nr.image = bpy.data.images.load(f"{WORK}/tex/{f}_nr.png"); nr.image.colorspace_settings.name = "Non-Color"; sp = nt.nodes.new("ShaderNodeSeparateColor"); L.new(nr.outputs[0], sp.inputs[0]); L.new(sp.outputs[2], bs.inputs["Roughness"])
            else: L.new(at.outputs[0], bs.inputs["Base Color"])
            mats[kind] = m
        o.data.materials.clear(); o.data.materials.append(mats[kind]); o.hide_render = False
    x = -2.3; spots = {"ball": (-2.0, .11, 1.3), "barrel": (-1.45, 0, .9), "bucket": (-.75, 0, 1.0), "gnome": (-.25, 0, 1.1), "bin": (.35, 0, .2), "tyre": (1.05, .36, .5), "mower": (1.0, 0, 1.35), "trampoline": (-1.1, 0, -1.4), "rope": (1.7, 0, .6), "knot": (1.75, 0, 1.0), "post": (1.75, 0, -.4), "peg": (-1.7, .05, 1.5)}
    for n, o in OBJ.items():
        k = n.split("@")[0]; toy = k.split(".")[0]; p = np.array(spots[toy], float); o.location = b3(p)
        if toy == "tyre": o.rotation_euler = (math.pi / 2, 0, .5)
        if k == "bin.lid": o.location = b3(p + np.array([0, .985 + .02, -.31])); o.rotation_euler = (math.radians(-103), 0, 0)
    FL.hide_render = False; m = bpy.data.materials.new("fl"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.12, .16, .05, 1); FL.data.materials[0] = m
    sl = bpy.data.lights.new("s", "SUN"); sl.energy = 6; sl.angle = .03; sl.color = (1, .72, .45); so = bpy.data.objects.new("s", sl); SC.collection.objects.link(so); so.rotation_euler = (math.radians(58), 0, math.radians(-40)); SC.world.node_tree.nodes["Background"].inputs[0].default_value = (.35, .42, .5, 1)
    cam = bpy.data.cameras.new("c"); cam.lens = 32; co = bpy.data.objects.new("c", cam); SC.collection.objects.link(co); co.location = b3([0, 1.7, 4.6]); co.rotation_mode = "QUATERNION"; co.rotation_quaternion = Vector(b3([0, -1.25, -4.4])).to_track_quat("-Z", "Y"); SC.camera = co; SC.render.resolution_x, SC.render.resolution_y = 1500, 900; SC.cycles.samples = 48; SC.cycles.use_denoising = True; SC.view_settings.view_transform = "AgX"; SC.render.filepath = f"{WORK}/out/look_toys.png"; bpy.ops.render.render(write_still=True)
