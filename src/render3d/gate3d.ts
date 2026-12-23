// 마을 성문(3D v116): 켜켜이 쌓은 돌탑 둘 + 쐐기돌 아치 + 걷어 올린 쇠살문 + 널빤지 문짝 + 바람에 흔들리는 깃발. 모두 코드로 빚음.
// 자기 좌표: +z 마을 밖, x 틈을 따라가는 방향, y 위. 성문 하나 = 재질별 한 덩어리를 네 자리에 놓음.
import * as THREE from 'three';
import { Mold } from './decogeo3d.ts';
import { stone } from './wall3d.ts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rnd = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const shade = (i: number) => { const t = rnd(i, 3); return new THREE.Color(1, 1, 1).multiplyScalar(.72 + .4 * t).multiply(new THREE.Color(1.04 - .08 * t, 1, .95 + .1 * t)); };
/** 탑 가운데 x, 탑 반 너비, 탑 높이, 아치가 시작되는 높이와 솟는 높이 */
export const GATE = { tx: 2.05, tw: .575, th: 3.1, spring: 1.98, rise: .72 };
const HALF = GATE.tx - GATE.tw, R = (HALF * HALF + GATE.rise * GATE.rise) / (2 * GATE.rise), CY = GATE.spring + GATE.rise - R;
/** 아치 안쪽 곡선 높이 */
export const archY = (x: number) => CY + Math.sqrt(Math.max(0, R * R - x * x));

/** 그릇에 담은 것 중 from 번 점부터 돌리고 옮김 */
function move(m: Mold, from: number, M: THREE.Matrix4) { const n = new THREE.Matrix3().setFromMatrix4(M), v = V(0, 0, 0); for (let i = from; i < m.P.length / 3; i++) { v.fromArray(m.P, i * 3).applyMatrix4(M).toArray(m.P, i * 3); v.fromArray(m.N, i * 3).applyMatrix3(n).normalize().toArray(m.N, i * 3); } }
const cnt = (m: Mold) => m.P.length / 3;

