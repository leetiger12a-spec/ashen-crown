// 늪과 무덤의 짐승(3D v74, 코드로 만든 몬스터 8호): 구울, 거머리 3종(거머리인·도마뱀인·수정 거머리), 익사한 기사.
// 구울·거머리는 등 굽은 같은 뼈대에 머리·등·꼬리를 갈아 끼움(살 재질 hideSkin). 익사한 기사는 흑기사의 판금 몸과 재질(dkSkin)에 녹과 물풀.
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, plateBody, rigOf, shieldGeo, sm, bell, GRIP, PALM, J as KJ, type KBONES, type Mt, type W } from './knight3d.ts';

/** 종류: 1 살갗(aQ.x = 배 쪽 0~1, aQ.y = 상처 0~1), 2 천(aQ = 가로, 단에서 높이), 3 뼈·발톱(정점 색), 5 어둠, 6 입속, 8 빛, 9 지느러미·수정(aQ.y = 끝 1) */
const HIDE: Mt = [0xffffff, 0, .5, 1], RAG: Mt = [0xffffff, 0, .9, 2], CLAW: Mt = [0x3a3028, .05, .4, 3], TOOTH: Mt = [0xd6caa8, 0, .4, 3], IRON: Mt = [0x4a3a30, .6, .6, 3], VOID: Mt = [0x050304, 0, 1, 5], GUM: Mt = [0x7c2a30, 0, .35, 6], LIGHT: Mt = [0xffffff, 0, .4, 8], FIN: Mt = [0xffffff, .05, .3, 9];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), H: W = [['head', 1]];
export const BBONES: typeof KBONES = [
  ['hips', 'rig', 0, 1.06, -.03], ['spine', 'hips', 0, 1.2, -.03], ['chest', 'spine', 0, 1.42, .01], ['head', 'chest', 0, 1.68, .1],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .235, 1.59, .03], ['farm' + s, 'uarm' + s, k * .325, 1.25, .0], ['hand' + s, 'farm' + s, k * .375, .87, .06],
    ['thigh' + s, 'hips', k * .115, 1.04, -.01], ['shin' + s, 'thigh' + s, k * .19, .58, .1], ['foot' + s, 'shin' + s, k * .225, .14, .02]] as typeof KBONES; }),
];
const J = Object.fromEntries(BBONES.map(b => [b[0], V(b[2], b[3], b[4])]));
const zc = (y: number) => -.03 + .09 * sm(1.2, 1.62, y), bone = (F: Forge, P: THREE.Vector3[], r: number, w: W, m = CLAW, n = 5, s = 6) => F.tube(P, u => r * (1 - .94 * u), m, w, n, s);
const tw: W = p => { const a = sm(1.28, 1.46, p.y), h = 1 - sm(1.06, 1.22, p.y); return [['chest', a], ['hips', h], ['spine', Math.max(0, 1 - a - h)]]; };

