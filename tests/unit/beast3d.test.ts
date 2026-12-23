import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { JBONES, RBONES, jellyBase, jellyClips, jellyGeo, ratBase, ratClips, ratGeo } from '../../src/render3d/beast3d.ts';
import { skelGeoOf, skelOf } from '../../src/render3d/skel3d.ts';
import { WBONES, wolfBase, wolfClips, wolfGeoOf, wolfOf } from '../../src/render3d/wolf3d.ts';
import { mobModel } from '../../src/render3d/models3d.ts';
import { MD } from '../../src/data/defs.ts';

test('젤리·들쥐·늑대·해골: 모델 선택, 값이 모두 유한, 뼈 무게 합 1, 면 수 상한', () => {
  assert.deepEqual(['jelly', 'rat', 'skel', 'glskel'].map(k => mobModel(k, MD[k], 'dknight')), ['jelly', 'rat', 'skel2', 'skel2']);
  assert.deepEqual(['wolf', 'frwolf', 'vhound', 'ashhd'].map(k => [mobModel(k, MD[k], 'dknight'), wolfOf(k).geo]), [['wolf', 0], ['wolf', 1], ['wolf', 2], ['wolf', 3]]);
  assert.deepEqual([skelOf('skel').orn, skelOf('glskel').orn], [0, 1]);
  for (const [g, max] of [[jellyGeo(), 12000], [ratGeo(), 12000], [skelGeoOf(0), 21000], [skelGeoOf(1), 21000], ...[0, 1, 2, 3].map(n => [wolfGeoOf(n), 26000] as const)] as const) {
    const w = g.attributes.skinWeight; assert.ok(g.index!.count / 3 < max, `면 ${g.index!.count / 3}`);
    for (const k of Object.keys(g.attributes)) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
    for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `무게 ${i}`);
  }
});
test('코드로 만든 동작: 없는 뼈를 안 가리킴, 걷기·달리기는 처음과 끝이 이어짐, 때리는 순간이 치켜든 뒤', () => {
  for (const [base, C, B] of [[jellyBase(), jellyClips(), JBONES], [ratBase(), ratClips(), RBONES], [wolfBase(), wolfClips(), WBONES]] as const) {
    for (const [n] of B) assert.ok(base.getObjectByName(n), n);
    for (const [k, c] of Object.entries(C)) for (const t of c.tracks) {
      assert.ok(base.getObjectByName(t.name.split('.')[0]), `${k} ${t.name}`); const s = t.getValueSize(), v = t.values, e = v.length - s; assert.ok(v.every(Number.isFinite));
      if (k === 'idle' || k === 'walk' || k === 'run') for (let i = 0; i < s; i++) assert.ok(Math.abs(v[i] - v[e + i]) < .06, `${k} ${t.name} 이음매 ${v[i]} ${v[e + i]}`);
    }
    assert.ok(C.walk.userData.speed > 0 && C.run.userData.speed > C.walk.userData.speed); assert.ok(C.atk.userData.raise < C.atk.userData.contact);
    const mx = new THREE.AnimationMixer(base), a = mx.clipAction(C.die); a.play(); mx.setTime(C.die.duration * .99); base.updateMatrixWorld(true);
    let m!: THREE.SkinnedMesh, top = 0; base.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m = o as THREE.SkinnedMesh; }); const p = new THREE.Vector3(); for (let i = 0; i < m.geometry.attributes.position.count; i += 3) top = Math.max(top, m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld).y); assert.ok(top < .8, `쓰러진 높이 ${top}`);
  }
});
