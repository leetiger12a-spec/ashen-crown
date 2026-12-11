# 아이템 아이콘 20종(금화 + IT 19종) 렌더: 정면에 가까운 직교 카메라, 투명 배경, 왼쪽 위 조명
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
