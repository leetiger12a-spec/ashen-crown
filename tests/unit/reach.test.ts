import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../../src/world/map.ts';
test('이동 문: 도착 자리는 모두 걸을 수 있고, 도착하자마자 다른 문에 닿지 않음', () => {
  assert.ok(M.portals.length >= 44);
  for (const p of M.portals) { assert.ok(p.stair === 'up' ? !M.blocked(Math.floor(p.to.x), Math.floor(p.to.y)) /* 문 안쪽: 걸어가는 길은 depths.test */ : M.reachable(Math.floor(p.to.x), Math.floor(p.to.y)), `${p.n} ${p.to.x},${p.to.y}`); assert.ok(M.portals.every(q => Math.hypot(q.x - p.to.x, q.y - p.to.y) >= .55), p.n); }
});
test('마을에서 이동 문만 따라가면 모든 장의 보스 자리까지 이어짐', () => {
  const { W, H, blocked, portals, TC } = M, seen = new Uint8Array(W * H), q: number[] = [], push = (x: number, y: number) => { const i = Math.floor(y) * W + Math.floor(x); if (!seen[i] && !blocked(Math.floor(x), Math.floor(y))) { seen[i] = 1; q.push(i); } };
  push(TC.x, TC.y + 3); for (let h = 0; h < q.length; h++) { const x = q[h] % W, y = (q[h] / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) push(x + a, y + b); for (const p of portals) if (Math.floor(p.x) === x && Math.floor(p.y) === y) push(p.to.x, p.to.y); }
  const B = Object.entries(M).filter(([k]) => /_BOSS$/.test(k)) as [string, { x: number; y: number }][]; assert.ok(B.length >= 22); B.push(...Object.entries(M.HI_SPOT));   // 205 고레벨 보스 셋도
  for (const [k, b] of B) assert.ok(seen[Math.floor(b.y) * W + Math.floor(b.x)], k);
});
test('몬스터는 갈 수 없는 외딴 칸에 생기지 않음(7장 바위 안쪽 89칸 등)', () => {
  for (const z of [1, 3, 17, 39]) for (let i = 0; i < 400; i++) { const p = M.spawnPos(z); assert.ok(M.reachable(Math.floor(p.x), Math.floor(p.y)), `${z}: ${p.x},${p.y}`); }
});
