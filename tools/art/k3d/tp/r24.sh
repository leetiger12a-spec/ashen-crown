#!/usr/bin/env bash
# 기사 걷기·공격 24칸 재렌더(2배 부드럽게), 대기·피격·사망은 full5 재사용
cd /home/user/ac-clean/tools/art/k3d
LAYERS=1 OS=3.7 DIRS=0,1,2,3,4,5,6,7 SAMP=24 RES=640 TEX=/tmp/claude-0/s/142288134917/scratchpad/tp/newtex.npy LIGHT=2 NW=24 NA=24 ANIMS=walk,atk /tmp/claude-0/s/142288134917/scratchpad/bpyenv/bin/python rig3d.py -- cfg/knight.json /tmp/claude-0/s/142288134917/scratchpad/k3d2/full6 > /tmp/claude-0/s/142288134917/scratchpad/k3d2/full6.log 2>&1
cp -n /tmp/claude-0/s/142288134917/scratchpad/k3d2/full5/*_idle_* /tmp/claude-0/s/142288134917/scratchpad/k3d2/full5/*_hit_* /tmp/claude-0/s/142288134917/scratchpad/k3d2/full5/*_die_* /tmp/claude-0/s/142288134917/scratchpad/k3d2/full6/
