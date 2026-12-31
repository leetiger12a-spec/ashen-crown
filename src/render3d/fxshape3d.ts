// 전투 효과의 모양들(3D v127): 검기 궤적, 땅에 퍼지는 충격파·마법진·그을음, 빛기둥, 불꽃·연기·섬광·불티, 얼음·돌 조각.
// 낳을 때 한 번만 자료를 넣고 움직임은 모두 그래픽 장치가 시간으로 계산(매 프레임 올리는 자료 없음). 종류마다 그리기 1번, 살아 있는 것이 없으면 안 그림.
import * as THREE from 'three';
import { Figs } from './figfx3d.ts';

const NZ = `
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
float f2(vec2 p) { return n2(p) * .55 + n2(p * 2.1 + 7.) * .3 + n2(p * 4.3 + 3.) * .15; }`;
/** a: (자리, 시작 시각) b: (종류마다, 수명) c: (색, 밝기) d: (크기, 종류, 씨앗, 종류마다) */
const HEAD = `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD; uniform float uT; varying vec2 vU; varying vec4 vC; varying float vK; varying float vI; varying float vS; varying float vT;`;
const LIVE = `float t = uT - iA.w, k = t / iB.w; vC = iC; vK = k; vI = iD.y; vS = iD.z; vT = t; if (k < 0. || k >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }`;
const FHEAD = `uniform float uT; varying vec2 vU; varying vec4 vC; varying float vK; varying float vI; varying float vS; varying float vT;\n${NZ}`;
/** col: 색, a: 짙기, op: 뒤를 가리는 정도(0 빛처럼 더함, 1 덮음) */
const OUT = `if (a < .003) discard; a = min(a, 1.); gl_FragColor = vec4(col, 1.);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a * op); }`;

