# 사람형 몬스터(해골 병사·고블린·구울·타락한 근위병) v2: Blender 기본 도형 + 절차적 재질(노이즈)로 만들고 부위 회전으로 5동작을 준다 (외부 에셋 없음)
# 실행: <bpy 파이썬> tools/art/skeleton.py -- <출력폴더> [크기px] [방향목록 예: 0,2] [종류 skel|gob|ghoul|dknight]
# 출력: {동작}_d{방향}_f{프레임}.png + meta.json (발 기준점)
import bpy, bmesh, math, sys, os, json
from mathutils import Vector, Matrix, Euler, Quaternion
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[2:]
OUT = a[0] if a else '/tmp/sk'; SIZE = int(a[1]) if len(a) > 1 else 128
DIRS = [int(x) for x in a[2].split(',')] if len(a) > 2 and a[2] != 'all' else list(range(8))
KIND = a[3] if len(a) > 3 else 'skel'
# 2장(03) 몬스터는 1장 몸 구조를 바탕으로 재질·장식만 다름: 익사한 근위 기사·이끼 골렘(근위병), 거머리인(구울), 물의 사제·가라앉은 여왕(리치)
SK0 = KIND; KIND = {'drown': 'dknight', 'golem': 'dknight', 'leech': 'ghoul', 'priest': 'lich', 'queen': 'lich'}.get(KIND, KIND)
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
GOB = mat('gob', (.14, .22, .07), (.42, .52, .2), .55, scale=12, bump=.35, grit=(.6, 1.15))   # 탁한 올리브 피부, 얼룩
GHOUL = mat('ghoul', (.18, .17, .07), (.58, .55, .3), .5, scale=16, bump=.4, grit=(.65, 1.12))   # 썩은 누런 초록 살갗(원작 28 비교: 조금 더 누렇게)
PLATE = mat('plate', (.06, .06, .075), (.22, .22, .26), .38, .8, scale=10, bump=.12, grit=(.9, 1.05))   # 검은 판금, 긁힌 자국
HELM = mat('helm', (.08, .07, .065), (.3, .24, .18), .45, .8, scale=9, bump=.45)   # 녹 번진 쇠 투구
SKULL = mat('skull', (.5, .48, .42), (.98, .96, .9), .35, scale=11, bump=.25, grit=(.75, 1.15))   # 두개골은 가장 밝게(고전 해골의 읽힘 포인트)
GHOULD = mat('ghould', (.25, .26, .2), (.55, .55, .44), .55, scale=16, bump=.4, grit=(.6, 1.15))
HAIRG = mat('hairg', (.05, .05, .04), (.15, .14, .12), .8, scale=20)
MAILD = mat('maild', (.05, .05, .06), (.2, .2, .22), .45, .9, scale=120, bump=1.)
GOLDD = mat('goldd', (.1, .11, .08), (.34, .36, .27), .45, .9, scale=20)   # 녹슨 청동(금색 아님)
CAPE = mat('capek', (.06, .05, .08), (.3, .25, .36), .85, scale=6, bump=.3)   # 잿빛 보라(고유색 #6a5a8a)
HORN = mat('horn', (.06, .05, .04), (.3, .26, .2), .5, scale=10, bump=.4)
RED = mat('red', 0, 0, emit=(1, .15, .05))
if SK0 == 'drown':   # 녹슨 청록 판금·물 먹은 사슬, 망토는 물 먹은 해초빛
    CAPE = mat('capek', (.03, .06, .03), (.12, .22, .1), .7, scale=6, bump=.4)
    PLATE = mat('plate', (.04, .07, .06), (.22, .3, .24), .5, .7, scale=10, bump=.3, grit=(.7, 1.1)); MAILD = mat('maild', (.05, .07, .06), (.22, .26, .2), .5, .8, scale=120, bump=1.)
if SK0 == 'dknight':   # 화풍 95%: 원작 근위병(63)은 밝은 은빛 판금 → 우리는 회청 강철(색 조합 고유: 잿빛 보라 망토 유지), 거의 검정이던 것 밝힘
    PLATE = mat('plate', (.14, .145, .16), (.6, .6, .62), .32, .85, scale=10, bump=.15, grit=(.8, 1.1)); HELM = mat('helm', (.12, .12, .13), (.55, .54, .52), .35, .85, scale=9, bump=.3)
    MAILD = mat('maild', (.1, .1, .11), (.42, .42, .44), .4, .9, scale=120, bump=1.)
if SK0 == 'golem':   # 이끼 낀 돌
    PLATE = mat('stone', (.02, .018, .01), (.5, .42, .24), .9, scale=14, bump=1.6, grit=(.4, 1.3)); MAILD = mat('stoned', (.02, .018, .01), (.42, .35, .2), .9, scale=16, bump=1.4)   # 원작 비교: 황갈색 바위
if SK0 == 'leech':   # 미끈한 청록 살갗
    GHOUL = mat('leech', (.03, .1, .09), (.2, .42, .36), .25, scale=10, bump=.3, grit=(.7, 1.1))
if SK0 in ('priest', 'queen'):   # 창백한 물빛 피부
    SKULL = mat('pale', (.32, .4, .42), (.62, .72, .74), .4, scale=11, bump=.15)
IMPS = mat('imp', (.13, .02, .015), (.42, .07, .035), .45, scale=12, bump=.45, grit=(.75, 1.15))   # 잿불 임프: 검붉은 살갗
def bloody(m, amt=.58, scale=3.5):
    """재질에 피 얼룩(큰 노이즈 문턱)을 섞음"""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; lk = b.inputs['Base Color'].links[0]; src = lk.from_socket; nt.links.remove(lk)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 8
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = amt; cr.color_ramp.elements[1].position = amt + .04
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['B'].default_value = (.2, .012, .01, 1)
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], mx.inputs['Factor'])
    nt.links.new(src, mx.inputs['A']); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    return m
