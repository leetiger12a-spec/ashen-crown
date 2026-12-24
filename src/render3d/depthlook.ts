// 지하던전 몬스터 겉모습(3D v141): 층마다 다른 살·뼈·천 색과 몸에 찬 것(족쇄·열쇠 꾸러미·왕관). 키는 state.Mon.look = '층:몸'(열쇠지기는 끝에 *)
import * as THREE from 'three';
import { gearGeos } from './depthgeo3d.ts';
import { hallSkin } from './hall3d.ts';

type Gear = 'cuffs' | 'keys' | 'crown' | 'fung' | 'ice' | 'slag';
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
  // 3층 보스 간수왕: 물때 낀 청동 갑옷과 사슬
  '2:iseren!': { c: { uPl: 0x4c6c64, uTr: 0xb07c40, uCa: 0x143c44, uGl: 0x7cffe0 }, g: ['keys', 'cuffs'] },
  // 4층 독버섯 굴: 썩은 풀빛 살과 등에 돋은 버섯
  '3:ghoul': { c: { uSk: 0x6c7048, uBe: 0x989468, uFi: 0x4c4428, uRa: 0x5c5030, uGl: 0xd8f060 }, g: ['fung'] }, '3:leech': { c: { uSk: 0x7c5c3c, uBe: 0xb8a878, uFi: 0x6c3820, uRa: 0x4c4c28, uGl: 0xd8f060 }, g: ['fung'] }, '3:jelly': { c: { uCl: 0xa8b830 } },
  '3:ashwg': { c: { uSk: 0x54502c, uBe: 0x8c8450, uWi: 0x6c5c30, uTi: 0x2c2814, uGl: 0xd8f060 } }, '3:obsid': { c: { uSk: 0x5c4024, uBe: 0x9c7440, uWi: 0x7c4c24, uTi: 0xc89040, uGl: 0x5c6420 } },
  '3:barkg': { c: { uSk: 0x6c5840, uLe: 0x6c5c28, uMo: 0xb89050, uSt: 0x6c6450, uGl: 0xc8f060 }, g: ['fung'] }, '3:barkg*': { c: { uSk: 0x4c3c30, uLe: 0x7c4420, uMo: 0xd0a058, uSt: 0x5c5444, uGl: 0xf0f060 }, g: ['fung', 'keys', 'crown'], gem: 0xe8ff60 },
  // 5층 얼음 무덤: 서리 낀 뼈와 푸른 쇠, 어깨의 얼음
  '4:skel': { c: { uCl: 0x3c5878, uBa: 0x2c4058, uTr: 0x9cb4c4, uPl: 0x88a4b8, uHa: 0x54789c, uGl: 0x90e0ff }, g: ['ice'] }, '4:rimek': { c: { uPl: 0x7c9cb4, uTr: 0xb8c8d4, uCa: 0x1c3c64, uGl: 0x90e0ff }, g: ['ice'] }, '4:rimek*': { c: { uPl: 0x54708c, uTr: 0xd0b468, uCa: 0x14284c, uGl: 0xc0f0ff }, g: ['ice', 'crown', 'keys'], gem: 0x90e0ff },
  '4:frost': { c: { uCl: 0x5c84a4, uGl: 0xb0f0ff } }, '4:witch': { c: { uCl: 0x54749c, uBa: 0xa8bccc, uGl: 0xb0ecff } }, '4:yeti': { c: { uSt: 0x9cbcd0, uMo: 0xe4f0f8, uGl: 0x90e0ff }, g: ['ice'] }, '4:frwolf': { c: { uSk: 0x8ca4b8, uBe: 0xd8e4ec, uFi: 0xb8d4e4, uGl: 0x90e0ff } },
  // 6층 용암 제련소: 그을린 쇠와 달아오른 틈
  '5:imp': { c: { uCl: 0x6c3424, uWi: 0x4c1c14, uGl: 0xffa040 } }, '5:obsid': { c: { uSk: 0x2c2422, uBe: 0x6c3a28, uWi: 0x4c241a, uTi: 0xff6a20, uGl: 0xff7a28 } }, '5:golem': { c: { uSt: 0x584844, uMo: 0x7c4c38, uGl: 0xff6a20 }, g: ['slag'] }, '5:golem*': { c: { uSt: 0x3c3230, uMo: 0x8c4424, uGl: 0xffa030 }, g: ['slag', 'keys'] },
  '5:dknight': { c: { uPl: 0x4c403c, uTr: 0xb86c34, uCa: 0x4c1c10, uGl: 0xff7a28 }, g: ['slag'] }, '5:priest': { c: { uCl: 0x4c2c24, uBa: 0xa86030, uGl: 0xff9a40 } },
  // 7층 왕의 방: 색 바랜 자줏빛 천과 낡은 금
  '6:skel': { c: { uCl: 0x4c2c58, uBa: 0x34243c, uTr: 0xb8924c, uPl: 0x9c8450, uHa: 0x5c3464, uGl: 0xd0a8ff } }, '6:dknight': { c: { uPl: 0x5c5468, uTr: 0xc89c4c, uCa: 0x401c54, uGl: 0xc898ff } }, '6:dknight*': { c: { uPl: 0x8c7444, uTr: 0xe0c070, uCa: 0x5c1c3c, uGl: 0xe8c0ff }, g: ['crown', 'keys'], gem: 0xc890ff },
  '6:wraith': { c: { uCl: 0x3c2850, uGl: 0xd0a8ff }, g: ['crown'], gem: 0xc890ff }, '6:priest': { c: { uCl: 0x3c3040, uBa: 0xb08c4c, uGl: 0xd0a8ff } }, '6:witch': { c: { uCl: 0x5c3058, uBa: 0x3c2444, uTr: 0xc8a058, uPl: 0xa88c5c, uHa: 0x8c7c88, uGl: 0xd8b0ff } },
  '6:lich!': { c: { uCl: 0x3c1c50, uBa: 0x24183c, uTr: 0xd8ac54, uPl: 0xb08c4c, uHa: 0xc8c0c8, uGl: 0xc890ff } },
  '4:noera!': { c: { uCl: 0x5c88b0, uBa: 0x284870, uTr: 0xd4e4ec, uPl: 0x9cc0d8, uHa: 0xd8ecf8, uGl: 0xa0ecff }, g: ['ice'] },
};
/** 등에 돋은 것 자리: 가슴 뼈 기준 [x, y, z, 크기] */
const BACK: Record<string, [number, number, number, number]> = { ghoul: [.04, .12, -.12, 1], leech: [0, .14, -.12, 1], treant: [.1, .62, -.12, 3], skel2: [.14, .2, -.02, .85], dknight2: [.2, .24, -.02, 1], golem: [.16, .3, -.08, 1.8], queen: [0, .06, -.2, .8] };
let G: Record<string, THREE.BufferGeometry> | null = null, skin: THREE.MeshStandardMaterial | null = null;
/** 자리 하나짜리 묶음(홀 세간과 같은 셰이더를 씀) */
export const one = (g: THREE.BufferGeometry, tint = 0xffffff, m: THREE.Material = (skin ??= hallSkin())) => { const o = new THREE.InstancedMesh(g, m, 1); o.setMatrixAt(0, new THREE.Matrix4()); o.setColorAt(0, new THREE.Color(tint)); o.castShadow = true; return o; };
/** 왕관·열쇠 자리(머리·허리 뼈 기준): 몸마다 머리 크기와 허리 너비가 다름 */
const AT: Record<string, { crown: [number, number, number, number]; keys: [number, number, number] }> = { ghoul: { crown: [0, .2, .03, 1], keys: [.19, -.02, .04] }, drown: { crown: [0, .2, .0, 1.12], keys: [.23, .0, .06] }, dknight2: { crown: [0, .3, 0, 1.2], keys: [.23, .0, .06] }, treant: { crown: [0, .34, .02, 1.5], keys: [.3, .0, .14] }, queen: { crown: [0, .22, 0, 1.05], keys: [.2, 0, .06] } };
const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** 몸에 찬 것을 벗김(다른 몬스터로 다시 쓰기 전) */
export function bare(o: THREE.Object3D) { const L: THREE.Object3D[] = []; o.traverse(n => { if (n.name === 'dgear') L.push(n); }); for (const n of L) { n.removeFromParent(); (n as THREE.InstancedMesh).dispose?.(); } }
/** 색을 바꾸고(us = 그 몸의 uniform 묶음) 뼈에 물건을 채움 */
export function depthDress(o: THREE.Object3D, mid: string, look: string, us: Record<string, { value: unknown }> | undefined) {
  const L = LOOK[look] ?? LOOK[look.replace(/[*!]/, '')]; if (!L) return;
  if (us) for (const [k, v] of Object.entries(L.c)) { const u = us[k]?.value; if (u instanceof THREE.Color) u.setHex(v); }
  G ??= gearGeos(); const put = (bone: string, g: string) => { const b = o.getObjectByName(bone); if (!b) return null; const m = one(G![g], L.gem ?? 0xffffff); m.name = 'dgear'; b.add(m); return m; }, A = AT[mid] ?? AT.ghoul;
  for (const g of L.g ?? []) {
    if (g === 'crown') { const m = put('head', 'crown'); if (m) { m.position.set(A.crown[0], A.crown[1], A.crown[2]); m.scale.setScalar(A.crown[3]); m.rotation.x = -.08; } }
    else if (g === 'fung' || g === 'ice' || g === 'slag') { const m = put('chest', g), b = BACK[mid] ?? BACK.ghoul; if (m) { m.position.set(b[0], b[1], b[2]); m.scale.setScalar(b[3]); m.rotation.x = -.35; } }
    else if (g === 'keys') put('hips', 'keys')?.position.set(...A.keys);
    else for (const s of ['L', 'R']) { const m = put('farm' + s, 'cuff'), h = o.getObjectByName('hand' + s); if (m && h) { V.copy(h.position); m.position.copy(V).multiplyScalar(.86); m.quaternion.setFromUnitVectors(UP, V.normalize().negate()); } }
  }
}
