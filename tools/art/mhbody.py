# MakeHuman 기본 몸(CC0, tools/art/mh) → 블렌더 몸·뼈대·껍질 도구. hero.py·skeleton.py 가 exec 로 불러 씀
# 미리 정할 것: TG(체형 변형 이름→세기), HEIGHT(키), sc·pivot·mat. 선택: MORPH(V, W), SKIN, LAYER
if 'LAYER' not in globals(): LAYER = {}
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
for tn, tw_ in TG.items():
    for ln in mhopen(tn + '.target'):
        if ln[0] in '#\n': continue
        i, dx, dy, dz = ln.split(); i = int(i); VS[i][0] += float(dx) * tw_; VS[i][1] += float(dy) * tw_; VS[i][2] += float(dz) * tw_
bodyv = sorted({i for f in FG['body'] for i in f})
ys = [VS[i][1] for i in bodyv]; S = HEIGHT / (max(ys) - min(ys)); y0 = min(ys)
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
if 'MORPH' in globals(): MORPH(V, W)   # 종류별 체형 변형(다리 길이·머리 크기 등), 뼈 만들기 전에
def jpos(nm): ids = SK['joints'][nm]; return sum((V[i] for i in ids), Vector()) / len(ids)
root = globals().get('root') or pivot('root', (0, 0, 0))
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
tmp = mkmesh('tmp', [f for g, fs in FG.items() if not g.startswith('joint') for f in fs], globals().get('SKIN') or mat('mhtmp', (.5, .5, .5), (.6, .6, .6)), 'tmp')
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
class PV:   # 옛 중심점 자리표시: 자세 함수가 쓰는 회전·위치만 보관 → 뼈 회전으로 옮김
    def __init__(s, loc=(0, 0, 0)): s._r = Euler(); s._l = Vector(loc)
    rotation_euler = property(lambda s: s._r, lambda s, v: setattr(s, '_r', Euler(v)))
    location = property(lambda s: s._l, lambda s, v: setattr(s, '_l', Vector(v)))
BMAP = {'sh_': 'upperarm01.', 'el_': 'lowerarm01.', 'hp_': 'upperleg01.', 'kn_': 'lowerleg01.'}
