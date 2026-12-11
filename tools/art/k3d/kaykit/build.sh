#!/bin/sh
# KayKit 동작 → 기사 뼈대. 사용: sh tools/art/k3d/kaykit/build.sh [출력 폴더, 기본 public/lab/3d/motion/clips]
set -e
OUT=${1:-public/lab/3d/motion/clips}
for B in General MovementBasic CombatMelee; do
  python3 -I tools/art/k3d/retarget.py tools/art/k3d/kaykit/src/Rig_Medium_$B.glb public/lab/3d/knight_lo.glb "$OUT" tools/art/k3d/kaykit/cfg/$B.json
done
