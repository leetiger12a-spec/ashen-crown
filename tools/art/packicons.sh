#!/bin/bash
# icons.py 렌더(128px) → src/assets/icons/<id>.webp (64px)
# 원작 아이콘처럼: 32px 로 상자 축소 + 언샤프 + 알파 문턱 → 계단식 2배(게임 바닥 표시는 .5배 = 32px)
# 사용: tools/art/packicons.sh <렌더폴더>
set -e; D=$1; A=src/assets/icons; mkdir -p $A
for f in "$D"/*.png; do
  convert "$f" -filter Box -resize 32x32 -unsharp 0x.5+1.2+0 -channel A -threshold 40% +channel -filter point -resize 64x64 \
    -define webp:lossless=true "$A/$(basename "${f%.png}").webp"
done
ls $A | wc -l
