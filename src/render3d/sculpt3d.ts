// 살 조각 도구(3D v96): 몸을 관 여러 개로 꽂지 않고 한 덩어리로 깎음. 근육·뼈·힘줄을 부드럽게 이어 붙이고(add) 눈구멍·입·주름을 파낸(cut) 거리장을
// 고른 격자로 떠서(surface nets) 이음매 없는 살갗 한 장을 만듦. 접힌 자리 그늘과 뼈 무게도 같은 거리장에서 구함.
import * as THREE from 'three';
import { bone, type Mt, type W } from './knight3d.ts';

type P3 = THREE.Vector3; type A3 = [number, number, number];
interface Prim { cut: boolean; k: number; w?: W; c: P3; R: number; m?: number[]; r?: A3; s?: Float64Array[] }
const EX = 14;   // 뼈 무게가 섞이는 폭(mm)

/** 거리(부품 하나). 타원체 또는 굵기가 변하는 마디들 */
function dist(q: Prim, segs: Float64Array[] | undefined, x: number, y: number, z: number) {
  if (q.r) {
    const m = q.m!, r = q.r; x -= q.c.x; y -= q.c.y; z -= q.c.z; const a = (m[0] * x + m[1] * y + m[2] * z) / r[0], b = (m[3] * x + m[4] * y + m[5] * z) / r[1], c = (m[6] * x + m[7] * y + m[8] * z) / r[2], k0 = Math.sqrt(a * a + b * b + c * c), aa = a / r[0], bb = b / r[1], cc = c / r[2], k1 = Math.sqrt(aa * aa + bb * bb + cc * cc);
    return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
  }
  let d = 9; for (const s of segs!) { const px = x - s[0], py = y - s[1], pz = z - s[2]; let t = (px * s[3] + py * s[4] + pz * s[5]) * s[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - s[3] * t, ey = py - s[4] * t, ez = pz - s[5] * t, e = Math.sqrt(ex * ex + ey * ey + ez * ez) - s[7] - s[8] * t; if (e < d) d = e; }
  return d;
}
type Act = { q: Prim; s?: Float64Array[] }[];
function field(L: Act, x: number, y: number, z: number) {
  let d = 1; for (const { q, s } of L) { const e = dist(q, s, x, y, z), k = q.k; if (q.cut) { const n = -e, h = k - Math.abs(d - n); d = Math.max(d, n) + (h > 0 ? h * h / k * .25 : 0); } else { const h = k - Math.abs(d - e); d = Math.min(d, e) - (h > 0 ? h * h / k * .25 : 0); } }
  return d;
}
export interface Paint { q?: [number, number]; shade?: number; tint?: number; sway?: number }
export class Sculpt {
  private L: Prim[] = [];
  private el(cut: boolean, c: A3 | P3, r: A3, k: number, w?: W, rot: A3 = [0, 0, 0], ax?: P3) {
    const p = Array.isArray(c) ? new THREE.Vector3(...c) : c.clone(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)); if (ax) q.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax));
    const e = new THREE.Matrix4().makeRotationFromQuaternion(q).elements; this.L.push({ cut, k, w, c: p, R: Math.max(...r), r, m: [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]] }); return this;
  }
  /** 덩이 붙이기: 자리, 반지름 셋, 번지는 폭 k */
  add(c: A3 | P3, r: A3, k: number, w?: W, rot?: A3) { return this.el(false, c, r, k, w, rot); }
  cut(c: A3 | P3, r: A3, k: number, rot?: A3) { return this.el(true, c, r, k, undefined, rot); }
  /** a 에서 b 로 뻗은 근육(방추형). flat: 두께 비, tw: 축 둘레로 돌림 */
  mus(a: P3, b: P3, r: number, k: number, w?: W, flat = 1, tw = 0) { const d = b.clone().sub(a), l = d.length(); return this.el(false, a.clone().lerp(b, .5), [r, l * .56, r * flat], k, w, [0, tw, 0], d.normalize()); }
  /** 굵기가 변하는 줄기(뼈·힘줄·주름·손가락). n: 마디 수 */
  rod(P: P3[], r: (u: number) => number, k: number, w?: W, n = 8, cut = false) {
    const cv = P.length > 2 ? new THREE.CatmullRomCurve3(P) : new THREE.LineCurve3(P[0], P[1]), s: Float64Array[] = [], pt = Array.from({ length: n + 1 }, (_, i) => cv.getPointAt(i / n)), c = new THREE.Vector3(); for (const p of pt) c.addScaledVector(p, 1 / (n + 1));
    for (let i = 0; i < n; i++) { const a = pt[i], b = pt[i + 1], d = b.clone().sub(a), r0 = r(i / n), r1 = r((i + 1) / n); s.push(new Float64Array([a.x, a.y, a.z, d.x, d.y, d.z, 1 / Math.max(1e-12, d.lengthSq()), r0, r1 - r0])); }
    this.L.push({ cut, k, w, c, R: Math.max(...pt.map((p, i) => p.distanceTo(c) + r(i / n))), s }); return this;
  }
  groove(P: P3[], r: (u: number) => number, k: number, n = 8) { return this.rod(P, r, k, undefined, n, true); }
  /** 상자 근처에서만 쓸 부품 고르기 */
  private near(c: P3, R: number): Act {
    const o: Act = []; for (const q of this.L) { const lim = R + q.k; if (q.c.distanceTo(c) - q.R > lim) continue; if (!q.s) { o.push({ q }); continue; } const s = q.s.filter(e => { const px = c.x - e[0], py = c.y - e[1], pz = c.z - e[2]; const t = Math.min(1, Math.max(0, (px * e[3] + py * e[4] + pz * e[5]) * e[6])); return Math.hypot(px - e[3] * t, py - e[4] * t, pz - e[5] * t) - Math.max(e[7], e[7] + e[8]) < lim; }); if (s.length) o.push({ q, s }); }
    return o;
  }
  /** 밖(p)에서 d 쪽으로 나아가다 살갗에 닿는 자리(비늘·사마귀·가시를 붙일 곳) */
  hit(p: P3, d: P3, e = 0) { const L: Act = this.L.map(q => ({ q, s: q.s })), o = p.clone(), v = d.clone().normalize(); for (let i = 0; i < 60; i++) { const f = field(L, o.x, o.y, o.z); if (f < .0006) break; o.addScaledVector(v, Math.min(.05, f * .85)); } return o.addScaledVector(v, -e); }
  /** 살갗 뜨기. h 칸 크기(m), box 범위, skip 촘촘히 따로 뜨는 상자들(lap 칸씩 겹침) */
  mesh(h: number, box: THREE.Box3, m: Mt, paint?: (p: P3, n: P3) => Paint, skip: THREE.Box3[] = [], lap = 1.2) {
    const B = 8, nx = Math.ceil((box.max.x - box.min.x) / h / B) * B, ny = Math.ceil((box.max.y - box.min.y) / h / B) * B, nz = Math.ceil((box.max.z - box.min.z) / h / B) * B, X = nx + 1, Y = ny + 1, o = box.min, F = new Float32Array(X * Y * (nz + 1)).fill(1), id = (i: number, j: number, k: number) => i + X * (j + Y * k), half = B * h * .5, diag = half * Math.sqrt(3), c = new THREE.Vector3(), live: [number, number, number, Act][] = [], sk = skip.map(b => b.clone().expandByScalar(-lap * h));
    for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
      c.set(o.x + bi * h + half, o.y + bj * h + half, o.z + bk * h + half); if (sk.some(b => b.min.x < c.x - half && b.max.x > c.x + half && b.min.y < c.y - half && b.max.y > c.y + half && b.min.z < c.z - half && b.max.z > c.z + half)) continue;
      const L = this.near(c, diag * 1.15 + .012), v = L.length ? field(L, c.x, c.y, c.z) : 1, far = v > diag * 1.7 + .02 || v < -diag * 1.7 - .05;
      if (!far) live.push([bi, bj, bk, L]);
      for (let k = bk; k <= bk + B; k++) for (let j = bj; j <= bj + B; j++) for (let i = bi; i <= bi + B; i++) { const q = id(i, j, k); if (far) { if (F[q] === 1 && v < 0) F[q] = -1; } else F[q] = field(L, o.x + i * h, o.y + j * h, o.z + k * h); }
    }
    const vi = new Int32Array(F.length).fill(-1), P: number[] = [], N: number[] = [], C: number[] = [], M: number[] = [], Q: number[] = [], SI: number[] = [], SW: number[] = [], I: number[] = [], base = new THREE.Color(m[0]), p = new THREE.Vector3(), n = new THREE.Vector3(), mix = new Map<string, number>(), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v8 = new Float64Array(8);
    for (const [bi, bj, bk] of live) {
      c.set(o.x + bi * h + half, o.y + bj * h + half, o.z + bk * h + half); let W2: Act | null = null;
      for (let k = bk; k < bk + B; k++) for (let j = bj; j < bj + B; j++) for (let i = bi; i < bi + B; i++) {
        let s = 0; for (let q = 0; q < 8; q++) { v8[q] = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v8[q] < 0) s |= 1 << q; } if (s === 0 || s === 255) continue;
        let x = 0, y = 0, z = 0, t = 0; for (const [a, b] of E) if ((s >> a & 1) !== (s >> b & 1)) { const f = v8[a] / (v8[a] - v8[b]); x += (a & 1) + ((b & 1) - (a & 1)) * f; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * f; z += (a >> 2) + ((b >> 2) - (a >> 2)) * f; t++; }
        p.set(o.x + (i + x / t) * h, o.y + (j + y / t) * h, o.z + (k + z / t) * h); if (sk.some(b => b.containsPoint(p))) continue;
        const L = W2 ??= this.near(c, diag + .13), e = h * .45, g = () => { n.set(field(L, p.x + e, p.y, p.z) - field(L, p.x - e, p.y, p.z), field(L, p.x, p.y + e, p.z) - field(L, p.x, p.y - e, p.z), field(L, p.x, p.y, p.z + e) - field(L, p.x, p.y, p.z - e)); return n.length() / (2 * e); };
        const gl = g(); if (gl > .2) { n.normalize(); p.addScaledVector(n, -THREE.MathUtils.clamp(field(L, p.x, p.y, p.z) / gl, -h * .6, h * .6)); g(); } n.normalize();
        let oc = 0; for (const [d, w] of [[.009, .3], [.028, .35], [.08, .35]]) oc += w * THREE.MathUtils.clamp(1 - field(L, p.x + n.x * d, p.y + n.y * d, p.z + n.z * d) / d, 0, 1);   // 접힌 자리 그늘
        const pt = paint?.(p, n) ?? {}, sh = (1 - .82 * oc) * (pt.shade ?? 1), q = pt.q ?? [0, 0]; if (pt.tint !== undefined) base.setHex(pt.tint); else base.setHex(m[0]);
        vi[id(i, j, k)] = P.length / 3; P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C.push(base.r * sh, base.g * sh, base.b * sh); M.push(m[1], m[2], m[3], pt.sway ?? 0); Q.push(q[0], q[1]);
        mix.clear(); let near = 9; const ds = L.map(({ q: a, s: b }) => { const dd = a.w && !a.cut ? Math.abs(dist(a, b, p.x, p.y, p.z)) : 9; if (dd < near) near = dd; return dd; });
        L.forEach(({ q: a }, ix) => { if (ds[ix] >= near + .09 || !a.w) return; const wt = Math.exp(-(ds[ix] - near) * 1000 / EX); for (const [b, u] of typeof a.w === 'function' ? a.w(p) : a.w) if (u > 0) mix.set(b, (mix.get(b) ?? 0) + u * wt); });
        const top = [...mix].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, b) => a + b[1], 0) || 1; for (let a = 0; a < 4; a++) { SI.push(top[a] ? bone(top[a][0]) : 0); SW.push(top[a] ? top[a][1] / sum : 0); }
      }
    }
    for (const [bi, bj, bk] of live) for (let k = bk; k < bk + B; k++) for (let j = bj; j < bj + B; j++) for (let i = bi; i < bi + B; i++) {
      const a = F[id(i, j, k)] < 0, quad = (A: number, Bq: number, Cq: number, D: number) => { if (A < 0 || Bq < 0 || Cq < 0 || D < 0) return; if (a) I.push(A, Bq, Cq, A, Cq, D); else I.push(A, Cq, Bq, A, D, Cq); };
      if (j && k && a !== F[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)]);
      if (i && k && a !== F[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)]);
      if (i && j && a !== F[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)]);
    }
    const g = new THREE.BufferGeometry(), at = (nm: string, a: number[], s: number) => g.setAttribute(nm, new THREE.Float32BufferAttribute(a, s)); at('position', P, 3); at('normal', N, 3); at('aC', C, 3); at('aM', M, 4); at('aQ', Q, 2); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); at('skinWeight', SW, 4); g.setIndex(I); return g;
  }
}
export const bx = (c: A3 | P3, r: A3) => { const p = Array.isArray(c) ? new THREE.Vector3(...c) : c; return new THREE.Box3(new THREE.Vector3(p.x - r[0], p.y - r[1], p.z - r[2]), new THREE.Vector3(p.x + r[0], p.y + r[1], p.z + r[2])); };
