# 인수인계 — 잿빛 왕관 (2027-01-01, 3D v237)

이 저장소만 받고 작업을 이어가는 세션을 위한 문서. 먼저 `CLAUDE.md`(작업 규칙·명령)를 읽고, 그다음 이 문서의 첫 절만 읽으면 시작할 수 있다. 아래 절들은 그 일을 고칠 때만 찾아 읽는다. 서로 다르면 위에 있는 것이 맞다.

## 안티그래비티로 잠깐 넘김 (2027-01-01 저녁, 3D v237)
사용자 1-1 "안티그래비티쪽에서 잠깐만 작업하고 올게". **돌아올 때까지 게임 코드는 안티그래비티에서만 고침.** 클로드 코드는 아래 예약된 얼굴 변환 파일만 올리고 코드는 건드리지 않음. 하다 만 코드 없음, main = 배포된 게임(v237).

**이 절이 아래 절과 다르면 이 절이 맞음.** 바뀐 것:
- 296·297(v236·v237)까지 배포 끝. 다음 설계 번호 **298**, 다음 판 **v238**.
- "밤 시험 고치기"(아래 남은 일 0번)는 295 에서 고쳤음. 그 뒤의 밤 시험 결과는 아직 없음.
- A17 속도 재기 첫 결과(v235)를 받아 296·297 에서 고침. 당시 값: 마을 17, 달리기 13, 풀밭 24, 숲 20, 던전 21, 많은 몬스터 20, 보스 25, 가방 18 fps. **v237 로 다시 잰 값은 아직 없음.** 그 값이 오기 전에는 속도를 더 손대지 않음.

**남은 일** (하나씩, 사용자 말이 있을 때)
1. 사냥터 속도: v237 재기 결과가 오면 가장 느린 장면부터.
2. 변환된 얼굴·몸 끼우기: 파일이 `xfer/…` 가지에 오면 `docs/design/231-two-genders.md` "파일이 온 뒤" 순서대로. 지금 온 새 파일 없음. 1-1 여자 기사 얼굴은 시간 초과로 실패.
   - 클로드 코드 예약(한국 시각): 1-2 군주(여) 얼굴, 1-3 엘프(남) 몸, 1-4 엘프(남) 얼굴, 1-5 마법사(남) 몸, 1-6 마법사(남) 얼굴, 1-7 여자 기사 얼굴 다시.
   - **허깅페이스 무료 한도를 같이 쓰므로 다른 곳에서 변환하지 말 것.**
   - 코랩 변환 파일은 만들었으나 실행해 본 적 없음. 모델 사용 승인은 사용자가 직접 함. 승인을 건너뛰는 복사본을 쓰지 말 것.
3. 직업 사진 다시 찍기: 말씀이 있을 때만.
4. 작은 것: 한나가 무릎 꿇을 때 뒤쪽 끝단.

**내 컴퓨터에서 시작** (`CLAUDE.md` 의 "환경 함정"은 클라우드 이야기라 여기서는 안 맞음)
- `git clone https://github.com/leetiger12a-spec/ashen-crown`, 노드는 `.github/workflows/deploy.yml` 과 같은 판, `npm ci`, `npm run dev` → 주소 뒤에 `?3d`.
- 브라우저 시험은 처음 한 번 `npx playwright install chromium`. 윈도우면 `tools/*.sh` 는 Git Bash 에서, `gh` 로그인이 필요함. 내 컴퓨터에서 실제로 돌려 본 기록은 없음.

**꼭 지킬 것**
- main 에 바로 밀지 말고 `feat/…` 가지 → PR. **PR 을 열면 시험 통과 뒤 저절로 합쳐져 바로 배포됨.** 먼저 보고 싶으면 PR 에 `hold` 라벨.
- 모양만 바꾸면 관련 시험만, 저장·전투를 건드리면 배포 전에 전체 시험(`tools/fulltest.sh`).
- 3D 를 바꾸면 `scene3d.ts` 의 `V3D` 를 올림. `render3d/knight3d.ts` 는 다시 구울 때가 아니면 고치지 말 것.
- 저장(`ashen-crown-iso-v1`) 모양을 깨거나 사이트 데이터를 통째로 지우지 말 것. `xfer/glb` 에 밀지 말 것. 가지를 지우지 말 것.
- 돈 드는 것·비밀 열쇠를 저장소에 넣지 말 것(공개 저장소).

**돌아올 때**: 한 일을 PR 로 모두 올리고(하다 만 것은 가지를 밀어 두고), 이 절 아래에 가지 이름·한 일·남은 것·돌린 시험을 적은 뒤, 클로드 코드에 "이어받아"라고 하면 됨.

## 앞선 인계 (2027-01-01, 3D v235, 클로드 코드가 인수함)
사용자 1-1 06:41 "이제 클로드 코드에서 진행할게 인계작업해줘". **게임 코드는 이제 클로드 코드에서만 고침**(Duet 채널에서는 고치지 않음). 하다 만 코드는 없음.

**판**: main = 배포된 게임(3D v235) https://leetiger12a-spec.github.io/ashen-crown/ .

**마지막에 올린 것** (자세한 줄은 아래 "그다음 10개" 절, 설계는 같은 번호의 `docs/design/`)
| 번호 | 판 | 한 일 | 주로 볼 파일 |
|---|---|---|---|
| 291 | v231 | 마을 사람이 물건을 손으로 쥠 | `render3d/villhand3d.ts` · `folkbody3d.ts` · `village3d.ts` |
| 292 | v232 | 농부 아내(파머 한나) 치마가 다리를 감쌈 | `render3d/folkbody3d.ts` (`drape`·`wd`·`robe`) |
| 293 | v233 | 설정 → 속도 재기 | `src/speed.ts` · `src/bench.ts` · `src/storelock.ts` · `game/speedsum.ts` · `tools/shots/speed.ts` |
| 294 | v234 | 칭호 꾸미기(가방 → 옷장) | `data/titles.ts` · `game/closet.ts` · `render3d/hud3d.ts` · `tools/shots/titles.ts` |
| 297 | v237 | 마을 사람·아이 몸을 별도 스레드에서, 첫 그림을 로딩 화면 뒤에서 | `render3d/folkbody3d.ts` · `kid3d.ts` · `geo.worker.ts` · `main.ts` |
| 296 | v236 | 가벼운 화질의 면 줄이기를 별도 스레드로(A17 멈칫), 속도 재기의 까닭·절전 판정·좁은 화면 표 고침. A17 다시 재기 기다림 | `render3d/slim3d.ts` · `geo.worker.ts` · `speed.ts` |
| 295 | v235 | 라이언 하트의 사자를 새로 깎음, 셀린·스콜라·한나 긴 치마, 밤 시험 준비 고침 | `render3d/lion3d.ts` · `skillfx3d.ts` · `folkbody3d.ts` · `tests/sim/skirt.ts` |

v222~v235 는 사용자가 아직 유지·고침·빼기를 말하지 않음(재촉하지 않음). 293·294 는 실제 휴대폰에서 본 기록이 없음.

**남은 일** (한 번에 하나, 사용자 말이 있을 때 시작)
0. **밤 시험 고치기**(시험 파일만, 작은 일): 아래 "밤 전체 시험"에 까닭과 고치는 법. 사용자에게 이 결과를 알렸음.
1. **휴대폰 속도**: 사용자가 설정 → 속도 재기의 결과(사진이나 「글로 복사」)를 보내면 가장 느린 장면부터 고침. 아직 안 옴. 결과 읽는 법 `docs/design/293-speed-check.md`.
2. 치마: 끝(295). 한나가 무릎 꿇을 때 뒤쪽 끝단의 작은 날개만 조금 남음.
3. **변환 파일 여섯 개 끼우기**(남녀 8종): 클로드 코드 세션 "작업완료"에 예약돼 있음. 하루 하나, 1-1 부터 1-6 까지. 가지는 차례로 `xfer/knight-f-head` · `xfer/lord-f-head` · `xfer/archer-m-body` · `xfer/archer-m-head` · `xfer/mage-m-body` · `xfer/mage-m-head`. 실패하면 하루씩 밀림. 입력 그림 여섯 장은 모두 main `tools/art/k3d/concept/` 에 있음. 끼우는 순서는 `docs/design/231-two-genders.md` "파일이 온 뒤", 여자 기사·군주 얼굴은 변신에도 씀(아래 235 절의 `MF`). 1-1 06:45 에는 하나도 오지 않았음.
4. **직업 사진 다시 찍기**(20번): 얼굴이 다 들어온 뒤, **말씀이 있을 때만**. `docs/design/192-class-photos.md`.

**사용자 규칙** (`CLAUDE.md` 에 더해)
- "한개씩하자"(12-31): 하나를 끝내 올리고 알린 뒤 다음 말씀을 기다림. 새 일을 먼저 시작하지 않음.
- "관련시험만 하고 전체시험만 밤에"(12-31): 모양만 바꾸는 작은 수정은 관련 시험만 하고 배포. 저장·전투를 건드리면 배포 전에 전체 시험.
- 밤 전체 시험 결과는 통과해도 한 줄로 알림.
- 새 이름은 영어식 판타지. 변신은 두 발로 섬. 색만 바꾼 것은 새 것이 아님. 높은 단계일수록 화려하게.
- 먼저 꺼내지 않을 것: 태블릿 화질·속도, 음악(안 하기로 함), 발자국·새 컬렉션·드래곤의 축복(고르지 않음), 혈맹식 NPC 용병단(온라인이 될 때만).
- 돈 드는 일은 먼저 물음. 답은 한국어로 짧게, 결론부터, 끝줄에 게임 주소.
- 저장은 브라우저마다 있고 Stickhero 게임과 주소(origin)가 같음: **사이트 데이터를 통째로 지우는 코드를 넣지 말 것.**

**시험**
- 여기에 npm 이 되면: `npm ci` 뒤 `npm run test:unit`, `npx tsc --noEmit`, `npm run build && npm run test:e2e`.
- GitHub 에서 나눠 돌리기: 가지를 밀고 `tools/fulltest.sh run '^294' view3d.test.ts`(관련 시험만) 또는 `tools/fulltest.sh run`(31묶음 전체) → `tools/fulltest.sh see`. 단위 시험과 빌드는 PR 을 열면 `build` 가 함.
- 합치기: 전체 시험을 하는 일이면 PR 에 `hold` 라벨을 붙여 두고, 모두 통과한 뒤 떼고 `tools/gh.sh merge <번호>`. 라벨이 없으면 `build` 통과만으로 저절로 합쳐져 배포됨.
- CI 의 단위 시험은 노드로 바로 도므로, 단위 시험이 부르는 파일은 확장자 없는 `import` 를 쓰면 안 됨.

