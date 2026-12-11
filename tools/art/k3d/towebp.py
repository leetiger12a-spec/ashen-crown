# 전달용 GLB 줄이기: 질감 그림만 WebP 로 바꾸고(모양·UV 그대로), 필요하면 면 수를 줄인다. 렌더 쪽 Blender 가 그대로 읽음(2026-12-11 시험: 18.3MB → 8.7MB, 렌더 차이 평균 0.9/255)
# 사용: <블렌더 파이썬> towebp.py -- <입력.glb> <출력.glb> [품질 90] [최대 면 수 0=그대로]
import bpy, sys, os
a = sys.argv[sys.argv.index('--') + 1:]; src, dst = a[0], a[1]; Q = int(a[2]) if len(a) > 2 else 90; F = int(a[3]) if len(a) > 3 else 0
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']; n0 = sum(len(o.data.polygons) for o in ms)
if F and n0 > F:
    for o in ms:
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = F / n0
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dec')
n1 = sum(len(o.data.polygons) for o in ms)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='WEBP', export_image_quality=Q, export_animations=True)
print(f'towebp faces {n0}->{n1} bytes {os.path.getsize(src)}->{os.path.getsize(dst)}')
