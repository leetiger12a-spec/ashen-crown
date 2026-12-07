#!/bin/bash
# 8방향 렌더 프레임 → 시트 WebP (가로 14칸: 대기4·걷기4·공격2·피격1·사망3, 세로 8방향)
# 사용: tools/art/pack.sh <프레임폴더> <출력.webp> [칸px=128]
set -e; D=$1; OUT=$2; C=${3:-128}; L=""
for d in 0 1 2 3 4 5 6 7; do for f in idle_d${d}_f{0..3} walk_d${d}_f{0..3} attack_d${d}_f{0,1} hit_d${d}_f0 die_d${d}_f{0..2}; do L="$L $D/$f.png"; done; done
for f in $L; do [ "$(convert "$f" -alpha extract -format "%[fx:maxima>0]" info:)" = 1 ] || { echo "빈 프레임: $f (화면 밖으로 벗어남)" >&2; exit 1; }; done
montage $L -tile 14x8 -geometry ${C}x${C}+0+0 -background none "$D/_sheet.png"
convert "$D/_sheet.png" -define webp:lossless=false -quality 82 "$OUT"
echo "$OUT $(stat -c %s "$OUT") bytes, ay=$(python3 -c "import json;print(round(json.load(open('$D/meta.json'))['ay'],4))")"
