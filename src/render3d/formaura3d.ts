// 변신 아우라(235, 2026-12-30 사용자 "고레벨 변신일수록 아우라가 나오게", "금빛으로 하지"). 레벨만 넣으면 세기·폭·빛깔이 정해짐(auraOf).
// 온몸을 덮는 빛이 아님: ① 몸 뒤에 세운 막 한 장에 뼈 자리로 잰 윤곽만큼 피어오르는 불꽃(몸이 앞을 가림) ② 발밑에 누운 빛 무늬 한 장 ③ 위로 흩어지는 알갱이. 막·무늬는 세모 여섯
import * as THREE from 'three';
import { FORMS, FORM_SET } from '../data/balance.ts';
import { mat, OUT } from './enchant3d.ts';

/** 세기 a, 번지는 폭 w(m), 불꽃이 솟는 정도 up(m), 초당 알갱이 mote, 발밑 무늬 반지름 r 과 별 무늬의 짙기 star */
export interface AuraLook { core: number; rim: number; a: number; w: number; up: number; mote: number; r: number; star: number }
const sm = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, t: number) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t) << s; return o; };
/** 변신이 열리는 레벨 → 아우라. Lv 100 아래는 없음, 200 언저리는 은은한 은빛, 350 부터 금빛이 돌고 600 에서 가장 셈 */
export function auraOf(lv: number): AuraLook | null {
  if (lv < 100) return null; const t = Math.min(1, (lv - 100) / 500), g = sm(.25, .62, t), p = t ** .85;
  return { core: mix(0xdfeaff, 0xffdc7c, g), rim: mix(0x7f9fd8, 0xf09a14, g), a: .24 + .76 * p, w: .13 + .22 * p, up: .06 + .36 * p, mote: 1.5 + 13 * p, r: .72 + .5 * p, star: sm(.35, .8, t) };
}
/** 242 설정의 아우라: 2 켜기(처음), 1 약하게, 0 끄기 */
export const auraMode = (v: unknown): 0 | 1 | 2 => v === 0 || v === 1 ? v : 2;
/** 변신 아우라를 설정만큼 줄임. 약하게: 밝기는 절반 아래, 폭과 불꽃은 낮게, 알갱이는 드물게 */
export const dimAura = (L: AuraLook | null, m: 0 | 1 | 2): AuraLook | null => !L || !m ? null : m === 2 ? L : { ...L, a: L.a * .45, w: L.w * .75, up: L.up * .55, mote: L.mote * .25, star: L.star * .5 };
/** 갑옷 강화 빛: 끄면 없음, 약하게면 갑옷 가장자리의 빛만 남기고 몸 밖으로 번지는 것은 줄임 */
export const dimArm = <T extends { rim: number; vein: number; sweep: number; aura: number; w: number; mote: number }>(g: T | null, m: 0 | 1 | 2): T | null => !g || !m ? null : m === 2 ? g : { ...g, rim: g.rim * .6, vein: g.vein * .5, sweep: g.sweep * .4, aura: g.aura * .35, mote: g.mote * .25 };
/** 변신(FORMS 의 mon)이 열리는 레벨 */
export const formLv = (mon: string): number => { const id = FORMS.find(f => f.mon === mon)?.id; for (const L of Object.values(FORM_SET)) for (const [lv, i] of L) if (i === id) return lv; return 0; };

/** 몸 윤곽을 재는 뼈와 토막 [뼈, 뼈, 굵기, 굵기](판금을 입은 몸, m). top 정수리, hk 망토 뼈와 끝(tail). 망토가 없는 몸은 그 토막을 접음 */
const BN = ['hips', 'chest', 'head', 'uarmL', 'uarmR', 'farmL', 'farmR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR'], HK = ['hk1', 'hk2', 'hk3'], TOP = 15, K0 = 16, TAIL = 19;
export const AURA_SEG: [number, number, number, number][] = [[0, 1, .2, .27], [1, TOP, .2, .13], ...[0, 1].flatMap(s => [[3 + s, 5 + s, .17, .1], [5 + s, 7 + s, .1, .09], [9 + s, 11 + s, .16, .11], [11 + s, 13 + s, .11, .1]] as [number, number, number, number][]), [K0, K0 + 1, .2, .3], [K0 + 1, K0 + 2, .3, .4], [K0 + 2, TAIL, .4, .47]];
const N = AURA_SEG.length, BACK = 1.05, FRONT = 1.3, G0 = .05, TOPR = .2;