if KIND == 'ghoul': bloody(GHOUL, .62, 7)   # 사람 몸(매끈한 큰 면): 문턱 높여 피 얼룩을 작고 적게
LIMB, THICK = {'skel': (BONE, 1.25), 'gob': (GOB, 2.0), 'ghoul': (GHOUL, 1.45), 'dknight': (PLATE, 2.1), 'lich': (BONE, 1.4), 'wraith': (BONE, 1.4), 'imp': (IMPS, 1.4)}[KIND]

def part(kind, loc, scale, m, parent=None, rot=(0, 0, 0), **kw):
    rot = kw.pop('rotation', rot)
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(m)
    if kind in ('uv_sphere', 'cylinder', 'cone', 'torus'): bpy.ops.object.shade_smooth()
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def pivot(name, loc, parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; sc.collection.objects.link(o)
    bpy.context.view_layer.update()   # 부모 위치 반영 후 역행렬(안 하면 머리가 엉뚱한 점을 중심으로 돌아 떠 보임)
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def bone(p0, p1, r, parent):
    r *= THICK
    """두 점 사이 뼈: 가는 원기둥 + 양끝 관절 혹"""
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; mid = (p0 + p1) / 2
    if KIND in ('gob', 'ghoul', 'dknight'):    # 근육형 팔다리: 위가 굵고 아래로 가늘어짐 (흑기사는 관절 판 추가)
        rod([p0 + d * t for t in (0, .25, .5, .75, 1)], r, LIMB, parent, radii=[1.05, 1.15, 1.0, .82, .75])
        part('uv_sphere', p0, (r * (1.15 if KIND == 'dknight' else .9),) * 3, LIMB, parent, segments=12, ring_count=8)   # 관절(살 팔다리는 굵기보다 작게: 틈만 메움)
        return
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
MHK = KIND in ('gob', 'ghoul', 'dknight', 'lich', 'wraith', 'imp')   # 살 있는 사람형 몬스터: MakeHuman 몸(CC0, mhbody.py) + 뼈대 → 도형 몸(레고 느낌) 대신
if MHK:
    TG = {'caucasian-male-young': 1., 'universal-male-young-maxmuscle-averageweight': {'gob': .3, 'ghoul': 0., 'dknight': .8, 'lich': 0., 'wraith': 0., 'imp': .25}[KIND], 'male-young-averagemuscle-averageweight-maxheight': .3}
    HEIGHT = {'gob': 1.9, 'ghoul': 1.9, 'dknight': 2.05, 'lich': 2.0, 'wraith': 1.85, 'imp': 1.75}[KIND]
    if SK0 == 'golem': HEIGHT = 2.3; TG['universal-male-young-maxmuscle-averageweight'] = 1.
    if SK0 == 'queen': HEIGHT = 2.25
    def MORPH(V, W):   # 고블린: 큰 머리·짧은 다리 / 구울: 앙상하게
        def jz(nm): ids = SK['joints'][nm]; return sum((V[i] for i in ids), Vector()) / len(ids)
        nz = jz('neck02____head').z; hz = jz('upperleg01.L____head').z; hc = jz('head____tail') * .5 + jz('head____head') * .5
        for v in V:
            if KIND == 'gob':
                if v.z > nz: v.xyz = hc + (v - hc) * 1.35
                v.z = v.z * .72 if v.z < hz else v.z - hz * .28
            if KIND in ('ghoul', 'lich', 'wraith') and v.z < nz: v.x *= .86; v.y *= .86
            if KIND == 'imp':   # 임프: 조금 큰 머리·짧은 다리·마른 몸
                if v.z > nz: v.xyz = hc + (v - hc) * 1.18
                elif v.z < nz: v.x *= .9; v.y *= .9
                v.z = v.z * .82 if v.z < hz else v.z - hz * .18
            if SK0 == 'golem':   # 원작 돌 골렘 비교(162): 짧고 굵은 다리, 아주 넓은 몸통·팔, 작고 처진 머리
                if v.z > nz: v.xyz = hc + (v - hc) * .8; v.z -= .12; v.y -= .08
                elif v.z >= hz: v.x *= 1.55; v.y *= 1.4
                else: v.x *= 1.35; v.y *= 1.3
                v.z = v.z * .74 if v.z < hz else v.z - hz * .26
    exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mhbody.py')).read())
def blob(balls, m, parent, rres=.02):
    """메타볼 덩어리 → 일반 메시로 변환(메타볼은 부모 회전을 렌더에서 제대로 못 따라감: 방향 2·3·6에서 머리가 떠 보였음). balls: (위치, 반지름, 늘림비)"""
    mb = bpy.data.metaballs.new('blob'); mb.resolution = mb.render_resolution = rres; mb.threshold = .6
    for loc, r, st in balls:
        e = mb.elements.new(); e.type = 'ELLIPSOID'; e.co = loc; e.radius = r; e.size_x, e.size_y, e.size_z = [1.5 * v for v in st]   # 측정: 지름 ≈ 1.14 × 반지름 × size
    o = bpy.data.objects.new(f'mb{len(bpy.data.metaballs)}x', mb); sc.collection.objects.link(o); mb.materials.append(m)
    bpy.context.view_layer.update()
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); o = bpy.context.object; bpy.ops.object.shade_smooth()
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def cloth(m, parent, w=.6, ln=1.05, nu=18, nv=10):
    """휘어 퍼지는 천 한 장(어깨에서 아래로 넓어지고 뒤로 흩날림, 아래 끝은 찢긴 톱니)"""
    import bmesh, random; rng = random.Random(5); bm = bmesh.new(); vs = []
    cut = [ln * (.78 + .22 * rng.random()) * (1 - .15 * abs(u / nu - .5)) for u in range(nu + 1)]
    for v in range(nv + 1):
        row = []
        for u in range(nu + 1):
            t = v / nv; a = (u / nu - .5); L = cut[u] * t
            x = a * w * (1 + t * .5); y = .17 + .1 * math.cos(a * math.pi) + t * .2 + .03 * math.sin(u * 1.7 + t * 4)
            row.append(bm.verts.new((x, y, 1.52 - L)))
        vs.append(row)
    for v in range(nv):
        for u in range(nu): bm.faces.new((vs[v][u], vs[v][u + 1], vs[v + 1][u + 1], vs[v + 1][u]))
    me = bpy.data.meshes.new('cloth'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new('cloth', me); sc.collection.objects.link(o)
    o.modifiers.new('s', 'SOLIDIFY').thickness = .012
    for pl in me.polygons: pl.use_smooth = True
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
          ((0, -.04, .88), .06, (1.6, .7, .6))], BONE, hip, rres=.2)                                               # 골반(한 덩어리)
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
          ((.09, -.11, 1.68), .07, (1, 1, .7)), ((0, -.13, 1.63), .08, (1.1, .8, .8)), ((0, .07, 1.73), .08, (1, 1, 1))], SKULL, head, rres=.2)  # 머리뼈(한 덩어리, 승인된 해골 모양 유지: 거친 렌더 해상도)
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
elif KIND == 'gob':   # 고블린 v2(고전풍): 큰 머리·긴 귀·매부리코, 배 나온 몸(메타볼), 가죽 조끼·허리천·뼈 목걸이
    if not MHK: blob([((0, .03, 1.25), .18, (1, .9, 1.05)), ((0, -.04, 1.1), .17, (1.05, 1, .9)), ((0, .05, 1.4), .14, (1.3, .8, .6))], GOB, chest)   # 몸통·배·어깨
    part('cube', (0, -.02, 1.27), (.025, .19, .24), LEATH, chest, rot=(0, R(38), 0))                   # 어깨에 비스듬히 맨 가죽띠
    part('torus', (0, -.02, 1.0), (.16, .14, .4), LEATH, hip, major_radius=1, minor_radius=.1)
    import random; rng = random.Random(3)
    for i in range(7):                                                                                # 찢긴 허리천
        ang = (i / 7) * 2 * math.pi; ln = rng.uniform(.1, .17)
        part('cube', (math.sin(ang) * .18, -math.cos(ang) * .15, .95 - ln), (.04, .007, ln), CLOTH, hip, rot=(R(rng.uniform(-8, 8)), 0, -ang))
    for k in range(7): part('cone', ((k - 3) * .045, -.19 + abs(k - 3) * .012, 1.44 - abs(k - 3) * .02), (1, 1, 1), BONE, chest, radius1=.012, radius2=.002, depth=.06, rotation=(R(170), 0, 0))  # 이빨 목걸이
    if not MHK: blob([((0, .0, 1.76), .17, (1, .95, .9)), ((0, -.1, 1.69), .1, (.9, .8, .7)), ((0, -.12, 1.63), .08, (1.1, .7, .6)),
          ((-.07, -.13, 1.79), .04, (1.2, .6, .5)), ((.07, -.13, 1.79), .04, (1.2, .6, .5))], GOB, head)   # 머리·주둥이·눈두덩
    part('cone', (0, -.21, 1.71), (1, 1, 1), GOB, head, radius1=.04, radius2=.008, depth=.13, rotation=(R(110), 0, 0))   # 매부리코
    for x in (-1, 1):
        part('cone', (x * .24, .02, 1.8), (1, .35, 1), GOB, head, radius1=.07, radius2=.004, depth=.36, rotation=(R(-10), R(x * 72), 0))   # 긴 귀
        part('uv_sphere', (x * .065, -.17, 1.755), (.032, .018, .024), RED, head)                      # 붉은 눈
        part('cone', (x * .05, -.19, 1.6), (1, 1, 1), BONE, head, radius1=.014, radius2=.002, depth=.05, rotation=(R(180), 0, 0))   # 송곳니
    part('cube', (0, -.19, 1.62), (.07, .012, .012), DARK, head)                                        # 입
