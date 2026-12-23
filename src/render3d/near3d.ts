// 가까운 것만 그리기(3D v113): 자리 수천 곳의 정밀한 모양을 플레이어 둘레 far(m) 안의 것만 앞으로 모아 그림.
import * as THREE from 'three';
import { bandOf } from './bands.ts';
import { VIEW } from './view3d.ts';

export interface NearSet { kind: string; im: THREE.InstancedMesh; at: THREE.Matrix4[]; col: Float32Array | null }
export class Near3D {
  sets: NearSet[] = []; far: number; private x = 1e9; private y = 1e9; private ver = -1;
  constructor(far: number) { this.far = far; }
  setFar(m: number) { this.far = m; this.x = 1e9; }
  /** 이미 자리(와 색)를 채운 묶음을 등록 */
  add(kind: string, im: THREE.InstancedMesh, n: number) {
    const at = Array.from({ length: n }, (_, i) => { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); return m; });
    this.sets.push({ kind, im, at, col: im.instanceColor ? (im.instanceColor.array as Float32Array).slice() : null });
  }
  /** 3 m 넘게 움직였을 때만 다시 고름 */
  update(px: number, py: number) {
    if (Math.hypot(px - this.x, py - this.y) <= 3 && this.ver === VIEW.ver) return; this.ver = VIEW.ver; this.x = px; this.y = py; const b = bandOf(py);
    for (const { im, at, col } of this.sets) {
      if (im.userData.band !== b) continue; let n = 0; const C = im.instanceColor;
      at.forEach((m, i) => { if (Math.hypot(m.elements[12] - px, m.elements[14] - py) > this.far || !VIEW.sees(m.elements[12] - px, m.elements[14] - py)) return; im.setMatrixAt(n, m); if (C && col) (C.array as Float32Array).set(col.subarray(i * 3, i * 3 + 3), n * 3); n++; });
      im.count = n; im.instanceMatrix.needsUpdate = true; if (C) C.needsUpdate = true; if (n) im.computeBoundingSphere();
    }
  }
}
