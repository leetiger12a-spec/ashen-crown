# 주인공(기사·궁수·마법사) 렌더링: 겹(layer)별로 따로 렌더 → 게임에서 장비 색을 입힌다
#   body: 피부·망토·장식(색 고정) / armor: 회색 렌더(갑옷 색 곱하기) / w0..w3: 무기 단계별(무기 색 곱하기)
# 몸: MakeHuman 기본 몸(CC0, tools/art/mh) + 뼈대, 옷·갑옷은 몸 껍질. 다른 겹은 holdout(투명 구멍)으로 가려 앞뒤 가림이 맞는다. 외부 에셋 없음
# 실행: <bpy 파이썬> tools/art/hero.py -- <출력폴더> <knight|archer|mage> [크기px] [방향목록|all]
import bpy, bmesh, math, sys, os, json
from mathutils import Vector, Matrix, Euler, Quaternion
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:]
OUT, CLS = a[0], a[1]; SIZE = int(a[2]) if len(a) > 2 else 128
DIRS = [int(x) for x in a[3].split(',')] if len(a) > 3 and a[3] != 'all' else list(range(8))
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; R = math.radians
LAYER = {}   # 객체 이름 → 겹

def mat(name, c1, c2, rough=.6, metal=0., scale=10., bump=.3, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Base Color'].default_value = (*emit, 1); b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 4; return m
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .12   # 틈·겹친 곳을 어둡게 → 판금 이음새가 또렷
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .08
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(ao.outputs['AO'], mr.inputs['Value'])
    nt.links.new(cr.outputs['Color'], mx.inputs['A']); nt.links.new(mr.outputs['Result'], mx.inputs['B']); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

CAPE = {'knight': ((.02, .04, .14), (.06, .1, .32)), 'archer': ((.2, .4, .1), (.4, .65, .22)), 'mage': ((.25, .16, .6), (.45, .32, .85))}[CLS]
SKIN = mat('skin', (.62, .45, .35), (.78, .58, .46), .88, scale=8, bump=.1)
HAIR = mat('hair', (.12, .08, .05), (.25, .16, .1), .7, scale=30)
BOOT = mat('boot', (.12, .08, .05), (.26, .17, .1), .7, scale=14)
CLOTH = mat('cloth', *CAPE, .9, scale=20, bump=.6)   # 천: 촘촘한 결(원작 게임 화면의 거친 질감)
GOLD = mat('gold', (.6, .42, .12), (.95, .75, .3), .3, .9, scale=20)
# 회색 겹(게임에서 색 곱하기): 밝은 회색 + 미세 요철
ARM = mat('armor', (.78, .78, .78), (.95, .95, .95), .35 if CLS == 'knight' else .75, .8 if CLS == 'knight' else 0., scale=16, bump=.3)
WEP = mat('wep', (.7, .7, .7), (.9, .9, .9), .3, .85, scale=20, bump=.1)
NAVY = mat('navy', (.02, .03, .08), (.06, .08, .18), .92, scale=30, bump=.7)          # 요정: 짙은 남색 윗옷(원작 참고 화면)
WHITE = mat('white', (.62, .62, .66), (.86, .86, .9), .92, scale=30, bump=.6)       # 요정 소매·앞판, 마법사 로브
DARK = mat('dark', (.03, .03, .04), (.09, .08, .09), .9, scale=30, bump=.6)         # 요정 바지
BLOND = mat('blond', (.55, .42, .16), (.9, .78, .42), .6, scale=40)                  # 요정 금발
CREAM = mat('cream', (.62, .56, .42), (.9, .85, .7), .92, scale=30, bump=.6)          # 마법사 로브: 크림색(공식 직업 그림 참고)
WOOD = mat('wood', (.6, .6, .6), (.78, .78, .78), .7, scale=14, bump=.2)   # 활·지팡이도 회색 → 무기 색

def part(kind, loc, scale, m, parent, layer, rot=(0, 0, 0), **kw):
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted(); LAYER[o.name] = layer; return o
def pivot(name, loc, parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; sc.collection.objects.link(o); bpy.context.view_layer.update()
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def seg(p0, p1, r0, r1, m, parent, layer):
    p0, p1 = Vector(p0), Vector(p1); dv = p1 - p0
    o = part('cone', (p0 + p1) / 2, (1, 1, 1), m, parent, layer, vertices=14, radius1=r0, radius2=r1, depth=dv.length)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dv.normalized()); return o

MAIL = mat('mail', (.18, .18, .2), (.42, .42, .45), .45, .9, scale=120, bump=1.0)   # 사슬 갑옷(색 고정, 몸 겹)
def plate(loc, scale, parent, rot=(0, 0, 0), m=None, layer='armor', lv=2):   # 둥글린 판(가장자리 각이 살아 있는 상자)
    o = part('cube', loc, scale, m or ARM, parent, layer, rot=rot); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .45; bv.segments = 3; bv.limit_method = 'NONE'
    sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sd.render_levels = lv; return o
def lathe(p0, p1, prof, m, parent, layer, ey=1., n=16, lv=2):
    # prof: [(축 거리, 반지름)] 축 밖(음수·길이 초과)까지 두면 둥근 끝이 이음새를 덮는다. ey: 앞뒤 납작 비율
    p0, p1 = Vector(p0), Vector(p1); dv = p1 - p0
    me = bpy.data.meshes.new('lathe'); bm = bmesh.new(); rings = []
    for d, r in prof:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / n), r * ey * math.sin(2 * math.pi * k / n), d)) for k in range(n)])
    for ra, rb in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((ra[k], ra[(k + 1) % n], rb[(k + 1) % n], rb[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('lathe', me); sc.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sd.render_levels = lv
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dv.normalized()); o.location = p0
    o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted(); LAYER[o.name] = layer; return o
def limb(p0, p1, r0, r1, m, parent, layer, bulge=.15, ey=1.):
    # 굵은 쪽이 불룩하고 끝으로 가늘어지는 팔다리, 양 끝은 둥글게 겹침
    L = (Vector(p1) - Vector(p0)).length
    pr = [(-r0 * .8, r0 * .3), (-r0 * .45, r0 * .82), (0, r0), (L * .3, max(r0, r1) * (1 + bulge)), (L * .75, r1 * 1.05), (L, r1), (L + r1 * .45, r1 * .82), (L + r1 * .8, r1 * .3)]
    return lathe(p0, p1, pr, m, parent, layer, ey=ey)
def band(z, r, h, m, parent, layer, ey=.75, x=0, y=0):   # 납작한 띠(허리띠·팔목): 도넛 대신
    return lathe((x, y, z - h / 2), (x, y, z + h / 2), [(0, r * .96), (h * .15, r), (h * .85, r), (h, r * .96)], m, parent, layer, ey=ey, lv=1)
# ── 사람 체형: MakeHuman 기본 몸(CC0, tools/art/mh) + 뼈대 → 옷·갑옷은 몸을 부풀린 껍질(뼈대 따라 같이 휨)
import gzip
from mathutils.kdtree import KDTree
MH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mh')
def mhopen(f): return gzip.open(os.path.join(MH, f + '.gz'), 'rt')
VS, FG, grp = [], {}, None   # 정점, 무리별 면
for ln in mhopen('base.obj'):
    if ln.startswith('v '): VS.append([float(t) for t in ln.split()[1:4]])
    elif ln.startswith('g '): grp = ln.split()[1]
    elif ln.startswith('f '): FG.setdefault(grp, []).append([int(t.split('/')[0]) - 1 for t in ln.split()[1:]])
TG = {'caucasian-male-young': 1., 'universal-male-young-maxmuscle-averageweight': {'knight': .55, 'archer': .25, 'mage': .1}[CLS], 'male-young-averagemuscle-averageweight-maxheight': .3}
for tn, tw_ in TG.items():
    for ln in mhopen(tn + '.target'):
        if ln[0] in '#\n': continue
        i, dx, dy, dz = ln.split(); i = int(i); VS[i][0] += float(dx) * tw_; VS[i][1] += float(dy) * tw_; VS[i][2] += float(dz) * tw_
bodyv = sorted({i for f in FG['body'] for i in f})
ys = [VS[i][1] for i in bodyv]; S = 1.93 / (max(ys) - min(ys)); y0 = min(ys)
V = [Vector((x * S, -z * S, (y - y0) * S)) for x, y, z in VS]   # MH(y 위, +z 앞) → 블렌더(z 위, -y 앞), 발바닥 z=0
SK = json.load(mhopen('default.mhskel')); WT = json.load(mhopen('default_weights.mhw'))['weights']
W = {}   # 정점 → {뼈: 가중치}
for bn, lst in WT.items():
    for i, w in lst: W.setdefault(i, {})[bn] = w
kd = KDTree(len(bodyv))
for k, i in enumerate(bodyv): kd.insert(V[i], i)
kd.balance()
for g, fs in FG.items():   # 가중치 없는 보조 껍질(치마·타이츠·머리)은 가장 가까운 몸 정점을 따름
    for f in fs:
        for i in f:
            if i not in W: W[i] = W[kd.find(V[i])[2]]
def jpos(nm): ids = SK['joints'][nm]; return sum((V[i] for i in ids), Vector()) / len(ids)
root = pivot('root', (0, 0, 0))
arm = bpy.data.objects.new('arm', bpy.data.armatures.new('arm')); sc.collection.objects.link(arm); arm.parent = root
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for bn, b in SK['bones'].items():
    eb = arm.data.edit_bones.new(bn); eb.head = jpos(b['head']); eb.tail = jpos(b['tail'])
for bn, b in SK['bones'].items():
    if b['parent']: arm.data.edit_bones[bn].parent = arm.data.edit_bones[b['parent']]
bpy.ops.object.mode_set(mode='OBJECT')
DEPTH = {}
def depth(bn): p = SK['bones'][bn]['parent']; return 0 if not p else 1 + depth(p)
for bn in SK['bones']: DEPTH[bn] = depth(bn)
def setpose(P):   # P: 뼈 → (x, y, z) 회전(부모가 움직인 틀 기준, 옛 중심점 회전과 같은 뜻: x 음수 = 앞으로)
    for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    for bn in sorted(P, key=lambda b: DEPTH[b]):
        pb = arm.pose.bones[bn]; par = pb.parent
        Pd = par.matrix @ par.bone.matrix_local.inverted() if par else Matrix.Identity(4)
        Mi = Pd @ pb.bone.matrix_local; h = Mi.translation; Pr = Pd.to_3x3().normalized()
        r = P[bn]; Rm = r.to_matrix() if hasattr(r, 'to_matrix') else Euler(r).to_matrix()
        pb.matrix = Matrix.Translation(h) @ (Pr @ Rm @ Pr.inverted()).to_4x4() @ Matrix.Translation(-h) @ Mi
        bpy.context.view_layer.update()
def mkmesh(name, faces, m, layer, off=0., push=None, vco=None):
    # faces: 전역 정점 번호 면 목록. off: 법선 방향으로 부풀림(껍질). push(i, co) → 추가 이동
    ids = sorted({i for f in faces for i in f}); lo = {i: k for k, i in enumerate(ids)}
    me = bpy.data.meshes.new(name); co = [(vco or V)[i] for i in ids]
    me.from_pydata(co, [], [[lo[i] for i in f] for f in faces]); me.update()
    if off or push:
        nrm = [v.normal.copy() for v in me.vertices]
        for k, v in enumerate(me.vertices):
            c = v.co + nrm[k] * off
            if push: c = push(ids[k], c, nrm[k])
            v.co = c
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    for k, i in enumerate(ids):
        for bn, w in W.get(i, {}).items():
            vg = o.vertex_groups.get(bn) or o.vertex_groups.new(name=bn); vg.add([k], w, 'REPLACE')
    o.parent = arm; md = o.modifiers.new('a', 'ARMATURE'); md.object = arm
    LAYER[o.name] = layer; return o
# 팔 내리기(기본 몸은 A자세) → 그 자세를 새 기본으로
for s in ('L', 'R'):
    ua = arm.data.bones['upperarm01.' + s]; d = (ua.tail_local - ua.head_local).normalized()
    tgt = Vector((.2 if s == 'L' else -.2, .02, -1)).normalized()
    globals().setdefault('FIX', {})['upperarm01.' + s] = d.rotation_difference(tgt)
    for fg in (2, 3, 4, 5):   # 손가락 말아 쥐기(펴진 손 → 주먹)
        for k, ang in ((1, 1.2), (2, 1.4), (3, 1.0)):
            fb = arm.data.bones[f'finger{fg}-{k}.' + s]; d2 = (fb.tail_local - fb.head_local).normalized(); nrm = Vector((-1 if s == 'L' else 1, -.3, 0)).normalized()
            FIX[fb.name] = Quaternion(d2.cross(nrm).normalized(), ang)
tmp = mkmesh('tmp', [f for g, fs in FG.items() if not g.startswith('joint') for f in fs], SKIN, 'tmp')
setpose(FIX); dg = bpy.context.evaluated_depsgraph_get(); ev = tmp.evaluated_get(dg).to_mesh()
ids = sorted({i for g, fs in FG.items() if not g.startswith('joint') for f in fs for i in f})
for k, i in enumerate(ids): V[i] = ev.vertices[k].co.copy()
tmp.evaluated_get(dg).to_mesh_clear(); LAYER.pop(tmp.name); bpy.data.objects.remove(tmp)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.armature_apply(); bpy.ops.object.mode_set(mode='OBJECT')
for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
bpy.context.view_layer.update()
# 몸 부위: 정점마다 가장 큰 가중치 뼈 → 부위
def region(bn):
    for key, rg in (('finger', 'hand'), ('metacarpal', 'hand'), ('wrist', 'hand'), ('lowerarm', 'forearm'), ('upperarm', 'uarm'), ('shoulder', 'torso'), ('clavicle', 'torso'), ('breast', 'torso'), ('spine0', 'torso'),
                    ('pelvis', 'hips'), ('root', 'hips'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'foot')):
        if bn.startswith(key): return rg
    return 'head'
RG = {i: region(max(W[i], key=W[i].get)) for i in bodyv if i in W}
BF = FG['body']
def faces(*rgs, cond=None):
    return [f for f in BF if any(RG.get(i) in rgs for i in f) and (cond is None or all(cond(V[i]) for i in f))]   # any: 부위 경계 구멍 방지
def bpos(bn, tail=False): b = arm.data.bones[bn]; return (b.tail_local if tail else b.head_local).copy()
mage, archer, knight = CLS == 'mage', CLS == 'archer', CLS == 'knight'
def bpiv(name, bn, loc):   # 뼈에 붙은 중심점(무기·장식용)
    o = bpy.data.objects.new(name, None); sc.collection.objects.link(o); o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bn
    bpy.context.view_layer.update(); o.matrix_world = Matrix.Translation(loc); bpy.context.view_layer.update(); return o
# 기준 높이(뼈 위치)
c0 = bpos('root'); 
for v in V: v.x -= c0.x; v.y -= c0.y
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for eb in arm.data.edit_bones: eb.head.x -= c0.x; eb.head.y -= c0.y; eb.tail.x -= c0.x; eb.tail.y -= c0.y
bpy.ops.object.mode_set(mode='OBJECT')
KZ = bpos('lowerleg01.L').z; AZ = bpos('foot.L').z; HZ = bpos('upperleg01.L').z; WZ = bpos('spine04').z; EZ = bpos('lowerarm01.L').z; RZ = bpos('wrist.L').z; SZ = bpos('upperarm01.L').z
EYE = [sum((V[i] for i in {i for f in FG[g] for i in f}), Vector()) / len({i for f in FG[g] for i in f}) for g in ('joint-l-eye', 'joint-r-eye')]
HR = (bpos('wrist.R') + bpos('finger3-1.R')) / 2; HL = (bpos('wrist.L') + bpos('finger3-1.L')) / 2
FL = (bpos('lowerarm01.L') + bpos('wrist.L')) / 2
print('levels', 'knee', KZ, 'ankle', AZ, 'hip', HZ, 'waist', WZ, 'elbow', EZ, 'wrist', RZ, 'sh', SZ, 'eye', EYE[0], 'HR', HR)
def solid(o, t=.008): sd = o.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = t; sd.offset = 1; return o
mkmesh('skin', BF, SKIN, 'body')
hp_ = bpiv('headb', 'head', bpos('head'))
for e in EYE: part('uv_sphere', e + Vector((0, -.004, 0)), (.011, .009, .011), mat('eye', (.05, .05, .08), (.1, .1, .15)), hp_, 'body')
HC = HAIR if knight else BLOND
tf = bpy.data.textures.new('hairn', 'CLOUDS'); tf.noise_scale = .05
def scalp(o_off, low):   # 머리카락: 머리 윗부분·뒷부분을 부풀리고 거칠게
    hc = (bpos('head') + bpos('head', True)) / 2
    o = mkmesh('hair', faces('head', cond=lambda v: v.z > EYE[0].z + .03 or (v.y > hc.y + .01 and v.z > low)), HC, 'body', off=o_off)
    dm = o.modifiers.new('d', 'DISPLACE'); dm.texture = tf; dm.strength = .012; o.modifiers.move(len(o.modifiers) - 1, 0); return o
if knight:
    scalp(.016, EYE[0].z - .1)   # 목덜미까지 오는 짙은 머리(공식 직업 그림)
    mkmesh('mail', faces('torso', 'hips', 'uarm', 'thigh'), MAIL, 'body', off=.01)
    solid(mkmesh('cuirass', faces('torso', cond=lambda v: v.z > WZ - .03), ARM, 'armor', off=.03))
    solid(mkmesh('pauldron', faces('torso', 'uarm', cond=lambda v: abs(v.x) > .11 and v.z > SZ - .14), ARM, 'armor', off=.055))   # 크고 둥근 어깨판
    solid(mkmesh('tasset', faces('hips', 'thigh', 'torso', cond=lambda v: HZ - .1 < v.z < WZ - .02), ARM, 'armor', off=.035))
    solid(mkmesh('gauntlet', faces('forearm', 'hand'), ARM, 'armor', off=.016))
    solid(mkmesh('greave', faces('shin', 'foot'), ARM, 'armor', off=.02))
    solid(mkmesh('knee', faces('thigh', 'shin', cond=lambda v: abs(v.z - KZ) < .055 and v.y < -.0), ARM, 'armor', off=.032))
    mkmesh('mailskirt', [f for f in FG['helper-skirt'] if all(V[i].z > KZ + .1 for i in f)], MAIL, 'body', off=.004)
    mkmesh('tabard', [f for f in FG['helper-skirt'] if all(V[i].z > KZ - .02 and abs(V[i].x) < .075 and V[i].y < 0 for i in f)], CLOTH, 'body', off=.02)
    TRIM = mat('trim', (.03, .05, .2), (.08, .12, .38), .5, .3, scale=12)   # 남색 테두리(공식 직업 그림: 흰 판금 + 남색 선 + 금 장식)
    mkmesh('trim1', faces('torso', cond=lambda v: WZ - .03 < v.z < WZ + .05), TRIM, 'body', off=.04)                    # 가슴판 아랫단
    mkmesh('trim2', faces('torso', 'uarm', cond=lambda v: abs(v.x) > .11 and SZ - .16 < v.z < SZ - .1), TRIM, 'body', off=.063)   # 어깨판 아랫단
    mkmesh('trim3', faces('torso', cond=lambda v: abs(v.x) < .018 and v.y < 0 and v.z > WZ + .05), GOLD, 'body', off=.04)     # 가슴 가운데 금 줄
    mkmesh('belt', faces('torso', 'hips', cond=lambda v: abs(v.z - WZ + .06) < .022), GOLD, 'body', off=.042)            # 금 허리띠
    solid(mkmesh('cuisse', faces('thigh', cond=lambda v: KZ + .06 < v.z < HZ - .06), ARM, 'armor', off=.026))           # 허벅지 판금
    mkmesh('trim4', faces('shin', cond=lambda v: abs(v.z - KZ + .06) < .03), TRIM, 'body', off=.024)                    # 정강이판 윗단
    hb = bpiv('hairb', 'head', bpos('head'))
    lathe(bpos('head') + Vector((0, .08, .08)), bpos('head') + Vector((0, .1, -.2)), [(0, .075), (.12, .08), (.24, .055), (.28, .015)], HAIR, hb, 'body', ey=.55)   # 뒤로 묶어 늘어진 짙은 머리
elif archer:
    scalp(.016, EYE[0].z - .1)
    mkmesh('tunic', faces('torso', 'hips', 'uarm'), NAVY, 'body', off=.01)
    mkmesh('coat', [f for f in FG['helper-skirt'] if all(V[i].z > KZ - .08 for i in f)], NAVY, 'body', off=.006)
    mkmesh('coathem', [f for f in FG['helper-skirt'] if all(KZ - .08 < V[i].z < KZ - .04 for i in f)], WHITE, 'body', off=.012)   # 코트 밑단 흰 선
    mkmesh('gtrim', faces('torso', cond=lambda v: abs(abs(v.x) - .055) < .008 and v.y < -.03), GOLD, 'body', off=.02)     # 앞판 양옆 금 선
    mkmesh('panel', faces('torso', 'hips', cond=lambda v: abs(v.x) < .05 and v.y < -.04), WHITE, 'body', off=.018)
    mkmesh('sleeve', faces('forearm'), WHITE, 'body', off=.008)
    mkmesh('legs', faces('thigh', 'shin'), DARK, 'body', off=.005)
    solid(mkmesh('bracer', faces('forearm', cond=lambda v: v.z < (EZ + RZ) / 2), ARM, 'armor', off=.022))
    solid(mkmesh('boot', faces('foot', 'shin', cond=lambda v: v.z < AZ + .34), ARM, 'armor', off=.02))   # 무릎 아래까지 긴 장화
    solid(mkmesh('belt', faces('torso', 'hips', cond=lambda v: abs(v.z - WZ + .02) < .028), ARM, 'armor', off=.028))
    hb = bpiv('hairb', 'head', bpos('head'))
    lathe(bpos('head') + Vector((0, .09, .1)), bpos('head') + Vector((0, .12, -.22)), [(0, .07), (.15, .075), (.4, .055), (.52, .015)], BLOND, hb, 'body', ey=.55)   # 뒤로 늘어진 긴 머리
    for x in (-1, 1): part('cone', EYE[0] * Vector((0, 1, 1)) + Vector((x * .085, .06, .0)), (1, 1, 1), SKIN, hb, 'body', radius1=.016, radius2=.002, depth=.08, rot=(0, R(x * 70), R(x * 20)))   # 뾰족 귀
    qb = bpiv('quivb', 'spine03', bpos('spine03'))
    part('cylinder', bpos('spine03') + Vector((-.08, .14, .05)), (.06, .06, .2), BOOT, qb, 'body', rot=(R(15), R(-15), 0))   # 화살통
else:
    scalp(.016, EYE[0].z - .12)
    mkmesh('robe', faces('torso', 'hips', 'uarm', 'forearm'), CREAM, 'body', off=.008)
    def flare(i, c, n):   # 로브 자락: 아래로 갈수록 퍼짐
        k = max(0, (HZ - c.z)) * .35; return Vector((c.x * (1 + k * 1.6), c.y * (1 + k * 1.3), c.z))
    sk = mkmesh('skirt', FG['helper-skirt'], CREAM, 'body', off=.012, push=flare)
    tw2 = bpy.data.textures.new('robe', 'WOOD'); tw2.wood_type = 'BANDNOISE'; tw2.noise_scale = .1
    dm = sk.modifiers.new('d', 'DISPLACE'); dm.texture = tw2; dm.strength = .02; sk.modifiers.move(1, 0)
    mkmesh('gold', faces('torso', cond=lambda v: abs(v.x) < .03 and v.y < -.04), GOLD, 'body', off=.024)
    mkmesh('front', [f for f in FG['helper-skirt'] if all(abs(V[i].x) < .045 and V[i].y < 0 for i in f)], ARM, 'armor', off=.02, push=flare)
    SKZ = min(V[i].z for f in FG['helper-skirt'] for i in f)
    mkmesh('hem', [f for f in FG['helper-skirt'] if all(V[i].z < SKZ + .06 for i in f)], GOLD, 'body', off=.018, push=flare)   # 금색 밑단
    mkmesh('hem2', [f for f in FG['helper-skirt'] if all(SKZ + .1 < V[i].z < SKZ + .12 for i in f)], GOLD, 'body', off=.018, push=flare)   # 두 번째 금 줄
    mkmesh('side', [f for f in FG['helper-skirt'] if all(abs(abs(V[i].x) - .075) < .01 and V[i].y < 0 for i in f)], GOLD, 'body', off=.016, push=flare)   # 앞자락 양옆 금 줄
    mkmesh('scuff', faces('forearm', cond=lambda v: abs(v.z - RZ - .07) < .012), GOLD, 'body', off=.032)                 # 소매 금 테
    solid(mkmesh('cuff', faces('forearm', 'hand', cond=lambda v: v.z < RZ + .06 and v.z > RZ - .02), ARM, 'armor', off=.03))
    solid(mkmesh('belt', faces('torso', 'hips', cond=lambda v: abs(v.z - WZ + .02) < .028), ARM, 'armor', off=.03))
    mkmesh('shoe', faces('foot'), BOOT, 'body', off=.01)
    nb = bpiv('collb', 'neck01', bpos('neck01'))
    lathe(bpos('neck01') + Vector((0, .01, -.02)), bpos('neck01') + Vector((0, .01, .08)), [(0, .1), (.1, .085)], CREAM, nb, 'body', ey=.9, lv=1)   # 높은 깃
    hb = bpiv('hairb', 'head', bpos('head'))
    lathe(bpos('head') + Vector((0, .07, .08)), bpos('head') + Vector((0, .08, -.1)), [(0, .085), (.12, .095), (.18, .08), (.2, .02)], BLOND, hb, 'body', ey=.6)   # 어깨까지 오는 머리
if knight:   # 망토
    cb = bpiv('capeb', 'spine03', bpos('spine03'))
    by = max(v.y for i, v in enumerate(V) if RG.get(i) == 'torso') + .05
    cp = part('cube', (0, by, (SZ + KZ) / 2 - .05), (.22, .015, (SZ - KZ) / 2 + .02), CLOTH, cb, 'body', rot=(R(7), 0, 0))
    cs_ = cp.modifiers.new('s', 'SUBSURF'); cs_.levels = cs_.render_levels = 3; tw = bpy.data.textures.new('fold', 'WOOD'); tw.wood_type = 'BANDNOISE'; tw.noise_scale = .25
    dsp = cp.modifiers.new('d', 'DISPLACE'); dsp.texture = tw; dsp.strength = .025; dsp.direction = 'Y'
# 무기(오른손) — 단계별 겹 w0..w3
hx, hy, hz = HR
wp = pivot('wep', HR, bpiv('wepb', 'wrist.R', HR))
if knight:
    for i, L in enumerate((.18, .26, .31, .34)):   # 게임 wlen 18/26/31/34 에 맞춘 길이 단계
        bl = L * 2.4
        w_ = .018 + i * .003   # 날: 끝으로 가늘어지는 납작한 칼날(두께 x, 너비 z)
        lathe((hx, hy - .04, hz + .02), (hx, hy - .04 - bl, hz + .02), [(0, w_), (bl * .8, w_ * .85), (bl, .002)], WEP, wp, f'w{i}', ey=2.2, n=8, lv=1)
        lathe((hx - .08 - i * .01, hy - .04, hz + .01), (hx + .08 + i * .01, hy - .04, hz + .01), [(0, .012), (.02, .02), (.14 + i * .02, .02), (.16 + i * .02, .012)], WEP, wp, f'w{i}', n=8, lv=1)   # 코등이
    sb = bpiv('shb', 'lowerarm01.L', FL)
    sh_o = lathe(FL + Vector((.06, 0, 0)), FL + Vector((.13, 0, 0)), [(0, .17), (.012, .18), (.035, .155), (.06, .07), (.07, .0)], ARM, sb, 'armor', n=24)   # 방패: 세로로 긴 볼록 방패
    sh_o.scale = (1.4, 1, 1); bpy.context.view_layer.update()
elif archer:   # 활: 왼손, 회색(무기 색)
    lx, ly, lz = HL
    bw = pivot('bow', HL, bpiv('bowb', 'wrist.L', HL))
    bend = lambda t: ly - .03 + .13 * t * t - .25 * max(0, abs(t) - .8) ** 2 * 5   # 손잡이는 손에, 끝은 몸 쪽으로 휘고 마지막만 바깥으로(리커브)
    cu = bpy.data.curves.new('bowc', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .028; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); P = [(-1 + k / 12) for k in range(25)]; sp.points.add(len(P) - 1)
    for k, t in enumerate(P): sp.points[k].co = (lx, bend(t), lz + t * .7, 1)
    bo = bpy.data.objects.new('bow_w0', cu); sc.collection.objects.link(bo); cu.materials.append(WOOD)
    bo.parent = bw; bo.matrix_parent_inverse = bw.matrix_world.inverted(); LAYER[bo.name] = 'w0'
    seg((lx, bend(-1), lz - .7), (lx, bend(1), lz + .7), .004, .004, mat('str', (.9, .9, .85), (1, 1, .95)), bw, 'body')
else:   # 지팡이 + 구슬
    seg((hx, hy - .03, hz - .62), (hx, hy - .03, hz + .73), .025, .02, WOOD, wp, 'w0')
    part('uv_sphere', (hx, hy - .03, hz + .8), (.07, .07, .07), WEP, wp, 'w0')
class PV:   # 옛 중심점 자리표시: 자세 함수가 쓰는 회전·위치만 보관 → 뼈 회전으로 옮김
    def __init__(s, loc=(0, 0, 0)): s._r = Euler(); s._l = Vector(loc)
    rotation_euler = property(lambda s: s._r, lambda s, v: setattr(s, '_r', Euler(v)))
    location = property(lambda s: s._l, lambda s, v: setattr(s, '_l', Vector(v)))
hip, chest, head = PV((0, 0, .95)), PV(), PV()
J = {k + s: PV() for k in ('sh_', 'el_', 'hp_', 'kn_') for s in 'lr'}
BMAP = {'sh_': 'upperarm01.', 'el_': 'lowerarm01.', 'hp_': 'upperleg01.', 'kn_': 'lowerleg01.'}

def pose0(an, t):
    for o in [hip, chest, head, wp, *J.values(), *([bw] if archer else [])]: o.rotation_euler = (0, 0, 0)
    hip.location = (0, 0, .95); s = math.sin(t * 2 * math.pi)
    J['sh_l'].rotation_euler.x = -.25; J['el_l'].rotation_euler.x = -.6 if knight else -.3
    if knight and an != 'atk': wp.rotation_euler.x = 1.1   # 칼끝을 앞 아래로
    if mage and an != 'atk': wp.rotation_euler.x = 1.0 if an == 'idle' else 0   # 굽힌 팔에도 지팡이는 세워서
    if an == 'idle':
        chest.rotation_euler = (.04 + s * .02, 0, .12); head.rotation_euler = (.06, 0, -.08); hip.rotation_euler = (0, .03, -.06); hip.location.z = .945 - abs(s) * .006
        J['sh_r'].rotation_euler.x = -.12 + s * .03; J['el_r'].rotation_euler.x = -.35; J['el_l'].rotation_euler.x += .15   # 팔을 몸 가까이 내림(원작 게임 화면: 기란 마을)
        J['hp_l'].rotation_euler = (-.12, -.04, 0); J['kn_l'].rotation_euler.x = .14; J['hp_r'].rotation_euler = (.06, .04, 0); J['kn_r'].rotation_euler.x = .05   # 바로 선 자세에 한 발만 살짝 앞(공식 직업 그림)
    elif an == 'walk':
        J['hp_l'].rotation_euler.x = -s * .5; J['hp_r'].rotation_euler.x = s * .5
        J['kn_l'].rotation_euler.x = max(0, s) * .8; J['kn_r'].rotation_euler.x = max(0, -s) * .8
        J['sh_r'].rotation_euler.x = -s * .35; J['sh_l'].rotation_euler.x = -.25 + s * .2
        hip.location.z = .95 + abs(math.cos(t * 2 * math.pi)) * .03; chest.rotation_euler = (.1, 0, s * .12); hip.rotation_euler.z = -s * .08; head.rotation_euler.x = .08
    elif an == 'atk':   # t 0→1: 치켜들기 → 내려치기(기사), 시위 당기기(궁수), 지팡이 들기(마법사)
        if knight:
            J['sh_r'].rotation_euler.x = -2.7 + t * 2.4; J['el_r'].rotation_euler.x = -.4 * (1 - t); wp.rotation_euler.x = .8 * (1 - t)
            chest.rotation_euler = (-.1 + t * .3, 0, -.3 + t * .6); J['hp_r'].rotation_euler.x = .3 * t; J['hp_l'].rotation_euler.x = -.3 * t
        elif archer:
            J['sh_l'].rotation_euler.x = -1.5; J['el_l'].rotation_euler.x = 0; J['sh_r'].rotation_euler.x = -1.5; J['el_r'].rotation_euler.x = -1.2 * (1 - t) - .2
            chest.rotation_euler.z = -.4; bw.rotation_euler.x = 1.5   # 팔을 들어도 활은 세워서(원작)
        else:
            J['sh_r'].rotation_euler.x = -1.2 - t * .9; J['sh_l'].rotation_euler.x = -1.0 - t * .5; chest.rotation_euler.x = -.1
def pose(an, t):
    pose0(an, t)
    P = {'root': hip.rotation_euler, 'spine03': chest.rotation_euler, 'head': head.rotation_euler}
    for k, b in BMAP.items():
        for s, s2 in (('l', 'L'), ('r', 'R')): P[b + s2] = J[k + s].rotation_euler
    arm.location.z = hip.location.z - .95; setpose(P)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.9
cam.location = (0, -10, 10 * math.tan(R(30)) + .95); cam.rotation_euler = (R(60), 0, 0)
def light(kind, rot, energy, col):
    l = bpy.data.objects.new(kind, bpy.data.lights.new(kind, 'SUN')); l.data.energy = energy; l.data.color = col
    l.rotation_euler = [R(v) for v in rot]; sc.collection.objects.link(l)
light('key', (45, 0, -65), 4.8, (1, .93, .8)); light('sun', (45, 0, 140), .8, (1, .95, .85)); light('rim', (65, 0, 200), .9, (.7, .8, 1))   # 몬스터와 같은 고전풍 조명(06-graphics 17장)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.7, .72, .75, 1); bg.inputs['Strength'].default_value = .15
sc.view_settings.view_transform = 'Standard'
sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE * 2;   # 2배로 렌더 → 묶을 때 선명하게 줄임
sc.render.image_settings.file_format = 'PNG'
bpy.context.view_layer.update(); o = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
layers = sorted(set(LAYER.values())); WMAX = max(l for l in layers if l.startswith('w'))
json.dump({'size': SIZE, 'ax': o.x, 'ay': 1 - o.y, 'layers': layers}, open(f'{OUT}/meta.json', 'w'))
ANIMS = {'idle': [i / 4 for i in range(4)], 'walk': [i / 4 for i in range(4)], 'atk': [0, .33, .66, 1]}
objs = [ob for ob in sc.objects if ob.name in LAYER]
for d in DIRS:
    root.rotation_euler = (0, 0, R(d * 45))
    for an, ts in ANIMS.items():
        for f, t in enumerate(ts):
            pose(an, t); sc.frame_set(1)
            for ly in layers:
                for ob in objs:
                    l2 = LAYER[ob.name]; ob.is_holdout = l2 != ly
                    ob.hide_render = l2.startswith('w') and l2 != ly and (ly.startswith('w') or l2 != WMAX)   # 무기 단계끼리 안 겹치게, 몸·갑옷 겹엔 가장 긴 무기만 가림용
                sc.render.filepath = f'{OUT}/{ly}_{an}_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
print('done', OUT)
