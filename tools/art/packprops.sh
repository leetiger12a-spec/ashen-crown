#!/bin/bash
# props.py·buildings.py 렌더 폴더 → src/assets/props/*.webp + meta.json 병합 (같은 이름은 덮어씀)
# 사용: tools/art/packprops.sh <렌더폴더>
set -e; D=$1; A=src/assets/props
for f in "$D"/*.png; do convert "$f" -define webp:alpha-quality=90 -quality 82 "$A/$(basename "${f%.png}").webp"; done
python3 - "$D/meta.json" "$A/meta.json" <<'PY'
import json,sys; n=json.load(open(sys.argv[1])); m=json.load(open(sys.argv[2])); m.update(n); json.dump(m,open(sys.argv[2],'w'),indent=0)
print(len(n),'개 갱신')
PY