**사진**: `tools/pic.sh run <set> [mode]` → 끝나면 `tools/pic.sh get`(지금 커밋) → `/tmp/shots/…`. 배포 뒤 자동 사진은 `git fetch origin shots && git show origin/shots:ver.txt`(판 번호와 커밋을 먼저 확인), `1_town.png` 등. `shots` 가지는 매번 덮임.

**밤 전체 시험** (`.github/workflows/nightly.yml`)
- 지난 닷새(12-27 ~ 12-31 새벽) 한 번도 통과하지 못함: 네 번 실패, 마지막은 시간 초과로 취소. 큰 묶음이 45분을 넘기거나 앞 시험이 뒤를 막은 탓이라 `tools/fulltest.sh` 와 같은 **31묶음**으로 나눔(12-31, PR 497). 시험 파일을 새로 만들면 두 곳에 같이 넣을 것.
- **나눈 뒤 첫 밤(1-1 06:53 시작, v234 코드): 통과 못 함. 31묶음 가운데 28 통과, 셋 실패.** 떨어진 묶음은 `game ^1[7-9]` · `game ^5` · `view3d ^19`. 셋 다 브라우저 시험까지 가지 못하고 앞의 단위 시험에서 멈춤.
  - 까닭: `tests/unit/roam.test.ts` 와 `legend.test.ts` 의 `field()` 가 둘레가 트인 `yeti` 를 찾는데, 몬스터 자리가 시작할 때마다 무작위라 가끔 하나도 없음(`Cannot read properties of undefined (reading 'sx')`). 게임이 아니라 시험의 문제. 여기서 40번씩 돌려 roam 네 번, legend 한 번 다시 나옴.
  - 밤 시험은 묶음마다 단위 시험을 다시 돌려 이 우연에 31번 걸림. `tools/fulltest.sh` 는 단위 시험을 안 돌려 안 걸림. PR 의 `build` 도 가끔 이 탓에 떨어져 배포가 막힐 수 있음.
  - **아직 안 고침**(인계만 하기로 해서). 고치는 법: 두 `field()` 에서 트인 자리가 없으면 `yeti` 를 트인 칸으로 옮겨 세우고, `nightly.yml` 은 단위 시험을 묶음 밖에서 한 번만.
- 밤 결과 보기: `gh api "repos/leetiger12a-spec/ashen-crown/actions/workflows/nightly.yml/runs?per_page=3" --jq '.workflow_runs[]|[.created_at,.status,.conclusion]|@tsv'`
- 브라우저 시험 31묶음을 같은 코드로 손으로 돌린 것은 1-1 05:30 에 모두 통과.
- 가끔 떨어지는 시험: `hunt-relay` 218(예전에 네 번에 한 번쯤, 293 에서 218·221 을 덜 떨어지게 고침), `hunt` 249, `view3d` 194. 다시 돌려 통과하면 그 탓, 두 번 떨어지면 진짜 실패로 볼 것.

**열린 것** (1-1 06:45 확인)
- 열린 PR: #77 하나(`chore/allow-readonly`, 12-09, 권한 설정 한 파일, 게임과 무관). 도는 GitHub 작업 없음.
- main 에 합치지 않은 가지. **지우지 말 것**:
  - 쓰는 것: `art/heads`(얼굴 입력 그림), `xfer/mage-head` · `xfer/archer-head`(변환 원본), `xfer/glb`(올리면 Hookup 이 돎), `shots`(자동 사진).
  - `claude/project-thread-y6iata`: 배포된 게임을 두 화면으로 이어 보는 시험 `tests/net/live.test.ts` 한 개(12-31, 게임 코드 아님). 필요하면 가져다 씀.
  - 옛 것: `feat/heroes3d` · `feat/pet3d`(12-23), `exp/clean`, `art/10a`, `feat/classic-world-p0` · `p1`(유니티 시도), `test/break-ci`(일부러 틀린 시험, 합치지 말 것).
  - 나머지 가지 약 350개는 모두 main 에 들어 있음.

## 엘프 얼굴 (250, 3D v209, 끝)
- v209: 머리 0.43 → 0.335배(옛 엘프와 같은 머리·몸 비율), 귀 줄여 올림, 머리결 가늘게·이마 선 둥글게.
네 직업 얼굴 끝(기사 222 · 군주 229 · 마법사 230 · 엘프 250). 설계 `docs/design/250-elf-face.md`, 도구 `tools/art/k3d/face/elf.py`(변환 머리 → `archer_lo.glb`, 파이썬만).
- 얼굴이 몸 파일 안에 있는 직업은 `scene3d.ts` `IN_BODY`(마법사·엘프): 변신에 씌울 때 거기서 떼어 씀. 여자 엘프 변신 6종 = 엘프 얼굴(`formbody3d.ts` `AF`), 긴 머리 금발.
- 여자 기사·군주 얼굴이 오면(1-1·1-2 변환) 같은 자리 `MF` 를 바꿈. 변신 몸 머리카락 색만 바꿀 때는 `formhair.py`(npm 없이).

## 폰 짝짓기·운영자 화면 (270, 3D v216)
부모 폰이 아이 폰의 게임 시간·선물·혜택·기록을 다룸. 서버·계정 없음: 번호로 만든 열쇠로 잠근 쪽지를 공개 nostr 중계 세 곳에 둠. 설계·못 막는 것 `docs/design/270-phone-pair.md`, 코드 `src/pair/`(`main.ts` 는 부르기만), 시험 `tests/e2e/pair.test.ts`(가짜 중계)·`tests/pair/probe.ts`(진짜 중계에 쪽지가 남는지).
- 짝 없는 폰은 `ac.kid`·`ac.op` 이 없어 아무 일도 안 함. 저장(`P`)에는 짝짓기 값을 넣지 않음.
- 파이어베이스 판은 안 쓰기로 해 뺌(12-31). 되살리려면 커밋 `b8dcc0b`.

## 가족 방 중계 (261, 3D v213)
직접 길이 막히면 공개 MQTT 서버로 잠근 채 중계. 설계·잰 값 `docs/design/261-family-relay.md`. **가족 방으로 주고받는 말의 모양을 바꾸면 `main.ts` 의 `room.proto` 를 올릴 것.** 진짜 인터넷 시험은 `tests/net/far.test.ts`(방장·손님을 함께 시작), 사진 `Screenshots` `set=family`.

## 그다음 10개 (281~288 올림, 3D v228)
사용자 12-31 18:31 "1번 시작해" = 281~288 을 올림(v228). 19:56 "다음1개진행" = **289 처음 한 시간** 을 마무리해 올림(v229). 21:37 "다음 1개 진행" = **290 살아 움직이는 마을** 을 올림(v230). 여기서 멈춤: 직업 사진과 새 목록은 다시 하라는 말이 있을 때만.
- **289 처음 한 시간**: 새로 시작한 캐릭터만 `P.nv` 를 가짐(직업을 고를 때 `startNove()`). 목표·배율 표 `src/data/nove.ts`, 진행 `src/game/nove.ts`, 재기 `tests/sim/first.ts`, 시험 `tests/unit/nove.test.ts`·`tests/e2e/first.test.ts`, 사진 `set=nove`. 숫자는 `docs/design/289-first-hour.md`.
- **290 살아 움직이는 마을**: 일과 표 `src/world/village.ts` `DAY`, 그림 `src/render3d/village3d.ts`, 저장 없음. `folk[i].x/y` 가 움직이므로 마을 사람 자리는 늘 그 값을 읽을 것. 사진 `set=village`(`cam:이름+이름`), 시험 `tests/unit/village.test.ts`. 숫자는 `docs/design/290-living-village.md`.
- **294 칭호 꾸미기**(2027-01-01, 3D v234): 가방 → 옷장에서 얻은 칭호를 머리 위에. 그림 `src/data/titles.ts`, 저장 `P.look.ttl`, 설계 `docs/design/294-titles.md`
- **293 휴대폰 속도 재기**(2027-01-01, 3D v233): 설정 → 속도 재기. 저장을 잠근 `?speed` 로 다시 열어 열 장면을 잼, 설계 `docs/design/293-speed-check.md`. 다음: 사용자가 결과를 보내면 가장 느린 장면부터 고침(먼저 시작하지 말 것)
- **292 농부 아내 치마**(2027-01-01, 3D v232): 파머 한나 치마·앞치마가 다리를 감싸고 따라감, 설계 `docs/design/292-farmer-skirt.md`
- **291 마을 사람 손**(v231): 쥔 손 모양 `folkbody3d.ts` `grab`·`gripAt`, 팔 맞추기 `render3d/villhand3d.ts`(물건이 먼저 움직이고 손이 손잡이를 따라감), 사람마다의 일 `village3d.ts` `Worker`. 새 물건을 쥐게 하려면 손잡이 가운데를 원점, 방향을 +y 로 만들고 `Poser.hold` 에 넘김. 사진 `set=village` `mode=hand`(한 사람 여섯 순간), 시험 `tests/unit/village.test.ts` `291`.
- **시험 고르기**(12-31 사용자 "관련시험만 하고 전체시험만 밤에"): 모양만 바꾸는 작은 수정은 관련 시험만 통과하면 바로 배포. 저장·전투를 건드리면 배포 전에 전체 시험. 밤 시험은 main 에서 01:17 KST 예약(GitHub 사정으로 04~09시에 시작하기도 함). 지난 네 밤 모두 끝까지 통과하지 못해(한 묶음이 45분을 넘김) `fulltest.sh` 와 같은 31묶음으로 나눔.
- 전체 시험을 하는 일이면 합치기 전에 PR 의 `build` 와 `tools/fulltest.sh see` 를 끝까지 볼 것(256~259 를 빨간 채 합쳐 배포가 밀린 일이 있었음).
- 여덟 가지를 눌러 보는 시험 `tests/e2e/extras.test.ts`(옛 저장으로 시작 → 다시 켜기). 촬영은 `tools/shots/still.ts`(그리기를 멈추고 찍음). 색을 게임 그림과 섞는 층(`mix-blend-mode`)은 z-index 있는 창 안에 넣지 말 것(그림을 덮음, 사진 모드에서 고침).
목록 `docs/design/00-next10-281.md`.
- **281 계절 축제**: 날짜로 열림. 표 `data/fest.ts`, 진행 `game/fest.ts`, 모양 `render3d/festgeo3d.ts`, 장면 `fest3d.ts`. 사진 `set=fest`.
- **282 옷장**: 장면은 `P.wep·P.arm` 대신 `LK`(`game/closet.ts`, 보이는 장비)를 봄. 사진 `set=closet`.
- **283 3D 도감**: `stageMon`. 새 몬스터를 넣으면 `set=dex3d mode=sweep` 으로 모두 서는지 확인.
- **284 사진 모드**: `scene3d.ts` `photo*`, 창 `src/photo.ts`. 켜져 있는 동안 `S.update` 를 부르지 않음. 사진 `set=photo`.
- **285 레벨 시간**: Lv 30~700 이 31~46분으로 고름(`tests/sim/pace.ts`). 새 사냥터·장비를 넣으면 다시 잴 것.
- **286 낚시**: `game/fish.ts`·`fishui.ts`·`render3d/fish3d.ts`. 물 있는 지역만(`data/fish.ts` WATERS). 사진 `set=fish`.
- **287 둘째 모습**: Lv 300 위 보스 다섯이 체력 절반에서 바뀜. `game/high.ts` `WAKE`·`SECOND`, 조각 `render3d/wakegeo3d.ts`. 새 고레벨 보스를 넣으면 `WAKE_N`·`SECOND`·`WAKE` 셋을 채울 것. 사진 `set=second`.
- **288 마을 사람 이야기**: `data/side.ts`(9명 × 3장, 뒤에 추가만), 진행 `game/side.ts`. 사진 `set=side`.

