// 보스 등장·쓰러짐 연출(3D v137, 그림만·판정과 무관). 기운 열 갈래(불·얼음·빛·공허·별·물·뿌리·바람·번개·바위)에 보스마다 제 빛깔.
// 등장: 기운이 모여듦 → 포효하는 순간 터짐 → 잔향. 쓰러짐: 몸이 갈라지며 빛이 샘 → 무너지며 터짐 → 몸이 기운으로 흩어짐.
import * as THREE from 'three';
import { chain } from './see3d.ts';
import type { Shapes } from './fxshape3d.ts';

export type Aura = 'fire' | 'ice' | 'holy' | 'void' | 'star' | 'water' | 'root' | 'wind' | 'storm' | 'rock';
/** 보스 → 기운 */
export const AURA: Record<string, Aura> = {
  wyrm: 'fire', lich: 'void', queen: 'water', ignar: 'fire', halv: 'ice', aurel: 'holy', nyx: 'void', elion: 'star', orden: 'rock', velas: 'water', ashara: 'fire', riel: 'holy', solen: 'holy', seraph: 'holy',
  noera: 'star', iseren: 'root', kairen: 'rock', veyra: 'root', orwin: 'root', eil: 'wind', tesra: 'storm', urva: 'storm', arven: 'wind',
};
/** 시간(초). peak 포효가 터지는 때, fall 몸이 바닥에 닿는 때, gone 흩어지기 시작~끝, stay 몸을 치우는 때 */
export const BOSS_FX = { peak: .75, fall: 1.35, gone: [1.45, 3.1], stay: 3.2, dieSlow: .62, camOut: 2.4, pullOut: .4 } as const;
const smooth = (a: number, b: number, t: number) => { const c = Math.max(0, Math.min(1, (t - a) / (b - a))); return c * c * (3 - 2 * c); };
/** 쓰러진 뒤 t초의 흩어짐(0~1) */
export const goneK = (t: number) => smooth(BOSS_FX.gone[0], BOSS_FX.gone[1], t);
/** 쓰러진 뒤 t초의 카메라 끌림(0~1) */
export const outCamK = (t: number) => t <= 0 || t >= BOSS_FX.camOut ? 0 : smooth(0, .5, t) * (1 - smooth(BOSS_FX.camOut - .8, BOSS_FX.camOut, t));

