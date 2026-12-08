#!/bin/bash
# 주인공 시트 최종 점검(한 번에): 전체 시트로 패킹 → herosim 점수 → 가장 높은 FNC 출력 + 미리보기 그림
# 사용: tools/art/herocheck.sh <렌더폴더> <직업> <갑옷색> <무기겹> <무기색> <기준그림...>
#   FNCS="8 10 12" (기본) 각 값으로 전체 시트를 만들어 비교. 결과 시트는 $TMP/hc_<직업>_<FNC>, 반영은 직접 cp
set -e; D=$1; CLS=$2; ARM=$3; WL=$4; WC=$5; shift 5
T=${TMP:-/tmp}; A=$(dirname "$0"); best=0; bf=
for F in ${FNCS:-8 10 12}; do
  O=$T/hc_${CLS}_$F; mkdir -p "$O"; FNC=$F OUT=$O "$A/packhero.sh" "$D" "$CLS" >/dev/null
  s=$(SHEET_DIR=$O python3 "$A/herosim.py" "$CLS" "$ARM" "$WL" "$WC" "$@" | tail -1)
  echo "FNC=$F $s"; p=$(echo "$s" | grep -oE '전체 +[0-9.]+' | grep -oE '[0-9.]+$')
  if python3 -c "import sys;sys.exit(0 if $p > $best else 1)"; then best=$p; bf=$F; fi
done
echo "최고 FNC=$bf ${best}% → $T/hc_${CLS}_$bf"
python3 - "$T/hc_${CLS}_$bf" "$CLS" "$ARM" "$WC" "$T/hc_${CLS}.png" <<'P'
import sys; from PIL import Image
d, c, arm, wc, out = sys.argv[1:]; C = 128
def tint(im, h):
    r, g, b = (int(h[i:i+2], 16) for i in (1, 3, 5)); R, G, B, A = im.split()
    return Image.merge('RGBA', (R.point(lambda v: v*r//255), G.point(lambda v: v*g//255), B.point(lambda v: v*b//255), A))
L = {k: Image.open(f'{d}/{c}_{k}.webp').convert('RGBA') for k in ['body', 'armor', 'w0', 'w1', 'w2', 'w3']}
def cell(w, dr, f=0, a=0):
    bx = ((a*4+f)*C, dr*C, (a*4+f+1)*C, (dr+1)*C); o = L['body'].crop(bx)
    o.alpha_composite(tint(L['armor'].crop(bx), arm)); o.alpha_composite(tint(L[w].crop(bx), wc)); return o
cs = [cell(w, 1) for w in ['w0', 'w1', 'w2', 'w3']] + [cell('w2', 0), cell('w2', 2), cell('w2', 6), cell('w2', 1, 2, 2)]
bg = Image.new('RGBA', (C*4, C*2), (92, 110, 70, 255))
for i, x in enumerate(cs): bg.alpha_composite(x, ((i % 4)*C, (i//4)*C))
bg.resize((C*8, C*4), Image.NEAREST).convert('RGB').save(out); print('미리보기', out)
P