## 다음 10개 (251~260, 끝)
목록과 고른 까닭 `docs/design/00-next10-251.md`. 하나 = 설계 문서 = PR. 음악은 사용자가 12-31 "음악은 됐고" 라 뺌.
- **251 첫 화면 가볍게**: `main.ts` 가 2D 엔진을 바로 묶지 않음. `render/scene`·`art`·`hero` 를 첫 화면 쪽에서 `import` 하지 말 것(`firstload.test.ts`).
- **252 직업 새 스킬 12개**: Lv 200·400·600. 표 `content.ts` `SK`(새 칸 own·follow·chase·pull 등), 재기 `node tests/sim/skill.ts`, 사진 `Screenshots` `set=skills`(`mode=icons` 는 그림 굽기).
- **255 새 동료 셋**: 값 `src/data/pets.ts`, 몸 `src/render3d/pets3d.ts`(고치면 `hiforms.ts` 다시 굽기), 그림 `look/pet_<id>.webp`(사진 `set=pets`, `mode=pic` 을 받아 512 webp 로). 저장 `P.pet.own/cur`.
- **254 함께 도전**: 가족과 크루서블·건틀릿. 규칙은 `game/fam.ts` 의 `co*`(레이드와 같은 길, 새 말 J·Z·Q·E), 들어가기 `arena.ts` `enterCo`, 단추 `main.ts` `coRow`. 두 폰 시험 `tests/unit/coop.test.ts`(일꾼 둘), 브라우저 `tests/e2e/coop.test.ts`. 사진 `set=family`.
- **260 시즌 타워**: 달마다 적의 힘·더 센 카드가 바뀌는 한 번에 오르는 타워. 표 `data/season.ts`, 진행 `game/season.ts`, 창 `main.ts` `seasonCard`·`seasonHud`. 시뮬 `tests/sim/season.ts`, 사진 `set=chal mode=season`.
- **259 스킬 갈래**: 스킬마다 둘 중 하나, 쓸수록 숙련 5단계. 표 `data/branch.ts`, 입히기 `state.ts` `mySkills`, 창 `main.ts` `brBox`. 사진 `set=branch`.
- **258 들판에서 만나는 일**: 골드 미믹·떨어진 별·떠돌이 페들러. 수치 `data/roam.ts`, 진행 `game/roam.ts`, 몸 `render3d/roam3d.ts`(고치면 다시 굽기). 사진 `set=roam`.
- **257 이모탈 장비**: Lv 700 단계(`imm*`). 고칠 곳 목록은 `git show --stat` 이 커밋. 그림은 set=bake mode=gear-imm → `hiicons.py`, 활·지팡이는 set=stick mode=icons,only-immb → `packicons_wep.py`.
- **256 드래곤 본야드**: Lv 700 사냥터(구역 64·보스 모르디락스). 정의 `defs.ts` `hiLo: 700`, 땅 모양 `map.ts` `BYD`, 몸 `boneyard3d.ts`(고치면 다시 굽기), 공격 `game/high.ts`. 사진 `set=high mode=new,…`.
- **253 7부 끝까지**: 메인 퀘스트를 중간에 끼울 때는 `add: true` 와 `src/data/questfix.ts`(옛 저장 번호 옮기기). 말 `say`, 엔딩 `P.end9`. 사진 `set=story`.

## 새 일 20개 묶음 (236~249, 6~19번 끝. 20번 직업 사진은 얼굴이 다 들어온 뒤)
사용자 12-31 "알아서 순서대로 진행하고 기준에 못미치면 다시 수정보완해 끝나면 다음10개 만들고 이과정을 반복해". 하나 = 설계 문서 하나 = PR 하나. 순서: 6 레전드(236) → 7 변신 소리·연출 → 8 무기 종류별 특기 → 9 새 활·지팡이 → 10 변신 도감 → 11 변신 전용 스킬 → 12 아우라 끄기·약하게 → 13 Lv 600~700 사냥터·보스 → 14 첨탑 210층 → 15 Lv 650 장비 → 16 도전 던전 → 17 보스 연속전 → 18 탈것 → 19 가족 대전. 1~5(얼굴·남자 캐릭터)와 20(직업 사진)은 다른 스레드·뒤에.
- 이 환경에는 node_modules 가 없음: 로직은 `node tests/sim/*.ts`, 화면 시험은 `tools/fulltest.sh run` → `see`, 사진은 `Screenshots`. PR 은 초안(draft)으로 열어 단위 시험을 돌리고, 전체가 통과하면 병합.
- **6 레전드(236)**: `src/data/legend.ts` 표, `src/game/legend.ts` 만남·공격·보상. 난이도 `node tests/sim/legend.ts`.
- **7 변신 등장(237)**: 때 `src/data/arrive.ts`, 그림 `src/render3d/arrive3d.ts`, 소리 `sfx.ts` `arriveCues`. 사진 `Screenshots` `set=morph` `mode=arr`.
- **8 무기 특기(238)**: 표 `src/data/trait.ts`, 셈 `state.ts` `strike`·`parry`, 그림 `trait3d.ts`. 재기 `node tests/sim/trait.ts`.
- **9 활·지팡이 세 모양(239)**: 장비의 `s`(l·m·h), 이름표 `heft.ts` `wepLook`(id~모양). 새 무기를 넣으면 `set=stick mode=icons` 로 모양 그림도 구울 것.
- **10 변신 도감(240)**: 표 `src/data/formdex.ts`, 받기 `src/game/formdex.ts`, 돌려 보기는 `scene3d.ts` `stageForm`(창 `fdv`). 사진 `set=stick` `mode=dex`.
- **11 변신 전용 스킬(241)**: 표 `src/data/formskill.ts`, `state.ts` `useFormSkill`, 그림 `formskill3d.ts`, 단추 `#bForm`. 사진 `set=stick` `mode=fsk`.
- **12 아우라 설정(242)**: `P.opt.aura` 2·1·0, `formaura3d.ts` `dimAura`·`dimArm`.
- **13 크로노 루인스(243)**: Lv 600~700 사냥터(구역 63·보스 크로노바스), 정의 `src/data/high.ts`·`defs.ts`. 사진 `set=high`.
- **14 엠버 타워 210층(244)**: 181~210층은 고레벨 사냥터 식구가 층 레벨로. 표 `src/data/tower.ts`.
- **15 에온 장비(245)**: Lv 650 무기·갑옷·세트 `aeo`. 새 장비를 넣으면 `set=bake mode=gear-<세트>` → `hiicons.py`, 활·지팡이 모양 그림은 `set=stick mode=icons`.
- **16 엠버 크루서블(246)**: 표 `src/data/trial.ts`(짐·은총), 진행 `src/game/trial.ts`. 재기 `node tests/sim/trial.ts`. 사진 `set=chal mode=trial`.
- **17 챔피언 건틀릿(247)**: 표 `src/data/rush.ts`, 진행 `src/game/rush.ts`. 재기 `node tests/sim/rush.ts`. 사진 `set=chal mode=rush`.
- **18 스티드(248)**: 표 `src/data/steed.ts`, 몸 `steed3d.ts`(코드로 깎음), 앉기 `ride3d.ts`. 사진 `set=steed`.
- **19 가족 대전(249)**: 표 `src/data/duel.ts`(직업 보정), 진행·말 `src/game/duel.ts`. 재기 `node tests/sim/duel.ts`. 사진 `set=chal mode=duel`.

## 사람 같은 변신 21종과 무기 빠르기 (235, 3D v198, 끝. 얼굴 셋만 바꿔 넣으면 됨)
사용자 12-30 "이대로 좋아", "나머지 캐릭터별 변신도 다 만들어", "성별 따라가게 해", "알아서 좀 해봐", 12-31 "한번더 점검하고 올려". 설계·이름·표는 `docs/design/235-human-forms.md`.
- **끝**: 몸·갑옷 37벌(남자 16 · 여자 21), 아우라, 낀 무기 보이기, 칼·활·지팡이 종류별 빠르기, 새 이름 21개, 변신 소리, 변신 창 그림(남녀).
- **얼굴**: 여자 엘프는 엘프 얼굴(250). 여자 기사·군주는 지금 마법사 얼굴을 빌려 씀. 제 얼굴이 main 에 오를 때마다(엘프는 끝, 여자 기사 1-1, 여자 군주 1-2 변환 예약) `formbody3d.ts` 의 `MF` 를 그 직업 것으로 바꾸고, `forms.ts` 머리카락 빛깔을 맞춰 굽고, `Screenshots` `set=formpics` 로 변신 창 그림을 다시 찍음.
- **남자 엘프 6종**은 만들어 둠(남자 엘프가 `looks.ts` `SEXES` 에 들어오면 저절로 쓰임), **남자 마법사 5종**은 그때 만듦.
- 쓰지 않게 된 예전 변신 몸 21벌(`src/assets/forms` 약 12.6MB)은 지우지 않았음: 게임이 받지 않지만 `tools/shots/humans.ts` 가 나란히 찍을 때 씀. 필요 없으면 몸 코드와 함께 정리.

## 떨어지던 시험 214·216 (235, 3D v197, 끝)
- 214 는 크롬 153 비밀 창 문제라 보통 창으로 엶(`helpers.ts` `profile()`). 파일 표를 쓰는 시험을 더할 때도 이것으로.
- 216 은 가족 방 창이 가족의 자리·자리 비움에 바로 바뀌지 않던 게임 문제를 고침(`main.ts` `mateSigOf`). 느린 시험 컴퓨터에서는 그림만 덜 그림(`room.test.ts` `thin`).

