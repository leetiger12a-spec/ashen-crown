# 3D 자산 담당표 (2026-12-11)

같은 것을 두 번 만들지 않기 위한 표. 새 3D 자산을 만들거나 고치기 전에 여기서 **방법**과 **맡은 곳**을 확인한다. 바꿀 때는 이 표부터 고친다.

## 원칙
1. **HF 변환 대상(방법 = HF)** 은 코드로 다듬지 않는다. 지금 화면의 코드 모양은 GLB 가 올 때까지 쓰는 **싼 대체물**이다.
2. 모델이 있으면 GLB, 없으면 코드 대체물. 이 선택은 `src/render3d/assets3d.ts` **한 곳**에서 한다(배치 코드는 id 만 부름). GLB 가 들어오면 그 파일의 목록에 한 줄 추가로 끝난다.
3. 작고 수백~수천 개 깔리는 땅 덮개(풀·꽃·고사리·물풀)는 휴대폰 부담 때문에 **코드로 고정**한다(HF 목록에서 뺌).
4. 불꽃·빛·물결·소용돌이 같은 움직이는 효과는 모델이 와도 코드로 남는다(모델은 틀만).

## 모델 넣는 법(움직이지 않는 소품·장식)
1. 받은 GLB 를 줄여(면 수·질감 크기) `public/lab/3d/<id>.glb` 로 둔다.
2. `src/render3d/assets3d.ts` 의 `STILL` 에 `<id>: { url: 'lab/3d/<id>.glb', h: <게임 안 높이 m> }` 한 줄. 자리 이름은 `STILL_IDS`(변환 목록 id 와 같음).
3. 3D 판 번호를 올리고 PR. 모델 앞면은 +z(화면 아래쪽)로 둔다(집 문이 카메라 쪽).
변환 목록에 있는 것은 `xfer/glb` 에 오면 `Hookup` 워크플로가 1~3 을 저절로 한다(`tools/art/k3d/CONVERT.md` 4장).
캐릭터마다 뼈대·동작·무기·크기와 묶음별 만드는 순서는 [characters3d.md](characters3d.md).

움직이는 모델(직업·몬스터)은 `src/render3d/models3d.ts` 의 `RIGGED` 에 id 한 줄 + `public/lab/3d/<id>_lo.glb`·`<id>_mid.glb`(동작 idle·walk·atk·hit·die, 활·마법 직업은 cast). 없거나 불러오는 중이면 기사·흑기사 대역이 나온다.

## 맡은 곳
| 이름 | 하는 일 |
|---|---|
| 렌더 핵심 | 잿빛왕관 작업 Claude(인계 작업 스레드). 장면·조명·효과·이름표, 모델 끼우기, 3D 버전 번호 |
| 변환 준비 | HF 변환 준비 스레드. `tools/art/k3d/convert-list.json`·컨셉 그림 |
| 변환 실행 | 클로드 코드 세션. Hugging Face 요청만(`CONVERT.md` 4절) |
| 뼈대 | 사람형 아닌 몬스터 뼈대 틀 스레드 |
| 배경 | 3D 배경 스레드. 하늘·먼 산·땅 높이·물·다리·울타리·성문·던전 조각 |

