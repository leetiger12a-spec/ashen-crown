# 사람 모양 아닌 몬스터 뼈대·동작 틀(실시간 3D 용 GLB): 네발(quad)·날개(wing)·뜬 몸(float)·젤리(blob)·전갈(scorp)
# 사용:
#   <bpy> rigmon.py -- fit <종류> <받은.glb> <나갈.glb> [키(m)]   TRELLIS.2 GLB → 바닥판 제거 → 방향·크기 맞춤 → 면 줄이기 → 뼈대 자동 맞춤 → 동작 5개(+날개는 fly) → GLB
#   <bpy> rigmon.py -- stand <종류> <나갈.glb>                    시험용 대역 모형(TRELLIS 결과처럼 메시 1개 + 바닥판 + 2048 질감, 뼈대 없음)
# 환경: FACES(목표 면 수, 기본 14000) · TEXMAX(질감 최대 변, 기본 1024) · FWD(-y 기본: TRELLIS 정면 = -y / +y · +x · -x · auto) · JOINTS(관절 덮어쓰기 json) · ROT(대역 모형을 z 축으로 돌림, 도)
# 좌표: 블렌더 기준 몸 앞 = -y, 몸 왼쪽 = +x, 위 = +z (glTF 로 나가면 앞 = +z). 틀의 관절은 몸 상자 비율(f 앞뒤 -.5~.5, s 좌우 -.5~.5, z 0~1)로 적고 실제 크기를 곱한다.
# 모든 틀의 몸 뿌리 뼈 이름은 'hips'(똑바로 서기 검사 기준), 'root' 는 땅 가운데(가중치 없음, 위치·쓰러짐 회전용). 뼈대 개체(rig)는 돌리지 않는다(src/render3d/upright.ts 문제 재발 방지).
import bpy, bmesh, sys, math, os, json
from mathutils import Vector, Quaternion, Matrix
from mathutils.geometry import intersect_point_line

A = sys.argv[sys.argv.index('--') + 1:]; MODE, TYPE = A[0], A[1]
HDEF = {'quad': 1.0, 'wing': 3.2, 'float': 1.86, 'blob': .6, 'scorp': 1.4}
[bpy.data.objects.remove(x) for x in list(bpy.data.objects)]; sc = bpy.context.scene

# ---------------------------------------------------------------- 1 틀: 관절(비율)과 뼈(이름, 머리, 꼬리, 부모)
def T_quad():
    J = {'root': (0, 0, 0), 'root_t': (0, 0, .15), 'hip': (-.24, 0, .62), 'mid': (0, 0, .64), 'sh': (.2, 0, .66), 'nk': (.33, 0, .82), 'hd': (.5, 0, .74),
         'jw0': (.35, 0, .72), 'jw1': (.49, 0, .66), 'tl1': (-.34, 0, .58), 'tl2': (-.42, 0, .5), 'tl3': (-.5, 0, .42)}
    B = [('root', 'root', 'root_t', None), ('hips', 'hip', 'mid', 'root'), ('spine', 'mid', 'sh', 'hips'), ('neck', 'sh', 'nk', 'spine'), ('head', 'nk', 'hd', 'neck'),
         ('jaw', 'jw0', 'jw1', 'head'), ('tail1', 'hip', 'tl1', 'hips'), ('tail2', 'tl1', 'tl2', 'tail1'), ('tail3', 'tl2', 'tl3', 'tail2')]
    for s, n in ((.28, 'L'), (-.28, 'R')):
        J.update({f'fa.{n}': (.2, s, .62), f'fb.{n}': (.22, s, .38), f'fc.{n}': (.2, s, .1), f'fd.{n}': (.25, s, 0),
                  f'ba.{n}': (-.2, s, .6), f'bb.{n}': (-.14, s, .36), f'bc.{n}': (-.22, s, .1), f'bd.{n}': (-.17, s, 0)})
        B += [(f'thF.{n}', f'fa.{n}', f'fb.{n}', 'spine'), (f'shF.{n}', f'fb.{n}', f'fc.{n}', f'thF.{n}'), (f'pawF.{n}', f'fc.{n}', f'fd.{n}', f'shF.{n}'),
              (f'thB.{n}', f'ba.{n}', f'bb.{n}', 'hips'), (f'shB.{n}', f'bb.{n}', f'bc.{n}', f'thB.{n}'), (f'pawB.{n}', f'bc.{n}', f'bd.{n}', f'shB.{n}')]
    return J, B, {'legs': [('F', 'pawF', ('fa', 'fb', 'fc', 'fd')), ('B', 'pawB', ('ba', 'bb', 'bc', 'bd'))]}

