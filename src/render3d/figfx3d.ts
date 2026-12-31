// 252 새 스킬의 입체 모양: 칼·얼음 송곳·매·금빛 병사·사자 머리·사슬 고리·검은 별. 빛줄기(fxshape3d 의 bolt)로는 흰 막대처럼 보여 따로 둠.
// 종류마다 인스턴스 한 묶음(그리기 1번), 처음 쓸 때 만듦. 같은 key 로 다시 부르면 새로 만들지 않고 수명과 자리만 이어 감(장판이 도는 동안 끊기지 않음).
import * as THREE from 'three'; import { carveLion, LION_VS, LION_FS } from './lion3d.ts';
export type FigKind = 'sword' | 'ice' | 'hawk' | 'guard' | 'lion' | 'link' | 'orb';
/** 자리(가운데에서), 도는 각(yaw)·기울기(pitch)·구름(roll), 크기 */
export interface Pose3 { x?: number; h: number; y?: number; yaw?: number; pitch?: number; roll?: number; /** 제 긴 축(+y) 둘레로 돌린 각 */ tw?: number; s?: number }
export interface FigOpt { key?: string; x: number; y: number; life: number; wait?: number; /** 나타나고 사라지는 데 걸리는 초 */ in?: number; out?: number; f: (age: number, t: number) => Pose3 }
interface Live extends FigOpt { t0: number; end: number; cx: number; cy: number }
const CAP: Record<FigKind, number> = { sword: 12, ice: 40, hawk: 6, guard: 8, lion: 2, link: 90, orb: 3 };
/** 빛깔 입힌 조각들을 한 모양으로 */
class Mix { P: number[] = []; N: number[] = []; C: number[] = [];
  add(g: THREE.BufferGeometry, c: number, tip?: number) { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, a = new THREE.Color(c), b = new THREE.Color(tip ?? c); q.computeBoundingBox(); const lo = q.boundingBox!.min.y, hi = q.boundingBox!.max.y; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - lo) / Math.max(1e-6, hi - lo); this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.C.push(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k); } return this; }
  tri(L: [number, number, number][][], c: number) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flat(2), 3)); g.computeVertexNormals(); return this.add(g, c); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); return g; } }
