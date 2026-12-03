# Render a list of frames (skips ones already on disk). args: out_dir start end step offset
import bpy,sys,os
a=sys.argv[sys.argv.index("--")+1:]; out=a[0]; s,e,step,off=map(int,a[1:5])
sc=bpy.context.scene; sun=bpy.data.lights["sun"]; sun.shadow_cascade_count=2; sc.eevee.shadow_cascade_size='1024'
for o in bpy.data.objects:
    if o.name.startswith(("crowd","stand","roof","band","ad_")): o.visible_shadow=False
fr=[f for f in range(s,e) if f%step==off]
for f in fr:
    p=f"{out}/f{f:05d}.jpg"
    if os.path.exists(p): continue
    sc.frame_set(f); sc.render.filepath=p; bpy.ops.render.render(write_still=True)
