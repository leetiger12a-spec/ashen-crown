// 변신 전용 몸 공통 2(201): 사람 꼴 몸통·팔다리 깎기, 손발, 털·깃·비늘 심기, 고리·꽃잎·천, 코드 동작 도구
import * as THREE from 'three';
import { Forge, GRIP, type Mt, type W } from './knight3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { hash } from './cloth3d.ts';
import type { Pose } from './beast3d.ts';
import { PI, T2, V, bell, horn, sg, sm, type Bn, type P3 } from './formkit3d.ts';

export type Js = Record<string, P3>; export type Side = 'L' | 'R';
export const wt = (e: [string, number][]): [string, number][] => { const o = e.filter(x => x[1] > .001).sort((a, b) => b[1] - a[1]).slice(0, 4), s = o.reduce((a, b) => a + b[1], 0) || 1; return o.map(x => [x[0], x[1] / s]); };
export const on = (b: string): W => [[b, 1]];
export const near = (a: P3, b: P3, t: number, x = 0, z = 0, k = 1) => a.clone().lerp(b, t).add(V(k * x, 0, z));
export const spineWt = (J: Js): W => { const y = J.hips.y, h = J.chest.y - y; return p => { const a = sm(y + .48 * h, y + .96 * h, p.y), b = 1 - sm(y + .04 * h, y + .44 * h, p.y); return wt([['chest', a], ['hips', b], ['spine', Math.max(0, 1 - a - b)]]); }; };
export const neckWt = (J: Js, e = .08): W => p => { const t = sm(J.head.y - e * 1.4, J.head.y + e * .4, p.y + (p.z - J.head.z) * .3); return wt([['head', t], ['chest', 1 - t]]); };
export const armWt = (J: Js, s: string, e = .07): W => p => { const f = J['farm' + s].y, t = sm(f - e, f + e, p.y); return wt([['farm' + s, 1 - t], ['uarm' + s, t]]); };
export const legWt = (J: Js, s: string, e = .08): W => { const h = J.hips.y, k = J['shin' + s].y, f = J['foot' + s].y; return p => { const kn = sm(k - e, k + e, p.y), hp = .6 * sm(h - .26, h, p.y), fo = 1 - sm(f - e * .7, f + e * .7, p.y); return wt([['hips', hp], ['thigh' + s, kn * (1 - hp)], ['shin' + s, (1 - kn) * (1 - fo)], ['foot' + s, (1 - kn) * fo]]); }; };
/** 치마·앞천 무게: 아래로 갈수록 두 허벅지를 따름 */
export const skirtWt = (J: Js, amt = .75): W => p => { const h = J.hips.y, t = sm(h, h * .62, p.y) * amt, l = sm(-.18, .18, p.x); return wt([['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]); };

/** 근육 몸통(어깨너비는 관절에서, q 두께, w 허리 굵기). 가슴·배·등·승모근·갈비 */
export function trunk(S: Sculpt, J: Js, q: number, o: { w?: number; chest?: number; belly?: number; fem?: boolean } = {}) {
  const y0 = J.hips.y, sy = (J.chest.y - y0) / .54, z0 = J.hips.z + .06, sx = Math.abs(J.uarmL.x) / .47, w = o.w ?? 1, W0 = spineWt(J), C = on('chest'), H = on('hips'), P = (x: number, y: number, z: number) => V(x * sx, y0 + (y - 1.3) * sy, z * q + z0), R = (a: number, b: number, c: number): [number, number, number] => [a * sx, b * sy, c * q], k0 = .05 * q;
  S.add(P(0, 1.86, 0), R(.31, .24, .2), .08 * q, W0, [.1, 0, 0]); S.add(P(0, 1.56, -.02), R(.18 * w, .2, .14 * w), .08 * q, W0); S.add(P(0, 1.32, -.05), R(.21 * w, .13, .16), .06 * q, H); S.add(P(0, 2.0, -.1), R(.3, .12, .14), .07 * q, C); if (o.belly) S.add(P(0, 1.52, .05), R(.24 * w, .22, .15 * o.belly), .06 * q, W0);
  for (const k of [1, -1]) { const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], c = o.chest ?? 1;
    if (o.fem) S.add(P(k * .13, 1.86, .15), R(.115, .1, .09), k0 * .5, C); else { S.add(P(k * .145, 1.9, .155), R(.16 * c, .115 * c, .085 * c), .022, C, [-.25, k * .4, k * -.14]); S.mus(P(k * .12, 1.88, .17), P(k * .42, 1.98, .06), .075 * q, .04 * q, [['chest', .75], ['uarm' + s, .25]], .7); }
    S.rod([P(k * .05, 2.13, .02), P(k * .2, 2.13, -.04), ua.clone().add(V(-k * .03, .06 * q, -.01))], u => (.1 - .02 * u) * q * (o.fem ? .6 : 1), .06 * q, C, 7); S.mus(P(k * .33, 1.95, -.05), P(k * .15 * w, 1.48, -.05), .1 * q, k0, W0, .7); S.rod([P(k * .06, 2.0, -.2), P(k * .065, 1.66, -.14), P(k * .06, 1.36, -.19)], () => .05 * q, .035 * q, W0, 8); S.add(P(k * .24, 1.94, -.16), R(.12, .13, .055), .035 * q, C, [0, k * -.35, k * .25]);
    if (!o.fem && !o.belly) { for (let i = 0; i < 4; i++) S.add(P(k * .052, 1.74 - i * .085, .142 - .008 * i), R(.05, .042, .03), .02 * q, W0); for (let i = 0; i < 4; i++) S.rod([P(k * .14, 1.74 - i * .05, .15 - i * .012), P(k * .22, 1.77 - i * .05, .08), P(k * .25, 1.81 - i * .05, -.02)], u => .015 * q * Math.sin((.1 + .8 * u) * PI), .02 * q, W0, 6); }
    S.mus(P(k * .14 * w, 1.72, .08), P(k * .13 * w, 1.36, .05), .052 * q, .03 * q, W0, .8);
  }
  if (!o.fem) S.groove([P(0, 1.99, .24), P(0, 1.84, .245), P(0, 1.6, .185), P(0, 1.42, .14)], () => .008 * q, .03 * q, 9);
  return P;
}
/** 근육 팔. q 굵기(1 = 화염 군주) */
export function arm(S: Sculpt, J: Js, s: Side, q: number, fem = false) {
  const k = sg(s), ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], aw = armWt(J, s), at = (a: P3, b: P3, t: number, x = 0, z = 0) => near(a, b, t, x * q, z * q, k), m = fem ? .8 : 1;
  S.add(ua.clone().add(V(k * .02 * q, 0, 0)), [.155 * q * m, .15 * q * m, .155 * q * m], .06 * q, [['uarm' + s, .65], ['chest', .35]]); S.rod([ua, at(ua, fa, .5, .015), fa], u => (.095 - .015 * u) * q, .04 * q, aw, 6); S.mus(at(ua, fa, .1, -.005, .055), at(ua, fa, .96, 0, .045), .098 * q * m, .022, aw, 1.05); S.mus(at(ua, fa, .06, .015, -.055), at(ua, fa, .92, .012, -.045), .09 * q * m, .022, aw);
  S.rod([fa, at(fa, ha, .5), ha], u => (.082 - .02 * u) * q, .03 * q, aw, 6); S.mus(at(ua, fa, .9, .045, .01), at(fa, ha, .72, .03, .012), .1 * q * m, .024, aw); S.mus(at(fa, ha, 0, -.035, 0), at(fa, ha, .7, -.02, .014), .082 * q * m, .024, aw); S.add(fa.clone().add(V(0, .01, -.065 * q)), [.036 * q, .045 * q, .036 * q], .025 * q, aw);
}
/** 주먹: 자루 방향 gx 를 쥠. 자루 가운데 자리를 돌려줌 */
export function fistOf(S: Sculpt, J: Js, s: Side, q: number, gx: P3 = GRIP[s], hb = 'hand' + s): P3 {
  const ha = J[hb], d = ha.clone().sub(J[hb.replace('hand', 'farm')] ?? J['farm' + s]).normalize(), hw = on(hb), pc = ha.clone().addScaledVector(d, .06 * q), a1 = d.clone().addScaledVector(gx, -d.dot(gx)).normalize(), b1 = gx.clone().cross(a1); S.rod([ha.clone().addScaledVector(d, -.04 * q), pc], () => .054 * q, .03 * q, hw, 2); S.add(pc.clone().addScaledVector(a1, -.01 * q), [.06 * q, .07 * q, .066 * q], .03 * q, hw);
  for (let i = 0; i < 4; i++) { const c = pc.clone().addScaledVector(gx, (i - 1.5) * .038 * q).addScaledVector(a1, .016 * q); S.rod(Array.from({ length: 7 }, (_, j) => { const r = -2.3 + j * .78; return c.clone().addScaledVector(a1, Math.cos(r) * .05 * q).addScaledVector(b1, Math.sin(r) * .05 * q); }), u => (.0205 - .004 * Math.abs(u - .5)) * q, .008 * q, hw, 9); }
  const c = pc.clone().addScaledVector(gx, .075 * q); S.rod([c.clone().addScaledVector(b1, -.05 * q), c.clone().addScaledVector(a1, .04 * q).addScaledVector(b1, -.03 * q), c.clone().addScaledVector(a1, .058 * q).addScaledVector(b1, .03 * q)], () => .021 * q, .012 * q, hw, 6); return pc.addScaledVector(a1, .016 * q);
}
/** 갈퀴손: 손가락 n, 발톱 길이 l(0 이면 사람 손) */
export function clawOf(F: Forge, S: Sculpt, J: Js, s: Side, q: number, nail: Mt, n = 4, l = 1, thin = 1) {
  const k = sg(s), ha = J['hand' + s], d = ha.clone().sub(J['farm' + s]).normalize(), hw = on('hand' + s), pc = ha.clone().addScaledVector(d, .06 * q), v = (x: number, y: number, z: number) => V(x * q, y * q, z * q); S.rod([ha.clone().addScaledVector(d, -.04 * q), pc], () => .054 * q * thin, .03 * q, hw, 2); S.add(pc, [.05 * q * thin, .075 * q, .066 * q * thin], .03 * q, hw);
  const cl = (b: P3, c: P3, x: number, y: number, z: number, r: number) => { if (l) horn(F, [b.clone().lerp(c, .75), c.clone().add(v(x * .25, y * .36 * l, z * .33)), c.clone().add(v(x * l, y * l, z))], r * q, nail, hw, 14, 9, 0, 1.3); };
  for (let i = 0; i < n; i++) { const z = ((n - 1) / 2 - i) * .14 / n, a = pc.clone().add(v(k * .012, -.055 + .006 * Math.abs(i - 1.4), z + .004)), b = a.clone().add(v(k * .022, -.07, z * .55 + .008)), c = b.clone().add(v(-k * .016, -.058, z * .25 + .014)); S.rod([a, b, c], u => (.024 - .005 * u - (l ? 0 : .007 * u) + .003 * bell(u, .5, .1)) * q * thin, .012 * q, hw, 8); cl(b, c, -k * .036, -.072, .018, .02); }
  const a = pc.clone().add(v(-k * .024, .005, .06)), b = a.clone().add(v(-k * .034, -.05, .044)), c = b.clone().add(v(-k * .012, -.05, .012)); S.rod([a, b, c], u => (.026 - .005 * u) * q * thin, .014 * q, hw, 6); cl(b, c, -k * .026, -.074, -.012, .02); return pc;
}
/** 근육 다리(곧은 다리·거꾸로 꺾인 다리 모두) */
export function leg(S: Sculpt, J: Js, s: Side, q: number, fem = false) {
  const k = sg(s), th = J['thigh' + s], sh = J['shin' + s], ft = J['foot' + s], lw = legWt(J, s), at = (a: P3, b: P3, t: number, x = 0, z = 0) => near(a, b, t, x * q, z * q, k), m = fem ? .85 : 1;
  S.rod([th.clone().add(V(k * .015 * q, .03 * q, 0)), at(th, sh, .5, .012), sh], u => (.14 - .06 * u) * q * m, .05 * q, lw, 7); S.mus(at(th, sh, -.04, .035, .05), at(th, sh, .98, .01, .035), .115 * q * m, .032 * q, lw, 1.05); S.mus(at(th, sh, -.02, .012, -.09), at(th, sh, .8, 0, -.06), .1 * q * m, .035 * q, lw); S.mus(at(th, sh, .04, -.06, 0), at(th, sh, .75, -.035, 0), .08 * q * m, .035 * q, lw); S.add(sh.clone().add(V(0, .005, .035 * q)), [.062 * q, .07 * q, .05 * q], .03 * q, lw);
  S.rod([sh, at(sh, ft, .5), ft], u => (.078 - .03 * u) * q, .03 * q, lw, 6); S.mus(at(sh, ft, -.08, 0, -.045), at(sh, ft, .72, .004, -.034), .082 * q * m, .024 * q, lw); S.mus(at(sh, ft, .02, .026, .024), at(sh, ft, .7, .012, .018), .05 * q, .022 * q, lw); S.add(ft.clone().add(V(0, .015 * q, -.036 * q)), [.036 * q, .05 * q, .038 * q], .024 * q, lw);
}
/** 짐승 발(발허리 + 발가락 n + 발톱). reach 발허리가 앞으로 나온 길이 */
export function pawOf(F: Forge, S: Sculpt, J: Js, s: Side, q: number, nail: Mt, n = 3, reach = .17, fb = 'foot' + s) {
  const k = sg(s), ft = J[fb], fw = on(fb), v = (x: number, y: number, z: number) => V(x * q, y * q, z * q), B = V(ft.x + k * .012 * q, .062 * q, ft.z + reach); S.rod([ft, ft.clone().lerp(B, .55).add(v(0, .012, -.012)), B], u => (.046 - .002 * u) * q, .02 * q, fw, 6); S.add(B.clone().add(v(0, -.012, .01)), [.066 * q, .042 * q, .06 * q], .02 * q, fw);
  for (let i = 0; i < n; i++) { const x = i - (n - 1) / 2, a = B.clone().add(v(x * .126 / n, -.004, .035)), b = a.clone().add(v(x * .078 / n, .014, .062)), c = b.clone().add(v(x * .048 / n, -.03, .055)); S.rod([a, b, c], u => (.03 - .007 * u + .003 * bell(u, .5, .12)) * q * (3.4 / (n + .4)), .012 * q, fw, 7); horn(F, [b.clone().lerp(c, .7), c.clone().add(v(x * .005, .01, .026)), c.clone().add(v(x * .012, -.004, .06)), c.clone().add(v(x * .014, -.034, .084))], .02 * q, nail, fw, 14, 9, 0, 1.25); }
  return B;
}
/** 갈라진 발굽 */
export function hoofOf(F: Forge, S: Sculpt, J: Js, s: Side, q: number, m: Mt, reach = .13, split = true, fb = 'foot' + s) {
  const k = sg(s), ft = J[fb], fw = on(fb), B = V(ft.x + k * .008, .13 * q, ft.z + reach); S.rod([ft, ft.clone().lerp(B, .5).add(V(0, .015, -.012)), B], u => (.052 + .006 * u) * q, .024 * q, fw, 6);
  for (const e of split ? [1, -1] : [0]) { const w = split ? .62 : 1.12; F.grid((u, v) => { const a = u * T2, r = (.062 + .032 * v) * q; return V(B.x + e * .035 * q + Math.sin(a) * r * w, .15 * q * (1 - v) + .002, B.z + (.01 + .05 * v) * q + Math.cos(a) * r * (1.05 + .25 * v * Math.max(0, Math.cos(a)))); }, 22, 8, true, m, fw, { shade: (_u, v) => .7 + .4 * v }); }
}

/** 쇠구두: 발목 덮개, 앞이 뾰족한 등판, 겹판 셋. len 앞코 길이 */
export function bootOf(F: Forge, J: Js, s: Side, q: number, m: Mt, rim: Mt, lite: boolean, len = 1) {
  const ft = J['foot' + s], w = on('foot' + s), k = sg(s), yaw = k * .12, B = (x: number, y: number, z: number) => V(ft.x + (x + Math.sin(yaw) * z) * q, y * q, ft.z + z * q), hy = ft.y / q, at = (a: number, t: number, e = 0) => { const z = -.1 + (.36 * len) * t, W = (.062 + .016 * bell(t, .5, .28)) * Math.sqrt(Math.max(.02, 1 - Math.max(0, (t - .55) / .45) ** 1.8)) * Math.min(1, .55 + t * 5), h = (hy + .02) * (1 - .82 * sm(.12, .78, t)) * Math.min(1, .7 + t * 4), c = Math.cos(a); return B(Math.sin(a) * (W + e), Math.max(.004, h * (.5 + .5 * c) + (c > 0 ? e : 0)), z); };
  F.grid((u, v) => at(u * T2, v), lite ? 22 : 26, 14, true, m, w); F.tube(Array.from({ length: 16 }, (_, i) => { const t = i / 15; return at(PI / 2 * 1.25, t, .004); }), () => .007 * q, rim, w, lite ? 14 : 30, 5); F.tube(Array.from({ length: 16 }, (_, i) => at(-PI / 2 * 1.25, i / 15, .004)), () => .007 * q, rim, w, lite ? 14 : 30, 5);
  for (let i = 0; i < 3; i++) { const t = .34 + i * .17; F.tube(Array.from({ length: 9 }, (_, j) => at(-1.5 + j / 8 * 3, t, .006)), () => .0085 * q, i === 1 ? rim : m, w, lite ? 10 : 22, 5); } F.turn(ft, ft.clone().add(V(0, 1, 0)), [[-.07 * q, .07 * q], [-.02 * q, .066 * q], [.05 * q, .06 * q], [.06 * q, .068 * q], [.075 * q, .06 * q]], m, w, { seg: lite ? 14 : 28, rim: [.8], rimM: rim, rw: .006 * q });
}

/** 얇은 털·풀 한 가닥: c 에서 d 로, 바깥 n */
export function tuft(F: Forge, c: P3, d: P3, n: P3, l: number, w: number, m: Mt, b: W, o: { curl?: number; nv?: number; sway?: number; root?: number } = {}) {
  const D = d.clone().normalize(), N = n.clone().addScaledVector(D, -n.dot(D)).normalize(), S = D.clone().cross(N), cu = o.curl ?? .2, r = o.root ?? .5, sw = o.sway ?? .25;
  F.grid((u, v) => { const x = u * 2 - 1, q = w * (r + (1 - r) * Math.sin(Math.min(1, v * 2.2) * PI / 2)) * (1 - v ** 1.8 * .97); return c.clone().addScaledVector(D, v * l).addScaledVector(S, x * q).addScaledVector(N, w * .35 * (1 - x * x) * (1 - v) - cu * v * v * l); }, 2, o.nv ?? 4, false, m, b, { q: (u, v) => [u * 2 - 1, v], out: N, shade: (_u, v) => .5 + .5 * sm(0, .5, v), sway: sw ? (_u, v) => v * v * sw : undefined });
}
/** 깃 한 장: 뿌리 c 에서 d 로 길이 l, 너비 w. n 바깥, bend 끝이 휘는 정도 */
export function feather(F: Forge, lite: boolean, c: P3, d: P3, n: P3, l: number, w: number, m: Mt, b: W, bend: number, long: boolean) {
  const D = d.clone().normalize(), N = n.clone().addScaledVector(D, -n.dot(D)).normalize(), S = D.clone().cross(N), nv = long ? lite ? 4 : 8 : lite ? 2 : 4;
  F.grid((u, v) => { const x = u * 2 - 1, q = w * Math.min(1, .35 + v * 3.2) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - .62) / .38) ** 2.4)), sl = v + .035 * Math.abs(x) * (v > .5 ? -1 : 0); return c.clone().addScaledVector(D, sl * l).addScaledVector(S, x * q + bend * v * v * l * .35).addScaledVector(N, .16 * w * (1 - x * x) - bend * v * v * l * .22); }, lite ? 2 : 4, nv, false, m, b, { q: (u, v) => [u * 2 - 1, v], out: N, shade: (_u, v) => .72 + .28 * sm(0, .3, v), sway: long ? (_u, v) => v * v * .22 : undefined });
}
/** 깎은 살 g 위에 고르게 심기: 간격 r, fn 이 돌려준 것으로 심음. 뼈 무게는 살에서 물려받음 */
export function plant(B: Bn, g: THREE.BufferGeometry, r: number, fn: (p: P3, n: P3, i: number) => ((b: W) => void) | null) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, Q = g.attributes.skinWeight, cell = new Map<string, P3[]>(), p = V(0, 0, 0), n = V(0, 0, 0), id = (x: number) => Math.floor(x / r); let c = 0; const step = P.count > 7 ? 7919 % P.count || 1 : 1, gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a); let st = step; while (gcd(st, P.count) !== 1) st++;
  for (let j = 0, i = 0; j < P.count; j++, i = (i + st) % P.count) {
    p.fromBufferAttribute(P, i); const X = id(p.x), Y = id(p.y), Z = id(p.z); let ok = true; for (let a = -1; a < 2 && ok; a++) for (let b = -1; b < 2 && ok; b++) for (let e = -1; e < 2 && ok; e++) for (const o of cell.get(`${X + a},${Y + b},${Z + e}`) ?? []) if (o.distanceToSquared(p) < r * r) { ok = false; break; } if (!ok) continue;
    n.fromBufferAttribute(N, i); const k = `${X},${Y},${Z}`; (cell.get(k) ?? cell.set(k, []).get(k)!).push(p.clone()); const f = fn(p.clone(), n.clone(), c); if (!f) continue; c++; f(wt(Array.from({ length: 4 }, (_, a) => [B[I.getComponent(i, a)][0], Q.getComponent(i, a)] as [string, number])));
  }
  return c;
}
/** 뼈 이름 바꿔 달기(팔 한 쌍을 더 만들 때) */
export function rebone(B: Bn, g: THREE.BufferGeometry, m: Record<string, string>) { const id = (n: string) => B.findIndex(b => b[0] === n), M = new Map(Object.entries(m).map(([a, b]) => [id(a), id(b)])), I = g.attributes.skinIndex; for (let i = 0; i < I.count; i++) for (let j = 0; j < 4; j++) { const v = I.getComponent(i, j); if (M.has(v)) I.setComponent(i, j, M.get(v)!); } return g; }
/** 고리: 가운데 c, 축 ax, 반지름 r, 굵기 t(a 로 바꿀 수 있음) */
export const ring = (F: Forge, c: P3, ax: P3, r: number, t: number, m: Mt, b: W, n = 80, rs = 8, o: { k?: number; f?: (a: number) => number; flat?: number } = {}) => { const y = ax.clone().normalize(), z = Math.abs(y.z) < .9 ? V(0, 0, 1) : V(0, 1, 0), x = y.clone().cross(z).normalize(), w = x.clone().cross(y), N = 32; F.tube(Array.from({ length: N }, (_, i) => { const a = i / N * T2, q = r * (o.f?.(a) ?? 1); return c.clone().addScaledVector(x, Math.sin(a) * q).addScaledVector(w, Math.cos(a) * q * (o.k ?? 1)); }), () => t, m, b, n, rs, true, o.flat ?? 1); };
/** 납작한 띠 고리(앞뒤 면과 두 테) */
export function band(F: Forge, c: P3, ax: P3, r0: number, r1: number, th: number, m: Mt, b: W, n = 90, wave?: (a: number) => number) {
  const y = ax.clone().normalize(), z = Math.abs(y.z) < .9 ? V(0, 0, 1) : V(0, 1, 0), x = y.clone().cross(z).normalize(), w = x.clone().cross(y), pr: [number, number][] = [[r0, -th], [r0, th], [(r0 + r1) / 2, th * 1.5], [r1, th], [r1, -th], [(r0 + r1) / 2, -th * 1.5], [r0, -th]];
  F.grid((u, v) => { const a = u * T2, i = Math.min(5, Math.floor(v * 6 + 1e-6)), t = v * 6 - i, R = pr[i][0] + (pr[i + 1][0] - pr[i][0]) * t, h = pr[i][1] + (pr[i + 1][1] - pr[i][1]) * t, q = R + (R > (r0 + r1) / 2 ? wave?.(a) ?? 0 : 0); return c.clone().addScaledVector(x, Math.sin(a) * q).addScaledVector(w, Math.cos(a) * q).addScaledVector(y, h); }, n, 6, true, m, b);
}
/** 꽃잎: 뿌리 c, 뻗는 쪽 d, 안쪽(위) 면 n, cup 오목함, curl 끝이 바깥으로 말림 */
export function petal(F: Forge, c: P3, d: P3, n: P3, l: number, w: number, m: Mt, b: W, o: { cup?: number; curl?: number; nu?: number; nv?: number; notch?: number; sway?: number; wave?: number; seed?: number; glow?: number } = {}) {
  const D = d.clone().normalize(), N = n.clone().addScaledVector(D, -n.dot(D)).normalize(), S = D.clone().cross(N), sd = o.seed ?? 0;
  F.grid((u, v) => { const x = u * 2 - 1, q = w * Math.sin(Math.min(1, .16 + v * 1.25) * PI / 2) ** 1.2 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - .5) / .5) ** 2.6)), e = v * l * (1 - (o.notch ?? .06) * Math.exp(-x * x * 9) * sm(.7, 1, v)); return c.clone().addScaledVector(D, e).addScaledVector(S, x * q).addScaledVector(N, (o.cup ?? .4) * w * x * x * (1 - .5 * v) + (o.cup ?? .4) * .4 * l * Math.sin(v * PI) * .3 - (o.curl ?? .3) * l * v ** 3 + (o.wave ?? .03) * Math.sin(x * 7 + sd * 5) * v * v * w * 2); }, o.nu ?? 8, o.nv ?? 10, false, m, b, { q: (u, v) => [u * 2 - 1, v], out: N, shade: (u, v) => .5 + .5 * sm(0, .7, v) - .1 * Math.abs(Math.sin((u * 2 - 1) * 9)) * (1 - v), sway: o.sway ? (_u, v) => v * v * o.sway! : undefined });
}
/** 겹 어깨판(위에서부터 n 장). 끝마다 테를 두름 */
export function shoulder(F: Forge, J: Js, s: Side, q: number, n: number, ms: Mt[], rim: Mt, lite: boolean, o: { flare?: number; drop?: number; jag?: number; b?: W } = {}) {
  const k = sg(s), ua = J['uarm' + s], SH: W = o.b ?? [['uarm' + s, .55], ['chest', .45]], D = lite ? 1 : 1, B = 1.6; for (let i = n - 1; i >= 0; i--) { const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -k * ((o.flare ?? .28) + i * .3))), c = ua.clone().add(V(k * (.01 + i * .03) * q, (.055 - i * (o.drop ?? .068)) * q, -.005)), rx = (.2 - i * .012) * q, ry = (.16 - i * .012) * q, rz = (.22 - i * .013) * q, at = (a: number, t: number, e = 0) => { const jag = (o.jag ?? 0) * Math.abs(Math.sin(a * 4.5 + i)) ** 2 * sm(1.1, 1.6, t); return V(Math.sin(t) * Math.sin(a) * (rx + e), Math.cos(t) * (ry + e) - jag, Math.sin(t) * Math.cos(a) * (rz + e)).applyQuaternion(Q).add(c); }, AR = i ? 1.6 - i * .05 : PI, ag = (u: number) => k * PI / 2 + (u * 2 - 1) * AR, t0 = i ? .7 : .001;
    F.grid((u, v) => at(ag(u), t0 + v * (B - t0)), (i ? 44 : 64) * D, i ? 7 : 14, false, ms[i % ms.length], SH, { shade: (_u, v) => 1 - .3 * sm(.8, 1, v), out: i ? V(k, .3, 0) : undefined }); F.tube(Array.from({ length: 28 }, (_, j) => at(ag(i ? j / 27 : j / 28), B, .001)), () => .0085 * q, rim, SH, lite ? 40 : 64, 6, !i); }
}
/** 허리띠 + 버클 */
export function beltOf(F: Forge, y: number, z: number, r: number, h: number, m: Mt, rim: Mt, gem: Mt, lite: boolean, k = .84, b: W = on('hips')) {
  F.turn(V(0, 0, z), V(0, 1, z), [[y - h / 2, r * .9], [y - h / 2 + .004, r * .98], [y - h / 4, r], [y + h / 4, r * .98], [y + h / 2 - .004, r * .95], [y + h / 2, r * .86]], m, b, { k, seg: lite ? 30 : 60 }); for (const e of [-1, 1]) ring(F, V(0, y + e * h * .42, z), V(0, 1, 0), r * (e < 0 ? 1.0 : .97), .0075, rim, b, lite ? 30 : 64, 6, { k }); const c = V(0, y, z + r * k + .004); F.ball([c.x, c.y, c.z], [h * .72, h * .78, h * .24], rim, b, { seg: 24, f: d => 1 + .14 * Math.cos(Math.atan2(d.x, d.y) * 8) * (1 - Math.abs(d.z)) }); F.ball([c.x, c.y, c.z + h * .2], [h * .34, h * .4, h * .16], gem, b, { seg: 14 });
}
/** 번개·금 간 빛줄기 */
export const bolt = (F: Forge, a: P3, b: P3, r: number, amp: number, seed: number, m: Mt, w: W, n = 7) => { const d = b.clone().sub(a), x = d.clone().cross(V(.3, .2, 1)).normalize(), y = d.clone().cross(x).normalize(), P = Array.from({ length: n + 1 }, (_, i) => a.clone().addScaledVector(d, i / n).addScaledVector(x, i % n ? (hash(seed + i * 3.3) - .5) * amp * 2 : 0).addScaledVector(y, i % n ? (hash(seed + i * 7.1) - .5) * amp : 0)); for (let i = 0; i < n; i++) F.grid((u, v) => { const p = P[i].clone().lerp(P[i + 1], v), q = r * (1 - .8 * (i + v) / n), t = u * T2; return p.addScaledVector(x, Math.cos(t) * q).addScaledVector(y, Math.sin(t) * q); }, 5, 1, true, m, w); };