## 휴식 보상 · 물건 이름 · 마법사 치마 (232~234, 3D v196, 끝)
사용자 12-30 "셋 다 해".
- **232 휴식 보상**: 50%·12시간(`balance.ts` `OFFLINE`), 다른 앱을 보거나 화면이 꺼졌던 시간도 침(`state.ts` `RUN`, `progress.ts` `wake`). 10분 안 되면 창 없이 한 줄로. 레벨별로 오르는 표는 `docs/design/232-rest-reward.md`. Lv 1~20 은 12시간에 8~12레벨이라 빠름: 비율을 바꿀지는 사용자 답을 기다림.
- **233 이름**: 물약은 포션, 주문서는 스크롤, 재료·유물도 외국식(표 `233-item-names.md`). 새 물건을 더하면 같은 끝말로. 옛 이름은 단위 시험 `names` 가 막음.
- **234 마법사 치마 뒤**: 찢긴 가닥을 떼고 천 한 장으로(`tools/art/k3d/face/mageskirt.py`). 남자 마법사 몸이 오면 그 몸에는 쓰지 않음(230 의 몸 전용).

## 남녀 모습 8종 (231, 3D v194~, 하는 중)
사용자 12-30 "캐릭터 4종 성별분리해서 총 8종" → "넷 다 이어서 해". 설계·프롬프트·변환 차례는 `docs/design/231-two-genders.md`.
- **끝(v194)**: 직업 고르기의 「남자·여자」, 설정 → 캐릭터 → 「모습」, 여자 기사·군주 몸(코드, `src/render3d/fem3d.ts`). 규칙은 `src/data/looks.ts` 한 곳.
- **끝(v195)**: 투구를 써도 멀리서 남녀가 갈리게(긴 속치마·말총·모은 자세), 얼굴이 드러나는 여자 투구는 얼굴 파일이 들어오면 저절로 켜짐.
- **다음**: 변환 6번(1-1 ~ 1-6 예약, 입력 그림 6장은 끝) → 여자 기사·군주 투구 벗기 → 남자 엘프 → 남자 마법사.
- 새 갑옷을 더하면 여자 몸은 저절로 생김. 주인공 몸 이름을 볼 때 `'knight2'` 와 바로 견주지 말고 `isCoded`(models3d) 를 쓸 것.

## 지난 이어받기 (2026-12-30, 3D v193) — 옛 기록, 맨 위 절이 우선
사용자 12-30 06:56 "마법사 얼굴부터 해". 12-26~28 은 클로드 코드 세션 "작업완료"가 v185~v192(설계 문서 211~229)를 했고, 그 세션이 주간 사용 한도로 멈춘 뒤 **지금은 Duet 의 잿빛왕관 채널에서 이어서 하는 중**. 하다 만 코드는 없음. 두 쪽이 같은 코드를 동시에 고치지 않음.

**지금 판**: 3D v193. 게임 https://leetiger12a-spec.github.io/ashen-crown/ . 마지막에 끝난 일은 마법사 얼굴(`docs/design/230-mage-face.md`).

**얼굴 넷**: 기사(222)·군주(229)·마법사(230)·엘프(250) 모두 끝.
- 입력 그림 `archer_head_in.png` 과 점검 도구 `headprep.py` 는 가지 `art/heads` 에 준비됨. **이 가지는 지우지 않음.**
- 변환은 허깅페이스 무료 한도로 하루 한 번쯤. 마지막으로 쓴 때는 **12-30 06:58(한국)**, 다음은 그로부터 24시간 뒤. 값은 seed 42 / 1024 / 100000 / 1024(셋 다 이 값으로 성공).
- **Duet 환경에서는 결과 파일 주소(`*.hf.space`)가 막혀 있음**: 변환은 되지만 내려받지 못함. 마법사 때는 사용자 승인(12-30 07:00 "받아 오게 해")을 받아 클로드 코드 세션이 가지 `xfer/mage-head` 로 올려 줌. 가지 `xfer/glb` 에는 올리지 않음(Hookup 이 돎).
- 엘프는 머리카락이 드러나는 몸. 마법사처럼 몸 GLB 를 다시 쓰는 `tools/art/k3d/face/mage.py` 방식(파이썬만)을 고쳐 쓰는 것이 빠름.
- 엘프까지 끝나면 `docs/design/192-class-photos.md` "다시 찍을 장면"의 남은 것(엘프 얼굴·직업 고르기 그림).

**가지와 PR**: 열린 PR 은 #77(`chore/allow-readonly`, 12-09, 권한 설정, 게임과 무관) 하나. 쓰는 가지는 `art/heads`(얼굴)·`xfer/mage-head`(마법사 변환 원본)·`shots`(자동 사진)뿐이고, 나머지 `feat/*`·`claude/*` 는 끝난 가지(이 환경에서 지울 수 없음, 사용자가 GitHub 에서).

**시험과 배포**
- 고치는 중: `npm run test:unit`, 자동 사냥은 `npm run test:auto`. 배포 직전 한 번: 전체 화면 시험. 브라우저가 없는 환경이면 가지를 올리고 `E2E one` 을 묶음으로 동시에 돌림(`gh api -X POST repos/leetiger12a-spec/ashen-crown/actions/workflows/e2e-one.yml/dispatches -f ref=<가지> -f 'inputs[pattern]=^2' -f 'inputs[file]=game.test.ts'`, 3D 는 `view3d.test.ts`). `Nightly full test` 는 가지에서 눌러도 main 을 시험하니 주의.
- 배포: `tools/gh.sh pr` → 시험 통과하면 저절로 병합·배포(`hold` 라벨이면 멈춤). 화면을 바꾸면 `scene3d.ts` `V3D` 를 올림.
- 배포 뒤: 가지 `shots` 의 자동 사진 확인(`git fetch origin shots && git show FETCH_HEAD:3_blade_e7.png > /tmp/x.png`). 매일 01:00 전체 시험 결과는 통과해도 한 줄로 알림.

**사용자 규칙**
- 한국어로 짧게, 결론부터. 끝났거나 막혔을 때만 보고. 걸리는 시간을 짐작해 말하지 않음. 사실과 추정을 나눔. 보고 끝에 게임 링크.
- 새 이름은 외국식 판타지(한자식 칭호 아님). 변신은 두 발로 선 새 몸, 색만 바꾼 것은 새것이 아님, 레벨이 높을수록 멋있게.
- 태블릿 화질·속도 작업은 접음(다시 꺼내지 않음). 유료 결제 없음. 저장 데이터를 지우지 않음(Stickhero 와 주소가 같아 사이트 데이터도).
- 새 콘텐츠 뒤에는 유지·고침·빼기를 여쭘. 파일·문서를 따로 만들거나 돈이 드는 일은 먼저 여쭘.
- 토큰 절약: 필요한 부분만 읽기, 고치는 중엔 관련 시험만, 전체 시험은 배포 직전 한 번, 같은 실패 2번이면 멈추고 원인부터, 로그·사진은 필요한 부분만. 정확도·안전 확인은 줄이지 않음.

## 누른 자리 근처 자동 사냥 · 보스가 없을 때 (210, 3D v184, 2026-12-26)
- 사용자 12-26 "오토버튼 누르면 근처에서 계속 …이상한데로 자꾸 간다", "보스 …없으면 캐릭터가 멍을 때림". 자리 `camp` 는 누른 곳(손으로 옮기면 옮긴 곳)이고 잡아도 옮기지 않음. 찾기 `campHunt`, 보스 기다리기 `lostMon`, 포털은 `ride`·손 이동만. 까닭·측정 `docs/design/210-auto-near.md`.
- 시험 `tests/sim/near.test.ts`(`npm run test:auto`), 다시 재기 `node tests/sim/near.ts`(MIN·LV·CLASS·Z·SEED).

## 화면 글자·단추 겹침 (209, 3D v183, 2026-12-26)
- 사용자 12-26 "글자 UI겹침 체크". 왼쪽은 상태 → 퀘스트 → 알림을 쌓고(`.left`), 가운데 위는 상태창과 메뉴 사이 빈 칸 안에서만(`.tc`), 스킬 자리는 `--su`. 표와 까닭 `docs/design/209-hud-overlap.md`, 모양 `style.css` 맨 끝 209.
- 늘 떠 있는 것을 화면에 더하면 `tests/ui/hudlap.ts` `box(...)` 에 한 줄. 시험 e2e `209`. 다시 재기·사진: `Screenshots` `set=hud`, `mode=lap,pic`.

## 고레벨 구간 Lv 250~600+ (208, 3D v182, 2026-12-26)
- 사용자 12-25 "나 지금 레벨이 496이야" → "600까지 시작". 배포 ① 사냥터 셋·보스 셋·장비 일곱 단계, ② 변신 일곱(몸 `src/render3d/hiform3d.ts`, 이동 +36~50%·공속 +25~40%). 설계·측정 `docs/design/208-high-level.md`.
- 내 레벨을 따라 세짐: `src/data/high.ts`(`HI` 지수, `TIERS`, 드롭) → `state.ts` `hiSync`. `MonDef.hi` 가 있는 몬스터만. 보스 공격 `src/game/high.ts`. 땅 `src/render3d/hiland3d.ts`, 몸 `himob3d.ts`·`hiboss3d.ts`.
- 몸을 고치면 `node tools/art/k3d/hiforms.ts` 로 다시 굽기(`src/assets/hi/`). 난이도 `node tests/sim/high.ts`(WHAT=field,boss,depth,hard · LV · GEAR=old,fit · NOBOSS=1 · SD=씨앗), 사진 `Screenshots` `set=high`, `mode=land,mobs,boss,gear,phone`.
- 새 단계를 더할 때(Lv 650~): `TIERS`·`IDS`, `defs.ts` 장비 4개, `content.ts` 컬렉션 2칸(뒤에만)·세트 1개, 모양 `sword3d`·`armor3d`·`outfit3d`·`stick3d`.

## 첫 화면들 (205, 3D v179, 2026-12-25)
- 사용자 12-25 "잿빛왕관 초기화면들 좀 멋있게 만들어봐". 불러오기(그림 켜 여섯이 깊이마다 움직임) · 캐릭터 선택(내 장비를 입은 3D 캐릭터 무대) · 직업 선택(직업마다 다른 무대) · 휴식 보상 창을 한 벌로. 설계 `docs/design/205-title-screens.md`.
- 그림 `tools/art/title_layers.py`, 무대 `src/render3d/stage3d.ts`, 입히기·동작 `scene3d.ts` `showStage`·`stageTick`, 모양 `style.css` 맨 끝 205. 누르고 시작하는 단계는 일부러 없음.
- 얼굴 모델이 바뀌면 캐릭터·직업 선택은 저절로 바뀜. 불러오기의 네 직업은 뒷모습이라 다시 찍지 않아도 됨. 새 직업을 더하면 `THEME`(stagelook)·`SHOW`(main)에 한 칸.
- 다듬을 때: `Screenshots` 를 `set=title`, `mode=load,slot,cls,off,small,lite,ms` 로.

