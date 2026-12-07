# 들판 몬스터(젤리·쥐·늑대) 렌더링: Blender 기본 도형 + 절차적 재질, 5동작 × 8방향 (외부 에셋 없음)
# 실행: <bpy 파이썬> tools/art/creatures.py -- <출력폴더> <종류: jelly|rat|wolf> [크기px] [방향목록]
# 출력: {동작}_d{방향}_f{프레임}.png (+ meta.json). 시트 배치는 skeleton.py 와 같음
import bpy, math, sys, os, json
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:]
OUT, KIND = a[0], a[1]; SIZE = int(a[2]) if len(a) > 2 else 128
DIRS = [int(x) for x in a[3].split(',')] if len(a) > 3 else list(range(8))
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; R = math.radians

def mat(name, c1, c2, rough=.7, scale=10., bump=.4, sss=0., trans=0., emit=None, spec=.5, grit=(.75, 1.15)):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Base Color'].default_value = (*emit, 1); b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 2; return m
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.4, .8, .3)
    if trans: b.inputs['Transmission Weight'].default_value = trans
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 10
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    cr.color_ramp.elements[0].position = .3; cr.color_ramp.elements[1].position = .7
    # 고전 스프라이트풍: 아주 고운 2차 노이즈로 털·비늘 같은 잔결(색 얼룩 + 요철)
    f = nt.nodes.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = scale * 5; f.inputs['Detail'].default_value = 4
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = grit[0]; mr.inputs['To Max'].default_value = grit[1]
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(f.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(cr.outputs['Color'], mx.inputs['A']); nt.links.new(mr.outputs['Result'], mx.inputs['B']); ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .12; ao.samples = 8   # 틈새 음영(17장 기준)
    am = nt.nodes.new('ShaderNodeMapRange'); am.inputs['To Min'].default_value = .12
    m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs['Factor'].default_value = 1
    nt.links.new(ao.outputs['AO'], am.inputs['Value']); nt.links.new(mx.outputs['Result'], m2.inputs['A']); nt.links.new(am.outputs['Result'], m2.inputs['B'])
    nt.links.new(m2.outputs['Result'], b.inputs['Base Color'])
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .5
    nt.links.new(f.outputs['Fac'], ad.inputs[0]); nt.links.new(n.outputs['Fac'], ad.inputs[2])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = min(1, bump * 1.5)
    nt.links.new(ad.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def part(kind, loc, scale, m, parent=None, rot=(0, 0, 0), **kw):
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def pivot(name, loc, parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; sc.collection.objects.link(o)
    bpy.context.view_layer.update()   # 부모 위치가 반영된 뒤에 역행렬 계산
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def seg(p0, p1, r0, r1, m, parent):
    p0, p1 = Vector(p0), Vector(p1); dv = p1 - p0
    o = part('cone', (p0 + p1) / 2, (1, 1, 1), m, parent, vertices=12, radius1=r0, radius2=r1, depth=dv.length)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dv.normalized()); return o

root = pivot('root', (0, 0, 0)); J = {}
EYE = mat('eye', 0, 0, rough=.1, emit=(.02, .02, .02)); SHINE = mat('shine', 0, 0, emit=(1, 1, 1))

# ---------- 모델 (앞쪽 = -y) ----------
if KIND == 'jelly':
    ORTHO = 1.1
    GEL = mat('gel', (.18, .5, .12), (.45, .78, .3), .15, 3, .05, sss=.6, trans=.25)
    body = pivot('body', (0, 0, 0), root); J['body'] = body
    part('uv_sphere', (0, 0, .26), (.34, .32, .26), GEL, body, segments=32, ring_count=16)
    core = mat('core', (.1, .3, .06), (.2, .45, .12), .3, 4, .1, sss=.3)
    part('uv_sphere', (.05, .03, .2), (.12, .1, .1), core, body)
    for x in (-.11, .11):
        part('uv_sphere', (x, -.3, .32), (.06, .03, .07), EYE, body)
        part('uv_sphere', (x + .015, -.325, .345), (.018, .008, .018), SHINE, body)
elif KIND == 'rat':
    ORTHO = 1.25
    FUR = mat('fur', (.08, .06, .045), (.36, .28, .2), .7, 30, .55, grit=(.75, 1.15))
    PINK = mat('pink', (.6, .38, .36), (.78, .52, .48), .6, 8, .2, sss=.3)
    body = pivot('body', (0, 0, .2), root); J['body'] = body
    part('uv_sphere', (0, .04, .2), (.16, .27, .15), FUR, body)
    head = pivot('head', (0, -.2, .24), body); J['head'] = head
    part('uv_sphere', (0, -.3, .24), (.1, .14, .09), FUR, head)
    part('cone', (0, -.43, .22), (1, 1, 1), FUR, head, rot=(R(90), 0, 0), radius1=.06, radius2=.01, depth=.14, vertices=12)
    part('uv_sphere', (0, -.5, .22), (.02, .02, .02), PINK, head)
    for x in (-.07, .07):
        part('uv_sphere', (x, -.26, .33), (.05, .015, .05), PINK, head)
        part('uv_sphere', (x * .8, -.38, .27), (.018, .015, .018), EYE, head)
    tail = pivot('tail', (0, .3, .18), body); J['tail'] = tail
    pts = [(0, .3, .18), (0, .45, .12), (.05, .6, .09), (.12, .72, .1)]
    for i in range(3): seg(pts[i], pts[i + 1], .025 - i * .006, .02 - i * .006, PINK, tail)
    for nm, x, y in (('fl', .09, -.12), ('fr', -.09, -.12), ('bl', .1, .17), ('br', -.1, .17)):
        p = pivot(nm, (x, y, .14), body); J[nm] = p; seg((x, y, .14), (x, y - .02, .01), .03, .02, FUR, p)
        part('uv_sphere', (x, y - .04, .01), (.025, .035, .012), PINK, p)
elif KIND == 'wolf':
    ORTHO = 2.1
    FUR = mat('fur', (.03, .027, .025), (.24, .21, .19), .42, 9, .15, grit=(.9, 1.05))   # 매끈한 갈회색 털(윤기)
    BELLY = mat('belly', (.14, .12, .1), (.38, .33, .28), .5, 16, .3)
    DARK = mat('dark', (.03, .03, .035), (.1, .1, .1), .7, 30, .5)
    body = pivot('body', (0, 0, .55), root); J['body'] = body
    part('uv_sphere', (0, -.03, .58), (.17, .56, .16), FUR, body)            # 몸통(길고 낮게)
    part('uv_sphere', (0, -.15, .5), (.12, .32, .1), BELLY, body)            # 밝은 배
    part('uv_sphere', (0, -.34, .64), (.17, .2, .2), FUR, body)           # 가슴
    part('uv_sphere', (0, -.42, .58), (.11, .1, .13), BELLY, body)          # 가슴 밝은 털
    for x in (-1, 1):   # 어깨·엉덩이 근육
        part('uv_sphere', (x * .1, -.3, .58), (.07, .12, .12), FUR, body); part('uv_sphere', (x * .1, .24, .56), (.08, .14, .12), FUR, body)
    for k in range(7):  # 목덜미 갈기 털뭉치
        part('cone', ((k % 3 - 1) * .07, -.38 + k * .03, .84 - k * .01), (1, 1, 1), FUR, body, rot=(R(-130 + k * 6), 0, 0), radius1=.04, radius2=.0, depth=.1, vertices=6)
    head = pivot('head', (0, -.5, .72), body); J['head'] = head
    part('uv_sphere', (0, -.58, .76), (.14, .16, .13), FUR, head)
    part('cone', (0, -.76, .72), (1, 1, 1), FUR, head, rot=(R(95), 0, 0), radius1=.08, radius2=.035, depth=.24, vertices=14)  # 주둥이
    part('uv_sphere', (0, -.89, .72), (.035, .03, .03), DARK, head)          # 코
    for x in (-.08, .08):
        part('cone', (x, -.52, .91), (1, 1, 1), DARK, head, radius1=.05, radius2=.005, depth=.14, vertices=8, rot=(R(-10), 0, 0))
        part('uv_sphere', (x, -.7, .80), (.022, .015, .015), mat('weye', 0, 0, emit=(1, .75, .2)), head)
    jaw = pivot('jaw', (0, -.65, .68), head); J['jaw'] = jaw
    part('cone', (0, -.76, .66), (1, 1, .5), FUR, jaw, rot=(R(95), 0, 0), radius1=.06, radius2=.025, depth=.2, vertices=12)
    tail = pivot('tail', (0, .38, .66), body); J['tail'] = tail
    part('cone', (0, .56, .48), (1, 1, 1), FUR, tail, rot=(R(-135), 0, 0), radius1=.09, radius2=.025, depth=.5, vertices=12)   # 처진 굵은 꼬리
    for nm, x, y in (('fl', .1, -.32), ('fr', -.1, -.32), ('bl', .11, .25), ('br', -.11, .25)):
        p = pivot(nm, (x, y, .5), body); J[nm] = p
        seg((x, y, .5), (x, y + .03, .25), .09, .055, FUR, p)
        k = pivot(nm + 'k', (x, y + .03, .25), p); J[nm + 'k'] = k
        seg((x, y + .03, .25), (x, y - .01, .03), .045, .035, FUR, k)
        part('uv_sphere', (x, y - .04, .025), (.04, .06, .025), DARK, k)

elif KIND in ('wraith', 'lich'):   # 떠다니는 망령·잿빛 왕: 두건 로브, 다리 없음
    lich = KIND == 'lich'; ORTHO = 3.0 if lich else 2.4
    ROBE = mat('robe', (.04, .04, .06), (.16, .15, .2), .9, 8, .5) if lich else mat('robe', (.25, .32, .42), (.5, .6, .72), .6, 6, .3, trans=.35)
    TRIM = mat('trim', (.4, .3, .1), (.75, .6, .25), .3, 12, .2) if lich else ROBE
    GLOW = mat('glow', 0, 0, emit=(.4, 1, .5) if lich else (.6, .85, 1))
    body = pivot('body', (0, 0, .3), root); J['body'] = body
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=.42, radius2=.14, depth=1.3, location=(0, 0, .85)); o = bpy.context.object; o.data.materials.append(ROBE)
    tx = bpy.data.textures.new('rag', 'CLOUDS'); tx.noise_scale = .12; d = o.modifiers.new('s', 'SUBSURF'); d.levels = 2; dm = o.modifiers.new('d', 'DISPLACE'); dm.texture = tx; dm.strength = .1
    o.parent = body; o.matrix_parent_inverse = body.matrix_world.inverted(); bpy.ops.object.shade_smooth()
    head = pivot('head', (0, 0, 1.55), body); J['head'] = head
    part('uv_sphere', (0, .02, 1.62), (.2, .22, .24), ROBE, head)                               # 두건
    part('uv_sphere', (0, -.08, 1.58), (.13, .1, .15), mat('void', (.0, .0, .0), (.02, .02, .03), .9), head)
    for x in (-.05, .05): part('uv_sphere', (x, -.17, 1.6), (.025, .01, .02), GLOW, head)
    if lich:
        for i in range(6): ang = i / 6 * 6.28; part('cone', (math.cos(ang) * .14, math.sin(ang) * .14, 1.86), (1, 1, 1), TRIM, head, radius1=.03, radius2=.002, depth=.14)
        part('torus', (0, 0, 1.8), (.15, .15, .3), TRIM, head, major_radius=1, minor_radius=.12)
    for nm, x in (('al', 1), ('ar', -1)):   # 소매 팔
        ap = pivot(nm, (x * .25, 0, 1.35), body); J[nm] = ap
        seg((x * .25, 0, 1.35), (x * .32, -.15, 1.0), .09, .06, ROBE, ap)
        part('uv_sphere', (x * .33, -.18, .95), (.04, .04, .05), BONE if False else mat('hand', (.55, .52, .45), (.75, .72, .62)), ap)
    if lich:   # 지팡이 + 초록 구슬
        st = pivot('staff', (-.33, -.18, .95), J['ar']); seg((-.33, -.18, .2), (-.33, -.18, 1.7), .025, .02, mat('wood', (.1, .07, .05), (.2, .14, .09), .8, 14), st)
        part('uv_sphere', (-.33, -.18, 1.78), (.08, .08, .08), GLOW, st)
elif KIND == 'imp':   # 잿불 임프: 붉은 작은 악마, 뿔·박쥐 날개·꼬리
    ORTHO = 1.7
    SKIN = mat('imp', (.22, .04, .025), (.6, .16, .06), .45, 12, .45, sss=.15, grit=(.75, 1.15))
    HORN = mat('horn', (.1, .08, .06), (.25, .2, .15), .4, 10)
    WING = mat('wing', (.2, .04, .03), (.4, .1, .06), .7, 6, .3, sss=.4)
    body = pivot('body', (0, 0, .45), root); J['body'] = body
    part('uv_sphere', (0, 0, .5), (.15, .12, .18), SKIN, body)
    head = pivot('head', (0, 0, .7), body); J['head'] = head
    part('uv_sphere', (0, -.03, .78), (.13, .12, .12), SKIN, head)
    for x in (-1, 1):
        part('cone', (x * .08, 0, .92), (1, 1, 1), HORN, head, radius1=.025, radius2=.002, depth=.14, rot=(0, R(x * 25), 0))
        part('uv_sphere', (x * .045, -.13, .8), (.02, .01, .015), mat('ieye', 0, 0, emit=(1, .9, .2)), head)
        w = pivot('w' + ('l' if x > 0 else 'r'), (x * .08, .08, .62), body); J[w.name] = w
        mesh = bpy.data.meshes.new('wing'); mesh.from_pydata([(x * .08, .08, .62), (x * .55, .2, .85), (x * .6, .15, .45), (x * .35, .12, .38)], [], [(0, 1, 2, 3)]); mesh.materials.append(WING)
        wo = bpy.data.objects.new('wing', mesh); sc.collection.objects.link(wo); bpy.context.view_layer.update(); wo.parent = w; wo.matrix_parent_inverse = w.matrix_world.inverted()
        sm = wo.modifiers.new('s', 'SOLIDIFY'); sm.thickness = .01
        lg = pivot('f' + ('l' if x > 0 else 'r'), (x * .07, 0, .38), body); J[lg.name] = lg; seg((x * .07, 0, .38), (x * .08, -.02, .05), .035, .025, SKIN, lg)
        ar = pivot('a' + ('l' if x > 0 else 'r'), (x * .15, 0, .62), body); J[ar.name] = ar; seg((x * .15, 0, .62), (x * .2, -.1, .4), .03, .022, SKIN, ar)
    tail = pivot('tail', (0, .1, .4), body); J['tail'] = tail; seg((0, .1, .4), (0, .35, .3), .025, .01, SKIN, tail)
    part('cone', (0, .38, .32), (1, 1, 1), SKIN, tail, radius1=.04, radius2=.0, depth=.08, rot=(R(-90), 0, 0))

elif KIND == 'wyrm':   # 잿불 와이번(보스): 긴 목·뿔·두 다리·큰 박쥐 날개·용암 균열
    ORTHO = 4.2
    SCALE = mat('scale', (.03, .02, .02), (.2, .07, .05), .45, 16, 1.0)
    LAVA = mat('lava', 0, 0, emit=(1, .4, .05))
    WING = mat('wing', (.15, .04, .03), (.38, .1, .05), .7, 5, .4, sss=.3)
    body = pivot('body', (0, 0, 1.0), root); J['body'] = body
    part('uv_sphere', (0, .05, 1.05), (.42, .75, .45), SCALE, body)
    for i in range(5): part('uv_sphere', (0, -.4 + i * .2, 1.48 - abs(i - 2) * .03), (.04, .06, .02), LAVA, body)   # 등줄 균열
    neck = pivot('neck', (0, -.6, 1.25), body); J['neck'] = neck
    seg((0, -.6, 1.25), (0, -1.0, 1.9), .2, .13, SCALE, neck)
    head = pivot('head', (0, -1.0, 1.95), neck); J['head'] = head
    part('uv_sphere', (0, -1.15, 2.0), (.2, .32, .18), SCALE, head)
    for x in (-1, 1):
        part('cone', (x * .12, -.95, 2.2), (1, 1, 1), mat('horn', (.15, .12, .1), (.35, .3, .25), .4), head, radius1=.05, radius2=.005, depth=.35, rot=(R(-40), R(x * 15), 0))
        part('uv_sphere', (x * .1, -1.35, 2.06), (.035, .02, .025), LAVA, head)
    jaw = pivot('jaw', (0, -1.1, 1.92), head); J['jaw'] = jaw
    part('uv_sphere', (0, -1.25, 1.88), (.15, .26, .07), SCALE, jaw)
    tail = pivot('tail', (0, .7, 1.0), body); J['tail'] = tail
    seg((0, .7, 1.0), (0, 1.5, .6), .22, .1, SCALE, tail); seg((0, 1.5, .6), (.2, 2.1, .3), .1, .03, SCALE, tail)
    for x in (-1, 1):
        nm = 'l' if x > 0 else 'r'
        lg = pivot('f' + nm, (x * .3, .15, .8), body); J['f' + nm] = lg
        seg((x * .3, .15, .8), (x * .35, .0, .35), .14, .09, SCALE, lg); seg((x * .35, .0, .35), (x * .35, .1, .02), .08, .06, SCALE, lg)
        w = pivot('w' + nm, (x * .3, -.2, 1.4), body); J['w' + nm] = w
        verts = [(x * .3, -.2, 1.4), (x * 1.5, -.1, 2.2), (x * 2.1, .3, 1.3), (x * 1.4, .6, .9), (x * .4, .5, 1.2)]
        me = bpy.data.meshes.new('wing'); me.from_pydata(verts, [], [(0, 1, 2, 3, 4)]); me.materials.append(WING)
        wo = bpy.data.objects.new('wing', me); sc.collection.objects.link(wo); bpy.context.view_layer.update(); wo.parent = w; wo.matrix_parent_inverse = w.matrix_world.inverted()
        sm = wo.modifiers.new('s', 'SOLIDIFY'); sm.thickness = .02
        seg((x * .3, -.2, 1.4), (x * 1.5, -.1, 2.2), .05, .03, SCALE, w)   # 날개 뼈
    J['fl'], J['fr'] = J['fl'], J['fr']; J['bl'], J['br'] = J['fl'], J['fr']   # 걷기 공용 이름

def pose(an, t):
    for o in [root, *J.values()]: o.rotation_euler = (0, 0, 0)
    root.location = (0, 0, 0); s = math.sin(t * 2 * math.pi); c = math.cos(t * 2 * math.pi); fall = (0, 0)
    b = J['body']; b.scale = (1, 1, 1)
    if KIND == 'jelly':
        b.location = (0, 0, 0)
        if an == 'idle': b.scale = (1 + s * .04, 1 + s * .04, 1 - s * .06)
        elif an == 'walk': h = max(0, s); b.location.z = h * .12; b.scale = (1 - h * .1, 1 - h * .1, 1 + h * .15) if h > .1 else (1.12, 1.12, .8)
        elif an == 'attack': b.scale = (1.15, 1.15, .7) if t == 0 else (.85, .85, 1.3); b.location.y = 0 if t == 0 else -.2
        elif an == 'hit': b.scale = (1.2, 1.2, .7)
        elif an == 'die': k = t; b.scale = (1 + k * .7, 1 + k * .7, max(.15, 1 - k * .85))
        return fall
    if KIND == 'wyrm':
        fl = s * .35 if an in ('idle', 'walk') else 0
        J['wl'].rotation_euler.y = fl - .1; J['wr'].rotation_euler.y = -fl + .1
        if an == 'idle': b.location.z += s * .04; J['neck'].rotation_euler.x = s * .05; J['tail'].rotation_euler.z = s * .2
        elif an == 'walk': J['fl'].rotation_euler.x = s * .5; J['fr'].rotation_euler.x = -s * .5; J['tail'].rotation_euler.z = s * .3
        elif an == 'attack':
            if t == 0: J['neck'].rotation_euler.x = -.45; J['wl'].rotation_euler.y = -.6; J['wr'].rotation_euler.y = .6
            else: J['neck'].rotation_euler.x = .5; J['head'].rotation_euler.x = .2; J['jaw'].rotation_euler.x = .6; root.location = (0, -.3, 0)
        elif an == 'hit': b.rotation_euler.x = .2; J['neck'].rotation_euler.x = -.4
        elif an == 'die': fall = (t * 1.4, 0); J['wl'].rotation_euler.y = -t; J['wr'].rotation_euler.y = t
        return fall
    if KIND in ('wraith', 'lich', 'imp'):
        fly = KIND == 'imp'
        if an == 'idle': b.location.z += s * .05; J['al' if not fly else 'al'].rotation_euler.x = s * .1 if not fly else 0
        if fly: J['wl'].rotation_euler.y = s * .6 if an in ('idle', 'walk') else 0; J['wr'].rotation_euler.y = -s * .6 if an in ('idle', 'walk') else 0
        if an == 'walk': b.rotation_euler.x = .18; b.location.z += c * .04
        elif an == 'attack':
            k = t; J['al'].rotation_euler.x = -1.8 + k * 1.2; J['ar'].rotation_euler.x = -1.8 + k * 1.2; b.rotation_euler.x = -.1 + k * .35
            if k: root.location = (0, -.15, 0)
        elif an == 'hit': b.rotation_euler.x = -.3; root.location = (0, .08, 0)
        elif an == 'die': b.scale = (1 - t * .3, 1 - t * .3, max(.1, 1 - t * .8)); b.location.z -= t * .2
        return fall
    if an == 'idle':
        b.location.z = J['body'].location.z; b.rotation_euler.x = s * .02
        if 'head' in J: J['head'].rotation_euler.x = s * .06
        if 'tail' in J: J['tail'].rotation_euler.z = s * .3
    elif an == 'walk':
        sw = .55 if KIND == 'wolf' else .7
        J['fl'].rotation_euler.x = s * sw; J['br'].rotation_euler.x = s * sw; J['fr'].rotation_euler.x = -s * sw; J['bl'].rotation_euler.x = -s * sw
        if KIND == 'wolf':
            for nm, k in (('fl', s), ('br', s), ('fr', -s), ('bl', -s)): J[nm + 'k'].rotation_euler.x = max(0, -k) * .7
        b.rotation_euler.x = c * .04; J['tail'].rotation_euler.z = s * .25
    elif an == 'attack':   # t=0 웅크림, t=1 덮침
        if t == 0: b.rotation_euler.x = -.15; J['head'].rotation_euler.x = .25
        else:
            root.location = (0, -.25 if KIND == 'wolf' else -.12, 0); b.rotation_euler.x = .12; J['head'].rotation_euler.x = -.2
            J['fl'].rotation_euler.x = -.8; J['fr'].rotation_euler.x = -.6
            if 'jaw' in J: J['jaw'].rotation_euler.x = .5
    elif an == 'hit': b.rotation_euler.x = .25; J['head'].rotation_euler.x = -.35; root.location = (0, .06, 0)
    elif an == 'die': fall = (t * 1.5, 0); [setattr(J[n].rotation_euler, 'x', t * .9) for n in ('fl', 'fr', 'bl', 'br')]
    return fall

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = ORTHO
cam.location = (0, -10, 10 * math.tan(R(30)) + ORTHO * (.36 if KIND in ('wraith', 'lich') else .12)); cam.rotation_euler = (R(60), 0, 0)
def light(kind, rot, energy, col):
    l = bpy.data.objects.new(kind, bpy.data.lights.new(kind, 'SUN')); l.data.energy = energy; l.data.color = col
    l.rotation_euler = [R(v) for v in rot]; sc.collection.objects.link(l)
light('key', (45, 0, -65), 4.5, (1, .93, .8)); light('sun', (45, 0, 140), 1.2, (1, .95, .85)); light('rim', (65, 0, 200), .9, (.7, .8, 1))   # 17장 기준: 앞·왼쪽 주광   # 강한 주광 + 어두운 주변광 → 또렷한 명암
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.7, .72, .75, 1); bg.inputs['Strength'].default_value = .15
sc.view_settings.view_transform = 'Standard'
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE * 2;   # 2배 렌더 → 묶을 때 선명하게 줄임
sc.render.image_settings.file_format = 'PNG'
bpy.context.view_layer.update(); o = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
json.dump({'size': SIZE, 'ax': o.x, 'ay': 1 - o.y, 'ortho': ORTHO}, open(f'{OUT}/meta.json', 'w'))
ANIMS = {'idle': [i / 4 for i in range(4)], 'walk': [i / 4 for i in range(4)], 'attack': [0, 1], 'hit': [0], 'die': [.33, .66, 1]}
for d in DIRS:
    for an, ts in ANIMS.items():
        for f, t in enumerate(ts):
            fx, fy = pose(an, t); root.rotation_euler = (0, fx, R(d * 45))   # 사망: 옆으로 쓰러짐
            root.location = Matrix.Rotation(R(d * 45), 3, 'Z') @ root.location
            sc.frame_set(1); sc.render.filepath = f'{OUT}/{an}_d{d}_f{f}.png'; bpy.ops.render.render(write_still=True)
print('done', OUT)
