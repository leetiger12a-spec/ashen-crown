// 가죽 차림(v90): 시작 옷과 가죽 갑옷. 판금 몸(plateBody)을 갈색으로 칠한 것이 아니라 따로 지은 옷: 주름진 천 소매·바지, 징 박은 흉갑, 겹친 가죽 어깨, 가죽 띠 치마, 끈 감은 팔뚝, 목 긴 장화, 쇠 테 두른 투구와 사슬 목가리개.
import * as THREE from 'three';
import { bell, fist, Forge, J, sm, type Mt, type Pal, type V3, type W } from './knight3d.ts'; import { FD, FemForge, fchest, gown } from './fem3d.ts';
import type { ArmorLook } from './armor3d.ts';

const PI = Math.PI, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), up = (y: number, z = 0) => [V(0, y, z), V(0, y + 1, z)] as const, H: W = [['head', 1]], hc = .022;
const mul = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
/** 천 주름: 비스듬히 감기는 골 */
const fold = (n: number, a: number, k = 1.6) => (th: number, t: number) => 1 + a * Math.sin(th * 2 + t * n) + a * .7 * Math.sin(th * 3 * k - t * n * 1.7 + 1);
const foldS = (n: number, L: number, k = .2) => (u: number, v: number) => 1 - k + k * Math.sin((u * 2 - 1) * PI * 2 + v * L * n);
export function leatherBody(k: ArmorLook, M: Pal, d = 1, off = false, fem = false) {
  const F = fem ? new FemForge(d * FD) : new Forge(d), bare = !k.mark, L: Mt = [k.c, .02, .62, 3], LD: Mt = [k.sh ?? mul(k.c, .75), .02, .6, 3], DK: Mt = [k.dk ?? 0x2e1c12, 0, .66, 3], IRON: Mt = [k.t, .72, .42, 0], SHIRT: Mt = [bare ? 0x7c7666 : 0xa2957a, 0, .93, 2], PANT: Mt = [bare ? 0x3c3a34 : 0x35302a, 0, .93, 2], COWL: Mt = [k.cape, 0, .93, 2], MAIL: Mt = [0x6c7078, .75, .42, 3]; F.gold = DK;   // fem: 여자 몸(231). 조인 허리·긴 옆자락·무릎 위까지 오는 장화
  const torso: W = p => { const y = p.y; if (y > 1.669) return [['chest', 1]]; if (y > 1.464) { const t = sm(1.464, 1.62, y); return [['chest', t], ['spine', 1 - t]]; } const t = sm(1.32, 1.464, y); return [['spine', t], ['hips', 1 - t]]; };
  const skirt: W = p => { const sd = sm(.08, .2, Math.abs(p.x)), t = .92 * sm(1.385, 1.14 + .16 * sd, p.y), l = sm(-.07, .07, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; };
  // 웃옷과 허리 아래 자락
  F.turn(...up(0), fem ? [[1.3, .158], [1.42, .128], [1.52, .138], [1.64, .176], [1.74, .176], [1.79, .15], [1.83, .095], [1.88, .066], [1.94, .062]] : [[1.3, .16], [1.42, .15], [1.52, .162], [1.64, .186], [1.74, .186], [1.79, .16], [1.83, .1], [1.88, .07], [1.94, .066]], SHIRT, torso, { k: .8, seg: 26 });
  F.turn(...up(0), [[1.4, .148], [1.33, .16], [1.24, .177], [1.14, .194], [1.085, .206], [1.078, .198]], SHIRT, skirt, { k: .78, seg: 44, f: (th, y) => 1 + .14 * Math.sin(th) ** 2 * sm(1.36, 1.24, y) + .035 * Math.sin(th * 9 + 1) * sm(1.18, 1.06, y), shade: (u, v) => .74 + .26 * Math.sin((u * 2 - 1) * PI * 9 + 1) * v });
  // 흉갑: 가슴이 볼록하고 허리로 조여듦. 어두운 가장자리, 옆구리 끈, 징 줄
  const bulge = (th: number, y: number) => fem ? fchest(th, y) + .012 * Math.sin(y * 60 + th * 2) * bell(y, 1.47, .06) : 1 + .045 * bell(th, 0, .5) * bell(y, 1.7, .1) + .045 * (bell(th, .55, .4) + bell(th, -.55, .4)) * bell(y, 1.68, .08) + .012 * Math.sin(y * 60 + th * 2) * bell(y, 1.47, .06), R = (y: number) => { const P = fem ? [[1.395, .15], [1.45, .137], [1.5, .143], [1.56, .165], [1.62, .194], [1.68, .206], [1.74, .199], [1.785, .182], [1.815, .158]] : [[1.395, .172], [1.45, .166], [1.52, .177], [1.6, .2], [1.68, .211], [1.74, .206], [1.785, .188], [1.815, .162]]; let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (y - P[i][0]) / (P[i + 1][0] - P[i][0]))); return P[i][1] + (P[i + 1][1] - P[i][1]) * t; };
  const at = (th: number, y: number, o = 0) => { const q = R(y) * bulge(th, y) + o; return V(Math.sin(th) * q, y, Math.cos(th) * q * .82); };
  const Pf: [number, number][] = Array.from({ length: 19 }, (_, i) => { const y = 1.395 + i / 18 * .42; return [y, R(y)]; });
  F.turn(...up(0), Pf, L, torso, { k: .82, seg: 44, f: bulge, rim: [0, 1], rimM: DK, rw: .008, shade: (u, v) => { const th = (u * 2 - 1) * PI; return .8 + .2 * bell(th, 0, 1.1) - .22 * bell(Math.abs(th), 1.45, .22) - .14 * bell(v, .2, .12) + .07 * Math.sin(th * 5 + v * 9) * Math.sin(v * 17 + th * 2); } });
  for (const s of [1, -1]) {
    F.tube(Array.from({ length: 9 }, (_, i) => at(s * (.95 - .33 * bell(i / 8, .45, .5)), 1.42 + i / 8 * .37, .004)), () => .0055, DK, torso, 16, 5);   // 겉판 이음선과 징
    for (let i = 0; i < 6; i++) { const y = 1.45 + i * .06; F.ball(at(s * (.95 - .33 * bell((y - 1.42) / .37, .45, .5)) - s * .09, y, .003).toArray() as V3, [.0075, .0075, .006], IRON, torso, { seg: 7 }); }
    for (let i = 0; i < 4; i++) { const y = 1.45 + i * .07; F.tube([at(s * 1.32, y, .004), at(s * 1.45, y + .012, .009), at(s * 1.6, y, .004)], () => .006, DK, torso, 6, 5, false, 1.6); F.ball(at(s * 1.36, y + .003, .01).toArray() as V3, [.009, .011, .009], IRON, torso, { seg: 6 }); }
  }
  // 어깨끈(대각선)과 허리띠·쇠고리·주머니·단검집
  if (!bare) { F.tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return at(-.95 + t * 1.75, 1.8 - t * .385, .012); }), () => .009, DK, torso, 26, 6, false, 2.3); const b = at(-.18, 1.632, .022); F.ball(b.toArray() as V3, [.019, .023, .009], IRON, [['chest', 1]], { seg: 10 }); }
  const bz = fem ? .15 : .163; F.turn(...up(0), fem ? [[1.418, .15], [1.415, .163], [1.366, .176], [1.362, .163]] : [[1.418, .172], [1.415, .186], [1.366, .19], [1.362, .176]], DK, [['hips', 1]], { k: .83, seg: 36 }); F.tube([V(-.03, 1.417, bz), V(.03, 1.417, bz), V(.03, 1.365, bz + .003), V(-.03, 1.365, bz + .003)], () => .0058, IRON, [['hips', 1]], 24, 6, true); F.tube([V(-.004, 1.391, bz + .009), V(.028, 1.391, bz + .007)], () => .005, IRON, [['hips', 1]], 3, 5);
  F.ball([.196, 1.325, .118], [.043, .052, .032], LD, [['hips', .5], ['thighL', .5]], { seg: 14, rot: [0, .9, 0] }); F.ball([.199, 1.346, .121], [.046, .032, .036], DK, [['hips', .5], ['thighL', .5]], { seg: 14, rot: [0, .9, 0], top: .55 });
  const wide = (v: number) => 1 + .19 * sm(0, .32, v);   // 허벅지가 뚫지 않게 옆이 넓음
  // 가죽 띠 치마: 겹친 두 줄, 띠마다 두께와 징
  if (fem) gown(F, 1.3, .54, .25);
  for (const [row, n, y0, y1, r0, r1] of [[0, 13, 1.38, 1.12, .176, .232], [1, 13, 1.385, 1.21, .184, .226]]) for (let i = 0; i < n; i++) {
    const a = (i + (row ? .5 : 0)) / n * PI * 2, w = PI / n * .93, m = row ? L : LD, r9 = fem ? r0 - .016 : r0, W0 = (t: number) => r9 + (r1 + (fem ? .028 : 0) - r9) * (fem ? t ** .8 : t), ye = y1 - (fem ? (row ? .05 : .13) * sm(.5, 1.7, Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))) : 0);
    F.grid((u, v) => { const x = u * 2 - 1, th = a + x * w * (v > .93 ? 1 - (v - .93) * 6 : 1), q = W0(v) + .007 * (1 - x ** 4) - .001; return V(Math.sin(th) * q * wide(v), y0 + (ye - y0) * v, Math.cos(th) * q * .88); }, 6, 9, false, m, skirt, { out: V(Math.sin(a), 0, Math.cos(a)), shade: (u, v) => (row ? .86 : .62) - .3 * Math.abs(u * 2 - 1) ** 5 + .1 * sm(0, .4, v) });
    if (row) for (const v of [.55, .85]) { const q = W0(v) + .008; F.ball([Math.sin(a) * q * wide(v), y0 + (ye - y0) * v, Math.cos(a) * q * .88], [.008, .008, .008], IRON, skirt, { seg: 6 }); }
  }
  // 목에 감은 두건 천
  for (const [y, r, q] of [[1.835, .142, .036], [1.872, .118, .03]]) F.tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * PI * 2; return V(Math.sin(a) * r, y + .012 * Math.sin(a * 3 + y * 40) - .022 * Math.cos(a), .004 + Math.cos(a) * r * .92); }), u => q * (.85 + .22 * Math.sin(u * 31)), COWL, [['chest', .82], ['head', .18]], 34, 8, true);
  F.grid((u, v) => { const x = u * 2 - 1, a = PI + x * (1.05 - v * .45), r = .15 + .075 * Math.sin(v * PI * .62); return V(Math.sin(a) * r, 1.85 - v * .2 - .02 * x * x, Math.cos(a) * r * .95 - .015); }, 18, 10, false, COWL, [['chest', 1]], { out: V(0, 0, -1), shade: (u, v) => .78 + .22 * Math.sin(u * 17 + v * 4) });   // 등 뒤로 젖힌 두건
  if (!off) helmet(F, k, bare ? DK : IRON, L, DK, MAIL, COWL, bare);

  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', ua = J['uarm' + S], fa = J['farm' + S], ha = J['hand' + S], th = J['thigh' + S], sh = J['shin' + S], ft = J['foot' + S], A: W = [['farm' + S, 1]], C: W = [['shin' + S, 1]], SH: W = [['uarm' + S, .66], ['chest', .34]];
    // 소매: 어깨에서 부풀고 팔꿈치에서 주름
    F.ball([s * .27, 1.728, 0], [.08, .078, .082], SHIRT, SH, { seg: 16 });
    const aw: W = p => { const t = sm(1.53, 1.43, p.y); return [['uarm' + S, 1 - t], ['farm' + S, t]]; };
    F.turn(ua, fa, [[.03, .07], [.06, .078], [.1, .078], [.15, .074], [.2, .074], [.245, .076], [.285, .07], [.33, .064]], SHIRT, aw, { seg: 22, f: fold(46, .03), shade: foldS(46, .34) });
    // 어깨: 납작하게 겹친 가죽판 석 장, 가장자리 띠와 징
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -s * .62));
    for (let i = 0; i < 3; i++) { const c = V(s * (.262 + i * .02), 1.772 - i * .036, 0), r = V(.098 + i * .004, .072 + i * .003, .112 + i * .001), pt = (a: number, b: number, o = 0) => V(Math.sin(b) * Math.sin(a) * (r.x + o), Math.cos(b) * (r.y + o), Math.sin(b) * Math.cos(a) * (r.z + o)).applyQuaternion(q).add(c), e = PI * .5, m = i === 1 ? LD : L;
      F.grid((u, v) => pt(u * PI * 2, .02 + v * e), 24, 7, true, m, SH, { shade: (u, v) => .72 + .28 * sm(0, .7, v) - .1 * sm(.9, 1, v) + .05 * Math.sin(u * 40) * v }); F.tube(Array.from({ length: 20 }, (_, j) => pt(j / 20 * PI * 2, e + .02)), () => .0065, DK, SH, 26, 5, true);
      if (i !== 1) for (let j = 0; j < 7; j++) F.ball(pt(s * PI / 2 + (j - 3) * .42, e - .2, .002).toArray() as V3, [.0068, .0068, .0068], IRON, SH, { seg: 6 }); }
    // 팔뚝 보호대와 감은 끈, 장갑
    const fd = ha.clone().sub(fa), fl = fd.length(); F.turn(fa, ha, [[-.02, .062], [.05, .066], [.1, .06], [fl, .04]], SHIRT, A, { seg: 18, f: fold(50, .03), shade: foldS(50, .33) });
    F.turn(fa, ha, [[.075, .068], [.11, .071], [.17, .066], [.24, .056], [fl - .045, .05]], L, A, { seg: 24, rim: [0, 1], rimM: DK, rw: .006, f: a => 1 + .04 * bell(a, 0, .5), shade: (u, v) => .84 + .16 * Math.sin(u * 13 + v * 5) });
    for (let i = 0; i < 3; i++) F.turn(fa, ha, [[.115 + i * .062, .0715 - i * .006], [.119 + i * .062, .0765 - i * .006], [.135 + i * .062, .0755 - i * .006], [.139 + i * .062, .07 - i * .006]], DK, A, { seg: 20 });
    F.turn(fa, ha, [[fl - .1, .06], [fl - .05, .052], [fl + .01, .045]], DK, [['farm' + S, .7], ['hand' + S, .3]], { seg: 16 }); fist(F, s, DK, LD);
    // 바지: 무릎 위아래 주름
    const tl = sh.distanceTo(th), lw: W = p => { const t = sm(.79, .67, p.y); return [['thigh' + S, 1 - t], ['shin' + S, t]]; };
    F.turn(th, sh, [[-.03, .07], [.04, .082], [.12, .094], [.2, .1], [.28, .1], [.4, .094], [tl - .1, .084], [tl - .03, .082], [tl + .05, .079]], PANT, lw, { seg: 24, f: fold(26, .03), shade: foldS(26, .7, .22) });
    if (fem) {   // 무릎 위까지 오는 장화 목: 앞이 뾰족하게 올라감
      const KW: W = p => { const t = sm(.84, .66, p.y); return [['thigh' + S, 1 - t], ['shin' + S, t]]; }, tp = (a: number, e = 0) => { const y = .87 + .04 * bell(a, 0, 1.1) - .02 * bell(Math.abs(a), PI, .8), t = (y - .6) / .27, c = sh.clone().lerp(th, (y - sh.y) / (th.y - sh.y)); return V(c.x + Math.sin(a) * (.09 + .012 * t + e), y, c.z + Math.cos(a) * (.094 + .012 * t + e)); };
      F.grid((u, v) => { const a = (u * 2 - 1) * PI, q = tp(a), c = sh.clone(); c.y -= .09; const b = V(c.x + s * .01 + Math.sin(a) * .088, c.y, c.z + Math.cos(a) * .094), m = V(sh.x + Math.sin(a) * .086, sh.y + .02, sh.z + .006 + Math.cos(a) * .094); return v < .5 ? b.lerp(m, v * 2) : m.lerp(q, v * 2 - 1); }, 24, 8, true, DK, KW, { shade: (u, v) => .95 + .2 * Math.sin(v * 24 + u * 9) * bell(v, .5, .25) }); F.tube(Array.from({ length: 24 }, (_, i) => tp(i / 24 * PI * 2, .003)), () => .009, L, KW, 28, 5, true);
    } else { F.ball([sh.x, sh.y + .005, sh.z + .02], [.066, .082, .07], LD, [['thigh' + S, .45], ['shin' + S, .55]], { seg: 16, f: d => 1 + .1 * bell(d.x, 0, .5) * sm(.2, 1, d.z) }); for (const y of [.055, -.05]) F.turn(V(sh.x, sh.y + y, sh.z), V(sh.x, sh.y + y + 1, sh.z), [[-.009, .078], [-.005, .083], [.006, .083], [.01, .078]], DK, [['thigh' + S, y > 0 ? .8 : .2], ['shin' + S, y > 0 ? .2 : .8]], { seg: 18 }); }
    // 장화: 접힌 목, 발목 주름, 띠 둘
    const cl = ft.distanceTo(sh); F.turn(sh, ft, [[.0, .076], [.08, .08], [.14, .082]], PANT, C, { seg: 12 });
    F.turn(sh, ft, [[.1, .089], [.17, .09], [.28, .082], [.38, .068], [cl - .1, .062], [cl - .04, .064], [cl + .03, .066]], DK, C, { seg: 26, f: (a, t) => 1 + .1 * bell(Math.abs(a), PI, .9) * bell(t, .19, .1) + .018 * Math.sin(t * 95 + a) * sm(cl - .22, cl - .05, t), shade: (u, v) => .95 + .25 * Math.sin(v * 21 + u * 6) * sm(.5, 1, v) });
    if (!fem) F.turn(sh, ft, [[.165, .096], [.16, .102], [.105, .104], [.095, .097], [.098, .086]], L, C, { seg: 26, f: (a, t) => 1 + .1 * bell(Math.abs(a), PI, .9) * bell(t, .16, .1) + .012 * Math.sin(a * 6) });
    for (const t of [.3, .37]) { F.turn(sh, ft, [[t, .078 - (t - .3) * .14], [t + .004, .085 - (t - .3) * .14], [t + .022, .083 - (t - .3) * .14], [t + .026, .075 - (t - .3) * .14]], LD, C, { seg: 20 }); const d = ft.clone().sub(sh).normalize(), p = sh.clone().addScaledVector(d, t + .012); F.ball([p.x + s * .078, p.y, p.z + .012], [.008, .014, .014], IRON, C, { seg: 7 }); }
    const yaw = s * .16, FW: W = [['foot' + S, 1]], put = (x: number, y: number, z: number) => V(ft.x + x * Math.cos(yaw) + z * Math.sin(yaw), y, ft.z + z * Math.cos(yaw) - x * Math.sin(yaw)), wd = (v: number) => .05 + .014 * bell(v, .66, .22) - .006 * bell(v, .36, .12);
    const shoe = (g: number, y0: number, hh: (v: number) => number, m: Mt) => F.grid((u, v) => { const z = -.082 + v * .33, e = Math.sqrt(Math.max(0, 1 - Math.max(0, (v - .78) / .22) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (.12 - v) / .12) ** 2)), a = (u - .5) * PI; return put(Math.sin(a) * (wd(v) + g) * e, y0 + Math.cos(a) ** .7 * hh(v) * Math.max(.25, e), z); }, 18, 16, false, m, FW, { shade: (_u, v) => .95 + .12 * Math.sin(v * 40) * bell(v, .5, .14) });
    F.ball([ft.x, .11, ft.z - .012], [.06, .1, .064], DK, [['foot' + S, .7], ['shin' + S, .3]], { seg: 16 }); shoe(0, .022, v => .038 + .1 * sm(.62, .2, v) + .012 * bell(v, .82, .12), DK); shoe(.005, .0, () => .02, [0x1a120c, 0, .8, 3]); F.turn(put(0, .135, .012), put(0, .02, -.035), [[.004, .06], [.012, .066], [.026, .066], [.034, .06]], LD, FW, { seg: 18, k: 1.15 });
  }
  return F;
}
/** 가죽 투구: 가죽판을 쇠 띠로 묶은 둥근 투구, 코 가리개, 볼 가리개, 아래로 사슬(맨 처음 옷은 천 두건 위에 가죽 모자) */
function helmet(F: Forge, k: ArmorLook, IRON: Mt, L: Mt, DK: Mt, MAIL: Mt, COWL: Mt, bare: boolean) {
  F.ball([0, 1.995, hc], [.1, .125, .116], [0x070606, 0, 1, 5], H, { seg: 10 });
  const veil: Mt = bare ? COWL : MAIL, vw: W = p => { const t = sm(1.82, 1.92, p.y); return [['head', t], ['chest', 1 - t]]; };
  F.turn(...up(0, hc), [[1.8, .165], [1.835, .15], [1.88, .124], [1.93, .118], [1.972, .1195]], veil, vw, { k: 1.12, seg: 36, f: (th, y) => 1 + .025 * Math.sin(th * 8) * sm(1.93, 1.82, y) + .05 * bell(th, 0, .35) * bell(y, 1.955, .04), shade: (u, v) => .8 + .2 * Math.sin((u * 2 - 1) * PI * 8) * (1 - v) });
  F.turn(...up(0, hc), [[1.965, .1195], [2.045, .124]], veil, H, { k: 1.12, seg: 26, arc: [.92, PI * 2 - .92] });   // 눈 자리만 트임
  const D: [number, number][] = [[2.036, .13], [2.07, .13], [2.105, .12], [2.14, .1], [2.168, .07], [2.185, .036], [2.19, .001]], dome = (th: number, y: number, o = 0) => { let i = 0; while (i < D.length - 2 && y > D[i + 1][0]) i++; const t = Math.min(1, (y - D[i][0]) / (D[i + 1][0] - D[i][0])), r = D[i][1] + (D[i + 1][1] - D[i][1]) * t + o; return V(Math.sin(th) * r, y + o * .4, hc + Math.cos(th) * r * 1.13); };
  F.turn(...up(0, hc), D, L, H, { k: 1.13, seg: 40, f: th => 1 + .012 * Math.cos(th * 4), shade: (u, v) => .74 + .26 * Math.abs(Math.sin((u * 2 - 1) * PI * 2)) ** .5 - .08 * v });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; F.tube([2.05, 2.09, 2.125, 2.155, 2.178, 2.193].map((y, j) => j === 5 ? V(0, 2.197, hc) : dome(a, y, .003)), u => .0095 - .002 * u, IRON, H, 14, 6, false, 1.9); for (const y of [2.095, 2.145]) F.ball(dome(a, y, .012).toArray() as V3, [.0055, .0055, .0055], IRON, H, { seg: 6 }); }
  F.turn(...up(0, hc), [[2.03, .128], [2.034, .1355], [2.068, .1365], [2.073, .129]], IRON, H, { k: 1.13, seg: 40 }); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * PI * 2; F.ball([Math.sin(a) * .138, 2.051, hc + Math.cos(a) * .156], [.0058, .0058, .0058], DK, H, { seg: 6 }); }
  F.ball([0, 2.196, hc], [.017, .012, .017], IRON, H, { seg: 10 });
  if (!bare) F.tube([V(0, 2.045, hc + .158), V(0, 2.0, hc + .156), V(0, 1.95, hc + .152)], u => .0105 + .005 * Math.sin(u * PI * .8), IRON, H, 10, 6, false, .55);
  for (const s of [1, -1]) {   // 볼 가리개와 턱끈
    F.grid((u, v) => { const a = s * (.86 + u * .78 - v * .1 * (1 - u)), w = 1 - v * .28, r = .1295 - .004 * v; const th = s * 1.27 + (a - s * 1.27) * w; return V(Math.sin(th) * r, 2.04 - v * .135, hc + Math.cos(th) * r * 1.13); }, 9, 8, false, L, H, { out: V(s, 0, .4), shade: (u, v) => .9 - .22 * Math.abs(u * 2 - 1) ** 4 - .12 * v });
    F.tube([[.86, 0], [.93, .5], [1.0, 1], [1.27, 1.06], [1.54, 1], [1.64, 0]].map(([a, v]) => { const r = .131 - .004 * v; return V(Math.sin(s * a) * r, 2.04 - v * .135, hc + Math.cos(a) * r * 1.13); }), () => .0055, IRON, H, 22, 5); F.ball([s * .128, 1.985, hc + .04], [.006, .011, .011], IRON, H, { seg: 8 });
  }
}
