import bpy, sys, math
# 캐릭터 선택 초상용 정지 렌더: GLB 를 넣고 동작(이름@비율)을 세운 뒤 몸을 똑바로 세워(기사 대기 동작은 37° 기울어 있음) 밝게 렌더
a = sys.argv[sys.argv.index('--')+1:]; glb, out = a[:2]; act = a[2] if len(a) > 2 else ''
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
def light(rot, e):
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.rotation_euler = [math.radians(v) for v in rot]; sc.collection.objects.link(l)
light((45, 0, -35), 4.5); light((60, 0, 150), 2.0); light((80, 0, 60), 1.2)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.75, .78, .85, 1); sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .9
sc.render.film_transparent = True
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.9
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 360, 400; sc.view_settings.view_transform = 'Standard'
th = math.radians(-25); cam.location = (10*math.sin(th), -10*math.cos(th), 1.2); cam.rotation_euler = (math.radians(88), 0, th)
if act:
    nm, fr = act.split('@'); arm = [o for o in sc.objects if o.type == 'ARMATURE'][0]; arm.animation_data_create(); A = next(x for x in bpy.data.actions if x.name.startswith(nm))
    arm.animation_data.action = A
    if hasattr(arm.animation_data, 'action_slot') and A.slots: arm.animation_data.action_slot = A.slots[0]
    f0, f1 = A.frame_range; sc.frame_set(int(f0 + (f1 - f0) * float(fr)))
import mathutils
arm = [o for o in sc.objects if o.type == 'ARMATURE'][0]; bpy.context.view_layer.update()
print('BONES', [b.name for b in arm.pose.bones])
def wp(k): b = next((b for b in arm.pose.bones if k in b.name.lower()), None); return (arm.matrix_world @ b.head) if b else None
hd = wp('head'); fl = [arm.matrix_world @ b.head for b in arm.pose.bones if 'foot' in b.name.lower()]
if hd and fl:
    ft = sum(fl, mathutils.Vector()) / len(fl); v = (hd - ft).normalized(); q = v.rotation_difference(mathutils.Vector((0, 0, 1)))
    print('TILT', math.degrees(q.angle)); piv = ft.copy()
    for o in [o for o in sc.objects if o.parent is None and o.type not in ('LIGHT', 'CAMERA')]:
        o.matrix_world = mathutils.Matrix.Translation(piv) @ q.to_matrix().to_4x4() @ mathutils.Matrix.Translation(-piv) @ o.matrix_world
for o in sc.objects:
    if o.type == 'MESH' and o.name.startswith('Icosphere'): o.hide_render = True
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
