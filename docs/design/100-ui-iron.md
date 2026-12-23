# 100 화면 새 단장(v86): 철판과 금테
사용자 12-23: "하면서 UI UX 도 멋지게 다시 구성해봐", "다른 게임을 오마쥬 해도 돼." 구성과 느낌만 참고하고 그림은 모두 자체 제작.
- 참고: 리니지2M(틀 없는 금속 메뉴, 얇은 금줄, 장비 칸 가운데 캐릭터), 디아블로(모서리 장식 틀, 끊어진 체력 눈금).
- 그림: `tools/art/icons_skill.ts` → `src/assets/skill` 34개, `src/assets/ui` 11개. 스킬을 새로 만들면 이 파일의 D 에도 그림을 넣을 것(없으면 실행이 멈춤).
- 초상·가방·캐릭터 선택: `scene3d.ts shot()` 이 지금 입은 모습을 찍음. 무기·갑옷이 바뀌면 `main.ts dollTick()` 이 다시 찍음.
- 가방: 칸 격자. 칸을 누르면 아래에 설명·비교·단추(`bagInfo`). 강화·각인·제작은 그 아래.
- 모양은 `src/style.css` 끝의 "v86 철판·금테" 묶음. 단추 크기 44px 규칙과 자리(57·63)는 그대로.

## 첫 화면·직업·캐릭터 선택(v88)
- 셋 다 전체 화면(`.panel.fp`, `main.ts fullPane()`), 배경은 일식 아래 불탄 성. 불러오기 화면이 대표 그림을 겸함(기다림을 늘리지 않음).
- 영웅 모델이 바뀌면(군주·마법사 변환 등) 그림도 다시 찍을 것: `npm run build` → `node tools/art/title_heroes.ts <폴더> mage rimeb:rimep:.8:atk:.12` → `python3 tools/art/title_heroes.py <폴더> <이름> src/assets/title/mage.webp`(대표 그림까지 다시 만듦).
