"""Boxes, poles, boards and sheets with worn edges: what the real-looking places are put together from (win.py, place.py)."""
import math, random, bmesh, bpy
import numpy as np; from mathutils import Vector, Matrix; from clay import *
R = random.Random(5); SET = []
def put(bm, mat, col, keep=True, jit=0.1, bev=0.02):
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect="EDGES")
    me = bpy.data.meshes.new("w"); bm.to_mesh(me); bm.free(); c = hexa(col) * (1 + R.uniform(-jit, jit)); a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.tile([*c, 1], len(me.vertices)).astype(F32)); me.materials.append(material(mat)); o = bpy.data.objects.new("w", me); bpy.context.scene.collection.objects.link(o)
    if keep: SET.append(o)
    return o
def box(x, y, z, w, d, h, mat, col, rx=0, ry=0, rz=0, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, z)) @ Matrix([[*map(float, r), 0] for r in rot(rx, ry, rz)] + [[0, 0, 0, 1]]) @ Matrix.Diagonal((w, d, h, 1)), verts=bm.verts); k.setdefault("bev", min(0.02, min(w, d, h) * 0.18)); return put(bm, mat, col, **k)
def pole(a, b, r, mat, col, n=10):
    a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=(b - a).length); bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4(), verts=bm.verts); return put(bm, mat, col, bev=0)
