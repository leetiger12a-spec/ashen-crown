#!/bin/bash
# 질감 비교 숫자: texcmp.sh <그림> <자르기 WxH+X+Y> [이름]
# 평균색 / 얼룩 sd / 잔결(라플라시안 평균, 0~255) / 결 방향(가로 경계 에너지 ÷ 세로 경계 에너지)
set -e; f=$1; c=$2; n=${3:-$c}
convert "$f" -crop $c +repage -alpha off /tmp/_tc.png
m=$(convert /tmp/_tc.png -format "%[fx:int(255*mean.r)],%[fx:int(255*mean.g)],%[fx:int(255*mean.b)] sd %[fx:int(255*standard_deviation)]" info:)
e=$(convert /tmp/_tc.png -colorspace gray -define convolve:scale='!' -morphology Convolve Laplacian:0 -evaluate abs 0 -format "%[fx:255*mean*4]" info: 2>/dev/null || echo 0)
sx=$(convert /tmp/_tc.png -colorspace gray -morphology Convolve Sobel:0 -evaluate abs 0 -format "%[fx:mean]" info:)
sy=$(convert /tmp/_tc.png -colorspace gray -morphology Convolve Sobel:90 -evaluate abs 0 -format "%[fx:mean]" info:)
printf "%-6s %s 잔결 %.1f 방향 %.2f\n" "$n" "$m" "$e" "$(echo "$sx $sy" | awk '{print ($2>0)?$1/$2:0}')"