/** 각진 수정: c 에서 d 로 길이 l, 반지름 r, 모서리 n. 면마다 따로라 각이 섬 */
export function crystal(F: Forge, c: P3, d: P3, l: number, r: number, m: Mt, b: W, n = 6, seed = 0) {
  const D = d.clone().normalize(), x = D.clone().cross(Math.abs(D.y) < .9 ? V(0, 1, 0) : V(1, 0, 0)).normalize(), y = D.clone().cross(x), tip = c.clone().addScaledVector(D, l).addScaledVector(x, (hash(seed) - .5) * r * .8), at = (i: number, v: number) => { const a = i / n * T2 + seed, q = r * (.8 + .4 * hash(seed + i % n)) * (v < .5 ? .72 + .56 * v : 1); return c.clone().addScaledVector(D, v * l * (.86 + .16 * hash(seed * 3 + i % n))).addScaledVector(x, Math.cos(a) * q).addScaledVector(y, Math.sin(a) * q); };
  for (let i = 0; i < n; i++) { const s = .75 + .35 * hash(seed + i * 5); F.grid((u, v) => { const A = v < .5 ? at(i, v * 1.4) : at(i, .7), B = v < .5 ? at(i + 1, v * 1.4) : at(i + 1, .7), p = A.lerp(B, u); return v > .5 ? p.lerp(tip, 1) : p; }, 1, 2, false, m, b, { out: x.clone().multiplyScalar(Math.cos((i + .5) / n * T2 + seed)).addScaledVector(y, Math.sin((i + .5) / n * T2 + seed)), q: (u, v) => [u * .3, .25 + .75 * v], shade: () => s }); }
}

