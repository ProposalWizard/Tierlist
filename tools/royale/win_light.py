"""One late sun for everything on the win screen."""
import bpy; from mathutils import Vector
SUN = (-0.72, -0.46, 0.46)
def light():
    s = bpy.context.scene
    for o in list(s.collection.objects):
        if o.type == "LIGHT": bpy.data.objects.remove(o)
    l = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); l.data.energy = 6; l.data.color = (1.0, 0.76, 0.46); l.data.angle = 0.03; l.rotation_euler = Vector(SUN).to_track_quat("Z", "Y").to_euler(); s.collection.objects.link(l)
