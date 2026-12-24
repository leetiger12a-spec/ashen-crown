// 구워 둔 몬스터 몸(flesh3d): 파일이 코드와 같은 판이고, 압축을 풀면 깎은 몸 그대로이며, 크기·면 수가 정한 한도 안
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import { CARVE, make, stamp } from '../../tools/art/k3d/flesh.ts';
import * as THREE from 'three';
import { furCut, furry, grow, order } from '../../src/render3d/fur3d.ts';
import { FLESH, LAY, unpack, type FleshId } from '../../src/render3d/flesh3d.ts';
const ids = Object.values(FLESH).flat() as FleshId[], file = (id: string, l: boolean) => `src/assets/flesh/${id}_${l ? 'l' : 'h'}.bin`;
test('몸 코드를 고쳤으면 다시 구웠음(node tools/art/k3d/flesh.ts)', () => { assert.equal(readFileSync('src/assets/flesh/stamp.txt', 'utf8').trim(), stamp()); assert.deepEqual(Object.keys(CARVE).sort(), [...ids].sort()); });
for (const id of ids) test(`${id}: 압축을 풀면 깎은 몸과 같음`, async () => {
  const a = await make(id, true), b = unpack(readFileSync(file(id, true))), P = a.attributes.position, Q = b.attributes.position; assert.equal(P.count, Q.count); assert.deepEqual(Array.from(b.index!.array), Array.from(a.index!.array));
  const gap = (k: string, e: number) => { const x = a.attributes[k], y = b.attributes[k]; let m = 0; for (let i = 0; i < x.count; i++) for (let c = 0; c < x.itemSize; c++) m = Math.max(m, Math.abs(x.getComponent(i, c) - y.getComponent(i, c))); assert.ok(m < e, `${k} ${m}`); };
  gap('position', .0002); gap('normal', .02); gap('aC', .02); gap('aM', .01); gap('aQ', .002); gap('skinIndex', .5); gap('skinWeight', .02); if (a.attributes.aW) gap('aW', .0002);
});
test('촘촘한 몸: 면·파일 크기 한도, 값이 온전함', () => { let all = 0; for (const id of ids) { const g = unpack(readFileSync(file(id, false))), n = g.index!.count / 3; const sz = statSync(file(id, false)).size; all += sz; assert.ok(sz < 9e5, `${id} 용량 ${sz}`);   /* 종마다 그 몬스터가 나올 때만 받음 */ assert.ok(n > 50000 && n < 120000, `${id} 면 ${n}`); for (const k of Object.keys(g.attributes)) assert.ok(Array.from(g.attributes[k].array).every(Number.isFinite), `${id} ${k}`); } assert.ok(all < 15e6 /* 180: 바르고스 한 종만큼 늘림 */, `모두 ${all}`); });
test('털 겹: 앞의 몇 장만 그려도 뿌리부터 끝까지 고르고, 멀수록·그림자에서 덜 그림', () => {
  for (const n of LAY) { const o = order(n); assert.deepEqual([...o].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i)); const q = o.slice(0, 4).sort((a, b) => a - b); assert.equal(q[3], n - 1); assert.ok(q[0] <= n / 4); }
  assert.deepEqual([2, 8, 20].map(d => furCut(16, d)), [16, 8, 4]); assert.deepEqual([2, 8, 20].map(d => furCut(6, d)), [6, 4, 4]);
  const g = grow(unpack(readFileSync(file('wolf', false))), 16), f = g.userData.fur as { skin: number; one: number; n: number }, m = new THREE.Mesh(g); assert.equal(f.skin + f.one * f.n, g.index!.count); furry(m);
  const cam = new THREE.PerspectiveCamera(32, 1); cam.position.z = 14; cam.updateMatrixWorld(); m.onBeforeRender(null as never, null as never, cam, null as never, null as never, null as never); assert.equal(g.drawRange.count, f.skin + f.one * 4);
  m.onBeforeShadow(null as never, null as never, cam, cam, g, null as never, null as never); assert.equal(g.drawRange.count, f.skin);
  const W = g.attributes.aW, M = g.attributes.aM; let long = 0; for (let i = 0; i < W.count; i++) if (M.getZ(i) > 9.5) long = Math.max(long, Math.hypot(W.getX(i), W.getY(i), W.getZ(i))); assert.ok(long > .06 && long < .2, `털 길이 ${long}`);
});
