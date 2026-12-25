import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { jellyGeo } from '../../src/render3d/jelly3d.ts';
import { JBONES, RBONES, jellyBase, jellyClips, ratBase, ratClips, ratGeo } from '../../src/render3d/beast3d.ts';
import { skelGeoOf, skelOf } from '../../src/render3d/skel3d.ts';
import { plant } from '../../src/render3d/golem3d.ts';
import { YBONES, wyrmBase, wyrmClips, wyrmGeoOf, wyrmOf, wyrmRoar } from '../../src/render3d/wyrm3d.ts';
import { fleshPut, type FleshId } from '../../src/render3d/flesh3d.ts';
import { gobBase, gobGeoOf, gobOf } from '../../src/render3d/gob3d.ts';
import { WBONES, wolfBase, wolfClips, wolfGeoOf, wolfOf } from '../../src/render3d/wolf3d.ts';
import { mobModel } from '../../src/render3d/models3d.ts';
import { MD } from '../../src/data/defs.ts';

for (const f of readdirSync('src/assets/flesh')) if (f.endsWith('.bin')) fleshPut(f.slice(0, -6) as FleshId, f.at(-5) === 'l', readFileSync(`src/assets/flesh/${f}`));   // 구워 둔 몸
test('젤리·들쥐·늑대·해골: 모델 선택, 값이 모두 유한, 뼈 무게 합 1, 면 수 상한', () => {
  assert.deepEqual(['jelly', 'rat', 'skel', 'glskel'].map(k => mobModel(k, MD[k], 'dknight')), ['jelly', 'rat', 'skel2', 'skel2']);
  assert.deepEqual(['wolf', 'frwolf', 'vhound', 'ashhd'].map(k => [mobModel(k, MD[k], 'dknight'), wolfOf(k).geo]), [['wolf', 0], ['wolf', 1], ['wolf', 2], ['wolf', 3]]);
  assert.deepEqual([mobModel('duskf', MD.duskf, 'dknight'), wolfOf('duskf').geo, wolfOf('duskf').sock], ['wolf', 0, 1], '놀빛 여우: 늑대 몸에 여우 무늬(198)'); assert.ok(['wolf', 'frwolf', 'vhound', 'ashhd', 'pet', 'pet2'].every(k => !wolfOf(k).sock));
  assert.deepEqual([skelOf('skel').orn, skelOf('glskel').orn], [0, 1]);
  for (const [g, max] of [[jellyGeo(true), 30000], [ratGeo(), 300000], [ratGeo(true), 62000], [skelGeoOf(0, true), 40000], [skelGeoOf(1, true), 40000], ...[0, 1, 2, 3].flatMap(n => [[wolfGeoOf(n), 300000], [wolfGeoOf(n, true), 62000]] as const)] as const) {
    const w = g.attributes.skinWeight; assert.ok(g.index!.count / 3 < max, `면 ${g.index!.count / 3}`);
    for (const k of Object.keys(g.attributes)) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
    for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `무게 ${i}`);
  }
});
test('코드로 만든 동작: 없는 뼈를 안 가리킴, 걷기·달리기는 처음과 끝이 이어짐, 때리는 순간이 치켜든 뒤', () => {
  for (const [base, C, B] of [[jellyBase(), jellyClips(), JBONES], [ratBase(), ratClips(), RBONES], [wolfBase(), wolfClips(), WBONES]] as const) {
    for (const [n] of B) assert.ok(base.getObjectByName(n), n);
    for (const [k, c] of Object.entries(C)) for (const t of c.tracks) {
      assert.ok(base.getObjectByName(t.name.split('.')[0]), `${k} ${t.name}`); const s = t.getValueSize(), v = t.values, e = v.length - s; assert.ok(v.every(Number.isFinite));
      if (k === 'idle' || k === 'walk' || k === 'run') for (let i = 0; i < s; i++) assert.ok(Math.abs(v[i] - v[e + i]) < .06, `${k} ${t.name} 이음매 ${v[i]} ${v[e + i]}`);
    }
    assert.ok(C.walk.userData.speed > 0 && C.run.userData.speed > C.walk.userData.speed); assert.ok(C.atk.userData.raise < C.atk.userData.contact);
    const mx = new THREE.AnimationMixer(base), a = mx.clipAction(C.die); a.play(); mx.setTime(C.die.duration * .99); base.updateMatrixWorld(true);
    let m!: THREE.SkinnedMesh, top = 0; base.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m = o as THREE.SkinnedMesh; }); const p = new THREE.Vector3(); for (let i = 0; i < m.geometry.attributes.position.count; i += 3) top = Math.max(top, m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld).y); assert.ok(top < .8, `쓰러진 높이 ${top}`);
  }
});