def T_wing():
    J = {'root': (0, 0, 0), 'root_t': (0, 0, .1), 'hip': (-.12, 0, .38), 'mid': (.02, 0, .42), 'ch': (.12, 0, .48), 'n1': (.22, 0, .62), 'n2': (.3, 0, .75), 'hd': (.45, 0, .72),
         'jw0': (.32, 0, .7), 'jw1': (.44, 0, .66), 't1': (-.24, 0, .32), 't2': (-.34, 0, .24), 't3': (-.43, 0, .16), 't4': (-.5, 0, .1)}
    B = [('root', 'root', 'root_t', None), ('hips', 'hip', 'mid', 'root'), ('chest', 'mid', 'ch', 'hips'), ('neck1', 'ch', 'n1', 'chest'), ('neck2', 'n1', 'n2', 'neck1'),
         ('head', 'n2', 'hd', 'neck2'), ('jaw', 'jw0', 'jw1', 'head'), ('tail1', 'hip', 't1', 'hips'), ('tail2', 't1', 't2', 'tail1'), ('tail3', 't2', 't3', 'tail2'), ('tail4', 't3', 't4', 'tail3')]
    for s, n in ((1, 'L'), (-1, 'R')):
        J.update({f'la.{n}': (-.08, .08 * s, .36), f'lb.{n}': (-.02, .08 * s, .2), f'lc.{n}': (-.08, .08 * s, .07), f'ld.{n}': (0, .08 * s, 0),
                  f'w0.{n}': (.1, .06 * s, .55), f'w1.{n}': (.06, .22 * s, .68), f'w2.{n}': (-.02, .38 * s, .62), f'w3.{n}': (-.1, .5 * s, .45)})
        B += [(f'thigh.{n}', f'la.{n}', f'lb.{n}', 'hips'), (f'shin.{n}', f'lb.{n}', f'lc.{n}', f'thigh.{n}'), (f'foot.{n}', f'lc.{n}', f'ld.{n}', f'shin.{n}'),
              (f'wing1.{n}', f'w0.{n}', f'w1.{n}', 'chest'), (f'wing2.{n}', f'w1.{n}', f'w2.{n}', f'wing1.{n}'), (f'wing3.{n}', f'w2.{n}', f'w3.{n}', f'wing2.{n}')]
    return J, B, {'legs': [('', 'foot', ('la', 'lb', 'lc', 'ld'))], 'wings': ('w0', 'w1', 'w2', 'w3')}

def T_float():
    J = {'root': (0, 0, 0), 'root_t': (0, 0, .1), 'hp': (0, 0, .42), 'sp': (0, 0, .55), 'ch': (0, 0, .68), 'nk': (0, 0, .8), 'hd': (0, 0, 1.0), 'r1': (0, 0, .22), 'r2': (0, 0, .02)}
    B = [('root', 'root', 'root_t', None), ('hips', 'hp', 'sp', 'root'), ('spine', 'sp', 'ch', 'hips'), ('chest', 'ch', 'nk', 'spine'), ('head', 'nk', 'hd', 'chest'),
         ('robe1', 'hp', 'r1', 'hips'), ('robe2', 'r1', 'r2', 'robe1')]
    for s, n in ((1, 'L'), (-1, 'R')):
        J.update({f'sh.{n}': (0, .18 * s, .78), f'el.{n}': (0, .3 * s, .62), f'wr.{n}': (.04, .38 * s, .46), f'ha.{n}': (.06, .42 * s, .38)})
        B += [(f'uarm.{n}', f'sh.{n}', f'el.{n}', 'chest'), (f'farm.{n}', f'el.{n}', f'wr.{n}', f'uarm.{n}'), (f'hand.{n}', f'wr.{n}', f'ha.{n}', f'farm.{n}')]
    return J, B, {'arms': True}

def T_blob():
    J = {'root': (0, 0, 0), 'root_t': (0, 0, .1), 'b0': (0, 0, .02), 'b1': (0, 0, .5), 'b2': (0, 0, 1.0)}
    return J, [('root', 'root', 'root_t', None), ('hips', 'b0', 'b1', 'root'), ('top', 'b1', 'b2', 'hips')], {}

LEGF = (.1, .02, -.06, -.14)   # 전갈 다리 4쌍 앞뒤 위치
def T_scorp():
    J = {'root': (0, 0, 0), 'root_t': (0, 0, .1), 'ab': (-.15, 0, .22), 'th': (.05, 0, .24), 'hf': (.18, 0, .24), 'hd': (.24, 0, .22),
         't1': (-.3, 0, .4), 't2': (-.36, 0, .6), 't3': (-.32, 0, .8), 't4': (-.2, 0, .95), 't5': (-.06, 0, 1.0), 'st': (.02, 0, .9)}
    B = [('root', 'root', 'root_t', None), ('hips', 'ab', 'th', 'root'), ('chest', 'th', 'hf', 'hips'), ('head', 'hf', 'hd', 'chest'),
         ('tail1', 'ab', 't1', 'hips'), ('tail2', 't1', 't2', 'tail1'), ('tail3', 't2', 't3', 'tail2'), ('tail4', 't3', 't4', 'tail3'), ('tail5', 't4', 't5', 'tail4'), ('sting', 't5', 'st', 'tail5')]
    for s, n in ((1, 'L'), (-1, 'R')):
        J.update({f'c0.{n}': (.15, .12 * s, .22), f'c1.{n}': (.25, .26 * s, .2), f'c2.{n}': (.38, .24 * s, .2), f'c3.{n}': (.5, .2 * s, .18), f'c4.{n}': (.4, .2 * s, .18), f'c5.{n}': (.5, .14 * s, .16)})
        B += [(f'claw1.{n}', f'c0.{n}', f'c1.{n}', 'chest'), (f'claw2.{n}', f'c1.{n}', f'c2.{n}', f'claw1.{n}'), (f'pincer.{n}', f'c2.{n}', f'c3.{n}', f'claw2.{n}'), (f'pjaw.{n}', f'c4.{n}', f'c5.{n}', f'claw2.{n}')]
        for i, f in enumerate(LEGF):
            J.update({f'l{i}a.{n}': (f, .08 * s, .2), f'l{i}b.{n}': (f + .02, .28 * s, .3), f'l{i}c.{n}': (f + .03, .45 * s, 0)})
            B += [(f'leg{i}a.{n}', f'l{i}a.{n}', f'l{i}b.{n}', 'chest' if i < 2 else 'hips'), (f'leg{i}b.{n}', f'l{i}b.{n}', f'l{i}c.{n}', f'leg{i}a.{n}')]
    return J, B, {'slegs': True}

TPL = {'quad': T_quad, 'wing': T_wing, 'float': T_float, 'blob': T_blob, 'scorp': T_scorp}

