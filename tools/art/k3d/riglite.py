#!/usr/bin/env python3
"""기사 GLB 에서 뼈대와 동작만 남긴 작은 파일을 만든다(몸·그림은 코드로 만든 모델이 대신함).
사용: python3 tools/art/k3d/riglite.py public/lab/3d/knight_lo.glb public/lab/3d/rig.glb"""
import json, struct, sys
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[20 + n + 8:]
SZ = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}; NC = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}
out, views, accs, seen = bytearray(), [], [], {}
def take(i):
    if i in seen: return seen[i]
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; w = SZ[a['componentType']] * NC[a['type']]; st = v.get('byteStride') or w; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': w * a['count']})
    for k in range(a['count']): out.extend(bin_[o + k * st:o + k * st + w])
    accs.append({k: x for k, x in a.items() if k not in ('bufferView', 'byteOffset')} | {'bufferView': len(views) - 1}); seen[i] = len(accs) - 1; return seen[i]
for a in j['animations']:
    for s in a['samplers']: s['input'], s['output'] = take(s['input']), take(s['output'])
for q in j['nodes']: q.pop('mesh', None); q.pop('skin', None)
while len(out) % 4: out.append(0)
J = {'asset': j['asset'], 'scene': j.get('scene', 0), 'scenes': j['scenes'], 'nodes': j['nodes'], 'animations': j['animations'], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
t = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(out), 0x004E4942) + bytes(out))
print(len(b), '->', 28 + len(t) + len(out))
