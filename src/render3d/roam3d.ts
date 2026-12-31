// 258 들판에서 만나는 셋의 몸(코드로 깎음): 골드 미믹(다리 달린 보물 상자), 떠돌이 페들러(두건 쓴 짐꾼 상인), 떨어진 별. 굽기: tools/art/k3d/hiforms.ts → src/assets/hi
// 미믹은 도망치는 몬스터로, 상인과 별은 장면이 하나만 세움(scene3d roamDraw)
import * as THREE from 'three';
import { Forge, type Mt, type W } from './knight3d.ts';
import { Sculpt } from './sculpt3d.ts';
import { clip, type Pose } from './beast3d.ts';
import type { MobAct } from './mob3d.ts';
import { hash } from './cloth3d.ts';
import { DARK, LIGHT, LR, PI, T2, V, bell, horn, jOf, plate, reg, sg, sm, type Bn, type Body, type P3 } from './formkit3d.ts';
import { S1, crystal, gait, ik, on, ring, rot, toRoot, tuft, wt } from './formlimb3d.ts';

type Clips = Record<MobAct, THREE.AnimationClip>;
const mixC = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHex();
const GOLD: Mt = [0xf2c050, .9, .24, 1], GOLD2: Mt = [0xc8902c, .88, .34, 1], WOOD: Mt = [0x7c4420, .05, .62, 5], IVO: Mt = [0xf4ead0, .02, .3, 4];
const se = (a: number, p = .4): [number, number] => { const s = Math.sin(a), c = Math.cos(a); return [Math.sign(s) * Math.abs(s) ** p, Math.sign(c) * Math.abs(c) ** p]; };
const loopOf = (f: (a: number) => P3, n = 40) => Array.from({ length: n + 1 }, (_, i) => f(i / n * T2));

