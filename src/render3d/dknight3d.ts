// 흑기사(3D v71, 코드로 만든 몬스터 5호): 코드 기사의 판금 몸에 눈구멍만 빛나는 통투구, 어깨·무릎 가시, 가슴의 갈라진 빛, 톱니 난 칼과 방패.
// 투구 장식은 셋(뿔·왕관·볏)을 다 만들어 두고 종마다 하나만 그림(dknightGeoOf). 갑옷·장식·천·빛 색도 종마다 다름.
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, plateBody, rigOf, shieldGeo, GRIP, J, PALM, bell, type Mt, type W } from './knight3d.ts';

/** 종류: 기사 것(0 강철 1 금 2 천 3 가죽·사슬 5 어둠 6 문장)에 더해 8 빛, 10 뿔, 11 왕관, 12 볏(투구 장식) */
const STEEL: Mt = [0xb4bac4, .62, .42, 0], DARK: Mt = [0x7a818d, .62, .48, 0], BLACK: Mt = [0x050506, 0, 1, 5], LIGHT: Mt = [0xffffff, 0, .4, 8], HORN: Mt = [0x4a4038, .1, .5, 10], CROWN: Mt = [0xffffff, .7, .38, 11], FIN: Mt = [0xb4bac4, .7, .38, 12], GOLD: Mt = [0xb88a3c, .7, .42, 1];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), H: W = [['head', 1]], hc = .022;
const spike = (F: Forge, a: THREE.Vector3, b: THREE.Vector3, r: number, w: W, m = DARK) => F.tube([a, a.clone().lerp(b, .5).add(V(0, .008, 0)), b], u => r * (1 - .95 * u), m, w, 4, 7);

