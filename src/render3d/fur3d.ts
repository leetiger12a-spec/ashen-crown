// 털(3D v97): 살갗에서 자라난 얇은 겹을 여러 장 쌓고, 겹마다 털 한 올 한 올의 자리만 남기고 비워(hideSkin 종류 10) 진짜 털처럼 보이게 함.
// 굽는 파일에는 뿌리 한 겹과 털끝까지의 변위(aW)만 두고, 받은 뒤 grow() 가 겹을 만듦.
import * as THREE from 'three';
import type { Mt } from './knight3d.ts';

export const ROOT: Mt = [0xffffff, 0, .82, 10];
type P3 = THREE.Vector3; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** 뿌리 겹에 털 길이와 눕는 방향을 넣고(aW), 털이 없는 자리(길이 2mm 아래)의 면은 지움. comb: 털이 눕는 쪽, lay: 0 곧추 ~ 1 납작 */
export function comb(g: THREE.BufferGeometry, len: (p: P3, n: P3) => number, dir: (p: P3) => P3, lay: (p: P3) => number) {
  const P = g.attributes.position, N = g.attributes.normal, M = g.attributes.aM, A = new Float32Array(P.count * 4), p = V(0, 0, 0), n = V(0, 0, 0);
  for (let i = 0; i < P.count; i++) if (Math.round(M.getZ(i)) === 10) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const L = len(p, n); if (L < .002) continue; const lie = lay(p), d = dir(p).normalize(), t = d.addScaledVector(n, -d.dot(n)), s = n.clone().multiplyScalar(Math.max(.22, 1 - lie * t.length())).addScaledVector(t, lie).setLength(L); A[i * 4] = s.x; A[i * 4 + 1] = s.y; A[i * 4 + 2] = s.z; A[i * 4 + 3] = L; }
  g.setAttribute('aW', new THREE.BufferAttribute(A, 4)); const I = g.index!, o: number[] = []; for (let i = 0; i < I.count; i += 3) { const q = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (Math.round(M.getZ(q[0])) === 10 && q.some(k => !A[k * 4 + 3])) continue; o.push(...q); }
  // 안 쓰는 점 버리기
  const map = new Int32Array(P.count).fill(-1); let c = 0; for (const k of o) if (map[k] < 0) map[k] = c++; for (const [k, a] of Object.entries(g.attributes)) { const w = a.itemSize, B = new (a.array.constructor as Float32ArrayConstructor)(c * w); for (let i = 0; i < P.count; i++) if (map[i] >= 0) for (let j = 0; j < w; j++) B[map[i] * w + j] = a.array[i * w + j]; g.setAttribute(k, new THREE.BufferAttribute(B, w, a.normalized)); }
  g.setIndex(o.map(k => map[k])); return g;
}
/** 그리는 차례: 앞에서부터 몇 장만 그려도 뿌리부터 끝까지 고르게 */
export const order = (n: number) => { const o: number[] = [], add = (l: number) => { if (!o.includes(l)) o.push(l); }; for (const k of [4, n >> 1, n]) for (let i = 1; i <= k; i++) add(Math.round(i * n / k) - 1); return o; };
/** 뿌리 겹 → 겹 n 장. 뿌리 쪽은 서고 끝은 눕게 휘며, aM.x 에 높이(0~1), aW 에 뿌리에서 벗어난 만큼을 둠 */
export function grow(g: THREE.BufferGeometry, n: number) {
  const M = g.attributes.aM, A = g.attributes.aW, N = g.attributes.normal, P = g.attributes.position, c = P.count; if (!A) return g; const ids: number[] = [], at = new Int32Array(c).fill(-1); for (let i = 0; i < c; i++) if (Math.round(M.getZ(i)) === 10) { at[i] = ids.length; ids.push(i); } if (!ids.length) return g;
  const m = ids.length, I = g.index!.array, skin: number[] = [], fur: number[] = []; for (let i = 0; i < I.length; i += 3) (at[I[i]] >= 0 ? fur : skin).push(I[i], I[i + 1], I[i + 2]);
  // 뿌리 점들을 첫 겹으로 다시 쓰고 나머지 겹을 뒤에 붙임
  const tot = c + m * (n - 1), slot = (l: number, i: number) => (l === 0 ? ids[i] : c + (l - 1) * m + i); for (const [k, a] of Object.entries(g.attributes)) { if (k === 'aW') continue; const w = a.itemSize, B = new (a.array.constructor as Float32ArrayConstructor)(tot * w); B.set(a.array as Float32Array); for (let l = 1; l < n; l++) for (let i = 0; i < m; i++) for (let j = 0; j < w; j++) B[slot(l, i) * w + j] = a.array[ids[i] * w + j]; g.setAttribute(k, new THREE.BufferAttribute(B, w, a.normalized)); }
  const Q = g.attributes.position, R = g.attributes.aM, W = new Float32Array(tot * 4); for (let l = 0; l < n; l++) { const t = (l + .6) / n; for (let i = 0; i < m; i++) { const s = ids[i], q = slot(l, i), L = A.getW(s), b = .3 * L * Math.sin(t * Math.PI) * (1 - .4 * t) + .0026 * Math.max(0, Math.min(1, (.035 - L) / .015)) * Math.min(1, L / .008), x = A.getX(s) * t + N.getX(s) * b, y = A.getY(s) * t + N.getY(s) * b, z = A.getZ(s) * t + N.getZ(s) * b; Q.setXYZ(q, P.getX(s) + x, P.getY(s) + y, P.getZ(s) + z); R.setX(q, t); W[q * 4] = x; W[q * 4 + 1] = y; W[q * 4 + 2] = z; W[q * 4 + 3] = L; } }
  g.setAttribute('aW', new THREE.BufferAttribute(W, 4)); const O = new Uint32Array(skin.length + fur.length * n); O.set(skin); let e = skin.length; for (const l of order(n)) for (const k of fur) O[e++] = slot(l, at[k]); g.setIndex(new THREE.BufferAttribute(O, 1)); g.userData.fur = { skin: skin.length, one: fur.length, n }; return g;
}
/** 멀수록 겹을 덜 그리고(반, 반의 반), 그림자는 살갗만 그림. 몸(geometry)은 여럿이 나눠 쓰므로 그리기 바로 앞에서 범위를 정함 */
export const furCut = (n: number, d: number) => (d < 5 ? n : d < 11 ? Math.min(n, Math.max(4, n >> 1)) : Math.min(n, 4));
export function furry(m: THREE.Mesh) {
  const set = (k: (n: number) => number) => { const g = m.geometry, f = g.userData.fur as { skin: number; one: number; n: number } | undefined; if (f) g.setDrawRange(0, f.skin + f.one * k(f.n)); };
  m.onBeforeRender = (_r, _s, cam) => { const a = m.matrixWorld.elements, b = cam.matrixWorld.elements, d = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) * Math.tan(((cam as THREE.PerspectiveCamera).fov ?? 35) * Math.PI / 360) / .3; set(n => furCut(n, d)); };
  m.onBeforeShadow = () => set(() => 0); m.onAfterShadow = () => set(n => n);
}
/** 털 겹 한 점의 모양(조각 셰이더, c·kRo 를 고침). 멀어지면 털 칸을 키워 자글거리지 않게 함 */
export const FURGLSL = `
    else if (k > 9.5) { float t = vM.x, sh = smoothstep(.03, .01, vRo.w), s = exp2(max(0., ceil(log2(px * mix(350., 520., sh))))), cl = n3(vRo.xyz * 34.) * .6 + n3(vRo.xyz * 88.) * .4; vec3 q = vRo.xyz * mix(270., 400., sh) / s, ci = floor(q), h = fract(sin(vec3(dot(ci, vec3(12.99, 78.23, 37.72)), dot(ci, vec3(39.35, 11.14, 83.16)), dot(ci, vec3(73.16, 52.24, 9.15)))) * 43758.55);
      float top = (.5 + .5 * h.x) * mix(.62 + .62 * cl, 1., sh * .6), d = length(fract(q) - .5 - (h - .5) * .5); if (t > top || d > mix(.74, 1.1, sh) * (1. - mix(.72, .6, sh) * t / top)) discard;
      float u = t / max(.05, top); c = mix(vC, vec3(1.), .45) * mix(uSk, uBe, vQ.x) * (.8 + .5 * a) * mix(.72 + .56 * h.y, .92 + .16 * h.y, sh) * mix(mix(.26, .85, sh), mix(1.75, 1.45, sh), u * (.6 + .4 * cl)); c = mix(c, c * vec3(1.1, .98, .84), h.z * .5); c *= 1. - .34 * smoothstep(.5, .75, n3(vRo.xyz * 5. + 3.)) * (1. - vQ.x); kRo = .72 - .2 * u; }`;
