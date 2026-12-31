// 255 동료 셋의 몸(코드로 깎음): 드레이클링(날아다니는 새끼 용), 룬 아울(나는 부엉이), 아이언 토터스(강철 등딱지 거북). 굽기: tools/art/k3d/hiforms.ts → src/assets/hi
// 크기는 사람(1.8 m) 옆에 두는 실제 크기(0.6~0.9 m). 나는 둘은 동작에서 몸을 띄움
import * as THREE from 'three';
import { Forge, type Mt, type W } from './knight3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { clip, type Pose } from './beast3d.ts';
import type { MobAct } from './mob3d.ts';
import { hash } from './cloth3d.ts';
import { DARK, LIGHT, LR, PI, T2, V, bell, horn, plate, reg, sg, sm, type Bn, type Body, type P3 } from './formkit3d.ts';
import { S1, crystal, feather, on, ring, rot, tuft, wt } from './formlimb3d.ts';

const mixC = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHex();
/** 둥근 눈: 흰자위 없이 빛나는 눈과 까만 동자, 반짝이는 점 */
const eye = (F: Forge, c: P3, r: number, b: W, slit = 1) => { F.ball([c.x, c.y, c.z], [r, r, r * .7], LIGHT, b, { seg: 16 }); F.ball([c.x, c.y, c.z + r * .42], [r * .55 * slit, r * .66, r * .4], DARK, b, { seg: 12 }); F.ball([c.x + r * .3, c.y + r * .36, c.z + r * .72], [r * .16, r * .16, r * .1], LIGHT, b, { seg: 6 }); };