function head(F: Forge) {
  const up = (y: number) => [V(0, y, hc), V(0, y + 1, hc)] as const, keel = (th: number) => 1 + .14 * bell(th, 0, .22);
  F.ball([0, 2.0, hc], [.105, .13, .118], BLACK, H, { seg: 16 });
  F.turn(...up(0), [[1.862, .104], [1.875, .117], [1.93, .124], [1.985, .127], [1.992, .118]], STEEL, H, { k: 1.12, seg: 40, f: keel, rim: [.25], rw: .005 });
  F.turn(...up(0), [[1.985, .126], [2.03, .127]], STEEL, H, { k: 1.12, seg: 26, arc: [1.3, Math.PI * 2 - 1.3] });
  F.turn(...up(0), [[2.02, .119], [2.026, .129], [2.07, .128], [2.115, .113], [2.15, .084], [2.172, .045], [2.182, .001]], STEEL, H, { k: 1.12, seg: 40, f: keel });
  F.turn(...up(0), [[2.024, .13], [2.03, .136], [2.05, .136], [2.056, .13]], GOLD, H, { k: 1.13, seg: 36, f: keel });
  F.tube([V(0, 1.87, .178), V(0, 1.94, .184), V(0, 2.02, .186), V(0, 2.1, .164), V(0, 2.16, .1)], () => .0085, GOLD, H, 12, 6);
  for (const k of [1, -1]) {
    F.ball([k * .048, 2.007, hc + .117], [.033, .0085, .013], LIGHT, H, { seg: 10, rot: [0, k * .42, k * .16] });
    for (let i = 0; i < 5; i++) { const th = k * (.3 + i * .15), y = 1.922, r = .1245 * keel(th); F.ball([Math.sin(th) * r, y, hc + Math.cos(th) * r * 1.12], [.0062, .027, .0062], BLACK, H, { seg: 6 }); }
    // 뿔: 옆으로 나와 앞위로 휨
    F.tube([V(k * .1, 2.08, .02), V(k * .19, 2.11, .0), V(k * .27, 2.19, .02), V(k * .285, 2.31, .07), V(k * .23, 2.41, .12)], u => .04 * (1 - .94 * u) * (1 + .06 * Math.sin(u * 70)), HORN, H, 22, 10); F.turn(V(k * .095, 2.078, .02), V(k * .19, 2.108, .0), [[0, .046], [.008, .052], [.028, .05], [.034, .04]], [0xb88a3c, .7, .42, 10], H, { seg: 14 });
  }
  // 왕관: 뾰족한 살 8개
  F.turn(...up(0), [[2.072, .124], [2.076, .137], [2.104, .136], [2.108, .12]], CROWN, H, { k: 1.13, seg: 36 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, h = i ? (i % 2 ? .075 : .125) : .16; F.grid((u, v) => { const t = (1 - v) ** 1.3, th = a + (u - .5) * .72 * t, r = .1355 + .05 * v * v; return V(Math.sin(th) * r, 2.1 + v * h, hc + Math.cos(th) * r * 1.13); }, 4, 5, false, CROWN, H); if (i % 2 === 0) F.ball([Math.sin(a) * .139, 2.092, hc + Math.cos(a) * .157], [.011, .011, .011], [0xffffff, 0, .4, 13], H, { seg: 8 }); }
  // 볏: 정수리 가운데를 따라 뒤로 눕는 가시 다섯(가운데가 가장 큼)
  for (const [a, h] of [[-.42, .09], [.02, .15], [.46, .185], [.9, .16], [1.34, .11]]) { const p = (b: number, r: number) => V(0, 2.03 + Math.cos(b) * r, hc - Math.sin(b) * r * 1.06); F.tube([p(a, .125), p(a + .06, .15 + h * .45), p(a + .3, .15 + h)], u => .034 * (1 - .95 * u), FIN, H, 6, 7); }
}
function extra(F: Forge) {
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', SH: W = [['uarm' + s, .62], ['chest', .38]], fa = J['farm' + s], sh = J['shin' + s];
    for (const [x, y, z, l] of [[.3, 1.862, .0, .15], [.375, 1.822, .045, .1], [.37, 1.826, -.05, .1]]) spike(F, V(k * x, y - .012, z), V(k * (x + l * .62), y + l * .8, z * 1.5), .026, SH);
    spike(F, V(fa.x + k * .01, fa.y, fa.z - .055), V(fa.x + k * .03, fa.y + .05, fa.z - .16), .024, [['uarm' + s, .4], ['farm' + s, .6]]);
    spike(F, V(sh.x, sh.y + .03, sh.z + .09), V(sh.x + k * .008, sh.y + .11, sh.z + .185), .024, [['thigh' + s, .5], ['shin' + s, .5]]);
  }
  // 가슴에 갈라진 빛
  const C: W = [['chest', 1]], at = (x: number, y: number) => V(x, y, Math.cos(Math.asin(Math.min(.95, Math.abs(x) / .21))) * (.163 + .012 * bell(y, 1.67, .07) + .013 * bell(x, 0, .035)) + .004);
  for (const L of [[[.02, 1.77], [-.012, 1.72], [.014, 1.68], [-.01, 1.63], [.008, 1.585], [0, 1.55]], [[.012, 1.68], [.05, 1.7], [.075, 1.69], [.11, 1.72]], [[-.01, 1.66], [-.05, 1.65], [-.07, 1.67], [-.105, 1.645]], [[-.01, 1.63], [.035, 1.61], [.06, 1.62]]]) F.tube(L.map(p => at(p[0], p[1])), u => .0075 * (1 - .75 * u), LIGHT, C, L.length * 3, 5);
  // 오른손: 톱니 난 칼. 칼몸 가운데 빛나는 홈
  const fd = J.handR.clone().sub(J.farmR).normalize(), o = J.handR.clone().addScaledVector(fd, PALM), W0: W = [['handR', 1]], d = GRIP.R, z = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), x = d.clone().cross(z), at2 = (a: number, b: number, c: number) => o.clone().addScaledVector(x, a).addScaledVector(d, b).addScaledVector(z, c);
  const hw = (v: number) => (.05 - .014 * v) * (v < .86 ? 1 : Math.max(0, (1 - v) / .14)) + (v > .08 && v < .8 ? .014 * (1 - (v * 6 % 1)) : 0);
  for (const f of [1, -1]) F.grid((u, v) => { const a = u * 2 - 1; return at2(a * hw(v), .1 + v * 1.02, f * .0105 * (1 - Math.abs(a)) * (1 - .5 * v)); }, 6, 46, false, STEEL, W0, { out: z.clone().multiplyScalar(f) });
  for (const f of [1, -1]) F.grid((u, v) => at2((u * 2 - 1) * .0065 * (1 - v * .6), .14 + v * .66, f * .0125 * (1 - .4 * v)), 2, 8, false, LIGHT, W0, { out: z.clone().multiplyScalar(f) });
  F.tube([at2(-.15, .15, 0), at2(-.09, .09, 0), at2(0, .08, 0), at2(.09, .09, 0), at2(.15, .15, 0)], u => .009 + .012 * Math.sin(u * Math.PI), DARK, W0, 14, 7); F.tube([at2(0, .08, 0), at2(0, -.03, 0), at2(0, -.14, 0)], () => .0155, [0x3c281a, 0, .75, 3], W0, 4, 8); const p = at2(0, -.155, 0); F.ball([p.x, p.y, p.z], [.027, .027, .027], DARK, W0, { seg: 10 });
  // 왼팔 방패(기사 방패와 같은 꼴)
  F.L.push(shieldGeo(.4).translate(J.farmL.x, J.farmL.y, J.farmL.z));
}
let G: THREE.BufferGeometry | null = null;
export const dknightGeo = () => G ??= plateBody({ d: .38, head, extra });
/** 투구 장식 하나만 남긴 몸(정점은 같이 쓰고 면 목록만 다름): 안 보이는 장식을 그리지 않음 */
const GH: THREE.BufferGeometry[] = [];
export function dknightGeoOf(helm: number) {
  if (GH[helm]) return GH[helm]; const f = dknightGeo(), g = new THREE.BufferGeometry(), z = f.attributes.aM, I = f.index!.array, out: number[] = [];
  for (let i = 0; i < I.length; i += 3) { const k = z.getZ(I[i]); if (k < 9.5 || (k > 12.5 ? 1 : k - 10) === helm) out.push(I[i], I[i + 1], I[i + 2]); }
  for (const [n, a] of Object.entries(f.attributes)) g.setAttribute(n, a); g.setIndex(out); return GH[helm] = g;
}
export const dknightBase = () => rigOf(dknightGeo(), 'dknight2');

