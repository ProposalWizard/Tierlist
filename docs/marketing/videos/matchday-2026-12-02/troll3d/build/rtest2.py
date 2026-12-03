import bpy,sys,time
argv=sys.argv[sys.argv.index("--")+1:]; out=argv[0]; frames=[int(x) for x in argv[1].split(",")]
sc=bpy.context.scene; sc.render.resolution_percentage=int(argv[2]); sc.eevee.taa_render_samples=int(argv[3])
sc.eevee.use_gtao=argv[4]=="1"; sc.eevee.use_soft_shadows=argv[5]=="1"
for f in frames:
    t=time.time(); sc.frame_set(f); sc.render.filepath=f"{out}/t{f:05d}.jpg"; bpy.ops.render.render(write_still=True); print("FT",f,round(time.time()-t,2))
