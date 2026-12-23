// 다시 심은 주인공 몸(요정·마법사, tools/art/k3d/relod.ts): 뼈가 몸 안에 있고, 팔다리를 크게 움직여도 천이 막처럼 늘어나지 않음(v89)
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { skinFix } from '../../src/render3d/skinfix.ts';
const load = (f: string) => { const b = readFileSync(f); return new Promise<THREE.Group>((ok, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '', g => ok(g.scene), no)); };
(globalThis as any).self ??= globalThis; console.error = ((e) => (...a: unknown[]) => /texture/i.test(String(a[0])) ? undefined : e(...a))(console.error);
for (const id of ['archer', 'mage']) test(`${id}: 뼈 자리·면 수·동작 때 늘어남`, async () => {
  const o = await load(`public/lab/3d/${id}_lo.glb`); let m!: THREE.SkinnedMesh; o.traverse(n => { const k = n as THREE.SkinnedMesh; if (k.isSkinnedMesh && !(m && m.geometry.index!.count >= k.geometry.index!.count)) m = k; });   // 머리를 따로 붙이면 메시가 둘: 큰 쪽이 몸 o.updateMatrixWorld(true);
  const P = m.geometry.attributes.position, I = m.geometry.index!; assert.ok(m.userData.clean, '다시 심은 몸 표시'); assert.equal(skinFix(id, o), 0); assert.ok(I.count / 3 <= 45000, '면 ' + I.count / 3);
  const w = (n: string) => o.getObjectByName(n)!.getWorldPosition(new THREE.Vector3());
  for (const n of ['uarm', 'farm', 'hand', 'thigh', 'shin', 'foot']) { const l = w(n + 'L'), r = w(n + 'R'); assert.ok(Math.abs(l.x + r.x) < .01 && Math.abs(l.y - r.y) < .01, n + ' 좌우 대칭'); }
  for (const n of ['chest', 'spine', 'farmL', 'farmR', 'handL', 'handR']) {   // 뼈 둘레 4방향에 몸 표면이 있음(11cm 어긋나 있던 것)
    const c = w(n), v = new THREE.Vector3(), q = [0, 0, 0, 0]; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (Math.abs(v.y - c.y) > .02) continue; const dx = v.x - c.x, dz = v.z - c.z; if (Math.hypot(dx, dz) > .24) continue; q[Math.abs(dx) > Math.abs(dz) ? dx > 0 ? 0 : 1 : dz > 0 ? 2 : 3]++; }
    assert.ok(q.every(k => k > 0), `${n} 둘레 ${q}`);
  }
  const at = () => { o.updateMatrixWorld(true); const v = new THREE.Vector3(); return Array.from({ length: P.count }, (_, i) => m.getVertexPosition(i, v).clone()); }, A = at(), len = (V: THREE.Vector3[], a: number, b: number) => V[a].distanceTo(V[b]);
  for (const [n, a] of [['uarmR', 1.2], ['uarmL', 1.2], ['thighL', .6]] as const) {
    const b = o.getObjectByName(n)!, q = b.quaternion.clone(); b.rotateX(-a); const B = at(); b.quaternion.copy(q); let bad = 0;
    for (let t = 0; t < I.count; t += 3) for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { const i = I.getX(t + x), j = I.getX(t + y); if (len(B, i, j) > .12 && len(B, i, j) > 2.5 * len(A, i, j)) bad++; }
    assert.ok(bad <= 24, `${n} 늘어난 모서리 ${bad}`);
  }
});
