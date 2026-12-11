# 3D 기사 렌더 → 겹 → 게임 시트(src/assets/hero/knight_*.webp, knight_x*.webp)
set -e; K=/tmp/claude-0/s/142288134917/scratchpad/k3d2; rm -rf $K/lyf; python3 /home/user/ac-clean/tools/art/k3d/tolayers.py $K/full $K/lyf
cd /home/user/ashen-crown; CLEAN=1 tools/art/packhero.sh $K/lyf knight | tr '\n' ' '; CLEAN=1 tools/art/packext.sh $K/lyf knight | tr '\n' ' '; echo
