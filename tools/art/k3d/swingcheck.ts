// 칼질 궤적 점검(브라우저 없이): 칸마다 칼끝 빠르기·높이·몸 기준 방향을 찍어 닿는 순간(contact)을 손으로 정할 근거를 만든다
// 사용: node --experimental-strip-types tools/art/k3d/swingcheck.ts <동작 폴더> <역할@무기,...>
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
// @ts-ignore 시험 페이지용 JS
import { clipOf, weaponize, tipWorld, SAN } from '../../../public/lab/3d/motion/lab.js';
(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const [dir, roles] = process.argv.slice(2);
const b = readFileSync('public/lab/3d/knight_lo.glb'), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
for (const m of j.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
const g = await new GLTFLoader().parseAsync(JSON.stringify(j), '');
g.scene.getObjectByName('rig')!.quaternion.identity();
for (const rr of roles.split(',')) {
  const [r, w = 'sword'] = rr.split('@'), meta = JSON.parse(readFileSync(`${dir}/${r}.json`, 'utf8')), clip = clipOf(meta);
  const o = weaponize(SkeletonUtils.clone(g.scene), w), mx = new THREE.AnimationMixer(o); mx.clipAction(clip).play();
  const n = Math.round(clip.duration * 30), P: THREE.Vector3[] = [], H: THREE.Vector3[] = [], hips = o.getObjectByName(SAN('hips'))!;
  for (let f = 0; f <= n; f++) { mx.setTime(Math.min(f / 30, clip.duration - 1e-4)); P.push(tipWorld(o).clone()); H.push(hips.getWorldPosition(new THREE.Vector3())); }
  console.log(`\n${r}@${w} ${clip.duration.toFixed(2)}초 ${n + 1}칸 (자동 raise ${meta.raise ?? '-'} contact ${meta.contact ?? '-'})`);
  let best = 0, bf = 0;
  for (let f = 1; f < n; f++) {
    const sp = P[f + 1].distanceTo(P[f - 1]) * 15, rel = P[f].clone().sub(H[f]), face = Math.atan2(rel.x, rel.z) * 180 / Math.PI;
    if (sp > best) { best = sp; bf = f; }
    console.log(`${String(f).padStart(3)} ${(f / n).toFixed(2)} 빠르기 ${sp.toFixed(1).padStart(4)}m/s 높이 ${P[f].y.toFixed(2)} 방향 ${face.toFixed(0).padStart(4)}° ${'#'.repeat(Math.round(sp))}`);
  }
  console.log(`가장 빠른 칸 ${bf} (${(bf / n).toFixed(2)}) ${best.toFixed(1)}m/s`);
}
