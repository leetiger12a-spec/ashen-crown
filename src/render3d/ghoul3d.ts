// 구울(3D v96): 굶어 마른 시체. 갈비·쇄골·어깨뼈·골반이 살갗 밑으로 드러난 몸을 한 덩어리로 깎음(sculpt3d). 찢어진 볼, 벌어진 턱, 옆구리 상처, 끊어진 쇠고랑.
import * as THREE from 'three';
import { Forge, sm, type Mt, type W } from './knight3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { arm, finesse, leg, type JJ } from './anat3d.ts';

const HIDE: Mt = [0xffffff, 0, .5, 1], CLAW: Mt = [0x3a3028, .05, .4, 3], TOOTH: Mt = [0xc8b88c, 0, .38, 3], IRON: Mt = [0x4a3a30, .6, .6, 3], GUM: Mt = [0x6c2026, 0, .3, 6], EYEB: Mt = [0x0c0a08, 0, .12, 5], LIGHT: Mt = [0xffffff, 0, .4, 8], HAIR: Mt = [0x241c18, 0, .7, 3];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, H: W = [['head', 1]];
export const spineW: W = p => { const a = sm(1.24, 1.42, p.y), h = 1 - sm(1.06, 1.22, p.y); return ([['chest', a], ['hips', h], ['spine', Math.max(0, 1 - a - h)]] as [string, number][]).filter(e => e[1] > .001); };
const NK: W = p => { const t = sm(1.62, 1.76, p.y); return [['head', t], ['chest', 1 - t]]; };
/** 갈비통 겉의 점: a 0 = 앞, 음수 = 오른쪽. y 높이, e 띄움 */
const RC = V(0, 1.435, -.012), RR = [.148, .205, .112] as const;
const cage = (a: number, y: number, e = 0) => { const t = Math.sqrt(Math.max(.02, 1 - ((y - RC.y) / RR[1]) ** 2)), x = Math.sin(a), z = Math.cos(a); return V(x * (RR[0] * t + e), y, RC.z + z * (RR[2] * t + e)); };