## 게임 속 이름 외국식 (204, 3D v177·v180, 2026-12-26)
- 사용자 12-25 "몬스터 npc이름도 좀 외국식으로 지어봐". 규칙과 옛 이름 → 새 이름 표 `docs/design/204-foreign-names.md`. 보스 고유 이름은 그대로, 꾸밈말만 바꿈.
- 새 몬스터를 더할 때: 영어식 두 낱말(앞 지역·속성, 뒤 종류), 이름을 글에 쓸 때 조사는 `data/josa.ts`. 겹침·옛 이름·조사는 단위 시험 `names` 가 봄.
- 같은 날 "다 바꿔" → 지역·장비·세트·컬렉션·인형·동료 이름도 바꿈(표는 같은 문서). 새 장비는 소드·아머·링·펜던트로 끝낼 것(엘프 보우·튜닉, 마법사 스태프·로브로 저절로 바뀜), 이동 문은 「지역 이름 + 로」. 사진: `Screenshots` `set=names`.

## 화면 켜 두기 (203, 3D v176, 2026-12-25)
- 사용자 12-25 "크롬으로 설치한 거 시간지나면 화면 자꾸 꺼진다". 게임이 보이는 동안 휴대폰 자동 꺼짐을 막음: `src/game/awake.ts`(5초마다·터치·돌아올 때 다시 켬), 설정 「화면 켜 두기」, 이 기기에만 저장(`ac.awake`). 설계 `docs/design/203-screen-awake.md`.
- 오래 켜 두기 메모리는 `Screenshots` `set=soak` 으로 잼.

## 변신 4종을 두 발로 (201-변신, 3D v175, 2026-12-25)
- 사용자 12-25 "변신모습은 서 있는 모습이야지 4발동물은 아니지" → Lv 85·140·165·245 몸을 다시 만듦(`astral3d`·`ophan3d`·`terra3d`·`kyubi3d`). **변신은 두 발로 선 모습만**, 단위 시험 forms3d 가 지킴. 두 발 걸음 도구 `formlimb3d.ts` `stride`. 배율·소리는 그대로. 이름은 같은 날 새로 지음(`FORMS` 의 `n`, 조사는 `src/data/josa.ts`).

## 창 글 줄이기 (202, 3D v174, 2026-12-25)
- 사용자 12-25 "UI UX 설명이 너무 많아". 창에는 이름·숫자·단추만. 설명은 `src/data/tips.ts` `TIPS` 에 쓰고 `src/main.ts` 의 `hd`·`qm`+`tip`·`tl` 로 연다. 보상·비용은 `rc`·`xg`·`both`·`rwt`, 긴 목록은 `fold`. 규칙·전후 글자 수 `docs/design/202-less-text.md`.
- 새 창·새 콘텐츠를 더할 때: 문장은 `TIPS` 에 한 칸, 도움말 콘텐츠 탭은 `HELP_CONT` 에 이름표. 창 코드에 26자 넘는 문장이나 36자 넘는 알림이 있으면 단위 시험 202 가 막음.
- 다듬을 때: `Screenshots` 를 `set=words`, `mode=w|h|low|long`(가로·세로·Lv 12·긴 창 끝까지)로. 창 목록·글자 수 상한 `tests/ui/panes.ts`.

## 변신 14종 새 몸 (201-변신, 3D v173, 2026-12-25)
- 사용자 12-25 "색만 바꾼다고 변신인가" → "이대로 진행하는데 레벨 높은 변신일수록 멋있어야 되고 …". 변신마다 전용 몸 14개(코드 조각, 구운 것은 `src/assets/forms/`). 표 `src/render3d/formbody3d.ts` `FORM_BODY`·`BODIES`, 도구 `formkit3d.ts`·`formlimb3d.ts`, 설계·배율·측정 `docs/design/201-form-bodies.md`.
- 몸을 고치면 `node tools/art/k3d/forms.ts src/assets/forms <몸>` 으로 다시 굽기(단위 시험이 옛 것이면 알려 줌). 크기는 `BODIES` 의 `k`.
- 새 변신을 더할 때: `FORMS`(앞 변신보다 낮은 값이 없게, 시험이 지킴) → 몸 → `FORM_BODY` → `FORM_CARVE` → `audio/kind.ts` `FORM_SND`. 몸 이름은 몬스터 열쇠와 겹치지 않게.
- 난이도 `node tests/sim/form.ts`(브라우저 없이), 사진 `Screenshots` `set=forms`, `mode=line`(레벨 순서)·near·far·act·sil·night·phone·ms.

## 세트 문양 (201, 3D v172, 2026-12-25)
- 사용자 12-25 "3 4 7 8 도해"의 3번. 세트 4개를 맞추면 발밑에 세트마다 다른 문양. 모양 `src/render3d/setmark.ts`(25개 `M`, 표 `LOOK`), 그리기 `setmark3d.ts`(단계 `TIER`, 옅어지는 정도 `MARK`), 설계 `docs/design/201-set-mark.md`.
- 새 세트는 적을 것이 없음(갑옷 문장 또는 이름에서 저절로). 꼭 맞는 그림을 주려면 `M` 에 그림, `LOOK` 에 한 칸. 다른 세트와 비슷하면 단위 시험 201 이 막음.
- 발밑에 새 마법진을 더하면 `Shapes.disk('rune'|'warn')` 로: 그동안 문양이 저절로 옅어짐. 다듬을 때: `Screenshots` 를 `set=setmark`, `mode=all|cls:knight|more|phone|ms` 로.

## 잿불 첨탑 180층 (200, 3D v171, 2026-12-25)
- 사용자 12-25 "3 4 7 8 도해"의 7번. 수치 `balance.ts` `TOWER`(`hi`·`hiLv`·`hiHp`·`hiAtk`·`again`)·`TOWER_TOP2`, 로직 `arena.ts`, 설계·측정 `docs/design/200-tower180.md`. 150층 날짜·기록은 `P.tower.top`·`rec`, 180층은 `top2`·`rec2`.
- 난이도는 `node tests/sim/tower.ts`(브라우저 없이, `SET=bare,mid,full FLOORS= N= LV=`)로 잼. 사진은 `Screenshots` `set=tower`.
- 층을 더 늘릴 때: `TOWER.floors` 만 올리면 정상 보상이 그 층으로 옮겨 감 → 180층 날짜·기록(`top2`)을 어떻게 이을지 먼저 정할 것.

## 변신 연출 (199, 3D v170, 2026-12-25)
- 사용자 12-25 "3 4 7 8 도해"의 4번. 차례와 모양 `src/render3d/morph3d.ts`, 몸 바꿔 끼우기 `scene3d.ts` `updForm`, 설계 `docs/design/199-transform-fx.md`.
- 빛깔·재질·크기를 변신할 몸에서 읽으므로 `FORMS` 에 변신을 더해도 연출은 손댈 것이 없음(몬스터 색표와 `audio/kind.ts` 의 재질만 맞으면 됨).
- 다듬을 때: `Screenshots` 를 `set=morph`, `mode=in`(out·swap·night·cls·hold·ms, 따로)으로. 모습 목록도 `FORMS` 에서 읽음. 거인·섬뿌리 거인이 팔을 벌리는 것은 원래 대기 동작.

## 23장과 Lv 245 변신·인형 (198, 3D v169, 2026-12-25)
- 사용자 12-25 "3 4 7 8 도해"의 8번. 설계·수치·측정 `docs/design/198-region23.md`. 구역 58·59(행 1940~1999, `G27`), 보스 헤스린, 퀘스트 161~167, 변신·인형 키 `dusk`.
- 다음 지역(24장)을 더할 때: `H`·`G28`, 구역 60·61 을 맨 뒤에, `region23()` 방식 그대로. 7부 엔딩은 253.
- 임시 그림: 반지·목걸이·판금 아이콘은 앞 장 그림의 색을 바꾼 것(입은 모습은 새 3D). 검·활·지팡이 아이콘은 새 3D 를 찍은 것(`Screenshots` `set=region23 mode=icons` → `ONLY=hesb python3 tools/art/packicons_wep.py <폴더>`).
- 다듬을 때: `Screenshots` 를 `set=region23`, `mode=land|mobs|boss|form|gear|icons|ms`(쉼표로 여러 개)로.

## 바닥 전리품 입체·빛기둥 (195, 3D v168, 2026-12-25)
- 사용자 12-25 "1·2번만 먼저"의 2번. 모양 `src/render3d/lootgeo3d.ts`(종류별 모양 + 색, `geo.worker` 에서 지음), 움직임·빛 `src/render3d/loot3d.ts`(같은 모양은 한 번에 그림). 설계 `docs/design/195-ground-loot.md`.
- 빛기둥은 영웅·전설 장비만(`PILLAR_G`). 새 아이템을 더하면: 물약은 `POT`, 주문서는 `SCR` 에 한 칸(없으면 둥근 병), 무기·갑옷·반지·목걸이는 자동.
- 다듬을 때: `Screenshots` 를 `set=loot`, `mode=kinds,grades,cls,phone,fall,ms` 로. 여러 작업이 shots 브랜치를 같이 써서 덮일 수 있음 → 실행 기록의 커밋 번호로 받으면 됨.

## 치명타 멈춤·연속 처치 (197, 3D v167, 2026-12-25)
- 사용자 12-25 "1 2 진동은 빼고". 치명타 때 게임이 이미 서 있던 시간(`feel.stop`)에 그림도 세움(`src/render3d/critstop.ts`). 연속 처치는 보여 주기만(`src/game/streak.ts` 값, `streakfx3d.ts` 불길, `main.ts` `streakHud` 숫자). 설계 `docs/design/197-crit-streak.md`.
- 진동은 넣지 않음(사용자). 끄는 곳은 「연출 줄이기」. 다듬을 때: `Screenshots` 를 `set=streak`, `mode=crit`(tier·hud·auto·ms)로.

## 갑옷 강화 빛 (196, 3D v165, 2026-12-25)
- 사용자 12-25 "1·2번만 먼저"의 1번. 색은 무기 빛과 같은 표(`enchtier.ts`), 갑옷 세기는 같은 파일의 `armGlow`, 그리기 `src/render3d/armglow3d.ts`, 설계 `docs/design/196-armor-glow.md`.
- 겉면은 입은 갑옷 재질에 이어 붙임(`ArmFx.light`): 주인공 몸·방패·장식 재질을 새로 만드는 곳을 더하면 거기서도 불러야 빛남. 발밑 고리는 변신 중에만.
- 다듬을 때: `Screenshots` 를 `set=armor`, `mode=knight:fast`(직업마다 따로, `:fast` 를 빼면 뒷모습·쓰러짐·변신·속도까지)로. 사진이 덮였으면 실행 기록의 `shots -> shots` 줄에 있는 커밋으로 받음.

