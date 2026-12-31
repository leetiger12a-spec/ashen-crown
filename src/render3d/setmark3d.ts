// 세트 문양(3D 201, 사용자 12-25 "3 4 7 8 도해" 중 3번 "세트마다 다른 문양"). 세트 4개를 맞추면 발밑에 문양이 뜸. 예전엔 능력치만 오름.
// 모양은 setmark.ts. 여기서는 한 번 구운 거리 그림(256×256)을 땅에 눕힌 판에 그림: 선은 또렷하게, 둘레는 옅게 번짐. 센 세트는 같은 판을 위로 몇 겹 쌓아 선을 따라 빛이 낮게 솟음(그리기는 늘 1번)
// 색 번짐이 아니라 '선으로 새긴 그림'이고 발목 아래에만 있어, 갑옷·무기 강화 빛과 헷갈리지 않고 몸을 덮지 않음
import * as THREE from 'three';
import { mat, OUT } from './enchant3d.ts';
import { arenaLook, bake, FAR, HALF, setLook, type SetLook } from './setmark.ts';

/** 단계 1~5: [문양 반지름(m), 짙기, 솟는 높이(m), 겹, 가운데서 번져 나가는 물결, 초당 알갱이] */
export const TIER: [number, number, number, number, number, number][] = [[.86, .58, 0, 1, 0, 0], [.92, .68, 0, 1, .25, 0], [.98, .77, .1, 4, .4, 0], [1.03, .86, .17, 6, .55, 1.5], [1.08, .94, .24, 8, .75, 3.5]];
/** 겹 수의 끝, 나타나는 시간(초), 그때 솟는 높이(m), 싸우거나 걸을 때·다른 바닥 그림이 겹칠 때의 짙기, 싸움이 끝나고 다시 짙어지기까지(초) */
export const MARK = { layers: 8, in: .95, rise: 1.9, busy: .62, under: .3, calm: 2.5, spin: .07 } as const;

const V = `attribute vec3 aP; uniform float uR; uniform float uH; uniform float uN; varying vec2 vU; varying float vL;
void main() { vU = aP.xy * ${HALF}; vL = min(1., aP.z * uN); vec4 p = modelMatrix * vec4(aP.x * ${HALF} * uR, uH * vL, -aP.y * ${HALF} * uR, 1.); gl_Position = projectionMatrix * viewMatrix * p; }`;
const F = `uniform sampler2D uMap; uniform vec3 uC; uniform vec3 uC2; uniform float uA; uniform float uUp; uniform float uT; uniform float uW; uniform float uIn; uniform float uO; uniform float uS; varying vec2 vU; varying float vL;
vec2 tn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, p.y * c - p.x * s) / ${(HALF * 2).toFixed(3)} + .5; }
void main() { float r = length(vU); if (r > ${(HALF - .02).toFixed(3)}) discard; float m = texture2D(uMap, tn(vU, uS)).r, f = texture2D(uMap, tn(vU, -uS * .6)).g;
  float seen = smoothstep(0., .12, uIn * 1.6 - r), edge = (1. - uIn) * smoothstep(.22, 0., abs(uIn * 1.6 - r)), wv = uW * pow(.5 + .5 * sin(r * 4.2 - uT * 1.5), 6.), foot = smoothstep(.1, .34, r), a, op; vec3 col;
  if (vL < .001) { float dm = (.5 - m) * ${(FAR * 2).toFixed(3)}, df = (.5 - f) * ${(FAR * 2).toFixed(3)}, wm = max(fwidth(dm), .004), wf = max(fwidth(df), .004), lm = smoothstep(wm, -wm, dm), lf = smoothstep(wf, -wf, df) * .62, gm = pow(m * 2., 3.) * step(m, .5) + step(.5, m), gf = pow(f * 2., 3.) * step(f, .5) + step(.5, f);
    float ln = max(lm, lf), gl = (gm * .34 + gf * .12) * (1. - ln); a = (ln * (.82 + .5 * wv + edge) + gl * (1. + wv * 1.4 + edge)) * uA; col = mix(uC, uC2, max(lm * (.08 + .28 * wv + .5 * edge), lf * (1. - lm) * .4)); op = uO * (.5 + .5 * ln); }
  else { float g = pow(min(1., m * 1.7), 3.); a = g * uUp * (1. - vL) * (1. - vL) * (.7 + .8 * wv) * (.75 + .25 * sin(uT * 2.1 + vU.x * 7. + vU.y * 5.)); col = uC; op = .55 * uO; }   // 빛만 더하면 풀밭의 초록과 섞여 누렇게 떠서 뒤를 조금 가림
  a *= seen * foot; ${OUT} }`;