const FL_V = `attribute vec2 aP; uniform vec3 uO0; uniform vec3 uRt; uniform vec3 uFw; uniform vec4 uBx; varying vec3 vP;
void main() { vec3 p = uO0 + uRt * mix(uBx.x, uBx.y, aP.x) + uFw * (aP.y < .5 ? -${FRONT} : ${BACK}); p.y = aP.y < 1.5 ? ${G0} : uBx.z; vec4 q = viewMatrix * vec4(p, 1.); vP = q.xyz; gl_Position = projectionMatrix * q; }`;
/** 불꽃: 윤곽에서 멀어진 만큼 옅어지고, 위로 흐르는 잡음이 윤곽을 위로 끌어올려 혀처럼 갈라짐 */
const FL_F = `uniform vec4 uS[${N}]; uniform vec2 uRd[${N}]; uniform vec3 uC0; uniform vec3 uC; uniform vec3 uR; uniform float uA; uniform float uT; uniform float uO; uniform float uUp; uniform float uW; varying vec3 vP;
float body(vec2 p) { float d = 1e3; for (int i = 0; i < ${N}; i++) { if (uRd[i].x <= 0.) continue; vec2 a = p - uS[i].xy, b = uS[i].zw - uS[i].xy; float h = clamp(dot(a, b) / max(dot(b, b), 1e-5), 0., 1.), e = length(a - b * h) - mix(uRd[i].x, uRd[i].y, h), m = clamp(.5 + .5 * (d - e) / .16, 0., 1.); d = mix(d, e, m) - .16 * m * (1. - m); } return d; }
void main() { vec2 p = vP.xy / -vP.z * uC0.z - uC0.xy; float wb = n2(vec2(p.x * 2.5, p.y * 1.6 - uT * .9)) - .5, n1 = n2(vec2(p.x * 4.2 + wb * 1.6, p.y * 1.1 - uT * 1.1)), n = n2(vec2(p.x * 11. + wb * 5., p.y * 2.4 - uT * 2.1)) * .65 + n2(vec2(p.x * 23. + wb * 8., p.y * 4.6 - uT * 3.2)) * .35;
  float x = max(0., body(p - vec2(0., uUp * smoothstep(.15, .85, n1) * smoothstep(-1., .6, p.y)))) / uW; if (x >= 1.) discard;   // 큰 물결이 윤곽을 위로 들어 올리고, 가는 결이 불꽃 줄기를 냄
  float e = 1. - x, a = e * e * (.3 + .85 * smoothstep(.2, .85, n)) + e * e * e * e * .22; vec3 col = mix(uR, uC, smoothstep(.35, 1.05, a)); float op = uO; a *= uA; ${OUT} }`;
const RG_V = 'uniform vec3 uO0; uniform float uRr; varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(uO0.x + position.x * uRr, uO0.y, uO0.z + position.y * uRr, 1.); }';
/** 발밑: 옅은 빛 웅덩이, 가는 고리 둘, 천천히 도는 여덟 갈래 별(망토·가슴의 문장과 같은 별) */
const RG_F = `uniform vec3 uC; uniform vec3 uR; uniform float uA; uniform float uT; uniform float uO; uniform float uSt; varying vec2 vQ;
void main() { float r = length(vQ); if (r >= 1.) discard; float an = atan(vQ.y, vQ.x) + uT * .12, w = max(fwidth(r), .004), n = n2(vec2(an * 2.5, r * 5. - uT * .7)), pool = pow(1. - r, 1.4) * (.45 + .35 * n), l1 = smoothstep(w + .012, .0, abs(r - .86)), l2 = smoothstep(w + .007, .0, abs(r - .74)) * .8;
  float s = abs(fract(an / .785398 + .5) - .5) * .785398, big = step(.5, fract(an / 1.570796 + .25)), len = mix(.5, .72, big), ray = smoothstep(.0, w * 1.5 + .012, (len - r) * .16 - s * r) * step(r, len), tk = smoothstep(.012 + w, 0., abs(s * r - 0.)) * step(.76, r) * step(r, .84);
  float a = pool * .55 + (l1 * .85 + l2 * .85 + ray * .4 + tk * .5) * uSt * (.75 + .25 * n); vec3 col = mix(uR, uC, clamp(a, 0., 1.)); float op = uO; a *= uA; ${OUT} }`;

