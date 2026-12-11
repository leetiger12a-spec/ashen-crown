# 생성 GLB 관절 자동 측정: 바닥판 제거 → 키 비율로 높이, 높이별 단면의 정점 분포로 좌우 위치 → JSON + 확인용 격자 그림
# 사용: <bpy> measure.py -- <glb> <out.json> [<확인그림.png>]   (설정 파일의 joints 로 개별 덮어쓰기 가능)
import bpy, bmesh, sys, json, math, statistics as st
a = sys.argv[sys.argv.index('--') + 1:]; glb, out = a[0], a[1]; png = a[2] if len(a) > 2 else None
[bpy.data.objects.remove(x) for x in list(bpy.data.objects)]; sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb); ob = [o for o in sc.objects if o.type == 'MESH'][0]
bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
# 연결 덩어리 중 납작하고 넓은 것(바닥판) 제외
seen, keep = set(), []
for v in bm.verts:
    if v.index in seen: continue
    stck, grp = [v], []; seen.add(v.index)
    while stck:
        x = stck.pop(); grp.append(x)
        for e in x.link_edges:
            y = e.other_vert(x)
            if y.index not in seen: seen.add(y.index); stck.append(y)
    zs = [g.co.z for g in grp]; xs = [g.co.x for g in grp]
    if max(zs) - min(zs) < .01 and max(xs) - min(xs) > .3: continue
    keep += [g.co.copy() for g in grp]
bm.free()
zs = sorted(p.z for p in keep); z0, z1 = zs[int(len(zs) * .001)], zs[-1]; h = z1 - z0
keep = [p for p in keep if p.z > z0 - .002]
cx = st.median(p.x for p in keep if p.z > z0 + .75 * h); cy = st.median(p.y for p in keep if z0 + .5 * h < p.z < z0 + .8 * h)
Z = lambda r: z0 + r * h
def sl(r, w=.012): return [p for p in keep if abs(p.z - Z(r)) < w * h]
def side(pts, s): return [p for p in pts if (p.x - cx) * s > 0]
def outer(pts, s):   # 몸통에서 떨어진 바깥 덩어리(팔): |dx| 정렬 후 가장 큰 틈 뒤, 틈이 없으면 85% 지점
    d = sorted(abs(p.x - cx) for p in side(pts, s))
    if len(d) < 5: return None
    gi = max(range(1, len(d)), key=lambda i: d[i] - d[i - 1])
    v = st.median(d[gi:]) if d[gi] - d[gi - 1] > .012 * h else d[int(len(d) * .85)]
    return cx + s * v
def leg(r, s):   # 다리: 바깥쪽 70% 지점(앞천·치마가 안쪽으로 끌지 않게)
    p = side(sl(r), s)
    if not p: return (cx + s * .06 * h, cy)
    d = sorted(abs(q.x - cx) for q in p); return (cx + s * d[int(len(d) * .7)], st.median(q.y for q in p))
R = {'ankle': .065, 'knee': .29, 'hip': .51, 'spine': .62, 'chest': .73, 'neck': .845, 'head': 1.0, 'sh': .775, 'el': .625, 'wr': .48, 'ha': .44, 'toe': .012}
J = {'hip': (cx, cy, Z(R['hip'])), 'spine': (cx, cy, Z(R['spine'])), 'chest': (cx, cy, Z(R['chest'])), 'neck': (cx, cy, Z(R['neck'])), 'head': (cx, cy, Z(.985))}
for s, n in ((-1, 'R'), (1, 'L')):   # 정면 카메라(-y)에서 본 캐릭터 오른쪽 = 화면 왼쪽(-x)
    kx, ky = leg(R['knee'], s); ax, ay = leg(R['ankle'], s)
    J['hp.' + n] = (cx + (kx - cx) * .75, cy, Z(R['hip'])); J['kn.' + n] = (kx, ky - .01 * h, Z(R['knee'])); J['an.' + n] = (ax, ay, Z(R['ankle']))
    J['to.' + n] = (ax, ay - .1 * h, Z(R['toe']))
    sw = [p for p in sl(R['chest'], .02)]; shx = (st.quantiles([abs(p.x - cx) for p in side(sw, s)], n=10)[6]) if len(side(sw, s)) > 10 else .13 * h
    ex = outer(sl(R['el']), s) or cx + s * .2 * h; wx = outer(sl(R['wr']), s) or ex
    J['sh.' + n] = (cx + s * shx, cy, Z(R['sh'])); J['el.' + n] = (ex, cy, Z(R['el'])); J['wr.' + n] = (wx, cy - .02 * h, Z(R['wr'])); J['ha.' + n] = (wx + s * .01 * h, cy - .03 * h, Z(R['ha']))
for j in ('sh', 'el', 'wr', 'ha'):   # 팔은 좌우 중 몸에 가까운 쪽으로 맞춤(방패·무기가 한쪽을 바깥으로 끌기 때문)
    d = min(abs(J[j + '.R'][0] - cx), abs(J[j + '.L'][0] - cx))
    for s, n in ((-1, 'R'), (1, 'L')): J[j + '.' + n] = (cx + s * d, *J[j + '.' + n][1:])
J = {k: [round(v, 4) for v in p] for k, p in J.items()}
json.dump({'floor': round(z0, 4), 'height': round(h, 4), 'cx': round(cx, 4), 'cy': round(cy, 4), 'joints': J}, open(out, 'w'), indent=1)
print('height', round(h, 3), 'cx', round(cx, 3))
if png:   # 정면·측면 정사영 + 관절 점
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 3; sc.collection.objects.link(l)
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    for k, p in J.items():
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.008 * h / .7, location=p); s_ = bpy.context.object
        m = bpy.data.materials.new('j'); m.use_nodes = True; e = m.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 0, 0, 1)
        m.node_tree.links.new(e.outputs[0], m.node_tree.nodes['Material Output'].inputs[0]); s_.data.materials.append(m); s_.show_in_front = True
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = h * 1.15
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'CYCLES'
    if sc.render.engine == 'CYCLES': sc.cycles.samples = 8
    sc.render.resolution_x = sc.render.resolution_y = 600; sc.render.film_transparent = False
    import os; base = png[:-4]
    for nm, loc, rot in (('F', (cx, cy - 5, z0 + h / 2), (90, 0, 0)), ('S', (cx + 5, cy, z0 + h / 2), (90, 0, 90))):
        cam.location = loc; cam.rotation_euler = [math.radians(v) for v in rot]; sc.render.filepath = f'{base}_{nm}.png'; bpy.ops.render.render(write_still=True)
