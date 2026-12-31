#!/usr/bin/env bash
# 지금 커밋의 GitHub 시험이 끝나기를 기다렸다 고른 줄만 봄: tools/seerun.sh <정규식> [기다릴 초]
R=leetiger12a-spec/ashen-crown; SHA=$(git rev-parse HEAD); T=${2:-560}; E=$((SECONDS+T))
while [ $SECONDS -lt $E ]; do L=$(gh api "repos/$R/actions/runs?head_sha=$SHA&per_page=60" --jq '.workflow_runs[]|"\(.id) \(.name) \(.status) \(.conclusion)"'); [ -n "$L" ] && ! grep -qE " (queued|in_progress|pending|waiting) " <<<"$L" && break; sleep 20; done
echo "$L"; for id in $(awk '{print $1}' <<<"$L"); do for J in $(gh api repos/$R/actions/runs/$id/jobs --jq '.jobs[].id'); do gh api repos/$R/actions/jobs/$J/logs 2>/dev/null | sed -E 's/^[^ ]+ //' | grep -E "$1" | cut -c1-1200; done; done
