// 코드로만 만든 기사(기본 주인공 몸, v67): 판금 조각을 뼈에 묶어 한 몸으로 합침. 관절 자리는 변환 기사와 같아 기사 동작을 그대로 씀.
// 방패·칼은 따로(대검이면 방패를 숨김). 앞 +Z, 오른손 -X.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chain, NOISE, BUMP } from './see3d.ts';

export type V3 = [number, number, number]; export type W = [string, number][] | ((p: THREE.Vector3) => [string, number][]);
/** 뼈: [이름, 부모, 자리] (knight_lo.glb 의 쉴 때 관절 자리를 좌우 대칭으로) */
export const KBONES: [string, string, ...V3][] = [
  ['hips', 'rig', 0, 1.347, 0], ['spine', 'hips', 0, 1.464, 0], ['chest', 'spine', 0, 1.669, 0], ['head', 'chest', 0, 1.882, 0],
  ...(['L', 'R'] as const).flatMap(s => { const k = s === 'L' ? 1 : -1; return [
    ['uarm' + s, 'chest', k * .282, 1.752, 0], ['farm' + s, 'uarm' + s, k * .347, 1.473, 0], ['hand' + s, 'farm' + s, k * .39, 1.146, .05],
    ['thigh' + s, 'hips', k * .119, 1.355, .005], ['shin' + s, 'thigh' + s, k * .213, .727, .076], ['foot' + s, 'shin' + s, k * .284, .157, .068]] as [string, string, ...V3][]; }),
];
export const J = Object.fromEntries(KBONES.map(b => [b[0], new THREE.Vector3(b[2], b[3], b[4])])), BI = new Map(KBONES.map((b, i) => [b[0], i]));
/** 뼈 이름 → 번호. 등록 안 된 이름을 0번 뼈로 조용히 넘기지 않고 멈춤 */
export const bone = (n: string) => { const i = BI.get(n); if (i === undefined) throw new Error('없는 뼈 ' + n); return i; };
/** 재질: [색, 금속, 거칢, 종류]. 종류 0 강철 1 금 2 천 3 가죽·사슬 4 깃털 5 어둠 6 문장(방패·앞천) 7 불씨(스스로 빛) 8 새긴 빛 9 보석 10 불길 11 빛이 도는 띠(검, sword3d) */
export type Mt = [number, number, number, number];
export const STEEL: Mt = [0xb4bac4, .62, .42, 0], DARKST: Mt = [0x7a818d, .62, .48, 0], GOLD: Mt = [0xb88a3c, .7, .42, 1], CLOTH: Mt = [0x24396c, 0, .85, 2], MAIL: Mt = [0x3a3d44, .7, .55, 3], LEATHER: Mt = [0x3c281a, 0, .75, 3], PLUME: Mt = [0x2a3d70, 0, .8, 4], BLACK: Mt = [0x050506, 0, 1, 5], CREST: Mt = [0x1e3264, .1, .6, 6], ASH: Mt = [0x7c7d84, .6, .5, 0], EMBER: Mt = [0xff6a1a, 0, .5, 7];
export const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2)), v3 = (a: V3) => new THREE.Vector3(...a);

