// 여자 기사·군주의 몸(231). 남자 몸(knight3d plateBody)을 줄이거나 칠만 바꾼 것이 아니라 따로 지은 판금: 좁은 어깨, 잘록한 허리에서 벌어지는 골반 판, 꽃잎 허벅지판, 옆이 트인 긴 치마, 두 갈래 망토, 투구 밑으로 나온 머리카락.
// 조각은 남자 뼈 자리에 맞춰 짓고 femMap 이 뼈마다 여자 뼈 자리·굵기로 옮긴다. 그래서 가슴 무늬·어깨 장식·투구(armor3d)를 그대로 함께 쓰고, 팔다리 방향이 거의 같아 동작도 그대로 맞는다.
import * as THREE from 'three';
import { bell, fist, Forge, J, KBONES, sm, v3, type Mt, type Pal, type V3, type W } from './knight3d.ts';

/** 여자 뼈 자리(이름·부모는 KBONES 와 같음). 키 약 0.955배, 어깨 0.79배, 다리는 덜 벌림 */
const FJ: Record<string, V3> = { hips: [0, 1.298, 0], spine: [0, 1.402, 0], chest: [0, 1.584, 0], head: [0, 1.784, 0] };
for (const [s, k] of [['L', 1], ['R', -1]] as const) Object.assign(FJ, { ['uarm' + s]: [k * .222, 1.662, 0], ['farm' + s]: [k * .282, 1.4, 0], ['hand' + s]: [k * .323, 1.096, .046], ['thigh' + s]: [k * .112, 1.304, .004], ['shin' + s]: [k * .185, .698, .07], ['foot' + s]: [k * .243, .15, .064] });
export const FBONES: typeof KBONES = KBONES.map(([n, p]) => [n, p, ...FJ[n]]);
export const FJV = Object.fromEntries(FBONES.map(b => [b[0], new THREE.Vector3(b[2], b[3], b[4])]));
/** 뼈마다 굵기(가로, 앞뒤). 길이는 뼈 자리에서 저절로 */
const GIRTH: Record<string, [number, number]> = { hips: [1.04, 1], spine: [.8, .85], chest: [.82, .87], head: [.89, .9], uarm: [.73, .75], farm: [.76, .77], hand: [.82, .82], thigh: [.88, .9], shin: [.83, .85], foot: [.86, .87] };
const NEXT: Record<string, string> = { uarm: 'farm', farm: 'hand', thigh: 'shin', shin: 'foot' };
const MAPS = new Map(FBONES.map(([n]) => {
  const base = n.replace(/[LR]$/, ''), side = n === base ? '' : n.slice(-1), a = J[n], b = FJV[n], [gx, gz] = GIRTH[base], m = new THREE.Matrix4(), to = NEXT[base];
  if (to) {   // 팔다리: 뼈 방향으로는 길이 비, 둘레는 굵기. 방향이 조금 바뀐 만큼 돌림
    const d0 = J[to + side].clone().sub(a), d1 = FJV[to + side].clone().sub(b), k = d1.length() / d0.length(), y = d0.clone().normalize(), z = new THREE.Vector3(0, 0, 1).addScaledVector(y, -y.z).normalize(), x = y.clone().cross(z), R = new THREE.Matrix4().makeBasis(x, y, z), Q = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(y, d1.normalize()));
    m.copy(Q).multiply(R).multiply(new THREE.Matrix4().makeScale(gx, k, gz)).multiply(R.clone().transpose());
  } else { const up: Record<string, number> = { hips: .89, spine: .888, chest: .94, head: .915, hand: .84, foot: .955 }; m.makeScale(gx, up[base], gz); }
  m.setPosition(b.clone().sub(a.clone().applyMatrix4(m))); return [n, m] as const;
}));
const T = new THREE.Vector3();
/** 남자 뼈 자리에 지은 점 → 여자 몸의 점(묶인 뼈의 옮김을 무게만큼 섞음) */
export function femMap(p: THREE.Vector3, w: [string, number][]) { const o = new THREE.Vector3(); let s = 0; for (const [n, k] of w) { o.addScaledVector(T.copy(p).applyMatrix4(MAPS.get(n)!), k); s += k; } return p.copy(o.multiplyScalar(1 / (s || 1))); }