export function ghoulBody(lite: boolean, J: JJ) {
  const F = new Forge(lite ? .5 : 1), S = new Sculpt(), tw = spineW, N = (n: number) => (lite ? Math.ceil(n * .6) : n);
  // ── 몸통: 갈비통, 꺼진 배, 골반
  S.add(RC, [...RR], .03, tw); S.add([0, 1.215, -.045], [.094, .16, .062], .05, tw); S.add([0, 1.05, -.03], [.142, .1, .094], .055, tw); S.add([0, 1.59, -.005], [.12, .06, .07], .05, tw);
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R';
    for (let i = 0; i < 9; i++) { const y0 = 1.585 - i * .036, dr = .075 + i * .006, f = i < 6 ? .22 + i * .035 : .55 + (i - 6) * .22; S.rod(Array.from({ length: 7 }, (_, j) => { const u = j / 6, a = PI * .97 + (f - PI * .97) * u; return cage(k * a, y0 - dr * Math.sin(u * PI * .62) + .02 * u * (i > 4 ? 1 : 0), .0015); }), u => .0078 + .0012 * Math.sin(u * 9) - .003 * sm(.85, 1, u), .0085, tw, 13); }   // 갈비 아홉 쌍
    S.rod([V(k * .01, 1.395, .094), V(k * .05, 1.345, .083), V(k * .09, 1.292, .052), V(k * .105, 1.275, .01)], u => .0085 - .003 * sm(.7, 1, u), .02, tw, 9);   // 갈비 밑 활
    S.add([k * .066, 1.525, .082], [.062, .042, .018], .022, tw, [-.35, k * .45, k * -.3]);   // 말라붙은 가슴
    S.rod([V(k * .016, 1.602, .1), V(k * .075, 1.618, .098), V(k * .14, 1.622, .06), V(k * .2, 1.632, .025)], u => .0125 - .002 * Math.sin(u * PI), .016, [['chest', 1]], 9);   // 쇄골
    S.add([k * .09, 1.61, .055], [.05, .013, .02], .02); S.add([k * .17, 1.6, .02], [.07, .045, .035], .03, [['chest', 1]]); S.cut([k * .085, 1.66, .066], [.045, .014, .017], .022, [0, k * .35, 0]);   // 쇄골 위 파인 자리
    S.rod([V(0, 1.7, .04), V(k * .07, 1.665, .005), V(k * .15, 1.645, -.01), J['uarm' + s].clone().add(V(-k * .02, .03, -.01))], u => .038 - .013 * u, .035, [['chest', 1]], 7);   // 등세모근
    S.add([k * .098, 1.505, -.108], [.052, .083, .014], .022, tw, [-.12, k * -.35, k * .16]); S.rod([V(k * .045, 1.55, -.118), V(k * .1, 1.578, -.1), V(k * .175, 1.608, -.04)], () => .0095, .022, tw, 7); S.rod([V(k * .05, 1.55, -.126), V(k * .062, 1.48, -.132), V(k * .085, 1.425, -.122)], () => .0075, .012, tw, 6);   // 어깨뼈
    S.mus(V(k * .175, 1.585, -.02), V(k * .1, 1.31, -.055), .034, .035, tw, .75); S.mus(V(k * .06, 1.55, .075), V(k * .235, 1.57, .035), .034, .035, [['chest', .75], ['uarm' + s, .25]], .7);   // 넓은등근
    S.rod([V(k * .035, 1.42, -.115), V(k * .036, 1.25, -.098), V(k * .032, 1.1, -.1)], u => .017 + .005 * u, .02, tw, 7);   // 척추세움근
    S.rod([V(k * .045, 1.105, -.1), V(k * .105, 1.128, -.075), V(k * .134, 1.112, -.02), V(k * .118, 1.07, .04)], () => .013, .03, [['hips', 1]], 9);   // 골반뼈
    S.add([k * .055, 1.02, -.09], [.058, .062, .045], .03, [['hips', 1]]); S.mus(V(k * .03, 1.33, .05), V(k * .028, 1.1, .035), .019, .02, tw, .7);
    S.rod([V(k * .02, 1.61, .1), V(k * .04, 1.68, .115), V(k * .062, 1.765, .13)], u => .0095 + .003 * u, .014, NK, 6);   // 목빗근
  }
  S.rod([V(0, 1.6, .098), V(0, 1.52, .108), V(0, 1.42, .105)], u => .0135 - .003 * u, .014, tw, 6); S.cut([0, 1.612, .118], [.014, .012, .018], .012);
  for (let i = 0; i < 14; i++) { const y = 1.09 + i * .042, z = y < 1.3 ? -.103 - .012 * sm(1.3, 1.1, y) * 0 : -.126 + .035 * sm(1.52, 1.66, y); S.add([0, y, z - .002], [.0095, .0125, .0145], .014, tw, [.35, 0, 0]); }   // 등뼈 마디
  S.cut([0, 1.2, .034], [.05, .075, .02], .035); S.cut([0, 1.16, .018], [.005, .006, .012], .008);
  S.rod([V(0, 1.58, .015), V(0, 1.68, .065), V(0, 1.78, .135)], u => .043 - .006 * u, .03, NK, 6); S.rod([V(0, 1.625, .098), V(0, 1.68, .108), V(0, 1.715, .125)], u => .011 + .002 * Math.sin(u * 22), .012, NK, 6);
  // 가슴과 옆구리를 비껴 할퀸 상처 세 줄(속이 드러남)
  const cl = [0, 1, 2].map(i => Array.from({ length: 9 }, (_, j) => { const u = j / 8, a = -.42 + u * 1.5 + i * .06, y = 1.5 - i * .043 - u * .115 + .012 * Math.sin(u * 5 + i); return cage(a, y, .004); })); cl.forEach((P, i) => S.groove(P, u => (.0135 - .002 * i) * Math.sin(PI * (.04 + .92 * u)) ** .8, .006, 14));
  // ── 머리: 해골에 달라붙은 살갗
  const mz = .19; S.add([0, 1.878, mz - .03], [.083, .082, .106], .03, H); S.add([0, 1.812, mz + .025], [.06, .075, .066], .035, H);
  S.rod([V(-.07, 1.862, mz + .045), V(-.034, 1.862, mz + .082), V(0, 1.852, mz + .088), V(.034, 1.862, mz + .082), V(.07, 1.862, mz + .045)], u => .0095 + .002 * Math.cos(u * PI * 4), .022, H, 12);   // 눈썹뼈
  S.add([0, 1.775, mz + .07], [.038, .024, .03], .02, H);   // 위턱
  for (const k of [1, -1]) {
    S.cut([k * .034, 1.826, mz + .088], [.0245, .0175, .042], .012, [0, k * .2, k * -.16]); S.rod([V(k * .012, 1.829, mz + .066), V(k * .034, 1.841, mz + .066), V(k * .056, 1.834, mz + .05)], () => .0058, .009, H, 6); S.rod([V(k * .014, 1.82, mz + .064), V(k * .034, 1.812, mz + .064), V(k * .055, 1.82, mz + .05)], () => .005, .009, H, 6); S.rod([V(k * .082, 1.815, mz - .01), V(k * .072, 1.803, mz + .035), V(k * .044, 1.79, mz + .068)], u => .0105 + .002 * Math.sin(u * PI), .014, H, 8);   // 눈구멍, 광대
    S.cut([k * .074, 1.765, mz + .028], [.018, .03, .036], .02, [0, k * -.25, 0]); S.cut([k * .084, 1.873, mz + .025], [.01, .028, .03], .02);   // 꺼진 볼, 관자놀이
    S.cut([k * .0085, 1.792, mz + .098], [.0062, .0125, .022], .005, [0, 0, k * .3]);   // 콧구멍
    S.rod([V(k * .078, 1.79, mz - .01), V(k * .073, 1.728, mz + .0), V(k * .057, 1.694, mz + .04), V(k * .027, 1.68, mz + .08), V(0, 1.678, mz + .087)], u => .0165 - .002 * u, .018, H, 12);   // 벌어진 아래턱
    for (const [y0, z0, y1, z1] of [[1.778, .05, 1.71, .034], [1.785, .032, 1.72, .016]]) S.rod([V(k * .062, y0, mz + z0), V(k * .069, (y0 + y1) / 2, mz + (z0 + z1) / 2), V(k * .06, y1, mz + z1)], u => .0065 + .004 * (2 * u - 1) ** 2, .014, H, 6);   // 찢어진 볼의 힘줄
    S.add([k * .096, 1.835, mz - .03], [.01, .036, .024], .014, H, [-.5, k * .5, k * -.32]); S.add([k * .112, 1.868, mz - .05], [.007, .03, .013], .012, H, [-.65, k * .5, k * -.4]); S.cut([k * .106, 1.838, mz - .022], [.009, .022, .012], .007, [-.5, k * .5, k * -.32]);   // 귀
  }
  S.add([0, 1.73, mz + .005], [.058, .05, .05], .02, H); S.cut([0, 1.73, mz + .062], [.047, .03, .066], .01); S.add([0, 1.676, mz + .083], [.021, .017, .015], .016, H);
  const wound = (p: THREE.Vector3) => { let d = 9; for (const P of cl) for (const q of P) d = Math.min(d, p.distanceTo(q)); const t = cage(Math.atan2(p.x, (p.z - RC.z) * 1.3), p.y); return Math.max(sm(.024, .012, d) * sm(.0, -.007, Math.hypot(p.x, p.z - RC.z) - Math.hypot(t.x, t.z - RC.z)), sm(1.12, .98, Math.hypot(p.x / .052, (p.y - 1.73) / .036, (p.z - mz - .038) / .066))); };
  arm(S, F, J, 'L', { g: .95, m: .64, f: 0, claw: .062, len: 1.12 }, CLAW); arm(S, F, J, 'R', { g: .95, m: .64, f: 0, claw: .062, len: 1.12 }, CLAW); leg(S, F, J, 'L', { g: .98, m: .68, f: 0, claw: .05 }, CLAW); leg(S, F, J, 'R', { g: .98, m: .68, f: 0, claw: .05 }, CLAW);
  const pt = (p: THREE.Vector3) => ({ q: [.55 * sm(.03, .1, p.z) * sm(1.05, 1.2, p.y) * sm(1.62, 1.5, p.y) * sm(.16, .08, Math.abs(p.x)), wound(p)] as [number, number], shade: 1 - .3 * sm(.75, .1, p.y) }), fine = finesse(J, new THREE.Box3(V(-.15, 1.62, .06), V(.15, 1.99, .33))), rib = new THREE.Box3(V(-.215, 1.19, -.17), V(.215, 1.67, .17));   // 가슴: 쇄골·갈비가 얇아 따로 촘촘히
  F.L.push(S.mesh(lite ? .027 : .0152, new THREE.Box3(V(-.53, -.01, -.24), V(.53, 2.0, .36)), HIDE, pt, lite ? fine : [...fine, rib])); if (!lite) F.L.push(S.mesh(.0088, rib, HIDE, pt, fine.slice(0, 1))); fine.forEach((b, i) => F.L.push(S.mesh(lite ? (i ? .0165 : .0145) : i ? .0092 : .0072, b, HIDE, pt)));
  // ── 이, 잇몸, 혀, 눈
  const arc = (a: number, r: number, y: number, z: number) => V(Math.sin(a) * r, y + .012 * a * a, z + Math.cos(a) * r * 1.05);
  for (const up of [1, -1]) { const r = up > 0 ? .0405 : .044, y = up > 0 ? 1.759 : 1.695, z = mz + (up > 0 ? .048 : .038), n = N(12); F.tube(Array.from({ length: 9 }, (_, i) => arc((i / 8 - .5) * 2.7, r - .001, y + up * .003, z)), () => .0062, GUM, H, 22, 8);
    for (let i = 0; i < n; i++) { const a = ((i + .5) / n - .5) * 2.55, j = (i * 7 + (up > 0 ? 3 : 0)) % 11, c = Math.abs(Math.abs(a) - .62) < .13, l = (c ? .031 : .0175 + .0007 * j) * (up > 0 ? 1 : .92); if (j === 4) continue; const p = arc(a, r, y, z), o = V(Math.sin(a), 0, Math.cos(a)); F.tube([p.clone().add(V(0, up * .003, 0)), p.clone().addScaledVector(o, .002).add(V((j - 5) * .0004, -up * l * .55, 0)), p.clone().addScaledVector(o, -.002).add(V((j - 5) * .0007, -up * l, 0))], u => (c ? .0066 : .0056) * (1 - .9 * u ** 1.6), TOOTH, H, 6, 8); } }
  F.tube([V(0, 1.705, mz + .01), V(.002, 1.712, mz + .045), V(.006, 1.707, mz + .08), V(.012, 1.695, mz + .108)], u => .021 - .014 * u, GUM, H, 16, 12, false, .5);
  for (const k of [1, -1]) { F.ball([k * .034, 1.8265, mz + .05], [.0155, .0155, .0155], EYEB, H, { seg: 22 }); F.ball([k * .034, 1.8265, mz + .0615], [.0068, .0068, .0048], LIGHT, H, { seg: 14 }); }
  for (let i = 0; i < N(64); i++) { const a = 1.25 + (i * .618 % 1) * (PI * 2 - 2.5), q = .35 + .5 * ((i * .37) % 1), b = V(Math.sin(a) * .083 * Math.sin(q * 1.6), 1.878 + .08 * Math.cos(q * 1.6), mz - .03 + Math.cos(a) * .106 * Math.sin(q * 1.6)), l = .1 + .16 * ((i * .73) % 1), o = V(Math.sin(a), 0, Math.cos(a)); F.tube([b, b.clone().addScaledVector(o, .01).add(V(0, -.012, 0)), b.clone().addScaledVector(o, .02).add(V(0, -l * .5, -.004)), b.clone().addScaledVector(o, .016).add(V(.012 * Math.sin(i * 3), -l, -.01))], u => .0036 * (1 - .8 * u), HAIR, H, 9, 5, false, .5); }
  // ── 손목 쇠고랑과 끊어진 사슬
  for (const s of ['L', 'R'] as const) { const a = J['hand' + s], d = a.clone().sub(J['farm' + s]).normalize(), o = a.clone().addScaledVector(d, -.045), w: W = [['farm' + s, 1]]; F.turn(o, a, [[-.021, .027], [-.0225, .036], [-.017, .039], [.017, .039], [.0225, .036], [.021, .027]], IRON, w, { seg: 32 }); for (const y of [-.014, .014]) F.turn(o.clone().addScaledVector(d, y), a, [[-.003, .0385], [0, .0412], [.003, .0385]], IRON, w, { seg: 32 });
    { const h = o.clone().add(V(0, 0, -.046)); F.tube(Array.from({ length: 10 }, (_, j) => { const t = j / 10 * PI * 2; return h.clone().add(V(0, Math.cos(t) * .013, Math.sin(t) * .013)); }), () => .0036, IRON, w, 16, 7, true); }
    for (let i = 0; i < (s === 'L' ? 5 : 3); i++) { const c = o.clone().add(V(.003 * Math.sin(i * 2), -.028 - i * .0305, -.057 - .003 * i)); F.tube(Array.from({ length: 10 }, (_, j) => { const t = j / 10 * PI * 2, x = Math.sin(t) * .0105, y = Math.cos(t) * .0195; return c.clone().add(i % 2 ? V(0, y, x) : V(x, y, 0)); }), () => .0036, IRON, w, 18, 7, true); } }
  skirt(F, { y: 1.075, r: [.146, .098], z: -.03, L: .46, n: lite ? 44 : 92, seed: 1 }, IRON);
  return F;
}
/** 해진 허리천: 몸에 둘러 주름이 잡히고 앞뒤가 길고 옆이 트임. 밑단은 셰이더에서 찢어짐(aQ.y = 밑단까지 거리) */
export function skirt(F: Forge, o: { y: number; r: [number, number]; z: number; L: number; n: number; seed: number }, buckle: Mt) {
  const RAG: Mt = [0xffffff, 0, .9, 2], ROPE: Mt = [0x3c2c1c, 0, .85, 3], HP: W = [['hips', 1]], el = (a: number, e: number, y: number) => V(Math.sin(a) * (o.r[0] + e), y, o.z + Math.cos(a) * (o.r[1] + e)), q = o.seed;
  for (const f of [0, PI]) for (const lay of [0, 1]) F.grid((u, v) => {
    const a = (u - .5) * (lay ? 1.9 : 2.75), wd = 1 - .22 * v * (1 - lay), l = o.L * (lay ? .62 : 1) * (1 - .3 * (Math.abs(a) / 1.4) ** 3), fo = Math.sin(a * 7.5 + q + lay * 2 + f) * .6 + Math.sin(a * 13 + v * 2 + q * 3) * .4;
    return el(a * wd + f, .006 + lay * .009 + sm(0, .5, v) * .02 + .016 * fo * sm(.02, .5, v) + .035 * v * (1 - Math.abs(a) / 1.6), o.y + .012 - l * v); }, o.n >> 1, o.n >> 2, false, RAG, p => { const t = .45 * sm(o.y - .02, o.y - .3, p.y), l = sm(-.07, .07, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, { q: (u, v) => [u * 2.4 + lay * 1.7 + f, (1 - v) * o.L * (lay ? .62 : 1)], sway: (_u, v) => .28 * v * v, out: V(0, 0, f ? -1 : 1), shade: (u, v) => { const a = (u - .5) * (lay ? 1.9 : 2.75), fo = Math.sin(a * 7.5 + q + lay * 2 + f) * .6 + Math.sin(a * 13 + v * 2 + q * 3) * .4; return (.72 + .28 * fo * sm(0, .3, v)) * (.55 + .45 * sm(0, .12, v)); } });
  for (const [dy, ph] of [[.012, 0], [-.004, 2]]) F.tube(Array.from({ length: 28 }, (_, i) => { const a = i / 28 * PI * 2; return el(a, .012 + .002 * Math.sin(a * 3 + ph), o.y + dy + .006 * Math.sin(a * 2 + ph)); }), u => .0082 + .0012 * Math.sin(u * 240), ROPE, HP, o.n, 8, true);   // 두 겹 새끼줄
  const kn = el(.25, .02, o.y); F.ball([kn.x, kn.y, kn.z], [.018, .016, .014], ROPE, HP, { seg: 14 }); for (const d of [-1, 1]) F.tube([kn, kn.clone().add(V(d * .012, -.05, .012)), kn.clone().add(V(d * .02, -.13, .012))], u => .0068 - .001 * u, ROPE, HP, 10, 7); F.ball([-kn.x * 1.6, o.y - .012, kn.z + .004], [.016, .02, .008], buckle, HP, { seg: 14 });
}
