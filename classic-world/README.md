# CLASSIC WORLD (가칭)

클래식 MMORPG 감성의 모바일 2D 쿼터뷰 온라인 RPG. Android 우선, 가로 화면, Unity + C# 클라이언트, C#/.NET 서버 + PostgreSQL.
원작의 그래픽·사운드·코드·고유 콘텐츠는 복제하지 않는다 (리소스 규칙: `docs/ASSET_RULES.md`).

## 현재 상태: Phase 1 (기본 월드·전투) — 코드 작성 완료, **Unity 에디터 검증 전 (한 번도 컴파일 안 됨)**
| 항목 | 상태 |
|---|---|
| 폴더 구조 (기획서 11장) | 작성 |
| Android 가로 화면·패키지 이름·IL2CPP/ARM64 | 코드로 작성 (`Editor/ProjectSetup.cs`), 에디터에서 첫 실행 시 적용 |
| 기본 씬 Boot·Test_Empty + 직교 카메라 | 에디터에서 첫 실행 시 자동 생성 |
| 리소스 관리 구조(임시/최종, 가져오기 규칙, 출처 장부) | 작성 |
| 명령줄 Android 빌드 스크립트 | 작성 (`Editor/BuildScript.cs`) |
| Phase 0 테스트 4개 (EditMode) | 작성, **미실행** |
| Phase 1: 서버 판정 시뮬레이션(`Scripts/Shared`, 엔진 비참조) — 20틱 고정, 이동·충돌·공격 거리/재사용 검증·피해·처치·경험치·재생성 | 작성, **미실행** |
| Phase 1: 쿼터뷰 타일맵(임시 절차 생성 그림)·기사 1·들개 8·8방향 이동·카메라·조이스틱·공격 버튼·타격감(번쩍임·눌림·밀림·멈춤·숫자) | 작성, **미실행** |
| Phase 1 테스트 7개 (`WorldSimTests`) | 작성, **미실행** |
| Unity 열기·컴파일·Android 빌드 | **미확인** — 작성 환경(클라우드 리눅스)에 Unity 가 없고 Unity 다운로드도 막혀 있음 |

## Phase 1 직접 확인 (사용자 PC)
1. 열기 → Console 에 `입력 처리를 Both 로 바꿈` 경고가 나오면 에디터 재시작
2. Window > General > Test Runner > EditMode > Run All → 11개 통과 확인
3. `Assets/_Project/Scenes/Boot.unity` 열고 ▶ Play
4. WASD/방향키 또는 화면 왼쪽 드래그로 이동, 벽(회색)·물에서 막히는지
5. 들개 가까이 가면 추적·공격. Space/J 또는 오른쪽 아래 공격 버튼을 누르고 있으면 다가가 공격
6. 맞을 때 하얀 번쩍임·눌림·밀림·피해 숫자, 치명타만 작은 흔들림. 들개 처치 → 경험치, 10초 뒤 제자리 재생성
- 그림은 모두 코드로 만든 임시 그림(최종 아님). 소리는 `Sfx.OnPlay` 연결만 있고 파일은 아직 없음
- 플레이어 사망 후 부활 없음(Phase 2)

## 사용 버전
- Unity **6.3 LTS** (6000.3.x 최신 패치). 2026-12-07 기준 최신 LTS, 지원 2027-12까지 (출처: unity.com/blog/unity-6-3-lts-is-now-available). 6.0 LTS 는 2026-10 지원 종료라 쓰지 않음.
- 설치 모듈: Android Build Support (+ OpenJDK, Android SDK & NDK Tools)
- 패키지 버전은 손으로 적지 않았다(잘못된 번호 방지). 처음 열 때 Unity 가 기본 패키지 목록을 만든다 → 생성된 `Packages/manifest.json`, `packages-lock.json` 을 커밋.

## 처음 열기 (사용자 PC에서 확인할 순서)
1. Unity Hub > Add > Add project from disk > 이 `classic-world` 폴더 선택 → 버전 6.3 LTS 선택해 열기
2. 열리면 자동으로 `CLASSIC WORLD > Phase 0 설정 적용` 이 한 번 실행됨 (Console 에 `Phase 0 설정 적용 완료`). 안 보이면 메뉴에서 직접 실행
3. Window > General > Test Runner > EditMode > Run All → **4개 통과** 확인
4. `Assets/_Project/Scenes/Boot.unity` 열고 Play → Console 에 `[CLASSIC WORLD] Boot ...`
5. File > Build Profiles > Android 로 전환 후 `CLASSIC WORLD > Android 빌드 (APK)` → `Builds/Android/ClassicWorld.apk` 를 기기에 설치해 가로 화면으로 켜지는지 확인
6. 생성된 `.meta`·`ProjectSettings/`·`Packages/` 파일을 커밋 (그 뒤부터 Unity 가 만든 설정이 기준)

명령줄 빌드: `Unity -batchmode -quit -projectPath classic-world -executeMethod ClassicWorld.EditorTools.BuildScript.BuildAndroid -logFile -`

## 폴더
```
Assets/_Project/   Art(Characters·Monsters·Tilesets·UI·Effects·_Placeholder)  Audio(BGM·SFX·Ambience·_Placeholder)
                   Animations  Prefabs  Scenes  Scripts(Core·Input·Camera·Character·Combat·Monsters·Inventory·UI·Networking·Data)
                   ScriptableObjects(Characters·Monsters·Items·Maps)  Settings  Editor  Tests/EditMode
Assets/ThirdParty/ 외부 자료(출처 장부 기록 필수)
Server/            C#/.NET 월드 서버 (Phase 3~)
docs/              ASSET_RULES.md, ASSET_LEDGER.csv, WORKLOG.md
```

## 다음 작업 (승인 후)
Phase 1 기본 월드: 쿼터뷰 타일맵, 기사 임시 스프라이트, 8방향 이동, 카메라 추적, 충돌 → `docs/WORKLOG.md`