elif KIND == 'ghoul':   # 구울 v2(고전풍): 앙상한 몸에 비치는 갈비뼈, 움푹한 얼굴, 긴 손톱, 해진 허리천, 초록 눈
    if not MHK: blob([((0, .03, 1.3), .15, (1, .75, 1.25)), ((0, .02, 1.05), .12, (1, .8, .9)), ((0, .05, 1.45), .13, (1.5, .7, .5))], GHOUL, chest)   # 앙상한 몸통
    for x in (-1, 1):
        for i in range(4):
            z = 1.4 - i * .07
            rod([(x * .03, -.06, z), (x * .12, -.09, z - .02), (x * .15, -.02, z - .04)], .012, GHOULD, chest, .7)   # 살갗 위로 불거진 갈비
    rod([(0, -.1, 1.45), (0, -.115, 1.3), (0, -.1, 1.18)], .014, GHOULD, chest, .6)
    part('torus', (0, -.01, .99), (.14, .12, .4), LEATH, hip, major_radius=1, minor_radius=.1)
    import random; rng = random.Random(11)
    for i in range(6):
        ang = (i / 6) * 2 * math.pi + .3; ln = rng.uniform(.1, .2)
        part('cube', (math.sin(ang) * .15, -math.cos(ang) * .13, .94 - ln), (.04, .006, ln), CLOTH, hip, rot=(R(rng.uniform(-10, 10)), 0, -ang))
    if not MHK: blob([((0, -.0, 1.76), .125, (1, 1.05, 1)), ((0, -.1, 1.68), .09, (.9, .8, .7)), ((0, -.11, 1.6), .08, (1, .8, .7))], GHOUL, head)   # 머리·광대·턱
    for x in (-1, 1):
        part('uv_sphere', (x * .055, -.15, 1.75), (.04, .03, .035), DARK, head)                         # 움푹한 눈
        part('uv_sphere', (x * .055, -.17, 1.75), (.016, .01, .016), mat('geye', 0, 0, emit=(.6, 1, .3)), head)
    part('cube', (0, -.17, 1.6), (.06, .012, .02), DARK, head)                                         # 벌린 입
    WOUND = mat('wound', (.18, .01, .01), (.45, .03, .02), .35, scale=20, bump=.3)
    for (wx, wy, wz, ww) in ((.08, -.12, 1.25, .05), (-.1, -.1, 1.1, .04), (.05, -.11, 1.0, .035), (-.03, -.13, 1.38, .03)):
        part('uv_sphere', (wx, wy, wz), (ww * 1.6, .018, ww * 2.2), WOUND, chest)                             # 썩은 상처·피
    for k in range(5): part('cone', ((k - 2) * .022, -.175, 1.625), (1, 1, 1), BONE, head, radius1=.008, radius2=.001, depth=.03, rotation=(R(180), 0, 0))
    for i in range(9): rod([((i - 4) * .025, .03, 1.84), ((i - 4) * .035, .12, 1.76), ((i - 4) * .04, .15, 1.58)], .012, HAIRG, head, .4)   # 성긴 머리칼
