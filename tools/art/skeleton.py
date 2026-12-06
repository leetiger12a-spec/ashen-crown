# 해골 병사 시험 모델: Blender 기본 도형으로 만들고 부위별 회전으로 동작을 준다 (외부 에셋 없음)
# 실행: <bpy 파이썬> tools/art/skeleton.py <출력폴더> [크기px]
import bpy, math, sys, os
from mathutils import Vector
OUT = sys.argv[-2] if len(sys.argv) > 2 else '/tmp/sk'; SIZE = int(sys.argv[-1]) if len(sys.argv) > 2 else 128
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, col, rough=.6, metal=0., emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 6
    return m
BONE, RUST, CLOTH, EYE = mat('bone', (.78, .74, .62)), mat('rust', (.35, .22, .14), .45, .8), mat('cloth', (.18, .12, .16), .9), mat('eye', (1, .35, .1), emit=(1, .35, .1))

def part(kind, loc, scale, m, parent=None, rot=(0, 0, 0)):
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(m)
    bpy.ops.object.shade_smooth() if kind in ('uv_sphere', 'cylinder') else None
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def pivot(name, loc, parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; sc.collection.objects.link(o)
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o

root = pivot('root', (0, 0, 0)); hip = pivot('hip', (0, 0, .95), root); chest = pivot('chest', (0, 0, 1.25), hip)
part('cylinder', (0, 0, 1.1), (.06, .06, .3), BONE, hip)                          # 척추
for i in range(4): part('torus', (0, 0, 1.22 + i * .09), (.2 - i * .015, .14, .12), BONE, chest)  # 갈비뼈
part('uv_sphere', (0, 0, 0.95), (.17, .12, .08), BONE, hip)                         # 골반
head = pivot('head', (0, 0, 1.6), chest)
part('uv_sphere', (0, -.02, 1.72), (.15, .17, .16), BONE, head)                    # 두개골
part('cube', (0, -.12, 1.62), (.09, .05, .05), BONE, head)                         # 턱
for x in (-.06, .06): part('uv_sphere', (x, -.15, 1.74), (.03, .02, .03), EYE, head)  # 눈빛
part('cone', (0, 0, 1.92), (.17, .17, .12), RUST, head)                             # 녹슨 투구
part('cube', (0, .02, 1.3), (.24, .16, .2), CLOTH, chest)                          # 해진 천 조끼
L = {}
for s, x in (('l', 1), ('r', -1)):
    sh = pivot('sh_' + s, (x * .26, 0, 1.45), chest); L['sh_' + s] = sh
    part('cylinder', (x * .28, 0, 1.25), (.035, .035, .2), BONE, sh)
    el = pivot('el_' + s, (x * .28, 0, 1.05), sh); L['el_' + s] = el
    part('cylinder', (x * .28, 0, .88), (.03, .03, .17), BONE, el)
    hp = pivot('hp_' + s, (x * .1, 0, .9), hip); L['hp_' + s] = hp
    part('cylinder', (x * .1, 0, .68), (.04, .04, .22), BONE, hp)
    kn = pivot('kn_' + s, (x * .1, 0, .46), hp); L['kn_' + s] = kn
    part('cylinder', (x * .1, 0, .26), (.035, .035, .2), BONE, kn)
    part('cube', (x * .1, -.05, .05), (.06, .1, .04), BONE, kn)
# 녹슨 검과 방패
part('cube', (-.28, -.25, .72), (.025, .32, .04), RUST, L['el_r'], rot=(math.radians(90), 0, 0))
part('cylinder', (.36, -.05, 1.0), (.2, .2, .025), RUST, L['el_l'], rot=(0, math.radians(90), 0))

# 동작: 걷기 8프레임
FR = 8
def key(o, rx, f): o.rotation_euler = (rx, 0, 0); o.keyframe_insert('rotation_euler', frame=f)
for f in range(FR):
    t = f / FR * 2 * math.pi
    key(L['hp_l'], math.sin(t) * .5, f + 1); key(L['hp_r'], -math.sin(t) * .5, f + 1)
    key(L['kn_l'], max(0, -math.sin(t)) * .7, f + 1); key(L['kn_r'], max(0, math.sin(t)) * .7, f + 1)
    key(L['sh_l'], -math.sin(t) * .4, f + 1); key(L['sh_r'], math.sin(t) * .4, f + 1)
    hip.location.z = .95 + abs(math.sin(t)) * .04; hip.keyframe_insert('location', frame=f + 1)

# 카메라: 게임과 같은 2:1 아이소메트릭(직교), 조명: 횃불 느낌의 따뜻한 주광 + 차가운 보조광
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.6
cam.location = (0, -10, 10 * math.tan(math.radians(30)) + 1); cam.rotation_euler = (math.radians(60), 0, 0)
def light(kind, rot, energy, col):
    l = bpy.data.objects.new(kind, bpy.data.lights.new(kind, 'SUN')); l.data.energy = energy; l.data.color = col; l.rotation_euler = [math.radians(a) for a in rot]; sc.collection.objects.link(l)
light('key', (50, 0, 35), 3.5, (1, .85, .65)); light('rim', (60, 0, 200), 2.0, (.5, .6, 1))
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .25
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.image_settings.file_format = 'PNG'
# 8방향 × 8프레임
for d in range(8):
    root.rotation_euler = (0, 0, math.radians(d * 45))
    for f in range(FR):
        sc.frame_set(f + 1); sc.render.filepath = f'{OUT}/walk_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
print('done', OUT)
