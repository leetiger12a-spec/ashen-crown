// 주인공 얼굴(3D v81): 이마·눈자리·코·입술·턱을 거리장(SDF) 하나로 녹여 붙여 조각한 실사 비율 머리. 치수는 성인 남자 실측 비율(m).
// 달걀 머리에 코·눈꺼풀을 따로 붙이던 방식(folkbody3d skull)은 뺨이 밋밋하고 이음매가 보여 주인공에게는 쓰지 않음.
import * as THREE from 'three';
import { bell, sm, type Forge, type Mt, type W } from './knight3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, H: W = [['head', 1]];
export interface FaceK { jaw: number; nose: number; hollow: number; age: number }   // 턱 넓이, 콧날 높이, 뺨 꺼짐, 주름 0~1

const C = V(0, 1.662, .018), EYE = [.0318, 1.6635, .0845] as const, ER = .0124;
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const ell = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
const cap = (x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r0: number, r1: number) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r0 - (r1 - r0) * t; };

/** 머리 겉까지의 거리. 좌우 대칭이라 x 는 절댓값 */
export function headD(X: number, y: number, z: number, k: FaceK) {
  const x = Math.abs(X), j = k.jaw;
  let d = ell(x, y, z, 0, 1.706, .006, .0755, .078, .0985);                                        // 머리통
  d = smin(d, ell(x, y, z, 0, 1.722, .062, .056, .038, .045), .03);                                 // 이마
  d = smin(d, ell(x, y, z, 0, 1.63, .046, .055 * j, .07, .0575), .035);                             // 얼굴 앞 덩어리
  d = smin(d, cap(x, y, z, .0505 * j, 1.602, .012, .013, 1.568, .086, .0135, .0135), .022);         // 아래턱
  d = smin(d, ell(x, y, z, 0, 1.5665, .0885, .0195 * j, .0145, .0175), .013);                       // 턱 끝
  d = smin(d, cap(x, y, z, .058, 1.6505, .026, .0395, 1.6425, .0815, .0105, .013), .03);          // 광대
  d = smin(d, cap(x, y, z, .009, 1.682, .1005, .0455, 1.6865, .0815, .0085, .0075), .016);          // 눈썹뼈
  d = smax(d, -ell(x, y, z, .0645, 1.613, .08, .0145, .021, .02), .03 + .008 * k.hollow);           // 뺨 아래 꺼짐
  d = smax(d, -ell(x, y, z, .031, 1.664, .1145, .0195, .0125, .0185), .011);                        // 눈자리
  d = smin(d, ell(x, y, z, .0318, 1.6635, .0855, .0165, .0125, .0125), .006);                       // 눈알을 덮은 두께
  d = smin(d, ell(x, y, z, 0, 1.602, .0885, .029, .0225, .0225), .016);                             // 입 둘레
  let n = cap(x, y, z, 0, 1.677, .1, 0, 1.639, .116 + .005 * k.nose, .0066, .0078);                 // 콧날
  n = smin(n, ell(x, y, z, 0, 1.6325, .1205 + .004 * k.nose, .0088, .0082, .0092), .007);           // 코끝
  n = smin(n, ell(x, y, z, .0118, 1.6285, .1105, .0062, .0072, .0098), .0055);                      // 콧방울
  n = smin(n, cap(x, y, z, 0, 1.627, .119, 0, 1.6215, .111, .0042, .0045), .005);                   // 코기둥
  d = smin(d, n, .0105);
  d = smax(d, -ell(x, y, z, .0066, 1.6212, .1165, .0036, .0042, .0062), .0025);                     // 콧구멍
  d = smax(d, -cap(x, y, z, .0185, 1.627, .1125, .0325, 1.6005, .1015, .002, .002), .009 + .002 * k.age);   // 팔자 골
  d = smax(d, -cap(x, y, z, 0, 1.6185, .1185, 0, 1.609, .1185, .002, .003), .005);                  // 인중
  d = smin(d, cap(x, y, z, .004, 1.6042, .1098, .0225, 1.6005, .0985, .0044, .0022), .0042);        // 윗입술
  d = smin(d, cap(x, y, z, 0, 1.5945, .1092, .0195, 1.5985, .0985, .0054, .0026), .0045);           // 아랫입술
  d = smax(d, -cap(x, y, z, 0, 1.5996, .1172, .0265, 1.5992, .1025, .0015, .0012), .0026);          // 입 다문 선
  d = smax(d, -ell(x, y, z, 0, 1.5838, .1165, .018, .0048, .0095), .009);                           // 입술 밑 골
  if (k.age > 0) d += k.age * (.0007 * Math.sin((y - 1.7) * 640 + x * 22) * bell(y, 1.722, .014) * sm(.045, .02, x) * sm(.08, .1, z) + .0011 * bell(x, .0045, .0016) * bell(y, 1.6845, .008) * sm(.09, .1, z));   // 이마 주름·미간
  return d;
}
/** 중심에서 d 쪽으로 쏜 겉 점 */
const cast = (o: THREE.Vector3, d: THREE.Vector3, k: FaceK) => { let a = .03, b = .16; const f = (t: number) => headD(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t, k); let t = b; for (let i = 0; i < 40; i++) { const q = f(t); if (q < .0002) break; t -= Math.max(q * .8, .0002); if (t < a) break; } a = t - .001; b = t + .001; for (let i = 0; i < 7; i++) { t = (a + b) / 2; if (f(t) > 0) b = t; else a = t; } return o.clone().addScaledVector(d, t); };
const grad = (p: THREE.Vector3, k: FaceK) => { const e = .0009; return V(headD(p.x + e, p.y, p.z, k) - headD(p.x - e, p.y, p.z, k), headD(p.x, p.y + e, p.z, k) - headD(p.x, p.y - e, p.z, k), headD(p.x, p.y, p.z + e, k) - headD(p.x, p.y, p.z - e, k)).normalize(); };
/** 머리 겉: a 둘레(0 앞), b 정수리에서 내려온 각, e 띄움 */
export const skH = (a: number, b: number, e: number, k: FaceK) => { const p = cast(C, V(Math.sin(b) * Math.sin(a) * .077, Math.cos(b) * .116, Math.sin(b) * Math.cos(a) * .096).normalize(), k); return e ? p.addScaledVector(grad(p, k), e) : p; };
/** 앞에서 본 (x, y) 의 겉 점 */
export const faceH = (x: number, y: number, e: number, k: FaceK) => { let z = .16; for (let i = 0; i < 60 && z > 0; i++) { const q = headD(x, y, z, k); if (q < .0001) break; z -= Math.max(q * .7, .0001); } return V(x, y, z + e); };