export class Forge {
  L: THREE.BufferGeometry[] = [];
  /** 촘촘함(1 = 주인공). 많이 나오는 몬스터는 낮춤 */
  private d: number;
  /** 테두리 기본 재질 */
  gold: Mt = GOLD;
  /** 지은 점을 다른 몸으로 옮김(231 여자 몸, fem3d) */
  map?: (p: THREE.Vector3, w: [string, number][]) => THREE.Vector3;
  constructor(d = 1) { this.d = d; }
  /** 매끈한 곡면(격자) 하나. wrap: 옆으로 이어짐. shade: 겹친 자리 그늘(u 가로, v 세로 0~1) */
  grid(f: (u: number, v: number) => THREE.Vector3, nu: number, nv: number, wrap: boolean, m: Mt, w: W, o: { shade?: (u: number, v: number) => number; sway?: (u: number, v: number) => number; q?: (u: number, v: number) => [number, number]; out?: THREE.Vector3 } = {}) {
    if (this.d < 1) { nu = Math.max(Math.min(nu, wrap ? 5 : 2), Math.round(nu * this.d)); nv = Math.max(Math.min(nv, 3), Math.round(nv * this.d)); }
    const cu = wrap ? nu : nu + 1, P: number[] = [], C: number[] = [], M: number[] = [], Q: number[] = [], SI: number[] = [], SW: number[] = [], I: number[] = [], c = new THREE.Color(m[0]), mid = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v), s = o.shade?.(u, v) ?? 1, q = o.q?.(u, v) ?? [0, 0], ws = typeof w === 'function' ? w(p) : w; this.map?.(p, ws); mid.add(p); P.push(p.x, p.y, p.z); C.push(c.r * s, c.g * s, c.b * s); M.push(m[1], m[2], m[3], o.sway?.(u, v) ?? 0); Q.push(...q);
      for (let k = 0; k < 4; k++) { SI.push(ws[k] ? bone(ws[k][0]) : 0); SW.push(ws[k]?.[1] ?? 0); }
    }
    mid.divideScalar(cu * (nv + 1));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * cu + i, b = j * cu + (i + 1) % cu, d = a + cu, e = b + cu; I.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const N = g.attributes.normal; let s = 0; for (let i = 0; i < N.count; i++) { const n = new THREE.Vector3().fromBufferAttribute(N, i); s += o.out ? n.dot(o.out) : n.dot(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(mid)); }
    if (s < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
    g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 4)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); this.L.push(g);
  }
  /** 축 A→B 둘레로 돌린 판. prof: [축 위치(m), 반지름][], θ 0 = 앞. k: 앞뒤 눌림, f: 모양 고치기, arc: 덮는 각(없으면 한 바퀴), rim: 끝에 두를 금테(0 처음, 1 끝) */
  turn(A: THREE.Vector3, B: THREE.Vector3, prof: [number, number][], m: Mt, w: W, o: { k?: number; f?: (th: number, t: number) => number; arc?: [number, number]; seg?: number; rim?: number[]; rimM?: Mt; rw?: number; lap?: boolean; fw?: THREE.Vector3; shade?: (u: number, v: number) => number } = {}) {
    const y = B.clone().sub(A).normalize(), z = (o.fw ?? new THREE.Vector3(0, 0, 1)).clone(); z.addScaledVector(y, -z.dot(y)).normalize(); const x = y.clone().cross(z), k = o.k ?? 1, seg = o.seg ?? 24, a0 = o.arc?.[0] ?? -Math.PI, a1 = o.arc?.[1] ?? Math.PI;
    const at = (th: number, t: number, r: number) => { const q = r * (o.f?.(th, t) ?? 1); return A.clone().addScaledVector(y, t).addScaledVector(x, Math.sin(th) * q).addScaledVector(z, Math.cos(th) * q * k); };
    const n = prof.length - 1, S = (v: number): [number, number] => { const i = Math.min(n - 1, Math.floor(v * n + 1e-6)), t = v * n - i; return [prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t]; };
    this.grid((u, v) => { const [t, r] = S(v); return at(a0 + (a1 - a0) * u, t, r); }, seg, n, !o.arc, m, w, o.shade ? { shade: o.shade } : o.lap ? { shade: (_u, v) => .45 + .55 * sm(0, .55, v) } : {});
    const rw = o.rw ?? .007;
    for (const e of o.rim ?? []) { const [t, r] = S(e); const ring: [number, number][] = []; const rn = this.d < .5 ? 2 : 5; for (let i = 0; i <= rn; i++) { const a = i / rn * Math.PI; ring.push([t - Math.cos(a) * rw * 1.3, r + .001 + Math.sin(a) * rw]); } this.turn(A, B, ring, o.rimM ?? this.gold, w, { ...o, rim: undefined, lap: false, shade: undefined }); }
    if (o.arc && o.rim) for (const th of o.arc) this.tube(Array.from({ length: 7 }, (_, i) => { const [t, r] = S(i / 6); return at(th, t, r); }), () => rw, o.rimM ?? this.gold, w, 6);
  }
  tube(P: THREE.Vector3[], r: (u: number) => number, m: Mt, w: W, n = 10, rs = 6, closed = false, flat = 1) {
    const c = new THREE.CatmullRomCurve3(P, closed), F = c.computeFrenetFrames(n, closed);
    this.grid((u, v) => { const i = Math.round(v * n), a = u * Math.PI * 2, q = r(v); return c.getPointAt(Math.min(1, v)).addScaledVector(F.normals[i], Math.cos(a) * q).addScaledVector(F.binormals[i], Math.sin(a) * q * flat); }, rs, n, true, m, w);
  }
  ball(c: V3, r: V3, m: Mt, w: W, o: { rot?: V3; seg?: number; top?: number; f?: (d: THREE.Vector3) => number } = {}) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), seg = o.seg ?? 14;
    this.grid((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * (o.top ?? 1), d = new THREE.Vector3(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)), k = o.f?.(d) ?? 1; return d.multiply(v3(r)).multiplyScalar(k).applyQuaternion(q).add(v3(c)); }, seg, Math.max(4, Math.round(seg * .6 * (o.top ?? 1))), true, m, w);
  }
  done() { const g = mergeGeometries(this.L)!; for (const k of this.L) k.dispose(); return g; }
}

