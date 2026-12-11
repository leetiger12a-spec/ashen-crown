// 3D 장식: 지도 장식 종류마다 모양이 있고, 용암 틈·빛나는 버섯이 불빛이 됨
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { decos } from '../../src/world/map.ts';
import { shapes, Deco3D } from '../../src/render3d/deco3d.ts';

test('모든 장식 종류에 3D 모양이 있음', () => {
  const S = shapes(), kinds = new Set(decos.map(d => d.kind));
  for (const k of kinds) assert.ok(S[k], `모양 없음: ${k}`);
  for (const [k, g] of Object.entries(S)) { assert.ok(g.getAttribute('position').count > 0, k); assert.ok(g.getAttribute('color'), `${k} 색 없음`); }
});

test('장식이 한 번에 그려지고 불빛이 생김', () => {
  const sc = new THREE.Scene(), d = new Deco3D(sc);
  const ims: THREE.InstancedMesh[] = []; sc.traverse(o => { if ((o as THREE.InstancedMesh).isInstancedMesh) ims.push(o as THREE.InstancedMesh); });
  assert.equal(ims.reduce((a, m) => a + m.count, 0), decos.length);
  assert.ok(ims.length <= 12, `그리기 묶음 ${ims.length}`);
  const vents = decos.filter(x => x.kind === 'vent').length, glow = decos.filter(x => x.kind === 'mush' && x.v % 2 > 1).length;
  assert.equal(d.srcs.length, vents + glow);
});
