# 얼굴 굽기(222)
허깅페이스 TRELLIS.2 로 변환한 머리 → 게임 얼굴(`public/lab/3d/head/<직업>.glb`, 약 170KB).
1. `node simp.mjs <머리.glb> k 9000` → `k.json`·`k.bin`(점 합침)
2. `python -I vis.py k` → `k.vis`: 변환 모델은 껍데기가 두 겹이라 바깥에서 안 보이는 면을 버림
3. `node simp.mjs <머리.glb> k 9000 k.vis` → 면 9000으로 줄임
4. `python -I pts.py k <변환 색 그림.png>` → `pts.npz`
   - 머리카락·수염이 조각나 온 머리(군주)는 여기서 `python -I hair.py k <직업>.json`: 조각 대신 살갗 거리표에서 고르게 띄운 껍질을 새로 입힘. `shells` 의 `hs` 털이 난 정도, `mask` 껍질이 덮는 곳, `h` 두께. 면은 `simp.mjs … 7000` 으로 줄여 260KB 안에 둠
5. `python -I bake.py k <입력 사진.png> <직업>.json b` → 앞면은 사진, 옆·뒤는 사진 살색과 새 머리카락, 눈동자
6. `node out.mjs b <직업>.glb`

마법사는 얼굴이 늘 보이는 몸이라 이 순서 대신 `mage.py` 하나로 몸 GLB 를 다시 씀(230).

설정 `<직업>.json`: `pairs` 변환 모델 앞모습(768칸)과 사진의 짝, `eyes` 눈동자 자리, `hair` 머리카락 색과 자리, `fbox` 앞 사진만 쓰는 얼굴 자리(볼·수염이 겹치는 곳), `lift` 검은 털 밝히기, `persp` 원근으로 작아진 이목구비를 되돌리는 정도.
