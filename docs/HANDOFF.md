# 인수인계 — 잿빛 왕관 (2026-12-11)

이 저장소만 받고 작업을 이어가는 세션을 위한 문서. 먼저 `CLAUDE.md`(작업 규칙·명령)를 읽고, 그다음 이 문서를 읽는다.

## 최신 (2026-12-12, 3D v42) — 아래 1장보다 우선
- 작업 자리: 사용자의 잿빛왕관 채널(잿빛왕관 작업 Claude). 3D 가 기본 화면(v25~), 2D 는 `?2d`.
- 끝난 것: 3D 차이 목록 0개(v29, `docs/3d-gap.md`), 사망·부활·보스 등장 연출(v29, `cine3d.ts`), Mixamo 동작 추가분 172개 굽기(PR #183~#185), 몬스터 종마다 움직임(v30, `mob3d.ts` MOB_SETS).
- v36~37: Poly Haven CC0 실사 소품 4개(바위·화로·집 옆 통·상자, 가로등 기름등은 v37 에서 뺌), v38 잔돌, v39 나무 사진판(`tree3d.ts`), 방법은 `docs/ASSETS.md` 무료 실사 소품, 도구 `tools/art/props/`. v40: 강화 빛(+5 이상)이 줄인 칼에서 굵은 흰 판으로 뜨던 것 고침(`parity3d.ts` bladeTrim).
- 기다리는 것: 마법사·군주 GLB(클로드 코드 세션이 `xfer/glb` 로, 마법사 12-12 21:50 KST·군주 12-13 22:00 KST 예정) → `models3d.ts` RIGGED + 마법사 동작(15-motion-handoff 8장).
- v31 보스 첫 포효(`BOSS.roar`), v32 바닥 반복 줄 없애기(`terrain3d.ts aTile`), v33 마을 사람 3D(`folk3d.ts`), v34 누르면 손 흔들기·상인도 마을 동작, v35 동료 새끼늑대 대역(빛 구슬 대신). 결정은 decisions.md.
- 자동 사냥 고침(12-12, 사용자 "몬스터를 안 찾아", "길에 끼여"): 대상은 실제 걸어갈 칸 수로 고름(`reachMon`), 빈 거점 버림, 다가가는 동안은 포기 안 함. 점검 `node tests/sim/auto.ts`(브라우저 없이 게임 로직, `TRACE=이름` 으로 가장 긴 멈춤 기록), 회귀 시험 `npm run test:auto`(CI).
- 다음 후보: 군주 GLB(12-13 22:00 KST 예정, Hookup 예약이 안 돌면 수동 실행).

## 0. 처음 10분
1. `CLAUDE.md` → 이 문서 → `docs/design/00-roadmap.md` 순서로 읽는다.
2. `npm ci && npm run test:unit && npm run build && npm run test:e2e` 로 기준 상태를 확인한다.
3. 열린 PR(1장)을 확인한다. CI를 통과한 PR은 `.github/workflows/automerge.yml` 이 자동 병합·배포한다(멈추려면 `hold` 라벨).
4. 보고 끝에는 항상 게임 주소를 붙인다: https://leetiger12a-spec.github.io/ashen-crown/

## 1. 현재 상태

### 1-1. 열린 PR·브랜치 (2026-12-11 04:00 UTC 기준)
| PR / 브랜치 | 내용 | 상태 |
|---|---|---|
| #107 `feat/mon-lay` | 몬스터 시트 열 배치(`Lay`): 3D 몬스터 시트가 칸 수를 자유롭게 쓰도록. 기본 14열은 동작 같음 | CI 대기·자동 병합 |
| #108 `fix/knight-skill-icons` | 기사 스킬 단추 아이콘 버그 | #109 에 포함되어 병합됨(PR 은 닫아도 됨) |
| #109 `fix/knight-charge` | 기사 3번째 스킬 화염구 → **돌진 베기**(5.5칸 안 대상에게 뛰어들어 230%) | 병합됨 |
| #77 `chore/allow-readonly` | 오래된 권한 PR(읽기 전용 조회 허용) | 방치됨. 필요 없으면 닫아도 됨 |
| `exp/clean` (PR 없음, **병합 금지**) | 3D 파이프라인 실험 브랜치: `tools/art/k3d/`(rig3d·measure·pack640·texbake·tp/ 질감 투영), 기사 GLB 2개, 궁수 컨셉 | 도구 보관용. 게임 코드는 main 이 기준 |
| `docs/handoff` | 이 문서 | — |

원격 브랜치 삭제는 이 환경에서 403 → 사용자가 GitHub에서 지운다.

### 1-2. 진행 중이던 작업과 마무리 방법
| 작업 | 상태 | 이어서 할 일 |
|---|---|---|
| **기사 걷기·공격 24칸 재렌더**(사용자 "2배 더 부드럽게") | **완료**: PR `art/knight24`(걷기 24·공격 24, 대기·피격·사망은 기존). 용량 3.7→**6.5MB**(40파일) | 병합 확인. 용량이 문제면 webp 품질만 낮춰 `pack640.py` 재실행 |
| **보스 가속 A/B 시뮬레이션** | **완료**: 사망 합계 21 → 13(기준 통과), 14 속도 체계 완료. `docs/design/14-speed.md` 13장, PR #111 | — |
| 돌진 베기 e2e | 통과(3/3), PR #109 | CI 결과만 확인 |

### 1-3. 남은 할 일 (우선순위)
1. 위 1-2 기사 24칸 렌더 마무리.
2. **직업 3D 전환**: 궁수 → 마법사 → 군주. (2026-12-11) 시트 렌더 대신 GLB 내보내기(`rig3d.py EXPORT`), 변환은 `CONVERT.md` 4절 나눠서 하기를 따름. 아래 원문은 예전 기준: 기사와 같은 파이프라인(3장). 컨셉 프롬프트는 `exp/clean:tools/art/k3d/README.md`. 궁수 컨셉 그림은 이미 있음(`archer_concept.webp`, seed 3170042). 무료 3D 변환 한도 때문에 **하루 1명**.
3. 기사 남은 문제: 무기 4단계가 모두 같은 검(w0만), 갑옷 단계별 겉모습 없음(640칸은 갑옷 색 덧칠을 끔), 용량.
4. 3D 몬스터: 무료 3D 변환 한도가 병목(남은 약 33개 모델 = 약 33일). 사용자에게 물어 둔 결정(답 대기): ② Hugging Face PRO 구독(하루 40분, 유료 — **사용자 결제 필요**) / ③ 무료 공개(CC0) 3D 모델로 몬스터 1종 시범. 답이 없으면 ③ 시범부터.
5. 4장 지역 설계 때 "빠른 몬스터"(`MonDef.fast`, 추격 ≤ 기본 이동 95%) 활용.

### 1-4. 최근 완료 (참고)
- 14 속도 체계 a~d: 기본 이동 3.5 유지(3.9 대비 효율 차 오차 안), 가속 물약 6종(효율 1단 +14%, 1단+2단 +21%), 장비 가속 2종, 마법사 바람걸음, 둔화, 사냥터 추격 규칙. 설계서 `docs/design/14-speed.md`.
- 기사 3D(640칸, 걷기 24·공격 24(art/knight24), 컨셉 질감 투영, 타격감, 발소리) 배포 완료.

## 2. 결정 사항 (사용자가 정한 규칙·기준)

### 2-1. 일하는 방식
- 모든 보고는 **한국어**, 결론 먼저, 짧게. 숫자·날짜·금액은 **굵게**. 사실 위주, 의견은 "Claude의 생각"이라고 표시. 끝에 게임 주소 + 예상 질문 3개.
- **추천안대로 진행**하고, 사용자에게는 비용·출시·법률·방향 전환처럼 사용자만 정할 수 있는 것만 묻는다. 위임 결정은 `docs/design/decisions.md` 에 "승인자 위임"으로 기록.
- **사용자에게 일을 넘기지 않는다**: 계획에 사용자가 직접 할 일(수동 변환, 파일 업로드 등)을 넣지 않는다. 막히면 내 도구로 먼저 해결. 사용자 기기·계정·GitHub 웹에서만 되는 일만 넘기고 이유를 한 줄로.
- "다음"·"진행"이라고 해도 할 일이 없으면 억지로 만들지 말고 없다고 답한다.
- PR은 만들고 CI 통과를 기다리면 자동 병합된다. 실험물은 PR을 올리지 않는다(자동 병합되므로).
- 토큰 절약: 명령 묶기, 큰 파일은 grep 후 부분 읽기, 테스트 출력은 실패 줄만, 10분 넘는 작업은 백그라운드, 그림은 최종 확인 때 1장만.
- 시뮬레이션 교훈: 사망 횟수는 N≤16으로 튜닝하지 않는다. 같은 세션 A/B로만 비교(날짜별 값 비교 금지). 시뮬·e2e는 `dist` 를 쓰므로 반드시 `npm run build` 후 실행.

### 2-2. 게임 방향·디자인 기준
- **리니지M 오마쥬, 카피 아님**: 분위기·수준·장르 감성은 참고, 에셋·디자인·이름·요소 조합은 고유. 원작 이름·그림을 쓰지 않는다.
- 주력은 **웹**(PWA). 앱·Unity는 보류.
- **그래픽 방향(2026-12-09 확정)**: 그래픽은 리니지2 수준(깔끔·고해상), 캐릭터는 리니지1 베이스. 예전의 "원작 도트 화풍 95% 지표"·고전 도트 화면은 더 이상 목표가 아님(고전 화면은 기본 끔).
- **모든 그림은 최종적으로 3D**(AI 컨셉 → 3D 변환 → 뼈대·동작 → GLB, **실시간 3D**. 2026-12-11부터 스프라이트 시트 렌더는 안 함, [13-realtime-3d.md](design/13-realtime-3d.md)). 따라서 **2D 그림 보정·임시 그림 개선·다른 모델 재활용 같은 중복 작업은 하지 않는다**. 임시 그림은 완성도를 신경 쓰지 않고 기능 개발 우선. 남길 가치가 있는 것은 3D 파이프라인 도구와 게임 쪽 3D 시트 지원뿐.
- 그림 반영 규칙: 비교 그림·수치로 스스로 확인 후 반영하고, 끝난 뒤 보고.
- 기사: 사용자가 v1 3D 조정본(비율 LEG 1.3 · HEAD 0.82 · SLIM 0.88)을 선택. 8등신 v2 GLB는 머리가 커서 채택 안 함. Meshy·Tripo 등 사용자 수동 변환은 쓰지 않는다. Colab 경로는 중단(다시 제안 금지): 2026-12-11 무료 Colab + TripoSR(MIT) 시험(`tools/art/k3d/colab/triposr_test.ipynb`)에서 궁수·해골 둘 다 색 바램·디테일 뭉개짐·텍스처 굽기 실패로 품질 미달. 2026-12-14 사용자 결정: HF PRO 결제 안 하고 무료 한도로 하루 1개(`PRO-SCHEDULE.md` 는 결제할 때까지 보류). Hunyuan3D는 라이선스상 한국 제외라 쓰지 않는다.
- 속도: **기본은 느리게**(이동 3.5칸/초, 근접 공격 동작 0.6초), 빠름은 물약·장비·스킬로 얻는다.
- 기사는 근접 직업: 원거리 마법(화염구) 대신 돌진 베기.

## 3. 3D 렌더 환경

> **2026-12-11:** 아래 렌더 → `pack640.py` 시트 명령은 2D 시트용 기록. 실시간 3D 는 같은 `rig3d.py` 에 `EXPORT=<파일.glb> DEC=<비율>` 을 붙여 GLB 만 내보냄(CONVERT.md 4절).

### 3-1. 설치 (이 클라우드 컨테이너 기준, 약 3분)
```bash
python3.13 -m venv ~/bpyenv
~/bpyenv/bin/pip install bpy==5.3.0 numpy        # Blender 5.3 파이썬 모듈(Cycles CPU 렌더 포함)
pip install pillow numpy opencv-python-headless   # 시스템 파이썬: pack640.py · tp/align.py 등
```
- 검증된 조합: Python **3.13.18**, bpy **5.3.0**, numpy **2.5.5**. GPU 없음(Cycles CPU, 4코어).
- 메모리 16GB 공유: 렌더 + 보스 시뮬 + e2e 를 동시에 돌리면 프로세스가 강제 종료될 수 있다(2026-12-11 1회 발생).

### 3-2. 도구 위치
모두 `exp/clean` 브랜치 `tools/art/k3d/` (사용법 자세히는 같은 폴더 `README.md`).
| 파일 | 역할 |
|---|---|
| `knight.glb` | 기사 v1 3D 모델(채택본) |
| `cfg/knight.json`, `cfg/knight.measure.json` | 기사 설정(비율·관절 보정·무기/방패 상자) |
| `measure.py` | GLB 관절 자동 측정 → `cfg/<이름>.measure.json` |
| `rig3d.py` | 뼈대·동작(대기·걷기·공격·피격·사망·시전)·8방향 렌더. 환경변수: `LAYERS=1`(몸/무기 분리), `OS`(카메라), `RES`, `SAMP`, `DIRS`, `NW`/`NA`(걷기·공격 칸 수, 기본 12), `ANIMS`, `TEX`(질감 교체, png/npy), `LIGHT=2`(테두리 조명) |
| `pack640.py` | 렌더 → 게임 시트 조각(`<직업>_<시트><겹>-r<행>c<열>.webp`, 4방향 × 6칸, 휴대폰 최대 텍스처 4096 안) |
| `texbake.py`, `tp/` | 컨셉 그림을 모델 질감에 투영(`tp/align.py`, `tp/proj.py`). 결과 `tp/knight_tex.png`(기사 현재 질감) |
| `tp/r24.sh` | 24칸 재렌더 예시 스크립트(경로는 실행 환경에 맞게 고칠 것) |

### 3-3. 기사 현재 배포본 재현 명령
```bash
cd tools/art/k3d   # exp/clean 체크아웃
LAYERS=1 OS=3.7 DIRS=0,1,2,3,4,5,6,7 SAMP=24 RES=640 TEX=tp/knight_tex.png LIGHT=2 \
  ~/bpyenv/bin/python rig3d.py -- cfg/knight.json /tmp/k_full          # 약 35~60분
python3 pack640.py /tmp/k_full <ashen-crown>/src/assets/hero knight      # 시트 교체
```
24칸으로 부드럽게: 위 렌더에 `NW=24 NA=24` 추가(약 2시간). `ANIMS=walk,atk` 로 걷기·공격만 다시 찍고 대기·피격·사망 png 는 기존 폴더에서 복사해 합친 뒤 `pack640.py`.

### 3-4. 새 캐릭터 만들기 (컨셉 → 3D)
1. 컨셉: Hugging Face MCP `gr2_flux_1_krea_dev_infer`(FLUX.1-Krea), 640×1152, steps 28. 조건: 정면, 팔을 몸에서 띄움, 망토 없음, 무기는 몸 옆으로 곧게. 프롬프트·seed 는 `README.md`.
2. 3D: Hugging Face MCP `dynamic_space` 로 `prithivMLmods/TRELLIS.2-Text-to-3D`, 도구 `TRELLIS_2_Text_to_3D_generate_3d` {image URL, seed 42, resolution "1024", decimation_target 150000, texture_size 2048} → GLB 내려받기(`curl`, 허용 호스트 `prithivmlmods-trellis-2-text-to-3d.hf.space`).
3. **무료 ZeroGPU 한도: 하루 약 4분 = TRELLIS 1회(240초 요청)**. 컨셉 생성(FLUX)도 같은 한도를 쓴다. 한도 초과 시 약 24시간 대기. 다른 무료 공간(trellis-community, Hunyuan3D, SF3D 등)은 고장·404·라이선스 문제로 쓸 수 없었다.
4. `measure.py` → `cfg/<이름>.json` → `rig3d.py` → `pack640.py`(직업명). 게임은 시트가 있으면 자동으로 3D 시트를 쓴다(`src/render/hero.ts`).
5. 네발·날개 몬스터 뼈대 틀은 아직 없음(첫 모델로 시험하며 추가). 게임 쪽 몬스터 시트는 PR #107 의 `Lay` 로 칸 수 지정.

## 4. 참고 문서
- `CLAUDE.md`: 명령·환경 함정·작업 규칙
- `docs/design/00-roadmap.md`, `00-long-term.md`, `decisions.md`, `14-speed.md`
- `exp/clean:tools/art/k3d/README.md`: 3D 파이프라인 세부
