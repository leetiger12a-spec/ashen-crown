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
  { const bare = K0.clone(true); const gone: InstanceType<typeof THREE.Object3D>[] = []; bare.traverse(o => { if ((o as { isMesh?: boolean }).isMesh) gone.push(o); }); gone.forEach(o => o.removeFromParent());   // 몸 없는 뼈대(rig.glb)로도 칼 방향이 같음(REST_TIP)
    const p = heldBlade(K0, A0, 'sword').o.quaternion, q = heldBlade(bare, A0, 'sword').o.quaternion; assert.ok(p.angleTo(q) < .01, `칼 방향 차이 ${p.angleTo(q)}`); }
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

test('변환 흑기사 칼을 장검 기준(키의 약 51%)으로 줄임(12-11)', async () => {
  const THREE = await import('three'), { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const { weaponGeo, bladeRatio, BLADE } = await import('../../src/render3d/mx3d.ts'), { upright } = await import('../../src/render3d/upright.ts');
  (globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
  const b = readFileSync('public/lab/3d/dknight_lo.glb'), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired; j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  for (const m of j.materials ?? []) { delete m.pbrMetallicRoughness?.baseColorTexture; delete m.pbrMetallicRoughness?.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); upright(g.scene); g.scene.updateMatrixWorld(true);
  let m: InstanceType<typeof THREE.SkinnedMesh> | null = null; g.scene.traverse(n => { if ((n as { isSkinnedMesh?: boolean }).isSkinnedMesh) m = n as InstanceType<typeof THREE.SkinnedMesh>; });
  const mm = m!, before = bladeRatio(mm); mm.geometry = weaponGeo(mm, 'sword'); const after = bladeRatio(mm);
  assert.ok(before > .6, `원래 흑기사 칼 ${before.toFixed(2)}`); assert.ok(Math.abs(after - BLADE.sword) < .04, `줄인 흑기사 칼 ${after.toFixed(2)}`);
});

test('궁수 활: 쏘기 시간표·왼손 활·시위가 오른손을 따라감(12-11)', async () => {
  const THREE = await import('three'), { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'), SU = await import('three/examples/jsm/utils/SkeletonUtils.js');
  const { retarget, bowRig, bowPhase, MX_FILES, MX_SET } = await import('../../src/render3d/mx3d.ts'), { upright } = await import('../../src/render3d/upright.ts');
  (globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
  for (const n of Object.values(MX_SET.bow)) assert.ok(MX_FILES.includes(n), n);
  assert.equal(bowPhase(0, .12, .7, .59, .71), .59); assert.ok(Math.abs(bowPhase(.12, .12, .7, .59, .71) - .71) < 1e-9); assert.equal(bowPhase(.7, .12, .7, .59, .71), 1);
  const load = async (f: string) => { const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
    delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired; j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
    for (const m of j.materials ?? []) { delete m.pbrMetallicRoughness?.baseColorTexture; delete m.pbrMetallicRoughness?.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
    const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); upright(g.scene); return g.scene; };
  const K0 = await load('public/lab/3d/knight_lo.glb'), A0 = await load('public/lab/3d/archer_lo.glb');
  const c = retarget(clipOf(J('mx_bow_atk')), K0, A0), am = c.userData as { contact: number; raise: number }, full = (am.contact - .04) * c.duration;
  assert.equal(am.contact, .71); assert.equal(am.raise, .59);
  const r = bowRig(A0, c, full); assert.ok(Math.abs(r.face) < 1.4, `화살 방향 ${r.face.toFixed(2)}`);
  const A = SU.clone(A0), mx = new THREE.AnimationMixer(A), a = mx.clipAction(c).play(); a.time = full; mx.update(0);
  A.getObjectByName('handL')!.add(r.g); A.updateMatrixWorld(true);
  r.pull(A, true); const line = r.g.children[1] as InstanceType<typeof THREE.Line>, P = line.geometry.attributes.position;
  const mid = new THREE.Vector3().fromBufferAttribute(P as InstanceType<typeof THREE.BufferAttribute>, 1); r.g.localToWorld(mid);
  const hr = A.getObjectByName('handR')!.getWorldPosition(new THREE.Vector3()); assert.ok(mid.distanceTo(hr) < .01, '시위 가운데가 오른손');
  const top = new THREE.Vector3().fromBufferAttribute(P as InstanceType<typeof THREE.BufferAttribute>, 0), bot = new THREE.Vector3().fromBufferAttribute(P as InstanceType<typeof THREE.BufferAttribute>, 2); r.g.localToWorld(top); r.g.localToWorld(bot);
  assert.ok(Math.abs(top.y - bot.y) > .9, `다 당겼을 때 활이 섬 ${(top.y - bot.y).toFixed(2)}`);
  r.pull(A, false); const m2 = new THREE.Vector3().fromBufferAttribute(P as InstanceType<typeof THREE.BufferAttribute>, 1); assert.ok(m2.distanceTo(r.mid) < 1e-6, '놓으면 시위 제자리');
  // 활 4종(12-23): 모양이 서로 다르고, 놓은 시위가 줄기를 뚫지 않음(줄기는 시위보다 앞)
  const sig = (['novice', 'mana', 'silver', 'ember'] as const).map(k => {
    const q = bowRig(A0, c, full, k), limb = (q.g.children[0] as InstanceType<typeof THREE.Mesh>).geometry.attributes.position, sx = q.mid.x; let over = 0, n = 0, h = 0;
    for (let i = 0; i < limb.count; i++) { assert.ok(Number.isFinite(limb.getX(i))); over = Math.max(over, limb.getX(i) - sx); h = Math.max(h, limb.getY(i)); }
    q.g.traverse(o => { const m = o as InstanceType<typeof THREE.Mesh>; if (m.isMesh && m !== q.gl) n += m.geometry.attributes.position.count; });
    assert.ok(over < .025, `${k}: 줄기가 시위 뒤로 ${over.toFixed(3)}`); assert.ok(n < 5000, `${k}: 정점 ${n}`); return `${h.toFixed(3)}/${n}`;
  });
  assert.equal(new Set(sig).size, 4, sig.join(' '));
});

test('활은 화살 쏘는 직업만, 활 쏠 때는 앞으로 내딛지 않음(사용자 12-11 "원거리인데 왜 붙어서 쏴")', async () => {
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8');
  assert.match(s, /HERO_BOW\[hid\] && CLS\[P\.cls\]\?\.proj === 'arrow' \? 'bow'/, '겉모습만 궁수인 근접 직업에 활을 쥐어 주면 붙어서 쏘는 것처럼 보임');
  assert.match(s, /!me\.mk && !me\.bow && me\.cur === 'atk'/, '활 쏠 때 칼질처럼 앞으로 내딛음');
  const { CLS } = await import('../../src/data/content.ts');
  assert.equal(CLS.archer.proj, 'arrow'); assert.ok(CLS.archer.range! >= 4, '궁수 사거리 ' + CLS.archer.range);
  assert.match(readFileSync('src/game/state.ts', 'utf8'), /const reach = \(m: Mon\) => cls\(\)\.range \|\|/, '공격 거리가 직업 사거리를 따름');
});

test('주인공 옷 입히기는 무기가 바뀔 때만(매 프레임 다시 입히면 대기 동작이 처음으로 돌아가 굳음, 3D v26)', () => {
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8'), line = s.split('\n').find(l => l.includes('const knight = hid === \'knight\', kind ='))!;
  const code = line.split('//')[0];
  assert.match(code, /if \(u\.wk === kind\) return;/, '같은 무기면 바로 돌아가는 줄이 주석 뒤로 밀려 꺼짐');
});

test('강화 빛은 줄인 칼을 따라 가늘게(v36~v39 휴대폰 "칼에 흰 판": 줄인 칼에서 축을 다시 찾아 굵은 판이 됨)', async () => {
  const THREE = await import('three'), { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const { weaponGeo } = await import('../../src/render3d/mx3d.ts'), { upright } = await import('../../src/render3d/upright.ts'), { bladeAxis, bladeTrim } = await import('../../src/render3d/parity3d.ts');
  (globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
  const b = readFileSync('public/lab/3d/knight_lo.glb'), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired; j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  for (const m of j.materials ?? []) { delete m.pbrMetallicRoughness?.baseColorTexture; delete m.pbrMetallicRoughness?.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); upright(g.scene); g.scene.updateMatrixWorld(true);
  let s: InstanceType<typeof THREE.SkinnedMesh> | null = null; g.scene.traverse(n => { const m = n as InstanceType<typeof THREE.SkinnedMesh>; if (m.isSkinnedMesh && (!s || m.geometry.attributes.position.count > s.geometry.attributes.position.count)) s = m; });
  const sk = s as unknown as InstanceType<typeof THREE.SkinnedMesh>, hi = sk.skeleton.bones.findIndex(x => x.name.replace(/[._]/g, '') === 'handR');
  const pts = () => { const a = sk.geometry.attributes, P = a.position, si = a.skinIndex, sw = a.skinWeight, m = new THREE.Matrix4().multiplyMatrices(sk.skeleton.boneInverses[hi], sk.bindMatrix), v = new THREE.Vector3(), o: number[] = [];
    for (let i = 0; i < P.count; i++) for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === hi && sw.getComponent(i, k) > .95) { v.fromBufferAttribute(P, i).applyMatrix4(m); o.push(v.x, v.y, v.z); } return o; };
  const ax0 = bladeAxis(pts(), sk.skeleton.bones[hi].position.length())!; assert.ok(ax0 && ax0.r < .1, '원래 칼 축');
  sk.geometry = weaponGeo(sk, 'sword'); const t = bladeTrim(ax0, pts()), far = Math.max(...pts().reduce<number[]>((r, _, i, p) => (i % 3 ? r : [...r, Math.hypot(p[i], p[i + 1], p[i + 2])]), []));
  assert.ok(t.r < .1, `굵기 ${t.r.toFixed(3)}`); assert.ok(Math.hypot(...t.b) <= far + .02, `빛 끝 ${Math.hypot(...t.b).toFixed(2)} > 칼끝 ${far.toFixed(2)}`);
  assert.ok(Math.hypot(...t.b) > far * .8, '빛이 칼끝 가까이까지');
  const old = bladeAxis(pts(), sk.skeleton.bones[hi].position.length()); assert.ok(!old || old.r > .15, '예전 방법은 굵은 판(이 시험이 원인을 잡는지)');
});
