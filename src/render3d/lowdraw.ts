// 그림자·가림 윤곽·작게 보이는 몸은 가벼운 면으로 그리기(3D v119). 몸(약 10만 면)을 본체·그림자·윤곽으로 거듭 그려 화면의 절반이 넘던 것을 줄임.
// 같은 꼭짓점을 그대로 쓰고, 면 목록 뒤에 줄인 면 목록 둘을 이어 붙여 그릴 때만 그 구간을 씀(drawRange).
// 화면에서 한 점(픽셀)보다 작은 칸끼리만 합치므로 눈에 보이는 모양은 같음. 가까이 크게 보일 때는 원래 면.
import * as THREE from 'three';
import { furry } from './fur3d.ts';

export const LOW = { min: 5000, low: 44, mid: 130, fur: 70, tiny: 34, tinyPx: 120, /** 가볍게(189): 화면에서 light 배만큼 작게 보이는 것으로 치고 고름. 보통은 1 */ light: 1, lowPx: 52, nano: 26 };
/** 가볍게 화질: 가까이 크게 보이는 몸은 그대로, 작은 몸은 더 일찍 줄인 면으로 */
export const setLight = (on: boolean) => { LOW.light = on ? .62 : 1; };   // low·mid: 키를 몇 칸으로 나눠 합치는지. low 44 = 그림자 지도 두 점쯤
const find = (u: Int32Array, a: number) => { while (u[a] !== a) { u[a] = u[u[a]]; a = u[a]; } return a; };
/** 이어진 조각 번호(서로 다른 재질 조각이 한 점으로 합쳐져 색이 번지지 않게) */
function parts(n: number, idx: ArrayLike<number>): Int32Array { const u = new Int32Array(n); for (let i = 0; i < n; i++) u[i] = i; for (let i = 0; i < idx.length; i += 3) { const a = find(u, idx[i]), b = find(u, idx[i + 1]); if (a !== b) u[b] = a; const c = find(u, idx[i + 2]), d = find(u, a); if (c !== d) u[c] = d; } for (let i = 0; i < n; i++) u[i] = find(u, i); return u; }
/** 꼭짓점을 칸마다 대표 하나로 모은 면 목록. split = 이어진 조각끼리만 합침 */
export function clusterIndex(pos: ArrayLike<number>, idx: ArrayLike<number>, cells: number, split = false): Uint32Array {
  const n = pos.length / 3; let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const k = cells / (Math.max(y1 - y0, x1 - x0) || 1), U = split ? parts(n, idx) : null, bits = 1 << Math.ceil(Math.log2(n * 2 + 2)), mask = bits - 1, tab = new Int32Array(bits).fill(-1), of = new Int32Array(n), qx = new Int32Array(n), qy = new Int32Array(n), qz = new Int32Array(n);
  const used = new Uint8Array(n); for (let i = 0; i < idx.length; i++) used[idx[i]] = 1;   // 이 목록이 쓰는 점끼리만(다른 재질의 점을 대표로 삼으면 색이 튐)
  for (let i = 0; i < n; i++) { if (!used[i]) continue; const x = qx[i] = Math.round(pos[i * 3] * k), y = qy[i] = Math.round(pos[i * 3 + 1] * k), z = qz[i] = Math.round(pos[i * 3 + 2] * k), p = U ? U[i] : 0; let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(p, 2654435761)) & mask; for (;;) { const r = tab[h]; if (r < 0) { tab[h] = i; of[i] = i; break; } if (qx[r] === x && qy[r] === y && qz[r] === z && (!U || U[r] === p)) { of[i] = r; break; } h = (h + 1) & mask; } }
  const out = new Uint32Array(idx.length); let m = 0; const tb = 1 << Math.ceil(Math.log2(idx.length / 3 * 2 + 2)), tm = tb - 1, seen = new Int32Array(tb).fill(-1);
  for (let i = 0; i < idx.length; i += 3) { let a = of[idx[i]], b = of[idx[i + 1]], c = of[idx[i + 2]]; if (a === b || b === c || a === c) continue; if (b < a && b < c) { const t = a; a = b; b = c; c = t; } else if (c < a && c < b) { const t = a; a = c; c = b; b = t; }
    let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & tm, dup = false; for (;;) { const r = seen[h]; if (r < 0) { seen[h] = m; break; } if (out[r] === a && out[r + 1] === b && out[r + 2] === c) { dup = true; break; } h = (h + 1) & tm; } if (dup) continue; out[m++] = a; out[m++] = b; out[m++] = c; }
  return out.slice(0, m);
}
export interface Low { full: number; mid: [number, number]; low: [number, number]; /** 가볍게 화질에서 작게 보일 때(재질끼리 안 섞음) */ nano: [number, number]; tall: number; cy: number }
const wait = new Set<THREE.BufferGeometry>();
/** 줄인 면 목록 둘을 이어 붙임(한 번만) */
export function addLow(g: THREE.BufferGeometry): Low | null {
  if (g.userData.low !== undefined) return g.userData.low as Low | null; const ix = g.index; if (!ix || g.userData.fur || g.groups.length || ix.count / 3 < LOW.min || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return (g.userData.low = null);
  const P = g.attributes.position.array, F = ix.count, L = clusterIndex(P, ix.array, LOW.low), M = F / 3 > 14000 ? clusterIndex(P, ix.array, LOW.mid, true) : null, m = M && M.length < F * .8 ? M : null; if (L.length > F * .7) return (g.userData.low = null);
  const N = clusterIndex(P, ix.array, LOW.low, true), ne = F + L.length + (m?.length ?? 0), A = new Uint32Array(ne + N.length); A.set(ix.array); A.set(L, F); if (m) A.set(m, F + L.length); A.set(N, ne); g.setIndex(new THREE.BufferAttribute(A, 1)); g.setDrawRange(0, F); g.boundingBox ?? g.computeBoundingBox(); const b = g.boundingBox!;
  return (g.userData.low = { full: F, low: pair(F, L.length), mid: m ? pair(F + L.length, m.length) : pair(0, F), nano: pair(ne, N.length), tall: Math.max(b.max.y - b.min.y, b.max.x - b.min.x), cy: (b.max.y + b.min.y) / 2 });
}
/** 털 짐승(fur3d): 면 목록 뒤에 [가벼운 살갗][줄인 살갗][줄인 털 겹 넷]을 붙임. far = 멀리서 그릴 구간, low = 그림자·윤곽 */
export interface Fur { skin: number; one: number; n: number; far?: [number, number]; low?: [number, number]; /** 화면에서 LOW.tinyPx 보다 작을 때 */ tiny?: [number, number]; /** 가볍게 화질에서 작게 보일 때(189) */ nano?: [number, number]; tall?: number }
export function addFurLow(g: THREE.BufferGeometry) {
  const f = g.userData.fur as Fur, I = g.index!.array, P = g.attributes.position.array, S = I.slice(0, f.skin), a = clusterIndex(P, S, LOW.low), b = clusterIndex(P, S, LOW.fur, true), h = Array.from({ length: Math.min(4, f.n) }, (_, l) => clusterIndex(P, I.slice(f.skin + f.one * l, f.skin + f.one * (l + 1)), LOW.low)), H = h.reduce((q, x) => q + x.length, 0), A = new Uint32Array(I.length + a.length + b.length + H); A.set(I); A.set(a, I.length); A.set(b, I.length + a.length); let e = I.length + a.length + b.length; for (const x of h) { A.set(x, e); e += x.length; }
  const T = [clusterIndex(P, S, LOW.low, true), ...[0, 2, 3].filter(l => l < f.n).map(l => clusterIndex(P, I.slice(f.skin + f.one * l, f.skin + f.one * (l + 1)), LOW.tiny))], tn = T.reduce((q, x) => q + x.length, 0);
  const N = [clusterIndex(P, S, LOW.nano, true), ...[0, 2].filter(l => l < f.n).map(l => clusterIndex(P, I.slice(f.skin + f.one * l, f.skin + f.one * (l + 1)), LOW.nano))], nn = N.reduce((q, x) => q + x.length, 0), B = new Uint32Array(e + tn + nn); B.set(A); let o = e; for (const x of [...T, ...N]) { B.set(x, o); o += x.length; }
  g.boundingBox ?? g.computeBoundingBox(); const bb = g.boundingBox!; f.tall = Math.max(bb.max.y - bb.min.y, bb.max.x - bb.min.x, bb.max.z - bb.min.z); f.tiny = pair(e, tn); f.nano = pair(e + tn, nn);
  f.low = pair(I.length, a.length); f.far = pair(I.length + a.length, b.length + H); g.setIndex(new THREE.BufferAttribute(B, 1));
}
/** 털 짐승 그리기(fur3d furry) 위에 얹음: 겹을 넷만 그릴 만큼 멀면 줄인 구간, 그림자는 가벼운 살갗 */
export function furDraw(m: THREE.Mesh) {
  if (m.userData.xr) return;   // 가림 윤곽 그물은 늘 가벼운 면(lowDraw)을 그대로: 덮어쓰면 털 겹까지 다 그림
  furry(m); const r = m.onBeforeRender, s = m.onBeforeShadow, F = () => m.geometry.userData.fur as Fur | undefined;
  const p = THREE.SkinnedMesh.prototype, z = m.onAfterShadow;   // 털이 없는 몸이면 보통 몸처럼
  m.onBeforeRender = (...a) => { const f = F(), g = m.geometry; if (!f) return p.onBeforeRender.apply(m, a); r.apply(m, a); if (!f.far) wait.add(g); else if (g.drawRange.count <= f.skin + f.one * 4) { const px = pxOf(m, f.tall!, a[2] as THREE.PerspectiveCamera, a[0]); g.setDrawRange(...(LOW.light < 1 && f.nano && px < LOW.lowPx ? f.nano : f.tiny && px < LOW.tinyPx ? f.tiny : f.far)); } };
  m.onAfterRender = (...a) => { if (!F()) p.onAfterRender.apply(m, a); };
  m.onBeforeShadow = (...a) => { const f = F(); if (!f) return p.onBeforeShadow.apply(m, a); s.apply(m, a); if (f.low) m.geometry.setDrawRange(...f.low); };
  m.onAfterShadow = (...a) => { if (F()) z.apply(m, a); else p.onAfterShadow.apply(m, a); };
}
const low = (g: THREE.BufferGeometry) => { const f = g.userData.fur as Fur | undefined; if (f) { if (f.low) g.setDrawRange(...f.low); else { g.setDrawRange(0, f.skin); wait.add(g); } return; } const l = g.userData.low as Low | null | undefined; if (l === undefined) wait.add(g); else if (l) g.setDrawRange(l.low[0], l.low[1]); };
const pair = (a: number, b: number): [number, number] => [a, b];
const back = (g: THREE.BufferGeometry) => { if (g.userData.low) g.setDrawRange(0, (g.userData.low as Low).full); };
const v = new THREE.Vector3(), e = new THREE.Vector3(), sz = new THREE.Vector2();
/** 화면에서 몇 픽셀로 보이는지 */
const pxOf = (m: THREE.Object3D, tall: number, C: THREE.PerspectiveCamera, r: THREE.WebGLRenderer) => C.isPerspectiveCamera && r ? tall * m.matrixWorld.getMaxScaleOnAxis() * C.projectionMatrix.elements[5] / 2 / Math.max(.1, v.setFromMatrixPosition(m.matrixWorld).distanceTo(e.setFromMatrixPosition(C.matrixWorld)) - tall) * r.getDrawingBufferSize(sz).y * LOW.light : 1e9;
/** 여러 개를 한 번에 그리는 돌: 그림자는 칸 cells 로 줄인 면 */
export function stoneDraw(im: THREE.InstancedMesh, cells: number) {
  const g = im.geometry, Q = g.attributes.position; if (!g.index) return;
  if (!g.userData.stone) { const P = new Float32Array(Q.count * 3); for (let i = 0; i < Q.count; i++) { P[i * 3] = Q.getX(i); P[i * 3 + 1] = Q.getY(i); P[i * 3 + 2] = Q.getZ(i); }   // 모델은 다른 값과 섞여 저장될 수 있어 하나씩 읽음
    const I = g.index.array, F = I.length, L = clusterIndex(P, I, cells), A = new Uint32Array(F + L.length); A.set(I); A.set(L, F); g.setIndex(new THREE.BufferAttribute(A, 1)); g.setDrawRange(0, F); g.userData.stone = { full: pair(0, F), low: pair(F, L.length) }; }
  const w = g.userData.stone as { full: [number, number]; low: [number, number] }; im.onBeforeShadow = () => g.setDrawRange(...w.low); im.onAfterShadow = () => g.setDrawRange(...w.full);
}
/** 화면에서 몇 픽셀 키로 보이는지에 따라 고름 */
export const pick = (l: Low, px: number): [number, number] => LOW.light < 1 && px * LOW.light < LOW.lowPx ? l.nano : px * LOW.light <= LOW.mid * 1.3 ? l.mid : [0, l.full];
/** 뼈 있는 몸: 그림자는 늘 가벼운 면, 본체는 보이는 크기에 맞춤. 그리는 도중에는 목록을 못 바꾸므로 다음 프레임에 한 몸씩 준비(lowTick) */
export function lowBodies() {
  const p = THREE.SkinnedMesh.prototype; p.onBeforeShadow = (_r, _o, _c, _s, g) => low(g); p.onAfterShadow = (_r, _o, _c, _s, g) => back(g);
  p.onBeforeRender = function (this: THREE.SkinnedMesh, r, _s, cam, g0) { const g = g0 as THREE.BufferGeometry, l = g.userData.low as Low | null | undefined; if (l === undefined) { wait.add(g); return; } if (!l) return; const C = cam as THREE.PerspectiveCamera; if (!C.isPerspectiveCamera) return;
    const d = v.setFromMatrixPosition(this.matrixWorld).distanceTo(e.setFromMatrixPosition(C.matrixWorld)) - l.tall, s = this.matrixWorld.getMaxScaleOnAxis(), px = l.tall * s * C.projectionMatrix.elements[5] / 2 / Math.max(.1, d) * r.getDrawingBufferSize(sz).y; const [a, n] = pick(l, px); g.setDrawRange(a, n); };
  p.onAfterRender = (_r, _s, _c, g) => back(g as THREE.BufferGeometry);
}
/** 가림 윤곽 그물은 늘 가벼운 면 */
export function lowDraw(m: THREE.Mesh) { m.onBeforeRender = (_r, _s, _c, g) => low(g as THREE.BufferGeometry); }
export function lowTick() { for (const g of wait) { wait.delete(g); if (g.userData.fur) { if (!(g.userData.fur as Fur).low) { addFurLow(g); return; } continue; } const l = addLow(g); if (l) return; } }
