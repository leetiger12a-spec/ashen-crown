#!/usr/bin/env bash
# 변환 결과 → 실시간 3D 게임(?3d) 자동 연결. 손 안 대고 매일 변환본이 게임에 들어가게(2026-12-11 사용자 "할 수 있는 거 해").
#   1) xfer/glb 전달 브랜치에서 새 GLB 받기(xfer.sh pull, 해시 확인)
#   2) 종류별 처리(convert-list.json 의 rig):
#        biped(직업·사람형 몬스터): measure.py 관절 → rig3d.py EXPORT 로 뼈대·동작 GLB 2벌(lo 1.4만·mid 4.2만 면, 기사와 같은 크기)
#        quad·wing·float·blob·scorp: rigmon.py fit(PR #126 자동 맞춤) → 같은 2벌
#        still(소품·NPC): towebp.py 로 면·질감 줄여 1벌 → assets3d.ts STILL 한 줄
#   3) public/lab/3d/ 에 넣고 src/render3d/models3d.ts 표에 한 줄 → scene3d.ts V3D 올림
#   4) PR=1 이면 브랜치·커밋·푸시·PR (CI 는 .github/workflows/hookup.yml)
# 사용: hookup.sh [id ...]        id 없으면 새로 온 것 전부.  SRC=<glb> 이면 id 하나를 그 파일로(대역 시험)
# 환경: BPY(블렌더 파이썬), PR=1, LO(1.4만) MID(4.2만) 면 수
set -euo pipefail
[ -n "${SRC:-}" ] && SRC=$(realpath "$SRC"); K=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$K/../../.." && pwd); cd "$K"
BPY=${BPY:-$HOME/bpyenv/bin/python}; LO=${LO:-14000}; MID=${MID:-42000}; OUT=$REPO/public/lab/3d
# 이미 넣은 모델(hooked.json: id → 해시)은 다시 받지 않는다(GitHub 시험 컴퓨터는 매번 빈 상태라 work/ 가 없음)
[ -f hooked.json ] && python3 -c "import json,os;[os.makedirs('work/'+i,exist_ok=True) or open('work/'+i+'/.sha','w').write(h+'\n') for i,h in json.load(open('hooked.json')).items()]"
if [ $# -eq 0 ]; then mapfile -t IDS < <(./xfer.sh pull); else ./xfer.sh pull >/dev/null; IDS=("$@"); fi   # id 를 줘도 전달 브랜치에서 먼저 받음(12-11 궁수: 손으로 돌렸는데 GLB 없음)
[ ${#IDS[@]} -gt 0 ] || { echo "새 모델 없음"; exit 0; }
info() { python3 -c "import json,sys;L={e['id']:e for e in json.load(open('convert-list.json'))['items']};e=L.get(sys.argv[1]) or sys.exit('목록에 없음: '+sys.argv[1]);print(e['kind'],e['rig'],e.get('height',1.86))" "$1"; }
faces() { "$BPY" - "$1" <<'P' 2>/dev/null | sed -n 's/^faces //p'
import bpy, sys
[bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
print('faces', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
P
}
added=()
for ID in "${IDS[@]}"; do
  read KIND RIG H < <(info "$ID"); W=work/$ID; mkdir -p "$W" cfg
  GLB=${SRC:-$W/$ID.glb}; [ -f "$GLB" ] || { echo "GLB 없음: $GLB"; continue; }
  echo "== $ID ($KIND/$RIG) $(stat -c %s "$GLB") 바이트"
  # 납작한 모델 막기(12-17 군주: 그림판이 그대로 게임에 들어감). 바닥판(맨 아래 3%)을 뺀 몸의 앞뒤 두께가 키의 8% 아래면 버림
  if [ $RIG = biped ]; then TH=$("$BPY" - "$GLB" <<'P' 2>/dev/null | sed -n 's/^thick //p'
import bpy, sys
[bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
V = [o.matrix_world @ v.co for o in bpy.data.objects if o.type == 'MESH' for v in o.data.vertices]; z0 = min(v.z for v in V); H = max(v.z for v in V) - z0
Y = sorted(v.y for v in V if z0 + .1 * H < v.z < z0 + .9 * H); print('thick', round((Y[int(len(Y) * .98)] - Y[int(len(Y) * .02)]) / H, 3) if Y else 0)
P
); echo "두께/키 $TH"; python3 -c "import sys;sys.exit(float('${TH:-0}' or 0) < .08)" || { echo "실패: $ID (납작함)"; continue; }; fi
  case $RIG in
    biped)
      [ -f cfg/$ID.measure.json ] || "$BPY" measure.py -- "$GLB" cfg/$ID.measure.json $W/measure.png 2>&1 | grep -iE "error" || true
      AN=idle,walk,atk,hit,die; [ "$KIND" = hero ] && AN=$AN,cast   # 활·마법 직업은 시전 동작으로 쏨
      [ -f cfg/$ID.json ] || python3 -c "import json;json.dump({'glb':'$ID.glb','measure':'$ID.measure.json','anims':'$AN'},open('cfg/$ID.json','w'))"
      python3 -c "import json,os;c=json.load(open('cfg/$ID.json'));c['glb']=os.path.abspath('$GLB');json.dump(c,open('cfg/.run-$ID.json','w'))"
      F=$(faces "$GLB"); echo "원본 면 $F"
      for q in lo mid; do T=$([ $q = lo ] && echo $LO || echo $MID); D=$(python3 -c "print(min(1, $T / max(1, $F)))")
        EXPORT=$OUT/${ID}_$q.glb DEC=$D ANIMS=$AN "$BPY" rig3d.py -- cfg/.run-$ID.json $W/render 2>&1 | grep -E "^(faces|exported)|rror" || true; done ;;
    quad|wing|float|blob|scorp)
      for q in lo mid; do T=$([ $q = lo ] && echo $LO || echo $MID)
        FACES=$T "$BPY" rigmon.py -- fit $RIG "$GLB" $OUT/${ID}_$q.glb $H 2>&1 | grep -E "^(faces|exported)|rror" || true; done ;;
    still)
      "$BPY" towebp.py -- "$GLB" $OUT/$ID.glb 80 ${STILLF:-6000} 2>&1 | grep towebp || true ;;
    *) echo "처리 틀 없음: $ID ($RIG)"; continue ;;
  esac
  [ -f $OUT/${ID}_lo.glb ] && "$BPY" texslim.py $OUT/${ID}_lo.glb   # 겉면 그림 용량 줄임(12-23)
  if [ $RIG = still ]; then [ -f $OUT/$ID.glb ] || { echo "실패: $ID"; continue; }
    python3 - "$REPO/src/render3d/assets3d.ts" "$ID" "$H" <<'P'
import re, sys
p, i, h = sys.argv[1:]; s = open(p).read()
if f"\n  {i}: {{" not in s and f"  '{i}': {{" not in s:
    s = s.replace("// hookup: 여기 위에 추가", f"{i}: {{ url: 'lab/3d/{i}.glb', h: {h} }},\n  // hookup: 여기 위에 추가", 1); open(p, 'w').write(s)
P
  else [ -f $OUT/${ID}_lo.glb ] && [ -f $OUT/${ID}_mid.glb ] || { echo "실패: $ID"; continue; }
    python3 - "$REPO/src/render3d/models3d.ts" "$ID" "$H" <<'P'
import sys
p, i, h = sys.argv[1:]; s = open(p).read()
if f"\n  {i}: {{" not in s:
    s = s.replace("// hookup: 여기 위에 추가", f"{i}: {{ h: {h} }},\n  // hookup: 여기 위에 추가", 1); open(p, 'w').write(s)
P
  fi
  [ -z "${SRC:-}" ] && [ -f work/$ID/.sha ] && python3 -c "import json,os,sys;p='hooked.json';d=json.load(open(p)) if os.path.exists(p) else {};d[sys.argv[1]]=open(sys.argv[2]).read().strip();json.dump(d,open(p,'w'),indent=1,sort_keys=True)" "$ID" work/$ID/.sha
  added+=("$ID"); ls -la $OUT/${ID}*.glb | awk '{print "  ", $5, $9}'
done
[ ${#added[@]} -gt 0 ] || { echo "넣은 모델 없음"; exit 1; }
cd "$REPO"; sed -i -E 's/^const V3D = ([0-9]+);/echo "const V3D = $((\1 + 1));"/e' src/render3d/scene3d.ts; grep -m1 "^const V3D" src/render3d/scene3d.ts
echo "넣음: ${added[*]}"
[ -n "${PR:-}" ] || exit 0
npm run -s test:unit 2>&1 | grep -E "^not ok|^# (pass|fail)"; npm run -s build >/dev/null
B=art/hookup-$(date +%m%d-%H%M); git checkout -q -b "$B"; for f in public/lab/3d src/render3d/models3d.ts src/render3d/assets3d.ts src/render3d/scene3d.ts tools/art/k3d/hooked.json tools/art/k3d/cfg/*.json; do [ -e "$f" ] && git add "$f"; done
git -c user.name="${GIT_AUTHOR_NAME:-ashen-crown-bot}" -c user.email="${GIT_AUTHOR_EMAIL:-bot@users.noreply.github.com}" commit -qm "3D 모델 자동 연결: ${added[*]}"
for i in 1 2 3 4; do git -c push.negotiate=true push -q -u origin "$B" && break; sleep $((i * 3)); done
printf 'Before: 변환한 %s 가 전달 브랜치에만 있었다.\n\nAfter: ?3d 에서 %s 모델이 대역 대신 나온다(hookup.sh 자동 연결).\n\n휴대폰 확인 뒤 `xfer.sh judge <id> ok|redo`.\n' "${added[*]}" "${added[*]}" > /tmp/hookup-pr.md
[ -n "${GITHUB_OUTPUT:-}" ] && echo "branch=$B" >> "$GITHUB_OUTPUT"
tools/gh.sh pr "3D 모델 자동 연결: ${added[*]}" /tmp/hookup-pr.md || echo "PR 못 만듦(브랜치 $B 는 올라감)"
