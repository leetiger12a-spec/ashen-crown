// 실시간 3D 던전 조각(배경 5): 지하 바닥 판석(코드로 그린 그림, 칸마다 돌 모양 다르게), 벽 너머 빈 곳을 덮는 바위 천장 덩어리(벽 꼭대기 높이),
// 복도를 가로지르는 나무 들보, 지하 출구 포털 옆 돌계단. 그리기: 바닥 1 + 천장 1 + 들보 1 + 계단 1.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { map, W, H, Tl, GH, hash, zoneAt, G24, G27, G28 } from '../world/map';
import { STYLE } from '../render/style';
import { hueOf } from './zonelook';
import { HALL } from './halls';
import { isHallFloor } from './hall3d';
import { hole } from '../world/depths';
import { stairs } from './envmap';
import { bandOf, ceilBand, rowMarks } from './bands';
import { cave, masonry, seeThru, timbered } from './see3d';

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
    // 벽에서 멀수록 어둠에 잠김(예전엔 2칸 밖이 뚝 끊겨 검은 구멍이 보였음)
    const REACH = 4, fall = (gx: number, gy: number) => { for (let r = 1; r <= REACH; r++) for (let y = gy - r; y < gy + r; y++) for (let x = gx - r; x < gx + r; x++) if (at(x, y) === Tl.DW) return 1 - (r - 1) / REACH * .97; return .03; };
    const col = new THREE.Color(), fr = rowMarks(), cr = rowMarks();
    for (let y = GH; y < H; y++) for (let x = 0; x < W; x++) {
      if (!x) { fr.mark(y, fi.length); cr.mark(y, ci.length, ceilBand(y)); }
      const t = at(x, y);
      if (t === Tl.DF && !isHallFloor(x, y) && !hole[y * W + x]) {
        const hz = hueOf(zoneAt(x, y), .3), b = fp.length / 3; fp.push(x, .012, y, x + 1, .012, y, x, .012, y + 1, x + 1, .012, y + 1);
        fu.push(x * .5, y * .5, (x + 1) * .5, y * .5, x * .5, (y + 1) * .5, (x + 1) * .5, (y + 1) * .5);
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {   // 벽 가까운 모서리는 어둡게(구석 그늘)
          let near = 0; for (const [ex, ey] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const u = at(x + dx + ex, y + dy + ey); if (u === Tl.DW || u === Tl.VD) near++; }
          col.setRGB(1, 1, 1).multiplyScalar((1 - near * .14) * (.85 + hash(x + dx, y + dy, 88) * .2)); col.multiply(hz); fc.push(col.r, col.g, col.b);
        }
        fi.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      } else if (t === Tl.VD && y < G28 || t === Tl.DW && y >= G24 && y < G27 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => at(x + dx, y + dy) !== Tl.DF)) {   // 지하던전: 바닥에 안 닿는 모서리 벽 칸은 벽돌이 없어 까맣게 뚫려 보이므로 바위로 덮음
        let near = false; for (let dy = -REACH; dy <= REACH && !near; dy++) for (let dx = -REACH; dx <= REACH; dx++) if (at(x + dx, y + dy) === Tl.DW) { near = true; break; }
        if (!near) continue;
        const b = cp.length / 3, hh = (gx: number, gy: number) => WALL_H + .02 + hash(gx, gy, 89) * .12;
        cp.push(x, hh(x, y), y, x + 1, hh(x + 1, y), y, x, hh(x, y + 1), y + 1, x + 1, hh(x + 1, y + 1), y + 1);
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const v = .85 * fall(x + dx, y + dy); const o = !STYLE.dark[zoneAt(x, y)] && y >= 200; cc.push(v * (o ? .27 : .30), v * (o ? .255 : .27), v * (o ? .225 : .29)); }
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
    if (ci.length) { const m = new THREE.Mesh(geo(cp, ci, cc), seeThru(cave(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })))); m.receiveShadow = true; m.frustumCulled = false; m.userData.rows = cr.done(ci.length); sc.add(m); }
    // 들보: 폭 2칸 복도(벽-바닥-바닥-벽)를 가로지르는 나무 들보, 4~6칸마다
    const beams: THREE.BufferGeometry[] = [], iron: THREE.BufferGeometry[] = [];
    /** 통나무 각재: uv 를 (가로, 길이 방향)으로 바꿔 결이 길이를 따라가게 */
    const log = (w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, u = g.attributes.uv, a = h >= w && h >= d ? 1 : w >= d ? 0 : 2; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; u.setXY(i, v[(a + 1) % 3] + v[(a + 2) % 3] * 1.7, v[a]); } return g; };
    /** 받침 틀 하나: 기둥 둘 + 들보 + 버팀목 + 쇠띠. vert = 들보가 남북으로 놓임 */
    const frame = (cx: number, cy: number, vert: boolean) => { const M = new THREE.Matrix4().makeRotationY(vert ? Math.PI / 2 : 0).setPosition(cx, 0, cy), put = (L: THREE.BufferGeometry[], g: THREE.BufferGeometry) => L.push(g.applyMatrix4(M)), k = hash(cx * 2 | 0, cy | 0, 92) * .03;
      put(beams, log(3.1, .24, .28).rotateZ(k - .015).translate(0, WALL_H - .12, 0));
      for (const s of [-1, 1]) { put(beams, log(.22, WALL_H - .2, .22).translate(s * .88, WALL_H / 2 - .1, 0)); put(beams, log(.13, .62, .14).rotateZ(s * .785).translate(s * .64, WALL_H - .42, 0)); put(beams, log(.3, .12, .34).translate(s * .88, .06, 0));
        put(iron, new THREE.BoxGeometry(.05, .27, .31).translate(s * .5, WALL_H - .12, 0)); put(iron, new THREE.BoxGeometry(.25, .05, .25).translate(s * .88, .75, 0)); put(iron, new THREE.BoxGeometry(.25, .05, .25).translate(s * .88, 1.5, 0)); } };
    for (let y = GH + 1; y < H - 1; y++) for (let x = 1; x < W - 3; x++) {
      if (hash(x, y, 91) > .16 || HALL[zoneAt(x, y)]) continue;   // 넓은 홀에는 갱도 받침이 어울리지 않음
      if (at(x, y) === Tl.DW && at(x + 1, y) === Tl.DF && at(x + 2, y) === Tl.DF && at(x + 3, y) === Tl.DW && at(x + 1, y - 1) === Tl.DF && at(x + 1, y + 1) === Tl.DF)
        frame(x + 2, y + .5, false);
      if (at(x, y) === Tl.DW && at(x, y + 1) === Tl.DF && at(x, y + 2) === Tl.DF && at(x, y + 3) === Tl.DW && at(x - 1, y + 1) === Tl.DF && at(x + 1, y + 1) === Tl.DF)
        frame(x + .5, y + 2, true);
    }
    const split = (L: THREE.BufferGeometry[], mt: THREE.Material) => {   // 띠마다 한 덩어리
      const by = new Map<number, THREE.BufferGeometry[]>(); for (const g of L) { g.computeBoundingBox(); const k = bandOf((g.boundingBox!.min.z + g.boundingBox!.max.z) / 2), l = by.get(k); if (l) l.push(g); else by.set(k, [g]); }
      for (const [b, l] of by) { const m = new THREE.Mesh(mergeGeometries(l), mt); m.castShadow = true; m.receiveShadow = true; m.userData.band = b; sc.add(m); } L.forEach(g => g.dispose());
    };
    split(beams, seeThru(timbered(new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: .95 })))); split(iron, seeThru(new THREE.MeshStandardMaterial({ color: 0x2c2a2a, roughness: .55, metalness: .5 })));
    // 계단: 출구 포털 옆 벽 쪽으로 올라가는 돌계단 7단(벽 꼭대기까지) + 옆 난간 돌
    const st: THREE.BufferGeometry[] = [], lit = (g: THREE.BufferGeometry, v: number) => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3));   // 디딤면은 밝게, 세운 면은 어둡게 → 단이 또렷
    for (const s of stairs()) {
      const ry = Math.atan2(s.dx, s.dy), M = new THREE.Matrix4().compose(new THREE.Vector3(s.x, 0, s.y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));
      for (let k = 0; k < 7; k++) { const h = (k + 1) * WALL_H / 7; st.push(lit(new THREE.BoxGeometry(1.5, h - .05, 1 / 7 + .01).translate(0, (h - .05) / 2, -.5 + (k + .5) / 7).applyMatrix4(M), .38), lit(new THREE.BoxGeometry(1.54, .055, 1 / 7 + .05).translate(0, h - .027, -.52 + (k + .5) / 7).applyMatrix4(M), 1.5)); }   // 디딤돌이 앞으로 조금 나옴
      // 난간: 계단을 따라 층층이 낮아지는 돌 + 갓돌, 앞 끝에 기둥(예전엔 벽 높이 통짜 판이 계단을 가렸음)
      for (const side of [-1, 1]) { for (let k = 0; k < 4; k++) { const h = (k * 2 + 2) * WALL_H / 8 + .22; st.push(lit(new THREE.BoxGeometry(.2, h, .26).translate(side * .86, h / 2, -.375 + k * .25).applyMatrix4(M), .8), lit(new THREE.BoxGeometry(.28, .07, .29).translate(side * .86, h + .035, -.375 + k * .25).applyMatrix4(M), 1.2)); }
        st.push(lit(new THREE.BoxGeometry(.3, .8, .3).translate(side * .86, .4, -.62).applyMatrix4(M), .85), lit(new THREE.BoxGeometry(.38, .09, .38).translate(side * .86, .84, -.62).applyMatrix4(M), 1.2), lit(new THREE.SphereGeometry(.13, 10, 8).translate(side * .86, 1, -.62).applyMatrix4(M), 1.1)); }
    }
    split(st, seeThru(masonry(new THREE.MeshStandardMaterial({ color: 0x8a8288, roughness: .9, vertexColors: true }), .2)));
  }
}
