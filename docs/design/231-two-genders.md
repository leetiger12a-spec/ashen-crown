# 231 네 직업 남녀 모습(모두 8종)

사용자 12-30 "캐릭터 4종 성별분리해서 총 8종 만들어볼까?" → "넷 다 이어서 해". 보이는 것만 다르고 능력치·스킬·장비·저장은 같다.

| 직업 | 처음 모습 | 새 모습 | 몸 | 얼굴 |
|---|---|---|---|---|
| 기사 | 남 | 여 | 코드(`fem3d.ts`) **끝, v194** | 변환 1 |
| 군주 | 남 | 여 | 코드(`fem3d.ts`) **끝, v194** | 변환 2 |
| 엘프 | 여 | 남 | 변환 3 | 변환 4 |
| 마법사 | 여 | 남 | 변환 5 | 변환 6 |

## 고르기
- 규칙은 `src/data/looks.ts` 한 곳. `SEXES` 에 있는 모습만 고를 수 있음. 덜 된 모습은 여기에 넣지 않으면 단추도 안 나옴.
- 새 캐릭터: 직업 고르기 화면의 「남자·여자」. 직업을 바꿔도 고른 것이 이어짐.
- 이미 있는 캐릭터: 설정 → 캐릭터 → 「모습」 줄의 단추 하나로 언제든 바꿈(가장 단순한 방법으로 정함, 승인자 위임). 값은 그대로.
- 저장 `P.sex`: `''`(처음 모습)·`m`·`f`. 옛 저장에는 없으므로 처음 모습 그대로 열림. 옛 판으로 돌아가도 모르는 값이라 무시됨.
- 가족 방 `Who.sex`: 정해진 값만 받음. 안 보내는 옛 판은 처음 모습.
- 이름은 `lookId`: 처음 모습은 직업 이름, 반대 모습은 `knight_f`·`lord_f`·`archer_m`·`mage_m`. 얼굴 파일(`lab/3d/head/<이름>.glb`), 큰 그림(`assets/title/<이름>.webp`), 초상, 목소리 높이가 모두 이 이름을 씀. 없는 그림은 처음 모습 것을 대신 보임.

## 여자 기사·군주의 몸(`src/render3d/fem3d.ts`)
- 남자 몸을 줄인 것이 아니라 따로 지은 판금: 좁은 어깨, 잘록한 허리, 벌어지는 골반 판(꽃잎 끝), 옆 허벅지 꽃잎판, 앞이 트인 긴 치마, 두 갈래 짧은 망토, 나팔 장갑, 뾰족한 무릎과 구두. 노출은 없음.
- 머리카락이 투구 밑으로 나와 투구를 써도 구분됨: 기사는 높이 묶은 구릿빛 말총과 왼 어깨 앞 땋은 머리, 군주는 등으로 푼 검은 긴 머리.
- 가죽 차림은 `leather3d.ts` 의 `fem`: 조인 흉갑, 옆이 긴 띠 치마, 무릎 위까지 오는 장화.
- **짓는 법**: 조각을 남자 뼈 자리에 지으면 `femMap` 이 뼈마다 여자 뼈 자리(`FBONES`)와 굵기로 옮김(`FemForge`. `knight3d.ts` 는 구워 둔 몬스터 몸의 도장에 걸려 있어 고치지 않음). 그래서 갑옷 34벌의 색·가슴 무늬·어깨 장식·투구를 `armor3d.ts` 표 그대로 씀. 팔다리 방향이 거의 같아 동작도 `retarget` 으로 그대로 맞음. 가슴 무늬 자리는 `chestAt` 이 지금 짓는 몸(`FEM`)을 보고 고름.
- 몸 이름은 `knight2f`(`models3d.ts` `heroOf`). 파일을 받지 않고, 첫 화면에서 남자 몸을 따로 짓지도 않음.
- 갑옷을 새로 더하면 여자 몸은 저절로 생김. 확인은 단위 시험 `looks`.
- 얼굴이 아직 없어 여자 기사·군주에는 「투구 벗기」 단추가 없음(`FACES` 에 `knight_f`·`lord_f` 를 더하면 열림).

