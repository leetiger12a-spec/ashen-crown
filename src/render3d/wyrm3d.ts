// 와이번과 용(3D v77, 코드로 만든 몬스터 12호): 카르각(땅에 선 잿불 와이번), 이그나르(불타는 뿔관), 녹스(공허 수정), 에일(바람 깃). 뒤 셋은 날개를 치며 떠 있음.
// 뼈는 사람 16개 이름을 그대로 앞에 두고(head = 목 밑동) 목·머리·턱·꼬리·날개 손가락 12개를 뒤에 더함. 날개는 접힌 방향을 정하면 뼈 회전을 계산(wing).
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, BI, rigOf, sm, bell, type KBONES, type Mt, type W } from './knight3d.ts';
import { flesh } from './flesh3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { clip, type Pose } from './beast3d.ts';
import type { MobAct } from './mob3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
/** 종류: 10 비늘(aQ = 배판 0~1, 몸 길이 m, aM.w = 비늘 크기 0~1), 2 날개막(aQ.x = 손가락뼈 사이), 3 뿔·발톱, 5 어둠, 6 이빨·혀, 8 빛, 9 수정·깃 */
const SC: Mt = [0xffffff, .05, .55, 10], MOUTH: Mt = [0x5c1e1c, 0, .42, 6], WEB: Mt = [0xffffff, 0, .7, 2], DARK: Mt = [0x0a0405, 0, .5, 5], TOOTH: Mt = [0xe8dcc0, 0, .3, 6], TONG: Mt = [0x8c3434, 0, .35, 6], LIT: Mt = [0xffffff, 0, .4, 8];
type Bn = typeof KBONES; const LR = ['L', 'R'] as const;
export const YBONES: Bn = [
  ['hips', 'rig', 0, .95, -.22], ['spine', 'hips', 0, 1.02, 0], ['chest', 'spine', 0, 1.1, .2], ['head', 'chest', 0, 1.24, .43],
  ...LR.flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .14, 1.24, .2], ['farm' + s, 'uarm' + s, k * .55, 1.5, -.02], ['hand' + s, 'farm' + s, k * 1, 1.72, .22],
    ['thigh' + s, 'hips', k * .15, .9, -.2], ['shin' + s, 'thigh' + s, k * .24, .56, .03], ['foot' + s, 'shin' + s, k * .235, .27, -.24]] as Bn; }),
  ['neck2', 'head', 0, 1.47, .59], ['skull', 'neck2', 0, 1.74, .74], ['jaw', 'skull', 0, 1.69, .83], ['tail1', 'hips', 0, .87, -.55], ['tail2', 'tail1', 0, .62, -1], ['tail3', 'tail2', 0, .42, -1.55],
  ...LR.flatMap(s => { const k = s === 'L' ? 1 : -1; return ['1', '2', '3'].map(n => ['f' + n + s, 'hand' + s, k * 1, 1.72, .22]) as Bn; }),
];
YBONES.forEach((b, i) => { if (!BI.has(b[0])) BI.set(b[0], i); });
const YJ = Object.fromEntries(YBONES.map(b => [b[0], V(b[2], b[3], b[4])]));
/** 등뼈 곡선: 꼬리 끝 → 머리 밑. [자리, 옆 반지름, 위아래 반지름] */
const AX: [number, number, number, number][] = [[.38, -2.35, .006, .006], [.35, -2.1, .02, .022], [.38, -1.75, .034, .037], [.45, -1.4, .05, .055], [.62, -1, .08, .088], [.8, -.7, .115, .125], [.91, -.44, .155, .165], [.95, -.2, .175, .185], [1.0, .02, .18, .2], [1.07, .22, .19, .22], [1.23, .41, .15, .165], [1.45, .575, .108, .118], [1.63, .665, .092, .1], [1.735, .76, .088, .092]];
const axis = new THREE.CatmullRomCurve3(AX.map(a => V(0, a[0], a[1])), false, 'centripetal'), LEN = axis.getLength(), X = V(1, 0, 0);
/** 곡선에서 가장 가까운 자리(0~1) */
const APT = Array.from({ length: 401 }, (_, i) => axis.getPointAt(i / 400)), sOf = (p: THREE.Vector3) => { let b = 0, d = 99; for (let i = 0; i <= 400; i++) { const q = APT[i].distanceToSquared(p); if (q < d) { d = q; b = i; } } let r = b / 400; d = 99; for (const i of [b - 1, b]) if (i >= 0 && i < 400) { const e = APT[i + 1].clone().sub(APT[i]), t = Math.min(1, Math.max(0, p.clone().sub(APT[i]).dot(e) / e.lengthSq())), q = APT[i].clone().addScaledVector(e, t).distanceToSquared(p); if (q < d) { d = q; r = (i + t) / 400; } } return r; };
const AS = AX.map(a => sOf(V(0, a[0], a[1]))), rad = (s: number) => { let i = 0; while (i < AS.length - 2 && AS[i + 1] < s) i++; const t = sm(AS[i], AS[i + 1], s); return [2, 3].map(j => AX[i][j] + (AX[i + 1][j] - AX[i][j]) * t); };
const CH: [string, number][] = [['tail3', 0], ['tail2', sOf(YJ.tail3)], ['tail1', sOf(YJ.tail2)], ['hips', sOf(YJ.tail1)], ['spine', sOf(YJ.spine)], ['chest', sOf(YJ.chest)], ['head', sOf(YJ.head)], ['neck2', sOf(YJ.neck2)], ['skull', .999]];
const axW = (s: number): [string, number][] => { let i = 0; while (i < CH.length - 1 && CH[i + 1][1] < s) i++; const lo = CH[i][1], hi = CH[i + 1]?.[1] ?? 1.05, m = (hi - lo) / 2, a = i ? .5 * (1 - sm(0, m, s - lo)) : 0, b = i < CH.length - 1 ? .5 * (1 - sm(0, m, hi - s)) : 0, r: [string, number][] = [[CH[i][0], 1 - a - b]]; if (a) r.push([CH[i - 1][0], a]); if (b) r.push([CH[i + 1][0], b]); return r; };
const on = (s: number, a: number, e = 0) => { const c = axis.getPointAt(s), t = axis.getTangentAt(s), y = t.clone().cross(X), [rx, ry] = rad(s); return { p: c.clone().addScaledVector(X, Math.sin(a) * (rx + e)).addScaledVector(y, Math.cos(a) * (ry + e)), n: X.clone().multiplyScalar(Math.sin(a)).addScaledVector(y, Math.cos(a)), t }; };
/** 날개 꼴(왼쪽): 손목에서 나가는 손가락 끝 셋과 옆구리 */
const WR = YJ.handL, TIP = [V(2.0, 1.92, -.08), V(1.82, 1.22, -.52), V(1.2, .88, -.62)], FL = V(.085, 1.03, -.36), REST = { ua: YJ.farmL.clone().sub(YJ.uarmL).normalize(), fa: YJ.handL.clone().sub(YJ.farmL).normalize(), f: TIP.map(t => t.clone().sub(WR).normalize()) };

