# 3D 일괄 변환 준비 (2026-12-11)

> 2026-12-23 부터 변환 대상은 군주·마법사뿐. 나머지는 코드로 제작(`by: code`, `docs/design/00-3d-code-plan.md`).

목표: Hugging Face PRO(한 달) 동안 남은 그림을 모두 3D(컨셉 → TRELLIS.2 → 뼈대·동작 → **GLB**)로 바꾼다. 2026-12-11부터 게임은 실시간 3D 로 옮기므로 스프라이트 시트 렌더는 하지 않는다([13-realtime-3d.md](../../../docs/design/13-realtime-3d.md)). 2D 화면은 예전 시트 그대로 두어 되돌리기용으로 남긴다. 무엇을 변환하고 누가 맡는지는 [ASSETS.md](../../../docs/ASSETS.md).

## 1. 한도 계산
- ZeroGPU 하루 한도(공식 문서 https://huggingface.co/docs/hub/spaces-zerogpu): 무료 **5분**, PRO **40분**. PRO 는 한도를 넘으면 선불 크레딧 **10분당 $1** 로 계속 쓸 수 있음.
- TRELLIS.2 1회 = 약 **4분**(240초 요청) → PRO 하루 약 **10회**. 컨셉(FLUX) 1장은 1분 이하(추정).
- 목록(`convert-list.json`): 변환 대상 **43개**(직업 3 · 몬스터 16 · NPC 7 · 소품 17), 질감만 바꾸는 변형 **7개**(변환 0회), 절차 생성 1개(벽). 땅 덮개 5개·용암 틈 1개는 코드 고정으로 목록에서 뺌(`docs/ASSETS.md`, 2026-12-11).
- 재시도 여유: 직업·보스 2회, 나머지 1회, 작은 장식 0회 → 최악 **88회**, 예상 약 **59회**(추정) → PRO 기준 **약 6~9일**. 한 달 안에 여유 있게 끝남.
- PRO 기간 하루 분량과 진행 기록은 [PRO-SCHEDULE.md](PRO-SCHEDULE.md)(1일차 = 결제한 날).
- 무료 Colab 시험: `colab/triposr_test.ipynb` (TripoSR, 품질 비교용, 2026-12-11)

## 2. 줄인 방법
- 이미 쓰던 색조 공유(`sh` + `tint`): 잿비늘 도마뱀인·흑요석 전갈·재의 순례자·잿불 무녀·이그나르는 지금처럼 기반 모델 공유.
- 질감만 교체(`TEX`, `tp/proj.py`): 변형 컨셉은 기본 모델 컨셉을 `kontext` 도구로 고쳐 만든다(`convert-list.json` 의 `ref` + `edit`, 2026-12-11 추가): 타락한 근위병 모델 1개로 익사한 근위 기사·재의 순례자, 물의 사제 → 잿불 무녀, 거머리인 → 도마뱀인, 마을 여자 → 여자2, 기사 모델 → 경비병. 컨셉 1장만 쓰고 3D 변환은 안 함.
- 소품 변형(oak0~5 등)은 모델 1~2개를 돌려 찍기(`still.py` 변형 수).
- 벽 조각(twall·dwall)은 변환 대신 블렌더에서 직접 만듦.

## 3. 순서(우선순위)
1. 직업 3(궁수·마법사·군주) → 2. 보스 3(모르반·세르벨·카르각) → 3. 사람형 몬스터 9 → 4. 망령·네발·젤리 → 5. 전갈 → 6. NPC 7 → 7. 소품 13 → 8. 장식 10 → 9. 벽.
- 1~3단계는 지금 뼈대(`rig3d.py` 사람형)로 바로 됨. 날개(와이번)·네발(늑대·쥐)·덩어리(젤리)·전갈·뜬 몸(망령)은 `rigmon.py` 틀로 바로 됨(대역 모형으로 시험 완료, `RIGMON.md`). 첫 진짜 모델이 오면 관절만 확인.

## 4. 나눠서 하기 (2026-12-11 사용자 결정: Hugging Face 요청은 클로드 코드에서만, 나머지는 Duet 쪽)
두 쪽은 전달 브랜치 `xfer/glb`(고아 브랜치, **main 에 합치지 않음**)와 main 의 `status.json` 으로만 주고받는다. 명령은 모두 `tools/art/k3d/xfer.sh`.

변환 쪽(클로드 코드, huggingface.co 가 열린 환경). 하루 1번, 새 세션으로 이 절만 읽고 실행:
1. `git pull` (main) → PRO 기간이면 `PRO-SCHEDULE.md` 의 그날 줄을 본다 → `./xfer.sh next 10` → 오늘 변환할 id 와 seed 목록(우선순위, 판정 대기·재시도 다 쓴 것은 빠짐).
2. id 마다: 컨셉이 없으면 FLUX(`convert-list.json` 의 `flux`, `prompt` + `tail`) 2~4장(`ref` + `edit` 가 있는 갑옷 단계는 FLUX 대신 `kontext` 로 기본 컨셉을 고침) → 조건(정면, 팔 띄움, 망토 없음, 무기 몸 옆) 맞는 1장 → TRELLIS.2(`trellis` 설정, 위 seed) → GLB 받기.
3. 성공: `SEED=<seed> CONCEPT=<컨셉 주소> ./xfer.sh push <id> <받은.glb>` (질감 WebP·직업 빼고 8만 면으로 줄여 커밋·푸시. 블렌더 파이썬은 `BPY`).
   실패(오류·시간 초과): `SEED=<seed> ./xfer.sh fail <id> "<이유>"`. 한도 소진 메시지가 나오면 그날은 멈춘다(다음 날 `next` 가 이어 줌).
4. 렌더·게임 반영은 하지 않는다. main 에는 아무것도 올리지 않는다.

렌더 쪽 — **2026-12-11 실시간 3D 기준, 자동**: 변환 쪽이 `xfer/glb` 에 푸시하면 GitHub 의 `Hookup` 워크플로(`.github/workflows/hookup.yml`)가 저절로 돈다.
1. `hookup.sh` 가 `./xfer.sh pull` 로 새 GLB 를 받고(이미 넣은 것은 `hooked.json` 해시로 건너뜀), `convert-list.json` 의 `rig` 대로 처리한다.
   - `biped`(직업·사람형 몬스터): `measure.py` → `rig3d.py` `EXPORT` 로 뼈대·동작 GLB 2벌(`<id>_lo` 1.4만·`<id>_mid` 4.2만 면, 직업은 `cast` 동작 추가) → `models3d.ts` 의 `RIGGED` 한 줄.
   - `quad·wing·float·blob·scorp`: `rigmon.py fit`(RIGMON.md) → 같은 2벌.
   - `still`(소품·NPC): `towebp.py` 1벌 → `assets3d.ts` 의 `STILL` 한 줄.
2. `V3D` 올림 → 단위·빌드·첫 화면 시험 → PR → 병합 → 배포. 멈추려면 저장소 변수 `HOOKUP_HOLD=1`.
3. 휴대폰 화면 확인 → `./xfer.sh judge <id> ok|redo` (redo 면 변환 쪽 `next` 가 seed 를 바꿔 다시 줌). 되돌리기 = 그 PR 되돌리기.
손으로 돌리기: `tools/art/k3d/hookup.sh [id ...]` (`PR=1` 이면 PR 까지). 대역 시험: `SRC=public/lab/3d/dknight_mid.glb tools/art/k3d/hookup.sh archer` (약 15초, 결과는 지울 것). Actions → Hookup → Run workflow 도 같은 입력(`dry` 기본 켜짐).
면 수·용량 예산은 13 6장.

아래 1~4 는 **예전(2D 시트) 기준 기록**으로, 2D 화면을 다시 만들 때만 쓴다.
1. `./xfer.sh pull` → 새로 온 id 가 `work/<id>/<id>.glb` 로 나옴(해시 확인).
2. `FAST=1 ./batch.sh <id>` 로 뼈대 확인(2방향) → 전체 `./batch.sh <id> <저장소>` (몬스터 256px 8방향, 직업 640px 약 2시간: 백그라운드).
   몬스터는 `swapmon.py` 가 `sprites.ts` 의 칸 크기·발 위치·배율·`lay` 를 예전 그림의 화면 키에 맞춰 고치고 `src/assets/<id>.webp` 를 바꾼다. 직업은 `pack640.py` 가 `src/assets/hero` 를 바꾼다. 질감 투영이 필요한 모델은 `TEX=<png>` 를 붙여 렌더.
3. 비교 그림(예전/새것) 확인 → `./xfer.sh judge <id> ok` (모양이 틀리면 `redo` → 변환 쪽 `next` 가 seed 를 바꿔 다시 줌).
4. 몬스터·직업 몇 개씩 묶어 PR(시트 + `sprites.ts` + `status.json`). 되돌리기 = 그 PR 되돌리기(예전 시트는 git 기록에 있음).

용량: 전달 GLB 는 직업 약 9MB, 그 밖 약 6.5MB(8만 면) → 재시도 포함 약 400MB(추정). main 에는 게임 시트만 들어간다. 전달 브랜치는 저장소 크기에는 잡히므로, 실패작은 올리지 않고(fail 은 기록만) 판정이 끝난 뒤에도 지우지 않는다(지워도 기록에 남아 줄지 않음).

## 5. 확인된 것
- 나눠서 하기 전 과정(2026-12-11, 기사 v1 GLB 를 TRELLIS 결과로 가정, 전달 브랜치는 로컬 저장소로 대신): next → push(18.3MB → 8만 면 6.5MB, 6초) → fail 기록 → next 가 seed+1 로 다시 줌 → pull(해시 확인) → batch(몬스터 256px 8방향 28칸 **2분 36초**) → swapmon → 단위 시험·빌드 통과. 8만 면으로 줄인 것과 원본의 렌더는 눈으로 같음. 주인공 경로: 받은 GLB 와 원본 렌더 차이 평균 약 1/255, 윤곽 같음.
- 그때 고친 것: 바닥판 테두리·조각이 몬스터 칸에 남던 것(rig3d 바닥 규칙 추가, 주인공은 pack640 이 잘라 안 보였음), 크기 기준(1m 당 화면 픽셀을 예전과 같게, 시험도 3D 시트 카메라 폭 반영).
- 남은 점: 3D 몬스터 시트 1장 약 0.7MB(예전 2D 0.13MB) → 16종이면 약 11MB 늘어남(추정). 품질·칸 크기로 줄일지 첫 묶음 때 정함. 다른 환경에서 전달 브랜치로 푸시하는 것은 실제 첫 변환 때 확인.
- `batch.sh` 변환 이후 단계 전체를 기사 GLB 로 시험: 측정 → 렌더(8방향 × 28칸) → 몬스터 시트 1장(`lay` 출력)까지 **1분 24초**(128px, 샘플 4, 시험 값).
- `still.py`(소품·NPC 정지 그림): 바닥판 제거·바닥 맞춤·돌려 찍기 확인.
- `rig3d.py EXPORT=<파일> DEC=<비율>`: 실시간 3D 용 GLB(뼈대 + 동작 5개) 내보내기. 기사 1.4만 면 2.8MB, 4.1만 면 4.7MB.

## 6. 큰 파일 위치
- `knight.glb`, `tp/knight_tex.png`, `tp/*.npy`, 컨셉 그림은 용량 때문에 `exp/clean` 브랜치에만 있다. 작업 전 `git archive origin/exp/clean tools/art/k3d | tar -x -C <작업폴더>` 로 받는다. `work/` 는 저장소에 올리지 않는다.

## 몸 다시 심기·머리 붙이기 (v89~)
- 몸: `node tools/art/k3d/relod.ts <원본.glb> <mid.glb> <옛 lo.glb> <나갈.glb> cfg/<cls>.body.json 45000`. 원본은 가지 `xfer/glb` 의 glb/<cls>.glb. Blender 면 줄이기로 1만 면대까지 줄이면 질감 이음매가 벌어져 눈과 옷이 찢어지므로 쓰지 않음.
- 머리(흉상만 크게 변환): `node tools/art/k3d/headfit.ts <머리.glb> public/lab/3d/<cls>_lo.glb public/lab/3d/<cls>_lo.glb cfg/<cls>.head.json [면 수]`. 목(가장 가는 높이)과 꼭대기를 재서 맞추고 옛 머리를 떼고 붙임. 목을 잘못 찾으면 설정에 `src: [목, 꼭대기]`(0~1)를 적음. 12-23 임시 머리로 걷기·공격·염색 확인.
- 붙이기 전의 몸은 git 에 있으므로 다시 할 때는 머리 없는 v89 몸에서 시작(`git show <v89 커밋>:public/lab/3d/<cls>_lo.glb`). 붙인 뒤에는 옛 머리 면이 이미 없음.
- 뚫린 머리카락 채우기: `node tools/art/k3d/headfill.ts <머리.glb> <나갈.glb> [목 높이] [r] [칸] [코밑] [입]`. 가닥 밑에 막힌 덩어리와 머리카락 결 그림을 넣음(형태만 확인, 아직 게임에 쓴 머리는 없음). 조각난 면이 많아 `headfit.ts` 로 면을 크게 줄이면 얼굴 그림이 섞여 깨짐.
