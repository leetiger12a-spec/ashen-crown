// 사제(3D v69, 코드로 만든 몬스터 3호): 가면 쓴 얼굴, 높은 관과 뒤의 해살 고리, 금단 두른 로브와 어깨띠, 손끝에 뜬 빛 구슬, 허리에 찬 책.
// 뼈대는 코드 기사와 같아(KBONES) 마법 동작(mob3d MOB_SETS.mag)을 옮겨 입힘. 사제 몸을 빌려 쓰는 종(defs sh:'priest')은 로브·띠·빛 색만 바꿈.
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { PI, T2, hash, pleats, weld } from './cloth3d.ts';
import { arm } from './anat3d.ts';
import { flesh } from './flesh3d.ts';
import { Sculpt, bx } from './sculpt3d.ts';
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
const HAND: Mt = [0x9a8878, 0, .62, 3], NAIL: Mt = [0x3a3028, 0, .4, 4], PAGE: Mt = [0xb8a888, 0, .9, 3];
/** 사제 몸: 깊은 주름의 로브와 뒤 망토, 어깨 덧옷, 조각한 가면, 앙상한 손, 높은 관과 해살 고리. 구워 둠(flesh3d) */
export function carvePriest(lite: boolean) {
  const F = new Forge(lite ? .42 : .68), H: W = [['head', 1]], CH: W = [['chest', 1]], HC: W = p => { const t = sm(1.70, 1.84, p.y); return [['head', t], ['chest', 1 - t]]; }, D = lite ? .8 : .97;
  const G = (f: (u: number, v: number) => THREE.Vector3, nu: number, nv: number, m: Mt, w: W, o: Parameters<Forge['grid']>[6] = {}) => { F.grid(f, Math.round(nu * D), Math.round(nv * D), false, m, w, o); weld(F.L.at(-1)!); };
  // ── 가면: 눈구멍·콧날·광대·다문 입술을 깎음
  const S = new Sculpt(); S.add([0, 1.9, -.004], [.086, .122, .096], .03, H); S.add([0, 1.8, .045], [.042, .034, .044], .03, H); S.rod([V(0, 1.945, .092), V(0, 1.905, .104), V(0, 1.872, .118)], u => .0085 + .004 * u, .014, H, 6); S.add([0, 1.868, .116], [.0125, .009, .011], .008, H); S.add([0, 1.99, .06], [.06, .035, .035], .03, H);
  for (const k of [1, -1]) { S.rod([V(k * .012, 1.936, .098), V(k * .04, 1.944, .09), V(k * .072, 1.928, .058)], u => .0085 - .002 * u, .012, H, 7); S.cut([k * .0375, 1.913, .098], [.0225, .0115, .02], .012, [0, k * .3, k * -.1]); S.add([k * .052, 1.874, .062], [.022, .017, .02], .02, H); S.add([k * .0125, 1.869, .108], [.0065, .006, .008], .005, H); S.groove([V(k * .018, 1.872, .108), V(k * .032, 1.845, .092), V(k * .03, 1.815, .082)], () => .0022, .01, 6); }
  S.add([0, 1.8335, .079], [.027, .0135, .0155], .016, H); S.groove([V(-.024, 1.8315, .082), V(-.011, 1.8335, .0935), V(0, 1.8325, .0955), V(.011, 1.8335, .0935), V(.024, 1.8315, .082)], () => .0024, .004, 16);
  F.L.push(S.mesh(lite ? .0085 : .0037, bx([0, 1.89, .05], [.11, .16, .09]), MASK, p => ({ shade: 1 - .55 * sm(.03, -.02, p.z) })));
  for (const k of [1, -1]) { F.ball([k * .0375, 1.911, .078], [.021, .0125, .011], VOID, H, { seg: 14, rot: [0, k * .3, 0] }); F.ball([k * .0365, 1.9105, .0865], [.0125, .0036, .006], LIGHT, H, { seg: 12, rot: [0, k * .3, k * -.1] }); }
  // ── 두건: 얼굴 둘레가 말려 두껍고, 목에서 주름져 쌓임
  const hood = (u: number, v: number, e = 0) => { const op = 1.02 - .22 * sm(.2, .95, v) - .1 * sm(.35, 0, v), a = op + (T2 - op * 2) * u, y = 1.655 + v * .33, edge = Math.min(u, 1 - u), c = sm(.3, 0, v), r = .186 - .062 * sm(0, .42, v) + .012 * bell(v, .68, .2) - .008 * sm(.8, 1, v) + .011 * c * Math.sin(v * 62 + Math.sin(a * 2) * 1.5) + .004 * Math.sin(a * 9 + v * 6) * (1 - v) - .012 * sm(.05, 0, edge) + e; return V(Math.sin(a) * r, y + .012 * c * Math.cos(a * 3), Math.cos(a) * r * 1.1 + .002); };
  G(hood, 90, 46, ROBE, HC, { q: () => [0, 1], shade: (u, v) => .55 + .35 * sm(0, .1, Math.min(u, 1 - u)) + .1 * v - .2 * bell(v, .1, .08) }); for (const u of [0, 1]) F.tube(Array.from({ length: 9 }, (_, i) => hood(u, i / 8, .002)), () => .0105, ROBE, HC, 26, 9); for (const u of [.012, .988]) F.tube(Array.from({ length: 9 }, (_, i) => hood(u, .06 + i / 8 * .9, .0095)), () => .0032, GOLD, HC, 26, 6);
  // ── 높은 관: 앞뒤로 뾰족, 금 테두리와 가운데 띠, 보석, 뒤로 늘어진 띠 두 줄
  const mh = (a: number) => .345 * (1 - .6 * Math.abs(Math.sin(a)) ** 1.5), mit = (a: number, v: number, e = 0) => V(Math.sin(a) * (.122 + .024 * Math.sin(v * PI * .55) + e) * (1 - .2 * v * v), 1.985 + v * mh(a), Math.cos(a) * (.136 * (1 - .74 * v ** 1.7) + e) + .002);
  G((u, v) => mit((u - .5) * T2, v), 96, 26, BAND, H, { q: (u, v) => { const a = (u - .5) * T2; return [Math.sin(a) * 1.2, .045 + v * mh(a)]; } }); F.tube(Array.from({ length: 40 }, (_, i) => mit(i / 40 * T2, 1, .001)), () => .006, GOLD, H, 90, 8, true); for (const a of [0, PI]) F.tube(Array.from({ length: 9 }, (_, i) => mit(a, i / 8, .003)), u => .0085 - .003 * u, GOLD, H, 24, 8);
  F.turn(V(0, 1.96, .002), V(0, 2.1, .002), [[0, .124], [.003, .133], [.009, .1375], [.016, .1345], [.03, .1345], [.037, .1385], [.043, .134], [.046, .125]], GOLD, H, { k: 1.09, seg: lite ? 40 : 64 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * T2, big = i % 3 === 0; F.ball([Math.sin(a) * .1365, 1.983, Math.cos(a) * .149 + .002], big ? [.013, .016, .013] : [.0065, .0065, .0065], big ? LIGHT : GOLD, H, { seg: 12 }); if (big) F.turn(V(Math.sin(a) * .13, 1.983, Math.cos(a) * .142 + .002), V(Math.sin(a) * .2, 1.983, Math.cos(a) * .218 + .002), [[0, .02], [.008, .0195], [.0115, .015]], GOLD, H, { seg: 16, fw: V(0, 1, 0) }); }
  for (const k of [1, -1]) G((u, v) => { const x = k * .045 + (u - .5) * .05 + k * .03 * v, z = -.142 - .055 * Math.sin(Math.min(1, v * 1.6) * PI / 2) - .06 * v + .006 * Math.sin(v * 9 + k); return V(x, 1.975 - .5 * v, z - .012 * Math.cos((u - .5) * 3)); }, 8, 34, BAND, p => { const t = sm(1.6, 1.95, p.y); return [['head', t], ['chest', 1 - t]]; }, { q: (u, v) => [u * 2 - 1, (1 - v) * .5], sway: (_u, v) => .35 * v, out: V(0, 0, -1) });
  // ── 해살 고리: 두 겹 금테, 마디, 날 모양 살
  const hc = V(0, 2.03, -.185), rg = (a: number, r: number, z = 0) => hc.clone().add(V(Math.sin(a) * r, Math.cos(a) * r, z)); for (const [r, t, z] of [[.236, .0095, 0], [.248, .0045, .006], [.19, .005, 0]]) F.tube(Array.from({ length: 28 }, (_, i) => rg(i / 28 * T2, r, z)), () => t, GOLD, H, lite ? 48 : 110, 9, true);
  for (let i = 0; i < 24; i++) { const a = i / 24 * T2, big = i % 2 === 0; F.ball(rg(a, .236, .003).toArray() as [number, number, number], big ? [.0145, .0145, .012] : [.0085, .0085, .008], GOLD, H, { seg: 10 }); if (Math.cos(a) < -.72) continue; const L = i % 4 === 0 ? .15 : big ? .1 : .055, n = V(Math.cos(a), -Math.sin(a), 0); if (big) F.tube([rg(a, .19), rg(a, .236)], () => .0042, GOLD, H, 3, 6); G((u, v) => { const x = (u * 2 - 1), w = .0125 * (big ? 1 : .7) * Math.sin(Math.min(1, v * .86 + .14) * PI) ** .7; return rg(a, .24 + L * v, .0045 * (1 - Math.abs(x)) * (1 - v) + .001).addScaledVector(n, x * w); }, 4, 8, GOLD, H, { out: V(0, 0, 1) }); G((u, v) => { const x = (u * 2 - 1), w = .0125 * (big ? 1 : .7) * Math.sin(Math.min(1, v * .86 + .14) * PI) ** .7; return rg(a, .24 + L * v, -.0045 * (1 - Math.abs(x)) * (1 - v)).addScaledVector(n, x * w); }, 4, 8, GOLD, H, { out: V(0, 0, -1) }); }
  // ── 로브: 허리에 모였다 풀리는 주름, 바닥에 쌓이는 단
  const bw: W = p => { const c = sm(1.42, 1.62, p.y), h = 1 - sm(1.28, 1.46, p.y), t = h * .2 * sm(1.2, .45, p.y), l = sm(-.2, .2, p.x); return h > .999 ? [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]] : [['chest', c], ['hips', h], ['spine', Math.max(0, 1 - c - h)]]; };
  const LEN = 1.715, P1 = pleats(21, 1, .85), P2 = pleats(33, 5, .85), waist = .285, R = (v: number) => { const d = sm(waist, 1, v); return .1 + .118 * sm(0, .09, v) - .05 * bell(v, waist, .12) + .1 * d * d + .07 * d; };
  const fold = (a: number, v: number) => { const d = sm(waist + .005, .75, v), fr0 = 1 - .72 * bell(a, 0, .5); return v > waist ? (P1(a, (v - waist) / (1 - waist)) * .8 + P2(a, v) * .3) * d * fr0 : 0; };
  const rb = (a: number, v: number, e = 0) => { const d = sm(waist, 1, v), q = v < waist ? sm(waist - .16, waist, v) : 1 - sm(waist, waist + .2, v), up = v < waist ? .007 * Math.sin(a * 5 + v * 30) * sm(.05, .2, v) + .006 * Math.sin(a * 11 - v * 24) * q : 0, r = R(v) + .062 * d * fold(a, v) + .0055 * q * Math.sin(a * 26 + Math.sin(a * 5) * 2) + up + .035 * sm(.955, 1, v) * (.5 + .5 * Math.sin(a * 13 + 1)) + e; return V(Math.sin(a) * r * 1.05, 1.75 - v * LEN + .012 * sm(.9, 1, v) * Math.sin(a * 7), Math.cos(a) * r * .86 - v * v * .045); };
  G((u, v) => rb((u - .5) * T2, v), lite ? 110 : 250, lite ? 34 : 84, ROBE, bw, { q: (u, v) => [u * 1.96, (1 - v) * LEN], sway: (_u, v) => .3 * sm(.4, 1, v), shade: (u, v) => { const a = (u - .5) * T2; return (1 - .45 * bell(v, waist, .035)) * (1 - .62 * sm(.35, .6, v) * (1 - sm(0, .75, fold(a, v)))) * (v < waist ? .92 + .08 * Math.sin(a * 11 - v * 24) : 1); } });
  // ── 뒤 망토: 어깨에서 종아리까지, 가장자리에 금단
  const P3 = pleats(27, 9, .72), cape = (u: number, v: number, e = 0) => { const a = PI - 1.32 + 2.64 * u, x = (u - .5) * 2, f = P3(a, v), o = sm(.17, .42, v), r = .15 + .085 * sm(0, .16, v) + .06 * o + .1 * v * o + .048 * f * o * (.45 + .75 * v) + e; return V(Math.sin(a) * r * (1.12 - .1 * v), 1.735 - .05 * v * (1 - v) - 1.36 * v - .02 * x * x * (1 - v) + .012 * Math.sin(u * 26) * v, Math.cos(a) * r * (.72 + .2 * v) - .012 - .023 * o - .1 * v * v); };
  const cw: W = p => { const c = sm(1.2, 1.6, p.y); return [['chest', c], ['hips', 1 - c]]; }, cs = (u: number, v: number) => 1 - .6 * sm(.08, .3, v) * (1 - sm(0, .7, P3(PI - 1.32 + 2.64 * u, v)));
  G((u, v) => cape(u, v), lite ? 60 : 130, lite ? 28 : 64, ROBE, cw, { q: (u, v) => [u * 1.4, Math.min((1 - v) * 1.36, Math.min(u, 1 - u) * 1.05 + .0)], sway: (_u, v) => .55 * v * v, shade: cs, out: V(0, 0, -1) });
  // ── 어깨띠 두 줄과 앞자락, 끝에 술
  const strip = (c: number, w: number, v0: number, v1: number, up: number) => { const at = (u: number, v: number) => { const t = v0 + (v1 - v0) * v, a = (c + (u - .5) * w) / R(t); return rb(a, t, (up + .004 * Math.sin(v * 17 + c * 40) * sm(.2, .6, v)) * (1 - .72 * bell(t, waist, .035))); }, sw = (v: number) => .3 * sm(.4, 1, v0 + (v1 - v0) * v); G(at, lite ? 8 : 14, lite ? 34 : 80, BAND, bw, { q: (u, v) => [u * 2 - 1, (1 - v) * (v1 - v0) * LEN], sway: (_u, v) => sw(v), out: V(0, 0, 1) });
    const n = Math.round(w / .0125); for (let i = 0; i < n; i++) { const p = at((i + .5) / n, 1); F.tube([p.clone().add(V(0, .004, 0)), p.clone().add(V(.002 * Math.sin(i * 5), -.022, .003)), p.clone().add(V(.003 * Math.sin(i * 3), -.046 - .006 * hash(i), .002))], u => .0042 * (.75 + .5 * Math.sin(u * PI)), GOLD, bw, 4, 5); } };
  strip(0, .15, .3, .9, .017); for (const k of [1, -1]) strip(k * .1, .072, .05, .75, .03);
  // ── 어깨 덧옷: 어깨를 덮고 떨어지는 겹, 가장자리 술 구슬
  const P4 = pleats(17, 13), man = (a: number, v: number, e = 0) => { const s2 = Math.abs(Math.sin(a)), t = v ** .9, f = P4(a, v) * sm(.3, 1, v), x = .118 + (.17 + .098 * s2) * sm(0, .62, t) + .026 * t + .02 * f + e, drop = .075 * t + .25 * sm(.22, 1.12, t) * (1 - .1 * s2); return V(Math.sin(a) * x * 1.02, 1.778 - drop + .008 * Math.sin(a * 17) * v * v, Math.cos(a) * x * (.68 + .04 * v) - .006 + .025 * bell(a, 0, .6) * v - .034 * sm(.2, -.7, Math.cos(a)) * sm(.1, .6, v)); }, mw: W = p => { const t = .55 * sm(.16, .36, Math.abs(p.x)); return [['chest', 1 - t], ['uarm' + (p.x > 0 ? 'L' : 'R'), t]]; };
  G((u, v) => man((u - .5) * T2, v), lite ? 90 : 200, lite ? 20 : 44, ROBE, mw, { q: (u, v) => [u * 1.96, (1 - v) * .33], shade: (u, v) => (.72 + .28 * v) * (1 - .5 * sm(.4, .8, v) * (1 - sm(0, .7, P4((u - .5) * T2, v)))) }); G((u, v) => man((u - .5) * T2, .55 + .44 * v, -.016), 60, 8, VOID, mw);
  for (let i = 0; i < 44; i++) { const p = man(i / 44 * T2, 1); F.ball([p.x, p.y - .012, p.z], [.0072, .012, .0072], GOLD, mw, { seg: 12 }); }
  // ── 목 테, 가슴 메달과 사슬
  F.turn(V(0, 1.745, -.002), V(0, 1.85, -.002), [[0, .136], [.004, .15], [.011, .154], [.017, .146], [.026, .146], [.032, .152], [.039, .146], [.043, .122]], GOLD, CH, { k: .96, seg: lite ? 40 : 60 }); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * T2; F.ball([Math.sin(a) * .147, 1.7665, Math.cos(a) * .141], [.0075, .0075, .0075], i % 2 ? LIGHT : GOLD, CH, { seg: 9 }); }
  { const c = man(0, .72, .012), mz = c.z, lk = (k: number) => new THREE.CatmullRomCurve3([man(k * .62, .16, .008), man(k * .48, .4, .01), man(k * .24, .58, .012), V(k * .03, c.y + .045, mz)]); for (const k of [1, -1]) { const q = lk(k); for (let i = 0; i < 19; i++) { const p = q.getPointAt((i + .5) / 19); F.ball([p.x, p.y, p.z], i % 2 ? [.0052, .0085, .0052] : [.0085, .0085, .0045], GOLD, CH, { seg: 13 }); } } F.turn(c.clone().add(V(0, 0, -.006)), c.clone().add(V(0, 0, .1)), [[0, .052], [.007, .054], [.011, .049], [.009, .043], [.009, .03], [.015, .027], [.017, .02]], GOLD, CH, { seg: 36, fw: V(0, 1, 0) }); F.ball([c.x, c.y, c.z + .008], [.019, .019, .011], LIGHT, CH, { seg: 16 }); for (let i = 0; i < 12; i++) { const a = i / 12 * T2, d = V(Math.sin(a), Math.cos(a), 0); F.tube([c.clone().addScaledVector(d, .048), c.clone().addScaledVector(d, i % 2 ? .067 : .082)], u => .0075 * (1 - .94 * u), GOLD, CH, 4, 6, false, .5); } }
  // ── 허리띠와 버클, 묵주, 책
  const BW: W = [['hips', .6], ['spine', .4]], HP: W = [['hips', 1]]; F.turn(V(0, 1.236, -.006), V(0, 1.4, -.006), [[0, .178], [.003, .194], [.008, .199], [.024, .2], [.04, .199], [.045, .194], [.048, .178]], LEATHER, BW, { k: .87, seg: lite ? 40 : 64 }); F.turn(V(0, 1.26, .163), V(0, 1.26, .32), [[0, .036], [.008, .037], [.012, .032], [.01, .026], [.012, .012]], GOLD, BW, { seg: 28, fw: V(0, 1, 0) }); F.ball([0, 1.26, .178], [.013, .013, .008], LIGHT, BW, { seg: 12 });
  { const q = new THREE.CatmullRomCurve3([rb(-1.35, .3, .018), rb(-1.2, .36, .022), rb(-1.0, .43, .026), rb(-.82, .37, .024), rb(-.76, .3, .02)]); for (let i = 0; i < 34; i++) { const p = q.getPointAt(i / 33), b = i % 8 === 4; F.ball([p.x, p.y, p.z], b ? [.0105, .0105, .0105] : [.0068, .0068, .0068], b ? GOLD : LEATHER, HP, { seg: 9 }); } const e = q.getPointAt(.47); F.tube([e, e.clone().add(V(-.008, -.09, .02))], u => .0065 - .001 * u, GOLD, HP, 5, 7); F.tube([e.clone().add(V(-.02, -.04, -.008)), e.clone().add(V(.014, -.04, .028))], () => .0055, GOLD, HP, 4, 7); }
  { const box = (d: THREE.Vector3) => 1 / (d.x ** 12 + d.y ** 12 + d.z ** 12) ** (1 / 12), o: { seg: number; f: typeof box; rot: [number, number, number] } = { seg: 26, f: box, rot: [0, .12, .1] }, X = .262; for (const e of [-1, 1]) F.ball([X + e * .024, 1.09, .035], [.0048, .096, .07], LEATHER, HP, o); F.ball([X, 1.09, .038], [.022, .089, .066], PAGE, HP, o); F.ball([X, 1.09, -.035], [.026, .096, .006], LEATHER, HP, o); for (const y of [1.045, 1.135]) F.ball([X, y, .098], [.03, .009, .006], GOLD, HP, { ...o, seg: 14 }); for (const y of [-1, 1]) for (const z of [-1, 1]) F.ball([X + .03 - y * .009, 1.09 + y * .08, .035 + z * .056], [.0045, .015, .015], GOLD, HP, { seg: 10 }); F.ball([X + .031, 1.09, .035], [.0055, .026, .026], GOLD, HP, { seg: 16 }); F.ball([X + .036, 1.09, .035], [.004, .011, .011], LIGHT, HP, { seg: 10 }); for (const z of [-.01, .075]) F.tube([V(.18, 1.268, z * .8 + .03), V(.225, 1.25, z), V(X - .004, 1.2, z), V(X, 1.18, z)], () => .0065, LEATHER, HP, 10, 7, false, .5); }
  // ── 소매와 손
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], d = ha.clone().sub(fa).normalize(), P5 = pleats(9, 20 + k);
    const path = new THREE.CatmullRomCurve3([ua.clone().add(V(-k * .05, .005, 0)), ua.clone().lerp(fa, .5), fa.clone(), fa.clone().lerp(ha, .55), ha.clone().addScaledVector(d, -.02)]), sw: W = p => { const e = sm(1.56, 1.39, p.y); return [['uarm' + s, 1 - e], ['farm' + s, e]]; };
    const sl = (e: number) => (u: number, v: number) => { const a = (u - .5) * T2, c = path.getPointAt(Math.min(1, v)), fl = sm(.42, 1, v), b = Math.max(0, Math.cos(a)), r = (.088 - .02 * sm(0, .35, v) + .062 * fl + .03 * fl * P5(a, v) + .0055 * bell(v, .5, .2) * Math.sin(v * 78 + Math.sin(a) * 2.2) + .004 * Math.sin(v * 40 + a * 2) * (1 - fl)) * Math.sqrt(sm(-.004, .14, v)) + e; return V(c.x + Math.sin(a) * r, c.y - .05 * fl * b + .006 * Math.sin(a * 5) * fl, c.z - Math.cos(a) * r - .12 * fl * fl * b); };
    G(sl(0), lite ? 34 : 84, lite ? 26 : 60, ROBE, sw, { q: (u, v) => [u * .98, (1 - v) * .62], sway: (_u, v) => .12 * sm(.6, 1, v), shade: (u, v) => 1 - .5 * sm(.45, .8, v) * (1 - sm(0, .7, P5((u - .5) * T2, v))) - .16 * bell(v, .5, .12) }); G((u, v) => sl(-.02)(u, .45 + v * .54), 50, 16, VOID, sw); F.tube(Array.from({ length: 18 }, (_, i) => sl(-.002)(i / 18, 1)), () => .005, GOLD, sw, lite ? 30 : 54, 7, true);
    const A = new Sculpt(); arm(A, F, J, s, { g: .84, m: .62, f: .12, claw: .024, len: .96 }, NAIL); F.L.push(A.mesh(lite ? .0125 : .0056, bx(ha.clone().add(V(0, -.05, .02)), [.1, .17, .11]), HAND, () => ({ shade: .9 })));
  }
  // ── 오른손 앞에 뜬 빛 구슬과 도는 금테
  const ha = J.handR, o = ha.clone().addScaledVector(ha.clone().sub(J.farmR).normalize(), .27).add(V(0, 0, .03)), HW: W = [['handR', 1]]; F.ball([o.x, o.y, o.z], [.05, .05, .05], LIGHT, HW, { seg: 26 });
  for (const [t, r] of [[.5, .088], [-.75, .096], [1.5, .078]]) { F.tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * T2; return o.clone().add(V(Math.sin(a) * r, Math.cos(a) * r * Math.sin(t), Math.cos(a) * r * Math.cos(t))); }), () => .0046, GOLD, HW, 44, 7, true); F.ball([o.x + r, o.y, o.z], [.009, .009, .009], GOLD, HW, { seg: 9 }); }
  return F.done();
}
export const priestGeo = (lite = false) => flesh('priest', lite), priestBase = () => rigOf(priestGeo(true), 'priest');