/** 몸. fat 0 마른 구울 ~ 1 배 나온 거머리 */
function trunk(F: Forge, fat: number) {
  const mix = (a: number, b: number) => a + (b - a) * fat;
  const R = (v: number, a: number) => { const c = Math.cos(a), si = Math.abs(Math.sin(a)); return (mix(.05, .06) + mix(.085, .105) * sm(0, .14, v) + mix(.062, .05) * bell(v, .74, .2) - mix(.045, -.05) * bell(v, .36, .16) - mix(.1, .06) * sm(.9, 1, v)) * (1 - (1 - fat) * .11 * (.5 + .5 * Math.sin(v * 66)) * bell(v, .68, .14) * sm(.12, .45, si) + (c > 0 ? fat * .25 * bell(v, .36, .2) * c - (1 - fat) * .18 * bell(v, .34, .12) * c : -.1 * bell(si, 0, .22) * bell(v, .6, .35))); };
  F.grid((u, v) => { const a = (u - .5) * Math.PI * 2, y = .92 + v * .78, r = R(v, a); return V(Math.sin(a) * r * 1.16, y, Math.cos(a) * r * .92 + zc(y)); }, 48, 34, true, HIDE, tw, { q: (u, v) => [sm(.45, .95, Math.cos((u - .5) * Math.PI * 2)) * sm(.02, .2, v), 0], shade: (_u, v) => .7 + .3 * sm(0, .3, v) });
  F.tube([V(0, 1.56, .03), V(0, 1.66, .08), V(0, 1.75, .15)], () => mix(.066, .1), HIDE, p => { const t = sm(1.6, 1.72, p.y); return [['head', t], ['chest', 1 - t]]; }, 8, 20);
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], th = J['thigh' + s], sh = J['shin' + s], ft = J['foot' + s], g = mix(1, 1.22), two = (a: string, b: string, y0: number, y1: number): W => p => { const t = sm(y0, y1, p.y); return [[a + s, 1 - t], [b + s, t]]; };
    const sw: W = p => { const t = sm(.13, .3, Math.abs(p.x)); return [['uarm' + s, t], ['chest', 1 - t]]; };
    F.tube([V(k * .015, 1.66, .06), V(k * .1, 1.665, .045), V(k * .19, 1.635, .035), V(k * .262, 1.585, .03), V(k * .295, 1.5, .022), V(k * .305, 1.42, .015)], u => (.052 + .036 * Math.sin(Math.min(1, u * 1.35) * Math.PI * .72)) * g * (1 - .45 * sm(.62, 1, u)), HIDE, sw, 24, 18, false, 1);
    F.tube([V(k * .05, 1.5, .115), V(k * .13, 1.545, .105), V(k * .215, 1.56, .07), V(k * .275, 1.5, .03)], u => .05 * g * Math.sin(Math.PI * (.12 + .8 * u)) ** .6, HIDE, sw, 14, 14);
    F.tube([ua.clone().add(V(-k * .07, .015, 0)), ua.clone().add(V(k * .008, -.015, 0)), ua.clone().lerp(fa, .5).add(V(k * .012, 0, .014)), fa, fa.clone().lerp(ha, .35).add(V(k * .014, 0, 0)), ha], u => (.064 - .02 * bell(u, .54, .09) - .022 * sm(.62, 1, u) + .008 * bell(u, .66, .1)) * g, HIDE, two('uarm', 'farm', 1.32, 1.18), 26, 16);
    bone(F, [fa.clone().add(V(0, .01, -.03)), fa.clone().add(V(k * .01, .03, -.075)), fa.clone().add(V(k * .01, .075, -.115))], .022, [['farm' + s, .6], ['uarm' + s, .4]], fat > .5 ? FIN : HIDE);
    const hw: W = [['hand' + s, 1]], d = ha.clone().sub(fa).normalize(); F.ball([ha.x + d.x * .05, ha.y + d.y * .05, ha.z + .012], [.05, .064, .031], HIDE, hw, { seg: 18 });
    for (let i = 0; i < 4; i++) { const t = i === 3, o = t ? V(-k * .04, -.02, .035) : V((i - 1) * .034, -.096, .016), a = ha.clone().add(o), L = t ? .8 : [1.05, 1.22, 1.05][i], sx = t ? -k * .024 : (i - 1) * .018, b = a.clone().add(V(sx, -.05 * L, .024)), c = a.clone().add(V(sx * 1.6, -.1 * L, .034)); F.tube([a, b, c], u => .0165 - .004 * u + .002 * bell(u, .5, .12), HIDE, hw, 8, 9); bone(F, [c.clone().add(V(0, .014, -.003)), c.clone().add(V(sx * .3, -.045 * L, .02)), c.clone().add(V(sx * .4, -.1 * L, .07))], .0145, hw, CLAW, 8, 8);
      if (fat > .5 && i < 2) F.grid((u, v) => { const e = a.clone().lerp(c, v * .85), f = e.clone().add(V(.034 + .018 * v * 1.6 * .85, 0, 0)); return e.lerp(f, u).add(V(0, .02 * Math.sin(u * Math.PI) * v, .008)); }, 5, 6, false, FIN, hw, { out: V(0, 0, 1), q: (_u, v) => [.5, v] }); }
    F.tube([th.clone().add(V(-k * .012, .04, 0)), th.clone().lerp(sh, .45).add(V(k * .022, 0, .012)), sh, sh.clone().lerp(ft, .45).add(V(0, 0, -.04)), ft.clone().add(V(0, .01, -.02)), V(ft.x, .06, ft.z + .02)], u => (.108 - .052 * sm(.1, .48, u) - .016 * sm(.55, .85, u) + .016 * bell(u, .6, .09)) * mix(.94, 1.1), HIDE, p => p.y < .22 ? (t => [['foot' + s, 1 - t], ['shin' + s, t]] as [string, number][])(sm(.1, .22, p.y)) : p.y > .85 ? (t => [['hips', t], ['thigh' + s, 1 - t]] as [string, number][])(.5 * sm(.85, 1.08, p.y)) : (t => [['shin' + s, 1 - t], ['thigh' + s, t]] as [string, number][])(sm(.5, .66, p.y)), 32, 18);
    const fw: W = [['foot' + s, 1]]; F.ball([ft.x, .065, ft.z + .055], [.062, .058, .115], HIDE, fw, { seg: 20, rot: [.22, 0, 0] });
    for (const i of [-1, 0, 1]) { const a = V(ft.x + i * .038, .046, ft.z + .12); F.tube([a, a.clone().add(V(i * .015, .01, .05)), a.clone().add(V(i * .022, -.012, .09))], u => .026 - .006 * u, HIDE, fw, 6, 10); bone(F, [a.clone().add(V(i * .022, -.008, .08)), a.clone().add(V(i * .028, .0, .12)), a.clone().add(V(i * .032, -.034, .16))], .017, fw, CLAW, 7, 8); }
    bone(F, [V(ft.x, .055, ft.z - .01), V(ft.x, .05, ft.z - .055), V(ft.x, .014, ft.z - .09)], .02, fw, CLAW, 6, 8);
  }
  return R;
}
/** 누더기 허리천 */
function rag(F: Forge, L: number, r: number) {
  F.turn(V(0, 0, -.03), V(0, 1, -.03), [[1.07, r - .02], [1.075, r + .008], [1.115, r + .012], [1.12, r - .02]], IRON, [['hips', 1]], { k: .92, seg: 40 });
  for (const f of [1, -1]) F.grid((u, v) => { const x = (u - .5) * (.34 - .06 * v), e = v * L; return V(x + .012 * Math.sin(v * 5 + u * 8), 1.1 - e, -.03 + f * (r * .95 - 1.3 * x * x + .05 * Math.sin(v * 2) + .01 * Math.sin(u * 17) * v)); }, 26, 16, false, RAG, p => { const t = .4 * sm(1.0, .75, p.y), l = sm(-.08, .08, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, { q: (u, v) => [u * 3, (1 - v) * L], sway: (_u, v) => .3 * v, out: V(0, 0, f) });
}
function ghoul(F: Forge) {
  const R = trunk(F, 0), on = (a: number, y: number, e: number) => { const q = R((y - .92) / .78, a) + e; return V(Math.sin(a) * q * 1.16, y, Math.cos(a) * q * .92 + zc(y)); }; rag(F, .5, .165);
  for (let i = 0; i < 9; i++) { const y = 1.1 + i * .062; F.ball([0, y, on(Math.PI, y, -.004).z], [.016, .026, .03], HIDE, tw, { seg: 12, rot: [.4, 0, 0] }); }
  // 옆구리 상처로 드러난 갈비뼈
  F.grid((u, v) => { const a = .35 + u * 1.15, y = 1.335 + v * .165, w = Math.sin(u * Math.PI) * Math.sin(v * Math.PI); return on(a, y, .0035 * Math.min(1, w * 6) - .004); }, 18, 12, false, GUM, tw, { out: V(1, 0, 1) });
  for (let i = 0; i < 4; i++) F.tube([.42, .7, .98, 1.26, 1.44].map((a, j) => on(a, 1.355 + i * .04 + .012 * j, .002 + .004 * Math.sin(j / 4 * Math.PI))), u => .0085 * Math.sin(Math.PI * (.1 + .8 * u)) ** .5, TOOTH, tw, 14, 8);
  // 머리: 길쭉한 민머리, 움푹한 눈, 찢어지게 벌린 턱
  const hz = .19; F.ball([0, 1.835, hz], [.1, .128, .125], HIDE, H, { seg: 40, f: d => 1 + .1 * bell(d.y, .12, .1) * sm(.35, .85, d.z) - .26 * bell(Math.abs(d.x), .4, .17) * bell(d.y, -.1, .15) * sm(.5, .85, d.z) + .08 * bell(Math.abs(d.x), .62, .14) * bell(d.y, -.34, .12) * sm(.2, .7, d.z) - .2 * sm(-.4, -.9, d.y) - .12 * sm(.3, .8, Math.abs(d.x)) * sm(.1, -.5, d.y) });
  const arc = (a: number, r: number, y: number, z: number) => V(Math.sin(a) * r, y + .02 * a * a, z + Math.cos(a) * r);
  F.grid((u, v) => { const a = (u - .5) * 2.7; return arc(a, .068 - .008 * v, 1.765 - v * .085, hz + .035 - .01 * v); }, 20, 6, false, VOID, H, { out: V(0, 0, 1) });
  for (const k of [1, -1]) {
    F.ball([k * .04, 1.822, hz + .1], [.026, .021, .017], VOID, H, { seg: 14, rot: [0, k * .35, k * .25] }); F.ball([k * .04, 1.82, hz + .114], [.0105, .0085, .007], LIGHT, H, { seg: 10 }); F.ball([k * .009, 1.79, hz + .117], [.006, .012, .006], VOID, H, { seg: 8, rot: [0, 0, k * .35] });
    F.grid((u, v) => { const w = .036 * Math.sin(Math.min(1, v * 1.2 + .2) * Math.PI * .8) * (1 - v) ** .5; return V(k * (.09 + v * .13), 1.83 + v * .1, hz - .02 - v * .07).add(V(0, (u - .5) * 2 * w, -.024 * (1 - (u * 2 - 1) ** 2) * (1 - v))); }, 10, 12, false, HIDE, H, { out: V(0, 0, 1), shade: u => .55 + .45 * Math.abs(u * 2 - 1) });
    F.tube([V(k * .08, 1.79, hz + .0), V(k * .078, 1.71, hz + .02), V(k * .05, 1.665, hz + .075), V(0, 1.655, hz + .098)], u => .02 - .003 * u, HIDE, H, 14, 10);
    F.tube([V(k * .072, 1.79, hz + .055), V(k * .076, 1.74, hz + .052), V(k * .07, 1.69, hz + .05)], () => .009, HIDE, H, 6, 7);   // 찢어진 볼 힘줄
  }
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .27, L = i === 2 || i === 6 ? .036 : .022, p = arc(a, .078, 1.768, hz + .034), q = arc(a, .07, 1.678, hz + .03); bone(F, [p, p.clone().add(V(0, -L * .5, .004)), p.clone().add(V(0, -L, 0))], .0085, H, TOOTH, 4, 6); bone(F, [q, q.clone().add(V(0, L * .5, .004)), q.clone().add(V(0, L, 0))], .008, H, TOOTH, 4, 6); }
  for (let i = 0; i < 11; i++) { const a = 1.0 + i / 10 * (Math.PI * 2 - 2), b = V(Math.sin(a) * .078, 1.915, hz + Math.cos(a) * .085); F.tube([b, b.clone().add(V(Math.sin(a) * .04, -.05, Math.cos(a) * .04)), b.clone().add(V(Math.sin(a) * .045, -.2 - .05 * (i % 3), Math.cos(a) * .035 - .01))], u => .009 * (1 - .8 * u), CLAW, H, 6, 4); }   // 몇 가닥 남은 머리칼
  // 손목 쇠고랑과 끊어진 사슬
  for (const s of ['L', 'R']) { const a = J['hand' + s], d = a.clone().sub(J['farm' + s]).normalize(), o = a.clone().addScaledVector(d, -.05); F.turn(o, a, [[-.022, .034], [-.02, .05], [.02, .05], [.022, .034]], IRON, [['farm' + s, 1]], { seg: 22 }); for (let i = 0; i < 3; i++) { const c = o.clone().add(V(0, -.05 - i * .036, -.05)); F.tube(Array.from({ length: 6 }, (_, j) => { const t = j / 6 * Math.PI * 2; return c.clone().add(i % 2 ? V(Math.sin(t) * .013, Math.cos(t) * .024, 0) : V(0, Math.cos(t) * .024, Math.sin(t) * .013)); }), () => .0048, IRON, [['farm' + s, 1]], 12, 6, true); } }
}
/** 빨판 입: 앞을 보는 둥근 구멍과 안쪽으로 모인 이빨 세 겹 */
function sucker(F: Forge) {
  const A = V(0, 1.735, .08), B = V(0, 1.775, .36), n = B.clone().sub(A).normalize(), x = V(1, 0, 0), y = n.clone().cross(x);
  F.turn(A, B, [[-.06, .03], [-.04, .085], [.0, .118], [.06, .136], [.13, .142], [.2, .152], [.25, .162], [.272, .155], [.276, .14], [.268, .124]], HIDE, H, { seg: 52, k: 1, f: (th, t) => 1 + .05 * Math.sin(th * 14) * sm(.18, .26, t) - .05 * bell(t, .17, .02) });
  F.turn(A, B, [[.27, .13], [.25, .115], [.2, .09], [.12, .06], [.04, .035]], GUM, H, { seg: 34, f: (th, t) => 1 + .05 * Math.sin(th * 9 + t * 40) }); const c = A.clone().addScaledVector(n, .05); F.ball([c.x, c.y, c.z], [.05, .05, .02], VOID, H, { seg: 14 });
  for (const [r, t, N, L] of [[.127, .268, 16, .045], [.1, .225, 13, .038], [.074, .17, 10, .03]]) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + t * 9, e = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)), p = A.clone().addScaledVector(n, t).addScaledVector(e, r); bone(F, [p, p.clone().addScaledVector(e, -L * .45).addScaledVector(n, L * .35), p.clone().addScaledVector(e, -L).addScaledVector(n, L * .2)], .0095, H, TOOTH, 4, 6); }
  for (const k of [1, -1]) for (let i = 0; i < 3; i++) { const a = 1.05 + i * .06, t = .16 - i * .06, r = .143 - i * .008, p = A.clone().addScaledVector(n, t).add(V(k * Math.sin(a) * r, 0, 0)).addScaledVector(y, (y.y > 0 ? 1 : -1) * Math.cos(a) * r); F.ball([p.x, p.y, p.z], [.017 - i * .003, .017 - i * .003, .017 - i * .003], LIGHT, H, { seg: 12 }); }
}
/** 도마뱀 머리: 긴 주둥이, 뒤로 뻗은 뿔 */
function snout(F: Forge) {
  F.tube([V(0, 1.72, .05), V(0, 1.8, .13), V(0, 1.815, .23), V(0, 1.785, .34), V(0, 1.765, .45), V(0, 1.75, .5)], u => .035 + .078 * Math.sin(Math.min(1, u * 2.2) * Math.PI / 2) - .062 * sm(.42, .85, u) - .04 * sm(.92, 1, u), HIDE, H, 26, 24, false, .84);
  F.tube([V(0, 1.7, .1), V(0, 1.7, .22), V(0, 1.672, .34), V(0, 1.672, .46)], u => .068 - .026 * u - .034 * sm(.93, 1, u), HIDE, H, 16, 18, false, .6);
  F.tube([V(0, 1.735, .2), V(0, 1.722, .34), V(0, 1.712, .45)], u => .056 - .02 * u, GUM, H, 8, 14, false, .5);
  for (const k of [1, -1]) {
    F.ball([k * .078, 1.838, .245], [.018, .019, .024], LIGHT, H, { seg: 12 }); F.ball([k * .0805, 1.838, .25], [.017, .017, .006], VOID, H, { seg: 8, rot: [0, k * 1.2, 0] }); F.tube([V(k * .03, 1.865, .31), V(k * .072, 1.875, .26), V(k * .095, 1.862, .19)], u => .02 * Math.sin(Math.PI * Math.min(.98, .04 + u)) ** .6, HIDE, H, 8, 9);
    F.ball([k * .02, 1.785, .485], [.007, .007, .006], VOID, H, { seg: 6 }); bone(F, [V(k * .06, 1.865, .14), V(k * .095, 1.93, .04), V(k * .11, 1.95, -.08), V(k * .1, 2.0, -.17)], .028, H, CLAW, 12, 10); bone(F, [V(k * .095, 1.8, .13), V(k * .15, 1.82, .05), V(k * .17, 1.86, -.03)], .02, H, CLAW, 8, 8);
    for (let i = 0; i < 6; i++) { const z = .3 + i * .034, x = k * (.05 - i * .0045), L = i === 4 ? .036 : .023; bone(F, [V(x, 1.745, z), V(x * 1.04, 1.745 - L * .5, z), V(x, 1.745 - L, z)], .0075, H, TOOTH, 3, 6); bone(F, [V(x * .92, 1.69, z - .015), V(x * .96, 1.69 + L * .5, z - .015), V(x * .92, 1.69 + L, z - .015)], .007, H, TOOTH, 3, 6); }
  }
}
/** 등을 따라 난 것: 0 지느러미, 1 가시, 2 수정 */
function back(F: Forge, kind: number) {
  const P = (t: number) => { const y = 1.08 + t * .62; return V(0, y, zc(y) - .125 - .05 * Math.sin(t * Math.PI)); };
  if (kind === 0) { F.grid((u, v) => { const p = P(u), h = (.03 + .15 * Math.sin(Math.min(1, u * 1.1) * Math.PI) ** .7) * (.72 + .28 * Math.abs(Math.sin(u * 22))); return p.add(V(.012 * Math.sin(u * 22) * v, h * .35 * v, .03 - (h + .03) * v)); }, 44, 7, false, FIN, tw, { q: (u, v) => [u * 7, v], sway: (_u, v) => .1 * v, out: V(1, 0, 0) }); for (let i = 0; i < 8; i++) { const u = (i + .5) / 7.5 * .92, p = P(u), h = (.03 + .15 * Math.sin(Math.min(1, u * 1.1) * Math.PI) ** .7); bone(F, [p.clone().add(V(0, 0, .03)), p.clone().add(V(0, h * .16, -h * .5)), p.clone().add(V(0, h * .38, -h * 1.05))], .011, tw, HIDE, 5, 7); } }
  else if (kind === 1) { for (let i = 0; i < 9; i++) { const t = i / 8, p = P(t), h = .07 + .1 * Math.sin((t * .8 + .15) * Math.PI); F.tube([p.clone().add(V(0, -.01, .04)), p.clone().add(V(0, h * .35, -h * .5)), p.clone().add(V(0, h * .8, -h))], u => .036 * (1 - .95 * u), FIN, tw, 7, 9, false, .55); } }
  else for (let i = 0; i < 15; i++) { const t = (i * .618) % 1, a = Math.sin(i * 5.1) * .95, p = P(t).add(V(Math.sin(a) * .13, 0, .1 - Math.cos(a) * .1)), L = .14 + .16 * Math.abs(Math.sin(i * 2.3)), d = V(Math.sin(a) * .8, .35 + t * .5, -Math.cos(a)).normalize(); F.tube([p, p.clone().addScaledVector(d, L * .5), p.clone().addScaledVector(d, L)], u => (.022 + .07 * L) * (u < .7 ? .85 + u * .2 : (1 - u) * 3.3) + .0005, FIN, tw, 10, 10); }
}
function leech(F: Forge, kind: number) {
  const R = trunk(F, kind === 1 ? .55 : 1); rag(F, kind === 1 ? .42 : .3, kind === 1 ? .185 : .215); (kind === 1 ? snout : sucker)(F); back(F, kind);
  const HP: W = [['hips', 1]], T = kind === 1 ? [V(0, 1.02, -.12), V(0, .82, -.3), V(.04, .5, -.46), V(.1, .24, -.72), V(.2, .16, -1.0), V(.34, .26, -1.2)] : [V(0, 1.0, -.13), V(0, .84, -.27), V(0, .66, -.34), V(.02, .52, -.36)];
  const tc = new THREE.CatmullRomCurve3(T), r0 = kind === 1 ? .1 : .085; F.grid((u, v) => { const c = tc.getPointAt(v), a = u * Math.PI * 2, r = r0 * (1 - v) ** .75 + .003, t = tc.getTangentAt(v), x = V(1, 0, 0).addScaledVector(t, -t.x).normalize(), y = t.clone().cross(x); return c.addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); }, 18, 34, true, HIDE, HP, { sway: (_u, v) => (kind === 1 ? 1.1 : .4) * v * v });
  if (kind === 1) for (let i = 0; i < 8; i++) { const t = .08 + i * .1, p = tc.getPointAt(t), g = tc.getTangentAt(t), h = .075 * (1 - t * .7), nrm = V(0, -g.z, g.y).normalize(); if (nrm.y < 0) nrm.negate(); F.grid((u, v) => p.clone().addScaledVector(g, (u - .5) * .07 * (1 - v)).addScaledVector(nrm, r0 * (1 - t) ** .75 * .8 + h * v).addScaledVector(g, h * .5 * v), 3, 4, false, FIN, HP, { sway: () => 1.1 * t * t, out: V(1, 0, 0), q: (_u, v) => [0, v] }); }
  if (kind === 0) for (let i = 0; i < 9; i++) { const a = i * 2.1, v = .45 + .055 * i % .4, r = R(v, a), y = .92 + v * .78; if (Math.cos(a) < .3) { const p = V(Math.sin(a) * r * 1.16, y, Math.cos(a) * r * .92 + zc(y)); F.ball([p.x, p.y, p.z], [.017, .021, .017], HIDE, tw, { seg: 10 }); } }
}
const GB: THREE.BufferGeometry[] = [];
/** 0 구울, 1 거머리인, 2 도마뱀인, 3 수정 거머리 */
export function bogGeoOf(n: number) { if (GB[n]) return GB[n]; const F = new Forge(.52); if (n) leech(F, n - 1); else ghoul(F); return GB[n] = F.done(); }
export const ghoulBase = () => rigOf(bogGeoOf(0), 'ghoul', BBONES), leechBase = () => rigOf(bogGeoOf(1), 'leech', BBONES);

