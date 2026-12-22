// 실시간 3D 던전 조각(배경 5): 지하 바닥 판석(코드로 그린 그림, 칸마다 돌 모양 다르게), 벽 너머 빈 곳을 덮는 바위 천장 덩어리(벽 꼭대기 높이),
// 복도를 가로지르는 나무 들보, 지하 출구 포털 옆 돌계단. 그리기: 바닥 1 + 천장 1 + 들보 1 + 계단 1.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { map, W, H, Tl, GH, hash } from '../world/map';
import { stairs } from './envmap';
import { bandOf, ceilBand, rowMarks } from './bands';

const WALL_H = 2.2;   // scene3d 의 지하 벽 높이와 같게

/** 판석 그림 256x256(4x4 돌, 줄눈 어둡게, 돌마다 밝기·얼룩). 회색 → 칸 색과 곱해 씀 */
function flagstone(q: 'lo' | 'mid') {
  const N = q === 'mid' ? 512 : 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!;
  g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, N, N);
  const s = N / 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const off = j % 2 ? s / 2 : 0, v = 120 + Math.floor(hash(i, j, 81) * 60);
    for (const sh of [0, -N]) {
      const x = i * s + off + sh + 3, y = j * s + 3, w = s - 6, h = s - 6;
      g.fillStyle = `rgb(${v},${v},${v + 4})`; g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill();
      for (let k = 0; k < 14; k++) { const a = hash(i * 7 + k, j, 82) * .12; g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x + hash(i, j * 9 + k, 83) * w, y + hash(i * 5 + k, j, 84) * h, 4 + hash(k, i, 85) * s * .25, 3 + hash(j, k, 86) * s * .15, hash(i, k, 87) * 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y + h - 2); g.lineTo(x + 4, y + 4); g.lineTo(x + w - 2, y + 4); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Dungeon3D {
  constructor(sc: THREE.Scene, q: 'lo' | 'mid') {
    const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < W && y < H ? map[y * W + x] : Tl.VD);
    // 바닥: 지하 바닥 칸(DF)에 판석 덮개(땅보다 아주 조금 위). 2칸에 돌 4줄 = 칸 반복 .5
    const fp: number[] = [], fu: number[] = [], fc: number[] = [], fi: number[] = [];
    // 천장 덩어리: 벽(DW)에 닿은 빈 칸(VD)을 벽 꼭대기 높이 바위로 덮음(벽이 두꺼운 바위 속에 파인 굴처럼 보이게)
    const cp: number[] = [], cc: number[] = [], ci: number[] = [];
    const col = new THREE.Color(), fr = rowMarks(), cr = rowMarks();
    for (let y = GH; y < H; y++) for (let x = 0; x < W; x++) {
      if (!x) { fr.mark(y, fi.length); cr.mark(y, ci.length, ceilBand(y)); }
      const t = at(x, y);
      if (t === Tl.DF) {
        const b = fp.length / 3; fp.push(x, .012, y, x + 1, .012, y, x, .012, y + 1, x + 1, .012, y + 1);
        fu.push(x * .5, y * .5, (x + 1) * .5, y * .5, x * .5, (y + 1) * .5, (x + 1) * .5, (y + 1) * .5);
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {   // 벽 가까운 모서리는 어둡게(구석 그늘)
          let near = 0; for (const [ex, ey] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const u = at(x + dx + ex, y + dy + ey); if (u === Tl.DW || u === Tl.VD) near++; }
          col.setRGB(1, 1, 1).multiplyScalar((1 - near * .14) * (.85 + hash(x + dx, y + dy, 88) * .2)); fc.push(col.r, col.g, col.b);
        }
        fi.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      } else if (t === Tl.VD) {
        let near = false; for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (at(x + dx, y + dy) === Tl.DW) { near = true; break; }
        if (!near) continue;
        const b = cp.length / 3, hh = (gx: number, gy: number) => WALL_H + .02 + hash(gx, gy, 89) * .12;
        cp.push(x, hh(x, y), y, x + 1, hh(x + 1, y), y, x, hh(x, y + 1), y + 1, x + 1, hh(x + 1, y + 1), y + 1);
        for (let k = 0; k < 4; k++) { const v = .55 + hash(x * 4 + k, y, 90) * .25; cc.push(v * .26, v * .24, v * .29); }
        ci.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    const geo = (p: number[], i: number[], c: number[], uv?: number[]) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); g.computeVertexNormals(); return g;
    };
    if (fi.length) {
      const m = new THREE.Mesh(geo(fp, fi, fc, fu), new THREE.MeshStandardMaterial({ map: flagstone(q), vertexColors: true, color: 0x8a8494, roughness: .85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      m.receiveShadow = true; m.frustumCulled = false; m.userData.rows = fr.done(fi.length); sc.add(m);
    }
    if (ci.length) { const m = new THREE.Mesh(geo(cp, ci, cc), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.receiveShadow = true; m.frustumCulled = false; m.userData.rows = cr.done(ci.length); sc.add(m); }
    // 들보: 폭 2칸 복도(벽-바닥-바닥-벽)를 가로지르는 나무 들보, 4~6칸마다
    const beams: THREE.BufferGeometry[] = [];
    for (let y = GH + 1; y < H - 1; y++) for (let x = 1; x < W - 3; x++) {
      if (hash(x, y, 91) > .16) continue;
      if (at(x, y) === Tl.DW && at(x + 1, y) === Tl.DF && at(x + 2, y) === Tl.DF && at(x + 3, y) === Tl.DW && at(x + 1, y - 1) === Tl.DF && at(x + 1, y + 1) === Tl.DF)
        beams.push(new THREE.BoxGeometry(3.1, .22, .26).translate(x + 2, WALL_H - .12, y + .5), new THREE.BoxGeometry(.2, WALL_H, .2).translate(x + 1.12, WALL_H / 2, y + .5), new THREE.BoxGeometry(.2, WALL_H, .2).translate(x + 2.88, WALL_H / 2, y + .5));
      if (at(x, y) === Tl.DW && at(x, y + 1) === Tl.DF && at(x, y + 2) === Tl.DF && at(x, y + 3) === Tl.DW && at(x - 1, y + 1) === Tl.DF && at(x + 1, y + 1) === Tl.DF)
        beams.push(new THREE.BoxGeometry(.26, .22, 3.1).translate(x + .5, WALL_H - .12, y + 2), new THREE.BoxGeometry(.2, WALL_H, .2).translate(x + .5, WALL_H / 2, y + 1.12), new THREE.BoxGeometry(.2, WALL_H, .2).translate(x + .5, WALL_H / 2, y + 2.88));
    }
    const split = (L: THREE.BufferGeometry[], mt: THREE.Material) => {   // 띠마다 한 덩어리
      const by = new Map<number, THREE.BufferGeometry[]>(); for (const g of L) { g.computeBoundingBox(); const k = bandOf((g.boundingBox!.min.z + g.boundingBox!.max.z) / 2), l = by.get(k); if (l) l.push(g); else by.set(k, [g]); }
      for (const [b, l] of by) { const m = new THREE.Mesh(mergeGeometries(l), mt); m.castShadow = true; m.receiveShadow = true; m.userData.band = b; sc.add(m); } L.forEach(g => g.dispose());
    };
    split(beams, new THREE.MeshStandardMaterial({ color: 0x3e2a1c, roughness: 1 }));
    // 계단: 출구 포털 옆 벽 쪽으로 올라가는 돌계단 7단(벽 꼭대기까지) + 옆 난간 돌
    const st: THREE.BufferGeometry[] = [];
    for (const s of stairs()) {
      const ry = Math.atan2(s.dx, s.dy), M = new THREE.Matrix4().compose(new THREE.Vector3(s.x, 0, s.y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));
      for (let k = 0; k < 7; k++) { const h = (k + 1) * WALL_H / 7; st.push(new THREE.BoxGeometry(1.5, h, 1 / 7 + .01).translate(0, h / 2, -.5 + (k + .5) / 7).applyMatrix4(M)); }
      for (const side of [-1, 1]) st.push(new THREE.BoxGeometry(.18, WALL_H + .1, 1).translate(side * .84, (WALL_H + .1) / 2, 0).applyMatrix4(M));
    }
    split(st, new THREE.MeshStandardMaterial({ color: 0x77707c, roughness: .9 }));
  }
}