elif KIND == 'dknight':   # 타락한 근위병 v2(고전풍): 검은 판금(둥근 판·테두리), 뿔 투구, 붉은 눈구멍, 찢긴 붉은 망토, 큰 검
    if not MHK: blob([((0, .0, 1.32), .2, (1.15, .8, 1.1)), ((0, -.02, 1.1), .16, (1, .8, .8))], PLATE, chest)          # 흉갑
    if not MHK: rod([(0, -.17, 1.48), (0, -.19, 1.3), (0, -.16, 1.12)], .02, PLATE, chest, .7)                       # 흉갑 능선
    if SK0 != 'golem': part('torus', (0, .0, 1.02), (.19, .15, .3), GOLDD, chest, major_radius=1, minor_radius=.12)
    for k in range(4):                                                                                # 허리 판(겹)
        a_ = R(-60 + k * 40); part('cube', (math.sin(a_) * .19, -math.cos(a_) * .15, .86), (.07, .02, .1), PLATE, hip, rot=(R(10), 0, -a_))
    if not MHK: part('cylinder', (0, 0, .9), (.19, .15, .12), MAILD, hip, vertices=20)
    for x in (-1, 1):
        for k, z in enumerate((1.52, 1.44, 1.37)):                                                    # 겹 어깨판 + 가시
            if not MHK: part('uv_sphere', (x * (.27 + k * .02), 0, z), (.15 - k * .02, .13, .06), PLATE, chest, rot=(0, R(-x * (20 + k * 15)), 0))
        if SK0 != 'golem': part('cone', (x * .3, 0, 1.6), (1, 1, 1), PLATE, chest, radius1=.03, radius2=.002, depth=.14, rotation=(0, R(x * 25), 0))
    if SK0 != 'golem': cloth(CAPE, chest)                                                                                # 한 장으로 휘어 퍼진 찢긴 망토
    if SK0 != 'golem': part('uv_sphere', (0, .14, 1.5), (.3, .07, .05), CAPE, chest)
    if not MHK: blob([((0, .0, 1.76), .17, (1, 1.05, 1.1)), ((0, -.08, 1.68), .1, (1, .8, .8))], PLATE, head)          # 투구
    if not MHK: part('cube', (0, -.13, 1.72), (.12, .05, .1), PLATE, head, rot=(R(-8), 0, 0))                  # 평평한 얼굴 가리개
    if SK0 != 'golem': part('cube', (0, -.185, 1.75), (.09, .02, .012), DARK, head); part('cube', (0, -.185, 1.68), (.012, .02, .06), DARK, head)   # T자 틈
    for x in (-1, 1):
        part('uv_sphere', (x * .045, -.19, 1.75), (.018, .01, .01), RED, head)                       # 눈빛
    if SK0 != 'golem': rod([(0, -.12, 1.9), (0, .0, 2.0), (0, .14, 1.98), (0, .22, 1.88)], .035, GOLDD, head, .2)   # 뿔 대신 머리 위 볏(고유 실루엣)
