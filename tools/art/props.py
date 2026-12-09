# 나무·바위 렌더링: Blender 절차적 모델 → 아이소메트릭 낮 조명 PNG (외부 에셋 없음)
# 실행: <bpy 파이썬> tools/art/props.py -- <출력폴더> [종류목록 예: oak,pine,doak,rock]
import bpy, math, sys, os, json, random
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = a[0] if a else '/tmp/props'; KINDS = (a[1] if len(a) > 1 else 'oak,pine,doak,rock,deco_bush,deco_grass').split(',')
os.makedirs(OUT, exist_ok=True)
R = math.radians
LEAF = {}
# 종류별: 변형 수, 렌더 크기(px, 게임 논리 px의 2배), 직교 폭
SPEC = {'oak': (6, (340, 400), 6.6), 'pine': (6, (220, 350), 5.6), 'doak': (3, (340, 400), 6.6), 'rock': (4, (200, 180), 2.6), 'deco_bush': (4, (120, 92), 1.5), 'deco_grass': (4, (90, 110), 1.3), 'deco_flower': (4, (72, 60), .8), 'deco_mush': (4, (60, 60), .7), 'deco_fern': (4, (80, 68), .9), 'deco_rubble': (4, (100, 68), 1.1), 'pillar': (4, (150, 260), 2.6), 'deco_weed': (4, (80, 96), 1.1), 'bed': (3, (240, 170), 2.6), 'brazier': (2, (90, 150), 1.4), 'lamp': (1, (60, 180), 2.7), 'torch': (1, (48, 80), .95), 'portal': (1, (240, 300), 3.75), 'deco_bones': (4, (88, 60), 1.0), 'deco_vent': (4, (100, 60), 1.6), 'deco_deadtree': (4, (132, 164), 2.1)}   # 10b: 코드 그림 대체

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); LEAF.clear()
    return bpy.context.scene

def noise_mat(name, c1, c2, rough=.7, scale=6., bump=.4, voronoi=False, sss=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.3, .5, .1)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 8
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    cr.color_ramp.elements[0].position = .3; cr.color_ramp.elements[1].position = .7
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
    if voronoi:   # 잎: 조각마다 다른 밝기(Object Info 난수) + 요철
        oi = nt.nodes.new('ShaderNodeObjectInfo'); mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'
        nt.links.new(oi.outputs['Random'], mx.inputs[0]); mx.inputs[1].default_value = .7; nt.links.new(n.outputs['Fac'], mx.inputs[2])
        mx2 = nt.nodes.new('ShaderNodeMath'); mx2.operation = 'MULTIPLY'; mx2.inputs[1].default_value = .75
        nt.links.new(mx.outputs[0], mx2.inputs[0]); nt.links.new(mx2.outputs[0], cr.inputs['Fac'])
        v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = scale * 6
        nt.links.new(v.outputs['Distance'], bp.inputs['Height'])
    else: nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def leaves(o, m, n, sz=.1):
    """잎 조각 흩뿌리기: 변형된 표면 점마다 작은 납작 구를 바깥 방향으로 붙인다 (울퉁불퉁한 실루엣)"""
    key = (m.name, sz)
    if key not in LEAF:
        me = bpy.data.meshes.new('leaf'); import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=sz)
        bmesh.ops.scale(bm, vec=(1, .6, .3), verts=bm.verts); bm.to_mesh(me); bm.free(); me.materials.append(m)
        for pl in me.polygons: pl.use_smooth = True
        LEAF[key] = me
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); mw = ev.matrix_world; vs = ev.data.vertices
    rnd = random.Random(len(vs) * 31 + n)
    for _ in range(n):
        v = vs[rnd.randrange(len(vs))]; nrm = (mw.to_3x3() @ v.normal).normalized()
        lf = bpy.data.objects.new('lf', LEAF[key]); bpy.context.scene.collection.objects.link(lf)
        lf.location = mw @ v.co + nrm * sz * (.2 + rnd.random() * .5)
        lf.rotation_mode = 'QUATERNION'; q = Vector((0, 0, 1)).rotation_difference(nrm)
        from mathutils import Quaternion; lf.rotation_quaternion = q @ Quaternion((0, 0, 1), rnd.random() * 6.28) @ Quaternion((1, 0, 0), (rnd.random() - .5) * 1.4)
        lf.scale = [.6 + rnd.random() * .7] * 3

