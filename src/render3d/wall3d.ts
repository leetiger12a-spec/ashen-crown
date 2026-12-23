// 석벽 모양(3D v113): 네모 상자이던 폐허 벽·던전 벽·마을 성벽을 모서리 깎인 돌을 켜켜이 쌓은 모양으로, 기둥은 골 파인 돌기둥으로.
// 속(어두운 상자)은 늘 그리고, 겉돌은 플레이어 둘레(WALL_R)만 그림.
import { SNOW, SNOWY } from './zonelook.ts';
import * as THREE from 'three';
import { Mold } from './decogeo3d.ts';
import { chain, NOISE, VOR, CARVE } from './see3d.ts';

/** 겉돌을 그리는 거리(m) */
export const WALL_R = 22;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rnd = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** 켜 수: 한 켜 약 .29 m */
export const courses = (h: number) => Math.max(2, Math.round(h / .29));

/** 모서리를 깎은 돌 하나(면 44개). 법선은 면마다라 깎인 자리에서 둥글게 이어짐 */
export function stone(m: Mold, c: THREE.Vector3, h: THREE.Vector3, bev: number, jit: number, seed: number, col: THREE.Color, ry = 0) {
  const at = (sx: number, sy: number, sz: number, ax: number) => { const k = seed * 8 + (sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0), p = V(sx * (h.x + (rnd(k, 1) - .5) * jit), sy * (h.y + (rnd(k, 2) - .5) * jit * .7), sz * (h.z + (rnd(k, 3) - .5) * jit)), b = bev * (.7 + 1.1 * rnd(k, 4)); if (ax !== 0) p.x -= sx * b; if (ax !== 1) p.y -= sy * b; if (ax !== 2) p.z -= sz * b; return p; };
  const id: number[] = [], S = [-1, 1], ix = (sx: number, sy: number, sz: number, ax: number) => id[((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)) * 3 + ax], up = V(0, 1, 0), mid = V(0, 0, 0);
  for (const sz of S) for (const sy of S) for (const sx of S) for (let ax = 0; ax < 3; ax++) { const n = V(ax === 0 ? sx : 0, ax === 1 ? sy : 0, ax === 2 ? sz : 0), w = V(sx, sy, sz).multiplyScalar(.13); id.push(m.vert(at(sx, sy, sz, ax).applyAxisAngle(up, ry).add(c), n.add(w).normalize().applyAxisAngle(up, ry), col, 0, 5)); }
  const P = (i: number) => V(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]), tri = (a: number, b: number, d: number) => { const p = P(a), n = P(b).sub(p).cross(P(d).sub(p)); mid.copy(p).sub(c); if (n.dot(mid) < 0) m.I.push(a, d, b); else m.I.push(a, b, d); }, quad = (a: number, b: number, d: number, e: number) => { tri(a, b, d); tri(a, d, e); };
  for (const s of S) { quad(ix(s, -1, -1, 0), ix(s, 1, -1, 0), ix(s, 1, 1, 0), ix(s, -1, 1, 0)); quad(ix(-1, s, -1, 1), ix(1, s, -1, 1), ix(1, s, 1, 1), ix(-1, s, 1, 1)); quad(ix(-1, -1, s, 2), ix(1, -1, s, 2), ix(1, 1, s, 2), ix(-1, 1, s, 2)); }
  for (const a of S) for (const b of S) { quad(ix(-1, a, b, 1), ix(1, a, b, 1), ix(1, a, b, 2), ix(-1, a, b, 2)); quad(ix(a, -1, b, 0), ix(a, 1, b, 0), ix(a, 1, b, 2), ix(a, -1, b, 2)); quad(ix(a, b, -1, 0), ix(a, b, 1, 0), ix(a, b, 1, 1), ix(a, b, -1, 1)); }
  for (const x of S) for (const y of S) for (const z of S) tri(ix(x, y, z, 0), ix(x, y, z, 1), ix(x, y, z, 2));
}
const GREY = () => new THREE.Color(1, 1, 1), shade = (i: number, k: number) => { const t = rnd(i, k); return GREY().multiplyScalar(.72 + .42 * t).multiply(new THREE.Color(1.04 - .08 * t, 1, .95 + .1 * t)); };

