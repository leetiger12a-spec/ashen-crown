import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { Spikes, spikeGeo } from '../../src/render3d/spikes3d.ts';
test('186 솟는 가시: 덫·서리 고리에 심기고, 땅에서 솟았다가 모두 사라지며 넘치지 않음', () => {
  const sc = new THREE.Scene(), K = new Spikes(sc); for (const [id, life] of [['trap', 2.6], ['nova', 2]] as const) { K.out(id, 3, 4, 2, .5); assert.ok(K.live >= 12 && K.live <= 48, `${id} ${K.live}`); K.update(.4); const m = sc.children.at(-1) as THREE.InstancedMesh; assert.ok(m.visible && m.count === K.live); for (let i = 0; i < 6; i++) K.out(id, 0, 0, 2); assert.ok(K.live <= 48); for (let t = 0; t < life; t += .05) K.update(.05); assert.equal(K.live, 0, id); K.update(.05); assert.equal(m.visible, false); }
  for (const ice of [true, false]) { const g = spikeGeo(ice); g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox!.max.y - 1) < .01); }
});