/** 부위마다의 재질(갑옷에 따라 바뀜, armor3d) */
export interface Pal { chest: Mt; sho: Mt; arm: Mt; leg: Mt; dark: Mt; trim: Mt; cloth: Mt; mail: Mt; leather: Mt; plume: Mt; crest: Mt; ash: Mt }
export const PAL: Pal = { chest: STEEL, sho: STEEL, arm: STEEL, leg: STEEL, dark: DARKST, trim: GOLD, cloth: CLOTH, mail: MAIL, leather: LEATHER, plume: PLUME, crest: CREST, ash: ASH };
/** 쥔 주먹(손가락 네 개와 엄지). a 손등과 엇갈린 손가락, b 나머지 */
export function fist(F: Forge, k: number, DARKST: Mt, STEEL: Mt) {
    const s = k > 0 ? 'L' : 'R', ha = J['hand' + s], fd = ha.clone().sub(J['farm' + s]).normalize(), HW: W = [['hand' + s, 1]];
    const pc = ha.clone().addScaledVector(fd, .052), gx = GRIP[s]; F.ball([pc.x + k * .012, pc.y + .012, pc.z], [.03, .056, .046], DARKST, HW, { seg: 12 });
    { const a1 = fd.clone().addScaledVector(gx, -fd.dot(gx)).normalize(), b1 = gx.clone().cross(a1); for (let i = 0; i < 4; i++) { const c = pc.clone().addScaledVector(gx, (i - 1.5) * .024).addScaledVector(a1, .012), P: THREE.Vector3[] = []; for (let j = 0; j <= 6; j++) { const q = -2.3 + j * .8; P.push(c.clone().addScaledVector(a1, Math.cos(q) * .032).addScaledVector(b1, Math.sin(q) * .032)); } F.tube(P, u => .0135 - .003 * Math.abs(u - .5), i % 2 ? STEEL : DARKST, HW, 10, 6); } const c = pc.clone().addScaledVector(gx, .045); F.tube([c.clone().addScaledVector(b1, -.03), c.clone().addScaledVector(a1, .02).addScaledVector(b1, -.02), c.clone().addScaledVector(a1, .036).addScaledVector(b1, .012)], () => .013, STEEL, HW, 6, 6); }
}
/** 판금 몸. o: 투구와 덧붙일 것을 바꿔 다른 기사로(dknight3d·armor3d), d 는 촘촘함. pal 재질, form 가죽·사슬이면 판금 조각을 덜어 냄 */
export function plateBody(o: { d?: number; head: (F: Forge) => void; extra?: (F: Forge) => void; pal?: Pal; form?: 'plate' | 'mail' | 'leather' }) {
  const M = o.pal ?? PAL, full = (o.form ?? 'plate') === 'plate', DARKST = M.dark, GOLD = M.trim, CLOTH = M.cloth, MAIL = M.mail, LEATHER = M.leather, CREST = M.crest; let STEEL = M.chest;
  const F = new Forge(o.d); F.gold = GOLD; const Y = (y: number, z = 0) => new THREE.Vector3(0, y, z), up = (y: number, z = 0) => [Y(y, z), Y(y + 1, z)] as const;
  const torso: W = p => { const y = p.y; if (y > 1.669) return [['chest', 1]]; if (y > 1.464) { const t = sm(1.464, 1.62, y); return [['chest', t], ['spine', 1 - t]]; } const t = sm(1.32, 1.464, y); return [['spine', t], ['hips', 1 - t]]; };
  // 속옷(사슬)·목
  F.turn(...up(0), [[1.24, .15], [1.33, .155], [1.42, .145], [1.52, .16], [1.64, .18], [1.76, .16], [1.82, .09], [1.9, .066], [1.95, .066]], MAIL, torso, { k: .78 });
  // 가슴판: 가운데 능선과 볼록한 가슴, 허리로 조여듦
  const chest = (th: number, y: number) => 1 + .075 * bell(th, 0, .16) * sm(1.46, 1.6, y) + .05 * (bell(th, .62, .42) + bell(th, -.62, .42)) * bell(y, 1.66, .1);
  F.turn(...up(0), [[1.475, .163], [1.5, .172], [1.55, .19], [1.61, .208], [1.67, .216], [1.73, .212], [1.78, .196], [1.815, .168], [1.835, .14]], STEEL, [['chest', 1]], { k: .8, seg: 40, f: chest, rim: [0, 1] });
  if (full) for (const k of [1, -1]) F.tube([[.055, 1.49, .15], [.1, 1.56, .172], [.15, 1.64, .165], [.168, 1.74, .13]].map(p => new THREE.Vector3(p[0] * k, p[1], p[2])), () => .0055, GOLD, [['chest', 1]], 10, 5);
  // 배 판 2장(허리), 골반 치마판 4장
  for (let i = 0; i < 2; i++) F.turn(...up(0), [[1.5 - i * .045, .163 + i * .001], [1.47 - i * .045, .166 + i * .002], [1.435 - i * .045, .171 + i * .003]], STEEL, [['spine', 1]], { k: .8, seg: 32, lap: true, f: th => 1 + .04 * bell(th, 0, .2) });
  F.turn(...up(0), [[1.405, .172], [1.402, .184], [1.362, .186], [1.358, .174]], LEATHER, [['hips', 1]], { k: .8, seg: 32, rim: [.34, .66], rw: .004 }); F.ball([0, 1.382, .152], [.034, .03, .014], GOLD, [['hips', 1]], { seg: 12 });
  for (let i = 0; i < 4; i++) { const y = 1.375 - i * .042, r = .176 + i * .0135; F.turn(...up(0), [[y, r], [y - .025, r + .01], [y - .056, r + .018]], i % 2 ? DARKST : STEEL, [['hips', 1]], { k: .86, seg: 32, lap: true, rim: i === 3 ? [1] : undefined }); }
  F.turn(...up(0), [[1.24, .185], [1.12, .215], [1.02, .235]], MAIL, p => { const t = .55 * sm(1.24, 1.02, p.y), l = sm(-.1, .1, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; }, { k: .85, seg: 28 });
  // 목가리개
  if (full) F.turn(...up(0, -.005), [[1.80, .185], [1.825, .16], [1.85, .128]], STEEL, [['chest', 1]], { k: .82, seg: 28, lap: true }); F.turn(...up(0, .002), [[1.838, .132], [1.87, .116], [1.9, .113], [1.915, .118]], STEEL, [['chest', 1]], { k: .95, seg: 28, rim: [1] });
  // 투구: 속은 어둡게, 머리통 + 정수리 능선, 이마판, 앞으로 뾰족한 얼굴가리개(사이 틈이 눈구멍)
  o.head(F);

  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], th = J['thigh' + s], sh = J['shin' + s], ft = J['foot' + s], U: W = [['uarm' + s, 1]], A: W = [['farm' + s, 1]], T: W = [['thigh' + s, 1]], C: W = [['shin' + s, 1]], out = new THREE.Vector3(k, 0, 0);
    // 어깨: 큰 덮개 + 아래로 겹친 판 3장, 목 쪽에 세운 깃판
    STEEL = M.sho; const SH: W = [['uarm' + s, .62], ['chest', .38]];
    F.ball([k * .292, 1.752, -.002], [.128, .118, .142], STEEL, SH, { seg: 24, top: .56, rot: [0, 0, -k * .5], f: d => 1 + .05 * bell(d.z, 0, .14) });
    { const c = new THREE.Vector3(k * .292, 1.752, -.002), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -k * .5)), b = Math.PI * .56, P: THREE.Vector3[] = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, d = new THREE.Vector3(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)); P.push(d.multiply(new THREE.Vector3(.129, .119, .143)).applyQuaternion(q).add(c)); } F.tube(P, () => .0075, GOLD, SH, 36, 6, true); }
    const aa = fa.clone().sub(ua).normalize(), A0 = ua.clone().addScaledVector(aa, .02);
    for (let i = 0; i < (full ? 3 : 1); i++) { const t = .05 + i * .036, r = .108 - i * .008; F.turn(A0, fa, [[t, r - .008], [t + .02, r], [t + .05, r + .004]], i % 2 ? STEEL : DARKST, U, { seg: 24, lap: true, k: 1.06, rim: i === 2 ? [1] : undefined, rw: .005 }); }
    if (full) F.turn(new THREE.Vector3(k * .215, 1.79, 0), new THREE.Vector3(k * .19, 2.0, 0), [[0, .1], [.04, .108], [.085, .118]], STEEL, [['chest', .7], ['uarm' + s, .3]], { fw: out, arc: [-.95, .95], seg: 14, rim: [1], rw: .006, k: .55 });
    // 위팔·팔꿈치·아래팔·장갑
    STEEL = M.arm;
    F.turn(ua, fa, [[.05, .062], [.2, .058], [.3, .055]], MAIL, U, { seg: 14 }); F.turn(ua, fa, [[.13, .066], [.17, .07], [.235, .063]], STEEL, U, { seg: 18, rim: [1], rw: .004 });
    const EL: W = [['uarm' + s, .4], ['farm' + s, .6]]; F.ball(fa.toArray() as V3, [.068, .066, .072], STEEL, EL, { seg: 16, f: d => 1 + .12 * bell(d.z, -1, .5) });
    if (full) F.ball([fa.x + k * .058, fa.y, fa.z - .01], [.016, .07, .078], STEEL, EL, { seg: 16, f: d => 1 + .12 * Math.cos(Math.atan2(d.y, d.z) * 6) * (1 - Math.abs(d.x)) }); if (full) F.ball([fa.x + k * .074, fa.y, fa.z - .01], [.01, .018, .018], GOLD, EL, { seg: 10 });
    const fd = ha.clone().sub(fa), fl = fd.length(); fd.normalize(); F.turn(fa, ha, [[.03, .058], [fl, .042]], MAIL, A, { seg: 14 }); F.turn(fa, ha, [[.055, .068], [.1, .073], [.17, .066], [.235, .055], [fl - .06, .052]], STEEL, A, { seg: 22, rim: [0], rw: .005, f: a => 1 + .06 * bell(Math.abs(a), Math.PI / 2, .2) });
    F.turn(fa, ha, [[fl - .12, .068], [fl - .06, .058], [fl - .01, .049]], STEEL, [['farm' + s, .75], ['hand' + s, .25]], { seg: 20, rim: [0], rw: .005 });
    fist(F, k, DARKST, STEEL);
    // 허벅지·무릎·정강이
    STEEL = M.leg;
    const td = sh.clone().sub(th), tl = td.length(); td.normalize(); F.turn(th, sh, [[-.02, .1], [.15, .1], [tl * .6, .082], [tl, .064]], MAIL, T, { seg: 16 });
    F.turn(th, sh, [[.13, .108], [.2, .112], [.32, .104], [.44, .09], [.55, .078]], STEEL, T, { seg: 24, f: a => 1 + .045 * bell(a, 0, .18), rim: [0, 1], rw: .005 });
    if (o.pal && full) F.turn(th.clone().add(new THREE.Vector3(k * .055, .02, .02)), sh, [[-.045, .098], [.02, .121], [.1, .13], [.19, .133]], STEEL, p => { const t = sm(1.33, 1.2, p.y); return [['thigh' + s, .7 + .25 * t], ['hips', .3 - .25 * t]]; }, { arc: k > 0 ? [-.42, 1.5] : [-1.5, .42], seg: 16, rim: [1], k: 1.02 });   // 허벅지 앞 덮개
    const KN: W = [['thigh' + s, .5], ['shin' + s, .5]], kz = sh.z + .022; F.ball([sh.x, sh.y, kz], [.076, .082, .078], STEEL, KN, { seg: 20, f: d => 1 + .16 * bell(d.x, 0, .2) * sm(.2, 1, d.z) });
    if (full) F.ball([sh.x + k * .068, sh.y, sh.z], [.016, .08, .085], STEEL, KN, { seg: 18, f: d => 1 + .13 * Math.cos(Math.atan2(d.y, d.z) * 6) * (1 - Math.abs(d.x)) }); if (full) F.ball([sh.x + k * .086, sh.y, sh.z], [.01, .02, .02], GOLD, KN, { seg: 10 });
    F.turn(sh, ft, [[-.055, .078], [-.03, .083], [.02, .08]], DARKST, C, { arc: [-1.5, 1.5], seg: 14, rim: [0], rw: .004, k: 1.12 }); F.turn(th, sh, [[tl - .115, .08], [tl - .07, .084], [tl - .04, .084]], DARKST, T, { arc: [-1.5, 1.5], seg: 14, k: 1.08 });
    const cl = ft.distanceTo(sh); F.turn(sh, ft, [[.03, .07], [.09, .079], [.17, .084], [.28, .076], [.4, .06], [cl - .05, .053], [cl + .01, .06]], STEEL, C, { seg: 26, f: (a, t) => 1 + .09 * bell(a, 0, .16) + .1 * bell(Math.abs(a), Math.PI, .9) * bell(t, .16, .1), rim: [1], rw: .005 });
    // 쇠구두: 발등으로 겹친 판 5장, 뾰족한 코
    const FW: W = [['foot' + s, 1]], yaw = k * .16, foot = (z0: number, z1: number, r0: number, r1: number, h0: number, h1: number, m: Mt, lap = true) => F.grid((u, v) => { const a = (u - .5) * Math.PI * 1.16, r = r0 + (r1 - r0) * v, h = h0 + (h1 - h0) * v, z = z0 + (z1 - z0) * v, x = Math.sin(a) * r, y = Math.max(.004, .02 + Math.cos(a) * h); return new THREE.Vector3(ft.x + x * Math.cos(yaw) + z * Math.sin(yaw), y, ft.z + z * Math.cos(yaw) - x * Math.sin(yaw)); }, 14, 3, false, m, FW, lap ? { shade: (_u, v) => .5 + .5 * sm(0, .5, v) } : {});
    F.ball([ft.x, .085, ft.z - .03], [.052, .085, .062], STEEL, FW, { seg: 14 }); foot(-.06, .045, .052, .056, .12, .105, STEEL, false); foot(.03, .09, .054, .06, .1, .082, DARKST); foot(.075, .135, .058, .061, .084, .068, STEEL); foot(.12, .18, .06, .057, .07, .054, DARKST); foot(.165, .245, .058, .045, .056, .04, STEEL); F.ball([ft.x + .24 * Math.sin(yaw), .03, ft.z + .24 * Math.cos(yaw)], [.044, .03, .03], STEEL, FW, { seg: 14 });
    F.grid((u, v) => { const z = -.055 + v * .345, w = (.056 * (1 - sm(.6, 1.02, v)) + .006) * (u * 2 - 1); return new THREE.Vector3(ft.x + w * Math.cos(yaw) + z * Math.sin(yaw), .004, ft.z + z * Math.cos(yaw) - w * Math.sin(yaw)); }, 2, 8, false, LEATHER, FW, { out: new THREE.Vector3(0, -1, 0) });
  }
  // 앞천(왕관 문장)과 망토. 아래로 갈수록 두 허벅지를 반씩 따라가고 바람에 흔들림
  const legs = (y0: number, y1: number, top: string, kk: number): W => p => { const t = sm(y0, y1, p.y) * kk, l = sm(-.18, .18, p.x); return [[top, 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; };
  if (o.form !== 'leather') F.grid((u, v) => { const x = (u * 2 - 1) * (.105 + .02 * v), y = 1.36 - v * .62 - .05 * (1 - Math.abs(u * 2 - 1)) * v; return new THREE.Vector3(x, y, .168 + .078 * sm(0, .2, v) + .012 * Math.sin(u * 14) * v - Math.abs(u * 2 - 1) * .02); }, 14, 14, false, CREST, legs(1.34, .75, 'hips', .85), { q: (u, v) => [(u * 2 - 1) * .62, .55 - v * 1.75], sway: (_u, v) => v * v * .35, out: new THREE.Vector3(0, 0, 1) });
  const cape = (u: number, v: number) => { const x = u * 2 - 1, a = x * (1.15 - .25 * v), R = .19 + .15 * v + .02 * Math.sin(x * 9) * v; return new THREE.Vector3(Math.sin(a) * R * (1 + .22 * v), 1.825 - .02 * x * x - v * 1.5 + .03 * Math.abs(x) * v, -.03 - Math.cos(a) * R * (.88 + .08 * v) - .05 * v + .034 * Math.sin(x * 11.5 + 1) * sm(.1, .8, v)); };
  const cw: W = p => { if (p.y > 1.45) { const t = sm(1.75, 1.45, p.y) * .5; return [['chest', 1 - t], ['hips', t]]; } const t = sm(1.45, .5, p.y) * .42; return [['chest', .5 - t * .5], ['hips', .5 - t * .5], ['thighL', t * sm(-.25, .25, p.x)], ['thighR', t * (1 - sm(-.25, .25, p.x))]]; };
  if (full) {
  F.grid(cape, 34, 22, false, CLOTH, cw, { q: (u, v) => [u, 1 - v], sway: (_u, v) => .001 + v * v, out: new THREE.Vector3(0, 0, -1), shade: (u, v) => .72 + .28 * Math.sin((u * 2 - 1) * 11.5 + 1 + Math.PI) * sm(.05, .6, v) });
  for (const k of [1, -1]) { F.tube(Array.from({ length: 13 }, (_, i) => cape(k > 0 ? 1 : 0, i / 12 * .8)), () => .006, GOLD, cw, 24, 5); F.ball([k * .165, 1.815, .055], [.028, .028, .016], GOLD, [['chest', 1]], { seg: 12 }); }
  F.tube([[-.165, 1.812, .062], [-.08, 1.772, .15], [0, 1.762, .172], [.08, 1.772, .15], [.165, 1.812, .062]].map(p => v3(p as V3)), () => .006, GOLD, [['chest', 1]], 18, 6);   // 망토 줄
  }
  o.extra?.(F);
  return F.done();
}
// ── 투구 조각(armor3d 가 골라 씀)
const up = (y: number, z = 0) => [new THREE.Vector3(0, y, z), new THREE.Vector3(0, y + 1, z)] as const;
const H: W = [['head', 1]], hc = .022;
/** 얼굴가리개 투구(속은 어둡게) */
export function visorHelm(F: Forge, M: Pal) {
  const STEEL = M.sho, DARKST = M.dark, GOLD = M.trim;
  F.ball([0, 2.005, hc], [.104, .128, .122], BLACK, H, { seg: 14 });
  const ridge = (th: number, y: number) => 1 + (.05 * bell(Math.abs(th), Math.PI, .16) + .05 * bell(th, 0, .1)) * sm(1.98, 2.1, y);
  F.turn(...up(0, hc), [[1.885, .108], [1.93, .113], [1.98, .121], [2.03, .124]], STEEL, H, { k: 1.12, seg: 26, arc: [1.25, Math.PI * 2 - 1.25] });
  F.turn(...up(0, hc), [[2.03, .124], [2.065, .121], [2.1, .108], [2.13, .085], [2.15, .052], [2.158, .022], [2.16, .001]], STEEL, H, { k: 1.12, seg: 36, f: ridge });
  F.turn(...up(0, hc), [[2.032, .128], [2.04, .131], [2.066, .13], [2.085, .122]], DARKST, H, { k: 1.13, seg: 24, arc: [-1.45, 1.45], rim: [0], rw: .005, f: th => 1 + .06 * bell(th, 0, .3) });
  F.turn(...up(0, hc), [[1.872, .1], [1.885, .108], [1.92, .118], [1.955, .124], [1.985, .127], [2.012, .13]], STEEL, H, { k: 1.12, seg: 30, arc: [-1.4, 1.4], rim: [0, 1], rw: .005, f: (th, y) => 1 + .3 * bell(th, 0, .42) * bell(y, 1.955, .055) + .04 * bell(th, 0, .4) });
  for (const k of [1, -1]) {
    for (let i = 0; i < 4; i++) { const th = k * (.34 + i * .14), R = (y: number) => (.118 + .0086 * sm(1.92, 1.985, y)) * (1 + .3 * bell(th, 0, .42) * bell(y, 1.955, .055) + .04 * bell(th, 0, .4)); F.tube([1.922, 1.945, 1.968].map(y => new THREE.Vector3(Math.sin(th) * R(y), y, hc + Math.cos(th) * R(y) * 1.12)), () => .0042, BLACK, H, 4, 5); }
    F.ball([k * .128, 2.018, hc + .012], [.012, .024, .024], GOLD, H, { seg: 10 });   // 가리개 경첩
  }
}
/** 잿빛 왕관(살 9개, 앞에 불씨) */
export function ashCrown(F: Forge, M: Pal) {
  const ASH = M.ash;
  // 잿빛 왕관: 투구에 두른 검게 그을린 테와 뾰족한 살 9개(하나는 부러짐), 앞에 꺼지지 않은 불씨
  F.turn(...up(0, hc), [[2.07, .1285], [2.074, .134], [2.1, .1335], [2.104, .124]], ASH, H, { k: 1.13, seg: 36, rim: [.34, .66], rw: .0035 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, h = i === 7 ? .026 : i % 2 ? .07 : i ? .095 : .122, w = .04; F.grid((u, v) => { const t = i === 7 ? 1 - v * .35 : (1 - v) ** 1.25, th = a + (u - .5) * 2 * w / .13 * t, r = .1325 + v * v * h * .3 + (i === 7 ? .006 * u : 0); return new THREE.Vector3(Math.sin(th) * r, 2.098 + v * h + (i === 7 ? Math.abs(u - .4) * .02 * v : 0), hc + Math.cos(th) * r * 1.13); }, 4, 5, false, ASH, H, { out: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)) }); }
  F.ball([0, 2.112, hc + .154], [.011, .017, .009], EMBER, H, { seg: 10 });
}
/** 정수리 능선과 뒤로 흐르는 깃털 */
export function plume(F: Forge, M: Pal) {
  const GOLD = M.trim, PLUME = M.plume;
  // 정수리 금 능선과 뒤로 흐르는 깃털
  F.tube([[0, 2.115, .1], [0, 2.168, .04], [0, 2.168, -.03], [0, 2.11, -.092], [0, 2.03, -.118]].map(p => v3(p as V3)), u => .009 - .003 * Math.abs(u - .5), GOLD, H, 14, 6);
  for (let i = 0; i < 11; i++) { const s = (i - 5) / 5, a = Math.abs(s), l = 1 - a * .3; F.tube([[s * .012, 2.165, -.012], [s * .03, 2.25 - a * .02, -.07], [s * .055, 2.24 - a * .03, -.17 * l], [s * .075, 2.1, -.26 * l], [s * .07, 1.93 + a * .05, -.27 * l], [s * .06, 1.8 + a * .1, -.24 * l]].map(p => v3(p as V3)), u => .006 + .02 * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** .8, PLUME, p => { const t = sm(2.05, 1.8, p.y) * .4; return [['head', 1 - t], ['chest', t]]; }, 14, 6); }
}
/** 손에 쥔 것의 축(쉴 때). 오른손은 변환 기사의 칼 방향, 왼손은 거울 */
export const GRIP: Record<string, THREE.Vector3> = { R: new THREE.Vector3(-.426, -.584, -.69).normalize(), L: new THREE.Vector3(.2, .35, .9).normalize() };
export const PALM = .052;

