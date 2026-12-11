// 모델 손에 든 것 재기: 손뼈에 묶인 정점 수와 손에서 가장 먼 거리(키 비율). 사용: node --experimental-strip-types tools/art/k3d/handcheck.ts <모델.glb> ...
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
(globalThis as any).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
for (const f of process.argv.slice(2)) {
  const b = readFileSync(f), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(20 + l + 8);
  delete j.images; delete j.textures; delete j.samplers; for (const m of j.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  j.buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  const g = await new GLTFLoader().parseAsync(JSON.stringify(j), ''); let m: any; g.scene.traverse((o: any) => { if (o.isSkinnedMesh) m = o; });
  const P = m.geometry.attributes.position, sk = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, B = m.skeleton.bones.map((x: any) => x.name);
  const ys: number[] = []; const cnt: Record<string, number> = {}; const far: Record<string, number> = {};
  const bp = (n: string) => { const i = B.indexOf(n); return new THREE.Vector3().applyMatrix4(m.skeleton.boneInverses[i].clone().invert()); };
  const hp: Record<string, THREE.Vector3> = { 'handL': bp('handL'), 'handR': bp('handR') };
  for (let i = 0; i < P.count; i++) { let w = -1, bi = 0; for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > w) { w = sw.getComponent(i, k); bi = sk.getComponent(i, k); } const n = B[bi]; ys.push(P.getY(i)); cnt[n] = (cnt[n] || 0) + 1; if (hp[n]) far[n] = Math.max(far[n] || 0, new THREE.Vector3().fromBufferAttribute(P, i).distanceTo(hp[n])); }
  ys.sort((a, b) => a - b); const H = ys[Math.floor(ys.length * .99)] - ys[Math.floor(ys.length * .01)];
  console.log(f, 'bones', B.join(','), 'H', H.toFixed(2), 'handL n', cnt.handL, 'far/H', ((far.handL || 0) / H).toFixed(2), 'handR n', cnt.handR, 'far/H', ((far.handR || 0) / H).toFixed(2), 'clips', g.animations.map((a: any) => a.name + ':' + a.duration.toFixed(2)).join(' '));
}