const ball = (x: number, y: number, z: number, a: number, b = a, c = a, n = 12) => new THREE.SphereGeometry(1, n, Math.max(6, n * .7 | 0)).scale(a, b, c).translate(x, y, z), cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n), cyl = (a: number, b: number, h: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n), M = (g: THREE.BufferGeometry, rx: number, ry: number, rz: number, x: number, y: number, z: number) => g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), PI = Math.PI;
export const FIG: Record<FigKind, () => THREE.BufferGeometry> = {
  // 칼끝이 +y, 손잡이 끝이 0. 길이 1.35
  sword: () => new Mix().add(cyl(.052, .066, .82, 4).rotateY(PI / 4).scale(1, 1, .34).translate(0, .72, 0), 0x9cc8ff, 0xf4fbff).add(cone(.0735, .2, 4).rotateY(PI / 4).scale(1, 1, .34).translate(0, 1.23, 0), 0xf4fbff).add(cyl(.028, .034, .36, 5).scale(1, 1, .3).translate(0, .24, 0), 0x6a4a30).add(M(cyl(.024, .036, .22, 6), 0, 0, PI / 2 - .22, -.11, .31, 0), 0xffc040).add(M(cyl(.036, .024, .22, 6), 0, 0, PI / 2 + .22, .11, .31, 0), 0xffc040).add(ball(0, .32, 0, .05, .05, .045), 0xffe8a0).add(ball(0, .03, 0, .045), 0xffc040).done(),
  // 밑동이 0, 끝이 +y. 높이 1
  ice: () => new Mix().add(cyl(.1, .13, .55, 6).translate(0, .27, 0), 0x3a8ad8, 0x8fdcff).add(cone(.1, .47, 6).translate(0, .78, 0), 0x8fdcff, 0xf4fdff).add(M(cone(.055, .46, 5), .1, 0, -.42, .15, .2, .02), 0x4aa0e8, 0xd8f6ff).add(M(cone(.05, .36, 5), -.12, 1, .5, -.14, .16, -.03), 0x4aa0e8, 0xd8f6ff).done(),
  // 앞이 +z, 날개 폭 2.5
  hawk: () => { const m = new Mix().add(ball(0, 0, 0, .13, .115, .36), 0xd8922c).add(ball(0, .06, .36, .1, .095, .12), 0xfff0c0).add(cone(.04, .14, 6).rotateX(PI / 2 + .3).translate(0, .03, .5), 0xff8a20); for (const s of [1, -1]) { const A = (x: number, y: number, z: number): [number, number, number] => [x * s, y, z], F = (L: [number, number, number][][]) => L.flatMap(q => [q, [q[0], q[2], q[1]]]); m.tri(F([[A(.08, .03, .2), A(.62, .2, .3), A(.6, .17, -.12)], [A(.08, .03, .2), A(.6, .17, -.12), A(.08, .02, -.2)]]), 0xe8a838); for (let i = 0; i < 5; i++) { const u = i / 4, a = A(.6, .19, .3 - .4 * u), b = A(.6, .18, .2 - .4 * u); m.tri(F([[a, A(1.28 - .42 * u, .1 - .04 * u, .12 - .62 * u), b]]), i % 2 ? 0xfff0c0 : 0xffc860); } for (let i = 0; i < 4; i++) m.tri(F([[A(.12 + i * .13, .06 + .03 * i, -.12), A(.2 + i * .13, .06 + .03 * i, -.44 + .05 * i), A(.27 + i * .13, .08 + .03 * i, -.12)]]), i % 2 ? 0xffdc90 : 0xe8a838); m.tri(F([[A(0, .02, -.28), A(.17, .0, -.72), A(.05, .02, -.3)], [A(0, .02, -.28), A(.05, 0, -.78), A(0, .0, -.76)]]), 0xffdc90); m.add(ball(s * .075, .08, .42, .018), 0x401800); } return m.done(); },
  // 앞이 +z, 키 1.9
  guard: () => { const m = new Mix(); for (const s of [1, -1]) m.add(M(cyl(.095, .07, .78, 8), 0, 0, 0, s * .12, .42, 0), 0xb87418, 0xf0b840).add(ball(s * .12, .06, .05, .085, .06, .14, 8), 0x8a5410).add(ball(s * .28, 1.4, 0, .15, .13, .15, 10), 0xffe08a).add(M(cyl(.06, .055, .5, 7), -.55, 0, s * .12, s * .32, 1.18, .12), 0xe0a030); m.add(cyl(.24, .17, .56, 10).scale(1, 1, .72).translate(0, 1.13, 0), 0xc88420, 0xffd870).add(cyl(.2, .27, .3, 10).scale(1, 1, .8).translate(0, .78, 0), 0xa86a14, 0xe8ac38).add(ball(0, 1.68, 0, .145, .17, .16), 0xf4c050).add(new THREE.BoxGeometry(.2, .03, .06).translate(0, 1.69, .14), 0x301800).add(new THREE.BoxGeometry(.03, .16, .06).translate(0, 1.62, .145), 0x301800); for (let i = 0; i < 6; i++) { const a = -.9 + i * .42; m.add(M(cone(.045, .2, 5), -a, 0, 0, 0, 1.76 + Math.cos(a) * .13, Math.sin(-a) * .15), 0xd83a20, 0xff8a50); }
    m.add(cyl(.3, .3, .05, 6).scale(.82, 1, 1.15).rotateX(PI / 2).translate(-.3, 1.05, .34), 0xd89a30).add(cyl(.24, .24, .06, 6).scale(.82, 1, 1.15).rotateX(PI / 2).translate(-.3, 1.05, .345), 0xa02818).add(ball(-.3, 1.05, .38, .07, .07, .04, 8), 0xffe8a0).add(M(cyl(.024, .024, 2, 6), PI / 2 - .1, 0, 0, .34, 1.08, .5), 0x8a5a28).add(M(cone(.07, .34, 4), PI / 2 - .1, 0, 0, .34, 1.2, 1.66), 0xffffff); return m.done(); },
  // 앞이 +z, 지름 2 쯤. 깎는 법과 셈은 lion3d.ts
  lion: () => carveLion(),
  link: () => new Mix().add(new THREE.TorusGeometry(.1, .034, 7, 14).scale(1, 1.55, 1), 0xd89020, 0xffe088).done(),
  orb: () => new Mix().add(new THREE.IcosahedronGeometry(1, 4), 0x05020c).done(),
};
const VS = `attribute vec3 color; attribute float aA; uniform float uT; varying vec3 vC, vN, vE; varying float vA;
void main() { vec3 p = position; float x = abs(p.x); if (FLAP > 0.) p.y += (sin(uT * 11. + float(gl_InstanceID) * 1.7) * .32 + .06) * pow(x, 1.35) * step(.09, x); vec4 w = modelViewMatrix * instanceMatrix * vec4(p, 1.); vC = color; vA = aA; vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vE = normalize(-w.xyz); gl_Position = projectionMatrix * w; }`;
const FS = `uniform vec3 uR; uniform float uG; varying vec3 vC, vN, vE; varying float vA;
void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float l = .42 + .62 * max(0., dot(n, normalize(vec3(-.35, .8, .5)))), s = pow(max(0., dot(reflect(-vE, n), normalize(vec3(-.35, .8, .5)))), 22.), r = pow(1. - max(0., dot(n, vE)), 2.4); vec3 c = vC * l * uG + uR * r * .95 + vec3(1.) * s * .5 * step(.1, uG); if (vA < .99 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > vA) discard; gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
}`;
const RIM: Record<FigKind, [number, number]> = { sword: [0x7ab8ff, 1.25], ice: [0xa8ecff, 1.15], hawk: [0xffd070, 1.25], guard: [0xffc850, 1.2], lion: [0xffa030, 1.25], link: [0xffd060, 1.25], orb: [0xa060ff, .05] };
export class Figs {
  t = 0; private P = new Map<FigKind, { m: THREE.InstancedMesh; a: THREE.InstancedBufferAttribute; L: Live[]; u: { value: number } }>(); private o = new THREE.Object3D(); private sc: THREE.Scene;
  constructor(sc: THREE.Scene) { this.sc = sc; this.o.rotation.order = 'YXZ'; }
  private pool(k: FigKind) {
    let p = this.P.get(k); if (p) return p; const g = FIG[k](), a = new THREE.InstancedBufferAttribute(new Float32Array(CAP[k]), 1), u = { value: 0 }; g.setAttribute('aA', a); const m = new THREE.InstancedMesh(g, k === 'lion' ? new THREE.ShaderMaterial({ vertexShader: LION_VS, fragmentShader: LION_FS, uniforms: { uT: u }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide }) : new THREE.ShaderMaterial({ vertexShader: `#define FLAP ${k === 'hawk' ? '1.' : '0.'}\n` + VS, fragmentShader: FS, uniforms: { uT: u, uR: { value: new THREE.Color(RIM[k][0]) }, uG: { value: RIM[k][1] } } }), CAP[k]);
    m.frustumCulled = false; m.count = 0; m.visible = false; this.sc.add(m); p = { m, a, L: [], u }; this.P.set(k, p); return p;
  }
  /** 깎는 데 시간이 드는 모양을 처음 쓰기 전에 미리(295) */
  warm(k: FigKind) { this.pool(k); }
  put(k: FigKind, o: FigOpt) { const p = this.pool(k), was = o.key && p.L.find(q => q.key === o.key && q.end > this.t); if (was) { was.x = o.x; was.y = o.y; was.end = Math.max(was.end, this.t + o.life); return; } if (p.L.length >= CAP[k]) p.L.shift(); p.L.push({ ...o, t0: this.t + (o.wait ?? 0), end: this.t + (o.wait ?? 0) + o.life, cx: o.x, cy: o.y }); }
  update(dt: number) {
    this.t += dt; for (const p of this.P.values()) { if (!p.L.length && !p.m.visible) continue; p.L = p.L.filter(q => q.end > this.t); let n = 0; p.u.value = this.t;
      for (const q of p.L) { if (q.t0 > this.t) continue; const k = 1 - Math.exp(-dt * 12); q.cx += (q.x - q.cx) * k; q.cy += (q.y - q.cy) * k; const age = this.t - q.t0, r = q.f(age, this.t), s = (r.s ?? 1) * Math.min(1, .25 + .75 * age / (q.in ?? .12)); this.o.position.set(q.cx + (r.x ?? 0), r.h, q.cy + (r.y ?? 0)); this.o.rotation.set(r.pitch ?? 0, r.yaw ?? 0, r.roll ?? 0); if (r.tw) this.o.rotateY(r.tw); this.o.scale.setScalar(Math.max(1e-4, s)); this.o.updateMatrix(); p.m.setMatrixAt(n, this.o.matrix); p.a.setX(n++, Math.min(1, age / (q.in ?? .12), (q.end - this.t) / (q.out ?? .22))); }
      p.m.count = n; p.m.visible = n > 0; if (n) { p.m.instanceMatrix.needsUpdate = true; p.a.needsUpdate = true; } }
  }
  live() { let n = 0; for (const p of this.P.values()) n += p.L.length; return n; }
}
