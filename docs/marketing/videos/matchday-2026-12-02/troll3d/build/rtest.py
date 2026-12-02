import bpy,sys,json
argv=sys.argv[sys.argv.index("--")+1:]; out=argv[0]; frames=[int(x) for x in argv[1].split(",")]; pct=int(argv[2])
sc=bpy.context.scene; sc.render.resolution_percentage=pct; sc.eevee.taa_render_samples=int(argv[3]) if len(argv)>3 else 4
for f in frames:
    sc.frame_set(f); sc.render.filepath=f"{out}/t{f:05d}.jpg"; bpy.ops.render.render(write_still=True)