// ── 골드 미믹
export const RMB: Bn = reg([
  ['hips', 'rig', 0, .6, 0], ['spine', 'hips', 0, .7, 0], ['chest', 'spine', 0, .78, 0], ['rmlid', 'hips', 0, .83, -.29], ['rmt1', 'hips', 0, .8, .12], ['rmt2', 'rmt1', 0, .8, .34], ['rmt3', 'rmt2', 0, .62, .46],
  ...LR.flatMap(s => { const k = sg(s); return [['rml' + s, 'hips', k * .26, .46, .02], ['rms' + s, 'rml' + s, k * .34, .27, .13], ['rmf' + s, 'rms' + s, k * .35, .08, -.02]] as Bn; }),
] as Bn);
const RMJ = jOf(RMB);
export function carveMimic(lite: boolean) {
  const F = new Forge(lite ? .4 : .85), S = new Sculpt(), HP = on('hips'), LD = on('rmlid'), n = (a: number, b: number) => lite ? a : b, X = .43, Z = .29, y0 = .42, y1 = .83, FL: Mt = [0xffffff, 0, .42, 10];
  // 몸통: 널빤지 상자. 아래가 조금 좁고 옆이 부풂
  const box = (a: number, v: number, o = 0) => { const [x, z] = se(a, .32), q = .9 + .1 * v + .035 * Math.sin(v * PI); return V(x * (X * q + o), y0 + (y1 - y0) * v, z * (Z * q + o)); }, plank = (v: number, k: number) => .62 + .38 * Math.min(1, Math.abs(((v * k) % 1) - .5) * -14 + 7);
  F.grid((u, v) => box(u * T2, v), n(28, 64), n(8, 20), true, WOOD, HP, { shade: (u, v) => plank(v, 4) * (.86 + .22 * hash(Math.floor(v * 4) * 7.1 + Math.floor(u * 24) * 1.3)) });
  F.grid((u, v) => { const [x, z] = se(u * T2, .32); return V(x * X * .9 * v, y0 - .012 * (1 - v), z * Z * .9 * v); }, n(18, 32), 2, true, WOOD, HP, { out: V(0, -1, 0), shade: () => .5 });
  F.grid((u, v) => box(u * T2, 1 - .5 * v, -.03), n(20, 40), 4, true, [0x3a0c18, 0, .7, 5], HP, { out: V(0, 1, 0), shade: (_u, v) => 1 - .8 * v });
  for (const v of [.04, .97]) F.tube(loopOf(a => box(a, v, .008)), () => v > .5 ? .024 : .02, GOLD, HP, n(40, 110), n(6, 9));
  // 모서리 쇠와 앞 띠, 못
  const strap = (x: number) => { F.grid((u, v) => { const p = box(0, v, .012); return V(x + (u - .5) * .085, p.y, p.z + .008 * Math.sin(u * PI)); }, 3, n(5, 10), false, GOLD2, HP, { out: V(0, 0, 1) }); for (const v of [.18, .5, .82]) { const p = box(0, v, .022); F.ball([x, p.y, p.z], [.014, .014, .01], GOLD, HP, { seg: 7 }); } }; for (const x of [-.27, .27]) strap(x);
  for (const sx of LR) for (const z of [1, -1]) { const k = sg(sx); F.tube([V(k * X * .885, y0 + .02, z * Z * .885), V(k * X * .955, .62, z * Z * .955), V(k * X * .96, y1 - .01, z * Z * .96)], () => .03, GOLD2, HP, n(6, 14), 7); F.ball([k * X * .885, y0 + .01, z * Z * .885], [.042, .04, .042], GOLD, HP, { seg: 9 }); }
  // 앞 자물쇠판: 눈물 모양 열쇠 구멍이 빛남
  F.grid((u, v) => { const a = u * T2, q = v * (.1 + .018 * Math.cos(a * 5)); return V(Math.sin(a) * q, .655 + Math.cos(a) * q, Z + .035 - .02 * v * v); }, n(20, 40), 4, true, GOLD, HP, { out: V(0, 0, 1) }); ring(F, V(0, .655, Z + .032), V(0, 0, 1), .072, .008, GOLD2, HP, n(20, 40), 6); F.ball([0, .672, Z + .045], [.022, .024, .012], LIGHT, HP, { seg: 9 }); F.tube([V(0, .668, Z + .048), V(0, .612, Z + .046)], u => .008 + .01 * u, LIGHT, HP, 4, 6);
  // 옆 손잡이
  for (const s of LR) { const k = sg(s); ring(F, V(k * (X + .05), .6, 0), V(0, .25, 1), .07, .013, GOLD, HP, n(16, 34), 7); F.ball([k * (X + .02), .67, 0], [.035, .035, .035], GOLD2, HP, { seg: 8 }); }
  // 뚜껑: 반 통 널빤지, 금띠 셋, 등마루 가시
  const lid = (u: number, x: number, o = 0) => { const a = u * PI, e = .72, c = Math.cos(a), s = Math.sin(a); return V(x, y1 + .012 + (.27 + o) * s ** e, Math.sign(c) * Math.abs(c) ** e * (Z * 1.03 + o)); };
  F.grid((u, v) => lid(u, (v * 2 - 1) * X * 1.02), n(14, 34), n(6, 14), false, WOOD, LD, { out: V(0, 1, 0), shade: (u, v) => plank(u, 6) * (.88 + .2 * hash(Math.floor(u * 6) * 3.7 + Math.floor(v * 3) * 5.3)) });
  F.grid((u, v) => lid(u, (v * 2 - 1) * X * .98, -.03), n(12, 24), 3, false, [0x5a1424, 0, .6, 5], LD, { out: V(0, -1, 0), shade: u => .45 + .4 * Math.abs(u * 2 - 1) });
  for (const s of LR) { const k = sg(s), x = k * X * 1.02; F.grid((u, v) => { const p = lid(u, x); return V(x + k * .012 * (1 - v), y1 + .012 + (p.y - y1 - .012) * v, p.z * v); }, n(12, 26), 4, false, WOOD, LD, { out: V(k, 0, 0), shade: (_u, v) => .75 + .25 * v }); F.tube(Array.from({ length: 17 }, (_, i) => lid(i / 16, x, .006)), () => .024, GOLD, LD, n(20, 50), 7); }
  for (const x of [-.27, 0, .27]) { F.grid((u, v) => { const p = lid(u, x + (v - .5) * (x ? .085 : .06), .012); return p; }, n(14, 30), 2, false, GOLD2, LD, { out: V(0, 1, 0) }); for (let i = 1; i < 6; i++) { const p = lid(i / 6, x, .02); F.ball([p.x, p.y, p.z], [.013, .013, .013], GOLD, LD, { seg: 6 }); } }
  for (const z of [1, -1]) F.tube([V(-X * 1.02, y1 + .015, z * Z * 1.04), V(0, y1 + .015, z * Z * 1.05), V(X * 1.02, y1 + .015, z * Z * 1.04)], () => .024, GOLD, LD, n(8, 20), 7);
  for (let i = -2; i < 3; i++) horn(F, [V(i * .16, y1 + .27, -.02), V(i * .165, y1 + .35 - .012 * i * i, -.04), V(i * .17, y1 + .41 - .02 * i * i, -.1)], .034 - .003 * Math.abs(i), GOLD, LD, n(6, 14), 8); crystal(F, V(0, y1 + .16, Z * .95), V(0, .5, 1), .11, .045, LIGHT, LD, 6, 3); ring(F, V(0, y1 + .165, Z * .98), V(0, .5, 1), .055, .012, GOLD, LD, n(16, 30), 6);
  // 이빨: 위아래로 어긋나게. 앞과 옆
  const T = (x: number, z: number, up: boolean, l: number, w = up ? HP : LD) => { const y = up ? y1 : y1 + .02, d = up ? 1 : -1, o = z > .2 ? V(0, 0, .035) : V(Math.sign(x) * .03, 0, 0); horn(F, [V(x, y - d * .012, z), V(x, y + d * l * .55, z).add(o), V(x * .985, y + d * l, z).add(o.multiplyScalar(.4))], .03 + l * .08, IVO, w, n(5, 11), n(5, 9), 0, 1.4); };
  for (let i = 0; i < 9; i++) { const x = (i / 8 * 2 - 1) * .37, big = i === 1 || i === 7; T(x, Z * .97, false, big ? .2 : .1 + .03 * hash(i * 3.1)); if (i < 8) T(x + .046, Z * .95, true, i === 2 || i === 5 ? .16 : .085 + .035 * hash(i * 5.7)); } for (const s of LR) for (let i = 0; i < 3; i++) { T(sg(s) * X * .95, .15 - i * .16, false, .1); T(sg(s) * X * .92, .07 - i * .16, true, .08); }
  // 속: 금화 더미와 빛나는 두 눈(덮개 그늘에서 내다봄)
  F.grid((u, v) => { const [x, z] = se(u * T2, .5), q = Math.sin(v * PI / 2); return V(x * X * .82 * q, .78 + .1 * Math.cos(v * PI / 2) + .012 * Math.sin(u * 40 + v * 17), z * Z * .78 * q - .03); }, n(20, 40), n(4, 9), true, GOLD2, HP, { out: V(0, 1, 0), shade: (u, v) => .55 + .4 * hash(Math.floor(u * 40) * 1.7 + Math.floor(v * 9) * 3.3) });
  for (let i = 0; i < n(14, 40); i++) { const a = hash(i * 1.9) * T2, q = Math.sqrt(hash(i * 4.1)), x = Math.sin(a) * .33 * q, z = Math.cos(a) * .2 * q - .05, y = .8 + .085 * Math.cos(q * 1.5), d = V(hash(i * 2.3) - .5, .8, hash(i * 7.7) - .3).normalize(), p = V(x, y, z); F.turn(p, p.clone().addScaledVector(d, .012), [[0, .001], [0, .034], [.012, .034], [.012, .001]], GOLD, HP, { seg: n(6, 12) }); }
  for (const s of LR) { const k = sg(s), c = V(k * .16, .955, .06); F.tube([V(k * .13, .82, -.02), V(k * .15, .9, .02), c], () => .03, [0x8a2444, 0, .45, 10], HP, n(4, 10), 7); F.ball([c.x, c.y, c.z], [.062, .066, .058], LIGHT, HP, { seg: n(10, 18) }); F.ball([c.x - k * .008, c.y, c.z + .04], [.014, .044, .024], DARK, HP, { seg: 9 }); }
  // 혀와 다리(살)
  const tw: W = p => { const b = sm(.24, .4, p.z), c = sm(.74, .6, p.y) * b; return wt([['rmt1', 1 - b], ['rmt3', c], ['rmt2', Math.max(0, b - c)]]); };
  S.rod([V(0, .77, -.06), V(0, .85, .14), V(0, .845, .33), V(.01, .72, .455), V(.02, .56, .49), V(.03, .42, .53)], u => .085 - .028 * u, .02, tw, 9); S.add([.03, .405, .54], [.075, .055, .04], .04, on('rmt3')); S.groove([V(0, .92, .16), V(0, .925, .34), V(.01, .77, .53), V(.02, .58, .555), V(.03, .44, .58)], () => .012, .02, 9);
  for (const s of LR) { const k = sg(s), a = RMJ['rml' + s], b = RMJ['rms' + s], c = RMJ['rmf' + s]; S.add([a.x * .9, .44, .02], [.12, .07, .13], .04, HP); S.mus(a.clone().add(V(0, .03, 0)), b, .1, .04, on('rml' + s)); S.add([b.x, b.y, b.z + .01], [.058, .06, .06], .03, wt([['rml' + s, .5], ['rms' + s, .5]])); S.mus(b, c, .062, .03, on('rms' + s)); S.add([c.x, .05, c.z + .05], [.085, .045, .1], .03, on('rmf' + s));
    for (let i = -1; i < 2; i++) { const x = c.x + i * .05 + k * .004, z = c.z + .15 - Math.abs(i) * .02; S.rod([V(c.x + i * .03, .055, c.z + .06), V(x, .06, z), V(x + i * .02, .035, z + .06)], u => .034 - .008 * u, .02, on('rmf' + s), 4); horn(F, [V(x + i * .02, .04, z + .055), V(x + i * .028, .045, z + .1), V(x + i * .03, .012, z + .13)], .021, [0x2c2018, .1, .35, 4], on('rmf' + s), n(5, 10), 7); } horn(F, [V(c.x, .05, c.z - .03), V(c.x, .05, c.z - .08), V(c.x, .015, c.z - .105)], .02, [0x2c2018, .1, .35, 4], on('rmf' + s), 6, 6); ring(F, V(c.x, .14, c.z + .046), V(0, 1, -.6), .062, .013, GOLD, on('rms' + s), n(14, 30), 7); }
  F.L.push(S.mesh(lite ? .03 : .0155, new THREE.Box3(V(-.56, -.01, -.3), V(.56, .98, .66)), FL, (p, q) => { const tg = p.z > .1 && p.y > .36 && Math.abs(p.x) < .13; return { q: [sm(.2, -.7, q.y), 34] as [number, number], tint: tg ? mixC(0xd83a5c, 0xff8a98, sm(-.2, .9, q.z) * .6) : mixC(mixC(0x9a3a5e, 0x5e1c44, sm(.3, -.8, q.y)), 0xc86a80, sm(.55, .8, hash(Math.floor(p.x * 26) * 2.7 + Math.floor(p.y * 26) * 5.1 + Math.floor(p.z * 26) * 1.9)) * .5) }; }));
  return F.done();
}
const rmLegs = (P: Pose, a: number, st: number, up: number, wide = 0) => { for (const s of LR) { const [z, y] = gait(a + (s === 'L' ? 0 : PI), st, up); ik(P, RMJ, ['rml' + s, 'rms' + s, 'rmf' + s], toRoot(P, RMJ, RMJ['rmf' + s].clone().add(V(sg(s) * wide, y, z))), V(sg(s) * .35, 0, 1)); } };
const rmTongue = (P: Pose, a: number, x: number, o: number) => { rot(P, 'rmt1', o * .3, .1 * S1(a)); rot(P, 'rmt2', o, .28 * S1(a - .7) * x); rot(P, 'rmt3', o * .8, .1 * S1(a), .4 * S1(a - 1.4) * x); };
const rmClips = (): Clips => {
  const go = (st: number, up: number, lean: number) => (t: number): Pose => { const a = t * T2, P: Pose = { hips: { p: [0, .06 + .075 * Math.abs(S1(a)), 0], e: [lean, 0, .13 * S1(a)] } }; rot(P, 'rmlid', -.62 - .32 * S1(a * 2 + .6)); rmTongue(P, a * 2, .8, -.75 + .25 * S1(a * 2)); rmLegs(P, a, st, up); return P; };
  return {
    idle: clip('rm_idle', 2.6, RMB, t => { const a = t * T2, P: Pose = { hips: { p: [0, .02 * S1(a * 2), 0], e: [.03 * S1(a * 2), .16 * S1(a), .04 * S1(a)] } }; rot(P, 'rmlid', -.62 - .08 * S1(a * 2) + .5 * bell(t, .7, .03) + .5 * bell(t, .8, .03)); rmTongue(P, a, 1, .1 * S1(a * 2)); rmLegs(P, 0, 0, 0); return P; }, {}, 48),
    walk: clip('rm_walk', .56, RMB, go(.17, .13, .06), { speed: 1.3 }, 26), run: clip('rm_run', .36, RMB, go(.27, .19, .2), { speed: 3.4 }, 24),
    atk: clip('rm_atk', .8, RMB, t => { const b = sm(0, .32, t) * (1 - sm(.36, .48, t)), f = sm(.36, .48, t) * (1 - sm(.74, 1, t)), P: Pose = { hips: { p: [0, .06 * b + .1 * bell(t, .44, .08), -.12 * b + .3 * f], e: [-.32 * b + .24 * f, 0, 0] } }; rot(P, 'rmlid', -.5 - .75 * b + .45 * f); rmTongue(P, t * T2 * 2, .6, -.5 * b + .3 * f); rmLegs(P, 0, 0, 0); return P; }, { raise: .3, contact: .48 }, 36),
    die: clip('rm_die', 1.2, RMB, t => { const k = sm(.1, .52, t), P: Pose = { hips: { p: [0, .42 * bell(t, .28, .13) - .16 * k, -.1 * k], e: [-PI * .62 * k, 0, .1 * k] } }; rot(P, 'rmlid', -.6 - .9 * k - .2 * bell(t, .58, .05)); rmTongue(P, t * 9, 1 - k, -.35 * k); for (const s of LR) { rot(P, 'rml' + s, -.9 * k + .3 * S1(t * 34 + sg(s)) * bell(t, .7, .1), 0, sg(s) * .3 * k); rot(P, 'rms' + s, .9 * k); } return P; }, { raise: .06, contact: .54 }, 40),
  };
};
export const LOOTMIMIC: Body = { B: RMB, look: { plate: 0x7c4420, trim: 0xf2c050, glow: 0xffd23c, self: .2 }, k: 1, own: rmClips, foot: [.8, .75] };

