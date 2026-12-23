// 늪 짐승 셋(3D v96, sculpt3d): 거머리인(둥근 빨판 입·아가미·사마귀·지느러미), 도마뱀인(긴 주둥이·뿔·배 비늘판·굵은 꼬리), 수정 거머리(등에 수정).
import * as THREE from 'three';
import { Forge, sm, type Mt, type W } from './knight3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { arm, finesse, leg, type JJ } from './anat3d.ts';
import { skirt, spineW } from './ghoul3d.ts';

const HIDE: Mt = [0xffffff, 0, .46, 1], CLAW: Mt = [0x3a3028, .05, .35, 3], TOOTH: Mt = [0xcabd94, 0, .34, 3], IRON: Mt = [0x4a3a30, .6, .6, 3], GUM: Mt = [0x6c2026, 0, .28, 6], VOID: Mt = [0x050304, 0, .3, 5], LIGHT: Mt = [0xffffff, 0, .4, 8], FIN: Mt = [0xffffff, .05, .3, 9];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, H: W = [['head', 1]], HP: W = [['hips', 1]];
const rnd = (i: number, s: number) => { const y = Math.sin(i * s + s) * 43758.5; return y - Math.floor(y); };
const NK: W = p => { const t = sm(1.6, 1.74, p.y); return [['head', t], ['chest', 1 - t]]; };
const spike = (F: Forge, P: THREE.Vector3[], r: number, m: Mt, w: W, n = 8, s = 9, flat = 1) => F.tube(P, u => r * (1 - .95 * u ** 1.25), m, w, n, s, false, flat);