# ---------------------------------------------------------------- 2 대역 모형(시험용): 원기둥·공을 붙인 메시 1개 + 바닥판 + 2048 질감, 정면 -y
def stand(t, out):
    H = HDEF[t]; parts = []
    def P(o): parts.append(o); return o
    def ball(c, r, sx=1, sy=1, sz=1): bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=c, calc_uvs=True); o = bpy.context.object; o.scale = (sx, sy, sz); return P(o)
    def rod(a, b, r):
        a, b = Vector(a), Vector(b); d = b - a
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=r, depth=d.length, location=(a + b) / 2, calc_uvs=True); o = bpy.context.object
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); ball(b, r); return P(o)
    if t == 'quad':   # 늑대 꼴(키 1m): 몸통·목·머리·주둥이·다리 4·꼬리
        ball((0, 0, .58), .2, 2.1, 1, .85); rod((0, -.32, .62), (0, -.42, .8), .09); ball((0, -.46, .8), .12, 1, 1.1, .9); ball((0, -.6, .76), .06, 1, 1.4, .8)
        ball((.06, -.46, .93), .04, 1, 1, 1.6); ball((-.06, -.46, .93), .04, 1, 1, 1.6)
        for x in (.1, -.1):
            for y in (-.26, .28): rod((x, y, .55), (x, y + .02, .2), .045); rod((x, y + .02, .2), (x, y - .03, .02), .035)
        rod((0, .38, .62), (0, .52, .55), .045); rod((0, .52, .55), (0, .62, .42), .035)
    elif t == 'wing':   # 와이번 꼴(키 3.2m): 두 다리, 긴 목·꼬리, 펼친 날개(얇은 판)
        ball((0, 0, 1.35), .5, 1, 1.5, .9); rod((0, -.6, 1.5), (0, -.95, 2.0), .2); rod((0, -.95, 2.0), (0, -1.15, 2.4), .17); ball((0, -1.3, 2.35), .25, 1, 1.5, .8)
        rod((0, .6, 1.25), (0, 1.1, 1.0), .2); rod((0, 1.1, 1.0), (0, 1.5, .65), .13); rod((0, 1.5, .65), (0, 1.75, .35), .08)
        for x in (.28, -.28): rod((x, .1, 1.2), (x, -.05, .65), .13); rod((x, -.05, .65), (x, .15, .22), .1); rod((x, .15, .22), (x, -.15, .04), .07)
        for s in (1, -1):
            rod((.25 * s, -.45, 1.75), (.8 * s, -.3, 2.15), .07); rod((.8 * s, -.3, 2.15), (1.35 * s, .0, 2.0), .05); rod((1.35 * s, .0, 2.0), (1.9 * s, .3, 1.45), .035)
            bpy.ops.mesh.primitive_plane_add(size=1, calc_uvs=True); o = P(bpy.context.object); o.scale = (1.5, .75, 1); o.location = (1.05 * s, -.05, 1.75); o.rotation_euler = (0, -.35 * s, .05 * s)
            bpy.ops.object.modifier_add(type='SUBSURF'); o.modifiers[-1].levels = 4; o.modifiers[-1].subdivision_type = 'SIMPLE'; bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name)
    elif t == 'float':   # 망령 꼴(키 1.86m): 위로 갈수록 좁은 옷자락 원뿔 + 가슴·머리·두 팔, 발이 땅에 안 닿음
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=.34, radius2=.16, depth=1.0, location=(0, 0, .62), calc_uvs=True); P(bpy.context.object)
        ball((0, 0, 1.25), .22, 1.2, .8, 1.2); ball((0, 0, 1.68), .14, 1, 1, 1.15)
        for s in (1, -1): rod((.24 * s, 0, 1.42), (.48 * s, -.05, 1.12), .05); rod((.48 * s, -.05, 1.12), (.66 * s, -.12, .86), .04); ball((.7 * s, -.14, .78), .06)
    elif t == 'blob':   # 젤리 꼴(키 .6m): 눌린 공 + 눈 둘
        ball((0, 0, .27), .32, 1, 1, .85); ball((.1, -.26, .38), .05); ball((-.1, -.26, .38), .05)
    elif t == 'scorp':   # 전갈 꼴(키 1.4m): 낮은 몸, 집게 둘, 다리 8, 위로 말린 꼬리
        ball((0, .05, .34), .3, 1, 1.9, .55); ball((0, -.42, .33), .2, 1.1, 1.1, .6)
        for s in (1, -1):
            rod((.15 * s, -.5, .3), (.42 * s, -.75, .28), .06); rod((.42 * s, -.75, .28), (.38 * s, -1.05, .27), .07); ball((.35 * s, -1.2, .25), .1, 1, 1.6, .7)
            for f in (-.3, -.1, .1, .3): rod((.22 * s, f, .3), (.55 * s, f - .02, .42), .035); rod((.55 * s, f - .02, .42), (.8 * s, f - .04, .02), .025)
        pts = [(0, .55, .35), (0, .8, .6), (0, .92, .88), (0, .85, 1.15), (0, .65, 1.32), (0, .42, 1.3)]
        for i in range(len(pts) - 1): rod(pts[i], pts[i + 1], .09 - .01 * i)
        ball((0, .32, 1.22), .07, 1, 1, 1.4)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=H * .45 + .4, depth=.004, location=(0, 0, .002), calc_uvs=True); P(bpy.context.object)   # 바닥판(TRELLIS 결과에 붙어 나오는 것)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); ob = bpy.context.object; ob.name = 'stand'
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if os.environ.get('ROT'): ob.rotation_euler = (0, 0, math.radians(float(os.environ['ROT']))); bpy.ops.object.transform_apply(rotation=True)
    for _ in range(2 if t in ('quad', 'float', 'blob') else 1):   # TRELLIS 처럼 면이 많게(줄이기 시험)
        bpy.ops.object.modifier_add(type='SUBSURF'); ob.modifiers[-1].levels = 1; ob.modifiers[-1].subdivision_type = 'SIMPLE'; bpy.ops.object.modifier_apply(modifier=ob.modifiers[-1].name)
    im = bpy.data.images.new('tex', 2048, 2048); im.generated_type = 'COLOR_GRID'; im.pack()
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im
    nt.links.new(tx.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); ob.data.materials.append(m)
    print('stand', t, 'faces', len(ob.data.polygons))
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=False, export_image_format='WEBP')
    print('saved', out)