## 투구를 써도 갈리게(v195, 사용자 12-30 "투구쓰면 남녀구분이 되겠니?" → "둘 다 해")
- 기준: 휴대폰 보통 거리(zoom 1)에서 투구를 쓴 채 한눈에. `genders.ts` `mode=far` 로 같은 자리에서 남녀를 찍어 봄.
- 큰 덩어리 넷으로 가름: ① 밝은 상앗빛 긴 속치마(`gown`, 앞이 트임. 남자는 두 다리) ② 머리카락(기사는 투구 뒤꼭지에서 허리까지 오는 말총이 투구 깃을 대신함, 군주는 망토를 덮고 허리 아래까지. 어깨 앞 다발은 귀 뒤에서 나와 투구 앞을 가리지 않음) ③ 짧은 망토와 더 잘록한 허리·넓은 골반(`GIRTH`) ④ 서 있을 때 다리를 모은 자세(`poise3d.ts`, 대기 동작만. 발 높이와 윗몸은 그대로).
- 말총은 고개와 가슴이 다르게 돌아도 꺾이지 않게 길게 나눠 묶음(`tailW`).
- **얼굴이 드러나는 여자 투구**(`armor3d.ts` `openHelm`): 기사는 날개 깃이 달린 이마 보호대, 군주는 작은 관. 어깨판·테·보석 색은 입은 갑옷을 따름. `FACES` 에 `knight_f`·`lord_f` 가 들어오면 투구 대신 저절로 쓰고, 「투구 벗기」를 누르면 이것도 벗음. 그전에는 나오지 않음. `lord_f` 에는 `band` 를 주지 않음(관이 겹침). 얼굴이 오면 이마판 높이를 얼굴에 맞춰 볼 것.

## 확인
- 단위 `tests/unit/looks.test.ts`, 3D e2e `231`, 가족 방 e2e.
- 사진·재기: `Screenshots` `set=genders`, `mode=body,phone,far,ms,net,art`(남녀 나란히, 보통 거리, 휴대폰 화면, 받는 양·그리는 시간).
- 잰 값(12-30, GitHub 소프트웨어 그리기, 같은 화면에서 남녀를 번갈아): 한 장 그리는 시간 기사 남 8,421ms·여 8,428ms, 군주 남 8,763ms·여 8,805ms(차이 0.5% 안쪽, 절대값은 실제 휴대폰과 무관). 처음 받는 양은 남녀 모두 5,313KB. 처음 여자로 바꿀 때 몸 짓기 0.2초, 그다음부터 바로.
- 실제 휴대폰에서는 재지 못함.

## 다음: 입력 그림 여섯 장
- 규격: 얼굴은 정사각형, 몸은 세로 640×1152 이상. 배경은 밝은 회색 한 가지. 받은 뒤 배경을 지우고 `headprep.py`(가지 `art/heads`)로 검은 배경 정사각형을 만들어 점검하고, `tools/art/k3d/concept/<이름>_head_in.png`·`<이름>_body_in.png` 로 가지 `art/heads` 에 올림.
- 풀어 내린 머리카락은 변환하면 조각나므로(229·230) 모두 두상에 붙인 머리로 하고, 긴 머리는 코드가 붙임.