/** 사람 얼굴(머리 관절 기준, sc 크기). 눈 자리에 빛나는 눈매. 돌려주는 on(x,y) 는 살갗 자리(머리 관절에서의 x·y) */
export function faceOf(F: Forge, J: Js, lite: boolean, skin: Mt, eye: Mt, o: { sc?: number; stern?: number; lip?: number; brow?: Mt; open?: number } = {}) {
  const c = o.sc ?? 1, H = on('head'), h = J.head, P = (x: number, y: number, z: number) => V(h.x + x * c, h.y + (y - 2.13) * c, h.z + (z - .015) * c), R = (a: number, b: number, d: number): [number, number, number] => [a * c, b * c, d * c], M = new Sculpt(), st = o.stern ?? 0, a = (x: number, y: number, z: number, r: [number, number, number], k: number, rot?: [number, number, number]) => M.add(P(x, y, z), r, k * c, H, rot);
  a(0, 2.255, .008, R(.076, .1, .09), .03); a(0, 2.185, .04, R(.045 + .008 * st, .046, .05), .035); a(0, 2.145, .07, R(.016 + .008 * st, .012, .017), .024); M.rod([P(0, 2.262, .094), P(0, 2.232, .104), P(0, 2.208, .1115)], u => (.005 + .0024 * u + .001 * st) * c, .01 * c, H, 6); a(0, 2.2045, .1105, R(.0074, .0058, .007), .006); a(0, 2.177, .089, R(.0145, .0044, .0085), .006); a(0, 2.169, .0875, R(.0115, .005, .009), .006);
  for (const k of [1, -1]) { M.rod([P(k * .01, 2.258 - .006 * st, .094), P(k * .034, 2.265, .084), P(k * .06, 2.257 + .008 * st, .056)], u => (.0058 - .002 * u + .003 * st) * c, .012 * c, H, 7); a(k * .033, 2.236, .078, R(.018, .0125, .013), .008); a(k * .04, 2.2, .07, R(.02, .02, .02), .024); a(k * .08, 2.225, .0, R(.007, .02, .014), .006); }
  M.rod([P(0, 2.06, -.01), P(0, 2.16, .012)], () => .044 * c, .03 * c, H, 2);
  F.L.push(M.mesh((lite ? .0125 : .0052) * c, new THREE.Box3(P(-.1, 2.06, -.09), P(.1, 2.38, .15)), skin, p => ({ shade: 1 - .45 * sm(.02, -.04, p.z - h.z) }))); const at = (x: number, y: number, e = .001) => M.hit(P(x, y, .25), V(0, 0, -1), e * c), op = o.open ?? 1;
  for (const k of [1, -1]) { F.tube([at(k * .014, 2.2315), at(k * .033, 2.2345), at(k * .053, 2.2365 + .003 * st)], u => .0044 * op * c * Math.sin((.12 + .82 * u) * PI) ** .7, eye, H, 12, 6); F.tube([at(k * .012, 2.2365 - .002 * st), at(k * .034, 2.241), at(k * .056, 2.2385 + .004 * st)], u => .0024 * c * (1 - .5 * u), [0x141218, 0, .6, 5], H, 12, 5); if (o.brow) F.tube([at(k * .01, 2.254 - .006 * st), at(k * .034, 2.262), at(k * .06, 2.255 + .008 * st)], u => .0036 * c * (1 - .6 * u), o.brow, H, 12, 5); }
  if (o.lip !== undefined) F.tube([at(-.015, 2.174), at(-.006, 2.1765), at(0, 2.175), at(.006, 2.1765), at(.015, 2.174)], u => .0036 * c * Math.sin((.1 + .8 * u) * PI), [o.lip, 0, .45, 3], H, 12, 5);
  return { P, at };
}

