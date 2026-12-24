import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { touch, Warm, WARM, kinds } from '../../src/render3d/warm3d.ts';
const box = new THREE.BoxGeometry(), mesh = (m: THREE.Material) => new THREE.Mesh(box, m);

test('같은 재질·같은 조건은 하나만, 조건이 다르면 따로, 숨은 것도 셈', () => {
  const sc = new THREE.Scene(), a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial(), h = mesh(b); h.visible = false; const r = mesh(a); r.receiveShadow = true;
  sc.add(mesh(a), mesh(a), r, h, new THREE.InstancedMesh(box, a, 2)); assert.equal(kinds(sc).length, 4); const seen = new Map(); kinds(sc, seen); assert.equal(kinds(sc, seen).length, 0);
});
const rend = (fail = false) => { const progs: number[] = [], made: THREE.Object3D[] = [], drawn: string[][] = []; return { progs, made, drawn, info: { programs: progs }, compileAsync: async (o: THREE.Object3D) => { made.push(o); progs.push(1); if (fail) throw new Error('x'); return o; }, render: (sc: THREE.Object3D, cam: THREE.Camera) => { const L: string[] = []; sc.traverseVisible(o => { if ((o as THREE.Mesh).isMesh && o.layers.test(cam.layers)) L.push(o.uuid + ':' + (o as THREE.Mesh).geometry.drawRange.count); }); drawn.push(L); } }; };
const wait = () => new Promise(f => setTimeout(f, 0)), cam = new THREE.PerspectiveCamera();
test('싸우는 동안은 쉬고, 새 프로그램은 한 번에 하나만 만들어 하나씩 그려 봄, 늦게 온 것도 나중에', async () => {
  const sc = new THREE.Scene(), r = rend(), w = new Warm(() => [mesh(new THREE.MeshBasicMaterial())]); for (let i = 0; i < 5; i++) sc.add(mesh(new THREE.MeshStandardMaterial())); const go = (dt = 1, quiet = true) => w.tick(dt, quiet, r as never, cam, sc, () => 0);
  go(1, false); assert.equal(r.made.length, 0); go(); assert.equal(r.made.length, 1); go(); assert.equal(r.made.length, 1, '앞의 것이 끝나야 다음'); assert.equal(r.drawn.length, 0); await wait(); go(); assert.equal(r.drawn.length, 1); assert.deepEqual(r.drawn[0], [r.made[0].uuid + ':3'], '그 물체만 세모 하나'); go(WARM.gap / 4); assert.equal(r.made.length, 1, '쉬는 시간');
  for (let i = 0; i < 30; i++) { go(); await wait(); } assert.equal(r.made.length, 6); assert.equal(r.drawn.length, 6); sc.add(mesh(new THREE.MeshStandardMaterial())); for (let i = 0; i < 99; i++) { go(); await wait(); } assert.equal(r.made.length, 7);
});
test('그려 본 뒤 모든 값이 제자리', () => {
  const sc = new THREE.Scene(), p = new THREE.Group(), im = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial(), 4), r = rend(); p.visible = false; im.count = 0; p.add(im); sc.add(p); touch(im, r as never, cam, sc); assert.equal(r.drawn[0].length, 1);
  assert.deepEqual([p.visible, im.visible, im.count, im.frustumCulled, im.layers.mask, cam.layers.mask, box.drawRange.count], [false, true, 0, true, 1, 1, Infinity]); const own = mesh(new THREE.MeshBasicMaterial()); touch(own, r as never, cam, sc); assert.equal(own.parent, null); const gone = mesh(own.material as THREE.Material); new THREE.Group().add(gone); touch(gone, r as never, cam, sc); assert.equal(r.drawn.length, 2);
});
test('준비가 실패해도 멈추지 않음', async () => {
  const sc = new THREE.Scene(), r = rend(true), w = new Warm(() => []); sc.add(mesh(new THREE.MeshStandardMaterial()), mesh(new THREE.MeshStandardMaterial())); for (let i = 0; i < 12; i++) { w.tick(1, true, r as never, cam, sc); await wait(); } assert.equal(r.made.length, 2);
});
