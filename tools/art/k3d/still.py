# 3D 소품·NPC 정지 그림: GLB → 바닥 맞춤·높이 맞춤 → 게임 카메라(30도 내려다봄, 정사영)로 돌려 가며 N장
# 사용: <bpy> still.py -- <모델.glb> <출력폴더> <이름> [높이m] [변형수]   환경: W,H(기본 340x400), SAMP(24), OS(정사영 폭, 기본 높이*1.25), TINT=r,g,b(변형마다 색 곱하기 안 함=기본)
import bpy, sys, os, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; glb, out, name = a[:3]; HM = float(a[3]) if len(a) > 3 else 2.0; NV = int(a[4]) if len(a) > 4 else 1
os.makedirs(out, exist_ok=True); [bpy.data.objects.remove(x) for x in list(bpy.data.objects)]; sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb); ms = [o for o in sc.objects if o.type == 'MESH']
import bmesh
def deplate(o):   # TRELLIS 바닥판 제거: 높이가 거의 없고 넓은 연결 조각(rig3d.py 1단계와 같은 규칙)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); zs_all = [v.co.z for v in bm.verts]; hh = max(zs_all) - min(zs_all); seen = set(); kill = []
    for v in bm.verts:
        if v.index in seen: continue
        st = [v]; seen.add(v.index); grp = []
        while st:
            x = st.pop(); grp.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y.index not in seen: seen.add(y.index); st.append(y)
        zs = [g.co.z for g in grp]; xs = [g.co.x for g in grp]
        if max(zs) - min(zs) < .01 * hh and max(xs) - min(xs) > .15 * hh: kill += grp
        elif max(zs) < min(zs_all) + .03 * hh: kill += grp   # 바닥 무늬·그림자 조각(바닥 높이 3% 안에만 있는 조각)
    if kill: bmesh.ops.delete(bm, geom=list(set(kill)), context='VERTS')
    bm.to_mesh(o.data); bm.free(); o.data.update(); print('plate', len(kill))
if os.environ.get('PLATE', '1') == '1':
    for o in ms: deplate(o)
pts = [o.matrix_world @ v.co for o in ms for v in o.data.vertices]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
k = HM / max(1e-6, hi.z - lo.z); root = bpy.data.objects.new('root', None); off = bpy.data.objects.new('off', None); sc.collection.objects.link(root); sc.collection.objects.link(off)
for o in list(sc.objects):
    if o.parent is None and o not in (root, off): o.parent = off
off.parent = root; off.location = (-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z); root.scale = (k, k, k)   # 돌리는 중심 = 물체 가운데 바닥
def light(rot, e, col):
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.data.color = col; l.rotation_euler = [math.radians(v) for v in rot]; sc.collection.objects.link(l)
light((45, 0, -40), 3.8, (1, .94, .85)); light((60, 0, 150), .55, (.75, .85, 1)); light((-58, 0, 35), 4.5, (1, .93, .8))
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.55, .62, .75, 1); bg.inputs['Strength'].default_value = .35
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
W, H = int(os.environ.get('W', 340)), int(os.environ.get('H', 400)); sc.render.resolution_x, sc.render.resolution_y = W, H
cam.data.ortho_scale = float(os.environ.get('OS', HM * 1.5)) * max(1, W / H); cam.rotation_euler = (math.radians(60), 0, 0)
cam.location = (0, -10, 10 * math.tan(math.radians(30)) + HM * .5)
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('SAMP', 24)); sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
for i in range(NV):
    root.rotation_euler = (0, 0, math.radians(360 / max(NV, 1) * i + 20)); sc.render.filepath = f'{out}/{name}{i}.png'; bpy.ops.render.render(write_still=True)
print('done', NV)
