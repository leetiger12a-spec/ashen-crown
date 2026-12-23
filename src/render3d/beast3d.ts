// 사람 꼴이 아닌 들판 짐승(3D v75, 코드로 만든 몬스터 9호): 초록 젤리(반투명 몸 속에 삼킨 해골·금화·뼈), 언덕 들쥐(네 발).
// Mixamo 동작은 사람 뼈대용이라 못 씀 → 걷기·달리기·공격·쓰러짐도 여기서 코드로 만듦(CODED 의 'own').
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, rigOf, sm, bell, type KBONES, type Mt, type W } from './knight3d.ts';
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
/** 종류: 1 젤리 겉(반투명), 2 뼈, 3 쇠·금, 5 어둠, 7 방울(반투명), 8 빛 */
const GEL: Mt = [0xffffff, 0, .12, 1], BONE: Mt = [0xc8c0a0, 0, .5, 2], COIN: Mt = [0xd8a030, .6, .35, 3], IRON: Mt = [0x6c665c, .5, .5, 3], VOID: Mt = [0x050604, 0, 1, 5], BUB: Mt = [0xffffff, 0, .1, 7], LIT: Mt = [0xffffff, 0, .4, 8];
export const JBONES: Bn = [['hips', 'rig', 0, 0, 0], ['spine', 'hips', 0, .28, 0], ['chest', 'spine', 0, .55, 0], ['head', 'chest', 0, .8, 0]];
const jw: W = p => { const y = p.y, a = sm(.12, .4, y), b = sm(.4, .68, y), c = sm(.7, .95, y); return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', a * b * (1 - c)], ['head', a * b * c]]; };
function jellyBuild() {
  const F = new Forge();
  // 속에 삼킨 것부터(먼저 그려야 겉이 위에 비침): 해골, 뼈, 금화, 부러진 단검, 방울
  const S: W = [['chest', .5], ['spine', .5]], o = V(.03, .5, .12); F.ball([o.x, o.y, o.z], [.17, .195, .195], BONE, S, { seg: 26, rot: [.12, .12, -.2], f: d => 1 + .06 * bell(d.y, .05, .12) * sm(.4, .85, d.z) - .24 * bell(Math.abs(d.x), .42, .18) * bell(d.y, -.1, .16) * sm(.5, .85, d.z) - .17 * sm(-.3, -.85, d.y) });
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, .12, -.2)), at = (x: number, y: number, z: number) => V(x, y, z).applyQuaternion(q).add(o);
  for (const k of [1, -1]) { const e = at(k * .066, -.015, .163); F.ball([e.x, e.y, e.z], [.046, .042, .03], VOID, S, { seg: 12 }); const g = at(k * .066, -.018, .192); F.ball([g.x, g.y, g.z], [.019, .019, .012], LIT, S, { seg: 8 }); } { const n = at(0, -.075, .185); F.ball([n.x, n.y, n.z], [.018, .024, .012], VOID, S, { seg: 6 }); }
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .24, t = at(Math.sin(a) * .1, -.145, .06 + Math.cos(a) * .1); F.ball([t.x, t.y, t.z], [.012, .024, .01], BONE, S, { seg: 6 }); }
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { F.tube([a, a.clone().lerp(b, .5), b], u => r * (.75 + .5 * Math.abs(u * 2 - 1) ** 3), BONE, jw, 6, 8); for (const c of [a, b]) for (const s of [1, -1]) F.ball([c.x + s * r * .7, c.y, c.z], [r * 1.1, r * 1.1, r * 1.1], BONE, jw, { seg: 8 }); }; limb(V(-.36, .22, .12), V(-.2, .5, -.1), .026); limb(V(.34, .24, -.12), V(.1, .15, -.32), .024);
  for (const [x, y, z, a, b] of [[.3, .34, .22, .5, .3], [-.22, .16, .3, 1.2, .2], [.12, .14, .38, 1.4, -.3], [-.3, .62, .1, .3, .9], [.26, .7, -.05, .9, .5]]) F.turn(V(x, y, z), V(x + Math.sin(a) * .1, y + Math.cos(a), z + b), [[-.008, .001], [-.008, .044], [0, .049], [.008, .044], [.008, .001]], COIN, jw, { seg: 16 });
  F.tube([V(.36, .5, -.02), V(.3, .4, -.12), V(.22, .27, -.24)], u => .022 * (1 - .85 * u), IRON, jw, 6, 6, false, .35); F.tube([V(.36, .5, -.02), V(.4, .565, .04)], () => .018, VOID, jw, 3, 8); F.tube([V(.32, .54, -.06), V(.4, .47, .03)], () => .012, COIN, jw, 3, 6);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .12 + .34 * ((i * .37) % 1), y = .14 + .66 * ((i * .618) % 1), s = .014 + .022 * ((i * .73) % 1), c = Math.sqrt(Math.max(.1, 1 - (y / .95) ** 2)); F.ball([Math.sin(a) * r * c, y, Math.cos(a) * r * c], [s, s, s], BUB, jw, { seg: 8 }); }
  // 겉: 바닥에 퍼진 자락이 있는 물방울 꼴, 흘러내린 혹
  F.grid((u, v) => { const a = u * PI * 2, y = .93 * Math.sin((1 - v) * PI / 2) ** .92, r = .58 * Math.cos((1 - v) * PI / 2) ** .62 * (1 + .05 * Math.sin(a * 3 + 1) * v + .03 * Math.sin(a * 5 + y * 6)) + .13 * sm(.8, 1, v) * (.7 + .5 * Math.sin(a * 7) + .3 * Math.sin(a * 4 + 2)); return V(Math.sin(a) * r, Math.max(0, y + .02 * Math.sin(a * 4 + v * 7) * v * (1 - v) * 4), Math.cos(a) * r * .96); }, 56, 34, true, GEL, jw);
  return F.done();
}
let GJ: THREE.BufferGeometry | null = null; export const jellyGeo = () => GJ ??= jellyBuild(), jellyBase = () => rigOf(jellyGeo(), 'jelly', JBONES);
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
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; varying vec3 vC; varying vec4 vM; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vLo = position; float ph = uPt * 2.3 + modelMatrix[3].x * 3.;\n  if (aM.z < 1.5) transformed += normal * .013 * sin(position.y * 11. - ph * 1.4 + atan(position.x, position.z) * 3.) * smoothstep(.02, .2, position.y);\n  else if (aM.z > 6.5 && aM.z < 7.5) transformed.y += .035 * sin(ph + position.x * 20.); else transformed.y += .012 * sin(ph * .7 + 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec3 vLo; uniform vec3 uCl; uniform float uPt; vec3 kE = vec3(0.); float gH = 0., kMe, kRo;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float k = floor(vM.z + .5), fr = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); kMe = vM.x; kRo = vM.y; vec3 c = vC; float a = n3(p * 9.), dp = smoothstep(.9, .1, p.y);
    if (k < 1.5) { float cl = n3(p * 4.5 + vec3(0., uPt * .12, 0.)); c = uCl * (.55 + .5 * cl) * mix(1.15, .7, dp); diffuseColor.a *= clamp(.36 + .2 * cl + .55 * fr * fr + .16 * dp, 0., .96); kE = mix(uCl, vec3(.5, .62, .36), .45) * (.05 + .42 * pow(fr, 2.5)); gH = (n3(p * 6. + uPt * .1) - .5) * .01; }
    else if (k < 2.5) { c *= .55 + a * .6; c = mix(c, uCl, .28); kE = c * .1; }
    else if (k < 3.5) { c *= .6 + a * .6; c = mix(c, uCl, .15); kE = c * .12; }
    else if (k > 6.5 && k < 7.5) { c = uCl * 1.4 + .15; diffuseColor.a *= .18 + .7 * fr * fr; kE = uCl * .35 * fr; }
    else if (k > 7.5) { c = vec3(0.); kE = vec3(.9, 1., .45) * 1.4; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .08, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE;');
  });
  return u;
}

