#!/bin/bash
# icons_hq.py 렌더(256px) → src/assets/icons/<id>.webp (64px, 부드럽게 축소 + 살짝 선명하게)
# 사용: tools/art/packicons_hq.sh <렌더폴더>
set -e; D=$1; A=src/assets/icons; mkdir -p $A
for f in "$D"/*.png; do
  convert "$f" -filter Lanczos -resize 64x64 -unsharp 0x.6+.7+0 -define webp:lossless=true "$A/$(basename "${f%.png}").webp"
done
ls $A | wc -l
