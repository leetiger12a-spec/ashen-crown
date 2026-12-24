// 지하던전 몬스터 겉모습(3D v141): 층마다 다른 살·뼈·천 색과 몸에 찬 것(족쇄·열쇠 꾸러미·왕관). 키는 state.Mon.look = '층:몸'(열쇠지기는 끝에 *)
import * as THREE from 'three';
import { gearGeos } from './depthgeo3d.ts';
import { hallSkin } from './hall3d.ts';

type Gear = 'cuffs' | 'keys' | 'crown';
export interface Look { /** 재질 색(그 몸의 uniform 이름 → 색) */ c: Record<string, number>; g?: Gear[]; /** 쇠붙이 보석 빛 */ gem?: number }
export const LOOK: Record<string, Look> = {
  // 1층 묘지 굴: 무덤 흙과 수의
  '0:ghoul': { c: { uSk: 0x7c6c54, uBe: 0xa08a68, uFi: 0x4c3c2c, uRa: 0x8c7c60, uGl: 0xffb060 } }, '0:ghoul*': { c: { uSk: 0x584a3e, uBe: 0x8c6a50, uFi: 0x3c2820, uRa: 0x5c2420, uGl: 0xff7030 }, g: ['crown', 'keys'], gem: 0xff5a30 },
  '0:rat': { c: { uSk: 0x5c5046, uBe: 0x8c7c68, uGl: 0xffa050 } }, '0:ashwg': { c: { uSk: 0x4c3c38, uBe: 0x7c6454, uWi: 0x5c4038, uTi: 0x2c1e1c, uGl: 0xffa050 } },
  '0:skel': { c: { uCl: 0x70644c, uBa: 0x4c4030, uTr: 0x7c6a48, uPl: 0x6c5c48, uHa: 0x5c4c38, uGl: 0xffc070 } },
  // 2층 해골 병영: 검붉은 군복과 검게 그을린 쇠
  '1:skel': { c: { uCl: 0x84241c, uBa: 0x3c2820, uTr: 0xa87c3c, uPl: 0x5c5a5c, uHa: 0x74302a, uGl: 0xff6a30 } }, '1:dknight': { c: { uPl: 0x4c4644, uTr: 0x9c6434, uCa: 0x641a18, uGl: 0xff5020 } }, '1:dknight*': { c: { uPl: 0x8c8474, uTr: 0xc89a48, uCa: 0x7c1c18, uGl: 0xffa030 }, g: ['keys'] },
  '1:wraith': { c: { uCl: 0x4a2c30, uGl: 0xffa088 } }, '1:ashwg': { c: { uSk: 0x3c2c2c, uBe: 0x6c4c44, uWi: 0x5c2824, uTi: 0x1c1212, uGl: 0xff5a30 } }, '1:rat': { c: { uSk: 0x484040, uBe: 0x786858, uGl: 0xff6a40 } },
  // 3층 물 찬 감옥: 녹청 슨 쇠와 물때, 손발의 족쇄
  '2:drown': { c: { uPl: 0x50685c, uTr: 0x8c5830, uCa: 0x2c4848, uGl: 0x70e8d0 }, g: ['keys'] }, '2:drown*': { c: { uPl: 0x3c4c50, uTr: 0xb88a40, uCa: 0x183c44, uGl: 0xa0ffe0 }, g: ['crown', 'keys', 'cuffs'], gem: 0x70ffd8 },
  '2:leech': { c: { uSk: 0x4c5c3c, uBe: 0x94986c, uFi: 0x5c3c30, uRa: 0x3c4c38, uGl: 0xb8e070 } }, '2:jelly': { c: { uCl: 0x3c8c80 } }, '2:priest': { c: { uCl: 0x40585c, uBa: 0x24343c, uGl: 0x88e8e0 }, g: ['cuffs'] },
  '2:wraith': { c: { uCl: 0x1c4448, uGl: 0x90fff0 }, g: ['cuffs'] }, '2:skel': { c: { uCl: 0x4c6058, uBa: 0x3c4c44, uTr: 0x7c6844, uPl: 0x586860, uHa: 0x3c5848, uGl: 0x90ffd8 }, g: ['cuffs'] },
};
let G: Record<string, THREE.BufferGeometry> | null = null, skin: THREE.MeshStandardMaterial | null = null;
/** 자리 하나짜리 묶음(홀 세간과 같은 셰이더를 씀) */
export const one = (g: THREE.BufferGeometry, tint = 0xffffff, m: THREE.Material = (skin ??= hallSkin())) => { const o = new THREE.InstancedMesh(g, m, 1); o.setMatrixAt(0, new THREE.Matrix4()); o.setColorAt(0, new THREE.Color(tint)); o.castShadow = true; return o; };
/** 왕관·열쇠 자리(머리·허리 뼈 기준): 몸마다 머리 크기와 허리 너비가 다름 */
const AT: Record<string, { crown: [number, number, number, number]; keys: [number, number, number] }> = { ghoul: { crown: [0, .2, .03, 1], keys: [.19, -.02, .04] }, drown: { crown: [0, .2, .0, 1.12], keys: [.23, .0, .06] }, dknight2: { crown: [0, .3, 0, 1.2], keys: [.23, .0, .06] } };
const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** 몸에 찬 것을 벗김(다른 몬스터로 다시 쓰기 전) */
export function bare(o: THREE.Object3D) { const L: THREE.Object3D[] = []; o.traverse(n => { if (n.name === 'dgear') L.push(n); }); for (const n of L) { n.removeFromParent(); (n as THREE.InstancedMesh).dispose?.(); } }
/** 색을 바꾸고(us = 그 몸의 uniform 묶음) 뼈에 물건을 채움 */
export function depthDress(o: THREE.Object3D, mid: string, look: string, us: Record<string, { value: unknown }> | undefined) {
  const L = LOOK[look] ?? LOOK[look.replace('*', '')]; if (!L) return;
  if (us) for (const [k, v] of Object.entries(L.c)) { const u = us[k]?.value; if (u instanceof THREE.Color) u.setHex(v); }
  G ??= gearGeos(); const put = (bone: string, g: string) => { const b = o.getObjectByName(bone); if (!b) return null; const m = one(G![g], L.gem ?? 0xffffff); m.name = 'dgear'; b.add(m); return m; }, A = AT[mid] ?? AT.ghoul;
  for (const g of L.g ?? []) {
    if (g === 'crown') { const m = put('head', 'crown'); if (m) { m.position.set(A.crown[0], A.crown[1], A.crown[2]); m.scale.setScalar(A.crown[3]); m.rotation.x = -.08; } }
    else if (g === 'keys') put('hips', 'keys')?.position.set(...A.keys);
    else for (const s of ['L', 'R']) { const m = put('farm' + s, 'cuff'), h = o.getObjectByName('hand' + s); if (m && h) { V.copy(h.position); m.position.copy(V).multiplyScalar(.86); m.quaternion.setFromUnitVectors(UP, V.normalize().negate()); } }
  }
}
