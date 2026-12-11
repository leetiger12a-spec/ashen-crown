#!/bin/bash
# 14b 가속 A/B: HASTE=0·1·2 를 같은 빌드로 동시에 실행(포트 분리). 결과: <출력폴더>/h{0,1,2}-<회차>.md
# 사용: npm run build && tools/sim-haste.sh <출력폴더> <회차> [ONLY 사냥터 목록]
set -e; D=${1:-/tmp/simh}; R=${2:-1}; mkdir -p "$D"
for h in 0 1 2; do PORT=$((4190 + h)) HASTE=$h ${3:+ONLY=$3} node tests/sim/sim.ts > "$D/h$h-$R.md" 2> "$D/h$h-$R.err" & done
wait