/** 얼굴 살·눈·귀를 F 에 더함. hair: 턱 밑 그늘(수염 자리) 색 */
export function headMesh(F: Forge, s: { skin: number; hair: number; eye: number }, k: FaceK) {
  const d0 = F.dens; F.dens = 1; const base = new THREE.Color(s.skin), SK: Mt = [0xffffff, 0, .52, 0], mix = (c: THREE.Color, h: number, t: number) => c.lerp(new THREE.Color(h), Math.min(1, Math.max(0, t)));
  // 살빛: 뺨·코·귀는 붉고, 눈가는 어둡고, 턱은 수염 자국, 오목한 곳은 그늘
  const paint = () => { const g = F.L[F.L.length - 1], P = g.attributes.position, A = g.attributes.aC, M = g.attributes.aM, N = g.attributes.normal; for (let i = 0; i < P.count; i++) {
    const p = V(P.getX(i), P.getY(i), P.getZ(i)), x = Math.abs(p.x), y = p.y, z = p.z, fr = sm(.05, .085, z), c = base.clone(), n = V(N.getX(i), N.getY(i), N.getZ(i));
    mix(c, 0xa8402c, .2 * bell(x, .043, .017) * bell(y, 1.638, .016) * fr + .26 * bell(x, 0, .014) * bell(y, 1.631, .011) * sm(.1, .112, z)); mix(c, 0x4a2a24, .2 * bell(x, .031, .016) * bell(y, 1.657, .007) * fr + .22 * bell(x, .02, .008) * bell(y, 1.67, .008) * fr); mix(c, s.hair, .62 * sm(1.612, 1.594, y + .5 * Math.max(0, .03 - x) - .35 * Math.max(0, x - .035)) * sm(.0, .05, z) + .18 * bell(x, 0, .022) * bell(y, 1.612, .006) * fr);
    mix(c, s.hair, .6 * bell(y, 1.6812 + .0045 * Math.sin((x - .009) * 62), .0036) * sm(.009, .014, x) * sm(.049, .042, x) * fr);
    const lipU = sm(1.6093 - 26 * x * x + .0014 * Math.min(1, x / .005), 1.6073 - 26 * x * x, y), lipL = sm(1.5872 + 14 * x * x, 1.59 + 14 * x * x, y); mix(c, 0x8c3e34, .62 * lipU * lipL * sm(.0265, .022, x) * sm(.095, .1, z)); mix(c, 0x2a0f0c, .85 * bell(y, 1.5995, .0011) * sm(.026, .021, x) * sm(.095, .1, z));
    let ao = 1; for (const [e, w] of [[.004, .42], [.011, .36], [.022, .2]]) ao -= w * Math.min(1, Math.max(0, 1 - headD(p.x + n.x * e, p.y + n.y * e, p.z + n.z * e, k) / e)); ao = Math.max(.25, ao);
    A.setXYZ(i, c.r * ao, c.g * ao ** 1.12, c.b * ao ** 1.18); M.setY(i, .56 - .12 * bell(x, 0, .02) * sm(1.62, 1.64, y) - .1 * lipU * lipL * sm(.026, .02, x)); } };
  // 머리: 얼굴 앞쪽을 촘촘히. 눈구멍 안쪽은 눈꺼풀 조각이 덮으므로 밀어 넣음
  const B: number[] = [0]; { const n = 400; for (let i = 0; i < n; i++) B.push(B[i] + .28 + 1.7 * bell((i + .5) / n * PI, 1.95, .52)); } const bOf = (v: number) => { const t = v * B[400]; let i = 0; while (i < 399 && B[i + 1] < t) i++; return (i + (t - B[i]) / (B[i + 1] - B[i])) / 400 * PI; };
  const rim = (x: number, y: number) => Math.hypot((Math.abs(x) - EYE[0]) / .0212, (y - EYE[1] - .0005) / .0128);
  F.grid((u, v) => { const q = u * 2 - 1, a = PI * (.2 * q + .8 * q ** 3), p = skH(a, bOf(v), 0, k); if (p.z > .06) p.z -= .013 * sm(.97, .8, rim(p.x, p.y)); return p; }, 66, 60, true, SK, H); paint();
  for (const e of [1, -1]) {
    // 눈알: 흰자, 홍채(가장자리 어둡고 안쪽 밝음), 눈동자
    F.ball([e * EYE[0], EYE[1], EYE[2]], [ER, ER, ER], [0xb8aca0, 0, .16, 7], H, { seg: 20 }); { const g = F.L[F.L.length - 1], P = g.attributes.position, A = g.attributes.aC; for (let i = 0; i < P.count; i++) { const x = Math.abs(Math.abs(P.getX(i)) - EYE[0]), y = P.getY(i) - EYE[1], q = 1 - .6 * sm(.001, .0058, y) - .35 * sm(.008, .0135, x), r = sm(.007, .012, x) * .3; A.setXYZ(i, A.getX(i) * q, A.getY(i) * q * (1 - r), A.getZ(i) * q * (1 - r)); } }
    const ic = new THREE.Color(s.eye), look = V(-e * .035, -.01, 1).normalize(), ax = V(1, 0, 0).addScaledVector(look, -look.x).normalize(), ay = look.clone().cross(ax); F.grid((u, v) => { const r = v * .0061, a = u * PI * 2, q = Math.sqrt((ER + .00025) ** 2 - r * r) + .0005 * (1 - v * v); return V(e * EYE[0], EYE[1], EYE[2]).addScaledVector(look, q).addScaledVector(ax, Math.cos(a) * r).addScaledVector(ay, Math.sin(a) * r); }, 26, 9, true, [0xffffff, 0, .07, 7], H, { out: V(0, 0, 1) });
    { const g = F.L[F.L.length - 1], A = g.attributes.aC, n = A.count / 10; for (let i = 0; i < A.count; i++) { const v = Math.floor(i / n) / 9, a = i % n / n * PI * 2, c = new THREE.Color(0x050404); if (v > .38) c.copy(ic).multiplyScalar((1.25 - .5 * sm(.4, .9, v) + .25 * Math.sin(a * 13)) * (1 - .55 * sm(-.1, .9, Math.sin(a)))); if (v > .85) c.multiplyScalar(.25); A.setXYZ(i, c.r, c.g, c.b); } }
    // 눈꺼풀: 아몬드꼴 틈에서 안구를 감싸고 올라가 얼굴 살로 이어지는 고리 하나(쌍꺼풀 골 포함)
    F.grid((u, v) => { const a = u * PI * 2, co = Math.cos(a), si = Math.sin(a), up = si > 0, h = Math.abs(si) ** (up ? 1.05 : 1.25) * (up ? .005 : .0036) * (1 - (up ? .16 : -.12) * co), X0 = .0149 * co, Y0 = (up ? h : -h) + .0011 * co - .0004, X1 = .0212 * co, Y1 = .0128 * si + .0005, t = sm(0, 1, Math.max(0, v - .08) / .92) * .6 + .4 * Math.max(0, v - .08) / .92, X = X0 + (X1 - X0) * t, Y = Y0 + (Y1 - Y0) * t;
      const R = ER + (v < .05 ? -.0006 : .0013), sh = EYE[2] + Math.sqrt(Math.max(R * R - X * X * .86 - Y * Y, 1e-6)), x = e * (EYE[0] + X), y = EYE[1] + Y, fz = faceH(x, y, 0, k).z, m = sm(.42, 1, v); let z = sh + (fz - sh) * m; if (up) z -= .0017 * bell(v, .46, .12) * si; else z -= .0008 * bell(v, .6, .15) * -si; return V(x, y, z - (v > .99 ? .0003 : 0)); }, 32, 11, true, SK, H, { out: V(0, 0, 1) }); paint();
    { const g = F.L[F.L.length - 1], A = g.attributes.aC, n = 32; for (let i = 0; i < A.count; i++) { const v = Math.floor(i / n) / 11, si = Math.sin(i % n / n * PI * 2), q = 1 - (si > 0 ? .78 : .4) * sm(.14, .04, v) - .3 * bell(v, .46, .1) * Math.max(0, si), r = sm(.2, .05, v) * .25; A.setXYZ(i, A.getX(i) * q, A.getY(i) * q * (1 - r), A.getZ(i) * q * (1 - r)); } }
    // 속눈썹 선
    F.tube(Array.from({ length: 9 }, (_, i) => { const a = PI * (.04 + .92 * i / 8), co = Math.cos(a), X = .0151 * co, Y = Math.abs(Math.sin(a)) ** 1.05 * .0051 * (1 - .16 * co) + .0011 * co - .0003; return V(e * (EYE[0] + X), EYE[1] + Y, EYE[2] + Math.sqrt((ER + .0017) ** 2 - X * X * .86 - Y * Y)); }), u => .00075 * Math.sin(PI * (.1 + .8 * u)) + .0002, [0x120b08, 0, .7, 5], H, 16, 5);
    // 귀: 테두리(귓바퀴)와 오목한 안쪽
    F.grid((u, v) => { const a = u * PI * 2, r = v, lob = 1 - .28 * sm(-.3, -1, Math.sin(a)) * Math.abs(Math.cos(a)), Y = Math.sin(a) * .031 * r * lob, Z = Math.cos(a) * .0175 * r * (1 + .12 * Math.sin(a)), hh = .0045 + .006 * bell(r, .8, .13) - .0035 * bell(r, .36, .22) + .0032 * bell(r, .55, .1) * sm(-.2, -.9, Math.cos(a)) - .012 * sm(.9, 1, r) + .004 * sm(.2, -1, Math.cos(a)) * r; return V(e * (.0695 + hh + .22 * Math.max(0, -Z) * r + .001), 1.6505 + Y - Z * .12, .002 + Z + Y * -.18); }, 26, 12, true, [base.clone().lerp(new THREE.Color(0xa8402c), .16).getHex(), 0, .55, 0], H, { out: V(e, 0, 0), shade: (_u, v) => .55 + .45 * sm(.3, .75, v) });
  }
  F.dens = d0;
}
