# 사람형 몬스터(해골 병사·고블린·구울·타락한 근위병) v2: Blender 기본 도형 + 절차적 재질(노이즈)로 만들고 부위 회전으로 5동작을 준다 (외부 에셋 없음)
# 실행: <bpy 파이썬> tools/art/skeleton.py -- <출력폴더> [크기px] [방향목록 예: 0,2] [종류 skel|gob|ghoul|dknight]
# 출력: {동작}_d{방향}_f{프레임}.png + meta.json (발 기준점)
import bpy, math, sys, os, json
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[2:]
OUT = a[0] if a else '/tmp/sk'; SIZE = int(a[1]) if len(a) > 1 else 128
DIRS = [int(x) for x in a[2].split(',')] if len(a) > 2 and a[2] != 'all' else list(range(8))
KIND = a[3] if len(a) > 3 else 'skel'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
R = math.radians

def mat(name, c1, c2, rough=.6, metal=0., scale=8., bump=.3, emit=None, grit=(.82, 1.1)):
    """두 색을 노이즈로 섞는 재질. 녹·때·얼룩 표현"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Base Color'].default_value = (*emit, 1); b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 8
        return m
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    cr.color_ramp.elements[0].position = .35; cr.color_ramp.elements[1].position = .65
    # 고전 스프라이트풍: 아주 고운 2차 노이즈로 때·긁힘 같은 잔결(색 얼룩 + 요철)
    f = nt.nodes.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = scale * 5; f.inputs['Detail'].default_value = 4
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = grit[0]; mr.inputs['To Max'].default_value = grit[1]
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(f.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(cr.outputs['Color'], mx.inputs['A']); nt.links.new(mr.outputs['Result'], mx.inputs['B']); ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .12; ao.samples = 8   # 틈새 어둡게(고전 스프라이트의 깊은 음영)
    am = nt.nodes.new('ShaderNodeMapRange'); am.inputs['To Min'].default_value = .12
    m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs['Factor'].default_value = 1
    nt.links.new(ao.outputs['AO'], am.inputs['Value']); nt.links.new(mx.outputs['Result'], m2.inputs['A']); nt.links.new(am.outputs['Result'], m2.inputs['B'])
    nt.links.new(m2.outputs['Result'], b.inputs['Base Color'])
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .5
    nt.links.new(f.outputs['Fac'], ad.inputs[0]); nt.links.new(n.outputs['Fac'], ad.inputs[2])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = min(1, bump * 1.5)
    nt.links.new(ad.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
BONE = mat('bone', (.2, .2, .17), (.82, .8, .72), .45, scale=11, bump=.35, grit=(.55, 1.15))   # 때 낀 뼈: 얼룩 대비 강하게
RUST = mat('rust', (.12, .07, .04), (.36, .2, .1), .5, .7, scale=10, bump=.5)
IRON = mat('iron', (.30, .28, .26), (.55, .52, .48), .35, .9, scale=20, bump=.15)
CLOTH = mat('cloth', (.14, .02, .02), (.38, .05, .04), .85, scale=6, bump=.3)
LEATH = mat('leather', (.16, .09, .05), (.32, .2, .1), .7, scale=12, bump=.2)
DARK = mat('socket', (.02, .02, .02), (.05, .04, .04), .9)
EYE = mat('eye', 0, 0, emit=(1, .38, .08))
GOB = mat('gob', (.2, .3, .1), (.4, .5, .22), .7, scale=12, bump=.3)
GHOUL = mat('ghoul', (.28, .3, .26), (.5, .5, .42), .6, scale=16, bump=.5)
PLATE = mat('plate', (.08, .08, .1), (.22, .21, .25), .35, .9, scale=18, bump=.3)
HELM = mat('helm', (.08, .07, .065), (.3, .24, .18), .45, .8, scale=9, bump=.45)   # 녹 번진 쇠 투구
SKULL = mat('skull', (.5, .48, .42), (.98, .96, .9), .35, scale=11, bump=.25, grit=(.75, 1.15))   # 두개골은 가장 밝게(고전 해골의 읽힘 포인트)
RED = mat('red', 0, 0, emit=(1, .15, .05))
LIMB, THICK = {'skel': (BONE, 1.25), 'gob': (GOB, 2.4), 'ghoul': (GHOUL, 1.9), 'dknight': (PLATE, 2.6)}[KIND]

def part(kind, loc, scale, m, parent=None, rot=(0, 0, 0), **kw):
    rot = kw.pop('rotation', rot)
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(m)
    if kind in ('uv_sphere', 'cylinder', 'cone', 'torus'): bpy.ops.object.shade_smooth()
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def pivot(name, loc, parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; sc.collection.objects.link(o)
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def bone(p0, p1, r, parent):
    r *= THICK
    """두 점 사이 뼈: 가는 원기둥 + 양끝 관절 혹"""
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; mid = (p0 + p1) / 2
    if KIND == 'skel':   # 완성형: 가운데가 가늘고 양끝이 굵은 실제 뼈 모양 + 관절 혹 둘
        pts = [p0 + d * t for t in (0, .12, .5, .88, 1)]
        rod(pts, r, LIMB, parent, radii=[1.25, .95, .72, .95, 1.25])
        side = d.cross(Vector((0, 1, 0))).normalized() * r * .45
        for p in (p0, p1):
            for sg in (-1, 1): part('uv_sphere', p + side * sg, (r * .95,) * 3, LIMB, parent, segments=10, ring_count=6)
        return
    o = part('cylinder', mid, (r, r, d.length / 2), LIMB, parent, vertices=12)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    for p in (p0, p1): part('uv_sphere', p, (r * 1.3,) * 3, LIMB, parent, segments=12, ring_count=8)

root = pivot('root', (0, 0, 0)); hip = pivot('hip', (0, 0, .95), root); chest = pivot('chest', (0, 0, 1.2), hip)
head = pivot('head', (0, 0, 1.62), chest)
def blob(balls, m, parent):
    """메타볼 덩어리 → 메시. balls: (위치, 반지름, 늘림비)"""
    mb = bpy.data.metaballs.new('blob'); mb.resolution = .02; mb.threshold = .6
    for loc, r, st in balls:
        e = mb.elements.new(); e.type = 'ELLIPSOID'; e.co = loc; e.radius = r; e.size_x, e.size_y, e.size_z = [1.5 * v for v in st]   # 측정: 지름 ≈ 1.14 × 반지름 × size
    o = bpy.data.objects.new(f'mb{len(bpy.data.metaballs)}x', mb); sc.collection.objects.link(o); mb.materials.append(m)   # 이름 달리해야 메타볼끼리 합쳐지지 않음
    bpy.context.view_layer.update()
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def rod(pts, r, m, parent, tip=1., radii=None):
    """여러 점을 잇는 굽은 뼈(커브+두께). tip: 끝 두께 비율"""
    cu = bpy.data.curves.new('rod', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.resolution_u = 8
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    for i, q in enumerate(pts): sp.points[i].co = (*q, 1); sp.points[i].radius = radii[i] if radii else 1 + (tip - 1) * i / max(1, len(pts) - 1)
    cu.materials.append(m); o = bpy.data.objects.new('rod', cu); sc.collection.objects.link(o)
    bpy.context.view_layer.update()   # 새 기준점의 위치 반영(안 하면 팔다리가 어긋남)
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
if KIND == 'skel':   # v3: 해부 구조(갈비 낱개·흉골·쇄골·골반 날개·두개골 광대·이빨) + 해진 천 조각
    for i in range(7): part('uv_sphere', (0, .05, .96 + i * .06), (.04, .035, .026), BONE, hip if i < 3 else chest, segments=10, ring_count=6)  # 척추 마디
    blob([((0, .04, .94), .09, (1, .8, 1.1)), ((-.11, .02, .99), .09, (1.1, .5, 1)), ((.11, .02, .99), .09, (1.1, .5, 1)),
          ((0, -.04, .88), .06, (1.6, .7, .6))], BONE, hip)                                               # 골반(한 덩어리)
    for x in (-1, 1):
        part('uv_sphere', (x * .1, .01, .98), (.09, .035, .075), BONE, hip, rot=(0, R(x * -25), R(x * 20)))  # 골반 날개
        for i in range(5):                                                                            # 갈비 낱개: 척추→옆→앞으로 휨
            z = 1.44 - i * .065; w = .17 - abs(i - 1.5) * .012
            rod([(x * .02, .05, z), (x * w, .03, z - .02), (x * w * .95, -.09, z - .05), (x * .04, -.13, z - .07 + i * .012)], .013, BONE, chest, .7)
        rod([(x * .03, -.1, 1.5), (x * .14, -.06, 1.51), (x * .25, .0, 1.49)], .016, BONE, chest, .8)   # 쇄골
        part('uv_sphere', (x * .14, .11, 1.38), (.08, .02, .1), BONE, chest, rot=(0, 0, R(x * 10)))      # 어깨뼈
    rod([(0, -.13, 1.49), (0, -.14, 1.36), (0, -.12, 1.24)], .018, BONE, chest, .6)                  # 흉골
    part('uv_sphere', (0, .02, 1.61), (.06, .06, .08), BONE, chest); part('uv_sphere', (0, .04, 1.54), (.055, .05, .05), BONE, chest)                                 # 목뼈
    blob([((0, .03, 1.79), .2, (.85, .95, .85)), ((0, -.07, 1.72), .15, (.8, .7, .8)), ((-.09, -.11, 1.68), .07, (1, 1, .7)),
          ((.09, -.11, 1.68), .07, (1, 1, .7)), ((0, -.13, 1.63), .08, (1.1, .8, .8)), ((0, .07, 1.73), .08, (1, 1, 1))], SKULL, head)  # 머리뼈(한 덩어리)
    for x in (-1, 1):
        part('uv_sphere', (x * .055, -.215, 1.75), (.038, .03, .035), DARK, head)                        # 눈구멍(깊게)
        part('uv_sphere', (x * .055, -.235, 1.75), (.018, .012, .018), EYE, head)                        # 눈빛
    part('cone', (0, -.235, 1.68), (1, .5, 1), DARK, head, radius1=.025, radius2=.005, depth=.05, rotation=(R(180), 0, 0))  # 콧구멍
    part('cube', (0, -.165, 1.565), (.085, .06, .028), BONE, head, rot=(R(12), 0, 0))                # 아래턱(살짝 벌림)
    for i in range(6):
        tx = (i - 2.5) * .022
        part('cube', (tx * 1.1, -.228, 1.625), (.011, .01, .018), BONE, head)                               # 윗니
        part('cube', (tx, -.218, 1.592), (.01, .009, .014), BONE, head)                          # 아랫니
    # 녹슨 챙 투구(찌그러짐: 살짝 기울임)
    part('uv_sphere', (0, .07, 1.9), (.135, .145, .085), HELM, head, segments=20, ring_count=10, rotation=(R(-25), R(8), 0))   # 뒤로 젖혀 얹은 반구 쇠모자(얼굴이 보이게)
    part('torus', (0, .07, 1.88), (.135, .145, .3), IRON, head, major_radius=1, minor_radius=.08, rotation=(R(-25), R(8), 0))   # 모자 테
    part('cone', (0, .1, 2.0), (1, 1, 1), HELM, head, radius1=.03, radius2=.005, depth=.08, rotation=(R(-25), 0, 0))   # 꼭지
    part('uv_sphere', (-.27, .0, 1.5), (.09, .085, .055), HELM, chest, rot=(0, R(-25), 0))                # 오른 어깨 녹슨 견갑(비대칭 실루엣)
    for k in range(3): part('torus', (-.27, .0, 1.475 - k * .03), (.09 - k * .008, .085, .2), IRON, chest, major_radius=1, minor_radius=.08, rotation=(0, R(-25), 0))
    part('cube', (0, -.15, .99), (.035, .01, .03), IRON, hip)                                         # 버클
    # 허리 가죽띠 + 찢긴 천 자락(길이·각도 제각각)
    part('torus', (0, .01, .99), (.17, .13, .45), LEATH, hip, major_radius=1, minor_radius=.1)
    import random; rng = random.Random(7)
    for i in range(9):
        ang = (i / 9) * 2 * math.pi + rng.uniform(-.2, .2); ln = rng.uniform(.1, .2)
        x, y = math.sin(ang) * .16, -math.cos(ang) * .12
        part('cube', (x, y, .93 - ln), (.035, .006, ln), CLOTH, hip, rot=(R(rng.uniform(-8, 8)), R(rng.uniform(-10, 10)), -ang))
    for i in range(5):                                                                               # 등 뒤 너덜 망토 조각(길게, 실루엣)
        ln = rng.uniform(.22, .38)
        part('cube', ((i - 2) * .05, .17 + abs(i - 2) * .01, 1.55 - ln), (.028, .008, ln), CLOTH, chest, rot=(R(-8), R(rng.uniform(-8, 8)), R((i - 2) * 4)))
    part('uv_sphere', (0, .13, 1.55), (.2, .05, .04), CLOTH, chest)                              # 어깨에 걸친 망토 윗단
elif KIND == 'gob':   # 고블린: 작고 구부정, 큰 귀, 가죽 조끼
    part('uv_sphere', (0, .02, 1.25), (.22, .17, .26), GOB, chest); part('uv_sphere', (0, .0, .95), (.2, .15, .12), LEATH, hip)
    part('cube', (0, -.02, 1.22), (.23, .18, .18), LEATH, chest)
    part('uv_sphere', (0, -.02, 1.72), (.19, .18, .17), GOB, head); part('cone', (0, -.2, 1.68), (1, 1, 1), GOB, head, radius1=.05, radius2=.01, depth=.14, rotation=(R(95), 0, 0))
    for x in (-1, 1):
        part('cone', (x * .24, 0, 1.78), (1, .4, 1), GOB, head, radius1=.08, radius2=.005, depth=.3, rotation=(0, R(x * 70), 0))
        part('uv_sphere', (x * .07, -.16, 1.76), (.03, .015, .025), RED, head)
    part('uv_sphere', (0, -.17, 1.64), (.08, .03, .025), mat('teeth', (.8, .78, .6), (.9, .88, .7)), head)
elif KIND == 'ghoul':   # 구울: 마르고 구부정, 드러난 갈비뼈, 긴 손톱
    part('uv_sphere', (0, .02, 1.28), (.18, .13, .24), GHOUL, chest)
    for i in range(3): part('torus', (0, -.02, 1.2 + i * .08), (.17, .12, .1), BONE, chest, major_radius=1, minor_radius=.08)
    part('cube', (0, 0, .86), (.15, .12, .12), CLOTH, hip)
    part('uv_sphere', (0, -.03, 1.72), (.14, .16, .15), GHOUL, head); part('cube', (0, -.15, 1.6), (.08, .05, .05), GHOUL, head)
    for x in (-.055, .055): part('uv_sphere', (x * 1.2, -.15, 1.75), (.03, .02, .03), mat('geye', 0, 0, emit=(.7, 1, .3)), head)
    for i in range(5): part('cone', ((i - 2) * .05, .05, 1.88), (1, 1, 1), CLOTH, head, radius1=.03, radius2=.002, depth=.16, rotation=(R(-30), 0, 0))
elif KIND == 'dknight':   # 타락한 근위병: 검은 판금, 뿔 투구, 붉은 눈, 찢긴 망토
    part('uv_sphere', (0, 0, 1.3), (.25, .18, .27), PLATE, chest); part('cube', (0, -.12, 1.3), (.2, .04, .2), PLATE, chest)
    part('uv_sphere', (0, 0, .95), (.2, .15, .13), PLATE, hip)
    for x in (-1, 1): part('uv_sphere', (x * .3, 0, 1.5), (.14, .13, .1), PLATE, chest)       # 어깨 갑옷
    part('cube', (0, .16, 1.1), (.24, .02, .45), mat('cape', (.25, .03, .03), (.45, .08, .06), .9, scale=6), chest, rot=(R(8), 0, 0))
    part('cylinder', (0, 0, 1.75), (.16, .17, .16), PLATE, head, vertices=20)
    part('cube', (0, -.165, 1.75), (.11, .01, .02), RED, head)
    for x in (-1, 1): part('cone', (x * .15, 0, 1.97), (1, 1, 1), PLATE, head, radius1=.04, radius2=.005, depth=.25, rotation=(0, R(x * -30), 0))
L = {}
for s, x in (('l', 1), ('r', -1)):
    part('uv_sphere', (x * .25, 0, 1.47), (.08, .07, .06), LIMB, chest)                      # 어깨
    sh = pivot('sh_' + s, (x * .27, 0, 1.45), chest); L['sh_' + s] = sh
    bone((x * .28, 0, 1.42), (x * .29, 0, 1.08), .028, sh)
    el = pivot('el_' + s, (x * .29, 0, 1.08), sh); L['el_' + s] = el
    bone((x * .29, 0, 1.06), (x * .3, -.02, .8), .024, el)
    part('uv_sphere', (x * .3, -.03, .75), (.045, .05, .05), LIMB, el)                      # 손
    if KIND == 'skel':
        for k in range(4): rod([(x * .3 + (k - 1.5) * .02, -.05, .74), (x * .3 + (k - 1.5) * .024, -.08, .68), (x * .3 + (k - 1.5) * .022, -.07, .63)], .008, BONE, el, .6)
    if KIND == 'ghoul':
        for k in range(3): part('cone', (x * .3 + (k - 1) * .025, -.07, .68), (1, 1, 1), BONE, el, radius1=.012, radius2=.001, depth=.12, rotation=(R(-20), 0, 0))
    hp = pivot('hp_' + s, (x * .1, 0, .9), hip); L['hp_' + s] = hp
    bone((x * .1, 0, .88), (x * .1, 0, .5), .032, hp)
    kn = pivot('kn_' + s, (x * .1, 0, .48), hp); L['kn_' + s] = kn
    bone((x * .1, 0, .46), (x * .1, .01, .1), .028, kn)
    if KIND == 'skel':
        part('uv_sphere', (x * .1, .0, .07), (.05, .06, .04), BONE, kn)                           # 발목·발꿈치
        for k in range(5): rod([(x * .1 + (k - 2) * .016, -.03, .06), (x * .1 + (k - 2) * .02, -.1, .035), (x * .1 + (k - 2) * .021, -.15, .02)], .009, BONE, kn, .7)
    else: part('cube', (x * .1, -.05, .05), (.05, .1, .035), LIMB, kn)                       # 발
    if KIND == 'skel': part('uv_sphere', (x * .1, -.045, .48), (.04, .025, .04), BONE, kn)   # 무릎뼈
sw = pivot('sword', (-.3, -.03, .75), L['el_r'])
if KIND == 'skel':
    # 녹슨 검(오른손, 앞으로 뻗음)과 둥근 방패(왼팔)
    part('cube', (-.3, -.47, .78), (.016, .4, .045), IRON, sw)                                   # 칼날(길게)
    part('cone', (-.3, -.9, .78), (.4, 1, 1), IRON, sw, radius1=.045, radius2=0, depth=.08, vertices=4, rotation=(R(90), 0, R(45)))  # 칼끝
    for k in (.3, .52, .7): part('cube', (-.3, -k, .825), (.03, .018, .012), DARK, sw, rot=(0, 0, R(30)))   # 이 빠진 홈
    part('cube', (-.3, -.08, .76), (.09, .02, .025), RUST, sw)                                   # 코등이
    part('cylinder', (-.3, -.01, .75), (.025, .025, .06), LEATH, sw, rot=(R(90), 0, 0))          # 손잡이
    part('cylinder', (.38, -.02, .95), (.22, .22, .025), mat('shield', (.04, .1, .13), (.12, .28, .3), .45, .6, scale=10, bump=.3), L['el_l'], rot=(0, R(90), 0), vertices=24)
    part('uv_sphere', (.41, -.02, .95), (.06, .06, .06), IRON, L['el_l'])                         # 방패 가운데 돌기
    part('torus', (.395, -.02, .95), (.22, .22, .22), IRON, L['el_l'], major_radius=1, minor_radius=.07, rotation=(0, R(90), 0))  # 쇠 테두리
    for k in range(6): part('uv_sphere', (.4, -.02 + .18 * math.cos(k), .95 + .18 * math.sin(k)), (.015,) * 3, IRON, L['el_l'])   # 징
elif KIND == 'gob':   # 나무 몽둥이
    part('cone', (-.3, -.3, .76), (1, 1, 1), mat('club', (.2, .12, .06), (.38, .25, .13), .9, scale=12), sw, rot=(R(90), 0, 0), radius1=.03, radius2=.07, depth=.5)
elif KIND == 'dknight':   # 큰 검
    part('cube', (-.3, -.55, .78), (.03, .55, .05), IRON, sw); part('cube', (-.3, -.06, .77), (.14, .025, .03), PLATE, sw)

# 자세: 각 동작은 t(0~1)에 따른 관절 회전
def pose(anim, t):
    for o in [hip, chest, head, *L.values(), sw]: o.rotation_euler = (0, 0, 0)
    hip.location = (0, 0, .95); root.location = (0, 0, 0); fall = 0
    s = math.sin(t * 2 * math.pi)
    if anim == 'idle':
        chest.rotation_euler.x = .04 + s * .03; head.rotation_euler.x = -s * .04
        L['sh_l'].rotation_euler.x = -.3; L['el_l'].rotation_euler.x = -.5   # 방패 앞
        L['sh_r'].rotation_euler.x = -.15 + s * .04; hip.location.z = .95 - abs(s) * .01
    elif anim == 'walk':
        L['hp_l'].rotation_euler.x = -s * .5; L['hp_r'].rotation_euler.x = s * .5
        L['kn_l'].rotation_euler.x = max(0, s) * .8; L['kn_r'].rotation_euler.x = max(0, -s) * .8
        L['sh_l'].rotation_euler.x = -.3 + s * .15; L['el_l'].rotation_euler.x = -.5
        L['sh_r'].rotation_euler.x = -s * .4; chest.rotation_euler.x = .08
        hip.location.z = .95 + abs(math.cos(t * 2 * math.pi)) * .035
    elif anim == 'attack':   # t=0 치켜들기, t=1 내려치기
        k = t
        L['sh_r'].rotation_euler.x = -2.7 + k * 2.2; L['el_r'].rotation_euler.x = -.4 * (1 - k)
        sw.rotation_euler.x = .9 * (1 - k) - .3 * k
        chest.rotation_euler = (-.1 + k * .35, 0, -.25 + k * .5); L['sh_l'].rotation_euler.x = -.4; L['el_l'].rotation_euler.x = -.5
        L['hp_r'].rotation_euler.x = .3 * k; L['hp_l'].rotation_euler.x = -.35 * k; L['kn_l'].rotation_euler.x = .3 * k
    elif anim == 'hit':
        chest.rotation_euler.x = -.35; head.rotation_euler.x = -.3
        L['sh_l'].rotation_euler.x = -.7; L['sh_r'].rotation_euler.x = .5; L['hp_l'].rotation_euler.x = -.2
    elif anim == 'die':      # 무너지며 뒤로 쓰러짐
        fall = -t * 1.4; hip.location.z = .95 - t * .3; root.location = (0, -.85 * t, 0)
        L['kn_l'].rotation_euler.x = L['kn_r'].rotation_euler.x = 1.2 * min(1, t * 2)
        L['hp_l'].rotation_euler.x = L['hp_r'].rotation_euler.x = -.9 * min(1, t * 2)
        L['sh_l'].rotation_euler.x = L['sh_r'].rotation_euler.x = -1.6 * t; head.rotation_euler.x = -.6 * t
    if KIND == 'skel' and anim != 'die':   # 고전풍 자세: 구부정한 등, 굽힌 무릎, 벌린 다리, 앞으로 든 검
        chest.rotation_euler.x += .12; head.rotation_euler.x -= .08; hip.location.z -= .03
        for s_, k in (('l', -1), ('r', 1)):
            L['hp_' + s_].rotation_euler.x -= .15; L['kn_' + s_].rotation_euler.x += .3; L['hp_' + s_].rotation_euler.y += k * .13
        if anim in ('idle', 'walk'): L['sh_r'].rotation_euler.x -= .15; L['el_r'].rotation_euler.x -= .3
    return fall

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.9
cam.location = (0, -10, 10 * math.tan(R(30)) + .95); cam.rotation_euler = (R(60), 0, 0)
def light(kind, rot, energy, col):
    l = bpy.data.objects.new(kind, bpy.data.lights.new(kind, 'SUN')); l.data.energy = energy; l.data.color = col
    l.rotation_euler = [R(v) for v in rot]; sc.collection.objects.link(l)
light('key', (45, 0, -65), 4.5, (1, .93, .8)); light('sun', (45, 0, 140), 1.2, (1, .95, .85)); light('rim', (65, 0, 200), .9, (.7, .8, 1))   # 고전풍: 앞쪽 주광 + 뒤쪽 햇빛은 윤곽용   # 낮 햇빛: 나무·건물과 같은 방향
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.7, .72, .75, 1); bg.inputs['Strength'].default_value = .15
sc.view_settings.view_transform = 'Standard'
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE * 2; sc.render.image_settings.file_format = 'PNG'
bpy.context.view_layer.update()
o = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
json.dump({'size': SIZE, 'ax': o.x, 'ay': 1 - o.y}, open(f'{OUT}/meta.json', 'w'))
ANIMS = {'idle': [i / 4 for i in range(4)], 'walk': [i / 4 for i in range(4)], 'attack': [0, 1], 'hit': [0], 'die': [.33, .66, 1]}
for d in DIRS:
    for an, ts in ANIMS.items():
        for f, t in enumerate(ts):
            fall = pose(an, t); root.rotation_euler = (fall, 0, R(d * 45))
            root.location = Matrix.Rotation(R(d * 45), 3, 'Z') @ root.location
            sc.frame_set(1); sc.render.filepath = f'{OUT}/{an}_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
print('done', OUT)