/** 0 카르각, 1 이그나르, 2 녹스, 3 에일: 뼈·근육을 깎아 구워 둠(flesh3d) */
export function carveWyrm(orn: number, lite: boolean) {
  const HORN: Mt = [[0x4a4038, 0x32261e, 0x6a5a90, 0xd8d2c0][orn], .05, .45, 3], FIN: Mt = [0xffffff, 0, orn === 3 ? .85 : .3, 9], F = new Forge(lite ? .5 : .85), S = new Sculpt(), cut = orn === 3 ? .5 : 1, M = (p: THREE.Vector3, k: number) => V(p.x * k, p.y, p.z);
  const last = (f: (p: THREE.Vector3, u: number, v: number) => [number, number], nu = 1) => { const g = F.L[F.L.length - 1], P = g.attributes.position, q = g.attributes.aQ, n = P.count / nu; for (let i = 0; i < P.count; i++) q.setXY(i, ...f(V(P.getX(i), P.getY(i), P.getZ(i)), (i % nu) / nu, Math.floor(i / nu) / (n - 1))); };
  /** 가는 비늘 관(손가락뼈) */
  const limb = (P: THREE.Vector3[], r: (u: number) => number, w: W, n: number, rs: number) => { F.tube(P, r, SC, w, n, rs); last(() => [0, 0]); };
  // ── 몸통: 목·가슴·배·골반·꼬리
  const bw: W = p => axW(sOf(p)), K: W = [['skull', 1]], jw: W = [['jaw', 1]], add = (k: number, x: number, y: number, z: number) => V(k * x, y, z);
  S.rod(AX.map(a => V(0, a[0], a[1])), u => { const [x, y] = rad(u); return Math.min(x, y) * .9; }, .05, bw, 60);
  S.add([0, 1.07, .19], [.18, .2, .24], .08, bw); S.add([0, .955, .2], [.07, .085, .24], .11, bw); S.add([0, .97, -.03], [.142, .15, .2], .08, bw); S.add([0, .945, -.25], [.15, .148, .2], .08, bw);
  for (let i = 0; i < 26; i++) { const s = .96 - i * .032; if (s < .12) break; const [rx, ry] = rad(s), { p, t } = on(s, 0, -.02); S.add(p, [rx * .24, ry * .15 + .006, .05 * (.5 + rx * 3)], .03, bw, [Math.atan2(-t.y, t.z), 0, 0]); }   // 등뼈 마디
  S.rod([.6, .7, .8, .9, .97].map(s => on(s, PI, -.028).p), u => .046 - .014 * u, .04, bw, 14);   // 목구멍
  for (const k of [1, -1]) {
    S.rod([.6, .68, .78, .88, .97].map((s, i) => on(s, k * (1.75 - .16 * i), -.02).p), u => .036 - .008 * u, .028, bw, 16); S.rod([.58, .68, .8, .93].map((s, i) => on(s, k * (.75 + .08 * i), -.022).p), u => .036 - .01 * u, .028, bw, 14);   // 목 옆 근육 두 줄
    S.rod([.07, .18, .3, .42].map(s => on(s, k * 1.35, -rad(s)[0] * .42).p), u => .012 + .055 * u, .03, bw, 16); S.rod([.1, .2, .3, .42].map(s => on(s, k * .62, -rad(s)[0] * .4).p), u => .01 + .042 * u, .03, bw, 14);   // 꼬리 근육
    for (let i = 0; i < 6; i++) { const z = .2 - i * .062, r = (a: number) => { const d = V(k * Math.sin(a), Math.cos(a), 0), q = z - .05 * (a - .8); return S.hit(V(d.x * .5, 1.02 + d.y * .5, q), d.negate(), -.004); }; S.rod([r(.95), r(1.35), r(1.8), r(2.2)], u => .0125 * Math.sin(PI * (.15 + .7 * u)), .016, bw, 9); }   // 갈비
  }
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', sh = YJ['shin' + s], ft = YJ['foot' + s], fw: W = [['foot' + s, 1]], sh0 = YJ['uarm' + s], el = YJ['farm' + s], wr = M(WR, k), A = (x: number, y: number, z: number) => add(k, x, y, z);
    // 날개 팔: 큰가슴근, 넓은등근, 어깨, 이두·삼두, 팔꿈치, 아래팔
    const uw: W = p => { const c = sm(.3, .1, Math.abs(p.x)); return [['uarm' + s, 1 - c], ['chest', c]]; }, aw: W = [['farm' + s, 1]], at = (t: number, y = 0, z = 0) => sh0.clone().lerp(el, t).add(V(0, y, z));
    S.mus(A(.035, .9, .32), at(.22, -.02, .02), .078, .05, uw, .62); S.mus(A(.05, 1.0, .1), at(.16, -.03, -.03), .07, .05, uw, .6); S.mus(A(.05, 1.17, -.14), at(.14, .01, -.03), .062, .05, uw, .6); S.mus(A(.06, 1.27, .32), at(.12, .02, .02), .055, .045, uw, .7);
    S.add(at(.06), [.078, .078, .085], .05, uw); S.rod([at(-.05), at(.4), at(1)], u => .056 - .018 * u, .03, uw, 8); S.mus(at(.06, .018, .035), at(.78, .012, .022), .05, .022, uw); S.mus(at(.08, -.005, -.04), at(.86, .0, -.02), .046, .022, uw);
    S.add(at(1), [.043, .043, .045], .02, [['farm' + s, .5], ['uarm' + s, .5]]); S.add(at(1.05, .005, -.035), [.017, .017, .03], .015, aw);
    const fa = (t: number, y = 0, z = 0) => el.clone().lerp(wr, t).add(V(0, y, z)); S.rod([fa(0), fa(1)], () => .024, .02, aw, 5); S.mus(fa(.02, .012, .012), fa(.66, .008, .008), .034, .018, aw); S.mus(fa(.04, -.012, -.012), fa(.75, -.006, -.004), .028, .016, aw); S.add(wr, [.034, .036, .034], .014, [['hand' + s, 1]]);
    // 뒷다리: 넓적다리 앞뒤 근육, 무릎, 장딴지, 힘줄, 발목, 발등
    const tw: W = [['thigh' + s, .8], ['hips', .2]], lw: W = p => { const g = Math.min(1, (p.y < .2 ? 1 : 0) + sm(-.17, -.23, p.z) * sm(.34, .27, p.y)), a = sm(.47, .62, p.y) * (1 - g); return [['foot' + s, g], ['thigh' + s, a], ['shin' + s, Math.max(0, 1 - g - a)]]; }, sf = (t: number, y = 0, z = 0) => sh.clone().lerp(ft, t).add(V(0, y, z));
    S.mus(A(.12, 1.04, -.22), A(.232, .54, -.0), .122, .055, tw, .78); S.mus(A(.15, .98, -.06), A(.238, .55, .045), .07, .035, tw, .85); S.mus(A(.11, .97, -.42), A(.225, .5, -.06), .074, .04, tw, .8); S.mus(A(.19, .92, -.2), A(.255, .6, .0), .05, .03, tw, .7);
    S.add(sh.clone().add(V(0, .012, .022)), [.046, .056, .044], .02, lw); S.rod([sf(0), sf(.5, -.008, .01), sf(1)], u => .046 - .016 * u, .025, lw, 7); S.mus(sf(-.05, .01, -.05), sf(.74, .012, -.03), .06, .025, lw, .85); S.mus(sf(.02, -.02, .02), sf(.72, -.012, .014), .036, .018, lw); S.rod([sf(.55, .02, -.045), sf(1, .03, -.045)], () => .0125, .014, lw, 4);
    S.add(ft.clone().add(V(0, .004, -.008)), [.038, .044, .042], .016, fw); S.add(ft.clone().add(V(0, .025, -.045)), [.018, .026, .02], .014, fw); const mt = [ft, V(ft.x, .14, ft.z + .05), V(ft.x + k * .005, .055, ft.z + .1)]; S.rod(mt, u => .034 - .003 * Math.sin(u * PI), .016, fw, 7); for (const o of [-1, 0, 1]) S.rod(mt.map(p => p.clone().add(V(o * .017, .008, .022))), () => .0095, .008, fw, 6);
    const fc = V(ft.x + k * .005, 0, ft.z + .11); S.add([fc.x, .042, fc.z], [.05, .034, .055], .02, fw);
    for (let i = 0; i < 4; i++) { const a = i === 3 ? PI : (i - 1) * .5 + k * .08, L = i === 3 ? .1 : i === 1 ? .19 : .165, d = V(Math.sin(a), 0, Math.cos(a)), T = (l: number, y: number) => fc.clone().addScaledVector(d, l).setY(y); S.rod([T(.02, .045), T(L * .42, .056), T(L * .76, .036), T(L, .031)], u => .0245 - .006 * u + .0042 * (bell(u, .42, .09) + bell(u, .8, .08)), .009, fw, 10); for (const l of [.5, .9]) S.add(T(L * l, .017), [.018, .013, .02], .008, fw); F.tube([T(L - .02, .038), T(L + .035, .052), T(L + .08, .026), T(L + .1, .001)], u => .0185 * (1 - .94 * u), HORN, fw, 14, 10); }
    F.tube([sh.clone().add(V(0, .02, .045)), sh.clone().add(V(k * .01, .06, .12)), sh.clone().add(V(k * .015, .12, .16))], u => .026 * (1 - .93 * u), HORN, [['shin' + s, 1]], 12, 10);
    F.tube([wr, wr.clone().add(V(k * .02, .08, .05)), wr.clone().add(V(0, .15, .12)), wr.clone().add(V(-k * .02, .16, .19))], u => .025 * (1 - .93 * u), HORN, [['hand' + s, 1]], 18, 11);
  }
  // ── 머리: 각진 이마, 눈두덩, 광대, 콧등, 말린 윗입술, 따로 노는 아래턱
  S.add([0, 1.752, .8], [.094, .08, .11], .05, K); S.rod([V(0, 1.765, .86), V(0, 1.752, 1.0), V(0, 1.733, 1.13), V(0, 1.722, 1.215)], u => .066 - .026 * u, .035, K, 9); S.add([0, 1.708, 1.02], [.062, .024, .2], .025, K); S.rod([V(0, 1.835, .84), V(0, 1.812, .96), V(0, 1.785, 1.09), V(0, 1.768, 1.18)], u => .017 - .006 * u, .022, K, 8);
  for (const k of [1, -1]) {
    const A = (x: number, y: number, z: number) => add(k, x, y, z);
    S.add(A(.074, 1.71, .825), [.042, .062, .078], .035, K); S.mus(A(.075, 1.8, .775), A(.082, 1.655, .85), .042, .025, [['skull', .7], ['jaw', .3]], .7);
    S.cut(A(.09, 1.77, .905), [.036, .021, .036], .01, [0, k * .55, k * .2]); S.rod([A(.034, 1.788, 1.015), A(.072, 1.808, .945), A(.104, 1.82, .862), A(.112, 1.832, .775)], u => .0155 + .009 * Math.sin(u * PI * .8), .012, K, 9); S.rod([A(.05, 1.742, .965), A(.086, 1.742, .905), A(.103, 1.757, .85)], () => .0095, .01, K, 7);
    S.rod([A(.02, 1.695, 1.235), A(.05, 1.69, 1.17), A(.061, 1.692, 1.05), A(.068, 1.697, .95), A(.082, 1.7, .87)], u => .0125 + .002 * Math.sin(u * 30), .011, K, 14); S.rod([A(.03, 1.752, 1.17), A(.056, 1.735, 1.06), A(.078, 1.728, .95)], () => .01, .014, K, 8); for (let i = 0; i < 4; i++) S.groove([A(.036, 1.752, 1.13 - i * .04), A(.056, 1.72, 1.11 - i * .04)], () => .0035, .009, 5);
    S.add(A(.024, 1.752, 1.21), [.022, .021, .03], .013, K); S.cut(A(.036, 1.757, 1.222), [.0125, .009, .014], .006, [0, k * .5, 0]);
    S.rod([A(.076, 1.665, .8), A(.066, 1.638, .93), A(.048, 1.619, 1.08), A(.02, 1.611, 1.205)], u => .028 - .0085 * u, .014, jw, 11); S.add(A(.088, 1.668, .8), [.024, .034, .036], .02, jw);
  }
  S.add([0, 1.605, 1.195], [.034, .02, .034], .012, jw); S.add([0, 1.628, .98], [.05, .017, .19], .016, jw);
  const outer = (p: THREE.Vector3, n: THREE.Vector3, e: number) => S.hit(p.clone().addScaledVector(n, .3), n.clone().negate(), e), on2 = (s: number, a: number, e: number) => { const o = on(s, a), c = axis.getPointAt(s); return { p: outer(c, o.n, e), n: o.n, t: o.t }; }, ks = (z: number, a: number, e = 0) => outer(V(0, 1.745, .745 + z), V(Math.sin(a), Math.cos(a), 0), e);
  // ── 살갗: 배판 자리, 비늘 크기
  const paint = (p: THREE.Vector3) => {
    const s = sOf(p), c = axis.getPointAt(s), t = axis.getTangentAt(s), y = t.clone().cross(X), d = p.clone().sub(c), [rx, ry] = rad(s), a = Math.abs(Math.atan2(d.x, d.dot(y))) / PI, far = Math.hypot(d.x / rx, d.dot(y) / ry), head = p.y > 1.55 && p.z > .78, off = far > 1.45;
    return { q: [head ? .8 * sm(1.625, 1.605, p.y) : sm(.66, .76, a) * sm(1.45, 1.25, far) * sm(.03, .1, s), s * LEN] as [number, number], sway: head ? .3 : off ? (p.y < .32 ? .1 : p.y > 1.1 ? .4 : .55) : .25 + 3.4 * rx };
  };
  const all = new THREE.Box3(V(-1.08, -.01, -2.4), V(1.08, 1.98, 1.28)), hb = new THREE.Box3(V(-.17, 1.55, .68), V(.17, 1.9, 1.28)), feet = ['L', 'R'].map(s => { const f = YJ['foot' + s]; return new THREE.Box3(V(f.x - .16, -.01, f.z - .08), V(f.x + .16, .14, f.z + .33)); });
  F.L.push(S.mesh(lite ? .03 : .0165, all, SC, paint, [hb, ...feet])); F.L.push(S.mesh(lite ? .014 : .0068, hb, SC, paint)); for (const b of feet) F.L.push(S.mesh(lite ? .0135 : .0074, b, SC, paint));
  // 등 가시: 목에서 꼬리까지
  for (let i = 0; i < 34; i++) { const s = .985 - i * .0275; if (s < .06) break; const { p, n, t } = on2(s, 0, -.014), L = (orn === 2 ? .2 : orn === 3 ? .19 : .115) * (.45 + .75 * bell(s, .68, .2) + .3 * bell(s, .93, .06)) * (i % 2 ? .75 : 1), w = axW(s), d = n.clone().addScaledVector(t, -.75).normalize(); F.tube([p, p.clone().addScaledVector(d, L * .5).addScaledVector(n, L * .08), p.clone().addScaledVector(d, L)], u => (orn === 3 ? .032 : .024) * (u < .3 ? .85 + u * .5 : (1 - u) * 1.42) + .0004, orn > 1 ? FIN : HORN, w, 9, 7, false, orn === 3 ? .3 : .55); if (orn === 2 && i > 5 && i < 20) for (const k of [1, -1]) { const o = on2(s - .008, k * .5, -.015), e = o.n.clone().addScaledVector(o.t, -.6).normalize(); F.tube([o.p, o.p.clone().addScaledVector(e, L * .4), o.p.clone().addScaledVector(e, L * .7)], u => .018 * (u < .3 ? .85 + u * .5 : (1 - u) * 1.42) + .0004, FIN, w, 7, 6); } }
  // 꼬리 끝
  { const w: W = [['tail3', 1]]; if (orn === 3) for (let i = -3; i <= 3; i++) F.grid((u, v) => { const a = u * 2 - 1, l = v * (.42 - .035 * Math.abs(i)), q = .036 * Math.sin(Math.min(1, v * 1.02 + .02) * PI) ** .6; return V(Math.sin(i * .2) * l + a * q * Math.cos(i * .2), .37 + .03 * Math.sin(v * 3) + .008 * (1 - a * a), -2.2 - Math.cos(i * .2) * l - a * q * Math.sin(-i * .2)); }, 4, 12, false, FIN, w, { out: V(0, 1, 0), q: (u, v) => [u, v] }); else for (const k of [1, -1]) F.grid((u, v) => { const l = .3 * v, q = .1 * Math.sin(v ** .7 * PI) * (1 - .1 * v); return V(k * u * q, .37 + .012 * (1 - u) * (1 - v), -2.12 - l + u * .05 * (1 - v)); }, 5, 12, false, HORN, w, { out: V(0, 1, 0) }); }
  // 입안, 혀, 이빨
  const lip = new THREE.CatmullRomCurve3([V(.02, 1.695, 1.235), V(.05, 1.69, 1.17), V(.061, 1.692, 1.05), V(.068, 1.697, .95), V(.082, 1.7, .87)]), low = new THREE.CatmullRomCurve3([V(.076, 1.665, .8), V(.066, 1.638, .93), V(.048, 1.619, 1.08), V(.02, 1.611, 1.205)]);
  F.grid((u, v) => { const z = .86 + .36 * v; return S.hit(V((u * 2 - 1) * (.058 - .034 * v * v), 1.668 - .014 * v, z), V(0, 1, 0), .0025); }, 10, 18, false, MOUTH, K, { out: V(0, -1, 0) }); F.grid((u, v) => { const z = .84 + .35 * v; return S.hit(V((u * 2 - 1) * (.056 - .036 * v), 1.668 - .014 * v, z), V(0, -1, 0), .0025); }, 10, 18, false, MOUTH, jw, { out: V(0, 1, 0) });
  F.tube([V(0, 1.655, .84), V(0, 1.652, .95), V(0, 1.648, 1.06), V(0, 1.636, 1.15)], u => .03 * (1 - .75 * u ** 2), TONG, jw, 20, 14, false, .36);
  const tooth = (b: THREE.Vector3, h: number, r: number, w: W, back = .006) => F.tube([b, b.clone().add(V(b.x * .06, h * .5, .003)), b.clone().add(V(-b.x * .05, h, -back))], u => r * (1 - .94 * u ** 1.2), TOOTH, w, 7, 9);
  for (const k of [1, -1]) {
    for (let i = 0; i < 12; i++) { const p = lip.getPointAt(.04 + i * .08), big = i === 2 ? 1 : i === 6 ? .6 : 0; tooth(V(k * p.x * .93, p.y - .002, p.z), -(.024 + .034 * big + .005 * (i % 2)), .0075 + .004 * big, K); } for (let i = 0; i < 11; i++) { const p = low.getPointAt(.97 - i * .083), big = i === 1 ? 1 : i === 4 ? .5 : 0; tooth(V(k * p.x * .9, p.y + .013, p.z), .022 + .028 * big + .004 * (i % 2), .007 + .0035 * big, jw); }
    for (let i = 0; i < 3; i++) { const p = low.getPointAt(.25 + i * .28), q = V(k * p.x, p.y - .016, p.z); F.tube([q, q.clone().add(V(k * .012, -.022, -.018)), q.clone().add(V(k * .016, -.034 - .008 * (2 - i), -.05))], u => .0115 * (1 - .93 * u), orn > 1 ? FIN : HORN, jw, 8, 8); }
    // 눈, 눈두덩, 콧구멍, 뺨 가시
    F.ball([k * .078, 1.769, .9], [.0235, .0205, .0235], DARK, K, { seg: 24 }); F.ball([k * .0845, 1.7692, .9055], [.0172, .0158, .0172], LIT, K, { seg: 22 }); F.ball([k * .0975, 1.7694, .9135], [.0042, .0118, .0052], DARK, K, { seg: 14, rot: [0, k * .55, 0] }); F.ball([k * .034, 1.756, 1.221], [.008, .0062, .0085], orn < 2 ? LIT : DARK, K, { seg: 10 });
    for (let i = 0; i < 4; i++) { const p = ks(.05 + i * .03, k * (1.55 + i * .16), -.008), d = V(k * .55, -.12 - i * .1, -.85).normalize(), L = .13 - i * .018; F.tube([p, p.clone().addScaledVector(d, L * .5), p.clone().addScaledVector(d, L).add(V(0, .015, 0))], u => .015 * (1 - .93 * u), orn > 1 ? FIN : HORN, K, 8, 7); }
    // 뿔
    const horn = (a: number, z: number, L: number, r: number, up: number, out: number, m = HORN) => { const p = ks(z, k * a, -.02); F.tube([p, p.clone().add(V(k * L * .22 * out, L * .3 * up, -L * .28)), p.clone().add(V(k * L * .34 * out, L * .42 * up, -L * .68)), p.clone().add(V(k * L * .24 * out, L * .62 * up, -L))], u => r * (1 - .94 * u) * (1 + .07 * Math.sin(u * 70)), m, K, 40, 11); };
    horn(.55, .04, orn === 1 ? .5 : .42, .034, 1, 1); horn(1.05, .03, .26, .023, .3, 1.5); if (orn === 1) { horn(.3, .09, .36, .026, 1.9, .5); horn(.85, .06, .4, .026, 1.2, 1.7); } if (orn === 3) for (let i = 0; i < 4; i++) { const p = ks(.0 + i * .012, k * (.35 + i * .35), -.01), d = V(k * (.25 + i * .22), .75 - i * .2, -.8).normalize(), s = d.clone().cross(V(0, 1, .4)).normalize(), L = .34 - i * .04; F.grid((u, v) => { const a = u * 2 - 1; return p.clone().addScaledVector(d, L * v).addScaledVector(s, a * .03 * Math.sin(Math.min(1, v * 1.02 + .03) * PI) ** .6).add(V(0, .05 * v * v, 0)); }, 4, 10, false, FIN, K, { out: V(k, .5, .5), q: (u, v) => [u, v] }); }
    const s = k > 0 ? 'L' : 'R';
    // 날개: 손가락뼈 셋, 막
    const sh0 = YJ['uarm' + s], el = YJ['farm' + s], wr = M(WR, k), tip = TIP.map(t => M(t, k)), bow = [V(k * .04, .16, .05), V(k * .13, .1, .02), V(k * .1, .06, 0)], fin = tip.map((t, i) => new THREE.QuadraticBezierCurve3(wr, wr.clone().lerp(t, .45).add(bow[i]), t)), fl = M(FL, k);
    const fb = (i: number) => 'f' + (i + 1) + s; fin.forEach((c, i) => { limb([0, .2, .4, .6, .8, 1].map(t => c.getPoint(t)), u => (.024 - i * .002) * (1 - .8 * u) + .004 * (bell(u, .38, .03) + bell(u, .7, .03)), [[fb(i), 1]], 34, 10); if (orn !== 3) { const d = c.getTangent(1); F.tube([c.getPoint(.985), c.getPoint(1).addScaledVector(d, .06)], u => .008 * (1 - .9 * u), HORN, [[fb(i), 1]], 3, 6); } });
    /** 깃: 날개막 곡면(g)을 따라가며 위로 살짝 떠 겹침. 셋째 줄은 막 끝 밖으로 나감 */
    const quill = (g: (t: number, v: number) => THREE.Vector3, w: (t: number, v: number) => [string, number][], n: number) => { for (const [v0, L, h] of [[.24, .3, .026], [.48, .32, .018], [.7, .48, .01]]) for (let j = 0; j < n; j++) { const t0 = (j + .5) / n; let T = 0, Y = 0; F.grid((u, v) => { const a = u * 2 - 1; T = Math.max(0, Math.min(1, t0 + a * .95 / n * Math.min(1, .55 + v) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - .5) / .5) ** 2.2)))); Y = v0 + v * L * (.93 + .07 * (j % 2)); return g(T, Y).add(V(0, h * sm(-.05, .3, v) + .005 * a, 0)); }, 2, 6, false, FIN, () => w(T, Math.min(1, Y)), { out: V(0, 1, 0), q: (u, v) => [u, v] }); } };
    for (const i of [0, 1]) { const g = (t: number, v: number) => { const w = v * (1 - .2 * Math.sin(t * PI)); return fin[i].getPoint(w).lerp(fin[i + 1].getPoint(w), t).add(V(0, .03 * Math.sin(t * PI) * Math.sin(PI * v), -.05 * Math.sin(t * PI) * Math.sin(PI * v))); }; let T = 0; const pw: W = () => [[fb(i), 1 - T], [fb(i + 1), T]]; F.grid((u, v) => { T = u; return g(u, v * cut); }, 12, 18 * cut, false, WEB, pw, { q: (u, v) => [i + u, v * cut], out: V(0, 1, .5) });
      if (orn === 3) quill(g, t => [[fb(i), 1 - t], [fb(i + 1), t]], 9); }
    { const arm = (t: number) => t < .5 ? wr.clone().lerp(el, t * 2) : el.clone().lerp(sh0, t * 2 - 1), low = new THREE.CatmullRomCurve3([tip[2], V(k * .86, 1.13, -.58), V(k * .48, 1.13, -.5), fl]), g = (t: number, v: number) => { const a = arm(t).lerp(low.getPoint(t), v), b = fin[2].getPoint(v), e = sm(.22, 0, t); return a.lerp(b.add(a.clone().sub(arm(0).lerp(low.getPoint(0), v))), e).add(V(0, -.05 * Math.sin(t * PI) * Math.sin(v * PI), 0)); }; let T = 0, Y = 0;
      const wt = (t: number, v: number): [string, number][] => { const e = sm(.2, 0, t), up = 1 - v, a = sm(.4, .6, t), lo = sm(.1, .95, t); return [[fb(2), e + (1 - e) * v * (1 - lo)], ['farm' + s, (1 - e) * up * (1 - a)], ['uarm' + s, (1 - e) * up * a], ['spine', (1 - e) * v * lo]]; };
      F.grid((u, v) => { T = u; Y = v * cut; return g(u, Y); }, 18, 18 * cut, false, WEB, () => wt(T, Y), { q: (u, v) => [2 + u, v * cut], out: V(0, 1, .5) }); if (orn === 3) quill(g, wt, 13); }
  }
  return F.done();
}
/** 0 카르각, 1 이그나르, 2 녹스, 3 에일 */
export const wyrmGeoOf = (n: number, lite = false) => flesh((['wyrm', 'ignar', 'nyx', 'eil'] as const)[n], lite), wyrmBase = (fly = false) => rigOf(wyrmGeoOf(fly ? 1 : 0, true), fly ? 'wyrmf' : 'wyrm', YBONES);

