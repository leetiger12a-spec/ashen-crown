# 작업 로그

## 2026-12-07 Phase 0
- 한 일: 폴더 구조, Android 가로·IL2CPP/ARM64 설정 코드, 기본 씬 자동 생성, 빌드 스크립트, 도트 그림·오디오 가져오기 규칙, 리소스 규칙·출처 장부, EditMode 테스트 4개, README
- 가정(확정 아님):
  - 저장소 위치: 기존 `ashen-crown` 저장소 안 `classic-world/` 폴더 (새 저장소를 만들 권한이 이 환경에 없음. 따로 떼어도 됨)
  - 스프라이트 PPU 32, 직교 카메라 크기 5.4, 패키지 이름 `com.classicworld.game` — Phase 1 에서 실제 타일 크기 정하면 조정
  - 초기 직업 4종(군주·기사·요정·마법사)은 Phase 5 범위
- 알려진 문제 / 미확인:
  - Unity 에디터 없음 → 컴파일·테스트·Android 빌드 **실행 안 함**. README "처음 열기" 순서로 사용자 PC에서 확인 필요
  - .NET SDK 없음 → 서버는 폴더만
  - Unity 6.3 정확한 패치 번호 미확인 (Hub 에서 최신 6000.3.x 선택)
- TODO (Phase 1): 쿼터뷰 타일맵(Tilemap 패키지 추가), 임시 기사 스프라이트(`tmp_`), 가상 조이스틱 8방향 이동, 카메라 추적, 충돌 레이어

## 2026-12-07 Phase 1 기본 월드·전투 (승인: 사용자 "고")
- 한 것: `ClassicWorld.Shared`(엔진 비참조) — Vec2/8방향/쿼터뷰 변환, 타일맵 데이터·충돌(원-타일)·미끄러짐, 들개·기사 수치, WorldSim(20틱, 이동은 방향만 받음, 공격 거리·재사용 서버 검증, 명중 90%·치명 10%, 처치 1회만 경험치, 10초 재생성, 몬스터 대기/추적/공격/복귀)
- 클라이언트: IWorldConnection(지금은 LocalWorldConnection), 맵·개체 표시, 카메라 추적(픽셀 맞춤), 조이스틱+키보드, 임시 OnGUI HUD, 타격감 연출(표시만, 판정에 영향 없음)
- 테스트: WorldSimTests 7개
- 미확인: 전부 컴파일·실행 안 함(Unity·.NET 없음). 입력 처리 Both 설정은 비공개 직렬화 값이라 Unity 버전에 따라 안 먹을 수 있음 → 수동: Project Settings > Player > Active Input Handling = Both
- TODO (Phase 2): 플레이어 사망·부활, 4직업, 몬스터 종류 추가, 아이템 드롭, 소리 파일 연결
