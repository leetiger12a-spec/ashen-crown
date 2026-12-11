# 잿빛 왕관 (ashen-crown) — 작업 메모

브라우저 2.5D 아이소메트릭 MMORPG풍 게임. Vite 8 + TypeScript 7 + PixiJS 8, 그림은 전부 코드(Canvas2D). 배포: GitHub Pages (main 푸시 → 테스트 통과 시 자동 배포).

## 구조 (먼저 읽을 곳만)
- `src/data/` 수치·정의: `balance.ts`(성장·경제·보스 상수), `stats.ts`(능력치 단일 함수), `defs.ts`(아이템·몬스터·드롭), `content.ts`(직업·스킬·컬렉션·세트)
- `src/game/state.ts` 게임 로직(전투·자동 사냥·저장). 렌더링과 분리, 타이머는 `later()` (setTimeout 금지)
- `src/render/` 그림, `src/main.ts` UI 패널, `src/world/map.ts` 지도·길찾기
- `docs/design/` 설계서: `00-roadmap.md`(현황), `00-long-term.md`(장기 계획), `decisions.md`(결정 기록)

## 명령
- `npm run test:unit` (1초) → 수치·공식 변경 시 항상
- `npm run build && npm run test:e2e` (약 30초) → 게임 로직·UI 변경 시
- `npm run balance -- --check` 밸런스 기준, `npm run sim` (10분, 밸런스 덩어리에서만, 백그라운드로)
- `npm run metrics` 용량·로딩 → `docs/metrics.md`
- 화풍 값은 `src/render/style.ts` 한 곳. 바꾸면 `npm run build && npm run style:check` (기준 06-graphics.md 19장). 원작 참고 화면은 `docs/design/ref-needs.md` 보고 작업 시작 때 요청
- PR·CI: `tools/gh.sh pr <제목> <본문파일>`, `tools/gh.sh merge <번호>`, `tools/gh.sh ci <브랜치>`
- 자동 병합: `.github/workflows/automerge.yml` 이 CI 통과한 PR 을 병합하고 배포(2026-12-09 승인). 멈추려면 PR 에 `hold` 라벨
- 시험 나눔(2026-12-11 사용자 결정): PR·배포는 `test:smoke`(새 게임 1개)까지만, 전체 `test:e2e` 는 `.github/workflows/nightly.yml` 매일 01:00 KST. 게임 로직·UI 를 바꾸면 PR 전에 로컬에서 `test:e2e` 를 돌릴 것

## 규칙
- 덩어리 번호 고정, 실행 순서는 `00-long-term.md`. 설계서 → PR → 개발 → 테스트 → 배포 → 로드맵 갱신
- 추천안이 분명한 결정은 직접 내리고 `decisions.md`에 "승인자 위임" 기록. 비용·출시·법률·방향 전환만 사용자에게 묻기
- 오마쥬 원칙: 리니지M급 감성은 참고, 에셋·디자인·이름·요소 조합은 고유
- `COLS`(컬렉션)는 뒤에 추가만 (저장본 `P.col` 인덱스). 경험치 곡선 바꾸면 `BAL_VER` 올리고 `needOf` 추가
- 커밋 메시지·코드에 모델 이름 금지

## 환경 함정 (이 클라우드 환경)
- GraphQL 막힘 → `gh pr create` 대신 `tools/gh.sh` (REST)
- 원격 브랜치 삭제 불가(403) → 사용자에게 GitHub에서 삭제 요청
- 푸시: `git -c push.negotiate=true push`, 실패 시 몇 초 뒤 재시도
- vite preview 중복 실행 잠금 → 테스트는 `--bypass-lock`, 포트는 `PORT` 환경 변수
- Playwright 1.63.0 사전 설치 브라우저 사용 (`playwright install` 하지 말 것)

## 작업 규칙 (사용자 지침 2026-12-08, 반드시 지킬 것)
1. 명령은 한 번에 묶어 실행해 호출 수를 줄인다.
2. 큰 파일은 grep으로 위치를 찾아 필요한 줄만 읽는다.
3. 테스트·명령 출력은 실패한 줄만 보여준다.
4. 10분 넘는 작업은 백그라운드로 돌리고, 끝나면 결과를 1회만 확인한다.
5. 그림은 최종 확인 때 1장만 보고, 중간에는 점수 숫자로 확인한다.
6. 반복하는 명령은 스크립트로 저장해 재사용한다.
7. 한 번 확인한 값은 다시 재지 않는다.
8. 세션 시작 때 메모는 작업과 관련된 것만 읽는다.
9. 작업 단위가 끝나면(PR 병합, 승인 후 반영) 커밋·푸시하고,
   인수인계 메모(현재 작업, 다음 단계, 파일 경로)를 갱신한 뒤 clear 시점을 알린다.
10. clear 후 "계속"이라고 하면 인수인계 메모만 읽고 바로 이어간다.

## 보고
결론부터 짧게. 숫자·날짜는 굵게.

## 토큰 절약
- 명령은 한 번에 묶어 실행(호출 수 = 맥락 재읽기 횟수). 확인용 짧은 호출 줄이기
- 그림은 최종 확인 때 1장만 읽기, 중간 확인은 점수 숫자로
- 주인공 시트 최종 점검은 `tools/art/herocheck.sh` 한 번(전체 시트 점수 + FNC 비교 + 미리보기). herorefine 의 FAST 점수(대기 4칸)는 전체 시트보다 높게 나옴
- 큰 파일은 `grep -n` 으로 위치 찾고 `sed -n` 으로 필요한 줄만 읽기. 전체 읽기 금지 (`state.ts` 600줄)
- 테스트 출력은 실패 줄만: `npm run -s test:e2e 2>&1 | grep -E "^not ok|# (pass|fail)|error:"`
- 10분 넘는 작업(`sim`)은 백그라운드 실행 후 완료 알림 대기, 중간 확인 금지
- 일회성 검증 스크립트 대신 `tests/` 에 테스트 추가 (재사용)
