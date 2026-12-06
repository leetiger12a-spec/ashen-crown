# 마을 건물 렌더링: 집 4종 + 분수. 지도 칸(2:1 마름모)에 맞춘 45° 아이소메트릭 카메라 (외부 에셋 없음)
# 실행: <bpy 파이썬> tools/art/buildings.py -- <출력폴더>
import bpy, math, sys, os, json
from mathutils import Vector, Euler
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = a[0] if a else '/tmp/bld'; os.makedirs(OUT, exist_ok=True)
R = math.radians; PX = 90.51   # 2배 렌더 기준 1칸 = 90.5px (게임 1칸 마름모 너비 64px)

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, c1, c2, rough=.8, kind='noise', scale=6., bump=.4, metal=0., emit=None, mortar=(.2, .18, .15)):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Base Color'].default_value = (*emit, 1); b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 3; return m
    tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
    if kind == 'brick':   # 돌·기와: 벽돌 무늬 + 노이즈 색
        br = nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = scale; br.inputs['Mortar Size'].default_value = .02
        br.inputs['Color1'].default_value = (*c1, 1); br.inputs['Color2'].default_value = (*c2, 1); br.inputs['Mortar'].default_value = (*mortar, 1)
        nt.links.new(tc.outputs['Object'], br.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = .35
        nt.links.new(br.outputs['Color'], mx.inputs['A']); nt.links.new(n.outputs['Color'], mx.inputs['B'])
        nt.links.new(mx.outputs['Result'], b.inputs['Base Color']); nt.links.new(br.outputs['Fac'], bp.inputs['Height'])
    else:
        nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color']); nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def box(loc, size, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot); o = bpy.context.object
    o.scale = [s / 2 for s in size]; o.data.materials.append(m); bpy.ops.object.transform_apply(scale=True); return o

def mesh(verts, faces, m):
    me = bpy.data.meshes.new('m'); me.from_pydata(verts, [], faces); me.update(); me.materials.append(m)
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); return o

def house(v):
    roofs = [((.22, .25, .3), (.36, .4, .46)), ((.42, .15, .08), (.62, .26, .13)), ((.36, .27, .14), (.55, .43, .24)), ((.16, .24, .2), (.28, .38, .3))]
    stone = mat('stone', (.32, .3, .27), (.5, .47, .42), .9, 'brick', 5, .6)
    plaster = mat('plaster', (.78, .66, .48), (.92, .82, .64), .9, 'noise', 8, .2)
    wood = mat('wood', (.14, .09, .05), (.28, .18, .1), .8, 'noise', 20, .3)
    roof = mat('roof', *roofs[v], .85, 'brick', 6, .9, mortar=(.08, .07, .06))
    glow = mat('win', 0, 0, emit=(1, .72, .35))
    w, d, h = 1.7, 1.5 + (v % 2) * .2, 1.0 + (v % 3) * .12
    box((0, 0, .12), (w + .1, d + .1, .24), stone)
    box((0, 0, .24 + h / 2), (w, d, h), plaster)
    for x in (-w / 2, w / 2):   # 모서리 기둥·가로보
        for y in (-d / 2, d / 2): box((x, y, .24 + h / 2), (.08, .08, h), wood)
    for z in (.24 + h * .5, .24 + h): box((0, -d / 2 - .01, z), (w, .05, .07), wood); box((w / 2 + .01, 0, z), (.05, d, .07), wood)
    box((.0, -d / 2 - .02, .24 + .38), (.36, .05, .76), wood)                        # 문
    for x in (-.55, .55): box((x, -d / 2 - .02, .24 + h * .72), (.26, .04, .24), glow); box((x, -d / 2 - .03, .24 + h * .72), (.3, .03, .04), wood)
    for y in (-.4, .35): box((w / 2 + .02, y, .24 + h * .72), (.04, .24, .24), glow)
    # 맞배지붕 (용마루는 x축), 처마 내밀기
    zt, rh, ov = .24 + h, .7 + (v % 2) * .15, .18
    X, Y = w / 2 + ov, d / 2 + ov
    mesh([(-X, -Y, zt - .05), (X, -Y, zt - .05), (X, 0, zt + rh), (-X, 0, zt + rh)], [(0, 1, 2, 3)], roof)
    mesh([(-X, Y, zt - .05), (X, Y, zt - .05), (X, 0, zt + rh), (-X, 0, zt + rh)], [(3, 2, 1, 0)], roof)
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o.data.materials and o.data.materials[0] == roof and not o.modifiers:
            s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .06
    for x in (-w / 2, w / 2):   # 박공벽
        sx = 1 if x > 0 else -1; mesh([(x, -d / 2, zt), (x, d / 2, zt), (x, 0, zt + rh - .05)], [(0, 1, 2) if sx > 0 else (2, 1, 0)], plaster)
    box((-w * .28, d * .2, zt + rh * .7), (.22, .22, rh * 1.2), stone)                 # 굴뚝
    return (340, 400)