const TAU = Math.PI * 2, HOT: Record<Aura, number> = { fire: 0xffc060, ice: 0xe8f8ff, holy: 0xfff0c0, void: 0xe0b8ff, star: 0xffffff, water: 0xc8fff4, root: 0xe4ffb0, wind: 0xf0fcff, storm: 0xfff6c0, rock: 0xffc890 };
/** 기운이 터지는 모양. r = 퍼지는 반지름(m), w = 기다림(초) */
function burst(S: Shapes, a: Aura, c: number, x: number, y: number, r: number, w: number) {
  const hot = HOT[a], at = (i: number, n: number, q: number, o = 0) => { const A = (i + o) / n * TAU; return [x + Math.cos(A) * q, y + Math.sin(A) * q, A] as const; };
  S.disk('shock', x, y, c, .3, r * 1.25, .75, 1, .05, w); S.disk('shock', x, y, hot, .2, r * .8, .5, .8, .06, w + .08);
  switch (a) {
    case 'fire': S.disk('scorch', x, y, c, 0, r * .9, 3, 1, .035, w); const nf = Math.round(84 * S.k); for (let i = 0; i < nf; i++) { const [X, Y, A] = at(i, nf, r * (.62 + .26 * Math.random())), h = Math.random(); S.shoot('fire', [X, .15 + h * .5, Y], [Math.cos(A) * .7, 1.4 + h * 5.2, Math.sin(A) * .7], .45 + .35 * Math.random(), h > .45 ? c : 0xffa040, 1.1 - h * .55, 0, w + Math.random() * .34); } S.spray('smoke', x, .6, y, 8, 0x3c302a, { v: r * .7, up: 2, life: 1.6, size: 1.1, sp: r * .6, a: .7, wait: w + .25 }); S.spray('hot', x, .4, y, 9, 0x6a4a3a, { v: r * 1.1, up: 6, g: 9.8, life: 1.8, size: .19, wait: w }); break;
    case 'ice': for (let i = 0; i < 18; i++) { const [X, Y, A] = at(i, 18, r * (i % 2 ? .62 : .86), Math.random() * .4); S.spray('ice', X, .3, Y, 1, i % 3 ? c : hot, { v: .15, up: 1.1 + (i % 3) * .5, g: 5, life: 2.1, size: .3 + .16 * (i % 2), wait: w + .02 * (i % 6) }); if (i % 3 === 0) S.shoot('smoke', [X, .15, Y], [Math.cos(A) * 1.5, .35, Math.sin(A) * 1.5], 1.4, 0xd4ecff, 1.15, 0, w, .6); } S.spray('spark', x, 1, y, 36, hot, { v: r * 1.3, up: 3.4, g: 5, life: 1.1, size: .03, wait: w }); S.disk('scorch', x, y, 0x9fd8ff, 0, r * .8, 2.4, .45, .035, w); break;
    case 'holy': S.pillar(x, y, c, .95, 7, 1.7, 1, w); for (let i = 0; i < 5; i++) { const [X, Y] = at(i, 5, r * .78, .5); S.pillar(X, Y, hot, .42, 4.6, 1.25, .85, w + .05 * i); } S.disk('rune', x, y, c, 0, r * .95, 2, 1, .045, w); break;
    case 'void': for (let i = 0; i < 4; i++) S.arc(x, .35 + i * .5, y, r * (.85 - i * .13), i * 1.7, .12 * (i % 2 ? -1 : 1), 5.2, .9, c, 1, .5, w + i * .06); for (let i = 0; i < 12; i++) { const [X, Y, A] = at(i, 12, r * .45); S.shoot('smoke', [X, .3, Y], [Math.cos(A) * 2.4, .7, Math.sin(A) * 2.4], 1.7, 0x1c1026, .95, 0, w, .95); } S.disk('rune', x, y, c, 0, r * .9, 1.8, .9, .045, w); break;
    case 'star': for (let i = 0; i < 16; i++) { const [X, Y] = at(i, 16, r * (.35 + .6 * ((i * 7) % 16) / 16)), d = w + i * .045; S.shoot('spark', [X + 1.6, 7.5, Y + 1.6], [-1.6 / .32, -7.4 / .32, -1.6 / .32], .33, i % 3 ? c : hot, .085, 0, d - .3); S.shoot('spark', [X, .2, Y], [(Math.random() - .5) * 2, 2.6, (Math.random() - .5) * 2], .6, hot, .03, 6, d); S.spray('flash', X, .3, Y, 1, i % 2 ? c : hot, { life: .42, size: 1.25, wait: d }); } S.disk('rune', x, y, c, 0, r * .95, 1.9, 1, .045, w); break;
    case 'water': for (let i = 0; i < 3; i++) S.arc(x, .3 + i * .45, y, r * (.9 - i * .16), i * 2.1, .16, 5.6, .95, i ? c : hot, .95, .4, w + i * .09); S.spray('spark', x, .4, y, 44, hot, { v: r * 1.2, up: 6, g: 9.8, life: 1.1, size: .03, sp: r * .35, wait: w }); for (let i = 0; i < 9; i++) { const [X, Y, A] = at(i, 9, r * .6); S.shoot('smoke', [X, .2, Y], [Math.cos(A) * 1.6, .6, Math.sin(A) * 1.6], 1.5, 0xa8dcd8, .75, 0, w, .5); } break;
    case 'root': S.spray('rock', x, .15, y, 15, 0x5a4632, { v: r * .75, up: 5.2, g: 9.8, life: 1.8, size: .19, sp: r * .5, wait: w }); S.spray('spark', x, .3, y, 40, c, { v: r * .5, up: 2.6, g: .5, life: 1.9, size: .03, sp: r * .65, wait: w + .1 }); S.disk('rune', x, y, c, 0, r * .95, 2, .9, .045, w); S.spray('smoke', x, .2, y, 9, 0x6a5a44, { v: r * .8, up: .5, life: 1.2, size: .7, a: .6, wait: w }); break;
    case 'wind': for (let i = 0; i < 6; i++) S.arc(x, .25 + i * .55, y, r * (.45 + .1 * i), i * 1.05, .07 * (i % 2 ? -1 : 1), 5.4, .85, i % 2 ? c : hot, .85, .34, w + i * .05); for (let i = 0; i < 14; i++) { const [X, Y, A] = at(i, 14, r * .5); S.shoot('smoke', [X, .15, Y], [Math.cos(A + .7) * 4, .45, Math.sin(A + .7) * 4], 1.1, 0xb4b8b6, .65, 0, w, .5); } break;
    case 'storm': for (let i = 0; i < 6; i++) { const [X, Y] = i ? at(i, 5, r * .8) : [x, y], d = w + (i ? .1 + i * .09 : 0); bolt(S, X, Y, i % 2 ? c : hot, d); S.spray('flash', X, .3, Y, 1, hot, { life: .24, size: i ? 1.2 : 2.1, wait: d }); S.disk('scorch', X, Y, c, 0, .75, 1.8, .9, .035, d); } S.spray('spark', x, .5, y, 34, hot, { v: r * 2.4, up: 3, g: 8, life: .6, size: .028, wait: w }); break;
    case 'rock': S.spray('rock', x, .2, y, 20, 0x6e6458, { v: r * .95, up: 6, g: 9.8, life: 1.9, size: .23, sp: r * .4, wait: w }); S.disk('scorch', x, y, c, 0, r, 3, 1, .035, w); for (let i = 0; i < 12; i++) { const [X, Y, A] = at(i, 12, r * .45); S.shoot('smoke', [X, .15, Y], [Math.cos(A) * 3, .7, Math.sin(A) * 3], 1.5, 0x8a7c6c, .85, 0, w, .7); } break;
  }
}
/** 번개 줄기: 꺾인 토막 아홉 + 곁가지 둘 */
function bolt(S: Shapes, x: number, y: number, c: number, w: number) { const n = 9, H = 8.5, j = () => (Math.random() - .5) * 1.2; let p = [x + j() * 1.8, H, y + j() * 1.8]; for (let i = 0; i < n; i++) { const e = (i + 1) / n, q = i === n - 1 ? [x, .05, y] : [x + j() * (1.2 - e * .6), H * (1 - e), y + j() * (1.2 - e * .6)]; S.bolt(p, q, .34, c, .2, w); if (i === 3 || i === 5) { const b = [q[0] + j() * 1.8, q[1] - .9, q[2] + j() * 1.8]; S.bolt(q, b, .24, c, .11, w, .8); S.bolt(b, [b[0] + j(), b[1] - .7, b[2] + j()], .2, c, .07, w, .6); } p = q; } }
/** 기운이 밖에서 안으로 모여듦(dur 초) */
function gather(S: Shapes, c: number, x: number, y: number, r: number, h: number, dur: number, n: number) {
  S.disk('ring', x, y, c, r * 1.25, .3, dur, .8); n = Math.round(n * S.k); for (let i = 0; i < n; i++) { const A = i / n * TAU + Math.random() * .4, q = r * (.8 + Math.random() * .5), L = .3 + Math.random() * .2, w = Math.random() * Math.max(.05, dur - L), H = .2 + Math.random() * h; S.shoot('spark', [x + Math.cos(A) * q, H, y + Math.sin(A) * q], [-Math.cos(A) * q * .9 / L, (h * .6 - H) / L, -Math.sin(A) * q * .9 / L], L, c, .028, 0, w); }
}
/** 등장. k = 몸 크기 배율 */
export function bossIn(S: Shapes, key: string, col: number, x: number, y: number, k: number) {
  const a = AURA[key] ?? 'void', r = 2.2 + k * 1.1; gather(S, col, x, y, r, 2 * k, BOSS_FX.peak, 34); burst(S, a, col, x, y, r, BOSS_FX.peak); S.spray('flash', x, 1.5 * k, y, 1, HOT[a], { life: .34, size: 1.5 * k, wait: BOSS_FX.peak });
}
/** 쓰러짐 */
export function bossOut(S: Shapes, key: string, col: number, x: number, y: number, k: number) {
  const a = AURA[key] ?? 'void', r = 2.5 + k * 1.2, hot = HOT[a]; S.spray('flash', x, 1.3 * k, y, 1, 0xffffff, { life: .32, size: 1.7 * k }); S.disk('shock', x, y, hot, .2, r * .8, .5, .9);
  for (let i = 0; i < 26; i++) { const A = i * 2.4, u = i / 26, V = 2.6 + Math.random() * 2, e = .3 + Math.random() * .9; S.shoot('spark', [x, (1.7 - 1.1 * u) * k, y], [Math.cos(A) * V, e * 2.4, Math.sin(A) * V], .42, i % 3 ? col : hot, .042, 0, .12 + u * u * (BOSS_FX.fall - .2)); }   // 갈라진 틈으로 새는 빛줄기: 갈수록 잦아짐
  burst(S, a, col, x, y, r, BOSS_FX.fall);
  const g = BOSS_FX.gone, n = Math.round(46 * S.k); for (let i = 0; i < n; i++) { const A = Math.random() * TAU, q = Math.sqrt(Math.random()) * .95 * k; S.shoot('spark', [x + Math.cos(A) * q, .15 + Math.random() * .5 * k, y + Math.sin(A) * q], [Math.cos(A + 1) * .35, .9 + Math.random() * 1.3, Math.sin(A + 1) * .35], 1 + Math.random() * .6, i % 4 ? col : hot, .026, -.35, g[0] + (g[1] - g[0]) * .85 * i / n); }
}

