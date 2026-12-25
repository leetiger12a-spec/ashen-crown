// 192 마법사 치마 안감을 몸에 이어 붙임(모양은 robe3d.ts). 받은 직후 한 번. 같은 뼈·재질·그림을 쓰므로 옷 색(tint3d)·가림 실루엣도 함께 따라감.
import * as THREE from 'three';
import { robeLining } from './robe3d.ts';

export function lineRobe(root: THREE.Object3D): number {
  let n = 0; root.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.geometry.index && m.geometry.attributes.position.count > 5000) n += line(m); }); return n;
}
function line(m: THREE.SkinnedMesh): number {
  const g = m.geometry, A = g.attributes, p = A.position, sj = A.skinIndex, sw = A.skinWeight, n = p.count; if (g.userData.lined || !A.uv) return 0;
  const L = robeLining({ n, pos: (i, k) => p.getComponent(i, k), joint: (i, k) => sj.getComponent(i, k), weight: (i, k) => sw.getComponent(i, k), bones: m.skeleton.bones.map(b => b.name) }); if (!L) return 0;
  const add = L.P.length / 3, q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(L.P, 3)); q.setIndex(L.I); q.computeVertexNormals(); const N = q.attributes.normal;
  for (const [k, a] of Object.entries(A)) {   // 압축된 정수 값도 풀어서 실수로
    const s = a.itemSize, joint = k === 'skinIndex', out = joint ? new Uint16Array((n + add) * s) : new Float32Array((n + add) * s);
    for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) out[i * s + c] = a.getComponent(i, c);
    for (let i = 0; i < add; i++) for (let c = 0; c < s; c++) out[(n + i) * s + c] = k === 'position' ? L.P[i * 3 + c] : k === 'normal' ? N.getComponent(i, c) : joint ? L.J[i * 4 + c] : k === 'skinWeight' ? L.W[i * 4 + c] : a.getComponent(L.ref, c);
    g.setAttribute(k, new THREE.BufferAttribute(out, s));
  }
  const ix = g.index!, I = new Uint32Array(ix.count + L.I.length); for (let i = 0; i < ix.count; i++) I[i] = ix.getX(i); L.I.forEach((v, i) => { I[ix.count + i] = v + n; });
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingBox = null; g.boundingSphere = null; g.userData.lined = true; q.dispose(); return add;
}
