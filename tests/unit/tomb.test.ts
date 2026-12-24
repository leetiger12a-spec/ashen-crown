// 182 일곱 봉인의 지하묘지: 두 주 바퀴, 봉인석, 저장본, 닫힌 방, 모양
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TB, SEALS, TSHOP, tombWeek, putStone, newTomb, fixTomb, litN } from '../../src/data/tomb.ts';
import { TOMB } from '../../src/world/tomb.ts';
import { blocked, shut, findPath, W } from '../../src/world/map.ts';
import { peril } from '../../src/world/depths.ts';
import { IT } from '../../src/data/defs.ts';
import { tombGeos } from '../../src/render3d/tombgeo3d.ts';
import { tmanGeo, tmanBase, propGeo, TMAN_MX, ORV_MX } from '../../src/render3d/tombmen3d.ts';

const Y = TOMB.y0, tile = (p: { x: number; y: number }) => [Math.floor(p.x), Math.floor(p.y)] as const;
test('182 모으는 주와 열린 주가 번갈고, 한 바퀴는 두 주', () => {
  const w = [2971, 2972, 2973, 2974].map(n => tombWeek(String(n))); assert.deepEqual(w.map(q => q.open), [false, true, false, true]); assert.equal(w[0].cy, w[1].cy); assert.equal(w[2].cy, w[3].cy); assert.notEqual(w[1].cy, w[2].cy);
});
test('182 봉인석은 고른 봉인부터 차고, 다 차면 남은 봉인으로, 일곱이 다 켜지면 더 안 들어감', () => {
  const t = newTomb(); t.pick = 3; for (let i = 1; i < TB.need; i++) assert.equal(putStone(t), -1); assert.equal(putStone(t), 3); assert.equal(litN(t), 1);
  const on: number[] = []; for (let i = 0; i < TB.need * 6; i++) { const r = putStone(t); if (r >= 0) on.push(r); } assert.deepEqual(on, [0, 1, 2, 4, 5, 6]); assert.equal(litN(t), 7); assert.equal(putStone(t), -2);
});
test('182 저장본: 없거나 망가진 값은 고쳐 읽음, 상인 물건은 모두 있는 물건', () => {
  assert.deepEqual(fixTomb(null), newTomb()); const f = fixTomb({ cy: 4 as never, st: [99, -3, 'x' as never], pick: 40, buy: [999], boss: 1 as never, n: 2.6 }); assert.deepEqual([f.cy, f.st, f.pick, f.buy[0], f.boss, f.n], ['', [TB.need, 0, 0, 0, 0, 0, 0], 6, TSHOP[0].max, false, 2]);
  assert.equal(SEALS.length, 7); for (const s of TSHOP) assert.ok(s.id === 'seal' || IT[s.id], s.id); assert.ok(IT.ocoin);
});
test('182 봉인이 꺼진 방에는 길이 없고, 그 방의 문만 열면 이어짐. 몬스터는 모두 닿는 빈 칸', () => {
  const [sx, sy] = tile({ x: TOMB.start.x, y: TOMB.start.y + Y }), go = (p: { x: number; y: number }) => { const [x, y] = tile(p); return !!findPath(sx, sy, x, y); }, set = (i: number, v: number) => { for (const p of TOMB.rooms[i].gate) shut[p.y * W + p.x] = v; };
  assert.ok(!blocked(sx, sy)); for (const [k, x, y] of TOMB.hubMobs) assert.ok(go({ x, y: y + Y }), `${k} ${x},${y}`);
  TOMB.rooms.forEach((_, i) => set(i, 1)); TOMB.rooms.forEach((r, i) => assert.equal(r.mobs.some(go), false, `방 ${i} 닫힘`));
  TOMB.rooms.forEach((r, i) => { set(i, 0); if (i === 6) for (const j of [0, 1, 2, 3, 4, 5]) set(j, 0); for (const m of r.mobs) { assert.ok(go(m), `방 ${i} ${m.k} ${m.x},${m.y - Y}`); const [x, y] = tile(m); assert.ok(!peril[y * W + x], '가시 위에 서 있음'); } if (i < 6) TOMB.rooms.forEach((q, j) => { if (j > i && j < 6 && i === 0) assert.equal(q.mobs.some(go), false, `${i}만 열었는데 ${j}`); }); });
  assert.ok(go({ x: TOMB.boss.x, y: TOMB.boss.y + Y })); TOMB.rooms.forEach((_, i) => set(i, 1));
});
test('182 묘지 물건과 사람 모양: 깨진 점 없음, 세모 수 한도, 가벼운 판이 더 가벼움, 동작이 모두 있음', () => {
  const sum = (o: Record<string, THREE.BufferGeometry>) => { let n = 0; for (const [k, g] of Object.entries(o)) { for (const v of g.attributes.position.array) if (!Number.isFinite(v)) assert.fail(k); const c = (g.index?.count ?? g.attributes.position.count) / 3; assert.ok(c > 0 && c < 100000, `${k} ${c}`); n += c; } return n; };
  const hi = sum(tombGeos()), lo = sum(tombGeos(true)); assert.ok(lo < hi, `${lo} ${hi}`); sum({ c: propGeo('censer'), r: propGeo('crozier') });
  for (const k of ['tguard', 'tpriest', 'twight', 'torven', 'neb'] as const) { sum({ [k]: tmanGeo(k) }); assert.ok(tmanBase(k), k); } assert.ok(Object.keys(TMAN_MX).length); assert.equal(new Set(Object.values(ORV_MX)).size, Object.keys(ORV_MX).length);
});
