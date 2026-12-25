// 갑옷 강화 빛(3D 196, 사용자 12-25 "1·2번만 먼저"). 예전엔 발밑 고리뿐이라 갑옷에서 빛나지 않았음.
// 두 겹: ① 갑옷 겉면 — 입은 갑옷 재질에 이어 붙여 가장자리가 물들고 빛줄기가 흐르고 아래에서 위로 훑음(그리기가 안 늘어남. 천·가죽은 약하게, 얼굴·살·쥔 것은 빼고)
// ② 몸 밖으로 번지는 빛 — 몸 뒤에 세운 얇은 막 한 장(세모 넷)에 뼈 자리로 잰 윤곽만큼만 그림. 몸이 앞을 가리므로 캐릭터를 덮지 않음. 막 아래쪽은 땅에 누워 발밑에 빛이 비침
// 색과 세기는 enchtier.ts(무기 빛과 같은 단계표)
import * as THREE from 'three';
import { mat, OUT } from './enchant3d.ts';
import type { ArmGlow } from './enchtier.ts';
import { chain, NOISE } from './see3d.ts';

/** 몸 윤곽을 재는 뼈와 토막 [뼈, 뼈, 굵기, 굵기](기사 키에서 잰 m). 'top' 은 정수리 */
const BN = ['hips', 'chest', 'head', 'uarmL', 'uarmR', 'farmL', 'farmR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR'], TOP = BN.length;
const S = (a: string, b: string, r0: number, r1: number) => [BN.indexOf(a), b === 'top' ? TOP : BN.indexOf(b), r0, r1] as const;
export const SEG = [S('hips', 'chest', .17, .2), S('chest', 'top', .14, .12), ...['L', 'R'].flatMap(s => [S('uarm' + s, 'farm' + s, .12, .08), S('farm' + s, 'hand' + s, .08, .08), S('thigh' + s, 'shin' + s, .13, .09), S('shin' + s, 'foot' + s, .1, .09)])];
const N = SEG.length, BACK = .22, FRONT = .95, G0 = .045;

const AURA_V = `attribute vec2 aP; uniform vec3 uO0; uniform vec3 uRt; uniform vec3 uFw; uniform vec4 uBx; varying vec3 vP;
void main() { vec3 p = uO0 + uRt * mix(uBx.x, uBx.y, aP.x) + uFw * (aP.y < .5 ? -${FRONT} : ${BACK}); p.y = aP.y < 1.5 ? ${G0} : uBx.z; vec4 q = viewMatrix * vec4(p, 1.); vP = q.xyz; gl_Position = projectionMatrix * q; }`;
const AURA_F = `uniform vec4 uS[${N}]; uniform vec2 uRd[${N}]; uniform vec3 uC0; uniform vec3 uC; uniform vec3 uR; uniform vec3 uC2; uniform vec3 uR2; uniform float uX; uniform float uA; uniform float uT; uniform float uO; uniform float uK; uniform float uF; uniform float uW; varying vec3 vP;
float body(vec2 p) { float d = 1e3; for (int i = 0; i < ${N}; i++) { vec2 a = p - uS[i].xy, b = uS[i].zw - uS[i].xy; float h = clamp(dot(a, b) / max(dot(b, b), 1e-5), 0., 1.), e = length(a - b * h) - mix(uRd[i].x, uRd[i].y, h), m = clamp(.5 + .5 * (d - e) / .12, 0., 1.); d = mix(d, e, m) - .12 * m * (1. - m); } return d; }
void main() { vec2 p = vP.xy / -vP.z * uC0.z - uC0.xy; float n = n2(vec2(p.x * 7., p.y * 3.6 - uT * uF * 1.9)) * .64 + n2(vec2(p.x * 17. + 3., p.y * 8.5 - uT * uF * 3.3)) * .36;
  float x = max(0., body(p - vec2(0., uK * uW * 1.5 * n))) / uW; if (x >= 1.) discard;   // 불꽃: 윤곽을 위로 들쭉날쭉 끌어올림
  float soft = pow(1. - x, 2.2), fl = pow(clamp(1. - x * (1.7 - 1.4 * n), 0., 1.), 1.7), a = mix(soft, soft * .45 + fl * .7, uK), hq = uX * smoothstep(.12, .88, .5 + .5 * sin(p.y * 3. - uT * .9)); vec3 col = mix(mix(uR, uR2, hq), mix(uC, uC2, hq), smoothstep(.35, .95, a)); float op = uO; a *= uA; ${OUT} }`;

/** 겉면 조각의 짙기(재질 종류마다). knight: 코드 갑옷(aM.z 종류), glb: 변환 모델(tint3d 의 vBlade·vHead, 살빛 빼기) */
const MASK = {
  knight: 'float ak = floor(vM.z + .5), am = ak < 1.5 ? 1. : ak < 2.5 ? .3 : ak < 3.5 ? .75 : ak < 4.5 ? .25 : ak > 5.5 && ak < 6.5 ? .55 : 0.;',
  glb: 'vec3 ac = diffuseColor.rgb; float am = (1. - vBlade) * (1. - vHead) * (1. - .85 * smoothstep(.12, .3, ac.r - ac.b) * smoothstep(.0, .06, ac.g - ac.b) * smoothstep(.2, .4, ac.r)) * .58;',
};