export function leechBody(kind: number, lite: boolean, J: JJ) {
  const F = new Forge(lite ? .5 : 1), S = new Sculpt(), tw = spineW, liz = kind === 1, C: W = [['chest', 1]];
  // ── 몸통
  if (liz) { S.add([0, 1.46, -.01], [.172, .18, .132], .05, tw); S.add([0, 1.24, -.03], [.128, .2, .1], .06, tw); S.add([0, 1.06, -.03], [.142, .095, .112], .05, tw); }
  else { S.add([0, 1.47, -.015], [.19, .175, .145], .06, tw); S.add([0, 1.225, .035], [.198, .185, .185], .07, tw); S.add([0, 1.05, -.02], [.17, .11, .135], .06, tw); S.add([0, 1.56, -.055], [.15, .105, .1], .06, tw); }
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s];
    S.rod([V(0, 1.7, .03), V(k * .08, 1.68, .0), V(k * .16, 1.645, -.005), ua.clone().add(V(-k * .01, .02, -.005))], u => (liz ? .05 : .062) - .016 * u, .045, C, 7); S.mus(V(k * .19, 1.58, -.02), V(k * .1, 1.28, -.06), .055, .04, tw, .8);
    if (liz) { S.add([k * .13, 1.575, -.01], [.085, .075, .066], .035, C); S.add([k * .082, 1.51, .082], [.09, .07, .034], .022, tw, [-.16, k * .42, k * -.2]); S.mus(V(k * .15, 1.38, .05), V(k * .1, 1.14, .045), .032, .02, tw, .8); S.rod([V(k * .04, 1.45, -.13), V(k * .042, 1.25, -.12), V(k * .036, 1.08, -.12)], () => .03, .02, tw, 7); }
    else { S.add([k * .1, 1.5, .055], [.085, .1, .07], .07, tw); S.groove([V(0, 1.4 - .01, .155), V(k * .08, 1.392, .15), V(k * .17, 1.42, .08)], u => .007 * (1 - .4 * u), .035, 8); for (let i = 0; i < 3; i++) { const y = 1.33 - i * .08, x = .2 + .012 * i; S.groove([V(k * x, y + .01, -.09), V(k * (x + .02), y, .0), V(k * (x - .035), y - .012, .11)], u => .006 * Math.sin(PI * (.1 + .8 * u)), .022, 8); } }   // 처진 가슴, 옆구리 살 접힘
    for (let i = 0; i < 3; i++) { const z = .055 - i * .045, a = V(k * (liz ? .066 : .098), 1.672 - i * .016, z); S.groove([a.clone().add(V(0, .034, -.008)), a.clone().add(V(0, 0, .006)), a.clone().add(V(0, -.032, -.006))], u => .0085 * Math.sin(PI * (.08 + .84 * u)), .007, 7); S.rod([a.clone().add(V(0, .036, .014)), a.clone().add(V(k * .006, 0, .026)), a.clone().add(V(0, -.034, .014))], () => .007, .012, NK, 6); }   // 아가미
  }
  if (liz) for (let i = 0; i < 9; i++) { const y = 1.45 - i * .044; S.groove([-1, -.5, 0, .5, 1].map(x => S.hit(V(x * .075, y + .012 * x * x, .4), V(0, 0, -1), -.001)), () => .0045, .009, 8); }   // 배 비늘판
  else { S.cut([0, 1.2, .225], [.012, .016, .02], .018); S.groove([V(-.17, 1.085, .09), V(-.08, 1.062, .17), V(0, 1.055, .185), V(.08, 1.062, .17), V(.17, 1.085, .09)], () => .008, .03, 10); }
  // ── 목과 머리
  let paintHead: (p: THREE.Vector3) => number, eyes: () => void, box: THREE.Box3;
  if (liz) {
    S.rod([V(0, 1.58, .0), V(0, 1.7, .05), V(0, 1.79, .12)], u => .078 - .012 * u, .05, NK, 7);
    S.add([0, 1.822, .145], [.079, .066, .1], .03, H); S.add([0, 1.8, .3], [.05, .036, .165], .035, H, [.13, 0, 0]); S.add([0, 1.782, .455], [.036, .026, .04], .02, H); S.rod([V(0, 1.86, .2), V(0, 1.833, .32), V(0, 1.806, .44)], () => .011, .02, H, 7);
    for (const k of [1, -1]) {
      S.rod([V(k * .02, 1.852, .335), V(k * .055, 1.876, .27), V(k * .078, 1.872, .2), V(k * .074, 1.855, .13)], u => .0135 * Math.sin(PI * (.12 + .76 * u)) ** .6, .012, H, 9); S.cut([k * .068, 1.838, .25], [.02, .0155, .026], .01, [0, k * .45, 0]); S.rod([V(k * .05, 1.812, .31), V(k * .074, 1.813, .24), V(k * .078, 1.82, .16)], () => .0095, .012, H, 7);
      S.add([k * .062, 1.775, .13], [.034, .055, .055], .03, H, [.3, 0, 0]); S.cut([k * .019, 1.802, .487], [.0065, .005, .01], .006, [0, k * .6, 0]); S.add([k * .02, 1.808, .47], [.011, .009, .016], .01, H);
      S.rod([V(k * .066, 1.755, .13), V(k * .058, 1.7, .2), V(k * .046, 1.682, .32), V(k * .018, 1.68, .435)], u => .019 - .005 * u, .02, H, 10); S.rod([V(k * .05, 1.758, .21), V(k * .046, 1.752, .34), V(k * .03, 1.747, .45)], () => .0085, .01, H, 8);
    }
    S.add([0, 1.683, .3], [.042, .013, .14], .015, H); S.add([0, 1.69, .43], [.026, .014, .022], .014, H); S.add([0, 1.735, .14], [.05, .04, .05], .025, H); S.cut([0, 1.722, .355], [.037, .021, .145], .008);
    paintHead = p => sm(1.08, .97, Math.hypot(p.x / .039, (p.y - 1.722) / .0245, (p.z - .355) / .155)); box = new THREE.Box3(V(-.14, 1.63, .03), V(.14, 1.93, .53));
    eyes = () => { for (const k of [1, -1]) {
      F.ball([k * .062, 1.838, .245], [.0155, .0145, .0175], VOID, H, { seg: 22, rot: [0, k * .4, 0] }); F.ball([k * .0665, 1.8385, .25], [.0118, .0105, .0135], LIGHT, H, { seg: 20, rot: [0, k * .4, 0] }); F.ball([k * .0768, 1.8385, .2535], [.0028, .0096, .0026], VOID, H, { seg: 12, rot: [0, k * 1.0, 0] });
      for (let i = 0; i < 9; i++) { const z = .275 + i * .0225, x = k * (.0465 - i * .0027), L = [.018, .026, .02, .016, .019, .024, .031, .024, .016][i]; spike(F, [V(x, 1.757, z), V(x * 1.05, 1.757 - L * .5, z + .001), V(x * .98, 1.757 - L, z - .002)], .0058, TOOTH, H, 5, 8); if (i % 4 !== 1) spike(F, [V(x * .95, 1.694, z - .011), V(x, 1.694 + L * .45, z - .011), V(x * .95, 1.694 + L * .85, z - .013)], .0052, TOOTH, H, 5, 8); }
      const hr = (P: THREE.Vector3[], r: number) => F.tube(P, u => r * (1 - .94 * u) * (1 + .055 * Math.sin(u * 95) * (1 - u)), CLAW, H, 46, 14); hr([V(k * .048, 1.862, .14), V(k * .085, 1.93, .05), V(k * .105, 1.955, -.06), V(k * .098, 2.01, -.16)], .027); hr([V(k * .07, 1.81, .1), V(k * .13, 1.83, .03), V(k * .155, 1.87, -.05)], .018); hr([V(k * .062, 1.755, .1), V(k * .11, 1.735, .05), V(k * .135, 1.75, -.01)], .013);
      F.grid((u, v) => { const a = u * 1.5 - .5, o = V(k * .068, 1.78, .09), r = .02 + .1 * v * (.8 + .2 * Math.abs(Math.sin(u * 9.4))); return o.add(V(k * r * .75 * Math.cos(a * .6), r * Math.sin(a), -r * .75)); }, 18, 8, false, FIN, H, { q: (u, v) => [u * 3, v], out: V(k, 0, .4) }); }   // 볏처럼 펴진 볼 막
      F.tube([V(0, 1.706, .22), V(0, 1.712, .33), V(0, 1.712, .42), V(0, 1.7, .49)], u => .017 - .008 * u, GUM, H, 14, 10, false, .4); for (const k of [1, -1]) spike(F, [V(k * .001, 1.7, .485), V(k * .01, 1.694, .52), V(k * .022, 1.698, .55)], .0055, GUM, H, 6, 7); };
  } else {
    const A = V(0, 1.72, .05), B = V(0, 1.77, .335), n = B.clone().sub(A).normalize(), y = n.clone().cross(V(1, 0, 0)), on = (t: number, a: number, r: number) => A.clone().addScaledVector(n, t).add(V(Math.cos(a) * r, 0, 0)).addScaledVector(y, Math.sin(a) * r), ring = (t: number, r: number) => Array.from({ length: 13 }, (_, i) => on(t, i / 12 * PI * 2, r));
    S.rod([V(0, 1.56, -.03), V(0, 1.67, .01), V(0, 1.735, .09), on(.14, 0, 0)], u => .1 + .012 * u, .06, NK, 8); S.rod([A, B], u => .104 + .026 * u, .05, H, 6); for (const [t, r, q] of [[.07, .103, .014], [.13, .11, .015], [.19, .118, .015], [.245, .124, .017]]) S.rod(ring(t, r), () => q, .012, H, 24);   // 마디진 목통
    S.rod([on(.33, 0, 0), on(.2, 0, 0), on(.09, 0, 0)], u => .113 - .078 * u, .012, undefined, 7, true); S.rod(ring(.285, .128), () => .0185, .014, H, 26); for (let i = 0; i < 18; i++) { const p = on(.29, (i + .5) / 18 * PI * 2, .139); S.add(p, [.0135, .0135, .015], .009, H); }   // 빨판 입술
    for (const [t, r] of [[.235, .103], [.185, .082], [.14, .063]]) S.rod(ring(t, r), () => .009, .01, H, 20);
    paintHead = p => { const q = p.clone().sub(A), t = q.dot(n), r = q.addScaledVector(n, -t).length(); return sm(.3, .275, t) * sm(.0, .012, .118 - r + Math.max(0, t - .24) * -.1) * sm(.05, .08, t); }; box = new THREE.Box3(V(-.18, 1.55, -.02), V(.18, 1.96, .42));
    eyes = () => {
      for (const [t, r, N, L] of [[.268, .113, 20, .04], [.222, .095, 16, .036], [.176, .075, 13, .03], [.13, .056, 10, .024]]) for (let i = 0; i < N; i++) { const a = (i + t * 20) / N * PI * 2, p = on(t, a, r), c = on(t + .012, a, r - L * .5), e = on(t + .004, a, r - L); spike(F, [p, c, e], .0072 * (L / .036) ** .5, TOOTH, H, 6, 8); }
      for (const k of [1, -1]) for (let i = 0; i < 4; i++) { const a = PI / 2 - k * (.62 + i * .13), t = .225 - i * .05, p = on(t, a, .134 - i * .004), r = .0145 - i * .0022; F.ball([p.x, p.y, p.z], [r * 1.25, r * 1.25, r * 1.25], VOID, H, { seg: 16 }); const o = on(t + r * .55, a, .134 - i * .004 + r * .78); F.ball([o.x, o.y, o.z], [r * .52, r * .52, r * .52], LIGHT, H, { seg: 14 }); } };
  }
  // ── 사마귀와 비늘 혹
  if (!liz) for (let i = 0; i < 74; i++) { const a = .75 + rnd(i, 12.7) * (PI * 2 - 1.5), y = 1.12 + rnd(i, 7.3) * .52, r = .0055 + .009 * rnd(i, 3.1) ** 2, p = S.hit(V(Math.sin(a) * .5, y, Math.cos(a) * .5), V(-Math.sin(a), 0, -Math.cos(a)), .001); S.add(p, [r, r, r], .007, tw); }
  else for (const k of [1, -1]) for (let i = 0; i < 16; i++) { const a = PI - k * (.32 + .5 * rnd(i, 5.1)), y = 1.14 + i / 16 * .5, p = S.hit(V(Math.sin(a) * .5, y, Math.cos(a) * .5), V(-Math.sin(a), 0, -Math.cos(a)), .0); S.add(p, [.012, .018, .011], .008, tw); }
  const spine = Array.from({ length: 67 }, (_, i) => S.hit(V(0, 1.1 + i / 66 * .52, -.6), V(0, 0, 1), -.006)), P = (t: number) => spine[Math.min(66, Math.max(0, Math.round(t * 66)))].clone(), CR = Array.from({ length: 30 }, (_, i) => { const t = (i * .618) % 1, a = PI + (rnd(i, 5.1) - .5) * 1.9, y = 1.12 + t * .52; return { t, a, L: .05 + .25 * rnd(i, 4.7) ** 1.6, p: S.hit(V(Math.sin(a) * .5, y, Math.cos(a) * .5), V(-Math.sin(a), 0, -Math.cos(a)), -.014) }; });
  if (kind === 2) for (const { p, L } of CR) { const r = .016 + .075 * L; S.add(p, [r, r, r * .8], .022, tw); }   // 수정이 밀고 나온 살
  const b = liz ? { g: 1.18, m: 1.2, f: .3, claw: .06, len: 1.1 } : { g: 1.24, m: 1.22, f: .75, claw: .045, len: 1.12 }; arm(S, F, J, 'L', b, CLAW); arm(S, F, J, 'R', b, CLAW); leg(S, F, J, 'L', b, CLAW, liz ? 3 : 4); leg(S, F, J, 'R', b, CLAW, liz ? 3 : 4);
  // ── 꼬리(살갗과 한 덩어리)
  const T = liz ? [V(0, 1.06, -.06), V(0, .86, -.26), V(.03, .56, -.45), V(.1, .27, -.72), V(.2, .15, -1.0), V(.34, .22, -1.22)] : [V(0, 1.03, -.08), V(0, .88, -.21), V(0, .7, -.28), V(.015, .56, -.3)], tc = new THREE.CatmullRomCurve3(T); S.rod(T, u => (liz ? .098 : .082) * (1 - u) ** .72 + .006, .05, HP, liz ? 26 : 12);
  const pt = (p: THREE.Vector3) => { let sway = 0; if (p.z < -.12 && p.y < 1.0) { let bt = 9, bu = 0; for (let i = 0; i <= 12; i++) { const d = tc.getPointAt(i / 12).distanceTo(p); if (d < bt) { bt = d; bu = i / 12; } } if (bt < .12) sway = (liz ? 1.1 : .4) * bu * bu; }
    const f = liz ? sm(.11, .07, Math.abs(p.x)) * sm(.02, .07, p.z) * sm(1.02, 1.1, p.y) * sm(1.72, 1.6, p.y) : sm(.2, .09, Math.abs(p.x)) * sm(.02, .12, p.z) * sm(1.0, 1.08, p.y) * sm(1.62, 1.5, p.y); return { q: [Math.max(f, liz && p.z > .15 && p.y > 1.6 ? .7 * sm(1.76, 1.7, p.y) : 0), p.y > 1.6 ? paintHead(p) : 0] as [number, number], shade: 1 - .25 * sm(.75, .1, p.y), sway }; };
  const fine = finesse(J, box); F.L.push(S.mesh(lite ? .029 : .0165, new THREE.Box3(V(-.56, -.01, liz ? -1.28 : -.4), V(.56, 2.0, .44)), HIDE, pt, fine)); fine.forEach((q, i) => F.L.push(S.mesh(lite ? .0172 : i ? .0098 : .0084, q, HIDE, pt))); eyes();
  // ── 등줄기: 지느러미 / 가시 / 수정
  if (kind === 0) {
    const hh = (u: number) => .03 + .15 * Math.sin(Math.min(1, u * 1.08 + .04) * PI) ** .7; F.grid((u, v) => { const h = hh(u) * (.72 + .28 * Math.abs(Math.sin(u * 22))), p = P(u); return p.add(V(.01 * Math.sin(u * 22) * v, h * .4 * v, -h * v)); }, 66, 9, false, FIN, tw, { q: (u, v) => [u * 7, v], sway: (_u, v) => .1 * v, out: V(1, 0, 0) });
    for (let i = 0; i < 8; i++) { const u = (i + .5) / 7.5 * .92, h = hh(u), p = P(u); spike(F, [p, p.clone().add(V(0, h * .2, -h * .55)), p.clone().add(V(0, h * .44, -h * 1.08))], .0105, HIDE, tw, 9, 8); }
    for (const k of [1, -1]) { const s = k > 0 ? 'L' : 'R', a = J['farm' + s], e = J['hand' + s]; F.grid((u, v) => { const p = a.clone().lerp(e, .1 + u * .7), h = (.02 + .075 * Math.sin(u * PI) ** .7) * (.75 + .25 * Math.abs(Math.sin(u * 12.6))); return p.add(V(k * .018 + k * h * .45 * v, h * .45 * v, -.02 - h * v)); }, 26, 6, false, FIN, [['farm' + s, 1]], { q: (u, v) => [u * 4, v], out: V(k, 0, 0) }); }   // 아래팔 지느러미
  } else if (liz) {
    for (let i = 0; i < 13; i++) { const t = i / 12, p = P(t), h = .055 + .085 * Math.sin((t * .8 + .15) * PI); spike(F, [p.clone().add(V(0, -.004, .012)), p.clone().add(V(0, h * .3, -h * .55)), p.clone().add(V(0, h * .75, -h))], .027 + .008 * Math.sin(t * PI), FIN, tw, 9, 12, .5); }
    for (let i = 0; i < 15; i++) { const t = .06 + i * .056, p = tc.getPointAt(t), g = tc.getTangentAt(t), up = V(0, -g.z, g.y).normalize(); if (up.y < 0) up.negate(); const r = .098 * (1 - t) ** .72, h = .062 * (1 - t * .7); F.tube([p.clone().addScaledVector(up, r * .75), p.clone().addScaledVector(up, r + h * .5).addScaledVector(g, h * .2), p.clone().addScaledVector(up, r + h).addScaledVector(g, h * .7)], u => .019 * (1 - t * .6) * (1 - .95 * u), FIN, HP, 7, 9, false, .5); { const M = F.L[F.L.length - 1].attributes.aM; for (let j = 0; j < M.count; j++) M.setW(j, 1.1 * t * t); } }
  } else for (let i = 0; i < 30; i++) for (let c = 0; c < (CR[i].L > .1 && !lite ? 4 : 1); c++) {   // 모난 수정: 큰 것 둘레에 잔 수정이 돋음
    const { t, a, p: q, L: L0 } = CR[i], f = i * 5 + c, L = c ? L0 * (.28 + .3 * rnd(f, 6.7)) : L0, d = V(Math.sin(a) * .8 + (rnd(f, 9.3) - .5) * (c ? 1.1 : .3), .35 + t * .6 + (c ? rnd(f, 2.9) - .5 : 0), Math.cos(a)).normalize(), r0 = .009 + .07 * L, p = q.clone().add(c ? V((rnd(f, 3.3) - .5) * .07, (rnd(f, 8.1) - .5) * .07, 0) : V(0, 0, 0)).addScaledVector(d, -.016);
    F.tube([p, p.clone().addScaledVector(d, L * .5), p.clone().addScaledVector(d, L)], u => r0 * (u < .74 ? .8 + u * .27 : (1 - u) * 3.85) + .0004, FIN, tw, 12, 6, false, .82); const g = F.L[F.L.length - 1].toNonIndexed(); g.computeVertexNormals(); g.setIndex(Array.from({ length: g.attributes.position.count }, (_, k) => k)); F.L[F.L.length - 1] = g; const Q = g.attributes.aQ, X = g.attributes.position; for (let k = 0; k < Q.count; k++) Q.setXY(k, 0, THREE.MathUtils.clamp(V(X.getX(k), X.getY(k), X.getZ(k)).sub(p).dot(d) / L, 0, 1)); }
  skirt(F, { y: 1.07, r: liz ? [.152, .122] : [.19, .165], z: liz ? -.03 : -.005, L: liz ? .4 : .32, n: lite ? 44 : 92, seed: 2 + kind }, IRON); return F;
}