def blob(loc, r, m, rnd, disp=.35, sub=3):
    """잎 덩어리: 구 + 구름 노이즈 변형"""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.object; o.data.materials.append(m)
    t = bpy.data.textures.new('cl', 'CLOUDS'); t.noise_scale = r * .45 * (.8 + rnd.random() * .4); t.noise_depth = 3
    d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = r * disp; d.mid_level = .5
    o.scale = (1, 1, .85); bpy.ops.object.shade_smooth()
    return o

def limb(p0, p1, r0, r1, m):
    p0, p1 = Vector(p0), Vector(p1); dv = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=r0, radius2=r1, depth=dv.length, location=(p0 + p1) / 2)
    o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

def oak(rnd, dark=False):
    """활엽수: 굽은 줄기가 갈라져 가지를 뻗고, 가지 끝마다 성긴 잎 뭉치 (줄기·가지가 사이로 보이게)"""
    bark = noise_mat('bark', (.12, .09, .06), (.32, .25, .18), .9, 18, 1.0)
    if dark: leaf = noise_mat('leaf', (.04, .07, .03), (.14, .18, .08), .7, 3, .6, True, .1); core = noise_mat('core', (.02, .03, .01), (.05, .07, .03), .9, 3)
    else: leaf = noise_mat('leaf', (.1, .18, .03), (.42, .5, .14), .6, 2.5, .6, True, .25); core = noise_mat('core', (.03, .06, .01), (.08, .13, .03), .9, 3)
    def rot(d, a, b):   # 방향 d를 위로 a만큼 기울이고 둘레 b로 돌림
        from mathutils import Matrix
        return (Matrix.Rotation(b, 3, 'Z') @ Matrix.Rotation(a, 3, 'X') @ d).normalized()
    def branch(p, d, ln, r, depth):
        e = p + d * ln; limb(p, e, r, r * .68, bark)
        if depth == 0:
            b = blob(e + Vector((0, 0, .12)), .3 + rnd.random() * .12, core, rnd, disp=.7); leaves(b, leaf, 200, .085); b.hide_render = True; return   # 속 덩어리는 숨김 → 잎 사이로 빛·가지가 보임   # 속 덩어리는 작게 → 잎 사이로 빛·가지가 보임
        for k in range(2 + (rnd.random() < .45)):
            nd = rot(d, .55 + rnd.random() * .5, k * 2.4 + rnd.random() * 1.2); nd = (nd + Vector((0, 0, .12))).normalized()
            branch(e, nd, ln * (.66 + rnd.random() * .12), r * .66, depth - 1)
    h = 1.25 + rnd.random() * .35; lean = Vector(((rnd.random() - .5) * .35, (rnd.random() - .5) * .2, 1)).normalized()
    branch(Vector((0, 0, -.05)), lean, h, .2, 3)
    for k in range(5):   # 땅 위로 드러난 뿌리
        a = k / 5 * 6.28 + rnd.random(); limb((0, 0, .25), (math.cos(a) * .55, math.sin(a) * .55, -.02), .09, .025, bark)
    for i in range(2):   # 뿌리 쪽 풀
        a = rnd.random() * 6.28; b = blob((math.cos(a) * .4, math.sin(a) * .4, .05), .12, leaf, rnd)

def pine(rnd):
    bark = noise_mat('bark', (.14, .09, .06), (.3, .2, .13), .9, 14, .8)
    leaf = noise_mat('needle', (.02, .07, .04), (.1, .2, .1), .8, 5, .7, True, .08)
    nd = noise_mat('needle2', (.04, .1, .05), (.16, .26, .1), .7, 4, .5, True, .1)
    h = 3.6 + rnd.random() * .6
    limb((0, 0, 0), (0, 0, h), .14, .03, bark)
    tiers = 6
    for i in range(tiers):   # 층층 원뿔 + 흔들림
        t = i / tiers; z = .7 + t * (h - .9); r = (1 - t) * 1.05 + .2
        bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=r, radius2=r * .25, depth=.9, location=(0, 0, z + .3))
        o = bpy.context.object; o.data.materials.append(leaf)
        tx = bpy.data.textures.new('cl', 'CLOUDS'); tx.noise_scale = .25
        bpy.ops.object.modifier_add(type='SUBSURF'); o.modifiers[-1].levels = 2
        d = o.modifiers.new('d', 'DISPLACE'); d.texture = tx; d.strength = .18
        o.rotation_euler.z = rnd.random() * 6.28; bpy.ops.object.shade_smooth(); leaves(o, nd, int(260 * r + 60), .09)

