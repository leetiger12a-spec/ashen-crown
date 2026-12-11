// 주인공 새 동작(mx3d): 무기 → 칼 모양·동작 묶음, 동작 JSON 읽기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEP } from '../../src/data/heft.ts';
import { bladeKind, setOf, MX_SET, MX_FILES, BLADE, clipOf } from '../../src/render3d/mx3d.ts';

const J = (n: string) => JSON.parse(readFileSync(`public/lab/3d/motion/clips/${n}.json`, 'utf8'));

test('무기마다 칼 모양: 단검·장검·대검(양손은 모두 대검 묶음)', () => {
  assert.equal(bladeKind('dagger'), 'dagger'); assert.equal(bladeKind('sword'), 'sword'); assert.equal(bladeKind('great'), 'great');
  assert.equal(bladeKind(undefined), 'sword');
  for (const [id, w] of Object.entries(WEP)) assert.equal(setOf(bladeKind(id)), w.grip === 2 ? '2h' : '1h', id);
  assert.ok(BLADE.dagger < BLADE.sword && BLADE.sword < BLADE.great && BLADE.great < .85);
});

test('동작 파일이 모두 있고 고른 칼질의 닿는 순간이 설계서 값', () => {
  for (const n of MX_FILES) { const c = clipOf(J(n)); assert.ok(c.duration > .3, n); assert.equal(c.tracks.length, J(n).bones.length + 1, n); }
  assert.equal(MX_SET['1h'].atk, 'mx_atk_1h_a'); assert.equal(MX_SET['2h'].atk, 'mx_atk_2h_c');
  assert.equal(clipOf(J('mx_atk_1h_a')).userData.contact, .43); assert.equal(clipOf(J('mx_atk_2h_c')).userData.contact, .53);
  for (const s of ['1h', '2h'] as const) assert.ok((clipOf(J(MX_SET[s].walk)).userData.speed ?? 0) > 1, s);   // 걷기 발 속도(재생 배율 계산에 씀)
});

