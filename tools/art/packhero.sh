#!/bin/bash
# 주인공 겹별 프레임 → 시트 WebP (가로 12칸: 대기4·걷기4·공격4, 세로 8방향). 겹마다 한 장
# 사용: tools/art/packhero.sh <프레임폴더> <직업> [칸px=128]
set -e; D=$1; CLS=$2; C=${3:-128}
for ly in $(python3 -c "import json;print(' '.join(json.load(open('$D/meta.json'))['layers']))"); do
  L=""; for d in 0 1 2 3 4 5 6 7; do for f in idle_d${d}_f{0..3} walk_d${d}_f{0..3} atk_d${d}_f{0..3}; do L="$L $D/${ly}_$f.png"; done; done
  # 선명하게: 게임 표시 크기(칸×.84)로 상자 축소 + 언샤프 + 명암 대비, 알파 문턱 → 계단식 복원(몬스터 packc 와 같은 방식)
  mkdir -p "$D/_c"; S=$(python3 -c "print(round($C*.84))"); L2=""
  for f in $L; do convert "$f" -filter Box -resize ${S}x${S} -unsharp 0x.6+1.4+0 -sigmoidal-contrast 2.5x50% -channel A -threshold 45% +channel -filter point -resize ${C}x${C} "$D/_c/$(basename "$f")"; L2="$L2 $D/_c/$(basename "$f")"; done; L=$L2
  montage $L -tile 12x8 -geometry ${C}x${C}+0+0 -background none "$D/_s.png"
  cp "$D/_s.png" "$D/_s_$ly.png"
done
# 몸 겹: 채도·밝기 낮춤(원작 게임 화면의 탁한 색) + 몸·갑옷 바깥에 어두운 1px 윤곽(배경과 구분). 갑옷·무기 겹은 게임에서 색을 곱하므로 그대로
convert "$D/_s_body.png" "$D/_s_armor.png" -compose Over -composite -alpha extract -morphology Dilate Disk:1 "$D/_u.png"
convert "$D/_u.png" -background '#1a140f' -alpha shape -channel A -evaluate multiply .6 +channel "$D/_ol.png"
convert "$D/_ol.png" \( "$D/_s_body.png" -modulate 94,80 \) -compose Over -composite "$D/_s_body.png"
convert "$D/_s_armor.png" -modulate 94 "$D/_s_armor.png"
for ly in $(python3 -c "import json;print(' '.join(json.load(open('$D/meta.json'))['layers']))"); do
  convert "$D/_s_$ly.png" -define webp:lossless=false -quality 82 "src/assets/hero/${CLS}_${ly}.webp"
  echo "${CLS}_${ly} $(stat -c %s src/assets/hero/${CLS}_${ly}.webp)"
done
