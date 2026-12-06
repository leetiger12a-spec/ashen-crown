#!/bin/bash
# 고전 스프라이트풍 묶기: 2배 렌더 프레임을 상자 필터로 줄이고 윤곽을 날카롭게, 가장자리 투명도는 딱 자름
# 사용: tools/art/packc.sh <프레임폴더> <출력.webp> [칸px=128]
set -e; D=$1; C=${3:-128}; mkdir -p "$D/_c"
for f in "$D"/*.png; do convert "$f" -filter Box -resize ${C}x${C} -channel RGB -unsharp 0x.6+1.2+0 +channel -channel A -threshold 45% +channel "$D/_c/$(basename "$f")"; done
cp "$D/meta.json" "$D/_c/"; "$(dirname "$0")/pack.sh" "$D/_c" "$2" "$C"