## 표
| 자산 | 지도·게임에서 쓰는 곳 | 방법 | 맡은 곳 | 지금 화면 |
|---|---|---|---|---|
| 기사·흑기사 | 주인공·몬스터 | HF 완료 | 렌더 핵심 | GLB |
| 동작(대기·걷기·달리기·칼질 3종·피격·사망) | 주인공·사람형 몬스터 | KayKit Character Animations 1.1(Kay Lousberg, www.kaylousberg.com, **CC0** — 꾸러미의 `License.txt`, 출처 표기는 선택). 원본 `tools/art/k3d/kaykit/src/`(중간·큰 체형, 배포 안 됨) → `tools/art/k3d/retarget.py` 로 기사 뼈대에 옮김 → `public/lab/3d/motion/clips/`(옆에 `License.txt`). 장비별 곡선은 `motion3d.ts`(15 설계서 3-6) | 동작 다듬기 스레드 → 렌더 핵심(끼우기) | 기사 GLB 안의 손 만든 동작 |
| 궁수·마법사·군주 | 주인공 직업 | HF | 변환 실행 → 렌더 핵심 | 궁수·마법사 GLB(마법사는 v41, 지팡이 그대로 쥠 v42 `HERO_OWN`, 새 얼굴 v193 230), 군주 없음 |
| 여자 기사·군주 / 남자 엘프·마법사(231) | 주인공 반대 모습 | 몸: 기사·군주 **코드 완료(v194, `fem3d.ts`)**, 엘프·마법사 HF. 얼굴 넷 HF | 변환 실행 → 렌더 핵심 | 여자 기사·군주는 투구 쓴 채, 남자 엘프·마법사는 아직 고를 수 없음 |
| 사람형 몬스터 13(lich·queen·skel·gob·ghoul·priest·leech·golem·imp 등) | 몬스터 | HF + 사람형 뼈대 | 변환 실행 → 렌더 핵심 | 기사·흑기사 대신 씀 |
| wyrm·wraith·wolf·rat·jelly·obsid | 몬스터 | HF + 전용 뼈대 | 변환 실행 → 뼈대 → 렌더 핵심 | 기사·흑기사 대신 씀 |
| 동료 늑대 | 동료 | HF(wolf 재사용, 색만 바꿈) | 렌더 핵심 | 늑대 대역(흑기사, v35) |
| 갑옷 아이콘 50(`robe_*`·`lite_*`) | 마법사 로브·엘프 경갑 25종씩 | 자체 제작(12-23): 게임 3D 모델 옷 앞모습 + 코드 장식, `tools/art/icons_robe.py` |
| 무기 | 검 25자루(기사·군주) | **코드 완료(v83)**: `sword3d.ts` 표 SWORDS, 가방 그림(`tools/art/ai/<id>.webp`)과 같은 칼날·색·특별한 조각(불·날개·해·고리·덩굴·새싹·번개). 가방 그림을 바꾸면 표도 같이 고칠 것 | — | 활·지팡이는 4단계씩 코드 모양(`mx3d.ts`, 사용자 12-23). 가방 아이콘은 `tools/art/icons_wep.py` |
| 갑옷·투구 | 갑옷 25벌 + 맨몸(기사·군주) | **코드 완료(v84)**: `armor3d.ts` 표 ARMORS, 가방 그림(`tools/art/ai/<id>.webp`)과 같은 색·가슴 문장·어깨 장식 + 어울리는 투구·망토·방패 색 | — | 투구 칸이 없어 투구도 갑옷을 따라감. 가방 그림을 바꾸면 표도 같이 고칠 것. 마법사 로브·엘프 경갑(`robe_*`·`lite_*`)은 아직 색만 바뀜 |
| 보스 지팡이·활 21종씩 | 코드 제작(`src/render3d/stick3d.ts`). 가방 그림은 이 모양을 게임 렌더러로 찍음(`tools/art/icons_stick.ts` → `packicons_wep.py <폴더> boss`) | 자체 제작 |  |  |
| 스킬 34개·메뉴 7개·공격 단추 4개 | 코드로 그림(`tools/art/icons_skill.ts`) v86 | 자체 제작 |  |  |
| 직업 선택 그림(영웅 4: 3D 가 오기 전과 2D 화면) | 게임 3D 모델 촬영(`tools/art/title_heroes.ts`·`.py`) v88 | 자체 제작 |  |  |
| 첫 화면 그림 켜 여섯(하늘·일식·성·안개·제목·네 직업 뒷모습) | 계산으로 그림(`tools/art/title_layers.py`), 뒷모습은 게임 3D 모델 촬영(`Screenshots` set=title mode=art), 제목 글꼴 Noto Serif KR(OFL) 205 | 자체 제작 |  |  |
| 갑옷 단계 20(arm_<직업>1·2·4·5·6) | 직업 갑옷 6단계(`defs.ts` arm, 기본 모델 = 3단계) | HF(기본 컨셉을 kontext 로 고침) + 사람형 뼈대 | 변환 준비 → 변환 실행 → 렌더 핵심 | 모든 단계 같은 갑옷 |
| NPC 8(merchant·smith·keeper·scholar·dwarf·villager·woman·guard) | 상인·주민 | HF + 사람형 뼈대(v33부터 움직임) | 변환 실행 → 렌더 핵심 | 기사 대역(v33·v34) |
| house | 집(HS 타일) | HF | 변환 실행 → 렌더 핵심 | 코드(대체물) |
| oak·pine | 나무(TR 타일) | 코드로 빚음(`treegeo3d.ts`), 먼 곳은 시작할 때 찍은 사진판(`tree3d.ts`). v39 의 Poly Haven 사진판은 쓰지 않음 | 렌더 핵심 | 코드(v118) |
| doak | 어두운 땅 마른 참나무 | HF | 변환 실행 → 렌더 핵심 | 코드 원뿔(대체물). 푸른 사진판은 어두운 땅에 안 맞아 그대로 |
| rock | 바위(RK 타일) | Poly Haven CC0 실사(rock.glb ← Rock 07) | 렌더 핵심 | 실사 모델(v36) |
| pillar·ruin | 폐허 장식 | HF | 변환 실행 → 렌더 핵심 | (없음) |
| fountain | 분수(FO 타일) | HF(물보라는 코드) | 변환 실행 → 렌더 핵심 | 코드(대체물) |
| portal | 순간이동 문 | HF 틀 + 코드 소용돌이 | 변환 실행 → 렌더 핵심 | 코드 |
| brazier | 화로 | Poly Haven CC0 실사(brazier.glb ← Stone Fire Pit) + 코드 불꽃·빛 | 렌더 핵심 | 실사 모델(v36) |
| lamp | 가로등 | HF 틀(머리 자리) + 코드 기둥·빛 | 변환 실행 → 렌더 핵심 | 코드(대체물). v36 실사 기름등은 폰에서 칼에 꽂힌 흰 통처럼 보여 v37 에서 뺌 |
| torch | 지하 벽 횃불 | HF 틀 + 코드 불꽃·빛 | 변환 실행 → 렌더 핵심 | 코드(대체물) |
| barrel·crate | 마을 집 옆 통·상자 | Poly Haven CC0 실사(barrel.glb ← Wine Barrel 01, crate.glb ← Wooden Crate 01) | 렌더 핵심 | 실사 모델(v36), 대체물 없음 |
| bed | 마을 침상 | HF | 변환 실행 → 렌더 핵심 | (없음) |
| deco_rubble | 장식 rubble(잔돌) | 코드(decogeo3d.ts, 깨진 돌 9개) | 렌더 핵심 | 코드(v112, 예전 rubble.glb 뺌) |
| deco_mush·deco_bones·deco_deadtree | 장식 mush·bones·deadtree | HF | 변환 실행 → 렌더 핵심 | 코드로 다시 빚음(decogeo3d.ts, v112) |
| 빛나는 버섯 빛 | mush 중 일부 | 코드(빛·발광만) | 렌더 핵심 | 코드 |
| deco_grass·deco_bush·deco_fern·deco_flower·deco_weed | 장식 grass·fern·flower·weed | **코드 고정**(HF 목록에서 뺌) | 렌더 핵심 | 코드 |
| deco_vent | 장식 vent(용암 틈) | **코드 고정**(굳은 껍질 + 흐르는 빛 + 불티, v112) | 렌더 핵심 | 코드 |
| 성벽·던전 벽(walls) | WL·DW 타일 | 코드(절차 생성) | 배경 | 코드 상자 |
| 하늘·먼 산 | 지상 배경 | 코드 | 배경 | (없음) |
| 땅 높이·절벽 | 전체 | 코드(`height3d.ts`) | 배경 | 평평함 |
| 땅 그림 섞기 | 전체 | 코드 + `src/assets/ground` 질감 | 렌더 핵심(`terrain3d.ts`), 높이 줄은 배경(`terrainmix.ts`) | 코드 |
| 땅 질감 그림 만들기 | 전체 | Colab SDXL 노트북 (`tools/art/ground/colab_ground_tiles.ipynb`) | 사용자 실행 → 고른 그림을 `src/assets/ground` 로 | 그림 |
| 물 표면 | WA 타일 | 코드(`water3d.ts`) | 배경 | 땅 질감 물 |
| 다리·울타리·성문 | 길·마을 | 코드 | 배경 | (없음) |
| 던전 바닥·계단·천장 | 던전 | 코드 | 배경 | (없음) |
| 효과·이름표·체력바·조명·낮밤·갈 곳 고리 | 전체 | 코드 | 렌더 핵심 | 코드 |