test('scene3d 가 새 동작을 주인공에 입힘', () => {
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8');
  assert.match(s, /this\.heroModel\(\); this\.dressHero\(\);/);
  assert.match(s, /loadMx\('lab\/3d\/motion\/clips\/'/);
  assert.match(s, /swingPhase\(me\.ms, me\.mk!/);
});

test('칼 줄이기는 주인공이 맵 어디에 있든 같은 길이(3D v19 휴대폰에서 칼이 수백 m 로 늘었던 것)', async () => {
  const THREE = await import('three'), { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'), SU = await import('three/examples/jsm/utils/SkeletonUtils.js');
  const { weaponGeo, bladeRatio, BLADE } = await import('../../src/render3d/mx3d.ts'), { upright } = await import('../../src/render3d/upright.ts'), { readFileSync } = await import('node:fs');
  (globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
  const b = readFileSync('public/lab/3d/knight_lo.glb'), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired; j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  for (const m of j.materials ?? []) { delete m.pbrMetallicRoughness?.baseColorTexture; delete m.pbrMetallicRoughness?.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); upright(g.scene);
  const o = SU.clone(g.scene); o.position.set(120, 0, 260); o.rotation.y = 1.2; o.updateMatrixWorld(true);   // 게임처럼 원점에서 멀리, 돌려 둠
  let m: InstanceType<typeof THREE.SkinnedMesh> | null = null; o.traverse(n => { if ((n as { isSkinnedMesh?: boolean }).isSkinnedMesh) m = n as InstanceType<typeof THREE.SkinnedMesh>; });
  const s = m as unknown as InstanceType<typeof THREE.SkinnedMesh>, g0 = s.geometry;
  for (const k of ['dagger', 'sword', 'great'] as const) {
    s.geometry = weaponGeo(s, k); const r = bladeRatio(s), P = s.geometry.attributes.position, v = new THREE.Vector3(); let far = 0;
    for (let i = 0; i < P.count; i++) far = Math.max(far, v.fromBufferAttribute(P, i).length());
    s.geometry = g0;
    assert.ok(Math.abs(r - BLADE[k]) < .04, `${k} 칼 ${r.toFixed(2)}`); assert.ok(far < 3, `${k} 정점이 ${far.toFixed(1)}m 밖`);
  }
});

test('궁수: 기사 동작을 뼈 비틀림 맞춰 옮기면 뼈마다 기사와 같이 돌고, 쥐여 준 칼도 기사 칼과 같은 쪽을 향함(12-11)', async () => {
  const THREE = await import('three'), { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'), SU = await import('three/examples/jsm/utils/SkeletonUtils.js');
  const { retarget, heldBlade, emptyHandGeo, heroBlade, tipIndex } = await import('../../src/render3d/mx3d.ts'), { upright } = await import('../../src/render3d/upright.ts');
  (globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
  const load = async (f: string) => { const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
    delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired; j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
    for (const m of j.materials ?? []) { delete m.pbrMetallicRoughness?.baseColorTexture; delete m.pbrMetallicRoughness?.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
    const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); upright(g.scene); return g.scene; };
  const K0 = await load('public/lab/3d/knight_lo.glb'), A0 = await load('public/lab/3d/archer_lo.glb');
  const names = ['hips', 'spine', 'chest', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
  const W = (o: InstanceType<typeof THREE.Object3D>) => { o.updateMatrixWorld(true); return Object.fromEntries(names.map(n => [n, o.getObjectByName(n)!.getWorldQuaternion(new THREE.Quaternion())])); };
  const RK = W(K0), RA = W(A0);
  const skin = (o: InstanceType<typeof THREE.Object3D>) => { let s: InstanceType<typeof THREE.SkinnedMesh> | null = null; o.traverse(n => { if ((n as { isSkinnedMesh?: boolean }).isSkinnedMesh) s = n as InstanceType<typeof THREE.SkinnedMesh>; }); return s!; };
  const c = clipOf(J('mx_atk_1h_a')), c2 = retarget(c, K0, A0), t = (c.userData.contact as number) * c.duration;
  const K = SU.clone(K0), A = SU.clone(A0), mk = new THREE.AnimationMixer(K), ma = new THREE.AnimationMixer(A), a1 = mk.clipAction(c).play(), a2 = ma.clipAction(c2).play();
  a1.time = a2.time = t; mk.update(0); ma.update(0);
  const HB = heldBlade(K0, A0, 'sword'); A.getObjectByName('handR')!.add(HB.o);
  const PK = W(K), PA = W(A);
  for (const n of names) { const dk = PK[n].clone().multiply(RK[n].clone().invert()), da = PA[n].clone().multiply(RA[n].clone().invert()); assert.ok(dk.angleTo(da) < .02, `${n} ${(dk.angleTo(da) * 57.3).toFixed(1)}°`); }
  const ks = skin(K), kh = K.getObjectByName('handR')!.getWorldPosition(new THREE.Vector3()), kd = ks.getVertexPosition(tipIndex(ks), new THREE.Vector3()).applyMatrix4(ks.matrixWorld).sub(kh).normalize();
  const ah = A.getObjectByName('handR')!.getWorldPosition(new THREE.Vector3()), ad = HB.o.localToWorld(HB.tip.clone()).sub(ah);
  assert.ok(kd.angleTo(ad.clone().normalize()) < .1, `칼 방향 ${(kd.angleTo(ad) * 57.3).toFixed(1)}°`);
  assert.ok(ad.length() > .7 && ad.length() < 1.2, `장검 길이 ${ad.length().toFixed(2)} m`);
  const g = emptyHandGeo(skin(A0)), hp = A0.getObjectByName('handR')!.getWorldPosition(new THREE.Vector3()), box = new THREE.Box3().setFromBufferAttribute(g.attributes.position as InstanceType<typeof THREE.BufferAttribute>);
  assert.ok(box.max.x - box.min.x < 2 && hp.y > .5, '활 접은 몸이 제자리');
  assert.equal(heroBlade('archer', 'dagger'), 'dagger'); assert.equal(heroBlade('archer', 'great'), 'sword'); assert.equal(heroBlade('archer', undefined), 'sword'); assert.equal(heroBlade('knight', 'great'), 'great');
});
