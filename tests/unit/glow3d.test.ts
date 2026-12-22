import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Glow3D, groups, hasHalo } from '../../src/render3d/glow3d.ts';

const src = (o: object) => ({ x: 1, y: 1, h: 1.2, c: 0xffa848, r: 6, a: 1, night: false, flick: 0, ...o });
test('불빛 웅덩이(v62): 띠·밤 전용끼리 묶고, 번짐은 횃불·화로·가로등에만', () => {
  const lamp = src({ h: 2.2, night: true }), win = src({ night: true }), torch = src({ y: 90, h: 2, flick: 1 }), gate = src({ y: 90 }), mush = src({ flick: 1, night: true });
  assert.deepEqual([lamp, win, torch, gate].map(hasHalo), [true, false, true, false]);
  assert.equal(groups([lamp, win, torch, gate]).size, 2);
  const sc = new THREE.Scene(), g = new Glow3D(sc, [lamp, win, torch, gate], [mush]);
  const pool = sc.children.filter(o => o.name === 'pool') as THREE.Mesh[], halo = sc.children.filter(o => o.name === 'halo') as THREE.Mesh[];
  assert.deepEqual(pool.map(m => m.geometry.index!.count / 6), [3, 2]);
  assert.deepEqual(halo.map(m => (m.geometry as THREE.InstancedBufferGeometry).instanceCount), [1, 1], '장식 버섯은 웅덩이만');
  assert.ok([...pool, ...halo].every(m => m.userData.band !== undefined), '지금 있는 띠만 그리게 표시');
  g.update(0, .5); const k = (m: THREE.Mesh) => (m.material as THREE.ShaderMaterial).uniforms.uK.value;
  assert.deepEqual(pool.map(k), [.5, 1], '가로등은 밤 정도만큼, 횃불은 늘');
});
