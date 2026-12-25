// 지도 연결: 2장(가라앉은 왕도) 입구 포털에서 보스 자리와 두 구역까지 걸어갈 수 있어야 함
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPath, portals, SUNKEN_BOSS, DUNGEON_BOSS, IGNAR_BOSS, HALV_BOSS, AUREL_BOSS, NYX_BOSS, ELION_BOSS, ORDEN_BOSS, VELAS_BOSS, ASHARA_BOSS, RIEL_BOSS, SOLEN_BOSS, SERAPH_BOSS, NOERA_BOSS, ISEREN_BOSS, KAIREN_BOSS, VEYRA_BOSS, ORWIN_BOSS, EIL_BOSS, TESRA_BOSS, URVA_BOSS, HESRIN_BOSS, ARVEN_BOSS, zoneAt, blocked, W, H, G2, G4, G5, G6, G7, G8, G9, G10, G11, G12, G13, G14, G15, G24, worldOf, routeOf, decos } from '../../src/world/map.ts';

test('2장: 입구 포털 ↔ 지하 성채 보스방 포털, 입구에서 여왕 자리까지 길', () => {
  const into = portals.find(p => p.n === '가라앉은 왕도로'), back = portals.find(p => p.n === '지하 성채로');
  assert.ok(into && back, '포털 2개');
  assert.equal(worldOf(into!.y), 1); assert.equal(worldOf(back!.y), 2);
  assert.ok(findPath(Math.floor(DUNGEON_BOSS.x), Math.floor(DUNGEON_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '보스방 → 왕도 포털');
  const s = into!.to;
  assert.ok(!blocked(Math.floor(s.x), Math.floor(s.y)), '도착 칸 이동 가능');
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(SUNKEN_BOSS.x), Math.floor(SUNKEN_BOSS.y)), '입구 → 여왕');
});

