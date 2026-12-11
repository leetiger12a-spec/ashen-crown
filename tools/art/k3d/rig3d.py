# 생성 GLB 기사: 바닥판 제거 → 크기 1.86m → 뼈대(관절 좌표는 정면·측면 격자에서 잰 값) → 대리 메시 열 가중치 → 원본에 복사 → 동작 렌더
import bpy, bmesh, sys, math, os
from mathutils import Vector, Matrix, Quaternion
from mathutils.kdtree import KDTree
import json
a = sys.argv[sys.argv.index('--') + 1:]; cfgp, out = a[0], a[1]; os.makedirs(out, exist_ok=True)
CF = json.load(open(cfgp)); CD = os.path.dirname(os.path.abspath(cfgp)); glb = os.path.join(CD, CF['glb'])
MS = json.load(open(os.path.join(CD, CF['measure']))); MS['joints'].update(CF.get('joints', {}))   # 자동 측정 + 설정 덮어쓰기
[bpy.data.objects.remove(x) for x in list(bpy.data.objects)]; sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb); ob = [o for o in sc.objects if o.type == 'MESH'][0]
if CF.get('shield') and os.environ.get('FILL', '1') == '1':   # 방패 구멍 메우기(TRELLIS 생성 구멍 → 배경이 비침). 새 면 UV 는 꼭짓점이 원래 가진 UV
    _bm = bmesh.new(); _bm.from_mesh(ob.data); _uv = _bm.loops.layers.uv.active
    (_lo, _hi) = CF['shield']['boxes'][0]
    _in = lambda v: all(_lo[i] <= v.co[i] <= _hi[i] for i in range(3))
    _vuv = {}
    for f in _bm.faces:
        for l in f.loops: _vuv.setdefault(l.vert.index, l[_uv].uv.copy())
    _ed = [e for e in _bm.edges if e.is_boundary and _in(e.verts[0]) and _in(e.verts[1])]
    _r = bmesh.ops.holes_fill(_bm, edges=_ed, sides=400)
    for f in _r['faces']:
        for l in f.loops: l[_uv].uv = _vuv.get(l.vert.index, l[_uv].uv)
    print('shield holes filled', len(_r['faces'])); _bm.to_mesh(ob.data); _bm.free()
if os.environ.get('TEX'):   # 질감 교체(컨셉 투영 결과, tp/proj.py 의 newtex.npy: 높이×폭×4 float, 블렌더 픽셀 순서)
    import numpy as _np
    _b = next(n for n in ob.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE' and any(l.to_socket.name == 'Base Color' for l in n.outputs[0].links)).image
    if os.environ['TEX'].endswith('.png'):   # 저장소 보관본(tp/knight_tex.png, 8비트·위아래 정상 방향) → 블렌더 픽셀 순서
        _im = bpy.data.images.load(os.environ['TEX']); _im.colorspace_settings.name = 'Non-Color'
        _px = _np.empty(len(_im.pixels), _np.float32); _im.pixels.foreach_get(_px)
    else: _px = _np.load(os.environ['TEX']).astype(_np.float32).ravel()
    _b.pixels.foreach_set(_px); _b.update()
C0 = Vector((MS['cx'], MS['cy'], MS['floor'])); K = 1.86 / MS['height']
T0 = lambda p: (Vector(p) - C0) * K
LEG, HEAD, SLIM = (float(os.environ.get(k, CF.get(k, 1))) for k in ('LEG', 'HEAD', 'SLIM'))
HZ0 = (MS['joints']['hip'][2] - C0.z) * K; NZ0 = (MS['joints']['neck'][2] - C0.z) * K; CX, CY = 0., 0.   # 엉덩이·목 높이(1.86m 기준)
def F(p):   # 늘씬하게: 엉덩이 아래 LEG배, 몸 폭 SLIM배, 목 위 HEAD배(목 기준)
    p = Vector(p); x, y = CX + (p.x - CX) * SLIM, CY + (p.y - CY) * SLIM
    z = p.z * LEG if p.z < HZ0 else HZ0 * LEG + (p.z - HZ0)
    if p.z > NZ0:
        nz = HZ0 * LEG + (NZ0 - HZ0); x = CX + (p.x - CX) * HEAD; y = CY + (p.y - CY) * HEAD; z = nz + (p.z - NZ0) * HEAD
    return Vector((x, y, z))
T = lambda p: F(T0(p))
# 1 바닥판 제거
bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table(); seen = set(); kill = []
for v in bm.verts:
    if v.index in seen: continue
    st = [v]; seen.add(v.index); grp = []
    while st:
        x = st.pop(); grp.append(x)
        for e in x.link_edges:
            y = e.other_vert(x)
            if y.index not in seen: seen.add(y.index); st.append(y)
    zs = [g.co.z for g in grp]; xs = [g.co.x for g in grp]
    if max(zs) - min(zs) < .01 and max(xs) - min(xs) > .3: kill += grp; continue
    if max(zs) < C0.z + .015 * MS['height'] and len(grp) < 40: kill += grp            # 바닥 무늬·그림자 조각
    elif max(zs) < C0.z + .03 * MS['height']: kill += grp                              # 바닥판 테두리·조각(몸과 떨어진 낮은 덩어리, 크기 상관없이). 발은 몸에 붙어 있어 안 지워짐
kill = list(set(kill))
bmesh.ops.delete(bm, geom=kill, context='VERTS')
for v in bm.verts: v.co = T(v.co)
bm.to_mesh(ob.data); bm.free(); ob.data.update(); print('killed', len(kill))
if os.environ.get('DEC'):   # 실시간용 면 줄이기(비율, 예: .12)
    _m = ob.modifiers.new('dec', 'DECIMATE'); _m.ratio = float(os.environ['DEC']); bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='dec'); print('faces', len(ob.data.polygons))
