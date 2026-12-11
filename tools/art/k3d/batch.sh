#!/usr/bin/env bash
# 3D 일괄 처리(변환 뒤 단계): work/<id>/<id>.glb → 관절 측정 → 설정 → 뼈대·동작 렌더 → 게임 시트
# 컨셉(FLUX)과 3D 변환(TRELLIS.2)은 Hugging Face 계정 한도로 돌기 때문에 Claude 가 MCP 로 부르고, GLB 를 work/<id>/<id>.glb 로 받은 뒤 이 스크립트를 부른다.
# 사용: tools/art/k3d/batch.sh <id> [저장소 경로]     목록: convert-list.json
# 환경: BPY(블렌더 파이썬, 기본 ~/bpyenv/bin/python), FAST=1(시험: 2방향·적은 샘플), SAMP, RES, NOSWAP=1(몬스터 시트를 게임에 안 넣음)
# GLB 는 xfer.sh pull 이 work/<id>/<id>.glb 로 꺼내 둔다(나눠서 하기: CONVERT.md)
set -euo pipefail
cd "$(dirname "$0")"; ID=$1; REPO=${2:-$(git rev-parse --show-toplevel 2>/dev/null || echo ../../..)}
BPY=${BPY:-$HOME/bpyenv/bin/python}; W=work/$ID; GLB=$W/$ID.glb; OUT=$W/render; mkdir -p $W cfg
read KIND RIG H BASE < <(python3 -c "
import json,sys; L={e['id']:e for e in json.load(open('convert-list.json'))['items']}; e=L.get('$ID') or sys.exit('목록에 없음: $ID')
print(e['kind'], e['rig'], e.get('height',1.86), e.get('base','-'))")
[ "$BASE" != "-" ] && GLB=$( [ "$BASE" = knight ] && echo knight.glb || echo work/$BASE/$BASE.glb )
[ -f "$GLB" ] || { echo "GLB 없음: $GLB (먼저 TRELLIS 변환)"; exit 2; }
DIRS=0,1,2,3,4,5,6,7; [ -n "${FAST:-}" ] && DIRS=1,3 && SAMP=${SAMP:-6}
case $RIG in
  quad|wing|float|blob|scorp)   # 사람 모양 아닌 몬스터: 실시간 3D GLB(뼈대 + 동작) 바로 내보냄(RIGMON.md)
    "$BPY" rigmon.py -- fit $RIG "$GLB" $W/${ID}_rt.glb $H 2>&1 | grep -E "^(faces|leg|exported)|rror" || true ;;
  biped)
    [ -f cfg/$ID.measure.json ] || "$BPY" measure.py -- "$GLB" cfg/$ID.measure.json $W/measure.png 2>&1 | grep -iE "error|err " || true
    [ -f cfg/$ID.json ] || python3 -c "
import json,os; json.dump({'glb': os.path.relpath('$GLB','cfg'), 'measure': '$ID.measure.json', 'anims': 'idle,walk,atk,hit,die'}, open('cfg/$ID.json','w'))"
    python3 -c "import json,os;c=json.load(open('cfg/$ID.json'));c['glb']=os.path.abspath('$GLB');json.dump(c,open('cfg/.run-$ID.json','w'))"   # 받은 GLB 로 렌더(설정 파일은 그대로)
    if [ $KIND = hero ]; then
      grep -q weapon cfg/$ID.json || echo "주의: cfg/$ID.json 에 weapon 상자 없음(무기 겹 분리 안 됨). 측정 그림 $W/measure.png 보고 추가"
      LAYERS=1 OS=3.7 DIRS=$DIRS SAMP=${SAMP:-24} RES=${RES:-640} LIGHT=2 NW=24 NA=24 "$BPY" rig3d.py -- cfg/.run-$ID.json $OUT 2>&1 | grep -E "^done|rror" || true
      [ -n "${FAST:-}" ] || python3 pack640.py $OUT $REPO/src/assets/hero $ID
    else
      OS=3.7 DIRS=$DIRS SAMP=${SAMP:-16} RES=${RES:-256} LIGHT=2 NW=12 NA=8 "$BPY" rig3d.py -- cfg/.run-$ID.json $OUT 2>&1 | grep -E "^done|rror" || true
      if [ -n "${FAST:-}" ]; then ls $OUT | wc -l; else
        L=$(python3 packmon.py $OUT $W/$ID.webp ${RES:-256} | tee /dev/stderr | sed -n 's/^lay //p')
        [ -n "${NOSWAP:-}" ] || { python3 swapmon.py $REPO $ID $W/$ID.webp "$L" && cp $W/$ID.webp $REPO/src/assets/$ID.webp; }; fi
    fi ;;
  still)
    N=$(ls $REPO/src/assets/props/$ID[0-9]*.webp $REPO/src/assets/props/$ID.webp 2>/dev/null | wc -l); [ "$N" -gt 0 ] || N=1
    if [ $KIND = npc ]; then W=128 H=128 SAMP=${SAMP:-24} "$BPY" still.py -- "$GLB" $OUT $ID $H 1 >/dev/null 2>&1
    else SAMP=${SAMP:-24} "$BPY" still.py -- "$GLB" $OUT $ID $H $N >/dev/null 2>&1; fi
    ls $OUT ;;
  *) echo "뼈대 틀 '$RIG' 아직 없음: 첫 모델($ID)로 틀을 만들고 시험한 뒤 이 줄을 채운다"; exit 3 ;;
esac
echo "끝: $ID ($KIND/$RIG) → $OUT"
