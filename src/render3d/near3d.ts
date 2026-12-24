// 가까운 것만 그리기(3D v113): 자리 수천 곳의 정밀한 모양을 플레이어 둘레 far(m) 안의 것만 앞으로 모아 그림.
import * as THREE from 'three';
import { bandOf } from './bands.ts';
import { VIEW } from './view3d.ts';

const STEP = 1.5, TIGHT = STEP + 1.2;   // 다시 고르기 전까지 움직이는 거리 + 카메라가 늦게 따라오는 거리
export interface NearSet { kind: string; im: THREE.InstancedMesh; at: THREE.Matrix4[]; col: Float32Array | null; /** 자리마다의 크기(m): 키 큰 것이 화면 끝에서 사라지지 않게 */ r: Float32Array }
export class Near3D {
  sets: NearSet[] = []; far: number; private x = 1e9; private y = 1e9; private ver = -1;
  constructor(far: number) { this.far = far; }
  setFar(m: number) { this.far = m; this.x = 1e9; }
  /** 이미 자리(와 색)를 채운 묶음을 등록 */
  add(kind: string, im: THREE.InstancedMesh, n: number) {
    const at = Array.from({ length: n }, (_, i) => { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); return m; });
    const g = im.geometry; g.boundingSphere ?? g.computeBoundingSphere(); const b = g.boundingSphere!, R = b.center.length() + b.radius, r = Float32Array.from(at, m => Math.max(1.5, R * m.getMaxScaleOnAxis()));
    this.sets.push({ kind, im, at, col: im.instanceColor ? (im.instanceColor.array as Float32Array).slice() : null, r });
    let c = 0; im.onBeforeRender = () => { c = im.count; im.count = Math.min(c, (im.userData.main as number | undefined) ?? c); }; im.onAfterRender = () => { im.count = c; };
  }
  /** 1.5 m 넘게 움직였을 때만 다시 고름 */
  update(px: number, py: number) {
    if (Math.hypot(px - this.x, py - this.y) <= STEP && this.ver === VIEW.ver) return; this.ver = VIEW.ver; this.x = px; this.y = py; const b = bandOf(py);
    for (const { im, at, col, r } of this.sets) {
      if (im.userData.band !== b) continue; let n = 0; const C = im.instanceColor;
      const put = (m: THREE.Matrix4, i: number) => { im.setMatrixAt(n, m); if (C && col) (C.array as Float32Array).set(col.subarray(i * 3, i * 3 + 3), n * 3); n++; };
      // 화면에 들어오는 것을 앞에, 그림자만 드리우는 둘레 것을 뒤에(화면에는 앞쪽 main 개만 그림)
      const rim: number[] = []; at.forEach((m, i) => { const x = m.elements[12] - px, y = m.elements[14] - py; if (Math.hypot(x, y) > this.far || !VIEW.sees(x, y)) return; if (VIEW.sees(x, y, r[i], TIGHT)) put(m, i); else rim.push(i); }); im.userData.main = n; for (const i of rim) put(at[i], i);
      im.count = n; im.instanceMatrix.needsUpdate = true; if (C) C.needsUpdate = true; if (n) im.computeBoundingSphere();
    }
  }
}
