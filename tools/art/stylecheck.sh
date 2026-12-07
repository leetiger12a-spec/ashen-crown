#!/bin/bash
# 화풍 기준값 확인: 들판 물가를 촬영해 영역별 평균색이 확정값(06-graphics.md 19장)에서 ±TOL 안인지 본다
# 사용: npm run build && npm run style:check   (ImageMagick 필요)
set -e; cd "$(dirname "$0")/../.."; TOL=${TOL:-10}; O=${TMPDIR:-/tmp}/stylecheck.png
NOUI=1 node tools/shot.ts "$O" water 0 1.15 60 3 skel >/dev/null 2>&1
fail=0
chk() {   # 이름 자르기 기준R,G,B
  m=$(convert "$O" -crop $2 +repage -format "%[fx:int(255*mean.r)] %[fx:int(255*mean.g)] %[fx:int(255*mean.b)]" info:)
  read r g b <<< "$m"; IFS=, read R G Bb <<< "$3"
  d=$(( ${r#-}-R )); d=${d#-}; e=$(( g-G )); e=${e#-}; f=$(( b-Bb )); f=${f#-}
  if [ $d -le $TOL ] && [ $e -le $TOL ] && [ $f -le $TOL ]; then s=통과; else s=벗어남; fail=1; fi
  printf "%-4s %3d,%3d,%3d (기준 %s) %s\n" "$1" $r $g $b "$3" $s
}
chk 풀 100x60+20+40 78,82,36
chk 모래 40x20+640+160 135,127,109
chk 물 220x150+470+330 60,89,108
exit $fail
