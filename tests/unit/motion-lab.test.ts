// 15 동작 비교 페이지 도우미: 동작 옮기기(retarget.py) 결과를 three 동작으로 바꿨을 때 원래 동작과 같은지, 발 속도 재기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
// @ts-ignore 시험 페이지용 JS
import { clipOf, footSpeed, SAN, strikeOf, tipWorld, weaponize, retarget, emptyHand, bowRig, drawPose } from '../../public/lab/3d/motion/lab.js';

(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const KN = 'public/lab/3d/knight_lo.glb';
async function load(f: string) {   // 그림 뺀 glTF(노드에는 이미지 디코더가 없음)
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
  for (const m of j.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  return new GLTFLoader().parseAsync(JSON.stringify(j), '');
}
const pose = (base: THREE.Object3D, clip: THREE.AnimationClip, t: number) => {
  const o = SkeletonUtils.clone(base), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(); a.time = t; mx.update(0); o.updateMatrixWorld(true);
  return (n: string) => o.getObjectByName(SAN(n))!.getWorldPosition(new THREE.Vector3());
};

// 고정 자료: retarget.py 로 기사 → 기사를 옮긴 결과(GitHub 시험에는 numpy 가 없어 미리 만들어 둠).
// retarget.py 를 고치면 다시 만들 것(기사 GLB 의 'rig' 기울기는 세워서 계산): python3 tools/art/k3d/retarget.py public/lab/3d/knight_lo.glb public/lab/3d/knight_lo.glb tests/fixtures/motion-self (walk·atk 만 남김)
const out = 'tests/fixtures/motion-self';
test('기사 → 기사 옮기기: 같은 동작이 나오고(손·발 1cm 안), 발 속도가 파이썬 어림값(30칸 표본)과 15% 안', async () => {
  const g = await load(KN), old = Object.fromEntries(g.animations.map(c => [c.name, c]));
  g.scene.getObjectByName('rig')!.quaternion.identity();   // 게임과 같이 세움(src/render3d/upright.ts) — retarget.py 도 세운 자세로 옮긴다
  for (const n of ['walk', 'atk']) {
    const d = JSON.parse(readFileSync(`${out}/${n}.json`, 'utf8')), c = clipOf(d);
    for (const t of [.1, .3, .5, .8]) {
      const A = pose(g.scene, old[n], t * old[n].duration), B = pose(g.scene, c, t * c.duration);
      for (const b of ['hand.R', 'hand.L', 'foot.L', 'foot.R', 'head']) assert.ok(A(b).distanceTo(B(b)) < .01, `${n} ${t} ${b} ${A(b).distanceTo(B(b))}`);
    }
    if (n === 'walk') { const f = footSpeed(g.scene, c, SkeletonUtils); assert.ok(Math.abs(f.speed - d.speed) / d.speed < .15, `발 속도 ${f.speed} vs ${d.speed}`); assert.ok(f.stance > .1 && f.stance < .8, `디딘 비율 ${f.stance}`); }
  }
});

// KayKit(CC0) 동작을 기사에 옮긴 결과(public/lab/3d/motion/clips, tools/art/k3d/kaykit/cfg 로 다시 만듦)
test('KayKit 옮긴 동작: 역할 8개, 세운 기사에서 발이 땅 근처·몸 아래, 칼질 표지 순서, 걷기 발 속도가 게임 이동 속도 근처', async () => {
  const g = await load(KN); g.scene.getObjectByName('rig')!.quaternion.identity();
  const D = 'public/lab/3d/motion/clips', ix = JSON.parse(readFileSync(`${D}/index.json`, 'utf8'));
  for (const r of ['idle', 'walk', 'run', 'atk_dagger', 'atk_1h', 'atk_2h', 'hit', 'die']) assert.ok(ix[r], `역할 ${r}`);
  const C = (n: string) => clipOf(JSON.parse(readFileSync(`${D}/${n}.json`, 'utf8')));
  for (const n of ['idle', 'walk', 'atk_1h', 'atk_2h']) {
    const p = pose(g.scene, C(n), 0), h = p('hips');
    for (const f of ['foot.L', 'foot.R']) { const v = p(f); assert.ok(v.y > -.05 && v.y < .8, `${n} ${f} 높이 ${v.y}`); assert.ok(Math.abs(v.z - h.z) < .7, `${n} ${f} 앞뒤 ${v.z - h.z}`); }
  }
  for (const n of ['atk_dagger', 'atk_1h', 'atk_2h']) assert.ok(ix[n].raise < ix[n].contact && ix[n].contact < 1, `${n} 표지`);
  const w = footSpeed(g.scene, C('walk'), SkeletonUtils), r = footSpeed(g.scene, C('run'), SkeletonUtils);
  assert.ok(w.speed > 2.5 && w.speed < 5, `걷기 ${w.speed}`); assert.ok(r.speed > w.speed * 1.5, `달리기 ${r.speed}`);   // 게임 3.5m/초는 걷기, 빠를 때 달리기
});

// "동작이 이상해"(12-11): 날개처럼 벌린 팔, 같은 칼, 칼이 허수아비 반대쪽을 침 → 다시 생기지 않게
test('KayKit 옮긴 동작: 서기·걷기 팔이 내려옴, 칼질 칼끝이 몸 앞쪽, 단검 짧고 대검 길고 방패 접힘', async () => {
  const g = await load(KN); g.scene.getObjectByName('rig')!.quaternion.identity();
  const D = 'public/lab/3d/motion/clips', ix = JSON.parse(readFileSync(`${D}/index.json`, 'utf8'));
  const C = (n: string) => clipOf(JSON.parse(readFileSync(`${D}/${n}.json`, 'utf8')));
  for (const n of ['idle', 'walk'] as const) for (const t of [0, .25, .5, .75]) {
    const p = pose(g.scene, C(n), t);
    for (const s of ['L', 'R']) {   // 손이 어깨보다 35cm 넘게 낮고, 옆으로 45cm 넘게 벌어지지 않음
      const sh = p(`uarm.${s}`), h = p(`hand.${s}`);
      assert.ok(sh.y - h.y > .35, `${n} ${t} hand.${s} 높이 차 ${(sh.y - h.y).toFixed(2)}`);
      assert.ok(Math.abs(h.x) - Math.abs(sh.x) < .45, `${n} ${t} hand.${s} 옆 ${(Math.abs(h.x) - Math.abs(sh.x)).toFixed(2)}`);
    }
  }
  for (const n of ['atk_dagger', 'atk_1h', 'atk_2h']) {   // 닿는 순간 칼끝이 몸 앞 반쪽(±80도)
    const s = strikeOf(g.scene, C(n), ix[n].contact, SkeletonUtils);
    assert.ok(Math.abs(s.face) < 1.4 && s.reach > .6, `${n} 칼끝 방향 ${s.face.toFixed(2)} 거리 ${s.reach.toFixed(2)}`);
  }
  const reach = (w: string) => { const o = weaponize(SkeletonUtils.clone(g.scene), w); return { tip: tipWorld(o).distanceTo(o.getObjectByName(SAN('hand.R'))!.getWorldPosition(new THREE.Vector3())), o }; };
  const d = reach('dagger').tip, s = reach('sword').tip, gr = reach('great');
  assert.ok(d < s * .6 && gr.tip > s * 1.25, `칼 길이 단검 ${d.toFixed(2)} 장검 ${s.toFixed(2)} 대검 ${gr.tip.toFixed(2)}`);
  assert.ok(s > .8 && s < 1.25 && gr.tip < 1.7, `장검 손~칼끝 ${s.toFixed(2)}m 대검 ${gr.tip.toFixed(2)}m (키 약 2.1m, 원래 칼은 키만큼 길었음)`);
  // 방패: 왼쪽 아래팔에 묶인 정점이 팔뼈에서 15cm 안으로 접힘(원래 방패는 40cm 넘게 펼쳐짐)
  const spread = (o: THREE.Object3D) => { let sm!: THREE.SkinnedMesh; o.traverse(m => { if ((m as THREE.SkinnedMesh).isSkinnedMesh) sm = m as THREE.SkinnedMesh; });
    const g2 = sm.geometry, P = g2.attributes.position, K = g2.attributes.skinIndex, W2 = g2.attributes.skinWeight, f = sm.skeleton.bones.findIndex(b => b.name === SAN('farm.L'));
    const a = new THREE.Vector3().applyMatrix4(sm.skeleton.boneInverses[f].clone().invert()), v = new THREE.Vector3(); let mx = 0;
    for (let i = 0; i < P.count; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (W2.getComponent(i, k) > w) { w = W2.getComponent(i, k); b = K.getComponent(i, k); } if (b === f) mx = Math.max(mx, v.fromBufferAttribute(P, i).distanceTo(a)); }
    return mx; };
  const s0 = spread(reach('sword').o), s1 = spread(gr.o);
  assert.ok(s1 < s0 * .8, `대검: 방패 접힘 ${s0.toFixed(2)} → ${s1.toFixed(2)}`);
});

// 궁수 활 쏘기(12-11 Mixamo Pro Longbow → 기사 뼈 → 궁수 모델). 활은 왼손, 오른손이 시위를 당김
test('활 동작: 쏘기(당기기+놓기)가 이어 반복돼도 튀지 않고, 다 당긴 순간 왼손 앞·오른손 얼굴 옆, 활이 서 있음', async () => {
  const D = 'public/lab/3d/motion/clips', ix = JSON.parse(readFileSync(`${D}/index.json`, 'utf8'));
  for (const n of ['mx_bow_idle', 'mx_bow_walk', 'mx_bow_atk', 'mx_bow_hit', 'mx_bow_die']) assert.ok(ix[n], n);
  assert.ok(ix.mx_bow_atk.raise < ix.mx_bow_atk.contact && ix.mx_bow_atk.contact < .8, '쏘기 표지');
  const kn = await load(KN), ar = await load('public/lab/3d/archer_lo.glb');
  for (const g of [kn, ar]) g.scene.getObjectByName('rig')?.quaternion.identity();
  const C = (n: string) => retarget(clipOf(JSON.parse(readFileSync(`${D}/${n}.json`, 'utf8'))), kn.scene, ar.scene);
  const atk = C('mx_bow_atk'), H = new THREE.Box3().setFromObject(ar.scene).getSize(new THREE.Vector3()).y;
  const full = (ix.mx_bow_atk.contact - .04) * atk.duration, d = drawPose(ar.scene, atk, full, SkeletonUtils);
  assert.ok(d.L.z - d.chest.z > .4, `왼손 앞 ${d.L.z - d.chest.z}`); assert.ok(d.R.distanceTo(d.head) < .35, `오른손-머리 ${d.R.distanceTo(d.head)}`);
  assert.ok(Math.abs(d.arrow.y) < .2 && d.arrow.z > .9, `화살 방향 ${d.arrow.toArray()}`); assert.ok(d.span > .35 * H, `당긴 폭 ${d.span / H}`);
  const a = pose(ar.scene, atk, 0), b = pose(ar.scene, atk, atk.duration - 1e-3);
  for (const n of ['hand.L', 'hand.R', 'head']) assert.ok(a(n).distanceTo(b(n)) < .05, `처음-끝 ${n} ${a(n).distanceTo(b(n))}`);
  const id = pose(ar.scene, C('mx_bow_idle'), 0); for (const n of ['hand.L', 'hand.R']) assert.ok(id(n).distanceTo(a(n)) < .05, `대기→쏘기 ${n}`);
  // 왼손 활: 다 당긴 자세에서 줄기가 위아래(세계 y)로 섬, 시위 당기기가 오른손을 따라감
  const o = SkeletonUtils.clone(ar.scene); emptyHand(o); const r = bowRig(ar.scene, atk, full, H, SkeletonUtils); o.getObjectByName(SAN('hand.L'))!.add(r.g);
  const mx = new THREE.AnimationMixer(o), ac = mx.clipAction(atk).play(); ac.time = full; mx.update(0); o.updateMatrixWorld(true);
  const [t0, t1] = r.tips.map((p: THREE.Vector3) => p.clone().applyMatrix4(r.g.matrixWorld)), ax = t0.clone().sub(t1);
  assert.ok(ax.length() > .6 * H && Math.abs(ax.normalize().y) > .9, `활 줄기 ${ax.toArray()}`);
  r.pull(o, true); const s = (r.g.children[1] as THREE.Line).geometry.attributes.position, w = new THREE.Vector3(s.getX(1), s.getY(1), s.getZ(1)).applyMatrix4(r.g.matrixWorld);
  assert.ok(w.distanceTo(o.getObjectByName(SAN('hand.R'))!.getWorldPosition(new THREE.Vector3())) < .01, '시위가 오른손에');
});

test('비교 화면: 이어짐 줄의 단계 길이(u.d) 정하는 코드가 주석에 묻히지 않음', () => {
  const html = readFileSync(new URL('../../public/lab/3d/motion.html', import.meta.url), 'utf8');
  const buried = html.split('\n').filter(l => /\/\/.*\bu\.d\s*=/.test(l));
  assert.deepEqual(buried, []);
});

test('마법 동작: 12가지 공격·주문이 대기에서 튀지 않고 시작하고, 주문 나가는 순간 표지가 동작 안에 있음', async () => {
  const D = 'public/lab/3d/motion/clips', ix = JSON.parse(readFileSync(`${D}/index.json`, 'utf8'));
  const K = ['atk1_1', 'atk1_2', 'atk1_3', 'atk2_1', 'atk2_2', 'atk2_3', 'atk2_4', 'atk2_5', 'area_1', 'area_2', 'cast1', 'cast2'];
  for (const n of ['idle', 'walk', 'run', 'hit', 'hit_big', 'die', 'die_b', ...K]) assert.ok(ix['mx_mag_' + n], n);
  const kn = await load(KN), ar = await load('public/lab/3d/archer_lo.glb');
  for (const g of [kn, ar]) g.scene.getObjectByName('rig')?.quaternion.identity();
  const C = (n: string) => retarget(clipOf(JSON.parse(readFileSync(`${D}/mx_mag_${n}.json`, 'utf8'))), kn.scene, ar.scene);
  const idle = C('idle'), i0 = pose(ar.scene, idle, idle.duration - 1e-3);
  for (const k of K) {
    const m = ix['mx_mag_' + k]; assert.ok(m.contact > .1 && m.contact < .95, `${k} 표지 ${m.contact}`);
    const c = C(k), a = pose(ar.scene, c, 0);
    for (const n of ['hand.L', 'hand.R', 'head']) assert.ok(a(n).distanceTo(i0(n)) < .1, `${k} 대기→시작 ${n} ${a(n).distanceTo(i0(n))}`);
  }
});

test('Mixamo 묶음(좀비·괴물·도끼·맨몸 이동): 비교 화면 칸 동작이 모두 있고, 한 번 하는 동작은 대기에서 튀지 않고 시작, 도는 동작은 끝과 처음이 이어짐', async () => {
  const D = 'public/lab/3d/motion/clips', ix = JSON.parse(readFileSync(`${D}/index.json`, 'utf8'));
  const html = readFileSync('public/lab/3d/motion.html', 'utf8'), pk = html.slice(html.indexOf('const PK = {'), html.indexOf('\n  npc: ['));
  for (const m of ['mon', 'axe', 'loc']) assert.ok(html.includes(`['${m}', `), `화면 고르기 ${m}`);
  const E = [...pk.matchAll(/\['(mx_(?:zom|mut|axe|loc)_\w+)', '[^']+'(?:, (\d))?(?:, '(\w+)')?\]/g)].map(m => ({ k: m[1], loop: m[2] === '1', lead: m[3] }));
  assert.equal(E.length, 33, '칸 수');
  const kn = await load(KN), ar = await load('public/lab/3d/archer_lo.glb');
  for (const g of [kn, ar]) g.scene.getObjectByName('rig')?.quaternion.identity();
  const C = (n: string) => retarget(clipOf(JSON.parse(readFileSync(`${D}/${n}.json`, 'utf8'))), kn.scene, ar.scene);
  const gap = (a: any, b: any) => Math.max(...['hand.L', 'hand.R', 'head'].map(n => a(n).distanceTo(b(n))));
  for (const { k, loop, lead } of E) {
    const idleK = k.split('_').slice(0, 2).join('_') + '_idle';
    assert.ok(ix[k] && ix[idleK], `${k} 자료`); if (lead) assert.ok(ix[lead], `${k} 앞 동작 ${lead}`);
    const c = C(k);
    if (loop) { assert.ok(gap(pose(ar.scene, c, 0), pose(ar.scene, c, c.duration - 1e-3)) < .12, `${k} 한 바퀴 이음`); continue; }
    const prev = C(lead || idleK), p0 = pose(ar.scene, prev, prev.duration - 1e-3);
    if (!lead) assert.ok(gap(pose(ar.scene, c, 0), p0) < .12, `${k} 대기→시작 ${gap(pose(ar.scene, c, 0), p0)}`);
  }
});

test('Mixamo 12-12 추가분(마을·몸짓·행동·이동·좀비 더): 칸 동작·대기가 모두 있고, 도는 동작은 이어지며, 한 번 하는 동작은 대기에서 크게 튀지 않음', async () => {
  const D = 'public/lab/3d/motion/clips', ix = JSON.parse(readFileSync(`${D}/index.json`, 'utf8'));
  const html = readFileSync('public/lab/3d/motion.html', 'utf8'), pk = html.slice(html.indexOf('const PK = {'), html.indexOf('};', html.indexOf('const PK = {')));
  const IDLE = JSON.parse(html.slice(html.indexOf('const IDLE = ') + 13, html.indexOf('};', html.indexOf('const IDLE = ')) + 1));
  const idleOf = (k: string) => { const p = k.split('_').slice(0, 2).join('_'); return IDLE[p] || p + '_idle'; };
  const E: { m: string, k: string, loop: boolean, lead?: string }[] = [];
  for (const m of ['npc', 'ges', 'act', 'mov', 'mon2']) {
    assert.ok(html.includes(`['${m}', `), `화면 고르기 ${m}`);
    const row = pk.slice(pk.indexOf(`\n  ${m}: [`), pk.indexOf(']],', pk.indexOf(`\n  ${m}: [`)) + 2);
    for (const x of row.matchAll(/\['(mx_\w+)', '[^']+'(?:, (\d))?(?:, '(\w+)')?\]/g)) E.push({ m, k: x[1], loop: x[2] === '1', lead: x[3] });
  }
  assert.equal(E.length, 71, '칸 수');
  const kn = await load(KN), ar = await load('public/lab/3d/archer_lo.glb');
  for (const g of [kn, ar]) g.scene.getObjectByName('rig')?.quaternion.identity();
  const C = (n: string) => retarget(clipOf(JSON.parse(readFileSync(`${D}/${n}.json`, 'utf8'))), kn.scene, ar.scene);
  const gap = (a: any, b: any) => Math.max(...['hand.L', 'hand.R', 'head'].map(n => a(n).distanceTo(b(n))));
  for (const { k, loop, lead } of E) {
    assert.ok(ix[k] && ix[idleOf(k)], `${k} 자료·대기 ${idleOf(k)}`); if (lead) assert.ok(ix[lead], `${k} 앞 동작 ${lead}`);
    const c = C(k);
    if (loop) { assert.ok(gap(pose(ar.scene, c, 0), pose(ar.scene, c, c.duration - 1e-3)) < .12, `${k} 한 바퀴 이음`); continue; }
    // 낱개 동작은 묶음 대기와 서 있는 자세가 조금씩 달라 .2초 섞기로 메울 수 있는 .2m 까지 둔다
    if (!lead) { const prev = C(idleOf(k)), g = gap(pose(ar.scene, c, 0), pose(ar.scene, prev, prev.duration - 1e-3)); assert.ok(g < .2, `${k} 대기→시작 ${g}`); }
  }
});
