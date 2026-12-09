# 3D 기사 시험 (실험, 미커밋)
- 컨셉: FLUX.1-Krea (hugging gr2), 640x1152, steps 28
  - v1 seed 1401033603 (짧은 비율) → knight.glb
  - v2 seed 2054150060 (8등신, 망토 없음, 검 옆으로) → ../../../knight_concept_slim.webp, 3D 변환은 ZeroGPU 사용량 초과로 대기
  - v2 프롬프트: "Full body fantasy MMORPG knight 3D character model, tall slender heroic proportions, 8 heads tall, small head, very long legs, narrow waist, standing straight front view, legs slightly apart, arms hanging slightly away from body, no cape, ivory white enameled plate armor with engraved gold filigree trim, dark chainmail, short royal blue tabard ending above knees, slim plated greaves, longsword held in right hand blade pointing straight down beside right leg, small kite shield with blue cross strapped on left forearm, short brown hair, plain light grey background, even soft lighting, game asset render"
- 3D: dynamic_space prithivMLmods/TRELLIS.2-Text-to-3D, tool TRELLIS_2_Text_to_3D_generate_3d {image URL, seed 42, resolution "1024", decimation_target 150000, texture_size 2048}
- 뼈대·렌더: `LEG=1.3 HEAD=.82 SLIM=.88 DIRS=0,1,2,3,4,5,6,7 SAMP=20 RES=512 <bpy> rig.py -- knight.glb <out>` (BIG=1 크게 1장 카메라)
- 새 GLB 는 관절 좌표(rig.py J)를 ortho.py 격자 그림으로 다시 재야 함
- 게임 시트: `tohero.sh <렌더폴더> <작업폴더> <저장소>` (body=색 전부, armor·w 빈칸, CLEAN=1 packhero+packext). 렌더는 RES=256 DIRS=0..7 (약 1분)