// ── 떠돌이 페들러: 제 키보다 큰 짐을 멘 두건 쓴 상인
export const PDB: Bn = reg([
  ['hips', 'rig', 0, .92, 0], ['spine', 'hips', 0, 1.1, 0], ['chest', 'spine', 0, 1.3, .04], ['pdh', 'chest', 0, 1.5, .16], ['pdp', 'chest', 0, 1.2, -.22], ['pdo', 'pdp', -.2, 2.16, -.1], ['pdl', 'pdo', -.44, 2.12, .5], ['pdr', 'chest', -.26, 1.36, .1], ['pdq', 'chest', .26, 1.36, .1],
] as Bn);
export function carvePeddler(lite: boolean) {
  const F = new Forge(lite ? .4 : .85), n = (a: number, b: number) => lite ? a : b, HP = on('hips'), C = on('chest'), H = on('pdh'), P = on('pdp'), L = on('pdl'), R = on('pdr'), Q = on('pdq');
  const ROBE: Mt = [0x5c2f6e, 0, .85, 2], ROBE2: Mt = [0x3a1c4a, 0, .85, 2], LEA: Mt = [0x8a5a30, .02, .6, 5], LEA2: Mt = [0x5c3a20, .02, .65, 5], CREAM: Mt = [0xe4d4b0, 0, .85, 2], RED: Mt = [0xa83028, 0, .85, 2], TEAL: Mt = [0x2a7a78, 0, .85, 2], IRON: Mt = [0x8c949e, .85, .35, 1], ROPE: Mt = [0xc8a868, 0, .9, 5];
  const rw: W = p => { const a = sm(.98, 1.28, p.y); return wt([['chest', a], ['hips', 1 - a]]); };
  // 긴 옷: 밑단이 퍼지고 앞이 벌어진 두 겹
  const robe = (a: number, y: number, o = 0) => { const v = (y - .02) / 1.42, r = .4 - .16 * sm(0, .62, v) + .035 * sm(.6, .85, v) - .1 * sm(.86, 1, v) + o, w = 1 + .075 * Math.sin(a * 9 + 1.2) * (1 - v) ** 1.4 + .04 * Math.sin(a * 5) * (1 - v); return V(Math.sin(a) * r * w, y, Math.cos(a) * r * w * .86 + .05 * sm(.5, 1, v)); };
  F.grid((u, v) => robe(u * T2, .02 + 1.42 * v), n(36, 84), n(12, 28), true, ROBE2, rw, { shade: (u, v) => .72 + .28 * Math.sin(u * T2 * 9 + 1.2) * (1 - v) + .1 * v });
  F.grid((u, v) => { const a = .42 + u * (T2 - .84); return robe(a, .1 + .04 * Math.sin(a * 4) + (1.32 - .04 * Math.sin(a * 4)) * v, .026); }, n(34, 80), n(10, 26), false, ROBE, rw, { out: V(0, 0, -1), shade: (u, v) => .78 + .24 * Math.sin((.42 + u * 5.44) * 9 + 1.2) * (1 - v) }); for (const s of LR) F.tube(Array.from({ length: 12 }, (_, i) => robe(sg(s) * .42, .12 + 1.24 * i / 11, .03)), () => .014, GOLD, rw, n(16, 44), 6);
  F.tube(Array.from({ length: 41 }, (_, i) => { const a = .42 + i / 40 * (T2 - .84); return robe(a, .1 + .04 * Math.sin(a * 4), .03); }), () => .013, GOLD, HP, n(40, 110), 6);
  for (const s of LR) { F.ball([sg(s) * .13, .055, .33], [.075, .055, .13], LEA2, HP, { seg: n(8, 14) }); F.ball([sg(s) * .13, .07, .44], [.045, .04, .04], GOLD2, HP, { seg: 8 }); }
  // 허리띠, 주머니, 두루마리
  F.tube(loopOf(a => robe(a, .93, .04)), () => .036, LEA, HP, n(36, 80), 8); F.turn(V(0, .93, .325), V(0, .93, .352), [[0, .001], [0, .062], [.02, .055], [.027, .001]], GOLD, HP, { seg: n(8, 20) }); for (const [a, r] of [[.75, .075], [-.8, .065], [1.35, .06]] as const) { const p = robe(a, .82, .09); F.ball([p.x, p.y, p.z], [r, r * 1.15, r], LEA, HP, { seg: n(8, 14) }); ring(F, V(p.x, p.y + r * .85, p.z), V(0, 1, 0), r * .45, .012, GOLD, HP, n(10, 22), 6); }
  // 어깨 망토와 목도리
  F.grid((u, v) => { const a = u * T2, y = 1.46 - .3 * v - .05 * v * Math.abs(Math.sin(a * 4)), r = .13 + .22 * sm(0, .75, v) + .02 * Math.sin(a * 8) * v; return V(Math.sin(a) * r, y, Math.cos(a) * r * .9 + .07); }, n(28, 64), n(6, 14), true, TEAL, C, { out: V(0, 1, 0), shade: (u, v) => .8 + .2 * Math.sin(u * T2 * 8) * v }); F.tube(loopOf(a => V(Math.sin(a) * (.35 + .02 * Math.sin(a * 8)), 1.16 - .05 * Math.abs(Math.sin(a * 4)), Math.cos(a) * (.35 + .02 * Math.sin(a * 8)) * .9 + .07), 60), () => .013, GOLD, C, n(44, 110), 6);
  for (let i = 0; i < 2; i++) F.tube(loopOf(a => V(Math.sin(a) * (.15 + .012 * i), 1.43 + .05 * i + .015 * Math.sin(a * 2 + i), Math.cos(a) * .145 + .09)), a => .042 + .006 * Math.sin(a * 30), RED, C, n(28, 64), n(6, 10)); for (let i = 0; i < 2; i++) tuft(F, V(.1 + i * .05, 1.42, .2), V(.1, -1, .15), V(0, 0, 1), .34 - .06 * i, .055, RED, C, { sway: .3, curl: .05, nv: 6 });
  // 두건: 뾰족한 끝이 뒤로 처지고, 그늘 속에 두 눈만 빛남
  const hood = (u: number, v: number, o = 0) => { const a = (u * 2 - 1) * 2.5 + PI, b = v * 2.62, r = .185 + o, p = V(Math.sin(a) * Math.sin(b) * r, 1.6 + Math.cos(b) * (r + .015), .17 + Math.cos(a) * Math.sin(b) * r * 1.12), t = sm(1.1, 0, b); p.y += .1 * t; p.z -= .12 * t; return p; };
  F.grid((u, v) => hood(u, v), n(20, 46), n(12, 28), false, ROBE, H, { out: V(0, .3, -1), shade: (u, v) => .86 + .14 * Math.sin(v * 9 + u * 6) }); F.grid((u, v) => hood(u, v, -.014), n(16, 30), n(8, 18), false, [0x140a1a, 0, 1, 5], H, { out: V(0, 0, 1) }); for (const u of [0, 1]) F.tube(Array.from({ length: 12 }, (_, i) => hood(u, .06 + .94 * i / 11, .005)), () => .017, GOLD, H, n(16, 40), 7);
  F.tube([V(0, 1.84, .06), V(.02, 1.9, -.06), V(.06, 1.86, -.2), V(.1, 1.7, -.27)], u => .085 * (1 - .9 * u) + .008, ROBE, H, n(10, 24), n(7, 12)); F.ball([.105, 1.67, -.275], [.032, .036, .032], GOLD, H, { seg: 9 });
  F.ball([0, 1.6, .17], [.15, .165, .15], DARK, H, { seg: n(10, 18) }); for (const s of LR) F.ball([sg(s) * .055, 1.615, .31], [.027, .021, .014], LIGHT, H, { seg: 10 });
  // 팔: 오른손 지팡이, 왼손은 금화 주머니를 내밂
  const sleeve = (k: number, A: P3, B: P3, E: P3, b: W) => { F.tube([A, B, E], u => .075 + .045 * u * u, ROBE, b, n(8, 20), n(8, 14)); F.tube(loopOf(a => { const d = E.clone().sub(B).normalize(), x = V(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x); return E.clone().addScaledVector(x, Math.sin(a) * .12).addScaledVector(y, Math.cos(a) * .12); }, 20), () => .013, GOLD, b, n(16, 34), 6); F.tube([B, E.clone().addScaledVector(E.clone().sub(B).normalize(), .07)], () => .04, LEA2, b, 4, 8); };
  sleeve(-1, V(-.24, 1.36, .1), V(-.4, 1.12, .16), V(-.42, 1.06, .37), R); F.ball([-.42, 1.05, .46], [.055, .06, .05], LEA2, R, { seg: 10 }); F.tube([V(-.43, .02, .47), V(-.415, .7, .47), V(-.425, 1.3, .465), V(-.4, 1.58, .46), V(-.33, 1.68, .45), V(-.29, 1.6, .45), V(-.34, 1.54, .45)], u => .021 + .006 * Math.sin(u * 30) * (1 - u), [0x5a3a20, 0, .7, 5], R, n(20, 60), n(6, 9)); for (const y of [1.2, .9]) ring(F, V(-.42, y, .467), V(0, 1, 0), .027, .008, GOLD, R, 14, 6); crystal(F, V(-.34, 1.62, .45), V(0, 1, 0), .08, .03, LIGHT, R, 6, 2);
  sleeve(1, V(.24, 1.36, .1), V(.4, 1.1, .2), V(.3, 1.06, .42), Q); F.ball([.27, 1.05, .5], [.055, .035, .06], LEA2, Q, { seg: 10 }); F.ball([.27, 1.13, .51], [.075, .075, .075], CREAM, Q, { seg: n(9, 16) }); ring(F, V(.27, 1.19, .51), V(0, 1, 0), .032, .01, RED, Q, 16, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * T2, p = V(.27 + Math.sin(a) * .03, 1.21 + .008 * i, .51 + Math.cos(a) * .03); F.turn(p, p.clone().add(V(Math.sin(a) * .006, .009, Math.cos(a) * .006)), [[0, .001], [0, .025], [.01, .025], [.01, .001]], GOLD, Q, { seg: 9 }); }
  // 짐: 커다란 가죽 배낭, 주머니, 말아 올린 융단, 냄비, 검 묶음
  const pk = (a: number, v: number, o = 0) => { const [x, z] = se(a, .55), q = .82 + .24 * Math.sin(Math.min(1, v * 1.15) * PI * .62); return V(x * (.33 * q + o), .84 + .86 * v, -.48 + z * (.23 * q + o)); };
  F.grid((u, v) => pk(u * T2, v), n(28, 60), n(10, 22), true, LEA, P, { shade: (u, v) => .74 + .2 * Math.sin(v * PI) + .1 * Math.sin(u * T2 * 6) }); F.grid((u, v) => { const p = pk(u * T2, 0), c = V(0, .82, -.48); return c.lerp(p, v); }, n(18, 36), 2, true, LEA2, P, { out: V(0, -1, 0) }); F.grid((u, v) => { const p = pk(u * T2, 1, .02 * (1 - v)), c = V(0, 1.84, -.48); return c.lerp(p, 1 - v * v).add(V(0, .1 * Math.sin(v * PI / 2) * (1 - v), 0)); }, n(20, 44), n(4, 9), true, LEA2, P, { out: V(0, 1, 0) });
  for (const v of [.08, .52, .98]) F.tube(loopOf(a => pk(a, v, .012)), () => .02, v === .52 ? ROPE : LEA2, P, n(34, 80), 7); for (const x of [-.17, .17]) { F.tube(Array.from({ length: 10 }, (_, i) => { const p = pk(PI, .02 + i / 9 * .96, .018); return V(x, p.y, p.z); }), () => .022, LEA2, P, n(12, 30), 6); const q = pk(PI, .55, .035); F.ball([x, q.y, q.z], [.035, .03, .014], GOLD, P, { seg: 9 }); }
  for (const s of LR) { const k = sg(s); F.ball([k * .37, 1.06, -.48], [.09, .14, .14], LEA2, P, { seg: n(8, 16) }); F.ball([k * .455, 1.09, -.48], [.016, .025, .025], GOLD, P, { seg: 7 }); F.tube([V(k * .19, 1.6, -.28), V(k * .2, 1.5, -.02), V(k * .22, 1.36, .19), V(k * .24, 1.1, .16), V(k * .25, .98, -.24)], () => .026, LEA2, C, n(14, 34), 6); }
  const roll = (y: number, z: number, r: number, l: number, m: Mt, m2: Mt) => { F.turn(V(-l, y, z), V(l, y, z), [[0, .001], [.002, r], [l * .35, r * 1.02], [l * 1.65, r * 1.02], [l * 2 - .002, r], [l * 2, .001]], m, P, { seg: n(10, 22), shade: u => .8 + .2 * Math.sin(u * 40) }); for (const s of LR) { F.tube(Array.from({ length: 24 }, (_, i) => { const a = i / 23 * T2 * 2.4, q = r * (.15 + .85 * i / 23); return V(sg(s) * (l + .004), y + Math.sin(a) * q, z + Math.cos(a) * q); }), () => .008, m2, P, n(24, 70), 5); for (const x of [.45, .8]) ring(F, V(sg(s) * l * x, y, z), V(1, 0, 0), r * 1.04, .011, x > .5 ? m2 : ROPE, P, n(18, 36), 6); } };
  roll(1.94, -.46, .115, .46, RED, GOLD); roll(2.1, -.38, .075, .38, TEAL, GOLD); roll(1.9, -.66, .08, .36, CREAM, RED); roll(.76, -.5, .09, .36, TEAL, CREAM);
  // 냄비와 국자, 검 자루 셋, 두루마리 통
  F.turn(V(.42, 1.42, -.5), V(.5, 1.36, -.5), [[0, .001], [0, .1], [.07, .12], [.09, .13], [.092, .11], [.03, .08], [.03, .001]], IRON, P, { seg: n(12, 26) }); F.tube([V(.44, 1.53, -.5), V(.46, 1.72, -.5)], () => .012, IRON, P, 4, 6);
  for (let i = 0; i < 3; i++) { const x = -.2 - i * .07, d = V(-.18 - i * .1, 1, -.1).normalize(), a = V(x, 1.6, -.56), b = a.clone().addScaledVector(d, .56 - i * .05); F.tube([a, b], () => .02, IRON, P, 3, 6); F.tube([b, b.clone().addScaledVector(d, .15)], () => .016, LEA2, P, 3, 6); const s = V(d.y, -d.x, 0); F.tube([b.clone().addScaledVector(s, -.075), b.clone().addScaledVector(s, .075)], () => .014, GOLD, P, 3, 6); F.ball(b.clone().addScaledVector(d, .165).toArray() as [number, number, number], [.024, .024, .024], GOLD, P, { seg: 8 }); }
  for (let i = 0; i < 2; i++) F.turn(V(.2 + i * .09, 1.6, -.62), V(.25 + i * .1, 2.12 - i * .08, -.66), [[0, .035], [.42 - i * .06, .035], [.43 - i * .06, .042], [.47 - i * .06, .042], [.475 - i * .06, .001]], i ? RED : LEA, P, { seg: n(8, 16) });
  // 머리 위로 휘어 나온 장대와 등불
  F.tube([V(-.2, 1.5, -.3), V(-.2, 2.16, -.2), V(-.3, 2.5, .08), V(-.42, 2.46, .4), V(-.44, 2.34, .5)], u => .026 - .01 * u, [0x5a3a20, 0, .7, 5], p => { const t = sm(2.0, 2.3, p.y); return wt([['pdo', t], ['pdp', 1 - t]]); }, n(18, 44), n(6, 9)); F.tube([V(-.44, 2.35, .5), V(-.44, 2.2, .5)], () => .007, GOLD2, L, 4, 5);
  const Y = 2.02; F.turn(V(-.44, Y + .1, .5), V(-.44, Y + .2, .5), [[0, .095], [.025, .1], [.05, .06], [.09, .02], [.1, .001]], GOLD, L, { seg: n(8, 18) }); F.turn(V(-.44, Y - .13, .5), V(-.44, Y - .07, .5), [[0, .001], [0, .07], [.02, .095], [.055, .085], [.06, .001]], GOLD, L, { seg: n(8, 18) }); F.ball([-.44, Y + .015, .5], [.062, .082, .062], LIGHT, L, { seg: n(10, 18) }); for (let i = 0; i < 4; i++) { const a = i / 4 * T2 + PI / 4; F.tube([V(-.44 + Math.sin(a) * .085, Y - .08, .5 + Math.cos(a) * .085), V(-.44 + Math.sin(a) * .1, Y + .01, .5 + Math.cos(a) * .1), V(-.44 + Math.sin(a) * .085, Y + .11, .5 + Math.cos(a) * .085)], () => .009, GOLD2, L, n(4, 8), 5); }
  // 짐에 단 부적 깃발 셋
  for (let i = 0; i < 3; i++) { const x = -.24 + i * .24; tuft(F, V(x, 1.72, -.735), V(0, -1, -.08), V(0, 0, -1), .3, .055, [CREAM, RED, TEAL][i], P, { sway: .25, curl: .04, nv: 5, root: 1 }); }
  return F.done();
}
const pdClips = (): Clips => {
  const st = (t: number, b: number): Pose => { const a = t * T2, P: Pose = { hips: { p: [0, .008 * S1(a * 2), 0], e: [0, .03 * S1(a), .015 * S1(a)] } }; rot(P, 'chest', .02 * S1(a * 2 + .5), .04 * S1(a)); rot(P, 'pdh', .08 * S1(a * 2) + .22 * b, .32 * S1(a), .05 * S1(a + 1)); rot(P, 'pdp', .015 * S1(a * 2 - .6), 0, .025 * S1(a - .6)); rot(P, 'pdo', .02 * S1(a * 2 - 1), 0, .03 * S1(a - 1)); rot(P, 'pdl', .12 * S1(a * 2 - 1.6), 0, .16 * S1(a - 1.4)); rot(P, 'pdr', .04 * S1(a), 0, 0); rot(P, 'pdq', -.12 * bell(t, .3, .09) - .1 * bell(t, .42, .06) - .16 * b, 0, 0); return P; };
  const idle = (n: string, d: number) => clip(n, d, PDB, t => st(t, 0), {}, 60);
  return { idle: idle('pd_idle', 4.4), walk: clip('pd_walk', 1.4, PDB, t => st(t, 0), { speed: 1 }, 30), run: clip('pd_run', 1, PDB, t => st(t, 0), { speed: 2 }, 24), atk: clip('pd_atk', 1.4, PDB, t => st(t, bell(t, .45, .2)), { raise: .3, contact: .5 }, 30), die: clip('pd_die', 1, PDB, t => st(t, 0), { raise: .05, contact: .7 }, 12) };
};
export const PEDDLER: Body = { B: PDB, look: { plate: 0x5c2f6e, trim: 0xf2c050, glow: 0xffc860, self: .16 }, k: 1, own: pdClips, foot: [.95, .95] };

