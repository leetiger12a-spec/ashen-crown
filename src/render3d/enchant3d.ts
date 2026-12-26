// 무기 강화 빛(3D 193, 사용자 12-25 "무기강화이펙트 진행해"). 예전엔 칼날을 감싼 원통 하나라 흰 막대·흰 판으로 보였음.
// 12-26 사용자 "너무 단조롭고 네모 빛을 덮은 것 같은": 고른 덮개·고른 띠를 버리고 날 가장자리·흐르는 줄기·문양 / 뾰족한 불꽃 / 감고 도는 가닥·칼끝 반짝임으로(217b)
// 세 겹: ① 번지는 빛 — 날(활은 줄기, 지팡이는 수정)을 따라 휜 띠가 늘 카메라를 보며 가장자리로 스러짐 ② 겉면 — 무기 모양 그대로 덧그려 빛줄기가 흐르고 밑동에서 끝으로 훑음
// ③ 궤적 — 휘두를 때 칼끝이 지나간 자리. 알갱이는 fx3d 의 것을 씀(그리기 안 늘어남). 단계마다의 색·세기는 enchtier.ts
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { trailK, type Ench } from './enchtier.ts';

export interface EnchSpec {
  /** 빛이 따라가는 줄(무기 좌표, 밑동 → 끝) */ line: THREE.Vector3[];
  /** 줄 위 자리(0~1)마다의 폭 배율 */ prof: (u: number) => number;
  /** 겉면을 덧그릴 모양들. y 가 무기 길이 쪽 */ skin: THREE.BufferGeometry[];
  /** 겉면 빛이 시작하는 y, 끝나는 y */ y: [number, number];
  /** 칼 0(밑동 → 끝), 지팡이 1(위쪽만 밝게), 활 2(손잡이 → 양 끝) */ mode: 0 | 1 | 2;
  /** 날 반쪽 너비(가장자리를 밝힘, 0 = 안 씀) */ hw: number;
  /** 궤적이 생기는 토막(안쪽, 끝). 없으면 궤적 없음 */ cut?: [THREE.Vector3, THREE.Vector3];
}
/** 무기에 붙여 두는 빈 자리. 모양은 처음 빛날 때 만듦(강화하지 않은 무기·용병은 아무것도 안 만듦) */
export function enchGroup(spec: () => EnchSpec): THREE.Group { const g = new THREE.Group(); g.name = 'ench'; g.visible = false; g.userData.spec = spec; return g; }