# 2 뼈대
J = {k: T(v) for k, v in MS['joints'].items()}
ad = bpy.data.armatures.new('rig'); arm = bpy.data.objects.new('rig', ad); sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
BONES = [('hips', 'hip', 'spine', None), ('spine', 'spine', 'chest', 'hips'), ('chest', 'chest', 'neck', 'spine'), ('head', 'neck', 'head', 'chest')]
for s in 'LR':
    BONES += [('uarm.' + s, 'sh.' + s, 'el.' + s, 'chest'), ('farm.' + s, 'el.' + s, 'wr.' + s, 'uarm.' + s), ('hand.' + s, 'wr.' + s, 'ha.' + s, 'farm.' + s),
              ('thigh.' + s, 'hp.' + s, 'kn.' + s, 'hips'), ('shin.' + s, 'kn.' + s, 'an.' + s, 'thigh.' + s), ('foot.' + s, 'an.' + s, 'to.' + s, 'shin.' + s)]
for n, h, t, p in BONES:
    e = ad.edit_bones.new(n); e.head = J[h]; e.tail = J[t]; e.roll = 0
    if p: e.parent = ad.edit_bones[p]; e.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
# 3 가중치: 생성 메시는 속이 빈 껍질이라 열 가중치가 실패 → 뼈 선분까지 거리 기반(가까운 두 뼈 섞기)
from mathutils.geometry import intersect_point_line
SEG = [(n, J[h], J[t]) for n, h, t, p in BONES]
def dseg(p, a_, b_):
    q, f = intersect_point_line(p, a_, b_); f = min(1, max(0, f)); return (p - (a_ + (b_ - a_) * f)).length
