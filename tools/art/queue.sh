#!/bin/bash
# 렌더 작업 줄(쉬지 않고 돌리기): <큐폴더>/todo/*.job 을 이름 순서로 하나씩 실행 → done/ 또는 fail/ 로 옮김
# 작업 파일 = bash 명령 몇 줄(저장소 루트에서 실행). 비어 있으면 20초마다 다시 확인
# 사용: nohup tools/art/queue.sh <큐폴더> &   / 작업 넣기: echo '<명령>' > <큐폴더>/todo/<번호>_<이름>.job
Q=$1; mkdir -p $Q/todo $Q/done $Q/fail $Q/log; cd "$(dirname "$0")/../.."
while true; do
  j=$(ls $Q/todo/*.job 2>/dev/null | head -1)
  if [ -z "$j" ]; then sleep 20; continue; fi
  n=$(basename $j .job); echo "$(date +%H:%M:%S) 시작 $n" >> $Q/queue.log
  if bash $j > $Q/log/$n.log 2>&1; then mv $j $Q/done/; r=완료; else mv $j $Q/fail/; r=실패; fi
  echo "$(date +%H:%M:%S) $r $n" >> $Q/queue.log
done
