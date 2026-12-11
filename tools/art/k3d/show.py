import bpy, sys, math, os
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; glb, out = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
ms = [o for o in sc.objects if o.type == 'MESH']
pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
print('BOUNDS', tuple(round(x, 3) for x in lo), tuple(round(x, 3) for x in hi), 'faces', sum(len(o.data.polygons) for o in ms))
# 높이 1.86으로 맞추고 바닥에 세움
root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
for o in sc.objects:
    if o.parent is None and o != root: o.parent = root
up = 'Z'
s = 1.86 / ((hi.z - lo.z) if up == 'Z' else (hi.y - lo.y)); root.scale = (s, s, s)
c = (lo + hi) / 2; root.location = (-c.x * s, -c.y * s, -lo.z * s)
def light(rot, e, col):
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.data.color = col; l.rotation_euler = [math.radians(v) for v in rot]; sc.collection.objects.link(l)
light((45, 0, -40), 3.2, (1, .95, .88)); light((60, 0, 150), 1.0, (.8, .88, 1)); light((70, 0, 200), 1.2, (1, 1, 1))
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.55, .62, .75, 1); bg.inputs['Strength'].default_value = .6

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('SAMP', 64)); sc.cycles.use_denoising = True; sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
for nm, el, az, osc, rx, ry in (('front', 8, -25, 2.15, 900, 1200), ('iso', 30, -25, 2.9, 512, 512), ('back', 8, 155, 2.15, 600, 800)):
    r = 10; th = math.radians(az); e = math.radians(el)
    cam.location = (r * math.sin(th) * math.cos(e), -r * math.cos(th) * math.cos(e), .95 + r * math.sin(e))
    cam.rotation_euler = (math.radians(90 - el), 0, th); cam.data.ortho_scale = osc
    sc.render.resolution_x, sc.render.resolution_y = rx, ry; sc.render.filepath = f'{out}/{nm}.png'; bpy.ops.render.render(write_still=True)
print('done')
