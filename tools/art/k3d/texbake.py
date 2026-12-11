# 텍스처 투영 1단계: GLB 질감(UV) 각 칸의 3D 위치·법선을 구워 npz 로 저장 + 원래 질감 저장
# 사용: blender python texbake.py -- <glb> <출력.npz>
import bpy, sys, numpy as np
glb, out = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
obs = [o for o in sc.objects if o.type == 'MESH']; print('meshes', [(o.name, len(o.data.polygons), [m.name for m in o.data.materials]) for o in obs])
ob = obs[0]; bpy.context.view_layer.objects.active = ob; ob.select_set(True)
mat = ob.data.materials[0]; nt = mat.node_tree
tex = [n for n in nt.nodes if n.type == 'TEX_IMAGE']; print('images', [(n.image.name, n.image.size[:]) for n in tex])
base = next(n for n in tex if any(l.to_socket.name == 'Base Color' for l in n.outputs[0].links)).image
W, H = base.size
px = np.empty(W * H * 4, np.float32); base.pixels.foreach_get(px)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.device = 'CPU'
mw = np.array(ob.matrix_world)
res = {'base': px.reshape(H, W, 4), 'mw': mw}
for name, sock in (('pos', 'Position'), ('nrm', 'Normal')):
    img = bpy.data.images.new(name, W, H, float_buffer=True)
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; nt.nodes.active = tn
    geo = nt.nodes.new('ShaderNodeNewGeometry'); em = nt.nodes.new('ShaderNodeEmission'); outn = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    old = [l.from_socket for l in outn.inputs['Surface'].links]
    nt.links.new(geo.outputs[sock], em.inputs['Color']); nt.links.new(em.outputs[0], outn.inputs['Surface'])
    sc.render.bake.margin = 4
    bpy.ops.object.bake(type='EMIT')
    a = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(a); res[name] = a.reshape(H, W, 4)[..., :3]
    nt.links.new(old[0], outn.inputs['Surface']); nt.nodes.remove(em); nt.nodes.remove(geo); nt.nodes.remove(tn)
    print('baked', name)
np.savez_compressed(out, **res); print('ok', W, H)