for n, *_ in SEG: ob.vertex_groups.new(name=n)
INB = lambda p, b: all(T(b[0])[i] <= p[i] <= T(b[1])[i] for i in range(3))   # 상자 [최소 xyz, 최대 xyz](GLB 원좌표)
WB, SB = CF.get('weapon'), CF.get('shield'); PW = float(os.environ.get('PW', 6))
SWV = []   # 검 정점(무기 겹 분리용)
for v in ob.data.vertices:
    p = v.co
    if WB and any(INB(p, b) for b in WB['boxes']): w = {WB['bone']: 1.}; SWV.append(v.index)   # 무기: 손에 고정, 무기 겹으로 분리
    elif SB and any(INB(p, b) for b in SB['boxes']): w = {SB['bone']: 1.}   # 방패: 팔에 고정
    else:
        TOR = abs(p.x) < CF.get('torso_hw', .072) * K * SLIM and HZ0 * LEG < p.z < (MS['joints']['chest'][2] + .03 - C0.z) * K + HZ0 * (LEG - 1)   # 몸통 안쪽(가슴판·앞천)은 팔 뼈를 따르지 않음
        ds = sorted((dseg(p, a_, b_), n) for n, a_, b_ in SEG if not (TOR and n[:4] in ('uarm', 'farm', 'hand')))[:2]
        w = {n: 1 / (d + .01) ** PW for d, n in ds}; s_ = sum(w.values()); w = {k: x / s_ for k, x in w.items()}
    for k, x in w.items(): ob.vertex_groups[k].add([v.index], x, 'REPLACE')