// ── 드레이클링
export const DLB: Bn = reg([
  ['hips', 'rig', 0, .56, 0], ['spine', 'hips', 0, .62, .02], ['chest', 'spine', 0, .72, .05], ['dkn', 'chest', 0, .85, .1], ['dkh', 'dkn', 0, .97, .15], ['dkj', 'dkh', 0, .93, .19], ['dk1', 'hips', 0, .5, -.12], ['dk2', 'dk1', 0, .4, -.3], ['dk3', 'dk2', 0, .42, -.5],
  ...LR.flatMap(s => { const k = sg(s); return [['dkw' + s, 'chest', k * .09, .82, -.05], ['dkx' + s, 'dkw' + s, k * .34, 1.0, -.1], ['dka' + s, 'chest', k * .12, .7, .12], ['dkl' + s, 'hips', k * .11, .5, .06]] as Bn; }),
] as Bn);
export function carveDrakeling(lite: boolean) {
  const F = new Forge(lite ? .4 : .8), S = new Sculpt(), H = on('dkh'), n1 = (a: number, b: number) => lite ? a : b, SC: Mt = [0xffffff, 0, .55, 10], HORN: Mt = [0xe8d2a0, 0, .4, 4], BEL: Mt = [0xf2c878, 0, .5, 4], FILM: Mt = [0xd8542a, 0, .5, 7], CLAW: Mt = [0x3a2a24, 0, .35, 4], WG: Mt = [0x9c2814, 0, .5, 10], MET: Mt = [0xd8a848, .85, .3, 1];
  const body: W = p => { const c = sm(.58, .74, p.y), t = sm(-.06, -.14, p.z) * sm(.62, .5, p.y); return wt([['chest', c * (1 - t)], ['hips', (1 - c) * (1 - t)], ['dk1', t]]); }, neck: W = p => { const t = sm(.84, .95, p.y); return wt([['chest', 1 - sm(.76, .86, p.y)], ['dkh', t], ['dkn', Math.max(0, sm(.76, .86, p.y) - t)]]); }, tail: W = p => { const a = sm(-.18, -.3, p.z), b = sm(-.36, -.48, p.z); return wt([['dk1', 1 - a], ['dk2', a * (1 - b)], ['dk3', a * b]]); };
  // 통통한 몸, 짧은 목, 큰 머리와 뭉툭한 주둥이
  S.add([0, .57, .01], [.155, .165, .15], .06, body); S.add([0, .7, .04], [.13, .13, .12], .07, body); S.rod([V(0, .74, .06), V(0, .86, .1), V(0, .96, .13)], () => .085, .06, neck, 6);
  S.add([0, 1.0, .14], [.15, .13, .145], .05, H); S.add([0, .955, .27], [.092, .062, .1], .045, H); for (const k of [1, -1]) { S.add([k * .085, .945, .16], [.07, .06, .08], .04, H); S.add([k * .07, 1.075, .2], [.055, .035, .06], .03, H); S.cut([k * .035, .985, .362], [.012, .01, .014], .008); S.cut([k * .088, 1.015, .235], [.04, .042, .03], .012); }
  S.groove([V(.085, .93, .22), V(.05, .925, .35), V(0, .925, .372), V(-.05, .925, .35), V(-.085, .93, .22)], () => .007, .01, 10); S.add([0, .905, .25], [.07, .028, .09], .02, on('dkj'));
  S.rod([V(0, .54, -.06), V(0, .44, -.2), V(0, .39, -.34), V(0, .43, -.52), V(0, .5, -.64)], u => .095 * (1 - u) + .018, .05, tail, 12);
  for (const s of LR) { const k = sg(s); S.mus(V(k * .1, .72, .1), V(k * .15, .6, .19), .045, .03, on('dka' + s)); S.add([k * .152, .595, .2], [.035, .03, .035], .02, on('dka' + s)); S.mus(V(k * .09, .54, .03), V(k * .13, .42, .08), .075, .04, on('dkl' + s)); S.add([k * .13, .38, .11], [.05, .035, .075], .03, on('dkl' + s));
    for (let i = -1; i < 2; i++) { horn(F, [V(k * .152 + i * .02, .585, .225), V(k * .155 + i * .024, .565, .25), V(k * .155 + i * .024, .54, .252)], .011, CLAW, on('dka' + s), n1(5, 10), 6); horn(F, [V(k * .13 + i * .028, .375, .175), V(k * .132 + i * .032, .368, .21), V(k * .132 + i * .032, .348, .222)], .013, CLAW, on('dkl' + s), n1(5, 10), 6); } }
  const paint = (p: P3, n: P3) => { const b = sm(.35, .85, n.z) * sm(.95, .8, p.y) * sm(.13, .05, Math.abs(p.x)), spot = sm(.72, .9, hash(Math.floor(p.x * 16) * 3.1 + Math.floor(p.y * 16) * 7.7 + Math.floor(p.z * 16) * 1.3)) * (1 - b); return { q: [b, 42] as [number, number], tint: mixC(mixC(0xc83c1e, 0x7a1812, .7 * sm(.2, -.6, n.y) + spot * .5), 0xf0b060, b * .9) }; };
  F.L.push(S.mesh(lite ? .026 : .0135, new THREE.Box3(V(-.26, .3, -.7), V(.26, 1.18, .44)), SC, paint));
  // 배 비늘판·등 가시·꼬리 끝
  for (let i = 0; i < n1(5, 7); i++) { const t = i / 6, y = .8 - .36 * t, z = .165 + .02 * bell(t, .55, .3); plate(F, V(0, y, z), V(0, .1 - .35 * t, 1), V(0, -1, 0), .085, .075 + .03 * bell(t, .55, .3), BEL, body, { lift: .01, ridge: .12, tip: 3, nu: n1(5, 9), nv: n1(3, 6) }); }
  const back = new THREE.CatmullRomCurve3([V(0, 1.12, .06), V(0, .94, -.0), V(0, .76, -.09), V(0, .6, -.16), V(0, .5, -.24), V(0, .455, -.38), V(0, .49, -.55)]);
  for (let i = 0; i < n1(8, 11); i++) { const t = (i + .4) / 11, c = back.getPointAt(t), g = back.getTangentAt(t), up = V(0, g.z, -g.y).normalize(); if (up.dot(V(0, .4, -1)) < 0) up.negate(); const l = .1 * (1 - .6 * t), w: W = c.y > .9 ? H : c.y > .58 && c.z > -.18 ? on('chest') : tail; horn(F, [c.clone().addScaledVector(up, -.03), c.clone().addScaledVector(up, l * .55).addScaledVector(g, l * .15), c.clone().addScaledVector(up, l).addScaledVector(g, l * .55)], .026 * (1 - .5 * t), HORN, w, n1(6, 12), 6); }
  for (const a of [0, 1, 2, 3]) plate(F, V(0, .5, -.64), V(Math.cos(a * PI / 2), Math.sin(a * PI / 2) * .7, .2), V(Math.sin(a * PI / 2 + .5) * .5, .55, -1), .2, .055, a % 2 ? HORN : [0xff7a30, 0, .5, 10], on('dk3'), { lift: .012, ridge: .3, tip: 1.4 });
  // 뿔·볼 가시·눈
  for (const k of [1, -1]) { horn(F, [V(k * .075, 1.09, .08), V(k * .12, 1.18, .0), V(k * .135, 1.27, -.1), V(k * .1, 1.32, -.2)], .034, HORN, H, n1(14, 36), 9, .22); for (let i = 0; i < 3; i++) horn(F, [V(k * .13, .97 - i * .035, .1 - i * .01), V(k * .175, .97 - i * .045, .04), V(k * (.2 - i * .015), .985 - i * .05, -.03)], .018, HORN, H, n1(6, 12), 6); eye(F, V(k * .088, 1.012, .238), .038, H, .5); horn(F, [V(k * .03, .92, .345), V(k * .032, .9, .355), V(k * .03, .88, .35)], .008, [0xfff6e0, 0, .3, 4], H, 6, 5); }
  // 목걸이: 금 고리와 잿불 구슬
  ring(F, V(0, .81, .085), V(0, 1, .45), .103, .012, MET, on('dkn'), n1(24, 60), 7); F.ball([0, .765, .2], [.028, .032, .02], LIGHT, on('chest'), { seg: 14 }); ring(F, V(0, .765, .2), V(0, .1, 1), .033, .007, MET, on('chest'), n1(14, 30), 6);
  // 날개: 팔뼈와 손가락 셋, 그 사이의 막
  for (const s of LR) { const k = sg(s), R = V(k * .09, .82, -.05), E = V(k * .34, 1.02, -.1), w: W = p => { const t = sm(.26, .4, Math.abs(p.x)); return wt([['dkw' + s, 1 - t], ['dkx' + s, t]]); }, T = [V(k * .82, 1.16, -.2), V(k * .78, .86, -.26), V(k * .56, .66, -.24), V(k * .1, .62, -.12)];
    F.tube([R, V(k * .22, .97, -.07), E], u => .026 - .008 * u, WG, w, n1(8, 18), 7); horn(F, [E, E.clone().add(V(k * .01, .05, .02)), E.clone().add(V(k * .035, .1, .03))], .014, HORN, w, 8, 6);
    const ed = T.map(t => new THREE.QuadraticBezierCurve3(E, E.clone().lerp(t, .5).add(V(0, .05, .03)), t)), root = new THREE.QuadraticBezierCurve3(E, R.clone().add(V(0, -.02, -.02)), T[3]); ed[3] = root; for (let i = 0; i < 3; i++) F.tube(Array.from({ length: 7 }, (_, j) => ed[i].getPoint(j / 6)), u => .012 * (1 - .75 * u), WG, w, n1(8, 18), 6);
    for (let i = 0; i < 3; i++) F.grid((u, v) => { const a = ed[i].getPoint(v), b = ed[i + 1].getPoint(v), q = a.lerp(b, u), c = E.clone().lerp(q, 1 - .2 * Math.sin(u * PI) * v); c.z -= .045 * Math.sin(u * PI) * v; return c; }, n1(5, 11), n1(6, 14), false, FILM, w, { q: (u, v) => [u, v], out: V(0, 0, 1) }); }
  return F.done();
}

