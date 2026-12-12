#!/bin/sh
# 12-12 추가분 Mixamo 묶음을 한 번에 굽는다. 원본은 /mnt/project-files/mixamo 아래(저장소에 넣지 않음)
set -e
M=/mnt/project-files/mixamo; B="sh tools/art/k3d/mixamo/build.sh"; O=public/lab/3d/motion/clips; C=tools/art/k3d/mixamo
for p in extra:extra pk_creature2:mut2 pk_farming:farm pk_bowaim:bowaim pk_bowloco:bowloco pk_female:female pk_gesture:gesture pk_magicloco:magicloco pk_adventure:adventure; do
  $B "$M/${p%%:*}" $O $C/cfg_${p##*:}.json
done
# 하늘로 쏘기 = 몸 젖혀 당기기 + 놓기(첫 칸 빼고). 들기 끝·놓는 순간은 mx_bow_atk 와 같은 비율
python3 -I $C/join.py $O mx_bow_atk_up .59 .71 mx_bow_draw_up mx_bow_shoot_up:1
