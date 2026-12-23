// 날개 달린 들짐승(3D v91, 코드로 만든 몬스터 16·17호): 새 셋(하늘 갈퀴새·하늘섬 매·잿빛 들 까마귀)과 박쥐 둘(재날개 박쥐·빛 박쥐).
// 깃은 한 장씩 만든 판(첫째·둘째 날개깃, 덮깃 세 줄, 꽁지깃), 박쥐 날개는 손가락뼈 넷 사이의 막. 동작도 여기서 코드로 만듦.
import * as THREE from 'three';
import { birdBuild } from './bird3d.ts';
import { flesh } from './flesh3d.ts';
import { FURGLSL } from './fur3d.ts';
import { chain, NOISE, CARVE } from './see3d.ts';
import { rigOf, sm, bell, BI, type KBONES } from './knight3d.ts';
import { clip, type Pose } from './beast3d.ts';
import type { MobAct } from './mob3d.ts';

const PI = Math.PI, T2 = PI * 2, S = Math.sin;
type Bn = typeof KBONES;
/** 종류: 1 몸 깃털(aQ.x 배 쪽 0~1) 2 날개깃 한 장(aQ 가로 -1~1, 세로 0~1) 3 단단한 것 4 등딱지(scorp3d) 5 어둠 6 몸 깃 한 장(bird3d) 7 털 8 빛 9 날개 막(aQ 막 좌표) */
const LR = ['L', 'R'] as const, sg = (s: string) => (s === 'L' ? 1 : -1);
const reg = (B: Bn) => { B.forEach((b, i) => { if (!BI.has(b[0])) BI.set(b[0], i); }); return B; };