ob.parent = arm; md = ob.modifiers.new('a', 'ARMATURE'); md.object = arm
SWO = None
if os.environ.get('LAYERS'):   # 무기 겹: 검 정점을 따로 떼어 내 렌더 두 번(몸만 / 검만, 몸은 가림막)
    SWO = ob.copy(); SWO.data = ob.data.copy(); sc.collection.objects.link(SWO); SS = set(SWV)
    for o_, keep in ((ob, False), (SWO, True)):   # 몸에선 검을, 검 사본에선 나머지를 지움
        bm = bmesh.new(); bm.from_mesh(o_.data); bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v.index in SS) != keep], context='VERTS'); bm.to_mesh(o_.data); bm.free(); o_.data.update()
    HOLD = bpy.data.materials.new('hold'); HOLD.use_nodes = True; nt = HOLD.node_tree; nt.nodes.clear()
    nt.links.new(nt.nodes.new('ShaderNodeHoldout').outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    OBM = [m for m in ob.data.materials]
    print('sword verts', len(SWV))
# 4 동작: 뼈마다 '선 자세 공간' 회전(축은 세계 x=앞뒤 끄덕, y=좌우 기울기, z=비틀기)
def setpose(R):
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'; B = pb.bone.matrix_local.to_3x3()
        q = R.get(pb.name, Quaternion()); pb.rotation_quaternion = (B.inverted() @ q.to_matrix() @ B).to_quaternion()
    bpy.context.view_layer.update()
WR0, WR1, WR2 = (float(os.environ.get(k, v)) for k, v in (('WR0', -60), ('WR1', -100), ('WR2', -85)))
X = lambda d: Quaternion((1, 0, 0), math.radians(d)); Y = lambda d: Quaternion((0, 1, 0), math.radians(d)); Z = lambda d: Quaternion((0, 0, 1), math.radians(d))
FALLX = [0.]
def pose(an, t):
    ph = 2 * math.pi * t; R = {}; arm.location.z = 0; FALLX[0] = 0.
    if an == 'idle':
        b = math.sin(ph); R = {'chest': X(-1.2 * b), 'uarm.L': X(2 * b), 'uarm.R': X(-2 * b), 'head': X(1 * b)}
    elif an == 'walk':
        s, c = math.sin(ph), math.cos(ph)
        R = {'thigh.L': X(-26 * s), 'thigh.R': X(26 * s), 'shin.L': X(38 * max(0, c)), 'shin.R': X(38 * max(0, -c)),
             'foot.L': X(-10 * s), 'foot.R': X(10 * s), 'uarm.L': X(16 * s), 'uarm.R': X(-10 * s), 'spine': Z(4 * s), 'chest': Z(-6 * s)}
        arm.location.z = -.025 * abs(s)
    elif an == 'atk':   # 큰 내려치기 8칸: 준비 → 크게 치켜들며 몸 뒤로 비틂 → 왼발 내디디며 내려침 → 낮게 마무리 → 복귀 (열쇠 자세 사이 부드럽게 보간)
        KF = [  # 위에서 수직 내려치기: t, 오른팔 들기, 팔꿈치 굽힘, 몸 비틀기, 허리 숙임(+앞), 왼다리 내딛기, 왼무릎, 오른다리 뒤로, 왼팔(방패)
            (0.00, -40, 30, 0, 0, -10, 8, 0, -10, WR0), (0.35, -175, 70, 5, -12, 0, 5, 5, -30, WR1), (0.50, -150, 35, 2, -4, -20, 12, 8, -22, WR1),
            (0.62, -70, 5, -3, 16, -38, 24, 15, -8, WR2), (0.75, -30, 0, -4, 24, -42, 28, 18, 0, WR2), (1.00, -38, 25, 0, 4, -12, 8, 2, -8, WR0)]   # 끝 값: 손목(칼날이 팔 방향을 따라 위·앞을 향하게)
        i = max(j for j in range(len(KF)) if KF[j][0] <= t) if t < 1 else len(KF) - 2
        p0, p1 = KF[i], KF[min(i + 1, len(KF) - 1)]; u = 0 if p1[0] == p0[0] else (t - p0[0]) / (p1[0] - p0[0]); u = u * u * (3 - 2 * u)
        k = [a0 + (a1 - a0) * u for a0, a1 in zip(p0[1:], p1[1:])]
        R = {'uarm.R': X(k[0]), 'farm.R': X(-k[1]), 'chest': Z(k[2]) @ X(-k[3] * .6), 'spine': Z(k[2] * .4) @ X(-k[3] * .4), 'hips': Z(k[2] * .25),
             'thigh.L': X(k[4]), 'shin.L': X(k[5]), 'thigh.R': X(k[6]), 'uarm.L': X(k[7]), 'head': X(k[3] * .3), 'hand.R': X(k[8])}
    elif an == 'cast':   # 시전 6칸(궁수·마법사): 모으기 → 두 팔 들어 올리기 → 앞으로 뻗기, 몸은 살짝 젖힘
        KF = [(0, -10, -10, 10, 10, 0), (.3, -60, -55, 40, 35, -6), (.6, -150, -140, 20, 20, -12), (1, -85, -80, 5, 5, -4)]   # t, 오른팔, 왼팔, 오른팔꿈치, 왼팔꿈치, 젖힘
        i = max(j for j in range(len(KF)) if KF[j][0] <= t) if t < 1 else len(KF) - 2
        p0, p1 = KF[i], KF[i + 1]; u = (t - p0[0]) / (p1[0] - p0[0]); u = u * u * (3 - 2 * u); k = [a0 + (a1 - a0) * u for a0, a1 in zip(p0[1:], p1[1:])]
        R = {'uarm.R': X(k[0]), 'uarm.L': X(k[1]), 'farm.R': X(-k[2]), 'farm.L': X(-k[3]), 'chest': X(k[4]), 'head': X(k[4] * .8)}
    elif an == 'hit':
        R = {'chest': X(10), 'spine': X(6), 'head': X(12), 'uarm.R': X(-15), 'uarm.L': X(-10)}
    elif an == 'die':   # 뒤로 쓰러짐: 무릎 꺾이며 몸 전체가 뒤로
        a_ = [35, 70, 88][min(2, int(t * 3))]; FALLX[0] = -math.radians(a_)
        R = {'thigh.L': X(-20 * a_ / 88), 'thigh.R': X(-30 * a_ / 88), 'shin.L': X(30 * a_ / 88), 'shin.R': X(40 * a_ / 88), 'uarm.L': X(-40 * a_ / 88), 'uarm.R': X(-60 * a_ / 88), 'head': X(-15 * a_ / 88)}
    setpose(R)
if os.environ.get('EXPORT'):   # 실시간 3D 시험용: 동작을 NLA 트랙으로 구워 GLB 내보내기(렌더 안 함)
    FPS = 24; sc.render.fps = FPS; arm.animation_data_create(); ob.animation_data_create()
    DUR = {'idle': 2.0, 'walk': 1.0, 'atk': 0.9, 'hit': 0.4, 'die': 0.9, 'cast': 0.8}
    for an in os.environ.get('ANIMS', 'idle,walk,atk,hit,die').split(','):
        arm.animation_data.action = None; n = max(2, int(DUR[an] * FPS)); loop = an in ('idle', 'walk')
        for f in range(n + 1):
            t = f / n
            if an == 'die': t = min(.999, t)
            pose(an, t % 1 if loop else min(t, .999)); arm.rotation_euler = (FALLX[0], 0, 0)
            for pb in arm.pose.bones: pb.keyframe_insert('rotation_quaternion', frame=f + 1)
            arm.keyframe_insert('location', frame=f + 1); arm.keyframe_insert('rotation_euler', frame=f + 1)
        act = arm.animation_data.action; act.name = an
        tr = arm.animation_data.nla_tracks.new(); tr.name = an; st = tr.strips.new(an, 1, act); arm.animation_data.action = None
    setpose({}); arm.location.z = 0; arm.rotation_euler = (0, 0, 0)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); arm.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.environ['EXPORT'], export_format='GLB', use_selection=True, export_animations=True,
        export_animation_mode='NLA_TRACKS', export_image_format='WEBP', export_image_quality=80, export_draco_mesh_compression_enable=False)
    print('exported', os.environ['EXPORT']); sys.exit(0)
