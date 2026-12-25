// 지역만의 소품(3D v117): 얼음 기둥·공허 수정·유리 파편·별돌·마른 풀·탄 나무. 3D 화면에만 있고 길을 막지 않음(지도 데이터는 그대로).
import * as THREE from 'three';
import { map, W, H, Tl, GH, hash, zoneAt, portals } from '../world/map.ts';
import { Mold } from './decogeo3d.ts';
import { chain, NOISE } from './see3d.ts';

export type ThemeKind = 'ice' | 'void' | 'glass' | 'star' | 'straw' | 'char';
/** 지역 → [소품, 칸마다 나올 확률]… */
export const THEME: Record<number, [ThemeKind, number][]> = {
  9: [['char', .014], ['straw', .05]], 11: [['ice', .02], ['char', .006]], 12: [['ice', .016]], 13: [['straw', .05]], 15: [['void', .02]], 16: [['void', .012]], 17: [['glass', .02], ['straw', .03]],
  18: [['star', .012]], 19: [['char', .01], ['straw', .05]], 21: [['straw', .07]], 23: [['straw', .06]], 27: [['straw', .04]], 31: [['straw', .04]], 35: [['straw', .05]], 60: [['void', .022]], 61: [['glass', .03], ['ice', .016]], 62: [['star', .008]], 44: [['star', .006]], 48: [['star', .006]],
};
export function themeDecos(): { kind: ThemeKind; x: number; y: number; v: number }[] {
  const o: { kind: ThemeKind; x: number; y: number; v: number }[] = [], ok = new Set<number>([Tl.AS, Tl.ST, Tl.DF, Tl.G]);
  for (let y = GH; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const t = map[y * W + x]; if (!ok.has(t)) continue; const L = THEME[zoneAt(x, y)]; if (!L) continue;
    let h = hash(x, y, 131); for (const [kind, p0] of L) { const near = hash(x >> 2, y >> 2, 132) < .45 ? 1.9 : .35, p = p0 * near * (t === Tl.ST && kind !== 'star' ? .5 : 1); if (h < p) { const px = x + .25 + hash(x, y, 133) * .5, py = y + .25 + hash(x, y, 134) * .5; if (!portals.some(q => Math.hypot(q.x - px, q.y - py) < 2.5)) o.push({ kind, x: px, y: py, v: h / p * 9 }); break; } h -= p; }   // 4칸 뭉치로 몰아 놓아 빈 곳과 모인 곳이 갈림
  }
  return o;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rnd = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** 여섯 모 기둥 하나: 면마다 가운데 줄을 둬(aK.x = 모서리에서 먼 정도) 모서리 빛을 낼 수 있음. aK.y = 밑동 0 → 끝 1 */
function prism(m: Mold, base: THREE.Vector3, dir: THREE.Vector3, L: number, r: number, seed: number, sides = 6, flat = 1) {
  const y = dir.clone().normalize(), x = V(1, 0, .13).addScaledVector(y, -y.x - .13 * y.z).normalize(), z = y.clone().cross(x), c = new THREE.Color(1, 1, 1).multiplyScalar(.8 + .35 * rnd(seed, 1)), tip = .62 + .2 * rnd(seed, 2), off = (rnd(seed, 3) - .5) * .5;
  const R = Array.from({ length: sides }, (_, i) => r * (.78 + .4 * rnd(seed, 10 + i))), P = (i: number, u: number, k: number) => { const a = (i % sides) / sides * Math.PI * 2; return base.clone().addScaledVector(y, u * L + (u === tip ? (rnd(seed, 30 + i % sides) - .5) * .14 * L : 0)).addScaledVector(x, Math.cos(a) * R[i % sides] * k).addScaledVector(z, Math.sin(a) * R[i % sides] * k * flat); };
  const T = base.clone().addScaledVector(y, L).addScaledVector(x, off * r), tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, e: [number, number, number], h: [number, number, number]) => { const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), mid = a.clone().add(b).add(d).divideScalar(3).sub(base); mid.addScaledVector(y, -mid.dot(y)); const f = n.dot(mid) < 0; if (f) n.negate(); const i0 = [a, b, d].map((p, i) => m.vert(p, n, c, e[i], h[i])); if (f) m.I.push(i0[0], i0[2], i0[1]); else m.I.push(...i0); };
  for (let i = 0; i < sides; i++) { const a = P(i, -.4, .9), b = P(i + 1, -.4, .9), d = P(i, tip, 1), e = P(i + 1, tip, 1), p = a.clone().lerp(b, .5), q = d.clone().lerp(e, .5);
    tri(a, p, d, [0, 1, 0], [0, 0, tip]); tri(p, q, d, [1, 1, 0], [0, tip, tip]); tri(p, b, q, [1, 0, 1], [0, 0, tip]); tri(b, e, q, [0, 0, 1], [0, tip, tip]); tri(d, q, T, [0, 1, 0], [tip, tip, 1]); tri(q, e, T, [1, 0, 0], [tip, tip, 1]); }
}
/** 수정 무더기: 가운데가 가장 크고 바깥으로 눕는 기둥들 */
export function clusterGeo(n: number, h: number, r: number, spread: number, seed: number): THREE.BufferGeometry {
  const m = new Mold(); for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(seed, i) * .9, d = i ? .35 + .65 * i / n : 0, k = (1 - .72 * d) * (.75 + .45 * rnd(seed + 1, i)); prism(m, V(Math.cos(a) * d * spread, 0, Math.sin(a) * d * spread), V(Math.cos(a) * d * .85, 1, Math.sin(a) * d * .85), h * k, r * (.55 + .5 * k), seed * 31 + i); }
  for (let i = 0; i < 10; i++) { const a = i * 2.4 + 1, d = spread * (.9 + .7 * rnd(seed + 6, i)); prism(m, V(Math.cos(a) * d, 0, Math.sin(a) * d), V(Math.cos(a) * .8, .8, Math.sin(a) * .8), h * (.08 + .1 * rnd(seed + 7, i)), r * (.25 + .25 * rnd(seed + 8, i)), seed * 37 + i); }
  return m.done();
}
/** 유리 파편: 얇고 넓적한 조각이 비스듬히 박힘 */
export function shardGeo(seed: number): THREE.BufferGeometry { const m = new Mold(); for (let i = 0; i < 8; i++) { const a = i * 2.1 + rnd(seed, i), d = .08 + .4 * rnd(seed + 2, i); prism(m, V(Math.cos(a) * d, 0, Math.sin(a) * d), V(Math.cos(a + 1) * .7, .5 + rnd(seed + 3, i), Math.sin(a + 1) * .7), .16 + .34 * rnd(seed + 4, i), .1 + .06 * rnd(seed + 5, i), seed * 17 + i, 4, .22); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = .06 + .5 * rnd(seed + 6, i); prism(m, V(Math.cos(a) * d, 0, Math.sin(a) * d), V(Math.cos(a * 3), .35, Math.sin(a * 3)), .05 + .06 * rnd(seed + 7, i), .025 + .03 * rnd(seed + 8, i), seed * 19 + i, 4, .5); }
  return m.done(); }