// ── 동작
type D3 = [number, number, number]; interface Wing { ua: D3; fa: D3; f: [D3, D3, D3] }
const OPEN: Wing = { ua: [.42, .3, -.16], fa: [.5, .2, .16], f: [[1, .22, -.25], [.8, -.42, -.55], [.22, -.75, -.65]] }, FOLD: Wing = { ua: [.3, .36, -.42], fa: [.24, .5, .22], f: [[.3, -.32, -.95], [.24, -.52, -.88], [.12, -.72, -.72]] }, GLIDE: Wing = { ua: [.5, .1, -.1], fa: [.5, .04, .16], f: [[1, .02, -.22], [.72, -.1, -.75], [.16, -.12, -1]] }, FLAT: Wing = { ua: [.5, -.12, -.12], fa: [.5, -.14, .1], f: [[1, -.05, -.4], [.6, -.03, -.9], [.1, -.03, -1]] };
const mixW = (a: Wing, b: Wing, t: number): Wing => { const m = (x: D3, y: D3) => x.map((c, i) => c + (y[i] - c) * t) as D3; return { ua: m(a.ua, b.ua), fa: m(a.fa, b.fa), f: a.f.map((x, i) => m(x, b.f[i])) as Wing['f'] }; };
/** 날개 방향 → 뼈 회전. lift: 어깨에서 위로 든 각, lag: 끝으로 갈수록 늦게 따라오는 각 */
function wing(P: Pose, w: Wing, lift = 0, lag = 0) {
  for (const s of LR) { const k = s === 'L' ? 1 : -1, dir = (d: D3, a: number) => { const c = Math.cos(a), n = Math.sin(a), l = Math.hypot(...d); return V(k * (d[0] * c - d[1] * n), d[0] * n + d[1] * c, d[2]).divideScalar(l); }, r = (v: THREE.Vector3) => V(k * v.x, v.y, v.z), Q = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(r(a), b);
    const u = Q(REST.ua, dir(w.ua, lift)), f = Q(REST.fa, dir(w.fa, lift + lag * .5)), fi = f.clone().invert(); P['uarm' + s] = { q: u }; P['farm' + s] = { q: u.clone().invert().multiply(f) }; REST.f.forEach((d, i) => { P[`f${i + 1}${s}`] = { q: fi.clone().multiply(Q(d, dir(w.f[i], lift + lag))) }; }); }
}
const S = Math.sin, T2 = PI * 2, rx = (x: number, y = 0, z = 0) => ({ e: [x, y, z] as D3 });
const tail = (P: Pose, t: number, a: number, x = 0) => { P.tail1 = rx(x, a * S(t * T2)); P.tail2 = rx(x * .6, a * 1.2 * S(t * T2 - .9)); P.tail3 = rx(-x * .4, a * 1.5 * S(t * T2 - 1.8)); };
/** 포효: 목을 젖히고 날개를 활짝 */
export const wyrmRoar = (fly = false) => clip('y_roar', 2.2, YBONES, t => { const o = sm(.08, .32, t) * (1 - sm(.82, 1, t)), j = sm(.22, .34, t) * (1 - sm(.74, .88, t)), P: Pose = { hips: { p: [0, (fly ? .2 : 0) - .04 * o, 0], e: [-.16 * o - (fly ? .3 : 0), 0, 0] }, chest: rx(-.12 * o), head: rx(-.25 * o), neck2: rx(-.15 * o + .03 * S(t * 60) * j), skull: rx(.35 * o - .25 * j, .1 * S(t * 9) * j), jaw: rx(.62 * j) }; for (const s of LR) { P['thigh' + s] = rx(.16 * o + (fly ? .5 : 0)); P['shin' + s] = rx(fly ? .5 : 0); P['foot' + s] = rx(fly ? .6 : 0); } wing(P, mixW(fly ? GLIDE : FOLD, OPEN, o), .22 * o + .05 * S(t * 40) * j, 0); tail(P, t * 1.5, .16); return P; }, {}, 44);
export function wyrmClips(fly = false): Record<MobAct, THREE.AnimationClip> {
  if (fly) { // 떠서 날개 치기: 내려칠 때 몸이 솟고, 끝이 늦게 따라옴
    const hov = (t: number, pitch: number, amp: number): Pose => { const c = Math.cos(t * T2), P: Pose = { hips: { p: [0, .24 + .06 * S(t * T2 + .4), 0], e: [-pitch, 0, 0] }, spine: rx(.03 * c), chest: rx(-.04 * c), head: rx(.1 + .05 * c), neck2: rx(.14 - .04 * c), skull: rx(pitch - .12 + .03 * c), jaw: rx(.1) }; LR.forEach((s, i) => { P['thigh' + s] = rx(.62 + .05 * S(t * T2 + i)); P['shin' + s] = rx(.55); P['foot' + s] = rx(.75 + .06 * S(t * T2 + i + 1)); }); wing(P, mixW(GLIDE, OPEN, .25 + .2 * S(t * T2)), .18 + amp * c, amp * .7 * S(t * T2)); tail(P, t, .1, .34); return P; };
    return { idle: clip('yf_idle', 1.3, YBONES, t => hov(t, .42, .52), {}, 30), walk: clip('yf_walk', 1.05, YBONES, t => hov(t, .18, .6), { speed: 1.4 }, 30), run: clip('yf_run', .85, YBONES, t => hov(t, .05, .65), { speed: 2.8 }, 30),
      atk: clip('yf_atk', 1.15, YBONES, t => { const b = sm(0, .26, t) * (1 - sm(.34, .52, t)), f = sm(.32, .52, t) * (1 - sm(.68, .98, t)), P = hov(t, .42 + .25 * b - .3 * f, .3); P.hips!.p = [0, .24 + .16 * b - .1 * f, .36 * f - .16 * b]; P.head = rx(.1 - .35 * b + .35 * f); P.neck2 = rx(.14 - .3 * b + .3 * f); P.skull = rx(.3 + .35 * b - .45 * f); P.jaw = rx(.1 + .55 * sm(.28, .44, t) * (1 - sm(.54, .62, t))); LR.forEach(s => { P['thigh' + s] = rx(.62 - .9 * f); P['shin' + s] = rx(.55 - .4 * f); }); wing(P, OPEN, .18 + .55 * b - .4 * f, -.25 * f); return P; }, { raise: .24, contact: .54 }, 36), die: die(true) }; }
  const leg = (P: Pose, s: string, t: number, A: number) => { const a = S(t * T2), up = Math.max(0, Math.cos(t * T2)); P['thigh' + s] = rx(-A * a - .16 * up); P['shin' + s] = rx(.75 * A * up); P['foot' + s] = rx(A * a * .9 - .4 * A * up); };
  const go = (A: number, o: number, bob: number) => (t: number): Pose => { const P: Pose = { hips: { p: [0, bob * S(t * T2 * 2), 0], e: [.05, .07 * S(t * T2), .05 * S(t * T2)] }, chest: rx(0, -.09 * S(t * T2), -.04 * S(t * T2)), head: rx(.12 + .05 * S(t * T2 * 2), .05 * S(t * T2)), neck2: rx(.08 - .05 * S(t * T2 * 2 - .6)), skull: rx(-.2 + .04 * S(t * T2 * 2 - 1.2)), jaw: rx(.08) }; leg(P, 'L', t, A); leg(P, 'R', t + .5, A); wing(P, mixW(FOLD, OPEN, o), .05 * S(t * T2 * 2), 0); tail(P, t, .16); return P; };
  return {
    idle: clip('y_idle', 3.2, YBONES, t => { const P: Pose = { hips: { p: [0, .012 * S(t * T2), 0] }, chest: rx(.025 * S(t * T2)), head: rx(.05 * S(t * T2 + .5), .1 * S(t * T2)), neck2: rx(.05 * S(t * T2 - .4), .12 * S(t * T2 - .3)), skull: rx(-.06 * S(t * T2), .14 * S(t * T2 - .7)), jaw: rx(.07 + .05 * S(t * T2 * 2)) }; wing(P, mixW(FOLD, OPEN, .12 + .05 * S(t * T2)), .04 * S(t * T2), 0); tail(P, t, .2); return P; }, {}, 36),
    walk: clip('y_walk', 1.2, YBONES, go(.42, .08, .02), { speed: 1.2 }, 32), run: clip('y_run', .72, YBONES, go(.6, .4, .035), { speed: 2.8 }, 28),
    atk: clip('y_atk', 1.1, YBONES, t => { const b = sm(0, .26, t) * (1 - sm(.34, .5, t)), f = sm(.32, .5, t) * (1 - sm(.66, .97, t)), P: Pose = { hips: { p: [0, .02 * b - .07 * f, .2 * f - .1 * b], e: [-.2 * b + .16 * f, 0, 0] }, chest: rx(-.1 * b + .1 * f), head: rx(-.4 * b + .42 * f), neck2: rx(-.35 * b + .3 * f), skull: rx(.55 * b - .6 * f, 0, .22 * f * S(t * 26)), jaw: rx(.07 + .6 * sm(.28, .43, t) * (1 - sm(.52, .6, t))) }; for (const s of LR) { P['thigh' + s] = rx(.2 * b - .25 * f); P['shin' + s] = rx(.15 * f); P['foot' + s] = rx(-.06 * f); } wing(P, mixW(FOLD, OPEN, .12 + .85 * Math.max(b, f * .9)), .25 * b - .12 * f, -.1 * f); tail(P, t, .12, .12 * b); return P; }, { raise: .24, contact: .52 }, 36),
    die: die(false),
  };
}
const die = (fly: boolean) => clip('y_die', 1.5, YBONES, t => { const k = sm(.12, .62, t), n = sm(.3, .85, t), tw = S(t * 30) * bell(t, .5, .2), P: Pose = { hips: { p: [0, (fly ? .24 * (1 - k) : 0) - .72 * k, 0], e: [(fly ? -.42 * (1 - k) : 0) + .05 * k, 0, .1 * k] }, chest: rx(.2 * n), head: rx(-.35 * bell(t, .2, .12) + .95 * n, .25 * n), neck2: rx(-.3 * bell(t, .22, .12) + .42 * n, .3 * n), skull: rx(-1.15 * n, .1 * n, .3 * n), jaw: rx(.5 * bell(t, .25, .15) + .3 * n) }; LR.forEach((s, i) => { P['thigh' + s] = rx((fly ? .62 * (1 - k) : 0) - 1.3 * k + .1 * tw, 0, (i ? -1 : 1) * .3 * k); P['shin' + s] = rx((fly ? .55 * (1 - k) : 0) + 2 * k); P['foot' + s] = rx((fly ? .75 * (1 - k) : 0) - 1.95 * k + .1 * tw); }); wing(P, mixW(mixW(fly ? GLIDE : FOLD, OPEN, sm(.02, .22, t)), FLAT, k), .3 * bell(t, .2, .12) - .28 * k * 0, .06 * tw); P.tail1 = rx(.36 * k, .15 * k); P.tail2 = rx(-.02 * k, .2 * k); P.tail3 = rx(-.24 * k, .25 * k); return P; }, { raise: .08, contact: .62 }, 40);

