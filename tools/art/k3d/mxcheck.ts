// 주인공 새 동작 점검(게임 쪽 src/render3d/mx3d.ts): 기사 GLB(lo·mid)에 칼 모양마다 칼 길이(키 비율)와 닿는 순간 칼끝 방향을 잰다.
// 실행: node tools/art/k3d/mxcheck.ts
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { weaponGeo, bladeRatio, clipOf, MX_SET, setOf, tipIndex, type BladeKind } from '../../../src/render3d/mx3d.ts';
import { upright } from '../../../src/render3d/upright.ts';

(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
async function load(f: string) {
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired; j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  for (const m of j.materials ?? []) { delete m.pbrMetallicRoughness?.baseColorTexture; delete m.pbrMetallicRoughness?.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); upright(g.scene); return g.scene;
}
const body = (o: THREE.Object3D) => { let s: THREE.SkinnedMesh | null = null; o.traverse(n => { const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh && (!s || m.geometry.attributes.position.count > s.geometry.attributes.position.count)) s = m; }); return s as unknown as THREE.SkinnedMesh; };
for (const q of ['lo', 'mid']) {
  const base = await load(`public/lab/3d/knight_${q}.glb`), m0 = body(base);
  const out: string[] = [`${q}: 원래 칼 ${(bladeRatio(m0) * 100).toFixed(0)}%`];
  for (const k of ['dagger', 'sword', 'great'] as BladeKind[]) {
    const o = SkeletonUtils.clone(base), m = body(o); m.geometry = weaponGeo(m, k);
    const n = MX_SET[setOf(k)].atk, c = clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${n}.json`, 'utf8')));
    const mx = new THREE.AnimationMixer(o), a = mx.clipAction(c).play(); a.time = (c.userData.contact as number) * c.duration; mx.update(0); o.updateMatrixWorld(true);
    const v = m.getVertexPosition(tipIndex(m), new THREE.Vector3()); m.localToWorld(v); o.worldToLocal(v);
    out.push(`${k} 칼 ${(bladeRatio(m) * 100).toFixed(0)}% · 닿을 때 칼끝 ${(Math.atan2(v.x, v.z) * 180 / Math.PI).toFixed(0)}° ${Math.hypot(v.x, v.z).toFixed(2)}m 높이 ${v.y.toFixed(2)}m`);
  }
  console.log(out.join(' | '));
}
