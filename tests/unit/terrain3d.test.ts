// 실시간 3D 땅: 꼭짓점 섞임 비율이 이웃 칸을 제대로 반영하는지(풀 한가운데는 풀만, 물가는 반반, 물속은 낮음)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vertexMix, KIND } from '../../src/render3d/terrainmix.ts';
import { map, W, H, Tl } from '../../src/world/map.ts';

const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < W && y < H ? map[y * W + x] : -1);
const around = (gx: number, gy: number) => [at(gx - 1, gy - 1), at(gx, gy - 1), at(gx - 1, gy), at(gx, gy)];

test('모든 지도 칸 종류에 바닥 정의가 있음(빈 칸 제외)', () => {
  const kinds = new Set(map); kinds.delete(Tl.VD);
  for (const k of kinds) assert.ok(KIND[k], `칸 ${k} 정의 없음`);
});

test('섞임 비율 합 1, 네 칸이 같으면 그 그림만, 물가는 섞이고 낮아짐', () => {
  let same = 0, shore = 0;
  for (let gy = 1; gy < H; gy++) for (let gx = 1; gx < W; gx++) {
    const a = around(gx, gy); if (a.includes(Tl.VD)) continue;
    const m = vertexMix(gx, gy), sum = m.w.reduce((p, q) => p + q, 0);
    assert.ok(Math.abs(sum - 1) < 1e-6, `(${gx},${gy}) 합 ${sum}`);
    if (a.every(t => t === Tl.G)) { assert.equal(m.w[0], 1); assert.equal(m.h, 0); same++; }
    const nw = a.filter(t => t === Tl.WA).length;
    if (nw === 2 && a.some(t => t === Tl.G)) { assert.ok(m.w[3] === .5 && m.h < 0 && m.h > -.1); shore++; }
    if (nw === 4) assert.ok(m.h <= -.1 + 1e-9);
  }
  assert.ok(same > 100 && shore > 0, `풀 ${same}, 물가 ${shore}`);
});

test('바닥 반복 줄 없애기(v32): 풀·모래·흙을 두 좌표로 읽어 잡음으로 섞음', async () => {
  const { readFileSync } = await import('node:fs');
  const s = readFileSync('src/render3d/terrain3d.ts', 'utf8');
  for (const t of ['tG', 'tS', 'tD']) assert.match(s, new RegExp(`aTile\\(${t}, q`), `${t} 반복 줄 없애기`);
  assert.match(s, /'\s*\+ ANTI_TILE \+ PAVE \+ RIPPLE/, '셰이더 앞머리에 함수 넣음');
  assert.match(s, /pv = rest > \.004 \? pave\(vWp\)/, '그림 없는 칸(마을 광장·폐허)은 돌바닥 무늬(v59)');
  assert.match(s, /mat2\(\.788, \.616, -\.616, \.788\)/, '두 번째 좌표는 돌림(약 38°)');
});

test('바닥 경계(v132): 풀·돌바닥 몫의 색을 나눠 넘김(합은 그대로, 비율이 0이면 색도 0)', () => {
  let mixed = 0; for (let gy = 5; gy < 120; gy += 3) for (let gx = 5; gx < 60; gx += 2) { const m = vertexMix(gx, gy); if (!m.n) continue; for (const k of ['r', 'g', 'b'] as const) { assert.ok(m.gr[k] + m.pv[k] <= m.col[k] + 1e-6); if (!m.w[0]) assert.equal(m.gr[k], 0); if (!m.w[4]) assert.equal(m.pv[k], 0); if (m.w[0] === 1) assert.ok(Math.abs(m.gr[k] - m.col[k]) < 1e-6); } if (m.w[0] && m.w[4]) mixed++; } assert.ok(mixed > 5, `경계 ${mixed}`);
});
