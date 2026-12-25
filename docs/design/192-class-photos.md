# 192 직업 4종 전체 촬영 (2026-12-25, 3D v160)

174 ⑩. 찍는 범위가 따로 적혀 있지 않아 `00-3d-code-plan.md` 의 완성도 점검 여섯 장(앞·얼굴·뒤·걷기·공격·쓰러짐)에 스킬 전부와 게임 화면(마을·전투)을 더함.

## 찍는 법
- GitHub → Actions → Screenshots → Run workflow, `set=classes`. 사진은 `shots` 브랜치에 올라옴(다음 배포가 덮으므로 바로 받을 것).
- `mode=face` 는 얼굴 장면만, 다른 글은 장면 이름의 정규식(`^s` 스킬만, `g3` 쓰러짐만). 도구 `tools/shots/classes.ts`.
- 새 얼굴을 넣으면 `DONE` 에 그 직업을 더하고 `mode=face` 로 다시 찍음.
