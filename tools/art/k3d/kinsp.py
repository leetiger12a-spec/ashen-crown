import bpy, bmesh, sys
from mathutils import Vector
glb = sys.argv[sys.argv.index('--') + 1]
[bpy.data.objects.remove(x) for x in list(bpy.data.objects)]; bpy.ops.import_scene.gltf(filepath=glb)
for o in bpy.context.scene.objects: print('OBJ', o.name, o.type, o.parent.name if o.parent else '-', tuple(round(x,3) for x in o.rotation_euler), tuple(round(x,3) for x in o.scale))
o = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
M = o.matrix_world; seen = set(); parts = []
for v in bm.verts:
    if v.index in seen: continue
    st = [v]; seen.add(v.index); ids = []
    while st:
        x = st.pop(); ids.append(x.index)
        for e in x.link_edges:
            y = e.other_vert(x)
            if y.index not in seen: seen.add(y.index); st.append(y)
    ps = [M @ bm.verts[i].co for i in ids]
    lo = Vector([min(p[k] for p in ps) for k in range(3)]); hi = Vector([max(p[k] for p in ps) for k in range(3)])
    parts.append((len(ids), lo, hi))
parts.sort(key=lambda t: -t[0])
print('PARTS', len(parts))
for n, lo, hi in parts[:8]: print(n, tuple(round(x,3) for x in lo), tuple(round(x,3) for x in hi))
# 높이별 단면 폭(x) — 관절 위치 추정용
ps = [M @ v.co for v in bm.verts]; z0 = min(p.z for p in ps); z1 = max(p.z for p in ps)
for k in range(20):
    za = z0 + (z1 - z0) * k / 20; zb = za + (z1 - z0) / 20
    s = [p for p in ps if za <= p.z < zb]
    if s: print('Z', round(za,3), len(s), 'x', round(min(p.x for p in s),3), round(max(p.x for p in s),3), 'y', round(min(p.y for p in s),3), round(max(p.y for p in s),3))
