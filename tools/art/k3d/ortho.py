import bpy, sys, math
a = sys.argv[sys.argv.index('--') + 1:]; glb, out = a[0], a[1]
[bpy.data.objects.remove(x) for x in list(bpy.data.objects)]; sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 3; l.rotation_euler = (math.radians(50), 0, math.radians(-20)); sc.collection.objects.link(l)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .8
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.0
sc.render.engine = 'CYCLES'
sc.cycles.samples = 16; sc.render.resolution_x = sc.render.resolution_y = 1000; sc.render.film_transparent = True
for nm, loc, rot in (('F', (0, -5, 0), (90, 0, 0)), ('S', (5, 0, 0), (90, 0, 90))):
    cam.location = loc; cam.rotation_euler = [math.radians(v) for v in rot]; sc.render.filepath = f'{out}/o{nm}.png'; bpy.ops.render.render(write_still=True)
