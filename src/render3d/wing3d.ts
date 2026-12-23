// 날개 달린 들짐승(3D v91, 코드로 만든 몬스터 16·17호): 새 셋(하늘 갈퀴새·하늘섬 매·잿빛 들 까마귀)과 박쥐 둘(재날개 박쥐·빛 박쥐).
// 깃은 한 장씩 만든 판(첫째·둘째 날개깃, 덮깃 세 줄, 꽁지깃), 박쥐 날개는 손가락뼈 넷 사이의 막. 동작도 여기서 코드로 만듦.
import * as THREE from 'three';
import { chain, NOISE, CARVE } from './see3d.ts';
import { Forge, rigOf, sm, bell, BI, type KBONES, type Mt, type W } from './knight3d.ts';
import { clip, type Pose } from './beast3d.ts';
import type { MobAct } from './mob3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, T2 = PI * 2, S = Math.sin;
type Bn = typeof KBONES;
const rnd = (i: number, s: number) => { const y = Math.sin(i * s + s) * 43758.5; return y - Math.floor(y); };
/** 종류: 1 몸 깃털(aQ.x 배 쪽 0~1) 2 깃 한 장(aQ 가로 -1~1, 세로 0~1) 3 단단한 것 4 등딱지(scorp3d) 5 어둠 7 털 8 빛 9 날개 막(aQ 막 좌표) */
const PLUM: Mt = [0xffffff, 0, .82, 1], VANE: Mt = [0xffffff, 0, .72, 2], BEAK: Mt = [0x2c2826, .05, .28, 3], HOOK: Mt = [0x4c5258, .05, .3, 3], SHANK: Mt = [0xb08a3c, 0, .5, 3], CLAW: Mt = [0x16130f, .1, .28, 3], DARK: Mt = [0x050304, 0, .35, 5], EYE: Mt = [0xffffff, 0, .4, 8], FUR: Mt = [0xffffff, 0, .88, 7], SKINM: Mt = [0xffffff, 0, .55, 9], NUDE: Mt = [0x8a5c50, 0, .5, 3], TOOTH: Mt = [0xf0e6cc, 0, .3, 3], GUM: Mt = [0x5c1c20, 0, .4, 3];
const LR = ['L', 'R'] as const, sg = (s: string) => (s === 'L' ? 1 : -1);
/** 단면 표를 매끈하게 이음: v 0~1 */
const cat = (T: number[][], v: number) => { const n = T.length - 1, x = Math.min(n - 1e-4, Math.max(0, v) * n), i = Math.floor(x), t = x - i, g = (j: number) => T[Math.max(0, Math.min(n, j))]; return T[0].map((_, c) => { const a = g(i - 1)[c], b = g(i)[c], d = g(i + 1)[c], e = g(i + 2)[c]; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); }); };
const atZ = (T: number[][], z: number) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < z) i++; const a = T[i], b = T[i + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a.map((x, j) => x + (b[j] - x) * t); };
const reg = (B: Bn) => { B.forEach((b, i) => { if (!BI.has(b[0])) BI.set(b[0], i); }); return B; };

