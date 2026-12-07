# 주인공(기사·궁수·마법사) 렌더링: 겹(layer)별로 따로 렌더 → 게임에서 장비 색을 입힌다
#   body: 피부·망토·장식(색 고정) / armor: 회색 렌더(갑옷 색 곱하기) / w0..w3: 무기 단계별(무기 색 곱하기)
# 다른 겹은 holdout(투명 구멍)으로 가려 앞뒤 가림이 맞는다. 외부 에셋 없음
# 실행: <bpy 파이썬> tools/art/hero.py -- <출력폴더> <knight|archer|mage> [크기px] [방향목록|all]
import bpy, bmesh, math, sys, os, json
from mathutils import Vector, Matrix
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
CLOTH = mat('cloth', *CAPE, .9, scale=6, bump=.4)
GOLD = mat('gold', (.6, .42, .12), (.95, .75, .3), .3, .9, scale=20)
# 회색 겹(게임에서 색 곱하기): 밝은 회색 + 미세 요철
ARM = mat('armor', (.78, .78, .78), (.95, .95, .95), .35 if CLS == 'knight' else .75, .8 if CLS == 'knight' else 0., scale=16, bump=.3)
WEP = mat('wep', (.7, .7, .7), (.9, .9, .9), .3, .85, scale=20, bump=.1)
NAVY = mat('navy', (.02, .03, .08), (.06, .08, .18), .92, scale=8, bump=.3)          # 요정: 짙은 남색 윗옷(원작 참고 화면)
WHITE = mat('white', (.62, .62, .66), (.86, .86, .9), .92, scale=7, bump=.35)       # 요정 소매·앞판, 마법사 로브
DARK = mat('dark', (.03, .03, .04), (.09, .08, .09), .8, scale=10, bump=.3)         # 요정 바지
BLOND = mat('blond', (.55, .42, .16), (.9, .78, .42), .6, scale=40)                  # 요정 금발
CREAM = mat('cream', (.62, .56, .42), (.9, .85, .7), .92, scale=7, bump=.35)          # 마법사 로브: 크림색(공식 직업 그림 참고)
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

root = pivot('root', (0, 0, 0)); hip = pivot('hip', (0, 0, .95), root); chest = pivot('chest', (0, 0, 1.15), hip); head = pivot('head', (0, 0, 1.55), chest)
mage, archer, knight = CLS == 'mage', CLS == 'archer', CLS == 'knight'
MAIL = mat('mail', (.18, .18, .2), (.42, .42, .45), .45, .9, scale=120, bump=1.0)   # 사슬 갑옷(색 고정, 몸 겹)
def plate(loc, scale, parent, rot=(0, 0, 0), m=None, layer='armor', lv=2):   # 둥글린 판(가장자리 각이 살아 있는 상자)
    o = part('cube', loc, scale, m or ARM, parent, layer, rot=rot); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .45; bv.segments = 3; bv.limit_method = 'NONE'
    sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sd.render_levels = lv; return o
# 몸통: 돌림체(lathe) 한 덩어리 + 세분화 → 블록 느낌 없이 이어지는 곡면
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
T = {'knight': ((ARM, 'armor'), (MAIL, 'body'), [(0, .16), (.1, .165), (.27, .24), (.4, .255), (.48, .2), (.53, .07)], [(0, .19), (.12, .2), (.24, .175), (.3, .16)]),
     'archer': ((NAVY, 'body'), (DARK, 'body'), [(0, .135), (.1, .14), (.27, .2), (.4, .205), (.48, .16), (.53, .06)], [(0, .155), (.12, .16), (.24, .145), (.3, .135)]),
     'mage': ((CREAM, 'body'), (CREAM, 'body'), [(0, .15), (.1, .155), (.27, .215), (.4, .22), (.48, .17), (.53, .06)], [(0, .17), (.12, .18), (.24, .16), (.3, .15)])}[CLS]
lathe((0, 0, 1.0), (0, 0, 1.53), T[2], T[0][0], chest, T[0][1], ey=.7)        # 허리→가슴→어깨
lathe((0, 0, .8), (0, 0, 1.1), T[3], T[1][0], hip, T[1][1], ey=.75)           # 골반
if archer:   # 흰 앞판
    plate((0, -.135, 1.2), (.06, .012, .18), chest, rot=(R(8), 0, 0), m=WHITE, layer='body', lv=1)
    plate((0, -.125, .9), (.05, .012, .12), hip, rot=(R(4), 0, 0), m=WHITE, layer='body', lv=1)
