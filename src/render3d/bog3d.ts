// 늪과 무덤의 짐승(3D v74, 코드로 만든 몬스터 8호): 구울, 거머리 3종(거머리인·도마뱀인·수정 거머리).
// 등 굽은 같은 뼈대에 머리·등·꼬리를 갈아 끼움(살 재질 hideSkin).
import * as THREE from 'three';
import { flesh } from './flesh3d.ts';
import { FURGLSL } from './fur3d.ts';
import { ghoulBody } from './ghoul3d.ts';
import { leechBody } from './leech3d.ts';
import { chain, NOISE, VOR, CARVE } from './see3d.ts';
import { rigOf, type KBONES } from './knight3d.ts';

/** 종류: 1 살갗(aQ.x = 배 쪽 0~1, aQ.y = 상처 0~1), 2 천(aQ = 가로, 단에서 높이), 3 뼈·발톱(정점 색), 5 어둠, 6 입속, 8 빛, 9 지느러미·수정(aQ.y = 끝 1) */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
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
export interface HideSkin { skin: number; belly: number; fin: number; rag: number; glow: number; scale: number; geo: number; /** 여우 무늬: 검은 발목·귀끝, 흰 꼬리끝(198) */ sock?: number }
const K = (skin: number, belly: number, fin: number, rag: number, glow: number, scale: number, geo: number): HideSkin => ({ skin, belly, fin, rag, glow, scale, geo });
const SKIN: Record<string, HideSkin> = { ghoul: K(0x9ca294, 0xb8a898, 0x5c6458, 0x6c5444, 0xf0e070, 0, 0), leech: K(0x4c7464, 0xb4b88c, 0x5c9c88, 0x5c5c3c, 0xd8ff80, 0, 1), scale: K(0x8c4424, 0xc8a070, 0xd87030, 0x64483c, 0xffc040, 1, 2), rat: K(0x8c6c4c, 0xc4b094, 0x5c4a38, 0x40362c, 0xff5030, 0, 0), crystal: K(0x587c94, 0xa8c8d4, 0xa0e8ff, 0x4c6080, 0xc0f8ff, 0, 3) };
export function hideOf(key: string, d: { sh?: string; col: string; tint?: number }): HideSkin {
  if (SKIN[key]) return SKIN[key]; const h = { h: 0, s: 0, l: 0 }; new THREE.Color(d.tint ?? d.col).getHSL(h); const c = (s: number, l: number) => new THREE.Color().setHSL(h.h, h.s * s, l).getHex();
  return K(c(.4, .32), c(.3, .55), c(.7, .5), 0x40362c, c(1, .75), 0, key === 'ghoul' || d.sh === 'ghoul' ? 0 : 1);
}
type C = { value: THREE.Color }; export type HideU = { uSk: C; uBe: C; uFi: C; uRa: C; uGl: C; uSc: { value: number }; uDr: { value: number }; uSo: { value: number }; uPt: { value: number } };
export function hideSkin(m: THREE.MeshStandardMaterial): HideU {
  const c = () => ({ value: new THREE.Color() }), u: HideU = { uSk: c(), uBe: c(), uFi: c(), uRa: c(), uGl: c(), uSc: { value: 0 }, uDr: { value: 0 }, uSo: { value: 0 }, uPt: { value: 0 } }; m.side = THREE.DoubleSide;
  chain(m, 'hide', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; attribute vec4 aW; varying vec4 vRo; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position; vRo = vec4(position - aW.xyz, aW.w);\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 2.1 + position.z * 4. + position.y * 3.) * .08, sin(uPt * 1.5 + position.z * 3.) * .02, 0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; varying vec4 vRo; uniform vec3 uSk, uBe, uFi, uRa, uGl; uniform float uSc, uDr, uSo, uPt; vec3 kE = vec3(0.); float gH, kMe, kRo; vec2 gD; float scl(vec2 q) { float r = floor(q.y), e = 9.; for (int i = 0; i < 2; i++) { float w = r + float(i), o = mod(w, 2.) * .5; e = min(e, length((q - vec2(floor(q.x - o + .5) + o, w + .1)) * vec2(1., 1.15))); } return e; }' + NOISE + VOR)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 7.), g = k > 6.5 ? .5 : n3(p * 24.);
    if (k < 1.5) { vec3 b = mix(uSk, uBe, vQ.x * .85); c *= b * (.5 + a * .75 + (g - .5) * .35); c = mix(c, c * vec3(.42, .36, .34), smoothstep(.5, .72, n3(p * 10. + 9.)) * (.75 - .35 * vQ.x));
      if (uSc > .5) { float hd = smoothstep(1.7, 1.76, p.y) * smoothstep(.08, .14, p.z), e = mix(scl(vec2(atan(p.x, p.z + .03) * 9. + p.x * 14., p.y * 34. + p.z * 20.) * 1.15), scl(vec2(atan(p.x, p.y - 1.77) * 6.5, p.z * 62.)), hd); float l = smoothstep(.3, .62, e) * (1. - smoothstep(.006, .02, px)); c *= 1.14 - .68 * l; gH = -e * e * .009 * fm; kRo += .1 * l - .04; }   // 어긋나게 놓인 비늘
      else { float w = (1. - smoothstep(.0, .05 + px * 3., abs(n3(p * 8. + 31.) - .5))) * smoothstep(.45, .62, n3(p * 3.1 + 5.)); c = mix(c, c * vec3(.55, .5, .62), w * .6); gH = (g - .5) * .006 * fm + w * .001 * fm; kRo += uDr * (.28 + .2 * (g - .5)) - (1. - uDr) * g * .12; gH += uDr * (n3(p * 70.) - .5) * .003 * fm;
        float fd = min(uDr, .55) * (1. - smoothstep(.0025, .009, px)) * step(vQ.y, .3); if (fd > .01) { vec2 s1 = vor(p * vec3(150., 105., 150.) + (a - .5) * 4.), s2 = vor(p * vec3(62., 30., 62.) + (g - .5) * 2.6); float pb = smoothstep(.0, .4, s1.y - s1.x), cr = (1. - smoothstep(.0, .14, s2.y - s2.x)) * (.25 + .75 * smoothstep(.4, .65, n3(p * 9. + 23.))), rg = .3 + .7 * smoothstep(.35, .65, n3(p * 6. + 50.)); gH += ((pb - .6) * .0009 * rg - cr * .0008) * fd; c *= 1. - (.2 * (1. - pb) * rg + .12 * cr) * fd; } }   // 마른 살갗: 알갱이와 굵은 살금(3D v111)
      if (uSc < .5 && uFi.g > uFi.r + .05) { float sp = n3(p * 38. + 60.) * .65 + n3(p * 15. + 20.) * .35, q2 = n3(p * 9. + 70.), dk = 1. - .85 * vQ.x; c = mix(c, c * vec3(.4, .42, .42), smoothstep(.54, .7, sp) * .85 * dk); c = mix(c, c * vec3(1.35, 1.4, 1.15), smoothstep(.42, .28, sp) * .6 * dk); c = mix(c, c * vec3(.75, .5, .45), smoothstep(.6, .72, n3(p * 52. + 11.)) * .5 * vQ.x); kRo = mix(kRo, .24, smoothstep(.4, .7, q2) * .7); }   // 거머리 반점과 젖은 자리
      float mt = n3(p * 15. + 40.); c = mix(c, c * vec3(1.12, .8, .78), smoothstep(.55, .8, mt) * .5); gH += ((n3(p * 130.) - .5) * .0009) * (1. - smoothstep(.001, .004, px));   // 얼룩, 잔주름, 살결
      if (vQ.y > .01) { float wn = clamp(vQ.y + (g - .5) * .4 * step(vQ.y, .95), 0., 1.); c = mix(c, vC * vec3(.17, .022, .02) * (.5 + g * .9), smoothstep(.2, .7, wn)); kRo = mix(kRo, .22, smoothstep(.2, .7, wn)); } }
    else if (k < 2.5) { float t = n3(vec3(vQ.x * 9., 0., 3.)) * .6 + n3(vec3(vQ.x * 28., vQ.y * 9., 9.)) * .4; if (vQ.y < .2 * t * t * 2. || (vQ.y < .3 && n3(vec3(vQ * vec2(7., 24.), 5.)) > .8)) discard; c *= uRa * (.55 + a * .6 + (g - .5) * .4) * (.5 + .5 * smoothstep(0., .3, vQ.y)); if (!gl_FrontFacing) c *= .5; gH = (g - .5) * .003 * fm; float wv = 1. - smoothstep(.0005, .0016, px); if (wv > .01) { float th = sin(p.y * 2300. + g * 4.) * sin((p.x + p.z) * 2000. + a * 5.); gH += th * .00035 * wv; c *= 1. + .13 * th * wv; } }
    else if (k < 3.5) { c *= .6 + a * .5 + (g - .5) * .5; gH = (g - .5) * .002 * fm; }
    else if (k > 6.5 && k < 7.5) { vec3 q = vQ.y > .3 ? p.xzy : p; float h = n3(vec3(q.xy * 50., q.z * 9.)) * .6 + .2; if (px < .012) h += (n3(vec3(q.xy * 115., q.z * 16.)) - .5) * .4 * fm; vec3 b = mix(uSk, uBe, vQ.x); c *= b * (.35 + h * 1.05) * (.8 + a * .4); c *= 1. - .3 * smoothstep(.5, .75, a) * (1. - vQ.x); gH = (h - .5) * .008 * fm; float mo = smoothstep(1.3, 1.8, vQ.y); c = mix(c, vC * vec3(.26, .05, .05) * (.7 + .5 * g), mo); kRo = mix(kRo, .3, mo); }   // 털(다리는 vQ.y 1: 결이 아래로, 2: 입 안)` + FURGLSL + `
    else if (k > 5.5 && k < 6.5) { c *= .4 + a * .6 + g * .4; gH = (g - .5) * .004 * fm; }
    else if (k > 8.5) { float f = .5 + .5 * sin(vQ.x * 6.283); c *= uFi * (.45 + a * .5 + .2 * f); kE = uFi * uFi * (.06 + .16 * smoothstep(.2, 1., vQ.y) + .5 * step(.5, uFi.b - uFi.r)); gH = (f - .5) * .002 * fm; if (uFi.b - uFi.r > .5 && vM.w < .002) { float t = vQ.y, v = smoothstep(.62, .7, n3(p * vec3(60., 22., 60.))) * fm; c = vC * uFi * (.1 + .5 * t * t + .22 * v); kE = uFi * uFi * uFi * (.02 + .2 * t * t * t + .1 * v); kRo = .09; gH = 0.; } }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.2 + .2 * sin(uPt * 2.)); }
    if (uSo > 0. && (k > 6.5 && k < 7.5 || k > 9.5)) { vec3 r = k > 9.5 ? vRo.xyz : p; float n = (a - .5) * .1, sk = max(smoothstep(.5, .34, r.y + n) * step(-.7, r.z), smoothstep(1.13, 1.18, r.y + n * .4) * step(r.z, .82)), tp = smoothstep(-.9, -.99, r.z + n); c = mix(c, c * vec3(.13, .1, .1), sk * uSo); c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(3., 2.75, 2.4), tp * uSo); }   // 198 여우 무늬
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', '  gD = vec2(dFdx(gH), dFdy(gH));\n' + CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + (uGl * .06 + vec3(.05, .06, .07)) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);');
  });
  return u;
}