// ── 들쥐
/** 종류는 bog3d 의 hideSkin 과 같고 7 털(aQ.x = 배 쪽 0~1) */
const FUR: Mt = [0xffffff, 0, .85, 7], TUFT: Mt = [0xe0d4c8, 0, .9, 7], NUDE: Mt = [0xb87c70, 0, .5, 3], TOOTH: Mt = [0xd8c088, 0, .35, 3], CLAW: Mt = [0x4a4038, .05, .4, 3], DARK: Mt = [0x050304, 0, .3, 5], EYE: Mt = [0xffffff, 0, .4, 8], INEAR: Mt = [0x8c5048, 0, .7, 3], WHISK: Mt = [0xb8b0a0, 0, .6, 3];
export const RBONES: Bn = [
  ['hips', 'rig', 0, .5, -.38], ['spine', 'hips', 0, .57, -.12], ['chest', 'spine', 0, .52, .18], ['head', 'chest', 0, .6, .48],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .14, .46, .22], ['farm' + s, 'uarm' + s, k * .175, .26, .14], ['hand' + s, 'farm' + s, k * .18, .06, .24],
    ['thigh' + s, 'hips', k * .15, .46, -.36], ['shin' + s, 'thigh' + s, k * .215, .27, -.24], ['foot' + s, 'shin' + s, k * .215, .1, -.44]] as Bn; }),
];
const RJ = Object.fromEntries(RBONES.map(b => [b[0], V(b[2], b[3], b[4])]));
/** 몸 단면: [z, 가운데 높이, 옆 반지름, 위아래 반지름] */
const SEC: [number, number, number, number][] = [[-.68, .5, .012, .012], [-.66, .5, .07, .08], [-.58, .5, .16, .185], [-.42, .52, .225, .25], [-.22, .55, .232, .255], [0, .55, .205, .23], [.2, .53, .178, .198], [.36, .56, .142, .155], [.5, .6, .138, .14], [.61, .597, .125, .124], [.71, .568, .093, .095], [.81, .545, .064, .067], [.885, .536, .042, .043], [.905, .534, .008, .008]];
const secAt = (v: number) => { const n = SEC.length - 1, x = Math.min(n - 1e-4, Math.max(0, v) * n), i = Math.floor(x), t = x - i, g = (j: number) => SEC[Math.max(0, Math.min(n, j))]; return [0, 1, 2, 3].map(c => { const a = g(i - 1)[c], b = g(i)[c], d = g(i + 1)[c], e = g(i + 2)[c]; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); }); };
const rw: W = p => { const h = sm(.32, .5, p.z), c = sm(-.06, .16, p.z) * (1 - h), k = 1 - sm(-.34, -.14, p.z); return [['head', h], ['chest', c], ['hips', k], ['spine', Math.max(0, 1 - h - c - k)]]; };
function ratBuild() {
  const F = new Forge(.72), H: W = [['head', 1]], surf = (a: number, v: number, e = 0) => { const [z, y, rx, ry] = secAt(v), c = Math.cos(a); return V(Math.sin(a) * (rx + e), y + c * (ry + e) * (c < 0 ? .92 : 1), z); };
  F.grid((u, v) => surf(u * PI * 2, v), 40, 60, true, FUR, rw, { q: u => [sm(-.15, -.85, Math.cos(u * PI * 2)), 0] });
  // 등과 목덜미의 거친 털 뭉치
  for (let i = 0; i < 74; i++) { const h = (x: number) => { const y = Math.sin(i * x) * 43758.5; return y - Math.floor(y); }, v = .2 + .4 * h(12.9), a = (h(78.2) - .5) * 2.6, p = surf(a, v, -.012), n = V(Math.sin(a), Math.cos(a), 0), L = .06 + .045 * ((i * .27) % 1) + (Math.abs(a) < .4 ? .035 : 0); F.tube([p, p.clone().addScaledVector(n, L * .32).add(V(0, 0, -L * .5)), p.clone().addScaledVector(n, L * .42).add(V(0, 0, -L * 1.2))], u => .021 * (1 - .93 * u), TUFT, rw, 4, 6); }
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R';
    // 귀, 눈, 코, 수염
    F.grid((u, v) => { const a = u * PI * 2, r = .078 * v, d = .026 * (1 - v * v); return V(k * (.1 + Math.sin(a) * r * .8 + .035 * v), .725 + Math.cos(a) * r * 1.1 + .02, .47 + d - .02 * Math.cos(a) * v); }, 22, 6, true, INEAR, H, { out: V(0, 0, 1) }); F.grid((u, v) => { const a = u * PI * 2, r = .082 * v, d = .034 * (1 - v * v); return V(k * (.1 + Math.sin(a) * r * .8 + .035 * v), .725 + Math.cos(a) * r * 1.1 + .02, .463 - d - .02 * Math.cos(a) * v); }, 22, 6, true, FUR, H, { out: V(0, 0, -1) });
    F.ball([k * .09, .645, .645], [.0225, .025, .025], DARK, H, { seg: 14 }); F.ball([k * .1, .652, .656], [.012, .012, .012], EYE, H, { seg: 8 }); F.ball([k * .014, .548, .9], [.014, .012, .016], NUDE, H, { seg: 10 });
    for (let i = 0; i < 4; i++) F.tube([V(k * .036, .53 - i * .008, .83 - i * .015), V(k * .12, .55 - i * .025, .83 - i * .02), V(k * .2, .535 - i * .045, .78 - i * .02)], u => .0028 * (1 - .7 * u), WHISK, H, 5, 4);
    F.tube([V(k * .009, .525, .862), V(k * .009, .488, .878), V(k * .008, .452, .868)], () => .0095, TOOTH, H, 4, 6, false, .6);
    // 앞다리
    const fa = RJ['farm' + s], ha = RJ['hand' + s], th = RJ['thigh' + s], sh = RJ['shin' + s], ft = RJ['foot' + s];
    F.ball([k * .115, .455, .2], [.075, .125, .105], FUR, [['uarm' + s, .7], ['chest', .3]], { seg: 20, rot: [.25, 0, k * .1] });
    F.tube([V(k * .125, .47, .21), V(k * .155, .36, .165), fa, V(fa.x + k * .004, .15, .185), V(ha.x, .075, ha.z - .012), V(ha.x, .042, ha.z + .012)], u => .066 - .038 * sm(.05, .6, u) - .004 * u, FUR, p => { const h = sm(.11, .05, p.y), a = sm(.32, .2, p.y) * (1 - h), c = .3 * sm(.4, .5, p.y); return [['hand' + s, h], ['farm' + s, a], ['chest', c], ['uarm' + s, Math.max(0, 1 - a - c - h)]]; }, 22, 14);
    F.ball([ha.x, .036, ha.z + .028], [.035, .028, .056], NUDE, [['hand' + s, 1]], { seg: 12 }); for (const i of [-1, 0, 1]) { const a = V(ha.x + i * .02, .032, ha.z + .062); F.tube([a, a.clone().add(V(i * .008, .008, .025)), a.clone().add(V(i * .012, -.012, .05))], u => .0105 - .002 * u, NUDE, [['hand' + s, 1]], 5, 7); F.tube([a.clone().add(V(i * .012, -.008, .045)), a.clone().add(V(i * .014, -.006, .066)), a.clone().add(V(i * .015, -.03, .084))], u => .007 * (1 - .9 * u), CLAW, [['hand' + s, 1]], 4, 5); }
    // 뒷다리: 굵은 넓적다리, 긴 발
    F.ball([k * .165, .43, -.36], [.1, .165, .165], FUR, [['thigh' + s, .75], ['hips', .25]], { seg: 22, rot: [-.35, 0, k * .12] });
    F.tube([th.clone().add(V(k * .02, -.04, .02)), sh, sh.clone().lerp(ft, .5).add(V(0, -.01, 0)), ft], u => .078 - .05 * sm(.1, .7, u), FUR, p => { const a = sm(-.3, -.2, p.z) * sm(.24, .34, p.y); return [['thigh' + s, a], ['shin' + s, 1 - a]]; }, 14, 14);
    const fw: W = [['foot' + s, 1]]; F.ball([ft.x, ft.y + .002, ft.z], [.036, .038, .036], FUR, fw, { seg: 12 }); F.tube([ft.clone().add(V(0, .01, -.01)), V(ft.x, .042, -.4), V(ft.x, .03, -.26)], u => .033 - .004 * u, NUDE, fw, 9, 12, false, .8); for (const i of [-1, 0, 1]) { const a = V(ft.x + i * .02, .03, -.27); F.tube([a, a.clone().add(V(i * .009, .008, .03)), a.clone().add(V(i * .014, -.01, .06))], u => .0125 - .003 * u, NUDE, fw, 5, 7); F.tube([a.clone().add(V(i * .014, -.006, .055)), a.clone().add(V(i * .016, -.004, .076)), a.clone().add(V(i * .018, -.028, .095))], u => .008 * (1 - .9 * u), CLAW, fw, 4, 5); }
  }
  // 입 안과 아래턱, 볼록한 코끝
  F.tube([V(0, .53, .62), V(0, .496, .73), V(0, .494, .82)], u => .07 - .034 * u, FUR, H, 10, 14, false, .5); F.tube([V(0, .515, .72), V(0, .511, .845)], u => .042 - .014 * u, DARK, H, 4, 10, false, .4); F.ball([0, .556, .9], [.021, .017, .017], NUDE, H, { seg: 10 });
  // 고리 무늬 꼬리
  const tc = new THREE.CatmullRomCurve3([V(0, .5, -.64), V(0, .4, -.82), V(.06, .2, -1.02), V(.16, .07, -1.24), V(.12, .07, -1.5), V(-.04, .13, -1.7)]); F.grid((u, v) => { const c = tc.getPointAt(v), a = u * PI * 2, r = (.036 * (1 - v) ** .8 + .003) * (1 + .07 * Math.sin(v * 190)), t = tc.getTangentAt(v), x = V(1, 0, 0).addScaledVector(t, -t.x).normalize(), y = t.clone().cross(x); return c.addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); }, 11, 60, true, NUDE, [['hips', 1]], { sway: (_u, v) => 1.7 * v * v });
  return F.done();
}
let GR: THREE.BufferGeometry | null = null; export const ratGeo = () => GR ??= ratBuild(), ratBase = () => rigOf(ratGeo(), 'rat', RBONES);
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
