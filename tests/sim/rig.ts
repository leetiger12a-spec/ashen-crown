// 시험용: rig.glb 의 뼈대(이름·자리·돌림)만 읽어 세움. 그림 없이 동작을 옮겨 볼 때 씀
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { clipOf } from '../../src/render3d/mx3d.ts';
import { upright } from '../../src/render3d/upright.ts';
interface Nd { name?: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }
export function rigScene(path = 'public/lab/3d/rig.glb'): THREE.Object3D {
  const f = readFileSync(path), n = f.readUInt32LE(12), j = JSON.parse(f.subarray(20, 20 + n).toString('utf8')) as { nodes: Nd[]; scenes: { nodes: number[] }[] }, root = new THREE.Group();
  const mk = (i: number): THREE.Object3D => { const d = j.nodes[i], o = new THREE.Object3D(); o.name = THREE.PropertyBinding.sanitizeNodeName(d.name ?? ''); if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale); for (const c of d.children ?? []) o.add(mk(c)); return o; };
  for (const i of j.scenes[0].nodes) root.add(mk(i)); upright(root); return root;
}
export const mxClip = (n: string) => clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${n}.json`, 'utf8')));