export function gateStone(): THREE.BufferGeometry {
  const m = new Mold(); let id = 900; const B = (x: number, y: number, z: number, hx: number, hy: number, hz: number, bev = .024, jit = .014) => stone(m, V(x, y, z), V(hx, hy, hz), bev, jit, ++id, shade(id));
  for (const s of [-1, 1]) {
    const cx = s * GATE.tx, n = 11, H = GATE.th / n;
    for (let r = 0; r < n; r++) {   // 탑: 모서리마다 길고 짧은 돌을 번갈아 물림(바람개비 쌓기). 아래 두 켜는 넓은 밑동
      const w = GATE.tw + (r === 0 ? .1 : r === 1 ? .06 : .012 * rnd(r, s + 5)), t = .19, y = r * H + H / 2, f = r % 2 ? 1 : -1, cut = (rnd(r, s + 9) - .5) * .3 * w;
      for (let q = 0; q < 4; q++) { const s0 = cnt(m), L = 2 * w - 2 * t, a = -w + (f > 0 ? 0 : 2 * t), b = a + L + 0; const mid = (a + b) / 2 + cut; for (const [p, e] of [[a, mid], [mid, b]]) { const g = .005; B((p + e) / 2, y, w - t + rnd(id, 4) * .014, (e - p) / 2 - g, H / 2 - .004, t); } move(m, s0, new THREE.Matrix4().makeRotationY(q * Math.PI / 2)); move(m, s0, new THREE.Matrix4().makeTranslation(cx, 0, 0)); }
    }
    for (let q = 0; q < 4; q++) { const s0 = cnt(m); for (const x of [-.42, 0, .42]) { B(x, GATE.th + .02, GATE.tw + .03, .085, .1, .1, .03); B(x, GATE.th - .12, GATE.tw + .005, .075, .06, .06, .028); } move(m, s0, new THREE.Matrix4().makeTranslation(cx, 0, 0).multiply(new THREE.Matrix4().makeRotationY(q * Math.PI / 2))); }   // 받침돌(내쌓기)
    const Y = GATE.th + .12; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(cx + x * .355, Y + .07, z * .355, .35, .075, .35, .026, .01);   // 머리 판
    for (let q = 0; q < 4; q++) { const s0 = cnt(m); B(-.56, Y + .3, .56, .145, .17, .145, .03); B(-.56, Y + .5, .56, .165, .04, .165, .03); B(.02, Y + .27, .6, .17, .13, .1, .03); B(.02, Y + .43, .6, .19, .035, .12, .028); B(-.29, Y + .2, .6, .14, .055, .09, .02); B(.29, Y + .2, .6, .1, .055, .09, .02); move(m, s0, new THREE.Matrix4().makeTranslation(cx, 0, 0).multiply(new THREE.Matrix4().makeRotationY(q * Math.PI / 2))); }   // 톱니
    B(cx - .13, 1.72, GATE.tw + .02, .05, .3, .05, .016, .006); B(cx + .13, 1.72, GATE.tw + .02, .05, .3, .05, .016, .006); B(cx, 2.07, GATE.tw + .02, .2, .055, .06, .018, .006); B(cx, 1.38, GATE.tw + .02, .2, .05, .07, .018, .006);   // 화살 구멍 둘레
  }
  // 아치: 쐐기돌 11개(가운데 머릿돌은 크게)
  const A = Math.asin(HALF / R), N = 11, D = .46; for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * A - A, key = i === (N - 1) / 2, rh = key ? .23 : .165, s0 = cnt(m); B(0, 0, 0, A / N * (R + rh) - .004, rh, D + (key ? .06 : .015 * rnd(i, 7)), .022, .01); move(m, s0, new THREE.Matrix4().makeTranslation(Math.sin(a) * (R + rh), CY + Math.cos(a) * (R + rh), 0).multiply(new THREE.Matrix4().makeRotationZ(-a))); }
  // 아치 위 벽: 켜마다 아치 바깥 곡선에 닿는 데까지 채움
  const top = 3.2, h = .245, out = (x: number) => CY + Math.sqrt(Math.max(0, (R + .3) ** 2 - x * x)); for (let r = 0; r < 5; r++) { const y0 = top - (r + 1) * h, ed = (() => { for (let x = 0; x <= HALF; x += .02) if (out(x) <= y0 + .03) return x; return 9; })(); const L: [number, number][] = [];
    if (r === 0 || ed < .05) { let x = -HALF; while (x < HALF - .02) { const w = Math.min(HALF - x, .4 + .22 * rnd(r * 9 + x * 3, 2)); L.push([x, HALF - x - w < .16 ? HALF : x + w]); x = L[L.length - 1][1]; } }
    else if (ed < HALF) for (const s of [-1, 1]) { let x = ed; while (x < HALF - .02) { const w = .36 + .2 * rnd(r * 5 + x * 7, s + 4), e = HALF - x - w < .16 ? HALF : x + w; L.push(s > 0 ? [x, e] : [-e, -x]); x = e; } }
    for (const [a, b] of L) for (const z of [-1, 1]) B((a + b) / 2, y0 + h / 2, z * .215 + z * .012 * rnd(id, 8), (b - a) / 2 - .004, h / 2 - .004, .21, .02, .01); }
  for (let i = 0; i < 5; i++) for (const z of [-1, 1]) { const w = 2 * HALF / 5; B(-HALF + w * (i + .5), top + .035, z * .24, w / 2 - .005, .035, .235, .016, .008); }   // 위 통로 바닥
  for (const z of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -1.08 + i * .72; B(x, top + .24, z * .39, .17, .17, .09, .026); B(x, top + .43, z * .39, .19, .032, .11, .024); if (i < 3) B(x + .36, top + .13, z * .39, .18, .055, .08, .02); }
  return m.done();
}
/** 문짝 두 장(널빤지 + 뒤 가로대). uv.y = 결 방향 */
export function gateWood(): THREE.BufferGeometry {
  const m = new Mold(), U: number[] = []; let id = 1900; const put = (c: THREE.Vector3, h: THREE.Vector3, up: boolean) => { const s0 = cnt(m); stone(m, c, h, .009, .006, ++id, new THREE.Color(1, 1, 1).multiplyScalar(.75 + .4 * rnd(id, 2))); for (let i = s0; i < cnt(m); i++) { const [x, y, z] = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]]; U.push(...(up ? [x + z + rnd(id, 5) * 9, y] : [y + z + rnd(id, 5) * 9, x])); } };
  for (const s of [-1, 1]) { const s0 = cnt(m); for (let i = 0; i < 6; i++) { const x = .08 + i * .158, h = 1.0 + .02 * i; put(V(x, h, 0), V(.076, h - .03, .032), true); } for (const y of [.42, 1.55]) put(V(.475, y, -.05), V(.46, .07, .024), false); move(m, s0, leaf(s)); }
  const g = m.done(); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}
