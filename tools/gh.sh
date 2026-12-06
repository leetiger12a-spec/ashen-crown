#!/usr/bin/env bash
# PR·CI 도우미 (이 환경은 GraphQL이 막혀 REST만 사용)
# tools/gh.sh pr "<제목>" <본문파일> [base]   현재 브랜치로 PR 생성 → URL
# tools/gh.sh merge <번호>                    merge (병합 가능해질 때까지 재시도)
# tools/gh.sh ci [브랜치]                      최근 실행 완료까지 대기 → 결과·실패 단계
set -euo pipefail
R=leetiger12a-spec/ashen-crown
case "${1:-}" in
  pr) gh api repos/$R/pulls -f title="$2" -f head="$(git branch --show-current)" -f base="${4:-main}" -F body=@"$3" --jq .html_url ;;
  merge) for i in 1 2 3 4 5 6; do gh api -X PUT repos/$R/pulls/$2/merge -f merge_method=merge --jq .sha 2>/dev/null && exit 0; sleep 5; done; echo "merge 실패: PR #$2" >&2; exit 1 ;;
  ci) B="${2:-$(git branch --show-current)}"; sleep 10
      until [ "$(gh api "repos/$R/actions/runs?branch=$B&per_page=1" --jq '.workflow_runs[0].status')" = completed ]; do sleep 15; done
      ID=$(gh api "repos/$R/actions/runs?branch=$B&per_page=1" --jq '.workflow_runs[0].id')
      gh api repos/$R/actions/runs/$ID --jq '"\(.head_sha[:7]) \(.event) \(.conclusion)"'
      gh api repos/$R/actions/runs/$ID/jobs --jq '.jobs[]|"\(.name): \(.conclusion)" , (.steps[]|select(.conclusion=="failure")|"  실패 단계: \(.name)")' ;;
  *) sed -n 2,5p "$0"; exit 1 ;;
esac
