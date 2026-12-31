#!/usr/bin/env bash
# 270 이 가지의 최근 Cloud test 결과를 기다렸다가 떨어진 줄만 보여 줌
set -euo pipefail
R=leetiger12a-spec/ashen-crown; B=$(git branch --show-current); SHA=$(git rev-parse HEAD); W=${1:-cloud.yml}
for i in $(seq 1 55); do L=$(gh api "repos/$R/actions/workflows/$W/runs?branch=$B&head_sha=$SHA&per_page=1" --jq '.workflow_runs[0]|"\(.id) \(.status) \(.conclusion)"'); case "$L" in *completed*) break ;; esac; sleep 10; done
echo "$L"; ID=${L%% *}; J=$(gh api repos/$R/actions/runs/$ID/jobs --jq '.jobs[0].id'); gh api repos/$R/actions/jobs/$J/logs | sed -E 's/^[^ ]+ //' | grep -E "not ok|^ok|# (pass|fail)|error( TS|:)|Error:|규칙 오류|failureType|npm error" | head -${2:-40}
