// 지역마다 다른 돌·흙 색(3D v115). 지역 이름 색(ZC)에서 색조만 뽑아 바닥 돌·흙·벽·기둥에 곱함 → 새 지역이 늘어도 표를 안 고쳐도 됨. 설원은 눈을 덮음.
import * as THREE from 'three';
import { ZC } from '../data/defs.ts';
import { NOISE, chain } from './see3d.ts';
import { LAND } from './lands.ts';
import { HALL } from './halls.ts';
import { STYLE } from '../render/style.ts';

/** 쌓인 눈 정도(0~1). 땅·벽·바위 재질이 함께 읽음 */
export const SNOW = { value: 0 };
export const snowOf = (zone: number) => (zone === 11 ? 1 : 0);
/** 흙·모래 칸(AS·RK) 바탕색을 이름에 맞게 바꾸는 지역: 그을린 황무지, 설원, 공허 해안, 유리 사막, 잿하늘, 해협, 하늘길 */
export const EARTH: Record<number, number> = { 9: 0x5f5047, 11: 0x5c5a5c, 15: 0x625e60, 17: 0xa08c6a, 19: 0x6f6059, 21: 0x62656a, 23: 0x877c6d };
const FROM = 9, cache = new Map<string, THREE.Color>();
/** 곱할 색: 밝기는 그대로 두고 색조만 k 만큼. 1~2장(0~8)은 예전 그대로 */
export function hueOf(zone: number, k: number): THREE.Color {
  const id = zone + '|' + k; let c = cache.get(id); if (c) return c;
  c = new THREE.Color(1, 1, 1); if (zone >= FROM && ZC[zone]) { const t = new THREE.Color(ZC[zone]), l = .2126 * t.r + .7152 * t.g + .0722 * t.b; for (const q of ['r', 'g', 'b'] as const) c[q] = 1 + ((t[q] / l) ** 1.35 - 1) * k; const m = .2126 * c.r + .7152 * c.g + .0722 * c.b; c.multiplyScalar(1 / m); }
  cache.set(id, c); return c;
}
/** 풀포기에 곱할 색: 바닥 풀 색(LAND)과 어울리게. 기본 풀 바탕 대비 */
export const grassHue = (zone: number, out = new THREE.Color()) => { const g = LAND[zone]?.grass; return g ? out.setRGB(g[0] / .445, g[1] / .55, g[2] / .32) : out.setRGB(1, 1, 1); };
/** 지하 벽 칸 색: 어두운 구역은 검보라 돌, 하늘 아래 지역은 밝은 돌 */
export const wallOf = (zone: number, out = new THREE.Color()) => HALL[zone] ? out.setHex(HALL[zone].wall).multiplyScalar(1.75) : out.setHex(STYLE.dark[zone] || zone < FROM ? 0x4c4558 : 0x857d72).multiply(hueOf(zone, STYLE.dark[zone] ? .4 : .5));
/** 눈 덮기(색 계산 뒤에 넣음): 위를 보는 면에만. p = 세계 자리 */
export const SNOWY = (p: string) => `{ float up = (vec4(normalize(vNormal), 0.) * viewMatrix).y, sn = uSnow * smoothstep(.45, .72, up + (n3(${p} * 6.) - .5) * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.44, .47, .53) * (.85 + .2 * n3(${p} * 14.)), sn); }`;
/** 받은 모델(바위)에 눈 덮기. 한 재질에 한 번만 */
export function snowy(m: THREE.Material) {
  if (m.userData.snowy) return; m.userData.snowy = true;
  chain(m, 'snowy', s => { s.uniforms.uSnow = SNOW; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSn = transformed;\n  #ifdef USE_INSTANCING\n  vSn = (instanceMatrix * vec4(transformed, 1.)).xyz;\n  #endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSn; uniform float uSnow;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>\n  ${SNOWY('vSn')}`); });
}
/** 땅·지도 밖 땅에 쓰는 눈: 바람에 쓸려 군데군데 흙이 드러남 */
export const SNOWFIELD = (p: string, dry: string) => `if (uSnow > .001) { vec2 sp = ${p}; float a = vnz(sp * .23) * .5 + vnz(sp * .8 + 7.) * .32 + vnz(sp * 2.7) * .18, s = uSnow * smoothstep(.345, .395, a + (vnz(sp * 8.) - .5) * .07 + (vnz(sp * 23.) - .5) * .045) * ${dry}, r = sin(dot(sp, vec2(2.3, 3.1)) + 2.6 * vnz(sp * .7)) * .5 + .5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.44, .47, .53) * (.70 + .2 * r + .14 * vnz(sp * 9.) + .06 * vnz(sp * 31.) + .22 * smoothstep(.44, .75, a)), s); }`;
