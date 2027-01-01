// 297 마을 사람 몸을 별도 스레드에서 지어 넘겨도 바로 지은 것과 같음
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { dump, fill } from '../../src/render3d/geowork.ts'; import { FOLKS, folkGeo, folkLoad, handView } from '../../src/render3d/folkbody3d.ts'; import { kidGeo, kidLoad } from '../../src/render3d/kid3d.ts'; import { addLow } from '../../src/render3d/lowdraw.ts';
const send = (g: THREE.BufferGeometry) => fill(new THREE.BufferGeometry(), structuredClone(dump(g).p));
test('쥔 손이 있는 몸(대장장이): 편 손·쥔 손 면이 그대로', () => {
  const g = folkGeo('smith'), w = new THREE.BufferGeometry(); for (const k in g.attributes) w.setAttribute(k, g.attributes[k]); w.setIndex(g.userData.full as THREE.BufferAttribute); w.userData = { hands: g.userData.hands };
  const b = handView(send(w), ''); assert.deepEqual(b.index!.array, g.index!.array); assert.deepEqual(handView(b, 'LR').index!.array, handView(g, 'LR').index!.array); assert.deepEqual(b.attributes.position.array, g.attributes.position.array);
});
test('줄인 면을 붙여 넘긴 몸은 평소 원래 면만 그림', () => {
  const g = kidGeo('boy'), n = g.index!.count, l = addLow(g)!, b = send(g); assert.equal(b.drawRange.start, 0); assert.equal(b.drawRange.count, n); assert.deepEqual(b.userData.low, l); assert.equal(addLow(b), b.userData.low, '다시 줄이지 않음'); assert.ok(b.index!.count > n);
});
test('스레드를 못 쓰는 곳에서도 모두 지어짐', async () => { await kidLoad(); for (const k of Object.keys(FOLKS).slice(0, 2)) { await folkLoad(k); assert.ok(folkGeo(k).index!.count > 3000, k); } assert.ok(kidGeo('girl').index!.count > 3000); });
