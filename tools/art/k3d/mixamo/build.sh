#!/bin/sh
# Mixamo 동작(FBX) → 기사 뼈대. 원본 FBX 는 저장소에 넣지 않는다(약관: 우리 동작 자료로 구워서만 씀).
# 사용: sh tools/art/k3d/mixamo/build.sh [원본 폴더들(공백으로 구분), 기본 /mnt/project-files/mixamo/src 와 ss] [출력 폴더, 기본 public/lab/3d/motion/clips] [설정 json, 기본 cfg.json(칼). 활은 cfg_bow.json]
#   원본 폴더의 *.fbx 를 뼈대 GLB 하나로 모은 뒤(동작 이름 = 파일 이름), cfg.json 의 clips 에 적힌 것만 옮긴다.
set -e
SRC=${1:-/mnt/project-files/mixamo/src /mnt/project-files/mixamo/ss}
OUT=${2:-public/lab/3d/motion/clips}
TMP=$(mktemp -d)
FILES=""; for d in $SRC; do FILES="$FILES $d/*.fbx"; done
# shellcheck disable=SC2086
node --experimental-strip-types tools/art/k3d/fbx2glb.ts "$TMP/mx.glb" $FILES
python3 -I tools/art/k3d/retarget.py "$TMP/mx.glb" public/lab/3d/knight_lo.glb "$OUT" "${3:-tools/art/k3d/mixamo/cfg.json}"
# 활(cfg_bow.json)이면 당기기 31칸 + 놓기(첫 칸 빼고 21칸) = 쏘기 52칸. 들기 끝 30/51=.59, 놓는 순간(놓기 6칸째) 36/51=.71
case "${3:-}" in *cfg_bow.json) python3 -I tools/art/k3d/mixamo/join.py "$OUT" mx_bow_atk .59 .71 mx_bow_draw mx_bow_shoot:1 ;; esac
