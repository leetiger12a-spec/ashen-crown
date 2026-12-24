// 그림자·윤곽용 가벼운 면: 본체 면은 그대로, 줄인 면은 바깥 크기가 같음
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { unpack } from '../../src/render3d/flesh3d.ts';
import { grow } from '../../src/render3d/fur3d.ts';
import { type Fur, furDraw, addFurLow, addLow, clusterIndex, LOW, pick } from '../../src/render3d/lowdraw.ts';

const file = (id: string, l: boolean) => `src/assets/flesh/${id}_${l ? 'l' : 'h'}.bin`;
test('줄인 면은 원래의 40% 아래, 겉 크기 차이 5% 안', () => {
  for (const g of [unpack(readFileSync(file('golem', false))), unpack(readFileSync(file('wraith', false)))]) {
    const P = g.attributes.position.array, full = [...g.index!.array], l = addLow(g)!; assert.ok(l && l.full === full.length && l.low[1] < l.full * .4 && l.mid[1] < l.full * .9, `${l?.low[1]}/${full.length}`);
    assert.deepEqual([...g.index!.array.slice(0, l.full)], full); assert.deepEqual([g.drawRange.start, g.drawRange.count], [0, l.full]); assert.equal(addLow(g), l);
    const box = (ix: ArrayLike<number>) => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < ix.length; i++) b.expandByPoint(v.fromArray(P as never, ix[i] * 3)); return b.getSize(new THREE.Vector3()); };
    const a = box(full), b = box(g.index!.array.slice(l.low[0], l.low[0] + l.low[1])); for (const k of ['x', 'y', 'z'] as const) assert.ok(Math.abs(a[k] - b[k]) < a.y * .05, `${k} ${a[k]} ${b[k]}`);
  }
  assert.equal(addLow(new THREE.BoxGeometry()), null); assert.equal(clusterIndex([0, 0, 0, 0, 0, 0, 0, 1, 0], [0, 1, 2], 10).length, 0);
});

test('보이는 크기에 따라 고름: 작으면 가벼운 면, 크면 원래 면', () => {
  const l = addLow(new THREE.SphereGeometry(1, 200, 120))!; assert.deepEqual(pick(l, 40), l.mid); assert.deepEqual(pick(l, LOW.mid), l.mid); assert.deepEqual(pick(l, 600), [0, l.full]);
});
test('split: 이어지지 않은 조각은 겹쳐 있어도 합치지 않음', () => {
  const p = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0], i = [0, 1, 2, 3, 4, 5]; assert.equal(clusterIndex(p, i, 10).length, 3); assert.equal(clusterIndex(p, i, 10, true).length, 6);
});

test('털 짐승: 멀면 줄인 살갗 + 털 겹 넷, 그림자는 가벼운 살갗. 원래 구간은 그대로', () => {
  const g = grow(unpack(readFileSync(file('rat', false))), 14), f = g.userData.fur as Fur, was = g.index!.array.slice(), m = new THREE.Mesh(g); furDraw(m); addFurLow(g); assert.deepEqual(g.index!.array.slice(0, was.length), was);
  assert.ok(f.low![1] < f.skin * .4 && f.far![1] < (f.skin + f.one * 4) * .7, `${f.low![1]} ${f.far![1]} / ${f.skin}`); assert.equal(f.tiny![0], f.far![0] + f.far![1]); assert.equal(f.nano![0], f.tiny![0] + f.tiny![1]); assert.equal(f.nano![0] + f.nano![1], g.index!.count); assert.ok(f.nano![1] < f.tiny![1] * .7); assert.ok(f.tiny![1] < f.far![1] * .75, `${f.tiny![1]}`);
  const cam = new THREE.PerspectiveCamera(32, 1); cam.position.z = 14; cam.updateMatrixWorld(); const R = (h: number) => ({ getDrawingBufferSize: (v: THREE.Vector2) => v.set(h * 1.6, h) }) as never; m.onBeforeRender(R(200), null as never, cam, null as never, null as never, null as never); assert.deepEqual([g.drawRange.start, g.drawRange.count], f.tiny); g.setDrawRange(0, Infinity); m.onBeforeRender(null as never, null as never, cam, null as never, null as never, null as never); assert.deepEqual([g.drawRange.start, g.drawRange.count], f.far);
  m.onBeforeShadow(null as never, null as never, cam, cam, g, null as never, null as never); assert.deepEqual([g.drawRange.start, g.drawRange.count], f.low);
});