if KIND in ('lich', 'wraith'):   # 잿빛 왕(리치: 해골 얼굴·왕관·지팡이) / 망령(두건·반투명 로브). 둘 다 떠다님
    lich = KIND == 'lich'
    ROBE = mat('robe', (.02, .08, .09), (.1, .3, .32), .8, scale=8, bump=.5) if SK0 == 'priest' else mat('robe', (.04, .05, .1), (.18, .24, .4), .7, scale=8, bump=.5) if SK0 == 'queen' else mat('robe', (.03, .03, .045), (.14, .13, .18), .9, scale=8, bump=.5) if lich else mat('robe', (.2, .26, .34), (.42, .5, .6), .7, scale=6, bump=.3)
    if not lich and SK0 == 'wraith':   # 망령: 원작 유령(581) 비교 — 비치고 은은히 빛나는 몸. 색은 고유(푸른 보라)
        bn = ROBE.node_tree.nodes['Principled BSDF']; bn.inputs['Alpha'].default_value = .38
        bn.inputs['Emission Color'].default_value = (.35, .4, .9, 1); bn.inputs['Emission Strength'].default_value = .45
    elif not lich: ROBE.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .72
    TRIMG = mat('trimg', (.4, .3, .1), (.75, .6, .25), .3, .9, scale=12, bump=.2)
    GLOW = mat('glow', 0, 0, emit=(.3, .9, 1) if SK0 in ('priest', 'queen') else (.4, 1, .5) if lich else (.6, .85, 1))
    for x in (-1, 1): part('uv_sphere', (x * .045, -.15, 1.75), (.022, .012, .016), GLOW, head)   # 빛나는 눈
    if lich and SK0 != 'priest':   # 왕관: 금 테 + 뾰족 장식
        part('torus', (0, -.01, 1.86), (.13, .13, .2), TRIMG, head, major_radius=1, minor_radius=.25)
        for k in range(8): a_ = k * math.pi / 4; part('cone', (math.sin(a_) * .13, -.01 - math.cos(a_) * .13, 1.93), (1, 1, 1), TRIMG, head, radius1=.025, radius2=.002, depth=.11)
WINGS = []
if KIND == 'imp':   # 뿔·빛나는 눈(머리), 박쥐 날개(등), 꼬리(엉덩이) — 옛 중심점 좌표로 만들고 graft 로 새 몸 뼈에 옮김
    IEYE = mat('ieye', 0, 0, emit=(1, .85, .2)); WINGM = mat('wing', (.16, .03, .02), (.4, .1, .06), .7, scale=6, bump=.3)
    for x in (-1, 1):
        rod([(x * .07, -.02, 1.84), (x * .14, .0, 1.97), (x * .16, .07, 2.08)], .045, HORN, head, .1)   # 뒤로 휜 뿔
        part('uv_sphere', (x * .045, -.15, 1.76), (.022, .012, .014), IEYE, head)
        w = pivot('wing' + ('l' if x > 0 else 'r'), (x * .1, .1, 1.42), chest); WINGS.append((w, x))
        me = bpy.data.meshes.new('wingm'); me.from_pydata([(x * .1, .1, 1.42), (x * .5, .22, 1.78), (x * .82, .28, 1.62), (x * .72, .22, 1.2), (x * .5, .2, 1.32), (x * .38, .16, 1.08)], [], [(0, 1, 2, 3, 4), (0, 4, 5)])
        me.materials.append(WINGM); wo = bpy.data.objects.new('wing', me); sc.collection.objects.link(wo); bpy.context.view_layer.update()
        wo.parent = w; wo.matrix_parent_inverse = w.matrix_world.inverted(); sd_ = wo.modifiers.new('s', 'SOLIDIFY'); sd_.thickness = .012
        rod([(x * .1, .1, 1.42), (x * .5, .22, 1.78), (x * .82, .28, 1.62)], .018, IMPS, w, .5)   # 날개 뼈
    rod([(0, .1, .92), (0, .35, .8), (0, .55, .62), (0, .66, .7)], .03, IMPS, hip, .3)   # 꼬리
    part('cone', (0, .7, .74), (1, .4, 1), IMPS, hip, radius1=.06, radius2=0, depth=.12, rotation=(R(-60), 0, 0))   # 꼬리 끝 화살촉