let GS: THREE.BufferGeometry | null = null;
/** 기사 뼈대에 몸 하나를 묶음(다른 코드 모델도 씀: wraith3d) */
export function rigOf(g: THREE.BufferGeometry, name: string, BO = KBONES): THREE.Group {
  const J = Object.fromEntries(BO.map(b => [b[0], new THREE.Vector3(b[2], b[3], b[4])]));
  const root = new THREE.Group(), rig = new THREE.Object3D(); rig.name = 'rig'; root.add(rig); const B = new Map<string, THREE.Object3D>([['rig', rig]]), bones: THREE.Bone[] = [];
  for (const [n, p] of BO) { const b = new THREE.Bone(); b.name = n; b.position.copy(J[n]).sub(J[p] ?? new THREE.Vector3()); B.get(p)!.add(b); B.set(n, b); bones.push(b); }
  const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); m.name = name; rig.add(m); root.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); return root;
}
/** 방패(왼 아래팔 뼈 좌표): 위가 넓고 아래가 뾰족한 볼록 방패, 금테와 왕관 문장 */
export function shieldGeo(d = 1, M?: Pal) {
  if (GS && d === 1 && !M) return GS; const { trim: GOLD, crest: CREST, sho: STEEL, leather: LEATHER } = M ?? PAL, F = new Forge(d), n = new THREE.Vector3(.944, .18, .274).normalize(), y = new THREE.Vector3(0, .62, .78); y.addScaledVector(n, -y.dot(n)).normalize(); const x = y.clone().cross(n), c = new THREE.Vector3(.462, 1.33, .02).sub(J.farmL), W0: W = [['farmL', 1]];
  const hw = (v: number) => .255 * (v < .36 ? 1 - .03 * Math.cos(v / .36 * Math.PI) : 1.03 * Math.sqrt(Math.max(0, 1 - ((v - .36) / .64) ** 2.1))), at = (u: number, v: number, d: number) => { const a = u * hw(v), b = .3 - v * .71 + .03 * u * u * (1 - v) ; return c.clone().addScaledVector(x, a).addScaledVector(y, b).addScaledVector(n, .075 * (1 - (a / .29) ** 2) + d + .02 * bell(a, 0, .03)); };
  const q = (u: number, v: number): [number, number] => [u * hw(v) / .255 * .74, (.3 - v * .71) / .255 * .74 + .1];
  F.grid((u, v) => at(u * 2 - 1, v * .995, 0), 22, 24, false, CREST, W0, { q: (u, v) => q(u * 2 - 1, v), out: n }); F.grid((u, v) => at((u * 2 - 1) * .985, v * .99, -.016), 10, 12, false, LEATHER, W0, { out: n.clone().negate() });
  const P: THREE.Vector3[] = []; for (let i = 0; i <= 8; i++) P.push(at(-1 + i / 4, 0, -.006)); for (let i = 1; i <= 12; i++) P.push(at(1, i / 12 * .985, -.006)); for (let i = 12; i >= 1; i--) P.push(at(-1, i / 12 * .985, -.006)); F.tube(P, () => .0125, GOLD, W0, 90, 6, true);
  for (const [a, b] of [[-.8, .06], [.8, .06], [-.8, .4], [.8, .4], [0, .93]]) { const p = at(a, b, .008); F.ball(p.toArray() as V3, [.011, .011, .011], STEEL, W0, { seg: 8 }); }
  for (const b of [-.05, .1]) { const o = c.clone().addScaledVector(y, b).addScaledVector(n, .02); F.tube([o.clone().addScaledVector(x, -.09), o.clone().addScaledVector(n, -.12).addScaledVector(x, -.05), o.clone().addScaledVector(n, -.12).addScaledVector(x, .05), o.clone().addScaledVector(x, .09)], () => .009, LEATHER, W0, 12, 5, false, 2); }
  const g = F.done(); if (d === 1 && !M) GS = g; return g;
}
/** 재질: 조각마다 색·금속·거칢, 강철은 긁힘과 두드린 자국, 천은 올, 문장은 왕관. 갑옷 색은 조각에 구워 둠(armor3d) */
/** 지팡이·활의 빛나는 조각: 안에서 천천히 일렁이는 빛(불빛 색이면 속이 노랗게), 가장자리는 어둡게 */
export function gemSkin(m: THREE.MeshStandardMaterial, time: { value: number }) {
  const u = { uKt: time };
  chain(m, 'gem2', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLo = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo; uniform float uKt;' + NOISE).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float n = n3(vLo * vec3(34., 17., 34.) - vec3(0., uKt * .9, 0.)) * .65 + n3(vLo * vec3(90., 45., 90.) - vec3(0., uKt * 1.7, 3.)) * .35, f = abs(dot(normal, normalize(vViewPosition))), h = smoothstep(.38, .72, n) * (.35 + .65 * f);
    vec3 e = emissive, hot = e.r > e.b * 1.6 ? vec3(1., .74, .2) : vec3(1.); diffuseColor.rgb *= .35 + .5 * n; totalEmissiveRadiance = e * (.2 + .8 * f * n) * 1.1 + mix(e, hot, .55) * h * .75; }`);
  });
}
export function knightSkin(m: THREE.MeshStandardMaterial, time: { value: number }, sword = false) {
  const u = { uKt: time };
  chain(m, 'knight2' + (sword ? 's' : ''), s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uKt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if (aM.w > 0.) transformed += aM.w * vec3(sin(uKt * 1.7 + position.y * 4. + position.x * 5.) * .022, 0., sin(uKt * 2.1 + position.y * 5. + position.x * 7.) * .035);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uKt; vec3 kE = vec3(0.); float gH, kMe, kRo;' + NOISE + `
float crown(vec2 q) { float x = abs(q.x), top = -.02 + .34 * max(max(1. - x / .1, 0.) * .95, max(1. - abs(x - .3) / .11, 0.) * .8); float e = fwidth(q.x) + fwidth(q.y), d = min(min(.36 - .1 * smoothstep(.2, -.2, q.y) - x, q.y + .22), max(top, -.02) - q.y); return smoothstep(-e, e, d * 1.2) * (1. - .75 * smoothstep(.03, .015, abs(q.y + .13))); }`)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fn = 1. - smoothstep(.0015, .006, px), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.;
    float a = n3(p * 9.), g = .5; if (fn > 0.) g = mix(.5, n3(p * vec3(260., 40., 260.)), fn);
    if (k < 1.5) { float d = n3(p * 26.), sc = 0., dt = smoothstep(.42, .75, n3(p * 7. + 3.) * .65 + n3(p * 31.) * .35 + smoothstep(.75, 0., p.y) * .16);   // dt 때, sc 칼자국
      { vec3 q = vec3(p.x + p.y * .7, p.y - p.x * .5 + p.z * .6, p.z); float l = abs(n3(q * vec3(1.6, 62., 1.6) + 40.) - .5), m = smoothstep(.6, .68, n3(q * vec3(9., 15., 9.) + 60.)); sc = (1. - smoothstep(.02, .06 + px * 30., l)) * m * fm; } c *= .82 + a * .3 + (g - .5) * .16; ${sword ? 'dt *= .35; sc *= .3;' : ''} float rs = smoothstep(.56, .74, n3(p * 13. + 80.) * .6 + n3(p * 47.) * .4) * dt * (1. - .8 * smoothstep(.15, .45, (max(vC.r, max(vC.g, vC.b)) - min(vC.r, min(vC.g, vC.b))) / max(vC.r, max(vC.g, vC.b)))) * smoothstep(.0, .3, vC.g); c *= 1. - dt * .42; c = mix(c, vec3(.17, .075, .03) * (.7 + g * .7), rs * (k < .5 ? .75 : .25)); kMe *= 1. - max(rs * .8, dt * .35); kRo += dt * .22 + rs * .3; c = mix(c, c * .45, sc * .75); kRo = clamp(kRo + (a - .5) * .26 + sc * .15, .12, 1.); gH = (d - .5) * .0022 * fm - sc * .0010 * fn - rs * .0008 * fm; }
    else if (k < 2.5) { if (vM.w > 0.) { float t = n3(vec3(vQ.x * 38., 0., 3.)) * .6 + n3(vec3(vQ.x * 110., vQ.y * 14., 9.)) * .4; if (vQ.y < .16 * t * t * 1.7 || (vQ.y < .3 && n3(vec3(vQ * vec2(30., 26.), 5.)) > .87)) discard; c *= mix(.5, 1., smoothstep(.0, .3, vQ.y)); c = mix(c, vec3(.09, .075, .06), smoothstep(.5, .75, n3(p * 8.)) * smoothstep(.6, .0, vQ.y) * .8); } float w = sin(p.x * 900.) * sin(p.y * 900.); c *= .8 + a * .4 + w * .08 * fn; gH = w * .0004 * fn; if (vM.y > .91) { float cw = n3(vec3(p.x * 16., p.y * 34. + (p.x + p.z) * 22., p.z * 16.)), dr = smoothstep(.45, .8, n3(p * 11. + 7.)); c *= (.66 + .62 * smoothstep(.2, .8, cw)) * (1. - dr * .3); gH += (cw - .5) * .008 * fm; } }
    else if (k < 3.5 && vM.x < .3) {   // 무두질한 가죽(v90): 잔 알갱이, 접힌 금, 닳아 밝아진 곳과 기름때
      float gr = n3(p * 150.) * .6 + n3(p * 330.) * .4, wr = abs(n3(p * vec3(34., 58., 34.) + 11.) - .5), cr = (1. - smoothstep(.0, .05 + px * 14., wr)) * fm, st = smoothstep(.45, .8, n3(p * 8. + 2.) * .6 + n3(p * 27.) * .4), wo = smoothstep(.55, .78, n3(p * 17. + 30.) * .55 + n3(p * 60.) * .45);
      c *= .74 + a * .42 + (gr - .5) * .34 * fm; c *= 1. - st * .42; c = mix(c, c * 1.55 + vec3(.018, .014, .01), wo * .5); c *= 1. - cr * .26; kRo = clamp(kRo + (gr - .5) * .3 * fm + st * .14 - wo * .1, .3, 1.); gH = (gr - .5) * .0011 * fm - cr * .0007 * fm; }
    else if (k < 3.5) { float w = sin(p.y * 420.) * sin(atan(p.x, p.z) * 60. + step(0., sin(p.y * 210.)) * 3.14); c *= .75 + a * .4 + w * .35 * fm * vM.x; gH = w * .0012 * fm * vM.x; }
    else if (k < 4.5) { float w = n3(p * vec3(170., 30., 90.)); c *= .55 + w * .9; gH = w * .004 * fm; }
    else if (k > 10.5) { float y = vQ.y, f = n3(vec3(p.x * 22., p.y * 7. - uKt * .2, 4.)) * .7 + n3(vec3(p.x * 50., p.y * 22., 9.)) * .3, e = smoothstep(.2, 1., abs(vQ.x)), g = smoothstep(.62, .5, abs(f - .5) * 6.); c = vC * .45; kE = mix(vC, vC.r > vC.b * 1.6 && vC.r > vC.g ? vec3(1., .72, .16) : vec3(1.), .1 + .3 * e) * (.34 + .3 * e + .22 * g * f) * (.8 + .35 * y) * (.94 + .06 * sin(uKt * 2.)); }   // 빛이 도는 띠
    else if (k > 9.5) { float y = vQ.y, x = abs(vQ.x), n = n3(vec3(vQ.x * 4.5 + sin(y * 9. - uKt * 3.) * .35, y * 5. - uKt * 2.2, uKt * .6)) * .62 + n3(vec3(vQ.x * 11., y * 13. - uKt * 4., 5.)) * .38, h = 1.08 - x * 1.12 + (n - .5) * 2.1 - .35 * smoothstep(.8, 1., y) - .3 * smoothstep(.08, 0., y); vec3 fq = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (h < .42 || abs(dot(fq, normalize(vViewPosition))) < .3) discard; float hot = smoothstep(.42, 1.1, h); c = vec3(.02); kE = mix(vec3(.8, .07, .01), vec3(1., .5, .08), hot) * (.75 + hot * .5); }   // 불길(일렁임)
    else if (k > 8.5) { c = vC * .6; kE = vC * .28; }   // 보석
    else if (k > 7.5) { float g8 = smoothstep(.36, .62, n3(vec3(p.x * 150., p.y * 46., 7.)) * .7 + n3(vec3(p.x * 60., p.y * 130., 3.)) * .3); c = mix(vC * .1, vC * .3, g8); kE = vC * (.1 + .72 * g8) * (.85 + .15 * sin(uKt * 2.2 + p.y * 5.)); }   // 새긴 글자처럼 끊어진 빛
    else if (k > 6.5) { c = vec3(.1, .02, 0.); kE = vec3(1., .3, .05) * (.75 + .2 * sin(uKt * 3.)); }
    else if (k > 5.5) { if (vM.w > .02 && vQ.y < -1.2 + .26 * pow(n3(vec3(vQ.x * 13., 0., 1.)) * .6 + n3(vec3(vQ.x * 42., vQ.y * 6., 2.)) * .4, 1.6) * 1.6) discard; vec3 b = vC, wh = vec3(.78, .76, .7), gd = vec3(.86, .52, .1); c = b * (.8 + a * .4); float e = crown(vQ * 1.15 - vec2(0., .1)); 
      c = mix(c, wh * (.8 + a * .3), smoothstep(.06 + fwidth(vQ.y), .06 - fwidth(vQ.y), abs(vQ.y + .26 + (1. - abs(vQ.x)) * .3))); c = mix(c, gd * (.8 + a * .4), e); kMe = mix(kMe, .35, e); kRo = mix(kRo, .38, e); float dt = smoothstep(.4, .75, n3(p * 8. + 5.) * .6 + n3(p * 34.) * .4), l = abs(n3(vec3(p.x + p.y, p.y - p.z * .8, p.z) * vec3(1.5, 44., 1.5) + 20.) - .5), sc = (1. - smoothstep(.02, .06 + px * 24., l)) * smoothstep(.56, .66, n3(p * vec3(8., 12., 8.) + 50.)) * fm * step(vM.w, .02); c *= 1. - dt * .45; c = mix(c, vec3(.32, .31, .3), sc * .6); kRo += dt * .2; gH = e * .002 + (a - .5) * .002 - sc * .001 * fn; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + vec3(.34, .42, .58) * .5 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);   // 가장자리 빛: 밤에도 윤곽이 보이게');
  });
}