def rock(rnd):
    m = noise_mat('rock', (.16, .15, .13), (.4, .37, .32), .85, 5, 1.0)
    moss = noise_mat('moss', (.2, .26, .1), (.34, .38, .16), .9, 6, .5)
    for i in range(1 + rnd.randint(0, 2)):
        o = blob(((rnd.random() - .5) * .8, (rnd.random() - .5) * .5, .15), .45 + rnd.random() * .2, m, rnd, disp=.5, sub=4)
        o.scale = (1.2, 1, .7 + rnd.random() * .3)
        leaves(o, moss, 160, .06)

def bush(rnd):
    leaf = noise_mat('leaf', (.06, .14, .03), (.3, .4, .08), .8, 2.5, .6, True, .2); core = noise_mat('core', (.02, .05, .01), (.07, .12, .03), .9, 3)
    for i in range(3 + rnd.randint(0, 2)):
        ang = rnd.random() * 6.28; b = blob((math.cos(ang) * .2, math.sin(ang) * .15, .18 + rnd.random() * .1), .2 + rnd.random() * .08, core, rnd); leaves(b, leaf, 110, .07)

def grass(rnd):
    """키 큰 풀·갈대 다발: 휘어진 잎 두 마디"""
    m = noise_mat('blade', (.1, .22, .04), (.4, .55, .16), .7, 4, .3)
    for i in range(44):
        ang = rnd.random() * 6.28; r = rnd.random() * .12; p0 = Vector((math.cos(ang) * r, math.sin(ang) * r, 0))
        h = .3 + rnd.random() * .32; out = Vector((math.cos(ang), math.sin(ang), 0)) * (.05 + rnd.random() * .1)
        mid = p0 + out * .4 + Vector((0, 0, h * .55)); tip = p0 + out * 1.6 + Vector((0, 0, h))
        limb(p0, mid, .012, .007, m); limb(mid, tip, .007, .001, m)

def flower(rnd):
    stem = noise_mat('stem', (.12, .22, .05), (.3, .42, .12), .8, 4, .2)
    cols = [((.85, .82, .7), (1, .97, .9)), ((.85, .6, .08), (1, .82, .2)), ((.6, .2, .4), (.85, .4, .6)), ((.35, .45, .8), (.55, .65, 1))]
    pet = noise_mat('pet', *cols[rnd.randint(0, 3)], .6, 6, .2)
    for i in range(3 + rnd.randint(0, 3)):
        ang = rnd.random() * 6.28; r = rnd.random() * .12; base = Vector((math.cos(ang) * r, math.sin(ang) * r, 0))
        top = base + Vector((0, 0, .14 + rnd.random() * .1)); limb(base, top, .008, .006, stem)
        for k in range(5):
            a2 = k / 5 * 6.28; bpy.ops.mesh.primitive_uv_sphere_add(radius=.025, location=top + Vector((math.cos(a2) * .025, math.sin(a2) * .025, 0)))
            o = bpy.context.object; o.scale = (1, 1, .35); o.data.materials.append(pet)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.012, location=top + Vector((0, 0, .008))); bpy.context.object.data.materials.append(noise_mat('ctr', (.8, .55, .05), (.95, .7, .1)))
    for i in range(8):
        ang = rnd.random() * 6.28; p0 = Vector((math.cos(ang) * .05, math.sin(ang) * .05, 0)); limb(p0, p0 + Vector((math.cos(ang) * .08, math.sin(ang) * .08, .06)), .012, .003, stem)