// ── 새
export const BBONES: Bn = reg([
  ['hips', 'rig', 0, 1.2, -.12], ['spine', 'hips', 0, 1.21, 0], ['chest', 'spine', 0, 1.22, .1], ['head', 'chest', 0, 1.31, .3], ['btail', 'hips', 0, 1.2, -.34], ['bjaw', 'head', 0, 1.36, .45],
  ...LR.flatMap(s => { const k = sg(s); return [['ba' + s, 'chest', k * .11, 1.29, .15], ['bf' + s, 'ba' + s, k * .43, 1.32, .03], ['bh' + s, 'bf' + s, k * .76, 1.32, .17], ['bt' + s, 'hips', k * .075, 1.1, -.08], ['bs' + s, 'bt' + s, k * .09, .94, -.1], ['bc' + s, 'bs' + s, k * .092, .77, -.06]] as Bn; }),
]);
const GB: THREE.BufferGeometry[] = [];
/** 0 하늘 갈퀴새(긴 관·갈라진 꽁지), 1 하늘섬 매, 2 잿빛 들 까마귀 */
export const birdGeoOf = (n: number, lite = false) => GB[n + (lite ? 3 : 0)] ??= birdBuild(n, lite), birdBase = () => rigOf(birdGeoOf(0, true), 'bird', BBONES);
const rx = (x: number, y = 0, z = 0): Pose[string] => ({ e: [x, y, z] });
/** 날개 한 쌍: up 들기, lag 끝 늦음, fold 접기(0 활짝 ~ 1), tw 비틀기 */
const flap = (P: Pose, n: string, up: number, lag: number, fold: number, tw = 0) => { for (const s of LR) { const k = sg(s); P[n + 'a' + s] = { e: [tw, k * -.35 * fold, k * up] }; P[n + 'f' + s] = { e: [0, k * 1.0 * fold, k * (lag * .55 - .12 * fold)] }; P[n + 'h' + s] = { e: [tw * .5, k * -.2 * fold - k * .12 * lag, k * lag] }; } };
/** 날갯짓: 내려칠 때 활짝, 올릴 때 반쯤 접음 */
const beat = (P: Pose, n: string, t: number, amp: number, off: number) => { const a = t * T2; flap(P, n, off + amp * Math.cos(a), amp * .62 * Math.cos(a - .9), .5 * Math.max(0, S(a + PI)) ** 1.4 * Math.min(1, amp * 1.4) + .04, -.16 * S(a)); };
export function birdClips(): Record<MobAct, THREE.AnimationClip> {
  const legs = (P: Pose, a: number, b: number, c: number, w = 0) => LR.forEach((s, i) => { P['bt' + s] = rx(a + w * S(i * 2)); P['bs' + s] = rx(b); P['bc' + s] = rx(c); });
  const fly = (n: number, pitch: number, amp: number, tuck: number) => (t0: number): Pose => { const t = t0 * n % 1, a = t * T2, P: Pose = { hips: { p: [0, .055 * amp * S(a + .5), 0], e: [-pitch + .05 * S(a), 0, .05 * S(t0 * T2)] }, chest: rx(.05 * Math.cos(a)), head: rx(pitch * .85 - .05 * Math.cos(a), .14 * S(t0 * T2)), btail: rx(-pitch * .55 + .1 * S(a - .6)) }; beat(P, 'b', t, amp, .12); legs(P, tuck, -.3 * tuck, .3 + tuck * .4, .06); return P; };
  return {
    idle: clip('b_idle', 1.24, BBONES, fly(2, .62, .72, .25), {}, 48), walk: clip('b_walk', 1.06, BBONES, fly(2, .28, .68, .85), { speed: 1.6 }, 48), run: clip('b_run', .88, BBONES, fly(2, .06, .74, 1.35), { speed: 3.4 }, 48),
    // 공격: 날개를 치켜들고 솟았다가 두 발톱을 앞으로 뻗어 내리꽂음
    atk: clip('b_atk', .9, BBONES, t => { const b = sm(0, .3, t) * (1 - sm(.34, .52, t)), f = sm(.34, .54, t) * (1 - sm(.68, .97, t)), r = 1 - Math.min(1, b + f), P: Pose = { hips: { p: [0, .3 * b - .22 * f, -.18 * b + .5 * f], e: [-.62 - .35 * b - .12 * f, 0, 0] }, chest: rx(-.08 * b), head: rx(.53 + .25 * b + .1 * f - .5 * bell(t, .6, .05)), bjaw: rx(.55 * sm(.22, .4, t) * (1 - sm(.7, .9, t))), btail: rx(-.34 + .5 * b - .25 * f) }; flap(P, 'b', .12 + .72 * r + .95 * b + .25 * f, .44 * r + .4 * b - .35 * f, .04 + .1 * f, -.2 * f); LR.forEach((s, i) => { P['bt' + s] = rx(.25 + .3 * b - 1.0 * f, 0, sg(s) * .1 * f); P['bs' + s] = rx(-.08 + .4 * b - .5 * f - i * .1 * f); P['bc' + s] = rx(.4 - .3 * b - .9 * f); }); return P; }, { raise: .24, contact: .56 }, 40),
    // 쓰러짐: 한쪽으로 기울며 떨어져 날개를 늘어뜨림
    die: clip('b_die', 1.2, BBONES, t => { const k = sm(.06, .58, t), e = 1 - k, tw = S(t * 46) * bell(t, .3, .2), n = sm(.5, .8, t), P: Pose = { hips: { p: [0, .16 * bell(t, .08, .07) - .95 * k * k, .1 * k], e: [-.62 * e + .1 * k, .5 * k, 2.5 * k * e * 1.6 + .1 * k] }, chest: rx(.1 * k), head: rx(.53 * e + .35 * n, .7 * n, .2 * n), bjaw: rx(.4 * k), btail: rx(-.34 * e - .1 * n) }; for (const s of LR) { const d = sg(s); P['ba' + s] = { e: [0, d * (.25 * k), d * (.84 * e + (d > 0 ? -.28 : -.08) * k + .3 * tw)] }; P['bf' + s] = { e: [0, d * (.75 * k * (d > 0 ? 1 : .35)), d * (.24 * e - .06 * k + .2 * tw)] }; P['bh' + s] = { e: [0, 0, d * (.44 * e - .1 * k)] }; P['bt' + s] = rx(.25 + 1.2 * k); P['bs' + s] = rx(-.08 - .1 * k); P['bc' + s] = rx(.4 + .6 * k); } return P; }, { raise: .04, contact: .56 }, 40),
  };
}

