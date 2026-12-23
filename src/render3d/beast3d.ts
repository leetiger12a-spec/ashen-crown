// 사람 꼴이 아닌 들판 짐승(3D v75, 코드로 만든 몬스터 9호): 초록 젤리(반투명 몸 속에 삼킨 해골·금화·뼈), 언덕 들쥐(네 발).
// Mixamo 동작은 사람 뼈대용이라 못 씀 → 걷기·달리기·공격·쓰러짐도 여기서 코드로 만듦(CODED 의 'own').
import * as THREE from 'three';
import { flesh } from './flesh3d.ts';
import { jellyGeo } from './jelly3d.ts';
import { carveRat } from './rat3d.ts';
import { chain, NOISE, BUMP } from './see3d.ts';
import { rigOf, sm, bell, type KBONES, type W } from './knight3d.ts';
import type { MobAct } from './mob3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
type Bn = typeof KBONES; export type Pose = Record<string, { p?: [number, number, number]; e?: [number, number, number]; s?: [number, number, number]; q?: THREE.Quaternion }>;
/** 자세 함수(t 0~1)를 동작으로. p 는 쉬는 자리에서 더할 만큼, e 는 회전(라디안, 또는 q 로 바로), s 는 크기 */
export function clip(name: string, dur: number, B: Bn, f: (t: number) => Pose, ud: { speed?: number; raise?: number; contact?: number } = {}, n = 24) {
  const P0 = Object.fromEntries(B.map(b => [b[0], V(b[2], b[3], b[4])])), rest = Object.fromEntries(B.map(b => [b[0], P0[b[0]].clone().sub(P0[b[1]] ?? V(0, 0, 0))])), T = Array.from({ length: n + 1 }, (_, i) => i / n * dur), R = T.map((_, i) => f(i / n)), names = [...new Set(R.flatMap(r => Object.keys(r)))], tr: THREE.KeyframeTrack[] = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const b of names) { const has = (k: 'p' | 'e' | 's' | 'q') => R.some(r => r[b]?.[k]), a = rest[b];
    if (has('p')) tr.push(new THREE.VectorKeyframeTrack(`${b}.position`, T, R.flatMap(r => { const d = r[b]?.p ?? [0, 0, 0]; return [a.x + d[0], a.y + d[1], a.z + d[2]]; })));
    if (has('e') || has('q')) tr.push(new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, T, R.flatMap(r => (r[b]?.q ?? q.setFromEuler(e.set(...(r[b]?.e ?? [0, 0, 0])))).toArray())));
    if (has('s')) tr.push(new THREE.VectorKeyframeTrack(`${b}.scale`, T, R.flatMap(r => r[b]?.s ?? [1, 1, 1]))); }
  const c = new THREE.AnimationClip(name, dur, tr); c.userData = ud; return c;
}