def mush(rnd):
    cap = noise_mat('cap', (.5, .08, .05), (.75, .16, .1), .5, 5, .3) if rnd.random() < .6 else noise_mat('cap', (.45, .32, .18), (.62, .48, .3), .6, 5, .3)
    stem = noise_mat('mstem', (.75, .72, .62), (.9, .88, .8), .7, 6, .2); dot = noise_mat('dot', (.9, .88, .8), (1, 1, .95))
    for i in range(1 + rnd.randint(0, 2)):
        x, y = (rnd.random() - .5) * .16, (rnd.random() - .5) * .1; h = .08 + rnd.random() * .07
        limb((x, y, 0), (x, y, h), .025, .02, stem)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.07 + rnd.random() * .03, location=(x, y, h)); o = bpy.context.object; o.scale = (1, 1, .55); o.data.materials.append(cap); bpy.ops.object.shade_smooth()
        if cap.name.startswith('cap') and rnd.random() < .7:
            for k in range(4): bpy.ops.mesh.primitive_uv_sphere_add(radius=.012, location=(x + (rnd.random() - .5) * .08, y + (rnd.random() - .5) * .08, h + .035)); bpy.context.object.data.materials.append(dot)

def fern(rnd):
    m = noise_mat('frond', (.06, .16, .05), (.2, .36, .1), .8, 5, .3)
    for i in range(7):
        ang = i / 7 * 6.28 + rnd.random() * .4; d = Vector((math.cos(ang), math.sin(ang), 0))
        p = Vector((0, 0, 0))
        for k in range(5):   # 휘어지는 잎줄기 + 작은 잎
            q = p + d * .055 + Vector((0, 0, .05 - k * .02)); limb(p, q, .006, .005, m)
            side = Vector((-d.y, d.x, 0)) * (.045 - k * .006)
            for sgn in (1, -1):
                bpy.ops.mesh.primitive_uv_sphere_add(radius=.03 - k * .004, location=q + side * sgn); o = bpy.context.object; o.scale = (1, .45, .15); o.rotation_euler.z = ang; o.data.materials.append(m)
            p = q

def rubble(rnd):
    m = noise_mat('rub', (.2, .19, .18), (.45, .43, .4), .9, 6, .9)
    for i in range(4 + rnd.randint(0, 3)):
        o = blob(((rnd.random() - .5) * .5, (rnd.random() - .5) * .3, .04), .06 + rnd.random() * .07, m, rnd, disp=.4, sub=2)
        o.scale = (1.3, 1, .6)

def pillar(rnd):
    """2장 무너진 기둥: 홈 판 원기둥 + 네모 받침, 윗부분 부서짐, 아랫단 물때·이끼"""
    st = noise_mat('pst', (.2, .21, .22), (.48, .49, .5), .85, 5, .9)
    alg = noise_mat('alg', (.06, .12, .08), (.16, .26, .16), .9, 8, .6)
    h = 1.1 + rnd.random() * 1.0
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .1)); b = bpy.context.object; b.scale = (.72, .72, .2); b.data.materials.append(st)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.3, depth=.16, location=(0, 0, .28)); r_ = bpy.context.object; r_.data.materials.append(alg)   # 물때 띠
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.27, depth=h, location=(0, 0, .2 + h / 2)); c = bpy.context.object; c.data.materials.append(st)
    t = bpy.data.textures.new('br', 'CLOUDS'); t.noise_scale = .15
    for v in c.data.vertices:
        if v.co.z > h / 2 - .01: v.co.z -= rnd.random() * .35   # 윗면 부서짐
    d = c.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .02
    c.rotation_euler = ((rnd.random() - .5) * .12, (rnd.random() - .5) * .12, 0)
    for i in range(3 + rnd.randint(0, 3)):   # 떨어진 조각
        o = blob(((rnd.random() - .5) * 1.0, (rnd.random() - .5) * .7, .06), .07 + rnd.random() * .07, st, rnd, disp=.4, sub=2); o.scale = (1.3, 1, .6)