if mage:     # 금색 앞섶
    plate((0, -.15, 1.25), (.03, .012, .2), chest, rot=(R(8), 0, 0), m=GOLD, layer='body', lv=1)
band(1.06, .185 if knight else .16 if archer else .175, .06, GOLD if knight else ARM, hip, 'body' if knight else 'armor')   # 허리띠(궁수·마법사: 장비 색)
if mage:     # 로브 자락: 아래로 퍼지는 치마 + 주름 + 고르지 않은 밑단
    sk = lathe((0, 0, .1), (0, 0, 1.0), [(-.04, .3), (0, .35), (.3, .3), (.6, .23), (.85, .18), (.9, .17)], CREAM, hip, 'body', ey=.85, n=24)
    tf = bpy.data.textures.new('robe', 'WOOD'); tf.wood_type = 'BANDNOISE'; tf.noise_scale = .12
    dm = sk.modifiers.new('d', 'DISPLACE'); dm.texture = tf; dm.strength = .03
    band(.13, .35, .05, GOLD, hip, 'body', ey=.85)
    plate((0, -.2, .6), (.045, .012, .3), hip, rot=(R(-8), 0, 0), layer='armor', lv=1)   # 앞 띠(장비 색)
cp = part('cube', (0, .17, .95), (.24, .02, .52) if knight else (.001, .001, .001), CLOTH, chest, 'body', rot=(R(9), 0, 0))       # 망토 + 세로 주름 (요정은 망토 없음)
cs_ = cp.modifiers.new('s', 'SUBSURF'); cs_.levels = cs_.render_levels = 3; tw = bpy.data.textures.new('fold', 'WOOD'); tw.wood_type = 'BANDNOISE'; tw.noise_scale = .25
dsp = cp.modifiers.new('d', 'DISPLACE'); dsp.texture = tw; dsp.strength = .025; dsp.direction = 'Y'
if knight:
    LEA = mat('leather', (.16, .09, .05), (.32, .2, .11), .7, scale=20, bump=.4)
    plate((0, -.05, 1.31), (.18, .11, .16), chest, rot=(R(-6), 0, 0))                    # 가슴판
    plate((0, -.155, 1.32), (.016, .016, .14), chest, lv=1)                                  # 가운데 능선
    plate((0, -.2, .74), (.09, .01, .2), hip, rot=(R(4), 0, 0), m=CLOTH, layer='body', lv=1)       # 앞 휘장(망토 색, 고정)
    part('cube', (0, -.205, .9), (.03, .013, .03), GOLD, hip, 'body')                      # 휘장 장식
    for a in (-55, -18, 18, 55):                                                          # 허리 판(태싯)
        r_ = R(a); plate((math.sin(r_) * .2, -math.cos(r_) * .16, .9), (.08, .025, .1), hip, rot=(R(12), 0, -r_), lv=1)
    for x in (-1, 1):
        plate((x * .1, -.16, 1.33), (.01, .012, .16), chest, m=LEA, layer='body', lv=1)            # 가죽 끈
        for k, (z, sc_) in enumerate(((1.5, .15), (1.42, .13))):                           # 겹친 어깨판
            part('uv_sphere', (x * (.25 + k * .03), 0, z - .02), (sc_ * .85, .12, .07), ARM, chest, 'armor', rot=(0, R(-x * (25 + k * 14)), 0))
if knight: lathe((0, 0, .66), (0, 0, .98), [(0, .23), (.1, .215), (.32, .18)], MAIL, hip, 'body', ey=.8)   # 사슬 치마(아래로 퍼짐)
# 머리: 15% 작게 + 목
lathe((0, -.005, 1.48), (0, -.005, 1.6), [(0, .062), (.06, .052), (.12, .055)], SKIN, head, 'body', lv=1)
part('uv_sphere', (0, -.01, 1.67), (.102, .11, .12), SKIN, head, 'body')
HC = HAIR if knight else BLOND
part('uv_sphere', (0, .015, 1.735), (.115, .125, .095), HC, head, 'body')                  # 머리 위
for x, y, z, s_ in ((-.07, -.07, 1.74, .045), (.0, -.09, 1.75, .05), (.07, -.07, 1.74, .045), (-.1, .01, 1.7, .05), (.1, .01, 1.7, .05)):
    part('uv_sphere', (x, y, z), (s_, s_ * .8, s_ * .7), HC, head, 'body')                  # 앞머리·옆머리 다발