/** 수정 재질: 결·속 구름·모서리 빛. glow = 스스로 빛나는 정도 */
export function gemSkin(color: number, deep: number, glow: number) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16 }), A = { value: new THREE.Color(color) }, B = { value: new THREE.Color(deep) }; chain(m, 'gem' + glow, s => {
    Object.assign(s.uniforms, { uA: A, uB: B }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK; varying vec2 vK; varying vec3 vO; varying vec3 vSd;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vK = aK; vO = position; vSd = vec3(0.);\n  #ifdef USE_INSTANCING\n  vSd = instanceMatrix[3].xyz;\n  #endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vK; varying vec3 vO; varying vec3 vSd; uniform vec3 uA; uniform vec3 uB; vec3 gE;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float w = fwidth(vK.x) * 1.5, e = 1. - smoothstep(.05, .1 + w, vK.x), cl = n3(vO * vec3(16., 5., 16.) + vSd * 3.), st = n3(vO * vec3(5., 70., 5.) + vSd), fr = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.);
    vec3 c = mix(uB, uA, clamp(vK.y * .8 + (cl - .5) * .9 + fr * .5, 0., 1.)) * diffuseColor.rgb; c *= .85 + .25 * st; c = mix(c, uA * 1.25 + .06, e * .55); c *= .28 + .72 * smoothstep(-.01, .13, vO.y);
    diffuseColor.rgb = c; gE = uA * ${glow.toFixed(2)} * (smoothstep(.35, .8, cl) * .7 + e * .5 + fr * .6) * smoothstep(.05, .5, vK.y); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += gE;'); }); return m;
}
export const themeGeos = (): Record<string, THREE.BufferGeometry> => ({ ice: clusterGeo(9, .95, .13, .34, 3), void: clusterGeo(11, .85, .1, .4, 7), star: clusterGeo(7, .42, .075, .22, 12), glass: shardGeo(5) });
