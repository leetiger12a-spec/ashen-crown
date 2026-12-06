# 붓질(풍경화) 굽기: Blender 컴포지터의 비등방 쿠와하라 필터를 그림 파일에 적용(투명도 유지)
# 실행: <bpy 파이썬> tools/art/paint.py -- <붓크기> <입력.png> <출력.png> [<입력> <출력> ...]
import bpy, sys
a = sys.argv[sys.argv.index('--') + 1:]; SZ = int(a[0]); pairs = list(zip(a[1::2], a[2::2]))
sc = bpy.context.scene; sc.render.compositor_device = 'CPU'; sc.render.engine = 'CYCLES'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_percentage = 100
ng = bpy.data.node_groups.new('c', 'CompositorNodeTree'); sc.compositing_node_group = ng
ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
ni = ng.nodes.new('CompositorNodeImage'); k = ng.nodes.new('CompositorNodeKuwahara')
k.inputs['Size'].default_value = SZ; k.inputs['Type'].default_value = 'Anisotropic'
k.inputs['Sharpness'].default_value = .7; k.inputs['Eccentricity'].default_value = 1.0; k.inputs['Uniformity'].default_value = 4
k.inputs['High Precision'].default_value = True
sa = ng.nodes.new('CompositorNodeSetAlpha'); sa.inputs['Type'].default_value = 'Replace Alpha'   # 투명도는 원본 그대로
out = ng.nodes.new('NodeGroupOutput')
ng.links.new(ni.outputs['Image'], k.inputs['Image']); ng.links.new(k.outputs['Image'], sa.inputs['Image'])
ng.links.new(ni.outputs['Alpha'], sa.inputs['Alpha']); ng.links.new(sa.outputs['Image'], out.inputs[0])
for i, o in pairs:
    img = bpy.data.images.load(i); img.alpha_mode = 'STRAIGHT'; ni.image = img
    sc.render.resolution_x, sc.render.resolution_y = img.size
    sc.render.filepath = o; bpy.ops.render.render(write_still=True); bpy.data.images.remove(img)
print('painted', len(pairs))
