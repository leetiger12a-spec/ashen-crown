// 208 고레벨 사냥터 셋의 땅과 기념물. 바닥은 지역마다 넓은 판 한 장에 셰이더로 그림: 길·바닥·낭떠러지를 지도에서 읽고, 빈칸은 속이 들여다보이게(시선을 따라 내려가며 벽면을 찾음)
//  60 이클립스 웨이스트: 보랏빛 금이 간 검은 유리 / 61 프리즘 캐니언: 면마다 빛깔이 다른 수정 바닥, 빛이 고인 협곡 / 62 스텔라 시타델: 금줄 새긴 남빛 대리석, 발아래 별하늘
import * as THREE from 'three';
import { map, W, H, Tl, hash, zoneAt, G28, G29, G30, HI_SPOT, HI_DISC } from '../world/map.ts';
import { bandOf } from './bands.ts';
import { blocks } from './lands.ts';
import { Kit } from './hallgeo3d.ts';
import { hallSkin } from './hall3d.ts';
import { Near3D } from './near3d.ts';
import { seeThru } from './see3d.ts';
import { clusterGeo, gemSkin } from './themedeco.ts';

export const HI_LANDS: { z: number; y0: number; y1: number; boss: string }[] = [{ z: 60, y0: G28, y1: G29, boss: 'zarveth' }, { z: 61, y0: G29, y1: G30, boss: 'bazelas' }, { z: 62, y0: G30, y1: H, boss: 'ordion' }];
const PAD = 34, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
/** 지도 → 그림 한 장: 빨강 딛는 곳, 초록 길, 파랑 막힌 덩어리 */
export function tileMask(y0: number, y1: number) { const n = y1 - y0, d = new Uint8Array(W * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) { const t = map[(y0 + y) * W + x], i = (y * W + x) * 4; d[i] = t === Tl.VD ? 0 : 255; d[i + 1] = t === Tl.ST ? 255 : 0; d[i + 2] = t === Tl.DW ? 255 : 0; d[i + 3] = 255; } return d; }

const COMMON = `
varying vec3 vW; uniform sampler2D tM; uniform vec4 uB; uniform float uT; uniform vec2 uA; uniform vec3 uD[7];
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
};
/** 바닥 판 하나의 재질 */
export function groundSkin(z: number, y0: number, y1: number, boss: string, lite: boolean, time: { value: number }) {
  const t = new THREE.DataTexture(tileMask(y0, y1), W, y1 - y0); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const D = Array.from({ length: 7 }, (_, i) => { const d = HI_DISC[i] ?? [HI_SPOT.ordion.x, HI_SPOT.ordion.y, 11.5]; return V(d[0], d[1], d[2]); }), U = { tM: { value: t }, uB: { value: new THREE.Vector4(0, y0, W, y1 - y0) }, uT: time, uA: { value: new THREE.Vector2(HI_SPOT[boss].x, HI_SPOT[boss].y) }, uD: { value: D } }, { depth, gl } = ZGL[z];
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
export const hiGeos = (): Record<string, THREE.BufferGeometry> => ({ gate0: gate(0), gate1: gate(1.6), dark0: clusterGeo(8, 1.9, .2, .36, 21), dark1: clusterGeo(6, 1.3, .17, .34, 33), prism0: clusterGeo(9, 2.6, .27, .42, 41), prism1: clusterGeo(8, 2.0, .23, .42, 52), prism2: clusterGeo(10, 1.5, .2, .46, 63), col0: column(1.9, true), col1: column(1.0, false), col2: column(1.45, true) });
export const hiMon = (z: number, h: number): string => z === 60 ? (h < .22 ? 'gate0' : h < .4 ? 'gate1' : h < .72 ? 'dark0' : 'dark1') : z === 61 ? (h < .4 ? 'prism0' : h < .72 ? 'prism1' : 'prism2') : h < .5 ? 'col0' : h < .75 ? 'col2' : 'col1';

export class HiLand3D {
  private g: THREE.Mesh[] = []; private T = { value: 0 }; private lite = false;
  constructor(sc: THREE.Scene, near: Near3D) {
    for (const { z, y0, y1, boss } of HI_LANDS) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W + PAD * 2, y1 - y0 + PAD * 2).rotateX(-PI / 2).translate(W / 2, .012, (y0 + y1) / 2), groundSkin(z, y0, y1, boss, false, this.T)); m.receiveShadow = true; m.frustumCulled = false; m.userData.band = bandOf((y0 + y1) / 2); m.name = 'hiland'; sc.add(m); this.g.push(m); }
    const G = hiGeos(), hs = seeThru(hallSkin(), .55, true), gem = (a: number, b: number, g: number) => seeThru(gemSkin(a, b, g), .55, true), skin: Record<string, THREE.Material> = { gate: hs, col: hs, dark: gem(0x9a68f0, 0x140c26, .45), prism0: gem(0x86ecff, 0x2c4ca8, .3), prism1: gem(0xff9ce4, 0x5c2c96, .3), prism2: gem(0xffdc9c, 0xa84c68, .3) }, by = new Map<string, [number, number][]>(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), c = new THREE.Color();
    for (const i of blocks) { const x = i % W, y = Math.floor(i / W), z = zoneAt(x, y); if (z < 60) continue; const k = hiMon(z, hash(x, y, 176)), l = by.get(k) ?? []; by.set(k, l); l.push([x, y]); }
    const byBand = new Map<string, [number, number][]>(); for (const [k, L] of by) for (const p of L) { const id = k + '|' + bandOf(p[1]), l = byBand.get(id) ?? []; byBand.set(id, l); l.push(p); }
    for (const [id, L] of byBand) { const [k, b] = id.split('|'), im = new THREE.InstancedMesh(G[k], skin[k] ?? skin[k.slice(0, -1)], L.length), z = zoneAt(L[0][0], L[0][1]); L.forEach(([x, y], i) => { const s = (z === 62 ? 1 : .85 + .45 * hash(x, y, 171)); im.setMatrixAt(i, m4.compose(V(x + .5, 0, y + .5), q.setFromAxisAngle(up, z === 62 ? 0 : k.startsWith('gate') ? .785 + (hash(x, y, 172) - .5) * .9 : hash(x, y, 172) * 6.28), V(s, s * (z === 62 ? 1 : .85 + .35 * hash(x, y, 173)), s))); im.setColorAt(i, c.setHex(z === 60 ? k.startsWith('gate') ? 0xa860ff : 0xffffff : z === 62 ? 0x9cc0ff : 0xffffff)); });
      im.castShadow = im.receiveShadow = true; im.userData.band = +b; im.name = 'land'; near.add('hi', im, L.length); im.count = 0; sc.add(im); }
  }
  setLow(l: boolean) { if (l === this.lite) return; this.lite = l; this.g.forEach((m, i) => { const { z, y0, y1, boss } = HI_LANDS[i]; (m.material as THREE.Material).dispose(); m.material = groundSkin(z, y0, y1, boss, l, this.T); }); }
  update(t: number) { this.T.value = t % 3600; }
}
