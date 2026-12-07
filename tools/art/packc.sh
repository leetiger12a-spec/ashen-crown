#!/bin/bash
# 고전 스프라이트풍 묶기: 2배 렌더 프레임을 상자 필터로 줄이고 윤곽을 날카롭게, 가장자리 투명도는 딱 자름
# 사용: tools/art/packc.sh <프레임폴더> <출력.webp> [칸px=128] [게임 표시 배율=.674]
set -e; D=$1; C=${3:-128}; mkdir -p "$D/_c"
# CLASSIC=1: 고전 도트 질감(화면 크기로 줄여 잔결 노이즈 + 제한 색상 디더링 → 계단식 확대). 기본 켬
CL=${CLASSIC:-1}
for f in "$D"/*.png; do
  if [ "$CL" = 1 ]; then
    S=$(python3 -c "print(round($C*min(1,${4:-.674})))")
    convert "$f" -filter Box -resize ${S}x${S} -channel A -threshold 45% +channel \( +clone -alpha off -modulate 100,90 -sigmoidal-contrast 3x50% -attenuate .6 +noise Uniform -dither FloydSteinberg -colors 32 \) +swap -compose CopyOpacity -composite -filter point -resize ${C}x${C} "$D/_c/$(basename "$f")"
  else convert "$f" -filter Box -resize ${C}x${C} -channel RGB -unsharp 0x.6+1.2+0 +channel -channel A -threshold 45% +channel "$D/_c/$(basename "$f")"; fi
done
cp "$D/meta.json" "$D/_c/"; "$(dirname "$0")/pack.sh" "$D/_c" "$2" "$C"
