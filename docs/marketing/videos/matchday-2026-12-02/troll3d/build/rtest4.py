import bpy,sys,time
argv=sys.argv[sys.argv.index("--")+1:]; out=argv[0]; frames=[int(x) for x in argv[1].split(",")]
sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sc.render.resolution_percentage=int(argv[2])
sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='TEXTURE'; sh.show_shadows=True; sh.shadow_intensity=0.35
sh.show_cavity=False; sc.display.shading.show_specular_highlight=False
sc.display.render_aa=argv[3]
sc.display.light_direction=(0.45,-0.35,0.82)
for m in bpy.data.materials:
    if m.use_nodes and "Principled BSDF" in m.node_tree.nodes:
        c=m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value; m.diffuse_color=(c[0],c[1],c[2],1)
for f in frames:
    t=time.time(); sc.frame_set(f); sc.render.filepath=f"{out}/w{f:05d}.jpg"; bpy.ops.render.render(write_still=True); print("FT",f,round(time.time()-t,2))