/** 등장 뒤 t초의 몸 가장자리 빛(0~1): 모일수록 밝아져 포효에서 가장 밝고 사그라듦 */
export const auraK = (t: number) => t < BOSS_FX.peak ? .75 * smooth(0, BOSS_FX.peak, t) : t < BOSS_FX.peak + .1 ? 1 : 1 - smooth(BOSS_FX.peak + .1, 2.6, t);
/** 쓰러진 뒤 t초의 갈라진 금(0~1) */
export const crackK = (t: number) => smooth(.05, BOSS_FX.fall, t);
export interface Gone { uRimA: { value: number }; uCrk: { value: number }; uGone: { value: number }; uGoC: { value: THREE.Color } }
/** 몸이 기운으로 흩어짐: 제 살결 셰이더 뒤에 이어 붙임(uGone 0 이면 그대로) */
export function goneSkin(m: THREE.Material): Gone {
  const u: Gone = { uRimA: { value: 0 }, uCrk: { value: 0 }, uGone: { value: 0 }, uGoC: { value: new THREE.Color(1, 1, 1) } };
  chain(m, 'gone', s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGo;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGo = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGo; uniform float uGone; uniform float uRimA; uniform float uCrk; uniform vec3 uGoC;
float goh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float gon(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(goh(i), goh(i + vec3(1, 0, 0)), f.x), mix(goh(i + vec3(0, 1, 0)), goh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(goh(i + vec3(0, 0, 1)), goh(i + vec3(1, 0, 1)), f.x), mix(goh(i + vec3(0, 1, 1)), goh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  if (uRimA > 0.) { float rm = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2), fl = .7 + .6 * gon(vGo * 7.); gl_FragColor.rgb += (uGoC * rm * 1.5 + vec3(1.) * pow(rm, 4.) * .5) * uRimA * fl; }
  if (uCrk > 0.) { float a1 = abs(gon(vGo * 4.6 + 2.) - .5), a2 = abs(gon(vGo * 9.7 + 8.) - .5), wd = .006 + .05 * uCrk, ln = max(smoothstep(wd, wd * .15, a1), smoothstep(wd * .8, wd * .1, a2) * .75) * smoothstep(.0, .3, uCrk + gon(vGo * 2.1) - .75); gl_FragColor.rgb = mix(gl_FragColor.rgb * (1. - .12 * uCrk), mix(uGoC, vec3(1.), .55 * ln), ln); }
  if (uGone > 0.) { float g = gon(vGo * 5.) * .55 + gon(vGo * 13.) * .3 + gon(vGo * 31.) * .15, e = g - (uGone * 1.05 - .12); if (e < 0. && uGone > .1) discard; float ed = smoothstep(.13, .0, e) * smoothstep(0., .12, uGone); gl_FragColor.rgb = mix(gl_FragColor.rgb * (1. - .5 * uGone), uGoC, ed * .85) + vec3(1., .95, .85) * pow(ed, 6.) * .7; }`);
  }); return u;
}
