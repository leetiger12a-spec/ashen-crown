// 늪과 무덤의 짐승(3D v74, 코드로 만든 몬스터 8호): 구울, 거머리 3종(거머리인·도마뱀인·수정 거머리), 익사한 기사.
// 구울·거머리는 등 굽은 같은 뼈대에 머리·등·꼬리를 갈아 끼움(살 재질 hideSkin). 익사한 기사는 흑기사의 판금 몸과 재질(dkSkin)에 녹과 물풀.
import * as THREE from 'three';
import { flesh } from './flesh3d.ts';
import { FURGLSL } from './fur3d.ts';
import { ghoulBody } from './ghoul3d.ts';
import { leechBody } from './leech3d.ts';
import { chain, NOISE, CARVE } from './see3d.ts';
import { Forge, plateBody, rigOf, shieldGeo, sm, bell, GRIP, PALM, J as KJ, type KBONES, type Mt, type W } from './knight3d.ts';

/** 종류: 1 살갗(aQ.x = 배 쪽 0~1, aQ.y = 상처 0~1), 2 천(aQ = 가로, 단에서 높이), 3 뼈·발톱(정점 색), 5 어둠, 6 입속, 8 빛, 9 지느러미·수정(aQ.y = 끝 1) */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), H: W = [['head', 1]];
export const BBONES: typeof KBONES = [
  ['hips', 'rig', 0, 1.06, -.03], ['spine', 'hips', 0, 1.2, -.03], ['chest', 'spine', 0, 1.42, .01], ['head', 'chest', 0, 1.68, .1],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .235, 1.59, .03], ['farm' + s, 'uarm' + s, k * .325, 1.25, .0], ['hand' + s, 'farm' + s, k * .375, .87, .06],
    ['thigh' + s, 'hips', k * .115, 1.04, -.01], ['shin' + s, 'thigh' + s, k * .19, .58, .1], ['foot' + s, 'shin' + s, k * .225, .14, .02]] as typeof KBONES; }),
];
const J = Object.fromEntries(BBONES.map(b => [b[0], V(b[2], b[3], b[4])]));
/** 0 구울, 1 거머리인, 2 도마뱀인, 3 수정 거머리: 직접 깎기(굽는 도구용)와 구워 둔 몸 */
export const carveBog = (n: number, lite: boolean) => (n ? leechBody(n - 1, lite, J) : ghoulBody(lite, J)).done();
export const bogGeoOf = (n: number, lite = false) => flesh((['ghoul', 'leech', 'scale', 'crystal'] as const)[n], lite);
export const ghoulBase = () => rigOf(bogGeoOf(0, true), 'ghoul', BBONES), leechBase = () => rigOf(bogGeoOf(1, true), 'leech', BBONES);

