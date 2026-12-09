# 주인공(기사·궁수·마법사) 렌더링: 겹(layer)별로 따로 렌더 → 게임에서 장비 색을 입힌다
#   body: 피부·망토·장식(색 고정) / armor: 회색 렌더(갑옷 색 곱하기) / w0..w3: 무기 단계별(무기 색 곱하기)
# 몸: MakeHuman 기본 몸(CC0, tools/art/mh) + 뼈대, 옷·갑옷은 몸 껍질. 다른 겹은 holdout(투명 구멍)으로 가려 앞뒤 가림이 맞는다. 외부 에셋 없음
# 실행: <bpy 파이썬> tools/art/hero.py -- <출력폴더> <knight|archer|mage> [크기px] [방향목록|all]
import bpy, bmesh, math, sys, os, json
from mathutils import Vector, Matrix, Euler, Quaternion
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:]
OUT, CLS = a[0], a[1]; SIZE = int(a[2]) if len(a) > 2 else 128
LORD = CLS == 'lord'; CLS = 'knight' if LORD else CLS   # 군주: 기사 몸·판금 바탕 + 진홍 망토·금 머리띠(고유 색 조합)
DIRS = [int(x) for x in a[3].split(',')] if len(a) > 3 and a[3] != 'all' else list(range(8))
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; R = math.radians
NPCS = ('merchant', 'smith', 'keeper', 'guard', 'scholar', 'dwarf', 'woman', 'woman2', 'villager')
FEM = ('woman', 'woman2')
LAYER = {}   # 객체 이름 → 겹

