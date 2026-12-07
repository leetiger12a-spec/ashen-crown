# 주인공(기사·궁수·마법사) 렌더링: 겹(layer)별로 따로 렌더 → 게임에서 장비 색을 입힌다
#   body: 피부·망토·장식(색 고정) / armor: 회색 렌더(갑옷 색 곱하기) / w0..w3: 무기 단계별(무기 색 곱하기)
# 다른 겹은 holdout(투명 구멍)으로 가려 앞뒤 가림이 맞는다. 외부 에셋 없음
# 실행: <bpy 파이썬> tools/art/hero.py -- <출력폴더> <knight|archer|mage> [크기px] [방향목록|all]
import bpy, math, sys, os, json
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
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .08   # 틈·겹친 곳을 어둡게 → 판금 이음새가 또렷
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .2
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(ao.outputs['AO'], mr.inputs['Value'])
    nt.links.new(cr.outputs['Color'], mx.inputs['A']); nt.links.new(mr.outputs['Result'], mx.inputs['B']); nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

CAPE = {'knight': ((.05, .35, .26), (.12, .6, .45)), 'archer': ((.2, .4, .1), (.4, .65, .22)), 'mage': ((.25, .16, .6), (.45, .32, .85))}[CLS]
SKIN = mat('skin', (.62, .45, .35), (.78, .58, .46), .6, scale=8, bump=.1)
HAIR = mat('hair', (.12, .08, .05), (.25, .16, .1), .7, scale=30)
BOOT = mat('boot', (.12, .08, .05), (.26, .17, .1), .7, scale=14)
CLOTH = mat('cloth', *CAPE, .9, scale=6, bump=.4)
GOLD = mat('gold', (.6, .42, .12), (.95, .75, .3), .3, .9, scale=20)
# 회색 겹(게임에서 색 곱하기): 밝은 회색 + 미세 요철
ARM = mat('armor', (.78, .78, .78), (.95, .95, .95), .35 if CLS == 'knight' else .75, .8 if CLS == 'knight' else 0., scale=16, bump=.3)
WEP = mat('wep', (.7, .7, .7), (.9, .9, .9), .3, .85, scale=20, bump=.1)
NAVY = mat('navy', (.02, .03, .08), (.06, .08, .18), .8, scale=8, bump=.3)          # 요정: 짙은 남색 윗옷(원작 참고 화면)
WHITE = mat('white', (.62, .62, .66), (.86, .86, .9), .85, scale=7, bump=.35)       # 요정 소매·앞판, 마법사 로브
DARK = mat('dark', (.03, .03, .04), (.09, .08, .09), .8, scale=10, bump=.3)         # 요정 바지
BLOND = mat('blond', (.55, .42, .16), (.9, .78, .42), .6, scale=40)                  # 요정 금발
CREAM = mat('cream', (.62, .56, .42), (.9, .85, .7), .8, scale=7, bump=.35)          # 마법사 로브: 크림색(공식 직업 그림 참고)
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
# 몸통
if knight:
    part('uv_sphere', (0, 0, 1.3), (.27, .19, .27), ARM, chest, 'armor')
    part('uv_sphere', (0, 0, .98), (.22, .17, .15), ARM, hip, 'armor')
elif archer:   # 가는 체형, 남색 윗옷 + 흰 앞판
    part('uv_sphere', (0, 0, 1.3), (.22, .16, .26), NAVY, chest, 'body')
    part('uv_sphere', (0, 0, .98), (.19, .15, .14), DARK, hip, 'body')
    part('cube', (0, -.16, 1.18), (.07, .012, .2), WHITE, chest, 'body', rot=(R(6), 0, 0))     # 흰 앞판
    part('cube', (0, -.165, .86), (.06, .012, .14), WHITE, hip, 'body', rot=(R(4), 0, 0))
else:          # 크림색 긴 로브
    part('uv_sphere', (0, 0, 1.3), (.24, .18, .27), CREAM, chest, 'body')
    part('uv_sphere', (0, 0, .98), (.21, .17, .15), CREAM, hip, 'body')
    part('cube', (0, -.17, 1.25), (.035, .012, .22), GOLD, chest, 'body', rot=(R(6), 0, 0))   # 금색 앞섶