// ── 박쥐
export const VBONES: Bn = reg([
  ['hips', 'rig', 0, 1.14, -.1], ['spine', 'hips', 0, 1.17, 0], ['chest', 'spine', 0, 1.2, .08], ['head', 'chest', 0, 1.29, .2], ['vjaw', 'head', 0, 1.3, .27],
  ...LR.flatMap(s => { const k = sg(s); return [['va' + s, 'chest', k * .1, 1.27, .12], ['vf' + s, 'va' + s, k * .36, 1.38, .02], ['vh' + s, 'vf' + s, k * .64, 1.42, .2], ['vg' + s, 'vh' + s, k * .98, 1.36, -.04], ['vl' + s, 'hips', k * .06, 1.05, -.16]] as Bn; }),
]);
/** 0 재날개 박쥐, 1 빛 박쥐(귀가 더 큼). 몸은 bat3d 가 깎음 */
export const batGeoOf = (lite = false) => flesh('bat', lite), batBase = () => rigOf(batGeoOf(true), 'bat', VBONES);
export function batClips(): Record<MobAct, THREE.AnimationClip> {
  const wing = (P: Pose, up: number, lag: number, fold: number, tw = 0) => { flap(P, 'v', up, lag, fold, tw); for (const s of LR) P['vg' + s] = { e: [.0, sg(s) * .5 * fold, sg(s) * lag * .8] }; };
  const fly = (n: number, pitch: number, amp: number) => (t0: number): Pose => { const t = t0 * n % 1, a = t * T2, P: Pose = { hips: { p: [.03 * S(t0 * T2), .07 * S(a + .5), 0], e: [-pitch + .1 * S(a), .06 * S(t0 * T2), .08 * S(t0 * T2 + 1)] }, chest: rx(.08 * Math.cos(a)), head: rx(pitch * .8 - .08 * Math.cos(a), .22 * S(t0 * T2 + .6), .06 * S(t0 * T2)), vjaw: rx(.12 + .08 * S(t0 * T2)) }; wing(P, .1 + amp * Math.cos(a), amp * .5 * Math.cos(a - .9), .55 * Math.max(0, S(a + PI)) ** 1.4 + .04, -.2 * S(a)); for (const s of LR) P['vl' + s] = rx(.35 + .2 * S(a)); return P; };
  return {
    idle: clip('v_idle', 1.2, VBONES, fly(3, .7, .66), {}, 60), walk: clip('v_walk', 1.02, VBONES, fly(3, .36, .7), { speed: 1.6 }, 60), run: clip('v_run', .84, VBONES, fly(3, .12, .76), { speed: 3.4 }, 60),
    // 공격: 날개를 뒤로 젖혔다 덮치듯 감싸며 물어뜯음
    atk: clip('v_atk', .8, VBONES, t => { const b = sm(0, .28, t) * (1 - sm(.32, .5, t)), f = sm(.32, .52, t) * (1 - sm(.68, .97, t)), r = 1 - Math.min(1, b + f), P: Pose = { hips: { p: [0, .2 * b - .12 * f, -.14 * b + .46 * f], e: [-.7 - .25 * b + .55 * f, 0, 0] }, chest: rx(-.12 * b + .1 * f), head: rx(.56 - .5 * b - .25 * f + .4 * bell(t, .6, .05), 0, .25 * f * S(t * 34)), vjaw: rx(.12 + .75 * sm(.2, .4, t) * (1 - sm(.54, .62, t))) }; wing(P, .76 * r + .95 * b - .3 * f, .33 * r + .25 * b - .5 * f, .04 + .3 * f, -.25 * f); for (const s of LR) P['vl' + s] = rx(.35 - 1.0 * f); return P; }, { raise: .22, contact: .55 }, 36),
    die: clip('v_die', 1.15, VBONES, t => { const k = sm(.06, .56, t), e = 1 - k, tw = S(t * 50) * bell(t, .3, .2), n = sm(.5, .8, t), P: Pose = { hips: { p: [0, .14 * bell(t, .08, .07) - .95 * k * k, 0], e: [-.7 * e + .12 * k, -.4 * k, -2.4 * k * e * 1.6 - .1 * k] }, chest: rx(.06 * k), head: rx(.56 * e + .25 * n, -.5 * n, -.2 * n), vjaw: rx(.12 + .45 * k) }; for (const s of LR) { const d = sg(s); P['va' + s] = { e: [0, d * .3 * k, d * (.76 * e + (d < 0 ? -.34 : -.14) * k + .3 * tw)] }; P['vf' + s] = { e: [0, d * (.8 * k * (d < 0 ? 1 : .45)), d * (.18 * e - .32 * k + .2 * tw)] }; P['vh' + s] = { e: [0, d * .25 * k, d * (.33 * e - .08 * k)] }; P['vg' + s] = { e: [0, d * .35 * k, d * (.26 * e + .16 * k)] }; P['vl' + s] = rx(.35 + .6 * k); } return P; }, { raise: .04, contact: .56 }, 40),
  };
}

