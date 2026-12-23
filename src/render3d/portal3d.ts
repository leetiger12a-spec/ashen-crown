// 이동 문(3D v130): 납작한 빛 고리이던 것을 돌 제단으로. 둥글게 깐 돌 + 네 귀퉁이 룬 새긴 선돌 + 소용돌이 빛 바닥 + 피어오르는 빛 장막.
// 깊은 곳으로 가는 문은 푸른빛, 위로 돌아가는 문(권장 레벨 없음)은 금빛.
import * as THREE from 'three';
import { Mold } from './decogeo3d.ts';
import { stone, ashlar } from './wall3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rnd = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, TAU = Math.PI * 2;
export const PORTAL = { r: 1.02, stoneR: 1.34, down: 0x6fc0ff, up: 0xffc878 };
export const portalTint = (lv: number) => lv ? PORTAL.down : PORTAL.up;
const grey = (i: number, k: number) => { const t = rnd(i, k); return new THREE.Color(1, 1, 1).multiplyScalar(.62 + .34 * t); };

/** 쐐기 돌(고리 조각) 하나: 안팎 반지름 r0~r1, 각도 a0~a1, 높이 h, 모서리 깎임 */
function wedge(m: Mold, r0: number, r1: number, a0: number, a1: number, y0: number, h: number, bev: number, col: THREE.Color) {
  const n = 4, L: [number, number, number, number][] = [[r1, y0, 1, 0], [r1, h - bev, 1, .2], [r1 - bev, h, .35, 1], [r0 + bev, h, -.35, 1], [r0, h - bev, -1, .2], [r0, y0, -1, 0]], b = m.P.length / 3, am = (a0 + a1) / 2, ab = bev / r1;
  for (let i = 0; i <= n; i++) { const u = i / n, end = i === 0 ? -1 : i === n ? 1 : 0; L.forEach(([r, y, nr, ny], j) => { const top = j === 2 || j === 3, a = a0 + (a1 - a0) * u - (top ? end * ab : 0), t = end * .5; m.vert(V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos(a) * nr - Math.sin(a) * t, ny, Math.sin(a) * nr + Math.cos(a) * t).normalize(), col, 0, 5); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const p = b + i * 6 + j; m.I.push(p, p + 1, p + 6, p + 1, p + 7, p + 6); }
  for (const [i, s] of [[0, 0], [n, 1]]) { const p = b + i * 6; for (const [x, y, z] of [[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4]]) s ? m.I.push(p + x, p + y, p + z) : m.I.push(p + x, p + z, p + y); } void am;
}
/** 돌 부분: 두 겹 돌 고리 + 가운데 판 + 선돌 넷(받침·몸·뾰족한 머리) */
export function portalGeo(seed: number, posts: readonly boolean[]): THREE.BufferGeometry {
  const m = new Mold(); let id = seed * 31;
  for (const [n, r0, r1, h] of [[16, .84, 1.12, .062], [9, .60, .825, .040]] as const) for (let i = 0; i < n; i++) { const g = .012 / r1, w = TAU / n, o = seed + n; id++; wedge(m, r0 + .01 * rnd(id, 1), r1 + .035 * rnd(id, 2) * (n > 9 ? 1 : 0), i * w + g + o, (i + 1) * w - g + o, -.03, h + .014 * (rnd(id, 3) - .5), .014, grey(id, 4)); }
  m.skin((a, v) => V(Math.cos(a) * .59 * v, .030, Math.sin(a) * .59 * v), 32, 2, () => new THREE.Color(.34, .34, .36), 5, true);
  posts.forEach((on, i) => { if (!on) return; const a = i / 4 * TAU + Math.PI / 4, x = Math.cos(a) * PORTAL.stoneR, z = Math.sin(a) * PORTAL.stoneR, H = .92 + .2 * rnd(seed + i, 5), lean = (rnd(seed + i, 6) - .5) * .10, c = grey(seed + i, 7); id++;
    stone(m, V(x, .05, z), V(.20, .07, .17), .026, .02, id, grey(id, 8), -a); const s0 = m.P.length / 3; m.skin((b, v) => { const q = Math.pow(Math.pow(Math.abs(Math.cos(b)), 6) + Math.pow(Math.abs(Math.sin(b)), 6), -1 / 6), y = v, k = v > .80 ? .824 * (1 - ((v - .80) / .20) ** 1.25 * .97) : 1 - .22 * v, ch = 1 - .05 * Math.max(0, Math.sin(b * 3 + v * 17 + i * 2)) * Math.max(0, Math.sin(v * 23 + b)); return V(Math.cos(b) * q * .115 * k * ch, .10 + y * H, Math.sin(b) * q * .085 * k * ch); }, 20, 14, () => c, 5, true);
    const up = V(0, 1, 0), p = V(0, 0, 0), nn = V(0, 0, 0); for (let j = s0; j < m.P.length / 3; j++) { p.fromArray(m.P, j * 3); p.x += lean * p.y; p.applyAxisAngle(up, -a).add(V(x, 0, z)); p.toArray(m.P, j * 3); nn.fromArray(m.N, j * 3).applyAxisAngle(up, -a); nn.toArray(m.N, j * 3); } });
  return m.done();
}
const N2 = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
/** 룬 글자: 세로 획 하나에 빗금 둘(글자마다 다름) */
float rune(vec2 p, float k) { float a = h2(vec2(k, 1.)), b = h2(vec2(k, 2.)), c = h2(vec2(k, 3.)), d = seg(p, vec2(0., -.42), vec2(0., .42)), s = a < .5 ? 1. : -1.; d = min(d, seg(p, vec2(0., .42 - b * .4), vec2(.26 * s, .15 - b * .3))); d = min(d, c < .5 ? seg(p, vec2(.26 * s, .15 - b * .3), vec2(0., -.1 - b * .2)) : seg(p, vec2(0., -.05), vec2(-.25 * s, -.32 + .2 * c))); return d; }`;
/** 빛 바닥: 가운데 소용돌이, 돌 고리 위 룬 열여섯 자, 둘레에 번지는 빛 */
const floorMat = (c: number, T: { value: number }) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: T, uC: { value: new THREE.Color(c) } }, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vP; ${N2}
void main() { float r = length(vP), a = atan(vP.y, vP.x), px = fwidth(r); float in1 = 1. - smoothstep(.55, .60, r);
  float w = a + 2.6 * log(r + .12) + uT * .7; vec2 q = vec2(cos(w), sin(w)) * (r * 3.2 + .6); float n = n2(q * 1.6 + uT * .1) * .6 + n2(q * 4.2 - uT * .2) * .4, arm = pow(.5 + .5 * sin(w * 3. + n * 3.4), 3.), k = in1 * (.10 + .85 * arm * smoothstep(.05, .3, r) * (.45 + n) + .75 * exp(-r * r * 34.));
  k += (1. - smoothstep(.004, .012 + px, abs(r - .59))) * .9 + (1. - smoothstep(.003, .009 + px, abs(r - .835))) * .55;
  float cell = (a / 6.28318 + .5 + uT * .006) * 16., id = floor(cell); vec2 u = vec2((fract(cell) - .5) * 6.28318 / 16. * .98, r - .98) / .175; float d = rune(u, id), pw = px / .175, on = .45 + .55 * sin(uT * 1.1 + id * 2.4); k += ((1. - smoothstep(.035, .06 + pw, d)) * (.45 + .75 * on) + exp(-d * 9.) * .22 * on) * smoothstep(.14, .11, abs(r - .98));
  k += .16 * exp(-max(0., r - .6) * 3.2) * smoothstep(1.75, 1., r) * step(.6, r);
  gl_FragColor = vec4(mix(uC, vec3(1.), clamp(k - .85, 0., .5)) * k * .62, 1.);\n#include <colorspace_fragment>\n}`.replaceAll('\\n', '\n') });
