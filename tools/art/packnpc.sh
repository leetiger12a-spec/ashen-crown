#!/bin/bash
# NPC 한 장(남동쪽 대기 첫 장): hero.py <npc> 128 0,1 렌더 → 주인공과 같은 선명 처리 + 1px 윤곽 → src/assets/npc/<이름>.webp (128칸)
# 사용: tools/art/packnpc.sh <렌더폴더> <이름>
set -e; D=$1; N=$2; C=128; O=src/assets/npc; mkdir -p $O; S=$(python3 -c "print(round($C*.84))")
convert $D/body_idle_d1_f0.png -modulate 94,80 -filter Box -resize ${S}x${S} -unsharp 0x.6+1.4+0 -sigmoidal-contrast 2.5x50% -channel A -threshold 45% +channel -filter point -resize ${C}x${C} $D/_n.png
convert $D/_n.png -alpha extract -morphology Dilate Disk:1 -background '#1a140f' -alpha shape -channel A -evaluate multiply .6 +channel $D/_o.png
convert $D/_o.png $D/_n.png -compose Over -composite -define webp:lossless=true $O/$N.webp
echo "$O/$N.webp $(stat -c%s $O/$N.webp)"