// ── 새
export const BBONES: Bn = reg([
  ['hips', 'rig', 0, 1.2, -.12], ['spine', 'hips', 0, 1.21, 0], ['chest', 'spine', 0, 1.22, .1], ['head', 'chest', 0, 1.31, .3], ['btail', 'hips', 0, 1.2, -.34], ['bjaw', 'head', 0, 1.36, .45],
  ...LR.flatMap(s => { const k = sg(s); return [['ba' + s, 'chest', k * .11, 1.29, .15], ['bf' + s, 'ba' + s, k * .43, 1.32, .03], ['bh' + s, 'bf' + s, k * .76, 1.32, .17], ['bt' + s, 'hips', k * .075, 1.1, -.08], ['bs' + s, 'bt' + s, k * .09, .94, -.1], ['bc' + s, 'bs' + s, k * .092, .77, -.06]] as Bn; }),
]);
/** 몸 단면: [z, 가운데 높이, 옆 반지름, 위아래 반지름] */
const BSEC = [[-.46, 1.2, .012, .01], [-.42, 1.2, .05, .04], [-.3, 1.19, .095, .085], [-.14, 1.185, .135, .13], [.04, 1.19, .155, .16], [.18, 1.215, .148, .16], [.28, 1.27, .11, .125], [.36, 1.325, .087, .097], [.43, 1.365, .082, .085], [.49, 1.378, .074, .074], [.545, 1.375, .054, .055], [.575, 1.372, .03, .034], [.582, 1.372, .004, .004]];
const bw: W = p => { const h = sm(.25, .38, p.z), c = sm(-.02, .12, p.z) * (1 - h), k = 1 - sm(-.2, -.04, p.z); return [['head', h], ['chest', c], ['hips', k], ['spine', Math.max(0, 1 - h - c - k)]]; };
function birdBuild(orn: number, lite: boolean) {
  const F = new Forge(lite ? .58 : 1), H: W = [['head', 1]], crow = orn === 2, surf = (a: number, z: number, e = 0) => { const [, y, rx, ry] = atZ(BSEC, z), c = Math.cos(a); return V(S(a) * (rx + e), y + c * (ry + e), z); };
  F.grid((u, v) => { const [z, y, rx, ry] = cat(BSEC, v), a = u * T2; return V(S(a) * rx, y + Math.cos(a) * ry, z); }, 30, 40, true, PLUM, bw, { q: u => [sm(.1, -.6, Math.cos(u * T2)), 0] });
  /** 깃 한 장: p 뿌리, dir 뻗는 쪽, n 위쪽, L 길이, w 반폭, dr 끝 처짐, as 한쪽으로 치우침 */
  const vane = (p: THREE.Vector3, dir: THREE.Vector3, n: THREE.Vector3, L: number, w: number, W0: W, o: { m?: Mt; dr?: number; nv?: number; sh?: number; pt?: number; q?: number; nu?: number } = {}) => { const d = dir.clone().normalize(), x = d.clone().cross(n).normalize(), up = x.clone().cross(d), pt = o.pt ?? 4, f = typeof W0 === 'function' ? W0(p) : W0, sh = o.sh ?? 1; F.grid((u, v) => { const a = u * 2 - 1, r = w * Math.min(1, .35 + v * 3.2) * Math.sqrt(Math.max(0, 1 - v ** pt)) + .0006; return p.clone().addScaledVector(d, L * v).addScaledVector(up, w * .32 * (1 - a * a) - (o.dr ?? .1) * L * v * v).addScaledVector(x, a * r); }, o.nu ?? 3, o.nv ?? 7, false, o.m ?? VANE, () => f, { q: (u, v) => [o.m === PLUM ? (o.q ?? 0) : u * 2 - 1, v + .001], out: up, shade: (_u, v) => sh * (.62 + .38 * sm(0, .4, v)) }); };
  // 몸 깃: 뒤로 누운 작은 깃 여러 겹
  for (let i = 0; i < (lite ? 200 : 400); i++) { const z = -.36 + .77 * rnd(i, 12.9), a = (rnd(i, 78.2) - .5) * T2, [, , rx, ry] = atZ(BSEC, z), n = V(S(a) / rx, Math.cos(a) / ry, 0).normalize(), be = sm(.1, -.6, Math.cos(a)), p = surf(a, z, -.004); vane(p, V(S(a) * .1, Math.cos(a) * .05 - (z > .2 ? .55 : .05), -1), n, (.095 + .035 * rnd(i, 3.7)) * (z > .22 ? .7 : 1) * (crow && z > .16 && be > .5 ? 1.25 : 1), .026, bw, { m: PLUM, dr: -.12, nv: 4, nu: 2, q: be, sh: .8 + .35 * rnd(i, 5.5), pt: crow ? 1.6 : 2.4 }); }
  for (let i = 0; i < (lite ? 230 : 460); i++) { const z = .28 + .27 * rnd(i, 9.1), a = (rnd(i, 41.7) - .5) * T2, [, , rx, ry] = atZ(BSEC, z); if (Math.hypot(Math.abs(S(a)) * .08 - .075, Math.cos(a) * .08 - .025, z - .5) < .024) continue; vane(surf(a, z, -.001), V(S(a) * .25, Math.cos(a) * .25 - .2, -1), V(S(a) / rx, Math.cos(a) / ry, 0).normalize(), (.044 + .014 * rnd(i, 3.7)) * (1 - .45 * sm(.4, .53, z)), .0125 - .005 * sm(.4, .53, z), H, { m: PLUM, dr: -.1, nv: 3, nu: 2, q: sm(.1, -.6, Math.cos(a)), sh: .72 + .5 * rnd(i, 5.5), pt: 1.9 }); }
  // 머리: 부리(매는 갈고리, 까마귀는 굵고 곧음), 눈두덩, 눈
  const bz = .555, L = crow ? .165 : .08, bh = crow ? .029 : .027, up: [number, number, number][] = crow ? [[0, 1.385, bz - .02], [0, 1.386, bz + L * .45], [0, 1.372, bz + L * .85], [0, 1.348, bz + L]] : [[0, 1.388, bz - .02], [0, 1.394, bz + L * .5], [0, 1.366, bz + L * .92], [0, 1.322, bz + L * .93]];
  F.tube(up.map(p => V(...p)), u => bh * (1 - .93 * u ** (crow ? 1.5 : 2.2)) + .001, crow ? BEAK : HOOK, H, 16, 12); F.tube([V(0, 1.352, bz - .03), V(0, 1.35, bz + L * .4), V(0, crow ? 1.342 : 1.338, bz + L * .74)], u => .022 * (1 - .85 * u * u), crow ? BEAK : HOOK, [['bjaw', 1]], 8, 9, false, .6); F.tube([V(0, 1.366, bz - .02), V(0, 1.364, bz + L * .55)], u => .024 - .01 * u, GUM, H, 4, 8, false, .4);
  if (!crow) F.ball([0, 1.394, bz + .006], [.03, .022, .02], SHANK, H, { seg: 12 });
  for (const k of [1, -1]) {
    F.ball([k * .02, 1.396, bz + (crow ? .05 : .03)], [.005, .005, .009], DARK, H, { seg: 6 }); F.ball([k * .063, 1.4, .498], [.0165, .0185, .021], DARK, H, { seg: 14, rot: [0, k * 1.0, 0] }); F.ball([k * .0728, 1.399, .504], [.0112, .0122, .0125], EYE, H, { seg: 12, rot: [0, k * 1.0, 0] }); F.ball([k * .0815, 1.399, .5085], [.0046, .0066, .0066], DARK, H, { seg: 8, rot: [0, k * 1.0, 0] });
    F.tube([V(k * .058, 1.4, .535), V(k * .074, 1.413, .518), V(k * .0775, 1.4155, .5), V(k * .071, 1.409, .474), V(k * .066, 1.398, .464)], u => .0062 * (1 - .75 * Math.abs(u * 2 - 1) ** 3), PLUM, H, 14, 7); F.tube([V(k * .058, 1.396, .533), V(k * .071, 1.3865, .508), V(k * .068, 1.39, .474)], u => .0042 * (1 - .6 * Math.abs(u * 2 - 1)), PLUM, H, 9, 6);
    for (let i = 0; i < 15; i++) { const t = i / 14; vane(V(k * (.044 + .034 * Math.min(1, t * 1.6)), 1.415 + .01 * S(t * PI) - .014 * t + .003 * rnd(i, 2.7), .553 - .085 * t), V(k * (.42 - .3 * t), .16, -1), V(k * .55, 1, .1), .036 + .012 * rnd(i, 4.1), .0075, H, { m: PLUM, dr: -.02, nv: 3, nu: 2, sh: .42 + .3 * rnd(i, 6.6), pt: 1.7 }); } }
  if (crow) for (let i = 0; i < 16; i++) { const a = PI + (i / 15 - .5) * 1.9, z = .33 + .05 * rnd(i, 3.3); vane(surf(a, z, -.002), V(S(a) * .35, -.75, .1), V(S(a), Math.cos(a), .4), .095 + .03 * rnd(i, 2.1), .012, H, { m: PLUM, dr: -.1, nv: 5, q: 0, sh: .8, pt: 1.4 }); }
  // 머리 깃: 갈퀴새는 뒤로 뻗은 긴 관, 매는 짧은 뒤통수 깃
  if (!crow) for (let i = 0; i < (orn === 0 ? 9 : 6); i++) { const j = i - (orn === 0 ? 4 : 2.5), a = j * .16; vane(surf(a, .45 - Math.abs(j) * .008, -.008), V(S(a) * .55, orn === 0 ? .5 - Math.abs(j) * .05 : .06, -1), V(S(a) * .3, 1, .4), (orn === 0 ? .22 - Math.abs(j) * .02 : .1), .0135, H, { dr: orn === 0 ? -.12 : .15, nv: 7, pt: 2, sh: .95 }); }
  // 날개
  for (const s of LR) {
    const k = sg(s), A = V(k * .11, 1.29, .15), E = V(k * .43, 1.32, .03), W1 = V(k * .76, 1.32, .17), T = V(k * 1.0, 1.318, .13), up1 = V(0, 1, 0);
    const ww: W = p => { const x = Math.abs(p.x), h = sm(.64, .84, x), f = sm(.34, .52, x) * (1 - h), a = sm(.06, .16, x) * (1 - h - f); return [['bh' + s, h], ['bf' + s, f], ['ba' + s, a], ['chest', Math.max(0, 1 - h - f - a)]]; };
    const line = (t: number) => (t < .36 ? A.clone().lerp(E, t / .36) : t < .75 ? E.clone().lerp(W1, (t - .36) / .39) : W1.clone().lerp(T, (t - .75) / .25));
    // 팔: 앞이 둥글고 뒤가 얇은 단면(깃 덮인 살)
    F.grid((u, v) => { const c = line(v), a = u * T2, r = (.05 - .033 * v) * (1 - .9 * sm(.93, 1, v)), z = Math.cos(a); return c.add(V(0, S(a) * r * (S(a) > 0 ? .72 : .42) * (.55 + .45 * z), z * r * 1.7 - r * .8)); }, 12, 26, true, PLUM, ww, { q: u => [S(u * T2) < 0 ? .8 : 0, 0] });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 24; i++) { const t = .02 + .95 * (i + .5 * (j % 2) + .5 * rnd(i, j + 2.2)) / 24, a = [.12, .7, 1.25, 1.8][j], r = .05 - .033 * t, n = V(0, S(a), .55 * Math.cos(a)).normalize(); vane(line(t).add(V(0, S(a) * r * .72 * (.55 + .45 * Math.cos(a)) + .003, Math.cos(a) * r * 1.7 - r * .8 + .006)), V(k * (.3 + .3 * (rnd(i, j + 4.4) - .5)), .05, -1), n, (.066 - .026 * t) * (.8 + .4 * rnd(i, j + 1.1)), .018 - .006 * t, ww, { m: PLUM, dr: .12, nv: 3, nu: 2, sh: .72 + .5 * rnd(i, j + 5.5), pt: 2.2 }); }
    // 첫째 날개깃 10: 손에서 부챗살로, 바깥 다섯은 끝이 갈라짐(손가락처럼 벌어짐)
    for (let i = 0; i < 10; i++) { const t = i / 9, b = W1.clone().lerp(T, .02 + .96 * (1 - t)), an = .2 + 1.12 * t ** .82 + .035 * (rnd(i, 3.4) - .5), d = V(k * Math.cos(an), .0, -S(an)), L0 = (.62 + .1 * bell(t, .25, .25) - .2 * t) * (crow ? .94 : 1); vane(b.add(V(0, -.002 - i * .0022, -.012)), d, up1, L0, .036 + .008 * t, [['bh' + s, 1]], { dr: .02 - .05 * (1 - t), nv: 11, pt: 5 }); }
    // 둘째·셋째 날개깃 14
    for (let i = 0; i < 14; i++) { const t = i / 13, b = line(.75 * (1 - t) * .985 + .03), d = V(k * (.34 - .42 * t + .07 * (rnd(i, 8.4) - .5)), -.015, -1); vane(b.add(V(0, -.024 - i * .001, -.02)), d, up1, (.42 - .06 * t) * (.93 + .12 * rnd(i, 6.2)), .038, ww, { dr: .05, nv: 9, pt: 7 }); }
    // 덮깃 세 줄(위), 한 줄(아래)
    for (const [n, L0, z0, y0, sh, w0] of [[26, .235, -.012, .006, .86, .026], [26, .15, .0, .017, .98, .022], [24, .09, .016, .026, 1.1, .018]] as const) for (let i = 0; i < n; i++) { const t = i / (n - 1), b = line(.03 + .93 * t), an = t > .75 ? 1.32 - 1.0 * ((t - .75) / .25) : 1.5 - .25 * t; vane(b.add(V(0, y0 * (1.15 - .5 * t) + .004 * rnd(i, n + 1.7), z0 + .012 * (rnd(i, n + 3.1) - .5))), V(k * (Math.cos(an) + .16 * (rnd(i, n + 2.3) - .5)), -.03, -S(an)), up1, L0 * (1 - .2 * Math.abs(t - .5)) * (.8 + .4 * rnd(i, n)), w0 * (.9 + .25 * rnd(i, n + .6)), ww, { dr: .12, nv: 5, sh: sh * (.82 + .34 * rnd(i, 7.7 + n)), pt: 3, nu: 2 }); }
    for (let i = 0; i < 22; i++) { const t = i / 21, an = t > .75 ? 1.32 - 1.0 * ((t - .75) / .25) : 1.45; vane(line(.05 + .9 * t).add(V(0, -.034 * (1.1 - .5 * t), .0)), V(k * Math.cos(an), .02, -S(an)), V(0, -1, 0), .2, .026, ww, { m: PLUM, q: .85, dr: .05, nv: 5, nu: 2, sh: .95 }); }
    for (let i = 0; i < 4; i++) vane(W1.clone().add(V(k * .005, .012 - i * .004, .02)), V(k * (.9 - i * .12), .02, .16 - i * .1), up1, .13 + i * .012, .014, [['bh' + s, 1]], { dr: .02, nv: 5 });
    // 다리: 깃 덮인 허벅지, 비늘 정강이, 발가락 넷
    const th = V(k * .075, 1.1, -.08), kn = V(k * .09, .94, -.1), ft = V(k * .092, .77, -.06), TW: W = [['bt' + s, .8], ['hips', .2]], SW: W = [['bs' + s, 1]], CW: W = [['bc' + s, 1]];
    F.ball([k * .078, 1.055, -.08], [.05, .105, .07], PLUM, TW, { seg: 14, rot: [.12, 0, k * .1] }); for (let i = 0; i < 18; i++) { const a = i * 2.4, y = 1.09 - .13 * rnd(i, 4.4); vane(V(th.x + S(a) * .042, y, th.z + Math.cos(a) * .058), V(S(a) * .15, -1, -.12 + Math.cos(a) * .12), V(S(a), .1, Math.cos(a)), .09, .017, TW, { m: PLUM, q: .55, nv: 4, nu: 2, dr: .1, sh: .85 + .3 * rnd(i, 9.9) }); }
    const Tz = crow ? BEAK : SHANK; F.tube([kn.clone().add(V(0, .03, 0)), kn.clone().lerp(ft, .5), ft], u => .0155 + .003 * Math.abs(u * 2 - 1) + .0012 * S(u * 70), Tz, SW, 18, 9); F.ball([ft.x, ft.y, ft.z], [.021, .018, .024], Tz, CW, { seg: 10 });
    for (const [an, L0] of [[0, .115], [.55, .095], [-.55, .095], [PI, .075]]) { const d = V(S(an + k * .08), 0, Math.cos(an + k * .08)), g = crow ? .8 : 1.12, a = ft.clone().addScaledVector(d, L0 * .55 * g).add(V(0, .006, 0)), b = ft.clone().addScaledVector(d, L0 * g).add(V(0, -.016, 0)); F.tube([ft, a, b], u => (.0125 - .003 * u + .0012 * S(u * 26)) * g, Tz, CW, 9, 8); F.tube([b.clone().addScaledVector(d, -.006), b.clone().addScaledVector(d, .026 * g).add(V(0, .004, 0)), b.clone().addScaledVector(d, .046 * g).add(V(0, -.018, 0)), b.clone().addScaledVector(d, .043 * g).add(V(0, -.045, 0))], u => .0098 * g * (1 - .94 * u), CLAW, CW, 8, 7); }
  }
  // 꽁지깃 12: 매는 부채, 까마귀는 쐐기
  for (let i = 0; i < 12; i++) { const j = i - 5.5, a = j * (orn === 0 ? .062 : .082), L0 = crow ? .46 - .024 * Math.abs(j) : orn === 0 ? .38 + .036 * Math.abs(j) : .4 - .006 * Math.abs(j); vane(V(j * .008, 1.205 - Math.abs(j) * .0022, -.36), V(S(a), -.03, -Math.cos(a)), V(0, 1, 0), L0, .032, [['btail', 1]], { dr: .06, nv: 9, pt: crow ? 3 : 6 }); }
  for (let i = 0; i < 9; i++) { const j = i - 4; vane(V(j * .014, 1.222 - Math.abs(j) * .005, -.31), V(j * .05, -.05, -1), V(0, 1, 0), .16, .024, [['btail', .6], ['hips', .4]], { m: PLUM, dr: .1, nv: 5, sh: .9 }); vane(V(j * .014, 1.182 + Math.abs(j) * .004, -.31), V(j * .05, .0, -1), V(0, -1, 0), .18, .024, [['btail', .6], ['hips', .4]], { m: PLUM, q: .9, dr: .02, nv: 5 }); }
  return F.done();
}
const GB: THREE.BufferGeometry[] = [];
/** 0 하늘 갈퀴새(긴 관·갈라진 꽁지), 1 하늘섬 매, 2 잿빛 들 까마귀 */
export const birdGeoOf = (n: number, lite = false) => GB[n + (lite ? 3 : 0)] ??= birdBuild(n, lite), birdBase = () => rigOf(birdGeoOf(0, true), 'bird', BBONES);
const rx = (x: number, y = 0, z = 0): Pose[string] => ({ e: [x, y, z] });
/** 날개 한 쌍: up 들기, lag 끝 늦음, fold 접기(0 활짝 ~ 1), tw 비틀기 */
const flap = (P: Pose, n: string, up: number, lag: number, fold: number, tw = 0) => { for (const s of LR) { const k = sg(s); P[n + 'a' + s] = { e: [tw, k * -.35 * fold, k * up] }; P[n + 'f' + s] = { e: [0, k * 1.0 * fold, k * (lag * .55 - .12 * fold)] }; P[n + 'h' + s] = { e: [tw * .5, k * -.2 * fold - k * .12 * lag, k * lag] }; } };
/** 날갯짓: 내려칠 때 활짝, 올릴 때 반쯤 접음 */
const beat = (P: Pose, n: string, t: number, amp: number, off: number) => { const a = t * T2; flap(P, n, off + amp * Math.cos(a), amp * .62 * Math.cos(a - .9), .5 * Math.max(0, S(a + PI)) ** 1.4 * Math.min(1, amp * 1.4) + .04, -.16 * S(a)); };
export function birdClips(): Record<MobAct, THREE.AnimationClip> {
  const legs = (P: Pose, a: number, b: number, c: number, w = 0) => LR.forEach((s, i) => { P['bt' + s] = rx(a + w * S(i * 2)); P['bs' + s] = rx(b); P['bc' + s] = rx(c); });
  const fly = (n: number, pitch: number, amp: number, tuck: number) => (t0: number): Pose => { const t = t0 * n % 1, a = t * T2, P: Pose = { hips: { p: [0, .055 * amp * S(a + .5), 0], e: [-pitch + .05 * S(a), 0, .05 * S(t0 * T2)] }, chest: rx(.05 * Math.cos(a)), head: rx(pitch * .85 - .05 * Math.cos(a), .14 * S(t0 * T2)), btail: rx(-pitch * .55 + .1 * S(a - .6)) }; beat(P, 'b', t, amp, .12); legs(P, tuck, -.3 * tuck, .3 + tuck * .4, .06); return P; };
  return {
    idle: clip('b_idle', 1.24, BBONES, fly(2, .62, .72, .25), {}, 48), walk: clip('b_walk', 1.06, BBONES, fly(2, .28, .68, .85), { speed: 1.6 }, 48), run: clip('b_run', .88, BBONES, fly(2, .06, .74, 1.35), { speed: 3.4 }, 48),
    // 공격: 날개를 치켜들고 솟았다가 두 발톱을 앞으로 뻗어 내리꽂음
    atk: clip('b_atk', .9, BBONES, t => { const b = sm(0, .3, t) * (1 - sm(.34, .52, t)), f = sm(.34, .54, t) * (1 - sm(.68, .97, t)), r = 1 - Math.min(1, b + f), P: Pose = { hips: { p: [0, .3 * b - .22 * f, -.18 * b + .5 * f], e: [-.62 - .35 * b - .12 * f, 0, 0] }, chest: rx(-.08 * b), head: rx(.53 + .25 * b + .1 * f - .5 * bell(t, .6, .05)), bjaw: rx(.55 * sm(.22, .4, t) * (1 - sm(.7, .9, t))), btail: rx(-.34 + .5 * b - .25 * f) }; flap(P, 'b', .12 + .72 * r + .95 * b + .25 * f, .44 * r + .4 * b - .35 * f, .04 + .1 * f, -.2 * f); LR.forEach((s, i) => { P['bt' + s] = rx(.25 + .3 * b - 1.0 * f, 0, sg(s) * .1 * f); P['bs' + s] = rx(-.08 + .4 * b - .5 * f - i * .1 * f); P['bc' + s] = rx(.4 - .3 * b - .9 * f); }); return P; }, { raise: .24, contact: .56 }, 40),
    // 쓰러짐: 한쪽으로 기울며 떨어져 날개를 늘어뜨림
    die: clip('b_die', 1.2, BBONES, t => { const k = sm(.06, .58, t), e = 1 - k, tw = S(t * 46) * bell(t, .3, .2), n = sm(.5, .8, t), P: Pose = { hips: { p: [0, .16 * bell(t, .08, .07) - .95 * k * k, .1 * k], e: [-.62 * e + .1 * k, .5 * k, 2.5 * k * e * 1.6 + .1 * k] }, chest: rx(.1 * k), head: rx(.53 * e + .35 * n, .7 * n, .2 * n), bjaw: rx(.4 * k), btail: rx(-.34 * e - .1 * n) }; for (const s of LR) { const d = sg(s); P['ba' + s] = { e: [0, d * (.25 * k), d * (.84 * e + (d > 0 ? -.28 : -.08) * k + .3 * tw)] }; P['bf' + s] = { e: [0, d * (.75 * k * (d > 0 ? 1 : .35)), d * (.24 * e - .06 * k + .2 * tw)] }; P['bh' + s] = { e: [0, 0, d * (.44 * e - .1 * k)] }; P['bt' + s] = rx(.25 + 1.2 * k); P['bs' + s] = rx(-.08 - .1 * k); P['bc' + s] = rx(.4 + .6 * k); } return P; }, { raise: .04, contact: .56 }, 40),
  };
}

