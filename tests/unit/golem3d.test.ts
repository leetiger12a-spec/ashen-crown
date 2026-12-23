import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BONES, golemBase, golemGeo, plant, skinOf } from '../../src/render3d/golem3d.ts';
import { CODED, RIGGED, mobModel } from '../../src/render3d/models3d.ts';
import { MOB_SETS } from '../../src/render3d/mob3d.ts';
import { MD } from '../../src/data/defs.ts';
import { clipOf, retarget } from '../../src/render3d/mx3d.ts';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

(globalThis as unknown as { self: unknown }).self = globalThis;

test('코드 골렘: 한 몸·한 재질, 돌마다 뼈 하나, 흑기사(11,792면)와 비슷한 무게', () => {
  const g = golemGeo(), sk = g.attributes.skinIndex, sw = g.attributes.skinWeight; assert.equal(g, golemGeo(), '한 번만 계산');
  assert.ok(g.index!.count / 3 < 15000, `면 ${g.index!.count / 3}`); g.computeBoundingBox(); const b = g.boundingBox!;
  assert.ok(b.min.y > -.01 && b.min.y < .03 && b.max.y > 1.9 && b.max.y < 2.3, `키 ${b.min.y}~${b.max.y}`);
  const used = new Set<number>(); for (let i = 0; i < sk.count; i++) { assert.equal(sw.getX(i), 1); used.add(sk.getX(i)); } assert.equal(used.size, BONES.length, '모든 뼈에 돌이 있음');
  for (const k of ['position', 'normal', 'aR']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
});
test('골렘 동작: 발바닥이 늘 땅에 붙고, 쓰러지면 몸이 바닥에 닿음', async () => {
  const f = readFileSync('public/lab/3d/knight_lo.glb'), kn = await new Promise<{ scene: THREE.Group }>((ok, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer, '', ok, no)); kn.scene.getObjectByName('rig')?.quaternion.identity();   // 게임과 같이 기사 뼈에서 옮김
  for (const k of ['idle', 'walk', 'atk', 'die'] as const) {
    const base = golemBase(), c = plant(base, retarget(clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${MOB_SETS[CODED.golem][k]}.json`, 'utf8'))), kn.scene, base), k === 'die'); base.updateMatrixWorld(true);
    let m!: THREE.SkinnedMesh; base.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m = o as THREE.SkinnedMesh; });
    const mx = new THREE.AnimationMixer(base), v = new THREE.Vector3(); mx.clipAction(c).play();
    for (const f of k === 'die' ? [.99] : [0, .3, .6, .9]) { mx.setTime(c.duration * f); base.updateMatrixWorld(true); let y = 9; for (let i = 0; i < m.geometry.attributes.position.count; i += 3) y = Math.min(y, m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).y); assert.ok(Math.abs(y) < .06, `${k} ${f}: 가장 낮은 곳 ${y.toFixed(3)}m`); }
  }
});
test('골렘 몸을 쓰는 종: sh 로 빌린 종 모두, 변환 모델이 있으면 그쪽이 먼저', () => {
  const L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'golem').map(x => x[0]);
  assert.ok(L.includes('golem') && L.includes('yeti') && L.length === Object.entries(MD).filter(([k, d]) => (k === 'golem' || d.sh === 'golem') && !(k in RIGGED) && !['obsid', 'ashtr', 'barkg', 'islgol'].includes(k)).length, String(L.length));
  assert.equal(mobModel('skel', MD.skel, 'dknight'), 'skel2'); assert.equal(mobModel('wolf', MD.wolf, 'dknight'), 'wolf'); assert.equal(mobModel('gob', MD.gob, 'dknight'), 'gob'); assert.equal(mobModel('없는종', undefined, 'dknight'), 'dknight');
  assert.equal(new Set(L.map(k => JSON.stringify(skinOf(k, MD[k])))).size, L.length, '종마다 빛깔이 다름');
});
