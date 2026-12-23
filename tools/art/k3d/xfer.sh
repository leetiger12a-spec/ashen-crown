#!/usr/bin/env bash
# 3D 변환 결과 주고받기. 전달 브랜치(기본 xfer/glb, 고아 브랜치)는 main 에 절대 합치지 않는다. 절차: CONVERT.md "나눠서 하기"
#   다음 할 것(변환 쪽):  xfer.sh next [개수]           → 오늘 변환할 id (우선순위·재시도 규칙)
#   보내기(변환 쪽):      xfer.sh push <id> <받은.glb> [메모]   (질감 WebP·면 줄이기 → 커밋 → 푸시)
#   실패 기록(변환 쪽):   xfer.sh fail <id> <이유>
#   받기(렌더 쪽):        xfer.sh pull                 → 새 GLB 를 work/<id>/<id>.glb 로 꺼내고 id 를 한 줄씩 출력
#   판정(렌더 쪽):        xfer.sh judge <id> ok|redo [메모]   → status.json (main 에 커밋, 변환 쪽 next 가 읽음)
# 환경: XFER_REMOTE(origin) XFER_BRANCH(xfer/glb) BPY(블렌더 파이썬) SEED CONCEPT FACES Q
set -euo pipefail
cd "$(dirname "$0")"; K=$PWD; CMD=${1:?명령}; shift
R=${XFER_REMOTE:-origin}; B=${XFER_BRANCH:-xfer/glb}; BPY=${BPY:-$HOME/bpyenv/bin/python}; WT=$K/work/.xfer
kind() { python3 -c "import json,sys;L={e['id']:e for e in json.load(open('convert-list.json'))['items']};print(L[sys.argv[1]]['kind'])" "$1"; }
remote_has() { git ls-remote --exit-code "$R" "refs/heads/$B" >/dev/null 2>&1; }
manifest() { if remote_has; then git fetch -q "$R" "$B" && git show FETCH_HEAD:manifest.jsonl 2>/dev/null || true; fi; }
prep() {   # 전달 브랜치를 작업 폴더에 최신으로
  git worktree prune; [ -d "$WT" ] && git worktree remove --force "$WT" 2>/dev/null || rm -rf "$WT"
  if remote_has; then git fetch -q "$R" "$B"; git worktree add -q --detach "$WT" FETCH_HEAD
  else git worktree add -q --detach "$WT"; (cd "$WT" && git checkout -q --orphan xfer-tmp && git rm -rqf . && printf '# 3D 변환 전달 브랜치: main 에 합치지 않음 (tools/art/k3d/CONVERT.md)\n' > README.md && touch manifest.jsonl); fi
}
send() {   # $1 = 커밋 메시지
  cd "$WT"; git add -A; git -c user.name="${GIT_AUTHOR_NAME:-ashen-crown-bot}" -c user.email="${GIT_AUTHOR_EMAIL:-bot@users.noreply.github.com}" commit -qm "$1"
  for i in 1 2 3 4; do git -c push.negotiate=true push -q "$R" "HEAD:refs/heads/$B" && return 0; sleep $((i * 4)); git pull -q --rebase "$R" "$B" || true; done
  echo "푸시 실패: $R $B"; return 1
}
line() { python3 -c "import json,sys,time;d=dict(a.split('=',1) for a in sys.argv[1:]);d['t']=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime());print(json.dumps(d,ensure_ascii=False))" "$@"; }
case $CMD in
  next) N=${1:-10}; mkdir -p work; manifest > work/.manifest.jsonl
    python3 - "$N" <<'P'
import json, sys
L = json.load(open('convert-list.json'))['items']; S = json.load(open('status.json')) if __import__('os').path.exists('status.json') else {}
M = [json.loads(l) for l in open('work/.manifest.jsonl') if l.strip()]
out = []
for e in sorted(L, key=lambda e: e.get('prio', 9)):
    if e.get('base') or e.get('rig') == 'proc' or e.get('done') or e.get('by') == 'code': continue   # 색만 바꾸기·코드 그림·완료·코드 제작(by=code)은 변환 없음
    i = e['id']; tries = [m for m in M if m['id'] == i]; st = S.get(i, {})
    if st.get('state') == 'ok': continue
    oks = [m for m in tries if m['status'] == 'ok']
    if oks and st.get('sha') != oks[-1]['sha']: continue           # 보낸 것 판정 대기
    if len(tries) > e.get('retry', 1): continue                     # 재시도 다 씀 → 사람 판단
    out.append(f"{i} seed={e.get('seed', 42) + len(tries)}")
print('\n'.join(out[:int(sys.argv[1])]))
P
  ;;
  push) ID=$1 SRC=$2 NOTE=${3:-}; KD=$(kind "$ID"); F=${FACES:-$([ "$KD" = hero ] && echo 0 || echo 80000)}
    mkdir -p work/$ID; OUT=work/$ID/$ID.xfer.glb; "$BPY" towebp.py -- "$SRC" "$OUT" "${Q:-90}" "$F" 2>&1 | grep towebp
    SHA=$(sha256sum "$OUT" | cut -c1-16); BY=$(stat -c %s "$OUT"); prep; mkdir -p "$WT/glb"; cp "$OUT" "$WT/glb/$ID.glb"
    line id="$ID" status=ok sha="$SHA" bytes="$BY" seed="${SEED:-}" concept="${CONCEPT:-}" note="$NOTE" >> "$WT/manifest.jsonl"; send "xfer: $ID ok $SHA" && echo "보냄: $ID $BY 바이트 $SHA" ;;
  fail) ID=$1; prep; line id="$ID" status=fail seed="${SEED:-}" note="${2:-}" >> "$WT/manifest.jsonl"; send "xfer: $ID fail" && echo "실패 기록: $ID" ;;
  pull) remote_has || { echo "전달 브랜치 없음: $R $B" >&2; exit 0; }; git fetch -q "$R" "$B"
    git show FETCH_HEAD:manifest.jsonl | python3 -c "
import json,sys; last={}
for l in sys.stdin:
    if l.strip(): m=json.loads(l); last[m['id']]=m
for i,m in last.items(): print(i, m['status'], m.get('sha',''))" | while read -r ID ST SHA; do
      if [ "$ST" != ok ]; then echo "실패: $ID" >&2; continue; fi
      mkdir -p work/$ID; [ "$(cat work/$ID/.sha 2>/dev/null)" = "$SHA" ] && continue
      git show "FETCH_HEAD:glb/$ID.glb" > work/$ID/$ID.glb
      [ "$(sha256sum work/$ID/$ID.glb | cut -c1-16)" = "$SHA" ] || { echo "해시 다름: $ID" >&2; rm work/$ID/$ID.glb; continue; }
      echo "$SHA" > work/$ID/.sha; echo "$ID"
    done ;;
  judge) ID=$1 ST=$2; SHA=$(cat work/$ID/.sha); python3 - "$ID" "$ST" "$SHA" "${3:-}" <<'P'
import json, sys, os, time
p = 'status.json'; S = json.load(open(p)) if os.path.exists(p) else {}
S[sys.argv[1]] = {'state': sys.argv[2], 'sha': sys.argv[3], 'note': sys.argv[4], 'date': time.strftime('%Y-%m-%d')}
json.dump(S, open(p, 'w'), ensure_ascii=False, indent=1, sort_keys=True)
P
    echo "판정: $ID $ST (status.json 을 main 에 커밋해야 변환 쪽이 봄)" ;;
  *) echo "명령: next|push|fail|pull|judge"; exit 2 ;;
esac