if SK0 in ('drown', 'golem', 'leech', 'queen'):   # 2장 장식(옛 중심점 좌표 → graft 로 새 몸에 붙음)
    SEA = mat('weed', (.04, .12, .04), (.15, .3, .1), .6, scale=8, bump=.4)
    import random as _r; _r.seed(7)
    if SK0 == 'drown':   # 어깨·허리에 늘어진 해초
        for k in range(10):
            x0 = _r.uniform(-.25, .25); z0 = _r.choice((1.45, 1.0)); y0 = _r.choice((-.14, .14))
            rod([(x0, y0, z0), (x0 * 1.05, y0 * 1.3, z0 - .18), (x0 * 1.1, y0 * 1.2, z0 - .4)], .03, SEA, chest if z0 > 1.2 else hip, .5)
    if SK0 == 'golem':   # 어깨·머리 이끼 덩이
        for k in range(14):
            x0 = _r.uniform(-.3, .3); part('uv_sphere', (x0, _r.uniform(-.15, .15), 1.42 + _r.uniform(0, .1)), (.12, .1, .06), SEA, chest)
        for k in range(5): part('uv_sphere', (_r.uniform(-.1, .1), _r.uniform(-.05, .08), 1.88), (.06, .05, .03), SEA, head)
        for sx in (-1, 1):   # 어깨·등 바위 덩이(몸을 더 육중하게)
            blob([((sx * .34, .02, 1.42), .2, (1.1, 1, .8)), ((sx * .2, .14, 1.3), .18, (1, .9, 1))], PLATE, chest)
        DK_ = mat('crev', (.02, .018, .012), (.12, .1, .07), .95, scale=8, bump=1.)
        for k in range(22):   # 몸통·허리 바위 혹(밝은 돌)과 틈(어두운 돌)·이끼 얼룩 → 원작처럼 얼룩진 바위 몸
            th = _r.uniform(0, 6.28); z0 = _r.uniform(.95, 1.5); rr = .3 if z0 > 1.15 else .25   # 넓힌 몸(MORPH ×1.5) 바깥에 보이게
            m_ = PLATE if k % 3 else (DK_ if k % 2 else SEA)
            part('uv_sphere', (math.cos(th) * rr, math.sin(th) * rr * .8, z0), (_r.uniform(.09, .14),) * 2 + (_r.uniform(.07, .1),), m_, chest if z0 > 1.15 else hip)
    if SK0 == 'leech':   # 등 지느러미·머리 볏
        for k in range(6): part('cone', (0, .14, 1.5 - k * .09), (.3, 1, 1), mat('fin', (.05, .2, .18), (.25, .55, .45), .3), chest, radius1=.07 - k * .006, radius2=.0, depth=.16, rotation=(R(-70), 0, 0))
        for k in range(3): part('cone', (0, .02 + k * .05, 1.9 - k * .02), (.3, 1, 1), mat('fin2', (.05, .2, .18), (.25, .55, .45), .3), head, radius1=.04, radius2=0, depth=.12, rotation=(R(-30), 0, 0))
    if SK0 == 'queen':   # 치마 밑에서 바닥으로 퍼지는 물 촉수
        TEN = mat('tent', (.03, .1, .14), (.15, .35, .42), .3, scale=8, bump=.3)
        for k in range(8):
            a_ = k * math.pi / 4 + .3; c_, s_ = math.cos(a_), math.sin(a_)
            rod([(c_ * .15, s_ * .15, .55), (c_ * .35, s_ * .35, .25), (c_ * .6, s_ * .6, .12), (c_ * .8, s_ * .75, .2)], .045, TEN, hip, .1)
L = {}
for s, x in ((('l', 1), ('r', -1)) if not MHK else ()):
    part('uv_sphere', (x * .25, 0, 1.47), (.08, .07, .06), LIMB, chest)                      # 어깨
    sh = pivot('sh_' + s, (x * .27, 0, 1.45), chest); L['sh_' + s] = sh
    bone((x * .28, 0, 1.42), (x * .29, 0, 1.08), .028, sh)
    el = pivot('el_' + s, (x * .29, 0, 1.08), sh); L['el_' + s] = el
    bone((x * .29, 0, 1.06), (x * .3, -.02, .8), .024, el)
    part('uv_sphere', (x * .3, -.03, .75), (.045, .05, .05), LIMB, el)                      # 손
    if KIND == 'dknight':
        part('cone', (x * .29, .04, 1.08), (1, .8, 1), PLATE, el, radius1=.07, radius2=.02, depth=.09, rotation=(R(85), 0, 0))   # 팔꿈치 판
        part('cone', (x * .3, -.01, .86), (1, 1, 1), PLATE, el, radius1=.065, radius2=.045, depth=.12)                          # 건틀릿 손목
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
    elif KIND in ('gob', 'ghoul'):
        part('uv_sphere', (x * .1, -.05, .05), (.06, .11, .035), LIMB, kn)
        for k in range(3): part('cone', (x * .1 + (k - 1) * .03, -.16, .04), (1, 1, 1), BONE, kn, radius1=.012, radius2=.001, depth=.05, rotation=(R(90), 0, 0))   # 발톱
    elif KIND == 'dknight':
        part('uv_sphere', (x * .1, -.07, .05), (.065, .14, .04), PLATE, kn)                       # 뾰족한 철靴
        part('cone', (x * .1, -.045, .47), (1, .7, 1), PLATE, kn, radius1=.085, radius2=.03, depth=.1, rotation=(R(-80), 0, 0))   # 무릎 판
        part('cylinder', (x * .1, 0, .3), (.075, .07, .1), PLATE, kn, vertices=16)                  # 정강이 판
        part('cylinder', (x * .1, 0, .7), (.085, .08, .12), PLATE, hp, vertices=16)                  # 허벅지 판
    else: part('cube', (x * .1, -.05, .05), (.05, .1, .035), LIMB, kn)                       # 발
    if KIND == 'skel': part('uv_sphere', (x * .1, -.045, .48), (.04, .025, .04), BONE, kn)   # 무릎뼈
if KIND == 'gob' and not MHK:   # 짧은 다리·팔, 큰 머리(땅딸막한 비율)
    for s_ in 'lr': L['hp_' + s_].scale = (1, 1, .7); L['sh_' + s_].scale = (1, 1, .8)
    head.scale = (1.22, 1.22, 1.22); chest.scale = (1.12, 1.05, 1)
sw = pivot('sword', (-.3, -.03, .75), None if MHK else L['el_r'])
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
    CLUB = mat('club', (.16, .09, .04), (.4, .26, .12), .85, scale=12, bump=.5)
    part('cone', (-.3, -.33, .76), (1, 1, 1), CLUB, sw, rot=(R(90), 0, 0), radius1=.035, radius2=.12, depth=.72, vertices=10)
    for k in range(9):
        a_ = k * 2.4; y = -.48 - (k % 3) * .09
        part('cone', (-.3 + math.cos(a_) * .11, y, .76 + math.sin(a_) * .11), (1, 1, 1), IRON, sw, radius1=.02, radius2=.001, depth=.1, rotation=(math.sin(a_) * -1.57, math.cos(a_) * 1.57, 0))   # 쇠 가시
    part('torus', (-.3, -.1, .76), (.04, .04, .04), LEATH, sw, major_radius=1, minor_radius=.3, rotation=(R(90), 0, 0))
