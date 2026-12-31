// 208 고레벨 사냥터 셋의 땅과 기념물. 바닥은 지역마다 넓은 판 한 장에 셰이더로 그림: 길·바닥·낭떠러지를 지도에서 읽고, 빈칸은 속이 들여다보이게(시선을 따라 내려가며 벽면을 찾음)
//  60 이클립스 웨이스트: 보랏빛 금이 간 검은 유리 / 61 프리즘 캐니언: 면마다 빛깔이 다른 수정 바닥, 빛이 고인 협곡 / 62 스텔라 시타델: 금줄 새긴 남빛 대리석, 발아래 별하늘 / 63 크로노 루인스(243): 모래에 덮인 거대한 시계판, 발아래 도는 톱니바퀴 / 64 드래곤 본야드(256): 누운 용의 뼈대 위, 발아래 혼불 바다
import * as THREE from 'three';
import { map, W, H, Tl, hash, zoneAt, G28, G29, G30, G31, G32, HI_SPOT, HI_DISC, CHR, BYD } from '../world/map.ts';
import { bandOf } from './bands.ts';
import { blocks } from './lands.ts';
import { Kit } from './hallgeo3d.ts';
import { hallSkin } from './hall3d.ts';
import { Near3D } from './near3d.ts';
import { seeThru } from './see3d.ts';
import { clusterGeo, gemSkin } from './themedeco.ts';

export const HI_LANDS: { z: number; y0: number; y1: number; boss: string }[] = [{ z: 60, y0: G28, y1: G29, boss: 'zarveth' }, { z: 61, y0: G29, y1: G30, boss: 'bazelas' }, { z: 62, y0: G30, y1: G31, boss: 'ordion' }, { z: 63, y0: G31, y1: G32, boss: 'chronov' }, { z: 64, y0: G32, y1: H, boss: 'mordrx' }];
const PAD = 34, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
/** 지도 → 그림 한 장: 빨강 딛는 곳, 초록 길, 파랑 막힌 덩어리 */
export function tileMask(y0: number, y1: number) { const n = y1 - y0, d = new Uint8Array(W * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) { const t = map[(y0 + y) * W + x], i = (y * W + x) * 4; d[i] = t === Tl.VD ? 0 : 255; d[i + 1] = t === Tl.ST ? 255 : 0; d[i + 2] = t === Tl.DW ? 255 : 0; d[i + 3] = 255; } return d; }

