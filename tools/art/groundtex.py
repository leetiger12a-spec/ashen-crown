# 땅 질감(위에서 내려다본 사진풍 타일): 미세 요철 + 자갈·풀잎 흩뿌리기, 낮 햇빛. 외부 에셋 없음
# 한 장 = 땅 8x8칸. 실행: <bpy 파이썬> tools/art/groundtex.py -- <출력.png> <sand|grass|dirt> [크기px=1024]
import bpy, math, sys, random
a = sys.argv[sys.argv.index('--') + 1:]; OUT, K = a[0], a[1]; SIZE = int(a[2]) if len(a) > 2 else 512
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; R = math.radians; rnd = random.Random(7)
PAL = {'sand': ((.34, .27, .18), (.48, .39, .27), (.24, .19, .13)), 'dirt': ((.3, .23, .15), (.45, .35, .24), (.2, .15, .1)),
       'grass': ((.12, .22, .06), (.25, .38, .1), (.08, .14, .04)), 'water': ((.04, .12, .26), (.08, .2, .36), (.02, .07, .18))}[K]
def mat(name, c1, c2, c3, scale=14., bump=.6):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .9
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 12; n.inputs['Roughness'].default_value = .65
    v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = scale * 3; v.inputs['Randomness'].default_value = 1
    cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].color = (*c3, 1); e[1].color = (*c2, 1); e.new(.45).color = (*c1, 1)
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = .8; mx.inputs[2].default_value = 0
    nt.links.new(v.outputs['Distance'], mx.inputs[2]); nt.links.new(n.outputs['Fac'], mx.inputs[0])
    nt.links.new(mx.outputs[0], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02
    nt.links.new(mx.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal']); return m
bpy.ops.mesh.primitive_plane_add(size=8); g = bpy.context.object; g.data.materials.append(mat('g', *PAL))
if K == 'water':   # 물: 매끈한 반사 + 바람 물결(가로로 늘인 노이즈 요철)
    m = g.data.materials[0]; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .12; b.inputs['Specular IOR Level'].default_value = .8
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 2.6, 1); mp.inputs['Rotation'].default_value = (0, 0, R(45))
    w = nt.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 9; w.inputs['Detail'].default_value = 10; w.inputs['Roughness'].default_value = .7
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], w.inputs['Vector'])
    bp = [n for n in nt.nodes if n.bl_idname == 'ShaderNodeBump'][0]; bp.inputs['Strength'].default_value = .5; nt.links.new(w.outputs['Fac'], bp.inputs['Height'])
    cr = [n for n in nt.nodes if n.bl_idname == 'ShaderNodeValToRGB'][0]; nt.links.new(w.outputs['Fac'], cr.inputs['Fac'])   # 물결 마루는 밝게, 골은 어둡게
    e = cr.color_ramp.elements; e[0].position = .38; e[1].position = .66; bp.inputs['Strength'].default_value = 1.0; w.inputs['Scale'].default_value = 14
# 흩뿌리기: 한 메시에 모아 빠르게. 3x3 반복 위치에 같은 배치 → 가장자리 이음새 없이 이어지는 타일
def pts(n):
    out = []
    for i in range(n):
        x, y, s = rnd.uniform(-4, 4), rnd.uniform(-4, 4), rnd.random()
        for ox in (-8, 0, 8):
            for oy in (-8, 0, 8):
                if abs(x + ox) < 4.2 and abs(y + oy) < 4.2: out.append((x + ox, y + oy, s))
    return out
def build(name, geo, m):
    V, F = [], []
    for g in geo: b = len(V); v, f = g; V += v; F += [tuple(b + k for k in t) for t in f]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    for pl in me.polygons: pl.use_smooth = True
    return o
def peb(x, y, s, r):
    rr = r * (.5 + s); n = 7; v = [(x, y, rr * .5)]; ang = s * 6
    for k in range(n): a = ang + k / n * 6.283; v.append((x + math.cos(a) * rr * (1 + .2 * math.sin(k * 3 + s * 9)), y + math.sin(a) * rr * .75, rr * .12))
    return v, [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)]
def blade(x, y, s):   # 풀은 한 방향으로 누운 긴 잎(원작 풀밭 결)
    v, f = [], []
    for k in range(4):
        a = rnd.uniform(0, 6.283) if K != 'grass' else rnd.gauss(R(115), .7); h = .06 + s * .1 if K != 'grass' else .12 + s * .16; lean = rnd.uniform(.2, .6) if K != 'grass' else rnd.uniform(.5, .9); bx, by = x + math.cos(a) * .01, y + math.sin(a) * .01
        tx, ty = bx + math.cos(a) * h * lean, by + math.sin(a) * h * lean; px, py = -math.sin(a) * .008, math.cos(a) * .008
        b = len(v); v += [(bx - px, by - py, 0), (bx + px, by + py, 0), (tx, ty, h)]; f.append((b, b + 1, b + 2))
    return v, f
pm = mat('peb', (.45, .4, .34), (.58, .53, .46), (.3, .27, .23), 40, .3)
bl = mat('bl', (.15, .3, .06), (.3, .45, .12), (.08, .16, .04), 30, .1) if K == 'grass' else mat('bl', (.3, .32, .12), (.42, .44, .2), (.18, .2, .08), 30, .1)
NP, NB, PR = {'water': (0, 0, 0), 'grass': (120, 26000, .03), 'sand': (2800, 240, .025), 'dirt': (3600, 160, .035)}[K]
if K == 'grass':   # 잎 밑동은 짙게, 끝은 연한 황록 (높이 그라데이션)
    nt = bl.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value = .26
    cr2 = nt.nodes.new('ShaderNodeValToRGB'); e = cr2.color_ramp.elements; e[0].color = (.025, .05, .012, 1); e[1].position = .85; e[1].color = (.42, .52, .14, 1)
    nt.links.new(tc.outputs['Object'], sx.inputs['Vector']); nt.links.new(sx.outputs['Z'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], cr2.inputs['Fac'])
    nt.links.new(cr2.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
if K != 'water': build('peb', [peb(x, y, s, PR) for x, y, s in pts(NP)], pm); build('bl', [blade(x, y, s) for x, y, s in pts(NB)], bl)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 8; cam.location = (0, 0, 5)
l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); l.data.energy = 3.2; l.data.color = (1, .95, .85); l.data.angle = R(3)
l.rotation_euler = (R(50), 0, R(140)) if K != 'water' else (R(25), 0, R(160)); sc.collection.objects.link(l)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.7, .75, .85, 1); bg.inputs['Strength'].default_value = .35
sc.view_settings.view_transform = 'Standard'; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.filepath = OUT; bpy.ops.render.render(write_still=True); print('done', OUT)
