// 망령(3D v68, 코드로 만든 몬스터 2호): 속이 빈 두건 로브 + 뼈 손. 다리는 없고 자락이 찢어지며 넋불로 사라짐.
// 뼈대는 코드 기사와 같아(KBONES) 마법 동작(mob3d MOB_SETS.mag)을 옮겨 입힘. 망령 몸을 빌려 쓰는 종(defs sh:'wraith')은 천 색과 넋불 색만 바꿈.
import * as THREE from 'three';
import { chain, NOISE, BUMP } from './see3d.ts';
import { PI, T2, around, pleats, weld } from './cloth3d.ts';
import { flesh } from './flesh3d.ts';
import { Sculpt, bx } from './sculpt3d.ts';
import { Forge, J, rigOf, sm, bell, type Mt, type W } from './knight3d.ts';

/** 종류: 2 천, 5 어둠(두건·소매 속), 8 눈, 9 뼈, 10 쇠사슬 */
const ROBE: Mt = [0xffffff, 0, .92, 2], VOID: Mt = [0x020203, 0, 1, 5], EYE: Mt = [0xffffff, 0, .4, 8], BONE: Mt = [0xb8ac92, 0, .72, 9], DIM: Mt = [0x4c4334, 0, .8, 9], IRON: Mt = [0x5a5c62, .6, .55, 10];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** 망령 몸: 깊게 접힌 해진 로브 두 겹, 어깨 겹 둘, 끌리는 수의 자락, 두건 속 해골, 뼈 손. 구워 둠(flesh3d) */
export function carveWraith(lite: boolean) {
  const F = new Forge(lite ? .4 : .76), D = lite ? .74 : .97, H: W = [['head', 1]], HC: W = p => { const t = sm(1.68, 1.86, p.y); return [['head', t], ['chest', 1 - t]]; };
  const G = (f: (u: number, v: number) => THREE.Vector3, nu: number, nv: number, m: Mt, w: W, o: Parameters<Forge['grid']>[6] = {}) => { F.grid(f, Math.round(nu * D), Math.round(nv * D), false, m, w, o); weld(F.L.at(-1)!); };
  // ── 두건: 앞이 깊게 열리고 챙이 나오며 끝은 뒤로 처짐. 목에 천이 쌓이고 정수리에서 당긴 주름
  const hood = (s: number) => (u: number, v: number) => { const open = .86 * (1 - sm(.55, .9, v)) + .02, a = open + (T2 - open * 2) * u, c = sm(.36, .02, v), y = 1.62 + v * .58 - sm(.8, 1, v) * .03 + .014 * c * Math.cos(a * 3 + 1), edge = Math.min(u, 1 - u), front = bell(Math.min(a, T2 - a), open, .5) * sm(.12, .45, v) * (1 - sm(.85, 1, v)),
    w = .013 * c * Math.sin(v * 58 + Math.sin(a * 2 + 1) * 1.7) + .007 * Math.sin(a * 13 + v * 5) * sm(.45, .85, v) * (1 - sm(.92, 1, v)) + .006 * Math.sin(a * 5 - v * 21) * sm(.25, .5, v) * (1 - sm(.8, 1, v)) - .01 * sm(.03, 0, edge), r = (.235 - .088 * sm(0, .35, v) + .024 * bell(v, .58, .2) + w) * Math.sqrt(Math.max(0, 1 - sm(.5, 1, v) * .9995)) * s; return V(Math.sin(a) * r, y, Math.cos(a) * r * 1.12 + front * .075 - sm(.7, 1, v) * .1 + .01); };
  G(hood(1), 110, 64, ROBE, HC, { q: u => [u * .6, 1], shade: (u, v) => (.55 + .45 * sm(0, .08, Math.min(u, 1 - u)) + .1 * v) * (1 - .3 * sm(.36, .02, v) * (.5 - .5 * Math.sin(v * 58 + Math.sin((u - .5) * T2 * 2) * 1.7))) }); G((u, v) => hood(.9)(u, v * .82), 40, 20, VOID, HC);
  for (const u of [0, 1]) F.tube(Array.from({ length: 12 }, (_, i) => hood(1)(u, .02 + i / 11 * .86)), () => .0115, ROBE, HC, 34, 9);
  // ── 해골: 어둠에 잠겨 윤곽만 보임
  { const S = new Sculpt(); S.add([0, 1.942, -.012], [.078, .084, .094], .03, H); S.add([0, 1.878, .036], [.05, .058, .05], .03, H); S.add([0, 1.968, .045], [.055, .035, .035], .03, H); S.rod([V(0, 1.9, .092), V(0, 1.886, .1)], () => .008, .01, H, 2);
    for (const k of [1, -1]) { S.rod([V(k * .008, 1.926, .09), V(k * .036, 1.936, .083), V(k * .064, 1.922, .05)], u => .0095 - .002 * u, .012, H, 6); S.rod([V(k * .024, 1.874, .084), V(k * .05, 1.878, .064), V(k * .07, 1.888, .018)], () => .0088, .01, H, 6); S.rod([V(k * .06, 1.862, -.004), V(k * .054, 1.815, .02), V(k * .026, 1.786, .066), V(0, 1.783, .076)], u => .0105 + .002 * u, .01, H, 9); S.cut([k * .034, 1.904, .09], [.0215, .0185, .034], .008); S.cut([k * .052, 1.845, .052], [.013, .026, .024], .014); S.cut([k * .0055, 1.866, .098], [.0055, .0125, .02], .004, [0, 0, k * -.25]); }
    S.cut([0, 1.822, .1], [.034, .0065, .05], .006); F.L.push(S.mesh(lite ? .0085 : .0042, bx([0, 1.89, .03], [.1, .15, .13]), DIM, p => ({ shade: .5 + .5 * sm(.02, .1, p.z) })));
    for (const [y, h, z] of [[1.835, .0095, .002], [1.812, .0085, -.004]]) for (let i = 0; i < 10; i++) { const a = (i - 4.5) * .2; F.ball([Math.sin(a) * .036, y, .038 + Math.cos(a) * .046 + z], [.0036, h, .0036], DIM, H, { seg: 8 }); }
    for (const k of [1, -1]) F.ball([k * .034, 1.903, .06], [.0125, .0085, .008], EYE, H, { seg: 14, rot: [0, 0, k * .3] }); }
  // ── 로브 두 겹
  const bw: W = p => { const c = sm(1.42, 1.62, p.y), h = 1 - sm(1.28, 1.46, p.y); return [['chest', c], ['hips', h], ['spine', Math.max(0, 1 - c - h)]]; }, WA = .295, P1 = pleats(17, 31, .95), P2 = pleats(29, 37, .8), P3 = pleats(15, 41, 1);
  const fold = (a: number, v: number) => (P1(a, (v - WA) / (1 - WA)) * .85 + P2(a, v) * .3) * sm(WA, .72, v), rb = (a: number, v: number, e = 0) => { const d = sm(.28, 1, v), q = v < WA ? sm(WA - .16, WA, v) : 1 - sm(WA, WA + .22, v), r = .1 + .118 * sm(0, .09, v) - .058 * bell(v, WA, .12) + .125 * d * d + .045 * d + .085 * d * fold(a, v) + .006 * q * Math.sin(a * 24 + Math.sin(a * 5) * 2) + (v < WA ? .008 * Math.sin(a * 5 + v * 30) * sm(.05, .2, v) + .006 * Math.sin(a * 11 - v * 24) * q : 0) + .02 * d * Math.sin(a * 4 - v * 3) + e; return V(Math.sin(a) * r * 1.05, 1.75 - v * 1.62, Math.cos(a) * r * .84 - v * v * .2); };
  const ang = (u: number) => (u - .5) * T2;
  G((u, v) => rb(ang(u), v), 230, 84, ROBE, bw, { q: (u, v) => [around(u), 1 - v], sway: (_u, v) => .001 + sm(.3, 1, v), shade: (u, v) => (1 - .45 * bell(v, WA, .04)) * (1 - .6 * sm(.35, .6, v) * (1 - sm(0, .75, fold(ang(u), v)))) });
  G((u, v0) => { const v = .35 + v0 * .65, a = ang(u), d = sm(.28, 1, v), r = (.1 + .118 + .13 * d * d + .045 * d + .07 * d * P3(a, v0)) * .74; return V(Math.sin(a) * r * 1.05, 1.75 - v * 1.72, Math.cos(a) * r * .84 - v * v * .2); }, 110, 34, ROBE, bw, { q: (u, v) => [around(u) * .8 + 5, (1 - v) * .65], sway: (_u, v) => .001 + sm(-.08, 1, v) * 1.2, shade: (u, v) => .2 + .25 * P3(ang(u), v) });
  // ── 등에서 끌리는 수의 자락
  const P4 = pleats(23, 43, .75), shr = (u: number, v: number) => { const a = PI - 1.15 + 2.3 * u, o = sm(.15, .42, v), r = .15 + .085 * sm(0, .16, v) + .07 * o + .12 * v * o + .055 * P4(a, v) * o * (.45 + .75 * v); return V(Math.sin(a) * r * 1.08, 1.735 - 1.5 * v + .015 * Math.sin(u * 23) * v, Math.cos(a) * r * (.72 + .2 * v) - .014 - .02 * o - .2 * v * v); };
  G(shr, 120, 60, ROBE, p => { const c = sm(1.2, 1.6, p.y); return [['chest', c], ['hips', 1 - c]]; }, { q: (u, v) => [u * .5 + 20, 1 - v], sway: (_u, v) => .001 + 1.15 * v * v, shade: (u, v) => 1 - .6 * sm(.12, .35, v) * (1 - sm(0, .7, P4(PI - 1.15 + 2.3 * u, v))), out: V(0, 0, -1) });
  // ── 어깨 겹 둘: 떨어지며 접히고 끝이 해짐. 팔을 들면 따라 올라감
  const P5 = pleats(15, 47, .95), man = (L: number, s: number) => (a: number, v: number, e = 0) => { const s2 = Math.abs(Math.sin(a)), t = v ** .9, x = (.12 + (.165 + .098 * s2) * sm(0, .6, t) + .03 * t + .034 * P5(a + s, v) * sm(.25, 1, v) + .011 * bell(v, .3, .24) * Math.sin(v * 46 + 1.6 * Math.cos(a * 2) + .8 * Math.sin(a * 3)) + .005 * Math.sin(v * 20 + a * 3) * sm(.2, .5, v)) * s + e, y = .06 * t + L * sm(.2, 1.12, t) * (1 - .1 * s2); return V(Math.sin(a) * x * 1.03, 1.79 - y + .012 * Math.sin(a * 7) * v * v, Math.cos(a) * x * (.68 + .04 * v) - .008 + .025 * bell(a, 0, .6) * v - .034 * sm(.2, -.7, Math.cos(a)) * sm(.1, .6, v)); }, m1 = man(.3, 1), m2 = man(.42, .955);
  const mw: W = p => { const t = .58 * sm(.15, .36, Math.abs(p.x)); return [['chest', 1 - t], ['uarm' + (p.x > 0 ? 'L' : 'R'), t]]; };
  G((u, v) => m1(ang(u), v), 180, 44, ROBE, mw, { q: (u, v) => [around(u) * .9 + 9, 1 - v], sway: (_u, v) => .001 + v * v * .35, shade: (u, v) => (.72 + .28 * v) * (1 - .3 * bell(v, .3, .24) * (.5 - .5 * Math.sin(v * 46 + 1.6 * Math.cos(ang(u) * 2) + .8 * Math.sin(ang(u) * 3)))) * (1 - .5 * sm(.35, .8, v) * (1 - sm(0, .7, P5(ang(u), v)))) }); G((u, v) => m2(ang(u), .3 + .7 * v), 120, 26, ROBE, mw, { q: (u, v) => [around(u) * .9 + 14, 1 - v], sway: (_u, v) => .001 + v * v * .4, shade: () => .5 });
  // ── 쇠사슬: 허리 한 바퀴 + 어깨에서 가슴을 가로질러 허리로 + 앞에 늘어진 끝의 자물쇠. 띠 밑에 매단 천 조각
  const link = (P: THREE.Vector3[], w: W, n: number, r = .0062) => { const c = new THREE.CatmullRomCurve3(P); for (let i = 0; i < n; i++) { const p = c.getPointAt((i + .5) / n), t = c.getTangentAt((i + .5) / n), o = p.clone().setY(0).normalize(), s = t.clone().cross(o).normalize(), e = i % 2 ? o : s, L = c.getLength() / n * .7; F.tube(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * T2; return p.clone().addScaledVector(t, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .75 * L).addScaledVector(e, Math.sin(a) * L * .5); }), () => r, IRON, w, 18, 7, true); } };
  const BW: W = [['hips', .6], ['spine', .4]], HP: W = [['hips', 1]]; link(Array.from({ length: 25 }, (_, i) => rb((i / 24 - .5) * T2, WA + .004 * Math.sin(i), .013)), BW, 34); link([m1(-1.0, .12, .012), m1(-.72, .4, .013), m1(-.32, .72, .014), m1(.0, 1, .013), m2(.26, .98, .013), rb(.62, .285, .02)], bw, 17);
  { const L = [rb(.2, .3, .02), rb(.24, .37, .024), rb(.26, .45, .03)]; link(L, HP, 7); const c = L[2].clone().add(V(.002, -.045, .006)); F.tube([c.clone().add(V(-.015, .012, 0)), c.clone().add(V(-.014, .034, 0)), c.clone().add(V(0, .043, 0)), c.clone().add(V(.014, .034, 0)), c.clone().add(V(.015, .012, 0))], () => .0052, IRON, HP, 16, 8); F.ball([c.x, c.y - .004, c.z], [.026, .023, .0125], IRON, HP, { seg: 22, f: d => 1 / (d.x ** 8 + d.y ** 8 + d.z ** 8) ** .125 }); F.ball([c.x, c.y - .001, c.z + .012], [.0045, .0045, .003], VOID, HP, { seg: 8 }); F.ball([c.x, c.y - .009, c.z + .012], [.002, .007, .003], VOID, HP, { seg: 8 }); }
  for (const [i, a, w, l] of [[0, -.95, .075, .34], [1, -.5, .055, .24], [2, 1.05, .08, .4], [3, 1.7, .06, .28], [4, -1.8, .07, .36]]) G((u, v) => rb(a + (u - .5) * w / .17 + .06 * Math.sin(v * 5 + i), WA + .012 + v * l / 1.62, .016 + .02 * v + .005 * Math.sin(u * 7 + v * 9 + i)), 10, 22, ROBE, HP, { q: (u, v) => [u * w * .8 + 24 + i, 1 - v], sway: (_u, v) => .001 + v * v * .9, shade: (_u, v) => .55 + .3 * v, out: V(Math.sin(a), 0, Math.cos(a)) });
  for (const k of [1, -1]) {
    const s = k > 0 ? 'L' : 'R', ua = J['uarm' + s], fa = J['farm' + s], ha = J['hand' + s], d = ha.clone().sub(fa).normalize(), hw: W = [['hand' + s, 1]], fw: W = [['farm' + s, 1]], P6 = pleats(9, 50 + k);
    // 소매: 팔꿈치에 주름이 몰리고 손목에서 나팔처럼 벌어져 아래로 늘어짐
    const path = new THREE.CatmullRomCurve3([ua.clone().add(V(-k * .05, .005, 0)), ua.clone().lerp(fa, .5), fa.clone(), fa.clone().lerp(ha, .55), ha.clone().addScaledVector(d, .03)]), sw: W = p => { const e = sm(1.56, 1.39, p.y); return [['uarm' + s, 1 - e], ['farm' + s, e]]; };
    const sl = (e: number) => (u: number, v: number) => { const a = ang(u), c = path.getPointAt(v), fl = sm(.42, 1, v), b = Math.max(0, Math.cos(a)), r = (.09 - .02 * sm(0, .35, v) + .05 * fl + .034 * fl * P6(a, v) + .006 * bell(v, .5, .2) * Math.sin(v * 74 + Math.sin(a) * 2.4) + .004 * Math.sin(v * 38 + a * 2) * (1 - fl)) * Math.sqrt(sm(-.004, .14, v)) + e; return V(c.x + Math.sin(a) * r, c.y - .15 * fl * fl * b + .006 * Math.sin(a * 5) * fl, c.z - Math.cos(a) * r - .13 * fl * fl * b); };
    G(sl(0), 84, 60, ROBE, sw, { q: (u, v) => [u * .45 + 3 * k, 1 - v], sway: (_u, v) => .001 + .25 * sm(.6, 1, v), shade: (u, v) => 1 - .5 * sm(.45, .8, v) * (1 - sm(0, .7, P6(ang(u), v))) - .16 * bell(v, .5, .12) }); G((u, v) => sl(-.016)(u, .45 + v * .4), 40, 14, VOID, sw);
    // 뼈 손: 팔뚝뼈 둘, 손목 잔뼈, 손등뼈, 마디 불거진 긴 손가락
    for (const q of [1, -1]) F.tube([fa.clone().lerp(ha, .4).add(V(q * .012, 0, 0)), fa.clone().lerp(ha, .75).add(V(q * .017, 0, .004)), ha.clone().add(V(q * .0125, .004, 0))], u => .0082 + .0045 * bell(u, 1, .14), BONE, fw, 14, 10);
    for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .0125, y = i < 3 ? -.004 : -.018; F.ball([ha.x + x, ha.y + y, ha.z + .002 + .003 * (i % 2)], [.0082, .0085, .0095], BONE, hw, { seg: 10 }); }
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0195, L = [.88, 1, .96, .8][k > 0 ? i : 3 - i], a = ha.clone().add(V(x * .6, 0, 0)).addScaledVector(d, .02), kn = ha.clone().add(V(x, 0, .006)).addScaledVector(d, .084), q = [kn, kn.clone().add(V(x * .35, 0, .012)).addScaledVector(d, .052 * L), kn.clone().add(V(x * .5, 0, .038)).addScaledVector(d, .092 * L), kn.clone().add(V(x * .55, 0, .082)).addScaledVector(d, .124 * L)];
      const bone = (A: THREE.Vector3, B: THREE.Vector3, r: number) => F.tube([A, A.clone().lerp(B, .5).add(V(0, 0, -.0012)), B], u => r * (1 + .55 * bell(u, .04, .13) + .45 * bell(u, .95, .11) - .12 * Math.sin(u * PI)), BONE, hw, 12, 9); bone(a, kn, .0062); bone(q[0], q[1], .0064); bone(q[1], q[2], .0057); F.tube([q[2], q[2].clone().lerp(q[3], .5).add(V(0, -.005, 0)), q[3]], u => .0068 * (1 - .95 * u ** 1.3) + .0012 * bell(u, .05, .1), BONE, hw, 12, 9); for (const [p, r] of [[kn, .0088], [q[1], .0078], [q[2], .007]] as const) F.ball([p.x, p.y, p.z], [r, r, r], BONE, hw, { seg: 10 }); }
    { const a = ha.clone().add(V(-k * .014, 0, .008)).addScaledVector(d, .015), b = ha.clone().add(V(-k * .04, 0, .03)).addScaledVector(d, .045), c = ha.clone().add(V(-k * .046, 0, .062)).addScaledVector(d, .08), e = ha.clone().add(V(-k * .034, 0, .096)).addScaledVector(d, .102); F.tube([a, a.clone().lerp(b, .5), b], u => .0072 * (1 + .45 * bell(u, 0, .15) + .45 * bell(u, 1, .15)), BONE, hw, 10, 9); F.tube([b, b.clone().lerp(c, .5), c], u => .0064 * (1 + .45 * bell(u, 0, .15) + .4 * bell(u, 1, .15)), BONE, hw, 10, 9); F.tube([c, c.clone().lerp(e, .5).add(V(-k * .003, 0, 0)), e], u => .0068 * (1 - .95 * u ** 1.3), BONE, hw, 10, 9); }
  }
  return F.done();
}
export const wraithGeo = (lite = false) => flesh('wraith', lite), wraithBase = () => rigOf(wraithGeo(true), 'wraith');

