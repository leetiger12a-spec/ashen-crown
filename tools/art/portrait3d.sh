#!/bin/bash
# 캐릭터 선택 초상(3D 모델 대기 자세, 밝은 조명) → src/assets/portrait/<직업>.webp 180×200
# 사용: tools/art/portrait3d.sh knight|archer   (Blender 파이썬: /root/bpyenv/bin/python)
set -e; C=$1; T=/tmp/portrait3d; mkdir -p $T; PY=${BPY:-/root/bpyenv/bin/python}
$PY tools/art/k3d/still3d.py -- public/lab/3d/${C}_lo.glb $T/$C.png idle@.3 2>&1 | grep -E "Error|Saved" || true
CROP=""; [ "$C" = knight ] && CROP="-crop 250x400+95+0 +repage"   # 칼끝이 화면 밖까지 나가 몸 쪽만 자름
convert $T/$C.png $CROP -trim +repage -resize 160x180 -unsharp 0x.6+0.8+0 -gravity south -background none -extent 180x200 -define webp:lossless=true src/assets/portrait/$C.webp
echo "src/assets/portrait/$C.webp $(stat -c%s src/assets/portrait/$C.webp)"