# ---------------------------------------------------------------- 3 자동 맞춤
def comps(bm):
    seen = set()
    for v in bm.verts:
        if v.index in seen: continue
        st, g = [v], []; seen.add(v.index)
        while st:
            x = st.pop(); g.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y.index not in seen: seen.add(y.index); st.append(y)
        yield g

def pct(a, q): a = sorted(a); return a[min(len(a) - 1, max(0, int(q * (len(a) - 1))))]
def med(a): return pct(a, .5)

def fit(t, src, out, H):
    bpy.ops.import_scene.gltf(filepath=src)
    ms = [o for o in sc.objects if o.type == 'MESH']
    for o in sc.objects: o.select_set(o.type == 'MESH')
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    for o in list(sc.objects):
        if o is not ob: bpy.data.objects.remove(o)
    ob.parent = None; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # 바닥판 제거(rig3d 와 같은 규칙: 넓고 납작한 덩어리, 바닥 근처 작은 조각·떨어진 낮은 조각)
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    z0 = min(v.co.z for v in bm.verts); h0 = max(v.co.z for v in bm.verts) - z0; kill = []
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5 * h0); bm.verts.ensure_lookup_table()   # glTF 는 UV 이음매에서 정점이 갈라져 들어옴 → 붙여야 바닥판이 한 덩어리
    for g in comps(bm):
        zs = [x.co.z for x in g]; xs = [x.co.x for x in g]; ys = [x.co.y for x in g]
        if max(zs) - min(zs) < .01 * h0 and max(max(xs) - min(xs), max(ys) - min(ys)) > .3 * h0: kill += g
        elif max(zs) < z0 + .015 * h0 and len(g) < 40: kill += g
        elif max(zs) < z0 + .02 * h0: kill += g   # 몸과 떨어진 낮은 조각(바닥판 테두리)
    bmesh.ops.delete(bm, geom=list(set(kill)), context='VERTS'); bm.to_mesh(ob.data); bm.free(); ob.data.update()
    print('floor killed', len(set(kill)))
    # 방향: 앞 = -y 로 돌림
    V = [v.co.copy() for v in ob.data.vertices]
    fwd = os.environ.get('FWD', '-y')
    if fwd == 'auto':   # 몸통 높이대 정점의 가로 주축 → 앞뒤. 머리 쪽: 네발·날개는 높은 끝, 전갈은 낮은 끝(꼬리가 높음)
        zz = [p.z for p in V]; zl, zh = min(zz), max(zz); B = [p for p in V if zl + .15 * (zh - zl) < p.z < zl + .7 * (zh - zl)] or V
        mx, my = sum(p.x for p in B) / len(B), sum(p.y for p in B) / len(B)
        sxx = sum((p.x - mx) ** 2 for p in B); syy = sum((p.y - my) ** 2 for p in B); sxy = sum((p.x - mx) * (p.y - my) for p in B)
        a = .5 * math.atan2(2 * sxy, sxx - syy); ax = Vector((math.cos(a), math.sin(a), 0))
        pr = [(p - Vector((mx, my, 0))).dot(ax) for p in V]; lo, hi = min(pr), max(pr)
        top = lambda end: max([p.z for p, q in zip(V, pr) if (q > hi - .2 * (hi - lo) if end > 0 else q < lo + .2 * (hi - lo))] or [0])
        hd = 1 if top(1) > top(-1) else -1
        if t == 'scorp': hd = -hd
        head = ax * hd; ang = math.atan2(head.y, head.x) - math.atan2(-1, 0)   # head 방향을 -y 로
        print('auto fwd: head dir', tuple(round(c, 2) for c in head))
    else: ang = {'-y': 0, '+y': math.pi, '+x': -math.pi / 2, '-x': math.pi / 2}[fwd]
    Rz = Matrix.Rotation(-ang, 4, 'Z') if fwd == 'auto' else Matrix.Rotation(ang, 4, 'Z')
    ob.data.transform(Rz)
    # 크기·자리: 바닥 z=0, 가운데 x=y=0(상자 가운데), 키 H
    V = [v.co for v in ob.data.vertices]
    zs = sorted(p.z for p in V); z0 = zs[int(len(zs) * .001)]; z1 = zs[-1]
    xs = [p.x for p in V]; ys = [p.y for p in V]
    k = H / (z1 - z0); c = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, z0))
    ob.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation(-c)); ob.data.update()
    # 면 줄이기
    FA = int(os.environ.get('FACES', 14000)); n0 = len(ob.data.polygons)
    if n0 > FA:
        bpy.context.view_layer.objects.active = ob; m_ = ob.modifiers.new('dec', 'DECIMATE'); m_.ratio = FA / n0 * .98; bpy.ops.object.modifier_apply(modifier='dec')
    print('faces', n0, '->', len(ob.data.polygons))
    # 질감 크기
    TM = int(os.environ.get('TEXMAX', 1024))
    for im in bpy.data.images:
        if im.size[0] > TM or im.size[1] > TM:
            w, h = im.size; f = TM / max(w, h); im.scale(max(1, int(w * f)), max(1, int(h * f))); print('texture', w, h, '->', im.size[0], im.size[1])
    # 몸 상자: L(앞뒤, -y 가 앞), W(좌우), H
    V = [v.co.copy() for v in ob.data.vertices]
    F = [-p.y for p in V]; S_ = [p.x for p in V]; Z = [p.z for p in V]
    fl, fh = pct(F, .002), pct(F, .998); sl, sh = pct(S_, .002), pct(S_, .998); L, W = fh - fl, sh - sl; fm, sm = (fl + fh) / 2, (sl + sh) / 2
    J, BONES, X = TPL[t]()
    P = lambda f, s, z: Vector((sm + s * W, -(fm + f * L), z * H))   # 비율 → 블렌더 좌표
    JW = {n: P(*v) for n, v in J.items()}
    # 다듬기: 발 위치(낮은 정점 묶음), 머리 높이, 날개 끝, 팔 끝
    low = [(f, s) for f, s, z in zip(F, S_, Z) if z < .06 * H]
    for tag, paw, keys in X.get('legs', []):
        for n, sg in (('L', 1), ('R', -1)):
            fp = JW[f'{keys[3]}.{n}']; ft = -fp.y
            if tag == 'F': grp = [q for q in low if (q[1] - sm) * sg > .05 * W and q[0] > fm]
            elif tag == 'B': grp = [q for q in low if (q[1] - sm) * sg > .05 * W and q[0] <= fm]
            else: grp = [q for q in low if (q[1] - sm) * sg > .02 * W]
            if len(grp) < 3: print('leg', tag, n, 'no low verts'); continue
            df, ds = med([q[0] for q in grp]) - ft, med([q[1] for q in grp]) - fp.x
            for kk in keys[1:]: JW[f'{kk}.{n}'] += Vector((ds, -df, 0))
            JW[f'{keys[0]}.{n}'] += Vector((ds * .5, -df * .5, 0))
            print('leg', tag + n, 'shift f %.3f s %.3f' % (df, ds))
    if t in ('quad', 'wing'):   # 머리: 앞 12% 정점의 높이 가운데
        fr = [z for f, z in zip(F, Z) if f > fh - .12 * L]
        if fr: dz = med(fr) - JW['hd'].z; [JW.__setitem__(kk, JW[kk] + Vector((0, 0, dz))) for kk in ('hd', 'jw0', 'jw1')]; JW['n2' if t == 'wing' else 'nk'] += Vector((0, 0, dz * .7))
    if X.get('wings'):   # 날개 끝: 가장 바깥 정점
        for n, sg in (('L', 1), ('R', -1)):
            side = [(s, f, z) for f, s, z in zip(F, S_, Z) if (s - sm) * sg > .3 * W / 2]
            if side:
                tip = max(side, key=lambda q: (q[0] - sm) * sg); r = JW[f'w0.{n}']; old = JW[f'w3.{n}']; new = Vector((tip[0], -tip[1], tip[2]))
                for i, kk in enumerate(('w1', 'w2', 'w3')): JW[f'{kk}.{n}'] = r + (JW[f'{kk}.{n}'] - r) * ((new - r).length / max(1e-6, (old - r).length))
                q = (old - r).rotation_difference(new - r)
                for kk in ('w1', 'w2', 'w3'): JW[f'{kk}.{n}'] = r + q @ (JW[f'{kk}.{n}'] - r)
    if X.get('arms'):   # 팔 끝: 어깨 높이 아래 가장 바깥 정점
        for n, sg in (('L', 1), ('R', -1)):
            side = [(s, f, z) for f, s, z in zip(F, S_, Z) if .3 * H < z < .8 * H and (s - sm) * sg > .2 * W]
            if side:
                tip = max(side, key=lambda q: (q[0] - sm) * sg); r = JW[f'sh.{n}']; old = JW[f'ha.{n}']; new = Vector((tip[0], -tip[1], tip[2]))
                q = (old - r).rotation_difference(new - r); kz = (new - r).length / max(1e-6, (old - r).length)
                for kk in ('el', 'wr', 'ha'): JW[f'{kk}.{n}'] = r + q @ ((JW[f'{kk}.{n}'] - r) * kz)
    if X.get('slegs'):   # 전갈 다리 끝: 바깥·낮은 정점을 앞뒤 4묶음
        for n, sg in (('L', 1), ('R', -1)):
            grp = sorted(q for q in low if (q[1] - sm) * sg > .3 * W / 2 and q[0] < fm + .2 * L)
            if len(grp) >= 8:
                for i in range(4):
                    g = grp[len(grp) * i // 4: len(grp) * (i + 1) // 4]; tf, ts = med([q[0] for q in g]), med([q[1] for q in g])
                    kk = f'l{3 - i}c.{n}'; JW[kk] = Vector((ts, -tf, JW[kk].z)); m_ = JW[f'l{3 - i}b.{n}']; JW[f'l{3 - i}b.{n}'] = Vector(((m_.x + ts) / 2 + (ts - sm) * .1, -(tf + -m_.y) / 2, m_.z))
    if os.environ.get('JOINTS'): JW.update({kk: Vector(v) for kk, v in json.load(open(os.environ['JOINTS'])).items()})
    # 뼈대
    ad = bpy.data.armatures.new('rig'); arm = bpy.data.objects.new('rig', ad); sc.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for n, h, tl, p in BONES:
        e = ad.edit_bones.new(n); e.head = JW[h]; e.tail = JW[tl]
        if (e.tail - e.head).length < 1e-4: e.tail = e.head + Vector((0, 0, .01 * H))
        e.roll = 0
        if p: e.parent = ad.edit_bones[p]; e.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    # 가중치: 뼈 선분까지 거리(가까운 두 뼈 섞기), 왼쪽 정점은 오른쪽 팔다리 뼈 금지(반대도), 뜬 몸은 몸통 안쪽이 팔 뼈 금지
    SEG = [(n, JW[h], JW[tl]) for n, h, tl, p in BONES if n != 'root']
    for n, *_ in SEG: ob.vertex_groups.new(name=n)
    PW = float(os.environ.get('PW', 6)); TH = .14 * W
    def dseg(p, a_, b_): q, f = intersect_point_line(p, a_, b_); f = min(1, max(0, f)); return (p - (a_ + (b_ - a_) * f)).length
    for v in ob.data.vertices:
        p = v.co; sx = p.x - sm
        ok = lambda n: not ((n.endswith('.R') and sx > .03 * W) or (n.endswith('.L') and sx < -.03 * W) or (t == 'float' and abs(sx) < TH and n[:4] in ('uarm', 'farm', 'hand')))
        ds = sorted((dseg(p, a_, b_), n) for n, a_, b_ in SEG if ok(n))[:2]
        w = {n: 1 / (d + .01 * H) ** PW for d, n in ds}; s_ = sum(w.values())
        for n, x in w.items(): ob.vertex_groups[n].add([v.index], x / s_, 'REPLACE')
    ob.parent = arm; md = ob.modifiers.new('a', 'ARMATURE'); md.object = arm
    bake(t, arm, ob, H, L, W)
    J2 = {n: [round(c, 4) for c in v] for n, v in JW.items()}
    json.dump({'type': t, 'H': H, 'L': round(L, 3), 'W': round(W, 3), 'faces': len(ob.data.polygons), 'joints': J2}, open(out[:-4] + '.joints.json', 'w'), indent=0)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); arm.select_set(True)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                              export_image_format='WEBP', export_image_quality=80, export_draco_mesh_compression_enable=False)
    print('exported', out, os.path.getsize(out), 'bytes', len(ob.data.polygons), 'faces')