type Bones = { b: THREE.Object3D[]; k: number } | null;
export class ArmFx {
  /** 겉면 재질과 번지는 빛이 같이 쓰는 값 */
  private U = { uT: { value: 0 }, uC: { value: new THREE.Color() }, uR: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uR2: { value: new THREE.Color() }, uX: { value: 0 }, uO: { value: .3 }, uF: { value: 1 } };
  private sU = { uAgT: this.U.uT, uAgC: this.U.uC, uAgR: this.U.uR, uAgC2: this.U.uC2, uAgR2: this.U.uR2, uAgX: this.U.uX, uAgO: { value: 0 }, uAgF: this.U.uF, uAg: { value: new THREE.Vector3() } };
  private hU = { ...this.U, uA: { value: 0 }, uW: { value: .1 }, uK: { value: 0 }, uC0: { value: new THREE.Vector3(0, 0, 1) }, uO0: { value: new THREE.Vector3() }, uRt: { value: new THREE.Vector3(1, 0, 0) }, uFw: { value: new THREE.Vector3(0, 0, 1) }, uBx: { value: new THREE.Vector4(-1, 1, 2, 0) }, uS: { value: SEG.map(() => new THREE.Vector4()) }, uRd: { value: SEG.map(() => new THREE.Vector2(.1, .1)) } };
  readonly aura: THREE.Mesh; private bones = new WeakMap<THREE.Object3D, NonNullable<Bones> | 0>(); private cur: Bones = null; private body: THREE.Object3D | null = null; /** 로브 자락이 퍼진 정도(0 바지·정강이받이, 1 땅까지 퍼진 로브) */ private skirt = 0; private acc = 0; private P = Array.from({ length: TOP + 1 }, () => new THREE.Vector3()); private v = new THREE.Vector3();
  constructor(sc: THREE.Scene) {
    const g = new THREE.BufferGeometry(); g.setAttribute('aP', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1, 0, 2, 1, 2], 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(18), 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
    this.aura = new THREE.Mesh(g, mat(this.hU, AURA_V, AURA_F)); this.aura.name = 'armaura'; this.aura.frustumCulled = false; this.aura.visible = false; this.aura.renderOrder = 2; this.aura.onBeforeRender = (_r, _s, cam) => this.place(cam); sc.add(this.aura);
  }
  /** 입은 것의 재질에 겉면 빛을 이어 붙임. y0·k: 모양의 y 를 바닥에서 잰 높이(m)로 */
  light(m: THREE.MeshStandardMaterial, kind: keyof typeof MASK, y0 = 0, k = 1) {
    const u = { ...this.sU, uAgY: { value: new THREE.Vector2(y0, k) } }, own = kind === 'glb', lo = own ? 'vAg' : 'vLo';
    chain(m, 'arm196' + kind, s => {
      Object.assign(s.uniforms, u);
      if (own) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAg;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vAg = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uAgT; uniform vec3 uAgC; uniform vec3 uAgR; uniform vec3 uAgC2; uniform vec3 uAgR2; uniform float uAgX; uniform float uAgO; uniform float uAgF; uniform vec3 uAg; uniform vec2 uAgY;${own ? '\nvarying vec3 vAg;' + NOISE : ''}`)
        .replace('#include <opaque_fragment>', `if (uAg.x > 0.) { ${MASK[kind]}
    if (am > 0.) { vec3 ap = vec3(${lo}.x, (${lo}.y + uAgY.x) , ${lo}.z) * uAgY.y; float ed = 1. - abs(dot(normal, normalize(vViewPosition))), rim = pow(ed, 3.) * .9 + pow(ed, 7.) * .5, an = n3(vec3(ap.x * 8., ap.y * 3.4 - uAgT * uAgF * .8, ap.z * 8.)), ve = pow(1. - abs(an * 2. - 1.), 7.), sw = exp(-pow((ap.y - fract(uAgT * .2) * 3.4 + .5) * 5., 2.)) * uAg.z;
      float a = (rim * uAg.x + ve * uAg.y * (.45 + .55 * ed) + sw * (.25 + .75 * ed)) * am, hq = uAgX * smoothstep(.12, .88, .5 + .5 * sin(ap.y * 3. - uAgT * .9)); vec3 col = mix(mix(uAgR, uAgR2, hq), mix(uAgC, uAgC2, hq), clamp(ed * .35 + ve * uAg.y + sw * .8, 0., 1.)); outgoingLight = outgoingLight * (1. - min(1., a) * uAgO) + col * a; } }   // 갑옷 강화 빛(armglow3d)
#include <opaque_fragment>`);
    });
  }
  private find(o: THREE.Object3D): Bones {
    let r = this.bones.get(o); if (r === undefined) {
      const M = new Map<string, THREE.Object3D>(); o.traverse(n => { const k = n.name.replace(/[._]/g, ''); if (!M.has(k)) M.set(k, n); }); const b = BN.map(n => M.get(n)); r = 0;
      if (b.every(Boolean)) { o.updateMatrixWorld(true); const L = b as THREE.Object3D[], w = (i: number, v: THREE.Vector3) => v.setFromMatrixPosition(L[i].matrixWorld); r = { b: L, k: w(9, this.P[0]).distanceTo(w(11, this.P[1])) / .637 }; }   // 허벅지 길이로 몸 크기를 잼
      this.bones.set(o, r);
    } return r || null;
  }
  /** 뼈 자리(세상 좌표). 정수리는 머리뼈에서 목 방향으로 더 간 곳 */
  private points(c: NonNullable<Bones>) { const P = this.P; c.b.forEach((b, i) => P[i].setFromMatrixPosition(b.matrixWorld)); P[TOP].copy(P[2]).sub(P[1]).normalize().multiplyScalar(.14 * c.k).add(P[2]); return P; }
  /** 그리기 바로 앞(뼈와 카메라가 이번 장면 것): 화면에서 본 뼈 자리와 막의 크기를 잼 */
  private place(cam: THREE.Camera) {
    const c = this.cur, o = this.body; if (!c || !o) return; const U = this.hU, P = this.points(c), e = cam.matrixWorld.elements, v = this.v, rt = U.uRt.value.set(e[0], 0, e[2]).normalize(), fw = U.uFw.value.set(-e[8], 0, -e[10]); if (fw.lengthSq() < 1e-6) fw.set(e[4], 0, e[6]); fw.normalize();
    const at = U.uO0.value.set(o.position.x, 0, o.position.z), w = U.uW.value, pad = .2 * c.k + w; let x0 = 0, x1 = 0, y1 = 0; for (const p of P) { const x = v.copy(p).sub(at).dot(rt); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, p.y); }
    U.uBx.value.set(x0 - pad - .1, x1 + pad + .1, y1 + pad + w * 1.5 + .25, 0); v.copy(at).setY(1).applyMatrix4(cam.matrixWorldInverse); const D = -v.z, cx = v.x, cy = v.y; U.uC0.value.set(cx, cy, D);
    SEG.forEach(([a, b, r0, r1], i) => { const q = U.uS.value[i], f0 = a < 9 ? 1 : 1 + this.skirt * (a < 11 ? .3 : 1.2), f1 = a < 9 ? 1 : 1 + this.skirt * (a < 11 ? 1.2 : 2.4); v.copy(P[a]).applyMatrix4(cam.matrixWorldInverse); q.x = v.x / -v.z * D - cx; q.y = v.y / -v.z * D - cy; v.copy(P[b]).applyMatrix4(cam.matrixWorldInverse); q.z = v.x / -v.z * D - cx; q.w = v.y / -v.z * D - cy; U.uRd.value[i].set(r0 * c.k * f0, r1 * c.k * f1); });
    (this.aura.material as THREE.ShaderMaterial).uniformsNeedUpdate = true;
  }
  /** 매 칸. g 는 지금 갑옷의 빛(없으면 끔), night 밤 정도, low 연출 줄이기, q 알갱이 양, skirt 로브 자락이 퍼진 정도 */
  update(dt: number, time: number, body: THREE.Object3D | undefined, g: ArmGlow | null, night: number, low: boolean, q: number, skirt: number, emit: (x: number, z: number, h: number, c: number, hot: boolean) => void) {
    const a = this.sU.uAg.value; if (!g || !body?.visible) { a.set(0, 0, 0); this.aura.visible = false; this.cur = null; return; }
    const t = g.t, U = this.U, k = (low || !t.pulse ? 1 : .88 + .12 * Math.sin(time * Math.PI * 2 / (t.pulse * 1.6))) * (1.15 - .3 * night); U.uT.value = time % 600; U.uC.value.setHex(t.core); U.uR.value.setHex(t.rim); U.uX.value = t.two ? 1 : 0; if (t.two) { U.uC2.value.setHex(t.two[0]); U.uR2.value.setHex(t.two[1]); } U.uF.value = t.flow; U.uO.value = .7 - .45 * night;
    a.set(g.rim * k, g.vein * k, low ? 0 : g.sweep); this.sU.uAgO.value = .6 - .25 * night;
    this.hU.uA.value = g.aura * k; this.hU.uW.value = g.w; this.hU.uK.value = t.wisp; this.skirt = skirt; const c = this.cur = this.find(body); this.body = body; this.aura.visible = !!c; if (!c) return;
    // 알갱이: 몸 겉에서 떨어져 위로 흩어짐
    this.acc = Math.min(3, this.acc + dt * g.mote * (low ? .35 : 1) * q); if (this.acc < 1) return; const P = this.points(c);
    while (this.acc >= 1) { this.acc--; const [i, j, r] = SEG[Math.floor(Math.random() * N)], p = this.v.copy(P[i]).lerp(P[j], Math.random()), an = Math.random() * Math.PI * 2; emit(p.x + Math.cos(an) * r * c.k, p.z + Math.sin(an) * r * c.k, p.y, t.two && Math.random() < .5 ? t.two[0] : t.mc, t.k >= 3); }
  }
}
