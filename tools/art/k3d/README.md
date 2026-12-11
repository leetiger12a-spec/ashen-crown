# 3D 기사 시험 (실험, 미커밋)
- 컨셉: FLUX.1-Krea (hugging gr2), 640x1152, steps 28
  - v1 seed 1401033603 (짧은 비율) → knight.glb
  - v2 seed 2054150060 (8등신, 망토 없음, 검 옆으로) → ../../../knight_concept_slim.webp, 3D 변환은 ZeroGPU 사용량 초과로 대기
  - v2 프롬프트: "Full body fantasy MMORPG knight 3D character model, tall slender heroic proportions, 8 heads tall, small head, very long legs, narrow waist, standing straight front view, legs slightly apart, arms hanging slightly away from body, no cape, ivory white enameled plate armor with engraved gold filigree trim, dark chainmail, short royal blue tabard ending above knees, slim plated greaves, longsword held in right hand blade pointing straight down beside right leg, small kite shield with blue cross strapped on left forearm, short brown hair, plain light grey background, even soft lighting, game asset render"
- 3D: dynamic_space prithivMLmods/TRELLIS.2-Text-to-3D, tool TRELLIS_2_Text_to_3D_generate_3d {image URL, seed 42, resolution "1024", decimation_target 150000, texture_size 2048}
- 뼈대·렌더: `LEG=1.3 HEAD=.82 SLIM=.88 DIRS=0,1,2,3,4,5,6,7 SAMP=20 RES=512 <bpy> rig.py -- knight.glb <out>` (BIG=1 크게 1장 카메라)
- 새 GLB 는 관절 좌표(rig.py J)를 ortho.py 격자 그림으로 다시 재야 함
- 게임 시트: `tohero.sh <렌더폴더> <작업폴더> <저장소>` (body=색 전부, armor·w 빈칸, CLEAN=1 packhero+packext). 렌더는 RES=256 DIRS=0..7 (약 1분)

## 일반화 (2026-12-10): 새 캐릭터 = 설정 파일 1개
1. 컨셉(FLUX) → TRELLIS.2 → `<이름>.glb`
2. 관절 자동 측정: `<bpy> measure.py -- <이름>.glb cfg/<이름>.measure.json /tmp/m.png` → 정면·측면 확인 그림(빨간 점)
   - 키 비율로 높이, 단면 정점 분포로 좌우. 오차: 기사 v1 평균 0.013(키 0.69), v2 0.028(큰 어깨갑옷·다리 옆 칼)
3. `cfg/<이름>.json`: glb, measure, LEG/HEAD/SLIM(비율), joints(틀린 관절만 덮어쓰기, GLB 원좌표), weapon{bone, boxes}(무기 겹으로 분리), shield{bone, boxes}, torso_hw
4. 렌더: `LAYERS=1 OS=3.7 DIRS=0,1,2,3,4,5,6,7 SAMP=24 RES=512 <bpy> rig3d.py -- cfg/<이름>.json <렌더폴더>` (약 35분)
5. 묶기: `pack3d.sh <렌더폴더> <작업폴더> <저장소> <직업>` → 기본 시트의 걷기·공격 칸 비우기·재압축(기사 PR #93 방식)
- 사람형 몬스터도 같은 도구. 네발·날개 몬스터용 뼈대 틀은 첫 모델이 생기면 그 모델로 시험하며 추가(시험 없는 코드 안 만듦)

## 컨셉 프롬프트 (FLUX.1-Krea, 640x1152, steps 28, 공통 꼬리: "plain light grey background, even soft lighting, game asset render")
- 요정 궁수 (seed 3170042, archer_concept.webp): "Full body fantasy MMORPG elf archer 3D character model, tall slender heroic proportions, 8 heads tall, small head, very long legs, standing straight front view, legs slightly apart, arms hanging slightly away from body, no cape, fitted forest green and cream leather armor with engraved gold trim, brown leather bracers and knee boots, long blonde hair in a ponytail, pointed elf ears, elegant wooden longbow held in left hand pointing straight down beside left leg, quiver on back, …"
- 마법사 (미생성): "Full body fantasy MMORPG wizard 3D character model, tall slender heroic proportions, 8 heads tall, small head, standing straight front view, legs slightly apart, arms hanging slightly away from body, no cape, long ivory robe with deep violet layered panels and gold embroidered trim, high collar, leather belt with small pouches, hood down, silver hair, wooden staff with glowing blue crystal held upright in right hand beside body, …"
- 군주 (미생성): "Full body fantasy MMORPG lord commander 3D character model, tall slender heroic proportions, 8 heads tall, small head, very long legs, standing straight front view, legs slightly apart, arms hanging slightly away from body, no cape, ornate crimson and gold plate armor, dark chainmail, crimson tabard ending above knees, thin golden circlet crown, short dark hair, longsword held in right hand blade pointing straight down beside right leg, …"
- 4직업 공통 조건: 정면, 팔을 몸에서 띄움(뼈대 가중치), 망토 없음(천 늘어짐 방지), 무기는 몸 옆으로 곧게(무기 상자 분리)