// ── 코드 동작 도구
/** 두 마디 팔다리를 목표에 닿게(IK). 좌표는 부모 뼈가 쉬는 자세일 때의 자리. pole 팔꿈치·무릎이 나갈 쪽, aim 끝 뼈의 방향(부모 기준) */
export function ik(P: Pose, J: Js, n: [string, string, string], T: P3, pole: P3, aim?: THREE.Quaternion) {
  const [a, b, c] = n.map(x => J[x]), l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = T.clone().sub(a), L = Math.min(l1 + l2 - .002, Math.max(Math.abs(l1 - l2) + .01, d.length())); d.normalize(); const h = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), E = a.clone().addScaledVector(d, x).addScaledVector(h, y), Z = a.clone().addScaledVector(d, L);
  const q1 = new THREE.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(), E.clone().sub(a).normalize()), v = Z.sub(E).applyQuaternion(q1.clone().invert()).normalize(), q2 = new THREE.Quaternion().setFromUnitVectors(c.clone().sub(b).normalize(), v); P[n[0]] = { q: q1 }; P[n[1]] = { q: q2 }; if (aim) P[n[2]] = { q: q1.clone().multiply(q2).invert().multiply(aim) };
}
export const eul = (x: number, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
/** 세상 자리를 엉덩이(뿌리) 뼈가 쉬는 자세일 때의 자리로 */
export const toRoot = (P: Pose, J: Js, v: P3, root = 'hips') => { const r = P[root] ?? {}, p = r.p ?? [0, 0, 0], q = r.q ?? eul(...(r.e ?? [0, 0, 0]) as [number, number, number]); return v.clone().sub(J[root]).sub(V(p[0], p[1], p[2])).applyQuaternion(q.clone().invert()).add(J[root]); };
/** 걷는 발 자리: ph 위상(0~2π, 앞 절반은 땅), st 보폭의 반, up 들기 → [앞뒤, 높이, 들린 정도] */
export const gait = (ph: number, st: number, up: number): [number, number, number] => { const a = ((ph % T2) + T2) % T2, g = a < PI * 1.1; if (g) return [st * (1 - 2 * a / (PI * 1.1)), 0, 0]; const t = (a - PI * 1.1) / (T2 - PI * 1.1), e = t * t * (3 - 2 * t); return [st * (2 * e - 1), up * Math.sin(t * PI), Math.sin(t * PI)]; };
export const S1 = Math.sin, C1 = Math.cos;
/** 때리는 동작의 두 단계: b 치켜듦(0→1→0), f 내지름(0→1→0), r 쉬는 정도 */
export const strike = (t: number, a = .34, c = .5, e = .72) => { const b = sm(0, a, t) * (1 - sm(a + .03, c, t)), f = sm(a + .03, c, t) * (1 - sm(e, 1, t)); return { b, f, r: Math.max(0, 1 - b - f) }; };
export const mixA = (r: number, b: number, f: number, R: number[], B: number[], G: number[]) => R.map((x, i) => x * r + B[i] * b + G[i] * f) as [number, number, number];
/** 네발 걸음의 다리 하나: ph 위상, st 보폭, up 들기 → [위, 가운데, 아래] 앞뒤 각 */
export const step4 = (ph: number, st: number, up: number, bend = 1): [number, number, number] => { const s = S1(ph), l = Math.max(0, C1(ph)) ** 1.2; return [-st * s - up * .35 * l * bend, up * l * bend * 1.1, -up * l * .6 * bend + st * .35 * s]; };
export const rot = (P: Pose, n: string, x: number, y = 0, z = 0) => { P[n] = { ...P[n], e: [x, y, z] }; };
/** 두 발 걸음: 발을 땅에 맞추고, 뒷발은 뒤꿈치부터 들어 앞코로 밀어냄. off 두 발의 위상, wide 벌린 만큼, ex 발마다 [옆, 높이, 앞뒤, 발끝 각] */
export function stride(P: Pose, J: Js, ph: number, st: number, up: number, o: { off?: number[]; ex?: Record<string, number[]>; pole?: number } = {}) {
  const e = P.hips?.e ?? [0, 0, 0]; (['L', 'R'] as const).forEach((s, i) => { const k = sg(s), [z, y, l] = st ? gait(ph + (o.off ?? [0, .5])[i] * T2, st, up) : [0, 0, 0], x = o.ex?.[s] ?? [0, 0, 0, 0], push = !st ? 0 : l > 0 ? .75 * l * (1 - sm(-st, st, z)) : .55 * (1 - sm(-st, -.35 * st, z)), toe = !st ? 0 : l > 0 ? -.3 * l * sm(0, st, z) : -.22 * sm(.6 * st, st, z), T = J['foot' + s].clone().add(V(k * x[0], y + .1 * push + x[1], z + x[2])); ik(P, J, ['thigh' + s, 'shin' + s, 'foot' + s], toRoot(P, J, T), V(k * (o.pole ?? .18), .1, 1), eul(-e[0] + push + toe + x[3], -e[1], -e[2])); });
}