# ---------------------------------------------------------------- 4 동작(뼈마다 '선 자세 공간' 회전, 축은 세계: X 끄덕(+ 면 앞을 향한 뼈가 아래로, 아래를 향한 뼈가 뒤로), Y 옆으로 구르기(+ 면 위가 왼쪽으로), Z 돌기)
Xq = lambda d: Quaternion((1, 0, 0), math.radians(d)); Yq = lambda d: Quaternion((0, 1, 0), math.radians(d)); Zq = lambda d: Quaternion((0, 0, 1), math.radians(d))
def ease(u): u = min(1, max(0, u)); return u * u * (3 - 2 * u)
def kf(K, t):   # 열쇠 자세 보간: K = [(t, 값...)]
    i = max(j for j in range(len(K)) if K[j][0] <= t) if t < K[-1][0] else len(K) - 2
    a, b = K[i], K[min(i + 1, len(K) - 1)]; u = 0 if b[0] == a[0] else ease((t - a[0]) / (b[0] - a[0]))
    return [x + (y - x) * u for x, y in zip(a[1:], b[1:])]

def pose(t, an, u, H, L, W):
    """반환: (뼈별 회전, 뿌리 이동(세계 m), 뼈별 크기(젤리))"""
    ph = 2 * math.pi * u; s, c = math.sin(ph), math.cos(ph); R, loc, SC = {}, Vector(), {}
    if t == 'quad':
        if an == 'idle': R = {'spine': Xq(1 * s), 'neck': Xq(-2 * s), 'head': Xq(3 * s), 'tail1': Zq(6 * s), 'tail2': Zq(9 * s), 'tail3': Zq(12 * s), 'jaw': Xq(3 + 3 * s)}; loc.z = -.006 * H * (1 + s)
        elif an == 'walk':   # 속보: 왼앞+오른뒤 / 오른앞+왼뒤
            a = 26 * s; R = {'thF.L': Xq(-a), 'thB.R': Xq(-a), 'thF.R': Xq(a), 'thB.L': Xq(a),
                             'shF.L': Xq(-30 * max(0, -c)), 'shB.R': Xq(30 * max(0, -c)), 'shF.R': Xq(-30 * max(0, c)), 'shB.L': Xq(30 * max(0, c)),
                             'hips': Zq(3 * s), 'spine': Zq(-3 * s), 'neck': Xq(3 * c), 'head': Xq(-3 * c), 'tail1': Zq(-8 * s), 'tail2': Zq(-10 * s)}
            loc.z = -.025 * H * abs(c)
        elif an == 'atk':   # 웅크림 → 뛰어들며 물기 → 복귀
            k = kf([(0, 0, 0, 0, 0, 0), (.35, -.06, -.05, -6, -15, 30), (.55, .14, .02, 5, 12, 32), (.65, .14, 0, 6, 15, 0), (1, 0, 0, 0, 0, 3)], u)
            loc.y = -k[0] * L; loc.z = k[1] * H
            R = {'root': Xq(k[2]), 'neck': Xq(k[3] * .6), 'head': Xq(k[3]), 'jaw': Xq(k[4]), 'thF.L': Xq(-k[0] * 120), 'thF.R': Xq(-k[0] * 120), 'thB.L': Xq(k[0] * 80), 'thB.R': Xq(k[0] * 80)}
        elif an == 'hit': R = {'root': Xq(-6), 'neck': Xq(-10), 'head': Xq(-12), 'tail1': Xq(-15)}; loc.y = .04 * L
        elif an == 'die':   # 옆으로 쓰러짐
            e = ease(u / .8); R = {'root': Yq(88 * e), 'neck': Xq(25 * e), 'head': Xq(20 * e), 'jaw': Xq(20 * e)}
            for n in 'LR': R.update({f'thF.{n}': Xq(-15 * e), f'thB.{n}': Xq(15 * e)})
            loc.z = .25 * W * e
    elif t == 'wing':
        if an in ('idle', 'fly'):
            if an == 'idle': fl = 4 * s; R = {'chest': Xq(-1.2 * s), 'neck1': Xq(2 * s), 'head': Xq(-2 * s), 'tail2': Zq(5 * s), 'tail3': Zq(7 * s), 'tail4': Zq(9 * s)}
            else:   # 날갯짓(떠 있는 보스): 크게 위아래, 끝은 늦게, 다리 접기, 몸 위아래
                fl = 40 * s; R = {'tail2': Xq(6 * c), 'tail3': Xq(8 * c), 'neck1': Xq(-4 * c)}; loc.z = .04 * H * c
                for n in 'LR': R.update({f'thigh.{n}': Xq(-35), f'shin.{n}': Xq(50)})
            fl2 = 40 * math.sin(ph - .7) if an == 'fly' else 3 * s
            R.update({'wing1.L': Yq(-fl), 'wing1.R': Yq(fl), 'wing2.L': Yq(-fl2 * .6), 'wing2.R': Yq(fl2 * .6), 'wing3.L': Yq(-fl2 * .5), 'wing3.R': Yq(fl2 * .5)})
        elif an == 'walk':
            R = {'thigh.L': Xq(-24 * s), 'thigh.R': Xq(24 * s), 'shin.L': Xq(-30 * max(0, -c)), 'shin.R': Xq(-30 * max(0, c)), 'foot.L': Xq(10 * s), 'foot.R': Xq(-10 * s),
                 'hips': Zq(5 * s), 'chest': Zq(-4 * s), 'neck1': Zq(-3 * s), 'tail1': Zq(-6 * s), 'tail2': Zq(-8 * s), 'tail3': Zq(-10 * s), 'wing1.L': Yq(-4 * c), 'wing1.R': Yq(4 * c)}
            loc.z = -.02 * H * abs(c)
        elif an == 'atk':   # 목 뒤로 젖혔다 내리찍기, 날개 펼침
            k = kf([(0, 0, 0, 0, 0), (.35, -25, -20, -8, 30), (.6, 35, 25, 6, 45), (.75, 30, 20, 5, 35), (1, 0, 0, 0, 0)], u)
            R = {'neck1': Xq(k[0] * .6), 'neck2': Xq(k[0] * .6), 'head': Xq(k[1] * .5), 'jaw': Xq(abs(k[1])), 'hips': Xq(k[2]),
                 'wing1.L': Yq(-k[3]), 'wing1.R': Yq(k[3]), 'wing2.L': Yq(-k[3] * .4), 'wing2.R': Yq(k[3] * .4)}
        elif an == 'hit': R = {'hips': Xq(-6), 'neck1': Xq(-12), 'head': Xq(-10), 'wing1.L': Yq(-15), 'wing1.R': Yq(15)}
        elif an == 'die':
            e = ease(u / .8); R = {'root': Yq(80 * e), 'neck1': Xq(30 * e), 'neck2': Xq(20 * e), 'wing1.L': Yq(25 * e), 'wing1.R': Yq(-25 * e), 'wing2.L': Yq(30 * e), 'wing2.R': Yq(-30 * e)}
            loc.z = .12 * W * e
    elif t == 'float':
        if an == 'idle': R = {'robe1': Xq(4 * math.sin(ph + 1)), 'robe2': Xq(6 * math.sin(ph + .4)), 'uarm.L': Xq(3 * s), 'uarm.R': Xq(-3 * s), 'head': Xq(1.5 * s), 'chest': Xq(-1 * s)}; loc.z = .03 * H * s
        elif an == 'walk':   # 미끄러지듯: 앞으로 숙이고 옷자락·팔은 뒤로 끌림
            R = {'hips': Xq(8), 'chest': Xq(2 * s), 'robe1': Xq(18 + 5 * s), 'robe2': Xq(12 + 6 * math.sin(ph - .6)), 'uarm.L': Xq(22 + 4 * s), 'uarm.R': Xq(22 - 4 * s), 'farm.L': Xq(8), 'farm.R': Xq(8), 'head': Xq(-6)}; loc.z = .035 * H * s
        elif an == 'atk':   # 두 팔 치켜들었다 할퀴기
            k = kf([(0, 0, 0, 0), (.35, -130, -8, -20), (.6, 25, 12, 30), (.75, 15, 10, 20), (1, 0, 0, 0)], u)
            R = {'uarm.L': Xq(k[0]), 'uarm.R': Xq(k[0]), 'farm.L': Xq(-abs(k[0]) * .25), 'farm.R': Xq(-abs(k[0]) * .25), 'chest': Xq(k[1]), 'hips': Xq(k[1] * .6), 'robe1': Xq(k[2] * .5), 'head': Xq(k[1] * .5)}
        elif an == 'hit': R = {'chest': Xq(-10), 'hips': Xq(-6), 'head': Xq(-10), 'robe1': Xq(10)}
        elif an == 'die':   # 가라앉으며 앞으로 접힘
            e = ease(u / .85); R = {'hips': Xq(75 * e), 'chest': Xq(15 * e), 'uarm.L': Xq(40 * e), 'uarm.R': Xq(40 * e), 'robe1': Xq(-40 * e)}; loc.z = -.35 * H * e
    elif t == 'blob':
        def sq(sy): k = 1 / math.sqrt(sy); return (k, sy, k)
        sy = 1; lean = 0
        if an == 'idle': sy = 1 + .06 * s; lean = 2 * c
        elif an == 'walk':   # 깡충: 땅에서 눌림 → 늘며 뜀 → 착지 눌림
            if .2 <= u < .75: a = (u - .2) / .55; sy = 1 + .14 * math.sin(math.pi * a); loc.z = .25 * H * math.sin(math.pi * a); lean = 6 * math.sin(math.pi * a)
            else: g = ((u - .75) % 1) / .45; sy = 1 - .22 * math.sin(math.pi * g)
        elif an == 'atk':   # 뒤로 눌렸다 앞으로 몸통 박치기
            k = kf([(0, 1, 0, 0), (.35, .72, -.08, -6), (.55, 1.22, .28, 18), (.7, .9, .2, 10), (1, 1, 0, 0)], u); sy, loc.y, lean = k[0], -k[1] * L, k[2]
        elif an == 'hit': sy = .8 + .2 * u; lean = -8 * (1 - u)
        elif an == 'die': e = ease(u / .8); sy = 1 - .85 * e
        SC = {'hips': sq(sy) if an != 'die' else (1 + .55 * e, sy, 1 + .55 * e)}; R = {'top': Xq(lean)}   # 쓰러짐: 부피 보존하면 너무 퍼져서 1.55배까지만
    elif t == 'scorp':
        if an == 'idle':
            o = 8 + 6 * s; R = {'pjaw.L': Zq(o), 'pjaw.R': Zq(-o), 'claw1.L': Zq(-2 * s), 'claw1.R': Zq(2 * s), 'tail3': Xq(3 * s), 'tail5': Xq(-3 * s), 'sting': Xq(5 * s)}
        elif an == 'walk':   # 네 발씩 번갈아(왼1·오른2·왼3·오른4 / 나머지)
            for i in range(4):
                for n, sg in (('L', 1), ('R', -1)):
                    ph2 = ph + (math.pi if (i + (n == 'R')) % 2 else 0); sw, lf = math.sin(ph2), max(0, math.cos(ph2))
                    R[f'leg{i}a.{n}'] = Zq(-sg * 18 * sw) @ Yq(-sg * 18 * lf); R[f'leg{i}b.{n}'] = Yq(sg * 10 * lf)
            R.update({'hips': Zq(2 * s), 'tail1': Zq(-4 * s), 'tail3': Xq(3 * c), 'claw1.L': Zq(-4 * s), 'claw1.R': Zq(-4 * s)}); loc.z = .01 * H * abs(c)
        elif an == 'atk':   # 꼬리 뒤로 당겼다 머리 위로 찌르기 + 집게 닫기
            k = kf([(0, 0, 0, 0), (.35, -18, 0, 18), (.55, 30, 45, -5), (.7, 26, 40, -5), (1, 0, 0, 0)], u)
            R = {'tail1': Xq(k[0] * .3), 'tail2': Xq(k[0] * .5), 'tail3': Xq(k[0] * .6), 'tail4': Xq(k[0] * .6), 'tail5': Xq(k[0] * .5), 'sting': Xq(k[1]),
                 'pjaw.L': Zq(k[2]), 'pjaw.R': Zq(-k[2]), 'hips': Xq(-k[0] * .12), 'claw1.L': Zq(-k[0] * .3), 'claw1.R': Zq(k[0] * .3)}
        elif an == 'hit': R = {'hips': Xq(-6), 'tail2': Xq(-10), 'claw1.L': Yq(-12), 'claw1.R': Yq(12)}; loc.y = .03 * L
        elif an == 'die':   # 뒤집히며 다리 오므림
            e = ease(u / .8); R = {'root': Yq(100 * e), 'tail2': Xq(-25 * e), 'tail4': Xq(-20 * e)}
            for i in range(4):
                for n, sg in (('L', 1), ('R', -1)): R[f'leg{i}a.{n}'] = Yq(-sg * 35 * e); R[f'leg{i}b.{n}'] = Yq(-sg * 45 * e)
            loc.z = .3 * W * e
    return R, loc, SC