test('3D v77 와이번 계열 넷: 몸 고르기·값·동작, 쓰러지면 몸이 땅에 붙고 나는 용은 꼬리가 땅에 안 묻힘', () => {
  assert.deepEqual(['wyrm', 'ignar', 'nyx', 'eil'].map(k => [mobModel(k, MD[k], 'dknight'), wyrmOf(k).orn]), [['wyrm', 0], ['wyrmf', 1], ['wyrmf', 2], ['wyrmf', 3]]);
  for (const [n, lite] of [0, 1, 2, 3].flatMap(n => [[n, false], [n, true]] as const)) { const g = wyrmGeoOf(n, lite), W = g.attributes.skinWeight; assert.ok(g.index!.count / 3 < (lite ? 40000 : 120000), `면 ${g.index!.count / 3}`); for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite)); for (let i = 0; i < W.count; i += 7) assert.ok(Math.abs(W.getX(i) + W.getY(i) + W.getZ(i) + W.getW(i) - 1) < .02, `무게 ${i}`); }
  for (const fly of [false, true]) {
    const base = wyrmBase(fly), C = wyrmClips(fly), names = new Set(YBONES.map(b => b[0])); plant(base, C.die, true);
    for (const c of [...Object.values(C), wyrmRoar(fly)]) for (const t of c.tracks) { assert.ok(names.has(t.name.split('.')[0]), t.name); assert.ok(t.values.every(Number.isFinite)); }
    const low = (k: 'die' | 'idle') => { const m = new THREE.AnimationMixer(base), a = m.clipAction(C[k]); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); m.setTime(C[k].duration * .999); base.updateMatrixWorld(true); let s!: THREE.SkinnedMesh; base.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) s = o as THREE.SkinnedMesh; }); const v = new THREE.Vector3(), lo: Record<string, number> = {}, I = s.geometry.attributes.skinIndex; for (let i = 0; i < I.count; i++) { s.getVertexPosition(i, v); v.applyMatrix4(s.matrixWorld); const n = s.skeleton.bones[I.getX(i)].name; lo[n] = Math.min(lo[n] ?? 9, v.y); } m.stopAllAction(); return lo; };
    const d = low('die'); assert.ok(Math.min(...Object.values(d)) > -.03 && d.hips < .15 && d.chest < .25 && d.skull < .2, `쓰러짐 ${d.hips} ${d.chest} ${d.skull}`);
    if (fly) assert.ok(Math.min(...Object.values(low('idle'))) > -.1);
  }
});

test('3D v78 고블린 둘: 몸 고르기·값, 이제 모든 몬스터가 대역이 아닌 자기 몸을 씀', () => {
  assert.deepEqual(['gob', 'stgob'].map(k => [mobModel(k, MD[k], '대역'), gobOf(k).geo]), [['gob', 0], ['gob', 1]]); assert.ok(gobBase().getObjectByName('handR'));
  for (const n of [0, 1]) { const g = gobGeoOf(n, true), W = g.attributes.skinWeight; assert.ok(g.index!.count / 3 > 5000 && g.index!.count / 3 < 27000, `면 ${g.index!.count / 3}`); for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite)); for (let i = 0; i < W.count; i += 5) assert.ok(Math.abs(W.getX(i) + W.getY(i) + W.getZ(i) + W.getW(i) - 1) < .02, `무게 ${i}`); }
  assert.deepEqual(Object.keys(MD).filter(k => mobModel(k, MD[k], '대역') === '대역'), []);
});