/** 살갗·배·지느러미(수정)·천·빛 색, 비늘 0/1, 모양 번호 */
export interface HideSkin { skin: number; belly: number; fin: number; rag: number; glow: number; scale: number; geo: number }
const K = (skin: number, belly: number, fin: number, rag: number, glow: number, scale: number, geo: number): HideSkin => ({ skin, belly, fin, rag, glow, scale, geo });
const SKIN: Record<string, HideSkin> = { ghoul: K(0x9ca294, 0xb8a898, 0x5c6458, 0x6c5444, 0xf0e070, 0, 0), leech: K(0x4c7464, 0xb4b88c, 0x5c9c88, 0x5c5c3c, 0xd8ff80, 0, 1), scale: K(0x8c4424, 0xc8a070, 0xd87030, 0x64483c, 0xffc040, 1, 2), rat: K(0x8c6c4c, 0xc4b094, 0x5c4a38, 0x40362c, 0xff5030, 0, 0), crystal: K(0x587c94, 0xa8c8d4, 0xa0e8ff, 0x4c6080, 0xc0f8ff, 0, 3) };
export function hideOf(key: string, d: { sh?: string; col: string; tint?: number }): HideSkin {
  if (SKIN[key]) return SKIN[key]; const h = { h: 0, s: 0, l: 0 }; new THREE.Color(d.tint ?? d.col).getHSL(h); const c = (s: number, l: number) => new THREE.Color().setHSL(h.h, h.s * s, l).getHex();
  return K(c(.4, .32), c(.3, .55), c(.7, .5), 0x40362c, c(1, .75), 0, key === 'ghoul' || d.sh === 'ghoul' ? 0 : 1);
}
type C = { value: THREE.Color }; export type HideU = { uSk: C; uBe: C; uFi: C; uRa: C; uGl: C; uSc: { value: number }; uDr: { value: number }; uPt: { value: number } };
export function hideSkin(m: THREE.MeshStandardMaterial): HideU {
  const c = () => ({ value: new THREE.Color() }), u: HideU = { uSk: c(), uBe: c(), uFi: c(), uRa: c(), uGl: c(), uSc: { value: 0 }, uDr: { value: 0 }, uPt: { value: 0 } }; m.side = THREE.DoubleSide;
  chain(m, 'hide', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uPt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uPt * 2.1 + position.z * 4. + position.y * 3.) * .08, sin(uPt * 1.5 + position.z * 3.) * .02, 0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uSk, uBe, uFi, uRa, uGl; uniform float uSc, uDr, uPt; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 7.), g = k > 6.5 ? .5 : n3(p * 24.);
    if (k < 1.5) { vec3 b = mix(uSk, uBe, vQ.x * .85); c *= b * (.5 + a * .75 + (g - .5) * .35); c = mix(c, c * vec3(.42, .36, .34), smoothstep(.5, .72, n3(p * 10. + 9.)) * (.75 - .35 * vQ.x));
      if (uSc > .5) { vec2 q = vec2(atan(p.x, p.z + .03) * 9. + p.x * 14., p.y * 34. + p.z * 20.); float r = floor(q.y); q.x += r * .5; vec2 f = fract(q) - vec2(.5, .0); float e = length(f * vec2(1., .75)), l = smoothstep(.36, .62, e) * fm; c *= 1.12 - .62 * l; gH = (.5 - e) * .008 * fm; kRo -= .08; }
      else { float w = (1. - smoothstep(.0, .05 + px * 3., abs(n3(p * 8. + 31.) - .5))) * smoothstep(.45, .62, n3(p * 3.1 + 5.)); c = mix(c, c * vec3(.55, .5, .62), w * .6); gH = (g - .5) * .006 * fm + w * .001 * fm; kRo += uDr * (.28 + .2 * (g - .5)) - (1. - uDr) * g * .12; gH += uDr * (n3(p * 70.) - .5) * .003 * fm; } }
    else if (k < 2.5) { float t = n3(vec3(vQ.x * 9., 0., 3.)) * .6 + n3(vec3(vQ.x * 28., vQ.y * 9., 9.)) * .4; if (vQ.y < .2 * t * t * 2. || (vQ.y < .3 && n3(vec3(vQ * vec2(7., 24.), 5.)) > .8)) discard; c *= uRa * (.55 + a * .6 + (g - .5) * .4) * (.5 + .5 * smoothstep(0., .3, vQ.y)); if (!gl_FrontFacing) c *= .5; gH = (g - .5) * .003 * fm; }
    else if (k < 3.5) { c *= .6 + a * .5 + (g - .5) * .5; gH = (g - .5) * .002 * fm; }
    else if (k > 6.5 && k < 7.5) { vec3 q = vQ.y > .3 ? p.xzy : p; float h = n3(vec3(q.xy * 50., q.z * 9.)) * .6 + .2; if (px < .012) h += (n3(vec3(q.xy * 115., q.z * 16.)) - .5) * .4 * fm; vec3 b = mix(uSk, uBe, vQ.x); c *= b * (.35 + h * 1.05) * (.8 + a * .4); c *= 1. - .3 * smoothstep(.5, .75, a) * (1. - vQ.x); gH = (h - .5) * .008 * fm; }   // 털(다리는 vQ.y 1: 결이 아래로)
    else if (k > 5.5 && k < 6.5) { c *= .4 + a * .6 + g * .4; gH = (g - .5) * .004 * fm; }
    else if (k > 8.5) { float f = .5 + .5 * sin(vQ.x * 6.283); c *= uFi * (.45 + a * .5 + .2 * f); kE = uFi * uFi * (.06 + .16 * smoothstep(.2, 1., vQ.y) + .5 * step(.5, uFi.b - uFi.r)); gH = (f - .5) * .002 * fm; }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * (1.2 + .2 * sin(uPt * 2.)); }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + (uGl * .06 + vec3(.05, .06, .07)) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);');
  });
  return u;
}

