// 235 사람 변신, 기사 나머지 둘: 그림 워든(Lv 85)·블러드스틸 챔피언(Lv 350). 앞의 셋(human3d.ts)과 투구·어깨·천의 짜임을 달리함
import { forge } from './humansex3d.ts';
import { type Mt } from './knight3d.ts';
import { V, bell, sm } from './formkit3d.ts';
import { DARK, HJ, belt, burst, cloak, fauld, gorget, hem, mailTorso, pauldron, rivet, skirt, skirtW, tasset, tor, torW, type Sf } from './human3d.ts';
import { C, HD, LR, ab, belly, cuirass, mantle, neckW, on, plates, sg } from './humankit3d.ts';
const PI = Math.PI, T2 = PI * 2, H = HJ.head, { sin, cos, abs, min } = Math;

/** Lv 85 그림 워든: 위가 판판한 큰 통투구, 발목까지 오는 먹빛 겉옷과 사슬, 가죽 어깨 두건. 장식은 겉옷의 별과 쇠 테뿐 */
export function carveWarden(lite: boolean) {
  const F = forge(lite ? .5 : 1), ST: Mt = [0x6c7074, .86, .46, 0], DK: Mt = [0x383b3f, .84, .52, 0], ML: Mt = [0x585c62, .8, .5, 6], CL: Mt = [0x26292e, 0, .9, 2], TR: Mt = [0x6a5f4c, 0, .85, 2], LE: Mt = [0x35231a, 0, .66, 3], BR: Mt = [0x7a6748, .85, .45, 1]; F.gold = BR;
  mailTorso(F, 1.02, 1.8, .012, ML); skirt(F, ML, { y: 1.13, e: .02, len: a => .56 + .012 * cos(a * 12), fl: .06, n: 7, fd: .006, w: skirtW(.95, 1.15, .85, .075), seg: 56, nv: 8, q: (u, v) => [u * 74, v * 28] });
  // 긴 겉옷: 앞뒤 트임, 허리띠
  const f0: Sf = (u, v) => { const a = u * T2, b = ab(a), y = 1.17 + (1.74 - .16 * bell(b, 1.57, .4) - .05 * bell(b, 0, .4) - 1.17) * v; return tor(a, y, .026 + .007 * abs(sin(a * 7 + 1)) * sm(1.45, 1.2, y)); }; F.grid(f0, 56, 14, true, CL, torW, { shade: (u, v) => 1 - .3 * abs(sin(u * T2 * 7 + 1 + PI / 2)) * sm(.45, .05, v) }); hem(F, f0, { v: 1 }, .006, TR, torW, 56, true);
  for (const [a0, a1] of [[.05, PI - .05], [PI + .05, T2 - .05]] as [number, number][]) { const f = skirt(F, CL, { y: 1.175, e: .062, len: a => .93 + .02 * sin(a * 5), fl: .28, a0, a1, n: 7, fd: .026, w: skirtW(.98, 1.16, .92, .1), seg: 40, nv: 13, hem: TR, hr: .008, side: TR }); void f; }
  burst(F, tor(0, 1.53, .034), V(0, .1, 1), V(0, 1, 0), .085, TR, null, C, .72);
  belt(F, 1.185, .04, .055, LE, BR, on('hips'), .01, .34); { const a = tor(1.35, 1.17, .08), d = V(.2, -.62, -.3).normalize(); F.tube([a, a.clone().addScaledVector(d, .42), a.clone().addScaledVector(d, .78)], u => .025 - .008 * u, LE, [['hips', .6], ['thighL', .4]], 10, 8, false, .55); }
  mantle(F, LE, DK, { L: .2, out: .06, cut: [12, .035], fd: .006 });
  for (const s of LR) pauldron(F, s, i => i % 2 ? DK : ST, DK, { n: 3, R: [.132, .112, .145], up: .034, tilt: .55, step: .052, ridge: .06, tip: .012, rr: .0062, out: .012 });
  plates(F, ST, DK, DK, ML, { q: 1, cuff: .086, toe: .2 });
  // 통투구: 원통, 위는 판판하고 살짝 들림. 십자 덧쇠, 숨구멍
  { const z = H.z + .004, R = (a: number, y: number) => .128 * (1 - .05 * sm(H.y + .1, H.y + .28, y)) + .012 * bell(ab(a), 0, .16), yt = H.y + .272, yb = H.y - .062, f: Sf = (u, v) => { const a = u * T2, y = yb + (yt - .02 * (1 - cos(a)) * .5 - yb) * v - .03 * bell(ab(a), 0, .4) * (1 - v), r = R(a, y); return V(sin(a) * r, y, z + cos(a) * r * 1.14); }, tp: Sf = (u, v) => { const p = f(u, 1), r = 1 - v; return V(p.x * r, p.y + .02 * sin(v * PI / 2), z + (p.z - z) * r); };
    F.grid(f, 48, 12, true, ST, neckW, { shade: (_u, v) => .82 + .18 * sm(0, .2, v) }); F.grid(tp, 44, 4, true, ST, HD); hem(F, f, { v: 1 }, .0085, DK, HD, 48, true); hem(F, f, { v: 0 }, .0075, DK, neckW, 48, true);
    const ey = H.y + .142, P = (a: number, y: number, e = .004) => { const r = R(a, y) + e; return V(sin(a) * r, y, z + cos(a) * r * 1.14); }; for (const k of [1, -1]) { F.tube([.1, .3, .52, .74].map(a => P(k * a, ey, -.0005)), () => .0085, DARK, HD, 9, 5, false, .5); for (let i = 0; i < 9; i++) rivet(F, P(k * (.26 + (i % 3) * .12), H.y + .078 - Math.floor(i / 3) * .036, .0006), .0052, DARK, HD); }
    for (const [d, w] of [[.024, .0065], [-.024, .0065]]) F.tube(Array.from({ length: 13 }, (_, i) => P(-.95 + i / 12 * 1.9, ey + d)), () => w, BR, HD, 24, 5); F.tube([yb - .022, H.y + .05, ey, yt - .004].map(y => P(0, y, .003)), () => .0095, BR, neckW, 16, 6); for (let i = 0; i < 12; i++) rivet(F, P((i + .5) / 12 * T2, yt - .035, .002), .0058, DK, HD); }
  return F.done();
}

