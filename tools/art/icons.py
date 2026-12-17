# 아이템 아이콘 렌더(금화 + IT 전부, 2026-12-17부터 3장 이후 장비 40종도 고유 모양): 정면에 가까운 직교 카메라, 투명 배경, 왼쪽 위 조명
# 원작 게임 아이콘(lincldb /images/items, 보기만 함) 관찰: 정면 그림·옷은 펼친 앞모습·주문서는 구겨진 양피지+검은 문양·칼은 대각선
# 모양·문양은 고유(오마쥬): 주문서 문양 = 아치(귀환)·칼(무기)·방패(갑옷) + 색 밀랍 도장
# 갑옷은 주인공과 같은 MakeHuman 몸 껍질(tools/art/mhbody.py)에서 몸만 빼고 렌더
# 실행: <bpy 파이썬> tools/art/icons.py -- <출력폴더> [크기px=128] [id목록|all]
import bpy, bmesh, math, sys, os, json
from mathutils import Vector, Matrix, Euler, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]
OUT = a[0]; SIZE = int(a[1]) if len(a) > 1 else 128
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; R = math.radians

def mat(name, c1, c2, rough=.6, metal=0., scale=10., bump=.3, emit=None, es=4.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
def pivot(name, loc, parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; sc.collection.objects.link(o); return o
GROUP = {}; CUR = ['']
def reg(o): GROUP.setdefault(CUR[0], []).append(o); return o
def lathe(p0, p1, prof, m, ey=1., n=20, lv=2):   # prof: [(축 거리, 반지름)]
    p0, p1 = Vector(p0), Vector(p1); dv = p1 - p0
    me = bpy.data.meshes.new('lathe'); bm = bmesh.new(); rings = []
    for d, r in prof: rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / n), r * ey * math.sin(2 * math.pi * k / n), d)) for k in range(n)])
    for ra, rb in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((ra[k], ra[(k + 1) % n], rb[(k + 1) % n], rb[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('lathe', me); sc.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    if lv: sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sd.render_levels = lv
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dv.normalized()); o.location = p0
    return reg(o)
def prim(kind, loc, scale, m, rot=(0, 0, 0), **kw):
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return reg(o)
def flat(pts, z, m, th=.006):   # 다각형 판(문양·도장): x-z 평면 점, y=z 앞
    me = bpy.data.meshes.new('flat'); bm = bmesh.new(); vs = [bm.verts.new((x, -z, y)) for x, y in pts]; f = bm.faces.new(vs)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('flat', me); sc.collection.objects.link(o); me.materials.append(m)
    sd = o.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = th; return reg(o)
def hexc(c): c = c.lstrip('#'); return tuple((int(c[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))

ITEMS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icons.json')))   # id → [종류, 색]
IDS = list(ITEMS) if len(a) < 3 or a[2] == 'all' else a[2].split(',')

# ── 사람 몸 껍질(갑옷용): 주인공과 같은 몸, 팔을 벌린 앞모습
TG = {'caucasian-male-young': 1., 'male-young-averagemuscle-averageweight-maxheight': .3}; HEIGHT = 1.86
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mhbody.py')).read())
setpose({'upperarm01.L': (0, -.75, 0), 'upperarm01.R': (0, .75, 0), 'lowerarm01.L': (0, 0, 0)})
GOLD = mat('gold', (.6, .42, .12), (.95, .75, .3), .3, .9, scale=20)
DARKI = mat('ink', (.08, .05, .03), (.16, .1, .06), .8)
PARCH = mat('parch', (.55, .48, .34), (.82, .76, .6), .85, scale=6, bump=.5)
STEEL = lambda c: mat('st', tuple(x * .55 for x in c), c, .3, .9, scale=20, bump=.1)

def armor(id_, col):
    c = hexc(col); MAILM = mat('mail', (.16, .16, .18), (.45, .45, .5), .45, .9, scale=120, bump=1.)
    if id_ == 'leather':
        L = mat('leather', tuple(x * .5 for x in c), c, .8, scale=14, bump=.6)
        reg(mkmesh('tun', faces('torso', 'hips', 'uarm'), L, 'x', off=.012))
        reg(mkmesh('skirt', [f for f in FG['helper-skirt'] if all(V[i].z > KZ + .08 for i in f)], L, 'x', off=.01))
        reg(mkmesh('belt', faces('torso', 'hips', cond=lambda v: abs(v.z - WZ + .04) < .025), mat('blt', (.08, .05, .03), (.18, .12, .07), .7), 'x', off=.03))
    elif id_ == 'chain':
        reg(mkmesh('mail', faces('torso', 'hips', 'uarm', 'forearm', cond=lambda v: v.z > EZ - .1), MAILM, 'x', off=.012))
        reg(mkmesh('skirt', [f for f in FG['helper-skirt'] if all(V[i].z > KZ + .05 for i in f)], MAILM, 'x', off=.01))
        reg(mkmesh('hem', [f for f in FG['helper-skirt'] if all(KZ + .05 < V[i].z < KZ + .09 for i in f)], mat('hm', tuple(x * .4 for x in c), tuple(x * .7 for x in c), .6), 'x', off=.014))
        reg(mkmesh('belt', faces('torso', 'hips', cond=lambda v: abs(v.z - WZ + .04) < .022), GOLD, 'x', off=.03))
    else:   # plate·ashen: 가슴판 + 둥근 어깨판 + 허리 판
        st = STEEL(c) if id_ in ('plate', 'tidep') else mat('ash', (.1, .08, .08), (.25, .2, .2), .35, .8, scale=20)
        reg(mkmesh('mail', faces('torso', 'hips', 'uarm', cond=lambda v: v.z > HZ - .12), MAILM, 'x', off=.01))
        cu = reg(mkmesh('cuir', faces('torso', cond=lambda v: v.z > WZ - .05), st, 'x', off=.035)); sd = cu.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = .01
        pa = reg(mkmesh('paul', faces('torso', 'uarm', cond=lambda v: abs(v.x) > .1 and v.z > SZ - .14), st, 'x', off=.05)); sd = pa.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = .01
        reg(mkmesh('tas', faces('hips', 'torso', cond=lambda v: HZ - .1 < v.z < WZ - .03), st, 'x', off=.04))
        tr = GOLD if id_ == 'plate' else mat('tidet', (.1, .5, .55), (.4, .9, .95), .4, emit=(.3, .85, .95), es=3) if id_ == 'tidep' else mat('emb', (.9, .3, .05), (1, .55, .15), .4, emit=(1, .4, .1), es=6)
        reg(mkmesh('trim', faces('torso', cond=lambda v: WZ - .05 < v.z < WZ + .0), tr, 'x', off=.05))
        reg(mkmesh('trim2', faces('torso', cond=lambda v: abs(v.x) < .015 and v.y < 0 and v.z > WZ), tr, 'x', off=.05))

# ── 2026-12-17 3장 이후 장비 고유 모양(이전엔 색만 바꾼 복제). 모양·문양은 고유, 원작은 분위기만 참고
SILV = mat('silv', (.45, .47, .52), (.85, .88, .95), .25, .95, scale=20)
DARKM = mat('darkm', (.04, .035, .05), (.14, .12, .16), .35, .85, scale=20)
def gemm(c, es=.8): return mat('gem', tuple(x * .45 for x in c), c, .08, emit=c, es=es)
def bladem(c, glow=0.):
    return mat('bl', tuple(x * .5 for x in c), c, .25, .85, scale=20, bump=.1, emit=c if glow else None, es=glow)
# 날 단면 프로필 [(길이 비율, 폭)], 손잡이 장식(guard), 날 광택(glow), 휨(bend 도), 날 재질 색 덮어쓰기
WEP2 = {
    'ignw':    dict(L=.9,  prof=[(0, .05), (.15, .065), (.3, .045), (.45, .065), (.6, .045), (.75, .06), (.9, .03), (1, .002)], guard='cres', gem='#ffb030', glow=1.2, met='gold'),   # 물결 불꽃 날
    'rimeb':   dict(L=.92, prof=[(0, .035), (.5, .05), (.85, .04), (1, .002)], guard='bar', gem='#d8f4ff', glow=.4, shards=True, met='silv'),   # 얼음 결정 박힌 날
    'stormb':  dict(L=.95, prof=[(0, .07), (.6, .075), (.85, .06), (1, .002)], guard='wing', gem='#fff2a0', glow=.3, met='gold', fuller='#fff2a0'),   # 넓은 날 + 번개 홈
    'voidb':   dict(L=.92, prof=[(0, .045), (.5, .06), (.8, .07), (.95, .04), (1, .002)], guard='disc', gem='#c890ff', glow=.0, bend=28, met='dark', col='#3a2a50', edge='#c890ff'),   # 휜 흑요석 날
    'starb':   dict(L=.98, prof=[(0, .026), (.85, .022), (1, .001)], guard='ring', gem='#fff6c8', glow=.2, met='silv', star=True),   # 가는 찌르기 칼 + 별 손잡이
    'originb': dict(L=.85, prof=[(0, .06), (.5, .08), (.85, .1), (.95, .095), (1, .03)], guard='bar', gem='#ffc890', glow=.0, met='gold'),   # 끝이 넓은 큰 칼
    'silentb': dict(L=1.05, prof=[(0, .03), (.9, .028), (1, .002)], guard='disc', gem='#a8c0d8', glow=.0, bend=10, met='dark'),   # 길고 가는 외날
    'flameb':  dict(L=.93, prof=[(0, .07), (.55, .08), (.85, .055), (1, .002)], guard='cres', gem='#ff6a20', glow=.9, met='dark', col='#ffb070', core='#ff5a10'),   # 잿불 심이 박힌 날
    'dawnb':   dict(L=.95, prof=[(0, .055), (.7, .05), (.9, .04), (1, .002)], guard='wing', gem='#ffe8a8', glow=.5, met='gold', col='#fff4dc'),   # 날개 손잡이 성검
    'sunb':    dict(L=.96, prof=[(0, .05), (.25, .085), (.7, .06), (1, .002)], guard='sun', gem='#ffd060', glow=.6, met='gold', col='#ffe090'),   # 밑동이 넓은 태양검
}
def metm(k): return {'gold': GOLD, 'silv': SILV, 'dark': DARKM}[k]
def wep2(id_, c):
    S = WEP2[id_]; L = S['L']; bc = hexc(S.get('col', '')) if S.get('col') else c; M = metm(S['met']); gm = gemm(hexc(S['gem']))
    root_ = pivot('wp', (0, 0, 0)); obs = []
    bl = lathe((0, 0, .04), (0, 0, .04 + L), [(t * L, w) for t, w in S['prof']], bladem(bc, S['glow']), ey=.22, n=8, lv=1); obs.append(bl)
    if S.get('edge'):   # 날 가장자리 빛
        obs.append(lathe((0, 0, .05), (0, 0, .04 + L * .97), [(t * L * .97, w * 1.08) for t, w in S['prof']], gemm(hexc(S['edge']), 1.5), ey=.08, n=8, lv=1))
    if S.get('core'):   # 날 가운데 불씨 심
        obs.append(lathe((0, 0, .06), (0, 0, .04 + L * .8), [(0, .012), (L * .7, .016), (L * .8, .002)], gemm(hexc(S['core']), 4), ey=1.6, n=8, lv=1))
    if S.get('fuller'):   # 번개 홈(지그재그 빛 줄)
        pts = [(0, .1), (.012, .3), (-.012, .5), (.012, .7), (0, .85)]
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            o = lathe((x0, -.012, .04 + z0 * L), (x1, -.012, .04 + z1 * L), [(0, .007), (math.hypot(x1 - x0, (z1 - z0) * L), .007)], gemm(hexc(S['fuller']), 3), n=6, lv=0); obs.append(o)
    if S.get('shards'):   # 얼음 결정
        for k, t in enumerate([.2, .38, .56, .72]):
            sgn = 1 if k % 2 else -1
            obs.append(prim('cone', (sgn * .05, 0, .04 + t * L), (.018, .018, .05), gemm(hexc('#d8f4ff'), .6), rot=(0, R(sgn * 70), 0), vertices=5))
    g = S['guard']
    if g == 'bar': obs.append(lathe((-.13, 0, .04), (.13, 0, .04), [(0, .016), (.02, .024), (.24, .024), (.26, .016)], M, n=8, lv=1))
    elif g == 'cres':   # 초승달
        for sgn in (1, -1): obs.append(lathe((0, 0, .04), (sgn * .13, 0, .11), [(0, .022), (.15, .008)], M, n=8, lv=1))
    elif g == 'wing':   # 날개
        for sgn in (1, -1):
            for k in range(3): obs.append(lathe((sgn * .02, 0, .04), (sgn * (.16 - k * .03), 0, .1 - k * .05), [(0, .02), (.16 - k * .02, .006)], M, n=8, lv=1))
    elif g == 'disc': obs.append(prim('cylinder', (0, 0, .045), (.07, .07, .012), M, vertices=24))
    elif g == 'ring': obs.append(prim('torus', (0, 0, .0), (1, 1, 1), M, rot=(R(90), 0, 0), major_radius=.06, minor_radius=.01))
    elif g == 'sun':
        obs.append(prim('cylinder', (0, 0, .045), (.06, .06, .015), M, vertices=24))
        for k in range(8):
            a = k * math.pi / 4; obs.append(prim('cone', (math.cos(a) * .075, 0, .045 + math.sin(a) * .075), (.014, .014, .03), M, rot=(0, R(90) - a, 0), vertices=6))
    obs.append(prim('uv_sphere', (0, -.02, .045), (.02, .02, .02), gm))
    obs.append(lathe((0, 0, -.15), (0, 0, .04), [(0, .018), (.19, .016)], mat('grip', (.12, .06, .03), (.25, .14, .08), .8, scale=40), n=8, lv=1))
    if S.get('star'): obs.append(flat([(math.cos(R(90 + k * 36)) * (.045 if k % 2 == 0 else .02), -.17 + math.sin(R(90 + k * 36)) * (.045 if k % 2 == 0 else .02)) for k in range(10)], 0, gm, th=.02))
    else: obs.append(prim('uv_sphere', (0, 0, -.16), (.03, .03, .03), gm if S['glow'] else M))
    if S.get('bend'):
        bd = bl.modifiers.new('bd', 'SIMPLE_DEFORM'); bd.deform_method = 'BEND'; bd.deform_axis = 'Y'; bd.angle = R(S['bend'])
        for o in obs[1:]:
            pass
    for o in obs: o.parent = root_
    mid = (L + .04 - .17) / 2; root_.rotation_euler = (0, R(-45), 0); root_.location = (.707 * mid, 0, -.707 * mid)   # 칼 가운데를 화면 가운데로
    return (0, 0), (L + .3) * .76 + .08
# 갑옷: 주인공 몸 껍질 위 판금 — 몸판 색·장식 색·어깨 모양을 장비마다 다르게
ARM2 = {
    'obsp':    dict(st='#2a2228', tr='#ff6a20', sp='spike'),    # 흑요석 + 불씨 줄
    'rimep':   dict(st='#c8dcec', tr='#8fd8ff', sp='shard'),    # 서리 판 + 얼음 어깨
    'stormp':  dict(st='#b8bcc8', tr='#ffe680', sp='round'),    # 은판 + 금 번개 장식
    'voidp':   dict(st='#3a2e50', tr='#c890ff', sp='spike'),    # 보라 흑철
    'starp':   dict(st='#e4ecf8', tr='#fff0b0', sp='round', gem='#fff6c8'),   # 흰 판 + 별 보석
    'originp': dict(st='#8a6a50', tr='#ffc890', sp='layer'),    # 청동 겹판
    'silentp': dict(st='#5a6878', tr='#a8c0d8', sp='layer'),    # 잿빛 강철
    'flamep':  dict(st='#3a2018', tr='#ff9040', sp='spike', gem='#ff6a20'),   # 숯 판 + 불꽃 보석
    'dawnp':   dict(st='#f0e6d0', tr='#ffd890', sp='wing', gem='#ffe8a8'),    # 상아 성기사 판
    'sunp':    dict(st='#e8c060', tr='#fff0b0', sp='wing', gem='#ff9a30'),    # 금빛 태양 판
}
def armor2(id_, c):
    A = ARM2[id_]; sc_ = hexc(A['st']); tc = hexc(A['tr'])
    MAILM = mat('mail', (.16, .16, .18), (.45, .45, .5), .45, .9, scale=120, bump=1.)
    st = mat('pl', tuple(x * .55 for x in sc_), sc_, .3, .85, scale=20, bump=.12); tr = mat('tr', tuple(x * .6 for x in tc), tc, .3, .8, emit=tc, es=.6)
    reg(mkmesh('mail', faces('torso', 'hips', 'uarm', cond=lambda v: v.z > HZ - .12), MAILM, 'x', off=.01))
    cu = reg(mkmesh('cuir', faces('torso', cond=lambda v: v.z > WZ - .05), st, 'x', off=.035)); sd = cu.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = .01
    pa = reg(mkmesh('paul', faces('torso', 'uarm', cond=lambda v: abs(v.x) > .1 and v.z > SZ - .14), st, 'x', off=.05)); sd = pa.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = .01
    reg(mkmesh('tas', faces('hips', 'torso', cond=lambda v: HZ - .1 < v.z < WZ - .03), st, 'x', off=.04))
    reg(mkmesh('trim', faces('torso', cond=lambda v: WZ - .05 < v.z < WZ + .0), tr, 'x', off=.05))
    reg(mkmesh('trim2', faces('torso', cond=lambda v: abs(v.x) < .015 and v.y < 0 and v.z > WZ), tr, 'x', off=.05))
    for sgn in (1, -1):   # 어깨 장식
        x = sgn * (abs(bpos('upperarm01.L').x) + .02); z = SZ + .01
        if A['sp'] == 'spike':
            for k in range(3): prim('cone', (x + sgn * k * .03, -.02, z + .02 - k * .02), (.02, .02, .07), tr if k == 0 else st, rot=(0, R(sgn * (20 + k * 25)), 0), vertices=6)
        elif A['sp'] == 'shard':
            for k in range(3): prim('cone', (x + sgn * k * .025, -.03, z + .01), (.015, .015, .06 + k * .015), gemm(tc, .5), rot=(0, R(sgn * (10 + k * 20)), 0), vertices=5)
        elif A['sp'] == 'round': prim('uv_sphere', (x, -.01, z), (.07, .07, .05), st)
        elif A['sp'] == 'layer':
            for k in range(3): prim('uv_sphere', (x + sgn * k * .015, -.01, z - k * .035), (.075 - k * .008, .07, .025), st if k % 2 == 0 else tr)
        elif A['sp'] == 'wing':
            prim('uv_sphere', (x, -.01, z), (.065, .065, .045), st)
            for k in range(3): prim('cube', (x + sgn * .05, -.01, z + .03 + k * .012), (.05 - k * .01, .006, .01), tr, rot=(0, R(sgn * (-25 - k * 12)), 0))
    if A.get('gem'): prim('uv_sphere', (0, -.17, (WZ + SZ) / 2 + .03), (.025, .012, .03), gemm(hexc(A['gem']), 1.2))
# 반지: 띠 재질·보석 모양·보석 수
RING2 = {
    'ring5':  dict(band='gold', gem='ico', n=1),    'ring6':  dict(band='silv', gem='shard', n=1),
    'ring7':  dict(band='gold', gem='cube', n=1),   'ring8':  dict(band='dark', gem='ico', n=3),
    'ring9':  dict(band='silv', gem='star', n=1),   'ring10': dict(band='gold', gem='flat', n=1),
    'ring11': dict(band='dark', gem='flat', n=1),   'ring12': dict(band='dark', gem='ico', n=1, claw=True),
    'ring13': dict(band='gold', gem='ico', n=3),    'ring14': dict(band='gold', gem='sun', n=1),
}
def gemshape(kind, loc, r, m):
    x, y, z = loc
    if kind == 'ico': return prim('ico_sphere', loc, (r, r, r), m, subdivisions=1)
    if kind == 'shard': return prim('cone', loc, (r * .7, r * .7, r * 1.6), m, vertices=5)
    if kind == 'cube': return prim('cube', loc, (r * .7, r * .7, r * .7), m, rot=(R(45), R(35), 0))
    if kind == 'flat': return prim('cylinder', loc, (r * 1.1, r * .5, r * 1.1), m, rot=(R(90), 0, 0), vertices=8)
    if kind == 'star': return flat([(x + math.cos(R(90 + k * 36)) * (r * 1.4 if k % 2 == 0 else r * .6), z + math.sin(R(90 + k * 36)) * (r * 1.4 if k % 2 == 0 else r * .6)) for k in range(10)], -y + .01, m, th=.02)
    if kind == 'sun':
        o = prim('uv_sphere', loc, (r, r * .6, r), m)
        for k in range(8): a = k * math.pi / 4; prim('cone', (x + math.cos(a) * r * 1.5, y, z + math.sin(a) * r * 1.5), (r * .3, r * .3, r * .5), m, rot=(0, R(90) - a, 0), vertices=5)
        return o
def ring2(id_, c):
    S = RING2[id_]; M = metm(S['band']); g = gemm(c, .6)
    prim('torus', (0, 0, 0), (1, 1, 1), M, rot=(R(65), 0, 0), major_radius=.1, minor_radius=.02 if S['band'] != 'dark' else .026)
    pos = [(0, -.02, .1)] if S['n'] == 1 else [(-.055, -.01, .085), (0, -.02, .105), (.055, -.01, .085)]
    for k, p in enumerate(pos): gemshape(S['gem'], p, .05 if S['n'] == 1 or k == 1 else .03, g)
    if S.get('claw'):
        for a in (45, 135, 225, 315): prim('cone', (math.cos(R(a)) * .045, -.03, .1 + math.sin(R(a)) * .045), (.01, .01, .03), M, rot=(R(90), 0, R(a)), vertices=5)
    return (0, .03), .44
# 목걸이: 사슬 재질·펜던트 모양
NECK2 = {
    'neck5':  dict(ch='gold', pend='drop'),   'neck6':  dict(ch='silv', pend='shard'),
    'neck7':  dict(ch='gold', pend='bolt'),   'neck8':  dict(ch='dark', pend='eye'),
    'neck9':  dict(ch='silv', pend='star'),   'neck10': dict(ch='gold', pend='disc'),
    'neck11': dict(ch='dark', pend='drop'),   'neck12': dict(ch='dark', pend='flame'),
    'neck13': dict(ch='gold', pend='cross'),  'neck14': dict(ch='gold', pend='sun'),
}
def neck2(id_, c):
    S = NECK2[id_]; M = metm(S['ch']); g = gemm(c, .7)
    cu = bpy.data.curves.new('ch', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .008; sp = cu.splines.new('POLY'); N = 30; sp.points.add(N)
    for k in range(N + 1):
        t = math.pi * (k / N); sp.points[k].co = (.2 * math.cos(t + math.pi), 0, .26 - .26 * math.sin(t) ** .7, 1)
    o = bpy.data.objects.new('chain', cu); sc.collection.objects.link(o); cu.materials.append(M); reg(o)
    p = S['pend']; z = -.05
    if p == 'drop': prim('uv_sphere', (0, -.01, z), (.045, .03, .075), g); prim('torus', (0, 0, z), (1, 1, 1.4), M, rot=(R(90), 0, 0), major_radius=.055, minor_radius=.01)
    elif p == 'shard': gemshape('shard', (0, -.01, z), .05, g)
    elif p == 'bolt': flat([(-.02, .02), (.03, .02), (0, -.02), (.035, -.02), (-.03, -.11), (-.005, -.04), (-.035, -.04)], .01, g, th=.02)
    elif p == 'eye': prim('uv_sphere', (0, -.01, z), (.07, .03, .04), M); prim('uv_sphere', (0, -.035, z), (.028, .02, .028), g)
    elif p == 'star': gemshape('star', (0, -.01, z), .045, g)
    elif p == 'disc': prim('cylinder', (0, -.01, z), (.06, .06, .012), M, rot=(R(90), 0, 0), vertices=24); prim('uv_sphere', (0, -.025, z), (.03, .015, .03), g)
    elif p == 'flame': flat([(0, .03), (.03, -.02), (.04, -.07), (0, -.12), (-.04, -.07), (-.03, -.02)], .01, g, th=.025)
    elif p == 'cross':
        prim('cube', (0, -.01, z - .01), (.014, .01, .06), M); prim('cube', (0, -.01, z + .015), (.042, .01, .014), M); prim('uv_sphere', (0, -.025, z + .015), (.02, .012, .02), g)
    elif p == 'sun': gemshape('sun', (0, -.01, z), .035, g)
    return (0, .1), .55

def build(id_, kind, col):
    c = hexc(col)
    if kind == 'gold':
        for k, (x, z, rx) in enumerate([(-.12, 0, 0), (.1, 0, 0), (0, .02, 0), (-.05, .1, .3), (.07, .12, -.2), (0, .2, .5)]):
            lathe((x, 0, z), (x, 0, z + .035), [(0, .1), (.035, .1)], GOLD, n=28, lv=1).rotation_quaternion = Euler((R(70) + rx, 0, k), 'XYZ').to_quaternion()
        return (0, .08), .62
    if kind == 'pot1':   # 14b 잿바람 물약: 목이 긴 가는 병 + 코르크(진한 것은 더 큼)
        g = mat('glass', tuple(x * .45 for x in c), c, .08, scale=4, bump=.05); g.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 1
        k = 1.12 if id_ == 'haste2' else 1.
        lathe((0, 0, 0), (0, 0, .62 * k), [(0, .02), (.03, .11 * k), (.2, .12 * k), (.32, .08 * k), (.42, .035), (.54, .035), (.58, .04)], g, n=28)
        lathe((0, 0, .54), (0, 0, .64), [(0, .04), (.1, .042)], mat('cork', (.35, .22, .12), (.55, .38, .22), .9, scale=30), lv=1)
        return (0, .3 * k), .7
    if id_ in ('red', 'blue', 'fury', 'dew', 'blood', 'calm'):   # 둥근 병 + 코르크(14b 직업 물약도 같은 병, 색만 다름)
        g = mat('glass', tuple(x * .45 for x in c), c, .08, scale=4, bump=.05); g.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 1
        lathe((0, 0, 0), (0, 0, .5), [(0, .02), (.03, .14), (.12, .19), (.22, .17), (.3, .07), (.36, .05), (.42, .055)], g, n=28)
        lathe((0, 0, .4), (0, 0, .5), [(0, .05), (.1, .052)], mat('cork', (.35, .22, .12), (.55, .38, .22), .9, scale=30), lv=1)
        return (0, .25), .62
    if kind == 'use':   # 주문서: 구겨진 양피지 + 문양 + 색 밀랍 도장
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=24, y_subdivisions=18, size=1, location=(0, 0, 0), rotation=(R(90), 0, 0))
        p = bpy.context.object; p.scale = (.5, .4, 1); p.data.materials.append(PARCH); reg(p)
        for v in p.data.vertices: x, y = v.co.x, v.co.y; v.co.z = .03 * math.sin(x * 9 + y * 4) + .02 * math.cos(y * 13) + .06 * x * x
        sd = p.modifiers.new('s', 'SUBSURF'); sd.levels = sd.render_levels = 1; s2 = p.modifiers.new('sd', 'SOLIDIFY'); s2.thickness = .006; bpy.ops.object.shade_smooth()
        if id_ == 'ret':   # 아치(문) 문양
            for k in range(10):   # 반원 띠를 조각 사각형으로(오목 다각형 깨짐 방지)
                t0, t1 = k * math.pi / 10, (k + 1) * math.pi / 10
                q = lambda t, r: (r * math.cos(t), .02 + r * math.sin(t))
                flat([q(t0, .07), q(t0, .12), q(t1, .12), q(t1, .07)], .07, DARKI)
            flat([(.07, .02), (.12, .02), (.12, -.12), (.07, -.12)], .07, DARKI); flat([(-.12, .02), (-.07, .02), (-.07, -.12), (-.12, -.12)], .07, DARKI)
        elif id_ == 'sw':   # 칼 문양
            flat([(-.015, -.1), (.015, -.1), (.015, .1), (0, .14), (-.015, .1)], .07, DARKI); flat([(-.07, -.06), (.07, -.06), (.07, -.035), (-.07, -.035)], .07, DARKI)
        else:   # 방패 문양
            flat([(-.09, .1), (.09, .1), (.09, 0), (0, -.12), (-.09, 0)], .07, DARKI)
        prim('cylinder', (.14, -.07, -.1), (.045, .045, .012), mat('wax', tuple(x * .5 for x in c), c, .4), rot=(R(90), 0, 0), vertices=16)
        return (0, 0), .62
    if kind == 'wep' and id_ in WEP2: return wep2(id_, c)
    if kind == 'arm' and id_ in ARM2: armor2(id_, c); return (0, (WZ + SZ) / 2 + .02), .95
    if kind == 'ring' and id_ in RING2: return ring2(id_, c)
    if kind == 'neck' and id_ in NECK2: return neck2(id_, c)
    if kind == 'wep':   # 대각선 칼
        L, w = {'dagger': (.42, .045), 'sword': (.85, .042), 'great': (.95, .07), 'ember': (.92, .065), 'tide': (.98, .06)}[id_]
        bl = mat('tideb', (.12, .35, .4), (.55, .9, .95), .3, .7, emit=(.3, .85, .95), es=.5) if id_ == 'tide' else STEEL(c) if id_ != 'ember' else mat('emb', (.5, .12, .03), (1, .45, .12), .35, .6, emit=(1, .35, .08), es=.8)
        if id_ == 'dagger': bl = mat('rust', (.3, .2, .14), (.62, .56, .52), .6, .6, scale=25, bump=.4)
        root_ = pivot('wp', (0, 0, 0)); obs = [
            lathe((0, 0, .04), (0, 0, .04 + L), [(0, w), (L * .85, w * .8), (L, .002)], bl, ey=.25, n=8, lv=1),
            lathe((-.1 - w, 0, .04), (.1 + w, 0, .04), [(0, .015), (.02, .022), (.2 + 2 * w - .02, .022), (.2 + 2 * w, .015)], GOLD, n=8, lv=1),
            lathe((0, 0, -.14), (0, 0, .04), [(0, .018), (.18, .016)], mat('grip', (.12, .06, .03), (.25, .14, .08), .8, scale=40), n=8, lv=1),
            prim('uv_sphere', (0, 0, -.15), (.03, .03, .03), GOLD)]
        for o in obs: o.parent = root_
        root_.rotation_euler = (0, R(-45), 0); root_.location = (0, 0, -(L - .18) / 2 * .0)
        return (0, 0), .3 + L * .78
    if kind == 'arm':
        armor(id_, col); return (0, (WZ + SZ) / 2 + .02), .95
    if kind == 'ring':
        g = mat('gem', tuple(x * .5 for x in c), c, .1, emit=c, es=.6); prim('ico_sphere', (0, -.02, .1), (.05, .05, .05), g, subdivisions=1)
        prim('torus', (0, 0, 0), (1, 1, 1), GOLD, rot=(R(65), 0, 0), major_radius=.1, minor_radius=.022)
        return (0, .03), .42
    if kind == 'neck':
        cu = bpy.data.curves.new('ch', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .008; sp = cu.splines.new('POLY'); N = 30; sp.points.add(N)
        for k in range(N + 1):
            t = math.pi * (k / N); sp.points[k].co = (.2 * math.cos(t + math.pi), 0, .26 - .26 * math.sin(t) ** .7, 1)
        o = bpy.data.objects.new('chain', cu); sc.collection.objects.link(o); cu.materials.append(GOLD); reg(o)
        prim('uv_sphere', (0, -.01, -.04), (.055, .03, .07), mat('gem', tuple(x * .5 for x in c), c, .1, emit=c, es=.6))
        prim('torus', (0, 0, -.04), (1, 1, 1.3), GOLD, rot=(R(90), 0, 0), major_radius=.06, minor_radius=.012)
        return (0, .1), .55

FR = {}
for id_ in IDS:
    CUR[0] = id_; kind, col = ITEMS[id_]; FR[id_] = build(id_, kind, col)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
def light(kind, rot, energy, col):
    l = bpy.data.objects.new(kind, bpy.data.lights.new(kind, 'SUN')); l.data.energy = energy; l.data.color = col
    l.rotation_euler = [R(v) for v in rot]; sc.collection.objects.link(l)
light('key', (55, -25, -40), 4.2, (1, .95, .85)); light('fill', (70, 0, 140), .8, (.8, .85, 1))   # 왼쪽 위에서(원작 아이콘)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.7, .72, .75, 1); bg.inputs['Strength'].default_value = .3
sc.view_settings.view_transform = 'Standard'; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.image_settings.file_format = 'PNG'
for id_ in IDS:
    for k, g in GROUP.items():
        for o in g: o.hide_render = k != id_
    for o in sc.objects:   # 몸 껍질 외 남은 몸(뼈대만 있음)은 숨김
        if o.type == 'MESH' and not any(o in g for g in GROUP.values()): o.hide_render = True
    (cx, cz), ws = FR[id_]
    cam.data.ortho_scale = ws; cam.rotation_euler = (R(80), 0, 0)
    cam.location = (cx, -10, cz + 10 * math.tan(R(10)))
    sc.render.filepath = os.path.join(OUT, id_ + '.png'); bpy.ops.render.render(write_still=True)
json.dump({'ids': IDS, 'size': SIZE}, open(os.path.join(OUT, 'meta.json'), 'w'))
