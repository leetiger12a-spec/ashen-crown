#!/usr/bin/env bash
# 작업 가지에서 브라우저 시험 전체를 GitHub 에서 나눠 돌림(여기에는 node_modules 가 없음). 저장·전투를 건드린 일은 병합 직전에 한 번, 모양만 바꾼 일은 밤 시험(nightly.yml, 같은 묶음)에 맡김.
# tools/fulltest.sh run [이름 정규식 파일]   묶음을 모두 시작 (정규식과 파일을 주면 그것만)
# tools/fulltest.sh see                      지금 커밋의 실행 결과와 떨어진 시험 이름
set -euo pipefail
R=leetiger12a-spec/ashen-crown; B=$(git branch --show-current); SHA=$(git rev-parse HEAD)
go() { gh api -X POST repos/$R/actions/workflows/e2e-one.yml/dispatches -f ref="$B" -f "inputs[pattern]=$1" -f "inputs[file]=$2" && echo "시작 $2 $1"; }
case "${1:-}" in
  run) if [ -n "${2:-}" ]; then go "$2" "${3:-view3d.test.ts}"; exit; fi
       for p in '^0' '^20' '^2[^0]' '^10' '^11' '^1[2-6]' '^1[7-9]' '^[3-4]' '^5' '^6' '^7' '^8' '^9' '^[가-힣A-Za-z]'; do go "$p" game.test.ts; done
       for p in '^19' '^(1[^9]|[03-9])' '^2[01]' '^2[^0-13]' '^23'; do go "$p" view3d.test.ts; done
       for f in first extras hunt playlog raid room way coop hunt-relay raid-relay room-relay pair; do go '.' $f.test.ts; done ;;
  see) gh api "repos/$R/actions/runs?branch=$B&head_sha=$SHA&per_page=60" --jq '.workflow_runs[]|"\(.id) \(.name) \(.status) \(.conclusion)"' | sort | while read -r id rest; do echo "$id $rest"; case "$rest" in *failure*) J=$(gh api repos/$R/actions/runs/$id/jobs --jq '.jobs[]|select(.conclusion=="failure")|.id' | head -1); gh api repos/$R/actions/jobs/$J/logs 2>/dev/null | grep -E "not ok|# (pass|fail)|error:|npm error" | sed -E 's/^[^ ]+ //' | head -12 | sed 's/^/    /' ;; esac; done ;;
  *) sed -n 2,5p "$0"; exit 1 ;;
esac
