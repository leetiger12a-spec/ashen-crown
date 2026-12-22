# 게임용 _lo.glb 의 겉면 그림이 크면(400KB 넘으면) webp 화질 88 로 다시 저장. 모양·뼈대·동작은 그대로
# 재 본 값(12-23): 실제 보이는 크기에서 PSNR 45dB 안팎(눈으로 구분 안 됨), 용량은 절반 이하. 사용: python3 texslim.py <glb> ...
import sys, struct, json, io
from PIL import Image
for f in sys.argv[1:]:
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n; new = {}
    if any(m.get('alphaMode', 'OPAQUE') != 'OPAQUE' for m in j.get('materials', [])): print('투명 재질이라 그대로', f); continue   # 불투명이면 투명도는 안 쓰이므로 버림
    for i in j.get('images', []):
        v = j['bufferViews'][i['bufferView']]; d = b[o + v.get('byteOffset', 0):][:v['byteLength']]
        if len(d) < 400 * 1024 or i.get('mimeType') != 'image/webp': continue
        s = io.BytesIO(); im = Image.open(io.BytesIO(d)).convert('RGB'); im.save(s, 'WEBP', quality=88, method=6)
        if len(s.getvalue()) < len(d) * .8: new[i['bufferView']] = s.getvalue()
    if not new: print('그대로', f); continue
    out = bytearray()
    for k, v in enumerate(j['bufferViews']):
        d = new.get(k) or b[o + v.get('byteOffset', 0):][:v['byteLength']]; out += b'\0' * (-len(out) % 8); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
    out += b'\0' * (-len(out) % 4); j['buffers'][0]['byteLength'] = len(out); h = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); h += b' ' * (-len(h) % 4)
    open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(out)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(out), b'BIN\0') + out); print('줄임', f, len(b) // 1024, '→', (28 + len(h) + len(out)) // 1024, 'KB')
