import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { DrawGate, GATE } from '../../src/render3d/drawgate.ts'; import { shadowPassOnly } from '../../src/render3d/tree3d.ts';
test('밀린 그림: 두 장이 안 끝났으면 건너뛰고, 끝나면 다시 그리며, 답이 없으면 막지 않음', () => {
  const done = new Set<number>(); let id = 0, t = 0, del = 0; const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2, fenceSync: () => ++id, clientWaitSync: (s: number) => done.has(s) ? 3 : 2, deleteSync: () => { del++; }, flush() {} } as unknown as WebGL2RenderingContext, g = new DrawGate(gl, () => t);
  assert.ok(g.ready()); g.mark(); assert.ok(g.ready()); g.mark(); assert.ok(!g.ready(), '두 장 밀림'); done.add(1); assert.ok(g.ready()); assert.equal(del, 1); g.mark(); assert.ok(!g.ready()); t = GATE.giveUp + 1; assert.ok(g.ready()); assert.equal(del, 3, '표시는 모두 지움');
});
test('그림자용 나무는 본 화면에서 0그루, 끝나면 되돌림', () => {
  const im = shadowPassOnly(new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 5)); im.count = 4; const f = (k: 'onBeforeRender' | 'onAfterRender') => (im[k] as () => void)(); f('onBeforeRender'); assert.equal(im.count, 0); f('onAfterRender'); assert.equal(im.count, 4);
});
