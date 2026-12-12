# 기사 Mixamo 동작 게임 넣기 인수인계 (2026-12-11, 사용자 "넣기")

받는 쪽: 잿빛왕관 작업 Claude. 이 문서를 쓴 쪽은 게임 화면 파일(`src/render3d/*`)을 고치지 않았음.
배경·잰 값의 근거는 `15-motion.md` 2-3장, 결정은 `decisions.md` 12-11 두 항목.

## 1. 동작 파일
- 위치: `public/lab/3d/motion/clips/<이름>.json` + 목록 `index.json`. 모양: int16 쿼터니언(뼈 16개, `bones` 순서) + 엉덩이 위치 float32, 30fps.
- 읽는 법: `public/lab/3d/motion/lab.js` 의 `clipOf(d)` → `THREE.AnimationClip`(뼈 이름은 `SAN()` 으로 바꿈, `userData` 에 raise·contact).
- 다시 굽기: `sh tools/art/k3d/mixamo/build.sh` (원본 FBX 는 `/mnt/project-files/mixamo/{src,ss}`, 저장소에 올리지 않음). 설정 `tools/art/k3d/mixamo/cfg.json`.

| 쓰임 | 장검(칼·방패 묶음) | 대검 |
|---|---|---|
| 칼질(사용자 고름) | `mx_atk_1h_a` (장검 2번, 1.50초) | `mx_atk_2h_c` (대검 4번, 1.27초) |
| 대기 | `mx_idle_1h` | `mx_idle_2h` |
| 걷기 | `mx_walk_1h` | `mx_walk_2h` |
| 달리기 | `mx_run_1h` | 없음(`great_sword_run` 앞뒤 뒤집힘, 뺌) |
| 맞음 | `mx_hit_1h` (impact_3) | `mx_hit_2h` (impact_2) |
| 쓰러짐 | `mx_die_1h` | `mx_die_2h` |
| 막기 | `mx_block_1h`, `mx_guard_1h` | `mx_block_2h` |

이음매(`tools/art/k3d/posegap.py`): 칼질·맞음·쓰러짐 시작이 대기와 평균 1.5~4.4°, 칼질·맞음 끝은 대기로 0~3.6°. 쓰러짐 끝 → 대기는 53~68°(되살아날 때만, 섞기 시간 길게).

## 2. 칼질 시간
- 동작 안 기준점(동작 길이 비율): 장검 raise **0.289** · contact **0.43**, 대검 raise **0.395** · contact **0.53** (`index.json`, 칼끝이 몸 정면을 지나는 칸, `tools/art/k3d/swingcheck.ts`).
- 게임 판정 `ATK_CONTACT = .65`(`parity3d.ts`)는 그대로. `motion3d.ts` 의 `swingPhase(swing, marks, t)` 가 동작의 contact 칸을 게임의 닿는 시각에 맞춰 늘이고 줄임. 즉 `OLD_MARKS` 대신 위 marks 를 넘기면 됨.
- 섞기 시간은 `fadeOf(앞, 뒤)`. 비교 화면 이어짐(`public/lab/3d/motion.html` 의 `flow` 부분, `PICK`·`mxOf`)이 실제로 쓰는 본보기.
- 걷기 재생 배율: `strideRate(이동 속도, footSpeed(...).speed)` 로 발 미끄러짐 없게.

## 3. 칼 길이
- 지금 게임 기사 모델의 칼은 손~칼끝이 키의 약 **85%**. 비교 화면은 `lab.js` 의 `weaponize()` 로 키 대비 단검 **22%**, 장검 **50%**, 대검 **70%** 로 줄여 보여 줌(`BLADE`).
- 게임에 넣을 때는 모델(GLB) 쪽에서 칼을 줄이고 `scene3d.ts` 의 `V3D` 를 올릴 것(CLAUDE.md 규칙). `weaponize` 를 그대로 옮겨 실행 중에 늘이는 방법도 되지만 칼날 축 계산(`blade`)과 같이 맞춰야 함.
- 대검은 아직 방패가 접힌 채 보임(방패 뼈 따로 없음).

## 4. 단검
- 단검용 Mixamo 동작은 없음(나중에 PC 로 받을 예정). 그때까지 장검 칼질 `mx_atk_1h_a` 를 단검 시간(합 약 0.42초)에 맞춰 약 **3.6배** 빠르게 돌림. 급해 보일 수 있음(추정, 화면 확인 안 함). 이상하면 사용자에게 보여 주고 단검 팩을 기다릴지 물을 것.