def fountain():
    stone = mat('stone', (.42, .4, .36), (.62, .59, .53), .85, 'brick', 7, .5)
    water = mat('water', (.12, .3, .38), (.28, .5, .55), .05, 'noise', 10, .2)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.48, depth=.22, location=(0, 0, .11)); o = bpy.context.object; o.data.materials.append(stone)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.4, depth=.05, location=(0, 0, .2)); o = bpy.context.object; o.data.materials.append(water)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.08, depth=.5, location=(0, 0, .45)); bpy.context.object.data.materials.append(stone)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.2, depth=.06, location=(0, 0, .7)); bpy.context.object.data.materials.append(stone)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.06, location=(0, 0, .78)); bpy.context.object.data.materials.append(stone)
    return (220, 240)

def block(h, pal, broken, crenel, moss, seed):
    """지도 1칸(1x1) 벽 블록. h는 게임 픽셀 높이 → 세계 높이 h/39.2"""
    import random; rnd = random.Random(seed); H = h / 39.2
    st = mat('wst', pal[0], pal[1], .9, 'brick', 4, .8, mortar=pal[2])
    if not broken:
        box((0, 0, H / 2), (1, 1, H), st)
        if crenel:
            for i in range(3):
                for side in range(4):
                    t = -.5 + .17 + i * .33
                    x, y = [(t, -.42), (.42, t), (t, .42), (-.42, t)][side]
                    box((x, y, H + .1), (.2, .2, .2) if side % 2 == 0 else (.2, .2, .2), st)
    else:   # 무너진 윗면: 높이가 다른 작은 기둥들
        n = 4
        for ix in range(n):
            for iy in range(n):
                hh = H * (.55 + rnd.random() * .45) if rnd.random() > .12 else H * .3
                box((-.5 + (ix + .5) / n, -.5 + (iy + .5) / n, hh / 2), (1 / n + .002, 1 / n + .002, hh), st)
        for i in range(3):   # 떨어진 돌
            box(((rnd.random() - .5) * 1.1, (rnd.random() - .5) * 1.1, .06), (.14, .12, .1), st, rot=(0, 0, rnd.random() * 3))
    if moss:
        mm = mat('moss', (.14, .2, .06), (.3, .38, .12), .9, 'noise', 6, .3)
        for i in range(int(6 * moss)):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.12, location=((rnd.random() - .5), (rnd.random() - .5), H * (.4 + rnd.random() * .6)))
            o = bpy.context.object; o.scale = (1.3, 1.3, .35); o.data.materials.append(mm)
    return (140, 2 * (h + 60))

def shoot(name, size, ay=None):
    sc = bpy.context.scene
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(size) / PX
    rot = Euler((R(60), 0, R(-45))); cam.rotation_euler = rot; fwd = rot.to_matrix() @ Vector((0, 0, -1))
    up = rot.to_matrix() @ Vector((0, 1, 0)); w, h = size
    fy = ay if ay is not None else .75
    cam.location = Vector((0, 0, 0)) - fwd * 30 + up * (h / PX * (fy - .5))   # 기준점이 화면 위에서 fy 지점
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 5; sun.data.color = (1, .95, .85); sun.data.angle = R(3)
    sun.rotation_euler = (R(45), 0, R(140)); sc.collection.objects.link(sun)
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.7, .72, .75, 1); bg.inputs['Strength'].default_value = .4
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'Standard'
    bpy.context.view_layer.update(); o = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
    sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
    return {'w': size[0], 'h': size[1], 'ax': round(o.x, 4), 'ay': round(1 - o.y, 4)}

meta = {}; WHAT = a[1].split(',') if len(a) > 1 else ['house', 'fountain', 'wall']
if 'house' in WHAT:
    for v in range(4): reset(); meta[f'house{v}'] = shoot(f'house{v}', house(v))
if 'fountain' in WHAT: reset(); meta['fountain'] = shoot('fountain', fountain())
if 'wall' in WHAT:   # 게임 art.ts block() 과 같은 이름·높이
    TOWN = ((.5, .47, .42), (.68, .64, .58), (.3, .28, .25)); RUIN = ((.34, .33, .31), (.5, .48, .45), (.2, .19, .18)); DUN = ((.2, .18, .25), (.32, .29, .38), (.1, .09, .12))
    def bl(name, h, pal, broken, crenel, moss, seed):
        reset(); sz = block(h, pal, broken, crenel, moss, seed); meta[name] = shoot(name, sz, (h + 24) / (h + 60))
    bl('twall', 34, TOWN, False, True, 0, 99)
    for i in range(6): bl(f'ruin{i}', 28 + i * 9, RUIN, i % 3 == 0, False, 1 if i % 3 == 0 else .4, i)
    for i in range(4): bl(f'dwall{i}', 20 + i * 4, DUN, i % 2 == 0, False, 0, 200 + i)
json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=0)
print('done', OUT)
