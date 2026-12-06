#!/bin/bash
# 주인공 겹별 프레임 → 시트 WebP (가로 12칸: 대기4·걷기4·공격4, 세로 8방향). 겹마다 한 장
# 사용: tools/art/packhero.sh <프레임폴더> <직업> [칸px=128]
set -e; D=$1; CLS=$2; C=${3:-128}
for ly in $(python3 -c "import json;print(' '.join(json.load(open('$D/meta.json'))['layers']))"); do
  L=""; for d in 0 1 2 3 4 5 6 7; do for f in idle_d${d}_f{0..3} walk_d${d}_f{0..3} atk_d${d}_f{0..3}; do L="$L $D/${ly}_$f.png"; done; done
  montage $L -tile 12x8 -geometry ${C}x${C}+0+0 -background none "$D/_s.png"
  convert "$D/_s.png" -define webp:lossless=false -quality 82 "src/assets/hero/${CLS}_${ly}.webp"
  echo "${CLS}_${ly} $(stat -c %s src/assets/hero/${CLS}_${ly}.webp)"
done