1. 여자 기사 얼굴(`knight_f`)
```
Square 1:1 studio photograph of a fictional person who does not resemble any real person, a woman about 27 years old, a battle-hardened knight with a strong jaw, straight eyebrows, light freckles, a faint thin scar on one cheekbone and grey-green eyes. Head and bare neck only, exact front view, camera at eye level, perfectly symmetrical pose, neutral calm expression, eyes open and looking straight at the camera, mouth closed. Dark auburn red-brown hair combed flat and pulled tightly back against the skull. No loose strands, forehead fully visible, both human ears fully visible. No hat, no helmet, no jewelry, no makeup look, no clothing visible, neck ends in empty background. The whole head fits inside the frame with a small margin and fills about 85 percent of the height. Plain flat light grey background, soft even shadowless lighting from the front, realistic skin texture, sharp focus. Below the neck, separated by a clear empty gap, small plain black label text at the very bottom edge: "1 knight_f head".
```
2. 여자 군주 얼굴(`lord_f`)
```
Square 1:1 studio photograph of a fictional person who does not resemble any real person, a woman about 38 years old, a dignified commander with high cheekbones, a firm steady gaze, defined dark eyebrows and dark brown eyes. Head and bare neck only, exact front view, camera at eye level, perfectly symmetrical pose, neutral calm expression, eyes open and looking straight at the camera, mouth closed. Jet black hair with a centre parting, combed flat and pulled tightly back against the skull. No loose strands, forehead fully visible, both human ears fully visible. No hat, no helmet, no jewelry, no makeup look, no clothing visible, neck ends in empty background. The whole head fits inside the frame with a small margin and fills about 85 percent of the height. Plain flat light grey background, soft even shadowless lighting from the front, realistic skin texture, sharp focus. Below the neck, separated by a clear empty gap, small plain black label text at the very bottom edge: "2 lord_f head".
```
3. 남자 엘프 몸(`archer_m`)
```
Vertical full body render of a fictional fantasy game character who does not resemble any existing game, film or real person, a male elf archer, athletic and lean, broad shoulders, long pointed ears. Tall slender heroic proportions, 8 heads tall, exact front view, standing straight in an A-pose, legs apart, both arms stretched out and down at 45 degrees, clear empty background visible between arms and body and between the legs, empty open hands, no weapon, no bow, no staff, no cape, no loose cloth. He wears a fitted forest green leather jerkin ending at mid thigh over a white linen shirt with narrow sleeves, a brown leather belt, leather bracers, slim dark brown trousers and tall brown leather boots, simple silver leaf-shaped trim. Fully clothed. Pale blond hair pulled tightly back into a short knot, face fully visible. Head to boots fully inside the frame with a small margin. Plain flat light grey background, soft even shadowless lighting, clean game asset render, sharp focus. Below the feet, separated by a clear empty gap, small plain black label text at the very bottom edge: "3 archer_m body".
```
4. 남자 엘프 얼굴(`archer_m`)
```
Square 1:1 studio photograph of a fictional person who does not resemble any real person, a male elf who looks about 28 years old, lean face, sharp cheekbones, clean-shaven, green eyes. Head and bare neck only, exact front view, camera at eye level, perfectly symmetrical pose, neutral calm expression, eyes open and looking straight at the camera, mouth closed. Pale blond hair combed flat and pulled tightly back against the skull. No loose strands, forehead fully visible, both long pointed elf ears fully visible, pointing up and outwards. No hat, no helmet, no jewelry, no makeup look, no clothing visible, neck ends in empty background. The whole head fits inside the frame with a small margin and fills about 85 percent of the height. Plain flat light grey background, soft even shadowless lighting from the front, realistic skin texture, sharp focus. Below the neck, separated by a clear empty gap, small plain black label text at the very bottom edge: "4 archer_m head".
```
5. 남자 마법사 몸(`mage_m`)
```
Vertical full body render of a fictional fantasy game character who does not resemble any existing game, film or real person, a male wizard, tall and slim, upright posture. Tall slender heroic proportions, 8 heads tall, exact front view, standing straight in an A-pose, legs apart, both arms stretched out and down at 45 degrees, clear empty background visible between arms and body and between the legs, empty open hands, no weapon, no bow, no staff, no cape, no loose cloth. He wears a slim ivory robe with deep violet layered panels and gold embroidered trim, narrow fitted sleeves, a high collar and a leather belt, the robe split at the front showing dark trousers and leather boots, hem above the ankles, hood folded down behind the neck. Fully clothed. Short silver-white hair combed flat back, clean-shaven, face fully visible. Head to boots fully inside the frame with a small margin. Plain flat light grey background, soft even shadowless lighting, clean game asset render, sharp focus. Below the feet, separated by a clear empty gap, small plain black label text at the very bottom edge: "5 mage_m body".
```
6. 남자 마법사 얼굴(`mage_m`)
```
Square 1:1 studio photograph of a fictional person who does not resemble any real person, a man about 45 years old, a thoughtful wizard with a long narrow face, deep-set pale blue eyes, a straight nose and clean-shaven cheeks. Head and bare neck only, exact front view, camera at eye level, perfectly symmetrical pose, neutral calm expression, eyes open and looking straight at the camera, mouth closed. Silver-white short hair combed flat back against the skull. No loose strands, forehead fully visible, both human ears fully visible. No hat, no helmet, no jewelry, no makeup look, no clothing visible, neck ends in empty background. The whole head fits inside the frame with a small margin and fills about 85 percent of the height. Plain flat light grey background, soft even shadowless lighting from the front, realistic skin texture, sharp focus. Below the neck, separated by a clear empty gap, small plain black label text at the very bottom edge: "6 mage_m head".
```

