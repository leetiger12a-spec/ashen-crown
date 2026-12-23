import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { WET, Weather3D } from '../../src/render3d/weather3d.ts';
test('비: 빗줄기·물튀김이 켜지고 땅이 젖었다가, 그치면 서서히 마르고 지하에서는 바로 마름', () => {
  const sc = new THREE.Scene(), w = new Weather3D(sc), all = sc.children.filter(o => o instanceof THREE.Mesh) as THREE.Mesh[], M = all.slice(0, 2), F = all[2], kind = () => (F.material as THREE.ShaderMaterial).uniforms.uK.value; assert.equal(all.length, 3);
  for (let i = 0; i < 300; i++) w.update(1 / 30, 5, 5, 'rain'); assert.ok(M.every(m => m.visible)); assert.equal(WET.value, 1); assert.ok(!F.visible, '비에는 눈송이 없음');
  for (let i = 0; i < 150; i++) w.update(1 / 30, 5, 5, ''); assert.ok(M.every(m => !m.visible), '비는 그침'); assert.ok(WET.value > .5 && WET.value < 1, `아직 젖어 있음 ${WET.value}`);
  w.update(1 / 30, 5, 5, '', true); assert.equal(WET.value, 0);
  for (let i = 0; i < 60; i++) w.update(1 / 30, 5, 5, 'snow'); assert.ok(M.every(m => !m.visible)); assert.equal(WET.value, 0); assert.ok(F.visible); assert.equal(kind(), 0);
  for (let i = 0; i < 60; i++) w.update(1 / 30, 5, 5, 'ash'); assert.ok(F.visible); assert.equal(kind(), 1);
  for (let i = 0; i < 90; i++) w.update(1 / 30, 5, 5, ''); assert.ok(!F.visible, '눈·재도 그침');
});