// ── 떨어진 별: 그을린 구덩이 돌 고리 위에 뜬 별 수정
export const FSB: Bn = reg([['hips', 'rig', 0, .2, 0], ['spine', 'hips', 0, .3, 0], ['chest', 'spine', 0, .4, 0], ['fss', 'hips', 0, .78, 0], ['fso', 'hips', 0, .7, 0]] as Bn);
export function carveFallstar(lite: boolean) {
  const F = new Forge(lite ? .45 : 1), n = (a: number, b: number) => lite ? a : b, HP = on('hips'), ST = on('fss'), O = on('fso'), SLAG: Mt = [0x2e2a34, .1, .8, 5], C = V(0, .78, 0);
  // 구덩이: 바깥으로 솟았다 가운데가 꺼진 그을린 흙과 달아오른 금
  F.grid((u, v) => { const a = u * T2, r = .04 + .92 * v * (1 + .1 * Math.sin(a * 5 + 1) + .05 * Math.sin(a * 11)), h = .13 * bell(v, .62, .17) * (1 + .4 * Math.sin(a * 7)) - .004; return V(Math.sin(a) * r, Math.max(-.01, h + .02 * (1 - v)), Math.cos(a) * r); }, n(36, 72), n(10, 22), true, SLAG, HP, { out: V(0, 1, 0), shade: (u, v) => (1.5 - 1.1 * sm(.25, .7, v)) * (.8 + .4 * hash(Math.floor(u * 72) * 1.3 + Math.floor(v * 22) * 4.1)) });
  for (let i = 0; i < 9; i++) { const a = i / 9 * T2 + .3 * hash(i * 3.3), P = Array.from({ length: 6 }, (_, j) => { const r = .1 + j * (.1 + .04 * hash(i * 2.1)), b = a + .22 * (hash(i * 7 + j * 3.1) - .5); return V(Math.sin(b) * r, .028 + .15 * bell(r / .95, .62, .17), Math.cos(b) * r); }); F.tube(P, u => .017 * (1 - u) + .003, LIGHT, HP, n(8, 18), 5); }
  for (let i = 0; i < 13; i++) { const a = i / 13 * T2 + .4 * hash(i * 1.7), r = .62 + .2 * hash(i * 5.9), h = .1 + .2 * hash(i * 9.1); crystal(F, V(Math.sin(a) * r, .04, Math.cos(a) * r), V(Math.sin(a) * .7, 1, Math.cos(a) * .7), h, .05 + .05 * hash(i * 2.9), i % 4 === 0 ? [0x5a4a78, .2, .4, 4] : SLAG, HP, 5 + i % 3, i); }
  // 별: 다섯 갈래 양면 뿔과 앞뒤 뿔, 가운데 둥근 핵
  for (let i = 0; i < 5; i++) { const a = i / 5 * T2, d = V(Math.sin(a), Math.cos(a), 0), s = V(d.y, -d.x, 0), L = i ? .34 : .42, B = C.clone().addScaledVector(d, .06); for (const z of [1, -1]) for (const k of [1, -1]) F.grid((u, v) => { const q = B.clone().addScaledVector(s, k * .115 * (1 - u)).add(V(0, 0, z * .085 * u)); return q.lerp(B.clone().addScaledVector(d, L), v); }, 2, n(3, 6), false, k * z > 0 ? LIGHT : [0xffe6a8, 0, .3, 8], ST, { out: s.clone().multiplyScalar(k).add(V(0, 0, z * .8)), shade: (_u, v) => .72 + .28 * v }); }
  F.ball([C.x, C.y, C.z], [.13, .13, .1], [0xfff6d8, 0, .3, 8], ST, { seg: n(10, 18) }); ring(F, C, V(.25, 1, .2), .5, .012, GOLD, O, n(40, 100), 6); for (let i = 0; i < 7; i++) { const a = i / 7 * T2, x = V(Math.sin(a), 0, Math.cos(a)), p = C.clone().addScaledVector(x, .5).add(V(0, -.25 * x.x * .97 - .2 * x.z, 0)); crystal(F, p.clone().add(V(0, -.05, 0)), V(0, 1, 0), .11 + .05 * hash(i * 3), .026, LIGHT, O, 5, i); }
  return F.done();
}
const fsClips = (): Clips => { const f = (n: string, d: number) => clip(n, d, FSB, t => { const a = t * T2, P: Pose = { hips: { p: [0, 0, 0] } }; P.fss = { p: [0, .07 * S1(a * 2), 0], e: [.12 * S1(a), a, 0] }; P.fso = { p: [0, .04 * S1(a * 2 - 1), 0], e: [0, -a, 0] }; return P; }, {}, 48); return { idle: f('fs_idle', 5), walk: f('fs_walk', 5), run: f('fs_run', 5), atk: clip('fs_atk', 1, FSB, () => ({ hips: { p: [0, 0, 0] } }), { raise: .3, contact: .5 }, 8), die: clip('fs_die', 1, FSB, () => ({ hips: { p: [0, 0, 0] } }), { raise: .05, contact: .7 }, 8) }; };
export const FALLSTAR: Body = { B: FSB, look: { plate: 0x2e2a34, trim: 0xf2c050, glow: 0xffd880, self: .5 }, k: 1, own: fsClips, foot: [1, 1] };

export const ROAM_BODY: Record<'lootmimic' | 'peddler' | 'fallstar', Body> = { lootmimic: LOOTMIMIC, peddler: PEDDLER, fallstar: FALLSTAR };
export const ROAM_CARVE = { lootmimic: carveMimic, peddler: carvePeddler, fallstar: carveFallstar };