/** 지은 점을 여자 뼈 자리로 옮기는 틀. Forge(knight3d)는 구워 둔 몬스터 몸의 도장(stamp)에 걸려 있어 고치지 않고 이어받음 */
export class FemForge extends Forge {
  grid(f: (u: number, v: number) => THREE.Vector3, nu: number, nv: number, wrap: boolean, m: Mt, w: W, o: Parameters<Forge['grid']>[6] = {}) { let ws: [string, number][] = []; return super.grid((u, v) => { const p = f(u, v); ws = typeof w === 'function' ? w(p) : w; return femMap(p, ws); }, nu, nv, wrap, m, () => ws, o); }
}

/** 가슴판의 본(높이, 반지름)과 볼록함. chestAt(armor3d)도 이것을 써서 무늬가 겉면에 붙음 */
export const FPR: [number, number][] = [[1.475, .133], [1.51, .141], [1.55, .161], [1.6, .19], [1.65, .207], [1.7, .207], [1.75, .197], [1.795, .175], [1.83, .144]];
export const fchest = (th: number, y: number) => 1 + .1 * (bell(th, .5, .4) + bell(th, -.5, .4)) * bell(y, 1.655, .068) + .02 * bell(th, 0, .1) * sm(1.62, 1.54, y);
/** 촘촘함: 머리카락이 더해진 만큼 몸을 조금 성기게 해 남자 몸보다 무겁지 않게 */
export const FD = .92;
export const HAIR = { knight: 0x8a3816, lord: 0x1c1618 } as const;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), up = (y = 0, z = 0) => [V(0, y, z), V(0, y + 1, z)] as const, PI = Math.PI;
const hairW: W = p => { const t = sm(1.9, 1.74, p.y); return [['head', 1 - t], ['chest', t]]; };
const strand = (F: Forge, P: V3[], r: (u: number) => number, m: Mt, n = 18, flat = 1) => F.tube(P.map(v3), r, m, hairW, n, 5, false, flat);
/** 굵은 머리 다발: 곡선을 따라 납작한 통 하나(결은 골과 그늘로) + 끝에서 갈라지는 가닥. w 옆 너비, t 두께 */
function mane(F: Forge, P: V3[], w: (u: number) => number, t: (u: number) => number, m: Mt, hi: Mt, W0: W, n = 20) {
  const C = new THREE.CatmullRomCurve3(P.map(v3)), fr = (u: number) => { const p = C.getPoint(u), T0 = C.getTangent(u), b = V(1, 0, 0).addScaledVector(T0, -T0.x).normalize(); return [p, b, T0.clone().cross(b)] as const; };
  F.grid((u, v) => { const a = u * PI * 2, [p, b, q] = fr(v), r = 1 + .09 * Math.cos(a * 9 + v * 5) * sm(0, .15, v); return p.addScaledVector(b, Math.cos(a) * w(v) * r + .014 * Math.sin(v * 11) * v).addScaledVector(q, Math.sin(a) * t(v) * r); }, 27, n, true, m, W0, { shade: (u, v) => 1 + .42 * Math.cos(u * PI * 18 + v * 5) * sm(0, .15, v) });
  for (let i = 0; i < 5; i++) { const x = (i - 2) / 2, g = (u: number) => { const v = .55 + u * (.5 - .07 * Math.abs(x)), [p, b, q] = fr(Math.min(1, v)); return p.addScaledVector(b, x * w(Math.min(.8, v)) * (.86 + .3 * u) + .02 * Math.sin(u * 5 + i)).addScaledVector(q, (i % 2 ? -.6 : .6) * t(.6)).add(V(0, -Math.max(0, v - 1) * .5, 0)); }; F.tube([0, .25, .5, .75, 1].map(g), u => .024 * (1 - .92 * sm(.3, 1, u)), i % 2 ? hi : m, W0, 9, 5); }
}
/** 투구를 써도 멀리서 여자로 보이게 하는 머리카락(231). 기사: 뒤통수에서 높이 묶어 허리까지 내려오는 구릿빛 말총과 왼 어깨 앞 땋은 머리, 군주: 망토를 덮고 허리 아래까지 퍼지는 검은 물결 머리(금 고리)와 어깨 앞 다발. fat: 목에 두른 것(두건 천)만큼 바깥으로 */
export function femHair(F: Forge, lord: boolean, fat = 0) {
  const c = lord ? HAIR.lord : HAIR.knight, m: Mt = [c, .08, .52, 4], hi: Mt = [new THREE.Color(c).multiplyScalar(1.5).getHex(), .08, .5, 4], gold: Mt = [0xd8a03c, .7, .36, 1];
  const longW: W = p => { const t = sm(1.98, 1.72, p.y), h = .45 * sm(1.6, 1.1, p.y); return [['head', 1 - t], ['chest', t * (1 - h)], ['hips', t * h]]; };
  const tailW: W = p => { const t = .92 * sm(2.2, 1.3, p.y); return [['head', 1 - t], ['chest', t]]; };   // 고개와 가슴이 서로 다르게 돌아도 꺾이지 않게 길게 나눠 묶음
  if (!lord) {
    const o = fat, C = new THREE.CatmullRomCurve3([[.0, 1.9, -.118 - o], [.07, 1.878, -.13 - o], [.125 + o * .6, 1.865, -.085 - o * .5], [.162 + o, 1.855, .015], [.15 + o * .7, 1.815, .12 + o * .6], [.122, 1.73, .198 + o * .5], [.108, 1.62, .232], [.104, 1.5, .212], [.112, 1.38, .21]].map(p => v3(p as V3))), L = 1.5, N = 60;
    const f = C.computeFrenetFrames(N, false), out = (u: number) => { const p = C.getPointAt(u), n = V(p.x * .7, .15, p.z).normalize(), t = f.tangents[Math.round(u * N)]; n.addScaledVector(t, -n.dot(t)).normalize(); return [p, n, t.clone().cross(n)] as const; }, w = (u: number) => .024 + .019 * sm(0, .2, u) - .014 * sm(.75, 1, u);
    for (let s = 0; s < 3; s++) { const P: THREE.Vector3[] = []; for (let i = 0; i <= N; i++) { const u = i / N, a = u * L * 18 + s * PI * 2 / 3, [p, n, b] = out(u); P.push(p.clone().addScaledVector(b, Math.sin(a) * w(u) * .92).addScaledVector(n, Math.sin(a * 2) * w(u) * .42 + .004)); } F.tube(P, u => w(u) * .74, s === 1 ? hi : m, hairW, 48, 5); }
    { const [p, n, b] = out(1); F.ball(p.toArray() as V3, [.032, .02, .028], gold, hairW, { seg: 10 }); for (let i = 0; i < 5; i++) { const a = (i - 2) * .32, q = p.clone().addScaledVector(b, a * .05); F.tube([q, q.clone().add(V(a * .045, -.05, .004)).addScaledVector(n, .006), q.clone().add(V(a * .03, -.115 + Math.abs(a) * .03, -.004))], u => .016 * (1 - u) + .001, i % 2 ? hi : m, hairW, 6, 5); } }
    // 높이 묶은 말총: 투구 뒤꼭지의 금 고리에서 솟아 망토 바깥으로
    F.tube([[0, 2.06, -.09], [0, 2.115, -.145], [0, 2.135, -.175]].map(p => v3(p as V3)), u => .046 - .006 * u, gold, [['head', 1]], 6, 12);
    mane(F, [[0, 2.115, -.145], [0, 2.17, -.22], [0, 2.13, -.34], [.015, 1.95, -.405], [.03, 1.7, -.41], [.02, 1.45, -.4], [-.02, 1.22, -.42]], u => .036 + .085 * sm(.04, .42, u) - .085 * sm(.7, 1, u), u => .034 + .03 * sm(.04, .3, u) - .046 * sm(.65, 1, u), m, hi, tailW, 24);
  } else {
    // 등으로 흐르는 머리: 속을 채운 한 장과 그 위에 굵은 가닥들. 망토보다 바깥, 허리 아래까지 넓게
    const R = (y: number) => .128 - .022 * sm(1.975, 2.02, y) + .1 * sm(1.93, 1.79, y) + .065 * sm(1.79, 1.2, y) + fat * bell(y, 1.84, .1), at = (a: number, v: number, d = 0) => { const y = 2.03 - v * .93 - .06 * v * Math.cos(a * 2.2), wv = .02 * Math.sin(v * 14 + a * 3) * sm(.15, .5, v), k = 1 - .2 * sm(.7, 1, v), r = R(y) + d + wv * .5; return V(Math.sin(a * k + PI) * r * (1.1 - .04 * v) + wv, y, Math.cos(a * k + PI) * r * 1.04 - .012); };
    F.grid((u, v) => at((u * 2 - 1) * 1.16, v * .97, .004 + .014 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2))), 20, 14, false, m, longW, { out: V(0, 0, -1), shade: (u, v) => .62 + .38 * Math.abs(Math.sin(u * 21 + v * 2.4)) });
    for (let i = 0; i < 11; i++) { const a = (i - 5) / 5 * 1.12, q = i % 3; F.tube(Array.from({ length: 11 }, (_, j) => at(a + .05 * Math.sin(j * .8 + i * 1.7), j / 10 * (1 - .06 * q), .018)), u => (.027 - .003 * q) * (.55 + .45 * Math.sin(PI * Math.min(1, u * .8 + .18))) * (1 - .72 * sm(.8, 1, u)), q === 1 ? hi : m, longW, 16, 5); }
    // 어깨 앞 다발: 귀 뒤에서 나와 어깨를 넘어 가슴 옆으로(투구 앞을 가리지 않음), 끝에 금 고리
    for (const s of [1, -1]) {
      for (const [d, k, q] of [[0, 1, 0], [.026, .9, 1], [-.022, .84, 2]]) strand(F, [[s * .112, 2.0, -.075 - d * .5], [s * (.145 + fat * .5), 1.92, -.06], [s * (.172 + fat * .7), 1.855, .0 + d * .4], [s * (.17 + d * .4 + fat * .4), 1.8, .105 + fat * .4], [s * (.164 + d * .9), 1.71, .185 - q * .004], [s * (.16 + d * .9), 1.6, .212 - q * .005], [s * (.156 + d * .5), 1.6 - .13 * k, .2], [s * (.156 + d * .15), 1.6 - .27 * k, .205]], u => .029 * (1 - .74 * sm(.72, 1, u)) * (.7 + .3 * sm(0, .2, u)), q === 1 ? hi : m, 20, .8);
      F.ball([s * .157, 1.43, .206], [.042, .02, .034], gold, hairW, { seg: 12 });
    }
    F.ball([0, 1.5, -.012 - (R(1.5) + .03) * 1.04], [.075, .024, .026], gold, longW, { seg: 14 });
  }
}
/** 멀리서도 남자의 두 다리와 갈리는 긴 속치마(231): 밝은 천, 앞은 좁게 트이고 뒤로 갈수록 긺. y0 허리, l 앞 길이 */
export function gown(F: Forge, y0 = 1.29, l = .6, r1 = .24) {
  const ov = .2, len = (a: number) => l + .2 * sm(.5, 2.6, Math.abs(a)), W0: W = p => { const t = .66 * sm(1.28, .72, p.y), q = sm(-.14, .14, p.x); return [['hips', 1 - t], ['thighL', t * q], ['thighR', t * (1 - q)]]; };
  const at = (a: number, v: number) => { const r = .165 + r1 * v ** .9 + Math.sin(a * 13) * .02 * sm(.1, 1, v); return V(Math.sin(a) * r * 1.03, y0 - len(a) * v, Math.cos(a) * r * (.88 + .06 * v)); }, th = (u: number) => { const a = (u * 2 - 1) * (PI - ov) + PI; return Math.atan2(Math.sin(a), Math.cos(a)); };
  F.grid((u, v) => at(th(u), v), 60, 9, false, [0xd8ccb0, 0, .9, 2], W0, { out: V(0, 0, -1), shade: (u, v) => .74 + .26 * Math.sin(th(u) * 13) * sm(.05, .6, v) });
  F.tube(Array.from({ length: 60 }, (_, i) => at(th(i / 59), .985)), () => .008, F.gold, W0, 60, 4);
}

