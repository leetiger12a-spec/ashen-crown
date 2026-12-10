#!/bin/bash
# 주인공 겹별 프레임 → 시트 WebP (가로 12칸: 대기4·걷기4·공격4, 세로 8방향). 겹마다 한 장
# 사용: tools/art/packhero.sh <프레임폴더> <직업> [칸px=128]
set -e; D=$1; CLS=$2; C=${3:-128}
# 화풍 보정(herosim 98% 맞춤, herorefine.py 가 찾음, tools/art/herograde.json): BRI 밝기% SAT 채도% CON 대비 GAM 감마 NOI 잔결 NC 색 수. 환경변수가 우선
eval "$(python3 -c "import json,os;g=json.load(open('$(dirname "$0")/herograde.json')).get('$CLS',{}) if os.path.exists('$(dirname "$0")/herograde.json') else {};print(' '.join(f'G_{k}={v}' for k,v in g.items()))")"
BRI=${BRI:-${G_BRI:-94}}; SAT=${SAT:-${G_SAT:-80}}; CON=${CON:-${G_CON:-2.5}}; GAM=${GAM:-${G_GAM:-1}}; NOI=${NOI:-${G_NOI:-0}}; NC=${NC:-${G_NC:-256}}; BLR=${BLR:-${G_BLR:-0}}; USH=${USH:-${G_USH:-1.4}}; OLA=${OLA:-${G_OLA:-.6}}; FNC=${FNC:-${G_FNC:-0}}; [ -n "$CLEAN" ] && { BRI=100; SAT=100; FNC=0; PCON=0; OLA=.35; }; PCON=${PCON:-${G_PCON:-0}}
PSG=$(python3 -c "c=$PCON;print('' if c==0 else (('-' if c>0 else '+')+'sigmoidal-contrast '+str(abs(c))+'x50%'))")   # PCON 마지막 대비(윤곽 뒤), 음수=낮춤   # FNC 마지막 색 수 줄이기(0=안 함)   # OLA 윤곽 진하기
CSG=$(python3 -c "c=$CON;print(('-' if c>=0 else '+')+'sigmoidal-contrast '+str(abs(c) or .01))")   # CON 음수 = 대비 낮춤
OUT=${OUT:-src/assets/hero}; FAST=${FAST:-}   # FAST=1: 비교에 쓰는 대기 첫 칸(방향 1·2·6·7)만 만듦(보정 시험용)
for ly in $(python3 -c "import json;print(' '.join(json.load(open('$D/meta.json'))['layers']))"); do
  L=""; for d in 0 1 2 3 4 5 6 7; do for f in idle_d${d}_f{0..3} walk_d${d}_f{0..3} atk_d${d}_f{0..3}; do
    if [ -n "$FAST" ] && ! [[ "$f" == idle_d[1267]_f0 ]]; then L="$L null:"; else L="$L $D/${ly}_$f.png"; fi; done; done
  # 선명하게: 게임 표시 크기(칸×.84)로 상자 축소 + 언샤프 + 명암 대비, 알파 문턱 → 계단식 복원(몬스터 packc 와 같은 방식)
  mkdir -p "$D/_c"; S=$(python3 -c "print(round($C*.84))"); L2=""
  for f in $L; do [ "$f" = null: ] && { L2="$L2 null:"; continue; }
    if [ -n "$CLEAN" ]; then convert "$f" -filter Lanczos -resize ${C}x${C} -unsharp 0x.5+.6+0 "$D/_c/$(basename "$f")"; L2="$L2 $D/_c/$(basename "$f")"; continue; fi   # CLEAN=1: 고해상 그대로(색 제한·잔결·계단 없음)
    convert "$f" -filter Box -resize ${S}x${S} -unsharp 0x.6+${USH}+0 \( +clone -alpha off -seed 7 -blur 0x$BLR -gamma $GAM $CSG\x50% -attenuate $NOI +noise Uniform -dither FloydSteinberg -colors $NC \) +swap -compose CopyOpacity -composite -channel A -threshold 45% +channel -filter point -resize ${C}x${C} "$D/_c/$(basename "$f")"; L2="$L2 $D/_c/$(basename "$f")"; done; L=$L2
  montage $L -tile 12x8 -geometry ${C}x${C}+0+0 -background none "$D/_s.png"
  cp "$D/_s.png" "$D/_s_$ly.png"
done
# 몸 겹: 채도·밝기 낮춤(원작 게임 화면의 탁한 색) + 몸·갑옷 바깥에 어두운 1px 윤곽(배경과 구분). 갑옷·무기 겹은 게임에서 색을 곱하므로 그대로
convert "$D/_s_body.png" "$D/_s_armor.png" -compose Over -composite -alpha extract -morphology Dilate Disk:1 "$D/_u.png"
convert "$D/_u.png" -background '#1a140f' -alpha shape -channel A -evaluate multiply $OLA +channel "$D/_ol.png"
convert "$D/_ol.png" \( "$D/_s_body.png" -modulate $BRI,$SAT \) -compose Over -composite $PSG "$D/_s_body.png"
convert "$D/_s_armor.png" -modulate $BRI,$SAT $PSG "$D/_s_armor.png"
for ly in $(python3 -c "import json;print(' '.join(json.load(open('$D/meta.json'))['layers']))"); do
  case $ly in w*) [ -n "$PSG" ] && convert "$D/_s_$ly.png" $PSG "$D/_s_$ly.png";; esac   # 무기 겹도 마지막 대비
  [ "$FNC" != 0 ] && convert "$D/_s_$ly.png" \( +clone -alpha off +dither -colors $FNC \) +swap -compose CopyOpacity -composite "$D/_s_$ly.png"
  convert "$D/_s_$ly.png" -define webp:lossless=false -quality 82 "$OUT/${CLS}_${ly}.webp"
  echo "${CLS}_${ly} $(stat -c %s $OUT/${CLS}_${ly}.webp)"
done