**얼굴 네 장은 끝(12-30)**: 사용자 "얼굴은 허깅페이스로 만들자". Space `mcp-tools/Z-Image-Turbo`(무료 한도, 1024, seed 42). 위 문장의 "옷이 안 보임" 이 안전 거르개에 걸려 **회색 티셔츠를 입은 증명사진**으로 바꿔 받고, 배경과 옷은 여기서 지움. 검은 정사각형으로 만들어 `headprep.py` 점검 합격: `tools/art/k3d/concept/{knight_f,lord_f,archer_m,mage_m}_head_in.png`(main). 점검은 얼굴이 패여도 합격이 나올 수 있으니 꼭 눈으로도 볼 것. 몸 두 장(3·5)도 끝(아래).

**여자 군주는 다시 고름(12-30 20:05)**: 처음 그림이 어려 보여 후보 2장을 더 만들었고 사용자가 2번(차분한 얼굴, seed 7)을 고름. `lord_f_head_in.png` 는 2번. 처음 그림과 1번(찡그린 얼굴)은 프로젝트 폴더 `ashen-crown/two-genders/faces/` 에 남김.

**몸 두 장도 끝(12-31)**: 같은 Space, 1024×1536, seed 42, 8단계, 한 번씩에 나옴. 남자 엘프는 허리의 막대를 지웠고, 남자 마법사는 두 다리 사이로 보이는 옷 안쪽을 남김. `archer_m_body_in.png`·`mage_m_body_in.png`(1024, 검은 배경). `headprep.py check` 의 "넓이가 이상함(0.18·0.21)" 은 얼굴 기준(0.3 이상)이라 **전신에는 맞지 않는 말이니 그대로 변환할 것**. 모서리·크기·불투명은 모두 맞음.

## 다음: 변환 차례
한 번에 하나, 순서대로. 얼굴 값은 지금까지 성공한 seed 42 / 1024 / 100000 / 1024, 몸 값은 `convert-list.json` 의 `trellis`(seed 42 / 1024 / 150000 / 2048). 결과는 아래 가지에 올림. `xfer/glb` 는 `Hookup` 이 도니 쓰지 않음.

| 차례 | 입력(main `tools/art/k3d/concept/`) | 값 | 올릴 가지 · 파일 |
|---|---|---|---|
| 1 | `knight_f_head_in.png` | 42 / 1024 / 100000 / 1024 | `xfer/knight-f-head` · `knight_f_head.glb` |
| 2 | `lord_f_head_in.png` | 같음 | `xfer/lord-f-head` · `lord_f_head.glb` |
| 3 | `archer_m_body_in.png` | 42 / 1024 / 150000 / 2048 | `xfer/archer-m-body` · `archer_m_body.glb` |
| 4 | `archer_m_head_in.png` | 42 / 1024 / 100000 / 1024 | `xfer/archer-m-head` · `archer_m_head.glb` |
| 5 | `mage_m_body_in.png` | 42 / 1024 / 150000 / 2048 | `xfer/mage-m-body` · `mage_m_body.glb` |
| 6 | `mage_m_head_in.png` | 42 / 1024 / 100000 / 1024 | `xfer/mage-m-head` · `mage_m_head.glb` |

- 한도: 무료는 하루 5분, 처음 쓴 때부터 24시간 뒤 다시 참([공식 문서](https://huggingface.co/docs/hub/spaces-zerogpu), 12-30 확인). 변환 1회가 240초를 요청하므로 하루 1회. 그림(FLUX)도 같은 한도를 씀. 그림 1장이 실제로 쓰는 초는 재어 본 기록이 없음(1분 이하는 추정).
- 엘프 새 얼굴(지금 있는 여자 엘프) 변환이 먼저이고, 그다음부터 이 표.

## 파일이 온 뒤
- 얼굴: `tools/art/k3d/face/README.md` 순서로 구워 `public/lab/3d/head/<이름>.glb`(260KB 이하), `FACES` 에 한 줄. 여자 몸은 머리가 작으므로 `s` 를 0.9배 안팎에서 맞춤. 머리카락(`femHair`)과 만나는 목덜미 확인.
- 몸: `relod.ts` 로 줄여 `archer_m_lo.glb`·`mage_m_lo.glb`, `RIGGED` 와 `heroOf`(지금은 코드 몸만 가름)·`OUTFIT_BODY`·`HERO_BOW`·`HERO_OWN`·`HERO_BLADES`·`CLOTH_OWN`·`skinfix` 에 새 이름을 더하고 `SEXES` 에서 엶.