// ── 젤리
export const JBONES: Bn = [['hips', 'rig', 0, 0, 0], ['spine', 'hips', 0, .28, 0], ['chest', 'spine', 0, .55, 0], ['head', 'chest', 0, .8, 0]];
export const jellyBase = () => rigOf(jellyGeo(true), 'jelly', JBONES);
/** 부피를 지키며 눌림: 높이 h 배 → 옆은 그만큼 퍼짐 */
const sq = (h: number): [number, number, number] => { const w = h ** -.5; return [w, h, w]; };
export function jellyClips(): Record<MobAct, THREE.AnimationClip> {
  const hop = (H: number) => (t: number): Pose => { const air = t > .28 && t < .72 ? Math.sin((t - .28) / .44 * PI) : 0, h = 1 - .28 * bell(t, .16, .09) + .2 * bell(t, .36, .08) - .34 * bell(t, .8, .07) + .08 * bell(t, .93, .05); return { hips: { p: [0, H * air, 0], s: sq(h) }, spine: { e: [.12 * Math.sin(t * PI * 2), 0, 0] }, chest: { e: [.22 * Math.sin((t - .12) * PI * 2), 0, 0] }, head: { e: [.3 * Math.sin((t - .22) * PI * 2), 0, 0], s: sq(1 + .12 * Math.sin((t - .2) * PI * 2)) } }; };
  return {
    idle: clip('j_idle', 1.8, JBONES, t => ({ hips: { s: sq(1 + .05 * Math.sin(t * PI * 2)) }, chest: { e: [.03 * Math.cos(t * PI * 2), 0, .06 * Math.sin(t * PI * 2)] }, head: { e: [0, 0, .09 * Math.sin((t - .12) * PI * 2)], s: sq(1 + .06 * Math.sin((t - .2) * PI * 2)) } })),
    walk: clip('j_walk', .85, JBONES, hop(.26), { speed: 1.3 }), run: clip('j_run', .62, JBONES, hop(.42), { speed: 2.6 }),
    atk: clip('j_atk', .8, JBONES, t => { const f = sm(.28, .5, t) * (1 - sm(.62, .95, t)), b = sm(0, .22, t) * (1 - sm(.3, .42, t)); return { hips: { p: [0, .16 * Math.sin(PI * sm(.26, .58, t)), .5 * f - .12 * b], s: sq(1 - .3 * b + .22 * bell(t, .4, .08) - .3 * bell(t, .58, .07)) }, spine: { e: [.35 * f - .22 * b, 0, 0] }, chest: { e: [.4 * f - .28 * b, 0, 0] }, head: { e: [.3 * f - .3 * b, 0, 0], s: [1 + .25 * f, 1 + .1 * f, 1 + .25 * f] } }; }, { raise: .2, contact: .52 }),
    die: clip('j_die', 1.1, JBONES, t => { const k = sm(.12, .85, t), h = (1 + .18 * bell(t, .1, .07)) * (1 - .86 * k) + .05 * bell(t, .62, .08); return { hips: { s: [1 + .55 * k, h, 1 + .55 * k] }, chest: { e: [0, 0, .5 * k] }, head: { e: [.3 * k, 0, .4 * k] } }; }, { raise: .05, contact: .7 }),
  };
}
type C = { value: THREE.Color }; export type JellyU = { uCl: C; uPt: { value: number } };
export function jellySkin(m: THREE.MeshStandardMaterial): JellyU {
  const u: JellyU = { uCl: { value: new THREE.Color(0x5fa83c) }, uPt: { value: 0 } }; m.side = THREE.FrontSide; m.transparent = true;
  chain(m, 'jelly', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; varying vec3 vC; varying vec4 vM; varying vec3 vLo, vDl; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vDl = transpose(mat3(modelMatrix)) * (cameraPosition - (modelMatrix * vec4(position, 1.)).xyz); vC = aC; vM = aM; vLo = position; float ph = uPt * 2.3 + modelMatrix[3].x * 3.;\n  if (aM.z < 1.5) transformed += normal * .013 * sin(position.y * 11. - ph * 1.4 + atan(position.x, position.z) * 3.) * smoothstep(.02, .2, position.y) * smoothstep(.02, .2, length(position.xz));\n  else if (aM.z > 6.5 && aM.z < 7.5) transformed.y += .035 * sin(ph + position.x * 20.); else transformed.y += .012 * sin(ph * .7 + 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec3 vLo, vDl; uniform vec3 uCl; uniform float uPt; vec3 kE = vec3(0.); float gH = 0., kMe, kRo;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float k = floor(vM.z + .5), fr = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); kMe = vM.x; kRo = vM.y; vec3 c = vC; float a = n3(p * 9.), dp = smoothstep(.9, .1, p.y);
    if (k < 1.5) { vec3 d = -normalize(vDl) * .062; float mk = 0., mo = 0., st = n3(p * 40.) * .6; for (int i = 0; i < 5; i++) { vec3 q = p + d * (float(i) + st); float f = 1. - float(i) * .15; mk += smoothstep(.5, .78, n3(q * 5.5 + vec3(0., uPt * .05, 0.)) * .7 + n3(q * 13.) * .3) * f; { vec3 g = q * 15. + vec3(0., uPt * -.1, 0.), e = floor(g), hh = fract(sin(vec3(dot(e, vec3(127.1, 311.7, 74.7)), dot(e, vec3(269.5, 183.3, 246.1)), dot(e, vec3(113.5, 271.9, 124.6)))) * 43758.5453); mo = max(mo, step(.72, hh.x) * (1. - smoothstep(.05, .16, length(fract(g) - .25 - .5 * hh))) * f); } } mk = min(1., mk * .42); mo = min(1., mo);
      float vn = 1. - smoothstep(.0, .05, abs(n3(p * 7. + 3.) - .5)); c = mix(uCl * .95, uCl * vec3(.34, .42, .24), mk) * mix(1.1, .62, dp) + uCl * vec3(1.1, 1.2, .6) * mo * .5; diffuseColor.a *= clamp(.26 + .4 * mk + .62 * pow(fr, 1.6) + .22 * dp + .3 * mo + .05 * vn, 0., .97); kE = mix(uCl, vec3(.5, .62, .36), .4) * (.03 + .4 * pow(fr, 3.) + .1 * mo); gH = (n3(p * 7. + uPt * .1) - .5) * .008 + (n3(p * 26.) - .5) * .0011; kRo += .16 * n3(p * 14.); }
    else if (k < 2.5) { float g = n3(p * 60.), st = smoothstep(.45, .75, n3(p * 11.)); c *= (.62 + a * .5 + (g - .5) * .25); c = mix(c, uCl * .8, .22 + .3 * st); kE = c * .1; gH = (g - .5) * .0012; }
    else if (k < 3.5) { c *= .6 + a * .6; c = mix(c, uCl, .15); kE = c * .12; }
    else if (k < 4.5) { c *= .7 + a * .5; c = mix(c, uCl, .12); }
    else if (k > 6.5 && k < 7.5) { c = uCl * 1.4 + .15; diffuseColor.a *= .18 + .7 * fr * fr; kE = uCl * .35 * fr; }
    else if (k > 7.5) { c = vec3(0.); kE = vec3(.75, 1., .12) * 1.1; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .08, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE;');
  });
  return u;
}

