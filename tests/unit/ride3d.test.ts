import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { KBONES } from '../../src/render3d/knight3d.ts'; import { sitOn } from '../../src/render3d/ride3d.ts';
// 248 말에 앉기: 몸을 깊이 숙인 칼 자세도 허리를 세워 앉고, 엉덩이는 안장 위, 무릎은 양옆, 얼굴은 보던 곳
test('숙인 자세로 앉아도 허리가 서고 안장 위에 있으며, 몇 번을 해도 같은 자세', () => {
  const o = new THREE.Object3D(), at: Record<string, THREE.Object3D> = { rig: o }, J = new Map(KBONES.map(b => [b[0], new THREE.Vector3(b[2], b[3], b[4])]));
  for (const [n, p] of KBONES) { const b = new THREE.Object3D(); b.name = n; b.position.copy(J.get(n)!).sub(J.get(p) ?? new THREE.Vector3()); at[p].add(b); at[n] = b; }
  const sad = new THREE.Object3D(); sad.position.set(3, 1.7, -2); sad.updateMatrixWorld(true); o.rotation.y = 1.1; const pose = () => { for (const [n] of KBONES) at[n].rotation.set(0, 0, 0); /* 게임에서는 동작이 뼈를 매번 다시 놓음 */ at.hips.rotation.set(.7, 0, 0); at.spine.rotation.set(.5, .2, 0); at.head.rotation.set(-1.1, 0, 0); at.thighL.rotation.set(-.8, 0, 0); };
  pose(); o.updateMatrixWorld(true); const face = at.head.getWorldQuaternion(new THREE.Quaternion()), P = (n: string) => at[n].getWorldPosition(new THREE.Vector3()); let was = 0;
  for (let i = 0; i < 3; i++) { pose(); sitOn(o, sad, 1); const h = P('hips'), up = P('head').sub(h).normalize(); assert.ok(up.y > .97, `허리 ${up.y}`); assert.ok(Math.hypot(h.x - 3, h.z + 2) < .01 && h.y > 1.7 && h.y < 1.95, `엉덩이 ${h.toArray()}`); assert.ok(at.head.getWorldQuaternion(new THREE.Quaternion()).angleTo(face) < .02, '얼굴 방향'); const kn = P('shinL').distanceTo(P('shinR')); assert.ok(kn > .45, `무릎 사이 ${kn}`); if (i) assert.ok(Math.abs(h.y - was) < 1e-6); was = h.y; }
});