const NZ = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }`;
/** 색 a 짙기 op 뒤를 가리는 정도(0 더하기만). 낮에는 조금 가려야 밝은 땅에서도 색이 보임 */
export const OUT = `if (a < .004) discard; gl_FragColor = vec4(col, 1.);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, min(1., a) * op);`;
export const mat = (u: Record<string, THREE.IUniform>, vs: string, fs: string) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: NZ + fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });

/** 번지는 띠. aS 옆(-1~1), aU 줄을 따라 잰 거리(m, 밑동 앞은 음수), aT 줄 방향, aW 폭 배율 */
const HALO_V = `attribute float aS; attribute float aU; attribute vec3 aT; attribute float aW; uniform float uW; uniform float uL; varying float vS; varying float vE; varying float vU;
void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vec3 t = normalize((modelViewMatrix * vec4(aT, 0.)).xyz), c = cross(t, normalize(p.xyz)); float w = uW * aW;
  p.xyz += c / max(length(c), .3) * aS * w; vS = aS; vU = aU; vE = max(-aU, aU - uL) / max(w, 1e-3); gl_Position = projectionMatrix * p; }`;   // 줄이 카메라를 똑바로 보면 띠가 좁아져 사라짐(넓은 판이 되지 않음)
const TWO = `float hq = uX * smoothstep(.12, .88, .5 + .5 * sin(HU * 3. - uT * .9)); vec3 cC = mix(uC, uC2, hq), cR = mix(uR, uR2, hq);`;
const HEAD = `uniform vec3 uC; uniform vec3 uR; uniform vec3 uC2; uniform vec3 uR2; uniform float uX; uniform float uA; uniform float uT; uniform float uO; uniform float uF; uniform float uM; `;
/** 불꽃(217b): 밑동에서 끝으로 타오르는 혀. 폭이 자리마다 다르고 끝에서 뾰족하게 모임(예전엔 폭이 고른 띠라 네모로 보임) */
const HALO_F = HEAD + `uniform float uK; uniform float uL; varying float vS; varying float vE; varying float vU;
void main() { float x = abs(vS), u = vU / uL, sd = vS > 0. ? 3.7 : 11.3, over = max(0., vE), env = uM < .5 ? mix(.55, 1., smoothstep(-.1, .3, u)) * mix(1., .5, smoothstep(.4, 1., u)) : 1.;
  env *= max(0., 1. - over * (uM < .5 && u > .5 ? .62 : 1.)); if (env <= .01 || x >= 1.) discard;
  float n = n2(vec2(vU * 7. - uT * uF * 2.4, sd + vS * 2.)) * .6 + n2(vec2(vU * 19. - uT * uF * 4.6, sd * 2. + vS * 4.)) * .4, st = n2(vec2(vU * 15. - uT * uF * 5.4, sd + vS * 11.));
  float r = x / env, soft = pow(max(0., 1. - r), 3.), ed = .3 + 1.35 * n * n, tongue = smoothstep(ed, ed * .3, r) * (.25 + .95 * st * st), a = mix(soft * .7, soft * .3 + tongue * .85, uK) * smoothstep(0., .25, env) * smoothstep(1., .8, x);
  ${TWO.replace('HU', 'vU')} vec3 col = mix(cR, cC, smoothstep(.25, .9, a)); float op = uO; a *= uA; ${OUT} }`;
/** 감고 도는 빛 가닥과 칼끝 반짝임. 칼 앞쪽을 지날 때 밝고 뒤쪽은 칼에 가림 */
const WIND_V = HALO_V.replace('p.xyz +=', 'p.xyz -= normalize(p.xyz) * .05; p.xyz +=').replace('uW * aW', 'max(uW * aW, .075)').replace('varying float vS;', 'varying float vW; varying float vS;').replace('vS = aS;', 'vS = aS; vW = w;');
const WIND_F = HEAD + `uniform float uN; uniform float uG; uniform float uL; varying float vW; varying float vS; varying float vE; varying float vU;
float strand(float ph, float sp) { float q = vU * sp - uT * uF * 3.2 + ph, u = clamp(vU / uL, 0., 1.), amp = .62 * mix(1., .35, u * u) * smoothstep(-.02, .12, vU), s0 = sin(q) * amp, sl = cos(q) * amp * sp * vW, d = abs(vS - s0) * vW / sqrt(1. + sl * sl), front = cos(q), run = .5 + .5 * sin(vU * 5.5 - uT * uF * 4.1 + ph * 1.7);
  float line = exp(-pow(d / .0055, 2.)) + .3 * exp(-pow(d / .017, 2.)); return line * (.12 + .88 * smoothstep(-.2, .5, front)) * (.15 + run * run) * step(vE, 0.); }
