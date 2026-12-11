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