// ── 익사한 근위 기사: 녹슨 판금, 물에 불은 해골 얼굴, 젖은 물풀, 따개비, 부러진 칼
const hc = .022, DST: Mt = [0xb4bac4, .5, .5, 0], DBONE: Mt = [0xa8a88c, 0, .6, 10], DVOID: Mt = [0x050506, 0, 1, 5], DLIT: Mt = [0xffffff, 0, .4, 8], WEED: Mt = [0xffffff, 0, .45, 2], SHELL: Mt = [0xb0a894, 0, .75, 10], DTRIM: Mt = [0xb88a3c, .6, .5, 1];
function dhead(F: Forge) {
  F.ball([0, 1.99, .02], [.092, .116, .108], DBONE, H, { seg: 26, f: d => 1 + .06 * bell(d.y, .06, .12) * sm(.4, .85, d.z) - .24 * bell(Math.abs(d.x), .42, .17) * bell(d.y, -.08, .15) * sm(.5, .85, d.z) - .16 * sm(-.3, -.85, d.y) });
  F.tube([V(.07, 1.95, .02), V(.062, 1.89, .06), V(0, 1.866, .105), V(-.062, 1.89, .06), V(-.07, 1.95, .02)], () => .017, DBONE, H, 22, 12); F.ball([0, 1.912, .085], [.045, .018, .03], DVOID, H, { seg: 12 });
  for (let i = 0; i < 8; i++) { const a = (i - 3.5) * .24; for (const y of [1.924, 1.892]) F.ball([Math.sin(a) * .058, y, .058 + Math.cos(a) * .056], [.006, .0105, .005], DBONE, H, { seg: 6 }); }
  for (const k of [1, -1]) { F.ball([k * .038, 1.98, .108], [.025, .021, .016], DVOID, H, { seg: 14 }); F.ball([k * .038, 1.978, .122], [.01, .009, .006], DLIT, H, { seg: 8 }); F.ball([k * .008, 1.945, .122], [.006, .011, .005], DVOID, H, { seg: 6 }); }
  // 챙 넓은 투구(한쪽 찌그러짐)와 턱끈
  const up = [V(0, 0, hc), V(0, 1, hc)] as const, dent = (th: number) => 1 - .1 * bell(th, 1.1, .35);
  F.turn(...up, [[2.03, .112], [2.034, .124], [2.08, .122], [2.12, .105], [2.15, .074], [2.168, .03], [2.17, .001]], DST, H, { k: 1.1, seg: 40, f: dent }); F.turn(...up, [[2.042, .118], [2.034, .15], [2.018, .178], [2.012, .18], [2.022, .15], [2.03, .112]], DST, H, { k: 1.12, seg: 44, f: th => dent(th) * (1 + .03 * Math.sin(th * 3)) });
  F.tube([V(0, 2.05, .165), V(0, 2.12, .13), V(0, 2.175, .02), V(0, 2.12, -.09), V(0, 2.05, -.12)], () => .011, DTRIM, H, 18, 7);
  // 물풀 머리칼: 투구 밑에서 늘어짐
  for (let i = 0; i < 15; i++) { const a = .75 + i / 14 * (Math.PI * 2 - 1.5), L = .24 + .14 * Math.abs(Math.sin(i * 2.7)), w = .012 + .009 * Math.abs(Math.sin(i * 1.7)), b = V(Math.sin(a) * .11, 2.03, hc + Math.cos(a) * .115), n = V(Math.sin(a), 0, Math.cos(a)), x = V(n.z, 0, -n.x); F.grid((u, v) => b.clone().addScaledVector(n, .03 * Math.sin(v * 2.4) + .01 * Math.sin(v * 8 + i)).addScaledVector(x, (u - .5) * 2 * w * (1 - v ** 4) + .012 * Math.sin(v * 6 + i)).add(V(0, -L * v, 0)), 3, 14, false, WEED, p => { const t = sm(1.8, 1.92, p.y); return [['head', t], ['chest', 1 - t]]; }, { q: () => [0, 1], sway: (_u, v) => .55 * v, out: n, shade: (_u, v) => .6 + .4 * v }); }
}
function dextra(F: Forge) {
  // 가슴에 걸친 물풀
  const strip = (P: THREE.Vector3[], w: number, n: THREE.Vector3, bw: W, i: number) => { const c = new THREE.CatmullRomCurve3(P); F.grid((u, v) => { const t = c.getTangentAt(v), x = t.clone().cross(n).normalize(); return c.getPointAt(v).addScaledVector(x, (u - .5) * 2 * w * (.7 + .3 * Math.sin(v * 14 + i)) * Math.min(1, (1 - v) * 6 + .1)); }, 4, 22, false, WEED, bw, { q: () => [0, 1], sway: (_u, v) => .35 * sm(.4, 1, v), out: n, shade: (_u, v) => .65 + .35 * Math.sin(v * 9) ** 2 }); };
  const C: W = [['chest', 1]], CH: W = p => { const t = sm(1.2, 1.45, p.y); return [['chest', t], ['hips', 1 - t]]; };
  for (const [x, L] of [[.12, .5], [.07, .34], [-.1, .42], [.17, .3]]) strip([V(x, 1.835, -.02), V(x * 1.02, 1.8, .13), V(x * .95, 1.68, .205), V(x * .8, 1.8 - L * .75, .2), V(x * .85, 1.8 - L, .2)], .017, V(0, .1, 1), CH, x * 90);
  // 따개비 무더기
  const barn = (c: [number, number, number], r: number, w: W, n: THREE.Vector3) => { const o = V(...c), q = new THREE.Vector3(...c).add(n); F.turn(o, q, [[-.01, r], [r * .5, r * .82], [r, r * .55], [r * 1.02, r * .4], [r * .6, r * .3]], SHELL, w, { seg: 14, f: th => 1 + .09 * Math.sin(th * 7) }); };
  const B: [number, number, number, number][] = [[.1, 1.6, .17, .02], [.135, 1.575, .15, .015], [.075, 1.572, .178, .013], [-.12, 1.72, .155, .018], [-.15, 1.695, .13, .013]]; for (const [x, y, z, r] of B) barn([x, y, z], r, C, V(x * 2, .1, 1).normalize());
  for (const [y, z, r] of [[1.84, .05, .022], [1.85, .0, .016], [1.825, .085, .014]]) barn([-.31, y, z], r, [['uarmR', .62], ['chest', .38]], V(-.4, 1, .2).normalize()); for (const [y, r] of [[.58, .02], [.53, .015], [.5, .012]]) barn([KJ.shinL.x + .035, y, .13], r, [['shinL', 1]], V(.4, 0, 1).normalize());
  // 오른손: 부러진 녹슨 장검
  const fd = KJ.handR.clone().sub(KJ.farmR).normalize(), o = KJ.handR.clone().addScaledVector(fd, PALM), W0: W = [['handR', 1]], d = GRIP.R, z = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), x = d.clone().cross(z), at = (a: number, b: number, c: number) => o.clone().addScaledVector(x, a).addScaledVector(d, b).addScaledVector(z, c);
  for (const f of [1, -1]) F.grid((u, v) => { const a = u * 2 - 1, L = .7 + .09 * Math.sin(u * 7) + .06 * a; return at(a * (.038 - .006 * v) * (1 - .12 * Math.max(0, Math.sin(v * 31 + a * 2))), .1 + v * L, f * .011 * (1 - Math.abs(a))); }, 10, 40, false, DST, W0, { out: z.clone().multiplyScalar(f) });
  F.tube([at(-.13, .1, 0), at(0, .085, 0), at(.13, .1, 0)], () => .013, DTRIM, W0, 12, 9); F.tube([at(0, .08, 0), at(0, -.03, 0), at(0, -.14, 0)], () => .0155, [0x2c2620, 0, .8, 3], W0, 5, 9); const pm = at(0, -.155, 0); F.ball([pm.x, pm.y, pm.z], [.025, .025, .025], DTRIM, W0, { seg: 12 });
  F.L.push(shieldGeo(.4).translate(KJ.farmL.x, KJ.farmL.y, KJ.farmL.z));
}
let GD: THREE.BufferGeometry | null = null;
export const drownGeo = () => GD ??= plateBody({ d: .4, head: dhead, extra: dextra }), drownBase = () => rigOf(drownGeo(), 'drown');
export const DROWN = { plate: 0x747a68, trim: 0x7c5c38, cloth: 0x3c5c34, glow: 0x58c8b4 };
