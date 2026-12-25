// 변신 「근위병 모습」의 몸(201): 용의 피가 흐르는 근위병. 긴 주둥이의 용 머리, 앞으로 숙인 목, 거꾸로 꺾인 다리, 땅에 끌리는 꼬리, 무기 대신 발톱.
// 근위대였던 흔적은 한쪽 어깨 갑옷·목가리개·팔뚝 보호대와 붉은 앞천에만 남김. 동작은 괴물 묶음(mut)에 꼬리·턱을 더함.
import * as THREE from 'three';
import { Forge, rigOf, type Mt, type W } from './knight3d.ts';
import { Sculpt, bx } from './sculpt3d.ts';
import { flesh } from './flesh3d.ts';
import { hash, pleats } from './cloth3d.ts';
import { DARK, LIGHT, LR, PI, T2, V, bell, gridOf, horn, jOf, plate, reg, sg, sm, warp, type Bn, type P3 } from './formkit3d.ts';

export const DBONES: Bn = reg([
  ['hips', 'rig', 0, 1.08, -.1], ['spine', 'hips', 0, 1.24, -.05], ['chest', 'spine', 0, 1.5, .06], ['head', 'chest', 0, 1.86, .33],
  ...LR.flatMap(s => { const k = sg(s); return [['uarm' + s, 'chest', k * .315, 1.63, .06], ['farm' + s, 'uarm' + s, k * .42, 1.29, .01], ['hand' + s, 'farm' + s, k * .47, .95, .1], ['thigh' + s, 'hips', k * .15, 1.05, -.06], ['shin' + s, 'thigh' + s, k * .245, .64, .17], ['foot' + s, 'shin' + s, k * .262, .27, -.13]] as Bn; }),
  ['fjaw', 'head', 0, 1.87, .4], ['ft1', 'hips', 0, 1.03, -.26], ['ft2', 'ft1', 0, .84, -.55], ['ft3', 'ft2', 0, .62, -.85], ['ft4', 'ft3', 0, .42, -1.16], ['ft5', 'ft4', 0, .3, -1.5],
] as Bn);
const J = jOf(DBONES);
const SC: Mt = [0x4c6a5e, .06, .46, 10], PL_: Mt = [0x7d9484, .1, .42, 4], BELLY = 0xc2a672, HORN: Mt = [0x8c7a60, .05, .42, 4], CLAW: Mt = [0x1a1614, .15, .3, 4], TOOTH: Mt = [0xdccfae, 0, .35, 4], IRON: Mt = [0x7a828f, .6, .36, 0], IRON2: Mt = [0x4e545f, .6, .42, 0], GOLD: Mt = [0xdba23e, .7, .3, 1], RED: Mt = [0x9c141b, 0, .82, 2], HIDE: Mt = [0x2c1c12, 0, .8, 3], GUM: Mt = [0x3a0f10, 0, .4, 3];
const H: W = [['head', 1]], JW: W = [['fjaw', 1]], C: W = [['chest', 1]], HP: W = [['hips', 1]];
const spineW: W = p => { const a = sm(1.3, 1.5, p.y), h = 1 - sm(1.08, 1.28, p.y); return ([['chest', a], ['hips', h], ['spine', Math.max(0, 1 - a - h)]] as [string, number][]).filter(e => e[1] > .001); };
const neckW: W = p => { const t = sm(1.62, 1.84, p.y + p.z * .25 - .04); return [['head', t], ['chest', 1 - t]]; };
const TL = ['hips', 'ft1', 'ft2', 'ft3', 'ft4', 'ft5'], TP = [V(0, 1.1, -.08), ...TL.slice(1).map(n => J[n]), V(0, .27, -1.9), V(0, .34, -2.28)], TC = new THREE.CatmullRomCurve3(TP);
const TZ = TL.map(n => J[n].z), tailW: W = p => { if (p.z > TZ[1]) { const t = sm(-.1, TZ[1], p.z); return [['hips', 1 - t], ['ft1', t]]; } for (let i = 1; i < 5; i++) if (p.z > TZ[i + 1]) { const t = (TZ[i] - p.z) / (TZ[i] - TZ[i + 1]); return [[TL[i], 1 - t], [TL[i + 1], t]]; } return [['ft5', 1]]; };
/** 배 쪽(누런 가로 비늘) 정도 */
const bellyOf = (p: P3, n: P3) => p.z > -.2 ? sm(.35, .75, n.z - Math.abs(n.x) * .55) * sm(.19, .1, Math.abs(p.x)) * sm(.95, 1.08, p.y) : sm(.35, .8, -n.y) * sm(-2.2, -1.7, p.z);

