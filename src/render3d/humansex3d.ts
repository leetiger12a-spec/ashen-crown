// 235 여자 사람 변신의 몸틀(2026-12-31 사용자 "성별 따라가게 해"). 조각은 남자 뼈 자리에 짓고, 뼈마다 여자 뼈 자리·굵기로 옮김(231 fem3d 와 같은 방법, 뼈대만 사람 변신의 것).
// 좁은 어깨, 잘록한 허리, 가는 팔다리. 여기에 몸마다 긴 머리·긴 치마·작은 어깨판을 더해 멀리서도 남자 몸과 갈림.
import * as THREE from 'three';
import { Forge, sm, type Mt, type V3, type W } from './knight3d.ts';

type Bones = [string, string, ...V3][];
/** 지금 짓는 몸의 성별. asFem 안에서만 참 */
export const SEX: { f: boolean; /** 여자 몸에만 더하는 조각(머리카락·속치마) */ more?: (F: Forge) => void } = { f: false };
export function asFem<T>(f: () => T, more?: (F: Forge) => void): T { const was = SEX.f, wm = SEX.more; SEX.f = true; SEX.more = more; try { return f(); } finally { SEX.f = was; SEX.more = wm; } }
const FP: Record<string, V3> = { hips: [0, 1.122, 0], spine: [0, 1.232, 0], chest: [0, 1.424, 0], head: [0, 1.727, .012], hk1: [0, 1.556, -.146], hk2: [0, 1.084, -.22], hk3: [0, .608, -.275] };
for (const [s, k] of [['L', 1], ['R', -1]] as const) Object.assign(FP, { ['uarm' + s]: [k * .184, 1.614, -.005], ['farm' + s]: [k * .246, 1.318, -.005], ['hand' + s]: [k * .283, 1.044, .038], ['thigh' + s]: [k * .094, 1.086, 0], ['shin' + s]: [k * .13, .588, .033], ['foot' + s]: [k * .152, .11, .027] });
/** 뼈마다 [가로, 세로, 앞뒤] 굵기. 팔다리의 세로는 뼈 길이에서 */
const G: Record<string, V3> = { hips: [.92, .95, .93], spine: [.79, .95, .85], chest: [.83, .945, .88], head: [.89, .915, .9], uarm: [.74, 1, .76], farm: [.76, 1, .78], hand: [.82, .85, .82], thigh: [.88, 1, .9], shin: [.84, 1, .86], foot: [.87, .955, .88], hk: [.85, .95, .9] }, NEXT: Record<string, string> = { uarm: 'farm', farm: 'hand', thigh: 'shin', shin: 'foot' };
let MAPS: Map<string, THREE.Matrix4> | undefined; const FEM_B = new WeakMap<Bones, Bones>();
/** 남자 뼈대 B → 같은 이름·순서의 여자 뼈대 */
export const femBones = (B: Bones): Bones => { let r = FEM_B.get(B); if (!r) FEM_B.set(B, r = B.map(([n, p]) => [n, p, ...FP[n]] as Bones[number])); return r; };
/** 사람 뼈대를 알려 줌(human3d 가 한 번 부름) */
export function femRig(B: Bones) {
  const J = Object.fromEntries(B.map(b => [b[0], new THREE.Vector3(b[2], b[3], b[4])])), K = Object.fromEntries(Object.entries(FP).map(([n, p]) => [n, new THREE.Vector3(...p)]));
  MAPS = new Map(B.map(([n]) => { const side = /[LR]$/.test(n) && !n.startsWith('hk') ? n.slice(-1) : '', base = n.startsWith('hk') ? 'hk' : side ? n.slice(0, -1) : n, a = J[n], b = K[n], [gx, gy, gz] = G[base], m = new THREE.Matrix4(), to = NEXT[base];
    if (to) { const d0 = J[to + side].clone().sub(a), d1 = K[to + side].clone().sub(b), k = d1.length() / d0.length(), y = d0.clone().normalize(), z = new THREE.Vector3(0, 0, 1).addScaledVector(y, -y.z).normalize(), x = y.clone().cross(z), R = new THREE.Matrix4().makeBasis(x, y, z), Q = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(y, d1.normalize())); m.copy(Q).multiply(R).multiply(new THREE.Matrix4().makeScale(gx, k, gz)).multiply(R.clone().transpose()); }
    else m.makeScale(gx, gy, gz); m.setPosition(b.clone().sub(a.clone().applyMatrix4(m))); return [n, m] as const; }));
}
const T = new THREE.Vector3();
export function femMap(p: THREE.Vector3, w: [string, number][]) { const o = new THREE.Vector3(); let s = 0; for (const [n, k] of w) { o.addScaledVector(T.copy(p).applyMatrix4(MAPS!.get(n)!), k); s += k; } return p.copy(o.multiplyScalar(1 / (s || 1))); }
/** 남자 뼈 자리에 지은 조각을 여자 뼈 자리로 옮기는 틀 */
export class FemF extends Forge {
  grid(f: (u: number, v: number) => THREE.Vector3, nu: number, nv: number, wrap: boolean, m: Mt, w: W, o: Parameters<Forge['grid']>[6] = {}) { let ws: [string, number][] = []; return super.grid((u, v) => { const p = f(u, v); ws = typeof w === 'function' ? w(p) : w; return femMap(p, ws); }, nu, nv, wrap, m, () => ws, o); }
}
export const forge = (d: number): Forge => { if (!SEX.f) return new Forge(d); const F = new FemF(d); SEX.more?.(F); return F; };
const bl = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
/** 몸통 겉면에 더하는 여자 몸의 굴곡(th 0 앞) */
export const curve = (th: number, y: number) => { const a = Math.atan2(Math.sin(th), Math.cos(th)); return .024 * (bl(a, .5, .36) + bl(a, -.5, .36)) * bl(y, 1.575, .065) - .008 * bl(y, 1.31, .07) + .012 * sm(1.24, 1.12, y); };