/** 문짝 자리: 경첩은 탑 안쪽 모서리, 마을 쪽으로 활짝 열려 조금 벌어짐. 문짝 앞면(+z)이 길 가운데를 봄 */
const leaf = (s: number) => new THREE.Matrix4().makeTranslation(s * (HALF - .05), .02, -.42).multiply(new THREE.Matrix4().makeRotationY(s > 0 ? Math.PI / 2 + .2 : Math.PI / 2 - .2)).multiply(new THREE.Matrix4().makeScale(1, 1, s > 0 ? -1 : 1));
/** 쇠: 문짝 띠·못·고리, 걷어 올린 쇠살문 끝, 깃대 */
export function gateIron(): THREE.BufferGeometry {
  const m = new Mold(), c = new THREE.Color(1, 1, 1), L = new THREE.Color(1.5, 1.45, 1.35); let id = 2600; const box = (p: THREE.Vector3, h: THREE.Vector3, b = .008) => stone(m, p, h, b, .003, ++id, c);
  const ball = (p: THREE.Vector3, r: number, k = c) => m.skin((a, v) => { const t = v * Math.PI; return V(Math.cos(a) * Math.sin(t) * r, Math.cos(t) * r, Math.sin(a) * Math.sin(t) * r).add(p); }, 8, 5, () => k, 5);
  for (const s of [-1, 1]) { const s0 = cnt(m); for (const y of [.42, 1.55]) { box(V(.45, y, .04), V(.44, .038, .012)); for (let i = 0; i < 6; i++) ball(V(.08 + i * .158, y, .054), .02, L); ball(V(.9, y, .044), .05); } m.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 2; return V(.8 + Math.sin(a) * .062, 1.0 - Math.cos(a) * -.062 - .06, .065); }), () => .011, 24, 6, () => L, 5); ball(V(.8, 1.0, .05), .028); move(m, s0, leaf(s)); }
  for (let i = 0; i < 11; i++) { const x = -1.3 + i * .26, y1 = archY(x) + .06, y0 = Math.min(y1 - .12, 2.12); m.tube([V(x, y1, .2), V(x, y0, .2)], () => .026, 3, 6, () => c, 5); m.tube([V(x, y0, .2), V(x, y0 - .13, .2)], u => .034 * (1 - .97 * u), 4, 6, () => L, 5); }   // 쇠살과 뾰족한 끝
  for (const [y, w] of [[2.3, 1.18], [2.52, .82]] as const) box(V(0, y, .2), V(w, .024, .02));
  for (const s of [-1, 1]) { const x = s * GATE.tx, z = GATE.tw + .16; m.tube([V(x - .36, 2.86, z), V(x + .36, 2.86, z)], () => .018, 2, 8, () => c, 5); for (const e of [-1, 1]) { ball(V(x + e * .38, 2.86, z), .034, L); m.tube([V(x + e * .24, 2.86, z), V(x + e * .24, 2.9, z - .1), V(x + e * .24, 2.84, z - .17)], () => .014, 6, 6, () => c, 5); } }
  return m.done();
}
/** 깃발 한 장: 제비꼬리 끝, 금빛 테두리와 왕관 자수(천 위 2 mm 조각이라 윤곽이 또렷함). 원점 = 깃대 가운데. aK.x = 흔들림 */
export function bannerGeo(): THREE.BufferGeometry {
  const m = new Mold(), W = .29, H = 1.22, nx = 18, ny = 30, red = new THREE.Color(0x7c1a1e), deep = new THREE.Color(0x4a0e14), gold = new THREE.Color(0xc89a48);
  const low = (x: number) => H - .2 * (1 - Math.abs(x) / W);   // 제비꼬리
  const at = (u: number, v: number) => { const x = (u - .5) * 2 * W, y = -v * low(x), f = .012 + .024 * v; return V(x * (1 - .05 * v), y, Math.sin(x * 21 + v * 1.6) * f + Math.sin(x * 9 - v * 3) * .012); };
  const nor = (u: number, v: number) => { const e = 1e-3; return at(u + e, v).sub(at(u - e, v)).cross(at(u, v + e).sub(at(u, v - e))).normalize().negate(); }, sway = (v: number) => .34 * v * v;
  for (const back of [0, 1]) { const s0 = cnt(m); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, p = at(u, v), n = nor(u, v); if (back) { p.z -= .004; n.negate(); } m.vert(p, n, red.clone().lerp(deep, .35 * v), sway(v), 0); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = s0 + j * (nx + 1) + i, b = a + nx + 1; if (back) m.I.push(a, a + 1, b, a + 1, b + 1, b); else m.I.push(a, b, a + 1, a + 1, b, b + 1); } }
  /** 자수 띠: 위·아래 곡선 사이(x, y 는 천 위 m, y 아래로) */
  const sew = (n: number, f: (t: number) => [number, number, number, number]) => { const s0 = cnt(m); for (let i = 0; i <= n; i++) { const [x0, y0, x1, y1] = f(i / n); for (const [x, y] of [[x0, y0], [x1, y1]]) { const u = x / W / 2 + .5, v = y / low(x), q = nor(u, v); m.vert(at(u, v).addScaledVector(q, .003), q, gold, sway(v), 0); } } for (let i = 0; i < n; i++) { const a = s0 + i * 2; for (const [p, q, r] of [[a, a + 1, a + 2], [a + 1, a + 3, a + 2]]) { const P = (k: number) => V(m.P[k * 3], m.P[k * 3 + 1], 0); if (P(q).sub(P(p)).cross(P(r).sub(P(p))).z < 0) m.I.push(p, r, q); else m.I.push(p, q, r); } } };
  for (const k of [-1, 1]) { sew(30, t => [k * (W - .024), .03 + t * (H - .075), k * (W - .044), .03 + t * (H - .09)]); sew(10, t => { const x = k * (W - .024) * t; return [x, low(x) - .046, x, low(x) - .026]; }); }
  const cy = .66, top = [[-.15, .15], [-.075, .075], [0, .2], [.075, .075], [.15, .15]], hi = (x: number) => { for (let i = 0; i < 4; i++) if (x <= top[i + 1][0]) { const t = (x - top[i][0]) / .075; return top[i][1] + (top[i + 1][1] - top[i][1]) * t; } return .15; };
  sew(24, t => { const x = -.15 + .3 * t; return [x, cy - hi(x), x * .86, cy - .036]; }); sew(16, t => { const x = (-.15 + .3 * t) * .86; return [x, cy - .026, x, cy]; });   // 왕관 몸통과 띠
  for (const [x, y] of [[-.15, .15], [0, .2], [.15, .15]]) sew(8, t => { const a = t * Math.PI, r = .021; return [x + Math.cos(a) * r, cy - y - .012 - Math.sin(a) * r, x + Math.cos(a) * r, cy - y - .012 + Math.sin(a) * r]; });   // 구슬
  return m.done();
}