part('torus', (0, 0, 1.06), (.2, .15, .4) if not archer else (.17, .13, .4), GOLD if knight else ARM, hip, 'body' if knight else 'armor', major_radius=1, minor_radius=.12)   # 허리띠(궁수·마법사: 장비 색)
if mage: part('cone', (0, 0, .58), (1, 1, 1), CREAM, hip, 'body', radius1=.34, radius2=.18, depth=.82, vertices=24); part('torus', (0, 0, .18), (.335, .335, .15), GOLD, hip, 'body', major_radius=1, minor_radius=.07); part('cube', (0, -.19, .62), (.05, .012, .32), ARM, hip, 'armor', rot=(R(-8), 0, 0))   # 로브 자락 + 앞 띠(장비 색)
cp = part('cube', (0, .17, .95), (.24, .02, .52) if knight else (.001, .001, .001), CLOTH, chest, 'body', rot=(R(9), 0, 0))       # 망토 + 세로 주름 (요정은 망토 없음)
cs_ = cp.modifiers.new('s', 'SUBSURF'); cs_.levels = cs_.render_levels = 3; tw = bpy.data.textures.new('fold', 'WOOD'); tw.wood_type = 'BANDNOISE'; tw.noise_scale = .25
dsp = cp.modifiers.new('d', 'DISPLACE'); dsp.texture = tw; dsp.strength = .025; dsp.direction = 'Y'
def plate(loc, scale, parent, rot=(0, 0, 0), m=None, layer='armor', lv=2):   # 둥글린 판(가장자리 각이 살아 있는 상자)
    o = part('cube', loc, scale, m or ARM, parent, layer, rot=rot); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .45; bv.segments = 3; bv.limit_method = 'NONE'
    sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sd.render_levels = lv; return o
if knight:
    MAIL = mat('mail', (.18, .18, .2), (.42, .42, .45), .45, .9, scale=120, bump=1.0)   # 사슬 갑옷(색 고정, 몸 겹)
    LEA = mat('leather', (.16, .09, .05), (.32, .2, .11), .7, scale=20, bump=.4)
    plate((0, -.03, 1.31), (.22, .15, .21), chest, rot=(R(-4), 0, 0))                    # 가슴판
    plate((0, -.17, 1.33), (.02, .02, .17), chest, lv=1)                                  # 가운데 능선
    part('cylinder', (0, 0, .86), (.22, .17, .14), MAIL, hip, 'body', vertices=24)        # 사슬 치마
    part('cube', (0, -.2, .74), (.1, .012, .2), CLOTH, hip, 'body', rot=(R(4), 0, 0))       # 앞 휘장(망토 색, 고정)
    part('cube', (0, -.205, .9), (.03, .013, .03), GOLD, hip, 'body')                      # 휘장 장식
    for a in (-55, -18, 18, 55):                                                          # 허리 판(태싯)
        r_ = R(a); plate((math.sin(r_) * .2, -math.cos(r_) * .16, .9), (.08, .025, .1), hip, rot=(R(12), 0, -r_), lv=1)
    for x in (-1, 1):
        part('cube', (x * .12, -.18, 1.35), (.012, .02, .2), LEA, chest, 'body')            # 가죽 끈
        for k, (z, sc_) in enumerate(((1.5, .15), (1.42, .13))):                           # 겹친 어깨판
            part('uv_sphere', (x * (.25 + k * .03), 0, z - .02), (sc_ * .85, .12, .07), ARM, chest, 'armor', rot=(0, R(-x * (25 + k * 14)), 0))
# 머리
part('uv_sphere', (0, -.01, 1.66), (.12, .13, .14), SKIN, head, 'body')
if knight:
    part('uv_sphere', (0, .01, 1.73), (.145, .155, .12), ARM, head, 'armor', segments=28, ring_count=14)   # 얼굴이 보이는 반구 투구(작은 화면에서 사람으로 읽힘)
    part('torus', (0, .01, 1.72), (.145, .155, .3), ARM, head, 'armor', major_radius=1, minor_radius=.1)
    plate((0, -.15, 1.68), (.014, .012, .07), head, lv=1)                                  # 코가리개
    for x in (-1, 1): plate((x * .11, -.06, 1.62), (.03, .07, .07), head, rot=(0, 0, R(x * 20)), lv=1)   # 볼가리개
    part('uv_sphere', (0, .1, 1.62), (.12, .06, .07), MAIL, head, 'body')                  # 목 사슬
    part('cone', (0, .02, 1.88), (1, 1, 1), CLOTH, head, 'body', radius1=.03, radius2=.06, depth=.12, rot=(R(-20), 0, 0))   # 투구 깃
elif archer:   # 금발(뒤로 길게) + 뾰족 귀
    part('uv_sphere', (0, .02, 1.73), (.14, .15, .12), BLOND, head, 'body')
    part('uv_sphere', (0, .1, 1.55), (.1, .06, .17), BLOND, head, 'body')
    for x in (-1, 1): part('cone', (x * .13, .0, 1.68), (1, 1, 1), SKIN, head, 'body', radius1=.025, radius2=.002, depth=.12, rot=(0, R(x * 70), R(x * 10)))
else:          # 금발(어깨까지) + 높은 깃(공식 직업 그림)
    part('uv_sphere', (0, .02, 1.73), (.14, .15, .12), BLOND, head, 'body')
    part('uv_sphere', (0, .07, 1.6), (.14, .1, .13), BLOND, head, 'body')
    part('cylinder', (0, .02, 1.5), (.15, .14, .06), CREAM, chest, 'body', vertices=20)
