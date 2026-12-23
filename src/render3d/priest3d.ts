// 사제(3D v69, 코드로 만든 몬스터 3호): 가면 쓴 얼굴, 높은 관과 뒤의 해살 고리, 금단 두른 로브와 어깨띠, 손끝에 뜬 빛 구슬, 허리에 찬 책.
// 뼈대는 코드 기사와 같아(KBONES) 마법 동작(mob3d MOB_SETS.mag)을 옮겨 입힘. 사제 몸을 빌려 쓰는 종(defs sh:'priest')은 로브·띠·빛 색만 바꿈.
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, J, rigOf, sm, bell, type Mt, type W } from './knight3d.ts';

/** 종류: 0 금, 2 로브 천(aQ.y = 단까지 m), 3 가면, 4 가죽, 5 어둠, 6 어깨띠·관(aQ = 가로 -1~1, 세로 m), 8 빛 */
const GOLD: Mt = [0xc09038, .7, .38, 0], ROBE: Mt = [0xffffff, 0, .88, 2], MASK: Mt = [0xd8d2c2, .1, .42, 3], LEATHER: Mt = [0x35241a, 0, .7, 4], VOID: Mt = [0x030304, 0, 1, 5], BAND: Mt = [0xffffff, 0, .75, 6], LIGHT: Mt = [0xffffff, 0, .4, 8];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** 장갑 낀 빈손(여왕도 씀). k: 1 왼손, -1 오른손 */
export function glove(F: Forge, k: number, m: Mt) {
  const s = k > 0 ? 'L' : 'R', fa = J['farm' + s], ha = J['hand' + s], d = ha.clone().sub(fa).normalize(), hw: W = [['hand' + s, 1]];
  F.tube([fa.clone().lerp(ha, .5), ha.clone()], u => .034 - .008 * u, m, [['farm' + s, 1]], 3, 8); F.ball([ha.x + d.x * .045, ha.y + d.y * .045, ha.z + d.z * .045 + .004], [.036, .052, .021], m, hw, { seg: 10 });
  for (let i = 0; i < 4; i++) { const a = ha.clone().add(V((i - 1.5) * .0165, 0, .004)).addScaledVector(d, .08), L = [.85, 1, .95, .78][k > 0 ? i : 3 - i]; F.tube([a, a.clone().add(V((i - 1.5) * .003, 0, .01)).addScaledVector(d, .042 * L), a.clone().add(V((i - 1.5) * .003, 0, .034)).addScaledVector(d, .076 * L)], u => .0098 * (1 - .45 * u * u), m, hw, 4, 5); }
  F.tube([ha.clone().add(V(-k * .02, 0, .012)).addScaledVector(d, .02), ha.clone().add(V(-k * .043, 0, .034)).addScaledVector(d, .055), ha.clone().add(V(-k * .042, 0, .052)).addScaledVector(d, .085)], u => .0115 * (1 - .4 * u * u), m, hw, 4, 5);
}
function body() {
  const F = new Forge(), H: W = [['head', 1]], HC: W = p => { const t = sm(1.70, 1.84, p.y); return [['head', t], ['chest', 1 - t]]; };
  // 가면: 콧날과 눈썹뼈가 선 매끈한 얼굴, 가는 눈틈의 빛
  F.ball([0, 1.895, .012], [.088, .128, .104], MASK, H, { seg: 22, f: d => 1 + .13 * bell(d.x, 0, .13) * bell(d.y, -.08, .24) * sm(.5, 1, d.z) + .04 * bell(d.y, .24, .1) * sm(.4, 1, d.z) - .05 * bell(Math.abs(d.x), .42, .2) * bell(d.y, .04, .13) * sm(.4, .9, d.z) - .07 * sm(-.35, -1, d.y) });
  for (const k of [1, -1]) F.ball([k * .036, 1.905, .1], [.021, .0052, .011], LIGHT, H, { seg: 8, rot: [0, k * .35, k * .12] });
  F.ball([0, 1.828, .1], [.02, .003, .008], VOID, H, { seg: 6 });
  // 두건(목과 뒤통수를 감쌈)
  F.grid((u, v) => { const op = .95 - .1 * v, a = op + (Math.PI * 2 - op * 2) * u, y = 1.66 + v * .38, r = .195 - .078 * sm(0, .4, v) + .012 * bell(v, .7, .25); return V(Math.sin(a) * r, y, Math.cos(a) * r * 1.08 + .004); }, 24, 8, false, ROBE, HC, { q: () => [0, 1], shade: (u, v) => .5 + .4 * sm(0, .12, Math.min(u, 1 - u)) + .1 * v });
  // 높은 관: 앞뒤가 뾰족하고 옆이 패임
  F.grid((u, v) => { const a = (u - .5) * Math.PI * 2, h = .33 * (1 - .62 * Math.abs(Math.sin(a)) ** 1.6); return V(Math.sin(a) * (.124 + .022 * v) * (1 - .25 * v * v), 1.985 + v * h, Math.cos(a) * .135 * (1 - .72 * v ** 1.6) + .004); }, 36, 10, false, BAND, H, { q: (u, v) => { const a = (u - .5) * Math.PI * 2; return [Math.sin(a) * 1.2, .045 + v * .33 * (1 - .62 * Math.abs(Math.sin(a)) ** 1.6)]; } });
  F.turn(V(0, 1.965, .004), V(0, 2.1, .004), [[0, .127], [.004, .134], [.036, .136], [.04, .127]], GOLD, H, { k: 1.09, seg: 28 }); F.ball([0, 1.985, .153], [.014, .019, .009], LIGHT, H, { seg: 8 });
  // 해살 고리: 뒤통수 뒤에 뜬 금테와 살 16개
  const hc = V(0, 2.03, -.17); F.tube(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return hc.clone().add(V(Math.sin(a) * .235, Math.cos(a) * .235, 0)); }), () => .0095, GOLD, H, 40, 5, true); F.tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return hc.clone().add(V(Math.sin(a) * .19, Math.cos(a) * .19, 0)); }), () => .0045, GOLD, H, 32, 4, true);
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * Math.PI * 2, L = i % 2 ? .075 : .125, d = V(Math.sin(a), Math.cos(a), 0); if (Math.cos(a) < -.75) continue; F.tube([.19, .245, .245 + L].map(r => hc.clone().addScaledVector(d, r)), u => .0125 * (1 - u * .94), GOLD, H, 3, 4, false, .45); }
  // 로브: 허리를 묶고 바닥까지. 걸으면 허벅지를 조금만 따라감(다리는 없음: 벌린 다리가 로브를 뚫고 나왔음)
  const bw: W = p => { const c = sm(1.42, 1.62, p.y), h = 1 - sm(1.28, 1.46, p.y), t = h * .2 * sm(1.2, .45, p.y), l = sm(-.2, .2, p.x); return h > .999 ? [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]] : [['chest', c], ['hips', h], ['spine', Math.max(0, 1 - c - h)]]; };
  const R = (v: number) => { const d = sm(.28, 1, v); return .1 + .125 * sm(0, .09, v) - .062 * bell(v, .28, .12) + .165 * d * d + .05 * d; }, LEN = 1.715;
  const robe = (s: number, ph: number) => (a: number, v: number) => { const d = sm(.28, 1, v), r = R(v) * s, fo = 1 + (.015 + .07 * d) * Math.sin(a * 10 + ph) * (1 - .8 * bell(a, 0, .45)) + .03 * d * Math.sin(a * 4 + ph * 2); return V(Math.sin(a) * r * fo * 1.06, 1.75 - v * LEN, Math.cos(a) * r * fo * .84 - v * v * .05); }, rb = robe(1, 0);
  F.grid((u, v) => rb((u - .5) * Math.PI * 2, v), 48, 20, false, ROBE, bw, { q: (u, v) => [u, (1 - v) * LEN], sway: (_u, v) => .3 * sm(.4, 1, v), shade: (u, v) => 1 - .4 * bell(v, .28, .05) - .3 * sm(.3, 1, v) * (.5 - .5 * Math.sin((u - .5) * Math.PI * 20)) });
  // 어깨띠 두 줄 + 가운데 앞자락
  const strip = (c: number, w: number, v0: number, v1: number, up: number) => F.grid((u, v) => { const t = v0 + (v1 - v0) * v, a = (c + (u - .5) * w) / R(t), p = rb(a, t); return p.add(V(Math.sin(a) * up, 0, Math.cos(a) * up)); }, 6, 18, false, BAND, bw, { q: (u, v) => [u * 2 - 1, (1 - v) * (v1 - v0) * LEN], sway: (_u, v) => .3 * sm(.4, 1, v0 + (v1 - v0) * v), out: V(0, 0, 1) });
  strip(0, .15, .3, .93, .016); for (const k of [1, -1]) strip(k * .1, .072, .05, .78, .028);
  // 어깨 덧옷
  F.grid((u, v) => { const a = (u - .5) * Math.PI * 2, r = .125 + .225 * v ** .75; return V(Math.sin(a) * r * 1.1, 1.79 - .07 * v - .2 * v ** 2.2, Math.cos(a) * r * (.62 + .1 * v) - .008); }, 40, 8, false, ROBE, p => { const t = .62 * sm(.14, .36, Math.abs(p.x)); return [['chest', 1 - t], ['uarm' + (p.x > 0 ? 'L' : 'R'), t]]; }, { q: (u, v) => [u, (1 - v) * .36], shade: (_u, v) => .75 + .25 * v });
  F.turn(V(0, 1.745, 0), V(0, 1.85, 0), [[0, .135], [.01, .15], [.04, .137], [.045, .12]], GOLD, [['chest', 1]], { k: .95, seg: 26 }); F.ball([0, 1.71, .165], [.034, .034, .014], GOLD, [['chest', 1]], { seg: 12 }); F.ball([0, 1.71, .177], [.018, .018, .009], LIGHT, [['chest', 1]], { seg: 8 });
  // 허리띠, 책
  F.turn(V(0, 1.24, -.004), V(0, 1.4, -.004), [[0, .172], [.004, .184], [.045, .182], [.05, .168]], LEATHER, [['hips', .6], ['spine', .4]], { k: .84, seg: 28 }); F.ball([0, 1.264, .163], [.032, .03, .012], GOLD, [['hips', .6], ['spine', .4]], { seg: 10 });
  const box = (d: THREE.Vector3) => 1 / (d.x ** 8 + d.y ** 8 + d.z ** 8) ** .125; F.ball([.235, 1.1, .04], [.026, .092, .068], LEATHER, [['hips', 1]], { seg: 16, f: box, rot: [0, 0, .12] }); F.ball([.237, 1.1, .045], [.02, .083, .072], MASK, [['hips', 1]], { seg: 12, f: box, rot: [0, 0, .12] }); F.ball([.262, 1.1, .04], [.006, .03, .03], GOLD, [['hips', 1]], { seg: 10, rot: [0, 0, .12] });
  F.tube([V(.19, 1.265, .045), V(.222, 1.23, .045), V(.226, 1.19, .045)], () => .007, LEATHER, [['hips', 1]], 3, 4);
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], d = ha.clone().sub(fa).normalize();
    const path = new THREE.CatmullRomCurve3([ua.clone().add(V(-k * .05, .02, 0)), ua.clone().lerp(fa, .5), fa.clone(), fa.clone().lerp(ha, .55), ha.clone().addScaledVector(d, -.01)]), sw: W = p => { const e = sm(1.56, 1.39, p.y); return [['uarm' + s, 1 - e], ['farm' + s, e]]; };
    const sl = (q: number) => (u: number, v: number) => { const a = (u - .5) * Math.PI * 2, c = path.getPointAt(v), fl = sm(.45, 1, v), r = (.098 - .026 * sm(0, .35, v) + .055 * fl) * q * Math.sqrt(sm(-.004, .2, v)) * (1 + .05 * Math.sin(a * 6) * (.2 + fl)), b = Math.max(0, Math.cos(a)); return V(c.x + Math.sin(a) * r, c.y - .05 * fl * b, c.z - Math.cos(a) * r - .11 * fl * fl * b); };
    F.grid(sl(1), 22, 12, false, ROBE, sw, { q: (u, v) => [u, (1 - v) * .62], sway: (_u, v) => .1 * sm(.6, 1, v) }); F.grid((u, v) => sl(.9)(u, .5 + v * .47), 14, 5, false, VOID, sw);
    glove(F, k, LEATHER);
  }
  // 오른손 앞에 뜬 빛 구슬과 금테
  const ha = J.handR, o = ha.clone().addScaledVector(ha.clone().sub(J.farmR).normalize(), .27).add(V(0, 0, .03)), HW: W = [['handR', 1]]; F.ball([o.x, o.y, o.z], [.05, .05, .05], LIGHT, HW, { seg: 14 });
  for (const t of [.5, -.75]) F.tube(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return o.clone().add(V(Math.sin(a) * .088, Math.cos(a) * .088 * Math.sin(t), Math.cos(a) * .088 * Math.cos(t))); }), () => .005, GOLD, HW, 22, 4, true);
  return F.done();
}
let G: THREE.BufferGeometry | null = null;
export const priestGeo = () => G ??= body();
export const priestBase = () => rigOf(priestGeo(), 'priest');

