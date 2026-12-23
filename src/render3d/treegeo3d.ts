// 진짜 나무 모양(3D v118): 참나무·소나무를 줄기·가지·잎 한 장까지 코드로 빚음. 가까이(hi)·중간(lo) 두 벌, 먼 곳은 사진판(tree3d).
// 두 벌은 같은 씨앗이라 가지와 잎 뭉치 자리가 같음. 키 약 3 m, 뿌리 y 0.
import * as THREE from 'three';
import { Mold } from './decogeo3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, C = (h: number) => new THREE.Color(h);
const rnd = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const up = V(0, 1, 0);
/** 구 위에 고르게 퍼진 방향 */
const dirOf = (i: number, n: number, s: number) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + s; return V(Math.cos(a) * r, y, Math.sin(a) * r); };

/** 잎 판에 새기는 무늬(셰이더): uv.x -1~1·uv.y 0~1 = 참나무 잔가지(잎 일곱 장), uv.x + 10 = 솔잎 빗살, uv.y < 0 = 잎 아님. 값 x > 0 이면 버림, y 는 밝기 */
export const LEAFCUT = `
float oneLeaf(vec2 p, vec2 a, float g, float L, inout float sh) { p -= a; float c = cos(g), s = sin(g); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y); float t = p.y / L; if (t < 0. || t > 1.) return 1.; float w = .3 * L * sin(3.1416 * pow(t, .8)) * (1. + .3 * sin(t * 21.)) + .004, d = abs(p.x) - w; if (d < 0.) sh = (.72 + .34 * smoothstep(0., .035, abs(p.x))) * (.8 + .3 * t) * (p.x > 0. ? 1.06 : .94); return d; }
vec2 leafCut(vec2 u) { if (u.y < -.5) return vec2(-1., 1.); float sh = 1.;
  if (u.x > 5.) { float x = u.x - 10., a = abs(x), f = fract(u.y * 17. - a * 3.4), e = min(1., (1.06 - u.y) * 2.6) * (.8 + .2 * sin(u.y * 40.)); sh = a < .1 ? .55 : .75 + .5 * a; return vec2(a < .07 || (a < e && f < .62) ? -1. : 1., sh); }
  vec2 p = vec2(u.x * .5, u.y); float d = abs(p.x) - .008; if (u.y > .6) d = 1.; if (d < 0.) sh = .5;
  d = min(d, oneLeaf(p, vec2(0., .02), 1.05, .4, sh)); d = min(d, oneLeaf(p, vec2(0., .06), -1.1, .42, sh)); d = min(d, oneLeaf(p, vec2(0., .24), .9, .44, sh)); d = min(d, oneLeaf(p, vec2(0., .3), -.85, .43, sh)); d = min(d, oneLeaf(p, vec2(0., .46), .55, .42, sh)); d = min(d, oneLeaf(p, vec2(0., .5), -.5, .4, sh)); d = min(d, oneLeaf(p, vec2(0., .56), .02, .44, sh)); return vec2(d, sh); }
`;
class LeafMold extends Mold { uv: number[] = []; leafy() { const n = this.P.length / 3, a = new Float32Array(n * 2).fill(-1); for (let i = 0; i < n * 2; i++) if (this.uv[i] !== undefined) a[i] = this.uv[i]; return this.done().setAttribute('uv', new THREE.BufferAttribute(a, 2)); } }
/** 잎 판 한 장(삼각형 2개): p 밑동, d 뻗는 방향, n 겉 방향(빛은 n 으로 받아 잎 뭉치가 둥글게 보임), w 반너비 */
function blade(m: LeafMold, p: THREE.Vector3, d: THREE.Vector3, n: THREE.Vector3, L: number, w: number, c: THREE.Color, sway: number, pine = 0) {
  const s = d.clone().cross(n).normalize(); for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const k = m.vert(p.clone().addScaledVector(d, L * y).addScaledVector(s, w * x).addScaledVector(n, -.12 * L * y * y), n, c, sway, 0); m.uv[k * 2] = x + pine; m.uv[k * 2 + 1] = y; if (x === 1 && y === 1) m.I.push(k - 3, k - 2, k - 1, k - 2, k, k - 1); }
}
const BARK = C(0x5a4836), BARKD = C(0x2e241a);
const limb = (m: Mold, L: THREE.Vector3[], r0: number, r1: number, hi: boolean, s: number) => m.tube(L, u => r0 + (r1 - r0) * u ** .8, hi ? 7 : 3, hi ? 8 : 5, (u, a) => BARK.clone().lerp(BARKD, .35 + .35 * Math.sin(a * 3 + s + u * 5)), 1, (a, u) => 1 + (hi ? .09 * Math.sin(a * 4 + s + u * 7) : 0));