elif KIND == 'lich':   # 지팡이 + 초록 구슬
    rod([(-.3, -.03, .1), (-.3, -.03, .75), (-.3, -.04, 1.5), (-.28, -.05, 1.62)], .022, mat('staff', (.06, .05, .04), (.2, .16, .12), .8, scale=12, bump=.4), sw, .9)
    part('uv_sphere', (-.3, -.05, 1.7), (.07, .07, .07), GLOW, sw)
elif KIND == 'dknight' and SK0 != 'golem':   # 큰 검
    part('cube', (-.3, -.8, .78), (.016, .74, .042), IRON, sw)                                        # 길고 가는 검 날
    part('cube', (-.3, -.8, .78), (.019, .68, .009), DARK, sw)                                         # 피 홈
    part('cone', (-.3, -1.58, .78), (.4, 1, 1), IRON, sw, radius1=.05, radius2=0, depth=.1, vertices=4, rotation=(R(90), 0, R(45)))
    part('cube', (-.3, -.06, .77), (.16, .03, .035), GOLDD, sw); part('uv_sphere', (-.3, .06, .77), (.035,) * 3, GOLDD, sw)   # 코등이·폼멜
    part('cylinder', (-.3, .0, .77), (.025, .025, .06), LEATH, sw, rot=(R(90), 0, 0))

if MHK:   # 옛 중심점에 붙인 장식(귀·코·눈·투구 볏·허리천·무기)을 새 몸의 뼈로 옮기고, 몸·옷·갑옷은 몸 껍질
    def graft(o, bn, old, new, s_=1.):
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix.Translation(new) @ Matrix.Scale(s_, 4) @ Matrix.Translation(-Vector(old)) @ mw
        M = o.matrix_world.copy(); o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bn; bpy.context.view_layer.update(); o.matrix_world = M; bpy.context.view_layer.update()
    hv = [V[i] for i in bodyv if RG.get(i) == 'head']; HCN = sum(hv, Vector()) / len(hv); HRAD = max(abs(v.x - HCN.x) for v in hv)
    graft(head, 'head', (0, -.03, 1.74), HCN, HRAD / {'gob': .2, 'ghoul': .125, 'dknight': .17, 'lich': .15, 'wraith': .15, 'imp': .15}[KIND])
    graft(chest, 'spine03', (0, 0, 1.3), Vector((0, 0, (WZ + SZ) / 2)))
    graft(hip, 'root', (0, 0, .95), Vector((0, 0, HZ + .04)))
    swb = bpiv('swb', 'wrist.R', HR); mw = sw.matrix_world.copy(); sw.matrix_world = Matrix.Translation(HR - Vector((-.3, -.03, .75))) @ mw
    bpy.context.view_layer.update(); sw.parent = swb; sw.matrix_parent_inverse = swb.matrix_world.inverted()
    mkmesh('skin', BF, ROBE if KIND == 'wraith' and SK0 == 'wraith' else {'gob': GOB, 'ghoul': GHOUL, 'dknight': MAILD, 'lich': SKULL, 'wraith': DARK, 'imp': IMPS}[KIND], 'body')
    if KIND in ('lich', 'wraith'):   # 긴 로브(바닥 아래까지 늘어져 다리 가림) + 두건(망령)
        mkmesh('robe', faces('torso', 'hips', 'uarm', 'forearm'), ROBE, 'body', off=.02)
        def drape(i, c, n):
            k = max(0, HZ - c.z); return Vector((c.x * (1 + k * 1.3), c.y * (1 + k * 1.1), c.z - k * .45))
        rb = mkmesh('skirt', FG['helper-skirt'], ROBE, 'body', off=.02, push=drape)
        tr = bpy.data.textures.new('rag', 'CLOUDS'); tr.noise_scale = .08
        dm = rb.modifiers.new('d', 'DISPLACE'); dm.texture = tr; dm.strength = .05; rb.modifiers.move(1, 0)
        if not lich or SK0 == 'priest': solid(mkmesh('hood', faces('head', cond=lambda v: v.y > HCN.y - .02 or v.z > EYE[0].z + .03), ROBE, 'body', off=.05), .015)   # 두건(망령·물의 사제)
        if lich: mkmesh('hem', [f for f in FG['helper-skirt'] if all(V[i].z > HZ - .06 for i in f)], TRIMG, 'body', off=.03, push=drape)   # 금 허리 장식
    if KIND == 'ghoul' and SK0 == 'ghoul':   # 원작 구울(28) 비교: 누런 살갗에 금빛 띠·붉은 천 (모양은 고유: 팔·정강이 띠 + 허리 붉은 천)
        GW = mat('gwrap', (.25, .17, .04), (.7, .52, .18), .45, .7, scale=18)
        mkmesh('bandA', faces('forearm', 'uarm', cond=lambda v: int(v.z * 14) % 2 == 0), GW, 'body', off=.012)
        mkmesh('bandL', faces('shin', cond=lambda v: int(v.z * 14) % 2 == 0), GW, 'body', off=.012)
        mkmesh('loin', faces('hips', 'thigh', cond=lambda v: v.z > HZ - .22), CLOTH, 'body', off=.016)
        mkmesh('sash', faces('torso', cond=lambda v: abs(v.x + (v.z - WZ) * .6) < .045), CLOTH, 'body', off=.014)   # 어깨에서 허리로 비스듬한 천
    if KIND == 'gob':   # 원작 고블린(245) 비교: 짙은 쇠 투구(귀는 밖으로)
        IRON = mat('ironh', (.03, .028, .03), (.16, .15, .15), .7, .5, scale=14, bump=.6)
        solid(mkmesh('helmg', faces('head', cond=lambda v: v.z > EYE[0].z + .045 and abs(v.x) < .09), IRON, 'body', off=.015), .01)
    if KIND == 'gob': mkmesh('vest', faces('torso', cond=lambda v: v.y > -.03 or abs(v.x) > .1), LEATH, 'body', off=.012)   # 앞이 트인 가죽 조끼
    if KIND == 'dknight':   # 검은 판금: 흉갑·큰 어깨판·건틀릿·다리 판금·투구
        solid(mkmesh('cuirass', faces('torso', cond=lambda v: v.z > WZ - .05), PLATE, 'body', off=.035))
        solid(mkmesh('pauldron', faces('torso', 'uarm', cond=lambda v: abs(v.x) > .11 and v.z > SZ - .16), PLATE, 'body', off=.075))
        solid(mkmesh('gauntlet', faces('forearm', 'hand'), PLATE, 'body', off=.02))
        solid(mkmesh('greave', faces('shin', 'foot', 'thigh'), PLATE, 'body', off=.025))
        solid(mkmesh('helm', faces('head', cond=lambda v: v.z > EYE[0].z - .14), PLATE, 'body', off=.035))
    hip, chest, head = PV((0, 0, .95)), PV(), PV()
    L = {k + s_: PV() for k in ('sh_', 'el_', 'hp_', 'kn_') for s_ in 'lr'}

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
    if KIND in ('skel', 'gob', 'ghoul', 'dknight') and anim != 'die':   # 고전풍 자세: 구부정한 등, 굽힌 무릎, 벌린 다리, 앞으로 든 검
        chest.rotation_euler.x += .12; head.rotation_euler.x -= .08; hip.location.z -= .03
        for s_, k in (('l', -1), ('r', 1)):
            L['hp_' + s_].rotation_euler.x -= .15; L['kn_' + s_].rotation_euler.x += .3; L['hp_' + s_].rotation_euler.y += k * .13
        if anim in ('idle', 'walk'): L['sh_r'].rotation_euler.x -= .15; L['el_r'].rotation_euler.x -= .3
        if KIND == 'ghoul':   # 더 구부정, 팔을 앞으로 늘어뜨림
            chest.rotation_euler.x += .33; head.rotation_euler.x -= .3     # 앞으로 달려드는 자세
            for s_ in 'lr': L['sh_' + s_].rotation_euler.x -= .65; L['el_' + s_].rotation_euler.x -= .25
            if anim == 'idle': L['hp_l'].rotation_euler.x -= .35; L['kn_l'].rotation_euler.x += .15; L['hp_r'].rotation_euler.x += .25
        if KIND == 'dknight':   # 곧은 등, 무게 실은 자세
            chest.rotation_euler.x += .08; head.rotation_euler.x -= .06     # 앞으로 숙여 위압감
            if anim in ('idle', 'walk'): sw.rotation_euler.x += .55              # 칼끝을 앞 아래로
            for s_, k in (('l', -1), ('r', 1)): L['hp_' + s_].rotation_euler.y += k * .08   # 넓게 벌린 다리
        if KIND == 'gob':   # 더 웅크림(짧고 다부져 보이게)
            chest.rotation_euler.x += .04; head.rotation_euler.x -= .1; hip.location.z -= .1 + .255   # 다리 0.7배만큼 내림 + 깊게 웅크림
            for s_ in 'lr': L['hp_' + s_].rotation_euler.x -= .3; L['kn_' + s_].rotation_euler.x += .55
            chest.rotation_euler.x += .1; head.rotation_euler.x -= .12
    return fall

