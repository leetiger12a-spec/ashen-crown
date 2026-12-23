// 와이번과 용(3D v77, 코드로 만든 몬스터 12호): 카르각(땅에 선 잿불 와이번), 이그나르(불타는 뿔관), 녹스(공허 수정), 에일(바람 깃). 뒤 셋은 날개를 치며 떠 있음.
// 뼈는 사람 16개 이름을 그대로 앞에 두고(head = 목 밑동) 목·머리·턱·꼬리·날개 손가락 12개를 뒤에 더함. 날개는 접힌 방향을 정하면 뼈 회전을 계산(wing).
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { Forge, BI, rigOf, sm, bell, type KBONES, type Mt, type W } from './knight3d.ts';
import { clip, type Pose } from './beast3d.ts';
import type { MobAct } from './mob3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
/** 종류: 1 몸 비늘(aQ = 둘레 0~1, 길이 m. 아래쪽은 배판), 2 날개막(aQ.x = 손가락뼈 사이), 3 뿔·발톱, 4 다리·팔 비늘, 5 어둠, 6 이빨·혀, 8 빛, 9 수정·깃 */
const SCALE: Mt = [0xffffff, .05, .55, 1], WEB: Mt = [0xffffff, 0, .7, 2], LIMB: Mt = [0xffffff, .05, .55, 4], DARK: Mt = [0x0a0405, 0, .5, 5], TOOTH: Mt = [0xe8dcc0, 0, .3, 6], TONG: Mt = [0x8c3434, 0, .35, 6], LIT: Mt = [0xffffff, 0, .4, 8];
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
const APT = Array.from({ length: 401 }, (_, i) => axis.getPointAt(i / 400)), sOf = (p: THREE.Vector3) => { let b = 0, d = 99; for (let i = 0; i <= 400; i++) { const q = APT[i].distanceToSquared(p); if (q < d) { d = q; b = i / 400; } } return b; };
const AS = AX.map(a => sOf(V(0, a[0], a[1]))), rad = (s: number) => { let i = 0; while (i < AS.length - 2 && AS[i + 1] < s) i++; const t = sm(AS[i], AS[i + 1], s); return [2, 3].map(j => AX[i][j] + (AX[i + 1][j] - AX[i][j]) * t); };
const CH: [string, number][] = [['tail3', 0], ['tail2', sOf(YJ.tail3)], ['tail1', sOf(YJ.tail2)], ['hips', sOf(YJ.tail1)], ['spine', sOf(YJ.spine)], ['chest', sOf(YJ.chest)], ['head', sOf(YJ.head)], ['neck2', sOf(YJ.neck2)], ['skull', .999]];
const axW = (s: number): [string, number][] => { let i = 0; while (i < CH.length - 1 && CH[i + 1][1] < s) i++; const lo = CH[i][1], hi = CH[i + 1]?.[1] ?? 1.05, m = (hi - lo) / 2, a = i ? .5 * (1 - sm(0, m, s - lo)) : 0, b = i < CH.length - 1 ? .5 * (1 - sm(0, m, hi - s)) : 0, r: [string, number][] = [[CH[i][0], 1 - a - b]]; if (a) r.push([CH[i - 1][0], a]); if (b) r.push([CH[i + 1][0], b]); return r; };
const on = (s: number, a: number, e = 0) => { const c = axis.getPointAt(s), t = axis.getTangentAt(s), y = t.clone().cross(X), [rx, ry] = rad(s); return { p: c.clone().addScaledVector(X, Math.sin(a) * (rx + e)).addScaledVector(y, Math.cos(a) * (ry + e)), n: X.clone().multiplyScalar(Math.sin(a)).addScaledVector(y, Math.cos(a)), t }; };
/** 날개 꼴(왼쪽): 손목에서 나가는 손가락 끝 셋과 옆구리 */
const WR = YJ.handL, TIP = [V(2.0, 1.92, -.08), V(1.82, 1.22, -.52), V(1.2, .88, -.62)], FL = V(.085, 1.03, -.36), REST = { ua: YJ.farmL.clone().sub(YJ.uarmL).normalize(), fa: YJ.handL.clone().sub(YJ.farmL).normalize(), f: TIP.map(t => t.clone().sub(WR).normalize()) };