/** 빛 장막: 돌 고리 안쪽에서 피어오르다 스러지는 얇은 빛 결 */
const veilMat = (c: number, T: { value: number }) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: T, uC: { value: new THREE.Color(c) } }, vertexShader: 'varying vec2 vU; varying float vF; void main() { vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
  fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vU; varying float vF; ${N2}
void main() { float x = vU.x * 34., y = vU.y, s = n2(vec2(x, y * 1.4 - uT * .55)) * .6 + n2(vec2(x * 2.7, y * 2.2 - uT * .9)) * .4, top = .35 + .65 * n2(vec2(vU.x * 9., uT * .25)), k = pow(s, 2.6) * 1.5 * pow(max(0., 1. - y / top), 1.5) * smoothstep(0., .04, y) * (.35 + .65 * vF); gl_FragColor = vec4(uC * k * .34, 1.);\n#include <colorspace_fragment>\n}`.replaceAll('\\n', '\n') });
/** 선돌에 새긴 룬: 문 가운데를 보는 면에 세로로 세 자 */
const postMat = (c: number, T: { value: number }) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: T, uC: { value: new THREE.Color(c) } }, vertexShader: 'attribute float aI; varying vec2 vU; varying float vI; void main() { vU = uv; vI = aI; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vU; varying float vI; ${N2}
void main() { float c = vU.y * 3., id = floor(c) + vI * 5.; vec2 u = vec2((vU.x - .5) * .72, fract(c) - .5) * 1.25; float d = rune(u, id + 40.), pw = fwidth(u.y), on = .55 + .45 * sin(uT * 1.1 + id * 1.7); gl_FragColor = vec4(uC * ((1. - smoothstep(.04, .075 + pw, d)) * (.5 + .7 * on) + exp(-d * 8.) * .18 * on), 1.);\n#include <colorspace_fragment>\n}`.replaceAll('\\n', '\n') });
const postGeo = (posts: readonly boolean[]) => { const P: number[] = [], U: number[] = [], A: number[] = [], I: number[] = []; posts.forEach((on, i) => { if (!on) return; const a = i / 4 * TAU + Math.PI / 4, k = P.length / 3; for (const [s, y] of [[-1, .24], [1, .24], [-1, .80], [1, .80]]) { const r = PORTAL.stoneR - .122 + (y - .24) * .02, w = s * .075; P.push(Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w); U.push((s + 1) / 2, (y - .24) / .56); A.push(i); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aI', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); return g; };

/** 이동 문 하나. posts = 네 귀퉁이에 선돌을 세울 수 있는지(벽·물 위에는 안 세움) */
export function makePortal(lv: number, seed: number, posts: readonly boolean[], T: { value: number }): THREE.Group {
  const o = new THREE.Group(), c = portalTint(lv), st = new THREE.Mesh(portalGeo(seed, posts), STONE ??= ashlar(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x9a968e, roughness: .9 }), .3)); st.castShadow = st.receiveShadow = true;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), floorMat(c, T)); fl.position.y = .078; fl.renderOrder = 3; const ve = new THREE.Mesh(new THREE.CylinderGeometry(.80, .70, 1.7, 40, 1, true).translate(0, .87, 0), veilMat(c, T)); ve.renderOrder = 4; o.add(st, fl, ve);
  if (posts.some(p => p)) { const g = postGeo(posts), r = new THREE.Mesh(g, postMat(c, T)); (r.material as THREE.ShaderMaterial).side = THREE.DoubleSide; r.renderOrder = 3; o.add(r); } return o;
}
let STONE: THREE.MeshStandardMaterial | null = null;