export class Pool {
  readonly mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private at: THREE.InstancedBufferAttribute[]; private next = 0; private end: Float64Array; private U: { uT: { value: number } }; private n: number;
  constructor(sc: THREE.Scene, base: THREE.BufferGeometry, n: number, vs: string, fs: string, order: number, solid = false) {
    this.n = n; this.g.setIndex(base.index); for (const k of Object.keys(base.attributes)) this.g.setAttribute(k, base.attributes[k]);
    this.at = ['iA', 'iB', 'iC', 'iD'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(k, a); return a; }); this.g.instanceCount = n; this.end = new Float64Array(n).fill(-1); for (let i = 0; i < n; i++) { this.at[0].array[i * 4 + 3] = -99; this.at[1].array[i * 4 + 3] = 1; }
    this.U = { uT: { value: 0 } };
    const m = new THREE.ShaderMaterial({ vertexShader: HEAD + vs, fragmentShader: FHEAD + fs, uniforms: this.U, transparent: true, depthWrite: solid, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = order; sc.add(this.mesh);
  }
  put(a: number[], b: number[], c: THREE.Color, al: number, d: number[]) {
    const i = this.next; this.next = (i + 1) % this.n; const L = [a, b, [c.r, c.g, c.b, al], d]; this.at.forEach((q, j) => { (q.array as Float32Array).set(L[j], i * 4); q.addUpdateRange(i * 4, 4); q.needsUpdate = true; }); this.end[i] = a[3] + b[3]; this.mesh.visible = true;
  }
  /** 종류(d.y)가 k 인 것을 지금 거둠 */
  drop(k: number, t: number) { for (let i = 0; i < this.n; i++) if (this.end[i] > t && this.at[3].array[i * 4 + 1] === k) { (this.at[0].array as Float32Array)[i * 4 + 3] = -9999; this.at[0].addUpdateRange(i * 4, 4); this.at[0].needsUpdate = true; this.end[i] = -1; } }
  tick(t: number) { this.U.uT.value = t; if (this.mesh.visible && !this.live(t)) { this.mesh.visible = false; this.at.forEach(q => q.clearUpdateRanges()); } }
  live(t: number) { let n = 0; for (let i = 0; i < this.n; i++) if (this.end[i] > t) n++; return n; }
}

/** 땅에 까는 판(-1~1). b: (처음 크기 비율, 0, 0, 수명) */
const DISC_V = `void main() { ${LIVE} vU = position.xz; vec3 p = iA.xyz + vec3(position.x, 0., position.z) * iD.x; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); vS = iD.z + iB.x * 0.; vT = iB.x; }`;
const DISC_F = `
void main() { float r = length(vU); if (r > 1.) discard; vec2 dr = vU / max(r, 1e-3); vec3 col = vC.rgb; float a = 0., op = 0., e = 1. - pow(1. - vK, 3.);
  if (vI < .5) { float R = mix(vT, .96, e), n = n2(dr * 11. + vS) * .6 + n2(dr * 27. + vS) * .4, d = r - R + (n - .5) * .05, st = pow(n2(vec2(n2(dr * 16. + vS) * 26., r * 2.2)), 2.); a = (pow(smoothstep(-.24, -.01, d), 2.4) * (.10 + 1.1 * st) + smoothstep(-.035, 0., d) * .5) * smoothstep(.02, 0., d) * pow(1. - vK, 1.4); col = mix(col, vec3(1.), smoothstep(-.05, 0., d) * .35 * (1. - vK)); op = .45; }
  else if (vI < 1.5) { float w = fwidth(r) * 1.2, A = atan(vU.y, vU.x) + vK * 1.6 + vS; float ln = 0.; for (int i = 0; i < 3; i++) { float R = i == 0 ? .93 : i == 1 ? .74 : .34; ln += smoothstep(.016 + w, .004, abs(r - R)); } vec2 q = vec2(cos(A), sin(A)) * r; for (int i = 0; i < 6; i++) { float z = float(i) * 1.0472; vec2 nn = vec2(cos(z), sin(z)); ln += smoothstep(.014 + w, .003, abs(dot(q, nn) - .37)) * step(r, .74) * step(.34, r); }
    float gl = fract(A / 6.2832 * 24.), gi = floor(A / 6.2832 * 24.), y = (r - .77) / .13; if (y > 0. && y < 1.) { vec2 c = vec2(gl * 3., y * 4.); ln += step(.42, h2(floor(c) + gi * 3.7 + vS)) * step(.12, gl) * step(gl, .88) * .8; } a = (min(ln, 1.4) + .16 * smoothstep(1., .2, r)) * smoothstep(0., .18, vK) * smoothstep(1., .55, vK) * smoothstep(vK * 3.2, vK * 3.2 - .3, r) * (.45 + .45 * n2(vU * 6. + uT)); op = .35; }
  else if (vI < 2.5) { float n = f2(vU * 3.2 + vS), m = smoothstep(1., .35, r + (n - .5) * .7), cr = max(1. - smoothstep(0., .035, abs(n2(vU * 9. + vS * 2.) - .5)), .7 - smoothstep(0., .04, abs(n2(vU * 17. + vS) - .5))); float hot = smoothstep(.55, .0, vK); col = mix(vec3(.022, .017, .014), vC.rgb * 2.2, cr * hot * m); a = m * smoothstep(1., .6, vK) * .78; op = 1.; }
  else if (vI < 3.5) { float R = mix(vT, .96, 1. - (1. - vK) * (1. - vK)), d = r - R; a = smoothstep(-.13, 0., d) * smoothstep(.03, 0., d) * (1. - vK); col = mix(col, vec3(1.), smoothstep(-.03, 0., d) * .4); }
  else { float n = f2(vU * 4. + uT * .25), f = vK, edge = smoothstep(.05, .0, abs(r - .965)), fill = smoothstep(f + .015, f - .02, r); a = edge * .95 + (.10 + .16 * n) + fill * (.16 + .22 * smoothstep(f - .35, f, r)) + smoothstep(.03, 0., abs(r - f)) * .8; a *= smoothstep(1., .98, r) * smoothstep(0., .06, vK); op = .35; }
  a *= vC.a; ${OUT}`;

/** 휘두른 궤적. b: (방향, 기울기, 도는 각(부호 = 방향), 수명) d.w: 두께 비율 */
const ARC_V = `void main() { ${LIVE} vU = uv; float sp = iB.z, th = (uv.x - .5) * sp, tap = pow(sin(3.14159 * clamp(uv.x, 0., 1.)), .7), rr = iD.x * (1. + .10 * k) * (1. - iD.w * tap * (1. - uv.y)); vec3 q = vec3(cos(th) * rr, 0., sin(th) * rr); float ct = cos(iB.y), st = sin(iB.y); q = vec3(q.x, -q.z * st, q.z * ct); float cy = cos(iB.x), sy = sin(iB.x); q = vec3(q.x * cy - q.z * sy, q.y, q.x * sy + q.z * cy); vec3 p = iA.xyz + q; p.y = max(p.y, .04); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const ARC_F = `
void main() { float hd = 1. - pow(1. - clamp(vK * 2.6, 0., 1.), 2.), bh = hd - vU.x, v = vU.y; if (bh < 0.) discard; float st = n2(vec2(v * 17. + vS * 31., vU.x * 2.6 + vS)), fi = n2(vec2(v * 46. + vS * 11., vU.x * 4.)), er = smoothstep(vK * 1.35 - .42, vK * 1.35 - .05, st * .65 + v * .35);
  float body = pow(v, 3.2) * (.08 + 1.15 * st * st) * (.6 + .7 * fi), edge = smoothstep(.86, .985, v) * smoothstep(1., .992, v), a = (body * 1.05 + edge * 1.25) * er * exp(-bh * (1. + vK * 2.5)) * smoothstep(1., .6, vK) * smoothstep(0., .06, vU.x) * smoothstep(1., .95, vU.x);
  vec3 col = mix(vC.rgb, vec3(1.), clamp(edge * .75 + pow(v, 12.) * .35 + smoothstep(.12, .0, bh) * .35, 0., 1.)); float op = .4; a *= vC.a; ${OUT}`;

/** 빛기둥. b: (0, 0, 높이, 수명) */
const PIL_V = `void main() { ${LIVE} vU = uv; float gw = smoothstep(0., .25, k), fl = 1. + .55 * pow(1. - uv.y, 4.); vec3 p = iA.xyz + vec3(position.x * iD.x * fl, uv.y * iB.z * gw, position.z * iD.x * fl); vI = abs(dot(normalize(position.xz), normalize((cameraPosition - p).xz))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const PIL_F = `
void main() { float A = vU.x * 6.2832; vec2 c = vec2(cos(A), sin(A)); float s1 = n2(vec2(n2(c * 4. + vS) * 14., vU.y * 1.6 - vT * 2.6)), s2 = n2(vec2(n2(c * 9. + vS + 5.) * 22., vU.y * 3. - vT * 4.2)), y = 1. - vU.y; float a = pow(y, 1.25) * (.10 + .85 * pow(s1, 2.2) + .55 * pow(s2, 4.)) * smoothstep(0., .14, vK) * smoothstep(1., .45, vK); a *= smoothstep(.02, .75, vI) * 1.3;   // 옆 테두리를 풀어 유리관처럼 보이지 않게
  vec3 col = mix(vC.rgb, vec3(1.), .45 * pow(s2, 3.) + .3 * pow(y, 6.)); float op = 0.; a *= vC.a; ${OUT}`;

/** 화면을 보는 조각. b: (속도, 수명) d: (크기, 0 불꽃·1 연기·2 섬광·3 불티, 씨앗, 중력) */
const PUF_V = `void main() { ${LIVE} vU = position.xy; float dg = (1. - exp(-t * 2.6)) / 2.6; vec3 v = iB.xyz; vec4 mv; vec3 G = vec3(0., -.5 * iD.w * t * t, 0.);
  if (iD.y > 3.5) { vec4 a = viewMatrix * vec4(iA.xyz, 1.), b = viewMatrix * vec4(iA.xyz + v, 1.); vec2 d = normalize(b.xy - a.xy + 1e-5); mv = mix(a, b, position.y * .5 + .5); mv.xy += vec2(-d.y, d.x) * position.x * iD.x + d * position.y * iD.x * .12; }   // 번개 토막: 제자리
  else if (iD.y > 2.5) { float dt = min(t, .055); vec3 p1 = iA.xyz + v * t + G, p0 = iA.xyz + v * (t - dt) + vec3(0., -.5 * iD.w * (t - dt) * (t - dt), 0.); p1.y = max(p1.y, .03); p0.y = max(p0.y, .03); vec4 a = viewMatrix * vec4(p0, 1.), b = viewMatrix * vec4(p1, 1.); vec2 d = b.xy - a.xy; float L = length(d); d = L > 1e-4 ? d / L : vec2(0., 1.); mv = mix(a, b, position.y * .5 + .5); mv.xy += vec2(-d.y, d.x) * position.x * iD.x * (1. - .6 * k) + d * position.y * iD.x; }
  else { vec3 p = iA.xyz + v * dg + G; p.y = max(p.y, .05); float s = iD.y > 1.5 ? iD.x * (.55 + .7 * k) : iD.x * (.45 + (iD.y > .5 ? 1.5 : .95) * (1. - exp(-k * 3.))); float an = iD.z * 6.28 + (iD.y > 1.5 ? 0. : k * (iD.z - .5) * 2.); mv = viewMatrix * vec4(p, 1.); mv.xy += mat2(cos(an), sin(an), -sin(an), cos(an)) * position.xy * s; mv.z += s * .35; }
  gl_Position = projectionMatrix * mv; }`;
const PUF_F = `
void main() { float r = length(vU), a = 0., op = 0.; vec3 col = vC.rgb;
  if (vI < .5) { vec2 q = vU * 1.7 + vS * 40.; float w = n2(q * 1.3 + vK * 2.), n = f2(q + vec2(w, -vK * 1.8 - w)) * .7 + n2(q * 7. - vK * 3.) * .3, m = smoothstep(1., .0, r + (n - .5) * .9), ht = m * 1.25 - vK * .95 + (n - .5) * 1.1; a = m * smoothstep(0., .5, m) * smoothstep(1., .55, vK) * (.35 + .65 * smoothstep(-.2, .4, ht)); vec3 hot = mix(vC.rgb * vec3(.30, .12, .06), vC.rgb * .95, smoothstep(.0, .55, ht)); hot = mix(hot, vec3(1.05, .62, .20), smoothstep(.5, 1.05, ht)); col = mix(vec3(.05, .04, .035), hot, smoothstep(-.35, .25, ht)); op = mix(.95, .62, smoothstep(0., .8, ht)); }
  else if (vI < 1.5) { vec2 q = vU * 1.8 + vS * 40.; float w = n2(q + vK), n = f2(q * 1.4 + w * 1.6 + vK * .7) * .7 + n2(q * 6. + w * 3.) * .3, m = smoothstep(.95, .1, r + (n - .5) * 1.5); a = m * (.35 + 1.1 * smoothstep(.3, .7, n)) * smoothstep(0., .12, vK) * pow(1. - vK, 1.2) * .8; col = vC.rgb * (.45 + .5 * smoothstep(-.8, .9, vU.y + (n - .5)) + .5 * n); op = 1.; }
  else if (vI < 2.5) { float g = pow(max(0., 1. - r), 3.), an = atan(vU.y, vU.x), ry = pow(abs(cos(an * 2.)), 60.) + .6 * pow(abs(cos(an * 2. + 1.3 + vS)), 90.) + .4 * pow(abs(cos(an * 3. + vS * 9.)), 60.); a = (g * 1.5 + ry * pow(max(0., 1. - r), 1.6) * .9) * pow(1. - vK, 1.5); col = mix(vC.rgb, vec3(1.), clamp(g * 1.6, 0., 1.)); }
  else if (vI > 3.5) { float cr = pow(1. - abs(vU.x), 9.), fk = step(.32, fract(vK * 3.3 + vS * .2)); a = (cr * 1.6 + pow(1. - abs(vU.x), 2.5) * .42) * (1. - vK * vK) * mix(.35, 1., fk); col = mix(vC.rgb, vec3(1.), clamp(cr * 1.5, 0., 1.)); }
  else { a = (1. - vU.x * vU.x) * smoothstep(-1., .7, vU.y) * smoothstep(1., .85, vU.y) * (1. - vK * vK); col = mix(vC.rgb, vec3(1.), .55 * smoothstep(.2, .9, vU.y) * (1. - vK)); a *= 1.4; }
  a *= vC.a; ${OUT}`;

/** 조각(깎인 돌·얼음). b: (속도, 수명) d: (크기, 0 얼음·1 돌·2 달군 돌, 씨앗, 중력) */
const SHD_V = `varying vec3 vN; varying vec3 vP; void main() { ${LIVE} vU = uv; float s = iD.x * smoothstep(1., .72, k), an = iD.z * 6.28 + t * (4. + 9. * fract(iD.z * 17.)); vec3 ax = normalize(vec3(fract(iD.z * 7.) - .5, fract(iD.z * 13.) - .3, fract(iD.z * 23.) - .5) + 1e-3); vec3 o = iA.xyz + iB.xyz * t + vec3(0., -.5 * iD.w * t * t, 0.); if (o.y < s * .4 && iD.w > 0.) { float tl = (iB.y + sqrt(max(0., iB.y * iB.y + 2. * iD.w * max(0., iA.y - s * .4)))) / iD.w; o = iA.xyz + iB.xyz * min(t, tl); o.y = s * .4; an = iD.z * 6.28 + tl * (4. + 9. * fract(iD.z * 17.)); }
  float c = cos(an), n = sin(an); vec3 q = position * s * (iD.y < .5 ? vec3(.55, 1.5, .55) : iD.y < 2.5 ? vec3(1.) : iD.y < 3.5 ? vec3(1.15, .85, .2) : vec3(.5, 1., .08)); vec3 m = normal; q = q * c + cross(ax, q) * n + ax * dot(ax, q) * (1. - c); m = m * c + cross(ax, m) * n + ax * dot(ax, m) * (1. - c); vN = m; vP = position; vec4 w = vec4(o + q, 1.); vU = normalize(cameraPosition - w.xyz).xz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SHD_F = `varying vec3 vN; varying vec3 vP;
void main() { vec3 n = normalize(vN); float l = .35 + .75 * max(0., dot(n, normalize(vec3(.5, .8, .3)))), a = 1., op = 1.; vec3 col = vC.rgb * l; if (vI < .5) { float f = pow(abs(dot(n, normalize(vec3(-.4, .5, .75)))), 12.); col = mix(vC.rgb * (.35 + .6 * l), vec3(1.), f * .9 + .15); a = .86; op = .8; } else if (vI > 2.5) { float f = pow(abs(dot(n, normalize(vec3(-.4, .5, .75)))), vI < 3.5 ? 22. : 4.); col = vC.rgb * (.45 + .75 * l) + (vI < 3.5 ? f * .85 : f * .12); } else { float g = n2(vP.xy * 4. + vS * 9. + vP.z * 5.); col *= .6 + .7 * g; if (vI > 1.5) { float cr = 1. - smoothstep(0., .07, abs(g - .5)); col = mix(col * .35, vec3(1.7, .42, .07), clamp(cr * .9 + .1, 0., 1.)); } } a *= vC.a; ${OUT}`;

const plane = (seg = 1) => { const g = new THREE.PlaneGeometry(2, 2, seg, 1); return g; };
/** 날카롭게 깎인 덩이 */
function chunk() { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .5 * Math.abs(Math.sin(x * 12.9 + y * 7.3 + z * 4.1)); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }

/** 덩이로 그리는 조각(나머지는 화면을 보는 판). plate 납작한 쇠판, leaf 얇은 잎 */
const SOLID: Record<string, 1> = { ice: 1, rock: 1, hot: 1, plate: 1, leaf: 1 };
export class Shapes {
  t = 0; private c = new THREE.Color(); private disc: Pool; private arcs: Pool; private pil: Pool; private puf: Pool; private shd: Pool; /** 화질을 낮추면 조각 수를 줄임(0~1) */ k = 1;
  /** 252 입체 모양(칼·매·병사…) */ readonly fig: Figs;
  constructor(sc: THREE.Scene) {
    this.fig = new Figs(sc); const cyl = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true);
    this.disc = new Pool(sc, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 40, DISC_V, DISC_F, 8); this.arcs = new Pool(sc, plane(48), 24, ARC_V, ARC_F, 12); this.pil = new Pool(sc, cyl, 12, PIL_V, PIL_F, 9); this.puf = new Pool(sc, plane(), 420, PUF_V, PUF_F, 11); this.shd = new Pool(sc, chunk(), 120, SHD_V, SHD_F, 7, true);
  }
  private col(c: number) { return this.c.setHex(c); }
  /** 땅 고리: s0→s1(m) */
  disk(kind: 'shock' | 'rune' | 'scorch' | 'ring' | 'warn', x: number, y: number, c: number, s0: number, s1: number, life: number, a = 1, h = .05, wait = 0) { const S = Math.max(s0, s1) || 1; this.disc.put([x, h, y, this.t + wait], [s0 / S, 0, 0, life], this.col(c), a, [S, { shock: 0, rune: 1, scorch: 2, ring: 3, warn: 4 }[kind], Math.random() * 9, 0]); if (kind === 'rune' || kind === 'warn') { this.over.push([x, y, S, this.t + wait, this.t + wait + life]); if (this.over.length > 24) this.over.shift(); } }
  /** 마법진·위험 알림이 깔린 자리 [x, y, 반지름, 처음, 끝]: 세트 문양(201)이 그동안 비켜 줌 */ private over: [number, number, number, number, number][] = [];
  covered(x: number, y: number) { if (!this.over.length) return false; this.over = this.over.filter(o => o[4] > this.t); return this.over.some(o => o[3] <= this.t && Math.hypot(o[0] - x, o[1] - y) < o[2] + 1); }
  /** 남은 바닥 알림을 거둠(공격이 끊겼을 때) */
  unwarn() { this.disc.drop(4, this.t); this.over = []; }
  /** 궤적: 가운데(x,h,y), 방향 yaw, 기울기 tilt, 도는 각 span */
  arc(x: number, h: number, y: number, r: number, yaw: number, tilt: number, span: number, life: number, c: number, a = 1, w = .45, wait = 0) { this.arcs.put([x, h, y, this.t + wait], [yaw, tilt, span, life], this.col(c), a, [r, 0, Math.random(), w]); }
  pillar(x: number, y: number, c: number, r: number, h: number, life: number, a = 1, wait = 0) { this.pil.put([x, .03, y, this.t + wait], [0, 0, h, life], this.col(c), a, [r, 0, Math.random() * 9, 0]); }
  /** 조각을 흩뿌림: 옆 빠르기 v, 위 빠르기 up(m/s), 중력 g, 흩어진 반지름 sp */
  spray(kind: 'fire' | 'smoke' | 'flash' | 'spark' | 'ice' | 'rock' | 'hot' | 'plate' | 'leaf', x: number, h: number, y: number, n: number, c: number, o: { v?: number; up?: number; g?: number; life?: number; size?: number; sp?: number; a?: number; wait?: number }) {
    n = Math.max(1, Math.round(n * (n > 2 ? this.k : 1))); const { v = 0, up = 0, g = 0, life = .6, size = .4, sp = 0, a = 1, wait = 0 } = o, id = { fire: 0, smoke: 1, flash: 2, spark: 3, ice: 0, rock: 1, hot: 2, plate: 3, leaf: 4 }[kind], P = kind in SOLID ? this.shd : this.puf;
    for (let i = 0; i < n; i++) { const A = (i + Math.random()) / n * Math.PI * 2, V = v * (.35 + .65 * Math.random()), R = sp * Math.sqrt(Math.random()), B = Math.random() * Math.PI * 2; P.put([x + Math.cos(B) * R, h * (.8 + .4 * Math.random()), y + Math.sin(B) * R, this.t + wait * (.5 + Math.random())], [Math.cos(A) * V, up * (.5 + .7 * Math.random()), Math.sin(A) * V, life * (.65 + .5 * Math.random())], this.col(c), a, [size * (.7 + .6 * Math.random()), id, Math.random(), g]); }
  }
  /** 정한 속도로 하나 */
  shoot(kind: 'spark' | 'hot' | 'fire' | 'smoke' | 'flash' | 'ice' | 'rock' | 'plate' | 'leaf', p: number[], v: number[], life: number, c: number, size: number, g = 0, wait = 0, a = 1) { const s = kind in SOLID; (s ? this.shd : this.puf).put([p[0], p[1], p[2], this.t + wait], [v[0], v[1], v[2], life], this.col(c), a, [size, { spark: 3, hot: 2, fire: 0, smoke: 1, flash: 2, ice: 0, rock: 1, plate: 3, leaf: 4 }[kind], Math.random(), g]); }
  /** 번개 한 토막(가만히 있다 깜빡이며 사라짐): p 에서 q 까지 */
  bolt(p: number[], q: number[], life: number, c: number, size: number, wait = 0, a = 1) { this.puf.put([p[0], p[1], p[2], this.t + wait], [q[0] - p[0], q[1] - p[1], q[2] - p[2], life], this.col(c), a, [size, 4, 0, 0]); }
  update(dt: number) { this.t += dt; for (const p of [this.disc, this.arcs, this.pil, this.puf, this.shd]) p.tick(this.t); this.fig.update(dt); }
  live() { return [this.disc, this.arcs, this.pil, this.puf, this.shd].reduce((n, p) => n + p.live(this.t), 0) + this.fig.live(); }
}