// ── 박쥐
export const VBONES: Bn = reg([
  ['hips', 'rig', 0, 1.14, -.1], ['spine', 'hips', 0, 1.17, 0], ['chest', 'spine', 0, 1.2, .08], ['head', 'chest', 0, 1.29, .2], ['vjaw', 'head', 0, 1.3, .27],
  ...LR.flatMap(s => { const k = sg(s); return [['va' + s, 'chest', k * .1, 1.27, .12], ['vf' + s, 'va' + s, k * .36, 1.38, .02], ['vh' + s, 'vf' + s, k * .64, 1.42, .2], ['vg' + s, 'vh' + s, k * .98, 1.36, -.04], ['vl' + s, 'hips', k * .06, 1.05, -.16]] as Bn; }),
]);
const VSEC = [[-.3, 1.08, .012, .012], [-.27, 1.085, .055, .055], [-.16, 1.11, .1, .1], [-.02, 1.15, .125, .13], [.1, 1.2, .135, .14], [.18, 1.25, .112, .12], [.24, 1.295, .1, .102], [.3, 1.325, .098, .095], [.35, 1.325, .078, .075], [.39, 1.308, .052, .048], [.425, 1.298, .038, .034], [.435, 1.297, .004, .004]];
const vw: W = p => { const h = sm(.15, .25, p.z), c = sm(-.02, .1, p.z) * (1 - h), k = 1 - sm(-.16, -.03, p.z); return [['head', h], ['chest', c], ['hips', k], ['spine', Math.max(0, 1 - h - c - k)]]; };
function batBuild(orn: number, lite: boolean) {
  const F = new Forge(lite ? .68 : 1), H: W = [['head', 1]], JW: W = [['vjaw', 1]];
  F.grid((u, v) => { const [z, y, rx, ry] = cat(VSEC, v), a = u * T2; return V(S(a) * rx, y + Math.cos(a) * ry, z); }, 28, 36, true, FUR, vw, { q: u => [sm(.2, -.7, Math.cos(u * T2)), 0] });
  const tuft = (p: THREE.Vector3, dir: THREE.Vector3, n: THREE.Vector3, L: number, r: number, be: number, w: W = vw) => { const x = dir.clone().cross(n).normalize(), f = typeof w === 'function' ? w(p) : w; F.grid((u, v) => { const a = u * 2 - 1, q = r * 1.1 * (1 - v) ** .75 * (.75 + .9 * v * (1 - v)) + .0004; return p.clone().addScaledVector(dir, L * v).addScaledVector(n, L * .36 * S(v * 1.9) + q * .6 * (1 - a * a) - .004).addScaledVector(x, a * q); }, 2, 5, false, FUR, () => f, { out: n, q: () => [be, 0] }); };
  for (let i = 0; i < 230; i++) { const z = -.24 + .55 * rnd(i, 12.9), a = (rnd(i, 78.2) - .5) * T2, [, y, rx, ry] = atZ(VSEC, z), c = Math.cos(a), s = S(a), ruff = bell(z, .15, .07); tuft(V(s * rx * .97, y + c * ry * .97, z), V(s * .2, -.35 - .2 * ruff, -1).normalize(), V(s / rx, c / ry, .3 * ruff).normalize(), .055 + .03 * rnd(i, 3.7) + .06 * ruff, .0135, sm(.2, -.7, c)); }
  // 얼굴: 짧은 주둥이, 코잎, 벌린 입과 송곳니, 큰 귀
  F.tube([V(0, 1.272, .29), V(0, 1.262, .35), V(0, 1.262, .4)], u => .044 - .018 * u, FUR, JW, 9, 11, false, .5); F.grid((u, v) => V((u * 2 - 1) * (.034 - .012 * v), 1.279, .32 + .082 * v), 4, 5, false, GUM, JW, { out: V(0, 1, 0) }); F.grid((u, v) => V((u * 2 - 1) * (.044 - .016 * v), 1.285, .32 + .1 * v), 4, 5, false, DARK, H, { out: V(0, -1, 0) });
  F.tube([V(0, 1.302, .43), V(0, 1.336, .436), V(0, 1.372, .418)], u => .016 * (1 - .9 * u) + .004 * bell(u, .4, .2), NUDE, H, 8, 8, false, .55);
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', tooth = (x: number, y: number, z: number, h: number, r: number, w: W) => F.tube([V(x, y, z), V(x * 1.02, y + h * .5, z + .004), V(x * .95, y + h, z - .002)], u => r * (1 - .93 * u), TOOTH, w, 5, 7);
    F.ball([k * .013, 1.306, .434], [.014, .012, .012], NUDE, H, { seg: 9 }); F.ball([k * .0145, 1.306, .4445], [.0045, .004, .004], DARK, H, { seg: 6 }); tooth(k * .021, 1.288, .412, -.036, .0072, H); for (let i = 0; i < 4; i++) tooth(k * (.027 + i * .004), 1.288, .395 - i * .016, -.013, .0045, H); tooth(k * .015, 1.276, .398, .026, .0056, JW); for (let i = 0; i < 3; i++) tooth(k * (.021 + i * .003), 1.276, .384 - i * .015, .011, .004, JW);
    F.ball([k * .049, 1.35, .357], [.019, .0155, .017], DARK, H, { seg: 14, rot: [0, k * .7, k * .25] }); F.ball([k * .0535, 1.3495, .3655], [.0108, .0088, .0095], EYE, H, { seg: 14 }); F.ball([k * .061, 1.3495, .3725], [.0035, .0062, .0035], DARK, H, { seg: 8 }); F.tube([V(k * .036, 1.355, .384), V(k * .056, 1.3665, .3745), V(k * .071, 1.356, .347)], u => .0058 * (1 - .7 * Math.abs(u * 2 - 1) ** 2), FUR, H, 9, 6); for (let i = 0; i < 9; i++) { const t = i / 8; tuft(V(k * (.03 + .046 * t), 1.35 + .02 * S(t * 2), .4 - .062 * t), V(k * .35, .35, -1).normalize(), V(k * .5, 1, .5).normalize(), .042, .009, 0, H); } for (let i = 0; i < (lite ? 26 : 60); i++) { const a = k * (.35 + 2.3 * rnd(i, 3.9)), z = .27 + .1 * rnd(i, 7.3), [, y, rx, ry] = atZ(VSEC, z); if (Math.hypot(Math.abs(S(a)) * rx - .056, y + Math.cos(a) * ry - 1.35, z - .362) < .034) continue; tuft(V(S(a) * rx * .97, y + Math.cos(a) * ry * .97, z), V(S(a) * .3, Math.cos(a) * .2, -1).normalize(), V(S(a), Math.cos(a), .3).normalize(), .04, .009, sm(.2, -.7, Math.cos(a)), H); }
    // 귀: 깔때기 꼴, 안쪽 맨살에 골
    for (const f of [0, 1]) F.grid((u, v) => { const a = u * 2 - 1, w = .062 * S(Math.min(1, .22 + v * .95) * PI) ** .7 * (1 - .12 * v) + .001, L = orn ? .225 : .185; return V(k * (.052 + .075 * v) + a * w * .9, 1.385 + L * v - .02 * a * a * (1 - v), .29 - .03 * v - (1 - a * a) * (f ? .046 : .036) * (1 - .55 * v) + .004 * S(v * 34) * (1 - f) + (f ? -.003 : .001)); }, 9, 13, false, f ? FUR : NUDE, H, { out: V(0, 0, f ? -1 : 1), shade: f ? undefined : (u, v) => .5 + .5 * Math.abs(u * 2 - 1) + .2 * v }); F.tube([V(k * .055, 1.392, .285), V(k * .06, 1.43, .3), V(k * .066, 1.468, .3)], u => .009 * (1 - .9 * u), NUDE, H, 5, 6);
    // 날개: 팔뼈, 엄지, 손가락 넷, 막
    const A = V(k * .1, 1.27, .12), E = V(k * .36, 1.38, .02), W1 = V(k * .64, 1.42, .2), B = V(k * .075, 1.05, -.27), T = [V(k * 1.44, 1.3, .1), V(k * 1.36, 1.22, -.3), V(k * 1.04, 1.16, -.56), V(k * .6, 1.13, -.6)];
    const ww: W = p => { const x = Math.abs(p.x), h0 = sm(.46, .64, x), g = h0 * sm(.3, .5, Math.hypot(x - .64, p.y - 1.42, p.z - .2)), f = sm(.24, .44, x) * (1 - h0), a = sm(.08, .2, x) * (1 - h0 - f), b = Math.max(0, 1 - h0 - f - a), hz = 1 - sm(-.12, .08, p.z); return ([['vh' + s, h0 - g], ['vg' + s, g], ['vf' + s, f], ['va' + s, a], ['chest', b * (1 - hz)], ['hips', b * hz]] as [string, number][]).sort((m, n) => n[1] - m[1]).slice(0, 4).map((e, _i, L) => [e[0], e[1] / L.reduce((q, z) => q + z[1], 0)]); };
    const fin = (i: number, v: number) => { const d = T[i].clone().sub(W1); return W1.clone().addScaledVector(d, v).add(V(0, .055 * S(v * PI) * (1 - i * .12), (i < 2 ? .03 : .0) * S(v * PI))).add(V(k * .035 * S(v * PI) * (i > 1 ? 1 : 0), 0, 0)); };
    const arm = (t: number) => (t < .5 ? A.clone().lerp(E, t * 2) : E.clone().lerp(W1, t * 2 - 1));
    F.tube([A.clone().add(V(-k * .03, -.01, 0)), A.clone().lerp(E, .5).add(V(0, .006, 0)), E], u => .031 - .015 * u, FUR, ww, 12, 10); F.tube([E, E.clone().lerp(W1, .5).add(V(0, .006, 0)), W1], u => .0165 - .005 * u + .004 * bell(u, 0, .1), SKINM, ww, 12, 9); F.ball(E.toArray() as [number, number, number], [.021, .02, .021], SKINM, ww, { seg: 9 }); F.ball(W1.toArray() as [number, number, number], [.02, .018, .02], SKINM, ww, { seg: 9 });
    F.tube([W1, W1.clone().add(V(k * .012, .03, .045)), W1.clone().add(V(k * .02, .035, .08))], u => .0085 - .002 * u, SKINM, ww, 6, 7); F.tube([W1.clone().add(V(k * .02, .036, .076)), W1.clone().add(V(k * .026, .036, .108)), W1.clone().add(V(k * .024, .0, .124))], u => .008 * (1 - .93 * u), CLAW, ww, 6, 7);
    for (let i = 0; i < 4; i++) F.tube([0, .2, .4, .6, .8, 1].map(v => fin(i, v).add(V(0, .004, 0))), u => (.0098 - .0072 * u) * (1 + .45 * bell(u, .4, .03) + .45 * bell(u, .72, .03)), SKINM, ww, 22, 7);
    // 막: 손가락 사이 셋, 팔과 옆구리 사이 하나, 팔 앞 하나. 뒤 가장자리는 안으로 파임
    for (let i = 0; i < 3; i++) F.grid((u, v) => { const cut = 1 - (i === 2 ? .2 : .17) * S(u * PI) ** .8; return fin(i, v * cut).lerp(fin(i + 1, v * cut), u).add(V(0, -.05 * S(u * PI) * v, 0)); }, 12, 16, false, SKINM, ww, { q: (u, v) => [i + u, v], out: V(0, 1, 0) });
    F.grid((u, v) => { const a = arm(u), e = B.clone().lerp(T[3], u), b = u > .999 ? fin(3, v) : a.clone().lerp(e.add(V(0, 0, .15 * S(u * PI) ** .8)), v); return b.add(V(k * .035 * S(v * PI) * sm(.8, 1, u) * (u > .999 ? 0 : 1), u > .999 ? 0 : .055 * .64 * S(v * PI) * sm(.7, 1, u) - .07 * S(u * PI) * S(v * PI * .8), 0)); }, 16, 16, false, SKINM, ww, { q: (u, v) => [4 + u * 1.4, v], out: V(0, 1, 0) });
    F.grid((u, v) => arm(v).lerp(V(k * .085, 1.29, .16).lerp(W1, v).add(V(0, -.01 * S(v * PI), .035 * S(v * PI))), u), 4, 14, false, SKINM, ww, { q: (u, v) => [6 + u * .3, v], out: V(0, 1, 0) });
    // 뒷다리와 발톱
    const L: W = [['vl' + s, 1]], ft = V(k * .075, .955, -.24); F.tube([V(k * .055, 1.06, -.16), V(k * .078, 1.0, -.17), ft], u => .027 - .017 * u, FUR, L, 9, 9); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .012; F.tube([ft, ft.clone().add(V(x, -.022, .004)), ft.clone().add(V(x * 1.4, -.048, -.004)), ft.clone().add(V(x * 1.5, -.062, -.026))], u => .0058 * (1 - .85 * u), CLAW, L, 7, 6); }
  }
  F.grid((u, v) => { const x = (u * 2 - 1), e = Math.abs(x); return V(x * .075, 1.07 - .03 * v - .02 * (1 - e), -.25 - v * (.13 - .05 * e ** 2)); }, 8, 5, false, SKINM, [['hips', 1]], { q: (u, v) => [8 + u, v], out: V(0, 1, 0) });
  return F.done();
}
const GV: THREE.BufferGeometry[] = [];
/** 0 재날개 박쥐, 1 빛 박쥐(귀가 더 큼) */
export const batGeoOf = (n: number, lite = false) => GV[n + (lite ? 3 : 0)] ??= batBuild(n, lite), batBase = () => rigOf(batGeoOf(0, true), 'bat', VBONES);
export function batClips(): Record<MobAct, THREE.AnimationClip> {
  const wing = (P: Pose, up: number, lag: number, fold: number, tw = 0) => { flap(P, 'v', up, lag, fold, tw); for (const s of LR) P['vg' + s] = { e: [.0, sg(s) * .5 * fold, sg(s) * lag * .8] }; };
  const fly = (n: number, pitch: number, amp: number) => (t0: number): Pose => { const t = t0 * n % 1, a = t * T2, P: Pose = { hips: { p: [.03 * S(t0 * T2), .07 * S(a + .5), 0], e: [-pitch + .1 * S(a), .06 * S(t0 * T2), .08 * S(t0 * T2 + 1)] }, chest: rx(.08 * Math.cos(a)), head: rx(pitch * .8 - .08 * Math.cos(a), .22 * S(t0 * T2 + .6), .06 * S(t0 * T2)), vjaw: rx(.12 + .08 * S(t0 * T2)) }; wing(P, .1 + amp * Math.cos(a), amp * .5 * Math.cos(a - .9), .55 * Math.max(0, S(a + PI)) ** 1.4 + .04, -.2 * S(a)); for (const s of LR) P['vl' + s] = rx(.35 + .2 * S(a)); return P; };
  return {
    idle: clip('v_idle', 1.2, VBONES, fly(3, .7, .66), {}, 60), walk: clip('v_walk', 1.02, VBONES, fly(3, .36, .7), { speed: 1.6 }, 60), run: clip('v_run', .84, VBONES, fly(3, .12, .76), { speed: 3.4 }, 60),
    // 공격: 날개를 뒤로 젖혔다 덮치듯 감싸며 물어뜯음
    atk: clip('v_atk', .8, VBONES, t => { const b = sm(0, .28, t) * (1 - sm(.32, .5, t)), f = sm(.32, .52, t) * (1 - sm(.68, .97, t)), r = 1 - Math.min(1, b + f), P: Pose = { hips: { p: [0, .2 * b - .12 * f, -.14 * b + .46 * f], e: [-.7 - .25 * b + .55 * f, 0, 0] }, chest: rx(-.12 * b + .1 * f), head: rx(.56 - .5 * b - .25 * f + .4 * bell(t, .6, .05), 0, .25 * f * S(t * 34)), vjaw: rx(.12 + .75 * sm(.2, .4, t) * (1 - sm(.54, .62, t))) }; wing(P, .76 * r + .95 * b - .3 * f, .33 * r + .25 * b - .5 * f, .04 + .3 * f, -.25 * f); for (const s of LR) P['vl' + s] = rx(.35 - 1.0 * f); return P; }, { raise: .22, contact: .55 }, 36),
    die: clip('v_die', 1.15, VBONES, t => { const k = sm(.06, .56, t), e = 1 - k, tw = S(t * 50) * bell(t, .3, .2), n = sm(.5, .8, t), P: Pose = { hips: { p: [0, .14 * bell(t, .08, .07) - .95 * k * k, 0], e: [-.7 * e + .12 * k, -.4 * k, -2.4 * k * e * 1.6 - .1 * k] }, chest: rx(.06 * k), head: rx(.56 * e + .25 * n, -.5 * n, -.2 * n), vjaw: rx(.12 + .45 * k) }; for (const s of LR) { const d = sg(s); P['va' + s] = { e: [0, d * .3 * k, d * (.76 * e + (d < 0 ? -.34 : -.14) * k + .3 * tw)] }; P['vf' + s] = { e: [0, d * (.8 * k * (d < 0 ? 1 : .45)), d * (.18 * e - .32 * k + .2 * tw)] }; P['vh' + s] = { e: [0, d * .25 * k, d * (.33 * e - .08 * k)] }; P['vg' + s] = { e: [0, d * .35 * k, d * (.26 * e + .16 * k)] }; P['vl' + s] = rx(.35 + .6 * k); } return P; }, { raise: .04, contact: .56 }, 40),
  };
}

