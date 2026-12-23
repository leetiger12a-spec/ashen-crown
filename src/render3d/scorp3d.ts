// 흑요석 전갈(3D v91, 코드로 만든 몬스터 18호): 흑요석 등딱지, 집게발 둘, 다리 여덟, 마디 꼬리와 독침. 동작(걷기·꼬리 찌르기·뒤집혀 쓰러짐)도 코드.
// 재질은 wing3d 의 wildSkin(종류 4 = 틈에서 빛이 새는 등딱지).
import * as THREE from 'three';
import { Forge, rigOf, sm, bell, BI, type KBONES, type Mt, type W } from './knight3d.ts';
import { clip, type Pose } from './beast3d.ts';
import type { MobAct } from './mob3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, T2 = PI * 2, S = Math.sin;
type Bn = typeof KBONES; type P3 = [number, number, number];
const CHIT: Mt = [0xffffff, .12, .24, 4], EDGE: Mt = [0x8c84a4, .15, .22, 4], SOFT: Mt = [0x2a2024, 0, .6, 3], SPIKE: Mt = [0x3c3648, .1, .2, 3], DARK: Mt = [0x050304, 0, .25, 5], LIT: Mt = [0xffffff, 0, .4, 8];
const LR = ['L', 'R'] as const, sg = (s: string) => (s === 'L' ? 1 : -1), Y0 = .4, NT = 6;
/** 꼬리 마디 자리: 뒤로 나가 위로 말려 머리 위까지 */
const TAIL: P3[] = [[0, .43, -.6], [0, .56, -.86], [0, .83, -1.02], [0, 1.14, -1.0], [0, 1.4, -.8], [0, 1.52, -.5]], STING: P3 = [0, 1.5, -.22];
/** 다리 넷: [몸 붙은 z, 발 x, 발 z] */
const LEG: [number, number, number][] = [[.2, .8, .62], [.08, .98, .2], [-.05, .98, -.26], [-.17, .84, -.7]];
const legAt = (k: number, i: number) => { const [z, fx, fz] = LEG[i], a = V(k * .2, Y0 - .02, z), f = V(k * fx, .0, fz), d = f.clone().sub(a); return { a, kn: a.clone().addScaledVector(d, .4).setY(.68 - .03 * i), an: a.clone().addScaledVector(d, .8).setY(.3), f }; };
export const SBONES: Bn = [
  ['hips', 'rig', 0, Y0, -.25], ['spine', 'hips', 0, Y0, -.05], ['chest', 'spine', 0, Y0, .1], ['head', 'chest', 0, Y0 + .02, .34],
  ...TAIL.map((p, i) => ['st' + i, i ? 'st' + (i - 1) : 'hips', ...p]) as Bn, ['stn', 'st' + (NT - 1), ...STING],
  ...LR.flatMap(s => { const k = sg(s); return [['sa' + s, 'chest', k * .16, .38, .36], ['sb' + s, 'sa' + s, k * .48, .52, .52], ['sc' + s, 'sb' + s, k * .5, .46, .86], ['sd' + s, 'sc' + s, k * .47, .47, 1.08], ...LEG.flatMap((_, i) => { const q = legAt(k, i); return [['sl' + i + s, i < 2 ? 'chest' : 'hips', ...q.a.toArray()], ['sm' + i + s, 'sl' + i + s, ...q.kn.toArray()], ['sn' + i + s, 'sm' + i + s, ...q.an.toArray()]]; })] as Bn; }),
];
SBONES.forEach((b, i) => { if (!BI.has(b[0])) BI.set(b[0], i); });
function build(lite: boolean) {
  const F = new Forge(lite ? .66 : 1), one = (n: string): W => [[n, 1]], bw: W = p => { const c = sm(-.12, .06, p.z), h = 1 - sm(-.3, -.12, p.z); return [['chest', c], ['hips', h], ['spine', Math.max(0, 1 - c - h)]]; };
  // 몸통: 머리가슴 방패(가운데 골, 앞이 파임)
  F.grid((u, v) => { const a = (u * 2 - 1) * 1.62, z = -.06 + .5 * v, w = .245 - .055 * v * v + .03 * S(v * PI), notch = .055 * bell(u, .5, .12) * sm(.7, 1, v); return V(S(a) * w, Y0 - .015 + Math.cos(a) * (.155 - .05 * v * v) * (1 - .14 * bell(a, 0, .16)) + .012 * bell(Math.abs(a), .55, .2), z - notch); }, 28, 16, false, CHIT, bw, { out: V(0, 1, 0), shade: (_u, v) => .7 + .3 * sm(0, .15, v) });
  F.grid((u, v) => { const a = (u * 2 - 1) * 1.62, r = 1 - v; return V(S(a) * .2 * r, Y0 - .02 + Math.cos(a) * .105 * r - .02 * v, .44 - .055 * bell(u, .5, .12) * r - .02 * v); }, 20, 4, false, CHIT, bw, { out: V(0, 0, 1) });
  F.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 6 - 1) * 1.5; return V(S(a) * .192, Y0 - .012 + Math.cos(a) * .106, .437 - .055 * bell(i / 12, .5, .12)); }), () => .011, EDGE, bw, 24, 6);
  F.ball([0, Y0 - .06, .1], [.2, .07, .34], SOFT, bw, { seg: 18 });
  // 눈: 가운데 큰 둘, 옆에 작은 셋씩
  F.ball([0, Y0 + .125, .24], [.045, .025, .045], EDGE, bw, { seg: 12 });
  for (const k of [1, -1]) { F.ball([k * .034, Y0 + .144, .254], [.021, .02, .022], DARK, bw, { seg: 12 }); F.ball([k * .04, Y0 + .149, .264], [.013, .012, .013], LIT, bw, { seg: 10 }); for (let i = 0; i < 3; i++) { const z = .425 - i * .032, x = .142 + i * .014; F.ball([k * x, Y0 + .066 + i * .002, z], [.013, .013, .013], LIT, bw, { seg: 8 }); }
    // 위턱(입 앞의 작은 집게)
    F.ball([k * .05, Y0 + .005, .455], [.042, .046, .06], CHIT, one('head'), { seg: 14 }); for (const y of [.018, -.016]) F.tube([V(k * .055, Y0 + y, .49), V(k * .055, Y0 + y * .9, .53), V(k * .028, Y0 + y * .2, .56)], u => .014 * (1 - .9 * u), SPIKE, one('head'), 7, 7);
  }
  // 배: 겹친 마디판 일곱
  for (let i = 0; i < 7; i++) { const z0 = -.03 - i * .078, w = .245 * (1 - .012 * (i - 2) ** 2 * (i > 2 ? 1.35 : .5)) - (i === 6 ? .035 : 0), h = .16 - .008 * Math.max(0, i - 2) ** 1.5; F.grid((u, v) => { const a = (u * 2 - 1) * 1.66, l = 1 - .1 * sm(.75, 1, v) - .06 * (1 - v); return V(S(a) * w * l, Y0 - .02 + Math.cos(a) * h * l + .009 * bell(v, .72, .12), z0 + .035 - .118 * v - .012 * Math.cos(a)); }, 22, 6, false, CHIT, bw, { out: V(0, 1, 0), shade: (_u, v) => .35 + .75 * sm(.1, .45, v) }); for (const x of [-.55, -.2, .2, .55]) { const a = x * 1.5; F.ball([S(a) * w * .98, Y0 - .02 + Math.cos(a) * h * .99, z0 - .055], [.013, .014, .02], EDGE, bw, { seg: 7 }); } }
  F.ball([0, Y0 - .07, -.3], [.2, .06, .3], SOFT, bw, { seg: 16 });
  // 꼬리: 술통 꼴 마디, 등에 모난 마루 둘과 가시
  const J = TAIL.map(p => V(...p)), tipQ = V(...STING); for (let i = 0; i < NT; i++) { const a = J[i], b = i < NT - 1 ? J[i + 1] : tipQ, r = .108 - .0075 * i, d = b.clone().sub(a), L = d.length(), wn = one('st' + i), y = d.clone().normalize(), fw = V(0, 1, 0).cross(V(1, 0, 0)).lengthSq() ? V(1, 0, 0).cross(y).normalize().negate() : V(0, 0, 1);
    const B2 = i < NT - 1 ? b : a.clone().lerp(b, .5), LL = i < NT - 1 ? L : L * .5; F.turn(a, B2, [[-.012, r * .45], [.012, r * .78], [LL * .2, r * .98], [LL * .5, r * 1.04], [LL * .8, r * 1.1], [LL * .94, r * 1.0], [LL + .01, r * .55]], CHIT, wn, { seg: 18, k: .92, fw, f: th => 1 + .1 * bell(Math.abs(th), .62, .14) + .08 * bell(Math.abs(th), 2.2, .16) }); F.ball(a.toArray() as P3, [r * .7, r * .7, r * .7], SOFT, wn, { seg: 10 });
    if (i < NT - 1) for (const k of [1, -1]) for (let j = 0; j < 3; j++) { const p = a.clone().addScaledVector(d, .3 + .28 * j).add(V(k * r * .62, 0, 0)).addScaledVector(fw, r * .92), h = .03 + .02 * j; F.tube([p.clone().addScaledVector(fw, -.012), p.clone().addScaledVector(fw, h * .6).addScaledVector(y, .008), p.clone().addScaledVector(fw, h).addScaledVector(y, .026)], u => .015 * (1 - .93 * u), SPIKE, wn, 5, 6); } }
  // 독주머니와 침: 앞으로 굽음
  const sw = one('stn'); F.ball([0, 1.5, -.27], [.085, .08, .115], CHIT, sw, { seg: 18, f: d => 1 + .1 * bell(d.y, .3, .3) }); F.ball([0, 1.468, -.24], [.05, .045, .07], LIT, sw, { seg: 12 }); F.tube([V(0, 1.515, -.2), V(0, 1.53, -.1), V(0, 1.485, -.01), V(0, 1.38, .03), V(0, 1.3, .015)], u => .043 * (1 - u) ** .8 + .0015, SPIKE, sw, 18, 10);
  for (const s of LR) {
    const k = sg(s), A = V(k * .16, .38, .36), B = V(k * .48, .52, .52), C = V(k * .5, .46, .86), D = V(k * .47, .47, 1.08);
    // 집게발: 팔 마디 둘, 부푼 손, 굳은 손가락과 움직이는 손가락
    const seg = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, w: W, m = CHIT) => { const L = a.distanceTo(b); F.turn(a, b, [[-.01, r0 * .5], [.015, r0 * .85], [L * .25, r0], [L * .6, (r0 + r1) / 2 * 1.06], [L * .88, r1 * 1.12], [L * .97, r1 * .95], [L + .01, r1 * .5]], m, w, { seg: 14, f: th => 1 + .09 * Math.max(0, Math.cos(th * 3)) }); };
    seg(A, B, .06, .07, one('sa' + s)); F.ball(B.toArray() as P3, [.056, .056, .056], SOFT, one('sb' + s), { seg: 10 }); seg(B, C, .07, .078, one('sb' + s)); F.ball(C.toArray() as P3, [.055, .055, .055], SOFT, one('sc' + s), { seg: 10 });
    for (let i = 0; i < 4; i++) { const p = B.clone().lerp(C, .2 + .2 * i).add(V(k * .055, .045, 0)); F.tube([p, p.clone().add(V(k * .02, .022, .006)), p.clone().add(V(k * .034, .044, .02))], u => .013 * (1 - .93 * u), SPIKE, one('sb' + s), 5, 6); }
    const cw = one('sc' + s), dw = one('sd' + s); F.ball([k * .505, .465, 1.0], [.118, .088, .165], CHIT, cw, { seg: 22, f: d => 1 + .07 * bell(d.y, .55, .18) + .05 * bell(Math.abs(d.x), .8, .15) }); F.ball([k * .505, .465, .87], [.07, .062, .05], EDGE, cw, { seg: 12 });
    const jawT = (P: THREE.Vector3[], r: number, w: W, side: number) => { const c = new THREE.CatmullRomCurve3(P); F.tube(P, u => r * (1 - .9 * u ** 1.6) + .002, CHIT, w, 16, 11, false, .8); for (let i = 0; i < 7; i++) { const t = .22 + i * .1, p = c.getPoint(t), q = r * (1 - .9 * t ** 1.6); F.tube([p.clone().add(V(side * q * .7, 0, 0)), p.clone().add(V(side * (q + .008), 0, .004)), p.clone().add(V(side * (q + .02 - .001 * i), 0, .008))], u => .0115 * (1 - .9 * u), EDGE, w, 3, 6); } };
    jawT([V(k * .57, .465, 1.08), V(k * .625, .468, 1.22), V(k * .6, .468, 1.37), V(k * .525, .462, 1.47)], .058, cw, -k); jawT([D.clone().add(V(-k * .012, 0, 0)), V(k * .405, .47, 1.2), V(k * .42, .47, 1.35), V(k * .495, .464, 1.45)], .048, dw, k); F.ball([k * .46, .47, 1.1], [.05, .055, .05], EDGE, dw, { seg: 12 });
    // 다리 여덟: 허벅지, 종아리, 발끝
    LEG.forEach((_, i) => { const q = legAt(k, i), w0 = one('sl' + i + s), w1 = one('sm' + i + s), w2 = one('sn' + i + s); F.ball([q.a.x - k * .01, q.a.y, q.a.z], [.052, .05, .046], SOFT, w0, { seg: 9 }); seg(q.a, q.kn, .043, .04, w0); F.ball(q.kn.toArray() as P3, [.034, .034, .034], EDGE, w1, { seg: 9 }); seg(q.kn, q.an, .037, .025, w1); F.tube([q.an, q.an.clone().lerp(q.f, .5).add(V(k * .012, .02, 0)), q.f.clone().add(V(0, .004, 0))], u => .023 * (1 - .82 * u), SPIKE, w2, 9, 8);
      for (let j = 0; j < 3; j++) { const p = q.kn.clone().lerp(q.an, .25 + .25 * j); F.tube([p.clone().add(V(0, .02, 0)), p.clone().add(V(k * .018, .042, 0)), p.clone().add(V(k * .034, .056, 0))], u => .0075 * (1 - .9 * u), SPIKE, w1, 4, 5); } });
    // 배 밑 빗살판
    for (let i = 0; i < 6; i++) F.tube([V(k * (.05 + i * .02), Y0 - .1, -.04), V(k * (.07 + i * .024), Y0 - .16, -.05), V(k * (.08 + i * .026), Y0 - .2, -.07)], u => .009 * (1 - .7 * u), SOFT, bw, 4, 5);
  }
  return F.done();
}
const G: THREE.BufferGeometry[] = []; export const scorpGeoOf = (lite = false) => G[lite ? 1 : 0] ??= build(lite), scorpBase = () => rigOf(scorpGeoOf(true), 'scorp', SBONES);
const rx = (x: number, y = 0, z = 0): Pose[string] => ({ e: [x, y, z] });
export function scorpClips(): Record<MobAct, THREE.AnimationClip> {
  /** 다리: 네 발씩 번갈아(좌1 우2 좌3 우4) 들어 앞으로 */
  const legs = (P: Pose, t: number, A: number, H: number) => { for (const s of LR) for (let i = 0; i < 4; i++) { const k = sg(s), a = (t + ((i + (s === 'L' ? 0 : 1)) % 2) * .5 + i * .04) * T2, up = Math.max(0, Math.cos(a)); P['sl' + i + s] = { e: [0, -k * A * S(a), k * H * up] }; P['sm' + i + s] = { e: [0, 0, k * -.35 * H * up] }; } };
  const tail = (P: Pose, c: number, w: number, st = 0) => { for (let i = 0; i < NT; i++) P['st' + i] = rx(c, 0, w * (i + 1) * .3); P.stn = rx(st); };
  const arms = (P: Pose, up: number, out: number, open: number, reach = 0) => { for (const s of LR) { const k = sg(s); P['sa' + s] = { e: [-up * .6, k * (out - .35 * reach), k * up * .2] }; P['sb' + s] = { e: [-up * .5, -k * (out * .8 - .55 * reach), 0] }; P['sc' + s] = { e: [up * .5, -k * .1 * out, 0] }; P['sd' + s] = { e: [0, -k * open, 0] }; } };
  const go = (n: string, dur: number, A: number, H: number, speed: number) => clip(n, dur, SBONES, t => { const P: Pose = { hips: { p: [0, .012 * S(t * T2 * 2), 0], e: [.015 * S(t * T2 * 2), .03 * S(t * T2), .02 * S(t * T2)] } }; legs(P, t, A, H); tail(P, .03 * S(t * T2 * 2), .06 * S(t * T2)); arms(P, .25 + .06 * S(t * T2), .12 + .05 * S(t * T2), .25 + .1 * S(t * T2)); return P; }, { speed }, 28);
  return {
    idle: clip('s_idle', 2.6, SBONES, t => { const P: Pose = { hips: { p: [0, .012 * S(t * T2), 0], e: [.012 * S(t * T2), 0, 0] } }; tail(P, .025 * S(t * T2), .1 * S(t * T2), .12 * S(t * T2 * 2)); arms(P, .2 + .07 * S(t * T2 + 1), .1 * S(t * T2), .18 + .22 * bell(t, .25, .05) + .22 * bell(t, .4, .05)); P.head = rx(.06 * S(t * T2 * 3)); return P; }, {}, 40),
    walk: go('s_walk', .72, .24, .32, 1.1), run: go('s_run', .46, .34, .4, 2.6),
    // 공격: 집게로 붙들며 몸을 낮추고 꼬리를 뒤로 젖혔다 머리 위로 내리찍음
    atk: clip('s_atk', .95, SBONES, t => { const b = sm(0, .3, t) * (1 - sm(.36, .5, t)), f = sm(.38, .52, t) * (1 - sm(.66, .97, t)), P: Pose = { hips: { p: [0, .05 * b - .06 * f, .16 * f - .1 * b], e: [-.1 * b + .07 * f, 0, 0] } }; for (let i = 0; i < NT; i++) P['st' + i] = rx(-.17 * b + [0.7, 0.4, 0.1, -0.1, -0.1, -0.4][i] * f); P.stn = rx(-.4 * b + -0.3 * f); arms(P, .2 + .5 * b - .1 * f, .1 + .35 * b, .2 + .45 * b - .15 * f, f); for (const s of LR) for (let i = 0; i < 4; i++) P['sl' + i + s] = { e: [0, sg(s) * (.12 * f - .08 * b), sg(s) * (.1 * f - .06 * b)] }; return P; }, { raise: .24, contact: .53 }, 40),
    // 쓰러짐: 다리가 풀려 배를 깔고 주저앉고, 꼬리가 뒤로 늘어져 옆으로 떨어짐
    die: clip('s_die', 1.2, SBONES, t => { const k = sm(.12, .5, t), n = sm(.28, .72, t), tw = S(t * 44) * bell(t, .6, .15), P: Pose = { hips: { p: [0, .1 * bell(t, .12, .08) - .27 * k, -.08 * k], e: [-.12 * bell(t, .15, .1) + .03 * k, .12 * k, .13 * k] } }; for (let i = 0; i < NT; i++) P['st' + i] = { e: [-.14 * bell(t, .14, .1) + [-.42, -.62, -.62, -.6, -.5, -.3][i] * n, 0, (i < 2 ? .1 : .3) * n + .05 * tw] }; P.stn = rx(-.3 * n, .3 * n); arms(P, .25 * bell(t, .15, .1) - .22 * n + .05 * tw, .35 * k, .45 * k); for (const s of LR) for (let i = 0; i < 4; i++) { const d = sg(s); P['sl' + i + s] = { e: [0, -d * (i - 1.5) * .12 * k, d * (.47 * k + .12 * tw)] }; P['sm' + i + s] = { e: [0, 0, d * (.38 * k + .1 * tw * (i % 2))] }; P['sn' + i + s] = { e: [0, 0, d * -.25 * k] }; } return P; }, { raise: .08, contact: .56 }, 40),
  };
}
