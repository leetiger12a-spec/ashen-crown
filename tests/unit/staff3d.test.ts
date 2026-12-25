// 마법사 지팡이(mx3d staffRig, 사용자 12-23): 대기 때 끝이 땅을 짚고, 공격 닿는 순간 수정이 앞을 겨누고, 어느 동작에서도 땅에 묻히지 않는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clipOf, retarget, staffRig, staffKind, staffGem, MX_SET } from '../../src/render3d/mx3d.ts';
import { BOSS_STICK, bossBow, bossStaff, gemTone } from '../../src/render3d/stick3d.ts';
import { WEP_IDS } from '../../src/data/content.ts';
import { upright } from '../../src/render3d/upright.ts';

(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
async function load(id: string) {
  const b = readFileSync(`public/lab/3d/${id}_lo.glb`), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(28 + l);
  for (const k of ['images', 'textures', 'samplers']) delete j[k];
  for (const k of ['extensionsUsed', 'extensionsRequired']) if (j[k]) j[k] = j[k].filter((x: string) => !/texture|webp/i.test(x));
  j.materials = j.materials.map(() => ({})); j.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64');
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(j), ''); upright(g.scene); g.scene.updateMatrixWorld(true); return g.scene;
}
test('마법사 지팡이: 땅 짚기·앞 겨누기·묻히지 않음', async () => {
  const K = await load('knight'), M = await load('mage'), clip = (n: string) => retarget(clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${n}.json`, 'utf8'))), K, M), S = MX_SET.mag;
  const r = staffRig(M, clip(S.idle)), o = SkeletonUtils.clone(M); o.position.set(40, 0, -25); o.rotation.y = 1.1; o.getObjectByName('handR')!.add(r.g);   // 게임처럼 맵 가운데서 비스듬히
  const mx = new THREE.AnimationMixer(o), W = (v: THREE.Vector3) => o.worldToLocal(r.g.localToWorld(v.clone())), s = o.getWorldScale(new THREE.Vector3()).y;
  for (const act of ['idle', 'walk', 'atk', 'cast', 'hit', 'die'] as const) {
    const c = clip(S[act]), ct = (c.userData as { contact?: number }).contact ?? .45, a = mx.clipAction(c).play(); 
    for (let i = 0; i <= 10; i++) {
      const p = i / 10; a.time = Math.min(c.duration * p, c.duration - 1e-3); mx.update(0); o.updateMatrixWorld(true); r.pose(o, act, p, ct, 9);
      const f = W(r.foot), t = W(r.tip); assert.ok(f.y * s > -.03, `${act} ${p}: 끝이 땅 아래 ${f.y.toFixed(2)}`);
      if (act === 'idle') { assert.ok(f.y * s < .15, `대기 ${p}: 끝이 땅에서 뜸 ${f.y.toFixed(2)}`); assert.ok(t.y > 1.7, `대기 ${p}: 수정 높이 ${t.y.toFixed(2)}`); }
      if (act === 'atk' && Math.abs(p - ct) < .06) assert.ok(t.z - f.z > .9, `공격 닿는 순간 수정이 앞을 겨눔 ${(t.z - f.z).toFixed(2)}`);
      if (act === 'die' && p === 1) assert.ok(t.y < .7, `쓰러지면 누움 ${t.y.toFixed(2)}`);
    }
    a.stop();
  }
});
test('지팡이 4종: 모양이 서로 다르고, 보스 무기는 제 색', async () => {
  const K = await load('knight'), M = await load('mage'), c = retarget(clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${MX_SET.mag.idle}.json`, 'utf8'))), K, M);
  const kinds = WEP_IDS.slice(0, 4).map(i => staffKind(i)); assert.deepEqual(kinds, ['novice', 'mana', 'silver', 'ember']);
  const sig = kinds.map(k => { const r = staffRig(M, c, k); let n = 0; r.g.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || m === r.gl) return; const P = m.geometry.attributes.position; n += P.count; for (let i = 0; i < P.count * 3; i++) assert.ok(Number.isFinite(P.array[i]), `${k}: 깨진 정점`); }); assert.ok(n < 4000, `${k}: 정점 ${n}`); return `${n}/${r.tip.y.toFixed(3)}/${r.cm.color.getHexString()}`; });
  assert.equal(new Set(sig).size, 4, sig.join(' '));
  assert.equal(staffGem('tide', '#6fd6e8'), '#6fd6e8'); assert.notEqual(staffGem('sword', '#cfdbe6'), '#cfdbe6'); assert.equal(staffKind(undefined), 'novice');
});
test('보스 지팡이·활 22종: 모두 모양이 있고 서로 다르며, 깨진 정점이 없고, 재질을 적을 수 있음', () => {
  const BOSS = (JSON.parse(readFileSync('tools/art/wep/wep.json', 'utf8')) as [string, string][]).slice(4).map(x => x[0]);   // 가방 그림이 있는 보스 무기 전부
  assert.deepEqual(Object.keys(BOSS_STICK).sort(), [...BOSS].sort());
  const seen = { s: new Set<string>(), b: new Set<string>() };
  for (const id of BOSS) {
    assert.equal(staffKind(id), id); const s = bossStaff(id, -.9, 1), b = bossBow(id, 1.8);
    for (const [k, L] of [['s', [s.shaft, s.trim, s.gem]], ['b', [b.limb, b.trim, b.gem]]] as [('s' | 'b'), THREE.BufferGeometry[]][]) {
      let n = 0, far = 0; for (const g of L) { const P = g.attributes.position.array; n += (g.index?.count ?? g.attributes.position.count) / 3; for (let i = 0; i < P.length; i++) { assert.ok(Number.isFinite(P[i]), `${id}: 깨진 정점`); far = Math.max(far, Math.abs(P[i])); } }
      assert.ok(n < 9000, `${id} ${k}: 면 ${n}`); assert.ok(far < 1.5, `${id} ${k}: 너무 큼 ${far.toFixed(2)}`); seen[k].add(L.map(g => g.attributes.position.count).join('/') + far.toFixed(4));
    }
    assert.ok(s.gemY > 1 && s.gemY < 1.3, `${id}: 수정 자리`); assert.ok(b.top.y > .5 && b.bot.y < -.5, `${id}: 활 길이`);
  }
  assert.equal(seen.s.size, 22); assert.equal(seen.b.size, 22);
  const c = gemTone(new THREE.Color('#c890ff')); assert.ok(c.b > c.g * 3, '보석 색이 진함');
});