/** 살갗·배·지느러미(수정)·천·빛 색, 비늘 0/1, 모양 번호 */
export interface HideSkin { skin: number; belly: number; fin: number; rag: number; glow: number; scale: number; geo: number }
const K = (skin: number, belly: number, fin: number, rag: number, glow: number, scale: number, geo: number): HideSkin => ({ skin, belly, fin, rag, glow, scale, geo });
const SKIN: Record<string, HideSkin> = { ghoul: K(0x9ca294, 0xb8a898, 0x5c6458, 0x6c5444, 0xf0e070, 0, 0), leech: K(0x4c7464, 0xb4b88c, 0x5c9c88, 0x5c5c3c, 0xd8ff80, 0, 1), scale: K(0x8c4424, 0xc8a070, 0xd87030, 0x64483c, 0xffc040, 1, 2), rat: K(0x8c6c4c, 0xc4b094, 0x5c4a38, 0x40362c, 0xff5030, 0, 0), crystal: K(0x587c94, 0xa8c8d4, 0xa0e8ff, 0x4c6080, 0xc0f8ff, 0, 3) };
export function hideOf(key: string, d: { sh?: string; col: string; tint?: number }): HideSkin {
  if (SKIN[key]) return SKIN[key]; const h = { h: 0, s: 0, l: 0 }; new THREE.Color(d.tint ?? d.col).getHSL(h); const c = (s: number, l: number) => new THREE.Color().setHSL(h.h, h.s * s, l).getHex();
  return K(c(.4, .32), c(.3, .55), c(.7, .5), 0x40362c, c(1, .75), 0, key === 'ghoul' || d.sh === 'ghoul' ? 0 : 1);
}
type C = { value: THREE.Color }; export type HideU = { uSk: C; uBe: C; uFi: C; uRa: C; uGl: C; uSc: { value: number }; uDr: { value: number }; uPt: { value: number } };
export function hideSkin(m: THREE.MeshStandardMaterial): HideU {
  const c = () => ({ value: new THREE.Color() }), u: HideU = { uSk: c(), uBe: c(), uFi: c(), uRa: c(), uGl: c(), uSc: { value: 0 }, uDr: { value: 0 }, uPt: { value: 0 } }; m.side = THREE.DoubleSide;
  chain(m, 'hide', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; attribute vec4 aW; varying vec4 vRo; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position; vRo = vec4(position - aW.xyz, aW.w);\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 2.1 + position.z * 4. + position.y * 3.) * .08, sin(uPt * 1.5 + position.z * 3.) * .02, 0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; varying vec4 vRo; uniform vec3 uSk, uBe, uFi, uRa, uGl; uniform float uSc, uDr, uPt; vec3 kE = vec3(0.); float gH, kMe, kRo; vec2 gD; float scl(vec2 q) { float r = floor(q.y), e = 9.; for (int i = 0; i < 2; i++) { float w = r + float(i), o = mod(w, 2.) * .5; e = min(e, length((q - vec2(floor(q.x - o + .5) + o, w + .1)) * vec2(1., 1.15))); } return e; }' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 7.), g = k > 6.5 ? .5 : n3(p * 24.);
    if (k < 1.5) { vec3 b = mix(uSk, uBe, vQ.x * .85); c *= b * (.5 + a * .75 + (g - .5) * .35); c = mix(c, c * vec3(.42, .36, .34), smoothstep(.5, .72, n3(p * 10. + 9.)) * (.75 - .35 * vQ.x));
      if (uSc > .5) { float hd = smoothstep(1.7, 1.76, p.y) * smoothstep(.08, .14, p.z), e = mix(scl(vec2(atan(p.x, p.z + .03) * 9. + p.x * 14., p.y * 34. + p.z * 20.) * 1.15), scl(vec2(atan(p.x, p.y - 1.77) * 6.5, p.z * 62.)), hd); float l = smoothstep(.3, .62, e) * (1. - smoothstep(.006, .02, px)); c *= 1.14 - .68 * l; gH = -e * e * .009 * fm; kRo += .1 * l - .04; }   // 어긋나게 놓인 비늘
      else { float w = (1. - smoothstep(.0, .05 + px * 3., abs(n3(p * 8. + 31.) - .5))) * smoothstep(.45, .62, n3(p * 3.1 + 5.)); c = mix(c, c * vec3(.55, .5, .62), w * .6); gH = (g - .5) * .006 * fm + w * .001 * fm; kRo += uDr * (.28 + .2 * (g - .5)) - (1. - uDr) * g * .12; gH += uDr * (n3(p * 70.) - .5) * .003 * fm; }
      float mt = n3(p * 15. + 40.); c = mix(c, c * vec3(1.12, .8, .78), smoothstep(.55, .8, mt) * .5); gH += ((n3(p * 130.) - .5) * .0009) * (1. - smoothstep(.001, .004, px));   // 얼룩, 잔주름, 살결
      if (vQ.y > .01) { float wn = clamp(vQ.y + (g - .5) * .4 * step(vQ.y, .95), 0., 1.); c = mix(c, vC * vec3(.17, .022, .02) * (.5 + g * .9), smoothstep(.2, .7, wn)); kRo = mix(kRo, .22, smoothstep(.2, .7, wn)); } }
    else if (k < 2.5) { float t = n3(vec3(vQ.x * 9., 0., 3.)) * .6 + n3(vec3(vQ.x * 28., vQ.y * 9., 9.)) * .4; if (vQ.y < .2 * t * t * 2. || (vQ.y < .3 && n3(vec3(vQ * vec2(7., 24.), 5.)) > .8)) discard; c *= uRa * (.55 + a * .6 + (g - .5) * .4) * (.5 + .5 * smoothstep(0., .3, vQ.y)); if (!gl_FrontFacing) c *= .5; gH = (g - .5) * .003 * fm; }
    else if (k < 3.5) { c *= .6 + a * .5 + (g - .5) * .5; gH = (g - .5) * .002 * fm; }
    else if (k > 6.5 && k < 7.5) { vec3 q = vQ.y > .3 ? p.xzy : p; float h = n3(vec3(q.xy * 50., q.z * 9.)) * .6 + .2; if (px < .012) h += (n3(vec3(q.xy * 115., q.z * 16.)) - .5) * .4 * fm; vec3 b = mix(uSk, uBe, vQ.x); c *= b * (.35 + h * 1.05) * (.8 + a * .4); c *= 1. - .3 * smoothstep(.5, .75, a) * (1. - vQ.x); gH = (h - .5) * .008 * fm; float mo = smoothstep(1.3, 1.8, vQ.y); c = mix(c, vC * vec3(.26, .05, .05) * (.7 + .5 * g), mo); kRo = mix(kRo, .3, mo); }   // 털(다리는 vQ.y 1: 결이 아래로, 2: 입 안)` + FURGLSL + `
    else if (k > 5.5 && k < 6.5) { c *= .4 + a * .6 + g * .4; gH = (g - .5) * .004 * fm; }
    else if (k > 8.5) { float f = .5 + .5 * sin(vQ.x * 6.283); c *= uFi * (.45 + a * .5 + .2 * f); kE = uFi * uFi * (.06 + .16 * smoothstep(.2, 1., vQ.y) + .5 * step(.5, uFi.b - uFi.r)); gH = (f - .5) * .002 * fm; if (uFi.b - uFi.r > .5 && vM.w < .002) { float t = vQ.y, v = smoothstep(.62, .7, n3(p * vec3(60., 22., 60.))) * fm; c = vC * uFi * (.1 + .5 * t * t + .22 * v); kE = uFi * uFi * uFi * (.02 + .2 * t * t * t + .1 * v); kRo = .09; gH = 0.; } }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.2 + .2 * sin(uPt * 2.)); }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', '  gD = vec2(dFdx(gH), dFdy(gH));\n' + CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + (uGl * .06 + vec3(.05, .06, .07)) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);');
  });
  return u;
}

