#!/bin/bash
# 3D 주인공 렌더(LAYERS=1, RES 640, 걷기 12·공격 12) → 게임 시트 320칸: 기본(12열: 대기4·걷기4·공격4) + x(피격·사망) + m(걷기 12) + a(공격 12)
# 사용: pack3d.sh <렌더폴더> <작업폴더> <저장소> <직업>
set -e; G=$1; W=$2; R=$3; CLS=$4; C=${C:-320}; A=$(cd "$(dirname "$0")" && pwd)
rm -rf $W; RAW=1 python3 $A/tolayers.py $G $W/all >/dev/null
mkdir -p $W/b; cp $W/all/meta.json $W/b/
for f in $W/all/*.png; do n=$(basename $f); ly=${n%%_*}; r=${n#*_}; an=${r%%_*}; fi=${n##*_f}; fi=${fi%.png}; rest=${r#*_}; d=${rest%%_*}
  case $an in walk|atk) [ $((fi % 2)) = 0 ] && ln -s $f $W/b/${ly}_${an}_${d}_f$((fi / 2)).png;; *) ln -s $f $W/b/$n;; esac; done
cd $R; CLEAN=1 tools/art/packhero.sh $W/b $CLS $C >/dev/null; C=$C CLEAN=1 tools/art/packext.sh $W/b $CLS >/dev/null
python3 - "$W/all" "$R/src/assets/hero" "$CLS" $C <<'PY'
import sys; from PIL import Image, ImageFilter
D, O, cls, C = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
def strip(an, ly):
    n = 0
    while os.path.exists(f'{D}/{ly}_{an}_d0_f{n}.png'): n += 1
    sh = Image.new('RGBA', (C * n, C * 8))
    for d in range(8):
        for f in range(n): sh.paste(Image.open(f'{D}/{ly}_{an}_d{d}_f{f}.png').convert('RGBA').resize((C, C), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.5, 60, 0)), (f * C, d * C))
    return sh
import os
for ly in ('body', 'armor', 'w0'):
    strip('walk', ly).save(f'{O}/{cls}_m{ly}.webp', 'WEBP', quality=76)
    strip('atk', ly).save(f'{O}/{cls}_a{ly}.webp', 'WEBP', quality=76)
import os
if os.path.exists(f'{D}/body_cast_d0_f0.png'):   # 시전 6칸(c겹: 게임은 x겹이 있을 때만 씀)
    for ly in ('body', 'armor', 'w0'):
        sh = Image.new('RGBA', (C * 6, C * 8))
        for d in range(8):
            for f in range(6): sh.paste(Image.open(f'{D}/{ly}_cast_d{d}_f{f}.png').convert('RGBA').resize((C, C), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.5, 60, 0)), (f * C, d * C))
        sh.save(f'{O}/{cls}_c{ly}.webp', 'WEBP', quality=76)
for ly in ('body', 'armor', 'w0'):   # 기본 시트: 걷기·공격 칸은 m겹이 대신하므로 비우고 재압축, x겹도 재압축
    p = f'{O}/{cls}_{ly}.webp'; im = Image.open(p).convert('RGBA'); im.paste((0, 0, 0, 0), (4 * C, 0, 12 * C, 8 * C)); im.save(p, 'WEBP', quality=80)
    p = f'{O}/{cls}_x{ly}.webp'; Image.open(p).convert('RGBA').save(p, 'WEBP', quality=76)
PY
ls -la $R/src/assets/hero/${CLS}_* | awk '{s+=$5; print $5, $9} END {print "합계", s}'