void main() { float w = uN * (strand(0., 13.) + strand(3.14, 13.) * .8 + strand(1.3, 8.) * .5 * smoothstep(.8, 1.2, uN)); vec2 g = vec2(vS * vW, vU - uL); float gd = length(g), star = uG * (exp(-abs(g.x) * 210.) * exp(-abs(g.y) * 17.) + exp(-abs(g.y) * 210.) * exp(-abs(g.x) * 26.) + .8 * exp(-gd * gd * 3200.)) * smoothstep(1., .7, abs(vS));
  float a = (w + star) * uA; ${TWO.replace('HU', 'vU')} vec3 col = mix(cC, vec3(1.), clamp(w * .35 + star * .8, 0., .8)); a = min(a, 1.2); float op = uO * .6; ${OUT} }`;
/** 겉면. vY 0 밑동 ~ 1 끝 */
const SKIN_V = `uniform vec2 uY; uniform float uM; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vY;
void main() { vP = position; vY = uM > 1.5 ? abs(position.y) / uY.y : (position.y - uY.x) / (uY.y - uY.x); vec4 p = modelViewMatrix * vec4(position + normal * .0025, 1.); vN = normalize(normalMatrix * normal); vV = -normalize(p.xyz); gl_Position = projectionMatrix * p; }`;
const SKIN_F = HEAD + `uniform float uD; uniform float uV; uniform float uS; uniform float uH; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vY;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = b - a; return length(p - a - q * clamp(dot(p - a, q) / dot(q, q), 0., 1.)); }
/** 칼 가운데 새겨진 문양: 칸마다 획 세 개를 다르게 */
float rune(vec2 p) { float c = floor(p.y), h = h2(vec2(c, 3.)), k = h2(vec2(c, 9.)); vec2 q = vec2(p.x, fract(p.y) * 2. - 1.) * vec2(1., 1.25); float d = seg(q, vec2(0., -.85), vec2(0., .85)), s = h > .5 ? 1. : -1.; d = min(d, seg(q, vec2(0., k * .8 - .1), vec2(.75 * s, k * .8 - .7))); d = min(d, seg(q, vec2(0., .75 - k), vec2(-.75 * s, .2 - k * .5))); return smoothstep(.26, .1, d) * (.25 + .75 * pow(.5 + .5 * sin(uT * uF * 1.8 - c * .75), 2.)); }
void main() { if (vY < 0.) discard; float m = uM < .5 ? smoothstep(0., .06, vY) : uM < 1.5 ? mix(.12, 1., vY * vY) : smoothstep(.04, .2, vY), rim = pow(1. - abs(dot(normalize(vN), vV)), 2.5);
  float ed = uH > 0. ? smoothstep(.62, 1., abs(vP.x) / (uH * mix(1., .55, smoothstep(.8, 1., vY)))) : rim, dir = uM > 1.5 ? sign(vP.y) : 1.; vec2 q = vec2((vP.x + vP.z * .7) * 34., vP.y * 5.5 * dir - uT * uF * 1.2); float n = n2(q + 1.7 * n2(q * .6 + uT * .35)), vein = pow(1. - abs(n * 2. - 1.), 6.);
  float ru = uH > 0. ? rune(vec2(vP.x / (uH * .42), vP.y * 11.)) * step(abs(vP.x), uH * .5) * smoothstep(.04, .1, vY) * smoothstep(.86, .78, vY) * smoothstep(.3, .6, uV) : 0.;
  float sw = fract(uT * .3) * 2.2 - .4, gl = exp(-pow((vY - sw) * 9., 2.)) * uS, a = (.1 + .3 * rim + .8 * ed) * uA + vein * uV * .55 + ru * .85 + gl * .4; ${TWO.replace('HU', 'vP.y')}
  vec3 col = mix(cR, cC, clamp(.1 + ed * .55 + vein * uV * .8 + ru + gl, 0., 1.)); col = mix(col, vec3(1.), clamp(gl * .35 + ru * .4 + vein * uV * .1, 0., .55)); a = min(a, 1.05) * m; gl_FragColor = vec4(col, 1.);
#include <colorspace_fragment>
gl_FragColor = vec4(gl_FragColor.rgb * a, max(min(1., a), .62) * m * uD); }`;   // 쇠가 불빛에 희게 번쩍여도 빛깔이 묻히지 않게 바탕을 먼저 눌러 줌(217b: 밤에 휘두르면 통째로 흰 막대로 보이던 문제)
/** 궤적. aA (지난 시간 0~1, 안쪽 0 ~ 끝 1, 짙기) */
const CUT_V = `attribute vec3 aA; varying vec3 vA; void main() { vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const CUT_F = `uniform vec3 uC; uniform vec3 uR; uniform vec3 uC2; uniform vec3 uR2; uniform float uX; uniform float uA; uniform float uT; uniform float uO; varying vec3 vA;
void main() { float k = vA.x, v = clamp((vA.y - k * .85) / (1. - k * .85), 0., 1.), st = n2(vec2(vA.y * 23., k * 1.6 + uT)) * .65 + n2(vec2(vA.y * 61., k * 2.4)) * .35, b = pow(v, 1.3) * (.25 + 1.1 * st * st) * smoothstep(1., .9, vA.y), e = smoothstep(.8, .96, vA.y) * smoothstep(1., .965, vA.y) * (1. - k);   // 지난 자리일수록 끝쪽으로 가늘어짐(고리처럼 남지 않게)
  float a = (b * 1.15 + e * .6) * pow(1. - k, 1.2) * vA.z * uA; float hq = uX * smoothstep(.12, .88, .5 + .5 * sin((vA.y * .6 + k * .7) * 3. - uT * .9)); vec3 cC = mix(uC, uC2, hq), cR = mix(uR, uR2, hq); vec3 col = mix(cR, cC, clamp(v * .8 + e * .4, 0., 1.)); col = mix(col, vec3(1.), e * .45); float op = uO; ${OUT} }`;

/** 줄을 따라가는 띠 모양. 양 끝은 pad(m) 만큼 더 뻗어 둥글게 스러질 자리를 둠 */
export function haloGeo(line: THREE.Vector3[], prof: (u: number) => number, pad = .34): { g: THREE.BufferGeometry; L: number } {
  const D = [0]; for (let i = 1; i < line.length; i++) D.push(D[i - 1] + line[i].distanceTo(line[i - 1])); const L = D[D.length - 1], n = line.length, P: number[] = [], S: number[] = [], U: number[] = [], TT: number[] = [], W: number[] = [], I: number[] = [];
  const t0 = line[1].clone().sub(line[0]).normalize(), t1 = line[n - 1].clone().sub(line[n - 2]).normalize();
  const put = (p: THREE.Vector3, t: THREE.Vector3, u: number, w: number) => { for (const s of [-1, 0, 1]) { P.push(p.x, p.y, p.z); S.push(s); U.push(u); TT.push(t.x, t.y, t.z); W.push(w); } };
  put(line[0].clone().addScaledVector(t0, -pad), t0, -pad, prof(0)); for (let i = 0; i < n; i++) put(line[i], i === 0 ? t0 : i === n - 1 ? t1 : line[i + 1].clone().sub(line[i - 1]).normalize(), D[i], prof(D[i] / L)); put(line[n - 1].clone().addScaledVector(t1, pad), t1, L + pad, prof(1));
  for (let i = 0; i <= n; i++) for (const j of [0, 1]) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 1)); g.setAttribute('aT', new THREE.Float32BufferAttribute(TT, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); return { g, L };
}
/** 겉면 모양: 자리·면 방향만 모아 하나로 */
export function skinGeo(L: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const one = (s: THREE.BufferGeometry) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', s.attributes.position); g.setAttribute('normal', s.attributes.normal); if (s.index) g.setIndex(s.index); return g; };
  return L.length === 1 ? one(L[0]) : mergeGeometries(L.map(s => { const g = one(s); return g.index ? g.toNonIndexed() : g; }))!;
}
/** 칼끝 자리들(오래된 것부터)을 부드러운 줄로 잇기: 화면이 느려 자리가 몇 개뿐이어도 각지지 않게 */
export const smooth = (a: number, b: number, c: number, d: number, t: number) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

