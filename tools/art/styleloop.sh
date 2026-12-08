#!/bin/bash
# 화풍 90% 맞춤 한 바퀴: 보정값 찾기(styletune) → grade.json 기록 → 묶기(packc) → 점수(stylesim)
# 사용: tools/art/styleloop.sh <몬스터> <원작그림.png> <프레임폴더> <칸> <표시배율>   (원작 그림은 보기 전용, 저장소 밖)
set -e; K=$1; O=$2; D=$3; C=$4; SC=$5; A=$(dirname "$0")
R=$(python3 "$A/styletune.py" "$O" "$D" "$C" "$SC" 2>/dev/null | tail -1)
python3 -c "import json,sys;p='$A/grade.json';g=json.load(open(p));g['$K']={a.split('=')[0]:float(a.split('=')[1]) for a in '''$R'''.split() if '=' in a};json.dump(g,open(p,'w'),ensure_ascii=False,indent=1)"
[ "$K" = wraith ] && export KEEPA=1
"$A/packc.sh" "$D" "src/assets/$K.webp" "$C" "$SC" >/dev/null 2>&1
python3 "$A/stylesim.py" "$O" "src/assets/$K.webp" "$C" "$SC" "$K"