/** 여자 판금·사슬 몸. plateBody 와 같은 자리에서 같은 차림표(Pal)를 받음 */
export function femPlate(o: { d?: number; head: (F: Forge) => void; extra?: (F: Forge) => void; pal: Pal; form?: 'plate' | 'mail' | 'leather' }) {
  const M = o.pal, full = (o.form ?? 'plate') === 'plate', DK = M.dark, GOLD = M.trim, MAIL = M.mail, CREST = M.crest, F = new FemForge((o.d ?? 1) * FD); F.gold = GOLD;
  const torso: W = p => { const y = p.y; if (y > 1.669) return [['chest', 1]]; if (y > 1.464) { const t = sm(1.464, 1.62, y); return [['chest', t], ['spine', 1 - t]]; } const t = sm(1.32, 1.464, y); return [['spine', t], ['hips', 1 - t]]; };
  /** 치마·골반: 아래로 갈수록 두 허벅지를 따라감 */
  const skirt = (y0: number, y1: number, k: number): W => p => { const t = k * sm(y0, y1, p.y), l = sm(-.12, .12, p.x); return [['hips', 1 - t], ['thighL', t * l], ['thighR', t * (1 - l)]]; };
  F.turn(...up(), [[1.26, .16], [1.34, .15], [1.41, .132], [1.47, .13], [1.55, .15], [1.65, .172], [1.76, .152], [1.82, .088], [1.9, .062], [1.95, .062]], MAIL, torso, { k: .8 });
  // 가슴판: 가슴에서 부드럽게 둥글고 갈비 아래로 바짝 조임
  F.turn(...up(), FPR, M.chest, torso, { k: .82, seg: 44, f: fchest, rim: [0, 1] });
  if (full) {
    const at = (th: number, y: number, e = .004) => { let i = 0; while (i < FPR.length - 2 && y > FPR[i + 1][0]) i++; const t = (y - FPR[i][0]) / (FPR[i + 1][0] - FPR[i][0]), r = (FPR[i][1] + (FPR[i + 1][1] - FPR[i][1]) * t) * fchest(th, y) + e; return V(Math.sin(th) * r, y, Math.cos(th) * r * .82); };
    for (const s of [1, -1]) F.tube([[1.12, 1.79], [1.16, 1.7], [1.08, 1.61], [.8, 1.545], [.42, 1.51], [.05, 1.488]].map(([a, y]) => at(s * a, y)), () => .005, GOLD, torso, 20, 5);   // 겨드랑이에서 허리 앞으로 도는 테
  }
  // 허리: 좁은 겹판 석 장, 비스듬한 띠
  for (let i = 0; i < 3; i++) F.turn(...up(), [[1.495 - i * .034, .129 + i * .0005], [1.475 - i * .034, .133 + i * .0025], [1.448 - i * .034, .137 + i * .0055]], i % 2 ? DK : M.chest, torso, { k: .84, seg: 32, lap: true, f: th => 1 + .035 * bell(th, 0, .16) });
  F.turn(...up(), [[1.408, .148], [1.404, .161], [1.368, .167], [1.364, .154]], M.leather, [['hips', 1]], { k: .86, seg: 32, rim: [.34, .66], rw: .004, f: th => 1 + .02 * bell(th, 0, .5) }); F.ball([0, 1.384, .146], [.027, .034, .013], GOLD, [['hips', 1]], { seg: 10 });
  // 골반 판: 허리에서 넓게 벌어짐, 맨 아래 장은 꽃잎처럼 뾰족한 끝
  const HP: [number, number, number][] = full ? [[1.375, .16, .188], [1.33, .184, .207], [1.285, .203, .226]] : [[1.375, .16, .195]], hipW = skirt(1.36, 1.1, .55);
  HP.forEach(([y, r0, r1], i) => { const last = full && i === HP.length - 1; F.grid((u, v) => { const th = (u * 2 - 1) * PI, sc = last ? .034 * Math.abs(Math.sin(th * 4)) ** .8 : 0, r = r0 + (r1 - r0) * v ** .8; return V(Math.sin(th) * r * 1.02, y - v * (.06 + sc), Math.cos(th) * r * .88); }, last ? 48 : 30, last ? 4 : 3, true, i % 2 ? DK : M.leg, hipW, { shade: (_u, v) => .5 + .5 * sm(0, .5, v) }); if (last) F.tube(Array.from({ length: 48 }, (_, j) => { const th = j / 48 * PI * 2, r = r1 + .002; return V(Math.sin(th) * r * 1.02, y - .06 - .034 * Math.abs(Math.sin(th * 4)) ** .8, Math.cos(th) * r * .88); }), () => .0055, GOLD, hipW, 64, 4, true); });
  // 치마: 앞 가운데가 트여 다리판이 보이고, 뒤로 갈수록 긺. 사슬 차림은 허벅지까지 오는 사슬 자락
  const ov = full ? .8 : 0, cl: Mt = full ? [new THREE.Color(M.cloth[0]).multiplyScalar(.8).getHex(), 0, .85, 2] : MAIL, len = (th: number) => full ? .38 + .18 * sm(.4, 2.6, Math.abs(th)) : .3; gown(F);
  F.grid((u, v) => { const x = u * 2 - 1, th = x * (PI - ov) + PI, a = Math.atan2(Math.sin(th), Math.cos(th)), fo = Math.sin(a * 11) * .016 * sm(.12, 1, v), r = .175 + (full ? .2 : .15) * v ** (full ? .85 : .6) + fo; return V(Math.sin(a) * r * 1.03, 1.31 - len(a) * v, Math.cos(a) * r * (.86 + .04 * v)); }, full ? 54 : 36, full ? 10 : 6, !full, cl, skirt(1.3, full ? .86 : 1.02, full ? .9 : .7), { shade: (u, v) => { const a = (u * 2 - 1) * (PI - ov) + PI; return .74 + .26 * Math.sin(a * 11) * sm(.05, .6, v); }, ...(full ? { out: V(0, 0, -1) } : {}) });
  if (full) for (const s of [1, -1]) F.tube(Array.from({ length: 12 }, (_, i) => { const v = i / 11, a = s * ov, r = .175 + .2 * v ** .85 + Math.sin(a * 11) * .016 * sm(.12, 1, v); return V(Math.sin(a) * r * 1.03, 1.31 - len(a) * v, Math.cos(a) * r * (.86 + .04 * v)); }), () => .005, GOLD, skirt(1.3, .86, .9), 22, 5);
  // 목가리개: 낮고 좁게
  if (full) F.turn(...up(0, -.003), [[1.8, .172], [1.822, .15], [1.848, .122]], M.chest, [['chest', 1]], { k: .84, seg: 28, lap: true, rim: [0], rw: .005 }); F.turn(...up(0, .002), [[1.838, .125], [1.868, .108], [1.9, .104], [1.912, .11]], M.chest, [['chest', 1]], { k: .95, seg: 26, rim: [1] });
  o.head(F);

  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], th = J['thigh' + s], sh = J['shin' + s], ft = J['foot' + s], U: W = [['uarm' + s, 1]], A: W = [['farm' + s, 1]], TH: W = [['thigh' + s, 1]], C: W = [['shin' + s, 1]];
    // 어깨: 둥근 덮개(장식이 붙는 자리라 크기는 남자와 같은 본) + 끝이 뾰족하게 내려온 깃판 두 장
    const S = M.sho, SH: W = [['uarm' + s, .62], ['chest', .38]], qt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -k * .5)), c = V(k * .292, 1.752, -.002);
    F.ball(c.toArray() as V3, [.128, .118, .142], S, SH, { seg: 24, top: .5, rot: [0, 0, -k * .5], f: d => 1 + .04 * bell(d.z, 0, .14) });
    { const P: THREE.Vector3[] = []; for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; P.push(V(Math.sin(a), 0, Math.cos(a)).multiply(V(.129, .119, .143)).applyQuaternion(qt).add(c)); } F.tube(P, () => .0065, GOLD, SH, 28, 5, true); }
    const aa = fa.clone().sub(ua).normalize(), A0 = ua.clone().addScaledVector(aa, .015);
    for (let i = 0; i < (full ? 2 : 1); i++) { const t = .045 + i * .04, r = .104 - i * .012, y = aa, z = V(0, 0, 1).addScaledVector(y, -y.z).normalize(), x = y.clone().cross(z); F.grid((u, v) => { const a = (u * 2 - 1) * PI, tip = .055 * bell(a, k * -PI / 2, .75), q = r - .006 + .012 * v; return A0.clone().addScaledVector(y, t + v * (.05 + tip)).addScaledVector(x, Math.sin(a) * q).addScaledVector(z, Math.cos(a) * q * 1.06); }, 26, 4, true, i ? S : DK, U, { shade: (_u, v) => .5 + .5 * sm(0, .5, v) }); }
    // 팔: 가는 사슬 소매, 팔꿈치 뒤로 뻗은 깃, 손목에서 나팔처럼 벌어진 장갑
    const m = M.arm; F.turn(ua, fa, [[.05, .06], [.2, .056], [.3, .053]], MAIL, U, { seg: 14 }); F.turn(ua, fa, [[.15, .062], [.19, .067], [.25, .06]], m, U, { seg: 18, rim: [0, 1], rw: .004 });
    const EL: W = [['uarm' + s, .4], ['farm' + s, .6]]; F.ball(fa.toArray() as V3, [.062, .062, .067], m, EL, { seg: 16, f: d => 1 + .1 * bell(d.z, -1, .5) });
    if (full) F.tube([V(fa.x + k * .045, fa.y - .03, fa.z + .03), V(fa.x + k * .066, fa.y + .01, fa.z - .02), V(fa.x + k * .072, fa.y + .055, fa.z - .085)], u => .034 * Math.sin(PI * Math.min(1, .25 + u * .74)) + .001, m, EL, 10, 7, false, .32);
    const fd = ha.clone().sub(fa), fl = fd.length(); F.turn(fa, ha, [[.03, .056], [fl, .04]], MAIL, A, { seg: 14 }); F.turn(fa, ha, [[.055, .064], [.1, .068], [.17, .061], [.235, .051], [fl - .05, .046]], m, A, { seg: 22, rim: [0], rw: .0045 });
    F.turn(fa, ha, [[fl - .165, .085], [fl - .12, .068], [fl - .06, .053], [fl - .01, .046]], DK, [['farm' + s, .8], ['hand' + s, .2]], { seg: 22, rim: [0], rw: .0055, f: (a, t) => 1 + .1 * Math.cos(a * 2) * sm(fl - .08, fl - .16, t) }); fist(F, k, DK, m);
    // 다리: 허벅지 겹판, 위로 뾰족한 무릎, 종아리가 살아 있는 정강이판
    const L = M.leg, tl = sh.distanceTo(th); F.turn(th, sh, [[-.02, .098], [.15, .1], [tl * .6, .08], [tl, .061]], MAIL, TH, { seg: 16 });
    F.turn(th, sh, [[.12, .108], [.2, .112], [.32, .103], [.44, .087], [.55, .074]], L, TH, { seg: 24, f: a => 1 + .035 * bell(a, 0, .16), rim: [0, 1], rw: .005 });
    if (full) {   // 옆 허벅지에 드리운 꽃잎판(치마 겉)
      const PW: W = p => { const t = sm(1.33, 1.1, p.y); return [['thigh' + s, .45 + .5 * t], ['hips', .55 - .5 * t]]; };
      for (const [a0, y0, l, w, m2] of [[k * 1.42, 1.3, .36, .5, L], [k * .88, 1.305, .27, .36, DK]] as [number, number, number, number, Mt][]) { const pt = (u: number, v: number, e = 0) => { const x = u * 2 - 1, wd = w * (v < .45 ? .86 + .14 * Math.sin(v / .45 * PI / 2) : Math.cos((v - .45) / .55 * PI / 2) ** .7 + .012), a = a0 + x * wd * .62, r = .222 + .083 * v ** .8 + .014 * (1 - x * x) + e; return V(Math.sin(a) * r * 1.04, y0 - l * v, Math.cos(a) * r * .9); }; F.grid((u, v) => pt(u, v), 6, 10, false, m2, PW, { out: V(Math.sin(a0), 0, Math.cos(a0)), shade: (u, v) => .82 + .18 * sm(0, .3, v) - .1 * bell(u, .5, .06) }); F.tube([...Array.from({ length: 9 }, (_, i) => pt(0, i / 8, .002)), ...Array.from({ length: 8 }, (_, i) => pt(1, 1 - (i + 1) / 8, .002))], () => .0055, GOLD, PW, 26, 4); }
    }
    const KN: W = [['thigh' + s, .5], ['shin' + s, .5]], kz = sh.z + .02; F.ball([sh.x, sh.y, kz], [.07, .078, .074], L, KN, { seg: 18, f: d => 1 + .14 * bell(d.x, 0, .2) * sm(.2, 1, d.z) });
    F.tube([V(sh.x, sh.y - .05, kz + .062), V(sh.x, sh.y + .03, kz + .087), V(sh.x - k * .006, sh.y + .14, kz + .072)], u => .042 * Math.sin(PI * Math.min(1, .3 + u * .69)) + .001, DK, KN, 10, 8, false, .4);
    const cl2 = ft.distanceTo(sh); F.turn(sh, ft, [[.0, .07], [.06, .073], [.12, .081], [.18, .083], [.28, .07], [.4, .053], [cl2 - .05, .048], [cl2 + .01, .054]], L, C, { seg: 26, f: (a, t) => 1 + .07 * bell(a, 0, .14) + .12 * bell(Math.abs(a), PI, .9) * bell(t, .16, .1), rim: [1], rw: .005 }); F.turn(sh, ft, [[-.02, .078], [.02, .083], [.05, .08]], DK, C, { arc: [-1.7, 1.7], seg: 14, rim: [0], rw: .004, k: 1.06 });
    // 구두: 좁고 뾰족한 코, 낮은 굽
    const FW: W = [['foot' + s, 1]], yaw = k * .13, put = (x: number, y: number, z: number) => V(ft.x + x * Math.cos(yaw) + z * Math.sin(yaw), y, ft.z + z * Math.cos(yaw) - x * Math.sin(yaw)), foot = (z0: number, z1: number, r0: number, r1: number, h0: number, h1: number, mt: Mt, lap = true) => F.grid((u, v) => { const a = (u - .5) * PI * 1.16, r = r0 + (r1 - r0) * v, h = h0 + (h1 - h0) * v; return put(Math.sin(a) * r, Math.max(.004, .02 + Math.cos(a) * h), z0 + (z1 - z0) * v); }, 14, 3, false, mt, FW, lap ? { shade: (_u, v) => .5 + .5 * sm(0, .5, v) } : {});
    F.ball([ft.x, .09, ft.z - .028], [.047, .09, .056], L, FW, { seg: 14 }); foot(-.056, .045, .046, .05, .125, .108, L, false); foot(.03, .092, .048, .053, .102, .08, DK); foot(.078, .145, .052, .052, .082, .062, L); foot(.13, .2, .052, .042, .064, .046, DK); foot(.185, .272, .043, .012, .048, .02, L); F.ball(put(0, .024, .272).toArray() as V3, [.013, .014, .02], L, FW, { seg: 8 });
    F.grid((u, v) => { const z = -.052 + v * .325, w = (.049 * (1 - sm(.5, 1.02, v)) + .005) * (u * 2 - 1), p = put(w, .004, z); return p; }, 2, 8, false, M.leather, FW, { out: V(0, -1, 0) });
  }
  // 앞천: 좁고 길게, 끝이 뾰족
  F.grid((u, v) => { const e = Math.abs(u * 2 - 1), x = (u * 2 - 1) * (.07 + .02 * v), y = 1.355 - v * .7 - .11 * (1 - e) * v; return V(x, y, .164 + (full ? .058 : .085) * sm(0, .09, v) + (full ? .028 : .085) * sm(.05, .3, v) + .05 * v * sm(.2, 1, v) + .008 * Math.sin(u * 12) * v - e * .016); }, 12, 14, false, CREST, skirt(1.33, .8, .5), { q: (u, v) => [(u * 2 - 1) * .5, .55 - v * 1.75], sway: (_u, v) => v * v * .35, out: V(0, 0, 1) });
  if (full) {   // 망토: 어깨 뒤에 좁게 달려 아래로 넓어지고, 가운데가 갈라진 두 갈래
    const cape = (u: number, v: number) => { const x = u * 2 - 1, a = x * (1.02 - .06 * v), R = .185 + .19 * v ** 1.1 + .018 * Math.sin(x * 10) * v, cut = .34 * sm(.34, 0, Math.abs(x)) ** 1.2 * v ** 3; return V(Math.sin(a) * R * (1 + .16 * v), 1.82 - .02 * x * x - v * 1.08 + .1 * Math.abs(x) ** 3 * v + cut, -.028 - Math.cos(a) * R * (.9 + .08 * v) - .05 * v + .03 * Math.sin(x * 12.5 + .4) * sm(.1, .8, v)); };
    const cw: W = p => { if (p.y > 1.45) { const t = sm(1.75, 1.45, p.y) * .5; return [['chest', 1 - t], ['hips', t]]; } const t = sm(1.45, .5, p.y) * .42, l = sm(-.25, .25, p.x); return [['chest', .5 - t * .5], ['hips', .5 - t * .5], ['thighL', t * l], ['thighR', t * (1 - l)]]; };
    F.grid(cape, 34, 18, false, M.cloth, cw, { q: (u, v) => [u, 1 - v], sway: (_u, v) => .001 + v * v, out: V(0, 0, -1), shade: (u, v) => .72 + .28 * Math.sin((u * 2 - 1) * 12.5 + .4 + PI) * sm(.05, .6, v) });
    for (const k of [1, -1]) { F.tube(Array.from({ length: 13 }, (_, i) => cape(k > 0 ? 1 : 0, i / 12 * .8)), () => .0055, GOLD, cw, 18, 4); F.ball([k * .158, 1.808, .05], [.024, .03, .014], GOLD, [['chest', 1]], { seg: 10 }); }
    F.tube([[-.158, 1.805, .056], [-.08, 1.765, .148], [0, 1.752, .17], [.08, 1.765, .148], [.158, 1.805, .056]].map(p => v3(p as V3)), () => .005, GOLD, [['chest', 1]], 18, 5);
  }
  o.extra?.(F); return F.done();
}