## 강화 성공·증발 연출 (194, 3D v164, 2026-12-25)
- 사용자 12-25 "강화 성공 연출 해". 그리기 `src/render3d/enchfx3d.ts`, 색·크기는 `enchtier.ts` 의 `burstOf`(무기 빛 단계표에서 읽음 → 빛 색을 바꾸면 성공 연출·숫자·메시지 이름까지 같이 바뀜). 설계 `docs/design/194-enchant-burst.md`.
- 강화 주문서를 고르면 주인공이 가방 창 옆에 보이게 화면을 옆으로 밂(`main.ts` `encView` → `scene3d.side`). 증발하면 손의 무기 그림도 사라짐.
- 다듬을 때: `Screenshots` 를 `set=enchant`, `mode=knight`(archer·mage·lord·panel·ms)로. 소리는 바꾸지 않음.

## 무기 강화 빛 (193, 3D v161, 2026-12-25)
- 사용자 12-25 "무기강화이펙트 진행해"로 다시 만듦(예전 "손대기 금지"는 풀림). 단계표 `src/render3d/enchtier.ts`, 그리기 `src/render3d/enchant3d.ts`, 설계 `docs/design/193-weapon-glow.md`.
- +15 는 12-25 사용자 "+15 색 바꿔"로 청록 ↔ 분홍 오로라(v163, 단계표 `two`).
- 다듬을 때: 단계표 숫자만 고치고 `Screenshots` 를 `set=glow`, `mode=knight:fast`(직업마다 따로)로 돌려 shots 브랜치 사진으로 확인. 여러 개를 같은 순간에 끝나게 돌리면 나중 것이 앞 사진을 덮음.

