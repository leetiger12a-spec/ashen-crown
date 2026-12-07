#!/bin/bash
# 고전 화풍 마감(배경·소품): 어둡게·채도 낮춤·대비·잔결 노이즈. Blender 출력 원본에 한 번만 적용(두 번 하면 더 어두워짐)
# 사용: tools/art/classic.sh <밝기%> <채도%> <노이즈> <파일...>   예: tools/art/classic.sh 78 70 .7 src/assets/ground/grass.webp
set -e; BR=$1; SA=$2; NO=$3; shift 3
for f in "$@"; do
  convert "$f" \( +clone -alpha off -modulate $BR,$SA -sigmoidal-contrast 2.5x45% -attenuate $NO +noise Uniform \) +swap -compose CopyOpacity -composite -define webp:lossless=false -quality 88 "$f"
done
