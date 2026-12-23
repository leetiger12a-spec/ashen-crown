// 실시간 3D 마을 구조물(배경 4): 물 건너는 길의 나무 다리, 들판 길가 울타리, 마을 성벽 동서남북 성문. 모양은 고유(오마쥬 원칙).
// 조각을 한 덩어리로 합쳐 재질별 1번씩 그림. 그림 파일 없음.
import * as THREE from 'three';
import { Wood, bridgeGeo, fenceInto } from './house3d';
import { bridges, gates, fenceEdges } from './envmap';
import { seeThru, timbered } from './see3d';
import { ashlar } from './wall3d';
import { decoSkin } from './deco3d';
import { GATE, bannerGeo, gateIron, gateStone, gateWood } from './gate3d';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class Struct3D {
  constructor(sc: THREE.Scene) {
    const wood = timbered(new THREE.MeshStandardMaterial({ color: 0x7a5636, vertexColors: true, roughness: .95 })), iron = new THREE.MeshStandardMaterial({ color: 0x4c4d52, vertexColors: true, roughness: .5, metalness: .35 });
    const put = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, 0, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; o.userData.band = 0; sc.add(o); };
    // 다리(house3d bridgeGeo): 들보·널·난간·쇠못. 건너는 축을 x 로 만든 뒤 돌림
    bridges().forEach((b, i) => { const L = (b.horiz ? b.x1 - b.x0 : b.y1 - b.y0) + 1, Wd = (b.horiz ? b.y1 - b.y0 : b.x1 - b.x0) + 1.1, g = bridgeGeo(L, Wd, i + 1); for (const [q, m] of [[g.wood, wood], [g.iron, iron]] as const) put(q, m, (b.x0 + b.x1 + 1) / 2, (b.y0 + b.y1 + 1) / 2, b.horiz ? 0 : Math.PI / 2); });
    // 성문 네 곳(gate3d.ts). nx,ny 가 마을 밖 방향
    { const parts: [THREE.BufferGeometry, THREE.Material, boolean][] = [
        [gateStone(), seeThru(ashlar(new THREE.MeshStandardMaterial({ color: 0x9a9388, vertexColors: true, roughness: 1 }), .35), .55, true), true],
        [gateWood(), seeThru(timbered(new THREE.MeshStandardMaterial({ color: 0x7a5232, vertexColors: true, roughness: .9 })), .55, true), true],
        [gateIron(), seeThru(new THREE.MeshStandardMaterial({ color: 0x4c4d52, vertexColors: true, roughness: .5, metalness: .35 }), .55, true), true]];
      const L = gates(), bn = new THREE.InstancedMesh(bannerGeo(), seeThru(decoSkin(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .9 }))), L.length * 2), m4 = new THREE.Matrix4();
      L.forEach((g, i) => { const ry = Math.atan2(g.nx, g.ny); for (const [geo, mat, cast] of parts) { const o = new THREE.Mesh(geo, mat); o.position.set(g.x, 0, g.y); o.rotation.y = ry; o.castShadow = cast; o.receiveShadow = true; o.userData.band = 0; sc.add(o); }
        [-1, 1].forEach((s, k) => bn.setMatrixAt(i * 2 + k, m4.makeRotationY(ry).setPosition(V(s * GATE.tx, 2.85, GATE.tw + .16).applyAxisAngle(V(0, 1, 0), ry).add(V(g.x, 0, g.y))))); });
      bn.receiveShadow = bn.castShadow = true; bn.userData.band = 0; sc.add(bn); }
    // 울타리(house3d fenceInto): 칸마다 기둥 둘·가로대 셋, 몇 곳은 부서짐
    const F = fenceEdges(); if (!F.length) return; const w = new Wood(); F.forEach((f, i) => fenceInto(w, V(f.x, 0, f.y), f.vert, i + 1)); put(w.wood(), wood);
  }
}
