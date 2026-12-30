// 235 사람 같은 기사 변신의 재질: 손질한 강철(하늘·땅이 비침)·장식 쇠·천·가죽·털·사슬·새긴 금 무늬. 조각 종류는 human3d MK.
// 비치는 빛은 그림 파일 없이 하늘빛(HemisphereLight) 값에서 구하므로 낮밤·지역을 저절로 따라감. 몬스터·다른 변신의 재질은 건드리지 않음.
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import type { FmU } from './formkit3d.ts';

export function humanSkin(m: THREE.MeshStandardMaterial): FmU {
  const u: FmU = { uGl: { value: new THREE.Color() }, uPl: { value: new THREE.Color() }, uTr: { value: new THREE.Color() }, uPt: { value: 0 }, uSf: { value: 0 } };
  chain(m, 'human1', s => {
    s.uniforms.uPt = u.uPt;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 1.7 + position.y * 4. + position.x * 5.) * .02, 0., sin(uPt * 2.1 + position.y * 5. + position.x * 7.) * .03);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE + `
float etch(vec2 q) { float a = abs(q.y); if (a > 1.05) return 0.; float w = max(fwidth(q.x), fwidth(q.y)), y0 = .42 * sin(q.x * 3.14159), d = abs(q.y - y0), c = cos(floor(q.x + .5) * 3.14159), l = length(vec2(fract(q.x + .5) - .5, (q.y + sign(c) * .28) / 1.6)); return max(max(1. - smoothstep(.045, .085 + w, d), 1. - smoothstep(.04, .08 + w, abs(l - .13))), smoothstep(.8 - w, .8, a) * (1. - smoothstep(.88, .88 + w, a))); }`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
vec3 skyIn(vec3 r, float ro) {
  #if NUM_HEMI_LIGHTS > 0
  vec3 sk = hemisphereLights[0].skyColor;
  #else
  vec3 sk = vec3(.5);
  #endif
  float e = .05 + .3 * ro, y = r.y, up = smoothstep(-.02 - e, .5 + e, y), gd = 1. - smoothstep(-.12 - e, .06 + e, y), h1 = (y - .34) / (.12 + .35 * ro), h2 = (y + .02) / (.1 + .2 * ro); vec3 b = sk * .45 + dot(sk, vec3(.333)) * .55;
  return b * max(vec3(0.), (.36 + .45 * up) * (1. - gd) + vec3(.2, .2, .13) * gd - .2 * exp(-h2 * h2) * (1. - ro) + exp(-h1 * h1) * (1. - ro * .6) * vec3(.84, .776, .688)); }`)   // 빛 선언(lights_pars_begin) 뒤라야 하늘빛을 읽음
      .replace('#include <map_fragment>', `
  { vec3 p = vLo, c = vC; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), fn = 1. - smoothstep(.0015, .006, px), k = floor(vM.z + .5), a = n3(p * 9.); kMe = vM.x; kRo = vM.y; gH = 0.;
    if (k < 1.5 || (k > 7.5 && k < 8.5)) { float g = fn > .02 ? n3(p * vec3(240., 40., 240.)) : .5, l = abs(n3(vec3(p.x + p.y * .7, p.y - p.x * .5 + p.z * .6, p.z) * vec3(1.6, 62., 1.6) + 40.) - .5), sc = (1. - smoothstep(.02, .06 + px * 30., l)) * smoothstep(.6, .7, n3(p * 11. + 60.)) * fm; c *= .86 + a * .28 + (g - .5) * .12 * fn; c *= 1. - sc * .4; kRo = clamp(kRo + (a - .5) * .18 + (g - .5) * .1 * fn + sc * .2, .12, 1.); gH = (n3(p * 22.) - .5) * .0014 * fm - sc * .0007 * fn;
      if (k > 7.5) { float e = etch(vQ); c = mix(c, vec3(.62, .4, .13), e); kRo = mix(kRo, .3, e); gH += e * .0011 * fm; } }
    else if (k < 2.5) { float g = n3(p * 60.), w = sin(p.x * 900.) * sin(p.y * 900.); c *= (gl_FrontFacing ? 1. : .6) * (.84 + a * .32) * (1. + (g - .5) * .16 * fm + w * .07 * fn); gH = (g - .5) * .0014 * fm + w * .0003 * fn; }
    else if (k < 3.5) { float g = n3(p * 150.), wr = abs(n3(p * vec3(34., 58., 34.) + 11.) - .5), cr = (1. - smoothstep(0., .05 + px * 14., wr)) * fm, wo = smoothstep(.55, .78, n3(p * 17. + 30.)); c *= .72 + a * .55 + (g - .5) * .3 * fm; c = mix(c, c * 1.5 + .012, wo * .4); c *= 1. - cr * .25; kRo = clamp(kRo + (g - .5) * .25 * fm, .3, 1.); gH = (g - .5) * .001 * fm - cr * .0006 * fm; }
    else if (k < 4.5) { float w = n3(p * vec3(170., 30., 90.)); c *= mix(1., .6 + w * .8, fm); gH = (w - .5) * .003 * fm; }
    else if (k < 5.5) { c *= .5; }
    else if (k < 6.5) { vec2 q = vQ; float w = max(fwidth(q.x), fwidth(q.y)), t = 1. - smoothstep(.35, 1.1, w), r = 0.; if (t > 0.) { vec2 f = vec2(fract(q.x + mod(floor(q.y), 2.) * .5), fract(q.y)) - .5; r = exp(-pow((length(f * vec2(1., 1.1)) - .36) / .13, 2.)); } c *= mix(.72, .28 + .95 * r, t) * (.85 + .3 * a); kMe *= mix(.72, .4 + .6 * r, t); gH = r * .0016 * t; }
    else if (k < 7.5) { kE = vC * (1.35 + .15 * sin(uPt * 2. + p.y * 6.)); c = vec3(0.); }
    else { float g = n3(p * 70.); c *= .9 + .2 * a + (g - .5) * .1 * fm; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 vw = normalize(vViewPosition), rr = normalize((vec4(reflect(-vw, normal), 0.) * viewMatrix).xyz); float nv = clamp(dot(normal, vw), 0., 1.), ro = roughnessFactor, me = metalnessFactor, f4 = pow(1. - nv, 4.), dl = (1. - ro) * (1. - ro); vec3 F0 = mix(vec3(.04), diffuseColor.rgb, me);
    totalEmissiveRadiance += kE + skyIn(rr, ro) * (F0 + (max(vec3(1. - ro), F0) - F0) * f4) * mix(dl, 1. - ro * .55, me) + vec3(.17, .21, .29) * mix(.22, .5, me) * pow(1. - nv, 3.); }`);
  });
  return u;
}
