import { test } from 'node:test'; import assert from 'node:assert/strict';
import { HALL } from '../../src/render3d/halls.ts';
import { hallItems, isHallFloor, isPillar } from '../../src/render3d/hall3d.ts';
import { hallGeos } from '../../src/render3d/hallgeo3d.ts';
import { map, W, H, GH, Tl, zoneAt } from '../../src/world/map.ts';
const L = hallItems(), G = hallGeos();
test('10번 뒤 지하 홀은 모두 꾸밈 표가 있고 서로 다름', () => {
  const dark = new Set<number>(); for (let i = GH * W; i < map.length; i++) if (map[i] === Tl.DF) dark.add(zoneAt(i % W, Math.floor(i / W)));
  for (const z of dark) if (z >= 10) assert.ok(HALL[z], `${z}번 홀`); assert.equal(new Set(Object.values(HALL).map(h => JSON.stringify([h.c, h.f, h.fit]))).size, Object.keys(HALL).length);
});
test('세간: 홀마다 벽등이 있고, 바닥 칸에 서며, 모양이 있음', () => {
  for (const z of Object.keys(HALL)) assert.ok(L.filter(d => d.zone === +z && (d.kind === 'flame' || d.kind === 'gem')).length >= 8, z);
  for (const d of L) { assert.ok(G[d.kind], d.kind); assert.ok(isHallFloor(Math.floor(d.x), Math.floor(d.y)), `${d.kind} ${d.x},${d.y}`); } assert.ok(L.length < 1600, `${L.length}`);
});
test('모양: 숫자가 깨지지 않고 1만 1천 면 이하, 벽 안팎 범위', () => { for (const [k, g] of Object.entries(G)) { const n = g.index!.count / 3; assert.ok(n > 800 && n < 11000, `${k} ${n}`); for (const a of ['position', 'normal']) assert.ok(Array.from(g.attributes[a].array).every(Number.isFinite), k); g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(b.min.z > -.12 && b.max.z < 1.4 && b.max.y < 2.5 && b.min.y > -.4, k); } });
test('막힌 용암 칸(HS)도 홀 바닥에 포함(보이지 않는 벽 방지), 홀로 선 벽은 기둥', () => { let hs = 0, p = 0; for (let y = GH; y < H; y++) for (let x = 0; x < W; x++) if (zoneAt(x, y) === 10 && map[y * W + x] === Tl.HS) { hs++; assert.ok(isHallFloor(x, y)); } else if (isPillar(x, y)) p++; assert.ok(hs > 100 && p > 100, `${hs} ${p}`); });
