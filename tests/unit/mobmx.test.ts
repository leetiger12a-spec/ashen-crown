// 몬스터 종마다 움직임(mob3d MOB_SETS, 3D v30): 동작 파일·표·걷기/달리기·쓰러짐 재생, 흑기사 뼈로 옮겨도 기사와 같은 자세
import { DOLLS } from '../../src/data/balance.ts';
import { DOLL_IDS, DOLL_SKIN, dollGeo } from '../../src/render3d/doll3d.ts';
import { wolfOf } from '../../src/render3d/wolf3d.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fleshPut } from '../../src/render3d/flesh3d.ts';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MD } from '../../src/data/defs.ts';
import { BOSS } from '../../src/data/balance.ts';
import { MOB_SETS, MOB_MX_FILES, strideOf, dieOf, RUN_AT, DIE_HIT, BOSS_ROAR, roarRate, type MobAct } from '../../src/render3d/mob3d.ts';
import { clipOf, retarget } from '../../src/render3d/mx3d.ts';
import * as mobPet from '../../src/render3d/mob3d.ts';
import { mobModel, CODED } from '../../src/render3d/models3d.ts';
fleshPut('dknight', true, readFileSync('src/assets/flesh/dknight_l.bin'));   // 구워 둔 몸(키를 잼)
import { dknightBase } from '../../src/render3d/dknight3d.ts';
import { upright } from '../../src/render3d/upright.ts';