/** 종마다 천 색과 넋불 색 */
export interface WraithSkin { cloth: number; glow: number }
const SKIN: Record<string, Partial<WraithSkin>> = {
  pilgr: { cloth: 0x74584c, glow: 0xff7040 }, mirage: { cloth: 0x94784c, glow: 0xfff0b0 }, wraith: { cloth: 0x232838, glow: 0x7fa0ff }, frost: { cloth: 0x2c4454, glow: 0x7fe4ff }, vwraith: { cloth: 0x2a1c3c, glow: 0xb060ff }, cinder: { cloth: 0x2c1812, glow: 0xff6a20 }, saltw: { cloth: 0x8a8c8c, glow: 0xd8f0ff }, emberw: { cloth: 0x3a2214, glow: 0xffa030 },
  dawnw: { cloth: 0x6a5234, glow: 0xffd890 }, sunw: { cloth: 0x7a6428, glow: 0xffe050 }, mistw: { cloth: 0x59636c, glow: 0xb8d0e8 }, ringw: { cloth: 0x3c4a68, glow: 0xa8c8ff }, driftw: { cloth: 0x2c4c44, glow: 0x80ffd0 }, crownw: { cloth: 0x3a3428, glow: 0xffc860 },
  rootw: { cloth: 0x2e2a1a, glow: 0x9ee060 }, thornw: { cloth: 0x1e3020, glow: 0xff5a70 }, galew: { cloth: 0x34444e, glow: 0x90e0e8 }, squallw: { cloth: 0x222c3c, glow: 0x5a8ae0 }, thunsh: { cloth: 0x26223a, glow: 0xe0d0ff }, clrsh: { cloth: 0x3c6078, glow: 0x90d8ff },
};
export function wraithOf(key: string, d: { col: string; tint?: number }): WraithSkin {
  const s = SKIN[key] ?? {}, c = new THREE.Color(d.tint ?? d.col), h = { h: 0, s: 0, l: 0 }; c.getHSL(h);
  return { cloth: s.cloth ?? new THREE.Color().setHSL(h.h, h.s * .45, .17).getHex(), glow: s.glow ?? new THREE.Color().setHSL(h.h, Math.min(1, h.s * 1.3), .68).getHex() };
}
export type WraithU = { uCl: { value: THREE.Color }; uGl: { value: THREE.Color }; uWt: { value: number }; uDie: { value: number } };
/** 재질: 낡은 천(올·얼룩·찢어진 자락), 자락 끝과 가장자리의 넋불, 눈, 뼈. uDie 0~1: 쓰러지면 넋불로 타서 사라짐 */
export function wraithSkin(m: THREE.MeshStandardMaterial): WraithU {
  const u: WraithU = { uCl: { value: new THREE.Color() }, uGl: { value: new THREE.Color() }, uWt: { value: 0 }, uDie: { value: 0 } };
  chain(m, 'wraith', s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; attribute vec4 aM; attribute vec2 aQ; varying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform float uWt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC; vM = aM; vQ = aQ; vLo = position;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if (aM.w > .002) transformed += aM.w * vec3(sin(uWt * 1.6 + position.y * 5. + position.x * 4.) * .06, sin(uWt * 1.1 + position.x * 9.) * .025, sin(uWt * 1.9 + position.y * 6. + position.x * 6.) * .07);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying vec4 vM; varying vec2 vQ; varying vec3 vLo; uniform vec3 uCl, uGl; uniform float uWt, uDie; vec3 kE = vec3(0.); float gH, kMe, kRo, kRim = 0.;' + NOISE)
      .replace('#include <map_fragment>', `
  { vec3 p = vLo; float px = length(fwidth(p)), fn = 1. - smoothstep(.0015, .006, px), fm = 1. - smoothstep(.005, .018, px), k = floor(vM.z + .5); vec3 c = vC; kMe = vM.x; kRo = vM.y; gH = 0.;
    if (uDie > 0.) { float t = n3(p * 9.) * .6 + n3(p * 27.) * .4 - uDie * 1.15 + .12; if (t < 0.) discard; kE += uGl * smoothstep(.09, .0, t) * 1.6; }
    float a = n3(p * 6.), g = n3(p * 21.);
    if (k < 2.5) { c *= mix(vec3(dot(uCl, vec3(.3333))), uCl, .62) * 1.8; kRim = .36;
      if (vM.w > 0. && vQ.y < .46) { float x = vQ.x * 40., t = n3(vec3(x, 0., 3.)) * .55 + n3(vec3(x * 3.1, vQ.y * 16., 9.)) * .45, e = vQ.y - .34 * t * t; if (e < 0. || (vQ.y < .42 && n3(vec3(x * .8, vQ.y * 24., 5.)) > .8 + vQ.y * .5)) discard;
        float f = smoothstep(.30, .0, vQ.y); kE += uGl * (smoothstep(.03, .0, e) * .55 + f * f * .22 * (.6 + .4 * sin(uWt * 2.3 + x * .5 + vQ.y * 12.))); c *= mix(1., .45, f); }
      float w = sin(p.x * 760.) * sin(p.y * 760.) * (1. - smoothstep(.0005, .0013, px)); c *= .62 + a * .5 + (g - .5) * .3 + w * .1 * fn; c = mix(c, c * .45, smoothstep(.56, .74, a * .55 + n3(p * 11. + 40.) * .45)); gH = w * .0005 * fn + (g - .5) * .0025 * fm; if (!gl_FrontFacing) c *= .3; }
    else if (k > 5.5 && k < 8.5) { c = vec3(0.); kE += uGl * sqrt(uGl) * 1.15; }
    else if (k < 9.5 && k > 8.5) { c *= .55 + a * .5 + (g - .5) * .5; float cr = smoothstep(.02, .0, abs(n3(p * vec3(90., 26., 90.)) - .5)) * fm; c *= 1. - cr * .5; gH = (g - .5) * .002 * fm - cr * .001; }
    else if (k > 9.5) { float r = smoothstep(.4, .7, g); c = mix(c * (.7 + a * .5), vec3(.16, .07, .03), r * .7); kMe *= 1. - r * .7; kRo += r * .3; }
    diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(1., kRo);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMe;').replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += kE + uGl * kRim * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.6) * .5;');
  });
  return u;
}