if knight:
    part('uv_sphere', (0, .07, 1.64), (.1, .06, .09), HC, head, 'body')
    lathe((0, .01, 1.47), (0, .01, 1.54), [(0, .1), (.07, .085)], ARM, chest, 'armor', ey=.9, lv=1)   # 목 보호대
elif archer:   # 뒤로 길게 + 뾰족 귀
    lathe((0, .08, 1.72), (0, .1, 1.38), [(0, .07), (.15, .075), (.3, .05), (.36, .02)], HC, head, 'body', ey=.6)
    for x in (-1, 1): part('cone', (x * .11, .0, 1.68), (1, 1, 1), SKIN, head, 'body', radius1=.022, radius2=.002, depth=.1, rot=(0, R(x * 70), R(x * 10)))
else:          # 어깨까지 + 높은 깃
    part('uv_sphere', (0, .06, 1.6), (.12, .085, .12), HC, head, 'body')
    lathe((0, .01, 1.46), (0, .01, 1.56), [(0, .14), (.1, .12)], CREAM, chest, 'body', ey=.9, lv=1)
for x in (-.038, .038): part('uv_sphere', (x, -.105, 1.675), (.013, .008, .013), mat('eye', (.05, .05, .08), (.1, .1, .15)), head, 'body')
# 팔·다리: 굵기 → 손목·발목으로 가늘게
AR = {'knight': (.068, .055, .058, .042), 'archer': (.052, .042, .045, .034), 'mage': (.058, .05, .05, .07)}[CLS]   # 마법사 아래팔: 소매가 넓게 퍼짐
LG = {'knight': (.088, .062, .066, .044), 'archer': (.072, .052, .056, .036), 'mage': (.08, .058, .06, .04)}[CLS]
J = {}
for s, x in (('l', 1), ('r', -1)):
    part('uv_sphere', (x * .25, 0, 1.46), (.14, .13, .1) if knight else (.068, .066, .052), ARM, chest, 'armor')   # 어깨: 장비 색
    sh = pivot('sh_' + s, (x * .23, 0, 1.43), chest); J['sh_' + s] = sh
    limb((x * .23, 0, 1.43), (x * .25, 0, 1.13), AR[0], AR[1], MAIL if knight else WHITE if archer else CREAM, sh, 'body')   # 기사 위팔: 사슬(색 고정)
    el = pivot('el_' + s, (x * .25, 0, 1.13), sh); J['el_' + s] = el
    limb((x * .25, 0, 1.13), (x * .26, -.02, .88), AR[2], AR[3], ARM if knight else WHITE if archer else CREAM, el, 'armor' if knight else 'body', bulge=.1)
    band(.92, AR[3] * 1.2 if not mage else .045, .05, ARM, el, 'armor', ey=1., x=x * .26, y=-.02)   # 팔목 보호대(장비 색)
    part('uv_sphere', (x * .26, -.03, .83), (.034, .038, .042), BOOT if knight else SKIN, el, 'body')
    hp = pivot('hp_' + s, (x * .1, 0, .9), hip); J['hp_' + s] = hp
    limb((x * .1, 0, .9), (x * .095, 0, .5), LG[0], LG[1], MAIL if knight else DARK if archer else CREAM, hp, 'body', bulge=.1)
    kn = pivot('kn_' + s, (x * .095, 0, .5), hp); J['kn_' + s] = kn
    if knight: part('uv_sphere', (x * .095, -.055, .5), (.058, .048, .062), ARM, kn, 'armor')   # 무릎판
    limb((x * .095, 0, .5), (x * .09, .01, .11), LG[2], LG[3], ARM if knight else DARK if archer else CREAM, kn, 'armor' if knight else 'body', bulge=.18, ey=.95)
    bm_, bl_ = (BOOT, 'body') if not archer else (ARM, 'armor')
    lathe((x * .09, .045, .055), (x * .09, -.16, .055), [(-.02, .02), (0, .05), (.07, .056), (.16, .042), (.2, .018)], bm_, kn, bl_, ey=.75)   # 발: 뒤꿈치 넓고 앞코 좁게
    lathe((x * .09, .01, .03), (x * .09, .01, .2 if not archer else .26), [(0, .052), (.12, .05), (.2, .052)], bm_, kn, bl_, lv=1)   # 장화 목
