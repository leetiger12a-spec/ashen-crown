// 칼 정점 점검(브라우저 없이): 오른손에 묶인 정점의 뼈 가중치와, 동작마다 칼끝이 손에서 얼마나 멀어지는지(칼이 늘어나는지) 잰다.
// 사용: node --experimental-strip-types tools/art/k3d/bladecheck.ts <동작 폴더> <역할,...>   (old:idle 은 GLB 안 예전 동작)
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
// @ts-ignore 시험 페이지용 JS
import { clipOf } from '../../../public/lab/3d/motion/lab.js';
(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const [dir, roles] = process.argv.slice(2);
const b = readFileSync('public/lab/3d/knight_lo.glb'), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
for (const m of j.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
const g = await new GLTFLoader().parseAsync(JSON.stringify(j), '');
g.scene.getObjectByName('rig')!.quaternion.identity();
const OLD = Object.fromEntries(g.animations.map(c => [c.name, c]));
let sm0: THREE.SkinnedMesh | null = null; g.scene.traverse(m => { if ((m as THREE.SkinnedMesh).isSkinnedMesh) sm0 = m as THREE.SkinnedMesh; });
const m0 = sm0!, sk = m0.geometry.attributes.skinIndex, sw = m0.geometry.attributes.skinWeight, names = m0.skeleton.bones.map(x => x.name), hand = names.indexOf('handR');
const blade: number[] = []; const mix: Record<string, number> = {};
for (let i = 0; i < sk.count; i++) { let wh = 0; for (let c = 0; c < 4; c++) if (sk.getComponent(i, c) === hand) wh += sw.getComponent(i, c); if (wh > 0.01) { blade.push(i); const key = wh > .99 ? 'hand 100%' : 'hand ' + Math.round(wh * 10) * 10 + '%'; mix[key] = (mix[key] || 0) + 1; } }
console.log('오른손 묶인 정점', blade.length, mix);
{ g.scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(m0), hp0 = new THREE.Vector3(); m0.skeleton.bones[hand].getWorldPosition(hp0); const vv = new THREE.Vector3(), ds: number[] = [];
  for (const i of blade) { m0.getVertexPosition(i, vv); m0.localToWorld(vv); ds.push(+vv.distanceTo(hp0).toFixed(2)); }
  ds.sort((a, b) => a - b); const q = (x: number) => ds[Math.floor(x * (ds.length - 1))];
  console.log('키', (box.max.y - box.min.y).toFixed(2), 'm · 손에서 칼 정점 거리 중앙', q(.5), '90%', q(.9), '99%', q(.99), '최대', q(1), '· 1.2m 넘는 정점', ds.filter(d => d > 1.2).length); }
const v = new THREE.Vector3(), hp = new THREE.Vector3();
for (const r of roles.split(',')) {
  const clip = r.startsWith('old:') ? OLD[r.slice(4)] : clipOf(JSON.parse(readFileSync(`${dir}/${r}.json`, 'utf8')));
  let worst = 0, worstPure = 0;
  for (let f = 0; f <= 10; f++) {
    const o = SkeletonUtils.clone(g.scene), mx = new THREE.AnimationMixer(o), a = mx.clipAction(clip).play(); a.time = Math.min(f / 10 * clip.duration, clip.duration - 1e-4); mx.update(0); o.updateMatrixWorld(true);
    let sm: THREE.SkinnedMesh | null = null; o.traverse(x => { if ((x as THREE.SkinnedMesh).isSkinnedMesh) sm = x as THREE.SkinnedMesh; });
    const m = sm!; m.skeleton.bones[hand].getWorldPosition(hp);
    for (const i of blade) { m.getVertexPosition(i, v); m.localToWorld(v); const d = v.distanceTo(hp); let wh = 0; for (let c = 0; c < 4; c++) if (sk.getComponent(i, c) === hand) wh += sw.getComponent(i, c); if (wh > .99) worstPure = Math.max(worstPure, d); else worst = Math.max(worst, d); }
  }
  console.log(r.padEnd(14), '손100% 정점 최대 거리', worstPure.toFixed(2), 'm · 섞인 정점 최대 거리', worst.toFixed(2), 'm');
}
