#!/bin/bash
# 화풍 95% 맞춤: 몬스터마다 stylerefine(촘촘한 칸) → 실제 시트 다시 묶기 → 점수. 순서대로 돌림(grade.json 경쟁 방지)
# 사용: OUT=<시안폴더> tools/art/style95.sh <원작그림폴더(저장소 밖)> <프레임 상위폴더>  ← 아래 목록의 프레임 폴더 이름 기준
# 결과 시트는 OUT(기본 ${TMPDIR:-/tmp}/style95)에만 씀. src/assets 반영은 사용자 확인 후 직접 복사
set -e; L=$1; F=$2; A=$(dirname "$0"); OUT=${OUT:-${TMPDIR:-/tmp}/style95}; mkdir -p "$OUT"; [ -f "$OUT/skel.webp" ] || cp src/assets/skel.webp "$OUT/"   # stylesim 키 기준
while read k id d c s; do
  python3 "$A/stylerefine.py" $k $L/$id.png $F/$d $c $s ${ROUNDS:-4} | tail -1
  [ $k = wraith ] && export KEEPA=1 || unset KEEPA
  GK=$k "$A/packc.sh" $F/$d $OUT/$k.webp $c $s >/dev/null 2>&1
  python3 "$A/stylesim.py" $L/$id.png $OUT/$k.webp $c $s $k | tail -1
done <<LIST
${ONLY:-skel 25 skel_v2 160 .674
dknight 63 dknight_v2 160 .674
gob 245 gob 160 .483
ghoul 28 ghoul 160 .958
golem 162 golem 160 .848
wolf 155 wolf_v5 160 .58
wyrm 250 wyrm_384 384 1.075
imp 295 imp 160 .406
wraith 581 wraith 160 .51}
LIST