# 5 렌더(게임 카메라: 30도 내려다봄, 정사영 2.9)
def light(rot, e, col):
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.data.color = col; l.rotation_euler = [math.radians(v) for v in rot]; sc.collection.objects.link(l)
LIT = os.environ.get('LIGHT', '1')
if LIT == '2':   # 입체감: 주광 강하게·보조광 약하게 + 뒤에서 테두리 빛 2개(카메라 쪽으로 비춤), 하늘빛 약하게
    light((45, 0, -40), 3.8, (1, .94, .85)); light((60, 0, 150), .55, (.75, .85, 1)); light((-58, 0, 35), 4.5, (1, .93, .8)); light((-58, 0, -35), 3.0, (.8, .9, 1))
else: light((45, 0, -40), 3.2, (1, .95, .88)); light((60, 0, 150), 1.0, (.8, .88, 1)); light((70, 0, 200), 1.2, (1, 1, 1))
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.55, .62, .75, 1); bg.inputs['Strength'].default_value = .35 if LIT == '2' else .6
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
BIG = os.environ.get('BIG')
if BIG: cam.data.ortho_scale = 2.3; cam.location = (0, -10, 10 * math.tan(math.radians(12)) + .95); cam.rotation_euler = (math.radians(78), 0, 0); sc.render.resolution_x = sc.render.resolution_y = 700
else:   # OS: 큰 동작이 칸 밖으로 안 나가게 넓힘(게임은 hero.ts 에서 같은 비율로 보정)
    cam.data.ortho_scale = float(os.environ.get('OS', 2.9)); cam.location = (0, -10, 10 * math.tan(math.radians(30)) + .95); cam.rotation_euler = (math.radians(60), 0, 0); sc.render.resolution_x = sc.render.resolution_y = int(os.environ.get('RES', 512))
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('SAMP', 32)); sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
AN = {'idle': 4, 'walk': int(os.environ.get('NW', 12)), 'atk': int(os.environ.get('NA', 12)), 'hit': 1, 'die': 3, 'cast': 6}   # 걷기·공격 12칸(부드럽게)
CT = [0, .1, .3, .6, .85, 1]   # 시전 칸 시각(게임 CAST_T 6칸, 시작·끝 촘촘히)
AN = {k: v for k, v in AN.items() if k in os.environ.get('ANIMS', CF.get('anims', 'idle,walk,atk,hit,die')).split(',')}
for d in [int(x) for x in os.environ.get('DIRS', '1').split(',')]:
    for an, nf in AN.items():
        for f in range(nf):
            pose(an, CT[f] if an == 'cast' else f / nf); arm.rotation_euler = (FALLX[0], 0, math.radians(d * 45)); sc.frame_set(1)
            if SWO:
                SWO.hide_render = True; sc.render.filepath = f'{out}/body_{an}_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
                SWO.hide_render = False
                for i in range(len(OBM)): ob.data.materials[i] = HOLD
                sc.render.filepath = f'{out}/w_{an}_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
                for i, m in enumerate(OBM): ob.data.materials[i] = m
            else:
                sc.render.filepath = f'{out}/{an}_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
print('done')