/** 참나무: 굵고 휜 줄기, 큰 가지 여섯, 잎 뭉치 스물여덟 */
export function oakGeo(seed: number, hi: boolean): THREE.BufferGeometry {
  const m = new LeafMold(), lean = V((rnd(seed, 1) - .5) * .3, 0, (rnd(seed, 2) - .5) * .3), fork = V(lean.x, 1.0, lean.z);
  m.tube([V(0, -.12, 0), V(lean.x * .1, .35, lean.z * .3), V(lean.x * .8, .7, lean.z * .5), fork], u => .17 - .055 * u + .13 * (1 - sm(0, .3, u)) ** 2, hi ? 12 : 5, hi ? 14 : 7, (u, a) => BARK.clone().lerp(BARKD, .3 + .3 * Math.sin(a * 5 + u * 6)), 1, (a, u) => 1 + .08 * Math.sin(a * 5 + seed) * (1.4 - u) + .22 * Math.max(0, Math.cos(a * 4 + seed)) * (1 - sm(0, .25, u)));   // 밑동은 뿌리로 벌어짐
  const N = 28, cen = V(lean.x * 1.4, 1.98, lean.z * 1.4), B: { p: THREE.Vector3; r: number }[] = []; for (let i = 0; i < N; i++) { const d = dirOf(i, N, seed), q = i % 4 === 3 ? .45 : .86 + .22 * rnd(seed, i + 9); if (d.y < -.55) d.y = -.55; B.push({ p: cen.clone().add(V(d.x * .92 * q, d.y * .74 * q, d.z * .92 * q)), r: .33 + .15 * rnd(seed, i + 40) }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + rnd(seed, i + 70), e = cen.clone().add(V(Math.cos(a) * .62, -.12 + .5 * rnd(seed, i + 80), Math.sin(a) * .62)), k = fork.clone().lerp(e, .5).add(V(Math.cos(a) * .1, -.06, Math.sin(a) * .1)); limb(m, [fork.clone().add(V(0, -.08, 0)), k, e], .085, .03, hi, i); if (hi) for (const q of [0, 1]) { const b = B.map(o => o.p).sort((x, y) => x.distanceTo(e) - y.distanceTo(e))[q + 1]; limb(m, [k.clone().lerp(e, .5 + .3 * q), k.clone().lerp(b, .7).add(V(0, .04, 0)), b], .03, .012, false, i * 3 + q); } }
  const lo = C(0x22300f), md = C(0x50702a), tp = C(0x93a852), n = V(0, 0, 0), sph = new THREE.IcosahedronGeometry(1, hi ? 1 : 0), SP = sph.attributes.position;
  B.forEach((b, bi) => { const hue = rnd(seed, bi + 100); { const s0: number[] = []; for (let j = 0; j < SP.count; j++) { n.fromBufferAttribute(SP, j).normalize(); s0.push(m.vert(b.p.clone().addScaledVector(n, b.r * (.5 + .1 * Math.sin(n.x * 7 + bi) * Math.sin(n.z * 6))), n, lo.clone().lerp(md, .55 * sm(-.6, 1, n.y)), .1, 0)); } for (const q of s0) m.I.push(q); }   // 어두운 속: 뒤가 훤히 비치지 않게
    const K = hi ? 270 : 84; for (let i = 0; i < K; i++) { const o = dirOf(i, K, bi * 1.7), far = b.p.clone().addScaledVector(o, b.r).sub(cen); if (far.dot(o) < .12 && i % 5) continue; const R = b.r * (.66 + .46 * rnd(bi * 50 + i, seed)), p = b.p.clone().addScaledVector(o, R), out = far.normalize().lerp(o, .5).normalize();
      const d = V(rnd(i, bi + 3) - .5, rnd(i, bi + 4) - .62, rnd(i, bi + 5) - .5); d.addScaledVector(o, .3 * rnd(i, bi + 12) - d.dot(o)).normalize(); const nn = out.clone().add(V(rnd(i, bi + 6) - .5, rnd(i, bi + 7) - .3, rnd(i, bi + 8) - .5).multiplyScalar(.9)).normalize(), li = sm(-.7, 1, out.y) * .75 + .25 * rnd(i, bi + 9), c = (li < .5 ? lo.clone().lerp(md, li * 2) : md.clone().lerp(tp, li * 2 - 1)); c.r *= .88 + .35 * hue; c.multiplyScalar(.8 + .4 * rnd(i, bi + 10));
      const L = (hi ? .19 : .32) * (.75 + .5 * rnd(i, bi + 11)); blade(m, p, d, nn, L, L * .5, c, .16); } });
  return m.leafy();
}
/** 소나무: 곧은 줄기, 층층이 처진 가지, 바늘잎 다발 */
export function pineGeo(seed: number, hi: boolean): THREE.BufferGeometry {
  const m = new LeafMold(), H = 3.7, T = 13, lx = (rnd(seed, 1) - .5) * .16, at = (y: number) => V(lx * (y / H) ** 2, y, 0); m.tube([V(0, -.12, 0), at(1), at(2.2), at(H - .1)], u => .135 * (1 - u) ** .9 + .012 + .07 * (1 - sm(0, .12, u)), hi ? 14 : 6, hi ? 10 : 6, (u, a) => C(0x5c4330).lerp(C(0x2c2018), .35 + .3 * Math.sin(a * 4 + u * 20)), 1, (a, u) => 1 + .07 * Math.sin(a * 5 + u * 25));
  const lo = C(0x16281a), md = C(0x365a30), tp = C(0x77924e);
  for (let t = 0; t < T; t++) { const f = t / (T - 1), y = .72 + (H - .95) * f ** .92, R = 1.12 * (1 - f) ** .82 + .1, n = Math.max(4, Math.round(8 - 3.6 * f));
    { const k = m.vert(at(y + .2), up, lo, 0, 0), a0 = m.P.length / 3, s = hi ? 12 : 7; for (let j = 0; j <= s; j++) { const a = j / s * PI * 2, r = R * (.62 + .16 * Math.sin(a * n + t)); m.vert(at(y - .1 - .13 * R).add(V(Math.cos(a) * r, 0, Math.sin(a) * r)), V(Math.cos(a), .7, Math.sin(a)).normalize(), lo, .05, 0); } for (let j = 0; j < s; j++) m.I.push(k, a0 + j + 1, a0 + j); }   // 어두운 속
    for (let b = 0; b < n; b++) { const a = b / n * PI * 2 + t * 1.1 + rnd(seed + t, b) * .5, o = V(Math.cos(a), 0, Math.sin(a)), s = V(-o.z, 0, o.x), L = R * (.82 + .34 * rnd(seed + t, b + 20)), dr = .3 + .1 * rnd(seed + t, b + 30), p = (u: number) => at(y).add(o.clone().multiplyScalar(L * u)).add(V(0, L * (.12 * u - dr * u * u + .1 * u ** 5), 0)); if (hi) limb(m, [p(0), p(.5), p(.95)], .022 * (1.2 - f * .6), .006, false, b);
      const K = hi ? Math.round(9 + 13 * (1 - f)) : Math.round(4 + 4 * (1 - f)), tn = rnd(seed + t, b + 40); for (let i = 0; i < K; i++) { const u = .16 + .84 * (i + .5) / K, q = p(u), tan = p(Math.min(1, u + .02)).sub(p(u - .02)).normalize(); for (const k of [-1, 1, 0]) { if (k === 0 && i % 2) continue; const w = (hi ? .26 : .36) * (1 - .55 * u) * (.75 + .5 * rnd(t * 40 + i, b * 3 + k)) * (.55 + .45 * R), d = s.clone().multiplyScalar(k * (.95 - .35 * u)).addScaledVector(tan, .55 + .5 * u + (k ? 0 : .6)).add(V(0, k ? -.2 - .12 * rnd(i, b) : .3, 0)).normalize(), nn = up.clone().addScaledVector(o, .7).addScaledVector(s, k * .35).add(V(rnd(i, t) - .5, 0, rnd(i, b + t) - .5).multiplyScalar(.5)).normalize(), c = lo.clone().lerp(md, sm(0, .5, u)).lerp(tp, sm(.45, 1.05, u) * (.4 + .5 * rnd(t * 9 + i, b))); c.g *= .92 + .16 * tn; blade(m, q, d, nn, w + .05, (hi ? .042 : .07), c, .1 * u, 10); } } } }
  for (let i = 0; i < 5; i++) { const a = i * 1.257; blade(m, at(H - .28), V(Math.cos(a) * .28, 1, Math.sin(a) * .28).normalize(), V(Math.cos(a), .4, Math.sin(a)).normalize(), .34, .05, md, .1, 10); }
  return m.leafy();
}
/** 나무 색: 지역마다 잎 빛깔(가을 들, 번개 고개는 누런 잎) */
export const TREE_HUE: Record<number, [number, number, number]> = { 2: [.72, .8, .82], 3: [.95, .88, .75], 35: [1.9, 1.02, .5], 43: [.8, .86, .95], 45: [1.45, 1.08, .6] };
