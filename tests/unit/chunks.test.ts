// 바닥 청크 스트리밍 계획(chunks.ts)
import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkPlan, RING, type ChunkSt } from '../../src/render/chunks.ts';

const grid = () => { const L: ChunkSt[] = []; for (let cy = 0; cy < 10; cy++) for (let cx = -12; cx < 5; cx++) L.push({ cx, cy, done: false }); return L; };
const at = (L: ChunkSt[], cx: number, cy: number) => L.find(k => k.cx === cx && k.cy === cy)!;

test('화면 청크는 바로, 둘레는 가까운 순, 먼 청크는 내려놓기', () => {
  const L = grid(), C = 512;
  // 카메라 (256, 1280): 반폭 400·반높이 200 → 화면 x -144..656 → cx -1..1, y 1080..1480 → cy 2
  let p = chunkPlan(L, 256, 1280, 400, 200, C);
  assert.deepEqual(p.visMissing.map(k => [k.cx, k.cy]), [[-1, 2], [0, 2], [1, 2]]);
  assert.ok(p.next && Math.abs(p.next.cy - 2) <= 1 && p.next.cx >= -2 && p.next.cx <= 1, '다음은 화면 바로 옆');
  assert.equal(p.near, true);
  // 이미 구운 먼 청크는 해제 대상, 둘레 + 1청크 안쪽은 유지(되돌아올 때 다시 굽지 않게)
  at(L, -12, 9).done = true; at(L, 3, 2).done = true;
  p = chunkPlan(L, 256, 1280, 400, 200, C);
  assert.ok(p.unload.includes(at(L, -12, 9)));
  assert.ok(!p.unload.includes(at(L, 3, 2)), `둘레 ${RING.x}청크 + 1 안쪽은 유지`);
  // 모두 구우면 다음 없음
  for (const k of L) k.done = true;
  p = chunkPlan(L, 256, 1280, 400, 200, C);
  assert.equal(p.next, null); assert.equal(p.visMissing.length, 0);
});