def mat(name, c1, c2, rough=.6, metal=0., scale=10., bump=.3, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Base Color'].default_value = (*emit, 1); b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 4; return m
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = float(os.environ.get('HDETAIL', 6))
    k = float(os.environ.get('HRAMP', 1))   # 재질 색 폭(1=그대로, 작을수록 중간색으로 모아 색 수 감소)
    c1, c2 = [tuple(m_ + (c - m_) * k for c, m_ in zip(cc, [(x + y) / 2 for x, y in zip(c1, c2)])) for cc in (c1, c2)]
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .12   # 틈·겹친 곳을 어둡게 → 판금 이음새가 또렷
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .08
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(ao.outputs['AO'], mr.inputs['Value'])
    nt.links.new(cr.outputs['Color'], mx.inputs['A']); nt.links.new(mr.outputs['Result'], mx.inputs['B']); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

CAPE = {'knight': ((.02, .04, .14), (.06, .1, .32)), 'archer': ((.2, .4, .1), (.4, .65, .22)), 'mage': ((.25, .16, .6), (.45, .32, .85)), 'merchant': ((.08, .14, .07), (.2, .3, .16))}['merchant' if CLS in NPCS else CLS]
if LORD: CAPE = ((.18, .01, .02), (.42, .03, .05))   # 군주 진홍
SKIN = mat('skin', (.62, .45, .35), (.78, .58, .46), .88, scale=8, bump=.1)
HAIR = mat('hair', (.12, .08, .05), (.25, .16, .1), .7, scale=30)
BOOT = mat('boot', (.12, .08, .05), (.26, .17, .1), .7, scale=14)
CLOTH = mat('cloth', *CAPE, .9, scale=20, bump=.6)   # 천: 촘촘한 결(원작 게임 화면의 거친 질감)
GOLD = mat('gold', (.6, .42, .12), (.95, .75, .3), .3, .9, scale=20)
# 회색 겹(게임에서 색 곱하기): 밝은 회색 + 미세 요철
ARM = mat('armor', (.74, .72, .67), (.93, .91, .86), .3, .55, scale=16, bump=.15) if os.environ.get('HCOL') and CLS == 'knight' else mat('armor', (.72, .76, .86) if CLS == 'knight' else (.78, .78, .78), (.9, .93, 1) if CLS == 'knight' else (.95, .95, .95), .35 if CLS == 'knight' else .75, .8 if CLS == 'knight' else 0., scale=16, bump=.3)
WEP = mat('wep', (.7, .7, .7), (.9, .9, .9), .3, .85, scale=20, bump=.1)
NAVY = mat('navy', (.1, .14, .32), (.22, .3, .55), .8, scale=30, bump=.3)          # 요정: 짙은 남색 윗옷(원작 참고 화면)
WHITE = mat('white', (.7, .7, .74), (.88, .88, .92), .85, scale=30, bump=.2)       # 요정 소매·앞판, 마법사 로브
DARK = mat('dark', (.08, .08, .1), (.2, .19, .22), .85, scale=30, bump=.4)         # 요정 바지
BLOND = mat('blond', (.55, .42, .16), (.9, .78, .42), .6, scale=40)                  # 요정 금발
CREAM = mat('cream', (.66, .62, .52), (.86, .83, .74), .85, scale=30, bump=.15)          # 마법사 로브: 크림색(공식 직업 그림 참고)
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

MAIL = mat('mail', (.05, .06, .08) if os.environ.get('HCOL') else (.18, .18, .2), (.16, .17, .2) if os.environ.get('HCOL') else (.42, .42, .45), .45, .9, scale=120, bump=1.0)   # 사슬 갑옷(색 고정, 몸 겹)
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
TG = {'caucasian-male-young': 1., 'universal-male-young-maxmuscle-averageweight': {'knight': .2, 'archer': 0., 'mage': 0., 'merchant': .1, 'smith': .8, 'keeper': .05, 'guard': .4, 'scholar': 0., 'dwarf': .7, 'woman': 0., 'woman2': 0., 'villager': .15}[CLS], 'male-young-averagemuscle-averageweight-maxheight': .3}
if CLS in FEM: TG = {'caucasian-female-young': 1.}   # 여성 몸(CC0 변형, tools/art/mh)
HEIGHT = 1.72 if CLS in FEM else 1.5 if CLS == 'dwarf' else 1.86
def MORPH(V, W):   # 원작 게임 화면(마을 화면 속 플레이어)처럼 가늘고 다리 길게: 목 아래 폭 88%, 엉덩이 아래 8% 늘림
    def jz(nm): ids = SK['joints'][nm]; return sum(V[i].z for i in ids) / len(ids)
    nz = jz('neck02____head'); hz = jz('upperleg01.L____head')
    for v in V:
        if CLS == 'dwarf':   # 난쟁이 창고지기(원작 기란 마을 창고지기 비교: 작고 다부짐): 넓은 몸·큰 머리·짧은 다리
            hc = Vector((0, 0, nz + .12))
            if v.z > nz: v.xyz = hc + (v - hc) * 1.15
            else: v.x *= 1.25; v.y *= 1.2
            v.z = v.z * .72 if v.z < hz else v.z - hz * .28
            continue
        if v.z < nz: v.x *= .88; v.y *= .9
        v.z = v.z * 1.08 if v.z < hz else v.z + hz * .08
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mhbody.py')).read())
mage, archer, knight, merchant = CLS == 'mage', CLS == 'archer', CLS == 'knight', CLS in NPCS; NPC = CLS
mkmesh('skin', [f for f in BF if not (knight and any(RG.get(i) == 'foot' for i in f))], SKIN, 'body')
hp_ = bpiv('headb', 'head', bpos('head'))
for e in EYE: part('uv_sphere', e + Vector((0, -.004, 0)), (.011, .009, .011), mat('eye', (.05, .05, .08), (.1, .1, .15)), hp_, 'body')
HC = (mat('grey', (.3, .3, .3), (.55, .55, .55), .8, scale=30) if CLS == 'scholar' else HAIR) if knight or merchant else BLOND
tf = bpy.data.textures.new('hairn', 'CLOUDS'); tf.noise_scale = .05
def scalp(o_off, low):   # 머리카락: 머리 윗부분·뒷부분을 부풀리고 거칠게
    hc = (bpos('head') + bpos('head', True)) / 2
    o = mkmesh('hair', faces('head', cond=lambda v: v.z > EYE[0].z + .03 or (v.y > hc.y + .01 and v.z > low)), HC, 'body', off=o_off)
    dm = o.modifiers.new('d', 'DISPLACE'); dm.texture = tf; dm.strength = .012; o.modifiers.move(len(o.modifiers) - 1, 0); return o
if knight:
    scalp(.016, EYE[0].z - .1)   # 목덜미까지 오는 짙은 머리(공식 직업 그림)
    if os.environ.get('HHELM', '0') == '1':   # 노르만식 투구: 둥근 정수리 + 코가리개
        hv = [v for i, v in enumerate(V) if RG.get(i) == 'head']
        top = max(v.z for v in hv); hx_ = sum(v.x for v in hv) / len(hv); hy_ = (min(v.y for v in hv) + max(v.y for v in hv)) / 2
        hr = (max(v.x for v in hv) - min(v.x for v in hv)) / 2 + .016; ry = (max(v.y for v in hv) - min(v.y for v in hv)) / 2 + .016
        z0 = EYE[0].z + .012; H = top + .02 - z0
        lathe((hx_, hy_, z0), (hx_, hy_, top + .03), [(-.012, hr * .97), (0, hr), (H * .45, hr * .985), (H * .78, hr * .8), (H * .95, hr * .42), (H + .012, 0)], ARM, hp_, 'armor', ey=ry / hr, n=24)
        band(z0 + .006, hr + .005, .022, ARM, hp_, 'armor', ey=(ry + .005) / (hr + .005), x=hx_, y=hy_)   # 이마 띠
        plate((hx_, hy_ - ry - .006, z0 - .03), (.009, .006, .045), hp_, lv=1)   # 코가리개
    mkmesh('mail', faces('torso', 'hips', 'uarm', 'thigh'), MAIL, 'body', off=.01)
    def gtrim(nm, fl, off):   # 판 가장자리(경계 정점에 닿은 면 한 줄)를 금으로
        from collections import Counter
        ec = Counter(tuple(sorted((f[k], f[(k + 1) % len(f)]))) for f in fl for k in range(len(f)))
        bv = {i for e, c in ec.items() if c == 1 for i in e}
        return mkmesh(nm, [f for f in fl if any(i in bv for i in f)], GOLD, 'body', off=off)
    TRIMS = [('cuirass', faces('torso', cond=lambda v: v.z > WZ - .03), .041), ('pauldron', faces('torso', 'uarm', cond=lambda v: abs(v.x) > .1 and v.z > SZ - .13), .051),
             ('tasset', faces('hips', 'thigh', 'torso', cond=lambda v: HZ - .1 < v.z < WZ - .02), .046), ('cuisse', faces('thigh', cond=lambda v: KZ + .06 < v.z < HZ - .06), .037)]
    if os.environ.get('HCOL'):
        for nm, fl, off in TRIMS: gtrim(nm + '_g', fl, off)
    solid(mkmesh('cuirass', faces('torso', cond=lambda v: v.z > WZ - .03), ARM, 'armor', off=.03))
    solid(mkmesh('pauldron', faces('torso', 'uarm', cond=lambda v: abs(v.x) > .1 and v.z > SZ - .13), ARM, 'armor', off=.04))   # 크고 둥근 어깨판
    solid(mkmesh('tasset', faces('hips', 'thigh', 'torso', cond=lambda v: HZ - .1 < v.z < WZ - .02), ARM, 'armor', off=.035))
    solid(mkmesh('gauntlet', faces('hand'), DARK, 'body', off=.012))   # 가죽 장갑
    for sd_ in 'LR':
        sg = 1 if sd_ == 'L' else -1
        def rad(rg, z0, z1):   # 해당 높이 구간 단면의 중심·반지름
            vs = [v for i, v in enumerate(V) if RG.get(i) == rg and v.x * sg > 0 and z0 < v.z < z1]
            cx = sum(v.x for v in vs) / len(vs); cy = sum(v.y for v in vs) / len(vs)
            return cx, cy, max(((v.x - cx) ** 2 + (v.y - cy) ** 2) ** .5 for v in vs)
        k_, a_ = bpos('lowerleg01.' + sd_), bpos('foot.' + sd_)
        lb = bpiv('legb' + sd_, 'lowerleg01.' + sd_, k_)
        cx0, cy0, r0 = rad('shin', k_.z - .14, k_.z - .06); cx1, cy1, r1 = rad('shin', a_.z + .03, a_.z + .09)
        limb((cx0, cy0, k_.z - .03), (cx1, cy1, a_.z + .02), r0 + .014, r1 + .014, ARM, lb, 'armor', bulge=.06, ey=1.)   # 정강이 판금(매끈한 통)
        band(a_.z + .035, r1 + .022, .022, TRIM if False else ARM, lb, 'armor', ey=1., x=cx1, y=cy1)
        fb = bpiv('footb' + sd_, 'foot.' + sd_, a_)
        fv = [v for i, v in enumerate(V) if RG.get(i) == 'foot' and v.x * sg > 0]
        lo_ = Vector([min(v[k] for v in fv) for k in range(3)]); hi_ = Vector([max(v[k] for v in fv) for k in range(3)]); c_ = (lo_ + hi_) / 2; h_ = (hi_ - lo_) / 2
        plate((c_.x, c_.y, c_.z + .004), (h_.x * 1.45 + .012, h_.y * 1.3 + .012, h_.z * 1.35 + .012), fb)   # 쇠 장화(발 전체 덮개)
        if os.environ.get('HDBG'): print('FOOT', sd_, tuple(round(x, 3) for x in lo_), tuple(round(x, 3) for x in hi_))
        vb = bpiv('vamb' + sd_, 'lowerarm01.' + sd_, bpos('lowerarm01.' + sd_))
        e_, w_ = bpos('lowerarm01.' + sd_), bpos('wrist.' + sd_)
        vs = [v for i, v in enumerate(V) if RG.get(i) == 'forearm' and v.x * sg > 0]
        fr = max((Vector((v.x, v.y, 0)) - Vector((e_.x + (w_.x - e_.x) * .5, e_.y + (w_.y - e_.y) * .5, 0))).length for v in vs) * .8
        limb(e_ + (w_ - e_) * .12, w_ - (w_ - e_) * .02, fr + .012, fr * .8 + .012, ARM, vb, 'armor', bulge=.05)   # 팔 판금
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
    if LORD:   # 금관: 굵은 띠 + 뾰족 장식 5개 + 이마 보석
        CR = bpos('head') + Vector((0, .01, float(os.environ.get('CZ', .095))))
        GOLDB = mat('goldb', (.85, .62, .16), (1., .86, .4), .25, .95, scale=20)
        part('torus', CR, (1, 1, .8), GOLDB, hb, 'body', major_radius=.098, minor_radius=.02)
        for a in range(5):
            t = R(-90 + (a - 2) * 38); q = CR + Vector((math.cos(t) * .098, math.sin(t) * .098 * .8, .045 - abs(a - 2) * .008))
            part('cone', q, (.022, .022, .05 - abs(a - 2) * .008), GOLDB, hb, 'body', vertices=6)
        part('uv_sphere', CR + Vector((0, -.083, .0)), (.018, .012, .018), mat('ruby', (.5, .0, .02), (.95, .1, .12), .2, .3), hb, 'body', segments=10, ring_count=6)
        ob = bpiv('mantb', 'spine04', bpos('neck01'))   # 어깨를 덮는 진홍 어깨 망토 + 금 테
        lathe(bpos('neck01') + Vector((0, .02, .02)), bpos('neck01') + Vector((0, .02, -.2)), [(0, .1), (.05, .2), (.16, .25), (.2, .255)], CLOTH, ob, 'body', ey=.75, lv=1)
        lathe(bpos('neck01') + Vector((0, .02, -.178)), bpos('neck01') + Vector((0, .02, -.21)), [(0, .262), (.03, .262)], GOLDB, ob, 'body', ey=.75, lv=1)
elif archer:
    scalp(.016, EYE[0].z - .1)
    mkmesh('tunic', faces('torso', 'hips', 'uarm'), NAVY, 'body', off=.01)
    mkmesh('coat', [f for f in FG['helper-skirt'] if all(V[i].z > HZ - .12 for i in f)], NAVY, 'body', off=.006)   # 짧은 허리 자락(원작 게임 화면: 몸에 붙는 갑옷)
    solid(mkmesh('chest', faces('torso', cond=lambda v: v.y < -.02 and v.z > WZ + .02 and abs(v.x) < .1), WHITE, 'body', off=.022))   # 흰 가슴판
    solid(mkmesh('spaul', faces('torso', 'uarm', cond=lambda v: abs(v.x) > .1 and v.z > SZ - .1), WHITE, 'body', off=.03))   # 흰 어깨
    mkmesh('gtrim', faces('torso', cond=lambda v: abs(abs(v.x) - .055) < .008 and v.y < -.03), GOLD, 'body', off=.02)     # 앞판 양옆 금 선
    mkmesh('sleeve', faces('forearm'), DARK, 'body', off=.008)   # 검은 팔다리
    mkmesh('legs', faces('thigh', 'shin'), DARK, 'body', off=.005)
    solid(mkmesh('bracer', faces('forearm', cond=lambda v: v.z < (EZ + RZ) / 2), ARM, 'armor', off=.022))
    solid(mkmesh('boot', faces('foot', 'shin', cond=lambda v: v.z < AZ + .34), DARK, 'body', off=.02))   # 무릎 아래까지 검은 장화(원작 게임 화면: 버림받은 자들의 땅, lincldb dungeon-abandoned-land)
    solid(mkmesh('belt', faces('torso', 'hips', cond=lambda v: abs(v.z - WZ + .02) < .028), ARM, 'armor', off=.028))
    hb = bpiv('hairb', 'head', bpos('head'))
    lathe(bpos('head') + Vector((0, .09, .1)), bpos('head') + Vector((0, .12, -.22)), [(0, .07), (.15, .075), (.4, .055), (.52, .015)], BLOND, hb, 'body', ey=.55)   # 뒤로 늘어진 긴 머리
    for x in (-1, 1): part('cone', EYE[0] * Vector((0, 1, 1)) + Vector((x * .085, .06, .0)), (1, 1, 1), SKIN, hb, 'body', radius1=.016, radius2=.002, depth=.08, rot=(0, R(x * 70), R(x * 20)))   # 뾰족 귀
    qb = bpiv('quivb', 'spine03', bpos('spine03'))
    part('cylinder', bpos('spine03') + Vector((-.08, .14, .05)), (.06, .06, .2), BOOT, qb, 'body', rot=(R(15), R(-15), 0))   # 화살통
elif merchant:   # NPC(무기·장비 색 겹 없음): 상인·대장장이·창고지기·경비병·난민 학자 — 같은 몸, 옷·소품만 다름
    LEA = mat('leather', (.18, .1, .05), (.36, .22, .11), .75, scale=14, bump=.5)
    top = max(V[i].z for i in bodyv); hc0 = (bpos('head') + bpos('head', True)) / 2
    hb = bpiv('hatb', 'head', bpos('head')); pb = bpiv('pouchb', 'spine04', bpos('spine04')); rb_ = bpiv('handb', 'wrist.R', HR)
    def hat(prof, m): lathe(Vector((hc0.x, hc0.y + .01, top - .06)), Vector((hc0.x, hc0.y + .01, top + .07)), prof, m, hb, 'body', ey=.95)
    def boots(): mkmesh('legs', faces('shin'), BOOT, 'body', off=.008); solid(mkmesh('boot', faces('foot', 'shin', cond=lambda v: v.z < AZ + .2), BOOT, 'body', off=.018))
    def belt(m=BOOT): solid(mkmesh('belt', faces('torso', 'hips', cond=lambda v: abs(v.z - WZ + .02) < .025), m, 'body', off=.03))
    apron = lambda: (mkmesh('apron', faces('torso', 'hips', cond=lambda v: v.y < -.02 and abs(v.x) < .11 and v.z < SZ - .12), LEA, 'body', off=.026),
                     mkmesh('apron2', [f for f in FG['helper-skirt'] if all(V[i].y < 0 and abs(V[i].x) < .1 and V[i].z > KZ + .04 for i in f)], LEA, 'body', off=.022))
    SHIRT = mat('shirt_w', (.5, .48, .44), (.78, .76, .7), .9, scale=24, bump=.5)
    def longhair(m, ln=.32):   # 어깨 아래로 내려오는 머리
        hb2 = bpiv('hairb2', 'head', bpos('head'))
        lathe(bpos('head') + Vector((0, .07, .08)), bpos('head') + Vector((0, .09, -ln)), [(0, .09), (.12, .1), (ln * .8, .075), (ln, .02)], m, hb2, 'body', ey=.6)
    def dress(m, flare_=.5):   # 발목까지 오는 긴 치마
        def fl(i, c, n): k = max(0, (HZ - c.z)) * flare_; return Vector((c.x * (1 + k * .5), c.y * (1 + k * .45), c.z))
        sk = mkmesh('skirt', FG['helper-skirt'], m, 'body', off=.014, push=fl)
        tw3 = bpy.data.textures.new('dr', 'WOOD'); tw3.wood_type = 'BANDNOISE'; tw3.noise_scale = .1
        dm = sk.modifiers.new('d', 'DISPLACE'); dm.texture = tw3; dm.strength = .015; sk.modifiers.move(1, 0)
    if NPC == 'merchant':   # 상인(원작 아덴·글루딘 잡화상 비교): 붉은 두건, 흰 셔츠, 짙은 조끼, 밝은 앞치마
        scalp(.012, EYE[0].z - .06)
        mkmesh('shirt', faces('torso', 'hips', 'uarm', 'forearm'), SHIRT, 'body', off=.01)
        mkmesh('vest', faces('torso', cond=lambda v: v.z > WZ - .04 and (v.y > -.03 or abs(v.x) > .06)), mat('vest', (.05, .04, .04), (.16, .12, .1), .85, scale=20), 'body', off=.022)
        mkmesh('pants', faces('thigh', 'shin'), mat('pantsm', (.08, .06, .05), (.2, .15, .1), .9, scale=20), 'body', off=.008)
        AP = mat('apronw', (.45, .43, .38), (.7, .68, .6), .9, scale=18, bump=.5)
        mkmesh('apron', faces('hips', 'torso', cond=lambda v: v.y < -.02 and abs(v.x) < .12 and v.z < WZ), AP, 'body', off=.03)
        mkmesh('apron2', [f for f in FG['helper-skirt'] if all(V[i].y < 0 and abs(V[i].x) < .11 and V[i].z > KZ - .02 for i in f)], AP, 'body', off=.024)
        belt(); boots()
        hat([(0, .118), (.02, .12), (.07, .115), (.1, .08), (.12, .0)], mat('band', (.3, .03, .02), (.6, .08, .05), .85, scale=20))   # 붉은 두건
    elif NPC == 'dwarf':   # 난쟁이 창고지기: 초록 웃옷, 넓은 밝은 가죽 앞치마, 긴 수염, 작은 모자
        scalp(.012, EYE[0].z - .06)
        GR = mat('green', (.05, .1, .04), (.18, .3, .12), .85, scale=20, bump=.6)
        mkmesh('tunic', faces('torso', 'hips', 'uarm', 'forearm'), GR, 'body', off=.014)
        mkmesh('coat', [f for f in FG['helper-skirt'] if all(V[i].z > KZ + .02 for i in f)], GR, 'body', off=.012)
        AP = mat('apronl', (.4, .34, .22), (.7, .62, .45), .7, scale=14, bump=.5)
        mkmesh('apron', faces('torso', 'hips', cond=lambda v: v.y < -.02 and abs(v.x) < .14), AP, 'body', off=.034)
        mkmesh('apron2', [f for f in FG['helper-skirt'] if all(V[i].y < 0 and abs(V[i].x) < .13 and V[i].z > KZ for i in f)], AP, 'body', off=.03)
        belt(LEA); boots()
        bb = bpiv('beardb', 'head', bpos('head'))
        chin = Vector((hc0.x, min(V[i].y for i in bodyv if RG.get(i) == 'head') + .03, EYE[0].z - .1))
        lathe(chin + Vector((0, 0, .04)), chin + Vector((0, -.02, -.28)), [(0, .07), (.08, .085), (.22, .06), (.3, .01)], mat('beard', (.25, .12, .05), (.5, .28, .12), .8, scale=30), bb, 'body', ey=.7)   # 긴 붉은 수염
        hat([(0, .1), (.02, .1), (.06, .09), (.1, .04)], GR)
    elif NPC == 'woman':   # 마을 여인(원작 기란 주민 비교): 붉은 머리, 분홍 윗옷, 올리브 긴 치마
        HR_ = mat('redh', (.25, .04, .02), (.55, .12, .06), .7, scale=30); scalp(.014, EYE[0].z - .1); longhair(HR_)
        for o in [o for o in sc.objects if o.name.startswith('hair') and o.type == 'MESH']: o.data.materials[0] = HR_
        mkmesh('top', faces('torso', 'uarm', 'forearm'), mat('pink', (.4, .2, .22), (.68, .42, .45), .9, scale=24, bump=.5), 'body', off=.01)
        dress(mat('olive', (.2, .2, .06), (.42, .42, .16), .9, scale=20, bump=.6)); belt(LEA); mkmesh('shoe', faces('foot'), BOOT, 'body', off=.01)
    elif NPC == 'woman2':   # 마을 여인 2: 갈색 긴 원피스, 갈색 머리(원작 기란 비교 2차: 모자 없음)
        HB_ = mat('brownh', (.12, .07, .04), (.3, .18, .1), .7, scale=30); scalp(.014, EYE[0].z - .1); longhair(HB_, .22)
        for o in [o for o in sc.objects if o.name.startswith('hair') and o.type == 'MESH']: o.data.materials[0] = HB_
        DR = mat('dressb', (.14, .08, .06), (.34, .22, .17), .9, scale=20, bump=.6)
        mkmesh('top', faces('torso', 'uarm', 'forearm'), DR, 'body', off=.01); dress(DR, .35); belt(LEA); mkmesh('shoe', faces('foot'), BOOT, 'body', off=.01)
    elif NPC == 'villager':   # 마을 남자(원작 기란 주민 비교): 올리브 웃옷, 짙은 바지
        scalp(.016, EYE[0].z - .08)   # 원작 기란 주민 비교: 보랏빛 머리
        for o in [o for o in sc.objects if o.name.startswith('hair') and o.type == 'MESH']: o.data.materials[0] = mat('purpleh', (.1, .05, .12), (.3, .16, .34), .7, scale=30)
        mkmesh('jacket', faces('torso', 'hips', 'uarm', 'forearm'), mat('olivej', (.12, .13, .06), (.3, .32, .16), .9, scale=20, bump=.6), 'body', off=.012)
        mkmesh('collar', faces('torso', cond=lambda v: v.z > SZ - .03), SHIRT, 'body', off=.02)
        mkmesh('pants', faces('thigh', 'shin'), mat('pantsv', (.05, .05, .06), (.14, .14, .16), .9, scale=20), 'body', off=.008)
        belt(LEA); boots()
    elif NPC == 'smith':   # 대장장이: 다부진 몸, 걷은 소매(맨 팔뚝), 두꺼운 가죽 앞치마, 망치
        scalp(.008, EYE[0].z + .02)
        mkmesh('shirt', faces('torso', 'hips', 'uarm'), mat('shirt', (.2, .05, .03), (.42, .12, .07), .85, scale=20, bump=.5), 'body', off=.012)
        apron(); belt(LEA); boots()
        mkmesh('pants', faces('thigh'), mat('pants', (.06, .05, .04), (.16, .13, .1), .9, scale=20), 'body', off=.01)
        hx_, hy_, hz_ = HR
        seg((hx_, hy_ - .02, hz_ + .05), (hx_, hy_ - .02, hz_ - .3), .018, .016, WOOD, rb_, 'body')   # 망치 자루
        part('cube', (hx_, hy_ - .02, hz_ - .32), (.07, .04, .04), mat('iron', (.15, .15, .16), (.4, .4, .42), .4, .9, scale=20), rb_, 'body')   # 망치 머리
    elif NPC == 'keeper':   # 창고지기: 회갈색 긴 외투, 열쇠 꾸러미, 납작 모자
        scalp(.014, EYE[0].z - .08)
        CO = mat('coatk', (.12, .1, .08), (.3, .26, .2), .9, scale=20, bump=.6)
        mkmesh('tunic', faces('torso', 'hips', 'uarm', 'forearm'), CO, 'body', off=.012)
        mkmesh('coat', [f for f in FG['helper-skirt'] if all(V[i].z > KZ - .12 for i in f)], CO, 'body', off=.012)
        belt(LEA); boots()
        for k in range(3): part('torus', bpos('spine04') + Vector((-.12, -.06, -.1 - k * .03)), (1, 1, 1), GOLD, pb, 'body', major_radius=.018, minor_radius=.004, rot=(R(90), 0, 0))   # 열쇠 고리
        hat([(0, .11), (.02, .11), (.06, .1), (.08, .06)], mat('cap', (.05, .05, .07), (.15, .15, .2), .9, scale=20))
    elif NPC == 'guard':   # 경비병: 사슬 갑옷 + 남색 겉옷, 둥근 투구, 창
        scalp(.01, EYE[0].z - .02)
        mkmesh('mail', faces('torso', 'hips', 'uarm', 'forearm', 'thigh'), MAIL, 'body', off=.012)
        mkmesh('tabard', [f for f in FG['helper-skirt'] if all(V[i].z > KZ + .05 and abs(V[i].x) < .09 for i in f)], NAVY, 'body', off=.02)
        mkmesh('tabt', faces('torso', cond=lambda v: abs(v.x) < .1 and v.z < SZ - .05), NAVY, 'body', off=.024)
        belt(LEA); boots()
        hat([(0, .125), (.03, .13), (.09, .12), (.15, .07), (.17, .0)], mat('helm', (.2, .2, .22), (.5, .5, .55), .35, .9, scale=20))   # 둥근 투구
        hx_, hy_, hz_ = HR
        seg((hx_, hy_ - .02, .02), (hx_, hy_ - .02, 2.05), .016, .014, WOOD, rb_, 'body')   # 창 자루(세워 듦)
        part('cone', (hx_, hy_ - .02, 2.12), (1, .35, 1), mat('iron2', (.2, .2, .22), (.55, .55, .6), .3, .9, scale=20), rb_, 'body', radius1=.035, radius2=0, depth=.16)
    else:   # scholar 난민 학자(2장): 젖은 청회색 로브, 회색 머리, 어깨 가방
        HC.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .8
        scalp(.016, EYE[0].z - .1)
        RO = mat('robes', (.1, .13, .16), (.28, .34, .4), .85, scale=20, bump=.6)
        mkmesh('robe', faces('torso', 'hips', 'uarm', 'forearm'), RO, 'body', off=.01)
        mkmesh('skirt', FG['helper-skirt'], RO, 'body', off=.012)
        belt(LEA); mkmesh('shoe', faces('foot'), BOOT, 'body', off=.01)
        part('cube', bpos('spine04') + Vector((.17, .0, -.12)), (.08, .03, .07), LEA, pb, 'body')   # 가방
        cb_ = bpiv('strapb', 'spine03', bpos('spine03'))
        part('cube', bpos('spine03') + Vector((0, -.11, .02)), (.2, .008, .015), LEA, cb_, 'body', rot=(0, R(40), 0))   # 가방끈
else:
    scalp(.016, EYE[0].z - .12)
    mkmesh('robe', faces('torso', 'hips', 'uarm', 'forearm'), CREAM, 'body', off=.008)
    def flare(i, c, n):   # 로브 자락: 아래로 갈수록 퍼짐
        k = max(0, (HZ - c.z)) * .35; return Vector((c.x * (1 + k * .45), c.y * (1 + k * .4), c.z))   # 곧게 떨어지는 로브(원작 흰 로브)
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
    cp = part('cube', (0, by, (SZ + KZ) / 2 - .05 - (.08 if LORD else 0)), ((.29 if LORD else .22), .015, (SZ - KZ) / 2 + (.1 if LORD else .02)), CLOTH, cb, 'body', rot=(R(7), 0, 0))
    cs_ = cp.modifiers.new('s', 'SUBSURF'); cs_.levels = cs_.render_levels = 3; tw = bpy.data.textures.new('fold', 'WOOD'); tw.wood_type = 'BANDNOISE'; tw.noise_scale = .25
    dsp = cp.modifiers.new('d', 'DISPLACE'); dsp.texture = tw; dsp.strength = .025; dsp.direction = 'Y'
# 무기(오른손) — 단계별 겹 w0..w3
hx, hy, hz = HR
wp = pivot('wep', HR, bpiv('wepb', 'wrist.R', HR))
if knight:
    for i, L in enumerate((.18, .26, .31, .34)):   # 게임 wlen 18/26/31/34 에 맞춘 길이 단계
        bl = L * 3.0 + .12
        w_ = .022 + i * .003   # 날: 끝으로 가늘어지는 납작한 칼날(두께 x, 너비 z)
        y0 = hy - .055
        lathe((hx, y0, hz + .02), (hx, y0 - bl, hz + .02), [(0, w_), (bl * .82, w_ * .9), (bl, .002)], WEP, wp, f'w{i}', ey=2.6, n=8, lv=1)
        lathe((hx - .085 - i * .01, y0, hz + .02), (hx + .085 + i * .01, y0, hz + .02), [(0, .008), (.012, .014), (.17 + i * .02 - .012, .014), (.17 + i * .02, .008)], WEP, wp, f'w{i}', n=8, lv=1)   # 코등이
        lathe((hx, y0 + .005, hz + .02), (hx, y0 + .11, hz + .02), [(0, .014), (.1, .013)], WEP, wp, f'w{i}', n=8, lv=1)   # 손잡이
        part('uv_sphere', (hx, y0 + .125, hz + .02), (.02, .02, .02), WEP, wp, f'w{i}')   # 자루 끝
    sb = bpiv('shb', 'lowerarm01.L', FL)
    me = bpy.data.meshes.new('kite'); bm = bmesh.new()   # 연 모양 방패: 위는 둥근 어깨, 아래는 뾰족
    pts = [(-.17 * math.cos(math.pi * k / 14), .2 + .05 * math.sin(math.pi * k / 14)) for k in range(15)]
    pts += [(.17 * (1 - u) ** 1.25, .2 - .6 * u) for u in [k / 14 for k in range(1, 15)]]
    pts += [(-.17 * (1 - u) ** 1.25, .2 - .6 * u) for u in [k / 14 for k in range(13, 0, -1)]]
    vf = [bm.verts.new((.03 * (y_ / .17) ** 2, y_, z_)) for y_, z_ in pts]
    fc = bm.faces.new(vf); bmesh.ops.triangulate(bm, faces=[fc]); bm.to_mesh(me); bm.free()
    so = bpy.data.objects.new('kite', me); sc.collection.objects.link(so); me.materials.append(ARM)
    for pl in me.polygons: pl.use_smooth = True
    m1 = so.modifiers.new('t', 'SOLIDIFY'); m1.thickness = .022; m1.offset = 0
    m2 = so.modifiers.new('b', 'BEVEL'); m2.width = .008; m2.segments = 3; m2.limit_method = 'ANGLE'
    e_, w_ = bpos('lowerarm01.L'), bpos('wrist.L'); zA = (e_ - w_).normalized(); xA = (Vector((1, 0, 0)) - zA * zA.x).normalized(); yA = zA.cross(xA)
    so.matrix_world = Matrix((xA, yA, zA)).transposed().to_4x4(); so.location = FL + xA * .07 - zA * .03
    bpy.context.view_layer.update()
    so.parent = sb; so.matrix_parent_inverse = sb.matrix_world.inverted(); LAYER[so.name] = 'armor'
    for nm_, lc, sz in (('cv', (.024, 0, .0), (.006, .02, .17)), ('ch', (.024, 0, .09), (.006, .11, .02))):   # 방패 문장: 남색 십자(방패 좌표)
        pc = plate((0, 0, 0), sz, sb, m=TRIM, layer='body', lv=1); pc.matrix_world = so.matrix_world @ Matrix.Translation(lc) @ Matrix.Diagonal((*sz, 1)); bpy.context.view_layer.update()
    gb = part('uv_sphere', (0, 0, 0), (1, 1, 1), GOLD, sb, 'body'); gb.matrix_world = so.matrix_world @ Matrix.Translation((.03, 0, .09)) @ Matrix.Diagonal((.012, .03, .03, 1))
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
elif mage:   # 지팡이 + 구슬
    seg((hx, hy - .03, hz - .62), (hx, hy - .03, hz + .73), .025, .02, WOOD, wp, 'w0')
    part('uv_sphere', (hx, hy - .03, hz + .8), (.07, .07, .07), WEP, wp, 'w0')
hip, chest, head = PV((0, 0, .95)), PV(), PV()
J = {k + s: PV() for k in ('sh_', 'el_', 'hp_', 'kn_') for s in 'lr'}

def pose0(an, t):
    for o in [hip, chest, head, wp, *J.values(), *([bw] if archer else [])]: o.rotation_euler = (0, 0, 0)
    global FALL; FALL = 0; root.location = (0, 0, 0)
    hip.location = (0, 0, .95); s = math.sin(t * 2 * math.pi)
    J['sh_l'].rotation_euler.x = -.25; J['el_l'].rotation_euler.x = -.6 if knight else -.3
    if knight and an != 'atk': wp.rotation_euler.x = 1.45 if an == 'idle' else 1.1   # 대기: 칼끝을 거의 바로 아래로(원작 게임 화면: 아덴 마을), 걷기: 앞 아래
    if mage and an != 'atk': wp.rotation_euler.x = 1.0 if an == 'idle' else 0   # 굽힌 팔에도 지팡이는 세워서
    if an == 'idle':
        chest.rotation_euler = (.04 + s * .02, 0, .12); head.rotation_euler = (.06, 0, -.08); hip.rotation_euler = (0, .03, -.06); hip.location.z = .945 - abs(s) * .006
        J['sh_r'].rotation_euler.x = -.12 + s * .03; J['el_r'].rotation_euler.x = -.35; J['el_l'].rotation_euler.x += .15   # 팔을 몸 가까이 내림(원작 게임 화면: 기란 마을)
        if merchant: J['sh_r'].rotation_euler.x = -.05 + s * .02; J['el_r'].rotation_euler.x = -.05; J['sh_l'].rotation_euler.x = -.02; J['el_l'].rotation_euler.x = -.05   # NPC: 팔을 몸 옆에 내림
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
            J['sh_r'].rotation_euler.x = -1.2 - t * .9; J['sh_l'].rotation_euler.x = -1.0 - t * .5; chest.rotation_euler.x = -.1; wp.rotation_euler.x = 1.2 + t * .9   # 팔을 들어도 지팡이는 세워서 머리 위로
    elif an == 'hit':   # 피격 1칸: 상체·머리 뒤로 젖힘, 팔 벌어짐(해골 몬스터와 같은 방식)
        chest.rotation_euler.x = -.35; head.rotation_euler.x = -.3; hip.location.z = .93
        J['sh_l'].rotation_euler.x = -.7; J['sh_r'].rotation_euler.x = .3; J['hp_l'].rotation_euler.x = -.2; J['kn_l'].rotation_euler.x = .25
    elif an == 'cast':   # 시전 6칸(마법사·궁수): 모으기 → 들어 올리기 → 뻗기. 무기는 팔과 반대로 돌려 세운 채로(공격 자세와 같은 방식)
        if archer:   # 활을 하늘로 들고 다른 손도 위로(화살비·회복)
            J['sh_l'].rotation_euler.x = -1.0 - 1.2 * t; J['el_l'].rotation_euler.x = -.1; bw.rotation_euler.x = 1.0 + 1.2 * t
            J['sh_r'].rotation_euler.x = -.8 - 1.0 * t; J['el_r'].rotation_euler.x = -.3; chest.rotation_euler.x = -.15 * t; head.rotation_euler.x = -.25 * t
        else:        # 지팡이를 앞으로 세워 들고 왼손을 펴서 앞으로
            J['sh_r'].rotation_euler.x = -.6 - .8 * t; J['el_r'].rotation_euler.x = -.2; wp.rotation_euler.x = .8 + .8 * t
            J['sh_l'].rotation_euler.x = -.5 - 1.0 * t; J['el_l'].rotation_euler.x = -.2; chest.rotation_euler.x = -.08 + .16 * t; head.rotation_euler.x = -.1 * (1 - t)
    elif an == 'die':   # 사망 3칸: 무릎이 꺾이며 뒤로 쓰러짐
        FALL = -t * 1.5; hip.location.z = .95 - t * .3; root.location = (0, -.55 * t, 0); b = math.sin(math.pi * t)   # b: 중간에만 무릎 꺾임, 마지막엔 다리 펴고 눕기
        J['kn_l'].rotation_euler.x = J['kn_r'].rotation_euler.x = 1.0 * b + .1
        J['hp_l'].rotation_euler.x = J['hp_r'].rotation_euler.x = -.7 * b
        J['sh_l'].rotation_euler.x = J['sh_r'].rotation_euler.x = -.5 * t; J['el_l'].rotation_euler.x = J['el_r'].rotation_euler.x = -.2; head.rotation_euler.x = -.4 * t   # 팔은 몸 옆에(만세 자세 방지)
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
EV = lambda k, d: float(os.environ.get(k, d))   # 주인공 화풍 98% 맞춤용 조명 손잡이(herosim 비교)
light('key', (45, 0, -65), EV('HKEY', 4.8), (1, .93, .8)); light('sun', (45, 0, 140), EV('HFILL', .8), (1, .95, .85)); light('rim', (65, 0, 200), EV('HRIM', .9), (.7, .8, 1))   # 몬스터와 같은 고전풍 조명(06-graphics 17장)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.7, .72, .75, 1); bg.inputs['Strength'].default_value = .15
sc.view_settings.view_transform = 'Standard'
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('HSAMP', 32)); sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE * 2;   # 2배로 렌더 → 묶을 때 선명하게 줄임
sc.render.image_settings.file_format = 'PNG'
bpy.context.view_layer.update(); o = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
layers = sorted(set(LAYER.values())); WMAX = max([l for l in layers if l.startswith('w')], default='w0')
json.dump({'size': SIZE, 'ax': o.x, 'ay': 1 - o.y, 'layers': layers}, open(f'{OUT}/meta.json', 'w'))
ANIMS = {'idle': [i / 4 for i in range(4)], 'walk': [i / 4 for i in range(4)], 'atk': [0, .33, .66, 1], 'hit': [0], 'die': [.33, .66, 1], 'cast': [0, .1, .3, .6, .85, 1]}   # 시전 6칸: 시작·끝은 촘촘히(가감속)
ANIMS.pop('cast') if not (mage or archer) else None
if os.environ.get('HANIMS'): ANIMS = {k: v for k, v in ANIMS.items() if k in os.environ['HANIMS'].split(',')}   # 일부 동작만(기존 렌더 폴더에 덧붙이기)
objs = [ob for ob in sc.objects if ob.name in LAYER]
if os.environ.get('HSHOW'):
    d = int(os.environ.get('HSHOW')); pose('idle', 0); root.rotation_euler = (FALL, 0, R(d * 45)); sc.frame_set(1)
    for ob in objs: ob.is_holdout = False; ob.hide_render = LAYER[ob.name].startswith('w') and LAYER[ob.name] != 'w2'
    cam.data.ortho_scale = 2.15; cam.location = (0, -10, 10 * math.tan(R(10)) + .98); cam.rotation_euler = (R(80), 0, 0)
    bg.inputs['Color'].default_value = (.5, .62, .82, 1); bg.inputs['Strength'].default_value = .9
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0)); gp = bpy.context.object; gp.is_shadow_catcher = True
    sc.render.resolution_x, sc.render.resolution_y = 900, 1200; sc.render.filepath = f'{OUT}/show.png'; bpy.ops.render.render(write_still=True); print('show', OUT); sys.exit(0)
for d in DIRS:
    root.rotation_euler = (0, 0, R(d * 45))
    for an, ts in ANIMS.items():
        for f, t in enumerate(ts):
            pose(an, t); root.rotation_euler = (FALL, 0, R(d * 45)); root.location = Matrix.Rotation(R(d * 45), 3, 'Z') @ Vector(root.location); sc.frame_set(1)   # 쓰러질 때 미끄러짐도 바라보는 방향 기준
            for ly in layers:
                for ob in objs:
                    l2 = LAYER[ob.name]; ob.is_holdout = l2 != ly
                    ob.hide_render = l2.startswith('w') and l2 != ly and (ly.startswith('w') or l2 != WMAX)   # 무기 단계끼리 안 겹치게, 몸·갑옷 겹엔 가장 긴 무기만 가림용
                sc.render.filepath = f'{OUT}/{ly}_{an}_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
print('done', OUT)
