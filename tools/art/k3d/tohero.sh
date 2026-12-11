#!/bin/bash
# 3D 렌더 프레임 → 주인공 시트 입력 형식(body=색 전부, armor·w0~3=빈칸) → packhero/packext CLEAN=1
set -e; G=$1; D=$2; R=$3; mkdir -p $D; rm -f $D/*.png
convert -size 256x256 xc:none $D/blank.png
echo '{"size":128,"layers":["armor","body","w0","w1","w2","w3"]}' > $D/meta.json
for d in 0 1 2 3 4 5 6 7; do
  for f in 0 1 2 3; do cp $G/idle_d${d}_f$f.png $D/body_idle_d${d}_f$f.png; cp $G/walk_d${d}_f$((f*2)).png $D/body_walk_d${d}_f$f.png; cp $G/atk_d${d}_f$f.png $D/body_atk_d${d}_f$f.png; done
  cp $G/hit_d${d}_f0.png $D/body_hit_d${d}_f0.png; for f in 0 1 2; do cp $G/die_d${d}_f$f.png $D/body_die_d${d}_f$f.png; done
  for ly in armor w0 w1 w2 w3; do for a in idle walk atk; do for f in 0 1 2 3; do cp $D/blank.png $D/${ly}_${a}_d${d}_f$f.png; done; done
    cp $D/blank.png $D/${ly}_hit_d${d}_f0.png; for f in 0 1 2; do cp $D/blank.png $D/${ly}_die_d${d}_f$f.png; done; done
done
cd $R && CLEAN=1 tools/art/packhero.sh $D knight && CLEAN=1 tools/art/packext.sh $D knight
