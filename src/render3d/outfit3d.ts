// 엘프 경갑·마법사 로브의 갑옷별 장식(v87): 몸은 그대로 두고 어깨·가슴·등에 가방 그림(src/assets/icons/{lite,robe}_<id>.webp)과 같은 장식을 가슴뼈에 붙임.
// 자리는 몸마다 재서(anchors) 맞추므로 몸 모델이 바뀌어도 그대로 씀. 옷 색은 tint3d.ts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dressStick, gemTone, Kit, type SM } from './stick3d.ts';

type V3 = [number, number, number]; const PI = Math.PI;
type Sh = 'pad' | 'layer' | 'flame' | 'fin' | 'spike' | 'crystal' | 'bolt' | 'star' | 'feather' | 'cloud' | 'antler' | 'leaf';
type Em = 'gem' | 'flame' | 'chev' | 'cross' | 'bolt' | 'star' | 'dia' | 'sun' | 'ring' | 'crown' | 'swirl' | 'gems' | 'eye';
type Bk = 'flame' | 'rays' | 'halo' | 'wings' | 'bolts' | 'wisp' | 'dial' | 'bones';
/** sh 어깨, em 가슴, bk 등, m 쇠·천 색, g 빛나는 색 */
export interface Outfit { sh: Sh; em?: Em; bk?: Bk; m: SM; g: number }
/** 옷감 색 [겉감, 안감]: 가방 그림(tools/art/icons_robe.py 의 TH·OWN)과 같은 값 */
export const CLOTH: Record<string, [string, string]> = {
  leather: ['#7a4a2a', '#c8b496'], chain: ['#2f5fb0', '#dfe6f4'], plate: ['#6a34b0', '#f4f0e6'], ashen: ['#2c2628', '#5a4c48'], tidep: ['#1f8f86', '#d8f4f0'], obsp: ['#241e2a', '#3c3440'], rimep: ['#6fb4e8', '#f0f8ff'], stormp: ['#4a5068', '#d0d4e0'], voidp: ['#4a2088', '#2c2240'], starp: ['#22408f', '#dce8f8'], originp: ['#7a5238', '#cdb090'], silentp: ['#56647a', '#9aa6b8'], flamep: ['#d8481a', '#ffd890'], dawnp: ['#e8c890', '#fffaf0'], sunp: ['#d89a20', '#fff0c0'], haloa: ['#e8dcc0', '#ffffff'], noeraa: ['#5aa4dc', '#ffffff'], isera: ['#6a5830', '#d8ccb0'], kaira: ['#7c7a80', '#e8e4dc'], veya: ['#5a4028', '#a8b080'], orwa: ['#6aa040', '#f0f4d8'], eila: ['#2f8a78', '#d8f4ec'], tesa: ['#3a4050', '#8c94a8'], urvp: ['#4a4a50', '#a8a498'], arvp: ['#e0b030', '#fff8e0'], hesa: ['#8c3c34', '#ffe0b8'], crma: ['#7a1020', '#2a0c14'], glaa: ['#c4e6fa', '#4c88c0'], phta: ['#12302a', '#60d8ac'], drda: ['#281c44', '#9050e0'], drca: ['#c47c18', '#7a1410'], phxa: ['#f05810', '#ffe078'], aeoa: ['#0f4e4a', '#f6e8c4'], imma: ['#0c3a26', '#f4e8c4'], csma: ['#1a1658', '#fff0c0'],
};
export const CLOTH_OWN: Record<string, Record<string, [string, string]>> = { archer: { chain: ['#7fa89a', '#e4ece4'], plate: ['#aeb8c8', '#f0f2f6'] } };
const GOLD: SM = [0xd8a848, .85, .3], STEEL: SM = [0xaab2c0, .8, .35];
export const OUTFITS: Record<string, Outfit> = {
  leather: { sh: 'pad', m: [0x5a3420, 0, .62, 3], g: 0xc89050 }, chain: { sh: 'pad', em: 'gem', m: [0x9ab4ac, .7, .4], g: 0x40e0a8 }, plate: { sh: 'pad', em: 'cross', m: STEEL, g: 0xd8e4ff },
  ashen: { sh: 'flame', em: 'flame', m: [0x3a2c28, .5, .5], g: 0xff6a1a }, tidep: { sh: 'fin', em: 'chev', m: [0x2a9a94, .5, .35], g: 0x40e8d8 }, obsp: { sh: 'spike', em: 'gem', m: [0x2a2228, .7, .35], g: 0xff2a30 },
  rimep: { sh: 'crystal', em: 'cross', m: [0xb4cce0, .6, .3], g: 0x70c8ff }, stormp: { sh: 'bolt', em: 'bolt', m: [0x4a4c54, .7, .4], g: 0xffd030 }, voidp: { sh: 'spike', em: 'eye', m: [0x4a2880, .55, .35], g: 0xb050ff },
  starp: { sh: 'star', em: 'star', m: [0x2a4088, .5, .4], g: 0xffe080 }, originp: { sh: 'pad', em: 'dia', m: [0x8a6038, .6, .45], g: 0x40e8c0 }, silentp: { sh: 'layer', em: 'dia', m: [0x70748a, .7, .4], g: 0xb0b8d8 },
  flamep: { sh: 'flame', em: 'flame', bk: 'flame', m: [0xa03818, .5, .45], g: 0xff7a18 }, dawnp: { sh: 'feather', em: 'sun', m: [0xe4d8bc, 0, .65, 3], g: 0xffd060 }, sunp: { sh: 'layer', em: 'sun', bk: 'rays', m: GOLD, g: 0xffb820 },
  haloa: { sh: 'pad', em: 'ring', bk: 'halo', m: [0xe0c078, .8, .3], g: 0xfff0b0 }, noeraa: { sh: 'cloud', em: 'ring', m: [0xb4c0cc, 0, .95, 3], g: 0x80d0ff }, isera: { sh: 'pad', em: 'gem', m: [0x9a7434, .8, .35], g: 0x20d090 },
  kaira: { sh: 'layer', em: 'crown', m: GOLD, g: 0xffd060 }, veya: { sh: 'antler', em: 'gem', m: [0x5a3e28, 0, .85], g: 0x40e060 }, orwa: { sh: 'leaf', em: 'gem', m: [0x4a7a2c, 0, .7, 3], g: 0xffb030 },
  eila: { sh: 'fin', em: 'swirl', bk: 'wisp', m: [0x58a898, .5, .35], g: 0x70f0d0 }, tesa: { sh: 'cloud', em: 'gem', bk: 'bolts', m: [0x4c5260, 0, .95, 3], g: 0x50b0ff }, urvp: { sh: 'bolt', em: 'gems', m: [0x48525e, .7, .4], g: 0x40c0ff },
  arvp: { sh: 'feather', em: 'dia', bk: 'wings', m: [0xe8e4dc, 0, .6, 3], g: 0x60c8ff },
  hesa: { sh: 'pad', em: 'flame', bk: 'halo', m: [0xc88c48, .78, .34], g: 0xffa040 },
  crma: { sh: 'spike', em: 'gem', bk: 'wisp', m: [0x7a1c28, .7, .32], g: 0xff2840 }, glaa: { sh: 'crystal', em: 'star', bk: 'wings', m: [0xd0e8f8, .7, .2], g: 0x80e8ff }, phta: { sh: 'layer', em: 'eye', bk: 'wisp', m: [0x24443c, .5, .45], g: 0x40ffb0 },
  drda: { sh: 'spike', em: 'eye', bk: 'bolts', m: [0x34284c, .7, .32], g: 0xb050ff }, drca: { sh: 'antler', em: 'crown', bk: 'rays', m: [0xe0a030, .85, .26], g: 0xff5020 }, phxa: { sh: 'flame', em: 'sun', bk: 'wings', m: [0xf0a030, .7, .3], g: 0xffb020 },
  csma: { sh: 'star', em: 'star', bk: 'halo', m: [0xf4e4b0, .85, .2], g: 0xb0a0ff },   // 208 Lv 300~600
  aeoa: { sh: 'layer', em: 'ring', bk: 'dial', m: [0xecb440, .88, .2], g: 0x60ffe0 },   // 245 Lv 650
  imma: { sh: 'antler', em: 'crown', bk: 'bones', m: [0xf0c048, .88, .2], g: 0x60ffa0 },   // 257 Lv 700
};
/** 몸에서 잰 자리(바로 선 기본 자세, 앞 +z): 어깨 위 l·r, 가슴 앞 c, 등 b. k 는 몸 크기 배율 */
export interface Anchors { l: THREE.Vector3; r: THREE.Vector3; c: THREE.Vector3; b: THREE.Vector3; k: number }
export function anchors(base: THREE.Object3D): Anchors | null {
  base.updateMatrixWorld(true); const W = (n: string) => base.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()), l = W('uarmL'), r = W('uarmR'), c = W('chest'); if (!l || !r || !c) return null;
  const H = new THREE.Box3().setFromObject(base).getSize(new THREE.Vector3()).y, ms: THREE.Mesh[] = [], ray = new THREE.Raycaster(); base.traverse(n => { const m = n as THREE.Mesh; if (m.isMesh && !m.userData.xr) ms.push(m); });
  const D = new THREE.Vector3(), hit = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => { ray.set(new THREE.Vector3(x, y, z), D.set(dx, dy, dz)); return ray.intersectObjects(ms, false)[0]?.point; };
  const mid = (L: number[], d: number) => { L.sort((a, q) => a - q); return L.length ? L[L.length >> 1] : d; }, O = [-.02, 0, .02], mx = (l.x + r.x) / 2, jy = (l.y + r.y) / 2;
  // 어깨: 관절보다 바깥. 위에서 내려 쏜 높이 가운데 낮은 쪽(머리카락·화살통이 덮인 쪽을 안 따름)이되 관절에서 멀어지지 않게
  const X = (p: THREE.Vector3) => mx + (p.x - mx) * 1.22, top = Math.min(jy + H * .06, ...[l, r].map(p => mid(O.map(o => hit(X(p), jy + H * .2, p.z + o * H, 0, -1, 0)?.y ?? jy + H * .05), jy + H * .05))), S = (p: THREE.Vector3) => new THREE.Vector3(X(p), Math.max(top + H * .008, jy + H * .045), p.z);
  const cy = jy - H * .06, fr = (y: number, d: number) => mid(O.map(o => hit(mx + o * H, y, d * H, 0, 0, -d)?.z ?? d * H * .07), d * H * .07);
  return { l: S(l), r: S(r), c: new THREE.Vector3(mx, cy, fr(cy, 1)), b: new THREE.Vector3(mx, jy, Math.max(fr(jy, -1), -H * .1)), k: H / 1.8 };
}
/** 어깨 하나(원점 = 어깨 위, s 바깥쪽 부호) */
function shoulder(t: Sh, s: number, K: Kit) {
  const X = (P: V3[]): V3[] => P.map(([x, y, z]) => [x * s, y, z]);
  // 어깨 받침: 골이 파인 판 세 장이 바깥 아래로 겹치고, 판마다 도톰한 테와 못, 가운데 솟은 마루
  const cap = (q: number, n = 2) => { for (let i = 0; i <= n; i++) {
    const r = q * (1.12 - i * .035), g = new THREE.SphereGeometry(r, 30, 8, 0, PI * 2, 0, PI * (.5 - i * .02)), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k), y = a.getY(k), z = a.getZ(k), t = Math.atan2(z, x), e = 1 - y / r; a.setXYZ(k, x * (1 + .05 * e * Math.cos(t * 10)), y + e * e * .006, z * (1 + .05 * e * Math.cos(t * 10))); }
    g.scale(1.05, .6, 1.1); g.computeVertexNormals(); const M = new THREE.Matrix4().makeRotationZ(-(.2 + i * .36) * s).setPosition((.002 + i * .024) * s, -.006 - i * .02, 0); g.applyMatrix4(M); K.t.push(g.toNonIndexed());
    const h = new THREE.TorusGeometry(r, .0042, 6, 36); h.rotateX(PI / 2); h.scale(1.05, 1, 1.1); h.applyMatrix4(M); K.t.push(h.toNonIndexed());
    if (i === n) for (const z of [-.62, 0, .62]) { const v = new THREE.Vector3(Math.cos(z) * r * .96 * s, r * .2, Math.sin(z) * r).applyMatrix4(M); K.ball([v.x, v.y, v.z], .0055, false); } }
    K.spike([[-.03 * s, q * .5, 0], [.01 * s, q * .76, 0], [.06 * s, q * .5, 0], [.1 * s, -.012, 0]], .0085, false, 12, 1, .9); };
  switch (t) {
    case 'pad': cap(.074); K.ball([.012 * s, .034, .042], .011); break;
    case 'layer': cap(.08, 4); K.ball([.01 * s, .036, .046], .011); break;
    case 'flame': cap(.066); for (const [x, z, h, a] of [[.0, 0, .13, .02], [.035, .02, .16, .05], [.065, -.01, .12, .07], [.03, -.035, .11, .04], [-.02, .02, .08, 0]]) K.spike(X([[x, .01, z], [x + a * .3, .01 + h * .35, z], [x + a * .2, .01 + h * .65, z], [x + a, .01 + h, z]]), .021, true, 12, 2); break;
    case 'fin': cap(.064); for (let i = 0; i < 5; i++) { const a = .25 + i * .3, L = .2 - i * .022; K.spike(X([[.01, .0, -.005 * i], [Math.sin(a) * L * .5, .015 + Math.cos(a) * L * .55, -.012 * i], [Math.sin(a) * L, Math.cos(a) * L * .95, -.018 * i]]), .017, i % 2 === 1, 8, 2, .4); } break;
    case 'spike': cap(.07); for (const [a, L, z] of [[.1, .15, 0], [.55, .19, .015], [1.05, .15, 0], [.5, .11, -.04]]) K.spike(X([[Math.sin(a) * .03, Math.cos(a) * .02, z], [Math.sin(a) * L * .6, Math.cos(a) * L * .55, z], [Math.sin(a) * L * .85, Math.cos(a) * L * 1.05, z]]), .02, false, 8); K.oct([.03 * s, .04, .045], .013, 1.4); break;
    case 'crystal': cap(.066); for (const [x, y, z, L, r] of [[.25, 1, 0, .18, .02], [.8, .9, .1, .16, .018], [-.15, 1, .2, .11, .014], [1.2, .4, 0, .12, .015], [.5, .8, -.6, .12, .014]]) K.crystal([.02 * s, .0, 0], [x * s, y, z], L, r); break;
    case 'bolt': cap(.066); K.bolt(X([[.01, .02, 0], [.05, .075, 0], [.02, .09, 0], [.09, .17, 0], [.06, .185, 0], [.13, .28, 0]]), .015); K.bolt(X([[.05, .01, .02], [.1, .04, .02], [.09, .065, .02], [.17, .11, .02]]), .011); break;
    case 'star': cap(.068); for (const [x, y, r] of [[.035, .085, .05], [.095, .045, .026]]) for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; K.spike([[x * s, y, .01], [x * s + Math.sin(a) * r, y + Math.cos(a) * r, .01]], .016, true, 3, 1, .6); } break;
    case 'feather': cap(.06); for (let i = 0; i < 6; i++) { const a = .15 + i * .27, L = .25 - i * .022; K.spike(X([[.005, .0, -.006 * i], [Math.sin(a) * L * .55 + .01, Math.cos(a) * L * .6, -.012 * i], [Math.sin(a) * L, Math.cos(a) * L, -.02 * i]]), .019, false, 10, 2, .35); } K.ball([.02 * s, .025, .045], .013); break;
    case 'cloud': for (const [x, y, z, r] of [[0, .01, 0, .046], [.05, .012, .01, .048], [.095, -.008, 0, .034], [.03, .04, -.01, .04], [.03, .005, .045, .034], [.03, .0, -.045, .034], [-.035, .01, 0, .03]]) K.ball([x * s, y, z], r, false, .85); K.ball([.045 * s, .02, .062], .011); break;
    case 'antler': cap(.06); K.spike(X([[.01, 0, 0], [.05, .07, 0], [.06, .15, .01], [.12, .23, 0]]), .015, false, 12); for (const P of [[[.055, .1, 0], [.11, .12, 0], [.15, .16, 0]], [[.06, .15, 0], [.03, .2, 0], [.03, .25, 0]], [[.02, .02, 0], [.09, .04, 0], [.15, .03, 0]]] as V3[][]) K.spike(X(P), .01); K.ball([.02 * s, .025, .04], .011); break;
    case 'leaf': for (const [a, L, z] of [[.15, .15, 0], [.6, .17, .02], [1.05, .15, 0], [.5, .12, -.045], [.45, .12, .05], [1.5, .11, 0]]) K.leaf([.012 * s, -.006, z * .5], [Math.sin(a) * s, Math.cos(a), z * 5], L, L * .19); K.ball([.02 * s, .02, .04], .014); break;
  }
}
/** 가슴 문장(원점 = 가슴 앞, 앞 +z) */
function emblem(t: Em, K: Kit) {
  const S = [1, -1], z = .012, disc = (r: number) => { const g = new THREE.CylinderGeometry(r, r * 1.12, .012, 20); g.rotateX(PI / 2); g.translate(0, 0, .004); K.t.push(g.toNonIndexed()); };
  switch (t) {
    case 'gem': disc(.036); K.ball([0, 0, z], .024, true, 1.3, .5); break; case 'eye': disc(.036); K.ball([0, 0, z], .034, true, .55, .4); K.ball([0, 0, z + .012], .01, false, 1.6, .5); break;
    case 'gems': disc(.03); for (const x of [-.055, 0, .055]) K.ball([x, x ? .008 : -.002, x ? z - .008 : z], x ? .015 : .022, true, 1.2, .5); break;
    case 'flame': disc(.034); for (const [x, h] of [[-.015, .05], [0, .08], [.016, .055]]) K.spike([[x, -.024, z], [x * 1.3, h * .3 - .02, z], [x * .6, h - .02, z]], .013, true, 8, 2, .5); break;
    case 'chev': for (const y of [.03, .005, -.02]) for (const s of S) K.bar([[0, y - .014, z], [s * .045, y + .008, z - .008]], .0052, true); break;
    case 'cross': K.bar([[0, .05, z - .004], [0, -.055, z - .004]], .0075); K.bar([[-.042, .012, z - .008], [.042, .012, z - .008]], .0075); K.oct([0, .012, z + .002], .014, 1.2); break;
    case 'bolt': K.bolt([[.016, .055, z], [-.016, .008, z], [.012, .004, z], [-.01, -.055, z]], .011); break; case 'star': for (let i = 0; i < 10; i++) { const a = i / 5 * PI, r = i % 2 ? .025 : .052; K.spike([[0, 0, z - .002], [Math.sin(a / 1) * r, Math.cos(a / 1) * r, z - .006]], .011, true, 3, 1, .5); } break;
    case 'dia': K.bar([[0, .046, z], [.03, 0, z - .004], [0, -.046, z], [-.03, 0, z - .004], [0, .046, z]], .005); K.oct([0, 0, z], .015, 1.6); break;
    case 'sun': disc(.026); for (let i = 0; i < 12; i++) { const a = i / 6 * PI, r = i % 2 ? .04 : .055; K.spike([[Math.sin(a) * .02, Math.cos(a) * .02, z - .006], [Math.sin(a) * r, Math.cos(a) * r, z - .008]], .007, false, 3); } K.ball([0, 0, z], .018, true, 1, .5); break;
    case 'ring': K.hoop([0, 0, z - .002], .036, .006, true); K.hoop([0, 0, z - .004], .047, .004); break;
    case 'crown': for (const [x, h] of [[-.034, .03], [-.017, .02], [0, .042], [.017, .02], [.034, .03]]) K.spike([[x * .8, -.014, z - .004], [x, h, z - .006]], .009, false, 3); K.bar([[-.032, -.016, z - .006], [.032, -.016, z - .006]], .0065); K.oct([0, -.016, z + .004], .009, 1); break;
    case 'swirl': K.spike(Array.from({ length: 14 }, (_, i): V3 => { const a = i * .62, r = .046 * (1 - i / 15); return [Math.cos(a) * r, Math.sin(a) * r, z]; }), .0075, true, 30, 2); break;
  }
}
/** 등 장식(원점 = 등, 뒤 -z) */
function back(t: Bk, K: Kit) {
  const S = [1, -1];
  switch (t) {
    case 'flame': for (const s of S) for (let i = 0; i < 5; i++) { const a = .35 + i * .33, L = .36 - i * .03; K.spike([[s * .03, 0, -.03], [s * Math.sin(a) * L * .4, Math.cos(a) * L * .4 + .03, -.06], [s * Math.sin(a + .15) * L * .7, Math.cos(a + .15) * L * .7, -.075], [s * Math.sin(a) * L, Math.cos(a) * L + .02, -.09]], .03, true, 14, 2, .5); } break;
    case 'rays': K.hoop([0, .1, -.05], .15, .007); for (let i = 0; i < 13; i++) { const a = (i - 6) * .27, L = i % 2 ? .27 : .36; K.spike([[Math.sin(a) * .15, .1 + Math.cos(a) * .15, -.05], [Math.sin(a) * L, .1 + Math.cos(a) * L, -.055]], .014, i % 2 === 1, 4, 1, .5); } K.bar([[0, -.02, -.02], [0, -.05, -.05]], .012); break;
    case 'dial': K.hoop([0, .22, -.075], .22, .012, false, true, 52); K.hoop([0, .22, -.077], .18, .0045, true, true, 48); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, s = Math.sin(a), c = Math.cos(a), r = i % 3 ? .25 : .285; K.spike([[s * .22, .22 + c * .22, -.075], [s * r, .22 + c * r, -.075]], i % 3 ? .013 : .018, false, 3, 1, .7); if (i % 3 === 0) K.ball([s * .2, .22 + c * .2, -.068], .0095); } K.spike([[0, .2, -.066], [.045, .3, -.066], [.075, .37, -.066]], .013, true, 8, 2, .5); K.spike([[0, .21, -.062], [-.06, .24, -.062], [-.105, .27, -.062]], .014, true, 8, 2, .5); K.ball([0, .22, -.066], .02, false); K.bar([[0, .0, -.02], [0, .03, -.068]], .009); break;
    // 257 뼈 날개: 어깨 뒤로 솟은 날개뼈와 부챗살 다섯, 끝마다 혼불
    case 'bones': for (const s of S) { K.spike([[s * .03, -.02, -.03], [s * .13, .16, -.09], [s * .27, .36, -.13]], .022, false, 12, 1); K.ball([s * .27, .36, -.13], .017); for (let i = 0; i < 5; i++) { const u = i / 4, a = .35 + 1.75 * u, L = .3 - .05 * u, x = .27 - .05 * u, y = .35 - .06 * u, X = x + Math.sin(a) * L, Y = y + Math.cos(a) * L; K.spike([[s * x, y, -.13], [s * (x + Math.sin(a - .35) * L * .55), y + Math.cos(a - .35) * L * .55, -.15], [s * X, Y, -.165]], .0135, false, 9, 1); K.spike([[s * (x + Math.sin(a - .3) * L * .5), y + Math.cos(a - .3) * L * .5, -.145], [s * (x + Math.sin(a - .1) * L * .8), y + Math.cos(a - .1) * L * .8, -.155], [s * X, Y, -.16]], .0075, true, 6, 1); K.ball([s * X, Y, -.165], .011, true); } } K.ball([0, .02, -.04], .02, true); break;
    case 'halo': K.hoop([0, .2, -.07], .2, .0095, true, true, 48); K.hoop([0, .2, -.072], .17, .004, false, true, 48); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; K.oct([Math.sin(a) * .2, .2 + Math.cos(a) * .2, -.07], .016, 1.6, false); } K.bar([[0, .0, -.02], [0, .03, -.068]], .008); break;
    case 'wings': for (const s of S) { K.spike([[s * .03, -.03, -.03], [s * .16, .1, -.08], [s * .3, .2, -.12], [s * .42, .16, -.15]], .021, false, 14, 1); for (let i = 0; i < 9; i++) { const u = i / 8, x = .07 + u * .33, y = .03 + Math.sin(Math.min(1, u * 1.25) * PI * .55) * .15, L = .24 + Math.sin(u * PI) * .1; K.spike([[s * x, y, -.06 - u * .08], [s * (x + .03 + u * .04), y - L * .5, -.075 - u * .08], [s * (x + .02 + u * .1), y - L, -.09 - u * .08]], .026, false, 8, 2, .3); } K.ball([s * .035, -.02, -.035], .014); } break;
    case 'bolts': for (const s of S) { K.bolt([[s * .05, 0, -.03], [s * .13, .07, -.05], [s * .1, .1, -.05], [s * .22, .2, -.07], [s * .19, .22, -.07], [s * .3, .34, -.08]], .017); K.bolt([[s * .05, -.05, -.03], [s * .16, -.07, -.05], [s * .15, -.04, -.05], [s * .3, -.06, -.07]], .013); } break;
    case 'wisp': for (const s of S) for (const [r, y, w] of [[.2, .05, .011], [.28, -.06, .009]]) K.spike(Array.from({ length: 10 }, (_, i): V3 => { const u = i / 9; return [s * (.04 + Math.sin(u * PI * .8) * r), y - .06 + u * .3 + Math.sin(u * 7) * .03, -.03 - Math.sin(u * PI) * .06]; }), w, true, 24, 2); break;
  }
}
/** 갑옷 하나의 장식: 쇠·천(t)과 빛나는 조각(g), 몸 자리에 맞춘 좌표 */
export function outfitGeo(id: string, A: Anchors, off = 0): { t: THREE.BufferGeometry; g: THREE.BufferGeometry | null; o: Outfit } | null {
  const o = OUTFITS[id]; if (!o) return null; const T: THREE.BufferGeometry[] = [], G: THREE.BufferGeometry[] = [];
  const put = (p: THREE.Vector3, f: (K: Kit) => void) => { const K = new Kit(); f(K); for (const [L, D] of [[K.t, T], [K.g, G]] as const) for (const q of L) { q.scale(A.k, A.k, A.k); q.translate(p.x, p.y, p.z); D.push(q); } };
  const s = Math.sign(A.l.x - A.r.x) || 1; put(A.l, K => shoulder(o.sh, s, K)); put(A.r, K => shoulder(o.sh, -s, K)); if (o.em) put(A.c, K => emblem(o.em!, K)); if (o.bk) put(off ? A.b.clone().add(new THREE.Vector3(0, 0, -off)) : A.b, K => back(o.bk!, K));
  return { t: dressStick(mergeGeometries(T)!, o.m), g: G.length ? mergeGeometries(G) : null, o };
}
/** 가슴뼈에 붙일 묶음. skin·gem 은 재질을 만드는 쪽(scene3d) */
/** off: 등 장식을 뒤로 물리는 거리(m). 엘프는 화살통이 등을 덮어 날개가 화살을 뚫고 나왔음(192) */
export function outfitRig(base: THREE.Object3D, id: string, off: number, skin: (m: THREE.MeshStandardMaterial) => void, gem: (m: THREE.MeshStandardMaterial) => void): THREE.Group | null {
  const A = (base.userData.anc ??= anchors(base)) as Anchors | null, R = A && outfitGeo(id, A, off); if (!R) return null;
  const g = new THREE.Group(), tm = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), t = new THREE.Mesh(R.t, tm); skin(tm); t.castShadow = true; g.add(t);
  if (R.g) { const c = gemTone(new THREE.Color(R.o.g)), gm = new THREE.MeshStandardMaterial({ color: c, roughness: .25, emissive: c, emissiveIntensity: .9 }); gem(gm); g.add(new THREE.Mesh(R.g, gm)); }
  base.updateMatrixWorld(true); g.matrix.copy(base.getObjectByName('chest')!.matrixWorld).invert(); g.matrix.decompose(g.position, g.quaternion, g.scale); return g;
}