/** 종마다 로브·어깨띠·빛 색 */
export interface PriestSkin { robe: number; band: number; glow: number }
const SKIN: Record<string, PriestSkin> = {
  priest: { robe: 0x24566e, band: 0x8fb8c0, glow: 0x60d0ff }, pyre: { robe: 0x5a1a12, band: 0x1c1210, glow: 0xff6a20 }, witch: { robe: 0x7a98ac, band: 0x24405c, glow: 0xa0e8ff }, herald: { robe: 0x5c5852, band: 0x26221f, glow: 0xffb070 }, oracle: { robe: 0x3a2258, band: 0x140c20, glow: 0xc070ff },
  astro: { robe: 0x18244c, band: 0x9aa8c8, glow: 0xc0d8ff }, seer: { robe: 0x74382a, band: 0xc0a080, glow: 0xff9060 }, keeper: { robe: 0x3c4452, band: 0x788498, glow: 0x9ab8ff }, pyrem: { robe: 0x8a4a18, band: 0x3c1008, glow: 0xffa030 }, choir: { robe: 0xb8ac90, band: 0x6a1c20, glow: 0xffe8b0 },
  sunpr: { robe: 0xb89038, band: 0xd8ccb0, glow: 0xffe060 }, halopr: { robe: 0xb0a878, band: 0x385078, glow: 0xfff0a0 }, weaver: { robe: 0x8c98b8, band: 0x4c3870, glow: 0xd0d8ff }, farsr: { robe: 0x5c7c68, band: 0xb8b090, glow: 0xa0ffc8 }, ashsg: { robe: 0x746a5a, band: 0x8a3818, glow: 0xffc080 },
  seedp: { robe: 0x4c5c26, band: 0x94702c, glow: 0xc0ff70 }, leafpr: { robe: 0x2c6430, band: 0xa8b870, glow: 0x90ff80 }, windpr: { robe: 0x98b4bc, band: 0x2c6468, glow: 0xb0fff0 }, gustpr: { robe: 0x4c6480, band: 0xa8b4c4, glow: 0x90c8ff }, thunpr: { robe: 0x38305c, band: 0xb89838, glow: 0xfff070 }, skypr: { robe: 0x4c88b4, band: 0xd0d4d0, glow: 0xd0f0ff }, lantp: { robe: 0x9c4c30, band: 0x3c1c3c, glow: 0xffb858 },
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
    if (k > 1.5 && k < 2.5) { c *= uCl * (.7 + a * .45 + (g - .5) * .28); float dt = smoothstep(.55, .0, vQ.y) * smoothstep(.0, .3, p.y + .3) * smoothstep(.85, .4, p.y); c = mix(c, c * vec3(.5, .45, .4), dt * (.3 + g * .7));
      gd = smoothstep(.034 + px, .034 - px, vQ.y) + (1. - smoothstep(.004, .004 + px * 1.5, abs(vQ.y - .054))); { float mx = abs(fract(vQ.x / .07) - .5) * .07, my = abs(vQ.y - .088), di = mx + my; gd = max(gd, smoothstep(.021 + px, .021 - px, di) * smoothstep(.013 - px, .013 + px, di)); gd = max(gd, smoothstep(.006 + px, .006 - px, di)); gd = max(gd, 1. - smoothstep(.0025, .0025 + px * 1.5, abs(vQ.y - .118))); } float wv = sin(p.y * 900.) * sin((p.x + p.z) * 900.) * (1. - smoothstep(.0006, .002, px)); gH = (g - .5) * .002 * fm + wv * .00025; if (!gl_FrontFacing) c *= .3; }
    else if (k > 5.5 && k < 6.5) { c *= uBa * (.75 + a * .4 + (g - .5) * .25); float x = abs(vQ.x), y = abs(fract(vQ.y / .085) - .5) * .085, di = x * .034 + y; gd = smoothstep(.8 - px * 14., .8 + px * 14., x) * step(x, 1.01) + smoothstep(.016 + px, .016 - px, di) * smoothstep(.006 - px, .006 + px, di) + smoothstep(.02 + px, .02 - px, vQ.y); gH = (g - .5) * .004 * fm; }
    else if (k > 2.5 && k < 3.5) { float cr = (1. - smoothstep(.0, .012 + px * 5., abs(n3(p * 13. + 7.) - .5))) * smoothstep(.55, .68, n3(p * 5. + 20.)) * fm; c *= (.75 + a * .35) * (1. - cr * .6); c = mix(c, c * vec3(.55, .48, .4), smoothstep(.55, .8, g) * .5); gH = -cr * .002; }
    else if (k > 3.5 && k < 4.5) { c *= .6 + a * .5 + g * .4; gH = (g - .5) * .003 * fm; }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.1 + .2 * sin(uPt * 2.4)); }
    if (k < .5) { c *= .65 + a * .4 + g * .35; kRo += (1. - g) * .2; }
    gd = clamp(gd, 0., 1.); c = mix(c, vec3(.5, .29, .075) * (.6 + g * .8), gd); kMe = mix(kMe, .65, gd); kRo = mix(kRo, .42, gd); gH += gd * .0006 * fm;
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(1., kRo);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + uGl * step(1.5, vM.z) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * .16;');
  });
  return u;
}
