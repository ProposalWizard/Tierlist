import bpy,sys,time
argv=sys.argv[sys.argv.index("--")+1:]; out=argv[0]; frames=[int(x) for x in argv[1].split(",")]
sc=bpy.context.scene; sc.render.resolution_percentage=int(argv[2]); sc.eevee.taa_render_samples=int(argv[3])
sc.eevee.use_gtao=False; sc.eevee.use_soft_shadows=False
sun=bpy.data.lights["sun"]; sun.shadow_cascade_count=int(argv[4]); sc.eevee.shadow_cascade_size='1024'
for n in ("crowd",)+tuple(o.name for o in bpy.data.objects if o.name.startswith(("stand","roof","band","ad_"))):
    o=bpy.data.objects[n]; o.visible_shadow=False
if argv[5]=="nocrowd": bpy.data.objects["crowd"].hide_render=True
for f in frames:
    t=time.time(); sc.frame_set(f); sc.render.filepath=f"{out}/t{f:05d}_{argv[5]}.jpg"; bpy.ops.render.render(write_still=True); print("FT",argv[5],f,round(time.time()-t,2))
