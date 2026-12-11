// 실시간 3D 모델(public/lab/3d/*.glb)이 똑바로 서 있는지: 엉덩이→머리 방향이 기본 자세·대기는 수직 5° 안, 걷기·공격·피격은 15° 안(휘두를 때 숙임 최대 약 13°), 쓰러지는 동작은 끝에 눕기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { upright } from '../../src/render3d/upright.ts';

(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const DIR = 'public/lab/3d/';

/** glb → 그림(텍스처) 뺀 glTF 로 불러오기(노드에는 이미지 디코더가 없음) */
async function load(f: string) {
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
  for (const m of j.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  return new GLTFLoader().parseAsync(JSON.stringify(j), '');
}
const tilt = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  const h = o.getObjectByName('hips')!.getWorldPosition(new THREE.Vector3()), d = o.getObjectByName('head')!.getWorldPosition(new THREE.Vector3()).sub(h).normalize();
  return Math.acos(d.y) * 180 / Math.PI;
};

for (const f of readdirSync(DIR).filter(n => n.endsWith('.glb'))) {
  test(`3D 모델 ${f}: 모든 동작에서 똑바로 섬`, async () => {
    const g = await load(DIR + f), o = SkeletonUtils.clone(g.scene); upright(o);
    const mx = new THREE.AnimationMixer(o);
    assert.ok(tilt(o) < 5, `기본 자세 ${tilt(o).toFixed(0)}° 기울어짐`);
    for (const c of g.animations) {
      mx.stopAllAction(); mx.clipAction(c).reset().play();
      if (c.name !== 'die') for (const t of [0, .25, .5, .75, .99]) { mx.setTime(c.duration * t); const a = tilt(o); assert.ok(a < (c.name === 'idle' ? 5 : 15), `${c.name} ${Math.round(t * 100)}% 에서 ${a.toFixed(0)}° 기울어짐`); }
      if (c.name === 'die') { mx.setTime(c.duration * .99); assert.ok(tilt(o) > 60, 'die 끝에 쓰러지지 않음'); }
    }
  });
}
