// 15 동작 비교 페이지 도우미: 동작 옮기기(retarget.py) 결과를 three 동작으로 바꿨을 때 원래 동작과 같은지, 발 속도 재기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
// @ts-ignore 시험 페이지용 JS
import { clipOf, footSpeed, SAN } from '../../public/lab/3d/motion/lab.js';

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
// retarget.py 를 고치면 다시 만들 것: python3 tools/art/k3d/retarget.py public/lab/3d/knight_lo.glb public/lab/3d/knight_lo.glb tests/fixtures/motion-self (walk·atk 만 남김)
const out = 'tests/fixtures/motion-self';
test('기사 → 기사 옮기기: 같은 동작이 나오고(손·발 1cm 안), 발 속도가 파이썬 어림값(30칸 표본)과 15% 안', async () => {
  const g = await load(KN), old = Object.fromEntries(g.animations.map(c => [c.name, c]));
  for (const n of ['walk', 'atk']) {
    const d = JSON.parse(readFileSync(`${out}/${n}.json`, 'utf8')), c = clipOf(d);
    for (const t of [.1, .3, .5, .8]) {
      const A = pose(g.scene, old[n], t * old[n].duration), B = pose(g.scene, c, t * c.duration);
      for (const b of ['hand.R', 'hand.L', 'foot.L', 'foot.R', 'head']) assert.ok(A(b).distanceTo(B(b)) < .01, `${n} ${t} ${b} ${A(b).distanceTo(B(b))}`);
    }
    if (n === 'walk') { const f = footSpeed(g.scene, c, SkeletonUtils); assert.ok(Math.abs(f.speed - d.speed) / d.speed < .15, `발 속도 ${f.speed} vs ${d.speed}`); assert.ok(f.stance > .1 && f.stance < .8, `디딘 비율 ${f.stance}`); }
  }
});
