// 몸통 움직임 점검(브라우저 없이): 동작 동안 엉덩이(뿌리) 돌기·이동과 가슴의 비틀림(엉덩이 대비)이 얼마나 되는지 잰다. "팔다리만 움직인다" 확인용
// 사용: node --experimental-strip-types tools/art/k3d/torsocheck.ts <동작 폴더> <역할,...>   (old:atk 은 GLB 안 예전 동작)
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
// @ts-ignore 시험 페이지용 JS
import { clipOf, SAN } from '../../../public/lab/3d/motion/lab.js';
(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const [dir, roles] = process.argv.slice(2);
const b = readFileSync('public/lab/3d/knight_lo.glb'), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
for (const m of j.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
const g = await new GLTFLoader().parseAsync(JSON.stringify(j), '');
g.scene.getObjectByName('rig')!.quaternion.identity();
const OLD = Object.fromEntries(g.animations.map(c => [c.name, c]));
const bones: string[] = []; g.scene.traverse(o => { if ((o as THREE.Bone).isBone) bones.push(o.name); });
console.log('뼈', bones.length, bones.join(' '));
const yawOf = (o: THREE.Object3D) => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())); return Math.atan2(f.x, f.z); };
const D = (r: number) => (r * 180 / Math.PI).toFixed(0);
for (const r of roles.split(',')) {
  const clip = r.startsWith('old:') ? OLD[r.slice(4)] : clipOf(JSON.parse(readFileSync(`${dir}/${r}.json`, 'utf8')));
  const o = SkeletonUtils.clone(g.scene), mx = new THREE.AnimationMixer(o); mx.clipAction(clip).play();
  const H = o.getObjectByName(SAN('hips'))!, C = o.getObjectByName(SAN('chest')) ?? o.getObjectByName(SAN('spine'))!, p = new THREE.Vector3();
  let hy = [1e9, -1e9], cy = [1e9, -1e9], px = [1e9, -1e9], pz = [1e9, -1e9], py = [1e9, -1e9];
  for (let f = 0; f <= 30; f++) {
    mx.setTime(Math.min(f / 30 * clip.duration, clip.duration - 1e-4)); o.updateMatrixWorld(true);
    const a = yawOf(H), c = yawOf(C) - a; H.getWorldPosition(p);
    hy = [Math.min(hy[0], a), Math.max(hy[1], a)]; cy = [Math.min(cy[0], c), Math.max(cy[1], c)];
    px = [Math.min(px[0], p.x), Math.max(px[1], p.x)]; pz = [Math.min(pz[0], p.z), Math.max(pz[1], p.z)]; py = [Math.min(py[0], p.y), Math.max(py[1], p.y)];
  }
  console.log(r.padEnd(13), `엉덩이 돌기 ${D(hy[1] - hy[0])}° · 가슴 비틀림 ${D(cy[1] - cy[0])}° · 엉덩이 이동 앞뒤 ${(pz[1] - pz[0]).toFixed(2)} 옆 ${(px[1] - px[0]).toFixed(2)} 높낮이 ${(py[1] - py[0]).toFixed(2)}m`);
}