## 지난 이어받기 (2026-12-25, 3D v160) — 옛 기록, 맨 위 절이 우선
사용자 12-25: "여기까지하고 듀엣에서 할게" → Duet 에서 "이어받자". v160 은 Duet 이 올렸고, 하다 만 코드는 없음. 어느 쪽이 이어받아도 아래 "남은 순서"의 다음 칸부터(동시에 하지 않음).
- **배포된 판**: v160(PR #406, main `985deff`). 설정 → 3D 화질에 「가장 빠르게」(3D 해상도 절반, 직접 고를 때만). 기본 화질은 그대로.
- **확인한 것**: 병합 전 자동 사냥 시험과 화면 시험 157개(`E2E one` 을 `inputs[pattern]` 으로 11묶음 동시에), 병합 뒤 `Nightly full test` 7묶음(단위 395개, 브라우저 시험 174개 전부 통과. 3D 전용 묶음과 `192 가장 빠르게` 포함). 배포된 주소의 설정에서 「가장 빠르게」까지 눌러 켜짐을 봄. Duet 브라우저는 3D 가 안 켜져 2D 로 열리므로, 해상도가 절반이 되는지는 3D 시험 `192 가장 빠르게` 로 확인.
- **시험 메모**: `E2E one` 은 기본이 `game.test.ts`, 3D 시험은 `inputs[file]=view3d.test.ts` 로 가지에서도 돌릴 수 있음(194)(Duet 는 node_modules 없음).
- **태블릿은 접음**(사용자 12-25 "그냥 접자 태블릿은"): 속도 재기와 화질 작업을 하지 않음, 먼저 다시 꺼내지 말 것. 이미 있는 「가장 빠르게」 설정은 그대로 둠. 지난 기록은 `docs/design/190-qa-tablet.md`.
- **끝난 것(12-25, Duet)**: 191 휴식 보상이 사라지던 버그(PR #408, 배포·밤 시험 7묶음 통과, 배포 주소에서도 확인), 192 직업 4종 촬영과 어색한 곳 7가지 고침(PR #410, 3D v162, `docs/design/192-class-photos.md`).
- **남은 순서**: ① 얼굴 3개(아래 예약) → ② 얼굴이 바뀐 직업만 얼굴 장면 다시 찍기(192 의 "다시 찍을 장면") + 192 의 "고치지 않고 남긴 것" 다시 보기.
- **얼굴 3개**: 마법사 변환은 **12-26 06:48(한국)**에 클로드 코드 세션 예약(`trig_014GEuiKnizChYCfi5fuvWyH`)이 자동으로 함. 허깅페이스 무료 한도는 하루 한 번이라 **Duet 은 이 한도를 쓰지 말 것**. 그 뒤 엘프 → 군주. 컨셉은 배경을 지워 저장소에 올린 뒤 변환(12-25 는 배경 테두리 때문에 네모 상자가 됨).

## 지금 상태 (2026-12-24)
- 게임은 23개 지역(구역 표는 `src/data/defs.ts` `ZN`) + 지하던전 7층(구역 49~55), 3D v160. 3D 를 이어가려면 `docs/design/00-3d-code-plan.md` 의 "인수인계" 절만 읽으면 됨.
- 남은 3D 일: 얼굴 3개(마법사·엘프·군주, 허깅페이스 무료 한도로 하루 1개 예약). **몫 나누기 없음**: 이 세션과 Duet 은 동시에 하지 않고 서로 이어받아 작업(사용자 12-24). 이어받는 쪽은 아래 "지금 순서"의 다음 칸부터.
- **지금 순서**(174 기획, 사용자 승인 12-24): ① 지하던전 1~3층(175, 끝) → ② 4~7층과 3·5·7층 보스(176·177, 끝) → ③ 영혼석(178, 끝) → ④ 용병단 「잿불 깃발」(179, 끝) → ⑤ 대형 용 레이드 「잠든 산 바르고스」(180, 끝) → ⑥ 공성전 「로웬 성」(181, 끝) → ⑦ 일곱 봉인의 지하묘지(182, 끝) → ⑧ 새 콘텐츠 보상 측정(183, 끝) → **다음: ⑨** 얼굴 3개. ⑩ 직업 4종 촬영은 먼저 끝(192), 얼굴 장면만 남음. 리니지는 구조·느낌만, 이름·그림·지도·숫자는 모두 새로.
- 최근 기록: 167 좁은 물, 168 전체 점검(막힌 입구 3곳), 169 첫 등장·전투 끊김과 사냥터 점검, 170 보스 등장·쓰러짐 연출, 171 첫 방문 멈춤·그리는 양·끊김 기록, 172 후반 갑옷·보스 공격 예고·보스 소리, 173 스킬 효과·몬스터 쓰러짐·설원 무게·변신·절약 화질, 174 오마주 기획, 175 지하던전 1~3층, 176 지하던전 4·5층과 층 보스 2명, 177 지하던전 6·7층과 7층 보스, 178 영혼석 3색 10단계, 179 용병단 「잿불 깃발」, 180 용 레이드 「잠든 산 바르고스」. 181 공성전 「로웬 성」(지도 H 1880, 구역 56), 182 일곱 봉인의 지하묘지(지도 H 1940, 구역 57), 183 보상 균형 측정과 자동 사냥 고침, 184 사냥터 바로 이동·스킬 칸 바꾸기, 186 직업별 새 스킬 16개, 187 스킬 소리 22개·추천 배치·휴대폰 스킬 창. 189 가볍게 화질·하얀 화면 복구·두 창 저장(태블릿). 190 제3자 검사 반영·땅 굽기·가벼운 무늬 계산(태블릿).
- 배포 확인: 병합 → GitHub Pages 배포 → `nightly` 7묶음. 아래 옛 절의 3D 변환 예약·아이콘 예약은 끝났거나 바뀐 것이니 따라 하지 말 것.

## Duet 진행 (2026-12-17~)
- 60 14장 운해의 계단·고리의 정점 Lv 150~160 + 4부 1막 엔딩(`docs/design/60-region14.md`). 15장을 더할 때는 13장 방식 + `G15`→`G16`, `END5` 다음 `END6`.
- 61 마법사 재측정 → 62 원거리 사냥 피해 ×0.85(`HUNT.rangedHunt`, 사용자 "1"). 엘프 119→108·마법사 124→112(기사 100). 브라우저 sim 은 GitHub `Hunt sim`(`.github/workflows/sim.yml`)으로.
- 63 휴대폰 스킬 단추(칸 바꾸기 버그·겹침). 4번 저장 내보내기는 이미 있음(42·44). 다음 10개-5 남은 것: 5·6·7·8·10(사용자 12-17 "할수있는거 일단진행", 2번 3D 는 예약 몫).
- 64 5번 그래픽 품질 이미 있음 + 6번 측정표 메모리 칸·Metrics 워크플로, 65 7번 레이드 세라핀(조정 없음)·Boss sim 워크플로. 남은 것: 8·10 + 사용자 추가 요청(칼·활·마법 효과음, 마법 이펙트).
- 66 13장 소품, 67 칼·활·마법 소리·마법 이펙트(사용자 추가 요청). 다음 10개-5 끝(2번 13장 3D 는 클로드 코드 세션 예약 몫). 다음 제안 `docs/design/00-next10-6.md`(사용자 승인 전, #1 15장 Lv160~170).
- 다음 10개-6(`docs/design/00-next10-6.md`, 사용자 12-17 22:12 "그 순서대로"): 68 봉화 보스(정해진 시각 필드 보스) · 69 황혼 사냥터(하루 시간 한도) · 70 첨탑 120층·10층마다 수호자(혼자, 체력 ×0.6)·층 이동 부적 · 71 별빛 주문서(+1~3, 기존 축복=보호는 그대로, 저주 없음) · 72 마법인형 4종(능력치 %만) · 73 변신 5종(몬스터 모델 재사용) · 74 15장 떠도는 하늘섬·먼 땅의 관문 Lv 160~170, 보스 이세른, 4부 2막 시작(엔딩 창 없음) · 75 기사·군주·엘프 스킬 이펙트(SK.col 빛깔·범위). 9 NPC 용병단은 보류("나중에 온라인할때").
- 16장을 더할 때: 74 방식(`H`·`G17`, zone 35·36, `region16()`, 포털은 `ISEREN_BOSS` 옆, `TIER` 19단계, BAND16). 4부 2막 엔딩은 16장 이후 정하기.
- 브랜치 전용 시험 워크플로: `E2E one`(e2e-one.yml, PATTERN 고쳐 푸시), `Arena sim`(arenasim.yml, 첨탑 층·직업), `Boss sim`, `Hunt sim`. Duet 는 node_modules 없음 → 3D 단위 시험 14개는 로컬에서 실패가 기준(95 통과).
- 다음 10개-7(`docs/design/00-next10-7.md`, 사용자 12-17 23:00 "고"): 76 16장 잿빛 왕관의 들·첫 왕관의 무덤 Lv 170~180, 보스 카이렌, **4부 엔딩**(`END6`, "5부 준비 중") · 77 변신·인형 Lv 140·165 · 78 레이드 보스 고르기(`P.raid.pick`) + 빠른 격파 5분 30초(`RAID.fast` .45) · 79 성능 표시 켜기·끄기(localStorage `ac3d.perf`, 기본 꺼짐 = 판 번호만) · 80 지역 배경 효과음(코드 합성, `src/audio/amb.ts` 구역마다 한 글자, 음량 `vol.amb`) · 81 원거리 재측정(엘프 102·마법사 109·군주 100, 조정 없음). 9 NPC 용병단 보류.
- 17장을 더할 때: 76 방식(`H` 1040→1100, `G18`, zone 37·38, `region17()`, 포털은 `KAIREN_BOSS` 옆, `TIER` 20단계, BAND17, 몬스터 키가 기존과 겹치지 않게 — 76 때 `crowng` 겹침으로 빌드 실패). `AMB` 에 두 글자, `ZN`·`ZC` 함께.
- e2e 는 기본 2D(`?2d`)로 연다: 3D 를 확인하려면 `open(…, false, '?3d')`. 84 에서 73·77·83·86·89 와 16·17장(84) 시험을 3D 로 바꿈.
- 로컬 타입 검사(Duet): `echo '{"extends":"./tsconfig.json","compilerOptions":{"types":[],"noEmit":true}}' > tsconfig.tmp.json && tsc -p tsconfig.tmp.json | grep -E "TS1117|src/data|src/game"` (모듈 없음 오류는 무시).
- 다음 10개-8(`docs/design/00-next10-8.md`, 사용자 12-18 "이 순서로 진행") 끝: 82 17장 잿풀 골짜기·첫 뿌리의 굴 Lv 180~190, 보스 베이라, 5부 1막 시작 · 83 변신 뿌리 기사·인형 잿풀(Lv 180) · 84 변신·인형·16·17장 e2e 를 `?3d` 로 · 85 일일 미션 봉화·황혼·레이드 · 86 동료 2단계(Lv 100부터 잿불 늑대 20단계, `petTop`) · 87 도움말 콘텐츠·지역 탭 · 88 16·17장 실제 측정(기사 비율 1.99·1.97, 보스 전부 처치) · 89 날씨 비·눈·재(`src/data/weather.ts`, `render3d/weather3d.ts`, 비 소리). 9번 NPC 용병단은 보류.
- 18장을 더할 때: 82 방식(`H` 1100→1160, `G19`, zone 39·40, `region18()`, 포털은 `VEYRA_BOSS` 옆, `TIER` 21단계, BAND18, `WEATHER` 문자열 두 칸 추가(단위 시험이 ZN 길이와 비교), 도움말 지역 탭은 자동).
- Hunt sim·Boss sim 은 yml 을 고치지 말고 REST 로 바로 실행: `gh api -X POST repos/<repo>/actions/workflows/sim.yml/dispatches -f ref=<브랜치> -f 'inputs[only]=ashgnt,mossg' -f 'inputs[min]=10'`(Boss 는 `bosssim.yml`, `inputs[beacon]=` 빈칸이면 일반판). 결과는 작업 로그의 표 줄.
- 다음 10개-9(`docs/design/00-next10-9.md`, 사용자 12-18 09:36 "이 순서로 진행") 끝: 90 18장 첫 잎의 숲·첫 씨앗의 제단 Lv 190~200, 보스 오르윈, **5부 엔딩**(`END7`, "6부 준비 중") · 91 변신 씨앗 수호 기사·인형 첫 잎(Lv 195) · 92 첨탑 150층(꼭대기 Lv 191) · 93 업적 9개(봉화·황혼·레이드·도감 장·첨탑 150) + 칭호 「첫 씨앗의 계승자」(50개, 방어 +1%) · 94 날씨 남은 시간 시계 옆 표시(`weatherText`) · 95 Hunt sim 매주 월 02:00 KST(16~18장 대표 사냥터) · 96 휴대폰 가로 겹침 e2e · 97 15~18장 보스 레이드판 측정(32판 처치·사망 0, 조정 없음). 9번 용병단 보류.
- 19장을 더할 때: 90 방식(`H` 1160→1220, `G20`, zone 41·42, `region19()`, 포털은 `ORWIN_BOSS` 옆, `TIER` 22단계, BAND19, `WEATHER` 두 칸, `AMB` 두 글자, `ZN`·`ZC`, sim.yml 기본 목록 끝을 19장 사냥터로). 6부 시작이면 엔딩 창 없음(`END8` 은 6부 끝에).
- 다음 10개-10(`docs/design/00-next10-10.md`, 사용자 12-18 13:46 "이 순서로 진행") 끝: 98 19장 바람 잎 고원·첫 바람의 탑 Lv 200~210, 보스 에일, 6부 1막(엔딩 창 없음, 5부 엔딩 문구 "6부 「바람」이 이어집니다") · 99 변신 바람 수호 기사·인형 바람 잎(Lv 205) · 100 경험치 곡선 그대로(Lv 400까지 단위 시험) · 101 Boss sim 하드판(`inputs[hard]=1`, beacon·raid 빈칸) 32판 처치 · 102 업적 분류 탭(`achCat`) · 103 자동 백업 1칸(`<키>-bak`, 30분, 설정 → 되돌리기) · 104 첨탑 정상 보상·기록(`TOWER_TOP`, `P.tower.top`·`rec`) · 105 세로 화면 e2e. 9번 용병단 보류.
- 20장을 더할 때: 98 방식(`H` 1220→1280, `G21`, zone 43·44, `region20()`, 포털은 `EIL_BOSS` 옆, `TIER` 23단계, BAND20, `WEATHER` 두 칸, `AMB` 두 글자, `ZN`·`ZC`, sim.yml 기본 목록 끝, 18장처럼 위 장 함수의 `H` 를 `G21` 로). **경험치 배율은 ×1.10**(100 규칙), 체력 ×1.075·공격 ×1.10 그대로, 보스 소환수 늘리지 않기(101). 퀘스트 다음 번호는 141번째(인덱스 140).
- 다음 10개-11(`docs/design/00-next10-11.md`, 사용자 12-18 17:18 "이 순서로 진행") 끝: 106 컬렉션 장별 탭·107 20장 구름 바람 협곡·첫 폭풍의 둥지 Lv 210~220 보스 테스라(둘 다 루프 v2) · 108 변신 폭풍 수호 기사·인형 폭풍 깃(Lv 215) · 109 19·20장 실제 측정(사냥 비율 1.76~2.54, 레이드판 군주 죽음 → 다음 묶음) · 110 19·20장 `?3d` 시험 · 111 퀘스트 카드 장별 진행(`questCh`, " · 20장 1/7") · 112 첨탑 정상 기록 업적 2개(`towerT` = 180 − 기록) · 113 하드 보상 유지. 9번 용병단 보류.
- 21장을 더할 때: 107 방식(`H` 1280→1340, `G22`=1280, zone 45·46, `region21()`, 포털은 `TESRA_BOSS` 옆, `TIER` 24단계, BAND21, `WEATHER` 두 칸, `AMB` 두 글자, `ZN`·`ZC`, sim.yml 기본 목록 끝). 경험치 ×1.10 규칙. 새 보스는 `tests/sim/boss.ts`·`tools/balance.ts` 목록에 이미 있는지 먼저 확인(109 때 테스라 중복). `questCh` 는 보스 토벌 퀘스트로 장을 자동으로 나눔.
- 다음 10개-12(`docs/design/00-next10-12.md`, 사용자 12-18 19:26 "이 순서로 진행") 끝: 114 19·20장 소환 기사 공격 보스별 배율(`BOSS.minionAtkBy` 에일 .6·테스라 .55·우르바 .5, 레이드 죽음 0) · 115 21장 번개 구름 고개·첫 천둥의 제단 Lv 220~230 보스 우르바, 6부 3막(엔딩 창 없음) · 116 변신 천둥 수호 기사·인형 천둥 깃(Lv 225) · 117 21장 실측(사냥 1.74~2.41, 우르바 죽음 0) · 118 21장 `?3d` 시험 · 119 `npm run fun` 범위 Lv 230 · 120 도감 장별 탭(`mobCh`) · 121 일일 미션 첨탑 10층(`MissionDef.ev`, 한 사건이 여러 미션). 9번 용병단 보류.
- 22장을 더할 때: 115 방식(`H` 1340→1400, `G23`=1340, zone 47·48, `region22()`, 포털은 `URVA_BOSS` 옆, `TIER` 25단계, BAND22, `WEATHER` 두 칸, `AMB` 두 글자, `ZN`·`ZC`, 음악 29번). 위 장 함수 `region21()` 의 `H` 를 `G23` 으로, 21장 단위 시험의 `y < H` 를 `y < 1340` 으로. 111 시험의 `questCh(154)`(끝 번호)를 161 로, 21장 퀘스트는 인덱스 147~153. 변신 공격 배율은 단위 시험 상한 1.2(116). 6부 끝이면 `END8`.
- 설계서 번호 다음은 **122**. 다음 제안 `docs/design/00-next10-13.md`(사용자 승인 대기).

## 최신 (2026-12-17, 3차 · Duet 로 넘김) — 아래보다 우선
사용자: "이거 하고 듀엣에서 할 거니까 인수인계 자료 만들어놔" → "아니 10개 다 끝내고나서". 이 절만 읽으면 이어갈 수 있게 씀.

### 사용자 응답 규칙 (변함없음)
- 한국어. 맨 위 [핵심 결론], 숫자·날짜 **굵게**, 사실 위주(의견은 "Claude의 생각"), [현황-리스크-대안], 끝에 예상 질문 3가지 + 게임 링크 https://leetiger12a-spec.github.io/ashen-crown/ . 짧게.
- 추천안대로 진행하고 비용·출시·법·방향 전환만 묻는다. 사용자에게 일을 넘기지 않는다. 토큰 절약(명령 묶기, 실패만 출력, 긴 작업은 백그라운드).
- 금지: ~~강화 검 빛 재설계 손대기~~(12-25 풀림, 193), 유료 서비스(HF PRO 등), Hunyuan3D, Colab 재제안, 사용자 수작업 변환(Meshy 등), exp/clean 작업 트리 PR·병합.

### 끝난 것 (PR 번호)
- 다음 10개-3(`docs/design/00-next10-3.md`) 전부: 11장(#232)·12장+3부 2막 엔딩(#233)·레이드 상점(#234)·보스 강타(#235)·Lv 110 패시브+장신구 강화(#237)·자동 사냥 물약 보충(#238)·3D 용량 빌드 압축(#240)·9~12장 사냥 재측정(#241).
- 다음 10개-4(`docs/design/00-next10-4.md`):
  - 1 스킬 단축 6칸(#243, 55) · 1-1 기사 치유의 빛 → 방패 막기(#244, 56, 사용자 지시)
  - 2~4 휴대폰 조작: 단추 44px·가로 창 오른쪽 절반·세로 안내·다시 시작 → 설정(#245, 57)
  - 5 이름 중복 정리(#242)
  - 6 13장 빛고리 고원·고리의 성소 Lv 140~150, 보스 세라핀(#246, 58). Lv 140→150 **10.3시간**, 세라핀 기사 63초·사망 0
  - 7 레이드 보상 확장: 5분 안 격파 증표 +2, 상점 보스 무기 9·갑옷 8 [희귀](#247, 59)
  - 10 이 문서 + 다음 10개-5 계획(`docs/design/00-next10-5.md`)
- 아이템 아이콘: Blender 렌더(#236) → 사용자 "구리다" → AI 페인팅 교체, 무기 13종 반영(#239).

### 남은 것
- 8 아이콘 나머지 **61종 + 13장 4종(halob·haloa·ring15·neck15, 지금은 12장 그림 복사)** — 예약 실행(아래).
- 9 3D 변환 재개(다음 대상 해골 skel) — 아이콘 끝나면 3D 예약을 켬.
- 다음 10개-5: `docs/design/00-next10-5.md` (사용자 승인 전, 순서 제안만).

### 아이템 아이콘 AI 작업 방법 (8번)
- 도구: Hugging Face 무료 이미지 생성(z-image, 안 되면 qwen·flux). 한 번에 2x2 격자(아이콘 4개). 지시문 틀: "A 2x2 grid sprite sheet of four separate fantasy MMORPG inventory item icons, hand-painted digital art, each tile shows exactly ONE single item, full square tile, no text, no symbols. Top-left on <배경> background: ... High contrast, rich detail." 배경은 장 등급: 1~4장 dark maroon, 5~8장 dark navy, 9~10장 purple, 11~13장 gold, 소모품 slate·teal. 무기는 대각선. 리니지2 아이콘 느낌(사용자 참고 5장).
- 실패 칸 주의: 검 두 자루 겹침, "$" 같은 기호 → 그 칸만 다시.
- 분리: `tools/art/ai/slice.py`(manifest.json `{격자: [tl,tr,bl,br]}`, 나쁜 칸 null) → 256px 원본 `tools/art/ai/<id>.webp` + 64px(검정 테두리 2px) → `src/assets/icons/<id>.webp`.
- 게임 연결: UI 는 `iconUrl`(배경 있는 AI 그림), 바닥 드롭은 `lootUrl`(`src/assets/loot/<id>.webp` 투명 렌더, 없으면 UI 아이콘). 아이콘을 바꿀 때 기존 투명 아이콘을 먼저 `src/assets/loot/` 로 옮길 것.
- 남은 대상: rimeb·flameb·gold, 갑옷 15 + red, 반지 15 + blue, 목걸이 15 + ret, 소모품 sw·sa·bsw·bsa·haste·haste2·fury·dew·blood·calm, 13장 4종.

### 무료 한도·예약 (중요)
- Hugging Face ZeroGPU 무료 한도는 **계정 단위·하루 한도**(이미지 생성·3D 변환이 같은 한도). 12-17 은 이미지 7번에 바닥. 리셋 시각 미확정. 유료 PRO 금지.
- 예약(이 Claude Code 세션 session_01PQovpaMAp93zaEFz5wPRJ5 으로 들어감):
  - 아이콘 생성 `trig_01NxwRF4iFiUC7fWyRJydAcx` — **12-18 06:45 KST**, 한도 바닥날 때까지 생성·묶음 PR, 실패 시 다음 날 같은 규칙으로 1번만 재예약(매시간 재시도 금지 = 토큰 절약). 다 끝나면 3D 예약을 켬.
  - 3D 자동 변환 `trig_01Knys1qnNVvgLLb3xpmLpBg` — **꺼 둠**(사용자 "아이템 작업부터").
  - Duet 에서 아이콘·3D 를 직접 하면 위 예약과 한도를 나눠 씀 → 한쪽만 하도록(예약을 끄거나 Duet 은 다른 일).

### 알아 둘 것
- PR: `tools/gh.sh pr "<제목>" <본문파일>`, CI: `tools/gh.sh ci <브랜치>`, CI 통과하면 automerge.yml 이 병합. `docs/design/decisions.md` 는 거의 매번 병합 충돌 → 표식 줄만 지우고 다른 파일에 표식 남았는지 확인.
- 3D GLB 는 빌드 때만 meshopt 압축(`tools/glbpack.ts`). `public/` 원본은 그대로(Blender 가 meshopt 못 읽음). 새 GLTFLoader 는 `setMeshoptDecoder` 필수.
- 13장 추가 방식(다음 장도 같음): `src/world/map.ts` 행 `G14`~`H`, `zoneAt`·`worldOf`·`routeOf`·`bossSpots`·`spawnPos` 끝 분기, `regionNN()`; `defs.ts` 몬스터·드롭·`COUNTS`·`ZN`·`ZC`; `content.ts` 컬렉션·세트·퀘스트·업적; `state.ts` 보스 자리·처치 문구·소환·색; `sound.ts` 몬스터 소리·분위기; `style.ts` 조명; `mob3d.ts` 포효; `main.ts` 미니맵 층·'지하' 시계; `tools/balance.ts` BAND·TIER, `tests/sim/*.ts` TIER·보스; 단위 지도 연결 시험·e2e 2개.
- 스킬 단축 칸: 저장 키 `bar`, `S.bar()`·`S.setBar(i,id)`. 기사 방패 막기 `bufs.blk`(`BLOCK` .4).
- 밸런스 기록: 마법사가 기사보다 사냥 약 +38%(54) — 기록만, 조정은 사용자 결정.
- 로컬 전체 e2e 약 80개 약 25분. e2e·시뮬은 `npm run build` 뒤, 동시에 돌리지 말고 PORT 다르게. 단위 시험 166개.
- 결정 기록 `docs/design/decisions.md`, 설계서 번호 다음은 **60**.

## 이전 (2026-12-17, 2차)
- 다음 20개(2차) 계획(`docs/design/00-next20-2.md`) 1~17·19·20번 완료(PR #224~#230): 마법사 공격 1.12→1.0(34), 9장 재빛 해협·침묵의 탑(Lv 100~110, 보스 벨라스, 35), 10장 부서진 하늘길·첫 불의 옥좌(Lv 110~120, 보스 아샤라, 3부 1막 엔딩, 36), Lv 90 스킬(37), 각인 2단계(38), 주간 보스 레이드(39), 장비 비교(40), 사냥 기록판(41), 업적 칭호(42), 도감 구간 완성(43), 저장 파일(44), 성능 재점검(45).
- 남은 것: 18번 4~8장 몬스터 3D(하루 1개 자동 예약 — 다음 실행은 예약 목록 확인).
- 3부 기준(5번 결정): 장당 표 10시간(실제 약 8시간). 시뮬 도구: 사냥 `tests/sim/sim.ts`(4~8장 대역 포함·보스 경험치 제외), 보스 `tests/sim/boss.ts`(`RAID=1` 이면 레이드판).
- 측정 도구 추가: `node tests/metrics/top.ts`(첫 화면 큰 파일 순서).

## 이전 (2026-12-17, 1차)
- 다음 20개 계획(`docs/design/00-next20.md`) 1~6·8·9·11~19번 완료(PR #212~#222): 5~8장(Lv 60~100, 보스 녹스·엘리온·오르덴), 고레벨 직업 스킬 12개, 직업 각인, 2부 엔딩, 사냥터 안내, 강화 창·일일 미션 확장·몬스터 도감, 장비 분해·제작, 사냥 N분 보상 고레벨 보정, 성능 점검, 전 구간 사냥 재측정.
- 남은 것: 7번 군주 3D(ZeroGPU 한도 대기, 5분 재시도 예약 중), 10번 4~8장 몬스터 3D 변환(하루 1개 꼴).
- 밸런스 기록(33-rebalance.md): SIM_FACTOR 1.66 유지. 4~8장 실제 성장은 장당 약 8시간(표의 10시간보다 약 20% 빠름), 마법사가 기사보다 사냥 약 35% 빠름 → 조정 보류(콘텐츠 우선 방향).
- 시뮬레이션 주의: 여러 개를 동시에 돌리면 PORT 를 다르게(같으면 먼저 끝난 쪽이 서버를 끔), 보스 시뮬과 e2e 를 함께 돌리면 메모리 부족으로 브라우저가 죽음.
- 야간 전체 시험(nightly): 시험 107개로 늘어 60분을 넘겨(12-17 취소) 2026-12-18 4묶음(숫자 0-2·3-5·6-9·한글영문)으로 나눔. 묶음에 `^[^0-9]` 쓰지 말 것(파일 경로까지 맞아 전부 돎).

## 이전 (2026-12-16)
- 배포: 4장 잿눈 설원·얼어붙은 왕릉(Lv 50–60, 보스 서리 왕 할바른 체력 16,000, PR #204), 이야기 뒤 반복 콘텐츠(토벌 의뢰 3개/일·보스 현상금 1회/일·업적 9), 퀘스트 카드가 이야기 뒤 의뢰 → 현상금 보스를 자동 진행(#205·#208), 구역 조명 색 7~12 채움(2D 황무지·설원이 검게 되던 버그, #206), `npm run metrics` 3D 대응 + 3D 첫 기준값(#207).
- 설계 `docs/design/16-region4.md`. 4장 몬스터는 임시 그림(기존 모델 색조) → 3D 변환 차례가 오면 교체.
- 성능 도구: `tools/perf/longtask.ts`(긴 작업), `tools/perf/firstload.ts`(첫 화면 리소스). 이 환경은 GPU 가 없어 3D 프레임이 1.2초씩 걸림 → 긴 작업 값은 3D 판단에 쓰지 않음. 첫 화면 GLB 4.8MB(기사 2.4·dknight 1.4, 둘 다 필수).
- 3D 변환: 궁수·마법사 GLB 완료(xfer/glb), 군주는 12-17 05:50 KST 자동 재시도(해상도 512).
- 남은 후보(새 그림 없이): 원거리 직업 보스 물약 소모가 근접보다 적음(할바른: 마법사 6·엘프 14 vs 기사 45), 할바른 체력 조정 뒤 보스 시뮬 재측정(N=40).

## 이전 (2026-12-12, 3D v42)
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