// ── 재질
export interface WyrmSkin { skin: number; belly: number; wing: number; fin: number; glow: number; lava: number; orn: number }
const SKIN: Record<string, WyrmSkin> = {
  wyrm: { skin: 0x5c3026, belly: 0xa0684c, wing: 0x8c2c1c, fin: 0x808080, glow: 0xff7020, lava: .75, orn: 0 }, ignar: { skin: 0x5a342a, belly: 0xa8482c, wing: 0xb84014, fin: 0x808080, glow: 0xff9430, lava: 1.4, orn: 1 },
  nyx: { skin: 0x584884, belly: 0x7864a4, wing: 0x7044b4, fin: 0x9468ff, glow: 0xc488ff, lava: .5, orn: 2 }, eil: { skin: 0x8cacc0, belly: 0xe4ecec, wing: 0x9cc8e0, fin: 0xd4ecf8, glow: 0x90e4ff, lava: 0, orn: 3 },
};
export const wyrmOf = (key: string): WyrmSkin => SKIN[key] ?? SKIN.wyrm;
type C = { value: THREE.Color }; export type WyrmU = { uSk: C; uBe: C; uWi: C; uFi: C; uGl: C; uLa: { value: number }; uPt: { value: number } };
export function wyrmSkin(m: THREE.MeshStandardMaterial): WyrmU {
  const c = () => ({ value: new THREE.Color() }), u: WyrmU = { uSk: c(), uBe: c(), uWi: c(), uFi: c(), uGl: c(), uLa: { value: 0 }, uPt: { value: 0 } }; m.side = THREE.DoubleSide;
  chain(m, 'wyrm', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uSk, uBe, uWi, uFi, uGl; uniform float uLa, uPt; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), k = floor(vM.z + .5), fm = 1. - smoothstep(.006, .022, px); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 6.), g = k > 9.5 ? n3(p * 26.) : .5;
    if (k > 9.5) { float lv = vM.w + (g - .5) * .16, sz = lv > .72 ? .036 : lv > .42 ? .024 : lv > .2 ? .016 : .0115, fs = 1. - smoothstep(sz * .25, sz * .8, px), be = vQ.x; vec3 q = p / sz, b0 = floor(q - .5), oc = vec3(0.); float f1 = 9., f2 = 9., id = 0.;
      for (int i = 0; i < 8; i++) { vec3 o = b0 + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)), h = fract(sin(vec3(dot(o, vec3(127.1, 311.7, 74.7)), dot(o, vec3(269.5, 183.3, 246.1)), dot(o, vec3(113.5, 271.9, 124.6)))) * 43758.5453), r = o + .5 + (h - .5) * .6 - q; float d = length(r); if (d < f1) { f2 = f1; f1 = d; oc = r; id = h.x; } else if (d < f2) f2 = d; }
      float e = f2 - f1, l = (1. - smoothstep(.03, .24, e)) * fs, sl = clamp(-oc.z * .7 + oc.y * .5, -.6, .6) * fs;
      vec3 b = uSk * (.72 + a * .85 + (g - .5) * .35) * (.84 + .34 * id * fs) * (1. - .55 * l) * (1. + sl * .45); gH = (min(e, .4) * .22 + sl * .1) * sz * fs;
      if (be > 0.) { float y = fract(vQ.y * 17.), d = smoothstep(.0, .16, y) * smoothstep(1., .82, y); vec3 pl = uBe * (.6 + a * .5) * mix(.5, 1.05, d); be = smoothstep(.3, .7, be + (g - .5) * .35); b = mix(b, pl, be); gH = mix(gH, d * .008 * fm, be); }
      c *= b; if (uLa > 0.) { float w = smoothstep(.42, .64, n3(p * 2.6 + 12.)) * (1. - be * .5), cr = abs(n3(p * 8. + 31.) + (n3(p * 30.) - .5) * .1 - .5), h = (1. - smoothstep(0., .022 + px * 2., cr)) * w * (.55 + .45 * l); c *= 1. - .55 * (1. - smoothstep(.02, .08, cr)) * w * min(1., uLa * 2.); kE = uGl * uGl * h * uLa * (.9 + .35 * sin(uPt * 2.2 + p.z * 5.)); } kRo += l * .2 - g * .14; }
    else if (k < 2.5) { float f = abs(fract(vQ.x + .5) - .5), wo = (n3(vec3(vQ.x * 3., vQ.y * 3., 3.)) - .5) * 1.1, sp = smoothstep(.12, .4, vQ.y), ve = (1. - smoothstep(0., .05, abs(fract(vQ.x * 4. + wo) - .5))) * sp, v2 = (1. - smoothstep(0., .07, abs(fract(vQ.x * 11. + wo * 3. + vQ.y * 2.) - .5))) * sp; c *= uWi * (.5 + a * .5 + (g - .5) * .2) * (.5 + .5 * smoothstep(0., .3, f)) * (1. - ve * .4 - v2 * .15); c = mix(c, c * .35, smoothstep(.78, 1., vQ.y) * .7); kE = uWi * uWi * (.05 + .16 * smoothstep(.08, .5, f)) + uGl * uGl * ve * .1 * min(1., uLa); gH = -(ve + v2 * .5) * .002 * fm; if (!gl_FrontFacing) c *= .72; }
    else if (k < 3.5) { float r = sin(p.y * 90. + p.z * 120.); c *= .65 + a * .6 + r * .1 * fm; gH = r * .0014 * fm; }
    else if (k > 5.5 && k < 6.5) c *= .75 + a * .4;
    else if (k > 8.5) { float mid = abs(vQ.x - .5); c *= uFi * (.5 + a * .5 + .25 * smoothstep(.06, .0, mid) * step(.001, vQ.y)) * (1. + .16 * sin(vQ.y * 60. + mid * 40.) * fm) * (1. - .5 * smoothstep(.22, .5, mid) * step(uFi.b - uFi.g, .45)) * (.62 + .38 * vQ.y); kE = uFi * uFi * (.02 + .4 * step(.45, uFi.b - uFi.g)); }
    else if (k > 7.5) { c = vec3(0.); kE = uGl * sqrt(uGl) * 1.7; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRo, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + (uGl * .1 + vec3(.04, .045, .05)) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);');
  });
  return u;
}