export interface MarkAt { x: number; z: number; /** 몸 크기(변신이 크면 문양도 커짐) */ k: number; /** 카메라에서 본 방향: 가만히 있을 때 그림이 바로 서게 */ yaw: number; night: number; low: boolean; /** 3D 화질 0~4 */ q: number; busy: boolean; /** 마법진·위험 알림이 겹쳐 있음 */ under: boolean }
export class SetMark {
  readonly mesh: THREE.Mesh; look: SetLook | null = null; /** 지금 짙기 0~1 */ a = 0; private t: number = MARK.in; private spin = 0; private acc = 0; private id: string | null | undefined; private fresh = false; /** 걷거나 싸운 지 얼마나 지났는지(초) */ private calm = 99;
  private U = { uMap: { value: SetMark.tex(new Uint8Array(8), 2) }, uC: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uA: { value: 0 }, uUp: { value: 0 }, uT: { value: 0 }, uW: { value: 0 }, uIn: { value: 1 }, uO: { value: .6 }, uS: { value: 0 }, uR: { value: 1 }, uH: { value: 0 }, uN: { value: 1 } };
  private static tex(d: Uint8Array, n: number) { const t = new THREE.DataTexture(d, n, n, THREE.RGFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
  constructor(sc: THREE.Scene) {
    const P: number[] = [], I: number[] = [], L = MARK.layers; for (let l = 0; l < L; l++) { const o = l * 4; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.push(x, y, l / (L - 1)); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('aP', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, mat(this.U, V, F)); this.mesh.name = 'setmark'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 1; this.mesh.position.y = .028; sc.add(this.mesh);
  }
  private wear(L: SetLook) { this.look = L; this.U.uMap.value.dispose(); this.U.uMap.value = SetMark.tex(bake(L.strokes), 256); this.U.uC.value.setHex(L.c); this.U.uC2.value.setHex(L.c).lerp(WHITE, .6); }
  /** 매 칸. id 는 4개를 맞춘 세트(없으면 null), show 는 주인공(변신 포함)이 보이는지. 새로 맞춘 순간이면 true(고리·불티는 부르는 쪽) */
  update(dt: number, time: number, id: string | null, show: boolean, at: MarkAt, emit: (x: number, z: number, h: number, c: number) => void): boolean {
    const U = this.U; let born = false; if (id !== this.id) { this.fresh = !!id && this.id !== undefined && !at.low; this.id = id; }   // 게임을 켤 때 이미 맞춰 둔 세트는 조용히 나타남
    if (id && id !== this.look?.id && this.a < .02) { this.wear(id[0] === '@' ? arenaLook(id) : setLook(id)!); this.a = 0; this.t = MARK.in; }   // 다른 세트로 갈아입으면 먼저 것이 스러진 뒤 새로 그림
    const L = this.look, on = show && !!id && id === L?.id; if (on && this.fresh) { this.fresh = false; this.t = 0; this.a = 1; born = true; }
    this.calm = at.busy ? 0 : this.calm + dt; const to = on ? (at.under ? MARK.under : this.calm < MARK.calm ? MARK.busy : 1) : 0;   // 자동 사냥은 한 마리마다 싸움이 끊기므로, 잠깐 쉬는 동안에는 그대로 두어 깜빡이지 않게
    this.a += (to - this.a) * (1 - Math.exp(-dt * (!on ? 9 : to < this.a ? 4 : this.a < MARK.under ? 5 : 1.4))); if (!L || this.a < .02 && !on) { this.mesh.visible = false; return false; }
    const [r, al, h, n, wave, mote] = TIER[L.tier - 1], flat = at.low || at.q >= 2; this.t = Math.min(MARK.in, this.t + dt); const u = this.t / MARK.in, e = 1 - (1 - u) ** 3, up = 1 - u;
    this.mesh.visible = true; this.mesh.position.x = at.x; this.mesh.position.z = at.z; this.mesh.rotation.y = at.yaw; if (!at.low) this.spin = (this.spin + dt * MARK.spin * (L.tier >= 4 ? 1.3 : 1)) % (Math.PI * 20);
    U.uS.value = at.low ? 0 : this.spin; U.uT.value = time % 600; U.uR.value = r * at.k * (1 + .12 * up * up); U.uIn.value = e; U.uW.value = at.low ? 0 : wave; U.uO.value = .95 - .35 * at.night;
    const day = 1.1 - .3 * at.night; U.uA.value = al * this.a * day; U.uH.value = h + MARK.rise * Math.sin(Math.min(1, u * 1.15) * Math.PI) * up; U.uUp.value = (h ? .1 + .03 * L.tier : 0) * this.a * day * (1 - up) + .5 * up; const lay = flat ? 1 : u < 1 ? MARK.layers : n; U.uN.value = lay > 1 ? (MARK.layers - 1) / (lay - 1) : 1; this.mesh.geometry.setDrawRange(0, 6 * lay);
    if (!flat && mote && on && u >= 1) { this.acc = Math.min(2, this.acc + dt * mote * this.a); while (this.acc >= 1) { this.acc--; const f = Math.random() * Math.PI * 2, q = r * at.k * (.6 + .5 * Math.random()); emit(at.x + Math.sin(f) * q, at.z + Math.cos(f) * q, .06, L.c); } }
    return born;
  }
}
const WHITE = new THREE.Color(0xffffff);