(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const J = (n: string) => JSON.parse(readFileSync(`public/lab/3d/motion/clips/${n}.json`, 'utf8'));
const ACTS: MobAct[] = ['idle', 'walk', 'run', 'atk', 'die'];

test('동작 묶음 파일이 모두 있고 표지가 맞음', () => {
  for (const n of MOB_MX_FILES) assert.ok(clipOf(J(n)).duration > .3, n);
  for (const [s, L] of Object.entries(MOB_SETS)) {
    const a = clipOf(J(L.atk)).userData, d = clipOf(J(L.die)).userData;
    assert.ok((a.contact ?? 0) > (a.raise ?? 0), `${s} 칼질 닿는 순간`);
    assert.ok((d.contact ?? 0) > (d.raise ?? 0), `${s} 쓰러짐 바닥에 닿는 순간`);
    assert.ok((clipOf(J(L.walk)).userData.speed ?? 0) > .3, `${s} 걷기 발 속도`);
    assert.ok((clipOf(J(L.run)).userData.speed ?? 0) >= (clipOf(J(L.walk)).userData.speed ?? 0), `${s} 달리기가 걷기보다 느리지 않음`);
  }
});

test('모든 몬스터가 코드 몸과 그 동작을 가짐: 대역으로 남는 종 없음(v81)', () => {
  for (const [k, d] of Object.entries(MD)) { const id = mobModel(k, d, '없음'); assert.ok(id in CODED, `${k} → ${id}`); const c = CODED[id as keyof typeof CODED]; assert.ok(c === 'own' || c in MOB_SETS, `${id} 동작 ${c}`); }
});

test('걷기·달리기: 실제 속도에 발을 맞추고 빠르면 달리기', () => {
  assert.deepEqual(strideOf(1, 1, 3), { k: 'walk', ts: 1 });
  assert.equal(strideOf(1 * RUN_AT + .01, 1, 3).k, 'run');
  assert.equal(strideOf(5, 1, 1).k, 'walk', '달리기가 없으면(대검) 걷기');
  assert.equal(strideOf(10, 1, 3).ts, 2); assert.equal(strideOf(0, 1, 3).ts, .5);
});

test('쓰러짐: 넘어지기 시작부터 재생해 바닥에 닿는 순간이 사라지기 전', () => {
  for (const L of Object.values(MOB_SETS)) {
    const c = clipOf(J(L.die)), { raise, contact } = c.userData as { raise: number; contact: number }, p = dieOf(c.duration, raise, contact);
    const hitAt = (contact * c.duration - p.at) / p.ts;
    assert.ok(hitAt <= DIE_HIT + .05 && hitAt > .25, `${L.die} 바닥에 ${hitAt.toFixed(2)}초`);
  }
});

const load = async (f: string) => (await gltf(f)).scene;
async function gltf(f: string) {   // 그림 뺀 glTF(노드에는 이미지 디코더가 없음)
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
  for (const m of j.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); upright(g.scene); return g;
}
/** 엉덩이→머리 방향의 기울기(도)와 엉덩이 높이(키 비율) */
function pose(o: THREE.Object3D, H: number) {
  o.updateMatrixWorld(true);
  const h = o.getObjectByName('hips')!.getWorldPosition(new THREE.Vector3()), d = o.getObjectByName('head')!.getWorldPosition(new THREE.Vector3()).sub(h).normalize();
  return { tilt: Math.acos(d.y) * 180 / Math.PI, hy: h.y / H };
}

test('흑기사 뼈로 옮긴 동작이 기사와 같은 자세(꼬임·NaN 없음), 쓰러짐 끝은 낮게', async () => {
  const KN = await load('public/lab/3d/knight_lo.glb'), DK = dknightBase();
  assert.ok(DK.getObjectByName('handR'), '흑기사 뼈 이름이 기사와 같음');
  const height = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y;
  const Hk = height(KN), Hd = height(DK);
  for (const [s, L] of Object.entries(MOB_SETS)) for (const k of ACTS) {
    const c = clipOf(J(L[k])), r = retarget(c, KN, DK);
    const a = SkeletonUtils.clone(KN), b = SkeletonUtils.clone(DK), ma = new THREE.AnimationMixer(a), mb = new THREE.AnimationMixer(b);
    ma.clipAction(c).play(); mb.clipAction(r).play();
    let last = { tilt: 0, hy: 1 };
    for (const f of [.1, .35, .6, .85, .999]) {
      ma.setTime(f * c.duration); mb.setTime(f * c.duration);
      const pa = pose(a, Hk), pb = pose(b, Hd);
      assert.ok(Number.isFinite(pb.tilt) && Number.isFinite(pb.hy), `${s}.${k} NaN`);
      assert.ok(Math.abs(pa.tilt - pb.tilt) < 12, `${s}.${k} ${f}: 기울기 기사 ${pa.tilt.toFixed(0)}° 흑기사 ${pb.tilt.toFixed(0)}°`);
      last = pb;
    }
    if (k === 'die') assert.ok(last.tilt > 50 || last.hy < .3, `${s} 쓰러짐 끝 눕기(${last.tilt.toFixed(0)}°, ${last.hy.toFixed(2)})`);
    else if (k === 'idle') assert.ok(last.tilt < 50, `${s} 대기 서 있음 ${last.tilt.toFixed(0)}°`);
  }
});

test('rig.glb(v81): 기사 GLB 에서 몸만 뺀 것 — 뼈 자리·동작 값이 같고 작음', async () => {
  const [a, b] = await Promise.all(['knight_lo', 'rig'].map(n => gltf(`public/lab/3d/${n}.glb`)));
  assert.ok(readFileSync('public/lab/3d/rig.glb').length < 100e3); b.scene.traverse(o => assert.ok(!(o as THREE.Mesh).isMesh));
  a.scene.updateMatrixWorld(true); b.scene.updateMatrixWorld(true); let n = 0;
  a.scene.traverse(o => { if (!(o as THREE.Bone).isBone) return; const q = b.scene.getObjectByName(o.name)!; n++; q.matrixWorld.elements.forEach((v, i) => assert.ok(Math.abs(v - o.matrixWorld.elements[i]) < 1e-6, o.name)); });
  assert.ok(n >= 15); assert.deepEqual(b.animations.map(c => c.name), a.animations.map(c => c.name));
  a.animations.forEach((c, i) => c.tracks.forEach((t, k) => { const u = b.animations[i].tracks[k]; assert.equal(u.name, t.name); assert.deepEqual(u.times, t.times); assert.deepEqual(u.values, t.values); }));
});

import { LEGENDS } from '../../src/data/legend.ts';
test('보스 첫 포효(v31): 보스마다 동작이 있고 멈춤 시간 안에 끝나며, 게임은 한 생애 한 번 제자리', () => {
  const bosses = [...Object.keys(MD).filter(k => MD[k].boss), ...LEGENDS.map(l => l.k) /* 236 레전드 */];
  assert.deepEqual(Object.keys(BOSS_ROAR).sort(), bosses.sort());
  assert.ok(BOSS.roar >= 1 && BOSS.roar <= 3, '멈춤 1~3초');
  for (const n of Object.values(BOSS_ROAR)) { const c = clipOf(J(n)), ts = roarRate(c.duration, BOSS.roar); assert.ok(c.duration / ts <= BOSS.roar * 1.15 + .9, `${n} ${(c.duration / ts).toFixed(2)}초`); assert.ok(ts <= 2.5); }
  const st = readFileSync('src/game/state.ts', 'utf8');
  assert.equal((st.match(/if \(m\.d\.boss\) bossRoar\(m\)/g) ?? []).length, 2, '알아채는 두 곳(맞음·다가옴)');
  assert.match(st, /if \(!m\.rd\) \{ m\.rd = true; m\.roar = BOSS\.roar; \}/, '한 생애 한 번');
  assert.match(st, /m\.st === 'chase' && \(m\.roar \?\? 0\) > 0\) \{ m\.roar = P\.dead \? 0 : m\.roar! - dt; return; \}/, '포효 중 움직임·공격·패턴 멈춤');
  assert.match(st, /Object\.assign\(m, \{ roar: 0, rd: false,/, '되살아나면 다시');
});

test('동료 새끼늑대(v79): 코드 늑대 몸을 작게 쓰고, 빛 구슬은 몸이 없을 때만', () => {
  const { PET_LOOK } = mobPet; assert.ok(PET_LOOK.k > .4 && PET_LOOK.k < 1 && PET_LOOK.head > 1, `크기 ${PET_LOOK.k}`);
  assert.deepEqual([wolfOf(PET_LOOK.key).geo, wolfOf(PET_LOOK.key2).geo], [0, 1]); assert.notEqual(wolfOf(PET_LOOK.key).skin, wolfOf('wolf').skin);
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8');
  assert.match(s, /this\.make\(M, (?:wolf \? )?PET_LOOK\.k(?: : 1)?, null, ''\)/, '이름표가 비어 있어야 첫 dress 가 색을 입힘'); assert.match(s, /this\.pet\.visible = on && !u/, '몸이 있으면 빛 구슬은 숨김'); assert.match(s, /if \(u\) u\.o\.visible = on/);
});
test('마법인형(v79): 인형마다 자기 모양과 색이 있음', () => {
  assert.deepEqual(DOLLS.map(d => d.id).filter(id => !(id in DOLL_SKIN) || !(DOLL_IDS as readonly string[]).includes(id)), []);
  const n = DOLL_IDS.map(id => { const g = dollGeo(id); assert.ok(g.index!.count / 3 < 10000); for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite), id); g.computeBoundingBox(); assert.ok(g.boundingBox!.min.y > -.02 && g.boundingBox!.max.y < 1.3, id); return (g.attributes.position.array as Float32Array).reduce((a, v, i) => a + v * (i % 97), 0).toFixed(3); });
  assert.equal(new Set(n).size, DOLL_IDS.length, '서로 다른 모양');
  assert.match(readFileSync('src/render3d/scene3d.ts', 'utf8'), /Scene3D\.mine\(this\.doll\)/, '주인공 앞을 지날 때 가림 실루엣이 인형 위에 덧칠되지 않게');
});
