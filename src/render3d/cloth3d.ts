// 옷 주름(사제·망령이 같이 씀)
import type * as THREE from 'three';
import { sm } from './knight3d.ts';

export const PI = Math.PI, T2 = PI * 2, fr = (x: number) => x - Math.floor(x), hash = (i: number) => fr(Math.sin(i * 127.1 + 3.7) * 43758.5), wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** 천 주름: 한 가닥씩 자리·폭·시작 높이가 다르고, 골은 좁고 등은 둥긂. 0(골)~1(등) */
export const pleats = (n: number, seed: number, wf = 1) => { const L = Array.from({ length: n }, (_, i) => ({ a: (i + .5 + (hash(i + seed) - .5) * .7) / n * T2 - PI, w: T2 / n * (.42 + .3 * hash(i * 3.1 + seed)) * wf, h: .55 + .45 * hash(i * 7.7 + seed), v: .3 * hash(i * 5.3 + seed), d: (hash(i * 9.1 + seed) - .5) * .5 })); return (a: number, v: number) => { let m = 0; for (const f of L) { const x = Math.abs(wrapA(a - f.a - f.d * v)) / f.w; if (x < 1) m = Math.max(m, Math.cos(x * PI / 2) ** .8 * f.h * sm(f.v - .02, f.v + .3, v + .001)); } return m; }; };
/** 한 바퀴 두른 천의 등 이음매: 같은 자리 정점의 법선을 고르게 */
export function weld(g: THREE.BufferGeometry) {
  const P = g.attributes.position, N = g.attributes.normal, M = new Map<string, number[]>(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(x => Math.round(x * 2e4)).join(); (M.get(k) ?? M.set(k, []).get(k)!).push(i); }
  for (const L of M.values()) if (L.length > 1) { let x = 0, y = 0, z = 0; for (const i of L) { x += N.getX(i); y += N.getY(i); z += N.getZ(i); } const l = Math.hypot(x, y, z) || 1; for (const i of L) N.setXYZ(i, x / l, y / l, z / l); }
}
/** 천 무늬 자리: 등에서 끊기지 않게 옆구리에서 접힘 */
export const around = (u: number) => Math.abs((u + .25) % 1 - .5) * 2;