// ── 재질
/** 깨진 돌처럼 각진 조각의 경계까지 거리(가장 가까운 둘의 차) */
const CELL = `
float cell(vec3 x) { vec3 i = floor(x), f = fract(x); float a = 9., b = 9.; for (int u = -1; u <= 1; u++) for (int v = -1; v <= 1; v++) for (int w = -1; w <= 1; w++) { vec3 g = vec3(float(u), float(v), float(w)), h = fract(sin(vec3(dot(i + g, vec3(127.1, 311.7, 74.7)), dot(i + g, vec3(269.5, 183.3, 246.1)), dot(i + g, vec3(113.5, 271.9, 124.6)))) * 43758.5453); float d = length(g + h - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
`;
type C = { value: THREE.Color }; type N1 = { value: number };
export type WildU = { uSk: C; uBe: C; uWi: C; uTi: C; uGl: C; uBar: N1; uRag: N1; uLit: N1; uPt: N1 };
/** 겉모습: 몸·배·날개·끝 색, 빛 색, bar 깃 가로 무늬, rag 해짐, lit 막 핏줄·등딱지 틈의 빛, geo 몸 번호 */
export interface WildSkin { skin: number; belly: number; wing: number; tip: number; glow: number; bar: number; rag: number; lit: number; geo: number }
export function wildSkin(m: THREE.MeshStandardMaterial): WildU {
  const c = () => ({ value: new THREE.Color() }), n = () => ({ value: 0 }), u: WildU = { uSk: c(), uBe: c(), uWi: c(), uTi: c(), uGl: c(), uBar: n(), uRag: n(), uLit: n(), uPt: n() }; m.side = THREE.DoubleSide;
  chain(m, 'wild', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uSk, uBe, uWi, uTi, uGl; uniform float uBar, uRag, uLit, uPt; vec3 kE = vec3(0.); vec2 gD; float gH, kMe, kRo;' + NOISE + CELL)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.004, .014, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 9.);
    if (k < 1.5) { float h = n3(p * vec3(60., 60., 22.)); c *= mix(uSk, uBe, vQ.x) * (.6 + .4 * a + (h - .5) * .5) * (vQ.y > 0. ? .55 + .75 * smoothstep(.0, .8, vQ.y) : .7); c *= 1. - uBar * .5 * vQ.x * smoothstep(.5, .62, n3(p * vec3(26., 26., 40.))); gH = (h - .5) * .004 * fm; }
    else if (k < 2.5) { float e = abs(vQ.x), v = vQ.y, br = v * 90. + e * 26.; if (e > .55 && n3(vec3(v * 24., vQ.x > 0. ? 3. : 8., floor(p.x * 30.))) > 1. - uRag * (e - .3)) discard;
      vec3 b = mix(uWi, uTi, smoothstep(.55, .95, v + (a - .5) * .15)); b *= 1. - uBar * .55 * smoothstep(.1, .6, sin(v * 34. + e * 1.5)) * smoothstep(.98, .7, v); if (!gl_FrontFacing) b = mix(b, uBe, .45);
      float bb = sin(br * 3.) * (1. - smoothstep(.0015, .005, px)); c *= b * (.72 + .35 * a + .1 * bb) * (1. - .25 * smoothstep(.75, 1., e)); float q = 1. - smoothstep(.04, .13, e); c = mix(c, c * 1.5 + .05, q * .6); gH = q * .0015 + bb * .0004; kRo -= .1 * (1. - e); }
    else if (k < 3.5) { float g = n3(p * 60.); c *= .7 + .35 * a + (g - .5) * .3; gH = (g - .5) * .0015 * fm; }
    else if (k < 4.5) { float g = n3(p * 26.), cr = cell(p * 6.2 + (a - .5) * .7), wv = .3 + 1.3 * n3(p * 14.), ms = .2 + .8 * smoothstep(.42, .7, n3(p * 3.6 + 11.) * .7 + .3 * n3(p * 9.)), w = (1. - smoothstep(.0, .05 * wv + px * 1.6, cr)) * ms, hz = (1. - smoothstep(.0, .3, cr)) * ms; c *= mix(uSk, uWi, smoothstep(.45, .8, a) * .6) * (.6 + .6 * a + (g - .5) * .3); { float f = n3(p * 70.); c *= .86 + .28 * f; kRo += (g - .5) * .3 + (f - .5) * .16; } c += uWi * .16 * smoothstep(.62, .8, n3(p * vec3(8., 20., 8.))); kE = uGl * uLit * (w * sqrt(uGl) * .95 + hz * uGl * .07) * (.8 + .2 * sin(uPt * 1.7 + p.z * 5.)); c *= 1. - .7 * w; gH = (g - .5) * .003 * fm - w * .003 + (n3(p * 15.) - .5) * .004; }
    else if (k > 6.5 && k < 7.5) { float h = n3(p * vec3(70., 60., 14.)) * .6 + .2; if (px < .012) h += (n3(p * vec3(130., 120., 24.)) - .5) * .4 * fm; c *= mix(uSk, uBe, vQ.x) * (.4 + h) * (.8 + .4 * a); gH = (h - .5) * .006 * fm; }
    else if (k > 8.5) { vec2 q = vQ; float ed = q.y; if (q.x > .001 && ed > .45 && n3(vec3(q * vec2(5., 9.), 4.)) > 1. - uRag * .6 * (ed - .1)) discard; float bn = (n3(p * 16.) - .5) * .5, w = (1. - smoothstep(.0, .035 + px * 2.5, abs(n3(vec3(q.x * 9. + bn * .5, q.y * .7, 31.)) - .5))) * smoothstep(.05, .3, ed), w2 = 1. - smoothstep(.0, .05 + px * 4., abs(n3(vec3(q.x * 24. + bn, q.y * 2.6 + bn, 3.)) - .5)), v = max(w * .8, w2 * .3); c *= mix(uWi, uTi, smoothstep(.55, 1., ed) * .7) * (.65 + .5 * a) * (1. - .35 * v); if (!gl_FrontFacing) c *= 1.15; kE = uWi * uWi * .16 * (1. - v * .6) + uGl * uGl * uLit * w * (.13 + .07 * sin(uPt * 2. + p.x * 6.)); gH = (a - .5) * .004; }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.15 + .2 * sin(uPt * 2.)); }
    diffuseColor.rgb *= c; gD = vec2(dFdx(gH), dFdy(gH)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + (uGl * .05 + vec3(.05, .06, .07)) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);');
  });
  return u;
}
const K = (skin: number, belly: number, wing: number, tip: number, glow: number, bar: number, rag: number, lit: number, geo: number): WildSkin => ({ skin, belly, wing, tip, glow, bar, rag, lit, geo });
const SKIN: Record<string, WildSkin> = {
  skyhk: K(0x8c5c3c, 0xe8d4b0, 0x7c5038, 0x2c2430, 0xffb030, .55, .06, 0, 0), isleh: K(0x6c7c84, 0xf0ece0, 0x74868c, 0x283038, 0xffe060, .7, .02, 0, 1), ashcr: K(0x3c3a3c, 0x585452, 0x343236, 0x6c6660, 0xff5a20, 0, .9, 0, 2),
  ashwg: K(0x5c4a44, 0x94806c, 0x7c4a40, 0x3c2c2c, 0xff7030, 0, .8, .5, 0), lightb: K(0xd8c088, 0xfff0d0, 0xd89c50, 0xf8dc98, 0xffe890, 0, .1, 1.1, 1),
  obsid: K(0x2c2836, 0x4c4050, 0x5a4a78, 0x1c1820, 0xff6420, 0, 0, 1.5, 0),
};
export const wildOf = (key: string): WildSkin => SKIN[key] ?? SKIN.skyhk;
export const paintWild = (u: WildU, k: WildSkin, t: N1) => { u.uSk.value.setHex(k.skin); u.uBe.value.setHex(k.belly); u.uWi.value.setHex(k.wing); u.uTi.value.setHex(k.tip); u.uGl.value.setHex(k.glow); u.uBar.value = k.bar; u.uRag.value = k.rag; u.uLit.value = k.lit; u.uPt = t; };
