#!/bin/bash
# 원작풍 땅 질감 마감: 색 보정 + 큰 얼룩(저주파) + 잔결(고주파). Blender 출력 원본에 한 번만 적용
# 사용: tools/art/classic.sh <밝기%> <채도%> <파랑배율> <얼룩세기> <잔결> <파일...>
# 기준: 사용자가 준 원작 들판 화면(보기 전용, 저장소에 넣지 않음)의 평균색·표준편차에 맞춤 (06-graphics 18장)
set -e; BR=$1; SA=$2; BL=$3; MO=$4; NO=$5; shift 5
for f in "$@"; do
  W=$(identify -format %w "$f"); H=$(identify -format %h "$f")
  convert "$f" -alpha off -modulate $BR,$SA -channel B -evaluate multiply $BL +channel \
    \( -size ${W}x${H} xc:gray50 -seed 3 -attenuate 1 +noise Random -virtual-pixel tile -blur 0x${BLUR:-6} -auto-level -evaluate subtract 50% -evaluate multiply $MO -evaluate add 50% \) -compose Overlay -composite \
    -attenuate $NO +noise Uniform -define webp:lossless=false -quality 90 "$f"
done