// ── 재질
/** 깨진 돌처럼 각진 조각의 경계까지 거리(가장 가까운 둘의 차) */
const CELL = `
float cell(vec3 x) { vec3 i = floor(x), f = fract(x); float a = 9., b = 9.; for (int u = -1; u <= 1; u++) for (int v = -1; v <= 1; v++) for (int w = -1; w <= 1; w++) { vec3 g = vec3(float(u), float(v), float(w)), h = fract(sin(vec3(dot(i + g, vec3(127.1, 311.7, 74.7)), dot(i + g, vec3(269.5, 183.3, 246.1)), dot(i + g, vec3(113.5, 271.9, 124.6)))) * 43758.5453); float d = length(g + h - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
`;
type C = { value: THREE.Color }; type N1 = { value: number };
export type WildU = { uSk: C; uBe: C; uWi: C; uTi: C; uGl: C; uBar: N1; uRag: N1; uLit: N1; uEar: N1; uPt: N1 };
/** 겉모습: 몸·배·날개·끝 색, 빛 색, bar 깃 가로 무늬, rag 해짐, lit 막 핏줄·등딱지 틈의 빛, geo 몸 번호 */
export interface WildSkin { skin: number; belly: number; wing: number; tip: number; glow: number; bar: number; rag: number; lit: number; geo: number }
export function wildSkin(m: THREE.MeshStandardMaterial): WildU {
  const c = () => ({ value: new THREE.Color() }), n = () => ({ value: 0 }), u: WildU = { uSk: c(), uBe: c(), uWi: c(), uTi: c(), uGl: c(), uBar: n(), uRag: n(), uLit: n(), uEar: n(), uPt: n() }; m.side = THREE.DoubleSide;
  chain(m, 'wild', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; attribute vec4 aW; varying vec4 vRo; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uEar;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position; vRo = vec4(position - aW.xyz, aW.w); if (uEar > 0. && abs(position.x) < .2) transformed.y += uEar * max(0., position.y - 1.42);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; varying vec4 vRo; uniform float uEar; uniform vec3 uSk, uBe, uWi, uTi, uGl; uniform float uBar, uRag, uLit, uPt; vec3 kE = vec3(0.); vec2 gD; float gH, kMe, kRo;' + NOISE + CELL)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.004, .014, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 9.);
    if (k < 1.5) { float h = n3(p * vec3(60., 60., 22.)); c *= mix(uSk, uBe, vQ.x) * (.6 + .4 * a + (h - .5) * .5) * (vQ.y > 0. ? .55 + .75 * smoothstep(.0, .8, vQ.y) : .7); c *= 1. - uBar * .5 * vQ.x * smoothstep(.5, .62, n3(p * vec3(26., 26., 40.))); gH = (h - .5) * .004 * fm; }
    else if (k < 2.5) { float e = abs(vQ.x), v = vQ.y, br = v * 70. - e * 20.; if (e > .55 && n3(vec3(v * 24., vQ.x > 0. ? 3. : 8., floor(p.x * 30.))) > 1. - uRag * (e - .3)) discard;
      vec3 b = mix(uWi, uTi, smoothstep(.55, .95, v + (a - .5) * .15)); b *= 1. - uBar * .55 * smoothstep(.1, .6, sin(v * 34. + e * 1.5)) * smoothstep(.98, .7, v); if (!gl_FrontFacing) b = mix(b, uBe, .45);
      float bb = sin(br * 3.) * (1. - smoothstep(.5, 1.6, fwidth(br * 3.))); c *= b * (.72 + .35 * a + .1 * bb) * (1. - .25 * smoothstep(.75, 1., e)); float q = 1. - smoothstep(.04, .13, e); c = mix(c, c * 1.5 + .05, q * .6); gH = q * .0015 + bb * .0004; kRo -= .1 * (1. - e); }
    else if (k < 3.5) { float g = n3(p * 60.); if (uEar > 0. && abs(vC.r / max(vC.g, 1e-4) - 2.38) < .35) c *= vec3(1.38, 1.63, .81); c *= .7 + .35 * a + (g - .5) * .3; gH = (g - .5) * .0015 * fm; }
    else if (k < 4.5) { float g = n3(p * 26.), cr = cell(p * 6.2 + (a - .5) * .7), wv = .3 + 1.3 * n3(p * 14.), ms = .2 + .8 * smoothstep(.42, .7, n3(p * 3.6 + 11.) * .7 + .3 * n3(p * 9.)), w = (1. - smoothstep(.0, .05 * wv + px * 1.6, cr)) * ms, hz = (1. - smoothstep(.0, .3, cr)) * ms; c *= mix(uSk, uWi, smoothstep(.45, .8, a) * .6) * (.6 + .6 * a + (g - .5) * .3); { float f = n3(p * 70.); c *= .86 + .28 * f; kRo += (g - .5) * .3 + (f - .5) * .16; } c += uWi * .16 * smoothstep(.62, .8, n3(p * vec3(8., 20., 8.))); kE = uGl * uLit * (w * sqrt(uGl) * .95 + hz * uGl * .07) * (.8 + .2 * sin(uPt * 1.7 + p.z * 5.)); c *= 1. - .7 * w; gH = (g - .5) * .003 * fm - w * .003 + (n3(p * 15.) - .5) * .004; }
    else if (k > 5.5 && k < 6.5) { float be = floor((vQ.x + 2.) / 4.), x = vQ.x - be * 4., e = abs(x), v = vQ.y, br = v * 20. - e * 7.; be /= 8.;   // 몸 깃 한 장: 둥근 끝, 깃가지가 갈라진 가장자리
      float id = floor(br) + (x > 0. ? 40. : 0.), h = fract(sin(id * 12.99 + floor(vC.g * 400.) * 7.1) * 43758.5), out1 = v * v * v * v + e * e * (.55 + .45 * v) + (h - .5) * .26 * e * (.4 + v); if (out1 > .93 - .25 * uRag * h * v) discard;
      float bb = sin(br * 6.283) * (1. - smoothstep(.12, .4, fwidth(br))), sh = 1. - smoothstep(.03, .1 + fwidth(x), e); vec3 b = mix(uSk, uBe, be); b = mix(b, b * .42, uBar * be * (1. - smoothstep(.12, .3, e + (v - .75) * .5)) * smoothstep(.3, .5, v)); b = mix(b, mix(uBe, b, .55), .75 * smoothstep(.62, .92, out1) * (1. - uRag) * (1. - be));
      c *= b * (.3 + .75 * smoothstep(.1, .75, v)) * (.75 + .35 * a + .12 * bb) * (1. + .25 * sh * (1. - be)); gH = bb * .00035 + sh * .0006; if (!gl_FrontFacing) c *= .5; }
    else if (k > 6.5 && k < 7.5) { float h = n3(p * vec3(70., 60., 14.)) * .6 + .2; if (px < .012) h += (n3(p * vec3(130., 120., 24.)) - .5) * .4 * fm; c *= mix(uSk, uBe, vQ.x) * (.4 + h) * (.8 + .4 * a); gH = (h - .5) * .006 * fm; }
` + FURGLSL.trimStart().replace(/^/, '    ') + `
    else if (k > 8.5) { vec2 q = vQ; float ed = q.y; float fu = abs(fract(q.x + .5) - .5), nt = smoothstep(.05, .2, q.x < 3. ? fu : .5) * smoothstep(.45, .6, n3(vec3(q.x * 6.5, ed * 1.6, 4.))); if (q.x > .001 && q.x < 5.5 && uRag > 0. && (ed > 1. - .42 * uRag * nt - .05 * uRag * n3(vec3(q.x * 40., 0., 8.)) || (ed > .4 && ed < .8 && n3(vec3(q * vec2(6., 8.), 21.)) > 1. - .24 * uRag))) discard; float bn = (n3(p * 16.) - .5) * .5, w = (1. - smoothstep(.0, .035 + px * 2.5, abs(n3(vec3(q.x * 9. + bn * .5, q.y * .7, 31.)) - .5))) * smoothstep(.05, .3, ed), w2 = 1. - smoothstep(.0, .05 + px * 4., abs(n3(vec3(q.x * 24. + bn, q.y * 2.6 + bn, 3.)) - .5)), v = max(w * .8, w2 * .3); c *= mix(uWi, uTi, smoothstep(.55, 1., ed) * .7) * (.65 + .5 * a) * (1. - .35 * v); if (!gl_FrontFacing) c *= 1.15; c *= 1. - .5 * step(6., q.x) * step(q.x, 6.5); kRo += .12; kE = uWi * uWi * .16 * (1. - v * .6) + uGl * uGl * uLit * w * (.13 + .07 * sin(uPt * 2. + p.x * 6.)); gH = (a - .5) * .004; }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.15 + .2 * sin(uPt * 2.)) * (uBar + uRag > 0. && uEar < .01 ? .45 + .9 * n3(p * 420.) : 1.); }
    diffuseColor.rgb *= c; gD = vec2(dFdx(gH), dFdy(gH)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + (uGl * .05 + vec3(.05, .06, .07)) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);');
  });
  return u;
}
const K = (skin: number, belly: number, wing: number, tip: number, glow: number, bar: number, rag: number, lit: number, geo: number): WildSkin => ({ skin, belly, wing, tip, glow, bar, rag, lit, geo });
const SKIN: Record<string, WildSkin> = {
  skyhk: K(0x8c5c3c, 0xe8d4b0, 0x7c5038, 0x2c2430, 0xffb030, .55, .06, 0, 0), isleh: K(0x6c7c84, 0xf0ece0, 0x74868c, 0x283038, 0xffe060, .7, .02, 0, 1), ashcr: K(0x3c3a3c, 0x585452, 0x343236, 0x6c6660, 0xff5a20, 0, .9, 0, 2),
  ashwg: K(0x5c4a44, 0x94806c, 0x7c4a40, 0x3c2c2c, 0xff7030, 0, .8, .5, 0), lightb: K(0xd8c088, 0xfff0d0, 0xd89c50, 0xf8dc98, 0xffe890, 0, .1, 1.1, 1),
  obsid: K(0x2c2836, 0x4c4050, 0x5a4a78, 0x1c1820, 0xff6420, 0, 0, 1.5, 0),
};
export const wildOf = (key: string): WildSkin => SKIN[key] ?? SKIN.skyhk;
export const paintWild = (u: WildU, k: WildSkin, t: N1, ear = 0) => { u.uEar.value = ear; u.uSk.value.setHex(k.skin); u.uBe.value.setHex(k.belly); u.uWi.value.setHex(k.wing); u.uTi.value.setHex(k.tip); u.uGl.value.setHex(k.glow); u.uBar.value = k.bar; u.uRag.value = k.rag; u.uLit.value = k.lit; u.uPt = t; };