def weed(rnd):
    """2장 물가 해초: 가늘고 길게 처진 짙은 청록 잎"""
    m = noise_mat('weed', (.03, .1, .07), (.12, .3, .2), .6, 4, .3)
    for i in range(26):
        ang = rnd.random() * 6.28; r = rnd.random() * .1; p0 = Vector((math.cos(ang) * r, math.sin(ang) * r, 0))
        h = .25 + rnd.random() * .3; out = Vector((math.cos(ang), math.sin(ang), 0)) * (.1 + rnd.random() * .12)
        mid = p0 + out * .6 + Vector((0, 0, h * .7)); tip = p0 + out * 2.2 + Vector((0, 0, h * .55))
        limb(p0, mid, .018, .012, m); limb(mid, tip, .012, .002, m)

def bed(rnd):
    """마을 화단: 낮은 돌 테두리(네모) + 덤불·꽃"""
    st = noise_mat('bst', (.2, .17, .13), (.4, .35, .28), .85, 6, .8)
    soil = noise_mat('soil', (.12, .08, .05), (.25, .17, .1), .95, 8, .6)
    for sx, sy, lx, ly in [(0, -.6, 1.9, .16), (0, .6, 1.9, .16), (-.95, 0, .16, 1.36), (.95, 0, .16, 1.36)]:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sx, sy, .1)); o = bpy.context.object; o.scale = (lx, ly, .2); o.data.materials.append(st)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .08)); o = bpy.context.object; o.scale = (1.74, 1.04, .14); o.data.materials.append(soil)
    leaf = noise_mat('bleaf', (.06, .16, .04), (.2, .36, .1), .8, 5, .4)
    cols = [(.85, .2, .15), (.95, .8, .2), (.8, .5, .9), (.95, .95, .9)]
    for i in range(5 + rnd.randint(0, 2)):
        x, y = (rnd.random() - .5) * 1.4, (rnd.random() - .5) * .75
        o = blob((x, y, .25), .2 + rnd.random() * .08, leaf, rnd, disp=.5, sub=3)
        fm = noise_mat('fl%d' % i, cols[i % 4], cols[i % 4], .6, 9, .2)
        for j in range(7): blob((x + (rnd.random() - .5) * .3, y + (rnd.random() - .5) * .3, .4 + rnd.random() * .06), .035, fm, rnd, disp=.2, sub=1)
    from mathutils import Matrix
    rz = Matrix.Rotation(R(45), 4, 'Z')   # 지도 칸 방향(마름모)에 맞춤
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent is None]: o.matrix_world = rz @ o.matrix_world

def brazier(rnd):
    """쇠 화로: 세 다리 + 그릇 + 불꽃(발광)"""
    ir = noise_mat('iron', (.05, .05, .055), (.2, .19, .18), .5, 9, .6)
    for i in range(3):
        a = i * 2.094; p0 = Vector((math.cos(a) * .22, math.sin(a) * .22, 0)); limb(p0, Vector((math.cos(a) * .12, math.sin(a) * .12, .55)), .025, .02, ir)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.24, location=(0, 0, .62)); b = bpy.context.object; b.scale = (1, 1, .5); b.data.materials.append(ir)
    fire = bpy.data.materials.new('fire'); fire.use_nodes = True; nt = fire.node_tree; e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (1, .32, .04, 1); e.inputs['Strength'].default_value = 2.2
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
    for i in range(4):
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=.1 - i * .015, radius2=0, depth=.3 + rnd.random() * .15, location=((rnd.random() - .5) * .1, (rnd.random() - .5) * .1, .82)); bpy.context.object.data.materials.append(fire)

def emis(name, c, k):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*c, 1); e.inputs['Strength'].default_value = k
    nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0]); return m

def lamp(rnd):
    """마을 가로등: 쇠 기둥 + 네모 등갓(발광 유리) + 지붕"""
    ir = noise_mat('liron', (.04, .04, .045), (.16, .15, .14), .5, 9, .5)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=.09, depth=.12, location=(0, 0, .06)); bpy.context.object.data.materials.append(ir)
    limb(Vector((0, 0, 0)), Vector((0, 0, 1.75)), .045, .035, ir)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.8)); o = bpy.context.object; o.scale = (.26, .26, .06); o.data.materials.append(ir)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.98)); o = bpy.context.object; o.scale = (.2, .2, .3); o.data.materials.append(emis('glass', (1, .7, .3), 1.4))
    for x, y in [(-.1, -.1), (.1, -.1), (-.1, .1), (.1, .1)]: limb(Vector((x, y, 1.82)), Vector((x, y, 2.14)), .015, .015, ir)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.22, radius2=.02, depth=.18, location=(0, 0, 2.22)); o = bpy.context.object; o.rotation_euler = (0, 0, R(45)); o.data.materials.append(ir)

