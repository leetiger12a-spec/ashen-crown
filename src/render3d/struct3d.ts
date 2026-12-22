// 실시간 3D 마을 구조물(배경 4): 물 건너는 길의 나무 다리, 들판 길가 울타리, 마을 성벽 동서남북 성문. 모양은 고유(오마쥬 원칙).
// 다리·성문은 조각을 한 덩어리로 합쳐 재질별 1번씩 그림, 울타리는 인스턴스(기둥·가로대 2종). 그림 파일 없음.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash } from '../world/map';
import { bridges, gates, fenceEdges } from './envmap';
import { masonry, seeThru } from './see3d';

const DECK = .04;   // 다리 판 윗면 높이(유닛 발이 땅 높이 0 근처라 낮게, 가운데만 살짝 솟음)

export class Struct3D {
  constructor(sc: THREE.Scene) {
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5636, roughness: .95 }), dark = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 1 });
    const stone = new THREE.MeshStandardMaterial({ color: 0x9a9184, roughness: .9 }), stoneD = new THREE.MeshStandardMaterial({ color: 0x6d665d, roughness: .95 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x3a3a3e, roughness: .5, metalness: .6 }), banner = new THREE.MeshStandardMaterial({ color: 0x7a1f22, roughness: .85, side: THREE.DoubleSide });
    for (const m of [stone, stoneD]) seeThru(masonry(m, .3)); seeThru(iron); seeThru(banner);
    const G: Record<string, THREE.BufferGeometry[]> = { wood: [], dark: [], stone: [], stoneD: [], iron: [], banner: [] };
    const box = (k: string, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rz = 0) =>
      G[k].push(new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(1, 1, 1))));

    // 다리: 판자(조금씩 어긋나고 색 섞임) + 양옆 난간(기둥·손잡이) + 물속 받침 기둥. 건너는 축 기준으로 만든 뒤 돌림
    for (const b of bridges()) {
      const L = (b.horiz ? b.x1 - b.x0 : b.y1 - b.y0) + 1, Wd = (b.horiz ? b.y1 - b.y0 : b.x1 - b.x0) + 1.1;
      const cx = (b.x0 + b.x1 + 1) / 2, cz = (b.y0 + b.y1 + 1) / 2, ry = b.horiz ? 0 : Math.PI / 2;
      const put = (k: string, w: number, h: number, d: number, u: number, y: number, v: number, rz = 0) => {   // u: 건너는 축, v: 폭 축
        const [x, z] = b.horiz ? [cx + u, cz + v] : [cx + v, cz + u]; box(k, w, h, d, x, y, z, ry, b.horiz ? rz : -rz);
      };
      const arch = (u: number) => DECK + .08 * Math.max(0, 1 - (2 * u / L) ** 2);
      for (let u = -L / 2 + .11; u < L / 2; u += .23) {
        const y = arch(u), s = Math.atan2(arch(u + .1) - arch(u - .1), .2);
        put(hash(Math.round(u * 9), b.x0, 41) < .25 ? 'dark' : 'wood', .21, .05, Wd + (hash(Math.round(u * 9), b.y0, 42) - .5) * .12, u, y - .025, 0, s);
      }
      for (const side of [-1, 1]) {
        const v = side * (Wd / 2 - .04);
        for (let u = -L / 2 + .2; u <= L / 2 - .19; u += (L - .4) / Math.max(1, Math.round(L / 1.3))) { put('dark', .09, .62, .09, u, arch(u) + .29, v); put('dark', .12, 1.1, .12, u, -.45, v * .85); }
        for (let u = -L / 2 + .2, n = Math.max(1, Math.round(L / 1.3)), du = (L - .4) / n, i = 0; i < n; i++, u += du) {
          const a = arch(u + du / 2) + .56, s = Math.atan2(arch(u + du) - arch(u), du);
          put('wood', du + .06, .06, .07, u + du / 2, a, v, s); put('wood', du, .04, .05, u + du / 2, a - .26, v, s);
        }
      }
    }
    // 성문: 성벽 틈 양쪽 돌탑(톱니 머리) + 아치 들보 + 활짝 열린 나무문 + 깃발. nx,ny 가 마을 밖 방향
    for (const g of gates()) {
      const px = -g.ny, py = g.nx, ry = Math.atan2(g.nx, g.ny);   // px,py: 틈을 따라가는 방향
      for (const s of [-1, 1]) {
        const tx = g.x + px * s * 2.05, tz = g.y + py * s * 2.05;
        box('stone', 1.15, 3.1, 1.15, tx, 1.55, tz, ry); box('stoneD', 1.3, .22, 1.3, tx, 3.15, tz, ry);
        for (const [a, b2] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box('stone', .3, .32, .3, tx + (a * px + b2 * g.nx) * .5, 3.42, tz + (a * py + b2 * g.ny) * .5, ry);
        box('banner', .03, 1.1, .5, tx + g.nx * .6, 2.1, tz + g.ny * .6, ry + Math.PI / 2);
        // 열린 문짝: 탑 안쪽에 붙어 마을 쪽으로 젖혀짐
        const hx = g.x + px * s * 1.45 - g.nx * .5, hz = g.y + py * s * 1.45 - g.ny * .5;
        box('wood', .1, 2.1, .95, hx - g.nx * .0, 1.05, hz, ry + s * .25); box('iron', .12, .08, 1.0, hx, 1.6, hz, ry + s * .25); box('iron', .12, .08, 1.0, hx, .5, hz, ry + s * .25);
      }
      box('stone', 5.2, .55, 1.0, g.x, 2.75, g.y, ry + Math.PI / 2 * 0 + (g.nx ? Math.PI / 2 : 0));
      box('stoneD', 2.9, .14, .9, g.x, 2.42, g.y, g.nx ? Math.PI / 2 : 0);
      box('iron', 2.6, .5, .08, g.x + g.nx * .44, 2.1, g.y + g.ny * .44, g.nx ? Math.PI / 2 : 0);   // 올라간 쇠살문 끝
    }
    for (const [k, list] of Object.entries(G)) if (list.length) {
      const m = new THREE.Mesh(mergeGeometries(list), { wood, dark, stone, stoneD, iron, banner }[k]!); m.castShadow = k !== 'banner'; m.receiveShadow = true; sc.add(m);
      for (const g of list) g.dispose();
    }
    // 울타리: 경계마다 기둥 1개 + 가로대 2개(인스턴스)
    const F = fenceEdges(); if (!F.length) return;
    const post = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .75, .09).translate(0, .37, 0), dark, F.length * 2);
    const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(1.02, .06, .05), wood, F.length * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s1 = new THREE.Vector3(1, 1, 1);
    F.forEach((f, i) => {
      const lean = (hash(i, 7, 61) - .5) * .12, ry = f.vert ? Math.PI / 2 : 0;
      const ox = f.vert ? 0 : .5, oz = f.vert ? .5 : 0;
      q.setFromEuler(new THREE.Euler(lean, 0, lean * .5)); post.setMatrixAt(i * 2, m4.compose(new THREE.Vector3(f.x - ox, 0, f.y - oz), q, s1));
      post.setMatrixAt(i * 2 + 1, m4.compose(new THREE.Vector3(f.x + ox, 0, f.y + oz), q, s1));
      for (const [j, h] of [[0, .55], [1, .28]]) { q.setFromAxisAngle(up, ry).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (hash(i, j, 62) - .5) * .1)); rail.setMatrixAt(i * 2 + j, m4.compose(new THREE.Vector3(f.x, h, f.y), q, s1)); }
    });
    post.castShadow = rail.castShadow = true; post.receiveShadow = rail.receiveShadow = true; sc.add(post, rail);
  }
}