## 5. 확인할 것
- 게임에 넣은 뒤 `test:unit`, `npm run build && npm run test:e2e`(게임 로직·UI 변경 시).
- 이 환경에서는 WebGL 화면을 볼 수 없어 사용자 휴대폰 확인이 최종.

## 6. 게임에 넣음 (2026-12-11, 3D v19)
- `src/render3d/mx3d.ts`(동작 읽기·칼 모양) + `scene3d.ts` `dressHero`·`tipFace`. 점검 `node tools/art/k3d/mxcheck.ts`: 칼 길이 단검 22%·장검 51%·대검 71%, 닿을 때 칼끝은 몸 정면에서 -3~8°.
- 결정 기록 `decisions.md` 같은 날 "3D 주인공 새 동작".

## 7. 궁수 활 동작 (2026-12-11, 사용자 확인 뒤 넘김)
- 동작 파일(`public/lab/3d/motion/clips/`): 대기 `mx_bow_idle`, 걷기 `mx_bow_walk`(1.53m/초), 뛰기 `mx_bow_run`(4.83m/초), 쏘기 `mx_bow_atk`(52칸, 들기 .59 · 놓기 .71), 맞음 `mx_bow_hit`, 쓰러짐 `mx_bow_die`·`mx_bow_die_b`, 꺼내기 `mx_bow_equip`. 쏘기 조각 `mx_bow_draw`·`mx_bow_shoot` 도 있음.
- 활은 왼손(hand.L). 궁수 GLB 의 활(오른손에 묶인 점 1467개)은 지금처럼 접고, 비교 화면 `lab.js` 의 `bowRig`(활대+시위, `pull` 로 시위를 오른손에 붙임) 같은 활을 왼손에 붙임. 방향은 `drawPose` 로 다 당긴 순간 화살 방향에서 잡음.
- 쏘기 중에는 기사 대기·걷기와 섞지 말 것(기사 대기→쏘기 28°). 활 대기·걷기·맞음·쓰러짐을 한 묶음으로.
- 시간: 원래 약 1.7초, 궁수 공격 간격 .7초면 약 2.4배 빠름(급해 보일 수 있음, 사용자 판단). 화살은 놓기 표지 .71 에 왼손에서 출발.

## 8. 마법사 동작 (2026-12-12, 마법사 3D 들어오면)
- 동작 파일: 대기 `mx_mag_idle`, 걷기 `mx_mag_walk`, 뛰기 `mx_mag_run`, 맞음 `mx_mag_hit`(크게 `mx_mag_hit_big`), 쓰러짐 `mx_mag_die`·`mx_mag_die_b`.
- 공격·스킬 후보(비교 화면 `motion.html?mode=mag` 번호): 1~3 한손 공격 `mx_mag_atk1_1~3`, 4 한손 주문 `mx_mag_cast1`, 5~9 두손 공격 `mx_mag_atk2_1~5`, 10 두손 주문 `mx_mag_cast2`, 11~12 광역 `mx_mag_area_1~2`. 기본 공격·마력 화살·얼음 창·유성 낙하에 무엇을 쓸지는 사용자가 고름.
- 주문 나가는 순간(`contact`)은 어림값. 고른 뒤 손끝 궤적으로 다시 잴 것.
- 궁수처럼 retarget(기사 뼈 → 마법사)으로 입히고, 지팡이는 마법사 모델에 붙은 것을 쓸지 따로 붙일지 모델을 본 뒤 정함.