def torch(rnd):
    """벽 횃불: 나무 자루 + 쇠 받침 + 불꽃"""
    wd = noise_mat('twood', (.12, .07, .04), (.3, .19, .1), .8, 8, .6); ir = noise_mat('tiron', (.05, .05, .06), (.18, .17, .17), .5, 9, .5)
    limb(Vector((0, 0, 0)), Vector((0, 0, .42)), .035, .045, wd)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=.075, depth=.08, location=(0, 0, .45)); bpy.context.object.data.materials.append(ir)
    f = emis('tfire', (1, .45, .08), 3.)
    for i in range(3):
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=.065 - i * .012, radius2=0, depth=.22 + rnd.random() * .08, location=((rnd.random() - .5) * .03, 0, .58)); bpy.context.object.data.materials.append(f)

def portal(rnd):
    """순간이동 문: 마름모 돌 단 + 두 기둥 + 아치 + 보랏빛 소용돌이 면"""
    st = noise_mat('pst2', (.16, .15, .2), (.42, .4, .48), .85, 5, .9)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .06)); o = bpy.context.object; o.scale = (1.6, 1.6, .12); o.rotation_euler = (0, 0, R(45)); o.data.materials.append(st)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .16)); o = bpy.context.object; o.scale = (1.3, 1.3, .1); o.rotation_euler = (0, 0, R(45)); o.data.materials.append(st)
    for x in (-.75, .75):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0, 1.1)); o = bpy.context.object; o.scale = (.3, .3, 1.9); o.data.materials.append(st)
        d = o.modifiers.new('d', 'BEVEL'); d.width = .03
    bpy.ops.mesh.primitive_torus_add(major_radius=.75, minor_radius=.15, location=(0, 0, 2.05)); o = bpy.context.object; o.rotation_euler = (R(90), 0, 0); o.data.materials.append(st)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.55)); cut = bpy.context.object; cut.scale = (3, 1, 1.1)   # 아치 아래 반 잘라냄
    o.select_set(True); bpy.context.view_layer.objects.active = o
    b = o.modifiers.new('b', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(cut)
    bpy.ops.mesh.primitive_circle_add(vertices=32, radius=.6, fill_type='NGON', location=(0, 0, 1.25)); o = bpy.context.object; o.scale = (1, 1.45, 1); o.rotation_euler = (R(90), 0, 0)
    o.data.materials.append(emis('swirl', (.38, .16, .85), .9))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.09, location=(0, 0, 2.3)); bpy.context.object.data.materials.append(emis('gem', (.85, .7, 1.), 3.))

def bones(rnd):
    """해골 더미: 두개골 + 긴 뼈 2~3"""
    bn = noise_mat('bone', (.55, .5, .4), (.82, .78, .66), .7, 7, .4)
    for i in range(2 + rnd.randint(0, 1)):
        a = rnd.random() * 3.14; c = Vector(((rnd.random() - .5) * .4, (rnd.random() - .5) * .25, .03)); d = Vector((math.cos(a), math.sin(a), 0)) * (.2 + rnd.random() * .08)
        limb(c - d, c + d, .025, .025, bn)
        for e in (c - d, c + d): blob((e.x, e.y, .035), .04, bn, rnd, disp=.1, sub=2)
    s = blob(((rnd.random() - .5) * .3, (rnd.random() - .5) * .15, .1), .11, bn, rnd, disp=.08, sub=3); s.scale = (1, 1.15, .95)
    dk = noise_mat('sock', (.02, .02, .02), (.06, .05, .05), .9, 4, .1)
    for x in (-.04, .04): blob((s.location.x + x, s.location.y - .1, s.location.z + .02), .028, dk, rnd, disp=0, sub=2)

