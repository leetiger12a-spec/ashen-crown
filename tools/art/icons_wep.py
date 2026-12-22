# 활·지팡이 가방 아이콘(2026-12-23): 게임에서 손에 드는 3D 모양 그대로(tools/art/wep/<bow|staff>_<단계>.glb, mx3d.ts bowRig·staffRig 를 내보낸 것)
# 직업 무기 4단계 + 보스 무기 21종(은빛 모양 + 그 무기 색 보석·배경). 가는 자루는 64px 에서 안 보여 조금 굵게, 지팡이는 머리 쪽만.
# 실행: <bpy 파이썬> tools/art/icons_wep.py -- <출력폴더> [크기=256] [몫/전체]  → 투명 PNG. 묶기: python3 tools/art/packicons_wep.py <출력폴더>
import bpy, sys, os, json, math
from mathutils import Matrix, Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; SIZE = int(a[1]) if len(a) > 1 else 256; I, N = map(int, (a[2] if len(a) > 2 else '0/1').split('/'))
os.makedirs(OUT, exist_ok=True); W = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wep'); R = math.radians
KIND = {'dagger': 'novice', 'sword': 'mana', 'great': 'silver', 'ember': 'ember'}
hexc = lambda c: tuple((int(c.lstrip('#')[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.location = (0, -10, 0); cam.rotation_euler = (R(90), 0, 0)
for rot, e, col in [((50, -25, -40), 4.5, (1, .95, .86)), ((70, 0, 140), 1, (.75, .82, 1)), ((-60, 0, 175), 3.2, (1, .96, .9))]:
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.data.color = col; l.data.angle = R(8); l.rotation_euler = [R(v) for v in rot]; sc.collection.objects.link(l)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; wn = sc.world.node_tree
tc, sp, ra = (wn.nodes.new('ShaderNode' + n) for n in ('TexCoord', 'SeparateXYZ', 'ValToRGB'))
ra.color_ramp.elements[0].color = (.2, .2, .24, 1); ra.color_ramp.elements[1].color = (1, .97, .92, 1); ra.color_ramp.elements[0].position = .4
wn.links.new(tc.outputs['Generated'], sp.inputs['Vector']); wn.links.new(sp.outputs['Z'], ra.inputs['Fac']); wn.links.new(ra.outputs['Color'], wn.nodes['Background'].inputs['Color']); wn.nodes['Background'].inputs['Strength'].default_value = 1.3
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = max(1, 4 // N)
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.image_settings.file_format = 'PNG'
jobs = [(t, i, c) for t in ('bow', 'staff') for i, c in json.load(open(W + '/wep.json'))]
for t, i, c in jobs[I::N]:
    for o in [o for o in sc.objects if o.type in ('MESH', 'EMPTY')]: bpy.data.objects.remove(o)
    before = set(sc.objects); bpy.ops.import_scene.gltf(filepath=f'{W}/{t}_{KIND.get(i, "silver")}.glb'); ms = [o for o in sc.objects if o not in before and o.type == 'MESH']
    bpy.context.view_layer.update(); top = max((o.matrix_world @ v.co).z for o in ms for v in o.data.vertices)
    for o in ms:
        me = o.data; me.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); m = me.materials[0]; g = m.name.startswith('gem')
        if len(me.vertices) and not m.name.startswith('string'):   # 굵게: 법선 쪽으로 밀기
            me.update(); nn = [v.normal.copy() for v in me.vertices]; k = (.012 if g else .008) if t == 'bow' else (.012 if g else .006)
            for v, n in zip(me.vertices, nn): v.co += n * k
        if g and i not in KIND:
            b = m.node_tree.nodes['Principled BSDF']; x = hexc(c); mx = max(x); x = tuple((q / mx) ** 1.8 * mx for q in x); b.inputs['Base Color'].default_value = b.inputs['Emission Color'].default_value = (*x, 1)
        if t == 'staff': me.transform(Matrix.Rotation(R(35), 4, 'Y') @ Matrix.Translation((0, 0, -top)))
        else: me.transform(Matrix.Rotation(R(40), 4, 'Y') @ Matrix.Rotation(R(180), 4, 'Z'))
    P = [v.co for o in ms for v in o.data.vertices]
    if t == 'staff':   # 머리 쪽 .8m 만
        ws = .86; cx, cz = max(p.x for p in P) - ws * .46, max(p.z for p in P) - ws * .46
    else:
        x0, x1, z0, z1 = min(p.x for p in P), max(p.x for p in P), min(p.z for p in P), max(p.z for p in P); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; ws = max(x1 - x0, z1 - z0) * 1.08
    cam.data.ortho_scale = ws; cam.location = (cx, -10, cz); sc.render.filepath = f'{OUT}/{t}_{i}.png'; bpy.ops.render.render(write_still=True)
