#!/bin/bash
# 직업 선택 초상: hero.py <직업> 256 1 렌더(남동쪽 대기 첫 장) → 몸 + 갑옷(시작 장비 색 곱하기) + 무기 → 180×200 WebP
# 사용: tools/art/packportrait.sh <렌더폴더> <직업>
set -e; D=$1; C=$2; O=src/assets/portrait; mkdir -p $O
case $C in knight|lord) A='#a7764a'; W='#cfdbe6'; WL=w0;; archer) A='#6a7a3a'; W='#8a6438'; WL=w0;; *) A='#4a3a9a'; W='#7fd0ff'; WL=w0;; esac
F=idle_d1_f0; T=$D/_p; mkdir -p $T
convert $D/armor_$F.png \( +clone -fill "$A" -colorize 100 \) -compose Multiply -composite \( $D/armor_$F.png -alpha extract \) -compose CopyOpacity -composite $T/a.png
convert $D/${WL}_$F.png \( +clone -fill "$W" -colorize 100 \) -compose Multiply -composite \( $D/${WL}_$F.png -alpha extract \) -compose CopyOpacity -composite $T/w.png
convert $D/body_$F.png -modulate 94,80 $T/b.png
convert $T/b.png $T/a.png -compose Over -composite $T/w.png -compose Over -composite -trim +repage \
  -filter Box -resize 160x180 -unsharp 0x.6+1.2+0 -channel A -threshold 45% +channel \
  -gravity south -background none -extent 180x200 -define webp:lossless=true $O/$C.webp
echo "$O/$C.webp $(stat -c%s $O/$C.webp)"
