# Render chosen frames: blender -b <blend> -P preview.py -- <out_dir> f1 f2 ...
import bpy, sys, os
a = sys.argv[sys.argv.index("--") + 1:]; out = a[0]; os.makedirs(out, exist_ok=True)
sc = bpy.context.scene; sc.eevee.taa_render_samples = 2
for f in map(int, a[1:]):
    sc.frame_set(f); sc.render.filepath = f"{out}/p{f:05d}.jpg"; bpy.ops.render.render(write_still=True)