## 무료 실사 소품(Poly Haven, CC0)
- 출처: https://polyhaven.com/a/rock_07 · /a/stone_fire_pit · /a/wine_barrel_01 · /a/wooden_crate_01 · /a/namaqualand_stones_01 (Poly Haven 은 모든 자산 CC0라고 밝힘, 라이선스 페이지는 이 환경에서 직접 못 열어 (추정)).
- 만들기: `python3 tools/art/props/fetch.py /tmp/ph` → `python3 -I tools/art/props/tone.py /tmp/ph` → `node tools/art/props/pack.mjs /tmp/ph public/lab/3d/props`. 목록·줄일 삼각형 수·맞출 색은 `tools/art/props/props.json`.
- 맞추기: 1K 그림을 512 로, 바탕색 평균 밝기를 예전 대체물 색 밝기에, 색은 절반쯤 그쪽으로, 대비 85%·채도 80%. 삼각형 1,600~2,900(잔돌은 842곳이라 124), 파일 한 개 160~290KB.
- 나무 사진판: https://polyhaven.com/a/tree_small_02 를 `tools/art/props/tree/atlas.py`(이 환경용 간이 렌더)로 게임 카메라 각도 45도·4방향 찍어 2x2 그림(256칸) → 카메라를 향한 판. 되돌리기 `tree3d.ts` TREE_CARD.on = false.
- 되돌리기: `src/render3d/assets3d.ts` 의 STILL 에서 해당 줄을 지우면 코드 대체물로 돌아감(통·상자는 사라짐).

## 줄어든 변환 수
HF 목록 52개(완료 1 포함) 중 땅 덮개 5개(grass·bush·fern·flower·weed)와 vent 1개를 빼서 **46개**. 장비 단계 39개(무기 19·갑옷 20, 2026-12-11 결정 ③)를 더해 **85개**(변환 82개). 목록 파일 수정은 변환 준비 쪽이 한다.
