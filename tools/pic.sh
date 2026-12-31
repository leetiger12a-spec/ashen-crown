#!/usr/bin/env bash
# 화면 사진을 GitHub 에서 찍고 받음(여기에 브라우저가 없거나 느릴 때). 가지를 먼저 밀어 둘 것
# tools/pic.sh run <set> [mode]     지금 가지에서 Screenshots 를 시작 (set = tools/shots/<이름>.ts)
# tools/pic.sh get [커밋] [번째]     그 커밋의 사진을 /tmp/shots/<커밋> 에 풂 (0 = 가장 새 것). shots 가지가 다른 사진으로 덮였어도 실행 기록에서 찾음
set -euo pipefail
R=leetiger12a-spec/ashen-crown
case "${1:-}" in
  run) B=$(git branch --show-current); H=$(git rev-parse HEAD)
       for i in 1 2 3 4 5 6; do [ "$(gh api repos/$R/branches/$B --jq .commit.sha)" = "$H" ] && break; [ $i = 6 ] && { echo "가지가 아직 $H 가 아님: 먼저 밀 것" >&2; exit 1; }; sleep 4; done   # 밀자마자 시작하면 앞 커밋을 찍음
       gh api -X POST repos/$R/actions/workflows/shots.yml/dispatches -f ref="$B" -f "inputs[set]=$2" ${3:+-f "inputs[mode]=$3"} && echo "시작 $2 ${3:-}" ;;
  get) S=$(git rev-parse "${2:-HEAD}"); N=${3:-0}
       read -r I T < <(gh api "repos/$R/actions/workflows/shots.yml/runs?head_sha=$S" --jq ".workflow_runs[$N]|[.id,.status]|@tsv") || true
       [ "${T:-}" = completed ] || { echo "아직: 실행 ${I:-없음} ${T:-}"; exit 1; }
       J=$(gh api repos/$R/actions/runs/$I/jobs --jq '.jobs[0].id')
       C=$(gh api repos/$R/actions/jobs/$J/logs | grep -oE "[0-9a-f]+ shots -> shots" | tail -1 | cut -d' ' -f1) || true
       [ -n "${C:-}" ] || { echo "사진을 올리지 못한 실행 $I"; exit 1; }
       F=$(gh api repos/$R/commits/$C --jq .sha); D=/tmp/shots/${S:0:7}-$C; [ -d "$D" ] || { git fetch -q origin "$F"; mkdir -p "$D"; git archive "$F" | tar -x -C "$D"; }; echo "$D"; ls "$D" ;;
  *) sed -n 2,4p "$0"; exit 1 ;;
esac