if MHK:   # 옛 자세 함수 그대로 → 뼈 회전으로 옮김
    pose0 = pose
    def pose(anim, t):
        f = pose0(anim, t)
        P = {'root': hip.rotation_euler, 'spine03': chest.rotation_euler, 'head': head.rotation_euler}
        for k, b in BMAP.items():
            for s_, s2 in (('l', 'L'), ('r', 'R')): P[b + s2] = L[k + s_].rotation_euler
        for w_, x_ in WINGS: w_.rotation_euler = (0, x_ * -(.25 + .45 * math.sin(t * 2 * math.pi)) if anim in ('idle', 'walk') else 0, 0)   # 날갯짓
        if KIND in ('lich', 'wraith', 'imp') and anim != 'die':   # 떠다님: 다리는 모으고 몸을 띄워 위아래로 흔들림
            for k in ('hp_', 'kn_'):
                for s_, s2 in (('l', 'L'), ('r', 'R')): P[BMAP[k] + s2] = Euler((.1 if k == 'kn_' else 0, 0, 0))
            hip.location.z += .2 + .03 * math.sin(t * 2 * math.pi)
        arm.location.z = hip.location.z - .95 + (.255 if KIND == 'gob' else 0); setpose(P); return f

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
if os.environ.get('QUICK'): ANIMS = {'idle': [0], 'attack': [0]}   # 시험 렌더: 대기·공격 1장씩
for d in DIRS:
    for an, ts in ANIMS.items():
        for f, t in enumerate(ts):
            fall = pose(an, t); root.rotation_euler = (fall, 0, R(d * 45))
            root.location = Matrix.Rotation(R(d * 45), 3, 'Z') @ root.location
            sc.frame_set(1); sc.render.filepath = f'{OUT}/{an}_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
print('done', OUT)
