import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TBONES, treantBase, treantGeoOf, treantOf } from '../../src/render3d/treant3d.ts';
import { dknightBase } from '../../src/render3d/dknight3d.ts';
import { retarget } from '../../src/render3d/mx3d.ts';
import { KBONES } from '../../src/render3d/knight3d.ts';
import { mobModel } from '../../src/render3d/models3d.ts';
import { MD } from '../../src/data/defs.ts';

test('3D v92 나무 거인 셋: 제 몸, 값 유한, 뼈 무게 합 1, 면 수, 발이 땅에', () => {
  assert.deepEqual(['ashtr', 'barkg', 'islgol'].map(k => [mobModel(k, MD[k], '대역'), treantOf(k).geo]), [['treant', 0], ['treant', 1], ['treant', 2]]);
  for (const k of Object.keys(MD)) if (/나무 거인|껍질/.test(MD[k].n)) assert.equal(mobModel(k, MD[k], '대역'), 'treant', MD[k].n);
  assert.deepEqual(TBONES.map(b => b[0]), KBONES.map(b => b[0])); for (const b of TBONES) assert.ok(treantBase().getObjectByName(b[0]));
  for (const lite of [true, false]) for (const n of [0, 1, 2]) { const g = treantGeoOf(n, lite), w = g.attributes.skinWeight; assert.ok(g.index!.count / 3 < (lite ? 34000 : 110000), `면 ${g.index!.count / 3}`); for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite)); for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .02, `무게 ${i}`); g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox!.min.y) < .06, `발 ${g.boundingBox!.min.y}`); }
});
test('동작 옮기기: 축이 다른 뼈대의 자리 값은 버림(대역 흑기사 정강이가 머리 위로 솟던 버그)', () => {
  const src = dknightBase(), dst = dknightBase(), T = [0, 1], q = [0, 0, 0, 1, 0, 0, 0, 1];
  const c = new THREE.AnimationClip('idle', 1, [new THREE.VectorKeyframeTrack('hips.position', T, [0, 1.35, 0, 0, 1.35, 0]), new THREE.QuaternionKeyframeTrack('shinL.quaternion', T, q), new THREE.VectorKeyframeTrack('shinL.position', T, [0, .64, 0, 0, .64, 0]), new THREE.VectorKeyframeTrack('footL.scale', T, [2, 2, 2, 2, 2, 2])]);
  const r = retarget(c, src, dst); assert.deepEqual(r.tracks.map(t => t.name).sort(), ['hips.position', 'shinL.quaternion']);
});