# 무기(오른손) — 단계별 겹 w0..w3
wp = pivot('wep', (-.28, -.03, .82), J['el_r'])
if knight:
    for i, L in enumerate((.18, .26, .31, .34)):   # 게임 wlen 18/26/31/34 에 맞춘 길이 단계
        bl = L * 2.4
        w_ = .018 + i * .003   # 날: 끝으로 가늘어지는 납작한 칼날(두께 x, 너비 z)
        lathe((-.28, -.07, .84), (-.28, -.07 - bl, .84), [(0, w_), (bl * .8, w_ * .85), (bl, .002)], WEP, wp, f'w{i}', ey=2.2, n=8, lv=1)
        lathe((-.28 - .08 - i * .01, -.07, .83), (-.28 + .08 + i * .01, -.07, .83), [(0, .012), (.02, .02), (.14 + i * .02, .02), (.16 + i * .02, .012)], WEP, wp, f'w{i}', n=8, lv=1)   # 코등이
    lathe((.37, -.02, 1.0), (.45, -.02, 1.0), [(0, .19), (.015, .2), (.04, .17), (.07, .08), (.08, .0)], ARM, J['el_l'], 'armor', ey=1.2, n=24)   # 방패: 볼록한 원형, 세로로 약간 길게
    lathe((.365, -.02, 1.0), (.39, -.02, 1.0), [(0, .2), (.025, .205)], GOLD, J['el_l'], 'body', ey=1.2, n=24, lv=1)   # 방패 테
elif archer:   # 활: 왼손, 회색(무기 색)
    bw = pivot('bow', (.28, -.03, .82), J['el_l'])
    bend = lambda t: -.08 - .16 * (1 - t * t) + .05 * max(0, abs(t) - .8) * 5   # 큰 리커브 장궁(끝이 바깥으로 휨)
    cu = bpy.data.curves.new('bowc', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .028; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); P = [(-1 + k / 12) for k in range(25)]; sp.points.add(len(P) - 1)
    for k, t in enumerate(P): sp.points[k].co = (.28, bend(t), .82 + t * .8, 1)
    bo = bpy.data.objects.new('bow_w0', cu); sc.collection.objects.link(bo); cu.materials.append(WOOD)
    bo.parent = bw; bo.matrix_parent_inverse = bw.matrix_world.inverted(); LAYER[bo.name] = 'w0'   # 한 줄 곡선 → 이음 없이 매끈
    seg((.28, bend(-1), .02), (.28, bend(1), 1.62), .004, .004, mat('str', (.9, .9, .85), (1, 1, .95)), bw, 'body')
    part('cylinder', (-.1, .16, 1.25), (.07, .07, .22), BOOT, chest, 'body', rot=(R(15), 0, 0))   # 화살통
else:   # 지팡이 + 구슬
    seg((-.28, -.06, .2), (-.28, -.06, 1.55), .025, .02, WOOD, wp, 'w0')
    part('uv_sphere', (-.28, -.06, 1.62), (.07, .07, .07), WEP, wp, 'w0')

def pose(an, t):
    for o in [hip, chest, head, wp, *J.values(), *([bw] if archer else [])]: o.rotation_euler = (0, 0, 0)
    hip.location = (0, 0, .95); s = math.sin(t * 2 * math.pi)
    J['sh_l'].rotation_euler.x = -.25; J['el_l'].rotation_euler.x = -.6 if knight else -.3
    if knight and an != 'atk': wp.rotation_euler.x = 1.1   # 칼끝을 앞 아래로
    if an == 'idle':
        chest.rotation_euler = (.08 + s * .02, 0, .22); head.rotation_euler = (.12, 0, -.12); hip.rotation_euler = (0, .04, -.1); hip.location.z = .93 - abs(s) * .008
        J['sh_r'].rotation_euler.x = -.5 + s * .03; J['el_r'].rotation_euler.x = -.7; J['el_l'].rotation_euler.x -= .2
        J['hp_l'].rotation_euler = (-.25, -.12, 0); J['kn_l'].rotation_euler.x = .3; J['hp_r'].rotation_euler = (.12, .1, 0); J['kn_r'].rotation_euler.x = .12   # 앞뒤로 벌린 전투 자세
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

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.9
cam.location = (0, -10, 10 * math.tan(R(30)) + .95); cam.rotation_euler = (R(60), 0, 0)
def light(kind, rot, energy, col):
    l = bpy.data.objects.new(kind, bpy.data.lights.new(kind, 'SUN')); l.data.energy = energy; l.data.color = col
    l.rotation_euler = [R(v) for v in rot]; sc.collection.objects.link(l)
light('key', (45, 0, -65), 5.5, (1, .93, .8)); light('sun', (45, 0, 140), .8, (1, .95, .85)); light('rim', (65, 0, 200), .9, (.7, .8, 1))   # 몬스터와 같은 고전풍 조명(06-graphics 17장)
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