test('보이는 몸의 줄인 면은 재질이 섞이지 않음(섞이면 색 점이 튐)', () => {
  for (const id of ['wolf', 'rat', 'dknight', 'wraith', 'golem', 'gob', 'skel', 'priest', 'scorp', 'bat', 'wyrm']) { const g = grow(unpack(readFileSync(file(id, false))), 14), f = g.userData.fur as Fur | undefined; if (f) addFurLow(g); else addLow(g); const l = g.userData.low, M = g.attributes.aM, I = g.index!; for (const [a, n] of f ? [f.far!, f.nano!] : [l.mid, l.nano]) {
    let bad = 0; for (let i = a; i < a + n; i += 3) { const k = Math.round(M.getZ(I.getX(i))); if (Math.round(M.getZ(I.getX(i + 1))) !== k || Math.round(M.getZ(I.getX(i + 2))) !== k) bad++; } assert.equal(bad, 0, `${id} ${bad}`); } }
});

test('돌: 그림자는 줄인 면, 화면에는 보이는 앞쪽 것만', async () => {
  const { boulderGeo } = await import('../../src/render3d/decogeo3d.ts'), { stoneDraw } = await import('../../src/render3d/lowdraw.ts'), { Near3D } = await import('../../src/render3d/near3d.ts'), { VIEW } = await import('../../src/render3d/view3d.ts');
  const g = boulderGeo(), F = g.index!.count, n = 400, im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), n), m = new THREE.Matrix4(), N = new Near3D(34); for (let i = 0; i < n; i++) im.setMatrixAt(i, m.makeTranslation((i % 20 - 10) * 3, 0, 15 + (Math.floor(i / 20) - 10) * 3)); im.userData.band = 0; N.add('rock', im, n); stoneDraw(im, 4);
  const cam = new THREE.PerspectiveCamera(30, 1.6, .1, 200); cam.position.set(12, 16, 12); VIEW.set(cam, new THREE.Vector3(0, 1, 0)); N.update(0, 15); const all = im.count, main = im.userData.main as number; assert.ok(main > 10 && main < all, `${main}/${all}`);
  const a = [null, null, cam, g, null, null] as unknown as Parameters<typeof im.onBeforeRender>; im.onBeforeRender(...a); assert.equal(im.count, main); im.onAfterRender(...a); assert.equal(im.count, all);
  const s = [null, null, cam, cam, g, null, null] as unknown as Parameters<typeof im.onBeforeShadow>; im.onBeforeShadow(...s); assert.ok(g.drawRange.start === F && g.drawRange.count < F * .3); im.onAfterShadow(...s); assert.deepEqual([g.drawRange.start, g.drawRange.count], [0, F]);
  // 섞여 저장된 꼭짓점(모델)도 같은 결과
  const h = boulderGeo(), p = h.attributes.position, mix = new THREE.InterleavedBuffer(new Float32Array(p.count * 5), 5); h.setAttribute('position', new THREE.InterleavedBufferAttribute(mix, 3, 0)); for (let i = 0; i < p.count; i++) h.attributes.position.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); const im2 = new THREE.InstancedMesh(h, new THREE.MeshBasicMaterial(), 1); stoneDraw(im2, 4); assert.equal(h.index!.count, g.index!.count);
  // 앞쪽 main 개는 화면에 들어올 수 있는 것을 모두 담음
  const fr = new THREE.Frustum(); cam.position.set(12, 16, 27); cam.lookAt(0, 1, 15); cam.updateMatrixWorld(true); fr.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (let i = main; i < all; i++) { im.getMatrixAt(i, m); assert.ok(!fr.intersectsSphere(new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(m), 1))); }
});