/** Lv 350 블러드스틸 챔피언: 검붉은 판금에 검은 쇠 테, 어깨마다 위로 솟은 날, 뒤로 넘긴 검은 말총과 양 볏의 투구, 둘로 갈라진 검은 망토 */
export function carveChampion(lite: boolean) {
  const F = forge(lite ? .4 : 1), RD: Mt = [0x3e1216, .8, .42, 0], R2: Mt = [0x34343a, .9, .4, 0], ET: Mt = [0x3e1216, .8, .42, 8], GD: Mt = [0xa07a3e, .9, .34, 1], ML: Mt = [0x3a3e46, .8, .5, 6], CL: Mt = [0x17161a, 0, .88, 2], WN: Mt = [0x451016, 0, .86, 2], HR: Mt = [0x15131a, 0, .75, 4], LE: Mt = [0x231612, 0, .62, 3]; F.gold = GD;
  mailTorso(F, 1.02, 1.8, .008, ML);
  for (const [a0, a1] of [[.5, PI - .12], [PI + .12, T2 - .5]] as [number, number][]) skirt(F, CL, { y: 1.13, e: .02, len: a => .62 + .12 * sm(.5, 2.6, ab(a)), fl: .19, a0, a1, n: 7, fd: .026, w: skirtW(.92, 1.12, .56), seg: 34, nv: 11, hem: GD, hr: .006, side: GD });
  const cu = cuirass(F, RD, GD, { y0: 1.27, e: .034, ch: .026, rg: .026, n: 5, fl: .006, neck: .04 }); belly(F, i => i % 2 ? RD : R2, GD, 3, 1.3, .056, .036);
  burst(F, cu(0, .62).add(V(0, 0, .006)), V(0, .1, 1), V(0, 1, 0), .075, GD, null, C, .62);
  belt(F, 1.2, .05, .05, LE, GD, on('hips'), 0, 0); fauld(F, i => i % 2 ? R2 : RD, GD, { y: 1.19, n: 4, h: .058, e: .042, fl: .022, pt: .024 });
  for (const s of LR) { const k = sg(s), A = (a: number) => (k > 0 ? a : T2 - a); tasset(F, s, A(.55), .42, { y: 1.06, l: .46, e: .115, fl: .08, m: () => RD, rim: GD, n: 4, rr: .006 }); tasset(F, s, A(1.5), .4, { y: 1.07, l: .4, e: .105, fl: .1, m: () => R2, rim: GD, n: 3, rr: .006 }); }
  gorget(F, R2, RD, GD, .01);
  // 둘로 갈라진 망토
  for (const k of [1, -1]) cloak(F, CL, WN, { A0: .5, A1: .5, mid: PI - k * .62, y: 1.75, bot: .2, fl: .34, e: .07, n: 6, fd: .05, rim: GD, rr: .0065, seg: 34, nv: 18, tear: .16 });
  for (const s of LR) { const k = sg(s), SW = [['chest', .55], ['uarm' + s, .45]] as [string, number][]; pauldron(F, s, i => i % 2 ? R2 : i ? RD : RD, GD, { n: 5, R: [.172, .13, .19], up: .02, tilt: .42, step: .056, ridge: .2, tip: .07, out: .03, arc: 1.9, rr: .0068, band: ET, gold: GD });
    for (let i = 0; i < 3; i++) { const b = HJ['uarm' + s].clone().add(V(k * (-.035 + .078 * i), .125 - .034 * i, -.02)), L = .2 - .035 * i, f: Sf = (u, v) => { const x = u * 2 - 1; return V(b.x + k * (x * .044 * (1 - v) ** .75 + .07 * v ** 1.7), b.y - .03 + L * v, b.z - .055 * v * v + .012 * (1 - x * x) * (1 - v)); }; F.grid(f, 6, 7, false, i % 2 ? RD : R2, SW, { out: V(0, .1, 1) }); F.grid((u, v) => f(u, v).add(V(0, 0, -.008)), 4, 5, false, R2, SW, { out: V(0, .1, -1) }); for (const u of [0, 1]) hem(F, f, { u }, .005, GD, SW, 9); } }
  plates(F, RD, R2, GD, ML, { q: 1.1, fan: 1.15, cuff: .096, fl: .02, toe: .23 });
  // 투구: 앞이 뾰족한 새부리 눈가리개, 관자놀이에서 뒤로 넘긴 쇠 볏 둘, 검은 말총
  { const z = H.z, ey = H.y + .13, sk: Sf = (u, v) => { const a = u * T2, b = sm(.1, 1, -cos(a)), t = .02 + v * (PI / 2 + .25 * b), r = .124 * sin(min(PI / 2, t)) ** .85; return V(sin(a) * r * (1 - .1 * b * v ** 3), ey + .01 + .14 * cos(t), z + cos(a) * r * 1.13 - .035 * b * v ** 3); }; F.ball([0, H.y + .12, z], [.1, .12, .114], DARK, HD, { seg: 14 }); F.grid(sk, 46, 13, true, RD, HD); hem(F, sk, { v: 1 }, .006, GD, HD, 46, true);
    const vis: Sf = (u, v) => { const a = (u * 2 - 1) * 1.45, y = H.y - .03 + (ey - .012 + .03 * abs(a) - H.y + .03) * v, r = .129 - .01 * (1 - v), t = v; return V(sin(a) * r, y, z + cos(a) * r * 1.13 + .062 * bell(a, 0, .3) * bell(t, .55, .45)); }, br: Sf = (u, v) => { const a = (u * 2 - 1) * 1.5, y0 = ey + .012 + .036 * abs(a) - .02 * bell(a, 0, .25), y = y0 + .05 * v; return V(sin(a) * .131, y, z + cos(a) * .131 * 1.13 + .028 * bell(a, 0, .16) * (1 - .6 * v)); }; F.grid(vis, 38, 10, false, R2, neckW, { out: V(0, 0, 1) }); hem(F, vis, { v: 1 }, .005, GD, HD, 34); F.grid(br, 34, 3, false, ET, HD, { out: V(0, 0, 1), q: (u, v) => [u * 6, v * 2 - 1] }); for (const v of [0, 1]) hem(F, br, { v }, .0045, GD, HD, 34); for (const k of [1, -1]) for (let i = 0; i < 5; i++) F.tube([.35, .62].map(v => vis(.5 + k * (.09 + i * .04), v + .02 * i).add(V(0, 0, .001))), () => .0036, DARK, HD, 3, 4);
    F.grid((u, v) => { const a = 1.35 + (T2 - 2.7) * u, r = .124 + .012 * v; return V(sin(a) * r, H.y + .1 - .12 * v, z + cos(a) * r * 1.13 - .02 * v); }, 30, 5, false, RD, neckW, { out: V(0, 0, -1) });
    for (const k of [1, -1]) { const f: Sf = (u, v) => V(k * (.122 + .05 * v + .02 * u), ey + .02 + .14 * u ** .9 + .055 * v * (1 - u) ** .6 * (u > .05 ? 1 : .5), z + .05 - .27 * u - .03 * v); F.grid(f, 9, 4, false, R2, HD, { out: V(k, .3, 0) }); hem(F, f, { v: 1 }, .0055, GD, HD, 12); hem(F, f, { v: 0 }, .0045, GD, HD, 12); }
    const n = lite ? 12 : 30, hw = (p: { y: number }): [string, number][] => { const t = .9 * sm(2.05, 1.4, p.y); return [['head', 1 - t], ['chest', t]]; }; for (let i = 0; i < n; i++) { const x = ((i % 5) / 4 - .5) * .05, q = Math.floor(i / 5) / Math.max(1, Math.ceil(n / 5) - 1), b = V(x, ey + .15 - .03 * q, z + .03 - .13 * q), l = .5 + .12 * sin(i * 2.3); F.tube([b, b.clone().add(V(x * .8, .09 - .03 * q, -.06)), b.clone().add(V(x * 1.4, .02, -.18)), b.clone().add(V(x * 1.6, -.5 * l, -.235 + .02 * q)), b.clone().add(V(x * 1.4 + .01 * sin(i), -l, -.23))], u => (lite ? .024 : .016) * (.6 + .4 * sm(0, .2, u)) * (1 - .85 * sm(.5, 1, u)), HR, hw, 12, 5, false, .7); } }
  { const c = tor(0, 1.2, .075); F.ball([c.x, c.y, c.z], [.045, .04, .015], GD, on('hips'), { seg: 14 }); }
  return F.done();
}