// ── 룬 아울
export const OWB: Bn = reg([
  ['hips', 'rig', 0, .5, 0], ['spine', 'hips', 0, .54, .01], ['chest', 'spine', 0, .62, .02], ['own', 'chest', 0, .8, .04], ['owt', 'hips', 0, .4, -.1],
  ...LR.flatMap(s => { const k = sg(s); return [['owa' + s, 'chest', k * .13, .7, 0], ['owb' + s, 'owa' + s, k * .34, .73, -.02], ['owc' + s, 'owb' + s, k * .55, .71, -.04], ['owf' + s, 'hips', k * .06, .33, .06]] as Bn; }), ['owr', 'own', 0, .87, -.02],
] as Bn);
export function carveOwl(lite: boolean) {
  const F = new Forge(lite ? .4 : .8), S = new Sculpt(), H = on('own'), n1 = (a: number, b: number) => lite ? a : b, DOWN: Mt = [0xffffff, 0, .9, 11], MET: Mt = [0xe0b458, .88, .26, 1], BEAK: Mt = [0xe8b048, .1, .35, 4], CLAW: Mt = [0x2c2830, 0, .3, 4], A = 0x3a4a86, B = 0x6a86c8, C = 0xe8ecf8, fe = (c: number): Mt => [c, 0, .75, 6];
  const body: W = p => { const c = sm(.44, .66, p.y); return wt([['chest', c], ['hips', 1 - c]]); };
  S.add([0, .56, 0], [.155, .205, .145], .05, body); S.add([0, .42, -.02], [.11, .1, .11], .05, body); S.add([0, .85, .03], [.165, .14, .14], .06, H); for (const k of [1, -1]) { S.add([k * .072, .86, .12], [.08, .085, .05], .03, H); S.mus(V(k * .06, .44, .03), V(k * .065, .33, .06), .05, .03, on('owf' + (k > 0 ? 'L' : 'R'))); }
  const paint = (p: P3, n: P3) => { const f = sm(.1, .7, n.z) * sm(.15, .06, Math.abs(p.x)), bar = sm(.2, .8, Math.sin(p.y * 95 + Math.abs(p.x) * 30)) * f * sm(.76, .7, p.y); return { q: [p.x * 3, p.y * 3] as [number, number], tint: mixC(mixC(A, C, f * .95 + .15 * sm(.2, 1, n.y)), B, bar * .8) }; };
  F.L.push(S.mesh(lite ? .026 : .0145, new THREE.Box3(V(-.24, .26, -.2), V(.24, 1.04, .26)), DOWN, paint));
  // 가슴·등 깃: 기와처럼 줄줄이
  for (let r = 0; r < n1(5, 8); r++) for (let i = 0; i < n1(9, 15); i++) { const N = n1(9, 15), a = (i + (r % 2) * .5) / N * T2, y = .72 - r * n1(.066, .042), q = V(Math.sin(a), .06 - .12 * r / 8, Math.cos(a)), R = .148 * Math.sqrt(Math.max(.25, 1 - ((y - .56) / .24) ** 2)), front = Math.cos(a) > .35; if (Math.abs(Math.sin(a)) > .9 && y > .6) continue; plate(F, V(Math.sin(a) * R * 1.04, y, Math.cos(a) * R), q, V(0, -1, -.1), .1, n1(.05, .034), fe(front ? (r % 2 ? C : 0xb8c6ec) : r % 2 ? A : 0x4a60a4), body, { lift: .012, ridge: .16, tip: 2, nu: n1(3, 5), nv: n1(3, 6) }); }
  // 얼굴: 심장 모양의 두 접시, 금 테 눈, 부리, 귀 깃
  for (const k of [1, -1]) { const c = V(k * .075, .865, .165); F.grid((u, v) => { const a = u * T2, r = v * (.088 + .012 * Math.cos(a - k * .7)); return c.clone().add(V(Math.sin(a) * r, Math.cos(a) * r * 1.08, -.034 * (v * v) + .014 * Math.sin(v * PI))); }, n1(14, 32), n1(4, 8), true, fe(C), H, { out: V(0, 0, 1), q: (u, v) => [(u * 24) % 1 * 2 - 1, v], shade: (_u, v) => .72 + .28 * v }); for (let i = 0; i < n1(14, 26); i++) { const a = i / n1(14, 26) * T2; if (Math.sin(a) * k < -.8) continue; plate(F, c.clone().add(V(Math.sin(a) * .084, Math.cos(a) * .09, -.028)), V(Math.sin(a) * .3, Math.cos(a) * .3, 1), V(Math.sin(a), Math.cos(a), -.2), .04, .014, fe(i % 2 ? A : B), H, { lift: .006, nu: 3, nv: 4 }); }
    ring(F, c.clone().add(V(0, 0, .018)), V(0, 0, 1), .049, .007, MET, H, n1(18, 40), 6); eye(F, c.clone().add(V(0, 0, .014)), .043, H);
    for (let i = 0; i < 4; i++) plate(F, V(k * (.07 + i * .016), .965 - i * .004, .06 - i * .012), V(k * .2, .1, 1), V(k * (.55 + i * .12), 1, -.35), .17 - i * .025, .022, fe(i % 2 ? B : A), H, { lift: .01, ridge: .3, tip: 1.5, nu: 4, nv: n1(5, 8) }); }
  horn(F, [V(0, .86, .185), V(0, .84, .225), V(0, .805, .232), V(0, .785, .215)], .024, BEAK, H, n1(8, 18), 9);
  for (let r = 0; r < n1(3, 6); r++) for (let i = 0; i < n1(8, 14); i++) { const a = PI + ((i + (r % 2) * .5) / n1(8, 14) - .5) * 3.9, b = .35 + r * n1(.42, .2), q = V(Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)); plate(F, V(q.x * .168, .85 + q.y * .142, .03 + q.z * .142), q, V(q.x * .3, -1, q.z * .4), .075, n1(.045, .028), fe((r + i) % 3 ? A : 0x4a60a4), H, { lift: .01, ridge: .16, tip: 2, nu: 3, nv: n1(3, 5) }); }
  // 이마의 룬과 뒤에 뜬 룬 고리
  F.ball([0, .955, .135], [.018, .026, .012], LIGHT, H, { seg: 12 }); ring(F, V(0, .955, .133), V(0, .35, 1), .026, .006, MET, H, n1(14, 30), 6); { const c = V(0, .87, -.13), w = on('owr'), P = (a: number, r: number) => c.clone().add(V(Math.sin(a) * r, Math.cos(a) * r, 0)); ring(F, c, V(0, 0, 1), .27, .008, LIGHT, w, n1(40, 96), 6); ring(F, c, V(0, 0, 1), .225, .004, LIGHT, w, n1(36, 80), 5); for (let i = 0; i < 8; i++) { const a = i / 8 * T2; F.tube([P(a, .23), P(a + .07, .248), P(a, .265)], () => .005, LIGHT, w, 6, 5); if (i % 2 === 0) crystal(F, P(a, .275), P(a, 1).sub(c), .06, .012, LIGHT, w, 5, i); } }
  // 목걸이 띠
  ring(F, V(0, .735, .03), V(0, 1, .2), .148, .012, MET, on('chest'), n1(28, 64), 7); F.ball([0, .69, .185], [.022, .03, .014], LIGHT, on('chest'), { seg: 12 });
  // 꼬리깃·발
  for (let i = -3; i < 4; i++) feather(F, lite, V(i * .02, .4, -.1 - .006 * Math.abs(i)), V(i * .12, -.75, -.75), V(0, .6, -.8), .24 - .015 * Math.abs(i), .034, fe(i % 2 ? B : A), on('owt'), .02, true);
  for (const s of LR) { const k = sg(s), w = on('owf' + s); for (let i = -1; i < 3; i++) { const a = i < 2 ? i * .5 : PI, d = V(Math.sin(a), 0, Math.cos(a)), c = V(k * .065, .305, .07); horn(F, [c, c.clone().addScaledVector(d, .045).add(V(0, -.008, 0)), c.clone().addScaledVector(d, .07).add(V(0, -.045, 0))], .013, i < 2 ? CLAW : CLAW, w, n1(6, 12), 6); } }
  // 날개: 덮깃 두 줄, 둘째·첫째 칼깃
  for (const s of LR) { const k = sg(s), AR = new THREE.CatmullRomCurve3([V(k * .1, .7, 0), V(k * .22, .755, .005), V(k * .36, .735, -.015), V(k * .52, .735, -.035), V(k * .6, .7, -.045)]), w: W = p => { const x = Math.abs(p.x), b = sm(.28, .38, x), c = sm(.5, .6, x); return wt([['owa' + s, 1 - b], ['owb' + s, b * (1 - c)], ['owc' + s, b * c]]); }, wAt = (x: number): W => { const q = V(k * x, 0, 0), L = (w as (p: P3) => [string, number][])(q); return L; };
    F.tube(Array.from({ length: 9 }, (_, i) => AR.getPointAt(i / 8)), u => .034 - .016 * u, fe(A), w, n1(10, 24), 8); const N = n1(9, 15); for (let i = 0; i < N; i++) { const t = (i + .5) / N, c = AR.getPointAt(t), o = sm(.45, 1, t), d = V(k * (.05 + 1.35 * o), -1 + .75 * o, -.18); feather(F, lite, c, d, V(0, 0, 1), .25 + .12 * bell(t, .8, .25) - .03 * (1 - t), .036, fe(i % 2 ? A : 0x2c3a70), wAt(Math.abs(c.x)), .02, true); }
    for (const [r, l, col] of [[0, .15, B], [1, .085, C]] as const) for (let i = 0; i < N; i++) { const t = (i + .5 + r * .5) / (N + .5), c = AR.getPointAt(Math.min(.98, t)).add(V(0, .004, .014 + r * .008)), o = sm(.45, 1, t); plate(F, c, V(0, .1, 1), V(k * (.05 + 1.1 * o), -1 + .5 * o, 0), l, .027, fe(i % 2 ? col : mixC(col, A, .25)), wAt(Math.abs(c.x)), { lift: .008, ridge: .2, tip: 2, nu: 4, nv: n1(4, 6) }); } }
  return F.done();
}

