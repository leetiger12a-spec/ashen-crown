# 251 첫 화면 가볍게

다음 10개(00-next10-251.md)의 첫 번째.

## 왜
처음 받는 코드(`index-*.js`) 1,424kB 안에 2D 그림 엔진(PixiJS)이 들어 있었음. 기본 화면이 3D 가 된 뒤로는 설정에서 예전 화면을 켠 사람만 씀. 3D 코드(1,777kB)는 글꼴·저장을 다 읽은 뒤에야 받기 시작했음.

## 무엇
- 2D 화면(`render/scene.ts`)은 켰거나 3D 가 실패했을 때만 `import()`.
- 3D 화면은 여는 순간 받기 시작(`load3D`).
- 엔진 없이 쓰는 값은 `render/dir.ts`(발 자리 `HERO`, `CLASSIC_KEY`, 낮밤 `nightAt`)와 `icons.ts`(초상 주소)로 옮김.
- `tests/unit/firstload.test.ts`: `main.ts` 에서 바로 이어진 파일을 따라가 pixi·three 가 안 묶이는지, 3D 화면에 pixi 가 안 묶이는지 봄.

## 잰 것