## 9. 몬스터·도끼·맨몸 이동 동작 (2026-12-12, 몬스터 3D 들어오면)
- **게임에 넣음(3D v30)**: 전용 모델 전에 대역 흑기사에 아래 제안대로 입힘(`mob3d.ts` MOB_SETS·MOB_MX, decisions.md 12-12 v30).
- 모두 기사 뼈로 구워 `public/lab/3d/motion/clips/` 에 있음. 사람형 몬스터 모델에 궁수처럼 retarget 으로 입힘. 닿는 순간(`contact`)은 손 기준 어림값이라 물기·발차기는 다시 잴 것.
- 좀비 `mx_zom_*`: 대기 `idle`, 걷기 `walk`, 뛰기 `run`, 기기 `crawl`·`crawl_run`, 공격 `atk`(할퀴기)·`bite`(물어뜯기)·`neck`(목 물기), 울부짖음 `scream`(어그로·등장), 뜯어먹기 `feed`(쉬는 동작, 웅크린 자세), 쓰러짐 `die`·`die_b`. 맞음은 없음(도끼 `mx_axe_hit` 또는 마법 `mx_mag_hit` 를 씀).
- 괴물(뮤턴트) `mx_mut_*`: 대기 `idle`·`idle_b`(숨쉬기), 걷기 `walk`, 뛰기 `run`, 공격 `atk`(후려치기)·`jump`(뛰어 찍기), 힘자랑 `roar`(등장), 쓰러짐 `die`. 맞음 없음.
- 도끼 `mx_axe_*`: 대기 `idle`, 걷기 `walk`, 뛰기 `run`, 막기 `block`, 공격 `combo_1~3`·`atk_h`·`atk_d`·`atk_b`·`spin_h`·`spin_l`·`kick`·`jump`(달리기에서 이어 씀), 맞음 `hit`. 쓰러짐 없음. 도끼 모양은 몬스터 모델에 붙은 것을 씀.
- 맨몸 `mx_loc_*`: 대기·걷기·달리기, 옆걸음 `sw_l`·`sw_r`, 옆달리기 `sr_l`(오른쪽은 뺌), 점프 `jump`, 돌기 `turn_l`·`turn_r`. 마을 사람·NPC·맨손 몬스터 이동 후보.
- 어느 몬스터에 무엇을 쓸지(추정 제안, 고르는 건 사용자): 굶주린 구울 = 좀비 묶음, 이끼 골렘·늪 거머리인 = 괴물 묶음(느린 무거운 몸), 숲 고블린·타락한 근위병·잿비늘 도마뱀인·해골 병사 = 도끼 묶음, 마을 사람 = 맨몸 이동. 날거나 네 발인 몬스터(젤리·들쥐·늑대·와이번·전갈·망령)는 Mixamo 로 안 됨.

## 10. 마을 사람·몸짓·행동·보스·이동 더 (2026-12-12, 해당 3D 들어오면)
- 마을 `mx_npc_*`: 말하기 `talk`·앉아 말하기 `sit_talk`·앉아 쉬기 `sit`·생각 `think`·두리번 `look`·기도 `pray`·손 흔들기 `wave`(모두 도는 동작), 외치기 `yell`. 밭일 `mx_farm_*`: 무릎 꿇기 `kneel`, 땅 내려치기 `dig`(망치질 대신)·심기 `plant`(둘 다 `kneel` 다음), 뽑기 `pull`, 물 주기 `water`, 따기 `pick`(대기와 .35m 달라 섞기 길게), 들고 서기/걷기 `hold_idle`·`hold_walk`, 상자 들기 `box_idle`, 젖 짜기 `milk`. 곡괭이질은 `mx_axe_atk_d` 되풀이로 대신(추정).
- 몸짓 `mx_ges_*` 15개: 퀘스트·상점 대화에서 말풍선과 함께 한 번씩(대기 = `mx_loc_idle`).
- 행동 `mx_act_*`: 이겼다 `victory`, 줍기 `pickup`(아이템 줍기), 나무 심기 `plant`, 헤엄 `swim`, 크게 맞기 `hit_big`, 일어나기 `getup`(누운 채 시작, 부활 연출에 쓸 때 쓰러짐 끝 자세 맞춤 필요). 모험 `mx_adv_*`: 떨어지는 중 `fall` → 구르기 `roll`·세게 착지 `land`, 뛰어오르기 `jump`, 달리다 멈춤 `stop`(달리기 다음), 숨어 옆걸음 `sneak_l/r`.
- 보스 `mx_boss_*`: 떠 있기 `fly`, 도발 `taunt`, 위협 `threat`, 주문 `cast`·`cast_b`, 힘 모으기 `power`(소환·변신 앞). 좀비/괴물 더: `mx_zom_hit`·`punch`·`stand`(누운 채 시작), `mx_mut_punch`·`roar_b`·`jump_atk`·`turn_r90/r45/l45`.
- 이동: 여자 `mx_fem_*`(여자 마을 사람·여성 캐릭터), 마법사 `mx_mlo_*`(앞뒤옆 걷기·달리기·질주·돌기·점프), 궁수 `mx_bow_wb/wl/wr/rb/rl/rr`(뒤·옆 이동)·`aw_f/b/l/r`(겨누며 걷기)·`turn_l/r`·`stop`, 하늘로 쏘기 `mx_bow_atk_up`(놓는 순간 .71, `mx_bow_atk` 와 같은 시간표).