// ── 들쥐
/** 종류는 bog3d 의 hideSkin 과 같고 7 털(aQ.x = 배 쪽 0~1) */
export const RBONES: Bn = [
  ['hips', 'rig', 0, .5, -.38], ['spine', 'hips', 0, .57, -.12], ['chest', 'spine', 0, .52, .18], ['head', 'chest', 0, .6, .48],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .14, .46, .22], ['farm' + s, 'uarm' + s, k * .175, .26, .14], ['hand' + s, 'farm' + s, k * .18, .06, .24],
    ['thigh' + s, 'hips', k * .15, .46, -.36], ['shin' + s, 'thigh' + s, k * .215, .27, -.24], ['foot' + s, 'shin' + s, k * .215, .1, -.44]] as Bn; }),
];
const RJ = Object.fromEntries(RBONES.map(b => [b[0], V(b[2], b[3], b[4])]));
const rw: W = p => { const h = sm(.32, .5, p.z), c = sm(-.06, .16, p.z) * (1 - h), k = 1 - sm(-.34, -.14, p.z); return [['head', h], ['chest', c], ['hips', k], ['spine', Math.max(0, 1 - h - c - k)]]; };
/** 몸은 rat3d 가 깎아 구워 둠(flesh3d) */
export const ratCarve = (lite: boolean) => carveRat(lite, RJ, rw as (p: THREE.Vector3) => [string, number][]), ratGeo = (lite = false) => flesh('rat', lite), ratBase = () => rigOf(ratGeo(true), 'rat', RBONES);
/** 네 발 짐승 동작. wa·ra 다리 폭, wT·rT 한 걸음 시간, ws·rs 그때 빠르기, h 몸 움직임 크기, drop 쓰러질 때 내려앉는 높이, low 평소 고개 숙임 */
export function quadClips(B: Bn, o: { n: string; wa: number; wT: number; ws: number; ra: number; rT: number; rs: number; h: number; drop: number; low: number }): Record<MobAct, THREE.AnimationClip> {
  const { h } = o, lo = o.low;
  const S = Math.sin, T2 = PI * 2, H0: Pose = { hips: { p: [0, 0, 0] } };
  // 다리 하나: ph 위상, A 폭. 앞으로 나갈 때 접음
  const leg = (P: Pose, s: string, front: boolean, t: number, ph: number, A: number) => { const a = S((t + ph) * T2), up = Math.max(0, Math.cos((t + ph) * T2)); if (front) { P['uarm' + s] = { e: [-A * a - .1 * up, 0, 0] }; P['farm' + s] = { e: [-.9 * A * up * 1.3, 0, 0] }; P['hand' + s] = { e: [.6 * A * up + A * a * .8, 0, 0] }; } else { P['thigh' + s] = { e: [-A * a, 0, 0] }; P['shin' + s] = { e: [.8 * A * up, 0, 0] }; P['foot' + s] = { e: [A * a * .85 - .5 * A * up, 0, 0] }; } };
  return {
    idle: clip(o.n + '_idle', 2.4, B, t => ({ ...H0, spine: { e: [.02 * S(t * T2 * 2), 0, 0] }, chest: { e: [.03 * S(t * T2 * 2 + 1), 0, 0] }, head: { e: [lo + .1 * S(t * T2) + .035 * S(t * T2 * 9) * bell(t, .3, .16), .32 * bell(t, .72, .1) - .28 * bell(t, .35, .1), 0] } })),
    walk: clip(o.n + '_walk', o.wT, B, t => { const P: Pose = { hips: { p: [0, .012 * h * S(t * T2 * 2), 0], e: [0, 0, .05 * S(t * T2)] }, spine: { e: [0, .07 * S(t * T2), 0] }, chest: { e: [.03 * S(t * T2 * 2), -.1 * S(t * T2), -.04 * S(t * T2)] }, head: { e: [lo + .05 * S(t * T2 * 2 + 1), .06 * S(t * T2), 0] } }; leg(P, 'L', true, t, 0, o.wa); leg(P, 'R', true, t, .5, o.wa); leg(P, 'L', false, t, .5, o.wa * .89); leg(P, 'R', false, t, 0, o.wa * .89); return P; }, { speed: o.ws }),
    run: clip(o.n + '_run', o.rT, B, t => { const f = S(t * T2), P: Pose = { hips: { p: [0, .06 * h * Math.max(0, S(t * T2 + .8)), 0], e: [.16 * f, 0, 0] }, spine: { e: [-.2 * f, 0, 0] }, chest: { e: [-.16 * f, 0, 0] }, head: { e: [lo + .24 * f, 0, 0] } }; leg(P, 'L', true, t, .04, o.ra); leg(P, 'R', true, t, -.04, o.ra); leg(P, 'L', false, t, .54, o.ra); leg(P, 'R', false, t, .46, o.ra); return P; }, { speed: o.rs }),
    atk: clip(o.n + '_atk', .72, B, t => { const b = sm(0, .24, t) * (1 - sm(.32, .5, t)), f = sm(.3, .5, t) * (1 - sm(.62, .95, t)); return { hips: { p: [0, 0, (.26 * f - .08 * b) * h], e: [-.5 * b - .12 * f, 0, 0] }, spine: { e: [-.22 * b + .1 * f, 0, 0] }, chest: { e: [-.15 * b + .1 * f, 0, 0] }, head: { e: [.45 * b - .25 * f + .3 * bell(t, .56, .05), 0, .25 * f * S(t * 30)] }, uarmL: { e: [-.7 * b - .5 * f, 0, 0] }, uarmR: { e: [-.5 * b - .7 * f, 0, 0] }, farmL: { e: [-.7 * b, 0, 0] }, farmR: { e: [-.8 * b, 0, 0] }, thighL: { e: [.5 * b + .3 * f, 0, 0] }, thighR: { e: [.5 * b + .3 * f, 0, 0] }, shinL: { e: [0, 0, 0] }, footL: { e: [-.1 * f, 0, 0] }, footR: { e: [-.1 * f, 0, 0] } }; }, { raise: .22, contact: .54 }),
    die: clip(o.n + '_die', .95, B, t => { const k = sm(.12, .6, t), tw = .25 * S(t * 26) * bell(t, .62, .16); return { hips: { p: [0, .1 * h * bell(t, .2, .1) - o.drop * k, 0], e: [0, 0, 1.5 * k] }, spine: { e: [.16 * k, 0, .05 * k] }, chest: { e: [.12 * k, 0, 0] }, head: { e: [-.35 * k, .2 * k, 0] }, uarmL: { e: [-.6 * k + tw, 0, 0] }, uarmR: { e: [-.3 * k - tw, 0, 0] }, farmL: { e: [-.9 * k, 0, 0] }, farmR: { e: [-.7 * k, 0, 0] }, thighL: { e: [-.5 * k - tw, 0, 0] }, thighR: { e: [-.2 * k + tw, 0, 0] }, shinL: { e: [.4 * k, 0, 0] }, footL: { e: [.4 * k, 0, 0] }, footR: { e: [.5 * k, 0, 0] } }; }, { raise: .06, contact: .6 }),
  };
}
export const ratClips = () => quadClips(RBONES, { n: 'r', wa: .62, wT: .56, ws: 1.5, ra: .85, rT: .4, rs: 3.4, h: 1, drop: .26, low: 0 });
