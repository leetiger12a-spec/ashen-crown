// 뼈대 동작 파일(FBX·GLB 여럿) → 뼈대만 든 GLB 하나(동작 이름 = 파일 이름). retarget.py 의 원본으로 씀.
// 사용: node --experimental-strip-types tools/art/k3d/fbx2glb.ts <출력.glb> <입력1.fbx> [입력2.fbx ...]
//   Mixamo 는 "Without Skin"·FBX Binary 로 받은 파일. 메시가 있어도 뼈와 동작만 남긴다. 뼈대는 첫 파일 것을 쓴다.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
const G = globalThis as Record<string, unknown>;
G.ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
G.FileReader ??= class { result: unknown = null; onloadend: (() => void) | null = null; readAsArrayBuffer(b: Blob) { b.arrayBuffer().then(r => { this.result = r; this.onloadend?.(); }); } readAsDataURL(b: Blob) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend?.(); }); } };

const [out, ...ins] = process.argv.slice(2);
const load = async (f: string): Promise<{ root: THREE.Object3D, clips: THREE.AnimationClip[] }> => {
  const b = readFileSync(f), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  if (extname(f).toLowerCase() === '.fbx') { const o = new FBXLoader().parse(ab, ''); return { root: o, clips: o.animations }; }
  const g = await new GLTFLoader().parseAsync(ab, ''); return { root: g.scene, clips: g.animations };
};
let root: THREE.Object3D | null = null; const clips: THREE.AnimationClip[] = [];
for (const f of ins) {
  let r; try { r = await load(f); } catch (e) { console.warn(f, '읽기 실패, 건너뜀:', (e as Error).message); continue; }  // 몇몇 Mixamo FBX 는 FBXLoader 가 못 읽는다
  root ??= r.root;
  const nm = basename(f, extname(f)).replace(/[^\p{L}\p{N}_ -]/gu, '').trim();
  r.clips.forEach((c, i) => { c.name = r.clips.length > 1 ? `${nm}_${c.name || i}` : nm; clips.push(c); });
  console.log(f, '동작', r.clips.map(c => `${c.name} ${c.duration.toFixed(2)}초`).join(', '));
}
// 메시·카메라·빛은 빼고 뼈(와 그 부모 마디)만
const keep = new Set<THREE.Object3D>(); root!.traverse(o => { if ((o as THREE.Bone).isBone) for (let p: THREE.Object3D | null = o; p; p = p.parent) keep.add(p); });
const drop: THREE.Object3D[] = []; root!.traverse(o => { if (!keep.has(o)) drop.push(o); }); drop.forEach(o => o.parent?.remove(o));
let nb = 0; root!.traverse(o => { if ((o as THREE.Bone).isBone) nb++; });
const glb = await new GLTFExporter().parseAsync(root!, { binary: true, animations: clips, onlyVisible: false }) as ArrayBuffer;
writeFileSync(out, Buffer.from(glb)); console.log(out, '뼈', nb, '동작', clips.length, glb.byteLength, 'B');