/** 벽 한 칸의 겉돌: 켜마다 방향을 바꿔 물림. ruin 0 온전, 1 윗켜 몇 개 빠짐, 2 폐허(윗켜가 많이 빠지고 둘레에 떨어진 돌) */
export function wallGeo(h: number, ruin: 0 | 1 | 2, seed: number): THREE.BufferGeometry {
  const m = new Mold(), n = courses(h), H = h / n; let id = seed * 97;
  for (let r = 0; r < n; r++) {
    const flip = (r + seed) % 2, split = .5 + (rnd(r, seed + 3) - .5) * .28, parts: [number, number, number, number][] = [];   // x0 x1 z0 z1
    const half = (a: number, b: number, k: number) => { if (rnd(r * 2 + k, seed + 5) < .45) { const q = .5 + (rnd(r * 2 + k, seed + 6) - .5) * .3; parts.push(flip ? [a, b, 0, q] : [0, q, a, b], flip ? [a, b, q, 1] : [q, 1, a, b]); } else parts.push(flip ? [a, b, 0, 1] : [0, 1, a, b]); };
    half(0, split, 0); half(split, 1, 1);
    for (const [x0, x1, z0, z1] of parts) { id++; const top = n - 1 - r, gone = ruin === 2 ? [.5, .22][top] ?? 0 : ruin === 1 ? [.3][top] ?? 0 : 0; if (rnd(id, 7) < gone) continue;
      const low = top === 0 && ruin && rnd(id, 8) < .5 ? .55 + .35 * rnd(id, 9) : 1, out = .022 + .016 * rnd(id, 10), g = .006, lo = (v: number) => v <= 0 ? -.5 - out : v - .5 + g, hi = (v: number) => v >= 1 ? .5 + out : v - .5 - g, X0 = lo(x0), X1 = hi(x1), Z0 = lo(z0), Z1 = hi(z1), hh = H * low + (top === 0 ? .012 * rnd(id, 11) : 0);
      stone(m, V((X0 + X1) / 2, r * H + hh / 2, (Z0 + Z1) / 2), V((X1 - X0) / 2, hh / 2 - .004, (Z1 - Z0) / 2), top === 0 && ruin ? .042 : .024, ruin === 2 ? .035 : .018, id, shade(id, 12)); }
  }
  if (ruin === 2) for (let i = 0; i < 4; i++) { const a = rnd(i, seed + 20) * 6.28, d = .66 + .16 * rnd(i, seed + 21), s = .07 + .09 * rnd(i, seed + 22); stone(m, V(Math.cos(a) * d, s * .6, Math.sin(a) * d), V(s * 1.3, s * .7, s), .03, .04, id + 40 + i, shade(i, seed + 23), a * 3); }
  return m.done();
}
/** 돌기둥: 네모 받침, 둥근 받침, 골 파인 몸통(마디 줄), 위는 부러짐 또는 기둥머리 */
export function pillarGeo(h: number, whole: boolean, seed: number): THREE.BufferGeometry {
  const m = new Mold(), c = shade(seed, 30), top = whole ? h - .34 : h, seg = Math.round(top / .52); stone(m, V(0, .075, 0), V(.43, .085, .43), .028, .02, seed + 200, shade(seed, 31));
  m.skin((a, v) => { const t = v * Math.PI, r = .345 + .055 * Math.sin(t); return V(Math.cos(a) * r, .155 + .1 * (1 - Math.cos(t)) / 2, Math.sin(a) * r); }, 24, 6, () => c, 5, true);
  const cutAt = (a: number) => whole ? top : top - .12 - .34 * (.5 + .5 * Math.cos(a - seed)) - .07 * Math.sin(a * 5 + seed) - .05 * rnd(Math.round(a / 6.2832 * 48) % 48, seed);
  const rows: number[] = [0]; for (let i = 0; i < seg; i++) rows.push(i / seg + .012, (i + .5) / seg, (i + 1) / seg - .012); rows.push(1);
  const s0 = m.P.length / 3, N = 48, y0 = .24, chip = (a: number, i: number) => rnd(Math.floor(a / 6.2832 * 12) % 12 + i * 13, seed + 40) > .9 ? .025 : 0;
  rows.forEach((u, i) => { for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2, y = Math.min(cutAt(a), y0 + (top - y0) * u), fl = Math.abs(Math.cos(a * 6)), joint = i > 0 && i < rows.length - 1 && i % 3 !== 2 ? .012 : 0, r = (.335 - .05 * u) * (1 - .085 * (1 - fl) ** 2) - joint - chip(a, i); const da = -Math.sin(a * 12) * .5; m.vert(V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos(a + da), .04, Math.sin(a + da)).normalize(), c.clone().multiplyScalar(joint ? .62 : .8 + .2 * fl), 0, 5); } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < N; j++) { const a = s0 + i * (N + 1) + j; m.I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  if (whole) { m.skin((a, v) => { const r = .27 + .15 * v * v; return V(Math.cos(a) * r, top - .02 + .2 * v, Math.sin(a) * r); }, 24, 5, () => c, 5, true); stone(m, V(0, h - .09, 0), V(.44, .085, .44), .026, .02, seed + 300, shade(seed, 33)); }
  else { const k = m.vert(V(0, top - .32, 0), V(0, 1, 0), c, 0, 5), r0 = m.P.length / 3; for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2, b = s0 + (rows.length - 1) * (N + 1) + j; m.vert(V(m.P[b * 3], m.P[b * 3 + 1], m.P[b * 3 + 2]), V(-Math.cos(a - seed) * .3, 1, 0).normalize(), c, 0, 5); } for (let j = 0; j < N; j++) m.I.push(k, r0 + j + 1, r0 + j); stone(m, V(.55 * Math.cos(seed), .1, .55 * Math.sin(seed)), V(.16, .1, .12), .04, .05, seed + 400, shade(seed, 34), seed); }
  return m.done();
}
/** 물길 돌 턱 1 m(x 방향, 안쪽 = +z 물 쪽) */
export function kerbGeo(seed: number): THREE.BufferGeometry {
  const m = new Mold(), cut = [0, .28 + .12 * rnd(seed, 60), .62 + .14 * rnd(seed, 61), 1]; for (let i = 0; i < 3; i++) { const a = cut[i] - .5 + .006, b = cut[i + 1] - .5 - .006, w = .11 + .02 * rnd(i, seed + 62), h = .075 + .022 * rnd(i, seed + 63); stone(m, V((a + b) / 2, -.03, .1 + .015 * rnd(i, seed + 64)), V((b - a) / 2, h, w), .022, .016, seed * 50 + i, shade(i, seed + 65)); }
  return m.done();
}
/** 돌바닥(던전·포장)에 닿은 물 가장자리: 자리와 방향. 풀밭·모래 물가는 자연스러운 그대로 둠 */
export function kerbSpots(map: Uint8Array, W: number, H: number, water: number, floors: readonly number[]): { x: number; y: number; ry: number; dark: boolean }[] {
  const o: { x: number; y: number; ry: number; dark: boolean }[] = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (map[y * W + x] === water) for (const [dx, dy, ry] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) { const t = map[(y + dy) * W + x + dx], k = floors.indexOf(t); if (k >= 0) o.push({ x: x + .5 + dx * .5, y: y + .5 + dy * .5, ry, dark: k === 0 }); } return o;
}
/** 겉돌 재질: 얼룩, 잔 요철, 금, 아래쪽 이끼. 무늬는 세계 좌표라 칸마다 다름 */
export function ashlar<T extends THREE.Material>(m: T, moss = .35): T {
  chain(m, 'ashlar' + moss, s => {
    s.uniforms.uSnow = SNOW;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw;').replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec4 w = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    w = instanceMatrix * w;
  #endif
    vSw = (modelMatrix * w).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; uniform float uSnow; float gH; vec2 gD;' + NOISE + VOR)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float px = length(fwidth(vSw)), fm = 1. - smoothstep(.006, .03, px), a = n3(vSw * 4.) * .5 + n3(vSw * 11.) * .5, g = n3(vSw * 38.), pit = smoothstep(.55, .95, n3(vSw * 27. + 5.) * .75 + g * .3), ck = abs(n3(vSw * vec3(5.1, 3.7, 5.1) + 7. + .8 * n3(vSw * 13.)) - .5), crack = mix(1., smoothstep(.0, .03 + px * 4., ck), 1. - smoothstep(.004, .012, px)), on = smoothstep(.58, .66, n3(vSw * 1.3 + 3.));
    vec3 c = diffuseColor.rgb * (.62 + .62 * a) * (.86 + .28 * g) * (1. - .22 * pit) * mix(1., .55 + .45 * crack, on); c = mix(c, c * vec3(1.12, 1.02, .86), smoothstep(.5, .75, n3(vSw * 1.7 + 11.)) * .6);
    float ms = ${moss.toFixed(2)} * (1. - smoothstep(.0, .85, vSw.y)) * smoothstep(.35, .62, n3(vSw * 3.1)); c = mix(c, vec3(.12, .155, .065) * (.6 + g * .8), ms);
    c *= .55 + .45 * smoothstep(-.02, .22, vSw.y); diffuseColor.rgb = c; gH = (a * .012 + crack * on * .006) * fm + (g * .004 - pit * .006 + ms * g * .006) * (1. - smoothstep(.003, .011, px)); ${SNOWY('vSw')} }`)
      .replace('#include <normal_fragment_maps>', '  gD = vec2(dFdx(gH), dFdy(gH));\n' + CARVE);
  });
  return m;
}