export function carveDrakon(lite: boolean) {
  const F = new Forge(lite ? .42 : 1), D = lite ? .4 : 1, G = gridOf(F, D), S = new Sculpt();
  // ── 몸통: 깊은 가슴, 잘록한 허리, 솟은 등
  S.add([0, 1.52, .05], [.2, .2, .175], .06, spineW, [.25, 0, 0]); S.add([0, 1.29, .0], [.135, .17, .12], .07, spineW); S.add([0, 1.09, -.08], [.165, .12, .145], .06, HP); S.add([0, 1.63, -.05], [.2, .1, .12], .06, C);
  for (const k of [1, -1]) {
    S.add([k * .1, 1.55, .165], [.105, .085, .055], .03, C, [-.3, k * .45, k * -.15]); S.mus(V(k * .1, 1.52, .18), V(k * .29, 1.6, .09), .05, .035, [['chest', .75], ['uarm' + (k > 0 ? 'L' : 'R'), .25]], .7);
    S.mus(V(k * .2, 1.6, -.03), V(k * .11, 1.24, -.05), .062, .04, spineW, .7); S.rod([V(k * .045, 1.62, -.13), V(k * .05, 1.36, -.115), V(k * .045, 1.12, -.17)], () => .034, .03, spineW, 8);
    S.rod([V(k * .04, 1.76, .13), V(k * .15, 1.72, .02), V(k * .27, 1.67, .03)], u => .068 - .02 * u, .05, C, 7); S.add([k * .19, 1.6, -.1], [.085, .1, .04], .03, C, [0, k * -.4, k * .2]);
    for (let i = 0; i < 4; i++) S.rod([V(k * .1, 1.42 - i * .035, .15 - i * .008), V(k * .16, 1.44 - i * .035, .09), V(k * .175, 1.47 - i * .035, .0)], u => .014 * Math.sin((.1 + .8 * u) * PI), .014, spineW, 6);
    S.mus(V(k * .09, 1.38, .1), V(k * .1, 1.13, .02), .036, .03, spineW, .8);
  }
  // ── 목: 굵고 앞으로 굽음
  const NC = new THREE.CatmullRomCurve3([V(0, 1.56, .02), V(0, 1.72, .1), V(0, 1.84, .2), V(0, 1.9, .31)]); S.rod(NC.points, u => .118 - .036 * u, .06, neckW, 9); for (const k of [1, -1]) { S.rod([V(k * .09, 1.64, .14), V(k * .075, 1.76, .19), V(k * .055, 1.85, .28)], u => .036 - .01 * u, .03, neckW, 7); S.rod([V(k * .06, 1.72, .0), V(k * .06, 1.84, .1), V(k * .05, 1.93, .22)], u => .036 - .008 * u, .03, neckW, 7); }
  // ── 머리: 넓은 뒤통수, 솟은 눈썹뼈, 길고 각진 주둥이, 콧등 능선
  S.add([0, 1.925, .35], [.088, .075, .105], .03, H); S.rod([V(0, 1.945, .4), V(0, 1.925, .5), V(0, 1.9, .62)], u => .052 - .014 * u, .03, H, 7); S.rod([V(0, 1.905, .44), V(0, 1.888, .54), V(0, 1.876, .645)], u => .058 - .016 * u, .022, H, 7); S.add([0, 1.9, .665], [.04, .034, .034], .02, H);
  for (const k of [1, -1]) {
    S.rod([V(k * .045, 1.985, .3), V(k * .078, 1.996, .37), V(k * .066, 1.964, .455), V(k * .03, 1.938, .53)], u => .029 - .013 * u, .016, H, 8); S.rod([V(k * .095, 1.9, .3), V(k * .088, 1.898, .4), V(k * .054, 1.888, .5)], u => .03 - .014 * u, .022, H, 7);
    S.cut([k * .078, 1.947, .428], [.024, .0165, .036], .012, [0, k * -.42, k * -.3]); S.add([k * .064, 1.945, .425], [.02, .017, .024], .004, H); S.add([k * .024, 1.922, .668], [.015, .014, .017], .01, H); S.cut([k * .031, 1.922, .684], [.006, .0075, .011], .005, [0, k * .5, k * .5]);
    S.groove([V(k * .05, 1.915, .5), V(k * .044, 1.905, .57), V(k * .034, 1.9, .63)], u => .006, .01, 6); S.rod([V(k * .066, 1.868, .41), V(k * .053, 1.862, .52), V(k * .036, 1.857, .64)], u => .0135 - .003 * u, .01, H, 8);
  }
  // 아래턱
  const Q = new Sculpt(); Q.rod([V(0, 1.85, .37), V(0, 1.822, .48), V(0, 1.812, .62)], u => .042 - .012 * u, .02, JW, 7); for (const k of [1, -1]) { Q.rod([V(k * .078, 1.88, .34), V(k * .064, 1.836, .43), V(k * .046, 1.826, .54), V(k * .02, 1.824, .645)], u => .025 - .009 * u, .016, JW, 9); Q.mus(V(k * .08, 1.93, .33), V(k * .068, 1.845, .4), .024, .02, [['head', .5], ['fjaw', .5]]); } Q.cut([0, 1.87, .55], [.036, .026, .13], .01); Q.add([0, 1.807, .635], [.018, .016, .02], .012, JW);
  // ── 꼬리
  S.rod(TP, u => .128 * (1 - u) ** .85 + .012, .05, tailW, 22);
  // ── 팔다리: 힘줄 선 근육, 큰 손, 거꾸로 꺾인 다리
  for (const s of LR) {
    const k = sg(s), ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], th = J['thigh' + s], sh = J['shin' + s], ft = J['foot' + s], at = (a: P3, b: P3, t: number, x = 0, z = 0) => a.clone().lerp(b, t).add(V(k * x, 0, z));
    const aw: W = p => { const t = sm(fa.y - .06, fa.y + .06, p.y); return [['farm' + s, 1 - t], ['uarm' + s, t]]; }, SW: W = [['uarm' + s, .65], ['chest', .35]], hw: W = [['hand' + s, 1]];
    S.add(ua.clone().add(V(k * .016, .012, 0)), [.112, .112, .112], .05, SW); S.rod([ua, at(ua, fa, .5, .012, .005), fa], u => .07 - .012 * u, .03, aw, 6); S.mus(at(ua, fa, .12, .0, .04), at(ua, fa, .95, 0, .034), .066, .02, aw, 1.1); S.mus(at(ua, fa, .1, .014, -.04), at(ua, fa, .92, .012, -.034), .06, .02, aw);
    S.rod([fa, at(fa, ha, .5), ha], u => .056 - .016 * u, .025, aw, 6); S.mus(at(ua, fa, .9, .03, .01), at(fa, ha, .66, .022, .012), .06, .018, aw); S.mus(at(fa, ha, .0, -.024, .0), at(fa, ha, .62, -.014, .012), .05, .018, aw); S.add(fa.clone().add(V(0, .01, -.045)), [.026, .034, .03], .02, aw);
    // 손: 손등과 굵은 손가락 셋 + 엄지, 큰 발톱
    const d = ha.clone().sub(fa).normalize(), pc = ha.clone().addScaledVector(d, .055); S.add(pc, [.04, .062, .05], .025, hw); S.rod([ha.clone().addScaledVector(d, -.03), pc], () => .034, .02, hw, 2);
    for (let i = 0; i < 3; i++) { const z = (1 - i) * .036, a = pc.clone().add(V(k * .008, -.045, z + .004)), b = a.clone().add(V(k * .012, -.062 - .006 * +(i === 1), z * .5 + .012)), c = b.clone().add(V(-k * .018, -.05, z * .15 + .012)); S.rod([a, b, c], u => .0205 - .004 * u + .003 * bell(u, .5, .1), .01, hw, 8); horn(F, [b.clone().lerp(c, .72), c.clone().add(V(-k * .006, -.022, .006)), c.clone().add(V(-k * .03, -.062, .02)), c.clone().add(V(-k * .064, -.09, .026))], .0185, CLAW, hw, 16, 10, 0, 1.3); }
    { const a = pc.clone().add(V(-k * .02, -.0, .045)), b = a.clone().add(V(-k * .028, -.045, .036)), c = b.clone().add(V(-k * .012, -.04, .012)); S.rod([a, b, c], u => .021 - .004 * u, .012, hw, 6); horn(F, [b.clone().lerp(c, .7), c.clone().add(V(-k * .004, -.02, .0)), c.clone().add(V(-k * .02, -.066, -.01))], .0175, CLAW, hw, 14, 10, 0, 1.3); }
    const lw: W = p => { const kn = sm(sh.y - .08, sh.y + .08, p.y), hp = .6 * sm(.84, 1.08, p.y), fo = 1 - sm(ft.y - .05, ft.y + .06, p.y); return ([['hips', hp], ['thigh' + s, kn * (1 - hp)], ['shin' + s, (1 - kn) * (1 - fo)], ['foot' + s, (1 - kn) * fo]] as [string, number][]).filter(e => e[1] > .001); }, fw: W = [['foot' + s, 1]];
    S.rod([th.clone().add(V(k * .015, .02, 0)), at(th, sh, .5, .012, -.004), sh], u => .115 - .052 * u, .04, lw, 7); S.mus(at(th, sh, -.04, .03, .04), at(th, sh, .98, .008, .03), .088, .03, lw, 1.05); S.mus(at(th, sh, -.02, .01, -.07), at(th, sh, .8, .0, -.05), .082, .03, lw); S.mus(at(th, sh, .05, -.05, .0), at(th, sh, .75, -.03, .0), .062, .03, lw); S.add(sh.clone().add(V(0, .0, .03)), [.05, .058, .042], .025, lw);
    S.rod([sh, at(sh, ft, .5, .004, .0), ft], u => .062 - .026 * u, .025, lw, 6); S.mus(at(sh, ft, -.08, .0, -.035), at(sh, ft, .7, .004, -.028), .062, .02, lw); S.mus(at(sh, ft, .04, .02, .02), at(sh, ft, .7, .01, .016), .036, .018, lw); S.add(ft.clone().add(V(0, .012, -.03)), [.03, .042, .032], .02, lw); S.rod([at(sh, ft, .55, 0, -.045), ft.clone().add(V(0, .02, -.04))], () => .017, .016, lw, 3);
    // 발허리와 발가락 셋, 뒷발톱
    const B = V(ft.x + k * .012, .062, ft.z + .17); S.rod([ft, ft.clone().lerp(B, .55).add(V(0, .012, -.012)), B], u => .04 - .002 * u, .02, fw, 6); S.add(B.clone().add(V(0, -.012, .01)), [.062, .04, .06], .02, fw);
    for (let i = -1; i < 2; i++) { const a = B.clone().add(V(i * .042, -.004, .035)), b = a.clone().add(V(i * .026, .014, .062)), c = b.clone().add(V(i * .016, -.03, .055)); S.rod([a, b, c], u => .03 - .007 * u + .003 * bell(u, .5, .12), .012, fw, 7); horn(F, [b.clone().lerp(c, .7), c.clone().add(V(i * .005, .01, .026)), c.clone().add(V(i * .012, -.004, .06)), c.clone().add(V(i * .014, -.034, .084))], .022, CLAW, fw, 16, 10, 0, 1.25); }
    horn(F, [V(ft.x - k * .02, .07, ft.z + .11), V(ft.x - k * .034, .062, ft.z + .05), V(ft.x - k * .04, .02, ft.z + .01)], .017, CLAW, fw, 12, 8, 0, 1.2);
    // 팔꿈치·장딴지의 겉비늘
    for (let i = 0; i < 4; i++) plate(F, at(ua, fa, .06 + i * .22, .088 - .005 * i, -.012), V(k, .25, -.2), V(k * .1, -1, -.15), .15, .078 - .006 * i, PL_, aw, { lift: .024 }); for (let i = 0; i < 4; i++) plate(F, at(th, sh, .02 + i * .2, .104 - i * .013, .01), V(k, .1, .1), V(k * .1, -1, .2), .19, .088 - .009 * i, PL_, lw, { lift: .022 }); for (let i = 0; i < 4; i++) plate(F, at(sh, ft, .02 + i * .22, .0, .052 - i * .006), V(k * .15, .3, 1), V(0, -1, -.5), .13, .05 - .004 * i, PL_, lw, { lift: .016 });
    horn(F, [fa.clone().add(V(k * .005, .012, -.05)), fa.clone().add(V(k * .012, .035, -.11)), fa.clone().add(V(k * .015, .09, -.165))], .026, HORN, aw, 16, 10, .1);
  }
  const paint = (p: P3, n: P3) => { const b = bellyOf(p, n), face = p.y > 1.8 && p.z > .28; return { q: [b, face ? .021 : p.y < .3 ? .024 : .036] as [number, number], tint: undefined as number | undefined, shade: (1 + .5 * b) * (face ? .95 : 1) }; };
  const cA = new THREE.Color(SC[0]), cB = new THREE.Color(BELLY), cc = new THREE.Color(), tinted = (p: P3, n: P3) => { const o = paint(p, n); if (o.q[0] > .02) o.tint = cc.copy(cA).lerp(cB, o.q[0] * .8).getHex(); return o; };
  const hb = bx([0, 1.93, .49], [.13, .12, .24]); F.L.push(S.mesh(lite ? .02 : .0125, new THREE.Box3(V(-.62, -.01, -2.35), V(.62, 2.05, .75)), SC, tinted, lite ? [] : [hb])); if (!lite) F.L.push(S.mesh(.0062, hb, SC, tinted)); F.L.push(Q.mesh(lite ? .015 : .0062, bx([0, 1.85, .49], [.12, .11, .21]), SC, tinted));
  // ── 눈·이빨·혀
  for (const k of [1, -1]) { F.ball([k * .073, 1.946, .43], [.0135, .0105, .018], LIGHT, H, { seg: 14, rot: [0, k * -.4, 0] }); F.ball([k * .083, 1.946, .4345], [.0045, .0108, .0035], DARK, H, { seg: 8, rot: [0, k * -.4, 0] });
    for (let i = 0; i < 9; i++) { const t = i / 8, z = .455 + .205 * t, x = k * (.058 - .026 * t ** 1.4), l = [.026, .04, .026, .036, .024, .03, .028, .052, .034][i]; horn(F, [V(x, 1.868, z), V(x * 1.04, 1.868 - l * .6, z + .002), V(x * .98, 1.868 - l, z - .004)], .0072, TOOTH, H, 6, 6, 0, 1.2); if (i < 8) horn(F, [V(x * .9, 1.835, z + .012), V(x * .95, 1.835 + l * .5, z + .014), V(x * .9, 1.835 + l * .85, z + .01)], .0065, TOOTH, JW, 6, 6, 0, 1.2); } }
  F.grid((u, v) => V((u * 2 - 1) * .022 * (1 - .5 * v * v), 1.846 + .008 * Math.sin(v * 4) - .01 * (u * 2 - 1) ** 2, .42 + v * .2), 6, 10, false, GUM, JW, { out: V(0, 1, 0) });
  // ── 뿔: 뒤로 크게 휜 한 쌍, 뺨과 턱의 작은 뿔, 볏
  for (const k of [1, -1]) {
    horn(F, [V(k * .055, 1.965, .33), V(k * .1, 2.05, .24), V(k * .165, 2.15, .13), V(k * .22, 2.28, .06), V(k * .235, 2.43, .05), V(k * .2, 2.57, .1), V(k * .15, 2.66, .17)], .047, HORN, H, 70, 14, .14, 1.05); horn(F, [V(k * .086, 1.93, .3), V(k * .15, 1.96, .22), V(k * .21, 2.02, .15), V(k * .235, 2.11, .12)], .028, HORN, H, 34, 10, .1);
    horn(F, [V(k * .092, 1.89, .32), V(k * .13, 1.87, .25), V(k * .15, 1.87, .18)], .02, HORN, H, 18, 9, .08); horn(F, [V(k * .06, 1.835, .4), V(k * .085, 1.795, .35), V(k * .09, 1.77, .29)], .016, HORN, JW, 14, 8); horn(F, [V(k * .055, 1.99, .425), V(k * .068, 2.025, .39), V(k * .07, 2.05, .345)], .014, HORN, H, 12, 8);
  }
  for (let i = 0; i < 3; i++) horn(F, [V(0, 1.955 - i * .012, .5 + i * .055), V(0, 1.982 - i * .014, .485 + i * .055), V(0, 1.995 - i * .017, .465 + i * .055)], .012 - .002 * i, HORN, H, 8, 7);
  // ── 등줄기 가시: 목에서 꼬리 끝까지, 가운데가 가장 큼
  const RC = new THREE.CatmullRomCurve3([V(0, 2.0, .24), V(0, 1.9, .06), V(0, 1.77, -.08), V(0, 1.6, -.17), V(0, 1.38, -.16), V(0, 1.2, -.22), ...TP.slice(2).map((p, i) => p.clone().add(V(0, .115 * (1 - (i + 1.6) / 7.2) ** .85, 0)))]), RN = lite ? 19 : 25;
  for (let i = 0; i < RN; i++) { const t = (i + .3) / RN, c = RC.getPointAt(t), g = RC.getTangentAt(t), n = V(0, -g.z, g.y).normalize(), n2 = n.z > .2 && c.z > 0 ? n : n.y < -.1 ? n.negate() : n, h = .055 + .1 * bell(t, .28, .17) + .05 * bell(t, .6, .3) + .05 * bell(t, .97, .05), w: W = c.y > 1.8 && c.z > .1 ? neckW : c.z > -.24 && c.y > 1.2 ? spineW : tailW, b = c.clone().addScaledVector(n2, -.02);
    F.grid((u, v) => { const a = u * T2, q = (1 - v) ** .8; return b.clone().addScaledVector(n2, v * h).addScaledVector(g, (Math.cos(a) * .042 * q + v * v * .075) * (h / .13 + .35)).add(V(Math.sin(a) * .0125 * q, 0, 0)); }, 10, 6, true, HORN, w); }
  // 꼬리 끝의 칼날 비늘
  for (const k of [1, -1]) for (let i = 0; i < 3; i++) { const c = TC.getPointAt(.84 + i * .055); plate(F, c, V(k * .25, 1, 0), V(k * .8, .1, -1), .2 - .03 * i, .034, HORN, [['ft5', 1]], { lift: .01, tip: 1.2 }); }
  // ── 남은 갑옷: 목가리개, 왼어깨 겹판(왕관 문장), 가죽 끈, 허리띠
  for (let i = 0; i < 3; i++) { const at = (u: number, v: number) => { const a = (u * 2 - 1) * PI, r = .15 + .026 * i + .045 * v, y = 1.79 - i * .042 - v * .055 - .055 * Math.cos(a) - .035 * bell(a, 0, .5); return V(Math.sin(a) * r * 1.08, y, .07 + Math.cos(a) * r * .98); }; G(at, 60, 6, i % 2 ? IRON2 : IRON, C, { shade: (_u, v) => .45 + .55 * sm(0, .6, v) }); F.tube(Array.from({ length: 22 }, (_, j) => at(j / 22, 1)), () => .0062, GOLD, C, lite ? 30 : 70, lite ? 5 : 7, true); }
  { const s = 'L', SH: W = [['uarmL', .6], ['chest', .4]], ua = J['uarm' + s]; for (let i = 4; i >= 0; i--) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -(.34 + i * .27))), c = ua.clone().add(V(.012 + i * .02, .035 - i * .046, 0)), rx = .15 - i * .007, ry = .125 - i * .007, rz = .172 - i * .009, B = 1.62, at = (a: number, t: number, e = 0) => V(Math.sin(t) * Math.sin(a) * (rx + e), Math.cos(t) * (ry + e) - .02 * bell(Math.sin(a), 1, .5) * t, Math.sin(t) * Math.cos(a) * (rz + e)).applyQuaternion(q).add(c), AR = i ? 1.65 - i * .06 : PI, ag = (u: number) => PI / 2 + (u * 2 - 1) * AR;
      G((u, v) => at(ag(u), (i ? .75 : .001) + v * (B - (i ? .75 : 0))), i ? 50 : 80, i ? 9 : 18, i % 2 ? IRON2 : IRON, SH, { shade: (_u, v) => 1 - .35 * sm(.82, 1, v), out: i ? V(1, .3, 0) : undefined }); F.tube(Array.from({ length: 22 }, (_, j) => at(ag(i ? j / 21 : j / 22), B, .001)), () => .0072, GOLD, SH, lite ? 26 : 60, lite ? 5 : 7, !i); if (!lite) for (let j = 0; j < 5; j++) { const p = at(PI / 2 + (j - 2) * .5, B - .17, .003); F.ball([p.x, p.y, p.z], [.0075, .0075, .0075], GOLD, SH, { seg: 8 }); } }
    for (const [x, z, l] of [[.0, .0, .17], [.03, .085, .12], [.03, -.085, .12]]) { const a = ua.clone().add(V(.03 + x, .145 - Math.abs(z) * .5, z)); horn(F, [a, a.clone().add(V(.025, l * .55, z * .3)), a.clone().add(V(.02, l, z * .8))], .03, IRON2, SH, 18, 10); F.turn(a.clone().add(V(0, .008, 0)), a.clone().add(V(.02, 1, 0)), [[0, .028], [.006, .037], [.016, .037], [.022, .028]], GOLD, SH, { seg: lite ? 10 : 20 }); } }
  F.tube([V(.18, 1.72, .12), V(.08, 1.6, .235), V(-.06, 1.44, .2), V(-.17, 1.3, .08)], () => .019, HIDE, spineW, 30, 8, false, .4); F.ball([.02, 1.535, .238], [.034, .034, .014], GOLD, C, { seg: 20, f: d => 1 + .1 * Math.cos(Math.atan2(d.x, d.y) * 8) * (1 - Math.abs(d.z)) }); F.ball([.02, 1.535, .25], [.014, .017, .01], LIGHT, C, { seg: 12 });
  F.turn(V(0, 0, -.07), V(0, 1, -.07), [[1.1, .168], [1.104, .184], [1.112, .188], [1.15, .188], [1.158, .184], [1.162, .168]], HIDE, HP, { k: .92, seg: lite ? 30 : 60 }); for (const y of [1.106, 1.156]) F.tube(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * T2; return V(Math.sin(a) * .188, y, -.07 + Math.cos(a) * .173); }), () => .0062, GOLD, HP, lite ? 26 : 60, 6, true); F.ball([0, 1.13, .108], [.048, .05, .016], GOLD, HP, { seg: 24, f: d => 1 + .1 * Math.cos(Math.atan2(d.x, d.y) * 8) * (1 - Math.abs(d.z)) });
  // 팔뚝 보호대
  for (const s of LR) { const k = sg(s), fa = J['farm' + s], ha = J['hand' + s], A: W = [['farm' + s, 1]]; F.turn(fa, ha, [[.09, .066], [.1, .078], [.14, .078], [.2, .07], [.27, .058], [.285, .062]], IRON, A, { seg: lite ? 18 : 44, rim: [0, 1], rimM: GOLD, rw: .0065, f: a => 1 + .07 * bell(Math.abs(a - k * PI / 2), 0, .4) }); for (let i = 0; i < 3; i++) { const p = fa.clone().lerp(ha, .36 + i * .16).add(V(k * (.076 - i * .006), 0, 0)); horn(F, [p, p.clone().add(V(k * .032, .01, -.008)), p.clone().add(V(k * .064, .036, -.016))], .0135, IRON2, A, 10, 8); } }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - +(j > 1); i++) { const a = (i - (j > 1 ? .5 : 1)) * .62, c = J.uarmR.clone().add(V(-.05 - j * .036 - .03 * Math.cos(a), .115 - j * .06, Math.sin(a) * .1)); plate(F, c, V(-.75 - j * .2, .8 - j * .3, Math.sin(a) * .8), V(-.6 + j * .1, -.8, Math.sin(a) * .3), .13, .062, PL_, [['uarmR', .7], ['chest', .3]], { lift: .02 }); }
  for (const k of [1, -1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) { const y = 1.66 - j * .085, x = k * (.075 + i * .075); plate(F, S.hit(V(x, y, -.6), V(0, 0, 1), -.002), V(k * (.2 + i * .35), .2, -1), V(k * .12, -1, -.12), .125, .046, PL_, spineW, { lift: .016 }); }
  // ── 붉은 앞천·뒤천: 주름지고 끝이 찢김
  const legs = (p: P3): [string, number][] => { const t = sm(1.08, .7, p.y) * .75, l = sm(-.16, .16, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, rag = (x: number) => .5 + .5 * Math.sin(x * 5 + 2 * Math.sin(x * 2.3)) * hash(Math.floor(x * 2.7));
  for (const f of [1, -1]) { const PL = pleats(9, f > 0 ? 11 : 27, .9), at = (u: number, v: number) => { const x = u * 2 - 1, t = v * (1 - .22 * rag(u * 7 + f)), w = f > 0 ? .115 + .035 * t : .13 + .05 * t; return V(x * w, 1.118 - t * .62, f > 0 ? .1 + .075 * sm(0, .2, t) + .05 * t - .03 * x * x + .022 * PL((x) * PI, t) : -.24 - .12 * t + .05 * x * x - .022 * PL(x * PI, t)); };
    if (f > 0) { G(at, 44, 30, RED, legs, { q: (u, v) => [u * 2 - 1, v], sway: (_u, v) => v * v * .5, out: V(0, 0, f), shade: (u, v) => .62 + .38 * PL((u * 2 - 1) * PI, v) }); for (const u of [0, 1]) F.tube(Array.from({ length: 10 }, (_, i) => at(u, i / 9 * .98)), () => .0055, GOLD, legs, 26, 6); const cr = (x: number, y: number) => at(.5 + x / .3, (1.118 - y) / .62 / .86).add(V(0, 0, .007)); F.tube([cr(-.05, .84), cr(-.055, .91), cr(-.028, .875), cr(0, .93), cr(.028, .875), cr(.055, .91), cr(.05, .84), cr(0, .835)], () => .0055, GOLD, legs, 60, 6, true); } }
  return warp(F.done(), ['head', 'fjaw'], J.head, -.1, 1.14);   // 괴물 동작이 윗몸을 숙이므로 머리를 미리 들어 둠
}
export const drakonGeo = (lite = false) => flesh('drakon', lite), drakonBase = () => rigOf(drakonGeo(true), 'drakon', DBONES);
/** 꼬리·턱: k 는 동작 이름. 몸이 흔들리는 반대로 꼬리가 늦게 따라감 */
export function drakonMove(k: string) {
  const S = Math.sin, tail = (a: number, amp: number, up: number, lag = .8): Record<string, [number, number, number]> => Object.fromEntries([1, 2, 3, 4, 5].map(i => ['ft' + i, [up * (i < 3 ? .5 : 1), amp * (.5 + .22 * i) * S(a - i * lag), 0] as [number, number, number]]));
  return (t: number): Record<string, [number, number, number]> => { const a = t * T2;
    if (k === 'walk') return { ...tail(a, .16, .02), fjaw: [.05, 0, 0] }; if (k === 'run') return { ...tail(a, .2, .1), fjaw: [.16 + .06 * S(a * 2), 0, 0] };
    if (k === 'atk') { const b = sm(.1, .5, t) * (1 - sm(.6, .75, t)), f = sm(.62, .8, t) * (1 - sm(.86, 1, t)); return { ...Object.fromEntries([1, 2, 3, 4, 5].map(i => ['ft' + i, [.08 * b, (-.28 * b + .4 * f) * (.6 + .16 * i), 0] as [number, number, number]])), fjaw: [.12 + .5 * sm(.3, .6, t) * (1 - sm(.8, .95, t)), 0, 0] }; }
    return { ...tail(a, .13, .0), fjaw: [.06 + .04 * S(a), 0, 0] }; };
}
export const DRAKON = { plate: 0x4a4e58, trim: 0xc08c34, glow: 0xffb030, self: .1 };
/** 괴물 동작의 너무 웅크린 윗몸을 조금 세움(뼈마다 앞뒤 기울기, 라디안) */
export const DRAKON_UP = (k: string): Record<string, number> => k === 'idle' ? { spine: -.3, chest: -.28, head: -.18 } : { spine: -.13, chest: -.13, head: -.12 };
