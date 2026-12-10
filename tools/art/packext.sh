#!/bin/bash
# 주인공 덧붙임 시트(x겹): 피격 1칸 + 사망 3칸 = 가로 4칸 × 세로 8방향. 기존 12칸 시트는 건드리지 않음(승인된 그림 그대로)
# 사용: tools/art/packext.sh <렌더폴더(hit·die 프레임 포함)> <직업>   → $OUT/<직업>_x<겹>.webp
#   렌더: HANIMS=hit,die <bpy> tools/art/hero.py -- <같은 렌더폴더> <직업> 128 (기존 렌더와 같은 조명·재질 환경변수)
#   보정값은 packhero 와 같음(herograde.json, 환경변수 우선). 마법사는 POST=mage 로 승인된 후처리(지팡이 4색, 몸 채도 115% 후 24색)
set -e; D=$1; CLS=$2; C=${C:-128}; A=$(dirname "$0"); OUT=${OUT:-src/assets/hero}
F=$(mktemp -d); T=$(mktemp -d); cp "$D/meta.json" "$F/"
convert -size ${C}x${C} xc:none "$F/blank.png"
for ly in $(python3 -c "import json;print(' '.join(json.load(open('$D/meta.json'))['layers']))"); do
  for d in 0 1 2 3 4 5 6 7; do   # packhero 의 대기 4칸 자리에 피격·사망 프레임을 넣고 나머지는 빈칸
    ln -s "$D/${ly}_hit_d${d}_f0.png" "$F/${ly}_idle_d${d}_f0.png"
    for f in 0 1 2; do ln -s "$D/${ly}_die_d${d}_f$f.png" "$F/${ly}_idle_d${d}_f$((f + 1)).png"; done
    for f in 0 1 2 3; do ln -s "$F/blank.png" "$F/${ly}_walk_d${d}_f$f.png"; ln -s "$F/blank.png" "$F/${ly}_atk_d${d}_f$f.png"; done
  done
done
OUT=$T "$A/packhero.sh" "$F" "$CLS" $C >/dev/null
for w in "$T"/${CLS}_*.webp; do ly=${w##*_}; ly=${ly%.webp}
  convert "$w" -crop $((C * 4))x$((C * 8))+0+0 +repage "$T/c.png"
  if [ "$POST" = mage ]; then case $ly in
    body) convert "$T/c.png" -modulate 100,115 \( +clone -alpha off +dither -colors 24 \) +swap -compose CopyOpacity -composite "$T/c.png";;
    w0) convert "$T/c.png" \( +clone -alpha off +dither -colors 4 \) +swap -compose CopyOpacity -composite "$T/c.png";;
  esac; fi
  convert "$T/c.png" -define webp:lossless=false -quality 82 "$OUT/${CLS}_x$ly.webp"; echo "${CLS}_x$ly $(stat -c %s "$OUT/${CLS}_x$ly.webp")"
done
rm -rf "$F" "$T"