/** 종마다 갑옷·장식·천·빛 색과 투구 장식(0 뿔, 1 왕관, 2 볏) */
export interface DkSkin { plate: number; trim: number; cloth: number; glow: number; helm: 0 | 1 | 2 }
const K = (plate: number, trim: number, cloth: number, glow: number, helm: 0 | 1 | 2): DkSkin => ({ plate, trim, cloth, glow, helm });
const SKIN: Record<string, DkSkin> = {
  dknight: K(0x504a5e, 0x8a6638, 0x3a1c4c, 0xb070ff, 0), rimek: K(0x8fb0c8, 0xc8d8e4, 0x2c5078, 0x90e0ff, 2), crownk: K(0x8a7448, 0xe0b040, 0x6c1820, 0xffd060, 1), aurel: K(0xd8b860, 0xfff0c0, 0x7c1420, 0xfff0a0, 1), vknight: K(0x3a3254, 0x6a50a0, 0x180c28, 0xc060ff, 0),
  starkn: K(0x4c5878, 0xc8d8f0, 0x182450, 0xe0f0ff, 2), crowng: K(0xa89078, 0xd89838, 0x703818, 0xffc070, 1), silkn: K(0x4a525c, 0x7c8890, 0x24282e, 0xa0b8d0, 2), flamek: K(0x30241f, 0xb05020, 0x701c08, 0xff7020, 0), dawnk: K(0xc8b890, 0xe8b848, 0x9c5c28, 0xffe090, 2),
  dawng: K(0xb08c40, 0xf0d080, 0x3c4c70, 0xffd850, 1), halok: K(0xd0c8a8, 0xf0c850, 0x4c6890, 0xfff0a0, 1), apexk: K(0xb0b8cc, 0x5870a8, 0x283c70, 0xc0d8ff, 2), gatek: K(0x6c8878, 0xb8b088, 0x28503c, 0x90ffc0, 0), iseren: K(0xa8c8b4, 0xe8f0d0, 0x1c5c48, 0xb0ffd8, 0),
  kaigd: K(0x94866c, 0x6c4c28, 0x4c4438, 0xffd8a0, 1), rootk: K(0x4c4430, 0x5c7838, 0x2c3c1c, 0xa8ff60, 0), seedk: K(0x6c7c48, 0xb8983c, 0x486420, 0xd8ff80, 2), windk: K(0x90b0bc, 0xd8e8e8, 0x2c7078, 0xa0fff0, 2), gustk: K(0x485870, 0x8898b8, 0x203048, 0x80b8ff, 0),
  thunk: K(0x40384c, 0xc8a838, 0x2c2050, 0xfff060, 0), skyk: K(0x5c90b8, 0xd8dcd8, 0xb0c0cc, 0xc0f0ff, 1),
};
export function dkOf(key: string, d: { col: string; tint?: number }): DkSkin {
  if (SKIN[key]) return SKIN[key]; const h = { h: 0, s: 0, l: 0 }; new THREE.Color(d.tint ?? d.col).getHSL(h); const c = (s: number, l: number) => new THREE.Color().setHSL(h.h, Math.min(1, h.s * s), l).getHex();
  return K(c(.4, .35), c(.7, .5), c(.6, .16), c(1.3, .7), 0);
}
export type DkU = { uPl: { value: THREE.Color }; uTr: { value: THREE.Color }; uCa: { value: THREE.Color }; uGl: { value: THREE.Color }; uPt: { value: number } };
export function dkSkin(m: THREE.MeshStandardMaterial): DkU {
  const u: DkU = { uPl: { value: new THREE.Color() }, uTr: { value: new THREE.Color() }, uCa: { value: new THREE.Color() }, uGl: { value: new THREE.Color() }, uPt: { value: 0 } };
  chain(m, 'dknight2', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 1.7 + position.y * 4. + position.x * 5.) * .022, 0., sin(uPt * 2.1 + position.y * 5. + position.x * 7.) * .035);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uPl, uTr, uCa, uGl; uniform float uPt; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE + `
float crown(vec2 q) { float x = abs(q.x), top = -.02 + .34 * max(max(1. - x / .1, 0.) * .95, max(1. - abs(x - .3) / .11, 0.) * .8); float e = fwidth(q.x) + fwidth(q.y), d = min(min(.36 - .1 * smoothstep(.2, -.2, q.y) - x, q.y + .22), max(top, -.02) - q.y); return smoothstep(-e, e, d * 1.2) * (1. - .75 * smoothstep(.03, .015, abs(q.y + .13))); }`)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); kMe = vM.x; kRo = vM.y; gH = 0.;
    bool inn = !gl_FrontFacing && k < 1.5; float a = inn ? .5 : n3(p * 9.), g = fm > .05 && !inn ? mix(.5, n3(p * 30.), fm) : .5; vec3 c = vC;   // inn 갑옷 안쪽 면: 무늬 계산을 건너뜀
    if (inn) c = uPl * .12;
    else if (k < .5) { c = uPl * (vC / .5) * (.62 + a * .5); float dt = smoothstep(.42, .72, (1. - a) * .6 + g * .4), sc = 0.; if (fm > .3 && a > .56) { float l = abs(n3(vec3(p.x + p.y * .7, p.y - p.x * .5 + p.z * .6, p.z) * vec3(1.6, 48., 1.6) + 40.) - .5); sc = (1. - smoothstep(.02, .07 + px * 24., l)) * smoothstep(.56, .66, a) * fm; } c *= 1. - dt * .5; kMe *= 1. - dt * .35; kRo += dt * .25 + (a - .5) * .2; c = mix(c, uPl * 1.5 + .12, sc * .5); gH = (g - .5) * .003 * fm - sc * .0012 * fm; }
    else if (k < 1.5 || (k > 10.5 && k < 12.5)) { c = uTr * (.55 + a * .5 + (g - .5) * .3); kRo += (g - .5) * .25; gH = (g - .5) * .0015 * fm; }
    else if (k < 2.5) { if (vM.w > 0.) { float t = n3(vec3(vQ.x * 34., 0., 3.)) * .6 + n3(vec3(vQ.x * 90., vQ.y * 14., 9.)) * .4; if (vQ.y < .34 * t * t * 1.7 || (vQ.y < .45 && n3(vec3(vQ * vec2(26., 22.), 5.)) > .84)) discard; c = vec3(mix(.45, 1., smoothstep(.0, .4, vQ.y))); } else c = vec3(1.); c *= uCa * (.7 + a * .5 + (g - .5) * .25); if (!gl_FrontFacing) c *= .5; gH = (g - .5) * .002 * fm; }
    else if (k < 3.5) { float w = sin(p.y * 420.) * sin(atan(p.x, p.z) * 60. + step(0., sin(p.y * 210.)) * 3.14); c *= .6 + a * .4 + w * .35 * fm * vM.x; gH = w * .0012 * fm * vM.x; }
    else if (k > 5.5 && k < 6.5) { if (vM.w > .02 && vQ.y < -.95 + .5 * pow(n3(vec3(vQ.x * 12., 0., 1.)) * .6 + n3(vec3(vQ.x * 36., vQ.y * 6., 2.)) * .4, 1.6) * 1.6) discard; float e = crown(vQ * 1.15 - vec2(0., .1)), sc = 0.; if (fm > .1 && vM.w < .02) sc = (1. - smoothstep(.01, .035, abs(n3(vec3(vQ.x + vQ.y, vQ.y - vQ.x * .8, 0.) * vec3(1.1, 11., 1.)) - .5))) * smoothstep(.62, .7, n3(vec3(vQ * 2.6, 4.))) * fm; c = mix(uCa * (.75 + a * .5), uTr * (.55 + a * .4), e * (1. - .35 * smoothstep(.5, .7, g))); kMe = mix(kMe, .35, e); c = mix(c, uPl * .7 + .05, sc * .7); c *= 1. - smoothstep(.45, .8, 1. - a) * .4; gH = e * .002 - sc * .002; }
    else if (k > 9.5 && k < 10.5) { if (vM.x > .5) c = uTr * (.6 + a * .5); else { c *= .5 + a * .6 + sin(p.y * 170. + abs(p.x) * 120.) * .14 * fm; gH = sin(p.y * 170. + abs(p.x) * 120.) * .001 * fm; } }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.15 + .3 * sin(uPt * 2.2 + p.y * 5.)); }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .15, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + (uGl * .1 + vec3(.05, .06, .08)) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);');
  });
  return u;
}