type Rig = { b: THREE.Object3D[]; hk: THREE.Object3D[] | null; k: number };
export class FormAura {
  private U = { uT: { value: 0 }, uC: { value: new THREE.Color() }, uR: { value: new THREE.Color() }, uA: { value: 0 }, uO: { value: .4 }, uO0: { value: new THREE.Vector3() } };
  private fU = { ...this.U, uUp: { value: 0 }, uW: { value: .2 }, uC0: { value: new THREE.Vector3(0, 0, 1) }, uRt: { value: new THREE.Vector3(1, 0, 0) }, uFw: { value: new THREE.Vector3(0, 0, 1) }, uBx: { value: new THREE.Vector4(-1, 1, 2, 0) }, uS: { value: AURA_SEG.map(() => new THREE.Vector4()) }, uRd: { value: AURA_SEG.map(() => new THREE.Vector2()) } };
  private rU = { ...this.U, uRr: { value: 1 }, uSt: { value: 0 } };
  readonly flame: THREE.Mesh; readonly ring: THREE.Mesh; private rigs = new WeakMap<THREE.Object3D, Rig | 0>(); private cur: Rig | null = null; private body: THREE.Object3D | null = null; private cape = 1; private on = 0; private acc = 0; private P = Array.from({ length: TAIL + 1 }, () => new THREE.Vector3()); private v = new THREE.Vector3(); private x = new THREE.Vector3();
  constructor(sc: THREE.Scene) {
    const g = new THREE.BufferGeometry(); g.setAttribute('aP', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1, 0, 2, 1, 2], 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(18), 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
    this.flame = new THREE.Mesh(g, mat(this.fU, FL_V, FL_F)); this.flame.name = 'formaura'; this.flame.renderOrder = 2; this.flame.onBeforeRender = (_r, _s, cam) => this.place(cam);
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(this.rU, RG_V, RG_F)); this.ring.name = 'formring'; this.ring.renderOrder = 1; for (const m of [this.flame, this.ring]) { m.frustumCulled = false; m.visible = false; sc.add(m); }
  }
  private find(o: THREE.Object3D): Rig | null {
    let r = this.rigs.get(o); if (r === undefined) { const M = new Map<string, THREE.Object3D>(); o.traverse(n => { if (!M.has(n.name)) M.set(n.name, n); }); const b = BN.map(n => M.get(n)), hk = HK.map(n => M.get(n)); r = 0;
      if (b.every(Boolean)) { o.updateMatrixWorld(true); const L = b as THREE.Object3D[]; r = { b: L, hk: hk.every(Boolean) ? hk as THREE.Object3D[] : null, k: this.v.setFromMatrixPosition(L[9].matrixWorld).distanceTo(this.x.setFromMatrixPosition(L[11].matrixWorld)) / .523 }; } this.rigs.set(o, r); } return r || null;
  }
  private points(c: Rig) {
    const P = this.P; c.b.forEach((b, i) => P[i].setFromMatrixPosition(b.matrixWorld)); P[TOP].copy(P[2]).sub(P[1]).normalize().multiplyScalar(TOPR * c.k).add(P[2]);
    if (c.hk) { c.hk.forEach((b, i) => P[K0 + i].setFromMatrixPosition(b.matrixWorld)); P[TAIL].copy(P[K0 + 2]).sub(P[K0 + 1]).multiplyScalar(.75).add(P[K0 + 2]); P[TAIL].y = Math.max(.3 * c.k, P[TAIL].y); } return P;
  }
  /** 그리기 바로 앞: 화면에서 본 뼈 자리와 막의 크기 */
  private place(cam: THREE.Camera) {
    const c = this.cur, o = this.body; if (!c || !o) return; const U = this.fU, P = this.points(c), e = cam.matrixWorld.elements, v = this.v, rt = U.uRt.value.set(e[0], 0, e[2]).normalize(), fw = U.uFw.value.set(-e[8], 0, -e[10]); if (fw.lengthSq() < 1e-6) fw.set(e[4], 0, e[6]); fw.normalize();
    const at = v.set(o.position.x, 1, o.position.z).applyMatrix4(cam.matrixWorldInverse), D = -at.z, cx = at.x, cy = at.y; U.uC0.value.set(cx, cy, D);
    const side = .4 + .6 * Math.abs(this.x.setFromMatrixColumn(c.b[1].matrixWorld, 0).normalize().dot(rt)); let x0 = 0, x1 = 0, y1 = 0;   // 옆에서 보면 망토가 얇음
    AURA_SEG.forEach(([a, b, r0, r1], i) => { const q = U.uS.value[i], hk = a >= K0; if (hk && !c.hk) { U.uRd.value[i].set(0, 0); return; } const f = c.k * (hk ? side * this.cape : 1); v.copy(P[a]).applyMatrix4(cam.matrixWorldInverse); q.x = v.x / -v.z * D - cx; q.y = v.y / -v.z * D - cy; v.copy(P[b]).applyMatrix4(cam.matrixWorldInverse); q.z = v.x / -v.z * D - cx; q.w = v.y / -v.z * D - cy; U.uRd.value[i].set(r0 * f, r1 * f); x0 = Math.min(x0, q.x, q.z); x1 = Math.max(x1, q.x, q.z); y1 = Math.max(y1, P[a].y, P[b].y); });
    const s = (D + BACK) / D, pad = .5 * c.k + U.uW.value; U.uBx.value.set((x0 - pad) * s, (x1 + pad) * s, (y1 + pad + U.uUp.value) * s + .5, 0); (this.flame.material as THREE.ShaderMaterial).uniformsNeedUpdate = true;
  }
  /** 매 칸. L 은 지금 변신의 아우라(없으면 서서히 끔), cape 망토 너비(1 온 망토, 0 없음), low 연출 줄이기, q 화질(3 은 발밑 무늬와 알갱이를 뺌) */
  update(dt: number, time: number, body: THREE.Object3D | undefined, L: AuraLook | null, night: number, low: boolean, q: number, cape: number, emit: (x: number, z: number, h: number, c: number) => void) {
    const c = L && body?.visible ? this.find(body) : null; if (!L || !c) { this.on = 0; this.cur = null; this.flame.visible = this.ring.visible = false; return; }
    this.on = Math.min(1, this.on + dt * 1.4); const U = this.U, br = low ? 1 : .92 + .08 * Math.sin(time * 1.9), o = body!; this.cur = c; this.body = o; this.cape = cape; U.uT.value = low ? time * .4 % 600 : time % 600; U.uC.value.setHex(L.core); U.uR.value.setHex(L.rim); U.uA.value = L.a * br * this.on * (1.1 - .25 * night) * (low ? .7 : 1); U.uO.value = .8 - .55 * night; U.uO0.value.set(o.position.x, G0, o.position.z);
    this.fU.uUp.value = L.up * c.k * (.5 + .5 * this.on); this.fU.uW.value = L.w * c.k; this.rU.uRr.value = L.r * c.k * (.6 + .4 * this.on); this.rU.uSt.value = L.star; this.flame.visible = true; this.ring.visible = q < 3;
    if (q >= 3) return; this.acc = Math.min(3, this.acc + dt * L.mote * (low ? .35 : 1) * (q >= 2 ? .5 : 1)); if (this.acc < 1) return; const P = this.points(c), n = c.hk ? N : N - 3;
    while (this.acc >= 1) { this.acc--; const [i, j, r] = AURA_SEG[Math.floor(Math.random() * n)], p = this.v.copy(P[i]).lerp(P[j], Math.random()), an = Math.random() * Math.PI * 2; emit(p.x + Math.cos(an) * (r + .06) * c.k, p.z + Math.sin(an) * (r + .06) * c.k, p.y * (.3 + .7 * Math.random()), Math.random() < .3 ? L.core : L.rim); }
  }
}
