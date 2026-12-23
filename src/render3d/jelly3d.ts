// 초록 젤리(3D v106): 흘러내린 덩이를 한 살갗으로 깎은 반투명 몸, 속에는 녹다 만 병사의 뼈(머리뼈·등뼈·갈비·뻗은 손)와 단검·금화·반지·거품.
// 뼈는 리치·망령(bone3d)의 것을 옮겨 씀. 겉은 속을 다 넣은 뒤 맨 마지막에 붙여야 위에 비침. 동작·재질은 beast3d.
import * as THREE from 'three';
import { boneHand, boneHead } from './bone3d.ts';
import { flesh } from './flesh3d.ts';
import { BI, Forge, J, sm, bell, type Mt, type W } from './knight3d.ts';
import { Sculpt, bx } from './sculpt3d.ts';

type P3 = THREE.Vector3; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, S = Math.sin, C = Math.cos;
/** 종류: 1 젤리 겉(반투명), 2 뼈, 3 쇠·금, 4 가죽, 5 어둠, 7 방울(반투명), 8 빛 */
const GEL: Mt = [0xffffff, 0, .12, 1], BONE: Mt = [0xd8ceac, 0, .5, 2], COIN: Mt = [0xd8a030, .6, .35, 3], IRON: Mt = [0x8c867c, .5, .5, 3], HIDE: Mt = [0x4c3420, 0, .8, 4], BUB: Mt = [0xffffff, 0, .1, 7], LIT: Mt = [0xffffff, 0, .4, 8];
export const jw: W = p => { const y = p.y, a = sm(.12, .4, y), b = sm(.4, .68, y), c = sm(.7, .95, y); return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', a * b * (1 - c)], ['head', a * b * c]]; };
/** 사람 크기로 깎은 조각을 옮겨 놓고 젤리 뼈 무게로 바꿈 */
function put(F: Forge, d: number, make: (f: Forge) => void, from: P3, to: P3, rot: [number, number, number], k: number) {
  const f = new Forge(d), m = new THREE.Matrix4().compose(to, new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-from.x, -from.y, -from.z)); make(f);
  for (const g of f.L) { g.applyMatrix4(m); const p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, c = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute).getCenter(V(0, 0, 0)); const w = (jw as (p: P3) => [string, number][])(c); for (let i = 0; i < p.count; i++) for (let j = 0; j < 4; j++) { si.setComponent(i, j, BI.get(w[j][0])!); sw.setComponent(i, j, w[j][1]); } F.L.push(g); }
}
export function carveJelly(lite: boolean) {
  const F = new Forge(lite ? .6 : 1.1), D = lite ? .6 : 1.1, h = lite ? .0085 : .0045;
  // ── 삼킨 병사: 머리뼈는 앞으로 기울어 눈구멍에서 빛이 남
  put(F, D, f => boneHead(f, h, BONE, LIT, 0, .8), V(0, 1.88, .02), V(.02, .56, .1), [.16, .16, -.2], 1.42);
  // 등뼈가 머리 밑에서 뒤로 휘어 내려가고 갈비 몇 대가 붙어 있음
  { const s = new Sculpt(), cv = new THREE.CatmullRomCurve3([V(.0, .42, .02), V(-.03, .34, -.06), V(-.02, .24, -.14), V(.05, .14, -.2)]), n = 9, e = lite ? .003 : 0; for (let i = 0; i < n; i++) { const p = cv.getPoint(i / (n - 1)), d = cv.getTangent(i / (n - 1)), b = V(1, 0, 0).cross(d).normalize(); s.add(p, [.026 + e, .0125, .022 + e], .005, jw, [Math.atan2(d.z, d.y) + (i % 3 - 1) * .1, 0, (i % 2 - .5) * .22]); s.rod([p.clone().addScaledVector(b, .016), p.clone().addScaledVector(b, .05).add(V(0, -.012, 0))], u => .0072 - .003 * u + e, .008, jw, 2); for (const k of [1, -1]) s.rod([p, p.clone().add(V(k * .045, .004, -.008))], u => .0068 - .002 * u + e, .008, jw, 2); }
    for (const [i, k, l] of [[2, 1, 1], [2, -1, .9], [3, -1, 1], [4, 1, .75], [4, -1, .55]] as const) { const p = cv.getPoint(i / (n - 1)), r = .15 + .008 * i; s.rod([p, p.clone().add(V(k * r * .7, .02, -.035)), p.clone().add(V(k * r * 1.08, -.005, .05)), p.clone().add(V(k * r * .98, -.04, .05 + .1 * l)), p.clone().add(V(k * r * .6, -.062, .06 + .16 * l))], u => .0078 + .0012 * S(u * PI) + e, .006, jw, 14); }
    F.L.push(s.mesh(h * 1.15, bx([0, .26, .0], [.24, .24, .28]), BONE)); }
  // 살갗 쪽으로 뻗은 손, 떠다니는 넓적다리뼈
  put(F, D, f => boneHand(f, 1, BONE, .1), J.handL, V(.3, .36, .2), [-1.9, .5, .5], 1.35);
  { const s = new Sculpt(), a = V(-.38, .2, .1), b = V(-.22, .56, -.12), d = b.clone().sub(a).normalize(), o = V(0, 0, 1).cross(d).normalize(); s.rod([a, a.clone().lerp(b, .5).add(V(-.012, 0, .01)), b], u => .0165 + .008 * bell(u, 0, .12) + .007 * bell(u, 1, .12), .01, jw, 14); for (const q of [1, -1]) s.add(a.clone().addScaledVector(o, q * .02), [.022, .025, .026], .01, jw); s.add(b.clone().addScaledVector(o, .034).addScaledVector(d, .012), [.026, .026, .026], .008, jw); s.rod([b, b.clone().addScaledVector(o, .034).addScaledVector(d, .012)], () => .016, .012, jw, 2); s.add(b.clone().addScaledVector(o, -.014), [.017, .026, .02], .012, jw); F.L.push(s.mesh(h * 1.2, bx([-.3, .38, -.01], [.14, .24, .18]), BONE)); }
  // ── 금화: 두른 테, 도드라진 왕관, 두께. 반지와 단검
  const crown = (c: P3, x: P3, y: P3, r: number) => { const at = (a: number, b: number) => c.clone().addScaledVector(x, a * r).addScaledVector(y, b * r); F.tube([at(-.42, -.32), at(0, -.36), at(.42, -.32)], () => r * .07, COIN, jw, 5, 5); F.tube([at(-.42, -.28), at(-.5, .34), at(-.2, -.02), at(0, .48), at(.2, -.02), at(.5, .34), at(.42, -.28)], () => r * .06, COIN, jw, 14, 5); };
  for (const [x, y, z, a, b, r] of [[.33, .5, .2, .5, .3, .046], [-.2, .17, .32, 1.2, .2, .05], [.12, .13, .4, 1.45, -.3, .048], [-.27, .66, .12, .35, .9, .044], [.24, .74, .0, .9, .5, .042], [-.02, .12, .44, 1.3, .4, .046], [.02, .82, .1, .7, .7, .04], [-.36, .12, .12, 1.5, 0, .046]] as const) {
    const n = V(S(a), C(a), b).normalize(), c = V(x, y, z), u = V(0, 1, 0).cross(n).normalize(), v = n.clone().cross(u); F.turn(c.clone().addScaledVector(n, -.02), c.clone().addScaledVector(n, .02), [[.0125, .001], [.0125, r * .8], [.0105, r * .86], [.0105, r * .98], [.0135, r * 1.02], [.0265, r * 1.02], [.0295, r * .98], [.0295, r * .86], [.0275, r * .8], [.0275, .001]].map(([p, q]) => [p, q] as [number, number]), COIN, jw, { seg: 30 }); if (!lite) for (const s of [1, -1]) crown(c.clone().addScaledVector(n, s * .0075), u.clone().multiplyScalar(s), v, r); }
  F.tube([0, 1, 2, 3, 4, 5, 6, 7].map(i => V(-.13 + .024 * C(i * PI / 4), .78 + .02 * S(i * PI / 4), .22 + .012 * S(i * PI / 4))), () => .0052, COIN, jw, 26, 9, true); F.ball([-.13, .806, .226], [.0115, .0095, .0115], LIT, jw, { seg: 8 });
  { // 부러진 단검: 골이 팬 마름모 날, 끝이 휜 코등이, 가죽 감은 자루, 둥근 자루 끝
    const a = V(.1, .3, -.26), b = V(.3, .6, -.1), d = b.clone().sub(a).normalize(), sd = d.clone().cross(V(0, 0, 1)).normalize(), up = sd.clone().cross(d), L = a.distanceTo(b); F.grid((u, v) => { const t = u * PI * 2, w = .026 * (1 - .92 * sm(.55, 1, 1 - v)), f = .0075 * (1 - .45 * bell(S(t), 0, .3)); return a.clone().addScaledVector(d, v * L).addScaledVector(sd, Math.sign(C(t)) * Math.abs(C(t)) ** .9 * w * (v < .2 ? 1 - .12 * bell(v, .12, .02) : 1)).addScaledVector(up, S(t) * f * (Math.abs(C(t)) < .9 ? 1 : .5)); }, 20, 22, true, IRON, jw);
    const g = b, q = (x: number, y: number) => g.clone().addScaledVector(sd, x).addScaledVector(d, y); F.tube([q(-.078, .016), q(-.05, .001), q(0, .004), q(.05, .001), q(.078, .016)], u => .0095 + .005 * bell(u, 0, .06) + .005 * bell(u, 1, .06) + .004 * bell(u, .5, .08), COIN, jw, 26, 10); F.tube([q(0, .008), q(0, .06), q(0, .112)], u => .0125 + .003 * S(u * PI) + .0014 * S(u * 60), HIDE, jw, 40, 11); F.ball(q(0, .128).toArray() as [number, number, number], [.02, .02, .02], COIN, jw, { seg: 16 }); }
  // 거품: 크고 작은 것이 줄지어 떠오름
  for (let i = 0; i < (lite ? 20 : 46); i++) { const a = i * 2.4, r = .08 + .36 * ((i * .37) % 1), y = .1 + .74 * ((i * .618) % 1), s = (i % 7 ? .006 + .013 * ((i * .73) % 1) : .024 + .012 * ((i * .29) % 1)), c = Math.sqrt(Math.max(.1, 1 - (y / .95) ** 2)); F.ball([S(a) * r * c, y, C(a) * r * c], [s, s, s], BUB, jw, { seg: i % 7 ? 9 : 16 }); }
  // ── 겉: 눌린 물방울 몸, 어깨처럼 처진 혹, 흘러내리는 줄기, 바닥에 퍼진 웅덩이 자락
  const G = new Sculpt(); G.add([0, .5, 0], [.45, .43, .44], .2, jw); G.add([.0, .26, 0], [.52, .27, .5], .2, jw); G.add([0, .02, 0], [.585, .055, .56], .08, jw); G.add([.05, .82, -.02], [.2, .125, .19], .16, jw); G.add([-.24, .64, .05], [.19, .2, .22], .14, jw); G.add([.27, .54, -.06], [.2, .22, .23], .14, jw); G.add([-.02, .42, .3], [.27, .23, .17], .14, jw);
  const N = 17; for (let i = 0; i < N; i++) { const a = i / N * PI * 2 + .16 * S(i * 5.3), l = .545 + .065 * S(i * 2.7) + .035 * S(i * 7.1), w = .072 + .02 * S(i * 3.9 + 1); G.rod([V(S(a) * .36, .2, C(a) * .35), V(S(a) * .48, .1, C(a) * .47), V(S(a) * l, .034, C(a) * l * .96)], u => w * (1.2 - .5 * u), .09, jw, 7); G.add([S(a) * l, .024, C(a) * l * .96], [w * 1.15, .03, w * 1.15], .05, jw); if (i % 3 === 0) G.add([S(a + .1) * (l + .11), .012, C(a + .1) * (l + .11) * .96], [.036, .018, .032], .012, jw); }
  for (const [a, y0, y1, r] of [[.35, .66, .33, .04], [1.15, .72, .28, .048], [2.2, .7, .36, .042], [3.0, .74, .3, .05], [3.9, .68, .26, .044], [4.7, .8, .36, .05], [5.6, .74, .3, .042]] as const) { const at = (y: number, e: number) => { const q = (.47 + e) * Math.sqrt(Math.max(.05, 1 - ((y - .42) / .5) ** 2)); return V(S(a) * q, y, C(a) * q * .97); }; G.rod([at(y0, -.03), at((y0 + y1) / 2, .012), at(y1, .03)], u => r * (.55 + .6 * u ** 2), .06, jw, 9); G.add(at(y1 - .01, .034), [r * 1.05, r * 1.3, r * .9], .03, jw); }
  for (let i = 0; i < 9; i++) { const a = i * .62 + .75, y = .34 + .5 * ((i * .618) % 1), q = .46 * Math.sqrt(Math.max(.05, 1 - ((y - .42) / .52) ** 2)); G.cut([S(a) * q * 1.12, y, C(a) * q * 1.1], [.042, .03, .042], .1); }
  G.cut([0, -.1, 0], [1.4, .1, 1.4], .012);
  F.L.push(G.mesh(lite ? .016 : .0092, bx([0, .53, 0], [.86, .56, .86]), GEL, () => ({ shade: 1 })));
  return F.done();
}
export const jellyGeo = (lite = false) => flesh('jelly', lite);
