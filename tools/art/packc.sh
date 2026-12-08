#!/bin/bash
# 고전 스프라이트풍 묶기: 2배 렌더 프레임을 상자 필터로 줄이고 윤곽을 날카롭게, 가장자리 투명도는 딱 자름
# 사용: tools/art/packc.sh <프레임폴더> <출력.webp> [칸px=128] [게임 표시 배율=.674]
set -e; D=$1; C=${3:-128}; mkdir -p "$D/_c"
# CLASSIC=1: 고전 도트 질감(화면 크기로 줄여 잔결 노이즈 + 제한 색상 디더링 → 계단식 확대). 기본 켬
CL=${CLASSIC:-1}
# KEEPA=1: 반투명 유지(망령처럼 비치는 몸). 기본은 가장자리 투명도를 딱 자름
# 화풍 보정(stylesim 90% 맞춤, styletune.py 가 찾음): BRI 밝기% SAT 채도% CON 대비 NOI 잔결 NC 색 수
# 값이 없으면 tools/art/grade.json 의 몬스터 이름(출력 파일 이름) 항목, 그것도 없으면 기본값
eval "$(python3 -c "import json,sys;g=json.load(open('$(dirname "$0")/grade.json')).get('${GK:-$(basename "$2" .webp)}',{});print(' '.join(f'G_{k}={v}' for k,v in g.items()))")"
BRI=${BRI:-${G_BRI:-100}}; SAT=${SAT:-${G_SAT:-90}}; CON=${CON:-${G_CON:-3}}; NOI=${NOI:-${G_NOI:-.6}}; NC=${NC:-${G_NC:-32}}; BLR=${BLR:-${G_BLR:-0}}; GAM=${GAM:-${G_GAM:-1}}
AT='-channel A -threshold 45% +channel'; [ "${KEEPA:-0}" = 1 ] && AT=''
for f in "$D"/*.png; do
  if [ "$CL" = 1 ]; then
    S=$(python3 -c "print(round($C*min(1,${4:-.674})))")
    convert "$f" -filter Box -resize ${S}x${S} $AT \( +clone -alpha off -seed 7 -blur 0x$BLR -gamma $GAM -modulate $BRI,$SAT -sigmoidal-contrast ${CON}x50% -attenuate $NOI +noise Uniform -dither FloydSteinberg -colors $NC \) +swap -compose CopyOpacity -composite -filter point -resize ${C}x${C} "$D/_c/$(basename "$f")"
  else convert "$f" -filter Box -resize ${C}x${C} -channel RGB -unsharp 0x.6+1.2+0 +channel $AT "$D/_c/$(basename "$f")"; fi
done
cp "$D/meta.json" "$D/_c/"; "$(dirname "$0")/pack.sh" "$D/_c" "$2" "$C"