// ── 아이언 토터스
export const TTB: Bn = reg([
  ['hips', 'rig', 0, .3, 0], ['spine', 'hips', 0, .32, .06], ['chest', 'spine', 0, .32, .14], ['ttn', 'chest', 0, .3, .32], ['tth', 'ttn', 0, .37, .47], ['ttt', 'hips', 0, .2, -.42],
  ...LR.flatMap(s => { const k = sg(s); return [['ttf' + s, 'chest', k * .24, .24, .24], ['ttb' + s, 'hips', k * .24, .24, -.24]] as Bn; }),
] as Bn);
export function carveTortoise(lite: boolean) {
  const F = new Forge(lite ? .4 : .8), S = new Sculpt(), H = on('tth'), HP = on('hips'), n1 = (a: number, b: number) => lite ? a : b, SKIN: Mt = [0xffffff, 0, .7, 10], IRON: Mt = [0x7e8896, .88, .34, 0], IR2: Mt = [0x565e6c, .88, .42, 0], BR: Mt = [0xc8924a, .85, .32, 1], CLAW: Mt = [0xd8c8a0, 0, .4, 4], MOSS: Mt = [0x5a7a34, 0, .95, 11];
  // 살: 목, 머리(둥근 이마와 부리), 짧고 굵은 다리, 꼬리
  const nk: W = p => { const t = sm(.36, .46, p.z); return wt([['chest', 1 - sm(.24, .34, p.z)], ['tth', t], ['ttn', Math.max(0, sm(.24, .34, p.z) - t)]]); };
  S.rod([V(0, .28, .22), V(0, .29, .34), V(0, .34, .44)], u => .095 - .015 * u, .05, nk, 6); S.add([0, .385, .5], [.098, .092, .105], .04, H); S.add([0, .355, .585], [.066, .05, .05], .03, H); for (const k of [1, -1]) { S.add([k * .06, .35, .5], [.05, .045, .065], .03, H); S.cut([k * .068, .405, .565], [.024, .024, .02], .008); S.cut([k * .02, .375, .637], [.007, .007, .01], .004); } S.groove([V(.075, .335, .52), V(.05, .328, .61), V(0, .325, .638), V(-.05, .328, .61), V(-.075, .335, .52)], () => .006, .01, 9);
  for (const [b, z] of [['ttf', .24], ['ttb', -.24]] as const) for (const s of LR) { const k = sg(s), w = on(b + s); S.mus(V(k * .2, .27, z * .95), V(k * .27, .1, z * 1.18), .085, .04, w); S.add([k * .275, .05, z * 1.2], [.075, .05, .085], .03, w); for (let i = -1; i < 2; i++) horn(F, [V(k * .275 + i * .035, .045, z * 1.2 + .07), V(k * .275 + i * .04, .04, z * 1.2 + .105), V(k * .275 + i * .04, .012, z * 1.2 + .118)], .018, CLAW, w, n1(5, 10), 7); }
  S.rod([V(0, .22, -.34), V(0, .18, -.46), V(0, .15, -.56)], u => .05 * (1 - u) + .01, .03, on('ttt'), 6); S.add([0, .22, 0], [.3, .09, .36], .04, HP);
  const paint = (p: P3, n: P3) => { const spot = sm(.55, .8, hash(Math.floor(p.x * 18) * 2.7 + Math.floor(p.y * 18) * 5.1 + Math.floor(p.z * 18) * 1.9)); return { q: [sm(.2, -.7, n.y), 34] as [number, number], tint: mixC(mixC(0x7a8c5a, 0x47553a, spot * .55 + .3 * sm(.1, -.8, n.y)), 0xb8b888, sm(.42, .3, p.y) * sm(.45, .55, p.z) * .5) }; };
  F.L.push(S.mesh(lite ? .028 : .0145, new THREE.Box3(V(-.4, -.01, -.62), V(.4, .52, .68)), SKIN, paint));
  for (const k of [1, -1]) { eye(F, V(k * .072, .405, .566), .023, H, .75); plate(F, V(k * .066, .432, .55), V(k * .6, .5, .6), V(k * .3, -.2, .9), .05, .03, IRON, H, { lift: .01, nu: 5, nv: 5 }); }
  // 투구: 이마 판과 볏
  F.grid((u, v) => { const a = (u * 2 - 1) * 1.35, b = .15 + 1.25 * v; return V(Math.sin(a) * Math.sin(b) * .108, .388 + Math.cos(b) * .104, .492 + Math.cos(a) * Math.sin(b) * .114 - .02 * (1 - v)); }, n1(10, 24), n1(6, 14), false, IRON, H, { out: V(0, 1, .3), q: (u, v) => [u * 2 - 1, v] }); F.tube(Array.from({ length: 14 }, (_, i) => { const a = (i / 13 * 2 - 1) * 1.35; return V(Math.sin(a) * .108, .404, .492 + Math.cos(a) * .115); }), () => .008, BR, H, n1(14, 34), 6); for (let i = 0; i < 4; i++) horn(F, [V(0, .475 - i * .012, .55 - i * .045), V(0, .51 - i * .006, .52 - i * .05), V(0, .535 - i * .012, .47 - i * .055)], .016, BR, H, n1(6, 12), 6);
  // 등딱지: 바탕 돔, 여섯모 강철판, 놋쇠 이음, 가장자리 판
  const D = (th: number, r: number, o = 0) => { const a = r * PI / 2; return V(Math.sin(th) * Math.sin(a) * (.355 + o), .25 + Math.cos(a) * (.265 + o), Math.cos(th) * Math.sin(a) * (.42 + o) - .02); };
  F.grid((u, v) => D(u * T2, v, -.012), n1(20, 48), n1(8, 18), true, [0x6a4a26, .6, .5, 1], HP, { q: (u, v) => [u, v] });
  const hex = (th: number, r: number, R: number, m: Mt) => { const c = D(th, r), n = c.clone().sub(V(0, .22, -.02)).multiply(V(1 / .126, 1 / .07, 1 / .176)).normalize(), x = (Math.abs(n.y) > .97 ? V(1, 0, 0) : V(0, 1, 0).cross(n)).normalize(), y = n.clone().cross(x), hx = (a: number) => Math.cos(PI / 6) / Math.cos(((a % (PI / 3)) + PI / 3) % (PI / 3) - PI / 6); F.grid((u, v) => { const a = u * T2, q = v < .35 ? 0 : v < .7 ? .72 : v < .9 ? .92 : 1, h = v < .35 ? .034 : v < .7 ? .028 : v < .9 ? .016 : -.012; const k = q * R * hx(a), p = c.clone().addScaledVector(x, Math.cos(a) * k).addScaledVector(y, Math.sin(a) * k).addScaledVector(n, h); return p; }, n1(12, 24), 5, true, m, HP, { out: n, q: (u, v) => [u * 2 - 1, v], shade: (_u, v) => .7 + .3 * (1 - v) }); return { c, n }; };
  const top = hex(0, .0, .15, IRON); for (let i = 0; i < 6; i++) { const { c, n } = hex((i + .5) / 6 * T2, .5, .152, i % 2 ? IRON : IR2); horn(F, [c.clone().addScaledVector(n, .025), c.clone().addScaledVector(n, .065), c.clone().addScaledVector(n, .115).add(V(0, .02, 0))], .03, BR, HP, n1(6, 14), 8); } for (let i = 0; i < 12; i++) hex((i + .5) / 12 * T2, .85, .104, i % 2 ? IR2 : IRON);
  ring(F, V(0, .25, -.02), V(0, 1, 0), .4, .024, BR, HP, n1(48, 110), 9, { f: a => 1 + .07 * Math.cos(a * 2) }); for (let i = 0; i < n1(14, 20); i++) { const a = (i + .5) / n1(14, 20) * T2, o = V(Math.sin(a), 0, Math.cos(a)); plate(F, V(o.x * .355, .265, o.z * .42 - .02), V(o.x, .75, o.z), V(o.x, -.35, o.z), .12, n1(.075, .058), i % 2 ? IRON : IR2, HP, { lift: .014, ridge: .25, tip: 2.6, nu: n1(4, 7), nv: n1(4, 7) }); }
  // 꼭대기의 룬 수정과 이끼
  for (let i = 0; i < 6; i++) { const a = i / 6 * T2; crystal(F, top.c.clone().add(V(Math.sin(a) * .035 * (i ? 1 : 0), .02, Math.cos(a) * .035 * (i ? 1 : 0))), V(Math.sin(a) * .4 * (i ? 1 : 0), 1, Math.cos(a) * .4 * (i ? 1 : 0)), i ? .09 + .03 * hash(i) : .17, i ? .018 : .028, LIGHT, HP, 6, i); } ring(F, top.c.clone().add(V(0, .03, 0)), V(0, 1, 0), .062, .012, BR, HP, n1(18, 40), 7);
  for (let i = 0; i < n1(20, 60); i++) { const h = hash(i * 1.7), th = -2.2 + .9 * hash(i * 2.9), r = .3 + .45 * hash(i * 4.3), c = D(th, r, .02), n = c.clone().sub(V(0, .2, 0)).normalize(); tuft(F, c, n.clone().add(V(h - .5, -.2, hash(i * 5.1) - .5)), V(h - .5, .3, 1), .05 + .03 * h, n1(.02, .012), MOSS, HP, { nv: 3, sway: .1 }); }
  return F.done();
}