/** 종마다 로브·어깨띠·빛 색 */
export interface PriestSkin { robe: number; band: number; glow: number }
const SKIN: Record<string, PriestSkin> = {
  priest: { robe: 0x24566e, band: 0x8fb8c0, glow: 0x60d0ff }, pyre: { robe: 0x5a1a12, band: 0x1c1210, glow: 0xff6a20 }, witch: { robe: 0x7a98ac, band: 0x24405c, glow: 0xa0e8ff }, herald: { robe: 0x5c5852, band: 0x26221f, glow: 0xffb070 }, oracle: { robe: 0x3a2258, band: 0x140c20, glow: 0xc070ff },
  astro: { robe: 0x18244c, band: 0x9aa8c8, glow: 0xc0d8ff }, seer: { robe: 0x74382a, band: 0xc0a080, glow: 0xff9060 }, keeper: { robe: 0x3c4452, band: 0x788498, glow: 0x9ab8ff }, pyrem: { robe: 0x8a4a18, band: 0x3c1008, glow: 0xffa030 }, choir: { robe: 0xb8ac90, band: 0x6a1c20, glow: 0xffe8b0 },
  sunpr: { robe: 0xb89038, band: 0xd8ccb0, glow: 0xffe060 }, halopr: { robe: 0xb0a878, band: 0x385078, glow: 0xfff0a0 }, weaver: { robe: 0x8c98b8, band: 0x4c3870, glow: 0xd0d8ff }, farsr: { robe: 0x5c7c68, band: 0xb8b090, glow: 0xa0ffc8 }, ashsg: { robe: 0x746a5a, band: 0x8a3818, glow: 0xffc080 },
  seedp: { robe: 0x4c5c26, band: 0x94702c, glow: 0xc0ff70 }, leafpr: { robe: 0x2c6430, band: 0xa8b870, glow: 0x90ff80 }, windpr: { robe: 0x98b4bc, band: 0x2c6468, glow: 0xb0fff0 }, gustpr: { robe: 0x4c6480, band: 0xa8b4c4, glow: 0x90c8ff }, thunpr: { robe: 0x38305c, band: 0xb89838, glow: 0xfff070 }, skypr: { robe: 0x4c88b4, band: 0xd0d4d0, glow: 0xd0f0ff },
};
export function priestOf(key: string, d: { col: string; tint?: number }): PriestSkin {
  if (SKIN[key]) return SKIN[key]; const h = { h: 0, s: 0, l: 0 }; new THREE.Color(d.tint ?? d.col).getHSL(h);
  return { robe: new THREE.Color().setHSL(h.h, h.s * .5, .3).getHex(), band: new THREE.Color().setHSL(h.h, h.s * .4, .1).getHex(), glow: new THREE.Color().setHSL(h.h, Math.min(1, h.s * 1.3), .7).getHex() };
}
export type PriestU = { uCl: { value: THREE.Color }; uBa: { value: THREE.Color }; uGl: { value: THREE.Color }; uPt: { value: number } };
/** 재질: 로브(올·때·금단), 어깨띠와 관(금실 마름모 무늬), 가면(금 간 자국), 금속, 빛 */
export function priestSkin(m: THREE.MeshStandardMaterial): PriestU {
  const u: PriestU = { uCl: { value: new THREE.Color() }, uBa: { value: new THREE.Color() }, uGl: { value: new THREE.Color() }, uPt: { value: 0 } };
  chain(m, 'priest', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 1.5 + position.y * 4. + position.x * 5.) * .05, 0., sin(uPt * 1.8 + position.y * 5. + position.x * 6.) * .06);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uCl, uBa, uGl; uniform float uPt; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5), gd = 0.; vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.;
    float a = n3(p * 6.), g = n3(p * 23.);
    if (k > 1.5 && k < 2.5) { c *= uCl * (.7 + a * .45 + (g - .5) * .28); float dt = smoothstep(.55, .0, vQ.y) * smoothstep(.0, .3, p.y + .3) * step(p.y, .7); c = mix(c, c * vec3(.5, .45, .4), dt * (.3 + g * .7));
      gd = smoothstep(.034 + px, .034 - px, vQ.y) + (1. - smoothstep(.004, .004 + px * 1.5, abs(vQ.y - .054))); gH = (g - .5) * .002 * fm; if (!gl_FrontFacing) c *= .3; }
    else if (k > 5.5 && k < 6.5) { c *= uBa * (.75 + a * .4 + (g - .5) * .25); float x = abs(vQ.x), y = abs(fract(vQ.y / .085) - .5) * .085, di = x * .034 + y; gd = smoothstep(.8 - px * 14., .8 + px * 14., x) * step(x, 1.01) + smoothstep(.016 + px, .016 - px, di) * smoothstep(.006 - px, .006 + px, di) + smoothstep(.02 + px, .02 - px, vQ.y); gH = (g - .5) * .004 * fm; }
    else if (k > 2.5 && k < 3.5) { float cr = (1. - smoothstep(.0, .012 + px * 5., abs(n3(p * 13. + 7.) - .5))) * smoothstep(.55, .68, n3(p * 5. + 20.)) * fm; c *= (.75 + a * .35) * (1. - cr * .6); c = mix(c, c * vec3(.55, .48, .4), smoothstep(.55, .8, g) * .5); gH = -cr * .002; }
    else if (k > 3.5 && k < 4.5) { c *= .6 + a * .5 + g * .4; gH = (g - .5) * .003 * fm; }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.1 + .2 * sin(uPt * 2.4)); }
    if (k < .5) { c *= .65 + a * .4 + g * .35; kRo += (1. - g) * .2; }
    gd = clamp(gd, 0., 1.); c = mix(c, vec3(.5, .29, .075) * (.6 + g * .8), gd); kMe = mix(kMe, .65, gd); kRo = mix(kRo, .42, gd); gH += gd * .0015 * fm;
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(1., kRo);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + uGl * step(1.5, vM.z) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * .16;');
  });
  return u;
}