def vent(rnd):
    """용암 틈: 검은 바위 고리 + 빛나는 용암"""
    rk = noise_mat('vrk', (.04, .03, .03), (.16, .12, .1), .9, 6, 1.)
    for i in range(9):
        a = i / 9 * 6.28 + rnd.random() * .3; o = blob((math.cos(a) * .42, math.sin(a) * .26, .04), .1 + rnd.random() * .05, rk, rnd, disp=.4, sub=2); o.scale = (1.3, 1, .6)
    bpy.ops.mesh.primitive_circle_add(vertices=24, radius=.36, fill_type='NGON', location=(0, 0, .03)); o = bpy.context.object; o.scale = (1, .6 + rnd.random() * .1, 1); o.data.materials.append(emis('lava', (1, .3, .05), 1.6))

def deadtree(rnd):
    """마른 나무: 비틀린 줄기 + 앙상한 가지"""
    bk = noise_mat('dbark', (.08, .06, .05), (.24, .2, .17), .9, 7, .8)
    top = Vector(((rnd.random() - .5) * .2, (rnd.random() - .5) * .2, 1.3 + rnd.random() * .3)); limb(Vector((0, 0, 0)), top, .13, .05, bk)
    def br(p, d, r, n):
        if n == 0: return
        q = p + d; limb(p, q, r, r * .55, bk)
        for j in range(2):
            nd = Vector((d.x + (rnd.random() - .5) * .5, d.y + (rnd.random() - .5) * .5, d.z * .6 + rnd.random() * .15)) * .7; br(q, nd, r * .55, n - 1)
    for i in range(3 + rnd.randint(0, 1)):
        a = rnd.random() * 6.28; h = .6 + rnd.random() * .6; p = top * (h / top.z)
        br(p, Vector((math.cos(a) * .4, math.sin(a) * .4, .25)), .05, 3)
    for i in range(3): limb(Vector((0, 0, .05)), Vector((math.cos(i * 2.1) * .3, math.sin(i * 2.1) * .3, -.02)), .06, .02, bk)   # 뿌리

def setup(sc, size, ortho):
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = ortho
    w, h = size; cy = (h / max(w, h)) * ortho * .5 * .55   # 바닥보다 위를 더 많이
    cam.location = (0, -20, 20 * math.tan(R(30)) + cy / math.cos(R(30))); cam.rotation_euler = (R(60), 0, 0)
    # 낮 햇빛: 오른쪽 위 뒤에서 → 그림자는 왼쪽 아래 (게임 긴 그림자와 같은 방향)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 5.5; sun.data.color = (1, .95, .85); sun.data.angle = R(3)
    sun.rotation_euler = (R(45), 0, R(140)); sc.collection.objects.link(sun)
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.55, .65, .8, 1); bg.inputs['Strength'].default_value = .4
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    return cam

meta = {}
for k in KINDS:
    n, size, ortho = SPEC[k]
    for v in range(n):
        sc = reset(); rnd = random.Random(sum(map(ord, k)) * 100 + v)
        {'oak': lambda: oak(rnd), 'doak': lambda: oak(rnd, True), 'pine': lambda: pine(rnd), 'rock': lambda: rock(rnd), 'deco_bush': lambda: bush(rnd), 'deco_grass': lambda: grass(rnd), 'pillar': lambda: pillar(rnd), 'bed': lambda: bed(rnd), 'brazier': lambda: brazier(rnd), 'deco_weed': lambda: weed(rnd), 'deco_flower': lambda: flower(rnd), 'deco_mush': lambda: mush(rnd), 'deco_fern': lambda: fern(rnd), 'deco_rubble': lambda: rubble(rnd), 'lamp': lambda: lamp(rnd), 'torch': lambda: torch(rnd), 'portal': lambda: portal(rnd), 'deco_bones': lambda: bones(rnd), 'deco_vent': lambda: vent(rnd), 'deco_deadtree': lambda: deadtree(rnd)}[k]()
        cam = setup(sc, size, ortho); bpy.context.view_layer.update()
        o = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
        meta[f'{k}{v}'] = {'w': size[0], 'h': size[1], 'ax': round(o.x, 4), 'ay': round(1 - o.y, 4)}
        sc.render.filepath = f'{OUT}/{k}{v}.png'; bpy.ops.render.render(write_still=True)
json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=0)
print('done', OUT)