// ── 익사한 근위 기사: 녹슨 판금, 물에 불은 해골 얼굴, 젖은 물풀, 따개비, 부러진 칼
const hc = .022, DST: Mt = [0xb4bac4, .5, .5, 0], DBONE: Mt = [0xa8a88c, 0, .6, 10], DVOID: Mt = [0x050506, 0, 1, 5], DLIT: Mt = [0xffffff, 0, .4, 8], WEED: Mt = [0xffffff, 0, .45, 2], SHELL: Mt = [0xb0a894, 0, .75, 10], DTRIM: Mt = [0xb88a3c, .6, .5, 1];
function dhead(F: Forge) {
  F.ball([0, 1.99, .02], [.092, .116, .108], DBONE, H, { seg: 26, f: d => 1 + .06 * bell(d.y, .06, .12) * sm(.4, .85, d.z) - .24 * bell(Math.abs(d.x), .42, .17) * bell(d.y, -.08, .15) * sm(.5, .85, d.z) - .16 * sm(-.3, -.85, d.y) });
  F.tube([V(.07, 1.95, .02), V(.062, 1.89, .06), V(0, 1.866, .105), V(-.062, 1.89, .06), V(-.07, 1.95, .02)], () => .017, DBONE, H, 22, 12); F.ball([0, 1.912, .085], [.045, .018, .03], DVOID, H, { seg: 12 });
  for (let i = 0; i < 8; i++) { const a = (i - 3.5) * .24; for (const y of [1.924, 1.892]) F.ball([Math.sin(a) * .058, y, .058 + Math.cos(a) * .056], [.006, .0105, .005], DBONE, H, { seg: 6 }); }
  for (const k of [1, -1]) { F.ball([k * .038, 1.98, .108], [.025, .021, .016], DVOID, H, { seg: 14 }); F.ball([k * .038, 1.978, .122], [.01, .009, .006], DLIT, H, { seg: 8 }); F.ball([k * .008, 1.945, .122], [.006, .011, .005], DVOID, H, { seg: 6 }); }
  // 챙 넓은 투구(한쪽 찌그러짐)와 턱끈
  const up = [V(0, 0, hc), V(0, 1, hc)] as const, dent = (th: number) => 1 - .1 * bell(th, 1.1, .35);
  F.turn(...up, [[2.03, .112], [2.034, .124], [2.08, .122], [2.12, .105], [2.15, .074], [2.168, .03], [2.17, .001]], DST, H, { k: 1.1, seg: 40, f: dent }); F.turn(...up, [[2.042, .118], [2.034, .15], [2.018, .178], [2.012, .18], [2.022, .15], [2.03, .112]], DST, H, { k: 1.12, seg: 44, f: th => dent(th) * (1 + .03 * Math.sin(th * 3)) });
  F.tube([V(0, 2.05, .165), V(0, 2.12, .13), V(0, 2.175, .02), V(0, 2.12, -.09), V(0, 2.05, -.12)], () => .011, DTRIM, H, 18, 7);
  // 물풀 머리칼: 투구 밑에서 늘어짐
  for (let i = 0; i < 15; i++) { const a = .75 + i / 14 * (Math.PI * 2 - 1.5), L = .24 + .14 * Math.abs(Math.sin(i * 2.7)), w = .012 + .009 * Math.abs(Math.sin(i * 1.7)), b = V(Math.sin(a) * .11, 2.03, hc + Math.cos(a) * .115), n = V(Math.sin(a), 0, Math.cos(a)), x = V(n.z, 0, -n.x); F.grid((u, v) => b.clone().addScaledVector(n, .03 * Math.sin(v * 2.4) + .01 * Math.sin(v * 8 + i)).addScaledVector(x, (u - .5) * 2 * w * (1 - v ** 4) + .012 * Math.sin(v * 6 + i)).add(V(0, -L * v, 0)), 3, 14, false, WEED, p => { const t = sm(1.8, 1.92, p.y); return [['head', t], ['chest', 1 - t]]; }, { q: () => [0, 1], sway: (_u, v) => .55 * v, out: n, shade: (_u, v) => .6 + .4 * v }); }
}
function dextra(F: Forge) {
  // 가슴에 걸친 물풀
  const strip = (P: THREE.Vector3[], w: number, n: THREE.Vector3, bw: W, i: number) => { const c = new THREE.CatmullRomCurve3(P); F.grid((u, v) => { const t = c.getTangentAt(v), x = t.clone().cross(n).normalize(); return c.getPointAt(v).addScaledVector(x, (u - .5) * 2 * w * (.7 + .3 * Math.sin(v * 14 + i)) * Math.min(1, (1 - v) * 6 + .1)); }, 4, 22, false, WEED, bw, { q: () => [0, 1], sway: (_u, v) => .35 * sm(.4, 1, v), out: n, shade: (_u, v) => .65 + .35 * Math.sin(v * 9) ** 2 }); };
  const C: W = [['chest', 1]], CH: W = p => { const t = sm(1.2, 1.45, p.y); return [['chest', t], ['hips', 1 - t]]; };
  for (const [x, L] of [[.12, .5], [.07, .34], [-.1, .42], [.17, .3]]) strip([V(x, 1.835, -.02), V(x * 1.02, 1.8, .13), V(x * .95, 1.68, .205), V(x * .8, 1.8 - L * .75, .2), V(x * .85, 1.8 - L, .2)], .017, V(0, .1, 1), CH, x * 90);
  // 따개비 무더기
  const barn = (c: [number, number, number], r: number, w: W, n: THREE.Vector3) => { const o = V(...c), q = new THREE.Vector3(...c).add(n); F.turn(o, q, [[-.01, r], [r * .5, r * .82], [r, r * .55], [r * 1.02, r * .4], [r * .6, r * .3]], SHELL, w, { seg: 14, f: th => 1 + .09 * Math.sin(th * 7) }); };
  const B: [number, number, number, number][] = [[.1, 1.6, .17, .02], [.135, 1.575, .15, .015], [.075, 1.572, .178, .013], [-.12, 1.72, .155, .018], [-.15, 1.695, .13, .013]]; for (const [x, y, z, r] of B) barn([x, y, z], r, C, V(x * 2, .1, 1).normalize());
  for (const [y, z, r] of [[1.84, .05, .022], [1.85, .0, .016], [1.825, .085, .014]]) barn([-.31, y, z], r, [['uarmR', .62], ['chest', .38]], V(-.4, 1, .2).normalize()); for (const [y, r] of [[.58, .02], [.53, .015], [.5, .012]]) barn([KJ.shinL.x + .035, y, .13], r, [['shinL', 1]], V(.4, 0, 1).normalize());
  // 오른손: 부러진 녹슨 장검
  const fd = KJ.handR.clone().sub(KJ.farmR).normalize(), o = KJ.handR.clone().addScaledVector(fd, PALM), W0: W = [['handR', 1]], d = GRIP.R, z = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), x = d.clone().cross(z), at = (a: number, b: number, c: number) => o.clone().addScaledVector(x, a).addScaledVector(d, b).addScaledVector(z, c);
  for (const f of [1, -1]) F.grid((u, v) => { const a = u * 2 - 1, L = .7 + .09 * Math.sin(u * 7) + .06 * a; return at(a * (.038 - .006 * v) * (1 - .12 * Math.max(0, Math.sin(v * 31 + a * 2))), .1 + v * L, f * .011 * (1 - Math.abs(a))); }, 10, 40, false, DST, W0, { out: z.clone().multiplyScalar(f) });
  F.tube([at(-.13, .1, 0), at(0, .085, 0), at(.13, .1, 0)], () => .013, DTRIM, W0, 12, 9); F.tube([at(0, .08, 0), at(0, -.03, 0), at(0, -.14, 0)], () => .0155, [0x2c2620, 0, .8, 3], W0, 5, 9); const pm = at(0, -.155, 0); F.ball([pm.x, pm.y, pm.z], [.025, .025, .025], DTRIM, W0, { seg: 12 });
  F.L.push(shieldGeo(.4).translate(KJ.farmL.x, KJ.farmL.y, KJ.farmL.z));
}
let GD: THREE.BufferGeometry | null = null;
export const drownGeo = () => GD ??= plateBody({ d: .4, head: dhead, extra: dextra }), drownBase = () => rigOf(drownGeo(), 'drown');
export const DROWN = { plate: 0x747a68, trim: 0x7c5c38, cloth: 0x3c5c34, glow: 0x58c8b4 };
