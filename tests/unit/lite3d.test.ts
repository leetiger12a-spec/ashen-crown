import { test } from 'node:test'; import assert from 'node:assert/strict';
import { noiseCube, vorCube, liteSource } from '../../src/render3d/lite3d.ts'; import { BAKE, wantTiles } from '../../src/render3d/bake3d.ts';
test('190 입체 잡음: 값이 고르고(평균 절반), 세포무늬는 가까운 거리 ≤ 다음 거리', () => {
  const a = noiseCube(); let s = 0; for (const v of a) s += v; assert.ok(Math.abs(s / a.length - 127.5) < 4, `${s / a.length}`); assert.ok(new Set(a).size > 200);
  const b = vorCube(); let m = 0; for (let i = 0; i < b.length; i += 2) { assert.ok(b[i] <= b[i + 1]); m += b[i]; } m = m / (b.length / 2) / 255 * 1.6; assert.ok(m > .4 && m < .7, `평균 거리 ${m}`);
});
test('190 가벼운 무늬 표시는 그 무늬를 쓰는 셰이더에만, #version 다음 줄에', () => {
  assert.equal(liteSource('#version 300 es\nuniform sampler3D tN3;'), '#version 300 es\n#define LITE\nuniform sampler3D tN3;'); assert.equal(liteSource('#version 300 es\nvoid main(){}'), '#version 300 es\nvoid main(){}');
});
test('190 땅 굽기: 가까운 조각부터, 다 구우면 끝, 한 걸음 옮기면 새로 들어온 줄만', () => {
  const n = BAKE.span / BAKE.tile, done: string[] = Array(n * n).fill(''), put = (l: ReturnType<typeof wantTiles>) => l.forEach(t => { done[t.slot] = `${t.x},${t.y}`; });
  const a = wantTiles(100, 700, done); assert.equal(a.length, n * n); assert.equal(new Set(a.map(t => t.slot)).size, n * n); assert.ok(Math.hypot((a[0].x + .5) * BAKE.tile - 100, (a[0].y + .5) * BAKE.tile - 700) < BAKE.tile); put(a);
  assert.equal(wantTiles(100, 700, done).length, 0); const b = wantTiles(100 + BAKE.tile, 700, done); assert.equal(b.length, n); put(b); assert.equal(wantTiles(100 + BAKE.tile, 700, done).length, 0); assert.equal(wantTiles(3, 3, Array(n * n).fill('')).length, n * n, '지도 가장자리');
});
