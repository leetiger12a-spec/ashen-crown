// 변신 전용 몸 공통(201): 재질 하나(fmSkin)와 깎는 도구. 사냥터 몬스터와 몸을 나눠 쓰지 않음(사용자 12-25 "색만 바꾼다고 변신인가").
// 몸마다 뼈 자리·체형·동작이 다르고, 색은 조각에 구워 둠. 뼈 이름 16개는 코드 기사와 같아 Mixamo 동작을 옮겨 입힐 수 있고, 꼬리·날개·턱 뼈를 뒤에 더함.
import * as THREE from 'three';
import { chain, NOISE, BUMP, VOR } from './see3d.ts';
import { BI, KBONES, sm, bell, type Forge, type Mt, type W } from './knight3d.ts';
import { weld } from './cloth3d.ts';
import type { MobAct } from './mob3d.ts';

export type P3 = THREE.Vector3; export type Bn = typeof KBONES;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, T2 = PI * 2, LR = ['L', 'R'] as const, sg = (s: string) => (s === 'L' ? 1 : -1);
/** 종류: 0 판금 1 장식 쇠 2 천(aQ 가로 -1~1, 세로 0~1) 3 가죽 4 뿔·뼈·발톱 5 어둠 6 깃(aQ 가로 -1~1, 세로 0~1) 7 날개막(aQ 살 사이 0~1, 뿌리→끝 0~1) 8 빛 9 갈라져 속이 타는 살(aQ.x 달아오름 0~1) 10 비늘(aQ.x 배 쪽 0~1, y 비늘 크기) 11 갈기 12 불길(aQ 가로 -1~1, 세로 0~1) */
export const K = { plate: 0, trim: 1, cloth: 2, hide: 3, horn: 4, dark: 5, vane: 6, film: 7, light: 8, magma: 9, scale: 10, mane: 11, fire: 12 };
export const LIGHT: Mt = [0xffffff, 0, .4, 8], DARK: Mt = [0x050506, 0, 1, 5];
/** 뼈 등록: 기사 뼈 16개 뒤에 더한 것은 그 순서가 번호 */
export const reg = (B: Bn) => { B.forEach((b, i) => { if (!BI.has(b[0])) BI.set(b[0], i); else if (BI.get(b[0]) !== i) throw new Error('다른 몸이 쓰는 뼈 이름: ' + b[0]); }); return B; };
export const jOf = (B: Bn) => Object.fromEntries(B.map(b => [b[0], V(b[2], b[3], b[4])])) as Record<string, P3>;
/** 이음매 없는 판(촘촘함 D) */
export const gridOf = (F: Forge, D: number) => (f: (u: number, v: number) => P3, nu: number, nv: number, m: Mt, w: W, o: Parameters<Forge['grid']>[6] = {}) => { F.grid(f, Math.max(2, Math.round(nu * D)), Math.max(2, Math.round(nv * D)), false, m, w, o); weld(F.L.at(-1)!); };
/** 두께 있는 비늘·갑옷 조각: 자리 c, 바깥 n, 끝 쪽 d, 길이 l, 너비 w. 끝이 뾰족하고 가운데가 솟음 */
export function plate(F: Forge, c: P3, n: P3, d: P3, l: number, w: number, m: Mt, b: W, o: { lift?: number; ridge?: number; tip?: number; nu?: number; nv?: number; curl?: number } = {}) {
  const N = n.clone().normalize(), D = d.clone().addScaledVector(N, -d.dot(N)).normalize(), S = D.clone().cross(N), tip = o.tip ?? 1.6;
  F.grid((u, v) => { const x = u * 2 - 1, q = w * Math.sqrt(Math.max(0, 1 - v ** tip)) * (.72 + .28 * Math.sin(Math.min(1, v * 1.7) * PI)); return c.clone().addScaledVector(D, (v - .12) * l).addScaledVector(S, x * q).addScaledVector(N, (o.lift ?? .012) * sm(-.05, .5, v) + (o.ridge ?? .3) * w * (1 - Math.abs(x) ** 1.5) * (1 - .55 * v) - (o.curl ?? 0) * v * v * l); }, o.nu ?? 6, o.nv ?? 6, false, m, b, { out: N, q: (u, v) => [u * 2 - 1, v], shade: (u, v) => .5 + .5 * sm(0, .55, v) - .12 * Math.abs(u * 2 - 1) });
}
/** 휜 뿔·발톱: 마디 rib */
export const horn = (F: Forge, P: P3[], r: number, m: Mt, w: W, n = 40, rs = 12, rib = 0, pw = 1.15) => F.tube(P, u => r * (1 - .97 * u ** pw) * (1 + rib * (1 - u) * Math.abs(Math.sin(u * 40)) ** .6), m, w, n, rs);