def bake(t, arm, ob, H, L, W):
    FPS = 24; sc.render.fps = FPS; arm.animation_data_create()
    DUR = {'idle': 2.0, 'walk': 1.0 if t != 'blob' else .9, 'atk': .9, 'hit': .4, 'die': .9, 'fly': .8}
    ANS = ['idle', 'walk', 'atk', 'hit', 'die'] + (['fly'] if t == 'wing' else [])
    PB = list(arm.pose.bones)
    for pb in PB: pb.rotation_mode = 'QUATERNION'
    Bm = {pb.name: pb.bone.matrix_local.to_3x3() for pb in PB}
    for an in ANS:
        arm.animation_data.action = None; n = max(2, int(DUR[an] * FPS)); loop = an in ('idle', 'walk', 'fly')
        for f in range(n + 1):
            u = f / n if loop else min(f / n, .999)
            R, loc, SC = pose(t, an, u % 1 if loop and u >= 1 else u, H, L, W)
            for pb in PB:
                B = Bm[pb.name]; q = R.get(pb.name, Quaternion()); pb.rotation_quaternion = (B.inverted() @ q.to_matrix() @ B).to_quaternion()
                pb.location = (B.inverted() @ loc) if pb.name == 'root' else Vector()
                pb.scale = SC.get(pb.name, (1, 1, 1))
                pb.keyframe_insert('rotation_quaternion', frame=f + 1)
                if pb.name == 'root': pb.keyframe_insert('location', frame=f + 1)
                if t == 'blob': pb.keyframe_insert('scale', frame=f + 1)
        act = arm.animation_data.action; act.name = an
        tr = arm.animation_data.nla_tracks.new(); tr.name = an; tr.strips.new(an, 1, act); arm.animation_data.action = None
    for pb in PB: pb.rotation_quaternion = Quaternion(); pb.location = Vector(); pb.scale = (1, 1, 1)
    print('clips', ','.join(ANS))

if MODE == 'stand': stand(TYPE, A[2])
elif MODE == 'fit': fit(TYPE, A[2], A[3], float(A[4]) if len(A) > 4 else HDEF[TYPE])
else: sys.exit('mode: fit | stand')