test('2장: 구역 6·7 걸을 수 있는 칸이 충분하고 대부분 입구와 이어짐', () => {
  const s = portals.find(p => p.n === '가라앉은 왕도로')!.to;
  for (const z of [6, 7]) {
    let open = 0, reach = 0;
    for (let y = G2; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('3장: 수몰 왕궁 ↔ 잿불의 근원 포털, 입구에서 이그나르까지 길, 구역 9·10 연결', () => {
  const into = portals.find(p => p.n === '잿불의 근원으로'), back = portals.find(p => p.n === '수몰 왕궁으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 2); assert.equal(routeOf(back!.y), 3); assert.equal(worldOf(into!.to.y), 4);
  assert.ok(findPath(Math.floor(SUNKEN_BOSS.x), Math.floor(SUNKEN_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '여왕 자리 → 3장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(IGNAR_BOSS.x), Math.floor(IGNAR_BOSS.y)), '입구 → 이그나르');
  assert.equal(zoneAt(IGNAR_BOSS.x, IGNAR_BOSS.y), 10);
  for (const z of [9, 10]) {
    let open = 0, reach = 0;
    for (let y = G4; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('4장: 이그나르 공터 ↔ 잿눈 설원 포털, 입구에서 할바른까지 길, 구역 11·12 연결', () => {
  const into = portals.find(p => p.n === '잿눈 설원으로'), back = portals.find(p => p.n === '잿불 심연으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 3); assert.equal(routeOf(back!.y), 4); assert.equal(worldOf(into!.to.y), 5); assert.equal(into!.lv, 50);
  assert.ok(findPath(Math.floor(IGNAR_BOSS.x), Math.floor(IGNAR_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '이그나르 자리 → 4장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(HALV_BOSS.x), Math.floor(HALV_BOSS.y)), '입구 → 할바른');
  assert.equal(zoneAt(HALV_BOSS.x, HALV_BOSS.y), 12);
  for (const z of [11, 12]) {
    let open = 0, reach = 0;
    for (let y = G5; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('모든 구역에 지역 조명 색이 있다(빠지면 2D 화면이 검게 됨)', async () => {
  const { STYLE } = await import('../../src/render/style.ts');
  const { ZN } = await import('../../src/data/defs.ts');
  for (let z = 0; z < ZN.length; z++) assert.equal(typeof STYLE.zoneTint[z], 'number', `${z} ${ZN[z]}`);
});

test('5장: 할바른 공터 ↔ 폭풍 절벽 포털, 입구에서 아우렐까지 길, 구역 13·14 연결', () => {
  const into = portals.find(p => p.n === '폭풍 절벽으로'), back = portals.find(p => p.n === '얼어붙은 왕릉으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 4); assert.equal(routeOf(back!.y), 5); assert.equal(worldOf(into!.to.y), 6); assert.equal(into!.lv, 60);
  assert.ok(findPath(Math.floor(HALV_BOSS.x), Math.floor(HALV_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '할바른 자리 → 5장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(AUREL_BOSS.x), Math.floor(AUREL_BOSS.y)), '입구 → 아우렐');
  assert.equal(zoneAt(AUREL_BOSS.x, AUREL_BOSS.y), 14);
  for (const z of [13, 14]) {
    let open = 0, reach = 0;
    for (let y = G6; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('6장: 아우렐 공터 ↔ 공허 해안 포털, 입구에서 녹스까지 길, 구역 15·16 연결', () => {
  const into = portals.find(p => p.n === '공허 해안으로'), back = portals.find(p => p.n === '잿빛 왕좌로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 5); assert.equal(routeOf(back!.y), 6); assert.equal(worldOf(into!.to.y), 7); assert.equal(into!.lv, 70);
  assert.ok(findPath(Math.floor(AUREL_BOSS.x), Math.floor(AUREL_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '아우렐 자리 → 6장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(NYX_BOSS.x), Math.floor(NYX_BOSS.y)), '입구 → 녹스');
  assert.equal(zoneAt(NYX_BOSS.x, NYX_BOSS.y), 16);
  for (const z of [15, 16]) {
    let open = 0, reach = 0;
    for (let y = G7; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('7장: 녹스 공터 ↔ 유리 사막 포털, 입구에서 엘리온까지 길, 구역 17·18 연결', () => {
  const into = portals.find(p => p.n === '유리 사막으로'), back = portals.find(p => p.n === '공허의 성소로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 6); assert.equal(routeOf(back!.y), 7); assert.equal(worldOf(into!.to.y), 8); assert.equal(into!.lv, 80);
  assert.ok(findPath(Math.floor(NYX_BOSS.x), Math.floor(NYX_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '녹스 자리 → 7장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(ELION_BOSS.x), Math.floor(ELION_BOSS.y)), '입구 → 엘리온');
  assert.equal(zoneAt(ELION_BOSS.x, ELION_BOSS.y), 18);
  for (const z of [17, 18]) {
    let open = 0, reach = 0;
    for (let y = G8; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('8장: 엘리온 공터 ↔ 잿하늘 고원 포털, 입구에서 오르덴까지 길, 구역 19·20 연결', () => {
  const into = portals.find(p => p.n === '잿하늘 고원으로'), back = portals.find(p => p.n === '별빛 신전으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 7); assert.equal(routeOf(back!.y), 8); assert.equal(worldOf(into!.to.y), 9); assert.equal(into!.lv, 90);
  assert.ok(findPath(Math.floor(ELION_BOSS.x), Math.floor(ELION_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '엘리온 자리 → 8장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(ORDEN_BOSS.x), Math.floor(ORDEN_BOSS.y)), '입구 → 오르덴');
  assert.equal(zoneAt(ORDEN_BOSS.x, ORDEN_BOSS.y), 20);
  for (const z of [19, 20]) {
    let open = 0, reach = 0;
    for (let y = G9; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('9장: 오르덴 공터 ↔ 재빛 해협 포털, 입구에서 벨라스까지 길, 구역 21·22 연결', () => {
  const into = portals.find(p => p.n === '재빛 해협으로'), back = portals.find(p => p.n === '근원의 제단으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 8); assert.equal(routeOf(back!.y), 9); assert.equal(worldOf(into!.to.y), 10); assert.equal(into!.lv, 100);
  assert.ok(findPath(Math.floor(ORDEN_BOSS.x), Math.floor(ORDEN_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '오르덴 자리 → 9장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(VELAS_BOSS.x), Math.floor(VELAS_BOSS.y)), '입구 → 벨라스');
  assert.equal(zoneAt(VELAS_BOSS.x, VELAS_BOSS.y), 22);
  for (const z of [21, 22]) {
    let open = 0, reach = 0;
    for (let y = G10; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('10장: 벨라스 공터 ↔ 부서진 하늘길 포털, 입구에서 아샤라까지 길, 구역 23·24 연결', () => {
  const into = portals.find(p => p.n === '부서진 하늘길로'), back = portals.find(p => p.n === '침묵의 탑으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 9); assert.equal(routeOf(back!.y), 10); assert.equal(worldOf(into!.to.y), 11); assert.equal(into!.lv, 110);
  assert.ok(findPath(Math.floor(VELAS_BOSS.x), Math.floor(VELAS_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '벨라스 자리 → 10장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(ASHARA_BOSS.x), Math.floor(ASHARA_BOSS.y)), '입구 → 아샤라');
  assert.equal(zoneAt(ASHARA_BOSS.x, ASHARA_BOSS.y), 24);
  for (const z of [23, 24]) {
    let open = 0, reach = 0;
    for (let y = G11; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('11장: 아샤라 공터 ↔ 불씨의 정원 포털, 입구에서 리엘까지 길, 구역 25·26 연결', () => {
  const into = portals.find(p => p.n === '불씨의 정원으로'), back = portals.find(p => p.n === '첫 불의 옥좌로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 10); assert.equal(routeOf(back!.y), 11); assert.equal(worldOf(into!.to.y), 12); assert.equal(into!.lv, 120);
  assert.ok(findPath(Math.floor(ASHARA_BOSS.x), Math.floor(ASHARA_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '아샤라 자리 → 11장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(RIEL_BOSS.x), Math.floor(RIEL_BOSS.y)), '입구 → 리엘');
  assert.equal(zoneAt(RIEL_BOSS.x, RIEL_BOSS.y), 26);
  for (const z of [25, 26]) {
    let open = 0, reach = 0;
    for (let y = G12; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('12장: 리엘 공터 ↔ 빛바랜 성벽 길 포털, 입구에서 솔렌까지 길, 구역 27·28 연결', () => {
  const into = portals.find(p => p.n === '빛바랜 성벽 길로'), back = portals.find(p => p.n === '새벽의 대성당으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 11); assert.equal(routeOf(back!.y), 12); assert.equal(worldOf(into!.to.y), 13); assert.equal(into!.lv, 130);
  assert.ok(findPath(Math.floor(RIEL_BOSS.x), Math.floor(RIEL_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '리엘 자리 → 12장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(SOLEN_BOSS.x), Math.floor(SOLEN_BOSS.y)), '입구 → 솔렌');
  assert.equal(zoneAt(SOLEN_BOSS.x, SOLEN_BOSS.y), 28);
  for (const z of [27, 28]) {
    let open = 0, reach = 0;
    for (let y = G13; y < G14; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('13장: 솔렌 공터 ↔ 빛고리 고원 포털, 입구에서 세라핀까지 길, 구역 29·30 연결', () => {
  const into = portals.find(p => p.n === '빛고리 고원으로'), back = portals.find(p => p.n === '여명의 왕좌로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 12); assert.equal(routeOf(back!.y), 13); assert.equal(worldOf(into!.to.y), 14); assert.equal(into!.lv, 140);
  assert.ok(findPath(Math.floor(SOLEN_BOSS.x), Math.floor(SOLEN_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '솔렌 자리 → 13장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(SERAPH_BOSS.x), Math.floor(SERAPH_BOSS.y)), '입구 → 세라핀');
  assert.equal(zoneAt(SERAPH_BOSS.x, SERAPH_BOSS.y), 30);
  for (const z of [29, 30]) {
    let open = 0, reach = 0;
    for (let y = G14; y < G15; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('14장: 세라핀 공터 ↔ 운해의 계단 포털, 입구에서 노에라까지 길, 구역 31·32 연결', () => {
  const into = portals.find(p => p.n === '운해의 계단으로'), back = portals.find(p => p.n === '고리의 성소로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 13); assert.equal(routeOf(back!.y), 14); assert.equal(worldOf(into!.to.y), 15); assert.equal(into!.lv, 150);
  assert.ok(findPath(Math.floor(SERAPH_BOSS.x), Math.floor(SERAPH_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '세라핀 자리 → 14장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(NOERA_BOSS.x), Math.floor(NOERA_BOSS.y)), '입구 → 노에라');
  assert.equal(zoneAt(NOERA_BOSS.x, NOERA_BOSS.y), 32);
  for (const z of [31, 32]) {
    let open = 0, reach = 0;
    for (let y = G15; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('74 15장: 노에라 공터 ↔ 떠도는 하늘섬 포털, 입구에서 이세른까지 길, 구역 33·34 연결', () => {
  const into = portals.find(p => p.n === '떠도는 하늘섬으로'), back = portals.find(p => p.n === '고리의 정점으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 14); assert.equal(routeOf(back!.y), 15); assert.equal(worldOf(into!.to.y), 16); assert.equal(into!.lv, 160);
  assert.ok(findPath(Math.floor(NOERA_BOSS.x), Math.floor(NOERA_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '노에라 자리 → 15장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(ISEREN_BOSS.x), Math.floor(ISEREN_BOSS.y)), '입구 → 이세른');
  assert.equal(zoneAt(ISEREN_BOSS.x, ISEREN_BOSS.y), 34);
  for (const z of [33, 34]) {
    let open = 0, reach = 0;
    for (let y = 920; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('76 16장: 이세른 공터 ↔ 잿빛 왕관의 들 포털, 입구에서 카이렌까지 길, 구역 35·36 연결', () => {
  const into = portals.find(p => p.n === '잿빛 왕관의 들로'), back = portals.find(p => p.n === '먼 땅의 관문으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 15); assert.equal(routeOf(back!.y), 16); assert.equal(worldOf(into!.to.y), 17); assert.equal(into!.lv, 170);
  assert.ok(findPath(Math.floor(ISEREN_BOSS.x), Math.floor(ISEREN_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '이세른 자리 → 16장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(KAIREN_BOSS.x), Math.floor(KAIREN_BOSS.y)), '입구 → 카이렌');
  assert.equal(zoneAt(KAIREN_BOSS.x, KAIREN_BOSS.y), 36);
  for (const z of [35, 36]) {
    let open = 0, reach = 0;
    for (let y = 980; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('66 13장 고원 풀·꽃 소품, 13·14장 성역엔 뼈 없음', () => {
  const up = decos.filter(d => d.y >= G14);
  assert.ok(up.filter(d => d.y < G15 && (d.kind === 'grass' || d.kind === 'flower')).length > 100, '고원 풀·꽃');
  assert.equal(up.filter(d => d.y < G24 && d.kind === 'bones').length, 0, '성소·정점 뼈 없음');
});

test('82 17장: 카이렌 공터 ↔ 잿풀 골짜기 포털, 입구에서 베이라까지 길, 구역 37·38 연결', () => {
  const into = portals.find(p => p.n === '잿풀 골짜기로'), back = portals.find(p => p.n === '첫 왕관의 무덤으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 16); assert.equal(routeOf(back!.y), 17); assert.equal(worldOf(into!.to.y), 18); assert.equal(into!.lv, 180);
  assert.ok(findPath(Math.floor(KAIREN_BOSS.x), Math.floor(KAIREN_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '카이렌 자리 → 17장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(VEYRA_BOSS.x), Math.floor(VEYRA_BOSS.y)), '입구 → 베이라');
  assert.equal(zoneAt(VEYRA_BOSS.x, VEYRA_BOSS.y), 38);
  for (const z of [37, 38]) {
    let open = 0, reach = 0;
    for (let y = 1040; y < 1100; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('90 18장: 베이라 공터 ↔ 첫 잎의 숲 포털, 입구에서 오르윈까지 길, 구역 39·40 연결', () => {
  const into = portals.find(p => p.n === '첫 잎의 숲으로'), back = portals.find(p => p.n === '첫 뿌리의 굴로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 17); assert.equal(routeOf(back!.y), 18); assert.equal(worldOf(into!.to.y), 19); assert.equal(into!.lv, 190);
  assert.ok(findPath(Math.floor(VEYRA_BOSS.x), Math.floor(VEYRA_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '베이라 자리 → 18장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(ORWIN_BOSS.x), Math.floor(ORWIN_BOSS.y)), '입구 → 오르윈');
  assert.equal(zoneAt(ORWIN_BOSS.x, ORWIN_BOSS.y), 40);
  for (const z of [39, 40]) {
    let open = 0, reach = 0;
    for (let y = 1100; y < 1160; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('98 19장: 오르윈 공터 ↔ 바람 잎 고원 포털, 입구에서 에일까지 길, 구역 41·42 연결', () => {
  const into = portals.find(p => p.n === '바람 잎 고원으로'), back = portals.find(p => p.n === '첫 씨앗의 제단으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 18); assert.equal(routeOf(back!.y), 19); assert.equal(worldOf(into!.to.y), 20); assert.equal(into!.lv, 200);
  assert.ok(findPath(Math.floor(ORWIN_BOSS.x), Math.floor(ORWIN_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '오르윈 자리 → 19장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(EIL_BOSS.x), Math.floor(EIL_BOSS.y)), '입구 → 에일');
  assert.equal(zoneAt(EIL_BOSS.x, EIL_BOSS.y), 42);
  for (const z of [41, 42]) {
    let open = 0, reach = 0;
    for (let y = 1160; y < 1220; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('107 20장: 에일 공터 ↔ 구름 바람 협곡 포털, 입구에서 테스라까지 길, 구역 43·44 연결', () => {
  const into = portals.find(p => p.n === '구름 바람 협곡으로'), back = portals.find(p => p.n === '첫 바람의 탑으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 19); assert.equal(routeOf(back!.y), 20); assert.equal(worldOf(into!.to.y), 21); assert.equal(into!.lv, 210);
  assert.ok(findPath(Math.floor(EIL_BOSS.x), Math.floor(EIL_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '에일 자리 → 20장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(TESRA_BOSS.x), Math.floor(TESRA_BOSS.y)), '입구 → 테스라');
  assert.equal(zoneAt(TESRA_BOSS.x, TESRA_BOSS.y), 44);
  for (const z of [43, 44]) {
    let open = 0, reach = 0;
    for (let y = 1220; y < 1280; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('115 21장: 테스라 공터 ↔ 번개 구름 고개 포털, 입구에서 우르바까지 길, 구역 45·46 연결', () => {
  const into = portals.find(p => p.n === '번개 구름 고개로'), back = portals.find(p => p.n === '첫 폭풍의 둥지로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 20); assert.equal(routeOf(back!.y), 21); assert.equal(worldOf(into!.to.y), 22); assert.equal(into!.lv, 220);
  assert.ok(findPath(Math.floor(TESRA_BOSS.x), Math.floor(TESRA_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '테스라 자리 → 21장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(URVA_BOSS.x), Math.floor(URVA_BOSS.y)), '입구 → 우르바');
  assert.equal(zoneAt(URVA_BOSS.x, URVA_BOSS.y), 46);
  for (const z of [45, 46]) {
    let open = 0, reach = 0;
    for (let y = 1280; y < 1340; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('122 22장: 우르바 공터 ↔ 맑은 하늘 들판 포털, 입구에서 아르벤까지 길, 구역 47·48 연결', () => {
  const into = portals.find(p => p.n === '맑은 하늘 들판으로'), back = portals.find(p => p.n === '첫 천둥의 제단으로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 21); assert.equal(routeOf(back!.y), 22); assert.equal(worldOf(into!.to.y), 23); assert.equal(into!.lv, 230);
  assert.ok(findPath(Math.floor(URVA_BOSS.x), Math.floor(URVA_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '우르바 자리 → 22장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(ARVEN_BOSS.x), Math.floor(ARVEN_BOSS.y)), '입구 → 아르벤');
  assert.equal(zoneAt(ARVEN_BOSS.x, ARVEN_BOSS.y), 48);
  for (const z of [47, 48]) {
    let open = 0, reach = 0;
    for (let y = 1340; y < 1400; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});

test('198 23장: 아르벤의 왕좌 ↔ 노을 갈대 벌판 포털, 입구에서 헤스린까지 길, 구역 58·59 연결, 앞 구역 자리는 그대로', () => {
  const into = portals.find(p => p.n === '노을 갈대 벌판으로'), back = portals.find(p => p.n === '첫 하늘의 왕좌로');
  assert.ok(into && back, '포털 2개');
  assert.equal(routeOf(into!.y), 22); assert.equal(routeOf(back!.y), 23); assert.equal(worldOf(into!.to.y), 33); assert.equal(into!.lv, 240);
  assert.ok(findPath(Math.floor(ARVEN_BOSS.x), Math.floor(ARVEN_BOSS.y), Math.floor(into!.x), Math.floor(into!.y)), '아르벤 자리 → 23장 포털');
  const s = into!.to;
  assert.ok(findPath(Math.floor(s.x), Math.floor(s.y), Math.floor(HESRIN_BOSS.x), Math.floor(HESRIN_BOSS.y)), '입구 → 헤스린');
  assert.equal(zoneAt(HESRIN_BOSS.x, HESRIN_BOSS.y), 59);
  assert.deepEqual([1399, 1400, 1819, 1820, 1880, 1939, 1940].map(y => zoneAt(40, y)), [48, 49, 55, 56, 57, 57, 58], '저장본에 남은 구역 번호가 안 바뀜'); for (const y of [1400, 1700, 1820, 1939]) assert.equal(routeOf(y), -1);
  for (const z of [58, 59]) {
    let open = 0, reach = 0;
    for (let y = 1940; y < H; y += 3) for (let x = 0; x < W; x += 3) if (zoneAt(x, y) === z && !blocked(x, y)) { open++; if (findPath(Math.floor(s.x), Math.floor(s.y), x, y)) reach++; }
    assert.ok(open > 80, `구역 ${z} 열린 칸 ${open}`);
    assert.ok(reach / open > .85, `구역 ${z} 연결 비율 ${(reach / open).toFixed(2)}`);
  }
});
