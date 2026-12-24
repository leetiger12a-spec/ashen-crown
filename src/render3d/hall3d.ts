// 던전 홀 꾸미기(3D v121): 벽등·깃발·세간 자리, 재질, 홀마다 다른 바닥 무늬. 모양은 hallgeo3d, 색·무늬 표는 halls.
import * as THREE from 'three';
import { map, W, H, Tl, GH, hash, zoneAt, portals } from '../world/map.ts';
import { hole, DEPTHS } from '../world/depths.ts';
import { TOMB } from '../world/tomb.ts';
import { bandOf, rowMarks } from './bands.ts';
import { HALL } from './halls.ts';
import { hallGeos } from './hallgeo3d.ts';
import { Near3D } from './near3d.ts';
import type { Src } from './light3d';
import { chain, seeThru, NOISE, CARVE, BUMP } from './see3d.ts';

const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < W && y < H ? map[y * W + x] : Tl.VD);
/** 홀 안에 홀로 선 벽 칸 → 돌기둥으로 그림 */
export const isPillar = (x: number, y: number) => at(x, y) === Tl.DW && !!HALL[zoneAt(x, y)] && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => at(x + dx, y + dy) === Tl.DF);
export interface HallItem { kind: string; x: number; y: number; ry: number; zone: number }
/** 지하던전 구조물이 차지한 칸: 벽등·세간을 두지 않음 */
const depthTaken = () => { const s = new Set<number>(), put = (p: { x: number; y: number }, r = 0) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) s.add((Math.floor(p.y) + j) * W + Math.floor(p.x) + i); }; for (const f of DEPTHS) { for (const p of [...f.well, ...f.gate, ...f.secret]) put(p, 1); put(f.chest, 1); for (const p of [...f.braz, ...f.spikes, ...f.vents, ...f.pits]) put(p); for (const p of f.props) put(p, p.k === 'bars' ? 0 : 1); } for (const p of TOMB.props) put(p, 1); for (const r of TOMB.rooms) for (const p of r.gate) put(p, 1); for (const p of TOMB.spikes) put(p); return s; };
/** 세간 자리: 카메라가 보는 남쪽·동쪽 벽면에만. 벽등은 6칸마다, 그 사이에 깃발과 세간 */
export function hallItems(): HallItem[] {
  const o: HallItem[] = [], taken = depthTaken();
  for (let y = GH; y < H; y++) for (let x = 0; x < W; x++) {
    const t = at(x, y), h = HALL[zoneAt(x, y)]; if (!h || t !== Tl.DF && t !== Tl.DW) continue;
    if (t === Tl.DW) { if (isPillar(x, y) && hash(x, y, 151) < .6) { const e = hash(x, y, 152) < .4; o.push({ kind: h.lamp, x: x + .5 + (e ? .29 : 0), y: y + .5 + (e ? 0 : .29), ry: e ? Math.PI / 2 : 0, zone: zoneAt(x, y) }); } continue; }
    for (const [dx, dy, ry, u] of [[0, -1, 0, x], [-1, 0, Math.PI / 2, y]] as const) {
      if (at(x + dx, y + dy) !== Tl.DW || isPillar(x + dx, y + dy) || taken.has(y * W + x)) continue; const wide = (n: number) => { for (let k = -n; k <= n; k++) { const q = dx ? [x, y + k] : [x + k, y]; if (at(q[0], q[1]) !== Tl.DF || at(q[0] + dx, q[1] + dy) !== Tl.DW) return false; } return true; };
      const near = portals.some(p => Math.hypot(p.x - x - .5, p.y - y - .5) < 2.6), s = u % 6, put = (kind: string) => o.push({ kind, x: x + .5 + dx * .47, y: y + .5 + dy * .47, ry, zone: zoneAt(x, y) });
      if (s === 3) { if (!h.dim || u % 12 === 3 && hash(x, y, 158) < (zoneAt(x, y) === 54 ? .85 : .6)) put(h.lamp); continue; }
      if (near) continue;
      if (h.flag && s === 0) { put('flag' + h.flag[1]); continue; }
      if (s !== 1 && s !== 5 || hash(x, y, 153) > .62 || (dx ? at(x, y - 1) : at(x - 1, y)) !== Tl.DF) continue;
      const L = h.fit.filter(f => f[0] !== 'tomb' && f[0] !== 'root' ? wide(0) : s === 1 && wide(1)), sum = L.reduce((a, f) => a + f[1], 0); let r = hash(x, y, 154) * sum; for (const [k, w] of L) { if ((r -= w) < 0) { put(k); break; } }
    }
  }
  return o;
}
const uT = { value: 0 };
/** 세간 재질: 정점 종류로 돌·나무·쇠·천·가죽·빛·불꽃을 한 번에. 자리 색(instanceColor)은 천·빛에만 */
/** tint: 몸 전체를 묶음 색으로 물들임(야외 바위) */
export function hallSkin(tint = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
  chain(m, tint ? 'hallt' : 'hall', s => {
    s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK; varying vec2 vK; varying vec3 vO; varying vec3 vSd; varying vec3 vTh; uniform float uT;')
      .replace('#include <color_vertex>', `#include <color_vertex>
  vTh = vec3(1.);
  #ifdef USE_COLOR
  vColor.rgb = color.rgb;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vTh = instanceColor.rgb;${tint ? ' vColor.rgb *= vTh;' : ''}
  #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vK = aK; vO = position; vSd = vec3(0.);
  #ifdef USE_INSTANCING
  vSd = instanceMatrix[3].xyz;
  #endif
  if (aK.y > 3.5 && aK.y < 4.5) transformed.z += .018 * sin(uT * 1.1 + position.y * 2.4 + vSd.x) * (2. - position.y);
  if (aK.y > 4.5 && aK.y < 5.5) { float w = sin(uT * 9. + vSd.x * 5. + position.y * 26.) * .5 + sin(uT * 17. + vSd.z * 3. + position.y * 11.) * .5; transformed.x += w * .012 * (1.3 - color.r) * 2.; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vK; varying vec3 vO; varying vec3 vSd; varying vec3 vTh; uniform float uT; float gH, kM, kR, kF; vec3 kE; vec2 gD;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { gH = 0.; kF = 0.; kM = 0.; kR = .85; kE = vec3(0.); float k = floor(vK.y + .5), px = length(fwidth(vO)), fm = 1. - smoothstep(.003, .012, px); vec3 p = vO + vSd * 1.7;
    if (k < .5) { float a = n3(p * 7.) * .6 + n3(p * 19.) * .4, g = n3(p * 70.), c = abs(n3(p * vec3(6., 4.5, 6.) + 3.) - .5), on = smoothstep(.55, .66, n3(p * 2.1)); diffuseColor.rgb *= vec3(.5, .485, .46) * (.72 + .5 * a) * (.88 + .24 * g) * mix(1., .6 + .4 * smoothstep(.0, .03 + px * 4., c), on); diffuseColor.rgb *= .6 + .4 * smoothstep(-.02, .3, vO.y); gH = (a * .006 + g * .0016) * fm; }
    else if (k < 1.5) { vec3 q = vK.x < .5 ? vO.yzx : vK.x < 1.5 ? vO.xzy : vO.xyz; float g = n3(vec3(q.xy * 55. + n3(vO * 5.) * 3., q.z * 5.) + vSd), b = n3(vec3(q.xy * 14., q.z * 2.) + vSd); g = mix(.5, g, fm); diffuseColor.rgb *= (.6 + .55 * g) * (.7 + .5 * b); gH = g * .0022 * fm; }
    else if (k < 2.5) { float a = n3(p * 11.), g = n3(p * 60.); diffuseColor.rgb *= (.62 + .55 * a) * (.9 + .2 * g); kM = .3; kR = .32 + .3 * a; gH = g * .0007 * fm; }
    else if (k < 3.5) { float a = .75 + .25 * sin(uT * 1.6 + vSd.x + vSd.z * .7 + vO.y * 4.); kE = vTh * vColor.rgb * 1.35 * a; diffuseColor.rgb = vTh * .35; kR = .3; }
    else if (k < 4.5) { float a = n3(p * 6.), wv = mix(.5, .5 + .25 * sin(vO.x * 620.) + .25 * sin(vO.y * 620.), 1. - smoothstep(.001, .004, px)); diffuseColor.rgb *= vTh * 2.1 * (.72 + .4 * a) * (.86 + .28 * wv); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .55, smoothstep(1.0, .66, vO.y) * n3(p * 13.)); kR = .95; kE = diffuseColor.rgb * .1; }
    else if (k < 5.5) { float u = clamp((1.3 - vColor.r) / .75, 0., 1.), fl = .85 + .15 * sin(uT * 13. + vSd.x * 7.); vec3 hot = mix(vTh * 1.1 + .55, vTh, .35); kE = mix(hot * 1.9, vTh * vTh * 1.2, smoothstep(.1, .95, u)) * fl; diffuseColor.rgb = vec3(0.); }
    else if (k > 9.5) { float u = clamp((1.3 - vColor.r) / .75, 0., 1.), fl = .85 + .15 * sin(uT * 13. + vSd.x * 7. + vO.x * 5.); vec3 F = vec3(1., .32, .045); kE = mix(mix(F * 1.1 + .4, F, .4) * 1.7, F * F * 1.2, smoothstep(.1, .95, u)) * fl; diffuseColor.rgb = vec3(0.); }
    else if (k > 8.5) { vec3 q = p + vec3(0., uT * .55, uT * .02); float a = n3(q * 6.), b = n3(q * 17. + a * 2.), h = clamp(vColor.r + (a - .5) * .75 + (b - .5) * .35, 0., 1.2); vec3 L = mix(vec3(.07, .003, .001), vec3(.85, .1, .006), smoothstep(.12, .55, h)); kE = mix(L, vec3(1.2, .5, .07), smoothstep(.6, 1.1, h)) * vTh; diffuseColor.rgb = vec3(.03, .02, .018); kR = .7; }
    else if (k > 7.5) { float a = n3(p * 9.), g = n3(p * 46.), s = n3(p * vec3(26., 5., 26.)); diffuseColor.rgb *= (.62 + .5 * a) * (.84 + .32 * g) * mix(1., .8 + .4 * s, .5); kR = .42 + .3 * g; kF = .3; gH = (a * .003 + g * .0011) * fm; }
    else if (k > 6.5) { float a = n3(p * 2.6), b = n3(p * 8.5 + 4.), c = abs(n3(p * vec3(5., 3.2, 5.) + 9.) - .5), cr = 1. - smoothstep(.0, .025 + px * 5., c); diffuseColor.rgb *= mix(vec3(.34, .52, .7), vec3(1.02, 1.08, 1.1), smoothstep(.3, .75, a * .6 + b * .4)) ; diffuseColor.rgb += cr * .22 * fm; kR = .1 + .22 * b; kF = 1.; gH = b * .0035 * fm; }
    else { float a = n3(p * 23.), g = n3(p * 90.); diffuseColor.rgb *= (.7 + .45 * a) * (.9 + .2 * g); kR = .6; gH = g * .0008 * fm; } }`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kR;')
      .replace('#include <normal_fragment_maps>', '  gD = vec2(dFdx(gH), dFdy(gH));\n' + CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (kF > 0.) { float f = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.); kE += kF > .5 ? vec3(.16, .34, .5) * f * .7 + diffuseColor.rgb * .1 : diffuseColor.rgb * (.1 + kF * f); }\n  totalEmissiveRadiance += kE;');
  });
  return m;
}
/** 홀 바닥: 다섯 무늬 + 가운뎃줄의 큰 원 무늬(별·고리). 무늬는 계산으로 그림(그림 파일 없음) */
function floorSkin() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  chain(m, 'hallfloor', s => {
    s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aF; attribute vec4 aA; varying vec4 vF; varying vec3 vA; varying float vL; varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vF = aF; vA = aA.rgb; vL = aA.a; vW = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vF; varying vec3 vA; varying float vL; varying vec2 vW; uniform float uT; float gH, kM, kR; vec3 kE;` + NOISE + `
/* 돌 하나: x 줄눈까지 거리(m), y 돌마다 다른 수, z 박음 장식 */
vec3 tileOf(float st, vec2 p) {
  if (st < .5) { vec2 q = vec2(p.x + p.y, p.x - p.y) * .7071 / .86, i = floor(q), f = abs(fract(q) - .5); return vec3((.5 - max(f.x, f.y)) * .86, h3(vec3(i, 1.)) * .35 + .65 * mod(i.x + i.y, 2.), 0.); }
  if (st < 1.5) { float r = floor(p.y / .72); vec2 q = vec2(p.x / 1.5 + .5 * mod(r, 2.) + .2 * h3(vec3(r, 4., 1.)), p.y / .72), f = abs(fract(q) - .5); return vec3(min((.5 - f.x) * 1.5, (.5 - f.y) * .72), h3(vec3(floor(q), 2.)), 0.); }
  if (st < 2.5) { vec2 g = p / .62, r = vec2(1., 1.7320508), a = mod(g, r) - r * .5, b = mod(g - r * .5, r) - r * .5, c = dot(a, a) < dot(b, b) ? a : b, id = g - c; vec2 d = abs(c); return vec3((.5 - max(d.x, dot(d, vec2(.5, .8660254)))) * .62, h3(vec3(floor(id * 4. + .5), 3.)), 0.); }
  if (st < 3.5) { vec2 g = p * 1.75, i = floor(g), f = fract(g); float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); float d = length(o + .15 + .7 * vec2(h3(vec3(i + o, 5.)), h3(vec3(i + o, 6.))) - f); if (d < a) { b = a; a = d; id = h3(vec3(i + o, 7.)); } else b = min(b, d); } return vec3((b - a) * .3, id, 0.); }
  vec2 q = p / 1.3, f = abs(fract(q) - .5), c = .5 - f; float o = (c.x + c.y) * 1.3; if (o < .26) return vec3((.26 - o) * .7, .8, 1.); return vec3(min((o - .26) * .7, min(c.x, c.y) * 1.3), h3(vec3(floor(q), 8.)), 0.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vW, d = fwidth(p); float px = max(d.x, d.y), st = floor(vF.x + .5); vec3 T = tileOf(st, p), P3 = vec3(p.x, 0., p.y); float inl = T.z;
    float big = n3(P3 * .7 + 3.), a = n3(P3 * 5.), g = n3(P3 * 31.), ve = abs(n3(P3 * 2.3 + 1.5 * n3(P3 * 4.) + T.y * 9.) - .5);
    // 큰 원 무늬: 가운뎃줄에 18칸마다
    vec2 c = vec2(mod(p.x - 4., 18.) - 9., p.y - vF.y); float r = length(c), R = 3.5, an = atan(c.y, c.x) / 6.2831853, n = vF.w; if (r < R) {
      float e = R - r, id = .5; T = vec3(e, .2, 0.); inl = 0.;
      if (r > 3.22) { float q = an * 40.; e = min(min(R - r, r - 3.22), (.5 - abs(fract(q) - .5)) * 6.28 * r / 40.); id = mod(floor(q), 2.); inl = .0; }
      else if (r > 3.06) { e = min(3.22 - r, r - 3.06); inl = 1.; }
      else { float q = an * n, f = abs(fract(q) - .5) * 2., tip = mix(1.05, 2.9, f), q2 = an * n + .5, f2 = abs(fract(q2) - .5) * 2., tip2 = mix(.95, 2.1, f2); 
        float s1 = (tip - r) * .42, s2 = (tip2 - r) * .5; if (r < .62) { e = .62 - r; inl = r < .4 ? 1. : 0.; e = min(e, abs(r - .4)); id = .9; }
        else if (s2 > 0.) { e = min(min(s2, r - .62), abs(fract(q2) - .5) * 6.28 * r / n); inl = 0.; id = step(.5, fract(q2)) * .8 + .1; }
        else if (s1 > 0.) { e = min(min(s1, -s2), abs(fract(q) - .5) * 6.28 * r / n); inl = 1.; id = step(.5, fract(q)); }
        else { e = min(-s1, 3.06 - r); id = .35; inl = 0.; } }
      T = vec3(e, id, inl); }
    float w = .012, j = smoothstep(w * .4, w + px * 1.2, T.x), jk = mix(j, .82, smoothstep(.02, .09, px));
    vec3 stn = diffuseColor.rgb * (.66 + .5 * T.y) * (.82 + .3 * a) * (.9 + .2 * g) * (.8 + .4 * big); stn *= mix(1., .72 + .28 * smoothstep(.0, .035, ve), smoothstep(.45, .7, T.y));
    float worn = smoothstep(.5, .75, n3(P3 * 1.3 + 9.) * .7 + a * .3); vec3 met = vA * (.55 + .6 * a) * (inl > .5 ? .7 + .5 * T.y : 1.); inl *= 1. - worn * .75;
    diffuseColor.rgb = mix(stn, met, inl * .85); diffuseColor.rgb *= mix(.34, 1., jk); kM = inl * .6; kR = mix(mix(.52, .82, a * .6 + worn * .4), .36, inl);
    float gl = vF.z * (st > 2.5 && st < 3.5 && r > R ? (1. - jk) * smoothstep(.5, .72, n3(P3 * .55 + 5.)) * .8 : inl * .22) * (.75 + .25 * sin(uT * .9 + p.x * .4 + p.y * .3)); kE = vA * gl;
    gH = (j * .010 + (a * .004 + g * .0015) * (1. - smoothstep(.004, .02, px))) * (1. - smoothstep(.006, .018, px));
    // 용암 웅덩이(막힌 칸): 가장자리는 탄 바위 턱, 안은 굳은 껍질이 떠다니는 쇳물
    if (vL > .001) { float lv = vL + (a - .5) * .34 + (n3(P3 * 11.) - .5) * .1, in1 = smoothstep(.40, .46, lv), rim = smoothstep(.08, .34, lv); float hot = 0., cz = 1.; vec2 fl = p + vec2(uT * .035, -uT * .02);
      // 굳은 껍질 판(두 크기의 갈라진 칸)이 천천히 떠가고, 틈은 붉은빛 → 주황 → 노랑으로 달아오름. 껍질이 얇은 곳은 쇳물이 드러남
      for (int o = 0; o < 2; o++) { vec2 q = fl * (o == 0 ? 1.15 : 3.1) + .55 * vec2(n3(vec3(fl * 1.7, uT * .03)) - .5, n3(vec3(fl * 1.7 + 9., uT * .03)) - .5) * (o == 0 ? 1.6 : 1.); vec2 ip = floor(q), fp = fract(q); float d1 = 9., d2 = 9.; for (int yy = -1; yy <= 1; yy++) for (int xx = -1; xx <= 1; xx++) { vec2 g2 = vec2(float(xx), float(yy)), hh = fract(sin(vec2(dot(ip + g2, vec2(127.1, 311.7)), dot(ip + g2, vec2(269.5, 183.3)))) * 43758.5453), v2 = g2 + .5 + .42 * sin(uT * .12 + hh * 6.283) - fp; float dd = length(v2); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
        float cc = d2 - d1, thin = n3(vec3(fl * .8 + float(o) * 5., uT * .05)), pw = px * (o == 0 ? 1.6 : 4.4), wd = max(pw, o == 0 ? .02 + .26 * pow(smoothstep(.36, .8, thin), 1.6) : .16 * smoothstep(.52, .8, thin)), am = o == 0 ? .45 + .75 * smoothstep(.36, .7, thin) : .55 * smoothstep(.50, .66, thin); hot = max(hot, (1. - smoothstep(0., wd, cc)) * am); if (o == 0) { hot += exp(-cc * 9.) * .16; cz = cc; } }
      { float op = smoothstep(.60, .72, n3(vec3(fl * .55 + 3., uT * .04))), sw = n3(vec3(fl * 2.4 + n3(vec3(fl * 3., uT * .15)) * 1.6, uT * .12)) * .65 + n3(vec3(fl * 8., uT * .2)) * .35; hot = max(hot, op * (.35 + .75 * sw)); } hot = clamp(hot * (.8 + .35 * n3(vec3(fl * 5., uT * .1))) + .25 * smoothstep(.62, .42, lv) * in1, 0., 1.);
      float rope = n3(vec3(fl * 7. + n3(vec3(fl * 3., 1.)) * 3., 2.)); vec3 rock = vec3(.05, .04, .038) * (.6 + a + .5 * g), crust = vec3(.030, .024, .022) * (.55 + 1.2 * rope), lava = mix(vec3(.16, .006, .001), vec3(.95, .15, .008), smoothstep(.12, .6, hot)); lava = mix(lava, vec3(1.25, .56, .09), smoothstep(.72, 1.1, hot)) * smoothstep(.02, .3, hot);
      diffuseColor.rgb = mix(mix(diffuseColor.rgb, rock, rim), crust * (1. - hot), in1); kM *= 1. - rim; kR = mix(kR, mix(.9, .62, in1), rim); kE = mix(kE * (1. - rim), lava, in1) + vec3(.55, .07, .006) * smoothstep(.28, .42, lv) * (1. - in1) * .4; gH = mix(gH, rope * .022 * in1 * (1. - hot) * (1. - smoothstep(.02, .05, px)), in1); gH = mix(gH, (n3(P3 * 9.) * .03) * (1. - in1) * (1. - smoothstep(.02, .05, px)), rim); } }`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kR;')
      .replace('#include <normal_fragment_maps>', BUMP).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE;');
  });
  return m;
}
/** 띠마다 바닥(DF)의 가운뎃줄 */
function middles() { const lo = new Map<number, number>(), hi = new Map<number, number>(); for (let y = GH; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === Tl.DF && HALL[zoneAt(x, y)]) { const z = zoneAt(x, y); if (!lo.has(z)) lo.set(z, y); hi.set(z, y + 1); } return (z: number) => (lo.get(z)! + hi.get(z)!) / 2; }
/** 홀 바닥 칸인지(기둥 밑도 깖) */
export const isHallFloor = (x: number, y: number) => !hole[y * W + x] && !!HALL[zoneAt(x, y)] && (at(x, y) === Tl.DF || at(x, y) === Tl.HS || isPillar(x, y));

export class Hall3D {
  srcs: Src[] = []; near = new Near3D(24);
  constructor(sc: THREE.Scene) {
    const P: number[] = [], C: number[] = [], F: number[] = [], A: number[] = [], I: number[] = [], rm = rowMarks(), mid = middles(), c = new THREE.Color(), b = new THREE.Color(), ac = new THREE.Color();
    for (let y = GH; y < H; y++) for (let x = 0; x < W; x++) {
      if (!x) rm.mark(y, I.length); if (!isHallFloor(x, y)) continue; const z = zoneAt(x, y), h = HALL[z], k = P.length / 3, m = mid(z); b.setHex(h.base); ac.setHex(h.a);
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]]) { let n = 0, lv = 0; if (dx === .5) lv = at(x, y) === Tl.HS ? 1 : 0; else for (const [ex, ey] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { if (!isHallFloor(x + dx + ex, y + dy + ey)) n++; if (at(x + dx + ex, y + dy + ey) === Tl.HS) lv += .25; } c.copy(b).multiplyScalar(1 - n * .15); P.push(x + dx, .012, y + dy); C.push(c.r, c.g, c.b); F.push(h.f, m, h.glow, [8, 6, 6, 5, 12][h.f]); A.push(ac.r, ac.g, ac.b, lv); }
      I.push(k + 4, k + 1, k, k + 4, k + 3, k + 1, k + 4, k + 2, k + 3, k + 4, k, k + 2); if (at(x, y) === Tl.HS && at(x + 1, y) === Tl.HS && hash(x, y, 157) < .3) this.srcs.push({ x: x + 1, y: y + .5, h: .7, c: 0xff5a1a, r: 5, a: .45, night: false, flick: 1 });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 4)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
    const fl = new THREE.Mesh(g, floorSkin()); fl.receiveShadow = true; fl.frustumCulled = false; fl.userData.rows = rm.done(I.length); fl.name = 'hallfloor'; sc.add(fl);
    const G = hallGeos(), skin = seeThru(hallSkin(), .55, true), by = new Map<string, HallItem[]>(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const d of hallItems()) { const k = d.kind + '|' + bandOf(d.y), l = by.get(k); if (l) l.push(d); else by.set(k, [d]); }
    for (const [key, L] of by) { const [kind, band] = key.split('|'), lamp = kind === 'flame' || kind === 'gem', im = new THREE.InstancedMesh(G[kind], skin, L.length);
      L.forEach((d, i) => { const h = HALL[d.zone], r = hash(Math.floor(d.x * 3), Math.floor(d.y * 3), 155), k = lamp ? 1 : (kind === 'nest' ? 1.3 : 1) * (.94 + r * .12); im.setMatrixAt(i, m4.compose(p.set(d.x, 0, d.y), q.setFromAxisAngle(up, d.ry), s.set(k, k * (kind === 'obelisk' ? .85 + hash(Math.floor(d.x), Math.floor(d.y), 156) * .3 : 1), k)));
        im.setColorAt(i, c.setHex(kind.startsWith('flag') ? h.flag![0] : h.c));
        const sx = Math.sin(d.ry), sz = Math.cos(d.ry), src = (o: number, hh: number, r2: number, a: number, f: number) => this.srcs.push({ x: d.x + sx * o, y: d.y + sz * o, h: hh, c: h.c, r: r2, a, night: false, flick: f });
        if (lamp) src(.5, kind === 'gem' ? 2.06 : 1.85, 7.5, 1, kind === 'gem' ? 0 : 1); else if (kind === 'candle') src(.45, 1.5, 4.5, .5, 1); });
      im.castShadow = !lamp; im.receiveShadow = true; im.userData.band = +band; im.name = 'hall'; this.near.add(kind, im, L.length); im.count = 0; sc.add(im); }
  }
  update(time: number, px: number, py: number) { uT.value = time; this.near.update(px, py); }
}
