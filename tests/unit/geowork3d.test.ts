import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { readFileSync } from 'node:fs';
import { canWork, dump, fill, made } from '../../src/render3d/geowork.ts'; import { birdGeoOf } from '../../src/render3d/wing3d.ts';
const read = (f: string) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('몸을 스레드 사이로 넘겨도 배열·색인·털 정보가 그대로', () => {
  const g = birdGeoOf(0, true); g.userData.fur = { skin: 3, one: 6, n: 2 }; const shell = new THREE.BufferGeometry(); shell.setAttribute('옛것', new THREE.BufferAttribute(new Float32Array(3), 3)); let gone = 0; shell.addEventListener('dispose', () => gone++);
  const { p, move } = dump(g), q = structuredClone(p); assert.equal(new Set(move).size, move.length, '같은 버퍼를 두 번 넘기면 오류'); fill(shell, q);
  assert.equal(gone, 1, '그래픽 장치의 옛 배열을 치워야 함'); assert.deepEqual(Object.keys(shell.attributes).sort(), Object.keys(g.attributes).sort());
  for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], b = shell.attributes[k]; assert.equal(b.itemSize, a.itemSize); assert.equal(b.normalized, a.normalized); assert.equal(b.array.constructor, a.array.constructor); assert.deepEqual(b.array, a.array); }
  assert.deepEqual(shell.index?.array, g.index?.array); assert.deepEqual(shell.userData.fur, { skin: 3, one: 6, n: 2 }); delete g.userData.fur;
});
test('스레드를 못 쓰는 곳에서는 바로 지음', async () => {
  assert.equal(canWork(), false); const o = made('bird', 0, true, () => birdGeoOf(0, true)); assert.equal(o.g, birdGeoOf(0, true)); assert.equal(o.full, true); await o.p;
});
test('매 장면 화면 배치를 새로 계산하게 하는 읽기가 없음 · 웅덩이 햇빛 반사에 위 한도', () => {
  assert.doesNotMatch(read('src/render3d/hud3d.ts'), /client(Width|Height)/); assert.equal(read('src/render3d/scene3d.ts').match(/clientWidth/g)?.length, 1, 'resize 에서만');
  assert.match(read('src/render3d/terrain3d.ts'), /totalSpecular \/ \(1\. \+ 5\.5 \* totalSpecular\)/);
});