function build(orn: number) {
  const HORN: Mt = [[0x4a4038, 0x32261e, 0x6a5a90, 0xd8d2c0][orn], .05, .45, 3], FIN: Mt = [0xffffff, 0, orn === 3 ? .85 : .3, 9], F = new Forge(.8), cut = orn === 3 ? .5 : 1, M = (p: THREE.Vector3, k: number) => V(p.x * k, p.y, p.z);
  const tri = (u: number) => 1 - Math.abs(2 * u - 1), last = (f: (p: THREE.Vector3, u: number, v: number) => [number, number], nu = 1) => { const g = F.L[F.L.length - 1], P = g.attributes.position, q = g.attributes.aQ, n = P.count / nu; for (let i = 0; i < P.count; i++) q.setXY(i, ...f(V(P.getX(i), P.getY(i), P.getZ(i)), (i % nu) / nu, Math.floor(i / nu) / (n - 1))); };
  /** 비늘 좌표가 있는 관(rs 는 짝수) */
  const limb = (P: THREE.Vector3[], r: (u: number) => number, w: W, n: number, rs: number, m = LIMB, k = 1, fl = 1) => { F.tube(P, r, m, w, n, Math.round(rs / .8), false, fl); const L = new THREE.CatmullRomCurve3(P).getLength(); last((_p, u, v) => [tri(u) * k, v * L], rs); };
  /** 비늘 좌표가 있는 덩이: 축 둘레 각과 축 방향 길이 */
  const lump = (c: THREE.Vector3, rr: D3, ax: THREE.Vector3, w: W, seg: number, rot?: D3) => { F.ball([c.x, c.y, c.z], rr, LIMB, w, { seg, rot }); const y = ax.clone().normalize(), z = V(0, 0, 1).addScaledVector(y, -y.z).normalize(), x = y.clone().cross(z); last(p => { const d = p.sub(c); return [Math.abs(Math.atan2(d.dot(x), d.dot(z))) / PI, d.dot(y) + 1]; }); };
  let bv = 0, ring = on(0, 0), br = rad(0), bw = axW(0); 
  F.grid((u, v) => { if (v !== bv) { bv = v; ring = on(v, 0); br = rad(v); bw = axW(v); } const a = u * PI * 2; return ring.p.clone().addScaledVector(X, Math.sin(a) * br[0]).addScaledVector(ring.n, (Math.cos(a) - 1) * br[1]); }, 35, 110, true, SCALE, () => bw, { q: (u, v) => [tri(u), v * LEN] });
  // 등 가시: 목에서 꼬리까지
  for (let i = 0; i < 34; i++) { const s = .985 - i * .0275; if (s < .06) break; const { p, n, t } = on(s, 0, -.012), L = (orn === 2 ? .2 : orn === 3 ? .19 : .115) * (.45 + .75 * bell(s, .68, .2) + .3 * bell(s, .93, .06)) * (i % 2 ? .75 : 1), w = axW(s), d = n.clone().addScaledVector(t, -.75).normalize(); F.tube([p, p.clone().addScaledVector(d, L * .5).addScaledVector(n, L * .08), p.clone().addScaledVector(d, L)], u => (orn === 3 ? .032 : .024) * (u < .3 ? .85 + u * .5 : (1 - u) * 1.42) + .0004, orn > 1 ? FIN : HORN, w, 9, 7, false, orn === 3 ? .3 : .55); if (orn === 2 && i > 5 && i < 20) for (const k of [1, -1]) { const o = on(s - .008, k * .5, -.015), e = o.n.clone().addScaledVector(o.t, -.6).normalize(); F.tube([o.p, o.p.clone().addScaledVector(e, L * .4), o.p.clone().addScaledVector(e, L * .7)], u => .018 * (u < .3 ? .85 + u * .5 : (1 - u) * 1.42) + .0004, FIN, w, 7, 6); } }
  // 꼬리 끝
  { const w: W = [['tail3', 1]]; if (orn === 3) for (let i = -3; i <= 3; i++) F.grid((u, v) => { const a = u * 2 - 1, l = v * (.42 - .035 * Math.abs(i)), q = .036 * Math.sin(Math.min(1, v * 1.02 + .02) * PI) ** .6; return V(Math.sin(i * .2) * l + a * q * Math.cos(i * .2), .37 + .03 * Math.sin(v * 3) + .008 * (1 - a * a), -2.2 - Math.cos(i * .2) * l - a * q * Math.sin(-i * .2)); }, 4, 12, false, FIN, w, { out: V(0, 1, 0), q: (u, v) => [u, v] }); else for (const k of [1, -1]) F.grid((u, v) => { const l = .3 * v, q = .1 * Math.sin(v ** .7 * PI) * (1 - .1 * v); return V(k * u * q, .37 + .012 * (1 - u) * (1 - v), -2.12 - l + u * .05 * (1 - v)); }, 5, 12, false, HORN, w, { out: V(0, 1, 0) }); }
  // 머리: 위턱
  const K: W = [['skull', 1]], O = V(0, 1.735, .745), SK: [number, number, number, number][] = [[-.02, 0, .08, .085], [.06, .012, .108, .1], [.14, .014, .112, .092], [.22, .004, .088, .07], [.3, -.008, .068, .053], [.39, -.014, .06, .046], [.46, -.018, .052, .042], [.505, -.022, .034, .03], [.515, -.022, .004, .004]], sk = (z: number) => { let i = 0; while (i < SK.length - 2 && SK[i + 1][0] < z) i++; const t = sm(SK[i][0], SK[i + 1][0], z); return SK[i].map((x, j) => x + (SK[i + 1][j] - x) * t); }, ks = (z: number, a: number, e = 0) => { const [, y, rx, ry] = sk(z), c = Math.cos(a); return V(Math.sin(a) * (rx + e), O.y + y + c * (ry + e) * (c < 0 ? .72 : 1), O.z + z); };
  F.grid((u, v) => ks(-.02 + .535 * v, u * PI * 2), 35, 38, true, SCALE, K, { q: (u, v) => [tri(u) * .58, 9 + v * .5] });
  F.ball([0, O.y + .012, O.z + .47], [.026, .022, .03], SCALE, K, { seg: 12 }); F.tube([ks(.12, 0, .004), ks(.25, 0, .008), ks(.4, 0, .008), ks(.47, 0, .003)], u => .014 - .005 * u, HORN, K, 14, 8);
  // 아래턱, 혀, 이빨
  const jw: W = [['jaw', 1]], jp = (u: number) => V(0, 1.678 - .055 * u - .012 * Math.sin(u * PI), .8 + .42 * u); limb([jp(-.12), jp(.2), jp(.6), jp(1)], u => .078 - .04 * u, jw, 18, 18, SCALE, .58, .42); F.ball([0, jp(1).y, jp(1).z], [.038, .017, .026], SCALE, jw, { seg: 14 }); F.grid((u, v) => { const p = jp(v), w = (.062 - .03 * v) * (u * 2 - 1); return V(w, p.y + .03 - .008 * v, p.z); }, 4, 10, false, DARK, jw, { out: V(0, 1, 0) }); F.tube([V(0, 1.7, .86), V(0, 1.69, 1), V(0, 1.665, 1.13)], u => .026 - .012 * u, TONG, jw, 10, 9, false, .4); F.grid((u, v) => { const z = .08 + .42 * v, [, y, rx, ry] = sk(z); return V((u * 2 - 1) * rx * .8, O.y + y - ry * .69, O.z + z); }, 4, 12, false, DARK, K, { out: V(0, -1, 0) });
  const tooth = (x: number, y: number, z: number, h: number, r: number, w: W) => F.tube([V(x, y, z), V(x * 1.03, y + h * .5, z + .003), V(x * .98, y + h, z - .006)], u => r * (1 - .92 * u), TOOTH, w, 5, 7);
  for (const k of [1, -1]) {
    for (let i = 0; i < 9; i++) { const z = .47 - i * .036, [, y, rx, ry] = sk(z); tooth(k * rx * .82, O.y + y - ry * .5, O.z + z, -(i === 1 ? .062 : i === 5 ? .045 : .027), i === 1 ? .0105 : .0075, K); } for (let i = 0; i < 8; i++) { const j = jp(.96 - i * .1); tooth(k * (.031 + i * .0045), j.y + .02, j.z, i === 1 ? .055 : .025, i === 1 ? .0095 : .007, jw); }
    // 눈, 눈두덩, 콧구멍, 뺨 가시
    { const e = ks(.165, k * 1.12, -.012); F.ball([e.x, e.y, e.z], [.03, .024, .032], DARK, K, { seg: 16 }); const g = ks(.172, k * 1.12, .006); F.ball([g.x, g.y, g.z], [.0175, .0135, .019], LIT, K, { seg: 16 }); F.tube([ks(.09, k * .85, .006), ks(.17, k * .82, .017), ks(.255, k * .78, .003)], u => .02 - .009 * Math.abs(u * 2 - 1), HORN, K, 10, 9); const o = ks(.462, k * .85, -.004); F.ball([o.x, o.y, o.z], [.009, .008, .013], orn < 2 ? LIT : DARK, K, { seg: 10 }); }
    for (let i = 0; i < 4; i++) { const p = ks(.05 + i * .03, k * (1.55 + i * .16), -.008), d = V(k * .55, -.12 - i * .1, -.85).normalize(), L = .13 - i * .018; F.tube([p, p.clone().addScaledVector(d, L * .5), p.clone().addScaledVector(d, L).add(V(0, .015, 0))], u => .015 * (1 - .93 * u), orn > 1 ? FIN : HORN, K, 8, 7); }
    // 뿔
    const horn = (a: number, z: number, L: number, r: number, up: number, out: number, m = HORN) => { const p = ks(z, k * a, -.02); F.tube([p, p.clone().add(V(k * L * .22 * out, L * .3 * up, -L * .28)), p.clone().add(V(k * L * .34 * out, L * .42 * up, -L * .68)), p.clone().add(V(k * L * .24 * out, L * .62 * up, -L))], u => r * (1 - .94 * u) * (1 + .07 * Math.sin(u * 70)), m, K, 40, 11); };
    horn(.55, .04, orn === 1 ? .5 : .42, .034, 1, 1); horn(1.05, .03, .26, .023, .3, 1.5); if (orn === 1) { horn(.3, .09, .36, .026, 1.9, .5); horn(.85, .06, .4, .026, 1.2, 1.7); } if (orn === 3) for (let i = 0; i < 4; i++) { const p = ks(.0 + i * .012, k * (.35 + i * .35), -.01), d = V(k * (.25 + i * .22), .75 - i * .2, -.8).normalize(), s = d.clone().cross(V(0, 1, .4)).normalize(), L = .34 - i * .04; F.grid((u, v) => { const a = u * 2 - 1; return p.clone().addScaledVector(d, L * v).addScaledVector(s, a * .03 * Math.sin(Math.min(1, v * 1.02 + .03) * PI) ** .6).add(V(0, .05 * v * v, 0)); }, 4, 10, false, FIN, K, { out: V(k, .5, .5), q: (u, v) => [u, v] }); }
    // 뒷다리
    const s = k > 0 ? 'L' : 'R', th = YJ['thigh' + s], sh = YJ['shin' + s], ft = YJ['foot' + s], fw: W = [['foot' + s, 1]];
    lump(V(k * .16, .8, -.15), [.105, .225, .165], V(0, 1, -.45), [['thigh' + s, .8], ['hips', .2]], 34, [-.45, 0, k * .16]);
    limb([th.clone().add(V(k * .02, -.1, .04)), sh.clone().add(V(0, .03, -.02)), sh.clone().lerp(ft, .5).add(V(0, -.01, .01)), ft, V(ft.x, .14, ft.z + .05), V(ft.x + k * .005, .05, ft.z + .1)], u => .105 - .064 * sm(.05, .6, u) + .008 * bell(u, .28, .08) + .006 * bell(u, .7, .06), p => { const g = Math.min(1, (p.y < .2 ? 1 : 0) + sm(-.17, -.23, p.z) * sm(.34, .27, p.y)), a = sm(.47, .62, p.y) * (1 - g); return [['foot' + s, g], ['thigh' + s, a], ['shin' + s, Math.max(0, 1 - g - a)]]; }, 40, 16);
    F.tube([sh.clone().add(V(0, .03, .05)), sh.clone().add(V(k * .01, .07, .12)), sh.clone().add(V(k * .015, .13, .16))], u => .024 * (1 - .93 * u), HORN, [['shin' + s, 1]], 8, 8);
    const fc = V(ft.x + k * .005, 0, ft.z + .11); lump(V(fc.x, .04, fc.z), [.052, .038, .06], V(0, 0, 1), fw, 16);
    for (let i = 0; i < 4; i++) { const a = i === 3 ? PI : (i - 1) * .5 + k * .08, L = i === 3 ? .1 : i === 1 ? .19 : .165, d = V(Math.sin(a), 0, Math.cos(a)), at = (l: number, y: number) => fc.clone().addScaledVector(d, l).setY(y); limb([at(.02, .04), at(L * .45, .052), at(L * .8, .032), at(L, .028)], u => .028 - .008 * u + .004 * Math.sin(u * 15), fw, 14, 10); F.tube([at(L - .015, .034), at(L + .04, .046), at(L + .085, .02), at(L + .1, .001)], u => .017 * (1 - .92 * u), HORN, fw, 10, 8); }
    // 날개: 위팔·아래팔, 손가락뼈 셋, 막
    const sh0 = YJ['uarm' + s], el = YJ['farm' + s], wr = M(WR, k), tip = TIP.map(t => M(t, k)), bow = [V(k * .04, .16, .05), V(k * .13, .1, .02), V(k * .1, .06, 0)], fin = tip.map((t, i) => new THREE.QuadraticBezierCurve3(wr, wr.clone().lerp(t, .45).add(bow[i]), t)), fl = M(FL, k);
    limb([V(k * .05, 1.1, .17), V(k * .12, 1.19, .19), sh0.clone().lerp(el, .3).add(V(0, 0, .01)), sh0.clone().lerp(el, .65).add(V(0, .012, 0)), el], u => .115 - .078 * sm(.05, .95, u) + .012 * bell(u, .5, .12), p => { const c = sm(.3, .1, Math.abs(p.x)); return [['uarm' + s, 1 - c], ['chest', c]]; }, 26, 16); lump(el, [.042, .042, .042], el.clone().sub(sh0), [['farm' + s, .5], ['uarm' + s, .5]], 14); limb([el, el.clone().lerp(wr, .5).add(V(0, .015, .01)), wr], u => .042 - .014 * u + .006 * bell(u, .35, .2), [['farm' + s, 1]], 18, 12); lump(wr, [.034, .034, .034], wr.clone().sub(el), [['hand' + s, 1]], 14);
    F.tube([wr, wr.clone().add(V(k * .02, .08, .05)), wr.clone().add(V(k * .0, .15, .12)), wr.clone().add(V(-k * .02, .16, .19))], u => .025 * (1 - .93 * u), HORN, [['hand' + s, 1]], 14, 9);
    const fb = (i: number) => 'f' + (i + 1) + s; fin.forEach((c, i) => { limb([0, .2, .4, .6, .8, 1].map(t => c.getPoint(t)), u => (.024 - i * .002) * (1 - .8 * u) + .004 * (bell(u, .38, .03) + bell(u, .7, .03)), [[fb(i), 1]], 26, 8); if (orn !== 3) { const d = c.getTangent(1); F.tube([c.getPoint(.985), c.getPoint(1).addScaledVector(d, .06)], u => .008 * (1 - .9 * u), HORN, [[fb(i), 1]], 3, 6); } });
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
const G: THREE.BufferGeometry[] = [];
/** 0 카르각, 1 이그나르, 2 녹스, 3 에일 */
export const wyrmGeoOf = (n: number) => G[n] ??= build(n), wyrmBase = (fly = false) => rigOf(wyrmGeoOf(fly ? 1 : 0), fly ? 'wyrmf' : 'wyrm', YBONES);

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
  { vec3 p = vLo; float px = length(fwidth(p)), fm = 1. - smoothstep(.006, .022, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.; float a = n3(p * 6.), g = k < 1.5 || (k > 3.5 && k < 4.5) ? n3(p * 26.) : .5;
    if (k < 1.5 || (k > 3.5 && k < 4.5)) { bool bd = k < 1.5; float be = bd ? smoothstep(.6, .74, vQ.x) : 0.; vec2 q = bd ? vec2(vQ.x * 13., vQ.y * 24.) : vec2(vQ.x * 6., vQ.y * 27.); float r = floor(q.y); vec2 f = vec2(fract(q.x + r * .5) - .5, fract(q.y)); float e = length(f * vec2(1., .8)), l = smoothstep(.38, .64, e) * fm;
      vec3 b = uSk * (.55 + a * .75 + (g - .5) * .3) * (1.12 - .55 * l); gH = (.62 - e) * .009 * fm * smoothstep(0., .4, f.y) * smoothstep(1., .65, f.y);
      if (be > 0.) { float y = fract(vQ.y * 17.), d = smoothstep(.0, .16, y) * smoothstep(1., .82, y); vec3 pl = uBe * (.6 + a * .5) * mix(.5, 1.05, d); b = mix(b, pl, be); gH = mix(gH, d * .008 * fm, be); }
      c *= b; if (uLa > 0.) { float w = smoothstep(.42, .64, n3(p * 2.6 + 12.)) * (1. - be * .5), cr = abs(n3(p * 8. + 31.) - .5), h = (1. - smoothstep(0., .03 + px * 2., cr)) * w; c *= 1. - .55 * (1. - smoothstep(.02, .08, cr)) * w * min(1., uLa * 2.); kE = uGl * uGl * h * uLa * (.9 + .35 * sin(uPt * 2.2 + p.z * 5.)); } kRo -= g * .12; }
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
