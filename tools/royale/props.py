"""The open kit bag of the win screen, its light and shade painted into its points: `python props.py <out folder>` -> win-bag.glb"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy; import clay; from clay import *; from win_light import light
out = sys.argv[1]; reset(); light(); RED, CREAM = "#c42a20", "#efe2c6"; F = Frame((0, 0, 0.44), np.eye(3, dtype=F32))
side = lambda P: F.inv(P)
shell = block(F, 0, 0, 0, 0.78, 0.36, 0.4, 0.2).rough(lambda P: 0.03 * noise(P, 3.2) + 0.014 * noise(P, 9, 2) - 0.05 * np.exp(-((P[..., 2] - 0.42) / 0.14) ** 2) * (1 - np.minimum(1, np.abs(P[..., 0]) / 0.7) ** 2), 0.1)
mouth = egg(F, 0, 0, 0.44, 0.62, 0.27, 0.16); inside = block(F, 0, 0, 0.12, 0.68, 0.27, 0.42, 0.16)
skin(shell.cut(inside, 0.03).cut(mouth, 0.04), "cloth", RED, 0.024, lambda P, c: np.where((np.abs(P[..., 2] - 0.3) < 0.045)[..., None], hexa(CREAM), np.where((P[..., 2] < 0.1)[..., None], hexa("#5b2018"), c)))
skin(ring(F, 0, 0, 0.36, 0.5, 0.032, 1.3, 0.62).rough(lambda P: 0.012 * np.sin(P[..., 0] * 40), 0.02), "leather", "#4a2c18", 0.012)
for x in (-0.42, 0.42): skin(block(F, x, -0.37, -0.02, 0.055, 0.03, 0.36, 0.015), "leather", CREAM, 0.012); skin(ring(F, x, -0.4, 0.2, 0.06, 0.016, rx=math.pi / 2), "brass", "#dba945", 0.008)
skin(tube([F(-0.42, -0.4, 0.26), F(-0.34, -0.62, 0.12), F(0, -0.72, 0.02), F(0.34, -0.62, 0.12), F(0.42, -0.4, 0.26)], 0.04, 0.05), "leather", CREAM, 0.014)
skin(ball(F(0, -0.33, 0.0), 0.13).keep(block(F, 0, -0.4, 0.0, 0.2, 0.05, 0.2, 0.01), 0.01), "leather", CREAM, 0.01)
s = bpy.context.scene; ground(); s.cycles.samples = 10; s.cycles.use_denoising = False; s.render.bake.target = "VERTEX_COLORS"; M = [o for o in DONE if o.type == "MESH"]
for o in M:
    for x in s.objects: x.select_set(x is o)
    bpy.context.view_layer.objects.active = o; a = o.data.color_attributes.new("Lit", "BYTE_COLOR", "POINT"); o.data.attributes.active_color = a; bpy.ops.object.bake(type="COMBINED")
for o in M: o.data.color_attributes.remove(o.data.color_attributes["Col"]); o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new("lit"))
m = bpy.data.materials["lit"]; m.use_nodes = True; n = m.node_tree.nodes.new("ShaderNodeVertexColor"); n.layer_name = "Lit"; m.node_tree.links.new(n.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs[0])
for o in M: o.data.materials[0] = m
for x in s.objects: x.select_set(x in M)
bpy.context.view_layer.objects.active = M[0]; bpy.ops.object.join(); o = bpy.context.object; k = sum(len(p.vertices) - 2 for p in o.data.polygons); d = o.modifiers.new("d", "DECIMATE"); d.ratio = min(1, 11000 / k); bpy.ops.object.modifier_apply(modifier="d"); o.name = "bag"
bpy.ops.export_scene.gltf(filepath=f"{out}/win-bag.glb", use_selection=True, export_normals=False, export_texcoords=False); print("bag", k, os.path.getsize(f"{out}/win-bag.glb") // 1024, "KB")