const LIFE = .15, KEEP = 14, SUB = 4, COLS = (KEEP - 1) * SUB + 1;
interface Cut { a: THREE.Vector3; b: THREE.Vector3; t: number; k: number }
export class EnchFx {
  private U = { uT: { value: 0 }, uC: { value: new THREE.Color() }, uR: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uR2: { value: new THREE.Color() }, uX: { value: 0 }, uO: { value: .3 }, uF: { value: 1 }, uM: { value: 0 } };
  private hU = { ...this.U, uA: { value: 0 }, uW: { value: .1 }, uL: { value: 1 }, uK: { value: 0 } };
  private wU = { ...this.U, uA: { value: 1 }, uW: this.hU.uW, uL: this.hU.uL, uN: { value: 0 }, uG: { value: 0 } };
  private sU = { ...this.U, uA: { value: 0 }, uV: { value: 0 }, uS: { value: 0 }, uD: { value: .8 }, uH: { value: 0 }, uY: { value: new THREE.Vector2(0, 1) } };
  private cU = { ...this.U, uA: { value: 0 } };
  private halo = mat(this.hU, HALO_V, HALO_F); private skin = mat(this.sU, SKIN_V, SKIN_F); private wind = mat(this.wU, WIND_V, WIND_F);
  readonly trail: THREE.Mesh; private pos = new THREE.BufferAttribute(new Float32Array(COLS * 6), 3).setUsage(THREE.DynamicDrawUsage); private inf = new THREE.BufferAttribute(new Float32Array(COLS * 6), 3).setUsage(THREE.DynamicDrawUsage);
  private cuts: Cut[] = []; private pool: Cut[] = []; private k = 1; private acc = 0; private last = new THREE.Vector3(); private lastO = new THREE.Vector3(); private va = new THREE.Vector3(); private vb = new THREE.Vector3(); private cur: THREE.Object3D | null = null;
  constructor(sc: THREE.Scene) {
    const g = new THREE.BufferGeometry(), I: number[] = []; for (let i = 0; i < COLS - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', this.pos); g.setAttribute('aA', this.inf); g.setIndex(I); g.setDrawRange(0, 0);
    this.trail = new THREE.Mesh(g, mat(this.cU, CUT_V, CUT_F)); this.trail.name = 'enchcut'; this.trail.frustumCulled = false; this.trail.visible = false; this.trail.renderOrder = 12; sc.add(this.trail);
    // 재질 미리 준비(warm3d)가 찾도록 안 보이는 조각에 달아 둠: 처음 +5 가 되는 순간 멈칫하지 않게
    const tri = new THREE.BufferGeometry(); for (const [n, s] of [['position', 3], ['normal', 3], ['aS', 1], ['aU', 1], ['aT', 3], ['aW', 1]] as const) tri.setAttribute(n, new THREE.Float32BufferAttribute(new Float32Array(3 * s), s));
    for (const m of [this.halo, this.skin, this.wind]) { const q = new THREE.Mesh(tri, m); q.visible = false; q.frustumCulled = false; sc.add(q); }
  }
  private build(gl: THREE.Object3D): EnchSpec {
    const d = gl.userData as { spec: () => EnchSpec; made?: EnchSpec; L?: number }; if (d.made) return d.made; const s = d.made = d.spec(), h = haloGeo(s.line, s.prof); d.L = h.L;
    const H = new THREE.Mesh(h.g, this.halo); H.renderOrder = 3; H.frustumCulled = false; gl.add(H); if (s.skin.length) { const K = new THREE.Mesh(skinGeo(s.skin), this.skin); K.renderOrder = 4; K.frustumCulled = false; gl.add(K); } const N = new THREE.Mesh(h.g, this.wind); N.renderOrder = 5; N.frustumCulled = false; gl.add(N); return s;
  }
  /** 매 칸. t 는 지금 단계(없으면 끔), hit 은 공격·주문 동작 중인지, night 밤 정도, low 연출 줄이기, q 알갱이 양 */
  update(dt: number, time: number, gl: THREE.Object3D | undefined, body: THREE.Object3D | undefined, t: Ench | null, hit: boolean, night: number, low: boolean, q: number, emit: (x: number, z: number, h: number, c: number, hot: boolean) => void) {
    const on = !!gl && !!t && !!body?.visible; if (gl) gl.visible = on; if (!on || !gl || !t || !body) { this.trail.visible = false; this.cuts.length = 0; this.cur = null; return; }
    const s = this.build(gl), U = this.U; U.uT.value = time % 600; U.uC.value.setHex(t.core); U.uR.value.setHex(t.rim); U.uX.value = t.two ? 1 : 0; if (t.two) { U.uC2.value.setHex(t.two[0]); U.uR2.value.setHex(t.two[1]); } U.uF.value = t.flow; U.uO.value = .5 - .3 * night;
    this.k += ((hit ? 1.35 : 1) - this.k) * Math.min(1, dt * 9); const k = this.k * (low || !t.pulse ? 1 : .86 + .14 * Math.sin(time * Math.PI * 2 / t.pulse)) * (1.15 - .2 * night);
    this.hU.uA.value = t.halo * k; this.hU.uW.value = t.w; this.hU.uL.value = gl.userData.L as number; this.hU.uK.value = t.wisp; this.sU.uA.value = t.skin * k; this.sU.uV.value = t.vein * 1.4; this.sU.uS.value = low ? 0 : t.sweep; U.uM.value = s.mode; { const sw = (time % 600) * .3 % 1 * 2.2 - .4; this.wU.uN.value = t.wind; this.wU.uA.value = this.k; this.wU.uG.value = low || s.mode === 2 ? 0 : t.sweep * Math.exp(-(((sw - 1.04) * 6) ** 2)); } this.sU.uH.value = s.hw; this.sU.uY.value.set(...s.y);
    gl.updateWorldMatrix(true, false); const n = s.line.length;
    // 알갱이: 줄 위 아무 자리에서 떨어져 위로 흩어짐
    this.acc = Math.min(4, this.acc + dt * t.mote * (low ? .35 : 1) * q * (hit ? 1.6 : 1)); while (this.acc >= 1) { this.acc--; const f = Math.random() ** .7 * (n - 1), i = Math.min(n - 2, Math.floor(f)), w = t.w * .45; gl.localToWorld(this.va.copy(s.line[i]).lerp(s.line[i + 1], f - i)); emit(this.va.x + (Math.random() - .5) * w, this.va.z + (Math.random() - .5) * w, this.va.y, t.two && Math.random() < .5 ? t.two[0] : t.mc, t.k >= 3); }
    this.cut(dt, time, gl, body, s, t, low);
  }
  /** 휘두른 자리 */
  private cut(dt: number, time: number, gl: THREE.Object3D, body: THREE.Object3D, s: EnchSpec, t: Ench, low: boolean) {
    if (!s.cut || dt <= 0) { this.trail.visible = false; return; }
    const a = gl.localToWorld(this.va.copy(s.cut[0])), b = gl.localToWorld(this.vb.copy(s.cut[1])), C = this.cuts, o = body.position;
    const jump = this.cur !== gl || b.distanceTo(this.last) > 3 || o.distanceTo(this.lastO) > 1.5, sp = jump ? 0 : Math.hypot(b.x - this.last.x - (o.x - this.lastO.x), b.y - this.last.y - (o.y - this.lastO.y), b.z - this.last.z - (o.z - this.lastO.z)) / dt; if (jump) C.length = 0; this.cur = gl; this.last.copy(b); this.lastO.copy(o);
    const c = this.pool.pop() ?? { a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0, k: 0 }; c.a.copy(a); c.b.copy(b); c.t = time; c.k = trailK(sp); C.push(c); while (C.length > KEEP || (C.length && time - C[0].t > LIFE)) this.pool.push(C.shift()!);
    let top = 0; for (const q of C) top = Math.max(top, q.k); const m = C.length, on = m > 1 && top > .02; this.trail.visible = on; if (!on) return;
    this.cU.uA.value = t.trail * (low ? .6 : 1); const P = this.pos.array as Float32Array, A = this.inf.array as Float32Array; let j = 0;
    const put = (i: number, f: number) => { const q0 = C[Math.max(0, i - 1)], q1 = C[i], q2 = C[Math.min(m - 1, i + 1)], q3 = C[Math.min(m - 1, i + 2)], age = Math.min(1, (time - (q1.t + (q2.t - q1.t) * f)) / LIFE), kk = q1.k + (q2.k - q1.k) * f; for (const e of ['a', 'b'] as const) { P[j * 3] = smooth(q0[e].x, q1[e].x, q2[e].x, q3[e].x, f); P[j * 3 + 1] = smooth(q0[e].y, q1[e].y, q2[e].y, q3[e].y, f); P[j * 3 + 2] = smooth(q0[e].z, q1[e].z, q2[e].z, q3[e].z, f); A[j * 3] = age; A[j * 3 + 1] = e === 'b' ? 1 : 0; A[j * 3 + 2] = kk; j++; } };
    for (let i = 0; i < m - 1; i++) for (let f = 0; f < SUB; f++) put(i, f / SUB); put(m - 1, 0); this.pos.needsUpdate = this.inf.needsUpdate = true; this.trail.geometry.setDrawRange(0, (m - 1) * SUB * 6);
  }
}
