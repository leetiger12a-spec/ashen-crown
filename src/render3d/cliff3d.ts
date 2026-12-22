// 실시간 3D 땅 높낮이·절벽(배경 2): 숲·바위 덩어리(막힌 칸) 안쪽을 언덕·바위 절벽으로 솟게 하고, 지상 지도 가장자리 밖은 산등성이로 막음.
// 걸을 수 있는 칸에 닿은 꼭짓점은 높이 0 이라 유닛·클릭·효과는 그대로. 땅 그물 위에 얹는 따로 그물 1장(그리기 1번).
import * as THREE from 'three';
import { map, W, Tl, GH } from '../world/map';
import { cliffH } from './envmap';
import { crag, seeThru } from './see3d';

const PAD = 6;

export class Cliff3D {
  constructor(sc: THREE.Scene, q: 'lo' | 'mid', tex: Record<string, { value: unknown }>) {
    const X0 = -PAD, X1 = W + PAD, Y0 = -PAD, Y1 = GH, NX = X1 - X0 + 1;
    const pos = new Float32Array(NX * (Y1 - Y0 + 1) * 3), kind = new Float32Array(NX * (Y1 - Y0 + 1));
    for (let gy = Y0; gy <= Y1; gy++) for (let gx = X0; gx <= X1; gx++) {
      const i = (gy - Y0) * NX + gx - X0; pos.set([gx, cliffH(gx, gy) + .012, gy], i * 3);
      let rock = 0; for (const [x, y] of [[gx - 1, gy - 1], [gx, gy - 1], [gx - 1, gy], [gx, gy]]) if (x >= 0 && y >= 0 && x < W && y < GH && map[y * W + x] === Tl.RK) rock = 1;
      kind[i] = rock || (gy < 0 || gx < 0 || gx > W) && (gx > 50 || gy < 0) ? 1 : 0;
    }
    const idx: number[] = [];
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      const a = (y - Y0) * NX + x - X0, b = a + 1, c = a + NX, d = c + 1;
      const inMap = x >= 0 && y >= 0 && x < W;
      if (inMap && pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1] + pos[d * 3 + 1] < .1) continue;   // 평평한 칸은 땅 그물이 그림
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('kind', new THREE.BufferAttribute(kind, 1)); g.setIndex(idx); g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    seeThru(crag(mat, q, tex), 1.2);   // 무늬·골은 see3d.ts
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.userData.band = 0; sc.add(m);
  }
}