for x in (-.045, .045): part('uv_sphere', (x, -.125, 1.67), (.015, .01, .015), mat('eye', (.05, .05, .08), (.1, .1, .15)), head, 'body')
# 팔·다리
J = {}
for s, x in (('l', 1), ('r', -1)):
    part('uv_sphere', (x * .26, 0, 1.46), (.14, .13, .1) if knight else (.09, .085, .07), ARM, chest, 'armor')   # 어깨: 장비 색
    sh = pivot('sh_' + s, (x * .25, 0, 1.43), chest); J['sh_' + s] = sh
    seg((x * .25, 0, 1.43), (x * .27, 0, 1.12), .075 if not archer else .062, .068 if not archer else .056, MAIL if knight else WHITE if archer else CREAM, sh, 'body')   # 기사: 위팔은 사슬(색 고정) → 판금만 색이 바뀜
    el = pivot('el_' + s, (x * .27, 0, 1.12), sh); J['el_' + s] = el
    if knight: part('torus', (x * .28, -.01, .92), (.075, .075, .1), ARM, el, 'armor', major_radius=1, minor_radius=.3)   # 건틀릿 손목 테
    seg((x * .27, 0, 1.12), (x * .28, -.02, .86), .068 if not archer else .056, .06 if not archer else .05, ARM if knight else WHITE if archer else CREAM, el, 'armor' if knight else 'body')
    if not knight: part('torus', (x * .28, -.02, .93), (.06, .06, .14), ARM, el, 'armor', major_radius=1, minor_radius=.3)   # 팔목 보호대(장비 색)
    part('uv_sphere', (x * .28, -.03, .82), (.045, .05, .05), BOOT if knight else SKIN, el, 'body')
    hp = pivot('hp_' + s, (x * .1, 0, .9), hip); J['hp_' + s] = hp
    seg((x * .1, 0, .9), (x * .1, 0, .5), .095 if not archer else .075, .085 if not archer else .065, MAIL if knight else DARK if archer else CREAM, hp, 'body')
    kn = pivot('kn_' + s, (x * .1, 0, .5), hp); J['kn_' + s] = kn
    if knight: part('uv_sphere', (x * .1, -.07, .5), (.065, .055, .07), ARM, kn, 'armor'); part('torus', (x * .1, 0, .2), (.09, .08, .12), ARM, kn, 'armor', major_radius=1, minor_radius=.25)   # 무릎판·정강이 테
    seg((x * .1, 0, .5), (x * .1, .01, .12), .08 if not archer else .062, .07 if not archer else .055, ARM if knight else DARK if archer else CREAM, kn, 'armor' if knight else 'body')
    part('cube', (x * .1, -.05, .06), (.08, .14, .07) if not archer else (.065, .12, .11), BOOT if not archer else ARM, kn, 'body' if not archer else 'armor')   # 요정: 장화(장비 색)
# 무기(오른손) — 단계별 겹 w0..w3
wp = pivot('wep', (-.28, -.03, .82), J['el_r'])
if knight:
    for i, L in enumerate((.18, .26, .31, .34)):   # 게임 wlen 18/26/31/34 에 맞춘 길이 단계
        bl = L * 2.4
        part('cube', (-.28, -.07 - bl / 2, .84), (.022 + i * .004, bl / 2, .04 + i * .006), WEP, wp, f'w{i}')
        part('cube', (-.28, -.07, .83), (.08 + i * .01, .02, .025), WEP, wp, f'w{i}')
    part('cylinder', (.4, -.02, 1.0), (.2, .2, .025), ARM, J['el_l'], 'armor', rot=(0, R(90), 0), vertices=28)   # 방패
    part('torus', (.42, -.02, 1.0), (.2, .2, .2), GOLD, J['el_l'], 'body', rot=(0, R(90), 0), major_radius=1, minor_radius=.08)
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
        chest.rotation_euler.x = .05 + s * .02; hip.location.z = .93 - abs(s) * .008; J['sh_r'].rotation_euler.x = -.35 + s * .03; J['el_r'].rotation_euler.x = -.35
        for s_, k in (('l', -1), ('r', 1)): J['hp_' + s_].rotation_euler.y = k * .09; J['hp_' + s_].rotation_euler.x = -.08; J['kn_' + s_].rotation_euler.x = .16   # 다리 벌리고 무릎 살짝
    elif an == 'walk':
        J['hp_l'].rotation_euler.x = -s * .5; J['hp_r'].rotation_euler.x = s * .5
        J['kn_l'].rotation_euler.x = max(0, s) * .8; J['kn_r'].rotation_euler.x = max(0, -s) * .8
        J['sh_r'].rotation_euler.x = -s * .35; J['sh_l'].rotation_euler.x = -.25 + s * .2
        hip.location.z = .95 + abs(math.cos(t * 2 * math.pi)) * .03; chest.rotation_euler.x = .06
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
light('key', (45, 0, -65), 4.5, (1, .93, .8)); light('sun', (45, 0, 140), 1.2, (1, .95, .85)); light('rim', (65, 0, 200), .9, (.7, .8, 1))   # 몬스터와 같은 고전풍 조명(06-graphics 17장)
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
