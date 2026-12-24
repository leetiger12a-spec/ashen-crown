// 실시간 3D 배경 조각 자리: 다리는 물 위 길에만, 성문은 성벽 틈에, 울타리는 걸을 수 있는 칸과 막힌 칸 사이에만, 계단은 지하 바닥에. 카메라는 확대할 때만 낮아짐
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bridges, gates, fenceEdges, stairs, origWater } from '../../src/render3d/envmap.ts';
import { camPitch, ridge } from '../../src/render3d/sky3d.ts';
import { map, W, Tl, blocked } from '../../src/world/map.ts';

const at = (x: number, y: number) => map[y * W + x];

test('다리: 물 지나는 길마다 하나, 덮는 칸은 모두 걸을 수 있음, 길이 3칸 이상', () => {
  const B = bridges(); assert.ok(B.length >= 2, `다리 ${B.length}`);
  for (const b of B) {
    let wet = 0;
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) { assert.ok(!blocked(x, y), `(${x},${y}) 막힌 칸`); if (origWater(x, y)) wet++; }
    assert.ok(wet > 0 && (b.horiz ? b.x1 - b.x0 : b.y1 - b.y0) >= 3);
  }
});

test('성문 4곳: 가운데는 걸을 수 있고, 양쪽 탑 자리는 성벽 근처', () => {
  const G = gates(); assert.equal(G.length, 4);
  for (const g of G) {
    assert.ok(!blocked(Math.floor(g.x), Math.floor(g.y)), `성문 (${g.x},${g.y}) 막힘`);
    for (const s of [-1, 1]) { const tx = Math.floor(g.x - g.ny * s * 2.05), ty = Math.floor(g.y + g.nx * s * 2.05); let wall = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(tx + dx, ty + dy) === Tl.WL) wall = true;
      assert.ok(wall, `탑 (${tx},${ty}) 근처 성벽 없음`); }
  }
});

test('울타리: 늘 걸을 수 있는 칸과 막힌 칸 사이', () => {
  const F = fenceEdges(); assert.ok(F.length > 20, `울타리 ${F.length}`);
  for (const f of F) {
    const ax = Math.floor(f.vert ? f.x - .2 : f.x), ay = Math.floor(f.vert ? f.y : f.y - .2), bx = Math.floor(f.vert ? f.x + .2 : f.x), by = Math.floor(f.vert ? f.y : f.y + .2);
    assert.notEqual(blocked(ax, ay), blocked(bx, by), `(${f.x},${f.y})`);
  }
});

test('계단: 지하 쪽 포털 옆 걸을 수 있는 칸', () => {
  const S = stairs(); assert.ok(S.length >= 2);
  for (const s of S) { assert.ok(!blocked(Math.floor(s.x), Math.floor(s.y))); assert.ok(s.dx + s.dy === -1, `카메라를 등진 계단 ${s.x},${s.y}`); }
});

test('카메라: zoom≤1·지하는 45°, 지상 확대할수록 낮아져 최대 확대에서 20°', () => {
  const d = (r: number) => r * 180 / Math.PI;
  assert.equal(Math.round(d(camPitch(1, true))), 45); assert.equal(Math.round(d(camPitch(.6, true))), 45); assert.equal(Math.round(d(camPitch(3, false))), 45);
  assert.equal(Math.round(d(camPitch(3, true))), 20);
  for (let z = 1; z < 3; z += .1) assert.ok(camPitch(z + .1, true) <= camPitch(z, true));
  for (let a = 0; a < 6.3; a += .05) for (const k of [0, 1]) { const h = ridge(a, k); assert.ok(h >= 6 && h <= 31, `${a} ${h}`); }
});

test('물면 깊이: 땅 0, 물가 물 1, 물 한가운데 3, 다리 밑도 물', async () => {
  const { waterDepth } = await import('../../src/render3d/water3d.ts');
  const { d, wet } = waterDepth(); let deep = 0, edge = 0;
  for (let y = 1; y < 79; y++) for (let x = 1; x < W - 1; x++) {
    const v = d[y * W + x]; if (!wet(x, y)) { assert.equal(v, 0); continue; }
    const dry = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !wet(x + dx, y + dy));
    if (dry) { assert.equal(v, 1); edge++; } if (v === 3) deep++;
  }
  assert.ok(edge > 50 && deep > 10, `물가 ${edge} 깊은 곳 ${deep}`);
  for (const b of bridges()) { let w = 0; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (wet(x, y)) w++; assert.ok(w > 0); }
});

test('절벽·언덕: 걸을 수 있는 칸에 닿은 꼭짓점은 높이 0, 숲·바위 안쪽은 솟음, 지하는 0', async () => {
  const { cliffH } = await import('../../src/render3d/envmap.ts');
  let up = 0;
  for (let gy = 0; gy <= 80; gy++) for (let gx = 0; gx <= W; gx++) {
    const walk = [[gx - 1, gy - 1], [gx, gy - 1], [gx - 1, gy], [gx, gy]].some(([x, y]) => x >= 0 && y >= 0 && x < W && y < 80 && !blocked(x, y));
    const h = cliffH(gx, gy); if (walk) assert.equal(h, 0, `(${gx},${gy}) 걷는 곳 ${h}`); else if (h > .3) up++;
    assert.ok(h >= 0 && h < 8);
  }
  assert.ok(up > 300, `솟은 꼭짓점 ${up}`);
  for (let gx = 0; gx <= W; gx += 7) assert.equal(cliffH(gx, 120), 0);
  assert.ok(cliffH(-3, 30) > 3 && cliffH(40, -3) > 3);
});