export type FmU = { uGl: { value: THREE.Color }; uPl: { value: THREE.Color }; uTr: { value: THREE.Color }; uPt: { value: number }; uSf: { value: number } };
/** 재질. uSf: 제 빛깔로 은은히 밝은 정도(어두운 몸이 그늘에 묻히지 않게). uPl·uTr 은 그리지 않고 변신 연출(morph3d)이 겉·장식 빛깔로 읽음 */
export function fmSkin(m: THREE.MeshStandardMaterial): FmU {
  const u: FmU = { uGl: { value: new THREE.Color() }, uPl: { value: new THREE.Color() }, uTr: { value: new THREE.Color() }, uPt: { value: 0 }, uSf: { value: 0 } };
  chain(m, 'form1', s => {
    s.uniforms.uGl = u.uGl; s.uniforms.uPt = u.uPt; s.uniforms.uSf = u.uSf;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 1.9 + position.y * 4. + position.x * 5.) * .024, 0., sin(uPt * 2.3 + position.y * 5. + position.x * 7.) * .036);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uGl; uniform float uPt, uSf; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE + VOR)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo, c = vC; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); kMe = vM.x; kRo = vM.y; gH = 0.; vec3 g2 = uGl * sqrt(uGl);
    float a = n3(p * 9.), g = fm > .05 ? mix(.5, n3(p * 34.), fm) : .5;
    if (k < 1.5) { float dt = smoothstep(.42, .72, (1. - a) * .6 + g * .4); c *= .74 + a * .4 + (g - .5) * .16; c *= 1. - dt * .34; kRo = clamp(kRo + dt * .2 + (a - .5) * .16, .12, 1.); gH = (g - .5) * .0022 * fm; }
    else if (k < 2.5) { float th = sin(vQ.x * 240.) * sin(vQ.y * 300.); if (!gl_FrontFacing) c *= .55; c *= .78 + a * .36 + (g - .5) * .2; gH = (g - .5) * .002 * fm; }
    else if (k < 3.5) { c *= .7 + a * .5 + (g - .5) * .3; gH = (g - .5) * .003 * fm; }
    else if (k < 4.5) { float l = n3(p * vec3(60., 16., 60.)); c *= .62 + .5 * a + (l - .5) * .5 * fm; gH = (l - .5) * .002 * fm; }
    else if (k < 5.5) { c *= .5; }
    else if (k < 6.5) { float x = vQ.x, y = vQ.y, b = sin((y * 9. - abs(x) * 2.6) * 26.), sh = 1. - smoothstep(.03, .09, abs(x)); c *= .86 + .12 * b * fm + .1 * a; c = mix(c, vC * 1.22, sh * .6); c *= 1. - .22 * smoothstep(.55, 1., abs(x)); { float tp = smoothstep(.4, 1., y) * vM.x; c = mix(c, c * (uGl * .9 + .1), tp * .55); kE = g2 * tp * tp * .42; } kMe = 0.; gH = b * .0007 * fm; }
    else if (k < 7.5) { float e = min(vQ.x, 1. - vQ.x), v = vQ.y, n = n3(vec3(vQ.x * 7., v * 9., 2.)), w = abs(n3(vec3(vQ.x * 9. + n * 1.5, v * 6., 7.)) - .5), vn = 1. - smoothstep(.0, .05, w), hot = smoothstep(.1, 1., v) * (.55 + .45 * n3(vec3(vQ.x * 4., v * 5. - uPt * .5, uPt * .2))); c *= .55 + .6 * n; c = mix(c, c * .4, vn * .6); kE = g2 * (hot * .34 * smoothstep(0., .22, e) + vn * .3 * hot + .22 * smoothstep(.93, 1., v)); }
    else if (k < 8.5) { c = vec3(0.); kE = g2 * vC * (1.2 + .3 * sin(uPt * 2.2 + p.y * 5.)); }
    else if (k < 9.5) { vec3 q = p + (n3(p * 7.) - .5) * .09; vec2 f = vor(q * 10.5), f2 = vor(p * 31. + 9.); float e = f.y - f.x, h = clamp(vQ.x + (a - .5) * .7 * step(.02, vQ.x), 0., 1.), w = .015 + .085 * h, cr = (1. - smoothstep(w * .15, w, e)) * smoothstep(.16, .5, h), t = .72 + .28 * sin(uPt * 1.6 + a * 9.); c *= .62 + .55 * f2.x + (g - .5) * .35; c *= 1. - .45 * (1. - smoothstep(0., .13, e)); kE = mix(g2, vec3(1.5, .95, .35) * (uGl.r + .1), cr * .4 * h) * cr * 1.45 * t + g2 * (1. - smoothstep(0., .3, e)) * h * h * .3; gH = min(e, .3) * .02 * fm + (f2.y - f2.x) * .0025 * fm; }
    else if (k < 10.5) { float s = 1. / max(.012, vQ.y); vec2 f = vor(p * vec3(s, s * .8, s)); float e = f.y - f.x, b = vQ.x; c *= .5 + .62 * smoothstep(0., .5, e) + (a - .5) * .4; c += vC * .4 * smoothstep(.45, .1, f.x) * (1. - b); kRo = clamp(vM.y + .25 * smoothstep(.2, 0., e) - .06, .3, 1.); kRo = mix(.62, kRo, fm); gH = min(e, .45) * .02 * fm * max(.012, vQ.y) * 40.; }
    else if (k < 11.5) { float l = n3(vec3(vQ.x * 9., vQ.y * 1.5, 4.)); c *= .5 + l * .8 + .3 * vQ.y; gH = (l - .5) * .004 * fm; }
    else { float y = vQ.y, x = abs(vQ.x), n = n3(vec3(vQ.x * 3.5 + sin(y * 7. - uPt * 3.) * .3 + p.x * 3., y * 3.6 - uPt * 2.4, uPt * .5 + p.z * 4.)) * .64 + n3(vec3(vQ.x * 9., y * 9. - uPt * 4.4, 5. + p.x * 5.)) * .36, h = 1.02 - x * 1.05 + (n - .5) * 2.1 - .85 * y * y; if (h < .4) discard; float hot = smoothstep(.4, 1.15, h); c = vec3(0.); kE = mix(g2 * .8, mix(uGl, vec3(1., .9, .6), .45), hot) * (.7 + hot * .9); }
    kE += c * uSf; diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + (uGl * .12 + vec3(.06, .07, .09)) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);');
  });
  return u;
}
/** 깎은 뒤 머리 고치기: 뼈 bs 의 무게만큼 관절 c 둘레로 rx 기울이고 k 배 키움 */
export function warp(g: THREE.BufferGeometry, bs: string[], c: P3, rx: number, k = 1): THREE.BufferGeometry {
  const A = g.attributes, P = A.position, N = A.normal, I = A.skinIndex, Q = A.skinWeight, v = V(0, 0, 0), X = V(1, 0, 0), hi = bs.map(b => BI.get(b)!);
  for (let i = 0; i < P.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (hi.includes(I.getComponent(i, j))) w += Q.getComponent(i, j); if (w < .001) continue; v.fromBufferAttribute(P, i).sub(c).applyAxisAngle(X, rx * w).multiplyScalar(1 + (k - 1) * w).add(c); P.setXYZ(i, v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyAxisAngle(X, rx * w); N.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
/** 옮긴 동작에 더한 뼈(꼬리·날개·턱)의 움직임을 붙임. f(t 0~1) → 뼈마다 오일러각 */
export function addTracks(c: THREE.AnimationClip, bones: string[], f: (t: number) => Record<string, [number, number, number]>, n = 24): THREE.AnimationClip {
  const ts = Array.from({ length: n + 1 }, (_, i) => i / n * c.duration), q = new THREE.Quaternion(), e = new THREE.Euler(), P = ts.map((_, i) => f(i / n));
  for (const b of bones) { const v: number[] = []; for (const p of P) { const a = p[b] ?? [0, 0, 0]; q.setFromEuler(e.set(a[0], a[1], a[2])); v.push(q.x, q.y, q.z, q.w); } c.tracks.push(new THREE.QuaternionKeyframeTrack(b + '.quaternion', ts, v)); }
  return c;
}
/** 변신 몸 하나. k 크기, calm 서 있기를 옮긴 동작의 앞쪽 [비율]만 [초] 동안 오감, own 코드 동작, ground 코드 동작의 발을 땅에 붙임, lift 땅에서 띄움 */
export interface Body { B: Bn; look: { plate: number; trim: number; glow: number; self: number }; k: number; own?: () => Record<MobAct, THREE.AnimationClip>; roar?: () => THREE.AnimationClip; ground?: boolean; move?: (k: string) => (t: number) => Record<string, [number, number, number]>; up?: (k: string) => Record<string, number>; calm?: [number, number]; foot: [number, number]; /** 망토 너비(아우라 윤곽. 1 온 망토) */ cape?: number; /** 235 손에 드는 것이 칼이 아닌 몸 */ hold?: 'bow' | 'staff'; /** 235 드러난 얼굴: 투구를 벗은 주인공의 얼굴(face3d)을 [직업, 크기 배율, 위아래, 앞뒤]로 씌움 */ face?: [string, number, number, number]; }
export { sm, bell, KBONES };