const flap = (P: Pose, a: string, b: string, c: string | null, up: number, bend: number) => LR.forEach(s => { const k = sg(s); rot(P, a + s, 0, 0, k * up); rot(P, b + s, 0, 0, k * bend); if (c) rot(P, c + s, 0, 0, k * bend * .8); });
const clips: Record<string, () => Record<MobAct, THREE.AnimationClip>> = {
  drakeling: () => {
    const tail = (P: Pose, a: number, o = 0) => { rot(P, 'dk1', -o, .16 * S1(a)); rot(P, 'dk2', -o * .5, .22 * S1(a - .8)); rot(P, 'dk3', .1, .28 * S1(a - 1.6)); }, fly = (t: number, n: number, y: number, pitch: number): Pose => { const a = t * T2, w = a * n, P: Pose = { hips: { p: [0, y + .05 * S1(a) - .03 * S1(w), 0], e: [pitch, 0, 0] } }; flap(P, 'dkw', 'dkx', null, .15 + .75 * S1(w), .35 * S1(w - 1.1)); tail(P, a, .1); rot(P, 'dkn', -pitch * .4 + .04 * S1(a)); rot(P, 'dkh', -pitch * .5, .12 * S1(a + .6)); LR.forEach(s => { rot(P, 'dkl' + s, .35 + pitch * .6 + .08 * S1(a + 1)); rot(P, 'dka' + s, .1 * S1(a + 2)); }); return P; };
    return { idle: clip('dk_idle', 2.4, DLB, t => fly(t, 4, .5, .05), {}, 60), walk: clip('dk_walk', 1.2, DLB, t => fly(t, 3, .5, .28), { speed: 3 }, 44), run: clip('dk_run', .9, DLB, t => fly(t, 3, .48, .5), { speed: 5 }, 44),
      atk: clip('dk_atk', .7, DLB, t => { const b = sm(0, .3, t) * (1 - sm(.36, .5, t)), f = sm(.36, .5, t) * (1 - sm(.75, 1, t)), P = fly(t, 2, .5, .05 - .3 * b + .3 * f); P.hips!.p![2] = -.1 * b + .16 * f; rot(P, 'dkn', -.35 * b + .3 * f); rot(P, 'dkh', -.35 * b + .25 * f); rot(P, 'dkj', .1 * b + .55 * f); return P; }, { raise: .3, contact: .5 }, 36), die: clip('dk_die', 1, DLB, t => fly(t, 2, .5 * (1 - t), 0), { raise: .05, contact: .7 }, 20) };
  },
  runeowl: () => {
    const fly = (t: number, n: number, y: number, pitch: number): Pose => { const a = t * T2, w = a * n, P: Pose = { hips: { p: [0, y + .05 * S1(a) - .035 * S1(w), 0], e: [pitch, 0, 0] } }; flap(P, 'owa', 'owb', 'owc', .1 + .7 * S1(w), .3 * S1(w - 1)); rot(P, 'owt', .1 - pitch * .3 + .08 * S1(w + 1)); rot(P, 'own', -pitch * .85, .3 * S1(a) * sm(.1, .5, Math.abs(S1(a)))); P.owr = { e: [0, 0, a] }; LR.forEach(s => rot(P, 'owf' + s, .3 + pitch)); return P; };
    return { idle: clip('ow_idle', 3.2, OWB, t => fly(t, 4, .62, 0), {}, 70), walk: clip('ow_walk', 1.5, OWB, t => fly(t, 3, .62, .35), { speed: 3 }, 48), run: clip('ow_run', 1.1, OWB, t => fly(t, 3, .6, .7), { speed: 5 }, 48),
      atk: clip('ow_atk', .8, OWB, t => { const b = sm(0, .32, t) * (1 - sm(.4, .55, t)), f = sm(.4, .55, t) * (1 - sm(.78, 1, t)), P = fly(t, 1, .62 + .06 * b, -.25 * b + .15 * f); flap(P, 'owa', 'owb', 'owc', .95 * b - .55 * f, .35 * b - .2 * f); P.owr = { e: [0, 0, 3 * t], s: [1 + .35 * f, 1 + .35 * f, 1] }; rot(P, 'own', -.2 * b + .2 * f); return P; }, { raise: .32, contact: .55 }, 40), die: clip('ow_die', 1, OWB, t => fly(t, 2, .62 * (1 - t), 0), { raise: .05, contact: .7 }, 20) };
  },
  irontort: () => {
    const go = (t: number, st: number, up: number, amt: number): Pose => { const a = t * T2, P: Pose = { hips: { p: [0, .012 * amt * S1(a * 2) + .006 * S1(a), 0], e: [.02 * amt * S1(a * 2 + 1), 0, .05 * amt * S1(a)] } }; const L = [['ttfL', 0], ['ttbR', .1], ['ttfR', .5], ['ttbL', .6]] as const; for (const [b, o] of L) { const p = (t + o) % 1, g = p < .55 ? 1 - 2 * p / .55 : -1 + 2 * sm(.55, 1, p); P[b] = { e: [-st * g, 0, 0], p: [0, p < .55 ? 0 : up * S1((p - .55) / .45 * PI), 0] }; } rot(P, 'ttn', -.05 + .05 * S1(a), .1 * (1 - amt) * S1(a)); rot(P, 'tth', .05 * S1(a + 1), .18 * (1 - amt) * S1(a - .4)); rot(P, 'ttt', 0, .3 * S1(a)); return P; };
    return { idle: clip('tt_idle', 4, TTB, t => go(t, 0, 0, 0), {}, 40), walk: clip('tt_walk', .8, TTB, t => go(t, .5, .05, 1), { speed: 1.1 }, 32), run: clip('tt_run', .42, TTB, t => go(t, .75, .08, 1.5), { speed: 3 }, 28),
      atk: clip('tt_atk', .8, TTB, t => { const b = sm(0, .32, t) * (1 - sm(.38, .5, t)), f = sm(.38, .5, t) * (1 - sm(.75, 1, t)), P: Pose = { hips: { p: [0, .05 * b, -.12 * b + .26 * f], e: [-.22 * b + .16 * f, 0, 0] } }; P.ttn = { p: [0, 0, -.09 * b + .1 * f], e: [0, 0, 0] }; rot(P, 'tth', .3 * b - .2 * f); LR.forEach(s => { rot(P, 'ttf' + s, -.5 * b + .4 * f); rot(P, 'ttb' + s, .3 * f); }); return P; }, { raise: .32, contact: .5 }, 36), die: clip('tt_die', 1, TTB, () => ({ hips: { p: [0, 0, 0] } }), { raise: .05, contact: .7 }, 8) };
  },
};
export const PET3_BODY: Record<'drakeling' | 'runeowl' | 'irontort', Body> = {
  drakeling: { B: DLB, look: { plate: 0xc83c1e, trim: 0xd8a848, glow: 0xffa030, self: .14 }, k: 1, own: clips.drakeling, foot: [.6, .4] },
  runeowl: { B: OWB, look: { plate: 0x3a4a86, trim: 0xe0b458, glow: 0x7ad8ff, self: .16 }, k: 1, own: clips.runeowl, foot: [.6, .4] },
  irontort: { B: TTB, look: { plate: 0x7e8896, trim: 0xc8924a, glow: 0x70f0c0, self: .1 }, k: 1, own: clips.irontort, foot: [.8, .9] },
};
export const PET3_CARVE = { drakeling: carveDrakeling, runeowl: carveOwl, irontort: carveTortoise };