const COMMON = `
varying vec3 vW; uniform sampler2D tM; uniform vec4 uB; uniform float uT; uniform vec2 uA; uniform vec3 uD[7]; uniform vec4 uC, uR;
vec3 gE; float gR, gM; vec3 gN;
float h1(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 47.3)); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
#ifdef LITE
float fb(vec2 p) { return vn(p) * .65 + vn(p * 2.3 + 5.) * .35; }
#define STEPS 5
#else
float fb(vec2 p) { return vn(p) * .5 + vn(p * 2.1 + 5.) * .28 + vn(p * 4.3 + 9.) * .15 + vn(p * 8.9 + 2.) * .07; }
#define STEPS 12
#endif
/** 갈라진 판(보로노이): 가장자리까지의 거리, 판 번호 */
vec3 cellv(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 id = vec2(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), r = g + h2(i + g) * .86 + .07 - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d; } return vec3(sqrt(b) - sqrt(a), id); }
/** 하늘빛 → 보라 → 분홍 → 옅은 금(무지개 전체는 유치해 보여 네 빛깔만) */
vec3 hue(float t) { float a = fract(t) * 4.; vec3 A = vec3(.30, .82, 1.), B = vec3(.56, .46, 1.), C = vec3(1., .50, .86), D = vec3(1., .84, .62); return a < 1. ? mix(A, B, a) : a < 2. ? mix(B, C, a - 1.) : a < 3. ? mix(C, D, a - 2.) : mix(D, A, a - 3.); }
vec4 tile(vec2 p) { return texture2D(tM, (p - uB.xy) / uB.zw) * step(uB.x, p.x) * step(p.x, uB.x + uB.z) * step(uB.y, p.y) * step(p.y, uB.y + uB.w); }
`;
/** 지역별: sol 딛는 곳(>0), floorC 바닥, wallC 낭떠러지 벽(깊이 t), deepC 바닥 모를 깊은 곳 */
const ZGL: Record<number, { depth: number; gl: string }> = {
  60: { depth: 4.2, gl: `
float sol(vec2 p) { return tile(p).r - .5 + (vn(p * 1.6) - .5) * .42 + (vn(p * 5.) - .5) * .14; }
vec3 floorC(vec2 p, vec4 m, float s) {
  vec3 c = cellv(p * .62 + (vn(p * .5) - .5) * .8), c2 = cellv(p * 2.3); float id = h1(c.yz), hot = smoothstep(.42, .72, fb(p * .11 + 3.)), pul = .72 + .28 * sin(uT * .9 + p.x * .35 + p.y * .22);
  float w = fwidth(p.x) * .7, cr = 1. - smoothstep(.012 + w, .05 + w, c.x), halo = exp(-c.x * 9.), rd = smoothstep(.35, .65, m.g);
  vec3 col = mix(vec3(.030, .026, .046), vec3(.092, .080, .130), id) * (.75 + .5 * fb(p * 1.7)); col = mix(col, col * 1.5 + .01, smoothstep(.10, .03, c2.x) * .5);
  gN = normalize(vec3((h1(c.yz + 3.) - .5) * .2, 1., (h1(c.yz + 7.) - .5) * .2)); gR = mix(.40, .66, fb(p * 3.)); gM = .1;
  gE = vec3(.50, .16, 1.) * (cr * 1.5 + halo * .16) * hot * pul;
  vec2 q = p * vec2(.95, 1.25); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q), e = min(f, 1. - f); float j = smoothstep(.02, .06, min(e.x, e.y)); vec3 slab = mix(vec3(.020, .017, .03), vec3(.17, .155, .215) * (.72 + .5 * h1(floor(q))) * (.7 + .6 * fb(p * 3.4)), j);
  col = mix(col, slab, rd * .92); gE *= 1. - rd * .85; gE += rd * (1. - j) * vec3(.22, .07, .5) * .5 * pul; gR = mix(gR, .62, rd); gN = normalize(mix(gN, vec3(0., 1., 0.), rd));
  float R = length(p - uA), a = atan(p.x - uA.x, p.y - uA.y), ring = smoothstep(.13, .06, abs(R - 9.6)) + smoothstep(.07, .02, abs(R - 8.9)) + smoothstep(.10, .04, abs(R - 3.6)), ray = smoothstep(.93, .985, cos(a * 12.)) * smoothstep(3.7, 4.2, R) * smoothstep(8.8, 6.2, R), inA = smoothstep(9.8, 9.2, R);
  col = mix(col, vec3(.018, .014, .028), inA * smoothstep(3.7, 3.5, R) * .85); gE = mix(gE, gE * .25, inA); gE += (ring * 1.1 + ray * .7) * vec3(.58, .24, 1.) * (.7 + .3 * sin(uT * 1.3 - R));
  col *= 1. - .55 * smoothstep(.0, .9, m.b); gE += smoothstep(.16, .0, s) * vec3(.34, .10, .8) * .55; return col; }
vec3 wallC(vec2 q, float t, vec3 n) { float st = vn(vec2(t * 5. + vn(q * 1.2) * 1.5, (q.x * .8 + q.y * .6) * .8)), l = .35 + .65 * max(0., dot(n, normalize(vec3(.5, .4, .75)))); return vec3(.085, .07, .125) * l * (.5 + st) * exp(-t * .30) + vec3(.40, .12, .95) * (.05 + .42 * smoothstep(1.4, 4.2, t)) * (.55 + .7 * smoothstep(.62, .9, st)); }
vec3 deepC(vec2 p, vec3 v) { float f = fb(p * .34 + vec2(uT * .05, -uT * .035)), g = fb(p * .8 - uT * .07 + f * 2.); return mix(vec3(.05, .012, .12), vec3(.46, .15, 1.), pow(f * .55 + g * .5, 3.) * 1.9) + vec3(.9, .65, 1.) * pow(g, 9.) * 1.6; }` },
  61: { depth: 5, gl: `
float sol(vec2 p) { vec3 c = cellv(p * .7); return tile(p).r - .5 + (h1(c.yz) - .5) * .46 + (vn(p * 3.) - .5) * .1; }
vec3 floorC(vec2 p, vec4 m, float s) {
  vec3 c = cellv(p * .8 + (vn(p * .4) - .5) * .5), k = cellv(p * 2.6 + 9.); float id = h1(c.yz), id2 = h1(k.yz), w = fwidth(p.x), ed = 1. - smoothstep(.015 + w, .07 + w, c.x), e2 = 1. - smoothstep(.02 + w, .09 + w * 2., k.x);
  gN = normalize(vec3((h1(c.yz + 3.) - .5) * .5 + (h1(k.yz + 3.) - .5) * .2, 1., (h1(c.yz + 7.) - .5) * .5 + (h1(k.yz + 7.) - .5) * .2));
  float th = id * .5 + p.x * .021 + p.y * .017 + dot(gN.xz, vec2(.35, .25)); vec3 h = hue(th), base = mix(vec3(.13, .24, .40), vec3(.34, .50, .66), id); vec3 col = mix(base, base * (.45 + 1.1 * h), .62) * (.82 + .3 * id2); col += ed * .16 + e2 * .035;
  gR = .30 + .16 * id2; gM = .05; float ca = pow(max(0., 1. - abs(fb(p * .55 + uT * .05) - fb(p * .55 + 11. - uT * .04)) * 7.), 3.); gE = hue(p.x * .06 + p.y * .05 + uT * .02) * ca * .10 + ed * hue(th + .1) * .10;
  float rd = smoothstep(.35, .65, m.g); vec2 q = vec2(p.x + p.y * .5, p.y * .866) * .9; vec3 r = cellv(q * 1.1 + 20.); col = mix(col, vec3(.62, .70, .80) * (.82 + .25 * h1(r.yz)) * (1. - .4 * (1. - smoothstep(.02, .08, r.x))), rd * .85); gE += rd * vec3(.10, .16, .22) * .35; gN = normalize(mix(gN, vec3(0., 1., 0.), rd * .8));
  float R = length(p - uA), a = atan(p.x - uA.x, p.y - uA.y), hx = R * cos(mod(a + .5236, 1.0472) - .5236), inA = smoothstep(9.9, 9.6, hx * 1.06); float hr = 0.; for (int i = 1; i <= 3; i++) hr += smoothstep(.12, .04, abs(hx - 3.05 * float(i))); float sp = smoothstep(.05 / max(R, 1.), .0, abs(sin(a * 3.)) - .012) * step(R, 9.15);
  col = mix(col, col * .5 + .05, inA); gE += inA * (hr * 1. + sp * .7) * hue(a / 6.2832 + uT * .05) * .75;
  col *= 1. - .4 * smoothstep(0., .9, m.b); gE += smoothstep(.14, 0., s) * hue(p.x * .07 + p.y * .05) * .5; return col; }
vec3 wallC(vec2 q, float t, vec3 n) { float u = q.x * .8 - q.y * .6, b = vn(vec2(u * 3.1, t * .35)), b2 = h1(floor(vec2(u * 2.2, t * .7 + h1(vec2(floor(u * 2.2), 3.)) * 4.))), l = .4 + .6 * max(0., dot(n, normalize(vec3(.5, .4, .75)))); vec3 h = hue(u * .09 + t * .12 + b2 * .25); return mix(vec3(.10, .20, .36), h * vec3(.5, .62, .75), .55) * l * (.45 + .8 * b) * (.55 + .6 * b2) + h * (.04 + .3 * smoothstep(1.5, 5., t)); }
vec3 deepC(vec2 p, vec3 v) { float f = fb(p * .3 + vec2(uT * .04, uT * .03)), g = fb(p * .9 - uT * .05 + f * 1.6); return hue(p.x * .022 + p.y * .018 + f * .5) * vec3(.50, .62, .86) * (.18 + .85 * pow(f * .5 + g * .55, 2.)) + vec3(.9, .97, 1.) * pow(g, 8.) * 1.4; }` },
  62: { depth: 1.15, gl: `
float disc(vec2 p, out vec3 D) { float s = -9.; D = uD[0]; for (int i = 0; i < 7; i++) { float d = uD[i].z - distance(p, uD[i].xy); if (d > s) { s = d; D = uD[i]; } } return s; }
float sol(vec2 p) { vec3 D; return max(tile(p).r - .5, clamp(disc(p, D) + .25, -.5, .5)); }
vec3 floorC(vec2 p, vec4 m, float s) {
  vec3 D; float d = disc(p, D); vec2 q = p - D.xy; float R = length(q), a = atan(q.x, q.y), r = R / D.z, w = fwidth(p.x) * .8;
  float ve = abs(fb(p * .42 + fb(p * .9) * 1.4) - .5), vein = smoothstep(.035, .0, ve); vec3 mar = mix(vec3(.020, .034, .115), vec3(.052, .080, .215), fb(p * .7)) + vein * vec3(.10, .13, .22);
  vec2 g = p * .625, f = fract(g) - .5, id = floor(g); float ln = smoothstep(.47 - w, .492, max(abs(f.x), abs(f.y))), alt = mod(id.x + id.y, 2.), st = smoothstep(.02 + w, .0, sqrt(abs(f.x)) + sqrt(abs(f.y)) - .52) * alt; mar *= .86 + .3 * alt;
  float gold = max(ln * .8, st); float on = smoothstep(-.1, .1, d), sec = abs(sin(a * 8.)), rg = 0.; for (int i = 0; i < 4; i++) { float rr = i == 0 ? .30 : i == 1 ? .60 : i == 2 ? .66 : .955; rg = max(rg, smoothstep(.055 + w, .02, abs(R - rr * D.z))); }
  float sun = smoothstep(.0, .02 + w, .30 * D.z * (.62 + .38 * pow(abs(cos(a * 8.)), 3.)) - R) * step(.10 * D.z, R), ray = smoothstep(.09 / max(R, .8), .02 / max(R, .8), sec * .125) * step(.66, r) * step(r, .955), dot_ = smoothstep(.13, .06, length(vec2((fract(a * 24. / 6.2832) - .5) * R * 6.2832 / 24., R - .63 * D.z)));
  float gd = max(max(rg, ray), max(sun * .9, dot_)); gold = mix(gold, gd, on); vec3 band = mix(vec3(.50, .49, .46), vec3(.62, .60, .55), fb(p * 2.)); mar = mix(mar, band * .62, on * step(.30, r) * step(r, .60) * step(.0, sin(a * 8.)) * .55);
  float rd = smoothstep(.35, .65, m.g) * (1. - on); mar = mix(mar, band * (.9 + .16 * alt) * (1. - vein * .25), rd * .85);
  vec3 col = mix(mar, vec3(.78, .52, .16), gold); gR = mix(.42 + .14 * fb(p * 4.), .36, gold); gM = mix(.05, .85, gold); gN = vec3(0., 1., 0.);
  gE = vec3(1., .66, .24) * gold * (.10 + .10 * sin(uT * 1.1 + R * 1.2) * on) + vec3(.35, .55, 1.) * sun * .18; vec2 sg = floor(p * 3.1); float tw = h1(sg); gE += (1. - gold) * (1. - rd) * step(.955, tw) * vec3(.6, .75, 1.) * smoothstep(.24, .0, length(fract(p * 3.1) - .5)) * (.35 + .35 * sin(uT * 2. + tw * 90.));
  float lip = smoothstep(.22, .10, s) * step(s, .49); col = mix(col, vec3(.72, .48, .15), lip); gM = mix(gM, .85, lip); gE += lip * vec3(.8, .5, .16) * .16; col *= 1. - .35 * smoothstep(0., .9, m.b); return col; }
vec3 wallC(vec2 q, float t, vec3 n) { float l = .35 + .65 * max(0., dot(n, normalize(vec3(.5, .4, .75)))), b = step(.16, t) * step(t, .30) + step(.86, t) * step(t, .97); return mix(vec3(.12, .15, .30) * (.7 + .5 * vn(q * 3.)), vec3(.80, .54, .17), b) * l + b * vec3(.2, .12, .03); }
vec3 stars(vec2 p, float k) { vec2 i = floor(p), f = fract(p) - .5, o = (h2(i) - .5) * .7; float h = h1(i + 13.), r = length(f - o), s = step(k, h) * (smoothstep(.13, .0, r) + .25 * smoothstep(.34, .0, r)); return s * mix(vec3(.55, .72, 1.), vec3(1., .84, .62), h1(i + 5.)) * (.55 + .45 * sin(uT * (1. + 2. * h) + h * 70.)); }
vec3 deepC(vec2 p, vec3 v) { vec2 d = v.xz / max(.25, -v.y), q = p + d * 9.; float f = fb(q * .10 + uT * .004), g = fb(q * .23 + f * 1.8), k = smoothstep(.42, .80, f * .6 + g * .45); vec3 c = mix(vec3(.006, .010, .038), vec3(.13, .10, .42), k) + vec3(.55, .22, .62) * pow(k, 3.) * .42 + vec3(.12, .42, .72) * pow(max(0., g - .42) * 1.7, 2.) * .5;
  c += stars((p + d * 3.) * .95, .82) * 1.5 + stars((p + d * 12.) * .6, .74) * .9;
#ifndef LITE
  c += stars((p + d * 26.) * .8, .55) * .5;
#endif
  return c; }` },
  63: { depth: 2.1, gl: `
/** 243 거대한 시계판: 가로로 늘인 고리 둘과 열두 바큇살(map.ts chrSol 과 같은 식) */
vec2 ck(vec2 p) { return (p - uC.xy) / vec2(uC.z, 1.); }
float sol(vec2 p) {
  vec2 d = p - uC.xy, q = ck(p); float e = max(length(q), 1e-4), g = max(.2, length(q / vec2(uC.z, 1.)) / e), s = max(uC.w - e, max(min(e - uR.x, uR.y - e), min(e - uR.z, uR.w - e))) / g, h = floor(atan(q.x, -q.y) / .5235988 + .5) * .5235988; vec2 u = normalize(vec2(uC.z * sin(h), -cos(h)));
  if (e < uR.w - .5) s = max(s, 1.35 - abs(d.x * u.y - d.y * u.x)); return max(s, 11.6 - distance(p, uA)) + (vn(p * 2.3) - .5) * .16; }
float toothed(float r, float a, float R, float n) { return R * (1. + .07 * smoothstep(-.4, .4, sin(a * n))) - r; }
/** 톱니바퀴 한 장: x 살, y 테두리 그늘 */
vec2 cog(vec2 q, float R, float n, float rot, float w) { float r = length(q), a = atan(q.y, q.x) + rot, o = toothed(r, a, R, n), b = smoothstep(-w, w, o), hole = smoothstep(.30 * R, .30 * R + w * 2., r) * smoothstep(.76 * R, .76 * R - w * 2., r) * smoothstep(-.52, -.40, cos(a * 5.)); float hub = smoothstep(.12 * R, .12 * R + w * 2., r); return vec2(b * (1. - hole) * hub, clamp(o / (R * .12), 0., 1.) * (.7 + .3 * smoothstep(.0, .1 * R, abs(r - .76 * R)) )); }
vec3 floorC(vec2 p, vec4 m, float s) {
  vec2 q = ck(p); float e = length(q), a = atan(q.x, -q.y), w = fwidth(p.x) * .9, R = length(p - uA), A = atan(p.x - uA.x, uA.y - p.y); float inA = smoothstep(11.7, 11.4, R); vec2 g = vec2(a * 6.2 + .5 * mod(floor(e * .95), 2.), e * .95); g = mix(g, vec2(A * 5. + .5 * mod(floor(R * .8), 2.), R * .8), inA);
  vec2 f = fract(g), ed = min(f, 1. - f); float j = smoothstep(.02, .02 + .05 + w, min(ed.x * (inA > .5 ? 1.4 : 1.6), ed.y)), id = h1(floor(g)); vec3 col = mix(vec3(.30, .225, .125), vec3(.52, .41, .25), id * .6 + .4 * fb(p * .8)) * (.72 + .5 * fb(p * 3.1)); col *= mix(.42, 1., j);
  gN = normalize(vec3((id - .5) * .10, 1., (h1(floor(g) + 5.) - .5) * .10)); gR = .72; gM = .05;
  float br = 0., hot = 0.; for (int i = 0; i < 4; i++) { float r0 = i == 0 ? uR.x + .55 : i == 1 ? uR.y - .55 : i == 2 ? uR.z + .55 : uR.w - .75; br = max(br, smoothstep(.10 + w, .05, abs(e - r0))); }
  float mn = abs(fract(a * 60. / 6.2831853 + .5) - .5) * e * .105, hr = abs(fract(a * 12. / 6.2831853 + .5) - .5) * e * .5236; br = max(br, step(uR.z + .55, e) * step(e, uR.z + 1.5) * smoothstep(.05 + w, .02, mn)); br = max(br, step(uR.z + .55, e) * step(e, uR.w - .75) * smoothstep(.17 + w, .12, hr) * step(.0, sin(e * 9.) + .75)); br = max(br, step(uR.x + .55, e) * step(e, uR.x + 1.2) * smoothstep(.06 + w, .03, mn));
  float th = -uT * .10, hh = -uT * .10 / 12. - 1.; float hb = step(e, uC.w); br = max(br, hb * max(smoothstep(.09 + w, .04, abs(e - uC.w + .7)), smoothstep(.07 + w, .03, abs(e - 2.4)))); vec2 cg = cog(p - uC.xy, 2.1, 18., uT * .12, w + .01); col = mix(col, vec3(.50, .33, .12) * (.55 + .6 * cg.y), hb * cg.x); gM = mix(gM, .75, hb * cg.x); gR = mix(gR, .42, hb * cg.x);
  { vec2 d1 = vec2(sin(th), cos(th)), d2 = vec2(sin(hh), cos(hh)), v = p - uA; float l1 = dot(v, d1), l2 = dot(v, d2), w1 = .20 * (1. - l1 / 9.6) + .05, w2 = .34 * (1. - l2 / 6.) + .05; float h = max(step(.0, l1) * step(l1, 9.2) * smoothstep(w1 + w, w1 - .03, abs(v.x * d1.y - v.y * d1.x)), step(0., l2) * step(l2, 5.6) * smoothstep(w2 + w, w2 - .03, abs(v.x * d2.y - v.y * d2.x))); h = max(h, smoothstep(.75, .70, R)); hot += h * inA;
    float t60 = abs(fract(A * 60. / 6.2831853 + .5) - .5) * R * .105, t12 = abs(fract(A * 12. / 6.2831853 + .5) - .5) * R * .5236; float dial = max(max(smoothstep(.10 + w, .05, abs(R - 10.6)), smoothstep(.07 + w, .03, abs(R - 9.6))), max(step(9.6, R) * step(R, 10.6) * smoothstep(.05 + w, .02, t60), step(7.6, R) * step(R, 9.3) * max(smoothstep(.20 + w, .15, t12), smoothstep(.05 + w, .02, abs(t12 - .34))))); dial = max(dial, max(smoothstep(.06 + w, .02, abs(R - 7.2)), smoothstep(.08 + w, .03, abs(R - 2.6)))); br = max(br * (1. - inA), dial * inA); col = mix(col, col * vec3(.62, .60, .70), inA * .7); }
  float sand = smoothstep(.50, .72, fb(p * .23 + 7.) + .14 * fb(p * 2.)); br *= 1. - sand * .72; hot *= 1. - sand * .35; vec3 brass = mix(vec3(.86, .56, .18), vec3(.26, .62, .52), smoothstep(.52, .74, fb(p * .9 + 21.)) * .75);
  col = mix(col, brass, br); gM = mix(gM, .82, br); gR = mix(gR, .38, br); col = mix(col, vec3(.80, .61, .34) * (.80 + .16 * sin(p.x * 5. + p.y * 9. + fb(p * 1.3) * 9.)), sand * .8); gR = mix(gR, .95, sand); gM *= 1. - sand;
  gE = br * vec3(.95, .60, .20) * .07 * (1. - sand) + hot * vec3(1., .74, .28) * (.85 + .2 * sin(uT * 2.)); col *= 1. - .5 * smoothstep(0., .9, m.b); float lip = smoothstep(.20, .08, s); col = mix(col, vec3(.46, .31, .13), lip * .8); gM = mix(gM, .7, lip * .8); return col; }
vec3 wallC(vec2 q, float t, vec3 n) { float l = .4 + .6 * max(0., dot(n, normalize(vec3(.5, .4, .75)))), u = q.x * .8 - q.y * .6, r = floor(t * 3.2), f = fract(u * 1.1 + .5 * mod(r, 2.)), jt = smoothstep(.0, .07, min(f, 1. - f)) * smoothstep(.0, .10, fract(t * 3.2)); vec3 st = mix(vec3(.26, .18, .09), vec3(.42, .31, .17), h1(vec2(floor(u * 1.1 + .5 * mod(r, 2.)), r))) * (.55 + .6 * jt) * exp(-t * .28); float b = step(.12, t) * step(t, .34) + step(1.30, t) * step(t, 1.46), rv = smoothstep(.10, .05, length(vec2(fract(u * 2.) - .5, (t - .23) * 2.))); return mix(st, vec3(.78, .50, .17) * (.8 + .5 * rv), b) * l + vec3(.55, .30, .08) * .10 * t; }
vec3 deepC(vec2 p, vec3 v) {
  vec2 d = v.xz / max(.25, -v.y); float fw = fwidth(p.x), f = fb(p * .16 + d * 2. + vec2(uT * .012, 0.)), g = fb(p * .42 + f * 2. - uT * .02); vec3 c = mix(vec3(.040, .022, .012), vec3(.42, .22, .07), pow(f * .6 + g * .45, 2.2) * 1.5);
#ifndef LITE
  { vec2 q = (p + d * 15.) * .115 + 3.7, i = floor(q), o = fract(q) - .5; float h = h1(i); vec2 cg = cog(o, .40 + .06 * h, floor(16. + 10. * h), uT * (.06 + .05 * h) * (mod(i.x + i.y, 2.) * 2. - 1.), fw * .115 + .006); c = mix(c, vec3(.20, .115, .045) * (.35 + .5 * cg.y), cg.x * .8); }
#endif
  { vec2 q = (p + d * 6.) * .16, i = floor(q), o = fract(q) - .5; float h = h1(i + 9.); vec2 cg = cog(o, .38 + .08 * h, floor(14. + 8. * h), uT * (.10 + .08 * h) * (mod(i.x + i.y, 2.) * 2. - 1.), fw * .16 + .003); c = mix(c, mix(vec3(.46, .28, .10), vec3(.16, .34, .29), step(.6, h)) * (.30 + .75 * cg.y), cg.x * .92); }
  float sg = h1(floor(p * 4. + vec2(0., uT * 1.2))); return c + vec3(1., .72, .32) * step(.985, sg) * .5; }` },
  64: { depth: 3.6, gl: `
/** 256 용의 뼈대(map.ts bydSol 과 같은 식). x 가장자리까지, y 가운데에서 옆으로(-1..1), z 어느 뼈인지(0 둘레 1 등뼈 2 갈비), w 뼈를 따라간 길이 */
vec4 bone(vec2 p, out vec2 sd) {
  vec2 d = p - uC.xy; float e = max(length(d / uC.zw), 1e-4), g = max(length(d / (uC.zw * uC.zw)) / e, 1e-5), o = (e - 1.) / g; vec4 b = vec4(uR.x - abs(o), o / uR.x, 0., atan(d.y / uC.w, d.x / uC.z) * 26.); sd = normalize(d / (uC.zw * uC.zw));
  if (e < 1.03) { float cs = .30588 * cos(d.x / 8.5), k = length(vec2(1., cs)), l = (d.y - 2.6 * sin(d.x / 8.5)) / k; if (uR.y - abs(l) > b.x) { b = vec4(uR.y - abs(l), l / uR.y, 1., p.x); sd = normalize(vec2(-cs, 1.)); }
    float u = d.x + ${BYD.bend} * d.y * d.y, i = clamp(floor(u / uR.w + .5), -4., 4.), q = 2. * ${BYD.bend} * d.y, kk = length(vec2(1., q)), m = (u - i * uR.w) / kk; if (uR.z - abs(m) > b.x) { b = vec4(uR.z - abs(m), m / uR.z, 2., d.y + i * 7.); sd = normalize(vec2(1., q)); } }
  return b; }
float sol(vec2 p) { vec2 sd; return max(bone(p, sd).x, 11.6 - distance(p, uA)) + (vn(p * 1.9) - .5) * .30 + (vn(p * 6.) - .5) * .08; }
/** 겹친 비늘: x 밝기, y 번호 */
vec2 scal(vec2 q) { for (int j = 1; j >= -1; j--) { float r = floor(q.y) + float(j), h = .5 * mod(r, 2.), cx = floor(q.x - h) + .5 + h; float d = length(vec2(q.x - cx, (q.y - r) * .8)); if (d < .62) return vec2(smoothstep(.62, .50, d) * (.55 + .45 * smoothstep(-.1, .55, q.y - r)), h1(vec2(cx, r))); } return vec2(.1, .5); }
vec3 floorC(vec2 p, vec4 m, float s) {
  vec2 sd; vec4 b = bone(p, sd); float w = fwidth(p.x), R = distance(p, uA), A = atan(p.x - uA.x, uA.y - p.y), inA = smoothstep(11.75, 11.45, R), l = b.y, t = b.w; vec2 along = vec2(sd.y, -sd.x);
  // 뼈: 결, 금, 닳은 자국
  float gr = vn(vec2(t * .7, l * 9.) + 3.) * .6 + vn(vec2(t * 2.1, l * 21.)) * .4, big = fb(p * .32), sp = fb(p * 2.6); vec3 cv = cellv(vec2(t * .42, l * 1.5 + floor(t * .11) * 3.)); float cr = smoothstep(.0, .03 + w * .6, cv.x);
  vec3 col = mix(vec3(.34, .27, .165), vec3(.66, .57, .40), clamp(gr * .8 + big * .45 - .1, 0., 1.)) * (.74 + .42 * sp); col = mix(col, vec3(.20, .24, .17), smoothstep(.52, .80, big + .2 * sp) * .55); col *= mix(.45, 1., cr); gR = .72 - .14 * gr; gM = .0; gN = normalize(vec3(sd.x * l * .62, 1., sd.y * l * .62) + vec3((gr - .5) * .16 * sd.x, 0., (gr - .5) * .16 * sd.y));
  // 등뼈 마디: 볼록한 통과 이음새의 혼불
  if (b.z > .5 && b.z < 1.5) { float q = t / 2.7 + .12 * sin(l * 2.6), f = abs(fract(q) - .5) * 2., seam = smoothstep(.80, .96, f); gN = normalize(gN + vec3(along.x, 0., along.y) * (fract(q) - .5) * .55); col *= 1. - .62 * seam; float rg = smoothstep(.16, .06, abs(l)) * smoothstep(.75, .4, f); col = mix(col, vec3(.74, .66, .48), rg * .6); gE += vec3(.10, .72, .46) * smoothstep(.90, .985, f) * smoothstep(1., .4, abs(l)) * (.55 + .25 * sin(uT * 1.4 + q * 2.)); }
  // 갈비 뿌리와 끝의 마디
  if (b.z > 1.5) { float j = smoothstep(.10, .0, abs(fract(t / 4.6) - .5)); col *= 1. - .28 * j; }
  // 남은 비늘 가죽
  float hide = smoothstep(.56, .64, fb(p * .17 + 31.) + .10 * vn(p * 1.9)) * (1. - inA); if (hide > .01) { vec2 sc = scal(p * vec2(1.25, 1.5)); vec3 hc = mix(vec3(.045, .11, .085), vec3(.12, .24, .17), sc.y) * (.35 + .95 * sc.x); col = mix(col, hc, hide); gR = mix(gR, .42, hide); gM = mix(gM, .15, hide); gN = normalize(mix(gN, vec3((sc.y - .5) * .3, 1., (sc.x - .5) * .35), hide * .7)); }
  // 보스 광장: 비늘 고리에 둘러싸인 용의 눈
  if (inA > .01) { vec2 q = p - uA; float n = 30., rr = R * 1.15; vec2 sc = scal(vec2(A / 6.2831853 * n, -rr)); vec3 a = mix(vec3(.05, .10, .085), vec3(.13, .21, .16), sc.y) * (.35 + .9 * sc.x); gN = mix(gN, normalize(vec3((sc.y - .5) * .25, 1., (sc.x - .5) * .25)), inA); float ro = .45, me = .15;
    float ir = smoothstep(7.5, 7.2, R), fi = vn(vec2(A * 17., R * .55)) * .6 + vn(vec2(A * 41., R * 1.3)) * .4, slit = 1.35 * sqrt(max(0., 1. - q.y * q.y / 43.6)), pu = smoothstep(slit + .10 + w, slit - .06, abs(q.x)) * step(abs(q.y), 6.6), rim = smoothstep(.55, .0, abs(abs(q.x) - slit - .12)) * step(abs(q.y), 6.4) * ir;
    vec3 ic = mix(vec3(.03, .15, .11), vec3(.30, .40, .16), smoothstep(1.2, 6.8, R) * .55 + .5 * fi - .1) * (.55 + .75 * fi); a = mix(a, ic, ir); a = mix(a, vec3(.006, .012, .012), pu); ro = mix(ro, .22, ir); a *= 1. - .55 * smoothstep(.35, .0, abs(R - 7.35)); gN = mix(gN, normalize(vec3(q.x * .03, 1., q.y * .03)), ir);
    gE += (vec3(.10, .62, .40) * (rim * .50 + ir * (1. - pu) * smoothstep(.62, .95, fi) * .20) * (.85 + .15 * sin(uT * 1.1))) * inA; float br = max(smoothstep(.13 + w, .07, abs(R - 7.55)), max(smoothstep(.16 + w, .10, abs(R - 11.05)), smoothstep(.07 + w, .03, abs(R - 10.55)))); float tick = abs(fract(A * 24. / 6.2831853 + .5) - .5) * R * .2618; br = max(br, step(10.55, R) * step(R, 11.05) * smoothstep(.10 + w, .05, tick)); a = mix(a, vec3(.62, .43, .16), br); me = mix(me, .82, br); ro = mix(ro, .36, br); col = mix(col, a, inA); gR = mix(gR, ro, inA); gM = mix(gM, me, inA); }
  col *= 1. - .5 * smoothstep(0., .9, m.b); float lip = smoothstep(.34, .06, s); col = mix(col, col * vec3(.45, .50, .44), lip); gE += vec3(.05, .42, .28) * lip * .22; return col; }
vec3 wallC(vec2 q, float t, vec3 n) { float l = .38 + .62 * max(0., dot(n, normalize(vec3(.5, .4, .75)))), u = q.x * .8 - q.y * .6, g = vn(vec2(u * 7., t * 1.3)) * .6 + vn(vec2(u * 17., t * 2.6)) * .4, v = smoothstep(.0, .5, abs(fract(u * .42 + .2 * sin(t * 1.7)) - .5) * 2.); vec3 st = mix(vec3(.20, .165, .10), vec3(.52, .44, .30), g) * (.45 + .65 * v) * exp(-t * .30); return st * l + vec3(.04, .42, .28) * (.03 + .075 * t * t * .5); }
vec3 deepC(vec2 p, vec3 v) {
  vec2 d = v.xz / max(.25, -v.y), q = p * .15 + d * 1.6; float f = fb(q + vec2(uT * .018, -uT * .010)), g = fb(q * 2.3 + f * 2.6 - vec2(uT * .035, 0.)), h = pow(clamp(f * .75 + g * .5, 0., 1.), 2.4); vec3 c = mix(vec3(.004, .022, .020), vec3(.030, .34, .235), h * 1.5); c += vec3(.20, .80, .52) * pow(smoothstep(.56, .86, g), 2.) * .30;
  { vec2 s = (p + d * 9.) * vec2(.42, .30) + vec2(0., uT * .16), i = floor(s), o = fract(s) - .5; float k = h1(i), y = o.y + .34; o.x += .10 * sin(uT * 1.3 + k * 40. + y * 7.); float b = step(.80, k) * (exp(-dot(vec2(o.x, o.y + .30), vec2(o.x, o.y + .30)) * 160.) + .55 * smoothstep(.060 * (1. - y), .0, abs(o.x)) * step(0., y) * smoothstep(.72, .0, y)); c += vec3(.42, 1., .74) * b * .7; }
#ifndef LITE
  { vec2 s = (p + d * 17.) * .085 + 5.3, o = vec2(s.x + .35 * sin(s.y * 2.), s.y); float r = abs(fract(o.x) - .5), z = smoothstep(.085, .04, abs(r - .18 - .06 * sin(s.y * 5.))); c *= 1. - .42 * z * smoothstep(.35, .7, f); }
#endif
  return c; }` },
};
/** 바닥 판 하나의 재질 */
export function groundSkin(z: number, y0: number, y1: number, boss: string, lite: boolean, time: { value: number }) {
  const t = new THREE.DataTexture(tileMask(y0, y1), W, y1 - y0); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const D = Array.from({ length: 7 }, (_, i) => { const d = HI_DISC[i] ?? [HI_SPOT.ordion.x, HI_SPOT.ordion.y, 11.5]; return V(d[0], d[1], d[2]); }), U = { tM: { value: t }, uB: { value: new THREE.Vector4(0, y0, W, y1 - y0) }, uT: time, uA: { value: new THREE.Vector2(HI_SPOT[boss].x, HI_SPOT[boss].y) }, uD: { value: D }, uC: { value: z === 64 ? new THREE.Vector4(BYD.x, BYD.y, BYD.a, BYD.b) : new THREE.Vector4(CHR.x, CHR.y, CHR.k, CHR.hub) }, uR: { value: z === 64 ? new THREE.Vector4(BYD.rail, BYD.spine, BYD.rib, BYD.gap) : new THREE.Vector4(...CHR.rings[0], ...CHR.rings[1]) } }, { depth, gl } = ZGL[z];
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .1 }); if (lite) m.defines = { ...m.defines, LITE: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON + gl)
      .replace('#include <map_fragment>', `
  { vec2 p = vW.xz; float s = sol(p); vec4 tl = tile(p); vec3 v = normalize(vW - cameraPosition); gE = vec3(0.); gN = vec3(0., 1., 0.); gR = 1.; gM = 0.;
    if (s > 0.) diffuseColor.rgb = floorC(p, tl, s);
    else { vec2 d = v.xz / max(.2, -v.y); float t = 0., hit = -1., st = ${depth.toFixed(2)} / float(STEPS); for (int i = 0; i < STEPS; i++) { t += st; if (sol(p + d * t) > 0.) { hit = t; break; } }
      if (hit > 0.) { float a = hit - st, b = hit; for (int i = 0; i < 4; i++) { float c = (a + b) * .5; if (sol(p + d * c) > 0.) b = c; else a = c; } vec2 q = p + d * b; float m0 = tile(q).r; vec3 n = normalize(vec3(m0 - tile(q + vec2(.7, 0.)).r + tile(q - vec2(.7, 0.)).r - m0, .02, m0 - tile(q + vec2(0., .7)).r + tile(q - vec2(0., .7)).r - m0)); gE = wallC(q, b, n); }
      else gE = deepC(p + d * ${depth.toFixed(2)}, v);
      diffuseColor.rgb = vec3(0.); } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;');
  }; m.customProgramCacheKey = () => 'hiland' + z; return m;
}

// ── 기념물: 막힌 칸마다 하나
const C = (h: number, k = 1) => new THREE.Color(h).multiplyScalar(k), STONE = 0, METAL = 2, GLOW = 3;
/** 끊어진 검은 고리 문: 안쪽 테가 빛남 */
function gate(seed: number) { const m = new Kit(), R = .78, P = (a: number, r = R, z = 0) => V(Math.sin(a) * r, 1.12 + Math.cos(a) * r, z), a0 = .5 + seed * .35, a1 = a0 + 5.1; m.pipe(STONE, Array.from({ length: 34 }, (_, i) => P(a0 + (a1 - a0) * i / 33)), u => .13 * Math.min(1, .35 + 6 * Math.min(u, 1 - u)), C(0x4a4260, .55), 60, 6); m.pipe(GLOW, Array.from({ length: 34 }, (_, i) => P(a0 + .1 + (a1 - a0 - .2) * i / 33, R - .125)), .016, C(0xffffff, 1.1), 60, 5);
  for (let i = 0; i < 9; i++) { const a = a0 + (a1 - a0) * (i + .5) / 9, d = V(Math.sin(a), Math.cos(a), 0); m.pipe(STONE, [P(a, R + .08), P(a, R + .2).add(V(0, 0, .02)), P(a, R + (i % 3 ? .3 : .5))], u => .06 * (1 - .95 * u), C(0x5c5078, .7), 5, 5); void d; }
  for (let i = 0; i < 7; i++) { const a = i * .9 + seed, r = .3 + .16 * (i % 3); m.box(STONE, 0, V(Math.cos(a) * r, .1, Math.sin(a) * r * .8), V(.15, .16, .12), C(0x4a4260, .5), .03, a); } return m.done(); }
/** 별의 기둥: 흰 기둥, 금테, 꼭대기에 고리 두른 빛구슬. h 높이(부러진 것은 낮게) */
function column(h: number, whole: boolean) { const m = new Kit(), w = C(0xf2ecdc, 1.05), g = C(0xe8b84c, 1.1); m.lathe(STONE, V(0, 0, 0), [[0, 0], [.42, 0], [.42, .1], [.34, .13], [.34, .22], [.25, .27], [.22, .3], [.2, h * .55], [.185, h - .1], [.2, h - .06], whole ? [.3, h] : [.12, h + .06], [0, h + (whole ? .02 : -.04)]], 20, () => w);
  for (const y of [.12, .29, h * .55, h - .1]) m.pipe(METAL, Array.from({ length: 25 }, (_, i) => { const a = i / 24 * PI * 2, r = y < .2 ? .385 : y < .4 ? .235 : .205; return V(Math.cos(a) * r, y, Math.sin(a) * r); }), .018, g, 30, 6); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; m.pipe(METAL, [V(Math.cos(a) * .213, .34, Math.sin(a) * .213), V(Math.cos(a) * .195, h - .14, Math.sin(a) * .195)], .007, g, 3, 4); }
  if (whole) { const o = V(0, h + .36, 0); m.pipe(METAL, [V(0, h, 0), V(0, h + .16, 0)], u => .09 * (1 - u * .7), g, 4, 8); m.blob(GLOW, o, V(.13, .13, .13), C(0xffffff, 1.2), 18, 12); for (const [t, r] of [[.5, .27], [-.7, .33]]) m.pipe(METAL, Array.from({ length: 31 }, (_, i) => { const a = i / 30 * PI * 2; return V(Math.cos(a) * r, Math.sin(a) * r * Math.sin(t), Math.sin(a) * r * Math.cos(t)).add(o); }), .013, g, 40, 5); } else for (let i = 0; i < 5; i++) { const a = i * 1.3; m.box(STONE, 0, V(Math.cos(a) * .55, .06, Math.sin(a) * .5), V(.09, .07, .07), w, .02, a); } return m.done(); }
// 243 크로노 루인스: 부서진 시계탑, 모래에 묻힌 톱니바퀴, 모래시계
const SAN = C(0xb08a50, .95), BRS = C(0xd89a3c, 1.05), PAT = C(0x4c9c84, .9);
/** 시계판 하나(가운데 c, 앞이 +z): 테, 눈금 열둘, 빛나는 두 바늘 */
function dial(m: Kit, c: THREE.Vector3, R: number, a1: number, a2: number, cut = 0) { const P = (a: number, r: number, z = 0) => V(Math.sin(a) * r, Math.cos(a) * r, z).add(c), a0 = cut ? .9 : 0, n = 36; m.pipe(METAL, Array.from({ length: n + 1 }, (_, i) => P(a0 + (PI * 2 - cut) * i / n, R)), .05, BRS, 60, 7); m.pipe(METAL, Array.from({ length: n + 1 }, (_, i) => P(a0 + (PI * 2 - cut) * i / n, R * .78)), .014, BRS, 60, 5); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; if (cut && a < a0) continue; m.pipe(GLOW, [P(a, R * .82, .02), P(a, R * .94, .02)], i % 3 ? .012 : .022, C(0xffffff, .9), 3, 5); } for (const [a, l, w] of [[a1, .7, .028], [a2, .46, .038]]) m.pipe(GLOW, [P(a, 0, .05), P(a, R * l * .6, .05), P(a, R * l, .05)], u => w * (1.2 - u), C(0xffffff, 1.1), 5, 5); m.blob(METAL, c.clone().add(V(0, 0, .05)), V(.055, .055, .04), BRS, 10, 7); }
/** 부서진 시계탑. whole: 지붕까지 선 것 */
function clock(whole: boolean, seed: number) { const m = new Kit(), h = whole ? 2.1 : 1.25; m.box(STONE, 0, V(0, .12, 0), V(.46, .12, .46), SAN, .03, 0); m.box(STONE, 0, V(0, .30, 0), V(.38, .07, .38), SAN, .02, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) { const y = h * (whole ? .5 : .32 + .2 * hash(x + z * 2 + 9, 40 + seed * 10 | 0)); m.box(STONE, 0, V(x * .25, .36 + y, z * .25), V(.09, y, .09), SAN, .02, 0); m.box(METAL, 0, V(x * .25, .36 + y * 1.1, z * .25), V(.105, .025, .105), BRS, .008, 0); }
  m.box(STONE, 0, V(0, .36 + h * .22, 0), V(.22, h * .22, .22), C(0x7c6038, .8), .02, 0); for (const y of [.55, .9]) if (y < h * .5) m.box(METAL, 0, V(0, y, 0), V(.24, .02, .24), PAT, .006, 0);
  const c = V(0, .36 + h * .72, .30); if (whole) m.box(STONE, 0, V(0, c.y, 0), V(.36, .36, .28), SAN, .03, 0); dial(m, c, whole ? .34 : .40, .8 + seed, 3.9 + seed, whole ? 0 : 1.3); if (whole) { dial(m, V(0, c.y, 0).add(V(0, 0, .30)), .34, .8, 3.9); m.box(STONE, 0, V(0, .36 + h * 1.0, 0), V(.44, .05, .36), SAN, .02, 0); m.lathe(METAL, V(0, .36 + h * 1.02, 0), [[.40, 0], [.30, .12], [.16, .34], [.05, .56], [.02, .74], [0, .76]], 4, () => PAT); m.blob(GLOW, V(0, .36 + h * 1.02 + .82, 0), V(.05, .07, .05), C(0xffffff, 1.2), 10, 8); }
  for (let i = 0; i < 6; i++) { const a = i * 1.1 + seed, r = .55 + .12 * (i % 3); m.box(STONE, 0, V(Math.cos(a) * r, .07, Math.sin(a) * r), V(.10, .08, .08), SAN, .02, a); } return m.done(); }
/** 모래에 반쯤 묻힌 톱니바퀴 */
function cogGeo(R: number, n: number, tilt: number, seed: number) { const m = new Kit(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, .12)), P = (a: number, r: number, z = 0) => V(Math.sin(a) * r, Math.cos(a) * r, z).applyQuaternion(q).add(V(0, R * .55, 0)), rg = (r: number, w: number, col: THREE.Color, z = 0) => m.pipe(METAL, Array.from({ length: 41 }, (_, i) => P(i / 40 * PI * 2, r, z)), w, col, 60, 7);
  rg(R * .84, .085, BRS); rg(R * .84, .03, PAT, .09); rg(R * .30, .06, BRS); rg(R * .12, .035, BRS, .05); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; m.pipe(METAL, [P(a, R * .86), P(a, R * .97), P(a, R * 1.06)], u => .085 - .02 * u, i % 4 ? BRS : PAT, 3, 4); } for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + seed; m.pipe(METAL, [P(a, R * .3), P(a, R * .57), P(a, R * .8)], u => .055 + .02 * Math.abs(u - .5), BRS, 4, 6); m.blob(GLOW, P(a + .63, R * .84, .1), V(.028, .028, .028), C(0xffffff, .9), 8, 6); }
  m.lathe(STONE, V(0, 0, 0), [[R * .95, 0], [R * .75, .07], [R * .4, .17], [.12, .22], [0, .23]], 22, () => C(0xc89c5c, .95)); return m.done(); }
/** 큰 모래시계 */
function hourglass() { const m = new Kit(), g = C(0xffffff, .55); for (const [y, r] of [[0, .46], [.1, .40], [1.52, .40], [1.62, .46]]) m.lathe(y === 0 || y > 1.6 ? STONE : METAL, V(0, y, 0), [[0, 0], [r, 0], [r, .09], [r * .9, .11], [0, .11]], 20, () => (y === 0 || y > 1.6 ? SAN : BRS)); for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + .785; m.pipe(METAL, [V(Math.cos(a) * .35, .18, Math.sin(a) * .35), V(Math.cos(a) * .31, .86, Math.sin(a) * .31), V(Math.cos(a) * .35, 1.56, Math.sin(a) * .35)], u => .032 + .016 * Math.sin(u * 25), BRS, 24, 7); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; m.pipe(METAL, Array.from({ length: 13 }, (_, j) => { const v = j / 12, r = .045 + .235 * Math.abs(Math.sin((v - .5) * PI)) ** .75 * (v < .06 || v > .94 ? .8 : 1); return V(Math.cos(a) * r, .24 + v * 1.26, Math.sin(a) * r); }), .008, PAT, 20, 4); } m.lathe(GLOW, V(0, .24, 0), [[.24, 0], [.22, .10], [.12, .26], [.03, .38], [.008, .42], [.008, .62]], 18, () => g); m.lathe(GLOW, V(0, .86, 0), [[.008, 0], [.05, .05], [.15, .16], [.21, .28], [0, .27]], 18, () => g); return m.done(); }
// 256 드래곤 본야드: 솟은 갈비 한 쌍, 땅에 박힌 용 머리뼈, 용을 잡은 큰 칼, 뼈 화로
const BNE = C(0xe0cfa4, .95), BND = C(0x9c845a, .85), HRN = C(0x4a3c30, .9), IRN = C(0x707a74, .8);
/** 뼈 하나: 양 끝이 굵은 줄기 */
const bon = (m: Kit, L: THREE.Vector3[], r: number, col: THREE.Color, tip = false) => m.pipe(STONE, L, u => r * (tip ? 1.05 - .9 * u ** 1.6 : .7 + .42 * Math.abs(2 * u - 1) ** 2.4), col, 22, 9);
function ribs(tall: number, seed: number) { const m = new Kit(); m.lathe(STONE, V(0, 0, 0), [[.62, 0], [.5, .12], [.28, .22], [0, .25]], 18, () => BND); for (const k of [1, -1]) for (let i = 0; i < 3; i++) { const h = tall * (1 - .22 * i) * (.9 + .15 * hash(i + 3, k + 5 + seed * 10 | 0)), z = (i - 1) * .34; bon(m, [V(k * .16, 0, z), V(k * .52, h * .34, z * 1.1), V(k * .56, h * .7, z * 1.15), V(k * .2, h, z * 1.2)], .085 - .012 * i, i % 2 ? BND : BNE, true); }
  for (let i = 0; i < 4; i++) { m.blob(STONE, V(0, .2 + .03 * (i % 2), (i - 1.5) * .27), V(.14, .13, .1), BNE, 12, 8); m.pipe(STONE, [V(0, .3, (i - 1.5) * .27), V(0, .46, (i - 1.5) * .27 - .04), V(0, .58, (i - 1.5) * .27 - .12)], u => .045 * (1 - .9 * u), BND, 6, 6); } m.blob(GLOW, V(0, .42, 0), V(.10, .13, .10), C(0xffffff, 1), 12, 9); return m.done(); }
function headBone() { const m = new Kit(), P = (x: number, y: number, z: number) => V(x, y + .1, z); m.lathe(STONE, V(0, 0, 0), [[.7, 0], [.55, .1], [.3, .17], [0, .19]], 20, () => BND); m.blob(STONE, P(0, .5, -.22), V(.34, .3, .36), BNE, 18, 12, .04); for (const [z, x, y, r] of [[.12, .24, .4, .2], [.38, .19, .34, .165], [.62, .15, .28, .14], [.8, .11, .25, .115]]) m.blob(STONE, P(0, y, z), V(x, r, .22), BNE, 16, 10);
  for (const k of [1, -1]) { bon(m, [P(k * .1, .6, .35), P(k * .24, .66, .1), P(k * .33, .58, -.14)], .075, BNE); bon(m, [P(k * .2, .24, .4), P(k * .35, .28, .08), P(k * .34, .36, -.24)], .07, BND); m.blob(GLOW, P(k * .27, .47, .06), V(.06, .085, .10), C(0xffffff, 1.15), 12, 9); m.pipe(STONE, [P(k * .2, .72, -.3), P(k * .42, 1.0, -.55), P(k * .52, 1.2, -.95), P(k * .36, 1.5, -1.2)], u => .105 * (1 - .94 * u), HRN, 26, 9); m.pipe(STONE, [P(k * .32, .52, -.34), P(k * .52, .6, -.55), P(k * .58, .74, -.8)], u => .06 * (1 - .92 * u), HRN, 14, 7); for (let i = 0; i < 6; i++) { const z = .82 - i * .12, x = .1 + .016 * i; m.pipe(STONE, [P(k * x, .2 + .012 * i, z), P(k * (x + .01), .09, z + .01), P(k * x, -.03, z - .02)], u => .028 * (1 - .92 * u), BNE, 5, 5); } }
  return m.done(); }
function slayer() { const m = new Kit(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.16, .3, -.22)), P = (x: number, y: number, z = 0) => V(x, y, z).applyQuaternion(q); m.lathe(STONE, V(0, 0, 0), [[.55, 0], [.42, .14], [.2, .24], [0, .27]], 16, () => BND); for (const e of [1, -1]) m.pipe(METAL, [P(e * .075, .05), P(e * .085, .7), P(e * .1, 1.5)], .055, IRN, 10, 7); m.pipe(METAL, [P(0, .05), P(0, .8), P(0, 1.52)], .085, IRN, 10, 8); m.pipe(GLOW, [P(0, .3, .085), P(0, .8, .087), P(0, 1.35, .087)], .016, C(0xffffff, .9), 10, 5);
  m.pipe(METAL, [P(-.42, 1.62), P(-.2, 1.54), P(0, 1.55), P(.2, 1.54), P(.42, 1.62)], u => .05 + .02 * Math.abs(u - .5), C(0xd0a048, 1), 14, 8); m.pipe(METAL, [P(0, 1.55), P(0, 2.05)], .04, HRN, 8, 8); m.blob(METAL, P(0, 2.12), V(.075, .075, .075), C(0xd0a048, 1), 12, 9); for (let i = 0; i < 3; i++) m.box(STONE, 0, V(Math.cos(i * 2.2) * .5, .06, Math.sin(i * 2.2) * .5), V(.12, .07, .1), BND, .02, i); return m.done(); }
function pyre() { const m = new Kit(); m.lathe(STONE, V(0, 0, 0), [[.45, 0], [.4, .1], [.2, .16], [.14, .3], [.13, .75], [.2, .86], [.34, .98], [.4, 1.12], [.34, 1.13], [.2, 1.04], [0, 1.02]], 18, i => i > 5 ? BNE : BND); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; m.pipe(STONE, [V(Math.cos(a) * .3, .95, Math.sin(a) * .3), V(Math.cos(a) * .5, 1.15, Math.sin(a) * .5), V(Math.cos(a) * .42, 1.48, Math.sin(a) * .42)], u => .055 * (1 - .92 * u), i % 2 ? HRN : BNE, 12, 7); } for (let i = 0; i < 5; i++) { const a = i * 1.26, r = i ? .12 : 0; m.pipe(GLOW, [V(Math.cos(a) * r, 1.02, Math.sin(a) * r), V(Math.cos(a) * r * 1.5, 1.24, Math.sin(a) * r * 1.5), V(Math.cos(a) * r * .5, 1.5 + (i ? 0 : .2), Math.sin(a) * r * .5)], u => .10 * Math.sin((.15 + .85 * u) * PI), C(0xffffff, 1.1), 10, 7); } return m.done(); }
export const hiGeos = (): Record<string, THREE.BufferGeometry> => ({ gate0: gate(0), gate1: gate(1.6), dark0: clusterGeo(8, 1.9, .2, .36, 21), dark1: clusterGeo(6, 1.3, .17, .34, 33), prism0: clusterGeo(9, 2.6, .27, .42, 41), prism1: clusterGeo(8, 2.0, .23, .42, 52), prism2: clusterGeo(10, 1.5, .2, .46, 63), col0: column(1.9, true), col1: column(1.0, false), col2: column(1.45, true), clk0: clock(true, 0), clk1: clock(false, 1.7), cog0: cogGeo(.95, 14, -.35, 0), cog1: cogGeo(.62, 11, -.7, 1), glass0: hourglass(), rib0: ribs(2.5, 0), rib1: ribs(1.7, 1.3), skl0: headBone(), sly0: slayer(), pyr0: pyre() });
export const hiMon = (z: number, h: number): string => z === 60 ? (h < .22 ? 'gate0' : h < .4 ? 'gate1' : h < .72 ? 'dark0' : 'dark1') : z === 61 ? (h < .4 ? 'prism0' : h < .72 ? 'prism1' : 'prism2') : z === 64 ? (h < .28 ? 'rib0' : h < .46 ? 'rib1' : h < .66 ? 'skl0' : h < .82 ? 'pyr0' : 'sly0') : z === 63 ? (h < .3 ? 'clk0' : h < .5 ? 'clk1' : h < .72 ? 'cog0' : h < .84 ? 'cog1' : 'glass0') : h < .5 ? 'col0' : h < .75 ? 'col2' : 'col1';

export class HiLand3D {
  private g: THREE.Mesh[] = []; private T = { value: 0 }; private lite = false;
  constructor(sc: THREE.Scene, near: Near3D) {
    for (const { z, y0, y1, boss } of HI_LANDS) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W + PAD * 2, y1 - y0 + PAD * 2).rotateX(-PI / 2).translate(W / 2, .012, (y0 + y1) / 2), groundSkin(z, y0, y1, boss, false, this.T)); m.receiveShadow = true; m.frustumCulled = false; m.userData.band = bandOf((y0 + y1) / 2); m.name = 'hiland'; sc.add(m); this.g.push(m); }
    const G = hiGeos(), hs = seeThru(hallSkin(), .55, true), gem = (a: number, b: number, g: number) => seeThru(gemSkin(a, b, g), .55, true), skin: Record<string, THREE.Material> = { gate: hs, col: hs, clk: hs, cog: hs, glass: hs, rib: hs, skl: hs, sly: hs, pyr: hs, dark: gem(0x9a68f0, 0x140c26, .45), prism0: gem(0x86ecff, 0x2c4ca8, .3), prism1: gem(0xff9ce4, 0x5c2c96, .3), prism2: gem(0xffdc9c, 0xa84c68, .3) }, by = new Map<string, [number, number][]>(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), c = new THREE.Color();
    for (const i of blocks) { const x = i % W, y = Math.floor(i / W), z = zoneAt(x, y); if (z < 60) continue; const k = hiMon(z, hash(x, y, 176)), l = by.get(k) ?? []; by.set(k, l); l.push([x, y]); }
    const byBand = new Map<string, [number, number][]>(); for (const [k, L] of by) for (const p of L) { const id = k + '|' + bandOf(p[1]), l = byBand.get(id) ?? []; byBand.set(id, l); l.push(p); }
    for (const [id, L] of byBand) { const [k, b] = id.split('|'), im = new THREE.InstancedMesh(G[k], skin[k] ?? skin[k.slice(0, -1)], L.length), z = zoneAt(L[0][0], L[0][1]); L.forEach(([x, y], i) => { const s = (z === 62 ? 1 : .85 + .45 * hash(x, y, 171)); im.setMatrixAt(i, m4.compose(V(x + .5, 0, y + .5), q.setFromAxisAngle(up, z === 62 ? 0 : k.startsWith('gate') || z >= 63 ? .785 + (hash(x, y, 172) - .5) * .9 : hash(x, y, 172) * 6.28), V(s, s * (z === 62 ? 1 : .85 + .35 * hash(x, y, 173)), s))); im.setColorAt(i, c.setHex(z === 60 ? k.startsWith('gate') ? 0xa860ff : 0xffffff : z === 62 ? 0x9cc0ff : z === 63 ? 0xffb850 : z === 64 ? 0x48f0b0 : 0xffffff)); });
      im.castShadow = im.receiveShadow = true; im.userData.band = +b; im.name = 'land'; near.add('hi', im, L.length); im.count = 0; sc.add(im); }
  }
  setLow(l: boolean) { if (l === this.lite) return; this.lite = l; this.g.forEach((m, i) => { const { z, y0, y1, boss } = HI_LANDS[i]; (m.material as THREE.Material).dispose(); m.material = groundSkin(z, y0, y1, boss, l, this.T); }); }
  update(t: number) { this.T.value = t % 3600; }
}
