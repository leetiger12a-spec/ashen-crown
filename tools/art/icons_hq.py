# 장비 아이콘 고급 렌더(2026-12-17, 사용자 지시 "고급스럽게"): 무기·갑옷·반지·목걸이 60종
# icons.py(기본 도형 조합 + 32px 도트)와 달리: 단면을 뽑아 만든 각진 칼날(가운데 능선·홈), 가죽 감긴 손잡이,
# 깎은 보석(크라운+파빌리온)과 발톱 물림, 고리를 이은 사슬, 금 테두리·리벳·문양 범프, 뒤쪽 테두리 조명 + 반사 환경.
# 256px 렌더 → packicons_hq.sh 로 64px 부드럽게 축소. 모양·문양은 고유(원작은 분위기만 참고)
# 실행: <bpy 파이썬> tools/art/icons_hq.py -- <출력폴더> [크기px=256] [id목록|all]
import bpy, bmesh, math, sys, os, json
from mathutils import Vector, Matrix, Euler, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]
OUT = a[0]; SIZE = int(a[1]) if len(a) > 1 else 256
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; R = math.radians
HERE = os.path.dirname(os.path.abspath(__file__))

def hexc(c): c = c.lstrip('#'); return tuple((int(c[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
def mix(c, k): return tuple(x * k for x in c)
def mat(name, c1, c2, rough=.35, metal=1., scale=30., bump=.15, emit=None, es=0., coat=0., wave=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    n = nt.nodes.new('ShaderNodeTexWave' if wave else 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale
    if not wave: n.inputs['Detail'].default_value = 8
    else: n.inputs['Distortion'].default_value = 6; n.inputs['Detail'].default_value = 3
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .002
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
def metal(c, rough=.22, eng=False): c = hexc(c) if isinstance(c, str) else c; return mat('met', mix(c, .55), c, rough, 1., 40, .35 if eng else .08, wave=eng)
def gem(c, es=.35):
    c = hexc(c) if isinstance(c, str) else c
    mx = max(c); c = tuple((x / mx) ** 1.8 * mx for x in c) if mx > 0 else c   # 채도 올림(밝은 보석이 하얗게 날아가지 않게)
    m = mat('gem', mix(c, .3), c, .03, 0., 8, .02, emit=c, es=es + .45, coat=.5)
    m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 1.
    return m
GOLD = metal('#ffc860', .2, eng=True); GOLDP = metal('#ffd27a', .15)
SILV = metal('#e8ecf4', .18, eng=True); DARK = metal('#7a7088', .22, eng=True)
LEATH = mat('leath', (.06, .03, .015), (.2, .11, .05), .7, 0., 60, .6)
TRIM = {'gold': GOLD, 'silv': SILV, 'dark': DARK}

def pivot(name, loc, parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; sc.collection.objects.link(o); return o
GROUP = {}; CUR = ['']
def reg(o): GROUP.setdefault(CUR[0], []).append(o); return o
def link(me, name, m):
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    for mm in (m if isinstance(m, list) else [m]): me.materials.append(mm)
    return reg(o)
def smooth(o, bev=0., sub=1, ang=40):
    for p in o.data.polygons: p.use_smooth = True
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = R(ang)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def prim(kind, loc, scale, m, rot=(0, 0, 0), sm=True, **kw):
    f = 1.
    if kind == 'torus':   # 작은 반지름은 연산자 최솟값에 걸림 → 100배로 만들고 줄임
        f = 100.; kw['major_radius'] *= f; kw['minor_radius'] *= f
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = tuple(v / f for v in scale); o.data.materials.append(m)
    if sm: bpy.ops.object.shade_smooth()
    return reg(o)
def lathe(prof, m, n=24, z0=0., sub=1, ey=1.):   # 축(z) 둘레 회전체: prof [(z, r)]
    bm = bmesh.new(); rings = [[bm.verts.new((r * math.cos(2 * math.pi * k / n), r * ey * math.sin(2 * math.pi * k / n), z0 + z)) for k in range(n)] for z, r in prof]
    for ra, rb in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((ra[k], ra[(k + 1) % n], rb[(k + 1) % n], rb[k]))
    if prof[0][1] > 1e-4: bm.faces.new(rings[0][::-1])
    if prof[-1][1] > 1e-4: bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return smooth(link(me, 'lathe', m), sub=sub)
def tube(pts, r, m, closed=False, res=6):   # 굵은 곡선(손잡이 장식·사슬·테두리)
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.resolution_u = res
    sp = cu.splines.new('POLY' if len(pts) < 3 else 'BEZIER')
    if len(pts) < 3:
        sp.points.add(len(pts) - 1)
        for p, q in zip(sp.points, pts): p.co = (*q, 1)
    else:
        sp.bezier_points.add(len(pts) - 1)
        for p, q in zip(sp.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    sp.use_cyclic_u = closed
    o = bpy.data.objects.new('tube', cu); sc.collection.objects.link(o); cu.materials.append(m); return reg(o)
def cut_gem(loc, r, m, rot=(0, 0, 0), n=10, h=1.):   # 깎은 보석: 테이블·크라운·거들·파빌리온
    bm = bmesh.new()
    def ring(z, rr, off=0.): return [bm.verts.new((rr * math.cos(2 * math.pi * (k + off) / n), rr * math.sin(2 * math.pi * (k + off) / n), z)) for k in range(n)]
    t = ring(.42 * r * h, .55 * r, .5); g1 = ring(.12 * r * h, r); g0 = ring(0, r); tip = bm.verts.new((0, 0, -.75 * r * h))
    bm.faces.new(t)
    for k in range(n):
        k1 = (k + 1) % n
        bm.faces.new((t[k], g1[k1], t[k1])); bm.faces.new((t[k], g1[k], g1[k1]))
        bm.faces.new((g1[k], g0[k], g0[k1], g1[k1])); bm.faces.new((g0[k1], g0[k], tip))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('gem'); bm.to_mesh(me); bm.free(); o = link(me, 'gem', m)
    o.location = loc; o.rotation_euler = rot; return o
def setting(loc, r, gm, mt, rot=(R(-90), 0, 0), claws=4):   # 보석 + 받침 + 발톱
    piv = bpy.data.objects.new('set', None); sc.collection.objects.link(piv); piv.location = loc; piv.rotation_euler = rot
    obs = [cut_gem((0, 0, 0), r, gm), lathe([(-.5 * r, .0), (-.45 * r, .75 * r), (.05 * r, 1.08 * r), (.12 * r, 1.02 * r)], mt, n=20)]
    for k in range(claws):
        a = 2 * math.pi * (k + .5) / claws; ca, sa = math.cos(a), math.sin(a)
        obs.append(tube([(ca * r * 1.02, sa * r * 1.02, -.1 * r), (ca * r * 1.08, sa * r * 1.08, .2 * r), (ca * r * .8, sa * r * .8, .38 * r)], r * .09, mt))
    for o in obs: o.parent = piv
    return piv

# ── 칼날: 단면(가장자리·능선·홈)을 길이 방향으로 뽑음
def blade(L, prof, th, m, fuller=0., wave=0., curve=0., serr=0., single=False):
    bm = bmesh.new(); N = 40; rows = []
    def wat(t):
        for (t0, w0), (t1, w1) in zip(prof, prof[1:]):
            if t <= t1: u = (t - t0) / max(t1 - t0, 1e-6); return w0 + (w1 - w0) * u
        return prof[-1][1]
    for i in range(N + 1):
        t = i / N; w = wat(t) * (1 + wave * math.sin(t * 22)) ; z = t * L; x0 = curve * (t ** 2) * L
        if serr and 0.15 < t < .8 and i % 2: w *= 1 - serr
        d = th * max(w / max(prof[0][1], 1e-3), .15)   # 두께는 폭에 비례
        fl = fuller * (1 if .05 < t < .7 else 0)
        if single:   # 외날: 등(두꺼움) - 날(얇음)
            sec = [(-w, 0), (-w * .2, -d), (w * .9, -d * .25), (w, 0), (w * .9, d * .25), (-w * .2, d)]
        else:
            sec = [(-w, 0), (-w * .45, -d * .8), (0, -d * (1 - fl)), (w * .45, -d * .8), (w, 0), (w * .45, d * .8), (0, d * (1 - fl)), (-w * .45, d * .8)]
        rows.append([bm.verts.new((x0 + sx, sy, z)) for sx, sy in sec])
    n = len(rows[0])
    for ra, rb in zip(rows, rows[1:]):
        for k in range(n): bm.faces.new((ra[k], ra[(k + 1) % n], rb[(k + 1) % n], rb[k]))
    bm.faces.new(rows[0][::-1])
    tip = bm.verts.new((curve * L, 0, L * 1.04))
    for k in range(n): bm.faces.new((rows[-1][k], rows[-1][(k + 1) % n], tip))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('blade'); bm.to_mesh(me); bm.free()
    o = link(me, 'blade', m)
    for p in o.data.polygons: p.use_smooth = False
    b = o.modifiers.new('b', 'BEVEL'); b.width = .002; b.segments = 2
    return o

WEP = {   # L 길이, prof [(t, 반폭)], th 두께, 날 색, 손잡이 장식 guard, 금속 trim, 보석 gem, 추가
    'dagger':  dict(L=.42, prof=[(0, .05), (.8, .035), (1, .0)], th=.012, col='#9a8a80', guard='bar', trim='dark', gem=None, rough=.55),
    'sword':   dict(L=.82, prof=[(0, .045), (.85, .035), (1, 0)], th=.011, col='#d8e0ea', guard='bar', trim='silv', gem='#5a8cff', fuller=.45),
    'great':   dict(L=.98, prof=[(0, .07), (.85, .06), (1, 0)], th=.014, col='#eef2ff', guard='cross', trim='gold', gem='#e8f0ff', fuller=.5),
    'ember':   dict(L=.92, prof=[(0, .065), (.7, .07), (1, 0)], th=.013, col='#ff8a4a', guard='cres', trim='dark', gem='#ff6a20', glow='#ff5a10', fuller=.4),
    'tide':    dict(L=.96, prof=[(0, .055), (.8, .05), (1, 0)], th=.012, col='#8fe0f0', guard='wing', trim='silv', gem='#4fd8f0', glow='#3fc8e8', fuller=.5),
    'ignw':    dict(L=.9, prof=[(0, .055), (.9, .045), (1, 0)], th=.012, col='#ff7a3d', guard='cres', trim='gold', gem='#ffb030', glow='#ff4a10', wave=.18),
    'rimeb':   dict(L=.92, prof=[(0, .045), (.6, .05), (1, 0)], th=.011, col='#d8f0ff', guard='cross', trim='silv', gem='#bfe8ff', shards=True, fuller=.4),
    'stormb':  dict(L=.95, prof=[(0, .075), (.75, .07), (1, 0)], th=.014, col='#e8e8f0', guard='wing', trim='gold', gem='#fff2a0', bolt='#fff2a0', fuller=.55),
    'voidb':   dict(L=.92, prof=[(0, .05), (.75, .07), (1, 0)], th=.012, col='#3a2a50', guard='disc', trim='dark', gem='#c890ff', glow='#b070ff', curve=.22, single=True),
    'starb':   dict(L=1., prof=[(0, .03), (.9, .024), (1, 0)], th=.01, col='#f0f4ff', guard='swept', trim='silv', gem='#fff6c8', star=True),
    'originb': dict(L=.85, prof=[(0, .06), (.55, .085), (.9, .1), (1, 0)], th=.016, col='#c89a6a', guard='cross', trim='gold', gem='#ffc890', fuller=.3),
    'silentb': dict(L=1.05, prof=[(0, .032), (.9, .03), (1, 0)], th=.012, col='#8a98a8', guard='disc', trim='dark', gem='#a8c0d8', curve=.08, single=True),
    'flameb':  dict(L=.93, prof=[(0, .07), (.6, .08), (1, 0)], th=.014, col='#ff7a3a', guard='cres', trim='gold', gem='#ff6a20', glow='#ff4a10', serr=.14, fuller=.4),
    'dawnb':   dict(L=.95, prof=[(0, .06), (.75, .052), (1, 0)], th=.012, col='#fff4dc', guard='wing', trim='gold', gem='#ffe8a8', fuller=.55, halo=True),
    'sunb':    dict(L=.96, prof=[(0, .09), (.25, .08), (.75, .055), (1, 0)], th=.013, col='#ffe090', guard='sun', trim='gold', gem='#ff9a30', fuller=.4),
}
# 2차(창의): 무기마다 고유 장식. runes 빛나는 룬 색, embers 불씨 입자, stars 별자리 점, feather 깃털 날개, spark 반짝임, hook 낫 갈고리
EXTRA = {
    'ignw': dict(embers='#ff8a30', runes='#ffb040'), 'rimeb': dict(runes='#bfe8ff', spark='#e8f8ff'), 'stormb': dict(spark='#fff2a0'),
    'voidb': dict(runes='#d8a0ff', hook=True), 'starb': dict(stars='#fff6c8', spark='#fff6c8'), 'originb': dict(runes='#ffc890'),
    'silentb': dict(tsuba=True), 'flameb': dict(embers='#ff6a20', runes='#ffd080'), 'dawnb': dict(feather=True, spark='#fff4d0'),
    'sunb': dict(runes='#fff0a0', spark='#ffe080', embers='#ffc040'),
    'ember': dict(embers='#ff7a30'), 'tide': dict(runes='#8ff0ff'),
}
def spark4(loc, r, m):   # 네 갈래 반짝임
    obs = []
    for ang in (0, 90):
        bm = bmesh.new(); vs = [bm.verts.new(v) for v in ((-r, 0, 0), (0, 0, r * .13), (r, 0, 0), (0, 0, -r * .13))]; bm.faces.new(vs)
        me = bpy.data.meshes.new('sp'); bm.to_mesh(me); bm.free(); o = link(me, 'spark', m); o.location = loc; o.rotation_euler = (0, R(ang), 0); obs.append(o)
    return obs
def extras(id_, L, obs):
    E = EXTRA.get(id_, {})
    if E.get('runes'):   # 날 가운데 홈을 따라 룬 7개(작은 빛 막대 조합)
        rm = gem(E['runes'], 6)
        for k in range(7):
            z = .1 + k * L * .085; w = .007
            for dx, dz, sx, sz in ((0, 0, w, .02), (w * 1.4, .006, .006, w * .7), (-w * 1.2, -.006, .006, w * .7)) if k % 2 else ((0, 0, w * .7, .022), (0, .01, w * 2, .004)):
                obs.append(prim('cube', (dx, -.016, z + dz), (sx * .5, .002, sz * .5), rm, sm=False))
    if E.get('embers'):   # 날 주위로 떠오르는 불씨
        em = gem(E['embers'], 8); import random; rnd = random.Random(id_)
        for k in range(16):
            t = rnd.uniform(.15, 1.); side = rnd.choice((1, -1)); d = rnd.uniform(.07, .16)
            obs.append(prim('uv_sphere', (side * d, rnd.uniform(-.03, .03), t * L), (1,) * 3, em, segments=8, ring_count=6, radius=rnd.uniform(.004, .011)))
    if E.get('stars'):   # 날 위 별자리
        sm_ = gem(E['stars'], 10); pts = [(.0, .2), (.012, .32), (-.01, .45), (.008, .58), (0, .7)]
        for x, t in pts: obs.append(prim('uv_sphere', (x, -.013, t * L), (1,) * 3, sm_, segments=8, ring_count=6, radius=.006))
        for (x0, t0), (x1, t1) in zip(pts, pts[1:]): obs.append(tube([(x0, -.013, t0 * L), (x1, -.013, t1 * L)], .0015, sm_))
    if E.get('spark'):
        sp = gem(E['spark'], 14)
        for loc, r in (((.05, -.03, L * .86), .05), ((-.06, -.03, L * .5), .03), ((.08, -.03, .02), .035)): obs += spark4(loc, r, sp)
    if E.get('hook'):   # 낫 갈고리: 날 등 쪽 뒤로 휜 가시
        hm = metal('#3a2a50', .25); obs.append(tube([(-.03, 0, L * .55), (-.09, 0, L * .62), (-.13, 0, L * .58)], .012, hm)); obs.append(prim('cone', (-.135, 0, L * .575), (.012, .006, .03), hm, rot=(0, R(-120), 0), vertices=6, sm=False))
    if E.get('tsuba'):   # 네모 날밑 + 마름모 감기
        obs.append(prim('cube', (0, 0, .0), (.05, .05, .008), DARK)); 
    if E.get('feather'):   # 깃털 날개(겹 깃털 판)
        fm = mat('feather', (.85, .8, .7), (1, .98, .92), .5, 0., 40, .2, emit=(1, .95, .8), es=.15)
        for s_ in (1, -1):
            for k in range(6):
                bm = bmesh.new(); L2 = .15 + k * .03; a = R(15 + k * 13)
                vs = [bm.verts.new(v) for v in ((0, 0, 0), (s_ * L2 * .5, 0, .012), (s_ * L2, 0, 0), (s_ * L2 * .5, 0, -.012))]; bm.faces.new(vs)
                me = bpy.data.meshes.new('fe'); bm.to_mesh(me); bm.free(); o = link(me, 'feather', fm); o.location = (s_ * .02, .005 * k, .01); o.rotation_euler = (0, s_ * -a + s_ * R(90) * 0, 0)
                o.rotation_euler = (0, -s_ * (R(70) - a), 0); obs.append(o)
def guard(kind, M, w):
    o = []
    if kind == 'bar': o.append(tube([(-.13, 0, 0), (.13, 0, 0)], .016, M))
    elif kind == 'cross':
        o.append(tube([(-.17, 0, .03), (-.1, 0, 0), (0, 0, -.01), (.1, 0, 0), (.17, 0, .03)], .018, M))
        for s in (1, -1): o.append(prim('uv_sphere', (s * .17, 0, .035), (.026, .026, .026), M))
    elif kind == 'cres':
        for s in (1, -1): o.append(tube([(0, 0, -.01), (s * .08, 0, .0), (s * .13, 0, .06), (s * .11, 0, .1)], .015, M))
    elif kind == 'wing':
        for s in (1, -1):
            for k in range(3): o.append(tube([(s * .02, 0, -.005), (s * (.09 - k * .01), 0, .02 + k * .025), (s * (.17 - k * .035), 0, .07 + k * .03)], .012 - k * .002, M))
    elif kind == 'disc': o.append(lathe([(-.012, 0), (-.012, .075), (-.004, .085), (.004, .085), (.012, .075), (.012, 0)], M, n=32, sub=0))
    elif kind == 'swept':
        o.append(tube([(-.09, 0, 0), (.09, 0, 0)], .01, M)); o.append(tube([(.09, 0, 0), (.08, -.04, -.09), (.0, -.03, -.19)], .008, M))
        o.append(tube([(0, 0, 0), (.0, .0, .0001)], .001, M))
    elif kind == 'sun':
        o.append(lathe([(-.012, 0), (-.012, .06), (.012, .06), (.012, 0)], M, n=32, sub=0))
        for k in range(12):
            a = k * math.pi / 6; L = .11 if k % 2 == 0 else .085
            o.append(tube([(math.cos(a) * .055, 0, math.sin(a) * .055), (math.cos(a) * L, 0, math.sin(a) * L)], .009 if k % 2 == 0 else .006, M))
    if o: o[0].rotation_euler = o[0].rotation_euler
    return o
def weapon(id_):
    S = WEP[id_]; L = S['L']; M = TRIM[S['trim']]; bc = hexc(S['col'])
    bm_ = mat('blade', mix(bc, .85), bc, S.get('rough', .22), .9, 60, .02, emit=hexc(S['glow']) if S.get('glow') else None, es=.25 if S.get('glow') else 0)
    root_ = bpy.data.objects.new('wp', None); sc.collection.objects.link(root_); obs = []
    b = blade(L, S['prof'], S['th'], bm_, S.get('fuller', 0), S.get('wave', 0), S.get('curve', 0), S.get('serr', 0), S.get('single', False)); b.location = (0, 0, .02); obs.append(b)
    if S.get('glow'):   # 날 가운데 빛 줄
        g = blade(L * .78, [(0, .008), (1, 0)], .02, gem(S['glow'], 6)); g.location = (0, 0, .04); obs.append(g)
    if S.get('bolt'):
        pts = [(0, -.013, .08), (.02, -.013, .25), (-.02, -.013, .42), (.02, -.013, .6), (0, -.013, .76)]
        obs.append(tube([p for p in pts], .005, gem(S['bolt'], 5)))
    if S.get('shards'):
        for k, t in enumerate([.18, .34, .5, .66]):
            s = 1 if k % 2 else -1; obs.append(prim('cone', (s * .055, 0, t * L), (.016, .01, .05), gem('#d8f4ff', .5), rot=(0, R(s * 65), 0), vertices=6, sm=False))
    extras(id_, L, obs)
    if S.get('halo'):
        h = prim('torus', (0, 0, .12), (1, 1, 1), GOLDP, rot=(R(90), 0, 0), major_radius=.055, minor_radius=.006); obs.append(h)
    obs += guard(S['guard'], M, .1)
    gm = gem(S['gem']) if S.get('gem') else None
    if gm: obs.append(setting((0, -.012, 0), .02, gm, M))
    # 손잡이: 가죽 + 감은 띠 + 깃 + 머리
    obs.append(lathe([(-.17, .017), (-.02, .019)], LEATH, n=16, z0=0))
    for k in range(7): obs.append(prim('torus', (0, 0, -.155 + k * .021), (1, 1, 1.2), LEATH, major_radius=.019, minor_radius=.006, rotation=(0, R(8 if k % 2 else -8), 0)) if False else prim('torus', (0, 0, -.155 + k * .021), (1, 1, 1.2), LEATH, rot=(R(6 if k % 2 else -6), 0, 0), major_radius=.019, minor_radius=.0055))
    obs.append(lathe([(-.03, 0), (-.03, .024), (-.012, .028), (-.005, .02)], M, n=20, z0=0))
    if S.get('star'):
        st = bmesh.new(); vs = [st.verts.new((math.cos(R(90 + k * 36)) * (.05 if k % 2 == 0 else .022), 0, -.2 + math.sin(R(90 + k * 36)) * (.05 if k % 2 == 0 else .022))) for k in range(10)]
        f = st.faces.new(vs); me = bpy.data.meshes.new('star'); st.to_mesh(me); st.free(); so = link(me, 'star', GOLDP); sd = so.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = .014; smooth(so, .003, 0); obs.append(so)
        obs.append(setting((0, -.012, -.2), .014, gm, M))
    else:
        obs.append(lathe([(-.19, 0), (-.19, .018), (-.175, .028), (-.16, .02), (-.155, 0)], M, n=20))
        if gm: obs.append(setting((0, -.024, -.172), .012, gm, M, claws=3))
    for o in obs:
        if o.parent is None: o.parent = root_
    mid = (L + .02 - .2) / 2; root_.rotation_euler = (0, R(-45), 0); root_.location = (.707 * mid, 0, -.707 * mid)
    return (0, 0), (L + .26) * .74 + .05

# ── 갑옷: 주인공 몸 껍질(mhbody) 위 판금 + 금 테두리 + 리벳 + 가슴 보석 + 어깨 장식
TG = {'caucasian-male-young': 1., 'male-young-averagemuscle-averageweight-maxheight': .3}; HEIGHT = 1.86
exec(open(os.path.join(HERE, 'mhbody.py')).read())
setpose({'upperarm01.L': (0, -.75, 0), 'upperarm01.R': (0, .75, 0), 'lowerarm01.L': (0, 0, 0)})
ARM = {   # pl 판 색, tr 테두리 금속, sp 어깨, gem 가슴 보석, cloth 아래 천
    'leather': dict(pl='#8a5a34', tr='dark', sp='none', kind='leather', cloth='#4a2a18'),
    'chain':   dict(pl='#a9adbb', tr='silv', sp='none', kind='chain', cloth='#3a3a5a'),
    'plate':   dict(pl='#dfe3ea', tr='gold', sp='round', cloth='#5a2020'),
    'ashen':   dict(pl='#3a2a28', tr='dark', sp='spike', gem='#ff6a20', cloth='#2a1a18'),
    'tidep':   dict(pl='#4fa8b8', tr='silv', sp='round', gem='#8ff0ff', cloth='#1a3a48'),
    'obsp':    dict(pl='#2a2228', tr='gold', sp='spike', gem='#ff6a20', cloth='#3a1a10'),
    'rimep':   dict(pl='#c8dcec', tr='silv', sp='shard', gem='#bfe8ff', cloth='#2a4a6a'),
    'stormp':  dict(pl='#b8bcc8', tr='gold', sp='round', gem='#fff2a0', cloth='#2a3a6a'),
    'voidp':   dict(pl='#3a2e50', tr='dark', sp='spike', gem='#c890ff', cloth='#2a1a3a'),
    'starp':   dict(pl='#e4ecf8', tr='silv', sp='layer', gem='#fff6c8', cloth='#2a3a7a'),
    'originp': dict(pl='#8a6a50', tr='gold', sp='layer', gem='#ffc890', cloth='#5a3018'),
    'silentp': dict(pl='#5a6878', tr='dark', sp='layer', gem='#a8c0d8', cloth='#2a3038'),
    'flamep':  dict(pl='#3a2018', tr='gold', sp='spike', gem='#ff6a20', cloth='#6a1a10'),
    'dawnp':   dict(pl='#f0e6d0', tr='gold', sp='wing', gem='#ffe8a8', cloth='#e8e0d0'),
    'sunp':    dict(pl='#e8c060', tr='gold', sp='wing', gem='#ff9a30', cloth='#8a2a10'),
}
SX = abs(bpos('upperarm01.L').x)
# 갑옷 앞자락 문장 모양(단위 크기 다각형)
EMBS = {
    'flame': [(0, 1), (.4, .3), (.6, -.4), (0, -1), (-.6, -.4), (-.4, .3)],
    'flake': [(math.cos(R(k * 30)) * (1 if k % 2 == 0 else .35), math.sin(R(k * 30)) * (1 if k % 2 == 0 else .35)) for k in range(12)],
    'bolt': [(-.3, 1), (.5, 1), (.05, .15), (.5, .15), (-.4, -1), (-.05, -.1), (-.5, -.1)],
    'eye': [(math.cos(R(k * 30)) * 1, math.sin(R(k * 30)) * .45) for k in range(12)],
    'star': [(math.cos(R(90 + k * 36)) * (1 if k % 2 == 0 else .42), math.sin(R(90 + k * 36)) * (1 if k % 2 == 0 else .42)) for k in range(10)],
    'tower': [(-.5, -1), (.5, -1), (.4, .5), (.6, .5), (.6, 1), (.2, 1), (.2, .75), (-.2, .75), (-.2, 1), (-.6, 1), (-.6, .5), (-.4, .5)],
    'circle': [(math.cos(R(k * 20)) * .9, math.sin(R(k * 20)) * .9) for k in range(18)],
    'cross': [(-.2, 1), (.2, 1), (.2, .4), (.7, .4), (.7, 0), (.2, 0), (.2, -1), (-.2, -1), (-.2, 0), (-.7, 0), (-.7, .4), (-.2, .4)],
    'sun': [(math.cos(R(k * 22.5)) * (1 if k % 2 == 0 else .6), math.sin(R(k * 22.5)) * (1 if k % 2 == 0 else .6)) for k in range(16)],
    'wave': [(-1, .2), (-.5, .6), (0, .2), (.5, .6), (1, .2), (1, -.2), (.5, .2), (0, -.2), (-.5, .2), (-1, -.2)],
}
EMB = {'plate': 'cross', 'ashen': 'flame', 'tidep': 'wave', 'obsp': 'flame', 'rimep': 'flake', 'stormp': 'bolt', 'voidp': 'eye', 'starp': 'star', 'originp': 'circle', 'silentp': 'tower', 'flamep': 'flame', 'dawnp': 'cross', 'sunp': 'sun'}
def armor(id_):
    A = ARM[id_]; pc = hexc(A['pl']); M = TRIM[A['tr']]
    PL = mat('pl', mix(pc, .6), pc, .28, .9, 25, .12, coat=.3)
    CL = mat('cl', mix(hexc(A['cloth']), .5), hexc(A['cloth']), .8, 0., 80, .4)
    MAIL = mat('mail', (.18, .18, .2), (.55, .56, .6), .4, 1., 160, 1.2)
    k = A.get('kind', 'plate')
    reg(mkmesh('under', faces('torso', 'hips', 'uarm', cond=lambda v: v.z > HZ - .14), MAIL if k != 'leather' else CL, 'x', off=.008))
    reg(mkmesh('skirt', [f for f in FG['helper-skirt'] if all(V[i].z > KZ + .1 for i in f)], CL, 'x', off=.01))
    if k == 'leather':
        L2 = mat('lt', mix(pc, .5), pc, .65, 0., 30, .5)
        reg(mkmesh('tun', faces('torso', 'hips', 'uarm', cond=lambda v: v.z > HZ - .05), L2, 'x', off=.02))
    elif k == 'chain':
        reg(mkmesh('mail2', faces('torso', 'hips', 'uarm', 'forearm', cond=lambda v: v.z > EZ - .1), MAIL, 'x', off=.018))
    else:
        cu = reg(mkmesh('cuir', faces('torso', cond=lambda v: v.z > WZ - .06), PL, 'x', off=.038)); s = cu.modifiers.new('sd', 'SOLIDIFY'); s.thickness = .012; smooth(cu, 0, 1)
        reg(mkmesh('tas', faces('hips', 'torso', cond=lambda v: HZ - .1 < v.z < WZ - .04), PL, 'x', off=.045))
        pa = reg(mkmesh('paul', faces('torso', 'uarm', cond=lambda v: abs(v.x) > SX - .08 and v.z > SZ - .15), PL, 'x', off=.06)); s = pa.modifiers.new('sd', 'SOLIDIFY'); s.thickness = .012; smooth(pa, 0, 1)
    # 금속 테두리: 목둘레·허리·가운데 줄
    reg(mkmesh('trimw', faces('torso', cond=lambda v: WZ - .06 < v.z < WZ - .02), M, 'x', off=.052))
    reg(mkmesh('trimc', faces('torso', cond=lambda v: abs(v.x) < .018 and v.y < 0 and WZ < v.z < SZ - .02), M, 'x', off=.05))
    reg(mkmesh('trimn', faces('torso', cond=lambda v: v.z > SZ + .02 and abs(v.x) < .12), M, 'x', off=.045))
    # 리벳: 허리띠 위
    for i in range(9):
        x = -.16 + i * .04; prim('uv_sphere', (x, -.17 + abs(x) * .45, WZ - .04), (.008, .008, .008), GOLDP)
    sp = A['sp']
    for s in (1, -1):
        x = s * (SX + .035); z = SZ + .03
        if sp == 'round':
            prim('uv_sphere', (x, -.01, z), (.1, .095, .065), PL); prim('torus', (x, -.01, z - .01), (1.3, 1.25, .7), M, major_radius=.075, minor_radius=.008)
        elif sp == 'spike':
            prim('uv_sphere', (x, -.01, z), (.095, .09, .06), PL)
            for k2 in range(3): prim('cone', (x + s * (k2 - 1) * .045, -.01, z + .06), (.018, .018, .085 - abs(k2 - 1) * .02), M, rot=(0, R(s * (k2 - 1) * 20), 0), vertices=8, sm=False)
        elif sp == 'shard':
            prim('uv_sphere', (x, -.01, z), (.095, .09, .06), PL)
            for k2 in range(4): prim('cone', (x + s * k2 * .025, -.01, z + .05), (.015, .015, .07 + k2 * .02), gem(A['gem'], .5), rot=(0, R(s * (5 + k2 * 18)), 0), vertices=6, sm=False)
        elif sp == 'layer':
            for k2 in range(3): prim('uv_sphere', (x + s * k2 * .02, -.01, z - k2 * .042), (.1 - k2 * .008, .09, .032), PL); prim('torus', (x + s * k2 * .02, -.01, z - k2 * .042 - .012), (1.35, 1.25, .4), M, major_radius=.07 - k2 * .006, minor_radius=.006)
        elif sp == 'wing':
            prim('uv_sphere', (x, -.01, z), (.095, .09, .062), PL); prim('torus', (x, -.01, z - .01), (1.3, 1.25, .7), M, major_radius=.072, minor_radius=.008)
            for k2 in range(5):   # 깃털 판 날개(위·바깥으로 부채꼴)
                L2 = .09 + k2 * .018; bm = bmesh.new()
                vs = [bm.verts.new(v) for v in ((0, 0, 0), (L2 * .45, 0, .016), (L2, 0, 0), (L2 * .45, 0, -.012))]; bm.faces.new(vs)
                me = bpy.data.meshes.new('wf'); bm.to_mesh(me); bm.free(); o = link(me, 'wingf', M); sd = o.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = .006
                o.location = (x + s * .03, -.03 - k2 * .002, z + .03); o.rotation_euler = (0, R(-(15 + k2 * 16)) if s > 0 else R(180 + 15 + k2 * 16), 0)
    cz = (WZ + SZ) / 2 + .01
    yf = min(V[i].y for i in range(len(V)) if abs(V[i].x) < .03 and abs(V[i].z - cz) < .03 and V[i].y < 0) - .045
    em = EMB.get(id_); EM = GOLDP if A['tr'] != 'silv' else SILV
    if em:   # 가슴 문장(돋을새김) + 가운데 보석
        pts = EMBS[em]; bm = bmesh.new(); vs = [bm.verts.new((x * .075, yf - .004, cz + y * .075)) for x, y in pts]; bm.faces.new(vs)
        me = bpy.data.meshes.new('emb'); bm.to_mesh(me); bm.free(); o = link(me, 'emblem', EM); sd = o.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = .008; smooth(o, .002, 0)
    if A.get('gem'): setting((0, yf - .016, cz), .02 if em else .026, gem(A['gem'], .7), M)
    # 앞자락(짧은 천) — 허리띠 아래, 문장 색 테두리
    if k not in ('leather', 'chain'):
        hz = HZ + .02; yh = min(V[i].y for i in range(len(V)) if abs(V[i].x) < .03 and abs(V[i].z - hz) < .03 and V[i].y < 0) - .05
        tb = bmesh.new(); vs = [tb.verts.new(v) for v in ((-.08, yh, hz + .05), (.08, yh, hz + .05), (.07, yh - .005, hz - .12), (0, yh - .01, hz - .16), (-.07, yh - .005, hz - .12))]; tb.faces.new(vs)
        me = bpy.data.meshes.new('tab'); tb.to_mesh(me); tb.free(); o = link(me, 'tabard', CL); sd = o.modifiers.new('sd', 'SOLIDIFY'); sd.thickness = .006
        reg(tube([(-.07, yh - .008, hz - .12), (0, yh - .013, hz - .16), (.07, yh - .008, hz - .12)], .004, EM))
    return (0, (WZ + SZ) / 2 + .02), .95

# ── 반지: 둥근 띠(문양) + 받침 보석 + 옆 작은 보석
RING = {
    'ring1': dict(b='silv', g='#cfd6e6', s='solo'), 'ring2': dict(b='silv', g='#eef2ff', s='trio'), 'ring3': dict(b='dark', g='#ff7a3d', s='solo'),
    'ring4': dict(b='silv', g='#6fd6e8', s='oval'), 'ring5': dict(b='gold', g='#ff9a3a', s='solo'), 'ring6': dict(b='silv', g='#9fd8ff', s='marq'),
    'ring7': dict(b='gold', g='#ffe680', s='sq'), 'ring8': dict(b='dark', g='#c890ff', s='trio'), 'ring9': dict(b='silv', g='#fff0b0', s='halo'),
    'ring10': dict(b='gold', g='#ffc890', s='sig'), 'ring11': dict(b='dark', g='#a8c0d8', s='marq'), 'ring12': dict(b='dark', g='#ffb070', s='halo'),
    'ring13': dict(b='gold', g='#ffe8a8', s='trio'), 'ring14': dict(b='gold', g='#ffd060', s='sun'), 'gale': dict(b='gold', g='#ffb08a', s='oval'),
}
def ring(id_):
    S = RING[id_]; M = TRIM[S['b']]; gm = gem(S['g'])
    piv = bpy.data.objects.new('r', None); sc.collection.objects.link(piv)
    band = prim('torus', (0, 0, 0), (1, 1, 1.35), M, rot=(0, 0, 0), major_radius=.1, minor_radius=.02, major_segments=64, minor_segments=16); band.parent = piv
    T = .1 * 1.35 + .02; top = (0, 0, T + .012); st = S['s']
    if st in ('solo', 'halo', 'sun'): o = setting(top, .045, gm, M, rot=(0, 0, 0)); o.parent = piv
    if st == 'halo':
        for k in range(10): a = 2 * math.pi * k / 10; o = prim('uv_sphere', (math.cos(a) * .058, math.sin(a) * .058, T + .018), (.009, .009, .009), gem('#ffffff', .8)); o.parent = piv
    if st == 'sun':
        for k in range(8): a = 2 * math.pi * k / 8; o = tube([(math.cos(a) * .05, math.sin(a) * .05, T + .012), (math.cos(a) * .08, math.sin(a) * .08, T + .004)], .006, GOLDP); o.parent = piv
    if st == 'trio':
        for x, r in ((-.048, .024), (0, .036), (.048, .024)): o = setting((x, 0, T + .008 - abs(x) * .3), r, gm, M, rot=(0, R(x * 500), 0)); o.parent = piv
    if st in ('oval', 'marq'):
        o = cut_gem(top, .045, gm, n=12); o.scale = (1, .65 if st == 'oval' else .4, 1); o.parent = piv
        o = lathe([(-.02, 0), (-.018, .046), (.01, .05), (.016, .047)], M, n=24, z0=T + .012); o.scale = (1, .68 if st == 'oval' else .45, 1); o.parent = piv
    if st == 'sq':
        o = prim('cube', top, (.04, .04, .018), gm, sm=False); o.rotation_euler = (0, 0, R(45)); b = o.modifiers.new('b', 'BEVEL'); b.width = .01; b.segments = 1; o.parent = piv
        o = prim('cube', (0, 0, T), (.048, .048, .012), M); o.rotation_euler = (0, 0, R(45)); o.parent = piv
    if st == 'sig':   # 인장 반지: 넓은 판 + 문양 + 가운데 보석
        o = lathe([(-.02, 0), (-.02, .05), (.012, .05), (.016, .045), (.016, 0)], M, n=32, z0=T - .005); o.parent = piv
        o = setting((0, 0, T + .015), .02, gm, M, rot=(0, 0, 0)); o.parent = piv
    piv.rotation_euler = (R(38), 0, 0)   # 보석이 위·앞(카메라 쪽)을 보게
    return (0, .03), .42

# ── 목걸이: 고리를 이은 사슬 + 장식 틀 + 보석
NECK = {
    'neck1': dict(c='silv', g='#cfd6e6', p='drop'), 'neck2': dict(c='silv', g='#eef2ff', p='disc'), 'neck3': dict(c='dark', g='#ff7a3d', p='flame'),
    'neck4': dict(c='silv', g='#6fd6e8', p='drop'), 'neck5': dict(c='gold', g='#ff9a3a', p='drop'), 'neck6': dict(c='silv', g='#9fd8ff', p='shard'),
    'neck7': dict(c='gold', g='#ffe680', p='bolt'), 'neck8': dict(c='dark', g='#c890ff', p='eye'), 'neck9': dict(c='silv', g='#fff0b0', p='star'),
    'neck10': dict(c='gold', g='#ffc890', p='disc'), 'neck11': dict(c='dark', g='#a8c0d8', p='drop'), 'neck12': dict(c='dark', g='#ffb070', p='flame'),
    'neck13': dict(c='gold', g='#ffe8a8', p='cross'), 'neck14': dict(c='gold', g='#ffd060', p='sun'), 'wave': dict(c='silv', g='#9fe8f0', p='eye'),
}
def neck(id_):
    S = NECK[id_]; M = TRIM[S['c']]; gm = gem(S['g'])
    N = 26
    for k in range(N + 1):   # 사슬 고리
        t = math.pi * k / N; x = .2 * math.cos(t + math.pi); z = .27 - .27 * abs(math.sin(t)) ** .7
        t2 = math.pi * (k + .5) / N; dx = .2 * math.cos(t2 + math.pi) - x; dz = .27 - .27 * abs(math.sin(t2)) ** .7 - z
        o = prim('torus', (x, 0, z), (1, .55, 1), M, major_radius=.012, minor_radius=.0032, major_segments=12, minor_segments=6)
        o.rotation_euler = (R(90) if k % 2 else 0, math.atan2(dx, dz) if False else 0, -math.atan2(dz, dx)); o.rotation_mode = 'XYZ'
        o.rotation_euler = Euler((R(90) if k % 2 else 0, -math.atan2(dz, dx), 0), 'XZY')
    p = S['p']; z = -.055
    prim('torus', (0, 0, .0), (1, 1, 1), M, rot=(R(90), 0, 0), major_radius=.014, minor_radius=.004)   # 고리
    if p in ('drop', 'eye', 'disc'):
        fr = lathe([(-.012, .0), (-.012, .058), (0, .064), (.012, .058), (.012, 0)], M, n=40, sub=1); fr.rotation_euler = (R(90), 0, 0); fr.location = (0, 0, z)
        fr.scale = (1, 1, 1.35) if p == 'drop' else (1.3, 1, .8) if p == 'eye' else (1, 1, 1)
        g = cut_gem((0, -.014, z), .042, gm, rot=(R(-90), 0, 0), n=12); g.scale = (1, 1.35, 1) if p == 'drop' else (1.3, .8, 1) if p == 'eye' else (1, 1, 1)
        for k in range(12): a = 2 * math.pi * k / 12; prim('uv_sphere', (math.cos(a) * .066 * (1.3 if p == 'eye' else 1), -.012, z + math.sin(a) * .066 * (1.35 if p == 'drop' else .8 if p == 'eye' else 1)), (.006, .006, .006), GOLDP)
    elif p == 'shard':
        g = cut_gem((0, -.01, z - .01), .04, gm, rot=(R(-90), 0, 0), n=6, h=2.4)
        setting((0, -.01, z + .03), .012, gem('#ffffff', .6), M)
    elif p in ('bolt', 'flame', 'star', 'cross'):
        if p == 'bolt': pts = [(-.02, .02), (.035, .02), (.005, -.025), (.04, -.025), (-.035, -.12), (-.005, -.045), (-.04, -.045)]
        elif p == 'flame': pts = [(0, .035), (.02, .0), (.045, -.05), (.03, -.1), (0, -.125), (-.03, -.1), (-.045, -.05), (-.02, 0)]
        elif p == 'star': pts = [(math.cos(R(90 + k * 36)) * (.06 if k % 2 == 0 else .025), -.05 + math.sin(R(90 + k * 36)) * (.06 if k % 2 == 0 else .025)) for k in range(10)]
        else: pts = [(-.012, .02), (.012, .02), (.012, -.01), (.04, -.01), (.04, -.032), (.012, -.032), (.012, -.11), (-.012, -.11), (-.012, -.032), (-.04, -.032), (-.04, -.01), (-.012, -.01)]
        bm = bmesh.new(); vs = [bm.verts.new((x, 0, y)) for x, y in pts]; bm.faces.new(vs); me = bpy.data.meshes.new('pd'); bm.to_mesh(me); bm.free()
        o = link(me, 'pend', M if p == 'cross' else gm if p == 'flame' else GOLDP); s = o.modifiers.new('sd', 'SOLIDIFY'); s.thickness = .016; s.offset = 0; smooth(o, .004, 0)
        if p != 'flame': setting((0, -.012, -.035 if p != 'star' else -.05), .016, gm, M)
    elif p == 'sun':
        d = lathe([(-.01, 0), (-.01, .04), (.01, .04), (.01, 0)], GOLDP, n=32, sub=0); d.rotation_euler = (R(90), 0, 0); d.location = (0, 0, z)
        for k in range(12): a = 2 * math.pi * k / 12; L = .075 if k % 2 == 0 else .058; tube([(math.cos(a) * .04, 0, z + math.sin(a) * .04), (math.cos(a) * L, 0, z + math.sin(a) * L)], .007 if k % 2 == 0 else .005, GOLDP)
        setting((0, -.014, z), .026, gm, M)
    return (0, .09), .56

KIND = {**{k: weapon for k in WEP}, **{k: armor for k in ARM}, **{k: ring for k in RING}, **{k: neck for k in NECK}}
IDS = list(KIND) if len(a) < 3 or a[2] == 'all' else a[2].split(',')
FR = {}
for id_ in IDS:
    CUR[0] = id_; FR[id_] = KIND[id_](id_)
# 조명: 왼쪽 위 주광 + 채움 + 뒤쪽 테두리 빛, 반사용 그러데이션 환경
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
def light(name, rot, e, col, ang=8):
    l = bpy.data.objects.new(name, bpy.data.lights.new(name, 'SUN')); l.data.energy = e; l.data.color = col; l.data.angle = R(ang)
    l.rotation_euler = [R(v) for v in rot]; sc.collection.objects.link(l)
light('key', (50, -25, -40), 4.0, (1, .95, .86)); light('fill', (70, 0, 140), .9, (.75, .82, 1)); light('rim', (-60, 0, 175), 3.2, (1, .96, .9), 4)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; wn = sc.world.node_tree
tc = wn.nodes.new('ShaderNodeTexCoord'); sp = wn.nodes.new('ShaderNodeSeparateXYZ'); ra = wn.nodes.new('ShaderNodeValToRGB')
ra.color_ramp.elements[0].color = (.22, .21, .24, 1); ra.color_ramp.elements[1].color = (1, .97, .92, 1); ra.color_ramp.elements[0].position = .4
wn.links.new(tc.outputs['Generated'], sp.inputs['Vector']); wn.links.new(sp.outputs['Z'], ra.inputs['Fac']); wn.links.new(ra.outputs['Color'], wn.nodes['Background'].inputs['Color'])
wn.nodes['Background'].inputs['Strength'].default_value = 1.2
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.image_settings.file_format = 'PNG'
for id_ in IDS:
    for k, g in GROUP.items():
        for o in g: o.hide_render = k != id_
    for o in sc.objects:
        if o.type in ('MESH', 'CURVE') and not any(o in g for g in GROUP.values()): o.hide_render = True
    (cx, cz), ws = FR[id_]
    cam.data.ortho_scale = ws; cam.rotation_euler = (R(80), 0, 0); cam.location = (cx, -10, cz + 10 * math.tan(R(10)))
    sc.render.filepath = os.path.join(OUT, id_ + '.png'); bpy.ops.render.render(write_still=True)
json.dump({'ids': IDS, 'size': SIZE}, open(os.path.join(OUT, 'meta.json'), 'w'))
