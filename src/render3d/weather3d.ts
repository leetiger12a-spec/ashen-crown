// 89 날씨 입자: 비(가는 띠·바닥 물튀김·젖은 땅)·눈(흰 점)·재(회색 점). 주인공 둘레 24m 상자 안에서만 돌리고 상자 밖은 반대편으로 넘김. 새 모델 없음
import * as THREE from 'three';
import type { Weather } from '../data/weather';

const R = 12, TOP = 14, NR = 1500, NS = 420, NF = 420;
/** 땅이 젖은 정도(0 마름 ~ 1): 비가 오면 천천히 차고 그치면 더 천천히 마름. 바닥 재질(terrain3d)이 같이 씀 */
export const WET = { value: 0 };
/** 지금 내리는 비의 세기(0~1): 물면에 빗방울 물결 */
export const RAIN = { value: 0 };
/** 빗방울이 웅덩이에 만드는 동그란 물결(칸마다 하나씩, 두 겹) */
export const RIPPLE = `
#define SKYC vec3(.34, .40, .48)
vec2 ripples(vec2 p, float t) { vec2 g = vec2(0.); for (int l = 0; l < 2; l++) { vec2 q = p * (l == 0 ? 2.6 : 3.7) + float(l) * 5.3, i = floor(q), f = fract(q); float s = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), c = t * 1.3 + s * 9., n = floor(c), u = fract(c); vec2 o = .3 + .4 * vec2(fract(s * 71. + n * .37), fract(s * 37. + n * .61)), d = f - o; float r = length(d) + 1e-4; g += step(.45, fract(s * 13. + n * .29)) * d / r * sin((r - u * .42) * 60.) * smoothstep(.10, .0, abs(r - u * .42)) * (1. - u) * smoothstep(.5, .3, r); } return g; }
`;
/** 빗줄기: 한 가닥이 카메라를 보는 가는 띠. 움직임은 모두 그래픽 장치에서 계산(주인공을 따라 되풀이되는 상자) */
function rainMesh(): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  const a = new Float32Array(NR * 4); for (let i = 0; i < NR * 4; i++) a[i] = Math.random(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = NR;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uL: { value: new THREE.Color(0xb8c8e0) } },
    vertexShader: `attribute vec4 aR; uniform float uT; uniform vec3 uC; varying vec2 vP; varying float vK;
void main() { float R = ${R.toFixed(1)}, H = ${TOP.toFixed(1)}, v = 15. + 5. * aR.w; vec3 w = normalize(vec3(-.13, -1., -.06)); float y = H - mod(aR.y * H + uT * v, H); vec2 b = aR.xz * 2. * R + w.xz * (H - y); vec3 p = vec3(uC.x + mod(b.x - uC.x + R, 2. * R) - R, y, uC.z + mod(b.y - uC.z + R, 2. * R) - R);
  float L = .7 + .7 * aR.w; vec3 q = p - w * L * position.y; vec3 e = normalize(cross(w, cameraPosition - p)); vec4 mv = viewMatrix * vec4(q + e * position.x * (.008 + .007 * aR.w), 1.); vP = position.xy; vK = (.45 + .55 * aR.w) * smoothstep(1., .7, length(p.xz - uC.xz) / R) * smoothstep(3., 9., distance(p, cameraPosition)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA; uniform vec3 uL; varying vec2 vP; varying float vK; void main() { float a = (1. - abs(vP.x)) * smoothstep(0., .12, vP.y) * pow(1. - vP.y, .8) * vK * uA; if (a < .004) discard; gl_FragColor = vec4(uL * (.8 + .5 * vP.y), a); #include <colorspace_fragment>
}`.replace(' #include', '\n#include') });
  return new THREE.Mesh(g, m);
}
/** 물튀김: 바닥에 퍼지는 고리와 가운데서 튀는 물방울 기둥. 자리는 한 번 끝날 때마다 새로 뽑음 */
function splashMesh(): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1, 0, 1, 1, 0, 1, -1, 1, 1, 1, 1, 1], 3)); g.setIndex([0, 2, 1, 1, 2, 3, 4, 5, 6, 6, 5, 7]);
  const a = new Float32Array(NS * 2); for (let i = 0; i < NS * 2; i++) a[i] = Math.random(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 2)); g.instanceCount = NS;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uL: { value: new THREE.Color(0xc4d4e6) } },
    vertexShader: `attribute vec2 aR; uniform float uT; uniform vec3 uC; varying vec3 vP; varying float vU;
float h(float n) { return fract(sin(n) * 43758.5453); }
void main() { float R = ${(R - 2).toFixed(1)}, q = uT / .42 + aR.x * 7., n = floor(q); vU = fract(q); vec2 b = vec2(h(n * 1.31 + aR.y * 91.7), h(n * 2.17 + aR.y * 53.3)) * 2. * R; vec3 p = vec3(uC.x + mod(b.x - uC.x + R, 2. * R) - R, .03, uC.z + mod(b.y - uC.z + R, 2. * R) - R); vP = position;
  if (position.z < .5) { float r = .03 + .13 * vU; p.xz += position.xy * r; } else { vec3 e = normalize(vec3(cameraPosition.z - p.z, 0., p.x - cameraPosition.x)); p += e * position.x * .05 + vec3(0., position.y * .12 * sin(vU * 3.1416), 0.); }
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uA; uniform vec3 uL; varying vec3 vP; varying float vU; void main() { float a; if (vP.z < .5) { float r = length(vP.xy); a = smoothstep(.62, .82, r) * smoothstep(1., .88, r) * (1. - vU) * .34; } else { float s = abs(abs(vP.x) - .55 * vP.y); a = smoothstep(.22, .0, s) * smoothstep(1., .3, vP.y) * (1. - vU) * .7; } a *= uA; if (a < .004) discard; gl_FragColor = vec4(uL, a); #include <colorspace_fragment>
}`.replace(' #include', '\n#include') });
  return new THREE.Mesh(g, m);
}
export class Weather3D {
  private rain = rainMesh(); private splash = splashMesh(); private flake: THREE.Points; private fp: Float32Array; private t = 0;
  private ra = 0; private fa = 0; private fk: Weather = '';
  constructor(sc: THREE.Scene) {
    this.fp = new Float32Array(NF * 3);
    for (let i = 0; i < NF; i++) { this.fp[i * 3] = (Math.random() * 2 - 1) * R; this.fp[i * 3 + 1] = Math.random() * TOP; this.fp[i * 3 + 2] = (Math.random() * 2 - 1) * R; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(this.fp, 3));
    this.flake = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffffff, size: .09, transparent: true, opacity: 0, depthWrite: false }));
    (this.flake.material as THREE.PointsMaterial).onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(.5, .12, length(gl_PointCoord - .5));\n#include <opaque_fragment>'); };   // 네모 점 → 가장자리가 풀린 둥근 눈송이
    for (const o of [this.rain, this.splash, this.flake]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 5; sc.add(o); }
  }
  /** cx·cz: 주인공 위치(m), w: 지금 날씨 */
  update(dt: number, cx: number, cz: number, w: Weather, roof = false, light = 1) {
    if (roof) this.ra = this.fa = WET.value = 0; this.t += dt; WET.value = Math.min(1, Math.max(0, WET.value + dt * (w === 'rain' ? .14 : -.035)));
    const rt = w === 'rain' ? 1 : 0, ft = w === 'snow' ? .85 : w === 'ash' ? .6 : 0;
    this.ra += Math.sign(rt - this.ra) * Math.min(Math.abs(rt - this.ra), dt * .4); this.fa += Math.sign(ft - this.fa) * Math.min(Math.abs(ft - this.fa), dt * .4);
    if (w === 'snow' || w === 'ash') this.fk = w;
    RAIN.value = this.ra; for (const o of [this.rain, this.splash]) { o.visible = this.ra > .01; const u = o.material.uniforms; u.uT.value = this.t % 4000; u.uC.value.set(cx, 0, cz); u.uA.value = this.ra * (o === this.rain ? .85 : .9) * (.45 + .55 * light); }
    const fm = this.flake.material as THREE.PointsMaterial; fm.opacity = this.fa; fm.color.setHex(this.fk === 'ash' ? 0x8a8580 : 0xffffff); this.flake.visible = this.fa > .01;
    if (this.flake.visible) {
      const p = this.fp, v = (this.fk === 'ash' ? .55 : .9) * dt, t = performance.now() / 1000;
      for (let i = 0; i < NF; i++) { const j = i * 3; p[j + 1] -= v * (1 + (i % 5) * .12); p[j] += Math.sin(t + i) * .3 * dt;
        if (p[j + 1] < 0) p[j + 1] = TOP;
        if (p[j] - cx > R) p[j] -= 2 * R; else if (cx - p[j] > R) p[j] += 2 * R;
        if (p[j + 2] - cz > R) p[j + 2] -= 2 * R; else if (cz - p[j + 2] > R) p[j + 2] += 2 * R; }
      this.flake.geometry.attributes.position.needsUpdate = true;
    }
  }
}
